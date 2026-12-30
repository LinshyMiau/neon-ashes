import {BUILDING_ARCHETYPES,BUILDING_ARCHETYPE_IDS,LEGACY_BUILDING_ARCHETYPES,PROP_ARCHETYPES,PROP_KINDS} from './environment-archetypes.js';

// Seeded district layout generation. It is deliberately pure: authoring data in,
// generated placement data out. It does not mutate the source descriptor or game state.

function integer(value,min=0){
 return Number.isSafeInteger(value)&&value>=min;
}
function object(value){
 return !!value&&typeof value==='object'&&!Array.isArray(value);
}
function owns(value,property){
 return Object.prototype.hasOwnProperty.call(value,property);
}
function validRect(rect){
 return object(rect)&&integer(rect.x)&&integer(rect.y)&&integer(rect.w,1)&&integer(rect.h,1);
}
function intersects(a,b){
 return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
}
function contains(rect,x,y){
 return x>=rect.x&&x<rect.x+rect.w&&y>=rect.y&&y<rect.y+rect.h;
}
function insideWorld(point,world){
 return object(point)&&integer(point.x)&&integer(point.y)&&
  point.x>=0&&point.y>=0&&point.x<world.cols&&point.y<world.rows;
}
function insideMovement(point,bounds){
 return insideWorld(point,{cols:bounds.x+bounds.width,rows:bounds.y+bounds.height})&&
  point.x>=bounds.x&&point.y>=bounds.y&&
  point.x<bounds.x+bounds.width&&point.y<bounds.y+bounds.height;
}
function worldRect(rect,world){
 return validRect(rect)&&rect.x+rect.w<=world.cols&&rect.y+rect.h<=world.rows;
}
function rectFromBuilding(building){
 return {x:building.x,y:building.y,w:building.w,h:building.h};
}
function pointRect(point,radius=0){
 return {x:point.x-radius,y:point.y-radius,w:radius*2+1,h:radius*2+1};
}
function key(x,y){return x+','+y;}

function seedValue(seed){
 if(Number.isSafeInteger(seed))return seed>>>0;
 if(typeof seed!=='string'||!seed.trim())throw new TypeError('Layout seed must be a safe integer or non-empty string.');
 let hash=2166136261;
 for(let i=0;i<seed.length;i++){
  hash^=seed.charCodeAt(i);
  hash=Math.imul(hash,16777619);
 }
 return hash>>>0;
}

export function createSeededRandom(seed){
 let value=seedValue(seed);
 return function random(){
  value=(value+0x6D2B79F5)>>>0;
  let t=value;
  t=Math.imul(t^(t>>>15),t|1);
  t^=t+Math.imul(t^(t>>>7),t|61);
  return ((t^(t>>>14))>>>0)/4294967296;
 };
}

function shuffled(items,random){
 const result=[...items];
 for(let index=result.length-1;index>0;index--){
  const other=Math.floor(random()*(index+1));
  [result[index],result[other]]=[result[other],result[index]];
 }
 return result;
}

function clearanceRectangles(district,options){
 const clearance=options.clearance||{};
 const protectedRects=[];
 const addPoint=(point,radius,path)=>{
  if(!insideWorld(point,district.world))return;
  const value=clearance[path]??radius;
  if(!integer(value))throw new TypeError('clearance.'+path+' must be a non-negative integer.');
  protectedRects.push(pointRect(point,value));
 };
 addPoint(district.entry,clearance.entry??1,'entry');
 (district.relays||[]).forEach(point=>addPoint(point,1,'relay'));
 (district.hostiles||[]).forEach(point=>addPoint(point,2,'hostile'));
 (district.exits||[]).forEach(exit=>{
  if(exit.position)addPoint(exit.position,1,'exit');
  const area=exit.trigger?.area;
  if(validRect(area)){
   const radius=Number(exit.trigger?.interactRadius??1);
   if(!Number.isSafeInteger(radius)||radius<0)throw new TypeError('Exit interactRadius must be a non-negative integer.');
   protectedRects.push({x:area.x-radius,y:area.y-radius,w:area.w+radius*2,h:area.h+radius*2});
  }
 });
 (district.buildings||[]).forEach(building=>{
  if(building.door?.threshold)addPoint(building.door.threshold,1,'door');
  if(building.door?.outsideSpawn)addPoint(building.door.outsideSpawn,1,'door');
 });
 (options.protectedRoutes||[]).forEach((route,index)=>{
  if(!object(route)||!Array.isArray(route.points))throw new TypeError('protectedRoutes['+index+'].points must be an array.');
  route.points.forEach(point=>addPoint(point,0,'route'));
 });
 (options.protectedAreas||[]).forEach((area,index)=>{
  if(!validRect(area))throw new TypeError('protectedAreas['+index+'] must be an integer rectangle.');
  if(!worldRect(area,district.world))throw new TypeError('protectedAreas['+index+'] must fit inside the world.');
  protectedRects.push(area);
 });
 return protectedRects;
}

