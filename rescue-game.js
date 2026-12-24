(()=>{"use strict";
const $=id=>document.getElementById(id);
const canvas=$("rescueCanvas"),ctx=canvas?.getContext("2d");
if(!canvas||!ctx)return;
const W=900,H=420,keys=new Set();
let mode="solo",running=false,raf=0,last=0,player={x:65,y:310,vx:0,vy:0,hp:100,face:1,attackAnim:0},enemy=[],hostages=[],rescued=0,roomChannel=null,roomCode="";
const status=t=>{$("rescueStatus").textContent=t};
function reset(){player={x:65,y:310,vx:0,vy:0,hp:100,face:1,attackAnim:0};enemy=[{x:360,y:324,hp:2,attackAnim:0,attackCooldown:20},{x:610,y:324,hp:2,attackAnim:0,attackCooldown:45},{x:760,y:324,hp:2,attackAnim:0,attackCooldown:70}];hostages=[{x:470,y:324,saved:false},{x:690,y:324,saved:false}];rescued=0;$("rescueCount").textContent="0 / 2";$("rescueHealth").textContent="100%";draw()}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function drawSwordArm(x,y,face,anim,color){const swing=anim>0?(-1.05+(1-anim/10)*2.0):-.25;ctx.save();ctx.translate(x+face*8,y-12);ctx.scale(face,1);ctx.rotate(swing);ctx.strokeStyle=color;ctx.lineWidth=6;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(15,8);ctx.stroke();ctx.strokeStyle="#cbd5e1";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(15,8);ctx.lineTo(42,8);ctx.stroke();ctx.strokeStyle="#f5d06f";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(14,2);ctx.lineTo(14,14);ctx.stroke();ctx.restore()}
function draw(){ctx.clearRect(0,0,W,H);let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,"#142b49");g.addColorStop(1,"#263c3d");ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
for(let i=0;i<7;i++){rect(i*150+25,120,90,200,"#34495e");rect(i*150+45,145,14,22,"#f4c66a");rect(i*150+75,145,14,22,"#f4c66a")}
rect(0,350,W,70,"#263238");for(let i=0;i<18;i++)rect(i*55,350,28,5,"#e0b85a");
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
enemy.forEach(e=>{if(e.hp<=0){ctx.save();ctx.translate(e.x,e.y-5);ctx.rotate(-Math.PI/2);ctx.fillStyle="#f0c4a2";ctx.beginPath();ctx.arc(0,-29,11,0,Math.PI*2);ctx.fill();rect(-12,-18,24,30,"#b33b35");rect(-13,10,10,14,"#202b39");rect(3,10,10,14,"#202b39");rect(-18,-12,36,5,"#202b39");ctx.restore();return;}ctx.fillStyle="#f0c4a2";ctx.beginPath();ctx.arc(e.x,e.y-29,11,0,Math.PI*2);ctx.fill();rect(e.x-12,e.y-18,24,30,"#b33b35");rect(e.x-13,e.y+10,10,14,"#202b39");rect(e.x+3,e.y+10,10,14,"#202b39");rect(e.x-18,e.y-12,36,5,"#202b39");drawSwordArm(e.x,e.y,Math.sign(player.x-e.x)||1,e.attackAnim,"#f0c4a2")});
if(player.hp<=0){ctx.save();ctx.translate(player.x,player.y-5);ctx.rotate(-Math.PI/2);ctx.fillStyle="#f0c9a5";ctx.beginPath();ctx.arc(0,-31,12,0,Math.PI*2);ctx.fill();rect(-13,-19,26,32,"#20a4a0");rect(-14,12,11,18,"#e8edf2");rect(3,12,11,18,"#e8edf2");rect(7,-12,23,7,"#e8edf2");ctx.restore();}else{ctx.fillStyle="#f0c9a5";ctx.beginPath();ctx.arc(player.x,player.y-31,12,0,Math.PI*2);ctx.fill();rect(player.x-13,player.y-19,26,32,"#20a4a0");rect(player.x-14,player.y+12,11,18,"#e8edf2");rect(player.x+3,player.y+12,11,18,"#e8edf2");rect(player.x+player.face*7,player.y-12,player.face*23,7,"#e8edf2");drawSwordArm(player.x,player.y,player.face,player.attackAnim,"#f0c9a5");}
rect(815,335,65,15,"#27ae60");ctx.fillStyle="#fff";ctx.font="bold 13px sans-serif";ctx.fillText("FARITRA AZO ANTOKA",785,325);
}
function finish(){running=false;cancelAnimationFrame(raf);status("Vita ny mission! Voavonjy avokoa ny olona. 🎉");$("rescueStartBtn").textContent="▶ AVERENO";$("rescueResult").classList.remove("hidden")}
function update(t){if(!running)return;const dt=Math.min((t-last)/16.67,2);last=t;let dir=(keys.has("ArrowRight")||keys.has("d")?1:0)-(keys.has("ArrowLeft")||keys.has("a")?1:0);player.x=Math.max(18,Math.min(W-25,player.x+dir*3.1*dt));if(dir)player.face=dir;if((keys.has(" ")||keys.has("ArrowUp")||keys.has("w"))&&player.y>=350)player.vy=-10;
player.vy+=.48*dt;player.y=Math.min(350,player.y+player.vy*dt);if(player.y>=350)player.vy=0;
enemy.forEach(e=>{if(e.hp<=0)return;if(e.attackAnim>0)e.attackAnim=Math.max(0,e.attackAnim-dt);if(e.attackCooldown>0)e.attackCooldown-=dt;const dx=player.x-e.x;const distance=Math.abs(dx);if(distance>43){e.x+=Math.sign(dx)*Math.min(distance-43,1.35*dt)}else if(e.attackCooldown<=0){e.attackAnim=10;e.attackCooldown=48;player.hp=Math.max(0,player.hp-7);$("rescueHealth").textContent=Math.round(player.hp)+"%";}});
hostages.forEach((h,i)=>{if(h.saved){const behind=player.face>=0?-1:1;const target=player.x+behind*(42+i*27);const dx=target-h.x;h.x+=Math.sign(dx)*Math.min(Math.abs(dx),4.2*dt);h.y+=Math.sign(player.y-h.y)*Math.min(Math.abs(player.y-h.y),3.5*dt);return;}if(Math.abs(h.x-player.x)<28){h.saved=true;rescued++;$("rescueCount").textContent=rescued+" / 2";status("Voavonjy! Manaraka anao ao aorianao ilay olona. Ento any amin'ny faritra maitso izy.")}});
if(player.attackAnim>0)player.attackAnim=Math.max(0,player.attackAnim-dt);if((keys.has("j")||keys.has("J"))&&player.attackAnim<=0){player.attackAnim=10;const e=enemy.find(e=>e.hp>0&&Math.abs(e.x-player.x)<68&&Math.sign(e.x-player.x)===player.face);if(e){e.hp=0;keys.delete("j");keys.delete("J")}}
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
})();