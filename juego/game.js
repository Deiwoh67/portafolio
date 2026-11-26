(() => {
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const menu = document.getElementById('menu');
const game = document.getElementById('game');
const overlay = document.getElementById('overlay');
const progressFill = document.getElementById('progressFill');
const modeName = document.getElementById('modeName');
const levelName = document.getElementById('levelName');

const W=960,H=540, FLOOR=445, PLAYER_X=170, SIZE=30;
const levels = [
 {name:'Primer impulso',speed:5.0,length:4700,sections:[
  {x:0,mode:'cube'},{x:1350,mode:'ship'},{x:2450,mode:'wave'},{x:3400,mode:'cube'}],
  obstacles:[
   ...[500,760,1020].map((x,i)=>({x,type:'spike',w:42,h:44})),
   {x:1160,type:'block',w:48,h:60},{x:1280,type:'spike',w:42,h:44},
   {x:1640,type:'mine',r:22,y:250},{x:1900,type:'mine',r:22,y:330},{x:2150,type:'mine',r:22,y:210},
   {x:2600,type:'mine',r:20,y:260},{x:2810,type:'mine',r:20,y:350},{x:3020,type:'mine',r:20,y:240},
   {x:3700,type:'spike',w:42,h:44},{x:3900,type:'spike',w:42,h:44},{x:4110,type:'block',w:48,h:55},{x:4380,type:'spike',w:42,h:44}
  ]},
 {name:'Zona de peligro',speed:6.0,length:5400,sections:[
  {x:0,mode:'cube'},{x:1100,mode:'ship'},{x:2200,mode:'wave'},{x:3550,mode:'ship'},{x:4550,mode:'cube'}],
  obstacles:[
   ...[430,610,790,970].map(x=>({x,type:'spike',w:42,h:44})),
   {x:1200,type:'mine',r:24,y:180},{x:1400,type:'mine',r:22,y:310},{x:1590,type:'mine',r:24,y:210},{x:1790,type:'mine',r:22,y:350},{x:1990,type:'mine',r:22,y:180},
   ...[2380,2570,2760,2950,3140,3330].map((x,i)=>({x,type:'mine',r:20,y:[210,330,180,350,210,320][i]})),
   {x:3700,type:'mine',r:24,y:170},{x:3890,type:'mine',r:24,y:340},{x:4080,type:'mine',r:24,y:190},{x:4270,type:'mine',r:24,y:330},
   ...[4680,4880,5080].map(x=>({x,type:'spike',w:42,h:44})),{x:5230,type:'block',w:55,h:65}
  ]},
 {name:'Último límite',speed:7.2,length:6200,sections:[
  {x:0,mode:'cube'},{x:1000,mode:'wave'},{x:2350,mode:'ship'},{x:3750,mode:'wave'},{x:5100,mode:'cube'}],
  obstacles:[
   ...[390,550,710,870].map(x=>({x,type:'spike',w:42,h:44})),
   ...[1100,1270,1440,1610,1780,1950,2120].map((x,i)=>({x,type:'mine',r:21,y:[170,340,210,360,180,330,210][i]})),
   ...[2450,2630,2810,2990,3170,3350,3530].map((x,i)=>({x,type:'mine',r:24,y:[170,340,200,360,170,340,210][i]})),
   ...[3850,4020,4190,4360,4530,4700,4870].map((x,i)=>({x,type:'mine',r:22,y:[200,350,180,350,190,340,200][i]})),
   ...[5250,5410,5570,5730,5890].map(x=>({x,type:'spike',w:42,h:44})),
   {x:6050,type:'block',w:55,h:70}
  ]}
];

let current=0, player, camera=0, distance=0, running=false, paused=false, held=false;
let last=0, animation=0, particles=[], flash=0;

function startLevel(index){
 current=index; const L=levels[current];
 menu.classList.add('hidden'); game.classList.remove('hidden'); overlay.classList.add('hidden');
 levelName.textContent=L.name; reset(); running=true; paused=false; last=0;
 document.getElementById('pauseBtn').textContent='Ⅱ';
 cancelAnimationFrame(animation); animation=requestAnimationFrame(loop);
}
function reset(){
 distance=0;camera=0;particles=[];flash=0;
 player={y:FLOOR-SIZE,vy:0,rotation:0,mode:'cube',alive:true};
 progressFill.style.width='0%';held=false;
 updateMode();
}
function modeAt(d){
 let mode='cube'; for(const s of levels[current].sections){if(d>=s.x)mode=s.mode;} return mode;
}
function updateMode(){player.mode=modeAt(distance);modeName.textContent=player.mode.toUpperCase();}
function inputDown(){if(!running||paused||overlay.classList.contains('hidden')===false)return;held=true;if(player.mode==='cube'&&Math.abs(player.y-(FLOOR-SIZE))<3){player.vy=-13.2;}}
function inputUp(){held=false;}
function loop(t){
 if(!running)return;
 if(!last)last=t;let dt=Math.min((t-last)/16.666,2);last=t;
 if(!paused){update(dt);draw();}
 animation=requestAnimationFrame(loop);
}
function update(dt){
 const L=levels[current], speed=L.speed;
 distance+=speed*dt;camera=distance;
 const oldMode=player.mode;updateMode();
 if(oldMode!==player.mode){player.vy=0;player.y=player.mode==='cube'?FLOOR-SIZE:Math.min(Math.max(player.y,90),FLOOR-70);player.rotation=0;burst(PLAYER_X+15,player.y+15,'#42e8ff',10);}
 if(player.mode==='cube'){
   player.vy+=0.72*dt;player.y+=player.vy*dt;
   if(player.y>FLOOR-SIZE){player.y=FLOOR-SIZE;player.vy=0;}
   if(player.y<FLOOR-210){player.y=FLOOR-210;player.vy=0;}
   player.rotation+=0.08*dt;
 } else if(player.mode==='ship'){
   player.vy += (held?-0.48:0.42)*dt;
   player.vy=Math.max(-7.2,Math.min(7.2,player.vy));
   player.y+=player.vy*dt;
 } else {
   const dir=held?-1:1;
   player.vy=dir*7.2;player.y+=player.vy*dt;
 }
 if(player.mode!=='cube'){
   player.y=Math.max(55,Math.min(FLOOR-SIZE,player.y));
   player.rotation=player.mode==='wave'?(held?-0.65:0.65):player.vy*0.07;
 }
 if(player.mode==='cube' && (player.y<=55 || player.y+SIZE>=FLOOR+1)){die();return;}
 if(player.mode!=='cube' && (player.y<=55 || player.y+SIZE>=FLOOR)){die();return;}
 const px=distance+PLAYER_X;
 for(const o of L.obstacles){
   const sx=o.x-distance+PLAYER_X;
   if(sx<-80||sx>W+80)continue;
   if(hitObstacle(sx,o)){die();return;}
 }
 if(distance>=L.length){win();return;}
 progressFill.style.width=(distance/L.length*100)+'%';
 particles=particles.filter(p=>p.life>0);
 particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;});
 if(flash>0)flash-=dt;
}
function hitObstacle(sx,o){
 const cx=PLAYER_X+SIZE/2, cy=player.y+SIZE/2;
 if(o.type==='mine'){const dx=cx-sx,dy=cy-o.y;return Math.hypot(dx,dy)<o.r+SIZE*.37;}
 if(o.type==='spike'){
   // Triangular hazard collision, slightly forgiving at the tip.
   const left=sx-o.w/2, right=sx+o.w/2, top=FLOOR-o.h;
   if(cx+SIZE*.38<left||cx-SIZE*.38>right||cy+SIZE*.38<top||cy-SIZE*.38>FLOOR)return false;
   const local=Math.max(0,Math.min(1,(cx-left)/o.w));
   const surface=FLOOR-o.h*(1-Math.abs(local-.5)*2);
   return cy+SIZE*.34>surface && cy-SIZE*.34<FLOOR;
 }
 const left=sx-o.w/2,top=FLOOR-o.h;
 return cx+SIZE*.38>left&&cx-SIZE*.38<left+o.w&&cy+SIZE*.38>top&&cy-SIZE*.38<FLOOR;
}
function die(){
 running=false;player.alive=false;flash=1;burst(PLAYER_X+15,player.y+15,'#ff4fd8',24);
 showOverlay(false);
}
function win(){running=false;showOverlay(true);}
function showOverlay(won){
 overlay.classList.remove('hidden');
 document.getElementById('resultEyebrow').textContent=won?'NIVEL COMPLETADO':'FIN DEL INTENTO';
 document.getElementById('resultTitle').textContent=won?'¡LO LOGRASTE!':'¡CHOCASTE!';
 document.getElementById('resultText').textContent=won?'Terminaste '+levels[current].name+'.':'La práctica hace al maestro. Vuelve a intentarlo.';
 document.getElementById('retryBtn').classList.remove('hidden');
 const next=document.getElementById('nextBtn');
 next.classList.toggle('hidden',!won||current===2);
}
function burst(x,y,color,n){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*7,vy:(Math.random()-.5)*7,life:25+Math.random()*20,color});}
function draw(){
 const L=levels[current];
 ctx.clearRect(0,0,W,H);
 const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#0c1b35');grad.addColorStop(1,'#080e1d');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 // Background grid and stars
 ctx.strokeStyle='#1b3550';ctx.lineWidth=1;ctx.globalAlpha=.35;
 for(let x=-(camera*.35%60);x<W;x+=60){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,FLOOR);ctx.stroke();}
 for(let y=35;y<FLOOR;y+=55){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
 ctx.globalAlpha=1;
 for(let i=0;i<42;i++){let x=((i*137-camera*.22)%W+W)%W,y=(i*71)%390;ctx.fillStyle='#8cb9e8';ctx.globalAlpha=.2+(i%3)*.15;ctx.fillRect(x,y,2,2);}ctx.globalAlpha=1;
 // Floor
 ctx.fillStyle='#101f37';ctx.fillRect(0,FLOOR,W,H-FLOOR);
 ctx.fillStyle='#42e8ff';ctx.fillRect(0,FLOOR,W,3);
 ctx.strokeStyle='#245071';ctx.globalAlpha=.6;
 for(let x=-(camera%42);x<W;x+=42){ctx.beginPath();ctx.moveTo(x,FLOOR+3);ctx.lineTo(x-25,H);ctx.stroke();}ctx.globalAlpha=1;
 // Mode portals
 for(const s of L.sections){if(s.x<distance-80||s.x>distance+W-PLAYER_X)continue;const x=s.x-distance+PLAYER_X;ctx.strokeStyle=s.mode==='cube'?'#42e8ff':s.mode==='ship'?'#ff4fd8':'#a78bfa';ctx.lineWidth=4;ctx.globalAlpha=.75;ctx.beginPath();ctx.ellipse(x,FLOOR-150,12,90,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}
 // Obstacles
 for(const o of L.obstacles){const x=o.x-distance+PLAYER_X;if(x<-80||x>W+80)continue;
  if(o.type==='spike'){ctx.fillStyle='#ff4fd8';ctx.shadowColor='#ff4fd8';ctx.shadowBlur=14;ctx.beginPath();ctx.moveTo(x-o.w/2,FLOOR);ctx.lineTo(x,FLOOR-o.h);ctx.lineTo(x+o.w/2,FLOOR);ctx.closePath();ctx.fill();ctx.shadowBlur=0;}
  else if(o.type==='block'){ctx.fillStyle='#f05bd5';ctx.shadowColor='#f05bd5';ctx.shadowBlur=12;ctx.fillRect(x-o.w/2,FLOOR-o.h,o.w,o.h);ctx.shadowBlur=0;ctx.strokeStyle='#ffd0f5';ctx.strokeRect(x-o.w/2,FLOOR-o.h,o.w,o.h);}
  else {ctx.save();ctx.translate(x,o.y);ctx.rotate(distance*.012);ctx.shadowColor='#ff4fd8';ctx.shadowBlur=15;ctx.fillStyle='#ff4fd8';ctx.beginPath();ctx.arc(0,0,o.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#ffe1fa';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-o.r*.55,-o.r*.55);ctx.lineTo(o.r*.55,o.r*.55);ctx.moveTo(o.r*.55,-o.r*.55);ctx.lineTo(-o.r*.55,o.r*.55);ctx.stroke();ctx.restore();}
 }
 // Finish line
 const finish=L.length-distance+PLAYER_X;
 if(finish<W+40){ctx.strokeStyle='#42e8ff';ctx.lineWidth=5;ctx.setLineDash([12,10]);ctx.beginPath();ctx.moveTo(finish,45);ctx.lineTo(finish,FLOOR);ctx.stroke();ctx.setLineDash([]);}
 // Player glow
 ctx.save();ctx.translate(PLAYER_X+SIZE/2,player.y+SIZE/2);ctx.rotate(player.rotation);
 ctx.shadowColor=player.mode==='wave'?'#a78bfa':'#42e8ff';ctx.shadowBlur=22;
 if(player.mode==='cube'){ctx.fillStyle='#42e8ff';ctx.fillRect(-SIZE/2,-SIZE/2,SIZE,SIZE);ctx.shadowBlur=0;ctx.strokeStyle='#e3fcff';ctx.lineWidth=3;ctx.strokeRect(-SIZE/2+5,-SIZE/2+5,SIZE-10,SIZE-10);}
 else if(player.mode==='ship'){ctx.fillStyle='#ff4fd8';ctx.beginPath();ctx.moveTo(20,0);ctx.lineTo(-15,-12);ctx.lineTo(-10,0);ctx.lineTo(-15,12);ctx.closePath();ctx.fill();ctx.strokeStyle='#ffe4fa';ctx.lineWidth=2;ctx.stroke();}
 else {ctx.fillStyle='#a78bfa';ctx.beginPath();ctx.moveTo(17,0);ctx.lineTo(-15,-10);ctx.lineTo(-8,0);ctx.lineTo(-15,10);ctx.closePath();ctx.fill();ctx.strokeStyle='#f1eaff';ctx.lineWidth=2;ctx.stroke();}
 ctx.restore();
 // Particles
 particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life/45);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,4,4);});ctx.globalAlpha=1;
 if(flash>0){ctx.fillStyle='#ff4fd8';ctx.globalAlpha=flash*.2;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;}
}
function togglePause(){
 if(!running)return;paused=!paused;document.getElementById('pauseBtn').textContent=paused?'▶':'Ⅱ';
 if(!paused){last=0;}
}
document.querySelectorAll('.level-card').forEach(btn=>btn.addEventListener('click',()=>startLevel(Number(btn.dataset.level))));
document.getElementById('retryBtn').addEventListener('click',()=>startLevel(current));
document.getElementById('nextBtn').addEventListener('click',()=>startLevel(current+1));
document.getElementById('menuBtn').addEventListener('click',()=>{running=false;game.classList.add('hidden');menu.classList.remove('hidden');overlay.classList.add('hidden');});
document.getElementById('backBtn').addEventListener('click',()=>{running=false;game.classList.add('hidden');menu.classList.remove('hidden');overlay.classList.add('hidden');});
document.getElementById('pauseBtn').addEventListener('click',togglePause);
canvas.addEventListener('pointerdown',e=>{e.preventDefault();inputDown();});
window.addEventListener('pointerup',inputUp);
window.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='ArrowUp'||e.code==='KeyW'){e.preventDefault();if(!e.repeat)inputDown();}if(e.code==='Escape')togglePause();});
window.addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='ArrowUp'||e.code==='KeyW')inputUp();});
})();
