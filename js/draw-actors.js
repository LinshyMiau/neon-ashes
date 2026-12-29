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

// Kira's 3/4 top-down sprite is shared by the street and every interior.
// walkFrame is a four-step pose cycle; it changes only the drawing, never movement.
export function drawKira(x,y,dir=2,walk=0,scale=1){
 const phase=((Math.trunc(Number(walk)||0)%4)+4)%4;
 const gait=[
  {leftX:-5,leftY:6,rightX:1,rightY:7,bob:0,sway:0},
  {leftX:-6,leftY:7,rightX:2,rightY:6,bob:1,sway:1},
  {leftX:-5,leftY:7,rightX:1,rightY:6,bob:0,sway:0},
  {leftX:-4,leftY:6,rightX:0,rightY:7,bob:1,sway:-1}
 ][phase];
 const view=dir===3?1:dir;
 ctx.save();
 ctx.translate(x,y);
 ctx.scale(scale*(dir===3?-1:1),scale);

 // Grounding and boots stay inside the original tile-centred actor footprint.
 rect(-8,10,16,2,K.shadow);
 rect(gait.leftX,gait.leftY,4,4,K.trousers);
 rect(gait.rightX,gait.rightY,4,4,K.trousers);
 rect(gait.leftX,gait.leftY+2,4,3,K.boots);
 rect(gait.rightX,gait.rightY+2,4,3,K.boots);
 rect(gait.leftX,gait.leftY+4,4,1,K.bootHighlight);
 rect(gait.rightX,gait.rightY+4,4,1,K.bootHighlight);

 const bodyY=-gait.bob;
 // Long, slightly flared coat with a visible split hem and one cyan seam.
 rect(-8,bodyY+1,3,6,K.coatShadow);
 rect(5,bodyY+1,3,6,K.coatShadow);
 rect(-7,bodyY,14,9,K.coatShadow);
 rect(-6,bodyY,12,8,K.coat);
 rect(-4,bodyY+1,8,6,K.coatHighlight);
 rect(-7,bodyY+7,14,2,K.coatEdge);
 rect(-2,bodyY+6,4,2,K.coatShadow);
 rect(5,bodyY+1,1,5,K.coatPiping);
 rect(-6+gait.sway,bodyY+5,2,2,K.satchel);
 rect(-6+gait.sway,bodyY+5,1,1,K.satchelHighlight);

 // The scarf is the warm signature colour; its tail breaks the coat silhouette.
 rect(-4,bodyY-2,8,3,K.scarfShadow);
 rect(-3,bodyY-2,6,2,K.scarf);
 rect(2,bodyY-1,2,5,K.scarf);
 rect(3,bodyY+2,1,2,K.scarfHighlight);

 const headY=-gait.bob;
 if(view===0){
  // Rear view: shoulder-length hair frames the collar, with the same cyan streak.
  rect(-6,headY-13,12,8,K.hair);
  rect(-7,headY-10,3,8,K.hair);
  rect(4,headY-10,3,8,K.hair);
  rect(-5,headY-7,3,5,K.hairHighlight);
  rect(3,headY-7,2,5,K.hairHighlight);
  rect(4,headY-12,1,4,K.hairAccent);
  rect(4,headY-8,1,2,K.hairAccentShadow);
 }else if(view===1){
  // Side profile faces right; dir=3 mirrors this complete pose to face left.
  rect(-6,headY-13,11,7,K.hair);
  rect(-7,headY-10,3,7,K.hair);
  rect(3,headY-10,3,6,K.hair);
  rect(-2,headY-10,6,6,K.skin);
  rect(-1,headY-9,5,5,K.face);
  rect(3,headY-6,2,2,K.faceShadow);
  rect(2,headY-6,1,1,K.eye);
  rect(-4,headY-10,4,3,K.hair);
  rect(4,headY-8,2,4,K.hair);
  rect(-5,headY-12,1,4,K.hairAccent);
  rect(-5,headY-8,1,2,K.hairAccentShadow);
 }else{
  // Front view: face, fringe and long side locks remain legible at game scale.
  rect(-6,headY-13,12,7,K.hair);
  rect(-7,headY-10,2,7,K.hair);
  rect(5,headY-10,2,7,K.hair);
  rect(-5,headY-8,2,6,K.hair);
  rect(3,headY-8,2,6,K.hair);
  rect(-4,headY-10,8,7,K.skin);
  rect(-3,headY-9,6,5,K.face);
  rect(-2,headY-6,1,1,K.eye);
  rect(1,headY-6,1,1,K.eye);
  rect(-4,headY-10,3,3,K.hair);
  rect(-1,headY-9,3,2,K.hair);
  rect(2,headY-10,2,3,K.hair);
  rect(4,headY-12,1,4,K.hairAccent);
  rect(4,headY-8,1,2,K.hairAccentShadow);
 }
 rect(5,bodyY+1,1,2,K.accessory);
 ctx.restore();
}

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
