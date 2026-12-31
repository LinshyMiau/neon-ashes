import {T,W,cols,portraitLayout,rows,WORLD_COLS,WORLD_ROWS,WORLD_OFFSET_X,WORLD_OFFSET_Y} from './config.js';
import {GAME_EVENTS} from './events.js';
import {defineDistrictDescriptor} from './district-schema.js';
import {generateDistrictLayout,validateDistrictLayout} from './district-generation.js';

// Districts are content records. Add another record here to create another area;
// gameplay, saving, map markers and configured exits all consume this same shape.
export const DEFAULT_DISTRICT_ID='floodline-09';

export const DISTRICT_GENERATION_PLANS=Object.freeze({
 'floodline-09':{
  seed:'FLOODLINE-EXPANSION-01',
  maxBuildings:14,
  buildingLots:[
   // Kiosk and Market Hall retain fixed lot geometry; sealed artwork is recipe-driven.
   {id:'north-west-kiosk',x:1,y:2,w:3,h:4,chance:0.86,archetypes:['neon-shopfront'],doorSides:['north','south'],requiredDoorSide:'south',name:'North Power Kiosk',label:'POWER',mapLabel:'POWER'},
   {id:'north-west-market',x:8,y:2,w:5,h:4,chance:0.88,archetypes:['neon-motel'],doorSides:['north','south'],requiredDoorSide:'south',name:'North Market Hall',label:'MARKET',mapLabel:'MKT'},
   {id:'north-east-annex',x:18,y:2,w:5,h:4,chance:0.84,archetypes:['records-annex','civic-office'],doorSides:['north','south'],requiredDoorSide:'south',name:'North Records Annex',label:'RECORDS',mapLabel:'REC'},
   {id:'north-east-depot',x:28,y:2,w:3,h:4,chance:0.86,archetypes:['floodline-street-house'],houseVariant:'vent-west',doorColumn:0,doorSides:['south'],name:'East Transit Depot',label:'TRANSIT',mapLabel:'TRN'},
   {id:'mid-west-housing',x:1,y:11,w:3,h:4,chance:0.82,archetypes:['closed-residential'],doorSides:['north','south'],requiredDoorSide:'south',showLabel:false,name:'West Floodline Housing',label:'HOMES',mapLabel:'HOME'},
   {id:'mid-west-workshop',x:8,y:11,w:5,h:4,chance:0.86,archetypes:['closed-workshop'],doorSides:['north','south'],requiredDoorSide:'south',showLabel:false,name:'Civic Service Workshop',label:'SERVICE',mapLabel:'SVC'},
   {id:'mid-east-clinic',x:18,y:11,w:5,h:4,chance:0.86,archetypes:['medical-clinic','residential-block'],doorSides:['north','south'],requiredDoorSide:'south',name:'East Ward Clinic',label:'WARD',mapLabel:'WARD'},
   {id:'mid-east-flats',x:28,y:11,w:3,h:4,chance:0.82,archetypes:['residential-block','medical-clinic'],doorSides:['north','south'],requiredDoorSide:'south',name:'East Floodline Flats',label:'FLATS',mapLabel:'FLAT'},
   {id:'south-west-housing',x:1,y:30,w:3,h:3,chance:0.82,archetypes:['residential-block','records-annex'],doorSides:['north','south'],requiredDoorSide:'south',name:'South West Tenements',label:'TENANTS',mapLabel:'TEN'},
   {id:'south-west-depot',x:8,y:30,w:5,h:3,chance:0.84,archetypes:['civic-office','medical-clinic'],doorSides:['north','south'],requiredDoorSide:'south',name:'South Service Depot',label:'DEPOT',mapLabel:'DEPOT'},
   {id:'south-east-records',x:18,y:30,w:5,h:3,chance:0.84,archetypes:['records-annex','civic-office'],doorSides:['north','south'],requiredDoorSide:'south',name:'South Records Store',label:'ARCHIVE',mapLabel:'ARCH'},
   {id:'south-east-storage',x:28,y:30,w:3,h:3,chance:0.82,archetypes:['closed-storage'],doorSides:['north','south'],requiredDoorSide:'south',showLabel:false,name:'East Storage Block',label:'STORAGE',mapLabel:'STOR'},
   {id:'lower-west-substation',x:1,y:37,w:3,h:4,chance:0.86,archetypes:['closed-substation'],doorSides:['north','south'],requiredDoorSide:'south',showLabel:false,name:'Lower West Substation',label:'GRID',mapLabel:'GRID'},
   {id:'lower-west-housing',x:8,y:37,w:5,h:4,chance:0.84,archetypes:['closed-residential'],doorSides:['north','south'],requiredDoorSide:'south',showLabel:false,name:'Lower West Residences',label:'RESIDENTS',mapLabel:'HOME'},
   {id:'lower-east-housing',x:18,y:37,w:5,h:4,chance:0.84,archetypes:['floodline-street-house'],houseVariant:'vent-east',doorSides:['south'],name:'Lower East Residences',label:'RESIDENTS',mapLabel:'HOME'},
   {id:'lower-east-market',x:28,y:37,w:3,h:4,chance:0.86,archetypes:['closed-market'],doorSides:['north','south'],requiredDoorSide:'south',showLabel:false,name:'Lower East Market',label:'MARKET',mapLabel:'MKT'}
  ],
  propZones:[
   {id:'north-block-verges',x:1,y:1,w:30,h:6,count:12,kinds:['planter','crate','litSign'],minSpacing:1},
   {id:'middle-block-verges',x:1,y:10,w:30,h:5,count:18,kinds:['planter','container','crate','litSign'],minSpacing:1},
   {id:'civic-quarter-verges',x:1,y:18,w:30,h:13,count:18,kinds:['container','crate','relaySign','litSign'],minSpacing:1},
   {id:'south-block-verges',x:1,y:38,w:30,h:4,count:18,kinds:['planter','container','crate','relaySign'],minSpacing:1},
   {id:'south-edge-verges',x:1,y:44,w:30,h:3,count:8,kinds:['container','crate','litSign'],minSpacing:1}
  ],
  protectedRoutes:[
   {id:'north-south-spine',points:Array.from({length:46},(_,index)=>({x:16,y:index+1}))},
   {id:'north-cross-street',points:Array.from({length:30},(_,index)=>({x:index+1,y:8}))},
   {id:'civic-cross-street',points:Array.from({length:30},(_,index)=>({x:index+1,y:25}))},
   {id:'south-cross-street',points:Array.from({length:30},(_,index)=>({x:index+1,y:34}))}
  ],
  clearance:{entry:2,relay:2,hostile:2,exit:2,door:1,route:0},
  protectedAreas:[
   {x:1,y:26,w:12,h:6},
   {x:9,y:30,w:1,h:2},{x:3,y:30,w:1,h:2},
   {x:4,y:32,w:1,h:1},{x:18,y:32,w:1,h:1}
  ]
 }
});

