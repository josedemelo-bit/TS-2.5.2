import * as THREE from 'three';
import {kit,models,modelName,weaponModel,freeModel,save} from './arsenal.js';
import {loadOperators,createOperator,animateOperator,disposeOperator,applyLoadout,OPERATORS} from './characters.js';
import {catalog,tiers,drawReward} from './collection.js';

const el=id=>document.getElementById(id);
const field={knife:'finish',rifle:'riflePaint',pistol:'pistolPaint'};
const find=id=>catalog.find(i=>i.id===id);
function choices(select,pairs,current){
 select.replaceChildren(...pairs.map(([value,text])=>new Option(text,value)));
 select.value=current;
}
function card(item){
 const box=document.createElement('div'),title=document.createElement('strong'),rarity=document.createElement('small');
 box.className='lootCard';box.style.setProperty('--tier',tiers[item.tier][1]);
 box.style.setProperty('--art','url("'+item.art+'")');
 title.textContent=item.name;rarity.textContent=tiers[item.tier][0];box.append(title,rarity);return box;
}
function preview(){
 const canvas=el('modelStage'),renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.02,12);
 scene.add(new THREE.HemisphereLight(0xfff3dc,0x8192a9,2.3));
 const light=new THREE.DirectionalLight(0xffeed1,2.4);light.position.set(-3,4,3);scene.add(light);
 const pivot=new THREE.Group();scene.add(pivot);
 let sequence=0,subject=null,person=false,t=0;
 async function set(slot,model,skin){
  const token=++sequence;let next;
  try{
   if(slot==='operator'){await loadOperators();next=createOperator(Number(model));applyLoadout(next,'rifle',kit);}
   else next=await weaponModel('held-'+model,skin);
  }catch(e){if(token===sequence)el('stageName').textContent='Prévia indisponível';console.error(e);return;}
  const isPerson=slot==='operator';
  if(token!==sequence){if(isPerson)disposeOperator(next);else freeModel(next);return;}
  if(subject){pivot.remove(subject);if(person)disposeOperator(subject);else freeModel(subject);}
  person=isPerson;subject=next;
  if(person){next.position.y=-.9;next.rotation.y=-.16;}
  else{
   const bounds=new THREE.Box3().setFromObject(next),size=bounds.getSize(new THREE.Vector3());
   const scale=1.65/Math.max(size.x,size.y,size.z);
   next.scale.setScalar(scale);next.position.copy(bounds.getCenter(new THREE.Vector3())).multiplyScalar(-scale);
  }
  pivot.add(next);t=0;
 }
 function draw(dt){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.position.set(0,.05,Math.max(3.65,3.45/camera.aspect));camera.lookAt(0,0,0);camera.updateProjectionMatrix();
  t+=dt;if(person&&subject)animateOperator(subject,dt,0);
  pivot.rotation.y=Math.sin(t*.55)*(person?.12:.46);renderer.render(scene,camera);
 }
 return {set,draw};
}

