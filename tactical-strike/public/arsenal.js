import {catalog,guests} from './collection.js';
import * as THREE from 'three';

export const models = {
 rifle: 'ak47 m4a1 aug awp famas g3sg1 galil m3 m249 mac10 mp5 p90 scout sg550 sg552 tmp ump45 xm1014'.split(' '),
 pistol: 'usp glock18 deagle elite fiveseven p228'.split(' '),
 knife: ['karambit','knife']
};
const key='tactical-strike.armario.v1';
let saved;
try {saved=JSON.parse(localStorage.getItem(key))||{};}catch{saved={};}
const count=(n,fallback)=>Number.isSafeInteger(n)&&n>=0?n:fallback;
export const kit={chests:count(saved.chests,1),progress:count(saved.progress,0)%3,owned:['vanila',...catalog.map(i=>i.id).filter(k=>k!=='vanila'&&Array.isArray(saved.owned)&&saved.owned.includes(k))],operator:count(saved.operator,0)};
for(const [slot,list] of Object.entries(models))kit[slot]=list.includes(saved[slot])?saved[slot]:list[0];
for(const [slot,field] of [['knife','finish'],['rifle','riflePaint'],['pistol','pistolPaint']]){
 kit[field]=catalog.some(i=>i.slot===slot&&i.id===saved[field]&&kit.owned.includes(i.id))?saved[field]:'vanila';
}
if(kit.operator>=6&&!kit.owned.includes(guests[kit.operator-6]?.[0]))kit.operator=0;
const el=id=>document.getElementById(id);
export function save(){try{localStorage.setItem(key,JSON.stringify(kit));}catch{el('lockerMessage').textContent='O navegador bloqueou o salvamento local.';} window.dispatchEvent(new Event("kit-change"));}
export function earnChest(){kit.chests++;save();}
export function trainingKill(){kit.progress++;if(kit.progress===3){kit.progress=0;earnChest();return true;}save();return false;}
const textureCache=new Map(),geometryCache=new Map();
function texture(url){
 if(!textureCache.has(url))textureCache.set(url,new THREE.TextureLoader().loadAsync(url).then(t=>{t.colorSpace=THREE.SRGBColorSpace;return t;}));
 return textureCache.get(url);
}
async function geometry(id){
 if(!geometryCache.has(id))geometryCache.set(id,(async()=>{
  const read=async suffix=>{const r=await fetch('/arsenal/'+id+suffix);if(!r.ok)throw Error('Modelo indisponível: '+id);return r;};
  const [groups,bytes]=await Promise.all([read('.json').then(r=>r.json()),read('.bin').then(r=>r.arrayBuffer())]);
  const data=new THREE.InterleavedBuffer(new Float32Array(bytes),5),geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.InterleavedBufferAttribute(data,3,0));geo.setAttribute('uv',new THREE.InterleavedBufferAttribute(data,2,3));
  groups.forEach(([start,n],i)=>geo.addGroup(start,n,i));
  return {geo,groups};
 })());
 return geometryCache.get(id);
}
export async function weaponModel(id,finish=kit.finish,bladeOnly=false){
 const {geo,groups}=await geometry(id);
 const mats=await Promise.all(groups.map(async ([,,file,name])=>{
  const blade=name==='karam.bmp',visible=name!=='silvermap.bmp'&&(!bladeOnly||blade);
  const map=visible?await texture(blade?'/arsenal/finishes/'+finish+'.webp':((finish==='lapa'||finish==='azulejo')&&!/arm|hand|glove|sleeve/i.test(name)?'/paint/'+finish+'.webp':'/arsenal/textures/'+file)):null;
  return new THREE.MeshBasicMaterial({map,visible,side:THREE.DoubleSide,toneMapped:false});
 }));
 const mesh=new THREE.Mesh(geo,mats);mesh.rotation.y=Math.PI/2;return mesh;
}
export function freeModel(mesh){mesh?.material.forEach(m=>m.dispose());}
const names={ak47:'AK-47',m4a1:'M4A1',karambit:'Karambit',knife:'Faca HD',glock18:'Glock-18',elite:'Dual Elites'};
export const modelName=id=>names[id]||id.toUpperCase();
