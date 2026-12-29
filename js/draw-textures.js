// Pixel-friendly procedural surface details for asphalt, concrete and wet ground.
// Seeded patterns are stable across frames, reloads and devices.

import {ctx} from './config.js';
import {MATERIALS,PALETTE,rgba} from './render-theme.js';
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


// Apply a material profile to caller-owned geometry. Grain is deterministic and
// clipped to the requested rectangle; moisture only adds sheen when explicitly set.
export function drawMaterialSurface(x,y,width,height,options={}){
 const left=Number(x),top=Number(y),surfaceWidth=Number(width),surfaceHeight=Number(height);
 if(![left,top,surfaceWidth,surfaceHeight].every(Number.isFinite)){
  throw new TypeError('Material surface bounds must be finite.');
 }
 if(surfaceWidth<=0||surfaceHeight<=0)return {grainMarks:0,sheenMarks:0};
 const materialId=options.material||'asphalt';
 const material=MATERIALS[materialId];
 if(!material)throw new RangeError('Unknown surface material: '+String(materialId));
 const seed=Number(options.seed??0),opacity=Number(options.opacity??1),wetness=Number(options.wetness??0);
 if(!Number.isFinite(seed))throw new TypeError('Material surface seed must be finite.');
 if(!Number.isFinite(opacity)||!Number.isFinite(wetness)){
  throw new TypeError('Material opacity and wetness must be finite numbers.');
 }
 const alpha=clamp(opacity,0,1),moisture=clamp(wetness,0,1);
 if(!alpha)return {grainMarks:0,sheenMarks:0};
 let grainMarks=0,sheenMarks=0;
 ctx.save();
 try{
  ctx.beginPath();
  ctx.rect(left,top,surfaceWidth,surfaceHeight);
  ctx.clip();
  grainMarks=drawSurfaceGrain(left,top,surfaceWidth,surfaceHeight,{
   seed,spacing:material.grainSpacing,density:material.grainDensity,
   opacity:material.grainOpacity*alpha,colors:material.grainColors,
   maxLength:material.grainMaxLength
  });
  if(moisture>0&&material.sheenOpacity>0){
   const sheenCount=Math.min(48,Math.max(2,Math.floor(surfaceWidth*surfaceHeight/1800)));
   sheenMarks=drawWetStreaks(left,top,surfaceWidth,surfaceHeight,{
    seed:seed+97,count:sheenCount,
    opacity:material.sheenOpacity*moisture*alpha,
    color:material.sheenColor
   });
  }
 }finally{
  ctx.restore();
 }
 return {grainMarks,sheenMarks};
}

export function drawWetLightReflection(x, y, orientation, color, options = {}) {
  const centerX = Number(x), centerY = Number(y);
  if (![centerX, centerY].every(Number.isFinite)) throw new TypeError('Wet light reflection coordinates must be finite.');
  if (orientation !== 'horizontal' && orientation !== 'vertical') throw new RangeError('Wet light reflection orientation must be horizontal or vertical.');

  const count = Math.max(0, Math.min(12, Math.floor(Number(options.count ?? 4))));
  const length = Math.max(2, Math.min(96, Math.floor(Number(options.length ?? 28))));
  const spread = Math.max(1, Math.min(24, Math.floor(Number(options.spread ?? 6))));
  const opacity = clamp(options.opacity ?? 0.12, 0, 0.45);
  const seed = Number(options.seed ?? 0);
  if (!Number.isFinite(seed)) throw new TypeError('Wet light reflection seed must be finite.');
  if (!count || !opacity) return 0;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha *= opacity;
  for (let index = 0; index < count; index++) {
    const offset = Math.round((hash2D(index, 0, seed) - 0.5) * spread);
    const size = Math.max(1, Math.floor(length * (0.32 + hash2D(index, 1, seed) * 0.68)));
    const thickness = index === 0 ? 2 : 1;
    let gradient;
    if (orientation === 'vertical') {
      const top = centerY - size / 2;
      gradient = ctx.createLinearGradient(0, top, 0, top + size);
      gradient.addColorStop(0, 'rgba(0,0,0,0)');
      gradient.addColorStop(0.5, rgba(color, index === 0 ? 0.78 : 0.44));
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(Math.round(centerX + offset), Math.round(top), thickness, size);
    } else {
      const left = centerX - size / 2;
      gradient = ctx.createLinearGradient(left, 0, left + size, 0);
      gradient.addColorStop(0, 'rgba(0,0,0,0)');
      gradient.addColorStop(0.5, rgba(color, index === 0 ? 0.78 : 0.44));
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(Math.round(left), Math.round(centerY + offset), size, thickness);
    }
  }
  ctx.restore();
  return count;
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
