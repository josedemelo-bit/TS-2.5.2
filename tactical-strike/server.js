const express=require('express'),http=require('http'),path=require('path');
const {Server}=require('socket.io'),THREE=require('three');
const {Match}=require('./match');
const app=express(),server=http.createServer(app),io=new Server(server);
app.use('/vendor/three',express.static(path.join(__dirname,'node_modules/three')));
app.use(express.static(path.join(__dirname,'public')));
const maps=new Map();
function getMap(id){if(maps.has(id))return maps.get(id);const map=require('./public/maps/'+id+'/map.json');
 const walls=map.groups.filter(g=>g.solid).map(g=>{const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(g.positions,3));geo.computeBoundingSphere();return new THREE.Mesh(geo,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));});
 const ray=new THREE.Raycaster();const blocked=(a,b)=>{ray.set(a,b.clone().sub(a).normalize());ray.far=a.distanceTo(b)-.03;return ray.intersectObjects(walls).length>0;};
 const entry={map,blocked};maps.set(id,entry);return entry;
}
const rooms=new Map();
io.on('connection',socket=>{
 let room=null,code=null;
 socket.on('join',data=>{if(room)return;code=String(data?.room||'AMIGOS').toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,16)||'AMIGOS';
  const mapId=['sampa','pool','chaves','rio'].includes(data?.map)?data.map:'rio';
  const capacity=data?.mode==='1v1'?2:4;
  if(!rooms.has(code)){const {map,blocked}=getMap(mapId);const match=new Match(map.spawns,blocked,undefined,{},capacity);match.mapId=mapId;rooms.set(code,match);}
  if(rooms.get(code).capacity!==capacity){socket.emit('rejected','Esta sala usa outro modo. Escolha outro código.');return;}
  if(rooms.get(code).mapId!==mapId){socket.emit('rejected','Esta sala usa outro mapa. Escolha '+rooms.get(code).mapId+' ou outro código de sala.');return;}
  room=rooms.get(code);
  if(!room.add(socket.id,data?.name)){room=null;socket.emit('rejected','Sala cheia. Use outro código.');return;}
  room.players[socket.id].operator=Number.isInteger(data?.operator)&&data.operator>=0&&data.operator<10?data.operator:0;
  const loadout={};for(const slot of ['rifle','pistol','knife','finish','riflePaint','pistolPaint']){
   const value=data?.loadout?.[slot];if(typeof value==='string'&&/^[a-z0-9_]{1,16}$/.test(value))loadout[slot]=value;
  }
  if(!loadout.finish||!require('fs').existsSync(path.join(__dirname,'public','arsenal','finishes',loadout.finish+'.webp')))loadout.finish='vanila';
  loadout.riflePaint=loadout.riflePaint==='lapa'?'lapa':'vanila';
  loadout.pistolPaint=loadout.pistolPaint==='azulejo'?'azulejo':'vanila';
  room.players[socket.id].loadout=loadout;
  socket.join(code);socket.emit('message','Sala '+code+' · Clique em PRONTO quando todos entrarem.');
 });
 socket.on('ready',()=>room?.ready(socket.id));socket.on('buy',item=>{if(!room?.buy(socket.id,item))socket.emit('message','Compra indisponível: confira créditos e fase.');});
 socket.on('equip',w=>room?.equip(socket.id,w));socket.on('reload',()=>room?.reload(socket.id));
 socket.on('move',d=>{if(room&&!room.move(socket.id,d)){const p=room.players[socket.id];if(p)socket.emit('correction',{x:p.x,y:p.y,z:p.z});}});
 socket.on('shoot',d=>{const result=room?.shoot(socket.id,d);if(result)socket.emit('shotResult',result);});
 socket.on('disconnect',()=>{if(!room)return;room.remove(socket.id);if(!Object.keys(room.players).length)rooms.delete(code);});
});
const ticker=setInterval(()=>{for(const [code,room]of rooms){const phase=room.phase;room.tick();if(phase==='end'&&room.phase==='finished'){const team=room.scores[0]>room.scores[1]?0:1;for(const p of Object.values(room.players))if(p.team===team)io.to(p.id).emit('reward');}io.to(code).emit('match',{...room.snapshot(),map:room.mapId});}},50);
const PORT=process.env.PORT||3000;server.listen(PORT,'0.0.0.0',()=>console.log('Tactical Strike na porta '+PORT));
process.on('SIGTERM',()=>{clearInterval(ticker);io.close();server.close();});
