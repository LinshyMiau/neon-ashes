const test = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createStaticServer } = require('./helpers/static-server');

async function withGame(run) {
  const server = createStaticServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto('http://127.0.0.1:' + server.address().port + '/');
    await run(page);
  } finally {
    await browser.close();
    server.close();
  }
}

test('a save from a different screen height never leaves Kira inside a building', () => withGame(async page => {
  await page.evaluate(() => { state.x = 3; state.y = buildings[0].y + 1; save(); });
  await page.reload();
  assert.equal(await page.evaluate(() => solid(state.x, state.y)), false);
}));

test('keyboard input does not move Kira while a dialog is open', () => withGame(async page => {
  const before = await page.evaluate(() => { openFieldMenu(); return state.x; });
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.evaluate(() => state.x), before);
}));
