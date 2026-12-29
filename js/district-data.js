import {MAP_OFFSET,cols,portraitLayout,rows} from './config.js';
import {GAME_EVENTS} from './events.js';

// Districts are content records. Add another record here to create another area;
// gameplay, saving, map markers and configured exits all consume this same shape.
export const DEFAULT_DISTRICT_ID='floodline-09';
export const DISTRICTS=[
 {
  id:'floodline-09',
  chapter:1,
  name:'Floodline Sector 09',
  header:'SECTOR 09 // THE FLOODLINE',
  entry:{x:10,y:7+MAP_OFFSET},
  map:{
   title:'FLOODLINE // DISTRICT MAP',
   roads:[
    {x:9,y:0,w:2,h:rows,axis:'vertical'},
    {x:7,y:5+MAP_OFFSET,w:6,h:4,axis:'horizontal'},
    {x:0,y:8+MAP_OFFSET,w:cols,h:1,axis:'none'}
   ]
  },
  props:[
   {x:8,y:3,t:0},{x:11,y:10,t:1},{x:12,y:5,t:2},
   {x:7,y:11,t:3},{x:8,y:7,t:4},{x:12,y:7,t:4}
  ],
  buildings:[
   {id:0,x:1,y:1+MAP_OFFSET,w:6,h:3,name:'Old Station Office',roomName:'STATION OFFICE',exteriorLabel:'STATION',mapLabel:'STATION',tone:0,door:{threshold:{x:4,y:4+MAP_OFFSET},outsideSpawn:{x:4,y:5+MAP_OFFSET},insideSpawn:{x:10,y:portraitLayout?rows-4:11},insideExit:{x:10,y:portraitLayout?rows-2:12}},room:{encounter:{enemy:'scout',reward:8,trigger:{x:8,y:Math.max(5,rows-11)},position:{x:13,y:rows-10}},loot:{id:'room0',x:10,y:Math.max(5,rows-7),credits:6,journal:'Recovered supplies from the station office.'}}},
   {id:1,x:13,y:1+MAP_OFFSET,w:6,h:3,name:'Shuttered Clinic',roomName:'CLINIC',exteriorLabel:'CLINIC',mapLabel:'CLINIC',tone:1,door:{threshold:{x:16,y:4+MAP_OFFSET},outsideSpawn:{x:16,y:5+MAP_OFFSET},insideSpawn:{x:10,y:portraitLayout?rows-4:11},insideExit:{x:10,y:portraitLayout?rows-2:12}},room:{encounter:{enemy:'husk',reward:10,trigger:{x:8,y:Math.max(5,rows-11)},position:{x:13,y:rows-10}},loot:{id:'room1',x:10,y:Math.max(5,rows-7),credits:6,journal:'Recovered supplies from the shuttered clinic.'}}},
   {id:2,x:1,y:9+MAP_OFFSET,w:5,h:4,name:'Floodline Flat',roomName:'FLOODLINE FLAT',exteriorLabel:'FLOODLINE',mapLabel:'FLAT',tone:2,door:{threshold:{x:3,y:8+MAP_OFFSET},outsideSpawn:{x:3,y:7+MAP_OFFSET},insideSpawn:{x:10,y:portraitLayout?rows-4:11},insideExit:{x:10,y:portraitLayout?rows-2:12}},room:{encounter:{enemy:'scout',reward:12,trigger:{x:8,y:Math.max(5,rows-11)},position:{x:13,y:rows-10}},loot:{id:'room2',x:10,y:Math.max(5,rows-7),credits:6,journal:'Recovered supplies from the Floodline flat.'}}},
   {id:3,x:14,y:9+MAP_OFFSET,w:5,h:4,name:'Records Annex',roomName:'RECORDS ANNEX',exteriorLabel:'ARCHIVE',mapLabel:'ARCHIVE',tone:3,door:{threshold:{x:16,y:8+MAP_OFFSET},outsideSpawn:{x:16,y:7+MAP_OFFSET},insideSpawn:{x:10,y:portraitLayout?rows-4:11},insideExit:{x:10,y:portraitLayout?rows-2:12}},room:{encounter:{enemy:'husk',reward:14,trigger:{x:8,y:Math.max(5,rows-11)},position:{x:13,y:rows-10}},loot:{id:'room3',x:10,y:Math.max(5,rows-7),credits:6,journal:'Recovered supplies from the Records Annex.'}}}
  ],
  relays:[
   {id:'civic',x:10,y:6+MAP_OFFSET,name:'Civic relay'},
   {id:'floodline',x:9,y:11+MAP_OFFSET,name:'Floodline relay'},
   {id:'archive',x:17,y:7+MAP_OFFSET,name:'Archive relay'}
  ],
  hostiles:[
   {id:'floodline-scout',enemy:'scout',x:8,y:6+MAP_OFFSET,reward:7},
   {id:'market-husk',enemy:'husk',x:12,y:10+MAP_OFFSET,reward:10}
  ],
  exits:[
   {
    id:'warden-gate',name:'Warden Gate',position:{x:10,y:1+MAP_OFFSET},
    trigger:{area:{x:9,y:1+MAP_OFFSET,w:3,h:1},interactRadius:1},visual:'gate',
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
 }
];

export function getDistrictById(id){return DISTRICTS.find(district=>district.id===id)||null}
