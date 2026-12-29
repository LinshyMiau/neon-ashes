// Shared scene-lighting compositor. Call after scene geometry and actors have rendered.
// All coordinates and radii use the renderer's logical canvas pixel space.

import {ctx} from './config.js';
import {PALETTE, rgba} from './render-theme.js';
import {clamp} from './render-math.js';
import {radialGlow, vignette as drawVignette} from './draw-primitives.js';

export function drawLightingPass({
  width,
  height,
  ambientColor = PALETTE.void,
  ambientOpacity = 0,
  lights = [],
  vignetteOpacity = 0
} = {}) {
  const w = Number(width), h = Number(height);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
    throw new RangeError('Lighting pass width and height must be positive finite values.');
  }
  if (!Array.isArray(lights)) throw new TypeError('Lighting pass lights must be an array.');

  const ambient = clamp(ambientOpacity, 0, 1);
  const edgeDarkening = clamp(vignetteOpacity, 0, 1);
  if (ambient > 0) {
    ctx.save();
    ctx.fillStyle = rgba(ambientColor, ambient);
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  let renderedLights = 0;
  for (const light of lights) {
    if (!light || typeof light !== 'object') continue;
    const x = Number(light.x), y = Number(light.y), radius = Number(light.radius);
    if (![x, y, radius].every(Number.isFinite) || radius <= 0) continue;
    const intensity = clamp(light.intensity ?? 0.68, 0, 1);
    radialGlow(x, y, radius, light.color || PALETTE.neonCyan, intensity);
    renderedLights++;
  }

  if (edgeDarkening > 0) drawVignette(w, h, edgeDarkening);
  return renderedLights;
}
