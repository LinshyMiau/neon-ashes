const test = require('node:test');
const assert = require('node:assert/strict');

test('camera follows a target while staying inside larger world bounds', async () => {
  const { createCamera } = await import('../js/render-camera.js');

  const camera = createCamera({
    viewportWidth: 320, viewportHeight: 224,
    worldWidth: 960, worldHeight: 640,
    targetX: 480, targetY: 320
  });
  assert.equal(camera.x, 320);
  assert.equal(camera.y, 208);
  assert.deepEqual(camera.worldToScreen(480, 320), {x: 160, y: 112});
  assert.deepEqual(camera.screenToWorld(160, 112), {x: 480, y: 320});
  assert.deepEqual(camera.visibleWorldRect, {x: 320, y: 208, width: 320, height: 224});
  assert.equal(camera.isOnScreen(319, 223), true);
  assert.equal(camera.isOnScreen(320, 223), false);
});

test('camera clamps at world edges and centres worlds smaller than the viewport', async () => {
  const { createCamera } = await import('../js/render-camera.js');

  const topLeft = createCamera({
    viewportWidth: 320, viewportHeight: 224,
    worldWidth: 960, worldHeight: 640,
    targetX: 8, targetY: 8
  });
  assert.equal(topLeft.x, 0);
  assert.equal(topLeft.y, 0);

  const bottomRight = createCamera({
    viewportWidth: 320, viewportHeight: 224,
    worldWidth: 960, worldHeight: 640,
    targetX: 952, targetY: 632
  });
  assert.equal(bottomRight.x, 640);
  assert.equal(bottomRight.y, 416);

  const smallWorld = createCamera({
    viewportWidth: 320, viewportHeight: 224,
    worldWidth: 160, worldHeight: 96
  });
  assert.equal(smallWorld.offsetX, 80);
  assert.equal(smallWorld.offsetY, 64);
  assert.deepEqual(smallWorld.visibleWorldRect, {x: 0, y: 0, width: 160, height: 96});
});

test('camera viewport can change while the player remains at the same world coordinate', async () => {
  const { createCamera } = await import('../js/render-camera.js');
  const focus = { x: 16 * 16 + 8, y: 24 * 16 + 11 };
  const landscape = createCamera({
    viewportWidth: 320, viewportHeight: 224,
    worldWidth: 32 * 16, worldHeight: 48 * 16,
    targetX: focus.x, targetY: focus.y
  });
  const portrait = createCamera({
    viewportWidth: 320, viewportHeight: 576,
    worldWidth: 32 * 16, worldHeight: 48 * 16,
    targetX: focus.x, targetY: focus.y
  });

  assert.deepEqual(landscape.worldToScreen(focus.x, focus.y), { x: 160, y: 112 });
  assert.deepEqual(portrait.worldToScreen(focus.x, focus.y), { x: 160, y: 288 });
  assert.notEqual(landscape.y, portrait.y, 'viewport height changes the camera, not world coordinates');
  assert.deepEqual(landscape.world, portrait.world);
});

test('camera can place its focus at a deliberate screen anchor', async () => {
  const { createCamera } = await import('../js/render-camera.js');
  const camera = createCamera({
    viewportWidth:320, viewportHeight:224,
    worldWidth:960, worldHeight:640,
    targetX:480, targetY:320,
    anchorX:0.5, anchorY:0.5625
  });

  assert.deepEqual(camera.anchor, {x:0.5,y:0.5625});
  assert.deepEqual(camera.worldToScreen(480,320), {x:160,y:126});
  assert.throws(() => createCamera({
    viewportWidth:320,viewportHeight:224,worldWidth:960,worldHeight:640,anchorY:1.1
  }), /anchors/);
});

