const test = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createStaticServer } = require('./helpers/static-server');

let server;
let browser;
let baseURL;

test.before(async () => {
  server = createStaticServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  baseURL = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ headless: true });
});

test.after(async () => {
  if (browser) await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
});

test('flexible terrace houses scale to their footprint and honour the south-door column', async () => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(baseURL + '/', { waitUntil: 'domcontentloaded' });
  await page.locator('#whereText').waitFor({ state: 'visible' });

  const result = await page.evaluate(async () => {
    const [{ drawBuilding }, { buildings }, { ctx }, { PALETTE }] = await Promise.all([
      import('/js/draw-environment.js'),
      import('/js/districts.js'),
      import('/js/config.js'),
      import('/js/render-theme.js')
    ]);
    const template = buildings.find(building => building.id === 2);
    if (!template) throw new Error('Floodline hero house is missing');
    const S = PALETTE.exterior.streetscape;
    const rgb = color => {
      const sampleCanvas = document.createElement('canvas');
      const sampleContext = sampleCanvas.getContext('2d');
      sampleContext.fillStyle = color;
      sampleContext.fillRect(0, 0, 1, 1);
      return Array.from(sampleContext.getImageData(0, 0, 1, 1).data.slice(0, 3)).join(',');
    };
    const sample = (x, y) => Array.from(
      ctx.getImageData(Math.round(x * 2), Math.round(y * 2), 1, 1).data.slice(0, 3)
    ).join(',');
    const makeHouse = (id, x, y, w, h, column) => {
      const doorX = x + column;
      return {
        ...template,
        id, x, y, w, h,
        access: 'sealed',
        door: {
          ...template.door,
          threshold: { x: doorX, y: y + h },
          outsideSpawn: { x: doorX, y: y + h + 1 }
        }
      };
    };
    const houses = [
      makeHouse('test:house-3x3', 1, 3, 3, 3, 1),
      makeHouse('test:house-3x4', 6, 3, 3, 4, 1),
      makeHouse('test:house-offset-door', 12, 3, 5, 4, 1)
    ];

    ctx.save();
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 320, 224);
    const before = ctx.getTransform();
    const alphaBefore = ctx.globalAlpha;
    const compositeBefore = ctx.globalCompositeOperation;
    houses.forEach(house => drawBuilding(house, { lit: false }));
    const after = ctx.getTransform();

    const measurements = houses.map(house => {
      const scaleX = house.w / 5;
      const scaleY = house.h / 4;
      const px = house.x * 16;
      const py = house.y * 16;
      const doorX = px + (house.door.threshold.x - house.x + 0.5) * 16;
      return {
        size: house.w + 'x' + house.h,
        doorPanel: sample(doorX, py + 45.5 * scaleY),
        step: sample(doorX, py + 71.5 * scaleY),
        darkWindow: house.w === 5 ? null : sample(px + 15 * scaleX, py + 42 * scaleY),
        oldCentreIsNotDoor: house.id === 'test:house-offset-door'
          ? sample(px + 40, py + 45) !== rgb(S.doorPanel)
          : null
      };
    });
    ctx.restore();
    return {
      measurements,
      expected: {
        doorPanel: rgb(S.doorPanel),
        step: rgb(S.step),
        curtainDark: rgb(S.curtainDark)
      },
      transformBefore: [before.a, before.b, before.c, before.d, before.e, before.f],
      transformAfter: [after.a, after.b, after.c, after.d, after.e, after.f],
      alphaBefore,
      alphaAfter: ctx.globalAlpha,
      compositeBefore,
      compositeAfter: ctx.globalCompositeOperation
    };
  });

  assert.deepEqual(errors, [], 'page should not raise module/runtime errors');
  assert.deepEqual(result.measurements.map(item => item.size), ['3x3', '3x4', '5x4']);
  for (const item of result.measurements) {
    assert.equal(item.doorPanel, result.expected.doorPanel, `${item.size} door should sit in its configured south-facing column`);
    assert.equal(item.step, result.expected.step, `${item.size} stairs should share the door centre`);
  }
  assert.equal(result.measurements[0].darkWindow, result.expected.curtainDark, '3x3 sealed house should have opaque curtains');
  assert.equal(result.measurements[1].darkWindow, result.expected.curtainDark, '3x4 sealed house should have opaque curtains');
  assert.equal(result.measurements[2].oldCentreIsNotDoor, true, '5x4 doorway should move to its supplied non-central column');
  assert.deepEqual(result.transformAfter, result.transformBefore, 'renderer should restore the caller canvas transform');
  assert.equal(result.alphaAfter, result.alphaBefore, 'renderer should restore global alpha');
  assert.equal(result.compositeAfter, result.compositeBefore, 'renderer should restore compositing mode');

  await context.close();
});
