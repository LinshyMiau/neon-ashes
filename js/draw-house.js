// Compose the terrace-house recipe from independent pixel-sized building-kit parts.
import {ctx} from './config.js';
import {createTerraceHouseLayout} from './terrace-house-layout.js';
import {BUILDING_KIT_PARTS,BUILDING_RECIPES} from './building-kit.js';

export {BUILDING_RECIPES};

export function drawTerraceHouse(px,py,lit,width=80,height=64,doorColumn,houseVariant='standard'){
 if(!Number.isFinite(px)||!Number.isFinite(py)){
  throw new RangeError('Terrace-house position must use finite logical-pixel coordinates.');
 }
 const layout=createTerraceHouseLayout(width,height,doorColumn,houseVariant);
 const recipe=BUILDING_RECIPES.terraceHouse;
 // Preserve the caller's camera, alpha and compositing state. No whole-house scale.
 ctx.save();
 try{
  for(const partName of recipe.parts){
   const drawPart=BUILDING_KIT_PARTS[partName];
   if(typeof drawPart!=='function')throw new Error('Unknown terrace-house kit part: '+partName);
   drawPart(px,py,lit,layout,recipe);
  }
 }finally{
  ctx.restore();
 }
}
