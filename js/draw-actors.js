import {T,ctx} from './config.js';
import {getCurrentDistrict,isDistrictExitUnlocked} from './districts.js';
import {rect,text} from './draw-primitives.js';
import {isRelayActive,state} from './state.js';

// World actors and interactive markers: party, enemies, relays and configured exits.

export function drawRelay(r){let px=r.x*T+8,py=r.y*T+8,active=isRelayActive(r);rect(px-5,py-5,10,10,active?'#3c887f':'#705d40');rect(px-3,py-3,6,6,active?'#9af1d0':'#f4c879');rect(px-1,py-1,2,2,'#f9ffff');if(!active){rect(px-1,py-9,2,3,'#f0c875');rect(px-8,py-1,3,2,'#f0c875');rect(px+5,py-1,3,2,'#f0c875')}}

export function drawKira(x,y,dir=2,walk=0,scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);const bob=walk%2?1:0;
 // Shadow, boots, coat, skin and dark hair are deliberately drawn as reusable pixel clusters.
 rect(-7,8,14,3,'#0a1319');rect(-5,5+bob,4,5,'#17242e');rect(1,5-bob,4,5,'#17242e');rect(-5,7+bob,4,2,'#52616a');rect(1,7-bob,4,2,'#52616a');
 rect(-6,-2,12,9,'#4e7d85');rect(-5,-1,10,7,'#6c9ca0');rect(-7,0,3,5,'#324c5b');rect(4,0,3,5,'#324c5b');rect(-2,1,4,4,'#b4b6a2');
 rect(-5,-9,10,8,'#c3a38c');rect(-6,-10,12,5,'#242c3b');rect(-6,-7,3,4,'#242c3b');rect(3,-7,3,4,'#242c3b');rect(-3,-6,1,1,'#27323a');rect(2,-6,1,1,'#27323a');
 if(dir===0){rect(-6,-10,12,5,'#172331');rect(-5,-4,10,2,'#bda38e')}if(dir===1){rect(3,-10,4,7,'#202a38');rect(3,-5,3,1,'#e6c4a4')}if(dir===3){rect(-7,-10,4,7,'#202a38')}
 rect(3,1,2,3,'#e8c87d');ctx.restore()}

export function drawEnemy(x,y,kind='scout',scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);rect(-9,8,18,3,'#081118');if(kind==='husk'){rect(-7,-8,14,16,'#34444c');rect(-5,-12,10,7,'#5a6263');rect(-4,-5,8,7,'#778580');rect(-6,0,4,7,'#222f38');rect(2,0,4,7,'#222f38');rect(-3,-9,2,2,'#d77b70');rect(2,-9,2,2,'#d77b70');rect(-10,-2,3,6,'#7d625c');rect(7,-2,3,6,'#7d625c')}else{rect(-7,-7,14,12,'#3b6871');rect(-5,-12,10,7,'#293943');rect(-9,-4,18,4,'#608c91');rect(-3,-4,6,3,'#f0b96d');rect(-3,4,3,5,'#24333c');rect(2,4,3,5,'#24333c');rect(-2,-10,4,2,'#a5d1c5')}ctx.restore()}

export function drawGate(){
 (getCurrentDistrict().exits||[]).filter(exit=>exit.visual==='gate').forEach(exit=>{
  const p=exit.position,open=isDistrictExitUnlocked(exit)||state.completedDistricts.includes(state.activeDistrictId);
  const gx=p.x*T-T,gy=p.y*T-T;
  rect(gx,gy,2*T,2,'#111d27');
  rect(gx+2,gy+2,28,17,open?'#174b4a':'#273d49');
  rect(gx+5,gy+3,22,14,open?'#5ac6b2':'#415762');
  rect(gx+8,gy+5,16,12,open?'#b5e8cf':'#182b36');
  rect(gx+10,gy+6,12,11,open?'#12363a':'#0b1720');
  for(let i=0;i<4;i++)rect(gx+3+i*7,gy,2,3,'#76868b');
  text(open?exit.name.toUpperCase()+' OPEN':exit.name.toUpperCase(),gx+T,gy+31,open?'#8cf0d2':'#b9c6c9',6,'center');
 });
}
