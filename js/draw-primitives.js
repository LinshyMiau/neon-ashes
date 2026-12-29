import {ctx} from './config.js';

// Shared pixel-canvas primitives: shapes, paths, typography and deterministic tile variation.

export function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}

export function line(x,y,w,h,c){rect(x,y,w,h,c)}

export function text(t,x,y,c='#d8e8e8',size=7,align='left'){const readableSize=Math.max(7,size*1.25);ctx.fillStyle=c;ctx.font='bold '+readableSize+'px monospace';ctx.textAlign=align;ctx.fillText(t,x,y);ctx.textAlign='left'}

export function poly(points,c){ctx.fillStyle=c;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fill()}

export function noise(x,y){return ((x*17+y*31+x*y*7)%11)}

// Animation frame counter, advanced by the main loop.
export let frame=0;
export function advanceFrame(){frame++}