function validateProtectedRoutes(routes,world,bounds,reachable,issues){
 if(routes!==undefined&&!Array.isArray(routes)){
  issues.push('protectedRoutes must be an array.');
  return;
 }
 (routes||[]).forEach((route,index)=>{
  const name=route?.id||String(index);
  if(!object(route)||!Array.isArray(route.points)||route.points.length<1){
   issues.push('protectedRoutes['+index+'] must contain at least one waypoint.');
   return;
  }
  route.points.forEach((point,pointIndex)=>{
   const path='protected route "'+name+'" waypoint '+pointIndex;
   if(!insideMovement(point,bounds)){issues.push(path+' must be inside movementBounds.');return}
   if(!reachable.has(key(point.x,point.y)))issues.push(path+' is not reachable from district entry.');
  });
 });
}

// Semantic validation complements the descriptor's structural/ID checks with
// building overlap, road conflicts, door access and real movement connectivity.
export function validateDistrictLayout(district,options={}){
 const issues=[];
 if(!object(options))return {valid:false,issues:['layout validation options must be an object.'],reachableTileCount:0};
 if(!object(district)||!object(district.world)){
  return {valid:false,issues:['district.world must be configured.'],reachableTileCount:0};
 }
 const world=district.world,bounds=world.movementBounds;
 if(!integer(world.cols,1)||!integer(world.rows,1)){
  return {valid:false,issues:['world dimensions must be positive integers.'],reachableTileCount:0};
 }
 if(!object(bounds)||!integer(bounds.x)||!integer(bounds.y)||!integer(bounds.width,1)||!integer(bounds.height,1)||
    bounds.x+bounds.width>world.cols||bounds.y+bounds.height>world.rows){
  return {valid:false,issues:['world.movementBounds must be a positive rectangle inside the world.'],reachableTileCount:0};
 }

 for(const name of ['buildings','props','relays','hostiles','exits']){
  if(district[name]!==undefined&&!Array.isArray(district[name]))issues.push('district.'+name+' must be an array.');
 }
 if(district.map?.roads!==undefined&&!Array.isArray(district.map.roads))issues.push('district.map.roads must be an array.');
 const buildings=Array.isArray(district.buildings)?district.buildings:[];
 const props=Array.isArray(district.props)?district.props:[];
 const relays=Array.isArray(district.relays)?district.relays:[];
 const hostiles=Array.isArray(district.hostiles)?district.hostiles:[];
 const exits=Array.isArray(district.exits)?district.exits:[];
 const roads=Array.isArray(district.map?.roads)?district.map.roads:[];
 const buildingRects=[];
 const ids=new Set();
 buildings.forEach((building,index)=>{
  const path='buildings['+index+']';
  if(!object(building)||!worldRect(building,world)){
   issues.push(path+' must have an integer footprint inside the world.');
   return;
  }
  const id=String(building.id);
  if(ids.has(id))issues.push(path+' duplicates building ID "'+id+'".');
  ids.add(id);
  buildingRects.push({building,rect:rectFromBuilding(building),path});
  const archetypeId=building.archetype||(owns(LEGACY_BUILDING_ARCHETYPES,building.style)?LEGACY_BUILDING_ARCHETYPES[building.style]:null);
  if(!archetypeId||!owns(BUILDING_ARCHETYPES,archetypeId))issues.push(path+' uses an unknown building archetype.');
  else if(building.style&&building.style!==BUILDING_ARCHETYPES[archetypeId].style)issues.push(path+' style does not match its archetype.');
  if(!object(building.door)||!insideMovement(building.door.threshold,bounds)){
   issues.push(path+'.door.threshold must be inside movementBounds.');
  }
  if(!object(building.door)||!insideMovement(building.door.outsideSpawn,bounds)){
   issues.push(path+'.door.outsideSpawn must be inside movementBounds.');
  }
 });
 for(let i=0;i<buildingRects.length;i++){
  for(let j=i+1;j<buildingRects.length;j++){
   if(intersects(buildingRects[i].rect,buildingRects[j].rect)){
    issues.push(buildingRects[i].path+' overlaps '+buildingRects[j].path+'.');
   }
  }
 }
 roads.forEach((road,index)=>{
  if(!worldRect(road,world)){issues.push('map.roads['+index+'] must fit inside the world.');return}
  buildingRects.forEach(item=>{
   if(intersects(road,item.rect))issues.push(item.path+' overlaps map.roads['+index+'].');
  });
 });

 const blocked=(x,y)=>buildingRects.some(item=>contains(item.rect,x,y));
 const walkable=(x,y)=>x>=bounds.x&&y>=bounds.y&&
  x<bounds.x+bounds.width&&y<bounds.y+bounds.height&&!blocked(x,y);
 const entry=district.entry;
 const reachable=new Set();
 if(!insideMovement(entry,bounds)||blocked(entry.x,entry.y)){
  issues.push('district.entry must be a walkable tile inside movementBounds.');
 }else{
  const queue=[[entry.x,entry.y]];
  reachable.add(key(entry.x,entry.y));
  for(let cursor=0;cursor<queue.length;cursor++){
   const [x,y]=queue[cursor];
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const nx=x+dx,ny=y+dy,k=key(nx,ny);
    if(!reachable.has(k)&&walkable(nx,ny)){reachable.add(k);queue.push([nx,ny])}
   }
  }
 }
 const checkTarget=(point,path)=>{
  if(!insideMovement(point,bounds)){issues.push(path+' must be inside movementBounds.');return}
  if(blocked(point.x,point.y)){issues.push(path+' is blocked by a building.');return}
  if(!reachable.has(key(point.x,point.y)))issues.push(path+' is not reachable from district.entry.');
 };
 if(insideMovement(entry,bounds)&&!blocked(entry.x,entry.y))checkTarget(entry,'district.entry');
 relays.forEach((item,index)=>checkTarget(item,'relays['+index+']'));
 hostiles.forEach((item,index)=>checkTarget(item,'hostiles['+index+']'));
 exits.forEach((item,index)=>{
  checkTarget(item.position,'exits['+index+'].position');
  const area=item.trigger?.area;
  if(area){
   if(!validRect(area))issues.push('exits['+index+'].trigger.area must be an integer rectangle.');
   else for(let y=area.y;y<area.y+area.h;y++)for(let x=area.x;x<area.x+area.w;x++){
    checkTarget({x,y},'exits['+index+'].trigger.area tile '+x+','+y);
   }
  }else if(item.trigger&&integer(item.trigger.x)&&integer(item.trigger.y)){
   checkTarget({x:item.trigger.x,y:item.trigger.y},'exits['+index+'].trigger');
  }
 });
 buildingRects.forEach(item=>{
  if(insideMovement(item.building.door?.threshold,bounds))checkTarget(item.building.door.threshold,item.path+'.door.threshold');
  if(insideMovement(item.building.door?.outsideSpawn,bounds))checkTarget(item.building.door.outsideSpawn,item.path+'.door.outsideSpawn');
 });
 validateProtectedRoutes(options.protectedRoutes,world,bounds,reachable,issues);

 props.forEach((prop,index)=>{
  if(!insideWorld(prop,world))issues.push('props['+index+'] must be inside the world.');
  if(!object(prop)||!owns(PROP_ARCHETYPES,prop.kind))issues.push('props['+index+'] uses unknown kind "'+String(prop?.kind)+'".');
 });
 return {valid:issues.length===0,issues,reachableTileCount:reachable.size};
}

