(()=>{"use strict";
const $=id=>document.getElementById(id);
const canvas=$("rescueCanvas"),ctx=canvas?.getContext("2d");
if(!canvas||!ctx)return;
const W=900,H=420,keys=new Set();
let swordDrawn=true,mode="solo",running=false,raf=0,last=0,mission=1,player={x:65,y:310,vx:0,vy:0,hp:100,face:1,attackAnim:0},enemy=[],hostages=[],rescued=0,roomChannel=null,roomCode="";
const status=t=>{$("rescueStatus").textContent=t};
function setupMission(){player.x=65;player.y=350;player.vx=0;player.vy=0;player.hp=100;player.face=1;player.attackAnim=0;player.kickAnim=0;player.crouching=false;$("rescueCrouchToggle").textContent="🧎";enemy=[{x:360,y:324,hp:3,attackAnim:0,kickAnim:0,attackCooldown:20,vy:0,jumpTimer:70,dodgeCooldown:0,retreatCooldown:0,retreatTimer:0},{x:610,y:324,hp:3,attackAnim:0,kickAnim:0,attackCooldown:45,vy:0,jumpTimer:110,dodgeCooldown:0,retreatCooldown:0,retreatTimer:0},{x:760,y:324,hp:3,attackAnim:0,kickAnim:0,attackCooldown:70,vy:0,jumpTimer:150,dodgeCooldown:0,retreatCooldown:0,retreatTimer:0}];hostages=[{x:470,y:324,saved:false},{x:690,y:324,saved:false}];rescued=0;$("rescueCount").textContent="0 / 2";$("rescueHealth").textContent="100%";draw()}function reset(){mission=1;setupMission()}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function drawKickLeg(x,y,face,anim,color){ctx.save();ctx.translate(x,y);ctx.scale(face,1);ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle=color;ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(-7,10);ctx.lineTo(-8,25);ctx.stroke();const active=anim>0;ctx.beginPath();ctx.moveTo(7,10);if(active){ctx.lineTo(19,7);ctx.lineTo(39,2)}else{ctx.lineTo(8,25)}ctx.stroke();if(active){ctx.strokeStyle="#202b39";ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(37,2);ctx.lineTo(46,2);ctx.stroke()}ctx.restore()}
function drawSwordArm(x,y,face,anim,color){const swing=anim>0?(-1.05+(1-anim/10)*2.0):-.25;ctx.save();ctx.translate(x+face*8,y-12);ctx.scale(face,1);ctx.rotate(swing);ctx.strokeStyle=color;ctx.lineWidth=6;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(15,8);ctx.stroke();ctx.strokeStyle="#cbd5e1";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(15,8);ctx.lineTo(42,8);ctx.stroke();ctx.strokeStyle="#f5d06f";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(14,2);ctx.lineTo(14,14);ctx.stroke();ctx.restore()}
function draw(){ctx.clearRect(0,0,W,H);const theme=(mission-1)%5,variant=Math.floor((mission-1)/5);let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,theme===1?"#87c9e8":theme===2?"#607d8b":theme===3?"#ffb36b":"#142b49");g.addColorStop(1,theme===1?"#2e6943":theme===2?"#263238":theme===3?"#5d4037":"#263c3d");ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
if(theme===0){for(let i=0;i<7;i++){rect(i*150+25,120,90,200,"#34495e");rect(i*150+45,145,14,22,"#f4c66a");rect(i*150+75,145,14,22,"#f4c66a")}}else if(theme===1){for(let i=0;i<12;i++){const x=i*82+12;rect(x+25,180,16,170,"#68452b");ctx.fillStyle=i%2?"#1d6b3b":"#287a43";ctx.beginPath();ctx.arc(x+33,160,48,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(x+8,190,30,0,Math.PI*2);ctx.fill()}rect(0,330,W,20,"#547b37")}else if(theme===2){
/* Ville: immeubles bien lisibles, façades, toits, fenêtres, portes et rue. */
rect(0,304,W,48,"#59636b");
for(let i=0;i<7;i++){
 const x=i*137-10,w=100+(i%3)*13,h=125+((i*37+variant*19)%95),top=306-h;
 const wall=["#d7b58a","#c7d1d8","#d69b79","#b7c4bd","#e0c78e"][(i+variant)%5];
 rect(x,top,w,h,wall);rect(x-5,top-8,w+10,12,"#46515b");rect(x+5,top+8,w-10,5,"#f3dfbd");
 rect(x+8,top+15,5,h-20,"#ffffff");
 const rows=Math.max(2,Math.floor((h-55)/35));
 for(let r=0;r<rows;r++)for(let col=0;col<3;col++){
  const wx=x+15+col*27,wy=top+28+r*34;
  rect(wx,wy,17,22,"#294b63");rect(wx+7,wy,3,22,"#d8e4e8");rect(wx,wy+10,17,3,"#d8e4e8");rect(wx+2,wy+2,5,6,"#f8d98b");
 }
 rect(x+w/2-10,306-37,21,37,"#60483b");rect(x+w/2-7,306-33,15,30,"#9bc1cf");
 if(i%2===0){for(let r=0;r<2;r++){rect(x+8,top+48+r*48,28,4,"#4c5962");rect(x+10,top+42+r*48,3,9,"#4c5962");rect(x+31,top+42+r*48,3,9,"#4c5962")}}
}
rect(0,350,W,70,"#343b43");rect(0,350,W,5,"#d5d1bd");
for(let i=0;i<5;i++){const x=35+i*178;rect(x,275,92,58,"#f0d4a8");rect(x-4,267,100,12,"#a8463d");rect(x+8,289,34,25,"#31556a");rect(x+49,289,34,25,"#31556a");rect(x+8,317,75,4,"#fff0c9");}
for(let i=0;i<5;i++){const x=85+i*190;rect(x,190,5,160,"#343b43");ctx.fillStyle="#f5d88b";ctx.beginPath();ctx.arc(x+3,187,9,0,Math.PI*2);ctx.fill();}
rect(0,406,W,4,"#e7c96d");
}else if(theme===4){
/* Mission montagne: chaînes de montagnes en profondeur, sommets enneigés et sentier. */
const shift=variant%4;
ctx.fillStyle="#a9d5e9";ctx.fillRect(0,0,W,350);
ctx.fillStyle="rgba(255,255,255,.55)";ctx.beginPath();ctx.arc(730,72,34,0,Math.PI*2);ctx.fill();
for(let layer=0;layer<3;layer++){
 const base=220+layer*48;
 ctx.beginPath();ctx.moveTo(0,base);
 for(let i=0;i<=8;i++){const x=i*115;const peak=base-65-((i*47+shift*31+layer*23)%95);ctx.lineTo(x-48,base);ctx.lineTo(x,peak);ctx.lineTo(x+52,base);}
 ctx.lineTo(W,350);ctx.lineTo(0,350);ctx.closePath();
 ctx.fillStyle=["#91aeb8","#648b91","#426c63"][layer];ctx.fill();
 if(layer<2){ctx.fillStyle="#edf4f3";for(let i=0;i<8;i++){const x=i*115,peak=base-65-((i*47+shift*31+layer*23)%95);ctx.beginPath();ctx.moveTo(x-20,peak+25);ctx.lineTo(x,peak);ctx.lineTo(x+20,peak+25);ctx.lineTo(x+7,peak+19);ctx.lineTo(x,peak+27);ctx.lineTo(x-8,peak+19);ctx.closePath();ctx.fill();}}
}
for(let i=0;i<12;i++){const x=(i*83+shift*29)%900;const y=270+(i%3)*18;rect(x+9,y,8,62,"#604a35");ctx.fillStyle=i%2?"#245b43":"#2d704e";ctx.beginPath();ctx.moveTo(x-8,y+15);ctx.lineTo(x+13,y-30-(i%3)*5);ctx.lineTo(x+42,y+15);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(x-5,y+2);ctx.lineTo(x+13,y-42-(i%3)*5);ctx.lineTo(x+34,y+2);ctx.closePath();ctx.fill();}
ctx.fillStyle="#b9a17b";ctx.beginPath();ctx.moveTo(355,350);ctx.bezierCurveTo(390,315,500,330,535,350);ctx.lineTo(650,420);ctx.lineTo(245,420);ctx.closePath();ctx.fill();
rect(0,350,W,70,"#365d43");
}else{for(let i=0;i<9;i++){const x=i*110+10;rect(x,210,70,140,"#8d6e63");rect(x+12,230,14,20,"#ffd180");rect(x+42,230,14,20,"#ffd180");rect(x+24,175,22,35,"#5d4037")}rect(0,330,W,20,"#8d6e63")}
rect(0,350,W,70,theme===1?"#34552b":theme===2?"#30343a":theme===3?"#6d5145":"#263238");for(let i=0;i<18;i++)rect(i*55,350,28,5,theme===1?"#9ab56a":"#e0b85a");ctx.fillStyle="#fff";ctx.font="bold 18px sans-serif";ctx.textAlign="left";ctx.fillText("MISSION "+mission,18,32);
hostages.forEach((h,i)=>{if(h.saved){ctx.save();ctx.globalAlpha=.95;ctx.fillStyle="#f2c6a0";ctx.beginPath();ctx.arc(h.x,h.y-42,12,0,Math.PI*2);ctx.fill();ctx.fillStyle="#27384a";ctx.beginPath();ctx.arc(h.x,h.y-47,12,Math.PI,Math.PI*2);ctx.fill();rect(h.x-11,h.y-29,22,30,i===0?"#f4c542":"#f28b45");rect(h.x-10,h.y+1,8,17,"#243c5a");rect(h.x+2,h.y+1,8,17,"#243c5a");rect(h.x-19,h.y-22,9,5,"#f2c6a0");rect(h.x+10,h.y-22,9,5,"#f2c6a0");ctx.restore();return;}
ctx.save();
ctx.globalAlpha=.28;ctx.fillStyle="#ffdf70";ctx.beginPath();ctx.arc(h.x,h.y-12,37,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
ctx.strokeStyle="#ffe082";ctx.lineWidth=4;ctx.beginPath();ctx.arc(h.x,h.y-12,29,0,Math.PI*2);ctx.stroke();
ctx.fillStyle="#fff";ctx.beginPath();ctx.roundRect(h.x-48,h.y-91,96,27,8);ctx.fill();ctx.fillStyle="#9b2424";ctx.font="bold 16px sans-serif";ctx.textAlign="center";ctx.fillText("VONJEOY!",h.x,h.y-72);
ctx.fillStyle="#f2c6a0";ctx.beginPath();ctx.arc(h.x,h.y-42,15,0,Math.PI*2);ctx.fill();
ctx.fillStyle="#27384a";ctx.beginPath();ctx.arc(h.x,h.y-47,15,Math.PI,Math.PI*2);ctx.fill();
rect(h.x-13,h.y-27,26,34,i===0?"#f4c542":"#f28b45");
rect(h.x-12,h.y+7,9,18,"#243c5a");rect(h.x+3,h.y+7,9,18,"#243c5a");
rect(h.x-25,h.y-22,12,5,"#f2c6a0");rect(h.x+13,h.y-22,12,5,"#f2c6a0");
ctx.strokeStyle="#e8d5c4";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(h.x-13,h.y-18);ctx.lineTo(h.x+13,h.y-18);ctx.stroke();
ctx.restore();
});
enemy.forEach(e=>{if(e.hp<=0){ctx.save();ctx.translate(e.x,e.y-5);ctx.rotate(-Math.PI/2);ctx.fillStyle="#f0c4a2";ctx.beginPath();ctx.arc(0,-29,11,0,Math.PI*2);ctx.fill();rect(-12,-18,24,30,"#b33b35");rect(-13,10,10,14,"#202b39");rect(3,10,10,14,"#202b39");rect(-18,-12,36,5,"#202b39");ctx.restore();return;}ctx.save();ctx.translate(e.x,e.y);ctx.scale(1,e.crouching?0.62:1);ctx.translate(-e.x,-e.y);ctx.fillStyle="#f0c4a2";ctx.beginPath();ctx.arc(e.x,e.y-29,11,0,Math.PI*2);ctx.fill();rect(e.x-12,e.y-18,24,30,"#b33b35");rect(e.x-18,e.y-12,36,5,"#202b39");drawKickLeg(e.x,e.y,Math.sign(player.x-e.x)||1,e.kickAnim,"#202b39");drawSwordArm(e.x,e.y,Math.sign(player.x-e.x)||1,e.attackAnim,"#f0c4a2");ctx.restore()});
if(player.hp<=0){ctx.save();ctx.translate(player.x,player.y-5);ctx.rotate(-Math.PI/2);ctx.fillStyle="#f0c9a5";ctx.beginPath();ctx.arc(0,-31,12,0,Math.PI*2);ctx.fill();rect(-13,-19,26,32,"#20a4a0");rect(-14,12,11,18,"#e8edf2");rect(3,12,11,18,"#e8edf2");rect(7,-12,23,7,"#e8edf2");ctx.restore();}else{ctx.save();ctx.translate(player.x,player.y);ctx.scale(1,player.crouching?0.62:1);ctx.translate(-player.x,-player.y);ctx.fillStyle="#f0c9a5";ctx.beginPath();ctx.arc(player.x,player.y-31,12,0,Math.PI*2);ctx.fill();rect(player.x-13,player.y-19,26,32,"#20a4a0");rect(player.x+player.face*7,player.y-12,player.face*23,7,"#e8edf2");if(swordDrawn)drawSwordArm(player.x,player.y,player.face,player.attackAnim,"#f0c9a5");else{ctx.save();ctx.strokeStyle="#f0c9a5";ctx.lineWidth=7;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(player.x+player.face*8,player.y-12);ctx.lineTo(player.x+player.face*19,player.y-3);ctx.stroke();ctx.restore();}drawKickLeg(player.x,player.y,player.face,player.kickAnim,"#e8edf2");ctx.restore();}
rect(815,335,65,15,"#27ae60");ctx.fillStyle="#fff";ctx.font="bold 13px sans-serif";ctx.fillText("FARITRA AZO ANTOKA",785,325);
}
function finish(){mission++;setupMission();status("🎉 Vita ny mission teo! Tonga amin’ny MISSION "+mission+" ianao — niova ny toerana! Tohizo ny famonjena.");}
function update(t){if(!running)return;const dt=Math.min((t-last)/16.67,2);last=t;let dir=(keys.has("ArrowRight")||keys.has("d")?1:0)-(keys.has("ArrowLeft")||keys.has("a")?1:0);player.x=Math.max(18,Math.min(W-25,player.x+dir*3.1*dt));if(dir)player.face=dir;if((keys.has(" ")||keys.has("ArrowUp")||keys.has("w"))&&player.y>=350)player.vy=-10;
player.vy+=.48*dt;player.y=Math.min(350,player.y+player.vy*dt);if(player.y>=350)player.vy=0;
enemy.forEach(e=>{if(e.hp<=0)return;if(e.attackAnim>0)e.attackAnim=Math.max(0,e.attackAnim-dt);if(e.kickAnim>0)e.kickAnim=Math.max(0,e.kickAnim-dt);if(e.attackCooldown>0)e.attackCooldown-=dt;if(e.jumpTimer>0)e.jumpTimer-=dt;if(e.crouchTimer>0){e.crouchTimer-=dt;e.crouching=true}else{e.crouching=false;if(e.crouchCooldown>0)e.crouchCooldown-=dt;if(e.crouchCooldown<=0){e.crouching=true;e.crouchTimer=30;e.crouchCooldown=125}}const dx=player.x-e.x;const distance=Math.abs(dx);const playerAttacking=player.attackAnim>0||player.kickAnim>0;if(e.dodgeCooldown>0)e.dodgeCooldown-=dt;if(e.retreatCooldown>0)e.retreatCooldown-=dt;if(e.retreatTimer>0)e.retreatTimer=Math.max(0,e.retreatTimer-dt);if(playerAttacking&&distance<135&&e.dodgeCooldown<=0){e.crouching=true;e.crouchTimer=26;e.dodgeCooldown=52;e.retreatTimer=0;}if(!playerAttacking&&distance<125&&e.attackCooldown>10&&e.retreatCooldown<=0){e.retreatTimer=24;e.retreatCooldown=68;}if(e.jumpTimer<=0&&distance<150&&player.kickAnim>0&&e.y>=324){e.vy=-8.5;e.jumpTimer=100;}if(e.retreatTimer>0){e.x=Math.max(18,Math.min(W-25,e.x-Math.sign(dx)*3.2*dt));}else if(distance>43){e.x+=Math.sign(dx)*Math.min(distance-43,1.35*dt)}else if(e.attackCooldown<=0){e.attackCooldown=52;if(player.crouching){e.kickAnim=11;e.attackAnim=0;player.hp=Math.max(0,player.hp-7);}else{e.attackAnim=7;e.kickAnim=0;player.hp=Math.max(0,player.hp-7);}if(player.y<350&&e.attackAnim===0)player.hp=Math.min(100,player.hp+0);$("rescueHealth").textContent=Math.round(player.hp)+"%";}e.vy+=.48*dt;e.y=Math.min(324,e.y+e.vy*dt);if(e.y>=324)e.vy=0;});
hostages.forEach((h,i)=>{if(h.saved){const behind=player.face>=0?-1:1;const target=player.x+behind*(42+i*27);const dx=target-h.x;h.x+=Math.sign(dx)*Math.min(Math.abs(dx),4.2*dt);h.y+=Math.sign(player.y-h.y)*Math.min(Math.abs(player.y-h.y),3.5*dt);return;}if(Math.abs(h.x-player.x)<28){h.saved=true;rescued++;$("rescueCount").textContent=rescued+" / 2";status("Voavonjy! Manaraka anao ao aorianao ilay olona. Ento any amin'ny faritra maitso izy.")}});
if(player.y<350&&player.crouching){player.crouching=false;$("rescueCrouchToggle").textContent="🧎";}if(player.attackAnim>0)player.attackAnim=Math.max(0,player.attackAnim-dt);if(player.kickAnim>0)player.kickAnim=Math.max(0,player.kickAnim-dt);if(swordDrawn&&(keys.has("j")||keys.has("J"))&&player.attackAnim<=0){player.attackAnim=10;const e=enemy.find(e=>e.hp>0&&Math.abs(e.x-player.x)<68&&Math.sign(e.x-player.x)===player.face&&!e.crouching);if(e){e.hp-=1;if(e.hp<=0)e.hp=0;}keys.delete("j");keys.delete("J")}if((keys.has("k")||keys.has("K"))&&player.kickAnim<=0){player.kickAnim=11;const e=enemy.find(e=>e.hp>0&&Math.abs(e.x-player.x)<72&&Math.sign(e.x-player.x)===player.face&&e.y>=324);if(e){e.hp-=1;if(e.hp<=0)e.hp=0;}keys.delete("k");keys.delete("K")}
if(player.hp<=0){running=false;status("Resy ianao. Tsindrio AVERENO hanandrana indray.");$("rescueStartBtn").textContent="▶ AVERENO"}
if(rescued===2&&player.x>790)finish();draw();if(running)raf=requestAnimationFrame(update)}
function start(){reset();$("rescueResult").classList.add("hidden");running=true;last=performance.now();status("Mandehana →, tsindrio J hiady, ary vonjeo ireo olona!");$("rescueStartBtn").textContent="MAMPIATO";raf=requestAnimationFrame(update)}
$("rescueStartBtn").addEventListener("click",()=>{if(running){running=false;cancelAnimationFrame(raf);status("Niato ny lalao.");$("rescueStartBtn").textContent="▶ TOHIZO"}else if($("rescueStartBtn").textContent.includes("TOHIZO")){running=true;last=performance.now();raf=requestAnimationFrame(update);status("Tohizo ny mission!")}else start()});
$("rescueModeSolo").addEventListener("click",()=>{mode="solo";$("rescueModeSolo").classList.add("active");$("rescueModeTeam").classList.remove("active");$("rescueRoom").classList.add("hidden");status("MODE SOLO — vonjeo ireo olona.")});
$("rescueModeTeam").addEventListener("click",()=>{mode="team";$("rescueModeTeam").classList.add("active");$("rescueModeSolo").classList.remove("active");$("rescueRoom").classList.remove("hidden");status("MODE ÉQUIPE — ampidiro ny kaody efitra iray iombonana.")});
$("rescueCreateRoom").addEventListener("click",async()=>{roomCode=Math.random().toString(36).slice(2,7).toUpperCase();$("rescueRoomCode").textContent=roomCode;status("Efitra noforonina. Zarao amin'ny namana ny kaody: "+roomCode);await connectRoom(roomCode)});
$("rescueJoinRoom").addEventListener("click",async()=>{const code=$("rescueJoinCode").value.trim().toUpperCase();if(!/^[A-Z0-9]{5}$/.test(code)){status("Ampidiro ny kaody 5 litera/isa.");return}roomCode=code;await connectRoom(code)});
async function connectRoom(code){try{const db=window.roscaRescueDb;if(!db)throw new Error("Tsy mbola vonona ny fifandraisana.");if(roomChannel)await db.removeChannel(roomChannel);roomChannel=db.channel("rosca-hero-"+code,{config:{presence:{key:Math.random().toString(36).slice(2)}}});roomChannel.on("presence",{event:"sync"},()=>{const n=Object.keys(roomChannel.presenceState()).length;$("rescuePlayers").textContent=n+" mpilalao"}).subscribe(async s=>{if(s==="SUBSCRIBED")await roomChannel.track({joined_at:new Date().toISOString()})});status("Efitra "+code+" — miandry namana. Rehefa tafiditra izy ireo dia afaka manomboka.");}catch(e){status("Tsy tafiditra amin'ny efitra: "+(e.message||e))}}
$("rescueCloseBtn").addEventListener("click",()=>{running=false;cancelAnimationFrame(raf);if(roomChannel&&window.roscaRescueDb)window.roscaRescueDb.removeChannel(roomChannel);roomChannel=null;if(window.closeMemberPage)window.closeMemberPage();else $("rescuePanel").classList.add("hidden")});
document.addEventListener("keydown",e=>{if(["ArrowLeft","ArrowRight","ArrowUp"," "].includes(e.key))e.preventDefault();keys.add(e.key)});document.addEventListener("keyup",e=>keys.delete(e.key));
document.querySelectorAll("[data-rescue-key]").forEach(b=>{const k=b.dataset.rescueKey;const down=e=>{e.preventDefault();keys.add(k)},up=e=>{e.preventDefault();keys.delete(k)};b.addEventListener("pointerdown",down);["pointerup","pointerleave","pointercancel"].forEach(n=>b.addEventListener(n,up))});
reset();
const crouchToggle=$("rescueCrouchToggle");if(crouchToggle){crouchToggle.addEventListener("click",()=>{if(player.y<350){status("Tsy afaka mihondrika rehefa mitsambikina.");return;}player.crouching=!player.crouching;crouchToggle.textContent=player.crouching?"🧍":"🧎";crouchToggle.setAttribute("aria-label",player.crouching?"Mitsangana":"Mihondrika");status(player.crouching?"Mihondrika ianao: tsy voan'ny sabatra, fa voan'ny daka.":"Mitsangana ianao.");draw()});crouchToggle.textContent="🧎";}
const swordToggle=$("rescueSwordToggle");if(swordToggle){swordToggle.addEventListener("click",()=>{swordDrawn=!swordDrawn;swordToggle.textContent=swordDrawn?"⚔️":"🗡️";swordToggle.setAttribute("aria-label",swordDrawn?"Sabatra mivoaka":"Sabatra voapirina");status(swordDrawn?"Navoaka ny sabatra. Afaka miady amin'ny J ianao.":"Nampidirina anaty tranony ny sabatra.");draw()});swordToggle.textContent="⚔️";}
})();