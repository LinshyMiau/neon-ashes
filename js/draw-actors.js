import {T,ctx} from './config.js';
import {getCurrentDistrict,isDistrictExitUnlocked} from './districts.js';
import {rect,text} from './draw-primitives.js';
import {isRelayActive,state} from './state.js';
import {PALETTE} from './render-theme.js';

const A=PALETTE.actors;
const R=A.relay;
const K=A.kira;
const E=A.enemies;
const G=A.gate;

// World actors and interactive markers: party, enemies, relays and configured exits.
export function drawRelay(r){let px=r.x*T+8,py=r.y*T+8,active=isRelayActive(r);rect(px-5,py-5,10,10,active?R.active:R.inactive);rect(px-3,py-3,6,6,active?R.activeCore:R.inactiveCore);rect(px-1,py-1,2,2,R.highlight);if(!active){rect(px-1,py-9,2,3,R.spark);rect(px-8,py-1,3,2,R.spark);rect(px+5,py-1,3,2,R.spark)}}

export function drawKira(x,y,dir=2,walk=0,scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);const bob=walk%2?1:0;
 rect(-7,8,14,3,K.shadow);rect(-5,5+bob,4,5,K.boots);rect(1,5-bob,4,5,K.boots);rect(-5,7+bob,4,2,K.bootHighlight);rect(1,7-bob,4,2,K.bootHighlight);
 rect(-6,-2,12,9,K.coat);rect(-5,-1,10,7,K.coatHighlight);rect(-7,0,3,5,K.coatShadow);rect(4,0,3,5,K.coatShadow);rect(-2,1,4,4,K.face);
 rect(-5,-9,10,8,K.skin);rect(-6,-10,12,5,K.hair);rect(-6,-7,3,4,K.hair);rect(3,-7,3,4,K.hair);rect(-3,-6,1,1,K.hairHighlight);rect(2,-6,1,1,K.hairHighlight);
 if(dir===0){rect(-6,-10,12,5,K.hairBack);rect(-5,-4,10,2,K.skinHighlight)}if(dir===1){rect(3,-10,4,7,K.hairSide);rect(3,-5,3,1,K.faceHighlight)}if(dir===3){rect(-7,-10,4,7,K.hairSide)}
 rect(3,1,2,3,K.accessory);ctx.restore()}

export function drawEnemy(x,y,kind='scout',scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);rect(-9,8,18,3,E.shadow);if(kind==='husk'){rect(-7,-8,14,16,E.huskBody);rect(-5,-12,10,7,E.huskHead);rect(-4,-5,8,7,E.huskTorso);rect(-6,0,4,7,E.huskLegs);rect(2,0,4,7,E.huskLegs);rect(-3,-9,2,2,E.huskEyes);rect(2,-9,2,2,E.huskEyes);rect(-10,-2,3,6,E.huskArms);rect(7,-2,3,6,E.huskArms)}else{rect(-7,-7,14,12,E.scoutBody);rect(-5,-12,10,7,E.scoutHead);rect(-9,-4,18,4,E.scoutBand);rect(-3,-4,6,3,E.scoutMark);rect(-3,4,3,5,E.scoutLegs);rect(2,4,3,5,E.scoutLegs);rect(-2,-10,4,2,E.scoutHighlight)}ctx.restore()}

export function drawGate(){
 (getCurrentDistrict().exits||[]).filter(exit=>exit.visual==='gate').forEach(exit=>{
  const p=exit.position,open=isDistrictExitUnlocked(exit)||state.completedDistricts.includes(state.activeDistrictId);
  const gx=p.x*T-T,gy=p.y*T-T;
  rect(gx,gy,2*T,2,G.frame);
  rect(gx+2,gy+2,28,17,open?G.openBase:G.closedBase);
  rect(gx+5,gy+3,22,14,open?G.openFace:G.closedFace);
  rect(gx+8,gy+5,16,12,open?G.openGlow:G.closedFace);
  rect(gx+10,gy+6,12,11,open?G.openInset:G.deepInset);
  for(let i=0;i<4;i++)rect(gx+3+i*7,gy,2,3,G.rivet);
  text(open?exit.name.toUpperCase()+' OPEN':exit.name.toUpperCase(),gx+T,gy+31,open?G.openLabel:G.closedLabel,6,'center');
 });
}
