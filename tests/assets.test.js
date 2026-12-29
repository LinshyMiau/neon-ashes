const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { validateProject } = require('../scripts/validate-assets');

function writeFixture(root, assets) {
  fs.mkdirSync(path.join(root, 'js', 'parts'), { recursive: true });
  fs.writeFileSync(path.join(root, 'index.html'),
    '<!doctype html><script type="module" src="/js/main.js"></script>');
  fs.writeFileSync(path.join(root, 'styles.css'), 'body{}');
  fs.writeFileSync(path.join(root, 'manifest.webmanifest'), '{}');
  fs.writeFileSync(path.join(root, 'icon.svg'), '<svg/>');
  fs.writeFileSync(path.join(root, 'js', 'main.js'),
    "import { first } from './parts/first.js';\nvoid import('./parts/lazy.js');\nconsole.log(first);");
  fs.writeFileSync(path.join(root, 'js', 'parts', 'first.js'),
    "export { second } from '../second.js';");
  fs.writeFileSync(path.join(root, 'js', 'second.js'),
    'export const second = 2;');
  fs.writeFileSync(path.join(root, 'js', 'parts', 'lazy.js'),
    'export const lazy = true;');
  fs.writeFileSync(path.join(root, 'sw.js'),
    'const ASSETS = ' + JSON.stringify(assets) + ';');
}

test('offline asset validation follows transitive static, re-export and literal dynamic imports', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'neon-ashes-assets-'));
  try {
    const assets = [
      '/', '/styles.css', '/manifest.webmanifest', '/icon.svg',
      '/js/main.js', '/js/parts/first.js', '/js/second.js', '/js/parts/lazy.js'
    ];
    writeFixture(root, assets);
    const result = await validateProject(root);
    assert.equal(result.classicScripts, 0);
    assert.equal(result.moduleEntries, 1);
    assert.equal(result.moduleFiles, 4);
    assert.equal(result.runtimeAssets, 4);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('offline asset validation rejects a reachable module missing from the service-worker cache', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'neon-ashes-assets-'));
  try {
    const assets = [
      '/', '/styles.css', '/manifest.webmanifest', '/icon.svg',
      '/js/main.js', '/js/parts/first.js', '/js/second.js'
    ];
    writeFixture(root, assets);
    await assert.rejects(
      validateProject(root),
      /Runtime scripts\/modules missing from offline cache: \/js\/parts\/lazy\.js/
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
