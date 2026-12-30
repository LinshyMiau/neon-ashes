// Shared scene-lighting compositor. Call after scene geometry and actors have rendered.
// All coordinates and radii use the renderer's logical canvas pixel space.

import {ctx} from './config.js';
import {MATERIALS,PALETTE, rgba} from './render-theme.js';
import {clamp} from './render-math.js';
import {animationTime, radialGlow, vignette as drawVignette} from './draw-primitives.js';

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
  const normalizedSurfaces=surfaces.map(surface=>{
    if(!surface||typeof surface!=='object')throw new TypeError('Each lit surface must be an object.');
    const x=Number(surface.x),y=Number(surface.y);
    const surfaceWidth=Number(surface.width),surfaceHeight=Number(surface.height);
    const wetness=Number(surface.wetness??0),response=Number(surface.response??1);
    if(![x,y,surfaceWidth,surfaceHeight,wetness,response].every(Number.isFinite)||
       surfaceWidth<=0||surfaceHeight<=0){
      throw new RangeError('Lit surface bounds, wetness and response must be finite; dimensions must be positive.');
    }
    const material=MATERIALS[surface.material];
    if(!material)throw new RangeError('Unknown lit surface material: '+String(surface.material));
    const boundedWetness=clamp(wetness,0,1),boundedResponse=clamp(response,0,1);
    const strength=material.reflectivity*(0.38+0.62*(1-material.roughness))*
      (0.55+0.45*boundedWetness)*boundedResponse;
    return {x,y,width:surfaceWidth,height:surfaceHeight,material,
      wetness:boundedWetness,response:boundedResponse,strength};
  }).filter(surface=>
    surface.strength>=0.008&&surface.x+surface.width>0&&surface.y+surface.height>0&&
    surface.x<w&&surface.y<h
  );

  const ambient = clamp(ambientOpacity, 0, 1);
  const edgeDarkening = clamp(vignetteOpacity, 0, 1);
  if (ambient > 0) {
    ctx.save();
    ctx.fillStyle = rgba(ambientColor, ambient);
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  let renderedLights = 0;
  for (let index = 0; index < lights.length; index++) {
    const light = lights[index];
    if (!light || typeof light !== 'object') continue;
    const x = Number(light.x), y = Number(light.y), radius = Number(light.radius);
    if (![x, y, radius].every(Number.isFinite) || radius <= 0) continue;

    const baseIntensity = clamp(light.intensity ?? 0.68, 0, 1);
    const pulse = clamp(light.pulse ?? 0, 0, 0.3);
    const pulseSpeed = clamp(light.pulseSpeed ?? 0.035, 0, 0.2);
    const phase = Number.isFinite(Number(light.phase)) ? Number(light.phase) : index * 1.7;
    const intensity = clamp(baseIntensity * (1 + Math.sin(animationTime * 60 * pulseSpeed + phase) * pulse), 0, 1);
    const haloScale = clamp(light.haloScale ?? 1.55, 1, 3);
    const haloOpacity = clamp(light.haloOpacity ?? 0.12, 0, 0.35);
    const color = light.color || PALETTE.neonCyan;
    const outerRadius=radius*(haloOpacity>0&&haloScale>1?haloScale:1);
    if(x+outerRadius<=0||y+outerRadius<=0||x-outerRadius>=w||y-outerRadius>=h)continue;

    if (haloOpacity > 0 && haloScale > 1) {
      radialGlow(x, y, radius * haloScale, color, intensity * haloOpacity);
    }
    radialGlow(x, y, radius, color, intensity);
    // Only clip a material response when this light can touch the visible surface.
    for(const surface of normalizedSurfaces){
      const material=surface.material;
      const surfaceRadius=radius*(0.72+material.roughness*0.38);
      const nearestX=Math.max(surface.x,Math.min(x,surface.x+surface.width));
      const nearestY=Math.max(surface.y,Math.min(y,surface.y+surface.height));
      const dx=x-nearestX,dy=y-nearestY;
      if(dx*dx+dy*dy>surfaceRadius*surfaceRadius)continue;
      ctx.save();
      try{
        ctx.beginPath();
        ctx.rect(surface.x,surface.y,surface.width,surface.height);
        ctx.clip();
        radialGlow(x,y,surfaceRadius,color,intensity*surface.strength*0.55);
      }finally{
        ctx.restore();
      }
    }
    renderedLights++;
  }

  if (edgeDarkening > 0) drawVignette(w, h, edgeDarkening);
  return renderedLights;
}

// A low-contrast screen-space mist band makes distant surfaces recede without
// washing out sprites, interface text or the brighter neon light sources.
export function drawAtmospherePass({
  width,
  height,
  hazeColor = PALETTE.exterior.weather.haze,
  hazeOpacity = 0,
  horizon = 0.42
} = {}) {
  const w = Number(width), h = Number(height);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
    throw new RangeError('Atmosphere pass width and height must be positive finite values.');
  }
  const opacity = clamp(hazeOpacity, 0, 0.3);
  const horizonRatio = clamp(horizon, 0.15, 0.85);
  if (opacity <= 0) return false;

  const startY = h * horizonRatio;
  const gradient = ctx.createLinearGradient(0, startY, 0, h);
  gradient.addColorStop(0, rgba(hazeColor, 0));
  gradient.addColorStop(0.28, rgba(hazeColor, opacity * 0.22));
  gradient.addColorStop(0.72, rgba(hazeColor, opacity));
  gradient.addColorStop(1, rgba(hazeColor, opacity * 0.3));

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = gradient;
  ctx.fillRect(0, startY, w, h - startY);
  ctx.restore();
  return true;
}
