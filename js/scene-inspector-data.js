import {BUILDING_ARCHETYPE_IDS,BUILDING_ARCHETYPES} from './environment-archetypes.js';
import {generateDistrictLayout} from './district-generation.js';

export const SCENE_INSPECTOR_BUILDING_ARCHETYPES=Object.freeze(
 BUILDING_ARCHETYPE_IDS.filter(id=>
  BUILDING_ARCHETYPES[id]?.form==='building-kit'&&!!BUILDING_ARCHETYPES[id]?.kitRecipe
 )
);
if(SCENE_INSPECTOR_BUILDING_ARCHETYPES.length!==BUILDING_ARCHETYPE_IDS.length){
 throw new RangeError('Every scene-inspector building option must resolve to a building-kit recipe.');
}

function freeze(value){
 if(!value||typeof value!=='object'||Object.isFrozen(value))return value;
 Object.values(value).forEach(freeze);
 return Object.freeze(value);
}
function percentage(value,fallback){
 const number=Number(value??fallback);
 if(!Number.isFinite(number))throw new TypeError('Inspector density values must be finite numbers.');
 if(number<0||number>100)throw new RangeError('Inspector density values must be between 0 and 100.');
 return Math.round(number);
}

const routes=[
 {id:'central-artery',points:Array.from({length:43},(_,index)=>({x:16,y:index+2}))},
 {id:'west-walkway',points:Array.from({length:39},(_,index)=>({x:1,y:index+5}))},
 {id:'east-walkway',points:Array.from({length:39},(_,index)=>({x:30,y:index+5}))}
];

export const SCENE_INSPECTOR_TEMPLATE=freeze({
 id:'scene-inspector-sandbox',
 schemaVersion:1,
 chapter:1,
 name:'Scene Inspector Sandbox',
 header:'GENERATION TEST // FLOODLINE',
 world:{cols:32,rows:48,movementBounds:{x:1,y:1,width:30,height:46}},
 entry:{x:16,y:44},
 map:{
  title:'SCENE INSPECTOR // SANDBOX',
  roads:[
   {x:15,y:0,w:2,h:48,axis:'vertical'},
   {x:0,y:22,w:15,h:2,axis:'horizontal'},
   {x:17,y:22,w:15,h:2,axis:'horizontal'}
  ]
 },
 buildings:[],
 props:[],
 relays:[
  {id:'inspector-relay-west',x:4,y:5,name:'West relay'},
  {id:'inspector-relay-east',x:27,y:5,name:'East relay'}
 ],
 hostiles:[
  {id:'inspector-hostile-west',enemy:'scout',x:4,y:42,reward:0},
  {id:'inspector-hostile-east',enemy:'husk',x:27,y:42,reward:0}
 ],
 exits:[
  {id:'inspector-exit',name:'North exit',position:{x:16,y:2},trigger:{area:{x:15,y:2,w:3,h:1},interactRadius:1}}
 ],
 milestones:[]
});

export const SCENE_INSPECTOR_ROUTES=freeze(routes);

const lots=[];
const columns=[2,7,20,25];
const rows=[9,16,28,35];
rows.forEach((y,row)=>columns.forEach((x,column)=>{
 const group=(column===0||column===1)?'west':'east';
 lots.push({
  id:group+'-'+['near','mid','far','edge'][column%4]+'-'+['north','upper','lower','south'][row],
  x,y,w:4,h:3,
  archetypes:SCENE_INSPECTOR_BUILDING_ARCHETYPES,
  doorSides:['north','south'],
  label:'BLOCK '+String(lots.length+1).padStart(2,'0')
 });
}));
export const SCENE_INSPECTOR_BUILDING_LOTS=freeze(lots);

export const SCENE_INSPECTOR_PROP_ZONES=freeze([
 {id:'west-north-plaza',x:1,y:1,w:13,h:7,count:13,kinds:['planter','crate','litSign'],minSpacing:1},
 {id:'east-north-plaza',x:18,y:1,w:13,h:7,count:13,kinds:['planter','container','litSign'],minSpacing:1},
 {id:'west-south-quarter',x:1,y:24,w:13,h:22,count:26,kinds:['planter','container','crate','relaySign'],minSpacing:1},
 {id:'east-south-quarter',x:18,y:24,w:13,h:22,count:26,kinds:['planter','container','crate','relaySign'],minSpacing:1}
]);

export function createSceneInspectorLayout(options={}){
 if(!options||typeof options!=='object'||Array.isArray(options)){
  throw new TypeError('Scene inspector options must be an object.');
 }
 const seed=options.seed??'FLOODLINE-NEON-01';
 if(typeof seed!=='string'&& !Number.isSafeInteger(seed)){
  throw new TypeError('Scene inspector seed must be a string or safe integer.');
 }
 const buildingDensity=percentage(options.buildingDensity,76);
 const propDensity=percentage(options.propDensity,72);
 const archetype=options.archetype??'all';
 const archetypes=archetype==='all'
  ?BUILDING_ARCHETYPE_IDS
  :SCENE_INSPECTOR_BUILDING_ARCHETYPES.includes(archetype)?[archetype]:null;
 if(!archetypes)throw new RangeError('Unknown inspector building archetype: '+String(archetype));

 const buildingLots=SCENE_INSPECTOR_BUILDING_LOTS.map(lot=>({
  ...lot,
  chance:buildingDensity/100,
  archetypes
 }));
 const propZones=SCENE_INSPECTOR_PROP_ZONES.map(zone=>({
  ...zone,
  count:Math.round(zone.count*propDensity/100)
 }));
 const result=generateDistrictLayout(SCENE_INSPECTOR_TEMPLATE,{
  seed,
  buildingLots,
  propZones,
  protectedRoutes:SCENE_INSPECTOR_ROUTES,
  clearance:{entry:2,relay:2,hostile:2,exit:2,door:1,route:0}
 });
 const district={
  ...SCENE_INSPECTOR_TEMPLATE,
  buildings:result.buildings,
  props:result.props
 };
 return {
  ...result,
  district,
  protectedRoutes:SCENE_INSPECTOR_ROUTES,
  settings:{seed,buildingDensity,propDensity,archetype}
 };
}
