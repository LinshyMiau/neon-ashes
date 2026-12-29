// Pure world-to-screen camera calculations. Coordinates are logical canvas pixels.
// The returned offset is suitable for ctx.translate(camera.offsetX, camera.offsetY).

import {clamp} from './render-math.js';

function finite(value, name) {
  const number = Number(value);
  if (!Number.isFinite(number)) throw new TypeError(name + ' must be finite.');
  return number;
}

function positive(value, name) {
  const number = finite(value, name);
  if (number <= 0) throw new RangeError(name + ' must be greater than zero.');
  return number;
}

export function createCamera({
  viewportWidth,
  viewportHeight,
  worldWidth,
  worldHeight,
  targetX,
  targetY,
  anchorX = 0.5,
  anchorY = 0.5,
  pixelSnap = true
} = {}) {
  const viewWidth = positive(viewportWidth, 'viewportWidth');
  const viewHeight = positive(viewportHeight, 'viewportHeight');
  const mapWidth = positive(worldWidth, 'worldWidth');
  const mapHeight = positive(worldHeight, 'worldHeight');
  const focusX = targetX === undefined ? mapWidth / 2 : finite(targetX, 'targetX');
  const focusY = targetY === undefined ? mapHeight / 2 : finite(targetY, 'targetY');
  const frameX = finite(anchorX, 'anchorX');
  const frameY = finite(anchorY, 'anchorY');
  if (frameX < 0 || frameX > 1 || frameY < 0 || frameY > 1) {
    throw new RangeError('Camera anchors must be between zero and one.');
  }

  // A smaller world is centred inside the viewport rather than pinned to a corner.
  // Larger worlds place the focus at a configurable viewport fraction, not
  // necessarily the centre. This lets a follow camera leave more space ahead.
  const originX = mapWidth <= viewWidth
    ? (mapWidth - viewWidth) / 2
    : clamp(focusX - viewWidth * frameX, 0, mapWidth - viewWidth);
  const originY = mapHeight <= viewHeight
    ? (mapHeight - viewHeight) / 2
    : clamp(focusY - viewHeight * frameY, 0, mapHeight - viewHeight);

  const cameraX = pixelSnap ? Math.round(originX) : originX;
  const cameraY = pixelSnap ? Math.round(originY) : originY;
  const offsetX = -cameraX;
  const offsetY = -cameraY;

  const worldToScreen = (x, y) => ({
    x: finite(x, 'world x') + offsetX,
    y: finite(y, 'world y') + offsetY
  });
  const screenToWorld = (x, y) => ({
    x: finite(x, 'screen x') - offsetX,
    y: finite(y, 'screen y') - offsetY
  });
  const isOnScreen = (x, y) => {
    const point = {x: finite(x, 'screen x'), y: finite(y, 'screen y')};
    return point.x >= 0 && point.y >= 0 &&
      point.x < viewWidth && point.y < viewHeight;
  };

  const visibleLeft = Math.max(0, cameraX);
  const visibleTop = Math.max(0, cameraY);
  const visibleRight = Math.min(mapWidth, cameraX + viewWidth);
  const visibleBottom = Math.min(mapHeight, cameraY + viewHeight);

  return Object.freeze({
    x: cameraX,
    y: cameraY,
    offsetX,
    offsetY,
    pixelSnap: Boolean(pixelSnap),
    anchor: Object.freeze({x: frameX, y: frameY}),
    focus: Object.freeze({x: focusX, y: focusY}),
    viewport: Object.freeze({width: viewWidth, height: viewHeight}),
    world: Object.freeze({width: mapWidth, height: mapHeight}),
    visibleWorldRect: Object.freeze({
      x: visibleLeft,
      y: visibleTop,
      width: Math.max(0, visibleRight - visibleLeft),
      height: Math.max(0, visibleBottom - visibleTop)
    }),
    worldToScreen,
    screenToWorld,
    isOnScreen
  });
}


// Follow an actor while allowing the view to look ahead of their facing direction.
// lookAheadX/Y are world-pixel offsets added to the actor's position; the actor
// consequently appears just behind the chosen screen anchor.
export function createFollowCamera({
  viewportWidth,
  viewportHeight,
  worldWidth,
  worldHeight,
  actorX,
  actorY,
  lookAheadX = 0,
  lookAheadY = 0,
  anchorX = 0.5,
  anchorY = 0.55,
  pixelSnap = true
} = {}) {
  const focusX = finite(actorX, 'actorX') + finite(lookAheadX, 'lookAheadX');
  const focusY = finite(actorY, 'actorY') + finite(lookAheadY, 'lookAheadY');
  return createCamera({
    viewportWidth, viewportHeight, worldWidth, worldHeight,
    targetX: focusX, targetY: focusY, anchorX, anchorY, pixelSnap
  });
}
