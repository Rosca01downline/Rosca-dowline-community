(()=>{
"use strict";
const $=id=>document.getElementById(id);
const canvas=$("snakeCanvas"); if(!canvas)return;
const ctx=canvas.getContext("2d"), N=24, CELL=20;
let snake=[],food={x:12,y:12},dir={x:1,y:0},nextDir={x:1,y:0},stage=1,eaten=0,seconds=60,pending=0,running=false,paused=false,breakLeft=0,moveTimer=null,clockTimer=null;
const target=()=>10+(stage-1)*5;
const fmt=n=>String(n).padStart(2,"0");
function status(t){$("snakeStatus").textContent=t;}
function hud(){$("snakeStage").textContent=stage;$("snakeFoodCount").textContent=eaten+" / "+target();$("snakeTimer").textContent=fmt(Math.floor(seconds/60))+":"+fmt(seconds%60);$("snakePendingSc").textContent=pending.toFixed(1);}
function placeFood(){let p;do{p={x:Math.floor(Math.random()*N),y:Math.floor(Math.random()*N)}}while(snake.some(s=>s.x===p.x&&s.y===p.y));food=p;}
function resetStage(){snake=[{x:7,y:12},{x:6,y:12},{x:5,y:12}];dir={x:1,y:0};nextDir={x:1,y:0};eaten=0;seconds=60;pending=0;placeFood();hud();draw();}
function draw(){
 ctx.fillStyle="#102b24";ctx.fillRect(0,0,480,480);
 ctx.strokeStyle="#ffffff0c";for(let i=0;i<=N;i++){ctx.beginPath();ctx.moveTo(i*CELL,0);ctx.lineTo(i*CELL,480);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i*CELL);ctx.lineTo(480,i*CELL);ctx.stroke();}
 ctx.fillStyle="#ffcf33";ctx.beginPath();ctx.arc(food.x*CELL+10,food.y*CELL+10,7,0,Math.PI*2);ctx.fill();
 snake.forEach((p,i)=>{ctx.fillStyle=i?"#62df9b":"#c7ffdf";ctx.fillRect(p.x*CELL+1,p.y*CELL+1,18,18);});
}
function stop(){running=false;clearInterval(moveTimer);clearInterval(clockTimer);moveTimer=clockTimer=null;$("snakePauseBtn").disabled=true;$("snakeStartBtn").disabled=false;}
function fail(){stop();status("Tsy vita ny Stage "+stage+". Very ny "+pending.toFixed(1)+" SC tao amin'ity stage ity. Averina amin'io stage io.");resetStage();}
function complete(){stop();const earned=eaten*.5;status("🎉 Vita ny Stage "+stage+"! Valisoa "+earned.toFixed(1)+" SC no tokony ho azo. Miandry 1 minitra vao manomboka ny stage manaraka.");$("snakeRewardNote").textContent="SC mbola tsy tafiditra amin'ny solde: mila fanamarinana Supabase. Aza raisina ho crédit aloha.";
 breakLeft=60;$("snakeStartBtn").disabled=true;clockTimer=setInterval(()=>{breakLeft--;status("🎉 Stage suivant dans "+breakLeft+" seconde(s)");if(breakLeft<=0){clearInterval(clockTimer);clockTimer=null;stage++;resetStage();status("Stage "+stage+" — vonona! Tsindrio PLAY.");$("snakeStartBtn").disabled=false;}},1000);
}
function step(){
 dir=nextDir;const head={x:snake[0].x+dir.x,y:snake[0].y+dir.y};
 if(head.x<0||head.x>=N||head.y<0||head.y>=N||snake.some(p=>p.x===head.x&&p.y===head.y)){fail();return;}
 snake.unshift(head);
 if(head.x===food.x&&head.y===food.y){eaten++;pending+=.5;placeFood();hud();if(eaten>=target()){complete();return;}}
 else snake.pop();draw();
}
function start(){if(running||clockTimer)return;running=true;paused=false;$("snakeStartBtn").disabled=true;$("snakePauseBtn").disabled=false;status("Stage "+stage+" — lanio ny sakafo "+target()+" ao anatin'ny 1 minitra!");moveTimer=setInterval(step,Math.max(75,155-(stage-1)*1.2));clockTimer=setInterval(()=>{seconds--;hud();if(seconds<=0)fail();},1000);}
function setDir(name){const d={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}}[name];if(!d||d.x===-dir.x&&d.y===-dir.y)return;nextDir=d;}
document.addEventListener("keydown",e=>{if(!$("snakeGamePanel")||$("snakeGamePanel").classList.contains("hidden"))return;const k={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"}[e.key];if(k){e.preventDefault();setDir(k);}});
document.querySelectorAll("[data-snake-dir]").forEach(b=>b.addEventListener("click",()=>setDir(b.dataset.snakeDir)));
$("snakeStartBtn").addEventListener("click",start);
$("snakePauseBtn").addEventListener("click",()=>{if(!running)return;stop();paused=true;status("PAUSE — tsindrio PLAY hanohizana.");});
$("snakeRestartBtn").addEventListener("click",()=>{stop();clearInterval(clockTimer);clockTimer=null;stage=1;resetStage();status("Naverina amin'ny Stage 1. Tsindrio PLAY.");});
resetStage();
})();