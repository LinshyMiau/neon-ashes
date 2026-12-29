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
  pixelSnap = true
} = {}) {
  const viewWidth = positive(viewportWidth, 'viewportWidth');
  const viewHeight = positive(viewportHeight, 'viewportHeight');
  const mapWidth = positive(worldWidth, 'worldWidth');
  const mapHeight = positive(worldHeight, 'worldHeight');
  const focusX = targetX === undefined ? mapWidth / 2 : finite(targetX, 'targetX');
  const focusY = targetY === undefined ? mapHeight / 2 : finite(targetY, 'targetY');

  // A smaller world is centred inside the viewport rather than pinned to a corner.
  const originX = mapWidth <= viewWidth
    ? (mapWidth - viewWidth) / 2
    : clamp(focusX - viewWidth / 2, 0, mapWidth - viewWidth);
  const originY = mapHeight <= viewHeight
    ? (mapHeight - viewHeight) / 2
    : clamp(focusY - viewHeight / 2, 0, mapHeight - viewHeight);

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
