(()=>{
"use strict";
const $=id=>document.getElementById(id);
const canvas=$("snakeCanvas"); if(!canvas)return;
const helpToggle=$("snakeHelpToggle"),helpPanel=$("snakeHelpPanel");if(helpToggle&&helpPanel){helpToggle.addEventListener("click",()=>{const opening=helpPanel.classList.contains("hidden");helpPanel.classList.toggle("hidden",!opening);helpToggle.setAttribute("aria-expanded",String(opening));helpToggle.textContent=opening?"✖ Afeno":"ⓘ Fanazavana";});}
canvas.width=480;canvas.height=480;
const N=24, CELL=20;
let ctx=canvas.getContext("2d");
let snake=[],food={x:12,y:12},dir={x:1,y:0},nextDir={x:1,y:0},stage=1,eaten=0,seconds=60,pending=0,running=false,paused=false,breakLeft=0,moveTimer=null,clockTimer=null,serverStartedAt=null,starting=false;
const breakMusic=new Audio("https://zdnlwgqodtiieewxzoda.supabase.co/storage/v1/object/public/snake-audio/BASTA_LION_Anaconda_debut_15s_esory.mp3");breakMusic.preload="auto";breakMusic.loop=false;breakMusic.volume=0.85;
function stopBreakMusic(){breakMusic.pause();breakMusic.currentTime=0;}
function playBreakMusic(){stopBreakMusic();breakMusic.play().catch(error=>{console.warn("Snake break music:",error?.message||error);status("🎵 Tsindrio PLAY raha tsy mandeha ho azy ny hira.");});}
const target=()=>10+(stage-1)*5;
const stageDuration=()=>60+(stage-1)*15;
const fmt=n=>String(n).padStart(2,"0");
const stageBoardColors=["#123b70","#7136a8","#a83245","#087e8b","#9a4d12","#315b2b","#174f62","#873b68","#59419b","#8a5720"];
const boardColor=()=>stageBoardColors[(stage-1)%stageBoardColors.length];
function status(t){$("snakeStatus").textContent=t;}
function hud(){$("snakeStage").textContent=stage;$("snakeFoodCount").textContent=eaten+" / "+target();$("snakeTimer").textContent=fmt(Math.floor(seconds/60))+":"+fmt(seconds%60);$("snakePendingSc").textContent=pending.toFixed(1);}
function placeFood(){let p;do{p={x:Math.floor(Math.random()*N),y:Math.floor(Math.random()*N)}}while(snake.some(s=>s.x===p.x&&s.y===p.y));food=p;}
function resetStage(){snake=[{x:7,y:12},{x:6,y:12},{x:5,y:12}];dir={x:1,y:0};nextDir={x:1,y:0};eaten=0;seconds=stageDuration();pending=0;placeFood();hud();draw();canvas.dataset.stage=String(stage);canvas.style.backgroundColor=boardColor();}
function draw(){
 ctx=canvas.getContext("2d");
 if(!ctx){status("Tsy afaka mampiseho ny plateau amin’ity navigateur ity.");return;}
 canvas.width=480;canvas.height=480;
 ctx.clearRect(0,0,480,480);
 ctx.fillStyle=boardColor();ctx.fillRect(0,0,480,480);
 ctx.strokeStyle="#ffffff0c";for(let i=0;i<=N;i++){ctx.beginPath();ctx.moveTo(i*CELL,0);ctx.lineTo(i*CELL,480);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i*CELL);ctx.lineTo(480,i*CELL);ctx.stroke();}
 ctx.fillStyle="#ffcf33";ctx.beginPath();ctx.arc(food.x*CELL+10,food.y*CELL+10,7,0,Math.PI*2);ctx.fill();
 snake.forEach((p,i)=>{ctx.fillStyle=i?"#62df9b":"#c7ffdf";ctx.fillRect(p.x*CELL+1,p.y*CELL+1,18,18);});
}
function stop(){running=false;clearInterval(moveTimer);clearInterval(clockTimer);moveTimer=clockTimer=null;$("snakePauseBtn").disabled=true;$("snakeStartBtn").disabled=false;}
function fail(){stop();status("Tsy vita ny Stage "+stage+". Very ny "+pending.toFixed(1)+" SC tao amin'ity stage ity. Averina amin'io stage io.");resetStage();}
async function complete(){stop();const completedStage=stage;status("Manamarina ny valisoa amin'ny serveur...");
try{const result=await window.roscaSnakeApi.completeStage(eaten);const earned=Number(result?.reward_sc||0);$("snakeRewardNote").textContent="Voaray soa aman-tsara: +"+earned+" SC. Solde vaovao: "+Number(result?.new_balance_sc||0)+" SC.";status("🎉 Vita ny Stage "+completedStage+"! "+earned+" SC tafiditra ao amin'ny solde. Miandry 1 minitra vao manomboka ny stage manaraka.");}
catch(error){$("snakeRewardNote").textContent="Tsy voaray ny valisoa: "+(error?.message||error);status("Tsy neken'ny serveur ny valisoa. "+(error?.message||error));return;}
breakLeft=60;$("snakeStartBtn").disabled=true;playBreakMusic();clockTimer=setInterval(()=>{breakLeft--;status("🎉 Stage suivant dans "+breakLeft+" seconde(s)");if(breakLeft<=0){clearInterval(clockTimer);clockTimer=null;stopBreakMusic();stage++;resetStage();status("Stage "+stage+" — vonona! Tsindrio PLAY.");$("snakeStartBtn").disabled=false;}},1000);
}
function step(){
 dir=nextDir;const head={x:snake[0].x+dir.x,y:snake[0].y+dir.y};
 if(head.x<0||head.x>=N||head.y<0||head.y>=N||snake.some(p=>p.x===head.x&&p.y===head.y)){fail();return;}
 snake.unshift(head);
 if(head.x===food.x&&head.y===food.y){eaten++;pending+=.5;placeFood();hud();if(eaten>=target()){complete();return;}}
 else snake.pop();draw();
}
async function start(){if(running||clockTimer||starting)return;stopBreakMusic();starting=true;$("snakeStartBtn").disabled=true;
try{const server=await window.roscaSnakeApi.startStage();stage=server.stage;serverStartedAt=new Date(server.startedAt).getTime();const elapsed=Math.max(0,Math.floor((Date.now()-serverStartedAt)/1000));if(elapsed>=stageDuration()){seconds=0;hud();starting=false;fail();return;}seconds=stageDuration()-elapsed;hud();}
catch(error){starting=false;$("snakeStartBtn").disabled=false;status("Tsy afaka manomboka: "+(error?.message||error));return;}
starting=false;running=true;paused=false;$("snakeStartBtn").disabled=true;$("snakePauseBtn").disabled=false;status("Stage "+stage+" — lanio ny sakafo "+target()+" ao anatin'ny fotoana sisa!");moveTimer=setInterval(step,Math.max(75,155-(stage-1)*1.2));clockTimer=setInterval(()=>{seconds=Math.max(0,stageDuration()-Math.floor((Date.now()-serverStartedAt)/1000));hud();if(seconds<=0)fail();},250);
}
function setDir(name){const d={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}}[name];if(!d||d.x===-dir.x&&d.y===-dir.y)return;nextDir=d;}
document.addEventListener("keydown",e=>{if(!$("snakeGamePanel")||$("snakeGamePanel").classList.contains("hidden"))return;const k={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"}[e.key];if(k){e.preventDefault();setDir(k);}});
document.querySelectorAll("[data-snake-dir]").forEach(b=>b.addEventListener("click",()=>setDir(b.dataset.snakeDir)));
$("snakeStartBtn").addEventListener("click",start);
$("snakePauseBtn").addEventListener("click",()=>{if(!running)return;stop();paused=true;status("PAUSE — tsindrio PLAY hanohizana.");});
function showRestartWarning(){
 if(stage<=1){status("Efa Stage 1 ianao. Tsy misy stage teo aloha hiverenana.");return;}
 const fee=15+Math.floor((stage-1)/10)*5;
 const overlay=document.createElement("div");
 overlay.style.cssText="position:fixed;inset:0;z-index:100200;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:18px;";
 const panel=document.createElement("div");
 panel.style.cssText="width:min(100%,390px);background:var(--panel,#fff);color:var(--text,#17202a);border-radius:16px;padding:22px;box-shadow:0 18px 60px rgba(0,0,0,.35);";
 panel.innerHTML='<h3 style="margin:0 0 14px">⚠️ FAMPITANDREMANA</h3><p style="line-height:1.55;margin:0 0 10px">Raha mamerina stage ianao dia hoesorina amin’ny solde-nao ny sarany mifanaraka amin’ny Stage misy anao.</p><p style="font-weight:700;margin:0 0 18px">Sarany: '+fee+' SC</p><p style="margin:0 0 20px">Tena te hamerina stage ve ianao?</p><div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap"><button type="button" data-snake-cancel class="btn ghost">HANAFOANA</button><button type="button" data-snake-confirm class="btn primary">HANAIKY</button></div>';
 overlay.appendChild(panel);document.body.appendChild(overlay);
 const close=()=>overlay.remove();
 panel.querySelector("[data-snake-cancel]").addEventListener("click",close);
 panel.querySelector("[data-snake-confirm]").addEventListener("click",async buttonEvent=>{
  const btn=buttonEvent.currentTarget;btn.disabled=true;panel.querySelector("[data-snake-cancel]").disabled=true;
  try{
   const result=await window.roscaSnakeApi.restartPreviousStage();
   stop();clearInterval(clockTimer);clockTimer=null;
   stage=Number(result.previous_stage);resetStage();
   $("snakeRewardNote").textContent="Sarany naverina stage: "+Number(result.fee_sc)+" SC. Solde vaovao: "+Number(result.new_balance_sc)+" SC.";
   status("Niverina amin'ny Stage "+stage+". Tsindrio PLAY hanombohana.");
   close();
  }catch(error){
   status("Tsy vita ny famerenana stage: "+(error?.message||error));
   btn.disabled=false;panel.querySelector("[data-snake-cancel]").disabled=false;
  }
 });
}
$("snakeRestartBtn").addEventListener("click",showRestartWarning);
resetStage();
window.renderSnakeBoard=()=>{canvas.width=480;canvas.height=480;draw();requestAnimationFrame(draw);};
})();