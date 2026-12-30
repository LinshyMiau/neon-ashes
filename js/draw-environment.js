import {H,T,W,WORLD_COLS,WORLD_ROWS,ctx} from './config.js';
import {getCurrentDistrict} from './districts.js';
import {frame,noise,poly,rect,text,glowRect} from './draw-primitives.js';
import {drawTerraceHouse} from './draw-house.js';
import {PALETTE,paletteColor} from './render-theme.js';
import {drawMaterialSurface} from './draw-textures.js';
import {createBuildingPresentation,validateBuildingArchitecture,PROP_ARCHETYPES,PROP_KINDS} from './environment-archetypes.js';

const E = PALETTE.exterior;
const G = E.ground;
const B = E.buildings;
const P = E.props;
const S = E.streetscape;
const A = B.architecture;

export {PROP_KINDS};

function materialSeed(x,y,salt=0){
 return Math.floor(x*73856093+y*19349663+salt*83492791)>>>0;
}

function hash32(value){
 let n=Math.imul((value>>>0)^0x9e3779b9,0x85ebca6b);
 n^=n>>>13;
 n=Math.imul(n,0xc2b2ae35);
 return (n^(n>>>16))>>>0;
}

function positionHash(x,y,salt=0){
 return hash32(Math.imul(x+1,0x27d4eb2d)^Math.imul(y+1,0x165667b1)^salt);
}

// Screen-space atmospheric rain. Defaults preserve the original field/combat look.
export function drawRain(options = {}) {
 const defaultCount=Math.max(30,Math.floor(W*H/2400));
 const rawCount=Number(options.count ?? defaultCount);
 const speedX=Number(options.speedX ?? 2),speedY=Number(options.speedY ?? 3);
 const opacity=Number(options.opacity ?? 1);
 const length=Math.max(1,Math.min(18,Math.floor(Number(options.length??4))));
 const slant=Math.max(-8,Math.min(8,Number(options.slant??0)));
 c¶»§q«^