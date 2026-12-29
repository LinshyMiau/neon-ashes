import {H,W} from './config.js';
import {getCurrentDistrict} from './districts.js';
import {drawKira} from './draw-actors.js';
import {drawRain} from './draw-environment.js';
import {frame,poly,rect,text} from './draw-primitives.js';
import {state} from './state.js';

// The event scene is shared by every configured district completion.
export function drawEvent(){
 const district=getCurrentDistrict();
 const exit=(district.exits||[]).find(item=>item.completionMilestoneId);
 const title=state.lastDistrictCompletion?.title||district.name.toUpperCase();
 rect(0,0,W,H,'#091720');
 const gateY=Math.floor(H*.28),floorY=Math.floor(H*.73);
 for(let i=0;i<20;i++){let x=i*17-10;poly([[x,floorY],[x+10,gateY-25+(i%3)*15],[x+22,floorY]],'#1b3039')}
 rect(0,floorY,W,H-floorY,'#132b31');rect(112,gateY-30,96,floorY-gateY+30,'#29545a');
 rect(124,gateY-20,72,floorY-gateY+20,'#a0d9c1');rect(132,gateY-14,56,floorY-gateY+14,'#0e292e');
 for(let i=0;i<8;i++)rect(118+i*12,gateY-36,2,10,'#e3c17a');
 text(title,160,gateY-48,'#edd69d',9,'center');
 text(exit?.name?.toUpperCase()||district.name.toUpperCase(),160,gateY-34,'#b8d2cc',5,'center');
 drawKira(90,Math.floor(H*.78),1,frame%2,2);drawRain();
}
