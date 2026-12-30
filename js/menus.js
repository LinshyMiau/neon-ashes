import {battleContext,characterSheets,itemCatalog} from './data.js';
import {showChoiceDialog,showDialog} from './dialog.js';
import {getCurrentDistrict} from './districts.js';
import {hpUI,save,say,screen,startNewGame,state} from './state.js';

export function openCharacterSheet(name='Kira'){
 const c=characterSheets[name];if(!c)return;
 const detail=name==='Kira'?'CURRENT CONDITION\nHP '+state.hp+'/'+state.maxHp+'   MP '+state.mp+'/'+state.maxMp:
  'CONDITION\nOn field duty · available for deployment';
 const body='LEVEL '+c.level+'  //  '+c.className+'\n'+c.role+'\n\nPOWER '+c.power+'   DEFENCE '+c.defence+'   SPEED '+c.speed+'\n\nEQUIPMENT\n'+c.equipment+'\n\nABILITIES\n'+c.abilities+'\n\n'+detail;
 showDialog('DOSSIER // '+name.toUpperCase(),body,'CLOSE');
}
function useFieldItem(id){
 const item=itemCatalog.find(x=>x.id===id);if(!item)return;
 if(item.combatOnly){say(item.name+' can only be used during combat.');return}
 const ctx=battleContext();
 if(!item.canUse(ctx)){
  say(item.quantity(ctx)<=0?'No '+item.name+' left.':item.name+' would have no effect right now.');
  return;
 }
 const result=item.use(ctx);
 save();hpUI();say(item.name+' used: '+result+'.');
}
function openBag(){
 const choices=itemCatalog.map(item=>({
  label:item.name.toUpperCase()+'  ×'+Number(state.inventory[item.id]||0),
  description:item.description+(item.combatOnly?' · combat only':''),
  disabled:!item.canUse(battleContext())||item.combatOnly,
  action:()=>useFieldItem(item.id)
 }));
 choices.push({label:'CLOSE',description:'Return to '+getCurrentDistrict().name,action:()=>{}});
 showChoiceDialog('KIRA','FIELD INVENTORY','Supplies are limited. Choose an item to use.',choices);
}

export function openFieldMenu(){
 const restDescription=state.hp>=state.maxHp&&state.mp>=state.maxMp?'Kira is already fully recovered.':
  state.credits<5?'Requires 5 credits; you have '+state.credits+'.':'Restore up to 10 HP and 4 MP for 5 credits.';
 showChoiceDialog('FIELD MENU','FIELD OPTIONS','Choose what to do.',[
  {label:'BAG // INVENTORY',description:'Use a medkit, ether cell or other supplies.',action:()=>openBag()},
  {label:'REST // 5 CREDITS',description:restDescription,disabled:(state.hp>=state.maxHp&&state.mp>=state.maxMp)||state.credits<5,action:()=>rest()},
  {label:'NEW GAME',description:'Start over and erase the saved progress on this device.',action:()=>confirmNewGame()},
  {label:'HOW TO PLAY',description:'Controls, interactions and combat basics.',action:()=>help()},
  {label:'CLOSE',description:'Return to the district.',action:()=>{}}
 ]);
}
function confirmNewGame(){
 showChoiceDialog('SYSTEM','CONFIRM NEW GAME',
  'Start over? This permanently clears your saved progress on this device.',
  [
   {label:'START NEW GAME',description:'Erase the current save and begin again.',action:()=>startNewGame()},
   {label:'CANCEL',description:'Keep your current progress.',action:()=>{}}
  ]);
}
function help(){
 showDialog('HOW TO PLAY',
 'MOVEMENT\nPress and hold an arrow on the D-pad to move. Drag across the arrows to change direction; release or return to the centre to stop.\n\nINTERACTION\nMove beside a doorway, relay, crate or gate and press INTERACT. You never enter a building just by walking into its door.\n\nMENU\nBAG contains consumables. REST spends 5 credits to recover up to 10 HP and 4 MP.\n\nMAP\nThe map is a district overview: it marks your position, buildings, relay status, hostiles and the next objective. It is not another playable area.\n\nCOMBAT\nChoose ATTACK, SPELL or ITEM, then select an action before the turn timer expires.',
 'GOT IT',()=>{});
}
function rest(){
 if(screen!=='field')return;
 const hpGain=Math.min(10,state.maxHp-state.hp);
 const mpGain=Math.min(4,state.maxMp-state.mp);
 if(hpGain===0&&mpGain===0){say('Kira is already fully recovered.');return}
 if(state.credits<5){say('Rest costs 5 credits. Not enough credits.');return}
 state.credits-=5;
 state.hp+=hpGain;
 state.mp+=mpGain;
 save();hpUI();say('Kira rests: +'+hpGain+' HP, +'+mpGain+' MP, −5 credits.');
}
