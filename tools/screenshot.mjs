#!/usr/bin/env node

import { once } from 'node:events';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const require = createRequire(import.meta.url);
const { createStaticServer } = require('../tests/helpers/static-server.js');

const VIEWPORT = { width: 412, height: 892 };
const DEFAULT_POSITION = { x: 7, y: 33 };
const USAGE = 'Usage: node tools/screenshot.mjs [tile-x tile-y [output.png]]\n' +
  'Defaults to tile 7,33 and writes to the system temporary directory.';

function parseArgs(args) {
  if (args.length === 1 && args[0] === '--help') return { help: true };
  if (args.length !== 0 && (args.length < 2 || args.length > 3)) {
    throw new Error(USAGE);
  }

  const parseTile = (value, name) => {
    if (!/^-?\d+$/.test(value)) {
      throw new Error(`${name} must be a whole-number tile coordinate.\n${USAGE}`);
    }
    const coordinate = Number(value);
    if (!Number.isSafeInteger(coordinate) || coordinate < 0) {
      throw new Error(`${name} must be a non-negative safe integer.\n${USAGE}`);
    }
    return coordinate;
  };

  const x = args.length ? parseTile(args[0], 'tile-x') : DEFAULT_POSITION.x;
  const y = args.length ? parseTile(args[1], 'tile-y') : DEFAULT_POSITION.y;
  const outputPath = args[2]
    ? resolve(args[2])
    : join(tmpdir(), `neon-ashes-${x}-${y}.png`);

  if (extname(outputPath).toLowerCase() !== '.png') {
    throw new Error(`Output file must have a .png extension.\n${USAGE}`);
  }

  return { x, y, outputPath };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(USAGE);
    return;
  }

  const { x, y, outputPath } = options;
  const server = createStaticServer();
  let browser;
  let context;

  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const { port } = server.address();

    browser = await chromium.launch({ headless: true });
    context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      serviceWorkers: 'block'
    });

    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error));

    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
    await page.evaluate(async ({ x: tileX, y: tileY }) => {
      const { state } = await import('/js/state.js');
      state.x = tileX;
      state.y = tileY;
    }, { x, y });

    // Allow the game's animation loop to render the new camera position.
    await page.waitForTimeout(120);
    await mkdir(dirname(outputPath), { recursive: true });
    await page.screenshot({ path: outputPath, fullPage: false });

    if (pageErrors.length) {
      const details = pageErrors.map(error => error.stack || error.message).join('\n\n');
      throw new Error(`The page raised ${pageErrors.length} error(s):\n${details}`);
    }

    console.log(`Saved ${VIEWPORT.width}x${VIEWPORT.height} screenshot at 2x scale: ${outputPath}`);
  } finally {
    if (context) await context.close();
    if (browser) await browser.close();
    if (server.listening) {
      await new Promise((resolveClose, rejectClose) => {
        server.close(error => error ? rejectClose(error) : resolveClose());
      });
    }
  }
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
