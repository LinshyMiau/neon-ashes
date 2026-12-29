'use strict';
const W=320,T=16,cols=20;
const canvas=document.getElementById('screen');
const stage=document.getElementById('stageWrap');
const portraitLayout=window.matchMedia('(orientation: portrait)').matches;
// Derive the internal pixel height from the real scene viewport. This reveals more map rows
// on tall screens instead of stretching the artwork or leaving half of the scene area empty.
const rawTallRows=portraitLayout?Math.max(24,Math.ceil((stage.clientHeight/Math.max(1,stage.clientWidth)*W)/T)):14;
const rows=portraitLayout?rawTallRows:14,H=rows*T,MAP_OFFSET=portraitLayout?Math.floor((rows-14)/2):0;
const ctx=canvas.getContext('2d');
// Render at 2× backing resolution so labels stay legible on modern phone screens.
// Drawing functions continue to use the original 320px logical coordinate system.
canvas.width=W*2;canvas.height=H*2;ctx.setTransform(2,0,0,2,0,0);
ctx.imageSmoothingEnabled=false;
const $=id=>document.getElementById(id);
// Each building owns its door geometry and room content. Shared room logic reads this data.
const buildings=[
 {id:0,x:1,y:1+MAP_OFFSET,w:6,h:3,name:'Old Station Office',roomName:'STATION OFFICE',exteriorLabel:'STATION',mapLabel:'STATION',tone:0,door:{threshold:{x:4,y:4+MAP_OFFSET},outsideSpawn:{x:4,y:5+MAP_OFFSET},insideSpawn:{x:10,y:portraitLayout?rows-4:11},insideExit:{x:10,y:portraitLayout?rows-2:12}},room:{encounter:{enemy:'scout',reward:8,trigger:{x:8,y:Math.max(5,rows-11)},position:{x:13,y:rows-10}},loot:{id:'room0',x:10,y:Math.max(5,rows-7),credits:6,journal:'Recovered supplies from the station office.'}}},
 {id:1,x:13,y:1+MAP_OFFSET,w:6,h:3,name:'Shuttered Clinic',roomName:'CLINIC',exteriorLabel:'CLINIC',mapLabel:'CLINIC',tone:1,door:{threshold:{x:16,y:4+MAP_OFFSET},outsideSpawn:{x:16,y:5+MAP_OFFSET},insideSpawn:{x:10,y:portraitLayout?rows-4:11},insideExit:{x:10,y:portraitLayout?rows-2:12}},room:{encounter:{enemy:'husk',reward:10,trigger:{x:8,y:Math.max(5,rows-11)},position:{x:13,y:rows-10}},loot:{id:'room1',x:10,y:Math.max(5,rows-7),credits:6,journal:'Recovered supplies from the shuttered clinic.'}}},
 {id:2,x:1,y:9+MAP_OFFSET,w:5,h:4,name:'Floodline Flat',roomName:'FLOODLINE FLAT',exteriorLabel:'FLOODLINE',mapLabel:'FLAT',tone:2,door:{threshold:{x:3,y:8+MAP_OFFSET},outsideSpawn:{x:3,y:7+MAP_OFFSET},insideSpawn:{x:10,y:portraitLayout?rows-4:11},insideExit:{x:10,y:portraitLayout?rows-2:12}},room:{encounter:{enemy:'scout',reward:12,trigger:{x:8,y:Math.max(5,rows-11)},position:{x:13,y:rows-10}},loot:{id:'room2',x:10,y:Math.max(5,rows-7),credits:6,journal:'Recovered supplies from the Floodline flat.'}}},
 {id:3,x:14,y:9+MAP_OFFSET,w:5,h:4,name:'Records Annex',roomName:'RECORDS ANNEX',exteriorLabel:'ARCHIVE',mapLabel:'ARCHIVE',tone:3,door:{threshold:{x:16,y:8+MAP_OFFSET},outsideSpawn:{x:16,y:7+MAP_OFFSET},insideSpawn:{x:10,y:portraitLayout?rows-4:11},insideExit:{x:10,y:portraitLayout?rows-2:12}},room:{encounter:{enemy:'husk',reward:14,trigger:{x:8,y:Math.max(5,rows-11)},position:{x:13,y:rows-10}},loot:{id:'room3',x:10,y:Math.max(5,rows-7),credits:6,journal:'Recovered supplies from the Records Annex.'}}}
];
// Compatibility view used by the map and collision code; coordinates are derived, never duplicated.
const doors=buildings.map(b=>({x:b.door.threshold.x,y:b.door.threshold.y,room:b.id,outside:b.door.outsideSpawn,insideSpawn:b.door.insideSpawn,insideExit:b.door.insideExit}));
const relaySpots=[
 {id:'civic',x:10,y:6+MAP_OFFSET,name:'Civic relay'},
 {id:'floodline',x:9,y:11+MAP_OFFSET,name:'Floodline relay'},
 {id:'archive',x:17,y:7+MAP_OFFSET,name:'Archive relay'}
];
const roomNames=buildings.map(b=>b.roomName);
const defaults=()=>({x:10,y:7+MAP_OFFSET,worldLayout:2,hp:24,maxHp:24,mp:8,maxMp:8,inventory:{medkit:2,ether:2,stim:1},credits:12,relays:relaySpots.map(()=>false),room:null,crew:['Vex','Morrow'],journal:['Kira reached the Floodline.','A Warden signal is repeating beneath the rain.'],looted:[],cleared:[],hostiles:[true,true],chapter:1,gateOpen:false});
let state=defaults(),screen='field',battle=null,dialogAction=null,frame=0,walkFrame=0,facing=2,scanUntil=0,moveTimer=null,moveDir=null,lastInfo='The rain carries a signal through the ruins.';
