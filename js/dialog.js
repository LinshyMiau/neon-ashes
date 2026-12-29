import {$} from './config.js';

class DialogueBox{
 constructor(root){this.root=root;this.action=null}
 open({speaker='SYSTEM',title='MESSAGE',text='',button='CONTINUE',action=null,choices=null}){
  $('dialogSpeaker').textContent=speaker.toUpperCase();$('dialogTitle').textContent=title;$('dialogText').textContent=text;
  const host=$('dialogChoices');host.replaceChildren();this.action=action;
  const main=$('dialogButton');
  if(Array.isArray(choices)&&choices.length){
   main.style.display='none';
   choices.forEach(choice=>{
    const b=document.createElement('button');b.type='button';b.disabled=!!choice.disabled;
    const label=document.createElement('span');label.textContent=choice.label;b.appendChild(label);
    if(choice.description){const small=document.createElement('small');small.textContent=choice.description;b.appendChild(small)}
    b.addEventListener('click',()=>{if(b.disabled)return;const fn=choice.action;this.close();if(fn)fn()});host.appendChild(b);
   });
  }else{main.style.display='block';main.textContent=button}
  this.root.classList.add('show');
 }
 close(){this.root.classList.remove('show');const fn=this.action;this.action=null;$('dialogButton').style.display='block';if(fn)fn()}
}
let dialogueBox=null,dialogUiInitialized=false;
export function initializeDialogUI(){
 if(dialogUiInitialized)return false;
 dialogueBox=new DialogueBox($('overlay'));
 $('dialogButton').addEventListener('click',closeDialog);
 $('dismissHint').addEventListener('click',()=>$('installHint').style.display='none');
 // Capture phase: keep movement and interact keys away from the game while a dialog is open.
 window.addEventListener('keydown',e=>{if($('overlay').classList.contains('show'))e.stopPropagation()},true);
 dialogUiInitialized=true;
 return true;
}
export function showDialog(title,body,btn,action){dialogueBox.open({speaker:'SYSTEM',title,text:body,button:btn,action})}
export function showChoiceDialog(speaker,title,body,choices){dialogueBox.open({speaker,title,text:body,choices})}
function closeDialog(){dialogueBox.close()}
