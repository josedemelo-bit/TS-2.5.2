export const tiers = [
 ['Comum','#b8c4c7',12], ['Incomum','#8fd77f',8], ['Rara','#69baff',5],
 ['Épica','#c495ff',3], ['Lendária','#ffc05e',1]
];
export const guests = [
 ['travis','Travis Scott',4], ['igor','Tyler · IGOR',3],
 ['chromakopia','Tyler · CHROMAKOPIA',4], ['skate','Tyler · Skate',2]
];
const blades = [
 ['vanila','Original',0], ['blue_steel','Aço azul',1], ['boreal_forest','Floresta boreal',0],
 ['case_handed','Cementada',2], ['damascus','Damasco',2], ['dopler1','Doppler I',3],
 ['dopler2','Doppler II',3], ['dopler3','Doppler III',3], ['karam_cw','Teia carmesim',2],
 ['karam_fade','Degradê',3], ['karam_slaughter','Abate',2], ['karam_tt','Dente de tigre',2],
 ['marble_fade','Mármore',4], ['night','Noite',0], ['garoa','Garoa',3]
];
export const catalog = [
 ...blades.map(([id,name,tier])=>({id,name,tier,slot:'knife',art:'/arsenal/finishes/'+id+'.webp'})),
 {id:'lapa',name:'Grafite da Lapa',tier:3,slot:'rifle',art:'/paint/lapa.webp'},
 {id:'azulejo',name:'Azulejo',tier:2,slot:'pistol',art:'/paint/azulejo.webp'},
 ...guests.map(([id,name,tier],i)=>({id,name,tier,slot:'operator',index:i+6,art:'/guests/'+id+'.webp'}))
];
export function drawReward(pool,random=Math.random){
 let roll=random()*pool.reduce((sum,item)=>sum+tiers[item.tier][2],0);
 return pool.find(item=>(roll-=tiers[item.tier][2])<0) || pool.at(-1);
}