test('follow camera looks in the travel direction and remains safe at world edges', async () => {
  const { createFollowCamera } = await import('../js/render-camera.js');
  const camera = createFollowCamera({
    viewportWidth:320,viewportHeight:224,
    worldWidth:512,worldHeight:768,
    actorX:240,actorY:384,
    lookAheadX:16,lookAheadY:-16,
    anchorX:0.5,anchorY:0.5625
  });
  assert.deepEqual(camera.worldToScreen(256,368), {x:160,y:126},
    'the point ahead of the actor should sit on the screen anchor');
  assert.deepEqual(camera.worldToScreen(240,384), {x:144,y:142},
    'the actor should sit behind the look-ahead point');

  const topLeft = createFollowCamera({
    viewportWidth:320,viewportHeight:224,
    worldWidth:512,worldHeight:768,
    actorX:24,actorY:24,
    lookAheadX:-16,lookAheadY:-16
  });
  const topLeftActor = topLeft.worldToScreen(24,24);
  assert.deepEqual(topLeftActor, {x:24,y:24});
  assert.ok(topLeft.isOnScreen(topLeftActor.x,topLeftActor.y));

  const bottomRight = createFollowCamera({
    viewportWidth:320,viewportHeight:224,
    worldWidth:512,worldHeight:768,
    actorX:488,actorY:744,
    lookAheadX:16,lookAheadY:16
  });
  const bottomRightActor = bottomRight.worldToScreen(488,744);
  assert.deepEqual(bottomRightActor, {x:296,y:200});
  assert.ok(bottomRight.isOnScreen(bottomRightActor.x,bottomRightActor.y));
});

test('follow framing scales with portrait height without changing world coordinates', async () => {
  const { createFollowCamera } = await import('../js/render-camera.js');
  const focus = {x:264,y:395};
  const common = {
    viewportWidth:320,worldWidth:512,worldHeight:768,
    actorX:focus.x,actorY:focus.y,anchorX:0.5,anchorY:0.55
  };
  const landscape = createFollowCamera({...common,viewportHeight:224});
  const portrait = createFollowCamera({...common,viewportHeight:576});
  const landscapePoint = landscape.worldToScreen(focus.x,focus.y);
  const portraitPoint = portrait.worldToScreen(focus.x,focus.y);

  assert.equal(landscapePoint.x,160);
  assert.equal(portraitPoint.x,160);
  assert.ok(Math.abs(landscapePoint.y/224-0.55)<0.01);
  assert.ok(Math.abs(portraitPoint.y/576-0.55)<0.01);
  assert.deepEqual(landscape.world,portrait.world);
});

test('camera supports fractional coordinates when pixel snapping is disabled', async () => {
  const { createCamera } = await import('../js/render-camera.js');
  const camera = createCamera({
    viewportWidth: 100, viewportHeight: 80,
    worldWidth: 500, worldHeight: 400,
    targetX: 123.25, targetY: 95.5,
    pixelSnap: false
  });
  assert.equal(camera.x, 73.25);
  assert.equal(camera.y, 55.5);
  assert.equal(camera.pixelSnap, false);
});

test('procedural render math is deterministic and stays in its documented ranges', async () => {
  const { clamp, lerp, smoothstep, hash2D, valueNoise2D } = await import('../js/render-math.js');

  assert.equal(clamp(2, 0, 1), 1);
  assert.equal(lerp(10, 20, 0.25), 12.5);
  assert.equal(smoothstep(0, 1, 0.5), 0.5);
  assert.equal(hash2D(-4, 12, 7), hash2D(-4, 12, 7));

  for (const value of [hash2D(0, 0), hash2D(-100, 57, 4), valueNoise2D(1.25, -9.75, 3)]) {
    assert.ok(value >= 0 && value < 1);
  }
  assert.notEqual(hash2D(3, 5, 1), hash2D(3, 5, 2));
  assert.throws(() => clamp(2, 3, 1), /minimum/);
  assert.throws(() => hash2D(Number.NaN, 0), /finite/);
});

test('procedural noise varies smoothly between grid points', async () => {
  const { valueNoise2D } = await import('../js/render-math.js');
  const before = valueNoise2D(4.999, 8, 12);
  const atGrid = valueNoise2D(5, 8, 12);
  assert.ok(Math.abs(before - atGrid) < 0.002);
});
