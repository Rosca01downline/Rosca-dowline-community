(function(){
"use strict";
const $=id=>document.getElementById(id);
let level=1,player={x:2,y:2},keyTaken=false,hidden=false,running=false,won=false;
let guards=[],lastGuardMove=0,raf=0,moveTimer=null;
const W=15,H=10,T=50;
const canvas=()=> $("prisonEscapeCanvas");
const ctx=()=>canvas()?.getContext("2d");
const status=t=>{const el=$("prisonEscapeStatus");if(el)el.textContent=t;};
const baseWalls=new Set();
function wall(x,y){return x<0||y<0||x>=W||y>=H||baseWalls.has(x+","+y);}
function buildLevel(){
 baseWalls.clear();
 for(let x=0;x<W;x++){baseWalls.add(x+",0");baseWalls.add(x+","+(H-1));}
 for(let y=0;y<H;y++){baseWalls.add("0,"+y);baseWalls.add((W-1)+","+y);}
 for(let y=1;y<9;y++)if(y!==5)baseWalls.add("6,"+y);
 baseWalls.add("10,1");baseWalls.add("10,2");
 player={x:2,y:2};keyTaken=false;hidden=false;won=false;
 guards=[{x:9,y:3,min:8,max:13,dir:1,stepAt:0}];
 if(level>=3)guards.push({x:12,y:7,min:8,max:13,dir:-1,stepAt:0});
 if(level>=5)guards.push({x:11,y:5,min:8,max:13,dir:1,stepAt:0});
 updateStats();draw();
}
function updateStats(){
 const a=$("prisonLevel"),b=$("prisonKeyStatus"),c=$("prisonHideStatus");
 if(a)a.textContent=String(level);
 if(b)b.textContent=keyTaken?"Azo ✓":"Tsy mbola azo";
 if(c)c.textContent=hidden?"Miafina ✓":"Tsy miafina";
 const p=$("prisonPlayBtn");if(p)p.textContent=running?"⏸ MIATO":"▶ PLAY";
}
function crateAt(x,y){return (x===3&&y===6)||(x===9&&y===7)||(x===12&&y===2);}
function move(dx,dy){
 if(!running||won)return;
 const nx=player.x+dx,ny=player.y+dy;
 const isDoor=nx===6&&ny===5;
 if(wall(nx,ny)&&!isDoor)return;
 if(isDoor&&!keyTaken){status("Mbola mihidy ny varavarana. Tadiavo aloha ny lakile mavo.");return;}
 if(isDoor&&keyTaken){baseWalls.delete("6,5");status("Nisokatra ny varavarana! Mandrosoa any amin'ny fivoahana.");}
 player={x:nx,y:ny};
 if(!keyTaken&&player.x===3&&player.y===3){keyTaken=true;status("Azonao ny lakile! Mankanesa amin'ny varavarana eo afovoany.");}
 if(player.x===13&&player.y===8){
   if(!keyTaken){status("Mila lakile ianao vao afaka mivoaka.");return;}
   won=true;running=false;level++;status("🎉 Tafavoaka soa aman-tsara! Niveau manaraka...");
   updateStats();draw();setTimeout(()=>{if($("prisonEscapePanel")&&!$("prisonEscapePanel").classList.contains("hidden")){buildLevel();status("Niveau "+level+". Mitandrema fa mihamaro ny mpiambina!");}},1500);return;
 }
 checkCaught();draw();updateStats();
}
function toggleHide(){
 if(!running)return;
 const near=crateAt(player.x,player.y)||[[player.x+1,player.y],[player.x-1,player.y],[player.x,player.y+1],[player.x,player.y-1]].some(([x,y])=>crateAt(x,y));
 if(!hidden&&!near){status("Mila manatona vata hazo aloha vao afaka miafina.");return;}
 hidden=!hidden;status(hidden?"Miafina ianao. Tsy mora hitan'ny mpiambina.":"Nivoaka ny toerana niafenana ianao.");updateStats();draw();
}
function checkCaught(){
 if(hidden)return;
 const caught=guards.some(g=>Math.abs(g.x-player.x)+Math.abs(g.y-player.y)<=1);
 if(caught){running=false;player={x:2,y:2};keyTaken=false;hidden=false;status("🚨 Tratra ianao! Naverina tao amin'ny efitra. Tsindrio PLAY hanandrana indray.");updateStats();}
}
function tick(){
 if(!running)return;
 const now=Date.now();
 guards.forEach((g,i)=>{
   const delay=Math.max(260,620-(level*45));
   if(now-g.stepAt<delay)return;
   g.stepAt=now;
   let next=g.x+g.dir;
   if(next<g.min||next>g.max){g.dir*=-1;next=g.x+g.dir;}
   if(!baseWalls.has(next+","+g.y))g.x=next;
 });
 checkCaught();draw();
}
function roundRect(c,x,y,w,h,r,fill,stroke){c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}}
function drawPerson(c,x,y,kind){
 const cx=x*T+T/2,cy=y*T+T/2;
 c.save();
 c.fillStyle="#0005";c.beginPath();c.ellipse(cx,cy+15,15,5,0,0,Math.PI*2);c.fill();
 if(kind==="prisoner"){
  c.fillStyle="#e8783d";c.beginPath();c.roundRect(cx-13,cy-9,26,25,7);c.fill();
  c.fillStyle="#f1bd8b";c.beginPath();c.arc(cx,cy-13,10,0,Math.PI*2);c.fill();
  c.fillStyle="#253849";c.fillRect(cx-8,cy-17,5,3);c.fillRect(cx+3,cy-17,5,3);
  c.fillStyle="#fff";c.font="bold 9px sans-serif";c.textAlign="center";c.fillText("P",cx,cy+7);
 }else{
  c.fillStyle="#274c77";c.beginPath();c.roundRect(cx-14,cy-8,28,25,6);c.fill();
  c.fillStyle="#e6b98c";c.beginPath();c.arc(cx,cy-13,10,0,Math.PI*2);c.fill();
  c.fillStyle="#142d4a";c.fillRect(cx-13,cy-22,26,7);c.fillRect(cx-8,cy-27,16,7);
  c.fillStyle="#fff";c.font="bold 9px sans-serif";c.textAlign="center";c.fillText("G",cx,cy+7);
 }
 c.restore();
}
function draw(){
 const c=ctx();if(!c)return;
 c.clearRect(0,0,W*T,H*T);
 // Stone floor and subtle tile seams.
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  c.fillStyle=(x+y)%2?"#aeb8b8":"#b9c2c0";c.fillRect(x*T,y*T,T,T);
  c.strokeStyle="#8c9a9b";c.lineWidth=1;c.strokeRect(x*T,y*T,T,T);
 }
 // Outer and internal brick walls.
 baseWalls.forEach(k=>{const [x,y]=k.split(",").map(Number);roundRect(c,x*T+2,y*T+2,T-4,T-4,4,"#43515a","#293943");c.strokeStyle="#697780";c.beginPath();c.moveTo(x*T+5,y*T+17);c.lineTo((x+1)*T-5,y*T+17);c.moveTo(x*T+25,y*T+18);c.lineTo(x*T+25,y*T+46);c.stroke();});
 // Doorway at the center wall.
 if(baseWalls.has("6,5")){roundRect(c,6*T+5,5*T+4,T-10,T-8,5,"#815b36","#f2c15b");c.strokeStyle="#f4d58b";c.lineWidth=3;for(let x=6*T+12;x<7*T-8;x+=9){c.beginPath();c.moveTo(x,5*T+7);c.lineTo(x,6*T-7);c.stroke();}}
 else{roundRect(c,6*T+5,5*T+4,T-10,T-8,5,"#386b4c","#b9e2a1");c.fillStyle="#e8f5e9";c.font="bold 10px sans-serif";c.textAlign="center";c.fillText("OPEN",6*T+25,5*T+29);}
 // Cell bars in the prisoner's starting block.
 c.fillStyle="#253b49";c.fillRect(1*T+5,1*T+5,4*T-10,16);c.fillStyle="#d8e1e4";c.font="bold 10px sans-serif";c.textAlign="center";c.fillText("CELL BLOCK A",3*T,1*T+17);
 for(let x=1;x<=4;x++){c.strokeStyle="#667985";c.lineWidth=3;c.beginPath();c.moveTo(x*T+4,2*T+4);c.lineTo(x*T+4,4*T-4);c.stroke();}
 // Wooden crates used as hiding cover.
 [[3,6],[9,7],[12,2]].forEach(([x,y])=>{roundRect(c,x*T+5,y*T+7,T-10,T-14,6,"#9b6536","#5c3a22");c.strokeStyle="#d7a66b";c.lineWidth=3;c.beginPath();c.moveTo(x*T+12,y*T+15);c.lineTo((x+1)*T-12,(y+1)*T-15);c.moveTo((x+1)*T-12,y*T+15);c.lineTo(x*T+12,(y+1)*T-15);c.stroke();});
 // Key and exit.
 if(!keyTaken){c.fillStyle="#facc15";c.beginPath();c.arc(3*T+25,3*T+25,9,0,Math.PI*2);c.fill();c.fillRect(3*T+31,3*T+22,14,6);c.fillRect(3*T+40,3*T+22,4,11);}
 roundRect(c,12*T+5,8*T+5,3*T-10,T-10,7,"#28734b","#b7efb8");c.fillStyle="#fff";c.font="bold 13px sans-serif";c.textAlign="center";c.fillText("EXIT",13*T+25,8*T+30);
 // Security camera and visible beam.
 c.fillStyle="#253b49";c.beginPath();c.arc(12*T+25,1*T+25,10,0,Math.PI*2);c.fill();c.fillStyle="#ef4444";c.beginPath();c.arc(12*T+25,1*T+25,4,0,Math.PI*2);c.fill();
 c.fillStyle="#ef44441a";c.beginPath();c.moveTo(12*T+25,1*T+25);c.lineTo(8*T+20,4*T+5);c.lineTo(14*T+40,4*T+5);c.closePath();c.fill();
 // Patrol guards.
 guards.forEach(g=>{drawPerson(c,g.x,g.y,"guard");c.strokeStyle="#dc2626aa";c.lineWidth=2;c.beginPath();c.arc(g.x*T+25,g.y*T+25,26,0,Math.PI*2);c.stroke();});
 drawPerson(c,player.x,player.y,"prisoner");
 if(hidden){c.fillStyle="#173b2a";c.font="bold 12px sans-serif";c.textAlign="center";c.fillText("HIDDEN",player.x*T+25,player.y*T+5);}
}
function start(){
 if(won)return;
 if(running){running=false;status("Niato vetivety ny lalao.");}
 else{running=true;status("Mandehana maka ny lakile mavo, dia sokafy ny varavarana.");lastGuardMove=Date.now();}
 updateStats();draw();
}
function stop(){running=false;if(moveTimer){clearInterval(moveTimer);moveTimer=null;}if(raf)cancelAnimationFrame(raf);updateStats();}
function bind(){
 $("prisonPlayBtn")?.addEventListener("click",start);
 $("prisonHideBtn")?.addEventListener("click",toggleHide);
 document.querySelectorAll("[data-prison-dir]").forEach(btn=>{
  const dir=btn.dataset.prisonDir,delta={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[dir];
  btn.addEventListener("click",()=>move(delta[0],delta[1]));
 });
 document.addEventListener("keydown",e=>{
  if($("prisonEscapePanel")?.classList.contains("hidden"))return;
  const k=e.key.toLowerCase(),d={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]}[k];
  if(d){e.preventDefault();move(d[0],d[1]);}
  if(k===" "||k==="h"){e.preventDefault();toggleHide();}
 });
}
let initialized=false;
window.initPrisonEscapeGame=function(){if(!initialized){bind();initialized=true;}buildLevel();status("Tsindrio PLAY hanombohana ny fandosirana.");};
window.stopPrisonEscapeGame=stop;
setInterval(tick,160);
})();