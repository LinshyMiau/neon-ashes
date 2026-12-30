// Pure descriptor contract. Keep this module free of DOM, canvas and gameplay imports.
export const DISTRICT_SCHEMA_VERSION=1;

const COLLECTIONS=['buildings','props','relays','hostiles','exits','milestones'];
const ID_COLLECTIONS=['buildings','relays','hostiles','exits','milestones'];

function record(value,path){
 if(!value||typeof value!=='object'||Array.isArray(value))throw new TypeError(path+' must be an object.');
 return value;
}
function label(value,path){
 if(typeof value!=='string'||!value.trim())throw new TypeError(path+' must be a non-empty string.');
 return value;
}
function integer(value,path,{min=0}={}){
 if(!Number.isSafeInteger(value)||value<min)throw new TypeError(path+' must be an integer greater than or equal to '+min+'.');
 return value;
}
function identifier(value,path){
 if(typeof value==='string'&&value.trim())return String(value);
 if(typeof value==='number'&&Number.isSafeInteger(value))return String(value);
 throw new TypeError(path+' must be a non-empty string or safe integer.');
}
function position(value,path){
 record(value,path);
 return {
  x:integer(value.x,path+'.x'),
  y:integer(value.y,path+'.y')
 };
}
function insideWorld(point,bounds,path){
 if(point.x<0||point.y<0||point.x>=bounds.cols||point.y>=bounds.rows){
  throw new RangeError(path+' must be inside the '+bounds.cols+'×'+bounds.rows+' world.');
 }
 return point;
}
function insideMovementBounds(point,bounds,path){
 if(point.x<bounds.x||point.y<bounds.y||
    point.x>=bounds.x+bounds.width||point.y>=bounds.y+bounds.height){
  throw new RangeError(path+' must be inside district movementBounds.');
 }
 return point;
}
function rectangle(value,path,bounds){
 record(value,path);
 const x=integer(value.x,path+'.x');
 const y=integer(value.y,path+'.y');
 const width=integer(value.w,path+'.w',{min:1});
 const height=integer(value.h,path+'.h',{min:1});
 if(x+width>bounds.cols||y+height>bounds.rows){
  throw new RangeError(path+' must fit inside the world bounds.');
 }
 return {x,y,width,height};
}
function uniqueIds(items,path){
 const seen=new Set();
 items.forEach((item,index)=>{
  record(item,path+'['+index+']');
  const id=identifier(item.id,path+'['+index+'].id');
  if(seen.has(id))throw new RangeError(path+' contains duplicate ID "'+id+'".');
  seen.add(id);
 });
}