function buildingDoor(lot,side,bounds){
 const doorColumn=lot.doorColumn??Math.floor(lot.w/2);
 if(!integer(doorColumn)||doorColumn<0||doorColumn>=lot.w){
  throw new RangeError('Building lot "'+lot.id+'".doorColumn must be a tile column inside its footprint.');
 }
 const centerX=lot.x+doorColumn;
 let threshold,outsideSpawn;
 if(side==='north'){
  threshold={x:centerX,y:lot.y-1};
  outsideSpawn={x:centerX,y:lot.y-2};
 }else if(side==='south'){
  threshold={x:centerX,y:lot.y+lot.h};
  outsideSpawn={x:centerX,y:lot.y+lot.h+1};
 }else{
  throw new RangeError('Generated building door sides must be "north" or "south".');
 }
 if(!insideMovement(threshold,bounds)||!insideMovement(outsideSpawn,bounds))return null;
 return {threshold,outsideSpawn};
}

function safeBuildingCandidate(building,district,currentBuildings,roads,protectedRects,nonRouteProtectedRects,protectedRouteRects,protectedRouteTiles){
 const rect=rectFromBuilding(building);
 if(!worldRect(rect,district.world))return false;
 if(currentBuildings.some(existing=>intersects(rect,rectFromBuilding(existing))))return false;
 if(roads.some(road=>validRect(road)&&intersects(rect,road)))return false;
 if(protectedRects.some(area=>intersects(rect,area)))return false;
 const fixedProps=district.props||[];
 if(fixedProps.some(prop=>contains(rect,prop.x,prop.y)))return false;
 const movement=district.world.movementBounds;
 const doorPoints=[
  {point:building.door.threshold,allowRoute:false},
  {point:building.door.outsideSpawn,allowRoute:true}
 ];
 for(const {point,allowRoute} of doorPoints){
  if(!insideMovement(point,movement)||contains(rect,point.x,point.y))return false;
  if(nonRouteProtectedRects.some(area=>contains(area,point.x,point.y)))return false;
  const onProtectedRoute=protectedRouteRects.some(area=>contains(area,point.x,point.y));
  if(onProtectedRoute&&!(allowRoute&&protectedRouteTiles.has(key(point.x,point.y))))return false;
  if(currentBuildings.some(existing=>contains(rectFromBuilding(existing),point.x,point.y)))return false;
  if(fixedProps.some(prop=>Math.max(Math.abs(prop.x-point.x),Math.abs(prop.y-point.y))<=1))return false;
 }
 return true;
}

