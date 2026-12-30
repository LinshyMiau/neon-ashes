import {ctx} from './config.js';
import {PALETTE,rgba} from './render-theme.js';

// Shared pixel-canvas primitives: shapes, paths, typography and deterministic tile variation.

export function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}

export function line(x,y,w,h,c){rect(x,y,w,h,c)}

export function text(t,x,y,c=PALETTE.text,size=7,align='left'){const readableSize=Math.max(7,size*1.25);ctx.fillStyle=c;ctx.font='bold '+readableSize+'px monospace';ctx.textAlign=align;ctx.fillText(t,x,y);ctx.textAlign='left'}

export function poly(points,c){ctx.fillStyle=c;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fill()}

// Reusable surface shading. Axis is 'x' for horizontal, otherwise vertical.
export function gradientRect(x,y,w,h,startColor,endColor,axis='y'){
 const horizontal=axis==='x';
 const gradient=ctx.createLinearGradient(x,y,horizontal?x+w:x,horizontal?y:y+h);
 gradient.addColorStop(0,startColor);gradient.addColorStop(1,endColor);
 ctx.save();ctx.fillStyle=gradient;
 ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
 ctx.restore();
}

const clamp01=value=>Math.max(0,Math.min(1,Number.isFinite(Number(value))?Number(value):0));

// A compact emissive core. Use for signs, lamps and small powered details.
export function glowRect(x,y,w,h,color,blur=4,alpha=0.85){
 const radius=Math.max(0,Number(blur)||0),strength=clamp01(alpha);
 if(!strength)return;
 ctx.save();ctx.globalAlpha=strength;ctx.shadowColor=color;ctx.shadowBlur=radius;
 ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
 ctx.restore();
}

// A soft local light with a bright centre and transparent falloff.
export function radialGlow(x,y,radius,color,alpha=0.72){
 const r=Number(radius),strength=clamp01(alpha);
 if(!Number.isFinite(r)||r<=0||!strength)return;
 const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
 gradient.addColorStop(0,rgba(color,strength));
 gradient.addColorStop(0.38,rgba(color,strength*0.32));
 gradient.addColorStop(1,rgba(color,0));
 ctx.save();ctx.globalCompositeOperation='screen';ctx.fillStyle=gradient;
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.restore();
}

// A restrained edge darkening layer for scene depth and focus.
export function vignette(width,height,alpha=0.42){
 const w=Number(width),h=Number(height),strength=clamp01(alpha);
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0||!strength)return;
 const cx=w/2,cy=h/2;
 const gradient=ctx.createRadialGradient(cx,cy,Math.min(w,h)*0.18,cx,cy,Math.max(w,h)*0.72);
 gradient.addColorStop(0,'rgba(0,0,0,0)');
 gradient.addColorStop(0.68,rgba(PALETTE.void,strength*0.35));
 gradient.addColorStop(1,rgba(PALETTE.void,strength));
 ctx.save();ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);ctx.restore();
}

export function noise(x,y){return ((x*17+y*31+x*y*7)%11)}

// Animation time is accumulated in seconds, independent of display refresh rate.
// Keep a frame counter for non-time-based render bookkeeping and tests.
export let frame=0;
export let animationTime=0;
export function advanceFrame(deltaSeconds=1/60){
 const delta=Number(deltaSeconds);
 if(!Number.isFinite(delta)||delta<0)throw new TypeError('Animation delta must be a non-negative finite number.');
 frame++;
 animationTime+=delta;
}
