(function(){
  const north=[
    ["Mampikony","0 km","🏁","Parcage / départ"],
    ["Croix Masera","1 km","✝️","Croix"],
    ["Kofmade","2 km","🏘️","Toerana"],
    ["Terrain","3 km","🏟️","Terrain"],
    ["Tatal","3 km","🏘️","Toerana"],
    ["Commissariat","5 km","🚓","Toerana"],
    ["Lycée","7 km","🏫","Toerana"],
    ["Tsaralande","9 km","🏘️","Toerana"],
    ["Piscine","10 km","🏊","Toerana"],
    ["Armand","10 km","🏘️","Toerana"],
    ["Mangany Glow","11 km","🏘️","Toerana"],
    ["Croix Ampapamena","12 km","✝️","Croix"],
    ["Tsinjofary","14 km","🏘️","Toerana"],
    ["Antsohihely","16 km","🏘️","Toerana"],
    ["Croix Tsimijaly","17 km","✝️","Croix"],
    ["Ambohitoaka","19 km","🏘️","Toerana"],
    ["Croix Pasimatera","20 km","✝️","Croix"],
    ["Tsangambato","21 km","🗿","Tsangambato"],
    ["Ambodisatrana","23 km","🏘️","Toerana"],
    ["Akatoto","24 km","🏘️","Toerana"],
    ["Tanetilava","25 km","🏘️","Toerana"],
    ["Tararivotra","26 km","🏘️","Toerana"],
    ["Croix Bazy","27 km","✝️","Croix"],
    ["Ankiririka","35 km","🏘️","Toerana"],
    ["Antsarahasina","60 km","🏘️","Toerana"],
    ["Ampobitika","65 km","🏘️","Toerana"],
    ["Port-Bergé","79 km","🏁","Faran’ny lalana"]
  ];
  const northFeatures=[
    ["Pont ×2","","🌉","Tetezana roa"],
    ["Fiakarambe 60°","","⛰️","Fiakarana mideza"],
    ["Pont","","🌉","Tetezana"],
    ["Radié","","🌊","Radié"],
    ["Radié","","🌊","Radié"],
    ["Radié","","🌊","Radié"],
    ["Radié ×2","","🌊","Radié roa"],
    ["Radié","","🌊","Radié"],
    ["Pont ×2","","🌉","Tetezana roa"],
    ["Fiakaranabe 35°","","⛰️","Fiakarana"]
  ];
  const south=[
    ["Mampikony","0 km","🏁","Parcage / départ"],
    ["Deuxkilometra","2 km","🏘️","Toerana"],
    ["Ambatofotsy","4 km","🏘️","Toerana"],
    ["Andranomena","5 km","🏘️","Toerana"],
    ["Andranomavokely","10 km","🏘️","Toerana"],
    ["Ambomahavelona","11 km","🏘️","Toerana"],
    ["Croix Andraijoro","13 km","✝️","Croix"],
    ["Bekoratsaka","20 km","🏘️","Toerana"],
    ["Croix Ampomanangy","20,5 km","✝️","Croix"],
    ["Avotrala Clinic","24 km","🏥","Toerana"],
    ["Mandrosoaribo","27 km","🏘️","Toerana"],
    ["Tanandava","32 km","🏘️","Toerana"],
    ["Miarinarivo","37 km","🏘️","Toerana"],
    ["Croix Malaikialina","45 km","✝️","Croix"],
    ["Croix Tany Mora","48 km","✝️","Croix"],
    ["Maromaniry","50 km","🏘️","Toerana"],
    ["Antratramanera","52 km","🏘️","Toerana"],
    ["Fin Région Sofia","52 km","🪧","Faran’ny faritra Sofia"],
    ["Morarano","57 km","🏘️","Toerana"],
    ["Manerinerina","61 km","🏘️","Toerana"],
    ["Ambondromamy","85 km","🏁","Faran’ny lalana"]
  ];
  const southFeatures=[
    ["Pont","","🌉","Tetezana"],
    ["Pont","","🌉","Tetezana"],
    ["Fiakaranabe 20°","","⛰️","Fiakarana"],
    ["Lalana ratsy fohy","","🪨","Lalana simba"],
    ["Fidinambev 20°","","⛰️","Fidinana"],
    ["Fiakaranabe 20°","","⛰️","Fiakarana"],
    ["Lalana ratsy fohy","","🪨","Lalana simba"],
    ["Findinabe 20°","","⛰️","Fidinana"],
    ["Fiakarambe 35°","","⛰️","Fiakarana mideza"],
    ["Lalana ratsy lavabe","","🪨","Lalana simba lavabe"],
    ["Fiakarambe 35°","","⛰️","Fiakarana mideza"],
    ["Lalana ratsy lava","","🪨","Lalana simba"],
    ["Pont + lalana ratsy","","🌉","Tetezana sy lalana ratsy"],
    ["Lalana ratsy","","🪨","Lalana simba"],
    ["Fiakarambe lava 35°","","⛰️","Fiakarana lava"],
    ["Findinambe 25°","","⛰️","Fidinana"],
    ["Lalana ratsy lavabe","","🪨","Lalana simba lavabe"],
    ["Pont · lalana ratsy · radié ratsy · pont","","🌉","Sakantsakana maromaro"],
    ["Fiakaranabe 15°","","⛰️","Fiakarana"],
    ["Fiankaranabe 35°","","⛰️","Fiakarana mideza"]
  ];
  const panel=document.getElementById("bajajTerrainPanel");
  if(!panel)return;
  let active="north";
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function draw(){
    const stops=active==="north"?north:south;
    const features=active==="north"?northFeatures:southFeatures;
    document.getElementById("bajajTerrainSummary").textContent=active==="north"?"79 km · Mampikony → Port-Bergé":"85 km · Mampikony → Ambondromamy (Manerinerina 61 km)";
    document.getElementById("bajajTerrainRoad").innerHTML='<svg viewBox="0 0 600 112" preserveAspectRatio="none" aria-hidden="true"><path d="M-10 88 C65 5 115 110 185 53 S300 15 355 65 S475 110 610 20" fill="none" stroke="#8d987b" stroke-width="34" stroke-linecap="round"/><path d="M-10 88 C65 5 115 110 185 53 S300 15 355 65 S475 110 610 20" fill="none" stroke="#e8e1c9" stroke-width="26" stroke-linecap="round"/><path d="M-10 88 C65 5 115 110 185 53 S300 15 355 65 S475 110 610 20" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="10 9"/></svg>';
    document.getElementById("bajajTerrainStops").innerHTML='<h3>Toerana sy tanàna</h3>'+stops.map(s=>'<article class="bajaj-stop"><span class="bajaj-stop-icon">'+s[2]+'</span><span class="bajaj-stop-copy"><strong>'+esc(s[0])+'</strong><small>'+esc(s[1])+' · '+esc(s[3])+'</small></span></article>').join('')+'<h3>Sakantsakana sy endriky ny lalana</h3>'+features.map(f=>'<article class="bajaj-stop feature"><span class="bajaj-stop-icon">'+f[2]+'</span><span class="bajaj-stop-copy"><strong>'+esc(f[0])+'</strong><small>'+esc(f[3])+'</small></span></article>').join('');
    panel.querySelectorAll("[data-bajaj-route]").forEach(b=>{b.classList.toggle("primary",b.dataset.bajajRoute===active);b.classList.toggle("secondary",b.dataset.bajajRoute!==active);});
  }
  document.getElementById("bajajTerrainCard").addEventListener("click",()=>{panel.classList.remove("hidden");panel.scrollIntoView({behavior:"smooth",block:"start"});});
  document.getElementById("closeBajajTerrainBtn").addEventListener("click",()=>panel.classList.add("hidden"));
  panel.querySelectorAll("[data-bajaj-route]").forEach(b=>b.addEventListener("click",()=>{active=b.dataset.bajajRoute;draw();}));
  draw();
})();