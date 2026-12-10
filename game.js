(()=>{'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d',{alpha:false});
let W=960,H=540,DPR=1;
function resize(){DPR=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0)}addEventListener('resize',resize);resize();
const mapSize=32,map=[];for(let y=0;y<mapSize;y++){map[y]=[];for(let x=0;x<mapSize;x++)map[y][x]=(x===0||y===0||x===mapSize-1||y===mapSize-1)?1:0}
// organic clearings and stone outcrops
for(let i=0;i<170;i++){let x=2+Math.floor(Math.random()*28),y=2+Math.floor(Math.random()*28);if(Math.hypot(x-16,y-16)>3)map[y][x]=Math.random()<.14?2:Math.random()<.25?3:0}
const player={x:16.5,y:16.5,a:0,pitch:0,hp:100,hunger:82,held:1,bob:0};
const keys={},inventory=[{name:'Grass',c:'#5d773e',n:64},{name:'Stone',c:'#777a75',n:48},{name:'Oak',c:'#735236',n:32},{name:'Torch',c:'#dfb84d',n:18},{name:'Coal',c:'#41494a',n:12},{name:'Berry',c:'#963e3c',n:8}];
function makeTex(base,kind){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,64,64);let seed=kind*91;for(let i=0;i<110;i++){seed=(seed*1664525+1013904223)>>>0;let a=(seed%28)-14;x.fillStyle=`rgba(${a>0?'255':'0'},${a>0?'255':'0'},${a>0?'255':'0'},${Math.abs(a)/180})`;let s=2+(seed%7),px=seed%64,py=(seed>>>8)%64;x.fillRect(px,py,s,s)}if(kind===0){for(let i=0;i<30;i++)x.fillStyle=i%2?'#526d32':'#6f8448',x.fillRect(i*3%64,(i*7)%64,3,15)}if(kind===1){for(let i=0;i<9;i++){x.strokeStyle='#626660';x.lineWidth=2;x.beginPath();let px=(i*17)%64;x.moveTo(px,0);x.lineTo(px+(i%3-1)*12,64);x.stroke()}}if(kind===2){for(let i=0;i<8;i++){x.fillStyle=i%2?'#6b4930':'#896340';x.fillRect(i*8,0,3,64)}}if(kind===3){x.fillStyle='#777d76';for(let i=0;i<18;i++)x.fillRect((i*11)%64,(i*7)%64,6,6)}return c}
const textures=[makeTex('#66824a',0),makeTex('#777b73',1),makeTex('#765138',2),makeTex('#747873',3)];
const mobs=[];for(let i=0;i<8;i++){let x,y;do{x=3+Math.random()*26;y=3+Math.random()*26}while(map[Math.floor(y)][Math.floor(x)]||Math.hypot(x-player.x,y-player.y)<7);mobs.push({x,y,hp:100,type:i%3,a:Math.random()*6.28,st:'PATROL',cool:0,step:0,flank:Math.random()<.5?-1:1,seen:0,lastSeen:{x:player.x,y:player.y},memory:0,search:Math.random()*6.28,patrol:{x,y},patrolTimer:0,pathTimer:0,path:[],alert:0,hearingCooldown:0})}
const trees=[];for(let i=0;i<55;i++){let x=2+Math.random()*28,y=2+Math.random()*28;if(!map[Math.floor(y)][Math.floor(x)]&&Math.hypot(x-player.x,y-player.y)>5)trees.push({x,y,s:.8+Math.random()*.5})}
const dayStart=performance.now();let started=false,last=performance.now(),zoffset=0;
function cell(x,y){x=Math.floor(x);y=Math.floor(y);return map[y]?.[x]||0}
function canStand(x,y){return !cell(x-.25,y-.25)&&!cell(x+.25,y-.25)&&!cell(x-.25,y+.25)&&!cell(x+.25,y+.25)}
function findPath(start,end){
 const sx=Math.max(1,Math.min(30,start.x)),sy=Math.max(1,Math.min(30,start.y));
 const ex=Math.max(1,Math.min(30,end.x)),ey=Math.max(1,Math.min(30,end.y));
 const queue=[{x:sx,y:sy,p:[{x:sx,y:sy}]}],seen=new Set([sx+','+sy]);
 for(let i=0;i<queue.length&&i<350;i++){const q=queue[i];if(q.x===ex&&q.y===ey)return q.p;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=q.x+dx,y=q.y+dy,k=x+','+y;if(!seen.has(k)&&x>0&&y>0&&x<31&&y<31&&!cell(x,y)){seen.add(k);queue.push({x,y,p:q.p.concat({x,y})})}}}
 return []
}
function moveMob(m,dt){
 if(m.hp<=0)return;
 let dx=player.x-m.x,dy=player.y-m.y,dist=Math.hypot(dx,dy),toPlayer=Math.atan2(dy,dx);
 let facing=Math.atan2(Math.sin(toPlayer-m.a),Math.cos(toPlayer-m.a));
 let hasSight=dist<13&&Math.abs(facing)<1.9&&!rayBlock(m.x,m.y,toPlayer,dist);
 m.hearingCooldown=Math.max(0,m.hearingCooldown-dt);
 let hearing=dist<5&&m.hearingCooldown<=0&&(keys.KeyW||keys.KeyS||keys.KeyA||keys.KeyD||keys.ShiftLeft||keys.ShiftRight);
 if(hearing){m.lastSeen={x:player.x,y:player.y};m.memory=Math.max(m.memory,3);m.hearingCooldown=1.4}
 if(hasSight){m.lastSeen={x:player.x,y:player.y};m.memory=7;m.seen=.2;
  if(dist<11)mobs.forEach(a=>{if(a!==m&&a.hp>0&&Math.hypot(a.x-m.x,a.y-m.y)<7){a.lastSeen={x:m.lastSeen.x,y:m.lastSeen.y};a.memory=Math.max(a.memory,5);a.alert=1.5}})
 }else{m.seen=Math.max(0,m.seen-dt);m.memory=Math.max(0,m.memory-dt)}
 m.alert=Math.max(0,m.alert-dt);
 if(hasSight){m.st=m.hp<45?'RETREAT':dist<2.2?'ENGAGE':m.type===1?'AMBUSH':'HUNT'}
 else if(m.memory>0)m.st='INVESTIGATE';
 else m.st='PATROL';
 let target={x:m.lastSeen.x,y:m.lastSeen.y};
 if(m.st==='PATROL'){
  m.patrolTimer-=dt;
  if(m.patrolTimer<=0||Math.hypot(m.patrol.x-m.x,m.patrol.y-m.y)<.65){
   for(let tries=0;tries<12;tries++){let x=Math.max(1.5,Math.min(30.5,m.x+(Math.random()-.5)*8)),y=Math.max(1.5,Math.min(30.5,m.y+(Math.random()-.5)*8));if(canStand(x,y)){m.patrol={x,y};break}}
   m.patrolTimer=3+Math.random()*4
  }
  target=m.patrol
 }
 if(m.st==='RETREAT'){
  let away=Math.atan2(m.y-player.y,m.x-player.x)+m.flank*.55;
  target={x:Math.max(1,Math.min(30,m.x+Math.cos(away)*5)),y:Math.max(1,Math.min(30,m.y+Math.sin(away)*5))}
 }else if(m.st==='AMBUSH'&&dist>3){
  let side=toPlayer+m.flank*Math.PI/2;
  target={x:Math.max(1,Math.min(30,player.x+Math.cos(side)*2.5)),y:Math.max(1,Math.min(30,player.y+Math.sin(side)*2.5))}
 }
 let tx=target.x-m.x,ty=target.y-m.y,ang=Math.atan2(ty,tx);
 m.pathTimer-=dt;
 if(m.pathTimer<=0){m.pathTimer=.45;m.path=findPath({x:Math.floor(m.x),y:Math.floor(m.y)},{x:Math.floor(target.x),y:Math.floor(target.y)})}
 if(m.path&&m.path.length>1){let next=m.path[1];tx=next.x+.5-m.x;ty=next.y+.5-m.y;ang=Math.atan2(ty,tx)}
 let speed=m.type===1?1.5:m.type===2?1.08:.8;
 if(m.st==='ENGAGE')speed*=dist<1.1?.35:1.05;
 if(m.st==='INVESTIGATE')speed*=1.1;
 if(m.st==='PATROL')speed*=.42;
 if(m.st==='RETREAT')speed*=1.15;
 if(m.st==='AMBUSH')speed*=.9;
 if(m.cool>0)m.cool-=dt;
 else if(hasSight&&dist<1.65){player.hp-=dt*(m.type===2?9:12);m.cool=.65}
 let nx=m.x+Math.cos(ang)*speed*dt,ny=m.y+Math.sin(ang)*speed*dt;
 if(canStand(nx,ny)){m.x=nx;m.y=ny}else{let options=[ang+m.flank*Math.PI/2,ang-m.flank*Math.PI/2,ang+Math.PI];for(const a of options){nx=m.x+Math.cos(a)*speed*dt*1.4;ny=m.y+Math.sin(a)*speed*dt*1.4;if(canStand(nx,ny)){m.x=nx;m.y=ny;break}}}
 m.a=ang;m.step+=dt*speed*7
}
function rayBlock(x,y,a,maxD){let dx=Math.cos(a),dy=Math.sin(a),cx=x,cy=y,dist=0;for(let i=0;i<maxD*50;i++){cx+=dx*.02;cy+=dy*.02;dist+=.02;if(cell(cx,cy))return dist; }return 0}
function render(){let now=performance.now(),dt=Math.min(.033,(now-last)/1000);last=now;if(started){update(dt)}renderWorld(dt);requestAnimationFrame(render)}
function update(dt){let ang=player.a,s=Math.sin(ang),c=Math.cos(ang),spd=(keys.ShiftLeft||keys.ShiftRight)?3.2:2.15;if(keys.KeyW){let nx=player.x+c*spd*dt,ny=player.y+s*spd*dt;if(canStand(nx,ny)){player.x=nx;player.y=ny}}if(keys.KeyS){let nx=player.x-c*spd*dt,ny=player.y-s*spd*dt;if(canStand(nx,ny)){player.x=nx;player.y=ny}}if(keys.KeyA){let nx=player.x+s*spd*dt,ny=player.y-c*spd*dt;if(canStand(nx,ny)){player.x=nx;player.y=ny}}if(keys.KeyD){let nx=player.x-s*spd*dt,ny=player.y+c*spd*dt;if(canStand(nx,ny)){player.x=nx;player.y=ny}}player.bob+=dt*(keys.KeyW||keys.KeyS||keys.KeyA||keys.KeyD?9:3);player.hunger-=dt*.12;if(player.hunger<0){player.hunger=0;player.hp-=dt*.4}else if(player.hunger>70&&player.hp<100)player.hp+=dt*.5;player.hp=Math.max(0,Math.min(100,player.hp));mobs.forEach(m=>moveMob(m,dt));if(player.hp<=0){player.hp=100;player.x=16.5;player.y=16.5}}
function renderWorld(dt){let elapsed=(performance.now()-dayStart)/1000;let dayPhase=(elapsed%180)/180,light=.5+.5*Math.sin(dayPhase*Math.PI*2-Math.PI/2);let horizon=H*.5+player.pitch+(Math.sin(player.bob)*1.2);
let sky=ctx.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,light>.55?'#7fa0ad':'#111d2b');sky.addColorStop(.72,light>.55?'#c7d2c5':'#1c2a39');sky.addColorStop(1,light>.55?'#e8cba1':'#765c63');ctx.fillStyle=sky;ctx.fillRect(0,0,W,horizon);
// sun and clouds
let sx=W*(.15+dayPhase*.7),sy=horizon*.28-Math.sin(dayPhase*Math.PI)*horizon*.18;ctx.save();ctx.globalCompositeOperation='screen';let sg=ctx.createRadialGradient(sx,sy,2,sx,sy,70);sg.addColorStop(0,'rgba(255,240,190,.95)');sg.addColorStop(.15,'rgba(255,220,130,.7)');sg.addColorStop(1,'rgba(255,210,120,0)');ctx.fillStyle=sg;ctx.fillRect(sx-70,sy-70,140,140);ctx.restore();ctx.fillStyle='rgba(255,255,255,.18)';for(let i=0;i<5;i++){let x=((i*237+elapsed*7)% (W+300))-150,y=70+(i%3)*34;ctx.beginPath();ctx.ellipse(x,y,55,8,0,0,7);ctx.ellipse(x+35,y+4,38,7,0,0,7);ctx.fill()}
let fg=ctx.createLinearGradient(0,horizon,0,H);fg.addColorStop(0,'#9a9271');fg.addColorStop(.18,'#66744d');fg.addColorStop(1,'#263326');ctx.fillStyle=fg;ctx.fillRect(0,horizon,W,H-horizon);
// ground texture bands
for(let y=horizon;y<H;y+=4){let shade=Math.floor(40+(y-horizon)/(H-horizon)*35);ctx.fillStyle=`rgba(${shade-8},${shade+8},${shade-12},.12)`;ctx.fillRect(0,y,W,1)}
const FOV=Math.PI/3,zbuf=[];for(let x=0;x<W;x+=2){let a=player.a-FOV/2+(x/W)*FOV,dx=Math.cos(a),dy=Math.sin(a);let dist=0,side=0,hit=0,rx=player.x,ry=player.y,step=0.018;for(;step<28&&dist<28;step+=.018){rx=player.x+dx*step;ry=player.y+dy*step;if(cell(rx,ry)){dist=step;hit=cell(rx,ry);side=(Math.abs(rx-Math.round(rx))<Math.abs(ry-Math.round(ry)))?0:1;break}}let corr=dist*Math.cos(a-player.a);zbuf[Math.floor(x/2)]=corr;if(corr>0){let wh=Math.min(H*2,H/corr*.78);let top=horizon-wh/2,bottom=horizon+wh/2;let shade=Math.max(.18,1-corr/18)*(side?.72:1)*(.65+light*.55);let tex=textures[Math.min(hit-1,3)];ctx.globalAlpha=1;ctx.fillStyle='#fff';ctx.save();ctx.beginPath();ctx.rect(x,top,3,bottom-top);ctx.clip();ctx.globalAlpha=shade;ctx.drawImage(tex,Math.floor((rx+ry)*31)%64,0,1,64,x,top,3,bottom-top);ctx.restore();ctx.globalAlpha=.09*shade;ctx.fillStyle=side?'#000':'#fff';ctx.fillRect(x,top,3,bottom-top);ctx.globalAlpha=1}}
// entities billboards
let entities=[];mobs.forEach(m=>{let dx=m.x-player.x,dy=m.y-player.y,dist=Math.hypot(dx,dy),ang=Math.atan2(dy,dx)-player.a;while(ang<-Math.PI)ang+=Math.PI*2;while(ang>Math.PI)ang-=Math.PI*2;if(Math.abs(ang)<FOV*.7&&dist<18)entities.push({type:'mob',o:m,dist,ang})});trees.forEach(t=>{let dx=t.x-player.x,dy=t.y-player.y,dist=Math.hypot(dx,dy),ang=Math.atan2(dy,dx)-player.a;while(ang<-Math.PI)ang+=Math.PI*2;while(ang>Math.PI)ang-=Math.PI*2;if(Math.abs(ang)<FOV*.7&&dist<15)entities.push({type:'tree',o:t,dist,ang})});entities.sort((a,b)=>b.dist-a.dist);entities.forEach(e=>{let sc=H/e.dist*.12;let sx=W/2+Math.tan(e.ang)*W/(Math.tan(FOV/2)*2);if(e.type==='tree')drawTree(sx,horizon+H/(e.dist*2.2),sc*1.3,e.o.s);else drawMob(sx,horizon+H/(e.dist*2.25),sc,e.o)});
// cross scene tint
if(light<.45){ctx.fillStyle=`rgba(10,18,34,${(.45-light)*.8})`;ctx.fillRect(0,0,W,H)}updateHUD()}
function drawTree(x,y,h,s){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle='#4a3324';ctx.fillRect(-h*.07,-h*.7,h*.14,h*.7);for(let i=0;i<5;i++){ctx.fillStyle=i%2?'#263e2b':'#355239';ctx.beginPath();ctx.moveTo(0,-h*(.72+i*.08));ctx.lineTo(-h*.32,-h*.38+i*h*.03);ctx.lineTo(h*.32,-h*.38+i*h*.03);ctx.closePath();ctx.fill()}ctx.restore()}
function drawMob(x,y,h,m){ctx.save();ctx.translate(x,y);ctx.scale(h/95,h/95);if(m.st==='HUNT'||m.st==='ENGAGE'||m.st==='FLANK')ctx.strokeStyle='rgba(220,82,61,.7)',ctx.lineWidth=2,ctx.beginPath(),ctx.arc(0,-90,52,0,7),ctx.stroke();ctx.fillStyle=m.type===1?'#b3a58a':m.type===2?'#8e9c75':'#9b9a76';ctx.fillRect(-22,-72,44,44);ctx.fillStyle='#5d7048';ctx.fillRect(-18,-62,36,24);ctx.fillRect(-34,-24,24,45);ctx.fillRect(10,-24,24,45);ctx.fillStyle='#1b2421';ctx.fillRect(-8,-48,16,7);ctx.fillStyle='#bfe3c7';ctx.fillRect(-12,-50,7,5);ctx.fillRect(5,-50,7,5);ctx.fillStyle='#ff6d4b';ctx.fillRect(-10,-49,3,3);ctx.fillRect(7,-49,3,3);ctx.fillStyle='#a79c83';ctx.fillRect(-14,-16,28,12);ctx.restore()}
function updateHUD(){document.getElementById('health').innerHTML=`<i style="width:${player.hp}%"></i>`;document.getElementById('hunger').innerHTML=`<i style="width:${player.hunger}%"></i>`;document.querySelector('#coords').textContent=`X ${player.x.toFixed(1)}  Y ${player.y.toFixed(1)}  Z 64`;let elapsed=(performance.now()-dayStart)/1000,min=Math.floor((elapsed*2)%1440),hh=6+(Math.floor(min/60)%24),mm=Math.floor(min%60);if(hh>=24)hh-=24;document.getElementById('timeText').textContent=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');document.getElementById('timeLabel').textContent=hh<5?'NIGHT':hh<12?'MORNING':hh<18?'AFTERNOON':'NIGHT';document.getElementById('timeIcon').textContent=hh>=6&&hh<18?'☀':'☾';let prog=Math.max(1,20-MobsCount());document.querySelector('#objectiveLine span').style.width=Math.min(100,((8-MobsCount())/8*100))+'%'}
function MobsCount(){return mobs.filter(m=>m.hp>0).length}
function buildHotbar(){let hb=document.getElementById('hotbar');hb.innerHTML='';inventory.forEach((it,i)=>{let s=document.createElement('div');s.className='slot'+(i===player.held?' active':'');s.innerHTML=`<span class="num">${i+1}</span><div class="cube" style="background:${it.c}"></div><span class="count">${it.n}</span>`;hb.appendChild(s)})}buildHotbar();
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code.startsWith('Digit')){let n=+e.code.slice(5)-1;if(n>=0&&n<6){player.held=n;buildHotbar()}}});addEventListener('keyup',e=>keys[e.code]=false);
canvas.addEventListener('click',()=>{if(!started)return;if(document.pointerLockElement!==canvas)canvas.requestPointerLock?.()});document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas){player.a+=e.movementX*.0022;player.pitch=Math.max(-250,Math.min(250,player.pitch-e.movementY*.9))}});
function rayHit(){let dx=Math.cos(player.a),dy=Math.sin(player.a);for(let d=.1;d<6;d+=.05){let x=player.x+dx*d,y=player.y+dy*d;if(cell(x,y))return{x:Math.floor(x),y:Math.floor(y),d}}return null}
canvas.addEventListener('mousedown',e=>{if(!started)return;if(e.button===0){let target=null,best=4;for(const mob of mobs){if(mob.hp<=0)continue;const dx=mob.x-player.x,dy=mob.y-player.y,dist=Math.hypot(dx,dy),ang=Math.atan2(dy,dx)-player.a;let da=Math.atan2(Math.sin(ang),Math.cos(ang));if(dist<best&&Math.abs(da)<.18&&!rayBlock(player.x,player.y,Math.atan2(dy,dx),dist)){target=mob;best=dist}}if(target){target.hp-=34;if(target.hp<=0){target.x=-50;target.y=-50}}else{let h=rayHit();if(h){map[h.y][h.x]=0;setTimeout(()=>{if(!map[h.y][h.x])map[h.y][h.x]=0},1)}}}if(e.button===2){let h=rayHit();if(h&&inventory[player.held].n>0){let bx=h.x-Math.round(Math.cos(player.a)),by=h.y-Math.round(Math.sin(player.a));if(!cell(bx,by)&&Math.hypot(bx+.5-player.x,by+.5-player.y)>.7){map[by][bx]=player.held===0?1:player.held===1?3:player.held===2?2:1;inventory[player.held].n--}}}});canvas.oncontextmenu=e=>e.preventDefault();
document.getElementById('play').addEventListener('click',()=>{started=true;document.getElementById('start').classList.add('hidden');canvas.requestPointerLock?.()});
// touch controls
let stick=document.getElementById('stick'),knob=document.getElementById('knob'),sx=0,sy=0,lookTouch=null;
stick.addEventListener('touchstart',e=>{e.preventDefault()}, {passive:false});stick.addEventListener('touchmove',e=>{let r=stick.getBoundingClientRect(),t=e.touches[0],dx=t.clientX-(r.left+r.width/2),dy=t.clientY-(r.top+r.height/2),l=Math.hypot(dx,dy),m=Math.min(38,l);sx=dx/l*m||0;sy=dy/l*m||0;knob.style.transform=`translate(${sx}px,${sy}px)`},{passive:false});stick.addEventListener('touchend',()=>{sx=sy=0;knob.style.transform=''});
let originalUpdate=update;update=function(dt){if(sx||sy){let ang=player.a,fx=-sy/38,fr=sx/38,dx=Math.cos(ang)*fx-Math.sin(ang)*fr,dy=Math.sin(ang)*fx+Math.cos(ang)*fr,nx=player.x+dx*2.1*dt,ny=player.y+dy*2.1*dt;if(canStand(nx,ny)){player.x=nx;player.y=ny}}originalUpdate(dt)};
let look=document.getElementById('lookZone');look.addEventListener('touchstart',e=>{lookTouch={x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:false});look.addEventListener('touchmove',e=>{if(!lookTouch)return;let t=e.touches[0],dx=t.clientX-lookTouch.x,dy=t.clientY-lookTouch.y;player.a+=dx*.005;player.pitch=Math.max(-250,Math.min(250,player.pitch-dy));lookTouch.x=t.clientX;lookTouch.y=t.clientY},{passive:false});
document.getElementById('mineBtn').addEventListener('touchstart',()=>{let h=rayHit();if(h)map[h.y][h.x]=0});document.getElementById('placeBtn').addEventListener('touchstart',()=>{let h=rayHit();if(h){let bx=h.x-Math.round(Math.cos(player.a)),by=h.y-Math.round(Math.sin(player.a));if(!cell(bx,by))map[by][bx]=1}});
document.getElementById('start').addEventListener('touchstart',e=>{if(e.target.id==='play')return});
render();})();