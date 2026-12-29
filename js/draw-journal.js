'use strict';

// Journal text wrapping and journal screen.
// Classic script: functions intentionally share the game's global scope.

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

function drawJournal(){
 rect(0,0,W,H,'#10212b');
 text('MISSION LOG',14,22,'#d9e9e9',9);
 rect(10,30,300,H-42,'#1a303b');
 text('CHAPTER '+state.chapter+' // THE FLOODLINE',18,46,'#e4c98f',7);

 const next=relaySpots.find(r=>!isRelayActive(r));
 const objective=state.chapter>=3?'The signal beyond the gate is waiting.':
  allRelaysActive()?'Reach the Warden Gate to the north.':
  next?'Locate and synchronise '+next.name+'.':'Synchronise all '+relaySpots.length+' relays.';
 rect(18,58,284,Math.floor(H*.17),'#203945');
 text('ACTIVE OBJECTIVE',27,76,'#e4c98f',7);
 const objectiveLines=wrapJournalLine(objective,260,8);
 objectiveLines.slice(0,2).forEach((line,i)=>text(line,27,96+i*15,'#d3e0df',6));
 text('RELAYS  '+relayCount()+'/'+relaySpots.length,27,126,'#83d4c5',7);

 const footer=Math.floor(H*.92);
 const start=Math.floor(H*.29),lineHeight=14;
 text('RECENT EVENTS',18,start,'#e4c98f',7);
 let y=start+18;
 const entries=state.journal.slice(-12);
 entries.forEach(entry=>{
  if(y>=footer-12)return;
  const lines=wrapJournalLine(entry,265,8);
  rect(19,y-6,3,3,'#79c8c0');
  lines.slice(0,2).forEach((line,i)=>{
   if(y+i*lineHeight<footer-8)text(line,27,y+i*lineHeight,'#cad9da',6);
  });
  y+=Math.max(1,Math.min(2,lines.length))*lineHeight+3;
 });
 rect(18,footer,284,19,'#203945');
 text('FIELD LOG // FLOODLINE SECTOR 09',27,footer+13,'#9fc6c7',6);
}
