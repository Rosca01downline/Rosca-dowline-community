(()=>{
"use strict";
const $=id=>document.getElementById(id);
const target=$("tapTapTarget"); if(!target)return;
let round=0,best=null,last=null,state="idle",startedAt=0,timeout=null,results=[],previousWaitSeconds=0;
const fmt=n=>Math.round(n)+" ms";
function render(){$("tapTapRound").textContent=round+" / 5";$("tapTapLast").textContent=last===null?"—":fmt(last);$("tapTapBest").textContent=best===null?"—":fmt(best);}
function clearWait(){if(timeout!==null){clearTimeout(timeout);timeout=null;}}
function reset(){clearWait();round=0;last=null;best=null;results=[];state="idle";target.className="tap-tap-target tap-tap-idle";target.textContent="▶ PLAY";$("tapTapStatus").textContent="Tsindrio PLAY hanombohana.";render();}
function nextRound(){state="waiting";target.className="tap-tap-target tap-tap-wait";target.textContent="MIANDRY…";$("tapTapStatus").textContent="Aza kitihina aloha! Miandrasa ny loko maitso. Miovaova tsy ampoizina ny fotoana.";let waitSeconds;do{waitSeconds=1+Math.floor(Math.random()*7);}while(waitSeconds===previousWaitSeconds);previousWaitSeconds=waitSeconds;timeout=setTimeout(()=>{state="go";startedAt=performance.now();target.className="tap-tap-target tap-tap-go";target.textContent="KITIHINA!";$("tapTapStatus").textContent="MAITSO! Tsindrio haingana!";},waitSeconds*1000);render();}
function start(){clearWait();round=0;last=null;results=[];nextRound();}
function hit(){if(state==="waiting"){clearWait();state="idle";round=0;results=[];target.className="tap-tap-target tap-tap-false";target.textContent="DISO DÉPART!";$("tapTapStatus").textContent="Nikitiha aloha loatra ianao. Tsindrio PLAY hanandrana indray.";render();return;}if(state==="go"){last=performance.now()-startedAt;results.push(last);best=best===null?last:Math.min(best,last);round++;state="result";target.className="tap-tap-target tap-tap-idle";target.textContent=fmt(last);$("tapTapStatus").textContent=round>=5?"Vita ny manches 5! Temps moyen: "+fmt(results.reduce((a,b)=>a+b,0)/results.length):"Tsara! Manaraka ny manche "+(round+1)+".";render();if(round<5)timeout=setTimeout(nextRound,900);return;}if(state==="idle")start();}
target.addEventListener("click",hit);$("tapTapStartBtn").addEventListener("click",start);$("tapTapResetBtn").addEventListener("click",reset);reset();
})();