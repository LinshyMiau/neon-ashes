export const W=320,T=16,cols=20;
export const canvas=document.getElementById('screen');
const stage=document.getElementById('stageWrap');
export const portraitLayout=window.matchMedia('(orientation: portrait)').matches;
// Derive the internal pixel height from the real scene viewport. This reveals more map rows
// on tall screens instead of stretching the artwork or leaving half of the scene area empty.
const rawTallRows=portraitLayout?Math.max(24,Math.ceil((stage.clientHeight/Math.max(1,stage.clientWidth)*W)/T)):14;
export const rows=portraitLayout?rawTallRows:14,H=rows*T,MAP_OFFSET=portraitLayout?Math.floor((rows-14)/2):0;
export const ctx=canvas.getContext('2d');
// Render at 2× backing resolution so labels stay legible on modern phone screens.
// Drawing functions continue to use the original 320px logical coordinate system.
canvas.width=W*2;canvas.height=H*2;ctx.setTransform(2,0,0,2,0,0);
ctx.imageSmoothingEnabled=false;
export const $=id=>document.getElementById(id);
