import {PALETTE} from './render-theme.js';
import {H,W,ctx} from './config.js';
import {getCurrentDistrict,relaySpots} from './districts.js';
import {rect,text} from './draw-primitives.js';
import {getActiveQuestSummary} from './quests.js';
import {relayCount,state} from './state.js';

// Journal text wrapping and journal screen.
function wrapJournalLine(value,maxWidth,fontSize){
 ctx.save();ctx.font='bold '+fontSize+'px monospace';
 const words=String(value).split(/\s+/),lines=[];let line='';
 for(const word of words){
  const test=line?line+' '+word:word;
  if(line&&ctx.measureText(test).width>maxWidth){lines.push(line);line=word}
  else line=test;
 }
 if(line)lines.push(line);
 ctx.restore();return lines;
}

export function drawJournal(){
 const district=getCurrentDistrict();
 rect(0,0,W,H,PALETTE.screens.journal.background);
 text('MISSION LOG',14,22,PALETTE.screens.journal.title,9);
 rect(10,30,300,H-42,PALETTE.screens.journal.panel);
 text('CHAPTER '+state.chapter+' // '+district.name.toUpperCase(),18,46,PALETTE.screens.journal.chapter,7);

 const summary=getActiveQuestSummary();
 rect(18,58,284,78,PALETTE.screens.journal.questPanel);
 text('ACTIVE QUEST',27,76,PALETTE.screens.journal.chapter,7);
 text(summary?summary.quest.title:'No active assignment in this district.',27,91,PALETTE.screens.journal.body,6);
 if(summary){
  summary.objectives.slice(0,2).forEach((objective,index)=>{
   const line=objective.label+'  '+objective.count+'/'+objective.target;
   const wrapped=wrapJournalLine(line,260,8);
   text(wrapped[0],27,106+index*12,objective.count>=objective.target?PALETTE.screens.journal.completed:PALETTE.screens.journal.objective,6);
  });
  if(summary.objectives.length>2)text('+'+(summary.objectives.length-2)+' more objectives',27,130,PALETTE.screens.journal.muted,5);
 }else{
  text('No current objective is assigned.',27,108,PALETTE.screens.journal.completed,6);
 }
 text(relaySpots.length?'RELAYS  '+relayCount()+'/'+relaySpots.length:'EXITS  '+(district.exits||[]).length,226,76,PALETTE.screens.journal.completed,6);

 const footer=Math.floor(H*.92);
 const start=Math.max(148,Math.floor(H*.34)),lineHeight=14;
 text('RECENT EVENTS',18,start,PALETTE.screens.journal.chapter,7);
 let y=start+18;
 const entries=state.journal.slice(-12);
 entries.forEach(entry=>{
  if(y>=footer-12)return;
  const lines=wrapJournalLine(entry,265,8);
  rect(19,y-6,3,3,PALETTE.screens.journal.bullet);
  lines.slice(0,2).forEach((line,i)=>{
   if(y+i*lineHeight<footer-8)text(line,27,y+i*lineHeight,PALETTE.screens.journal.objective,6);
  });
  y+=Math.max(1,Math.min(2,lines.length))*lineHeight+3;
 });
 rect(18,footer,284,19,PALETTE.screens.journal.questPanel);
 text('FIELD LOG // '+district.name.toUpperCase(),27,footer+13,PALETTE.screens.journal.muted,6);
}
