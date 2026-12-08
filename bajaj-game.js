(()=>{"use strict";const $=id=>document.getElementById(id),panel=$("bajajTerrainPanel"),c=$("bajajGameCanvas");if(!panel||!c)return;const x=c.getContext("2d");const R={north:{name:"Mampikony → Port-Bergé",km:79,stops:[["Mampikony",0],["Croix Masera",1],["Kofmade",2],["Terrain",3],["Tatal",3],["Commissariat",5],["Lycée",7],["Tsaralande",9],["Piscine",10],["Armand",10],["Mangany Glow",11],["Croix Ampapamena",12],["Tsinjofary",14],["Antsohihely",16],["Croix Tsimijaly",17],["Ambohitoaka",19],["Croix Pasimatera",20],["Tsangambato",21],["Ambodisatrana",23],["Akatoto",24],["Tanetilava",25],["Tararivotra",26],["Croix Bazy",27],["Ankiririka",35],["Antsarahasina",60],["Ampobitika",65],["Port-Bergé",79]]},south:{name:"Mampikony → Ambondromamy",km:85,stops:[["Mampikony",0],["Deuxkilometra",2],["Ambatofotsy",4],["Andranomena",5],["Andranomavokely",10],["Ambomahavelona",11],["Croix Andraijoro",13],["Bekoratsaka",20],["Croix Ampomanangy",20.5],["Avotrala Clinic",24],["Mandrosoaribo",27],["Tanandava",32],["Miarinarivo",37],["Croix Malaikialina",45],["Croix Tany Mora",48],["Maromaniry",50],["Antratramanera",52],["Fin Région Sofia",52],["Morarano",57],["Manerinerina",61],["Ambondromamy",85]]}};let route="north",view="rear",run=false,dist=0,spd=0,steer=0,steerSmooth=0,lane=0,lean=0,wheelSpin=0,brake=false,reverse=false,door=false,money=0,pax=0,people=[],bus=0,last=0,raf=0;
function resize(){let r=c.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);c.width=Math.max(1,r.width*d);c.height=Math.max(1,r.height*d);x.setTransform(d,0,0,d,0,0);draw()}function msg(t){$("bajajGameMessage").textContent=t}function hud(){let r=R[route],n=r.stops.find(s=>s[1]>=dist);$("bajajDistance").textContent=dist.toFixed(1)+" / "+r.km+" km";$("bajajSpeed").textContent=Math.round(Math.abs(spd)*85)+" km/h";$("bajajCash").textContent=Math.round(money).toLocaleString("fr-FR")+" Ar";$("bajajPassengers").textContent=pax+" mpandeha";$("bajajGameRouteInfo").textContent=n?n[0]+" · "+n[1]+" km":"Tonga any amin'ny farany!"}
function bajaj(px,py,s,angle=0,mode="rear"){
 x.save();x.translate(px,py);x.rotate(angle);x.shadowColor="#142b3b66";x.shadowBlur=9;x.shadowOffsetY=5;
 const blue=x.createLinearGradient(-s*.48,0,s*.48,0);blue.addColorStop(0,"#07558c");blue.addColorStop(.28,"#168bd0");blue.addColorStop(.7,"#0875bb");blue.addColorStop(1,"#03466f");
 const black="#17232d",rubber="#101820",silver="#aebbc2";
 function wheel(wx,wy,rx,ry,showRim=true){x.save();x.shadowBlur=0;x.fillStyle=rubber;x.beginPath();x.ellipse(wx,wy,rx,ry,0,0,Math.PI*2);x.fill();if(showRim){x.strokeStyle="#65727a";x.lineWidth=Math.max(1,s*.018);x.stroke();x.fillStyle="#c5d0d4";x.beginPath();x.ellipse(wx,wy,rx*.48,ry*.53,0,0,Math.PI*2);x.fill();x.fillStyle="#59666e";x.beginPath();x.arc(wx,wy,Math.max(1,s*.035),0,Math.PI*2);x.fill();x.strokeStyle="#e0e6e8";x.lineWidth=Math.max(1,s*.012);for(let k=0;k<6;k++){let q=k*Math.PI/3+wheelSpin;x.beginPath();x.moveTo(wx,wy);x.lineTo(wx+Math.cos(q)*rx*.37,wy+Math.sin(q)*ry*.4);x.stroke()}}x.restore()}
 x.shadowBlur=0;
 if(mode==="side"){
   wheel(-s*.31,s*.19,s*.105,s*.16);wheel(s*.34,s*.19,s*.105,s*.16);
   x.fillStyle=blue;x.beginPath();x.moveTo(-s*.48,s*.12);x.quadraticCurveTo(-s*.49,-s*.12,-s*.35,-s*.2);x.lineTo(-s*.27,-s*.43);x.quadraticCurveTo(-s*.2,-s*.5,-s*.08,-s*.49);x.lineTo(s*.35,-s*.44);x.quadraticCurveTo(s*.49,-s*.4,s*.48,-s*.15);x.lineTo(s*.48,s*.12);x.quadraticCurveTo(s*.18,s*.27,-s*.38,s*.24);x.closePath();x.fill();
   x.fillStyle=black;x.beginPath();x.moveTo(-s*.27,-s*.42);x.quadraticCurveTo(-s*.22,-s*.58,-s*.02,-s*.58);x.lineTo(s*.34,-s*.55);x.quadraticCurveTo(s*.49,-s*.5,s*.49,-s*.36);x.lineTo(s*.43,-s*.25);x.lineTo(-s*.2,-s*.25);x.closePath();x.fill();
   x.fillStyle="#9ed8ee";x.beginPath();x.moveTo(-s*.19,-s*.4);x.lineTo(-s*.12,-s*.52);x.lineTo(s*.06,-s*.51);x.lineTo(s*.06,-s*.28);x.lineTo(-s*.2,-s*.28);x.closePath();x.fill();
   x.fillStyle="#081f32";x.fillRect(s*.08,-s*.25,s*.04,s*.37);x.fillStyle="#126fa9";x.fillRect(s*.12,-s*.24,s*.27,s*.36);
   x.strokeStyle="#65b9e6";x.lineWidth=s*.018;x.beginPath();x.moveTo(-s*.02,-s*.24);x.lineTo(-s*.02,s*.13);x.stroke();
   x.fillStyle="#202a32";x.fillRect(-s*.47,-s*.13,s*.12,s*.1);x.fillStyle="#f4d78b";x.fillRect(-s*.4,-s*.3,s*.11,s*.035);
 }else if(mode==="front"){
   // Solon’ny pneu: zanatsoratra I lehibe, mainty, eo ambanin’ny Bajaj.
   x.save();x.shadowBlur=0;x.font=`900 ${s*.34}px Arial, sans-serif`;x.textAlign="center";x.textBaseline="middle";x.lineWidth=Math.max(1,s*.035);x.strokeStyle="#080e14";x.fillStyle="#101820";x.strokeText("I",0,s*.405);x.fillText("I",0,s*.405);x.restore();
   x.fillStyle=black;x.beginPath();x.moveTo(-s*.46,s*.2);x.lineTo(-s*.4,-s*.26);x.quadraticCurveTo(-s*.36,-s*.48,-s*.2,-s*.53);x.lineTo(s*.2,-s*.53);x.quadraticCurveTo(s*.36,-s*.48,s*.4,-s*.26);x.lineTo(s*.46,s*.2);x.quadraticCurveTo(0,s*.34,-s*.46,s*.2);x.fill();
   // Bâche noire supérieure et toit
   const canopy=x.createLinearGradient(0,-s*.6,0,-s*.22);canopy.addColorStop(0,"#101820");canopy.addColorStop(.55,"#26323b");canopy.addColorStop(1,"#080e14");x.fillStyle=canopy;
   x.beginPath();x.moveTo(-s*.38,-s*.27);x.lineTo(-s*.34,-s*.52);x.quadraticCurveTo(-s*.28,-s*.61,0,-s*.62);x.quadraticCurveTo(s*.28,-s*.61,s*.34,-s*.52);x.lineTo(s*.38,-s*.27);x.closePath();x.fill();
   x.strokeStyle="#596773";x.lineWidth=s*.018;x.stroke();
   // Pare-brise et intérieur de cabine
   x.fillStyle="#152b3b";x.beginPath();x.moveTo(-s*.29,-s*.28);x.lineTo(-s*.25,-s*.47);x.quadraticCurveTo(0,-s*.53,s*.25,-s*.47);x.lineTo(s*.29,-s*.28);x.closePath();x.fill();
   const glass=x.createLinearGradient(0,-s*.5,0,-s*.28);glass.addColorStop(0,"#b8e4f1");glass.addColorStop(1,"#477d98");x.fillStyle=glass;x.beginPath();x.moveTo(-s*.25,-s*.29);x.lineTo(-s*.22,-s*.45);x.quadraticCurveTo(0,-s*.5,s*.22,-s*.45);x.lineTo(s*.25,-s*.29);x.closePath();x.fill();x.strokeStyle="#101a22";x.lineWidth=s*.02;x.stroke();
   // Montants et silhouette intérieure
   x.strokeStyle="#111a21";x.lineWidth=s*.025;x.beginPath();x.moveTo(-s*.3,-s*.3);x.lineTo(-s*.31,-s*.51);x.moveTo(s*.3,-s*.3);x.lineTo(s*.31,-s*.51);x.stroke();
   x.fillStyle="#192630";x.beginPath();x.ellipse(-s*.105,-s*.19,s*.075,s*.11,0,0,Math.PI*2);x.ellipse(s*.105,-s*.19,s*.075,s*.11,0,0,Math.PI*2);x.fill();
   // Face bleue, calandre, phares et clignotants
   x.fillStyle=blue;x.beginPath();x.moveTo(-s*.4,-s*.23);x.lineTo(s*.4,-s*.23);x.lineTo(s*.43,s*.17);x.quadraticCurveTo(0,s*.31,-s*.43,s*.17);x.closePath();x.fill();
   x.fillStyle=black;x.beginPath();x.moveTo(-s*.27,-s*.12);x.lineTo(s*.27,-s*.12);x.lineTo(s*.22,s*.11);x.lineTo(-s*.22,s*.11);x.closePath();x.fill();
   x.strokeStyle="#34424b";x.lineWidth=s*.015;for(let k=0;k<3;k++){x.beginPath();x.moveTo(-s*.15,s*(.005+k*.035));x.lineTo(s*.15,s*(.005+k*.035));x.stroke()}
   for(const side of [-1,1]){x.fillStyle="#f6f2dc";x.beginPath();x.arc(side*s*.3,s*.045,s*.06,0,Math.PI*2);x.fill();x.fillStyle="#e8a13d";x.fillRect(side*s*.34,-s*.19,s*.065,s*.04)}
   x.fillStyle="#f2c52e";x.fillRect(-s*.14,s*.2,s*.28,s*.06);
}else if(mode==="top"){
   // Vue de haut: tsy aseho ny kodiarana, mba hijanona madio ny silhouette.
   x.fillStyle=black;x.beginPath();x.roundRect(-s*.34,-s*.48,s*.68,s*.9,s*.17);x.fill();
   x.fillStyle=blue;x.beginPath();x.roundRect(-s*.3,-s*.43,s*.6,s*.79,s*.15);x.fill();
   x.fillStyle="#172d3b";x.fillRect(-s*.22,-s*.36,s*.44,s*.3);x.fillStyle="#9bd9ed";x.fillRect(-s*.19,-s*.34,s*.38,s*.17);
   x.fillStyle="#071e30";x.fillRect(-s*.27,s*.04,s*.54,s*.2);x.fillStyle="#1d8aca";x.fillRect(-s*.25,s*.07,s*.5,s*.14);
 }else{
   // Vue arrière: solon’ny pneu koa ny litera I roa, somary matevina kokoa.
   x.save();x.shadowBlur=0;x.font=`900 ${s*.30}px Arial, sans-serif`;x.textAlign="center";x.textBaseline="middle";x.lineWidth=Math.max(1,s*.035);x.strokeStyle="#080e14";x.fillStyle="#101820";for(const side of [-1,1]){x.strokeText("I",side*s*.31,s*.33);x.fillText("I",side*s*.31,s*.33)}x.restore();
   x.fillStyle=black;x.beginPath();x.moveTo(-s*.42,s*.24);x.lineTo(-s*.39,-s*.34);x.quadraticCurveTo(-s*.36,-s*.58,-s*.2,-s*.6);x.lineTo(s*.2,-s*.6);x.quadraticCurveTo(s*.36,-s*.58,s*.39,-s*.34);x.lineTo(s*.42,s*.24);x.quadraticCurveTo(0,s*.34,-s*.42,s*.24);x.fill();
   const canopy=x.createLinearGradient(0,-s*.62,0,-s*.08);canopy.addColorStop(0,"#101820");canopy.addColorStop(.5,"#29343c");canopy.addColorStop(1,"#080e14");x.fillStyle=canopy;
   x.beginPath();x.moveTo(-s*.39,-s*.34);x.quadraticCurveTo(-s*.35,-s*.59,0,-s*.61);x.quadraticCurveTo(s*.35,-s*.59,s*.39,-s*.34);x.lineTo(s*.36,-s*.05);x.lineTo(-s*.36,-s*.05);x.closePath();x.fill();x.strokeStyle="#52616a";x.lineWidth=s*.018;x.stroke();
   // Petite vitre arrière sombre
   x.fillStyle="#9fc5d2";x.beginPath();x.roundRect(-s*.19,-s*.49,s*.38,s*.16,s*.055);x.fill();x.strokeStyle="#17232d";x.lineWidth=s*.025;x.stroke();
   // Hayon bleu arrière
   x.fillStyle=blue;x.beginPath();x.roundRect(-s*.36,-s*.02,s*.72,s*.29,s*.045);x.fill();x.strokeStyle="#075184";x.lineWidth=s*.018;x.stroke();
   x.strokeStyle="#58a9d4";x.lineWidth=s*.018;for(let k=0;k<3;k++){x.beginPath();x.moveTo(-s*.24,-s*.0+s*k*.075);x.lineTo(s*.24,-s*.0+s*k*.075);x.stroke()}
   for(const side of [-1,1]){x.fillStyle="#bd3425";x.fillRect(side*s*.34,-s*.01,s*.055,s*.18);x.fillStyle="#f0d5a2";x.fillRect(side*s*.345,s*.075,s*.045,s*.04);x.fillStyle="#a72d22";x.fillRect(side*s*.34,s*.12,s*.055,s*.05)}
   x.fillStyle="#202a32";x.fillRect(-s*.39,s*.26,s*.78,s*.045);

 }
 x.restore()
}
function draw(){
 let w=c.clientWidth||320,h=c.clientHeight||280;x.clearRect(0,0,w,h);
 const sky=x.createLinearGradient(0,0,0,h*.55);sky.addColorStop(0,"#75c7ed");sky.addColorStop(1,"#d8edca");x.fillStyle=sky;x.fillRect(0,0,w,h*.55);
 x.fillStyle="#79b66b";x.fillRect(0,h*.42,w,h*.58);
 for(let i=0;i<20;i++){let xx=(i*89+Math.sin(i*7+dist)*20)%w,yy=h*.3+(i%5)*h*.04;x.fillStyle=i%2?"#2c7542":"#438a4d";x.beginPath();x.arc(xx,yy,8+i%3*3,0,7);x.fill();x.fillStyle="#765438";x.fillRect(xx-2,yy+5,4,11)}
 if(view==="side"){
   x.fillStyle="#a89d87";x.beginPath();x.moveTo(0,h*.37);x.lineTo(w,h*.37);x.lineTo(w,h);x.lineTo(0,h);x.fill();
   x.fillStyle="#d9d1b9";x.fillRect(0,h*.43,w,h*.5);x.strokeStyle="#fff0c6";x.lineWidth=3;x.setLineDash([18,14]);x.beginPath();x.moveTo(0,h*.72);x.lineTo(w,h*.72);x.stroke();x.setLineDash([]);
   bajaj(w*.5+lane*w*.12,h*.67,Math.min(w*.55,h*.85),lean*.045,"side");
 }else if(view==="front"){
   // Vue avant: ny tontolo sy ny lalana no mikoriana mankany amin'ny Bajaj.
   x.fillStyle="#78b56e";x.fillRect(0,0,w,h);
   x.fillStyle="#8ac7e4";x.fillRect(0,0,w,h*.30);
   const travel=dist*2500; // ny hafainganam-pandeha no mamaritra ny fivezivezen'ny tontolo
   // Hazo eny amoron-dalana: mipoitra lavitra, manatona, dia mandalo any ambany.
   for(let i=0;i<22;i++){
     const side=i%2===0?-1:1, laneIndex=Math.floor(i/2);
     const cycle=laneIndex*83;
     const depth=((cycle+travel)%913)/913;
     const yy=h*(.22+depth*.77);
     const spread=.06+depth*.48;
     const xx=w*(.5+side*spread);
     const size=5+depth*24;
     x.fillStyle=laneIndex%2?"#286e40":"#438a4d";
     x.beginPath();x.arc(xx,yy-size*.35,size,0,Math.PI*2);x.fill();
     x.fillStyle="#765438";x.fillRect(xx-size*.12,yy-size*.2,size*.24,size*.8);
   }
   // Sisiny sy lalana: miitatra mankany amin'ny fiara rehefa mandroso.
   x.fillStyle="#625d55";x.beginPath();x.moveTo(w*.40,h*.38);x.lineTo(w*.60,h*.38);x.lineTo(w*1.04,h);x.lineTo(-w*.04,h);x.closePath();x.fill();
   x.fillStyle="#928a7d";x.beginPath();x.moveTo(w*.425,h*.40);x.lineTo(w*.575,h*.40);x.lineTo(w*.94,h);x.lineTo(w*.06,h);x.closePath();x.fill();
   // Tsipika afovoany mikisaka arakaraka ny hafainganam-pandeha.
   const dashShift=travel%54;
   x.strokeStyle="#f5e8c7";x.lineWidth=2;x.setLineDash([15,18]);x.lineDashOffset=-dashShift;x.beginPath();x.moveTo(w*.5,h*.44);x.lineTo(w*.5,h);x.stroke();x.setLineDash([]);x.lineDashOffset=0;
   // Bajaj mijanona eo amin'ny toerana fakantsary; ny tontolo no mihetsika.
   bajaj(w*.5-lane*w*.1,h*.64,Math.min(w*.40,h*.64),lean*.025,"front");
}else{
   x.fillStyle="#8b806d";x.beginPath();x.moveTo(w*.41,h*.42);x.lineTo(w*.59,h*.42);x.lineTo(w*.99,h);x.lineTo(w*.01,h);x.fill();
   x.fillStyle="#d9d1b9";x.beginPath();x.moveTo(w*.42,h*.42);x.lineTo(w*.58,h*.42);x.lineTo(w*.94,h);x.lineTo(w*.06,h);x.fill();
   const travel=dist*2500;for(let i=0;i<18;i++){const side=i%2===0?-1:1,idx=Math.floor(i/2),depth=((idx*91+travel)%1001)/1001,yy=h*(.24+depth*.74),spread=.09+depth*.48,xx=w*(.5+side*spread),sz=5+depth*22;x.fillStyle=idx%2?"#286e40":"#438a4d";x.beginPath();x.arc(xx,yy-sz*.35,sz,0,Math.PI*2);x.fill();x.fillStyle="#765438";x.fillRect(xx-sz*.12,yy-sz*.2,sz*.24,sz*.8)}x.strokeStyle="#fff2c5";x.lineWidth=2;x.setLineDash([12,13]);x.lineDashOffset=-(travel%50);x.beginPath();x.moveTo(w*.5,h*.42);x.lineTo(w*.5,h);x.stroke();x.setLineDash([]);x.lineDashOffset=0;
   if(view==="top")bajaj(w*.5+lane*w*.12,h*.72,Math.max(48,w*.24),-lean*.025,"top");
   else bajaj(w*.5+lane*w*.12,h*.82,Math.max(48,w*.22),-lean*.025,"rear");
 }
}
function start(){if(run)return;if(dist>=R[route].km)reset();if(!people.length)for(let i=0;i<14;i++)people.push({at:dist+.35+i*.5,side:Math.random()>.5?1:-1,taken:false});run=true;last=performance.now();msg("Mandeha! Sokafy ny porte eo akaikin'ny mpandeha.");if(!raf)raf=requestAnimationFrame(tick)}
function tick(t){if(!run){raf=0;return}const dt=Math.min(.05,Math.max(.001,(t-last)/1000));last=t;const target=brake?0:(reverse?-.30:.46);const rate=target===0?1.8:(Math.abs(target)>Math.abs(spd)?0.72:1.15);spd+=Math.sign(target-spd)*Math.min(Math.abs(target-spd),rate*dt);if(Math.abs(spd)<.012&&target===0)spd=0;steerSmooth+=(steer-steerSmooth)*Math.min(1,dt*5);lane=Math.max(-1,Math.min(1,lane+steerSmooth*dt*.65));lean=steerSmooth;wheelSpin+=spd*dt*22;dist=Math.max(0,Math.min(R[route].km,dist+spd*85*dt/3600));if(dist>=R[route].km&&spd>0){dist=R[route].km;spd=0;run=false;msg('Tonga any amin'ny farany!')}if(dist<=0&&spd<0){dist=0;spd=0;run=false;msg('Tonga amin'ny toerana niaingana.')}hud();draw();raf=run?requestAnimationFrame(tick):0}
function reset(){run=false;dist=0;spd=0;lane=0;lean=0;steerSmooth=0;money=0;pax=0;people=[];bus=0;hud();draw();msg("Vonona. Tsindrio DÉMARRE.")}function hold(id,fn){let b=$(id);b.addEventListener("pointerdown",e=>{e.preventDefault();b.classList.add("is-held");fn(true)});["pointerup","pointercancel","pointerleave"].forEach(ev=>b.addEventListener(ev,()=>{b.classList.remove("is-held");fn(false)}))}
hold("bajajLeftBtn",v=>{if(v)steer=-1;else if(steer===-1)steer=0});hold("bajajRightBtn",v=>{if(v)steer=1;else if(steer===1)steer=0});hold("bajajBrakeBtn",v=>brake=v);hold("bajajReverseBtn",v=>reverse=v);$("bajajDoorBtn").onclick=()=>{door=!door;$("bajajDoorBtn").textContent=door?"🚪 PORTE FERMÉE":"🚪 PORTE OUVERTE";msg(door?"Porte ouverte — mijanòna eo akaikin'ny mpandeha.":"Porte fermée.")};$("bajajStartBtn").onclick=start;$("bajajViewSelect").onchange=e=>{view=e.target.value;draw()};$("bajajGameRoute").onchange=e=>{route=e.target.value;reset()};$("bajajTerrainCard").onclick=()=>{panel.classList.remove("hidden");panel.scrollIntoView({behavior:"smooth"});resize()};$("closeBajajTerrainBtn").onclick=()=>{panel.classList.add("hidden");run=false};window.addEventListener("resize",resize);// Gyroscope steering disabled: steering is controlled only by the on-screen buttons.
hud();resize()})();