export function initLobby(onChange){
 const stage=preview(),slot=el('slot'),base=el('baseModel'),appearance=el('appearance');
 const buttons=[...document.querySelectorAll('[data-tab]')];
 let tab='play',opening=false,reward=null;
 function equip(category,model,skin){
  if(category==='operator')kit.operator=Number(model);
  else{kit[category]=model;kit[field[category]]=skin;}
  save();onChange();
 }
 function showSelection(){
  const category=slot.value,isOp=category==='operator';
  const selected=isOp?Number(appearance.value):base.value;
  const item=isOp?catalog.find(i=>i.slot==='operator'&&i.index===selected):find(appearance.value);
  const owned=!item||kit.owned.includes(item.id);
  const equipped=isOp?kit.operator===selected:kit[category]===selected&&kit[field[category]]===appearance.value;
  const tier=tiers[item?.tier||0];
  el('stageName').textContent=isOp?OPERATORS[selected].name:(item?.name||'Original')+' / '+modelName(selected);
  el('skinInfo').textContent=tier[0]+' · '+(owned?'Na coleção':'Disponível nos baús');el('skinInfo').style.color=tier[1];
  el('equipSkin').textContent=equipped?'Equipado':owned?'Equipar':'Bloqueado';
  el('equipSkin').disabled=!owned||equipped;
  stage.set(category,selected,appearance.value);
 }
 function skinChoices(){
  const category=slot.value,isOp=category==='operator';el('modelField').hidden=isOp;
  if(isOp)choices(appearance,OPERATORS.map((o,i)=>[i,o.name]),kit.operator);
  else{
   choices(base,models[category].map(id=>[id,modelName(id)]),kit[category]);
   paintChoices();return;
  }
  showSelection();
 }
 function paintChoices(){
  const category=slot.value;
  const paints=catalog.filter(i=>i.slot===category&&i.id!=='vanila'&&(category!=='knife'||base.value==='karambit'));
  const current=kit[field[category]];
  choices(appearance,[['vanila','Original'],...paints.map(i=>[i.id,i.name])],paints.some(i=>i.id===current)?current:'vanila');
  showSelection();
 }
 function switchTab(next){
  tab=next;for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.tab===tab));
  for(const id of ['play','skins','cases'])el(id+'Pane').hidden=id!==tab;
  el('pageTitle').textContent={play:'LOBBY',skins:'SKINS',cases:'BAÚS'}[tab];el('stage').hidden=tab==='cases';
  if(tab==='play'){el('stageName').textContent=OPERATORS[kit.operator].name;stage.set('operator',kit.operator);}
  if(tab==='skins')skinChoices();
 }
 for(const b of buttons)b.onclick=()=>switchTab(b.dataset.tab);
 slot.onchange=skinChoices;base.onchange=paintChoices;appearance.onchange=showSelection;
 el('equipSkin').onclick=()=>{const op=slot.value==='operator';equip(slot.value,op?appearance.value:base.value,appearance.value);showSelection();};
 function updateChest(){
  const complete=catalog.every(i=>kit.owned.includes(i.id));
  el('openChest').disabled=opening||!kit.chests||complete;
  el('openChest').textContent='Abrir baú · '+kit.chests;
  el('caseProgress').textContent=complete?'Coleção completa.':kit.progress+'/3 eliminações no treino · Ganhe também um baú por vitória online.';
 }
 const reel=el('reel');
 function offset(index){const tile=reel.children[index];return -(tile.offsetLeft+tile.offsetWidth/2);}
 reel.replaceChildren(...catalog.slice(1,10).map(card));
 reel.style.transform='translateX(-320px)';
 el('openChest').onclick=async()=>{
  const pool=catalog.filter(i=>!kit.owned.includes(i.id));if(opening||!kit.chests||!pool.length)return;
  opening=true;reward=drawReward(pool);kit.chests--;kit.owned.push(reward.id);save();
  el('equipReward').hidden=true;el('rewardStatus').textContent='Sorteando…';
  const winner=27,items=Array.from({length:34},(_,i)=>i===winner?reward:catalog[Math.floor(Math.random()*catalog.length)]);
  reel.replaceChildren(...items.map(card));
  const from='translateX('+offset(3)+'px)',to='translateX('+offset(winner)+'px)';
  reel.style.transform=to;
  const spin=reel.animate([{transform:from},{transform:to}],{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?120:3500,easing:'cubic-bezier(.09,.65,.16,1)'});
  await spin.finished;
  opening=false;el('rewardStatus').textContent=reward.name+' · '+tiers[reward.tier][0]+' · Adicionada à coleção';
  el('equipReward').hidden=false;updateChest();
 };
 el('equipReward').onclick=()=>{
  if(!reward||opening)return;
  equip(reward.slot,reward.index??(reward.slot==='knife'?'karambit':kit[reward.slot]),reward.id);
  slot.value=reward.slot;switchTab('skins');el('equipReward').hidden=true;
 };
 window.addEventListener('kit-change',updateChest);
 el('musicKey').onclick=()=>el('musicDialog').showModal();el('closeMusic').onclick=()=>el('musicDialog').close();
 updateChest();switchTab('play');return {draw:dt=>{if(tab!=='cases')stage.draw(dt);}};
}