function validateStreetScene(scene,bounds){
 if(scene===undefined||scene===null)return;
 record(scene,'district.streetScene');
 const rectangles=['facades','sidewalks','paths','crossings','puddles','hazardStripes'];
 for(const key of rectangles){
  const items=scene[key]??[];
  if(!Array.isArray(items))throw new TypeError('district.streetScene.'+key+' must be an array.');
  const seen=new Set();
  items.forEach((item,index)=>{
   const path='district.streetScene.'+key+'['+index+']';
   const area=rectangle(item,path,bounds);
   if(key==='facades'){
    const id=identifier(item.id,path+'.id');
    if(seen.has(id))throw new RangeError('district.streetScene.facades contains duplicate ID "'+id+'".');
    seen.add(id);
    label(item.style,path+'.style');
    if(!['station','clinic','residential','archive'].includes(item.style))throw new RangeError(path+'.style must name a supported exterior building style.');
    if(item.label!==undefined)label(item.label,path+'.label');
    if(item.accent!==undefined)label(item.accent,path+'.accent');
    if(item.doorOffset!==undefined&&(!Number.isFinite(Number(item.doorOffset))||Math.abs(Number(item.doorOffset))>area.width*8))throw new RangeError(path+'.doorOffset must be a finite offset inside the facade.');
   }
   if(key==='sidewalks'&&item.roadEdge!==undefined&&!['north','south'].includes(item.roadEdge))throw new RangeError(path+'.roadEdge must be north or south.');
   if(key==='puddles'&&item.tint!==undefined)label(item.tint,path+'.tint');
   if(key==='hazardStripes'){
    const id=identifier(item.id,path+'.id');
    if(seen.has(id))throw new RangeError('district.streetScene.hazardStripes contains duplicate ID "'+id+'".');
    seen.add(id);
   }
  });
 }
 for(const key of ['drains','lights','manholes','hydrants','utilityPoles']){
  const items=scene[key]??[];
  if(!Array.isArray(items))throw new TypeError('district.streetScene.'+key+' must be an array.');
  const seen=new Set();
  items.forEach((item,index)=>{
   const path='district.streetScene.'+key+'['+index+']';
   insideWorld(position(item,path),bounds,path);
   const id=identifier(item.id,path+'.id');
   if(seen.has(id))throw new RangeError('district.streetScene.'+key+' contains duplicate ID "'+id+'".');
   seen.add(id);
   if(key==='lights'&&item.color!==undefined)label(item.color,path+'.color');
  });
 }
 const poles=scene.utilityPoles??[];
 const poleIds=new Set(poles.map(pole=>identifier(pole.id,'district.streetScene.utilityPoles.id')));
 const wires=scene.utilityWires??[];
 if(!Array.isArray(wires))throw new TypeError('district.streetScene.utilityWires must be an array.');
 const wireIds=new Set();
 wires.forEach((wire,index)=>{
  const path='district.streetScene.utilityWires['+index+']';
  record(wire,path);
  const id=identifier(wire.id,path+'.id');
  if(wireIds.has(id))throw new RangeError('district.streetScene.utilityWires contains duplicate ID "'+id+'".');
  wireIds.add(id);
  const from=identifier(wire.from,path+'.from');
  const to=identifier(wire.to,path+'.to');
  if(!poleIds.has(from))throw new RangeError(path+'.from must reference a declared utility pole.');
  if(!poleIds.has(to))throw new RangeError(path+'.to must reference a declared utility pole.');
  if(from===to)throw new RangeError(path+' must connect two different utility poles.');
  const slot=integer(wire.slot,path+'.slot');
  if(slot>1)throw new RangeError(path+'.slot must be 0 or 1.');
  const sag=integer(wire.sag,path+'.sag');
  if(sag>24)throw new RangeError(path+'.sag must not exceed 24 pixels.');
 });
}

function normalizeDescriptor(source){
 const name=label(source.name,'district.name');
 const map=source.map==null?{}:record(source.map,'district.map');
 const world=record(source.world,'district.world');
 const collections={};
 for(const key of COLLECTIONS){
  const value=source[key]??[];
  if(!Array.isArray(value))throw new TypeError('district.'+key+' must be an array.');
  collections[key]=[...value];
 }
 const roads=map.roads??[];
 if(!Array.isArray(roads))throw new TypeError('district.map.roads must be an array.');
 return {
  ...source,
  schemaVersion:source.schemaVersion??DISTRICT_SCHEMA_VERSION,
  chapter:source.chapter??1,
  header:source.header??name.toUpperCase(),
  world:{
   ...world,
   movementBounds:world.movementBounds?{...world.movementBounds}:world.movementBounds
  },
  entry:source.entry,
  map:{...map,title:map.title??name.toUpperCase()+' // MAP',roads:[...roads]},
  rendering:source.rendering??{},
  ...collections
 };
}

