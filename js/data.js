import {battle} from './battle.js';
import {state} from './state.js';

// Reusable party dossiers feed both the Crew screen and the modal character sheets.
export const characterSheets={
 Kira:{name:'Kira',role:'Field operative',className:'Relay Adept',level:3,hp:24,mp:8,speed:8,power:8,defence:6,equipment:'Floodline jacket // Arc baton',abilities:'Strike · Signal Pulse · Mend'},
 Vex:{name:'Vex',role:'Tactical support',className:'Signal Scout',level:3,hp:21,mp:10,speed:10,power:6,defence:5,equipment:'Scout rig // Signal lens',abilities:'Trace · Jam · Feint'},
 Morrow:{name:'Morrow',role:'Field medic',className:'Warden Medic',level:3,hp:26,mp:9,speed:6,power:5,defence:8,equipment:'Med harness // Salvaged shield',abilities:'Triage · Barrier · Extract'}
};
// Effects are small, composable operations. Spells and items merely package effects and costs.
export class Effect{
 constructor(type,power=0,duration=0){this.type=type;this.power=power;this.duration=duration}
 canApply(ctx){
  const s=ctx.state,b=ctx.battle;
  if(this.type==='damage')return !!b&&b.enemyHp>0;
  if(this.type==='heal')return s.hp<s.maxHp;
  if(this.type==='restoreMp')return s.mp<s.maxMp;
  if(this.type==='guard')return !!b&&!b.guard;
  if(this.type==='weaken')return !!b&&!b.weaken;
  if(this.type==='focus')return !!b;
  return false;
 }
 apply(ctx){
  const s=ctx.state,b=ctx.battle;
  if(this.type==='damage'&&b){b.enemyHp=Math.max(0,b.enemyHp-this.power);return this.power+' damage'}
  if(this.type==='heal'){const n=Math.min(this.power,s.maxHp-s.hp);s.hp+=n;return n>0?'+'+n+' HP':'HP already full'}
  if(this.type==='restoreMp'){const n=Math.min(this.power,s.maxMp-s.mp);s.mp+=n;return n>0?'+'+n+' MP':'MP already full'}
  if(this.type==='guard'&&b){b.guard=true;return 'barrier raised'}
  if(this.type==='weaken'&&b){b.weaken=true;return 'hostile weakened'}
  if(this.type==='focus'&&b){b.focusBonus=(b.focusBonus||0)+this.power;return 'next attack empowered'}
  return 'no effect';
 }
}
class Spell{
 constructor({id,name,cost,description,effects}){Object.assign(this,{id,name,cost,description,effects})}
 canUse(ctx){return ctx.state.mp>=this.cost&&this.effects.some(effect=>effect.canApply(ctx))}
 use(ctx){
  if(ctx.state.mp<this.cost)return 'Not enough MP.';
  if(!this.canUse(ctx))return this.name+' would have no effect.';
  ctx.state.mp-=this.cost;
  return this.effects.map(e=>e.apply(ctx)).join(' · ');
 }
}
class Item{
 constructor({id,name,description,effects,combatOnly=false}){Object.assign(this,{id,name,description,effects,combatOnly})}
 quantity(ctx){return Number(ctx.state.inventory?.[this.id]||0)}
 canUse(ctx){
  return this.quantity(ctx)>0&&(!this.combatOnly||!!ctx.battle)&&this.effects.some(effect=>effect.canApply(ctx));
 }
 use(ctx){
  if(!this.canUse(ctx)){
   if(this.quantity(ctx)<=0)return 'No '+this.name+' left.';
   if(this.combatOnly&&!ctx.battle)return 'This item can only be used in combat.';
   return this.name+' would have no effect.';
  }
  ctx.state.inventory[this.id]=this.quantity(ctx)-1;
  return this.effects.map(e=>e.apply(ctx)).join(' · ');
 }
}
export const spellBook=[
 new Spell({id:'pulse',name:'Signal Pulse',cost:3,description:'Arc damage; disrupts the target.',effects:[new Effect('damage',15),new Effect('weaken')]}),
 new Spell({id:'mend',name:'Mend',cost:4,description:'Restore 12 HP.',effects:[new Effect('heal',12)]}),
 new Spell({id:'veil',name:'Static Veil',cost:2,description:'Reduce the next incoming hit.',effects:[new Effect('guard')]})
];
export const itemCatalog=[
 new Item({id:'medkit',name:'Medkit',description:'Restore 14 HP.',effects:[new Effect('heal',14)]}),
 new Item({id:'ether',name:'Ether Cell',description:'Restore 5 MP.',effects:[new Effect('restoreMp',5)]}),
 new Item({id:'stim',name:'Adrenaline',description:'Empower the next attack.',effects:[new Effect('focus',5)],combatOnly:true})
];
export const attackList=[
 {id:'strike',name:'Strike',description:'Reliable single-target hit.',min:9,max:13},
 {id:'heavy',name:'Heavy Blow',description:'Slow, high-impact attack.',min:14,max:18},
 {id:'quick',name:'Quick Jab',description:'Light hit that disrupts.',min:6,max:9,weaken:true}
];
export const battleContext=()=>({state,battle});

