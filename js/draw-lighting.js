// Shared scene-lighting compositor. Call after scene geometry and actors have rendered.
// All coordinates and radii use the renderer's logical canvas pixel space.

import {ctx} from './config.js';
import {MATERIALS,PALETTE,rgba} from './render-theme.js';
import {clamp} from './render-math.js';
import {radialGlow, vignette as drawVignette} from './draw-primitives.js';

export function drawLightingPass({
  width,
  height,
  ambientColor = PALETTE.void,
  ambientOpacity = 0,
  lights = [],
  surfaces = [],
  vignetteOpacity = 0
} = {}) {
  const w = Number(width), h = Number(height);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
    throw new RangeError('Lighting pass width and height must be positive finite values.');
  }
  if (!Array.isArray(lights)) throw new TypeError('Lighting pass lights must be an array.');
  if (!Array.isArray(surfaces)) throw new TypeError('Lighting pass surfaces must be an array.');

  const normalizedSurfaces = surfaces.map(surface => {
    if (!surface || typeof surface !== 'object') throw new TypeError('Each lit surface must be an object.');
    const x = Number(surface.x), y = Number(surface.y);
    const surfaceWidth = Number(surface.width), surfaceHeight = Number(surface.height);
    if (![x,y,surfaceWidth,surfaceHeight].every(Number.isFinite) || surfaceWidth <= 0 || surfaceHeight <= 0) {
      throw new RangeError('Lit surface bounds must be positive finite values.');
    }
    const material = MATERIALS[surface.material];
    if (!material) throw new RangeError('Unknown lit surface material: ' + String(surface.material));
    return {
      x,y,width:surfaceWidth,height:surfaceHeight,material,
      wetness:clamp(surface.wetness ?? 0,0,1),
      response:clamp(surface.response ?? 1,0,1)
    };
  });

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
    const color = light.color || PALETTE.neonCyan;
    radialGlow(x, y, radius, color, intensity);
    renderedLights++;

    // Broad light still affects the scene. This weaker response is constrained
    // to each surface, with roughness and moisture controlling its appearance.
    for (const surface of normalizedSurfaces) {
      const material = surface.material;
      const strength = material.reflectivity * surface.response * (0.24 + surface.wetness * 0.76);
      if (strength < 0.012) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(surface.x,surface.y,surface.width,surface.height);
      ctx.clip();
      radialGlow(
        x,y,
        radius*(0.72+material.roughness*0.38),
        color,
        intensity*strength*0.58
      );
      ctx.restore();
    }
  }

  if (edgeDarkening > 0) drawVignette(w, h, edgeDarkening);
  return renderedLights;
}
