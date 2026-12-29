// Pixel-friendly procedural surface details for asphalt, concrete and wet ground.
// Seeded patterns are stable across frames, reloads and devices.

import {ctx} from './config.js';
import {PALETTE} from './render-theme.js';
import {clamp, hash2D} from './render-math.js';

export function drawSurfaceGrain(x, y, width, height, options = {}) {
  const left = Number(x), top = Number(y), areaWidth = Number(width), areaHeight = Number(height);
  if (![left, top, areaWidth, areaHeight].every(Number.isFinite)) {
    throw new TypeError('Surface bounds must be finite.');
  }
  if (areaWidth <= 0 || areaHeight <= 0) return 0;

  const spacing = Math.max(1, Math.floor(Number(options.spacing ?? 4)));
  const density = clamp(options.density ?? 0.16, 0, 1);
  const opacity = clamp(options.opacity ?? 0.34, 0, 1);
  const seed = Number(options.seed ?? 0);
  const maxLength = Math.max(1, Math.floor(Number(options.maxLength ?? 3)));
  const colors = Array.isArray(options.colors) && options.colors.length
    ? options.colors
    : [PALETTE.asphaltHighlight, PALETTE.asphaltGrit];
  if (!Number.isFinite(seed)) throw new TypeError('Texture seed must be finite.');
  if (!Number.isFinite(maxLength)) throw new TypeError('Texture maxLength must be finite.');
  if (!opacity || !density) return 0;

  const startCellX = Math.floor(left / spacing);
  const startCellY = Math.floor(top / spacing);
  const columns = Math.ceil(areaWidth / spacing);
  const rows = Math.ceil(areaHeight / spacing);
  let marks = 0;

  ctx.save();
  ctx.globalAlpha *= opacity;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const cellX = startCellX + column;
      const cellY = startCellY + row;
      if (hash2D(cellX, cellY, seed) >= density) continue;

      const offsetX = Math.floor(hash2D(cellX, cellY, seed + 1) * spacing);
      const offsetY = Math.floor(hash2D(cellX, cellY, seed + 2) * spacing);
      const px = Math.floor(left + column * spacing + offsetX);
      const py = Math.floor(top + row * spacing + offsetY);
      const horizontal = hash2D(cellX, cellY, seed + 3) > 0.28;
      const length = 1 + Math.floor(hash2D(cellX, cellY, seed + 4) * maxLength);
      const colorIndex = Math.floor(hash2D(cellX, cellY, seed + 5) * colors.length);

      if (px < left || py < top || px >= left + areaWidth || py >= top + areaHeight) continue;
      ctx.fillStyle = colors[colorIndex];
      ctx.fillRect(px, py, horizontal ? length : 1, horizontal ? 1 : length);
      marks++;
    }
  }
  ctx.restore();
  return marks;
}

export function drawWetStreaks(x, y, width, height, options = {}) {
  const left = Number(x), top = Number(y), areaWidth = Number(width), areaHeight = Number(height);
  if (![left, top, areaWidth, areaHeight].every(Number.isFinite)) {
    throw new TypeError('Wet reflection bounds must be finite.');
  }
  if (areaWidth <= 0 || areaHeight <= 0) return 0;

  const count = Math.max(0, Math.min(512, Math.floor(Number(options.count ?? 8))));
  const opacity = clamp(options.opacity ?? 0.2, 0, 1);
  const seed = Number(options.seed ?? 0);
  const color = options.color || PALETTE.glassReflection;
  if (!Number.isFinite(seed)) throw new TypeError('Reflection seed must be finite.');
  if (!opacity || !count) return 0;

  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.fillStyle = color;
  for (let index = 0; index < count; index++) {
    const px = Math.floor(left + hash2D(index, 0, seed) * areaWidth);
    const py = Math.floor(top + hash2D(index, 1, seed) * areaHeight);
    const length = Math.max(1, Math.floor(areaWidth * (0.025 + hash2D(index, 2, seed) * 0.16)));
    ctx.fillRect(px, py, Math.min(length, left + areaWidth - px), 1);
  }
  ctx.restore();
  return count;
}
