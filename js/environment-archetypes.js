// Reusable immutable kit-backed building archetypes and tile-local prop recipes.
function freeze(value){
 if(!value||typeof value!=='object'||Object.isFrozen(value))return value;
 Object.values(value).forEach(freeze);
 return Object.freeze(value);
}

export const BUILDING_ARCHETYPES=freeze({
 'rail-station':{
  style:'station',specialized:true,form:'building-kit',kitRecipe:'station',entranceSide:'south'
 },
 'kit-civic-office':{
  style:'station',form:'building-kit',kitRecipe:'civicOffice',entranceSide:'south'
 },
 'medical-clinic':{
  style:'clinic',form:'building-kit',kitRecipe:'clinic',entranceSide:'south'
 },
 'kit-residential-block':{
  style:'residential',form:'building-kit',kitRecipe:'residentialBlock',entranceSide:'south'
 },
 'records-annex':{
  style:'archive',form:'building-kit',kitRecipe:'archive',entranceSide:'south'
 },
 'closed-residential':{
  style:'residential',specialized:true,form:'building-kit',kitRecipe:'closedResidential',entranceSide:'south'
 },
 'closed-workshop':{
  style:'station',specialized:true,form:'building-kit',kitRecipe:'closedWorkshop',entranceSide:'south'
 },
 'closed-substation':{
  style:'archive',specialized:true,form:'building-kit',kitRecipe:'closedSubstation',entranceSide:'south'
 },
 'closed-market':{
  style:'clinic',specialized:true,form:'building-kit',kitRecipe:'closedMarket',entranceSide:'south'
 },
 'closed-storage':{
  style:'residential',specialized:true,form:'building-kit',kitRecipe:'closedStorage',entranceSide:'south'
 },
 'neon-shopfront':{
  style:'station',specialized:true,form:'building-kit',kitRecipe:'shopfront',entranceSide:'south'
 },
 'neon-motel':{
  style:'clinic',specialized:true,form:'building-kit',kitRecipe:'motel',entranceSide:'south'
 },
 'floodline-street-house':{
  style:'residential',specialized:true,form:'street-house',kitRecipe:'terraceHouse',entranceSide:'south'
 }
});

export const BUILDING_ARCHETYPE_IDS=Object.freeze(
 Object.keys(BUILDING_ARCHETYPES).filter(id=>!BUILDING_ARCHETYPES[id].specialized)
);

export const PROP_ARCHETYPES=freeze({
 planter:{elements:[
  {x:4,y:8,w:8,h:7,color:'exterior.props.planter'},
  {x:5,y:5,w:6,h:4,color:'exterior.props.foliage'},
  {x:7,y:2,w:3,h:5,color:'exterior.props.leafHighlight'}
 ]},
 container:{elements:[
  {x:3,y:7,w:10,h:8,color:'exterior.props.container'},
  {x:4,y:5,w:8,h:2,color:'exterior.props.containerHighlight'},
  {x:5,y:9,w:6,h:1,color:'exterior.props.containerShadow'}
 ]},
 vendingMachine:{elements:[
  {x:2,y:1,w:12,h:14,color:'exterior.props.vendingShadow'},
  {x:3,y:0,w:10,h:14,color:'exterior.props.vendingFrame'},
  {x:4,y:1,w:8,h:12,color:'exterior.props.vendingBody'},
  {x:5,y:2,w:6,h:6,color:'exterior.props.vendingGlass'},
  {x:5,y:9,w:6,h:3,color:'exterior.props.vendingPanel'},
  {x:6,y:13,w:4,h:1,color:'exterior.props.vendingSlot'},
  {x:11,y:10,w:1,h:1,color:'exterior.props.vendingButton'}
 ]},
 litSign:{elements:[
  {x:7,y:3,w:2,h:10,color:'exterior.props.pole'},
  {x:4,y:4,w:8,h:5,color:'exterior.props.signFrame'},
  {x:5,y:5,w:6,h:3,color:'exterior.props.signLight'}
 ]},
 crate:{elements:[
  {x:4,y:7,w:9,h:8,color:'exterior.props.crate'},
  {x:5,y:5,w:7,h:3,color:'exterior.props.crateTop'},
  {x:5,y:10,w:7,h:1,color:'exterior.props.crateShadow'}
 ]},
 relaySign:{elements:[
  {x:7,y:3,w:2,h:10,color:'exterior.props.markerPole'},
  {x:3,y:5,w:10,h:6,color:'exterior.props.markerBase'},
  {x:5,y:6,w:6,h:3,color:'exterior.props.markerLight'}
 ]}
});

export const PROP_KINDS=Object.freeze(Object.keys(PROP_ARCHETYPES));

export function resolveBuildingArchetype(building){
 if(!building||typeof building!=='object')throw new TypeError('Building must be an object.');
 const id=building.archetype;
 const archetype=BUILDING_ARCHETYPES[id];
 if(!archetype)throw new RangeError('Unknown or missing kit building archetype: '+String(id));
 if(building.style&&building.style!==archetype.style){
  throw new RangeError('Building style "'+building.style+'" does not match archetype "'+id+'".');
 }
 if(!archetype.kitRecipe||!['building-kit','street-house'].includes(archetype.form)){
  throw new RangeError('Building archetype "'+id+'" does not resolve to a kit recipe.');
 }
 return {id,...archetype};
}


function entranceSideFor(building){
 if(!building||typeof building!=='object')return null;
 const {x,y,w,h}=building;
 const point=building.door?.threshold;
 if(![x,y,w,h,point?.x,point?.y].every(Number.isSafeInteger))return null;
 if(point.x>=x&&point.x<x+w&&point.y===y-1)return 'north';
 if(point.x>=x&&point.x<x+w&&point.y===y+h)return 'south';
 if(point.y>=y&&point.y<y+h&&point.x===x-1)return 'west';
 if(point.y>=y&&point.y<y+h&&point.x===x+w)return 'east';
 return null;
}

// Specialized building forms declare their entrance edge in the architecture data.
// This prevents a visual recipe from accidentally drawing a ground-floor door on its roof.
export function validateBuildingArchitecture(building){
 const archetype=resolveBuildingArchetype(building);
 if(!archetype.entranceSide)throw new RangeError('Building archetype "'+archetype.id+'" must declare its entrance side.');
 const actualSide=entranceSideFor(building);
 if(actualSide!==archetype.entranceSide){
  throw new RangeError(
   'Building "'+String(building.id)+'" with archetype "'+archetype.id+
   '" requires a '+archetype.entranceSide+'-facing ground-level entrance.'
  );
 }
 const threshold=building.door.threshold,outside=building.door.outsideSpawn;
 const expectedOutside={
  north:{x:threshold.x,y:threshold.y-1},
  south:{x:threshold.x,y:threshold.y+1},
  west:{x:threshold.x-1,y:threshold.y},
  east:{x:threshold.x+1,y:threshold.y}
 }[actualSide];
 if(!outside||outside.x!==expectedOutside.x||outside.y!==expectedOutside.y){
  throw new RangeError('Building "'+String(building.id)+'" outsideSpawn must be one tile beyond its entrance.');
 }
 return true;
}
