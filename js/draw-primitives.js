'use strict';

// Shared pixel-canvas primitives: shapes, paths, typography and deterministic tile variation.
// Classic script: functions intentionally share the game's global scope.

function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}

function line(x,y,w,h,c){rect(x,y,w,h,c)}

function text(t,x,y,c='#d8e8e8',size=7,align='left'){const readableSize=Math.max(7,size*1.25);ctx.fillStyle=c;ctx.font='bold '+readableSize+'px monospace';ctx.textAlign=align;ctx.fillText(t,x,y);ctx.textAlign='left'}

function poly(points,c){ctx.fillStyle=c;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fill()}

function noise(x,y){return ((x*17+y*31+x*y*7)%11)}
