(function(){
"use strict";
const $=id=>document.getElementById(id);
const W=24,H=16;
let level=1,player={x:2,y:13},walls=new Set(),items=[],exit={x:22,y:14},guards=[],crates=[],beds=[],cameras=[];
let collected=0,required=1,hidden=false,running=false,won=false,dead=false,health=100,alerted=false,lastGuard=0,lastHit=0,loop=null,initialized=false;
let tile=32,offsetX=0,offsetY=0,dpr=1,introTimer=null,introPlayer=null,prisonAudioContext=null,prisonDrone=null,prisonSoundTimer=null;
const canvas=()=>$("prisonEscapeCanvas"),ctx=()=>canvas()?.getContext("2d");
const status=t=>{const el=$("prisonEscapeStatus");if(el)el.textContent=t;};
const k=(x,y)=>x+","+y,wall=(x,y)=>x<0||y<0||x>=W||y>=H||walls.has(k(x,y));
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const layouts=[
 {doors:[3,11,5,13],crates:[[4,4],[10,3],[18,11],[20,5]],beds:[[2,4],[4,2],[2,5]],cams:[[20,2]],key:[[10,12]],guards:[[20,3],[15,13]]},
 {doors:[5,12,3,10],crates:[[3,10],[5,4],[11,11],[17,3],[20,10]],beds:[[2,3],[3,3],[4,3],[18,12]],cams:[[9,2],[20,13]],key:[[4,12],[18,4]],guards:[[20,2],[12,13],[20,12]]},
 {doors:[4,10,6,12],crates:[[3,5],[5,12],[9,3],[12,11],[17,4],[20,9]],beds:[[2,4],[3,4],[4,4],[17,12],[19,12]],cams:[[10,2],[20,2],[20,13]],key:[[11,13]],guards:[[20,3],[11,5],[20,12],[9,13]]},
 {doors:[3,12,4,11],crates:[[3,11],[5,3],[9,12],[12,4],[17,11],[20,4]],beds:[[2,3],[3,3],[4,3],[18,3],[19,3]],cams:[[8,2],[16,2],[21,12]],key:[[4,12],[11,3],[19,12]],guards:[[20,3],[12,13],[9,5],[20,10]]}
];
function addWall(x,y){walls.add(k(x,y));}
function buildMap(){
 const layout=layouts[(level-1)%layouts.length];
 walls=new Set();items=[];guards=[];crates=layout.crates.map(([x,y])=>({x,y}));beds=layout.beds.map(([x,y])=>({x,y}));cameras=layout.cams.map(([x,y])=>({x,y}));
 for(let x=0;x<W;x++){addWall(x,0);addWall(x,H-1);}
 for(let y=0;y<H;y++){addWall(0,y);addWall(W-1,y);}
 // Mametraka rindrina anatiny mitovy amin'ny hita eo amin'ny plateau.
 // Ny varavarana (doors) ihany no banga ahafahana mandalo.
 for(let y=1;y<H-1;y++){
  if(y!==layout.doors[0]&&y!==layout.doors[1])addWall(7,y);
  if(y!==layout.doors[2]&&y!==layout.doors[3])addWall(15,y);
 }
 for(let x=1;x<W-1;x++){
  if(x!==3&&x!==11&&x!==19&&x!==7&&x!==15)addWall(x,7);
 }
 // Ny gorodona rehetra ankoatra ireo rindrina ireo dia azo aleha.
 player={x:2,y:13};exit={x:22,y:14};
 required=level%4===0?3:(level%4===2?2:1);
 layout.key.forEach(([x,y])=>items.push({x,y,taken:false}));
 // Ensure number of mission cards matches the mission requirement.
 while(items.length<required){const spots=[[11,12],[19,5],[4,12],[20,12]];const [x,y]=spots[items.length];items.push({x,y,taken:false});}
 items=items.slice(0,required);
 layout.guards.forEach(([x,y],i)=>guards.push({x,y,alert:false,step:0,patrol:i%2===0?1:-1}));
 // Furniture occupies its tile: keep every object on a distinct, otherwise empty floor tile.
 const occupied=new Set();
 const reserved=[...items.map(o=>k(o.x,o.y)),...layout.guards.map(([x,y])=>k(x,y)),k(player.x,player.y),k(exit.x,exit.y)];
 reserved.forEach(id=>occupied.add(id));
 crates=crates.filter(o=>{const id=k(o.x,o.y);if(wall(o.x,o.y)||occupied.has(id))return false;occupied.add(id);return true;});
 beds=beds.filter(o=>{const id=k(o.x,o.y);if(wall(o.x,o.y)||occupied.has(id))return false;occupied.add(id);return true;});
 collected=0;hidden=false;alerted=false;won=false;dead=false;health=100;lastHit=0;
 resizeCanvas();updateStats();draw();
}
function stopPrisonNarration(){
 if("speechSynthesis" in window)window.speechSynthesis.cancel();
 if(prisonSoundTimer){clearInterval(prisonSoundTimer);prisonSoundTimer=null;}
 if(prisonAudioContext){try{prisonAudioContext.close();}catch(e){}prisonAudioContext=null;prisonDrone=null;}
 const btn=$("prisonNarrationBtn");if(btn)btn.textContent="🔊 Henoy ny fitantarana";
}
function playPrisonAmbience(){
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 try{
  prisonAudioContext=new AC();
  const master=prisonAudioContext.createGain();master.gain.value=.12;master.connect(prisonAudioContext.destination);
  const osc=prisonAudioContext.createOscillator();const gain=prisonAudioContext.createGain();
  osc.type="sawtooth";osc.frequency.value=48;gain.gain.value=.16;osc.connect(gain);gain.connect(master);osc.start();prisonDrone=osc;
  // Feo metaly malefaka sy dian-tongotra tsindraindray, noforonina ao amin'ny navigateur.
  const knock=()=>{
   if(!prisonAudioContext)return;
   const t=prisonAudioContext.currentTime;
   const o=prisonAudioContext.createOscillator(),g=prisonAudioContext.createGain();
   o.type="triangle";o.frequency.setValueAtTime(180,t);o.frequency.exponentialRampToValueAtTime(62,t+.22);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.28,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.28);
   o.connect(g);g.connect(master);o.start(t);o.stop(t+.3);
  };
  prisonSoundTimer=setInterval(knock,4600);
 }catch(e){}
}
function startPrisonNarration(){
 const text="Voafonja ianao… voahidy ao anatin’ny fonja iray feno mpiambina sy fandrika. Tsy fantatrao izay hitranga, fa zavatra iray ihany no ao an-tsainao: tsy maintsy mandositra ianao! Masoandro miposaka… miambina ny garde. Tsy maintsy mitandrina ianao, mitady lalana miafina, ary manangona ireo karatra ilaina hanokafana ny varavarana. Tsy mora ny fandosirana. Raha mahita anao ny mpiambina, dia hanenjika anao izy ireo! Miafena, mandrosoa am-pitandremana, ary aza avela ho tratra. Tsy misy afa-tsy safidy roa: tafavoaka velona… na resy! Anjaranao izao no manandrana! Raha ianao ilay nandositra eto ka manavotra tena anatin’ity jeu ity…";
 const btn=$("prisonNarrationBtn");
 if(!("speechSynthesis" in window)){status("Tsy manohana fitantarana am-peo ity navigateur ity.");return;}
 window.speechSynthesis.cancel();
 const utterance=new SpeechSynthesisUtterance(text);utterance.lang="mg-MG";utterance.rate=.9;utterance.pitch=.88;utterance.volume=1;
 const voices=window.speechSynthesis.getVoices();
 const mgVoice=voices.find(v=>/^mg([_-]|$)/i.test(v.lang));
 if(mgVoice)utterance.voice=mgVoice;
 playPrisonAmbience();
 window.speechSynthesis.speak(utterance);
 if(btn)btn.textContent="🔊 Mandeha ny fitantarana";
 status(mgVoice?"Mandeha ny fitantarana amin’ny teny malagasy.":"Mandeha ny feon’ny navigateur; mety tsy hisy feo Malagasy manokana amin’ity finday ity.");
}
function finishIntro(){
 stopPrisonNarration();
 if(introTimer){clearTimeout(introTimer);introTimer=null;}
 if(introPlayer){try{introPlayer.pauseVideo();}catch(e){}}
 const intro=$("prisonEscapeIntro"),gameplay=$("prisonEscapeGameplay");
 if(intro)intro.classList.add("hidden");
 if(gameplay)gameplay.classList.remove("hidden");
 resizeCanvas();
 status("MISSION "+level+": "+missionName()+". Tsindrio PLAY hanombohana.");
}
function createIntroPlayer(){
 const mount=$("prisonIntroPlayer");if(!mount||!window.YT?.Player)return;
 if(introPlayer){
  try{introPlayer.mute();introPlayer.seekTo(0,true);introPlayer.playVideo();}catch(e){}
  if(introTimer)clearTimeout(introTimer);
  introTimer=setTimeout(finishIntro,51000);
  return;
 }
 introPlayer=new YT.Player("prisonIntroPlayer",{
  videoId:"op1ZFTXScvg",
  playerVars:{autoplay:1,controls:0,disablekb:1,fs:0,modestbranding:1,playsinline:1,rel:0,start:0,end:51},
  events:{
   onReady:event=>{
    try{event.target.mute();event.target.playVideo();}catch(e){}
    if(introTimer)clearTimeout(introTimer);
    introTimer=setTimeout(finishIntro,51000);
   },
   onStateChange:event=>{if(event.data===YT.PlayerState.ENDED)finishIntro();},
   onError:()=>{const note=$("prisonEscapeIntro")?.querySelector("small");if(note)note.textContent="Tsy afaka nampiditra ilay vidéo. Tsindrio Hanomboka ny lalao.";}
  }
 });
}
function showIntro(){
 const intro=$("prisonEscapeIntro"),gameplay=$("prisonEscapeGameplay");
 if(!intro||!gameplay){return;}
 intro.classList.remove("hidden");gameplay.classList.add("hidden");
 const begin=()=>{if(window.YT?.Player)createIntroPlayer();};
 if(window.YT?.Player){begin();return;}
 if(!window.__prisonYouTubeApiLoading){
  window.__prisonYouTubeApiLoading=true;
  const api=document.createElement("script");api.src="https://www.youtube.com/iframe_api";
  api.onerror=()=>{const note=intro.querySelector("small");if(note)note.textContent="Tsy tafiditra ny vidéo. Tsindrio Hanomboka ny lalao."};
  document.head.appendChild(api);
 }
 const wait=setInterval(()=>{if(window.YT?.Player){clearInterval(wait);begin();}},150);
 setTimeout(()=>clearInterval(wait),15000);
}
function updateStats(){
 const a=$("prisonLevel"),b=$("prisonKeyStatus"),c=$("prisonHideStatus"),p=$("prisonPlayBtn"),h=$("prisonHideBtn");
 if(a)a.textContent=String(level);
 if(b)b.textContent=collected+"/"+required;
 if(c)c.textContent=hidden?"Miafina ✓":"Tsy miafina";
 const guard=$("prisonGuardStatus");if(guard)guard.textContent=alerted?"Manenjika anao!":"Mbola tsy nahita";
 if(p)p.textContent=running?"⏸ MIATO":"▶ PLAY";
 if(h)h.textContent=hidden?"Mivoaha":"🧎 Miafina";
}
function resizeCanvas(){
 const el=canvas(),board=$("prisonEscapeBoard");if(!el||!board)return;
 const rect=board.getBoundingClientRect();if(!rect.width||!rect.height)return;
 dpr=Math.min(2,window.devicePixelRatio||1);
 el.width=Math.round(rect.width*dpr);el.height=Math.round(rect.height*dpr);
 tile=Math.min(el.width/W,el.height/H);offsetX=(el.width-W*tile)/2;offsetY=(el.height-H*tile)/2;
 draw();
}
function blockedForGuard(x,y){return wall(x,y)||crates.some(o=>o.x===x&&o.y===y)||beds.some(o=>o.x===x&&o.y===y);}
function pathStep(from,to){
 const q=[{x:from.x,y:from.y,first:null}],seen=new Set([k(from.x,from.y)]);
 while(q.length){
  const n=q.shift();if(n.x===to.x&&n.y===to.y)return n.first;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=n.x+dx,y=n.y+dy,id=k(x,y);if(seen.has(id)||blockedForGuard(x,y))continue;
   seen.add(id);q.push({x,y,first:n.first||{x,y}});
  }
 }
 return null;
}
function blocksVision(x,y){
 return wall(x,y)||crates.some(o=>o.x===x&&o.y===y)||beds.some(o=>o.x===x&&o.y===y);
}
function hasLineOfSight(from,to){
 let x=from.x,y=from.y,dx=Math.abs(to.x-x),sx=x<to.x?1:-1,dy=-Math.abs(to.y-y),sy=y<to.y?1:-1,err=dx+dy;
 while(true){
  if(!(x===from.x&&y===from.y)&&!(x===to.x&&y===to.y)&&blocksVision(x,y))return false;
  if(x===to.x&&y===to.y)break;
  const e2=2*err;
  if(e2>=dy){err+=dy;x+=sx;}
  if(e2<=dx){err+=dx;y+=sy;}
 }
 return true;
}
function guardCanSee(g){return dist(g,player)<=9&&hasLineOfSight(g,player);}
function canHide(){
 return [...crates,...beds].some(o=>dist(o,player)<=1)||
  [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>wall(player.x+dx,player.y+dy));
}
function move(dx,dy){
 if(!running||won||dead)return;
 const nx=player.x+dx,ny=player.y+dy;
 if(wall(nx,ny)||crates.some(o=>o.x===nx&&o.y===ny)||beds.some(o=>o.x===nx&&o.y===ny)){status("SAKANA: rindrina na zavatra mipetraka eto, tsy afaka mandalo.");return;}
 player={x:nx,y:ny};hidden=false;
 const item=items.find(o=>!o.taken&&o.x===nx&&o.y===ny);
 if(item){item.taken=true;collected++;status("Nahazo badge "+collected+"/"+required+" ianao. Tadiavo ny fivoahana.");}
 // Les gardes ne bloquent pas le déplacement du joueur.
 if(player.x===exit.x&&player.y===exit.y){
  if(collected<required){status("Mbola mila badge "+(required-collected)+" ianao vao afaka mivoaka.");draw();return;}
  completeMission();return;
 }
 if(guards.some(g=>dist(g,player)<=7)){alerted=true;guards.forEach(g=>g.alert=true);}
 updateStats();draw();
}
function toggleHide(){
 if(!running||won||dead)return;
 if(!hidden){
  if(guards.some(guardCanSee)){
   status("Tsy afaka miafina ianao: mbola mahita anao mivantana ny garde!");
   return;
  }
  if(!canHide()){
   status("Mila miafina ao ambadiky ny rindrina, vata hazo na fandriana ianao.");
   return;
  }
  hidden=true;alerted=false;guards.forEach(g=>g.alert=false);
  status("Miafina ianao. Tsy hahita anao ny garde raha mbola voasakana ny fahitany.");
 }else{
  hidden=false;
  status("Nivoaka ny toerana niafenana ianao. Mitandrema sao hitan'ny garde!");
 }
 updateStats();draw();
}
function caught(){
 if(dead)return;
 health=Math.max(0,health-25);lastHit=Date.now();
 status("💥 Kapohan'ny garde ianao! Fahasalamana: "+health+"%.");
 if(health<=0){
  dead=true;running=false;hidden=false;alerted=false;
  status("☠️ RESY! Lany ny fahasalamanao. Miverina ny mission...");
  updateStats();draw();
  setTimeout(()=>{
   if(!$("prisonEscapePanel")||$("prisonEscapePanel").classList.contains("hidden"))return;
   buildMap();status("MISSION "+level+": "+missionName()+". Miverina milalao ianao — tsindrio PLAY.");
  },2200);
  return;
 }
 updateStats();draw();
}
function completeMission(){
 running=false;won=true;level++;status("🏆 Mission vita! Tafavoaka ianao. Miomàna amin'ny sarintany vaovao.");updateStats();draw();
 setTimeout(()=>{if($("prisonEscapePanel")&&!$("prisonEscapePanel").classList.contains("hidden")){buildMap();status("MISSION "+level+": "+missionName()+". Sarintany vaovao, mpiambina vaovao!");}},1800);
}
function missionName(){return ["Maka badge iray ary mitsoaka","Maka badge roa ao amin'ny efitra roa","Miala amin'ny faritra fiambenana","Manangona badge telo alohan'ny fivoahana"][(level-1)%4];}
function guardTick(){
 if(!running||dead)return;
 const now=Date.now();if(now-lastGuard<390)return;lastGuard=now;
 guards.forEach(g=>{
  const seesPlayer=guardCanSee(g);
  if(hidden&&seesPlayer){
   hidden=false;g.alert=true;alerted=true;
   status("⚠️ Nahita anao ny garde! Manenjika anao izy izao.");
  }else if(!hidden&&seesPlayer){
   g.alert=true;alerted=true;
  }
  if(g.alert){
   const step=pathStep(g,player);if(step){g.x=step.x;g.y=step.y;}
  }else{
   const dx=g.patrol,ny=g.y,nx=g.x+dx;
   if(!blockedForGuard(nx,ny)&&Math.random()<.7)g.x=nx;else g.patrol*=-1;
  }
 });
 if(!hidden&&!dead&&guards.some(g=>dist(g,player)<=1)&&now-lastHit>=850)caught();
 draw();
}
function rr(c,x,y,w,h,r,fill,stroke){c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=Math.max(1,tile*.045);c.stroke();}}
function drawPerson(c,o,type){
 const x=o.x*tile,y=o.y*tile,s=tile,cx=x+s/2,cy=y+s/2;
 c.save();c.fillStyle="#0006";c.beginPath();c.ellipse(cx,cy+s*.34,s*.28,s*.1,0,0,Math.PI*2);c.fill();
 if(type==="player"){
  if(dead){
   c.save();c.translate(cx,cy);c.rotate(Math.PI/2);
   c.fillStyle="#ed7b3c";rr(c,-s*.25,-s*.03,s*.5,s*.48,s*.12,"#ed7b3c","#743a20");
   c.fillStyle="#f3c49c";c.beginPath();c.arc(0,-s*.34,s*.19,0,Math.PI*2);c.fill();
   c.restore();
  }else{
   c.fillStyle="#ed7b3c";rr(c,cx-s*.25,cy-s*.03,s*.5,s*.48,s*.12,"#ed7b3c","#743a20");
   c.fillStyle="#f3c49c";c.beginPath();c.arc(cx,cy-s*.18,s*.19,0,Math.PI*2);c.fill();
   c.fillStyle="#243849";c.fillRect(cx-s*.14,cy-s*.24,s*.1,s*.035);c.fillRect(cx+s*.04,cy-s*.24,s*.1,s*.035);
  }
 }else{
  c.fillStyle=o.alert?"#b91c1c":"#24517a";rr(c,cx-s*.27,cy-s*.02,s*.54,s*.48,s*.1,o.alert?"#b91c1c":"#24517a","#102b43");
  c.fillStyle="#eac19c";c.beginPath();c.arc(cx,cy-s*.18,s*.19,0,Math.PI*2);c.fill();
  c.fillStyle="#142d43";c.fillRect(cx-s*.25,cy-s*.38,s*.5,s*.13);
  if(o.alert){c.fillStyle="#fee2e2";c.font="bold "+(s*.25)+"px sans-serif";c.textAlign="center";c.fillText("!",cx,cy-s*.42);}
 }
 c.restore();
}
function draw(){
 const c=ctx(),el=canvas();if(!c||!el)return;
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,el.width,el.height);c.fillStyle="#142b37";c.fillRect(0,0,el.width,el.height);
 c.save();c.translate(offsetX,offsetY);
 // Floor tiles and room colour variations.
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const room=x<7?"#b6c2bd":x<15?"#c4c1ad":"#b7c4c7";
  c.fillStyle=(x+y)%2?room:"#aab8b3";c.fillRect(x*tile,y*tile,tile,tile);
  c.strokeStyle="#71817d55";c.lineWidth=1;c.strokeRect(x*tile,y*tile,tile,tile);
 }
 // Room labels.
 c.fillStyle="#334155aa";c.font="900 "+Math.max(8,tile*.28)+"px sans-serif";c.textAlign="center";
 c.fillText("CELLULES",3.5*tile,.65*tile);c.fillText("RÉFECTOIRE",11*tile,.65*tile);c.fillText("POSTE DE GARDE",19*tile,.65*tile);c.fillText("COUR",19*tile,15.55*tile);
 // Real boundary walls block movement. Interior partitions are visual only.
 function paintWall(x,y){
  rr(c,x*tile+1,y*tile+1,tile-2,tile-2,tile*.08,"#43525b","#263640");
  c.strokeStyle="#71818a";c.beginPath();
  c.moveTo(x*tile+tile*.1,y*tile+tile*.35);c.lineTo(x*tile+tile*.9,y*tile+tile*.35);
  c.moveTo(x*tile+tile*.5,y*tile+tile*.35);c.lineTo(x*tile+tile*.5,y*tile+tile*.95);c.stroke();
 }
 // Ny rindrina aseho eto ihany koa no tena manakana ny fivezivezena.
 walls.forEach(id=>{const [x,y]=id.split(",").map(Number);paintWall(x,y);});
 // Cell bars and doorways.
 for(let y=2;y<6;y++)for(let x=1;x<6;x+=1){if(x===1||x===5||y===2||y===5){c.strokeStyle="#687c86";c.lineWidth=Math.max(2,tile*.07);c.beginPath();c.moveTo(x*tile+tile*.5,y*tile);c.lineTo(x*tile+tile*.5,(y+1)*tile);c.stroke();}}
 // Beds, lockers and wooden hiding crates.
 beds.forEach(o=>{rr(c,o.x*tile+tile*.12,o.y*tile+tile*.12,tile*.76,tile*.76,tile*.12,"#d7e4e7","#536b78");rr(c,o.x*tile+tile*.2,o.y*tile+tile*.2,tile*.6,tile*.22,tile*.05,"#f3f0df","#8b9ca3");});
 crates.forEach(o=>{rr(c,o.x*tile+tile*.1,o.y*tile+tile*.1,tile*.8,tile*.8,tile*.1,"#986236","#58391f");c.strokeStyle="#d4a36a";c.lineWidth=tile*.07;c.beginPath();c.moveTo(o.x*tile+tile*.22,o.y*tile+tile*.22);c.lineTo(o.x*tile+tile*.78,o.y*tile+tile*.78);c.moveTo(o.x*tile+tile*.78,o.y*tile+tile*.22);c.lineTo(o.x*tile+tile*.22,o.y*tile+tile*.78);c.stroke();});
 // Cameras and their surveillance cones.
 cameras.forEach(o=>{c.fillStyle="#263746";c.beginPath();c.arc((o.x+.5)*tile,(o.y+.5)*tile,tile*.19,0,Math.PI*2);c.fill();c.fillStyle="#ef4444";c.beginPath();c.arc((o.x+.5)*tile,(o.y+.5)*tile,tile*.07,0,Math.PI*2);c.fill();c.fillStyle="#ef44441c";c.beginPath();c.moveTo((o.x+.5)*tile,(o.y+.5)*tile);c.lineTo((o.x-3)*tile,(o.y+3)*tile);c.lineTo((o.x+3)*tile,(o.y+3)*tile);c.closePath();c.fill();});
 // Mission cards.
 items.forEach(o=>{if(o.taken)return;const cx=(o.x+.5)*tile,cy=(o.y+.5)*tile;c.save();c.translate(cx,cy);c.rotate(-.15);rr(c,-tile*.22,-tile*.15,tile*.44,tile*.3,tile*.05,"#facc15","#805d0b");c.fillStyle="#5b4100";c.font="bold "+(tile*.22)+"px sans-serif";c.textAlign="center";c.fillText("ID",0,tile*.08);c.restore();});
 // Exit marker.
 rr(c,exit.x*tile+tile*.08,exit.y*tile+tile*.08,tile*.84,tile*.84,tile*.15,collected>=required?"#23834d":"#64748b","#e8f6ea");c.fillStyle="#fff";c.font="900 "+(tile*.25)+"px sans-serif";c.textAlign="center";c.fillText("EXIT",(exit.x+.5)*tile,(exit.y+.58)*tile);
 // Guard pursuit indicators and player health.
 guards.forEach(g=>{if(g.alert){c.strokeStyle="#ef4444";c.lineWidth=tile*.07;c.beginPath();c.arc((g.x+.5)*tile,(g.y+.5)*tile,tile*.46,0,Math.PI*2);c.stroke();}});
 c.fillStyle="#142b37";rr(c,tile*.35,tile*1.12,tile*4.2,tile*.48,tile*.12,"#142b37","#263640");
 c.fillStyle="#e5e7eb";c.font="bold "+(tile*.22)+"px sans-serif";c.textAlign="left";c.fillText("HP "+health+"%",tile*.48,tile*1.43);
 c.fillStyle=health>50?"#22c55e":health>25?"#f59e0b":"#ef4444";
 rr(c,tile*1.55,tile*1.23,tile*2.75*(health/100),tile*.2,tile*.08,health>50?"#22c55e":health>25?"#f59e0b":"#ef4444");
 drawPerson(c,player,"player");guards.forEach(g=>drawPerson(c,g,"guard"));
 if(dead){c.fillStyle="#991b1b";c.font="900 "+(tile*.9)+"px sans-serif";c.textAlign="center";c.fillText("RESY",(W/2)*tile,(H/2)*tile);}
 if(hidden){c.fillStyle="#14532d";c.font="bold "+(tile*.24)+"px sans-serif";c.textAlign="center";c.fillText("HIDDEN",(player.x+.5)*tile,(player.y+.1)*tile);}
 c.restore();
}
function start(){
 if(won||dead)return;
 running=!running;
 if(running){lastGuard=Date.now();status("MISSION "+level+": "+missionName()+". Mankanesa amin'ny badge, ialao ny garde, dia tadiavo ny EXIT.");}
 else status("Niato vetivety ny mission.");
 updateStats();draw();
}
function stop(){stopPrisonNarration();running=false;if(loop){clearInterval(loop);loop=null;}if(introTimer){clearTimeout(introTimer);introTimer=null;}if(introPlayer){try{introPlayer.pauseVideo();introPlayer.seekTo(0,true);}catch(e){}}updateStats();}
function requestFullScreen(){
 const panel=$("prisonEscapePanel");if(!panel)return;
 panel.classList.add("prison-fullscreen-active");
 if(panel.requestFullscreen){const p=panel.requestFullscreen();if(p&&p.catch)p.catch(()=>{});}
 setTimeout(resizeCanvas,80);
}
function bind(){
 const gamePanel=$("prisonEscapePanel");
 if(gamePanel){
  ["contextmenu","selectstart","dragstart","copy","cut","paste"].forEach(type=>
   gamePanel.addEventListener(type,e=>e.preventDefault())
  );
 }
 $("prisonPlayBtn")?.addEventListener("click",start);
 $("prisonIntroSkipBtn")?.addEventListener("click",finishIntro);
 $("prisonNarrationBtn")?.addEventListener("click",startPrisonNarration);
 $("prisonHideBtn")?.addEventListener("click",toggleHide);
 $("prisonFullscreenBtn")?.addEventListener("click",requestFullScreen);
 document.querySelectorAll("[data-prison-dir]").forEach(btn=>{const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[btn.dataset.prisonDir];btn.addEventListener("click",()=>move(d[0],d[1]));});
 document.addEventListener("keydown",e=>{
  if($("prisonEscapePanel")?.classList.contains("hidden"))return;
  const d={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]}[e.key.toLowerCase()];
  if(d){e.preventDefault();move(d[0],d[1]);}
  if(e.key.toLowerCase()==="h"){e.preventDefault();toggleHide();}
  if(e.key==="Escape"){$("prisonEscapePanel")?.classList.remove("prison-fullscreen-active");setTimeout(resizeCanvas,100);}
 });
 window.addEventListener("resize",resizeCanvas);
 document.addEventListener("fullscreenchange",()=>{setTimeout(resizeCanvas,100);if(!document.fullscreenElement)$("prisonEscapePanel")?.classList.remove("prison-fullscreen-active");});
}
window.initPrisonEscapeGame=function(){if(!initialized){bind();initialized=true;}requestFullScreen();buildMap();showIntro();if(!loop)loop=setInterval(guardTick,120);};
window.stopPrisonEscapeGame=stop;
})();