export function validateDistrictDescriptor(input){
 const district=record(input,'district');
 label(district.id,'district.id');
 label(district.name,'district.name');
 integer(district.schemaVersion,'district.schemaVersion',{min:1});
 if(district.schemaVersion!==DISTRICT_SCHEMA_VERSION){
  throw new RangeError('district.schemaVersion must be '+DISTRICT_SCHEMA_VERSION+'.');
 }
 integer(district.chapter,'district.chapter',{min:1});
 label(district.header,'district.header');

 const world=record(district.world,'district.world');
 const bounds={
  cols:integer(world.cols,'district.world.cols',{min:1}),
  rows:integer(world.rows,'district.world.rows',{min:1})
 };
 const movement=record(world.movementBounds,'district.world.movementBounds');
 const movementBounds={
  x:integer(movement.x,'district.world.movementBounds.x'),
  y:integer(movement.y,'district.world.movementBounds.y'),
  width:integer(movement.width,'district.world.movementBounds.width',{min:1}),
  height:integer(movement.height,'district.world.movementBounds.height',{min:1})
 };
 if(movementBounds.x+movementBounds.width>bounds.cols||
    movementBounds.y+movementBounds.height>bounds.rows){
  throw new RangeError('district.world.movementBounds must fit inside the world.');
 }
 const entry=insideWorld(position(district.entry,'district.entry'),bounds,'district.entry');
 insideMovementBounds(entry,movementBounds,'district.entry');

 record(district.rendering,'district.rendering');
 validateStreetScene(district.streetScene,bounds);
 const map=record(district.map,'district.map');
 label(map.title,'district.map.title');
 if(!Array.isArray(map.roads))throw new TypeError('district.map.roads must be an array.');
 map.roads.forEach((road,index)=>{
  const path='district.map.roads['+index+']';
  rectangle(road,path,bounds);
  if(road.material!==undefined)label(road.material,path+'.material');
  for(const key of ['wetness','textureOpacity','lightResponse']){
   if(road[key]!==undefined&&(!Number.isFinite(Number(road[key]))||Number(road[key])<0||Number(road[key])>1)){
    throw new RangeError(path+'.'+key+' must be between 0 and 1.');
   }
  }
  if(road.seed!==undefined&&!Number.isFinite(Number(road.seed))){
   throw new TypeError(path+'.seed must be finite.');
  }
 });

 COLLECTIONS.forEach(key=>{
  if(!Array.isArray(district[key]))throw new TypeError('district.'+key+' must be an array.');
 });
 ID_COLLECTIONS.forEach(key=>uniqueIds(district[key],'district.'+key));

 const lootIds=new Set();
 district.buildings.forEach((building,index)=>{
  const path='district.buildings['+index+']';
  rectangle(building,path,bounds);
  if(building.archetype!==undefined)label(building.archetype,path+'.archetype');
  const door=record(building.door,path+'.door');
  const threshold=insideWorld(position(door.threshold,path+'.door.threshold'),bounds,path+'.door.threshold');
  const outsideSpawn=insideWorld(position(door.outsideSpawn,path+'.door.outsideSpawn'),bounds,path+'.door.outsideSpawn');
  insideMovementBounds(threshold,movementBounds,path+'.door.threshold');
  insideMovementBounds(outsideSpawn,movementBounds,path+'.door.outsideSpawn');
  if(building.room){
   position(door.insideSpawn,path+'.door.insideSpawn');
   position(door.insideExit,path+'.door.insideExit');
   if(building.room.loot){
    const loot=record(building.room.loot,path+'.room.loot');
    const lootId=identifier(loot.id,path+'.room.loot.id');
    if(lootIds.has(lootId))throw new RangeError('district.buildings contains duplicate loot ID "'+lootId+'".');
    lootIds.add(lootId);
    position(loot,path+'.room.loot');
   }
  }
 });
 district.props.forEach((prop,index)=>{
  const path='district.props['+index+']';
  insideWorld(position(prop,path),bounds,path);
  label(prop.kind,path+'.kind');
 });
 district.relays.forEach((relay,index)=>{
  const path='district.relays['+index+']';
  insideMovementBounds(insideWorld(position(relay,path),bounds,path),movementBounds,path);
  label(relay.name,path+'.name');
 });
 district.hostiles.forEach((hostile,index)=>{
  const path='district.hostiles['+index+']';
  insideMovementBounds(insideWorld(position(hostile,path),bounds,path),movementBounds,path);
  label(hostile.enemy,path+'.enemy');
 });
 district.exits.forEach((exit,index)=>{
  const path='district.exits['+index+']';
  insideMovementBounds(insideWorld(position(exit.position,path+'.position'),bounds,path+'.position'),movementBounds,path+'.position');
  if(exit.trigger?.area){
   const area=rectangle(exit.trigger.area,path+'.trigger.area',bounds);
   if(area.x<movementBounds.x||area.y<movementBounds.y||
      area.x+area.width>movementBounds.x+movementBounds.width||
      area.y+area.height>movementBounds.y+movementBounds.height){
    throw new RangeError(path+'.trigger.area must fit inside district movementBounds.');
   }
  }
  else if(exit.trigger)position(exit.trigger,path+'.trigger');
  else throw new TypeError(path+'.trigger must be configured.');
 });
 district.milestones.forEach((milestone,index)=>{
  label(milestone.event,'district.milestones['+index+'].event');
 });
 return true;
}

export function defineDistrictDescriptor(source){
 record(source,'district');
 const district=normalizeDescriptor(source);
 validateDistrictDescriptor(district);
 return district;
}
