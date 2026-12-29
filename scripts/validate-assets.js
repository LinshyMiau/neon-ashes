#!/usr/bin/env node
'use strict';

// Validate browser entry points and the complete local JavaScript module graph
// against the service-worker precache. Classic scripts are roots; module scripts are
// recursively followed through static/re-export imports and literal dynamic imports.
const fs = require('node:fs');
const path = require('node:path');
const { init, parse } = require('es-module-lexer');

const ORIGIN = 'https://neon-ashes.invalid';
const SCRIPT_EXTENSIONS = new Set(['.js', '.mjs']);

function parseAttributes(source) {
  const attributes = {};
  const pattern = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  for (const match of source.matchAll(pattern)) {
    attributes[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? '';
  }
  return attributes;
}

function browserPathToDiskPath(root, browserPath) {
  const url = new URL(browserPath, ORIGIN);
  if (url.origin !== ORIGIN) {
    throw new Error('External runtime assets are not supported by the offline cache: ' + browserPath);
  }
  if (url.hash) throw new Error('Runtime asset paths must not include URL fragments: ' + browserPath);

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    throw new Error('Invalid URL encoding in runtime asset path: ' + browserPath);
  }

  const diskPath = path.resolve(root, '.' + pathname);
  const relative = path.relative(root, diskPath);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error('Runtime asset escapes the repository root: ' + browserPath);
  }
  return { diskPath, cachePath: pathname + url.search, pathname };
}

function readLocalAsset(root, browserPath, description = 'Runtime asset') {
  const resolved = browserPathToDiskPath(root, browserPath);
  if (!fs.existsSync(resolved.diskPath) || !fs.statSync(resolved.diskPath).isFile()) {
    throw new Error(description + ' does not exist: ' + browserPath);
  }
  return { ...resolved, source: fs.readFileSync(resolved.diskPath, 'utf8') };
}

