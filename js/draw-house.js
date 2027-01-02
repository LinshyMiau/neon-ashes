// Compose the terrace-house recipe from independent pixel-sized building-kit parts.
import {ctx} from './config.js';
import {createTerraceHouseLayout} from './terrace-house-layout.js';
import {BUILDING_PART_REGISTRY,BUILDING_RECIPES,resolveBuildingKitTheme} from './building-kit.js';

export {BUILDING_RECIPES};

export function drawTerraceHouse(px,py,lit,width=80,height=64,doorColumn,houseVariant='standard',themeOverride=null){
 if(!Number.isFinite(px)||!Number.isFinite(py)){
  throw new RangeError('Terrace-house position must use finite logical-pixel coordinates.');
 }
 const layout=createTerraceHouseLayout(width,height,doorColumn,houseVariant);
 const recipe=BUILDING_RECIPES.terraceHouse;
 const theme=resolveBuildingKitTheme(recipe,themeOverride);
 // Preserve the caller's camera, alpha and compositing state. No whole-house scale.
 ctx.save();
 try{
  for(const partName of theme.parts){
   const part=BUILDING_PART_REGISTRY[partName];
   if(!part||typeof part.draw!=='function')throw new Error('Unknown terrace-house kit part: '+partName);
   part.draw(px,py,lit,layout,recipe,undefined,theme);
  }
 }finally{
  ctx.restore();
 }
}
