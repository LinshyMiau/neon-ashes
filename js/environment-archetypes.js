// Reusable, immutable visual recipes. Geometry in building features is normalized
// to the roof/facade bounds; prop elements use logical pixels within one 16px tile.
function freeze(value){
 if(!value||typeof value!=='object'||Object.isFrozen(value))return value;
 Object.values(value).forEach(freeze);
 return Object.freeze(value);
}

export const BUILDING_ARCHETYPES=freeze({
 'rail-station':{
  style:'station',
  specialized:true,
  windows:{columns:3,width:10,height:8,litChance:0.58},
  sign:{width:54,height:7,kind:'plaque'},
  roof:[
   {kind:'vent',x:0.12,y:0.08,w:0.2,h:0.78},
   {kind:'duct',x:0.42,y:0.22,w:0.31,h:0.52},
   {kind:'antenna',x:0.84,y:0.02,w:0.05,h:0.94}
  ],
  facade:[
   {kind:'pilaster',x:0.035,y:0.08,w:0.045,h:0.84},
   {kind:'pipe',x:0.91,y:0.12,w:0.035,h:0.76}
  ],
  frontage:{
   platformCanopy:{overhang:4,y:8,height:4,supportInset:7,supportBottom:44},
   stationClock:{x:45,y:16,width:10,height:8},
   departureBoard:{x:70,y:29,width:12,height:10}
  }
 },
 'civic-office':{
  style:'station',
  windows:{columns:3,width:10,height:8,litChance:0.58},
  sign:{width:54,height:7,kind:'plaque'},
  roof:[
   {kind:'vent',x:0.12,y:0.08,w:0.2,h:0.78},
   {kind:'duct',x:0.42,y:0.22,w:0.31,h:0.52},
   {kind:'antenna',x:0.84,y:0.02,w:0.05,h:0.94}
  ],
  facade:[
   {kind:'pilaster',x:0.035,y:0.08,w:0.045,h:0.84},
   {kind:'pipe',x:0.91,y:0.12,w:0.035,h:0.76}
  ]
 },
 'medical-clinic':{
  style:'clinic',
  windows:{columns:4,width:9,height:8,litChance:0.7},
  sign:{width:50,height:7,kind:'lightbox'},
  roof:[
   {kind:'skylight',x:0.13,y:0.12,w:0.28,h:0.72},
   {kind:'vent',x:0.64,y:0.08,w:0.18,h:0.78}
  ],
  facade:[
   {kind:'awning',x:0.24,y:0.48,w:0.52,h:0.13},
   {kind:'lamp',x:0.88,y:0.24,w:0.07,h:0.2}
  ]
 },
 'residential-block':{
  style:'residential',
  windows:{columns:3,width:10,height:8,litChance:0.76},
  sign:{width:52,height:7,kind:'plaque'},
  roof:[
   {kind:'tank',x:0.67,y:0.04,w:0.18,h:0.9},
   {kind:'dish',x:0.2,y:0.12,w:0.18,h:0.78}
  ],
  facade:[
   {kind:'balcony',x:0.31,y:0.38,w:0.4,h:0.25},
   {kind:'pipe',x:0.09,y:0.12,w:0.035,h:0.76}
  ]
 },
 'records-annex':{
  style:'archive',
  windows:{columns:4,width:9,height:8,litChance:0.46},
  sign:{width:54,height:7,kind:'plaque'},
  roof:[
   {kind:'solar',x:0.12,y:0.1,w:0.43,h:0.8},
   {kind:'duct',x:0.68,y:0.24,w:0.2,h:0.5}
  ],
  facade:[
   {kind:'pilaster',x:0.055,y:0.08,w:0.045,h:0.84},
   {kind:'pilaster',x:0.9,y:0.08,w:0.045,h:0.84},
   {kind:'lamp',x:0.12,y:0.27,w:0.06,h:0.18}
  ]
 },
 'closed-residential':{
  style:'residential',
  specialized:true,
  form:'building-kit',
  kitRecipe:'closedResidential',
  entranceSide:'south',
  windows:{columns:2,width:10,height:8,litChance:0},
  sign:null,
  roof:[],
  facade:[]
 },
 'closed-workshop':{
  style:'station',
  specialized:true,
  form:'building-kit',
  kitRecipe:'closedWorkshop',
  entranceSide:'south',
  windows:{columns:2,width:10,height:8,litChance:0},
  sign:null,
  roof:[],
  facade:[]
 },
 'closed-substation':{
  style:'archive',
  specialized:true,
  form:'building-kit',
  kitRecipe:'closedSubstation',
  entranceSide:'south',
  windows:{columns:2,width:10,height:8,litChance:0},
  sign:null,
  roof:[],
  facade:[]
 },
 'closed-market':{
  style:'clinic',
  specialized:true,
  form:'building-kit',
  kitRecipe:'closedMarket',
  entranceSide:'south',
  windows:{columns:2,width:10,height:8,litChance:0},
  sign:null,
  roof:[],
  facade:[]
 },
 'closed-storage':{
  style:'residential',
  specialized:true,
  form:'building-kit',
  kitRecipe:'closedStorage',
  entranceSide:'south',
  windows:{columns:2,width:10,height:8,litChance:0},
  sign:null,
  roof:[],
  facade:[]
 },
 'neon-shopfront':{
  style:'station',
  specialized:true,
  windows:{columns:2,width:8,height:8,litChance:0},
  sign:null,
  roof:[
   {kind:'vent',x:0.12,y:0.08,w:0.2,h:0.78}
  ],
  facade:[
   {kind:'awning',x:0.16,y:0.44,w:0.68,h:0.12},
   {kind:'pipe',x:0.91,y:0.12,w:0.035,h:0.76}
  ],
  frontage:{
   displayWindow:{x:7,y:16,w:34,h:18},
   neonSigns:[
    {orientation:'vertical',x:4,y:35,letters:'OPEN',color:'neonCyan'},
    {orientation:'vertical',x:35,y:35,letters:'24H',color:'neonMagenta'}
   ]
  }
 },
 'neon-motel':{
  style:'clinic',
  specialized:true,
  windows:{columns:2,width:9,height:8,litChance:0},
  sign:null,
  roof:[
   {kind:'vent',x:0.1,y:0.08,w:0.2,h:0.78},
   {kind:'duct',x:0.67,y:0.22,w:0.2,h:0.52}
  ],
  facade:[
   {kind:'awning',x:0.2,y:0.42,w:0.58,h:0.12},
   {kind:'pipe',x:0.91,y:0.12,w:0.035,h:0.76}
  ],
  frontage:{
   windowY:26,
   acUnit:{x:4,y:40,w:16,h:10},
   neonSigns:[
    {orientation:'horizontal',x:18,y:10,width:44,letters:'MOTEL',color:'neonMagenta'},
    {orientation:'vertical',x:67,y:23,letters:'MOTEL',color:'neonCyan'}
   ]
  }
 },
 'floodline-street-house':{
  style:'residential',
  form:'street-house',
  specialized:true,
  entranceSide:'south',
  windows:{columns:2,width:9,height:9,litChance:0.84},
  sign:null,
  roof:[
   {kind:'tank',x:0.12,y:0.12,w:0.18,h:0.7},
   {kind:'solar',x:0.62,y:0.16,w:0.22,h:0.66}
  ],
  facade:[
   {kind:'awning',x:0.24,y:0.35,w:0.52,h:0.18},
   {kind:'pipe',x:0.9,y:0.12,w:0.035,h:0.76}
  ]
 }
});