const AUTHORED_DISTRICTS=[
 defineDistrictDescriptor({
  id:'floodline-09',
  chapter:1,
  world:{
   cols:WORLD_COLS,rows:WORLD_ROWS,
   movementBounds:{x:1,y:1,width:WORLD_COLS-2,height:WORLD_ROWS-2}
  },
  name:'Floodline Sector 09',
  header:'SECTOR 09 // THE FLOODLINE',
  rendering:{
   reflections:{enabled:false,count:8,opacity:0.11,color:'glassReflection',seed:904},
   lighting:{
    enabled:true,ambientColor:'void',ambientOpacity:0.04,vignetteOpacity:0.11,
    lights:[
     {x:(10+WORLD_OFFSET_X)*T+8,y:(6+WORLD_OFFSET_Y)*T+8,radius:54,color:'neonCyan',intensity:0.2,pulse:0.055,phase:0.2,haloOpacity:0.14},
     {x:(17+WORLD_OFFSET_X)*T+8,y:(7+WORLD_OFFSET_Y)*T+8,radius:44,color:'neonMagenta',intensity:0.14,pulse:0.045,phase:1.7,haloOpacity:0.13},
     {x:(10+WORLD_OFFSET_X)*T+8,y:(2+WORLD_OFFSET_Y)*T+8,radius:48,color:'amber',intensity:0.12,pulse:0.035,phase:2.8,haloOpacity:0.12},
     {x:3*T+8,y:4*T+8,radius:42,color:'amber',intensity:0.13,pulse:0.04,phase:0.9,haloOpacity:0.12},
     {x:22*T+8,y:12*T+8,radius:46,color:'neonCyan',intensity:0.11,pulse:0.05,phase:2.2,haloOpacity:0.13},
     {x:9*T+8,y:39*T+8,radius:54,color:'neonMagenta',intensity:0.14,pulse:0.045,phase:1.1,haloOpacity:0.14},
     {x:29*T+8,y:39*T+8,radius:48,color:'amber',intensity:0.12,pulse:0.035,phase:2.5,haloOpacity:0.12},
     {x:4*T+8,y:32*T+8,radius:34,color:'amber',intensity:0.13,pulse:0.025,phase:0.7},
     {x:18*T+8,y:32*T+8,radius:44,color:'neonCyan',intensity:0.16,pulse:0.04,phase:2.4},
     {x:20*T+8,y:6*T+8,radius:36,color:'neonCyan',intensity:0.085,pulse:0.018,phase:0.6,haloOpacity:0.1},
     {x:23*T+8,y:6*T+8,radius:38,color:'neonMagenta',intensity:0.085,pulse:0.018,phase:2.1,haloOpacity:0.1},
     {x:1*T+11,y:32*T-20,radius:48,color:'neonCyan',intensity:0.22,pulse:0.018,phase:0.35,haloOpacity:0,source:'streetlamp'},
     {x:11*T+11,y:32*T-20,radius:48,color:'neonCyan',intensity:0.22,pulse:0.018,phase:1.85,haloOpacity:0,source:'streetlamp'}
    ]
   },
   atmosphere:{
    enabled:true,
    color:'exterior.rain',
    haze:{enabled:true,color:'exterior.weather.haze',opacity:0.05,horizon:0.4},
    rainLayers:[
     {count:32,speedX:0.10,speedY:0.30,opacity:0.25,color:'exterior.weather.rainFar',length:5,slant:2,seed:3},
     {count:22,speedX:0.16,speedY:0.48,opacity:0.36,color:'exterior.weather.rainMid',length:7,slant:3,width:1,seed:11}
    ]
   }
  },
  entry:{x:10+WORLD_OFFSET_X,y:7+WORLD_OFFSET_Y},
  map:{
   title:'FLOODLINE // DISTRICT MAP',
   roads:[
    {x:5,y:0,w:2,h:WORLD_ROWS,axis:'vertical',material:'asphalt',wetness:0,textureOpacity:0.82,lightResponse:0,seed:904},
    {x:9+WORLD_OFFSET_X,y:0,w:2,h:WORLD_ROWS,axis:'vertical',material:'asphalt',wetness:0,textureOpacity:0.82,lightResponse:0,seed:911},
    {x:25,y:0,w:2,h:WORLD_ROWS,axis:'vertical',material:'asphalt',wetness:0,textureOpacity:0.82,lightResponse:0,seed:918},
    {x:0,y:8,w:WORLD_COLS,h:2,axis:'horizontal',material:'asphalt',wetness:0,textureOpacity:0.82,lightResponse:0,seed:925},
    {x:0,y:16,w:WORLD_COLS,h:2,axis:'horizontal',material:'asphalt',wetness:0,textureOpacity:0.82,lightResponse:0,seed:932},
    {x:7+WORLD_OFFSET_X,y:5+WORLD_OFFSET_Y,w:6,h:4,axis:'horizontal',material:'asphalt',wetness:0,textureOpacity:0.82,lightResponse:0,seed:939},
    {x:0,y:8+WORLD_OFFSET_Y,w:WORLD_COLS,h:1,axis:'none',material:'asphalt',wetness:0,textureOpacity:0.82,lightResponse:0,seed:946},
    {x:0,y:34,w:WORLD_COLS,h:2,axis:'horizontal',material:'asphalt',wetness:0,textureOpacity:0.82,lightResponse:0,seed:953},
    {x:0,y:43,w:WORLD_COLS,h:1,axis:'none',material:'asphalt',wetness:0,textureOpacity:0.82,lightResponse:0,seed:960}
   ]
  },
  streetScene:{
   facades:[
    {id:'twin-house',x:1,y:26,w:5,h:4,style:'residential',copyOf:2,accent:'amber'}
   ],
   lawns:[{x:1,y:26,w:12,h:6,lightResponse:0.8}],
   signs:[{x:12,y:29.25,letters:'BAR',color:'neonMagenta'}],
   sidewalks:[
    {id:'north-pavement',x:1,y:32,w:30,h:2,roadEdge:'south',lightResponse:0.8},
    {id:'south-pavement',x:1,y:36,w:30,h:2,roadEdge:'north',lightResponse:0.8}
   ],
   paths:[{x:3,y:30,w:1,h:2,lightResponse:0.8},{x:9,y:30,w:1,h:2,lightResponse:0.8}],
   crossings:[{x:14,y:34,w:4,h:2}],
   drains:[{id:'west-drain',x:11,y:34},{id:'east-drain',x:24,y:34}],
   manholes:[{id:'west-manhole',x:6,y:34},{id:'east-manhole',x:21,y:34}],
   hydrants:[{id:'east-hydrant',x:27,y:36}],
   utilityPoles:[{id:'west-utility-pole',x:2,y:46},{id:'east-utility-pole',x:29,y:46}],
   utilityWires:[
    {id:'upper-utility-wire',from:'west-utility-pole',to:'east-utility-pole',slot:0,sag:12},
    {id:'lower-utility-wire',from:'west-utility-pole',to:'east-utility-pole',slot:1,sag:18}
   ],
   hazardStripes:[
    {id:'west-lower-hazard',x:4,y:41,w:2,h:1},
    {id:'east-lower-hazard',x:26,y:41,w:2,h:1}
   ],
   lights:[{id:'west-streetlamp',x:1,y:32,color:'neonCyan'},{id:'east-streetlamp',x:11,y:32,color:'neonCyan'}]
  },
  props:[
   {x:8+WORLD_OFFSET_X,y:3+WORLD_OFFSET_Y,kind:'planter'},{x:11+WORLD_OFFSET_X,y:10+WORLD_OFFSET_Y,kind:'container'},{x:12+WORLD_OFFSET_X,y:5+WORLD_OFFSET_Y,kind:'litSign'},
   {x:8+WORLD_OFFSET_X,y:7+WORLD_OFFSET_Y,kind:'relaySign'},{x:12+WORLD_OFFSET_X,y:7+WORLD_OFFSET_Y,kind:'relaySign'},
   {x:8,y:32,kind:'vendingMachine',accent:'neonCyan'},{x:22,y:36,kind:'vendingMachine',accent:'neonMagenta'}
  ],
  buildings:[
   {id:0,x:1+WORLD_OFFSET_X,y:1+WORLD_OFFSET_Y,w:6,h:3,name:'Old Station Office',roomName:'STATION OFFICE',exteriorLabel:'STATION',mapLabel:'STATION',style:'station',archetype:'rail-station',door:{threshold:{x:4+WORLD_OFFSET_X,y:4+WORLD_OFFSET_Y},outsideSpawn:{x:4+WORLD_OFFSET_X,y:5+WORLD_OFFSET_Y},insideSpawn:{x:10,y:portraitLayout?rows-4:11},insideExit:{x:10,y:portraitLayout?rows-2:12}},room:{style:'stationOffice',layout:{panelSpacingX:20,floorLineSpacingY:20,floorMaterial:'interiorTile',floorWetness:0,textureOpacity:0.62},rendering:{lighting:{enabled:true,ambientColor:'void',ambientOpacity:0.025,vignetteOpacity:0.045,lights:[{x:84,y:72,radius:86,color:'amber',intensity:0.12,space:'screen'}]}},furniture:[{kind:'windowRow',x:2.1875,y:3.3125,count:5,spacing:3.25},{kind:'desk',x:3,yFromBottom:13},{kind:'bench',x:12.5,yFromBottom:13},{kind:'medicalCabinet',x:2,yFromBottom:8}],encounter:{enemy:'scout',reward:8,trigger:{x:8,y:Math.max(5,rows-11)},position:{x:13,y:rows-10}},loot:{id:'room0',x:10,y:Math.max(5,rows-7),credits:6,journal:'Recovered supplies from the station office.'}}},
   {id:1,x:13+WORLD_OFFSET_X,y:1+WORLD_OFFSET_Y,w:6,h:3,name:'Shuttered Clinic',roomName:'CLINIC',exteriorLabel:'CLINIC',mapLabel:'CLINIC',style:'clinic',archetype:'medical-clinic',door:{threshold:{x:16+WORLD_OFFSET_X,y:4+WORLD_OFFSET_Y},outsideSpawn:{x:16+WORLD_OFFSET_X,y:5+WORLD_OFFSET_Y},insideSpawn:{x:10,y:portraitLayout?rows-4:11},insideExit:{x:10,y:portraitLayout?rows-2:12}},room:{style:'clinicWard',layout:{panelSpacingX:28,floorLineSpacingY:24,floorMaterial:'polishedConcrete',floorWetness:0,textureOpacity:0.62,wallFeatures:[{x:9.5,y:2,width:0.14,height:rows-4,color:'interiors.partition'},{x:9.78,y:2,width:0.08,height:rows-4,color:'interiors.partitionShadow'}]},rendering:{lighting:{enabled:true,ambientColor:'void',ambientOpacity:0.035,vignetteOpacity:0.055,lights:[{x:244,y:105,radius:96,color:'neonCyan',intensity:0.13,space:'screen'}]}},furniture:[{kind:'windowRow',x:2.5,y:3.3125,count:4,spacing:3.7},{kind:'medicalCabinet',x:2,yFromBottom:13},{kind:'medicalBed',x:2,yFromBottom:8,width:48},{kind:'medicalBed',x:12,yFromBottom:8,width:48},{kind:'medicalCabinet',x:17,yFromBottom:13}],encounter:{enemy:'husk',reward:10,trigger:{x:8,y:Math.max(5,rows-11)},position:{x:13,y:rows-10}},loot:{id:'room1',x:10,y:Math.max(5,rows-7),credits:6,journal:'Recovered supplies from the shuttered clinic.'}}},
   {id:2,x:1+WORLD_OFFSET_X,y:9+WORLD_OFFSET_Y,w:5,h:4,name:'Floodline Flat',roomName:'FLOODLINE FLAT',exteriorLabel:'FLOODLINE',mapLabel:'FLAT',style:'residential',archetype:'floodline-street-house',door:{threshold:{x:3+WORLD_OFFSET_X,y:13+WORLD_OFFSET_Y},outsideSpawn:{x:3+WORLD_OFFSET_X,y:14+WORLD_OFFSET_Y},insideSpawn:{x:10,y:portraitLayout?rows-4:11},insideExit:{x:10,y:portraitLayout?rows-2:12}},room:{style:'residentialFlat',layout:{panelSpacingX:32,floorLineSpacingY:28,floorMaterial:'timber',floorWetness:0,textureOpacity:0.62,floorFeatures:[{x:2,yFromBottom:7,width:15,height:3,color:'interiors.rug',borderColor:'interiors.rugEdge',borderSize:1}]},rendering:{lighting:{enabled:true,ambientColor:'void',ambientOpacity:0.02,vignetteOpacity:0.045,lights:[{x:86,y:192,radius:82,color:'amber',intensity:0.1,space:'screen'}]}},furniture:[{kind:'windowRow',x:3,y:3.3125,count:3,spacing:4.5},{kind:'sofa',x:2,yFromBottom:12,width:62},{kind:'coffeeTable',x:8,yFromBottom:9,width:42},{kind:'sideboard',x:15,yFromBottom:12,width:43}],encounter:{enemy:'scout',reward:12,trigger:{x:8,y:Math.max(5,rows-11)},position:{x:13,y:rows-10}},loot:{id:'room2',x:10,y:Math.max(5,rows-7),credits:6,journal:'Recovered supplies from the Floodline flat.'}}},
   {id:3,x:14+WORLD_OFFSET_X,y:9+WORLD_OFFSET_Y,w:5,h:4,name:'Records Annex',roomName:'RECORDS ANNEX',exteriorLabel:'ARCHIVE',mapLabel:'ARCHIVE',style:'archive',archetype:'records-annex',door:{threshold:{x:16+WORLD_OFFSET_X,y:13+WORLD_OFFSET_Y},outsideSpawn:{x:16+WORLD_OFFSET_X,y:14+WORLD_OFFSET_Y},insideSpawn:{x:10,y:portraitLayout?rows-4:11},insideExit:{x:10,y:portraitLayout?rows-2:12}},room:{style:'recordsArchive',layout:{panelSpacingX:14,floorLineSpacingY:16,floorMaterial:'interiorTile',floorWetness:0,textureOpacity:0.58,wallFeatures:[{x:1.5,y:2,width:2,height:rows-5,color:'interiors.shelfBacking',borderColor:'interiors.partitionShadow'},{x:16.5,y:2,width:2,height:rows-5,color:'interiors.shelfBacking',borderColor:'interiors.partitionShadow'}]},rendering:{lighting:{enabled:true,ambientColor:'void',ambientOpacity:0.03,vignetteOpacity:0.06,lights:[{x:238,y:76,radius:104,color:'neonMagenta',intensity:0.095,space:'screen'}]}},furniture:[{kind:'windowRow',x:2.5,y:3.3125,count:3,spacing:4.5},{kind:'bookshelf',x:2,yFromBottom:13,height:48},{kind:'bookshelf',x:16,yFromBottom:13,height:48},{kind:'readingDesk',x:7,yFromBottom:8},{kind:'sideboard',x:13,yFromBottom:13,width:37}],encounter:{enemy:'husk',reward:14,trigger:{x:8,y:Math.max(5,rows-11)},position:{x:13,y:rows-10}},loot:{id:'room3',x:10,y:Math.max(5,rows-7),credits:6,journal:'Recovered supplies from the Records Annex.'}}}
  ],
  relays:[
   {id:'civic',x:10+WORLD_OFFSET_X,y:6+WORLD_OFFSET_Y,name:'Civic relay'},
   {id:'floodline',x:9+WORLD_OFFSET_X,y:11+WORLD_OFFSET_Y,name:'Floodline relay'},
   {id:'archive',x:17+WORLD_OFFSET_X,y:7+WORLD_OFFSET_Y,name:'Archive relay'}
  ],
  hostiles:[
   {id:'floodline-scout',enemy:'scout',x:8+WORLD_OFFSET_X,y:6+WORLD_OFFSET_Y,reward:7},
   {id:'market-husk',enemy:'husk',x:12+WORLD_OFFSET_X,y:10+WORLD_OFFSET_Y,reward:10}
  ],
  exits:[
   {
    id:'warden-gate',name:'Warden Gate',position:{x:10+WORLD_OFFSET_X,y:1+WORLD_OFFSET_Y},
    trigger:{area:{x:9+WORLD_OFFSET_X,y:1+WORLD_OFFSET_Y,w:3,h:1},interactRadius:1},visual:'gate',
    requires:{type:'allRelaysActive'},encounter:{enemy:'warden'},openedTitle:'WARDEN RESPONSE',
    completionMilestoneId:'sentinel-felled',destinationDistrictId:null,
    lockedMessage:'The Warden Gate is sealed. Synchronise every relay first.',
    openedMessage:'All relays are synchronised. The Warden Gate is open. Something is waiting beyond it.',
    afterMessage:'Chapter 1 complete. The route beyond Floodline is not part of this demo yet.'
   }
  ],
  milestones:[
   {
    id:'relays-restored',event:GAME_EVENTS.RELAY_ACTIVATED,
    requires:{type:'allRelaysActive'},chapter:2,
    journal:'All relays active. The Warden Gate has opened.'
   },
   {
    id:'sentinel-felled',event:GAME_EVENTS.ENEMY_DEFEATED,
    match:{districtExitId:'warden-gate'},chapter:3,completesDistrict:true,
    completion:{
     title:'CHAPTER COMPLETE',
     message:'The Warden signal falls silent. The Floodline route is secured. The next district can now be connected as data.',
     afterMessage:'Chapter 1 complete. The route beyond Floodline is not part of this demo yet.'
    }
   }
  ]
 })
];