function generatedBuilding(district,lot,archetypeId,door){
 const archetype=BUILDING_ARCHETYPES[archetypeId];
 const label=String(lot.label||archetypeId.replace(/-/g,' ').toUpperCase()).slice(0,14);
 const showLabel=lot.showLabel!==false;
 return {
  id:'generated:'+district.id+':'+lot.id,
  x:lot.x,y:lot.y,w:lot.w,h:lot.h,
  name:lot.name||label,
  ...(showLabel?{exteriorLabel:lot.exteriorLabel||label,mapLabel:lot.mapLabel||label.slice(0,9)}:{showLabel:false}),
  style:archetype.style,
  archetype:archetypeId,
  access:'sealed',
  ...(archetype.form==='street-house'&&lot.houseVariant?{houseVariant:lot.houseVariant}:{}),
  door
 };
}

function makeGeneratedProps(district,zones,random,buildings,protectedRects,roads){
 const props=[];
 const fixed=district.props||[];
 const usedZoneIds=new Set();
 for(const [zoneIndex,zone] of zones.entries()){
   if(typeof zone.id!=='string'||!zone.id.trim())throw new TypeError('propZones['+zoneIndex+'] needs a stable string ID.');
  if(usedZoneIds.has(zone.id))throw new RangeError('Duplicate prop zone ID "'+zone.id+'".');
  usedZoneIds.add(zone.id);
  if(!integer(zone.x)||!integer(zone.y)||!integer(zone.w,1)||!integer(zone.h,1)||
     zone.x+zone.w>district.world.cols||zone.y+zone.h>district.world.rows){
   throw new TypeError('propZones['+zoneIndex+'] must fit inside the world.');
  }
  if(!integer(zone.count))throw new TypeError('propZones['+zoneIndex+'].count must be a non-negative integer.');
  const minSpacing=zone.minSpacing??1;
  if(!integer(minSpacing))throw new TypeError('propZones['+zoneIndex+'].minSpacing must be a non-negative integer.');
  const kinds=zone.kinds??PROP_KINDS;
  if(!Array.isArray(kinds)||!kinds.length||kinds.some(kind=>!owns(PROP_ARCHETYPES,kind))){
   throw new RangeError('propZones['+zoneIndex+'] contains an unknown prop kind.');
  }
  const buildingRects=buildings.map(rectFromBuilding);
  const signClearance=buildings.map(building=>({x:building.x,y:building.y-1,w:building.w,h:1}));
  const candidates=[];
  for(let y=zone.y;y<zone.y+zone.h;y++){
   for(let x=zone.x;x<zone.x+zone.w;x++)candidates.push({x,y});
  }
  let placed=0;
  for(const point of shuffled(candidates,random)){
   if(placed>=zone.count)break;
   if(roads.some(road=>validRect(road)&&contains(road,point.x,point.y)))continue;
   if(buildingRects.some(rect=>contains(rect,point.x,point.y)))continue;
   if(signClearance.some(rect=>contains(rect,point.x,point.y)))continue;
   if(protectedRects.some(rect=>contains(rect,point.x,point.y)))continue;
   const tooClose=[...fixed,...props].some(other=>
    Math.max(Math.abs(other.x-point.x),Math.abs(other.y-point.y))<=minSpacing
   );
   if(tooClose)continue;
   const kind=kinds[Math.floor(random()*kinds.length)];
   props.push({x:point.x,y:point.y,kind});
   placed++;
  }
 }
 return props;
}