export const LEGACY_BUILDING_ARCHETYPES=Object.freeze({
 station:'civic-office',
 clinic:'medical-clinic',
 residential:'residential-block',
 archive:'records-annex'
});

export const BUILDING_ARCHETYPE_IDS=Object.freeze(Object.keys(BUILDING_ARCHETYPES).filter(id=>!BUILDING_ARCHETYPES[id].specialized));

// A prop recipe is a set of palette-backed rectangles in 16px tile-local space.
// New districts can reuse a prop kind without introducing renderer branches.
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
 const id=building.archetype||LEGACY_BUILDING_ARCHETYPES[building.style];
 const archetype=BUILDING_ARCHETYPES[id];
 if(!archetype)throw new RangeError('Unknown building archetype: '+String(id||building.style));
 if(building.style&&building.style!==archetype.style){
  throw new RangeError('Building style "'+building.style+'" does not match archetype "'+id+'".');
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
 if(!archetype.entranceSide)return true;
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

// Window state reflects access: enterable buildings are lit; sealed buildings stay dark.
export function createBuildingPresentation(building){
 const archetype=resolveBuildingArchetype(building);
 const x=Number(building.x),y=Number(building.y);
 if(!Number.isFinite(x)||!Number.isFinite(y))throw new TypeError('Building coordinates must be finite.');
 const windowLit=building.access!=='sealed';
 const windowLights=Array.from({length:archetype.windows.columns},()=>windowLit);
 return {archetype,windowLights};
}