export const DISTRICTS=AUTHORED_DISTRICTS.map(district=>{
 const plan=DISTRICT_GENERATION_PLANS[district.id];
 if(!plan)return district;
 const layout=generateDistrictLayout(district,plan);
 // Keep the seeded placement pass intact, then clear the motel-side display gap and
 // move the two existing cosmetic vending machines into that frontage.
 const props=layout.props.filter(prop=>
  prop.kind!=='vendingMachine'&&!(prop.x>=14&&prop.x<=26&&prop.y<=5)
 );
 const vendingDestinations={
  neonCyan:{x:20,y:6},
  neonMagenta:{x:23,y:6}
 };
 for(const prop of layout.props.filter(item=>item.kind==='vendingMachine')){
  const destination=vendingDestinations[prop.accent];
  if(!destination)throw new RangeError('Unknown Floodline vending-machine accent: '+String(prop.accent));
  props.push({...prop,...destination});
 }
 if(props.filter(prop=>prop.kind==='vendingMachine').length!==2){
  throw new RangeError('Floodline upper frontage requires its two existing vending machines.');
 }
 return defineDistrictDescriptor({...district,buildings:layout.buildings,props});
});

// A descriptor must be structurally valid and leave every gameplay anchor reachable.
DISTRICTS.forEach(district=>{
 const plan=DISTRICT_GENERATION_PLANS[district.id];
 const report=validateDistrictLayout(district,{protectedRoutes:plan?.protectedRoutes||[]});
 if(!report.valid){
  throw new RangeError('Unsafe district layout "'+district.id+'": '+report.issues.join(' '));
 }
});

export function getDistrictById(id){return DISTRICTS.find(district=>district.id===id)||null}
