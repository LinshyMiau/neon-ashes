export const W=320,T=16,cols=20;

// The playable Floodline footprint sits inside a larger fixed world. These dimensions
// never depend on orientation; the camera chooses which part of the world is visible.
export const WORLD_COLS=32,WORLD_ROWS=48;
export const WORLD_OFFSET_X=Math.floor((WORLD_COLS-cols)/2);
export const WORLD_OFFSET_Y=Math.floor((WORLD_ROWS-14)/2);
export const WORLD_WIDTH=WORLD_COLS*T,WORLD_HEIGHT=WORLD_ROWS*T;
export const WORLD_SPACE_VERSION=1;

export const canvas=document.getElementById('screen');
const stage=document.getElementById('stageWrap');
export const portraitLayout=window.matchMedia('(orientation: portrait)').matches;

// Viewport geometry is separate from world geometry. Tall screens show more of the
// same world; short screens use the camera to reveal it as the player moves.
const rawTallRows=portraitLayout?Math.max(24,Math.ceil((stage.clientHeight/Math.max(1,stage.clientWidth)*W)/T)):14;
export const rows=portraitLayout?rawTallRows:14;
export let H=rows*T;
export const ctx=canvas.getContext('2d');

// Render at 2× backing resolution so labels stay legible on modern phone screens.
// Drawing functions continue to use the original 320px logical coordinate system.
canvas.width=W*2;canvas.height=H*2;ctx.setTransform(2,0,0,2,0,0);
ctx.imageSmoothingEnabled=false;
// Fullscreen and address-bar changes resize the stage. Match the backing-store
// aspect ratio to its new box, rounded to one backing pixel. rows stays fixed
// because rooms and saves depend on it.
function fitCanvas(){
 if(!portraitLayout||!stage.clientWidth||!stage.clientHeight)return;
 const nextHeight=Math.max(24*T*2,Math.round(stage.clientHeight/stage.clientWidth*canvas.width));
 if(nextHeight===canvas.height)return;
 H=nextHeight/2;canvas.height=nextHeight;
 ctx.setTransform(2,0,0,2,0,0);ctx.imageSmoothingEnabled=false;
}
if(typeof ResizeObserver!=='undefined'&&document.getElementById('app'))new ResizeObserver(fitCanvas).observe(stage);
export const $=id=>document.getElementById(id);
