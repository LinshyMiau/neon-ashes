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
// Active district content is swapped by districts.js; gameplay systems keep using these
// active-content references while the district registry remains the source of truth.
let buildings=[],relaySpots=[],HOSTILES=[];
const defaults=()=>({
 x:10,y:7+MAP_OFFSET,hp:24,maxHp:24,mp:8,maxMp:8,
 inventory:{medkit:2,ether:2,stim:1},credits:12,
 activeDistrictId:'floodline-09',districtProgress:{},completedDistricts:[],completedMilestones:[],
 activeRelays:[],room:null,crew:['Vex','Morrow'],
 journal:['Kira reached the Floodline.','A Warden signal is repeating beneath the rain.'],
 looted:[],cleared:[],defeatedHostiles:[],completedQuests:[],questProgress:{},chapter:1,
 pendingDistrictCompletion:null,lastDistrictCompletion:null
});
let state=defaults(),screen='field',battle=null,frame=0,walkFrame=0,facing=2,moveTimer=null,moveDir=null;