// Input districts stay immutable. Candidate building lots are optional, named
// footprints; the seed chooses occupancy, visual archetypes and door orientation.
// Prop zones create reproducible decorative clutter without touching protected tiles.
export function generateDistrictLayout(district,options={}){
 if(!object(district)||!object(district.world)||typeof district.id!=='string'){
  throw new TypeError('A district with an ID and world bounds is required.');
 }
 if(!object(options))throw new TypeError('Layout generation options must be an object.');
 const seed=options.seed;
 const random=createSeededRandom(seed);
 const protectedRoutes=options.protectedRoutes??[];
 if(!Array.isArray(protectedRoutes))throw new TypeError('protectedRoutes must be an array.');
 if(options.protectedAreas!==undefined&&!Array.isArray(options.protectedAreas))throw new TypeError('protectedAreas must be an array.');
 if(options.clearance!==undefined&&!object(options.clearance))throw new TypeError('clearance must be an object.');
 const baseValidation=validateDistrictLayout(district,{protectedRoutes});
 if(!baseValidation.valid){
  throw new RangeError('Cannot generate from an unsafe base district: '+baseValidation.issues.join(' '));
 }
 const buildingLots=options.buildingLots??[];
 const propZones=options.propZones??[];
 if(!Array.isArray(buildingLots)||!Array.isArray(propZones)){
  throw new TypeError('buildingLots and propZones must be arrays.');
 }
 const protectedRects=clearanceRectangles(district,options);
 const nonRouteProtectedRects=clearanceRectangles(district,{...options,protectedRoutes:[]});
 const routeClearance=options.clearance?.route??0;
 const protectedRouteTiles=new Set();
 const protectedRouteRects=[];
 for(const route of protectedRoutes){
  for(const point of route.points){
   protectedRouteTiles.add(key(point.x,point.y));
   protectedRouteRects.push(pointRect(point,routeClearance));
  }
 }
 const roads=district.map?.roads||[];
 const allBuildings=[...(district.buildings||[])];
 const generatedBuildings=[];
 const lotIds=new Set();
 const existingIds=new Set(allBuildings.map(building=>String(building.id)));
 const maxBuildings=options.maxBuildings??Number.MAX_SAFE_INTEGER;
 if(!integer(maxBuildings))throw new TypeError('maxBuildings must be a non-negative integer.');
 const orderedLots=shuffled(buildingLots,random);

 for(const lot of orderedLots){
  if(generatedBuildings.length>=maxBuildings)break;
  if(!object(lot)||typeof lot.id!=='string'||!lot.id.trim())throw new TypeError('Every building lot needs a stable string ID.');
  if(lotIds.has(lot.id))throw new RangeError('Duplicate building lot ID "'+lot.id+'".');
  lotIds.add(lot.id);
  if(!worldRect(lot,district.world))throw new TypeError('Building lot "'+lot.id+'" must fit inside the world.');
  const chance=lot.chance??1;
  if(typeof chance!=='number'||!Number.isFinite(chance)||chance<0||chance>1){
   throw new TypeError('Building lot "'+lot.id+'".chance must be between 0 and 1.');
  }
  if(random()>=chance)continue;
  const archetypes=lot.archetypes??BUILDING_ARCHETYPE_IDS;
  if(!Array.isArray(archetypes)||!archetypes.length||archetypes.some(id=>!owns(BUILDING_ARCHETYPES,id))){
   throw new RangeError('Building lot "'+lot.id+'" contains an unknown archetype.');
  }
  const archetypeId=archetypes[Math.floor(random()*archetypes.length)];
  const archetype=BUILDING_ARCHETYPES[archetypeId];
  const sides=lot.doorSides??['south','north'];
  if(!Array.isArray(sides)||!sides.length||sides.some(side=>side!=='north'&&side!=='south')){
   throw new RangeError('Building lot "'+lot.id+'" has invalid doorSides.');
  }
  const requiredDoorSide=lot.requiredDoorSide??null;
  if(requiredDoorSide!==null&&
     ((requiredDoorSide!=='north'&&requiredDoorSide!=='south')||!sides.includes(requiredDoorSide))){
   throw new RangeError('Building lot "'+lot.id+'" has an invalid requiredDoorSide.');
  }
  const buildingId='generated:'+district.id+':'+lot.id;
  if(existingIds.has(buildingId))throw new RangeError('Generated building ID already exists: '+buildingId);
  const sideOrder=shuffled(sides,random);
  for(const side of sideOrder){
   // Keep the original seeded side-order draw stable, then apply lot- and archetype-level constraints.
   if(requiredDoorSide&&side!==requiredDoorSide)continue;
   if(archetype.entranceSide&&side!==archetype.entranceSide)continue;
   const door=buildingDoor(lot,side,district.world.movementBounds);
   if(!door)continue;
   const candidate=generatedBuilding(district,lot,archetypeId,door);
   if(!safeBuildingCandidate(candidate,district,allBuildings,roads,protectedRects,nonRouteProtectedRects,protectedRouteRects,protectedRouteTiles))continue;
   const trial=[...allBuildings,candidate];
   const validation=validateDistrictLayout({...district,buildings:trial},{protectedRoutes});
   if(!validation.valid)continue;
   allBuildings.push(candidate);
   generatedBuildings.push(candidate);
   const doorClearances=[pointRect(candidate.door.threshold,0),pointRect(candidate.door.outsideSpawn,0)];
   protectedRects.push(...doorClearances);
   nonRouteProtectedRects.push(...doorClearances);
   existingIds.add(buildingId);
   break;
  }
 }

 const generatedProps=makeGeneratedProps(district,propZones,random,allBuildings,protectedRects,roads);
 const props=[...(district.props||[]),...generatedProps];
 const validation=validateDistrictLayout({...district,buildings:allBuildings,props},{protectedRoutes});
 if(!validation.valid)throw new RangeError('Generated district layout failed validation: '+validation.issues.join(' '));
 const requestedProps=propZones.reduce((sum,zone)=>sum+(zone?.count||0),0);
 return {
  seed,
  seedValue:seedValue(seed),
  buildings:allBuildings,
  props,
  generatedBuildings,
  generatedProps,
  validation,
  stats:{
   requestedBuildings:buildingLots.length,
   placedBuildings:generatedBuildings.length,
   requestedProps,
   placedProps:generatedProps.length,
   skippedBuildingLots:buildingLots.length-generatedBuildings.length
  }
 };
}