function extractPrecacheAssets(serviceWorkerSource) {
  const match = serviceWorkerSource.match(/\bconst\s+ASSETS\s*=\s*(\[[\s\S]*?\])\s*;/);
  if (!match) throw new Error('Could not find the service worker ASSETS array.');

  const block = match[1];
  const entries = [...block.matchAll(/(['"])([^'"\\]*)\1/g)].map(item => item[2]);
  const residue = block.replace(/(['"])([^'"\\]*)\1/g, '').replace(/[\s,\[\]]/g, '');
  if (residue) throw new Error('The service worker ASSETS array must contain only quoted string paths.');
  return entries;
}

function extractScriptEntries(html) {
  const entries = [];
  const pattern = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  for (const match of html.matchAll(pattern)) {
    const attributes = parseAttributes(match[1]);
    const type = (attributes.type || '').trim().toLowerCase();
    if (type === 'importmap' || type === 'speculationrules' || type === 'application/json') continue;
    const isModule = type === 'module';
    if (!attributes.src && !isModule) continue;
    entries.push({
      src: attributes.src || null,
      isModule,
      inlineSource: attributes.src ? null : match[2]
    });
  }
  return entries;
}

function isJavaScriptPath(browserPath) {
  const pathname = new URL(browserPath, ORIGIN).pathname;
  return SCRIPT_EXTENSIONS.has(path.extname(pathname).toLowerCase());
}

function isRuntimeImport(importRecord) {
  return !importRecord.typeOnly && importRecord.type !== 'import-meta';
}

async function validateProject(root = path.resolve(__dirname, '..')) {
  await init();
  root = path.resolve(root);

  const htmlPath = path.join(root, 'index.html');
  const swPath = path.join(root, 'sw.js');
  if (!fs.existsSync(htmlPath)) throw new Error('Missing index.html.');
  if (!fs.existsSync(swPath)) throw new Error('Missing sw.js.');

  const html = fs.readFileSync(htmlPath, 'utf8');
  const serviceWorker = fs.readFileSync(swPath, 'utf8');
  const scriptEntries = extractScriptEntries(html);
  const cacheEntries = extractPrecacheAssets(serviceWorker);
  const cacheSet = new Set(cacheEntries);
  const duplicateScripts = [];
  const duplicateCacheEntries = [];
  const seenScripts = new Set();
  const seenCache = new Set();

  for (const entry of scriptEntries) {
    if (!entry.src) continue;
    const resolved = browserPathToDiskPath(root, entry.src);
    if (seenScripts.has(resolved.cachePath)) duplicateScripts.push(resolved.cachePath);
    seenScripts.add(resolved.cachePath);
    readLocalAsset(root, resolved.cachePath, 'Script entry');
  }

  for (const asset of cacheEntries) {
    if (!asset.startsWith('/')) throw new Error('Precache entries must use root-relative paths: ' + asset);
    const resolved = browserPathToDiskPath(root, asset);
    if (seenCache.has(resolved.cachePath)) duplicateCacheEntries.push(resolved.cachePath);
    seenCache.add(resolved.cachePath);
    if (!fs.existsSync(resolved.diskPath)) throw new Error('Precache asset does not exist: ' + asset);
  }

  if (duplicateScripts.length) {
    throw new Error('Duplicate script entries in index.html: ' + [...new Set(duplicateScripts)].join(', '));
  }
  if (duplicateCacheEntries.length) {
    throw new Error('Duplicate entries in service worker ASSETS: ' + [...new Set(duplicateCacheEntries)].join(', '));
  }

  const classicRoots = new Set();
  const moduleRoots = new Set();
  const inlineModules = [];
  for (const entry of scriptEntries) {
    if (entry.src) {
      const resolved = browserPathToDiskPath(root, entry.src);
      (entry.isModule ? moduleRoots : classicRoots).add(resolved.cachePath);
    } else if (entry.isModule && entry.inlineSource.trim()) {
      inlineModules.push({ source: entry.inlineSource, fromPath: '/index.html' });
    }
  }

  const requiredAssets = new Set(classicRoots);
  const moduleFiles = new Set();
  const scannedModules = new Set();

  function resolveImport(specifier, fromPath) {
    if (typeof specifier !== 'string' || !specifier) {
      throw new Error('A dynamic or static import has no statically resolvable module specifier in ' + fromPath);
    }
    if (specifier.startsWith('#') ||
        (!specifier.startsWith('./') && !specifier.startsWith('../') && !specifier.startsWith('/'))) {
      throw new Error('Module imports must use local relative or root-relative paths for offline support: ' +
        specifier + ' (from ' + fromPath + ')');
    }
    const targetUrl = new URL(specifier, new URL(fromPath, ORIGIN));
    const resolved = browserPathToDiskPath(root, targetUrl.href);
    readLocalAsset(root, resolved.cachePath, 'Imported module');
    return resolved;
  }

  async function scanModule(browserPath) {
    const asset = readLocalAsset(root, browserPath, 'Module');
    requiredAssets.add(asset.cachePath);
    if (!isJavaScriptPath(asset.cachePath) || scannedModules.has(asset.cachePath)) return;

    scannedModules.add(asset.cachePath);
    moduleFiles.add(asset.cachePath);
    const [imports] = parse(asset.source, asset.cachePath);
    for (const importRecord of imports) {
      if (!isRuntimeImport(importRecord)) continue;
      if (importRecord.glob) {
        throw new Error('Dynamic import globs cannot be verified for offline precaching; use an explicit module list: ' +
          importRecord.specifier + ' in ' + asset.cachePath);
      }
      const dependency = resolveImport(importRecord.specifier, asset.cachePath);
      requiredAssets.add(dependency.cachePath);
      if (isJavaScriptPath(dependency.cachePath)) await scanModule(dependency.cachePath);
    }
  }

  // Classic scripts may call import() even though static imports are not allowed in them.
  for (const classicPath of classicRoots) {
    const asset = readLocalAsset(root, classicPath, 'Classic script');
    const [imports] = parse(asset.source, asset.cachePath);
    for (const importRecord of imports) {
      if (importRecord.type !== 'dynamic') continue;
      if (!importRecord.specifier || importRecord.glob) {
        throw new Error('Dynamic imports from classic scripts must use literal local paths: ' + classicPath);
      }
      const dependency = resolveImport(importRecord.specifier, asset.cachePath);
      requiredAssets.add(dependency.cachePath);
      if (isJavaScriptPath(dependency.cachePath)) await scanModule(dependency.cachePath);
    }
  }

  for (const moduleRoot of moduleRoots) await scanModule(moduleRoot);
  for (const inlineModule of inlineModules) {
    const [imports] = parse(inlineModule.source, inlineModule.fromPath);
    for (const importRecord of imports) {
      if (!isRuntimeImport(importRecord)) continue;
      if (importRecord.glob) throw new Error('Inline module contains a dynamic import glob that cannot be precached.');
      const dependency = resolveImport(importRecord.specifier, inlineModule.fromPath);
      requiredAssets.add(dependency.cachePath);
      if (isJavaScriptPath(dependency.cachePath)) await scanModule(dependency.cachePath);
    }
  }

  const missingFromCache = [...requiredAssets].filter(asset => !cacheSet.has(asset));
  const runtimeJavaScript = new Set([...requiredAssets].filter(isJavaScriptPath));
  const cachedJavaScript = cacheEntries.filter(isJavaScriptPath);
  const staleCacheEntries = cachedJavaScript.filter(asset => !runtimeJavaScript.has(asset));
  const missingFiles = [...requiredAssets].filter(asset => {
    const resolved = browserPathToDiskPath(root, asset);
    return !fs.existsSync(resolved.diskPath) || !fs.statSync(resolved.diskPath).isFile();
  });

  const problems = [];
  if (missingFromCache.length) problems.push('Runtime scripts/modules missing from offline cache: ' + missingFromCache.join(', '));
  if (staleCacheEntries.length) problems.push('JavaScript files cached but not reachable from browser entry points: ' + staleCacheEntries.join(', '));
  if (missingFiles.length) problems.push('Runtime scripts/modules missing from repository: ' + missingFiles.join(', '));
  if (problems.length) throw new Error(problems.join('\n'));

  return {
    classicScripts: classicRoots.size,
    moduleEntries: moduleRoots.size + inlineModules.length,
    moduleFiles: moduleFiles.size,
    runtimeAssets: requiredAssets.size,
    cachedAssets: cacheEntries.length
  };
}

if (require.main === module) {
  validateProject().then(result => {
    console.log(
      'Validated ' + result.classicScripts + ' classic scripts, ' +
      result.moduleEntries + ' module entry points, ' +
      result.moduleFiles + ' imported module files, and ' +
      result.runtimeAssets + ' runtime assets against ' +
      result.cachedAssets + ' offline precache entries.'
    );
  }).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { validateProject, extractPrecacheAssets, extractScriptEntries };
