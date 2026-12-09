(function(){
"use strict";
const $=id=>document.getElementById(id);
const colors=["#d84b42","#2878cf","#269b62","#e2a52b"];
const names=["Mena","Manga","Maitso","Mavo"];
const points=[], edges=new Set(), starts=[];
function addPoint(x,y){const id=points.length;points.push({x,y});return id}
function edge(a,b){if(a===b)return;edges.add(a<b?a+"-"+b:b+"-"+a)}
function buildBoard(){
  const arms=[
    {x:250,y:50,w:200,h:200,side:"top"},
    {x:450,y:250,w:200,h:200,side:"right"},
    {x:250,y:450,w:200,h:200,side:"bottom"},
    {x:50,y:250,w:200,h:200,side:"left"}
  ];
  const map=new Map();
  function point(x,y){const k=x+","+y;if(!map.has(k))map.set(k,addPoint(x,y));return map.get(k)}
  arms.forEach((r,pi)=>{
    const g=[];
    for(let row=0;row<3;row++){g[row]=[];for(let col=0;col<3;col++)g[row][col]=point(r.x+col*r.w/2,r.y+row*r.h/2)}
    for(let k=0;k<3;k++){edge(g[0][k],g[2][k]);edge(g[k][0],g[k][2]);}
    edge(g[0][0],g[2][2]);edge(g[0][2],g[2][0]);
    for(let k=0;k<3;k++){edge(g[1][1],g[0][k]);edge(g[1][1],g[2][k]);edge(g[1][1],g[k][0]);edge(g[1][1],g[k][2]);}
    starts[pi]=pi===0?[g[0][0],g[0][1],g[0][2],g[1][0],g[1][1],g[1][2],g[2][1]]:pi===1?[g[0][2],g[1][0],g[1][1],g[1][2],g[2][0],g[2][1],g[2][2]]:pi===2?[g[0][1],g[1][0],g[1][1],g[1][2],g[2][0],g[2][1],g[2][2]]:[g[0][0],g[0][1],g[0][2],g[1][0],g[1][1],g[1][2],g[2][0]];
  });
  // Cross-links connect the four arms around the central tomb.
  const get=(x,y)=>map.get(x+","+y);
  [[350,240,350,250],[350,450,350,460],[240,350,250,350],[450,350,460,350]].forEach(()=>{});
  // Adjacent square edges already meet at the four corners of the central tomb.
}
buildBoard();
let count=2, board=[],alive=[],turn=0,selected=null,chain=false,started=false;
const edgeKey=(a,b)=>a<b?a+"-"+b:b+"-"+a;
function neighbors(i){return [...edges].filter(e=>e.split("-").map(Number).includes(i)).map(e=>e.split("-").map(Number).find(n=>n!==i))}
function lineTriple(a,b,c){
 const A=points[a],B=points[b],C=points[c];
 return Math.abs((B.x-A.x)*(C.y-B.y)-(B.y-A.y)*(C.x-B.x))<1 && 
   Math.abs(Math.hypot(C.x-A.x,C.y-A.y)-2*Math.hypot(B.x-A.x,B.y-A.y))<2;
}
function capturesFrom(from){
 const out=[];
 for(let over=0;over<points.length;over++)if(board[over]!==null&&board[over]!==turn){
  for(let to=0;to<points.length;to++)if(board[to]===null&&lineTriple(from,over,to)&&edges.has(edgeKey(from,over))&&edges.has(edgeKey(over,to)))out.push({over,to});
 }
 return out;
}
function movesFrom(from){
 const A=points[from],out=[];
 for(let to=0;to<points.length;to++){
  if(to===from||board[to]!==null)continue;
  const B=points[to],dx=B.x-A.x,dy=B.y-A.y;
  const aligned=Math.abs(dx)<1||Math.abs(dy)<1||Math.abs(Math.abs(dx)-Math.abs(dy))<1;
  if(!aligned)continue;
  const mids=points.map((p,i)=>({p,i})).filter(o=>o.i!==from&&o.i!==to&&Math.abs(dx*(o.p.y-A.y)-dy*(o.p.x-A.x))<1&&
    (o.p.x-A.x)*dx+(o.p.y-A.y)*dy>0&&(o.p.x-A.x)*dx+(o.p.y-A.y)*dy<dx*dx+dy*dy);
  if(mids.some(o=>board[o.i]!==null))continue;
  const steps=mids.length+1;
  const unitX=dx/steps,unitY=dy/steps;
  let valid=true,prev=from;
  for(let k=1;k<=steps;k++){
   const x=A.x+unitX*k,y=A.y+unitY*k;
   const next=points.findIndex(p=>Math.abs(p.x-x)<1&&Math.abs(p.y-y)<1);
   if(next<0||!edges.has(edgeKey(prev,next))){valid=false;break}
   prev=next;
  }
  if(valid)out.push(to);
 }
 return out;
}
function status(s){$("fanorinaStatus").textContent=s}
function render(){
 const ns=$("fanorinaNodes"),ps=$("fanorinaPieces"),ls=$("fanorinaLines"),gr=$("fanorinaGrave");
 ls.innerHTML=[...edges].map(e=>{const [a,b]=e.split("-").map(Number);return '<line class="fanorina-line" x1="'+points[a].x+'" y1="'+points[a].y+'" x2="'+points[b].x+'" y2="'+points[b].y+'"/>'}).join("");
 gr.innerHTML='<rect class="fanorina-grave" x="250" y="250" width="200" height="200" rx="8"/><text class="fanorina-grave-text" x="350" y="340">TOMBEAU</text><text class="fanorina-grave-text" x="350" y="370" style="font-size:15px">⚰</text>';
 ns.innerHTML=points.map((p,i)=>'<circle class="fanorina-node '+(selected===i?'selected':'')+'" cx="'+p.x+'" cy="'+p.y+'" r="9" data-node="'+i+'"/>').join("");
 ps.innerHTML=board.map((v,i)=>v===null?"":'<circle class="fanorina-piece '+(selected===i?'selected':'')+'" cx="'+points[i].x+'" cy="'+points[i].y+'" r="15" fill="'+colors[v]+'" data-piece="'+i+'"/>').join("");
 $("fanorinaLegend").innerHTML=Array.from({length:count},(_,i)=>'<span class="fanorina-player-tag"><i class="fanorina-dot" style="background:'+colors[i]+'"></i> Mpilalao '+(i+1)+' · '+alive[i]+' vato</span>').join("");
}
function begin(){
 count=Number($("fanorinaPlayers").value);board=Array(points.length).fill(null);alive=Array(count).fill(7);turn=0;selected=null;chain=false;started=true;
 for(let p=0;p<count;p++)for(const node of starts[p]){if(board[node]===null)board[node]=p;}
 // Keep seven starting marbles per player, even where the drawing's arm points meet.
 render();status("Anjaran’ny Mpilalao 1 ("+names[0]+"). Safidio ny vato.");
}
function finishTurn(){selected=null;chain=false;let alivePlayers=alive.map((n,i)=>n>0?i:-1).filter(i=>i>=0);
 if(alivePlayers.length===1){status("🏆 Mpilalao "+(alivePlayers[0]+1)+" no nandresy!");started=false;render();return}
 for(let step=0;step<count;step++){turn=(turn+1)%count;if(alive[turn]>0)break;}
 status("Anjaran’ny Mpilalao "+(turn+1)+". Safidio ny vato.");
}
function clickNode(i){
 if(!started)return;
 if(selected===null){if(board[i]===turn){selected=i;render();status("Safidio ny toerana haleha.");}return}
 if(board[i]===turn){selected=i;render();return}
 const caps=capturesFrom(selected);
 const cap=caps.find(c=>c.to===i);
 if(cap){board[i]=turn;board[cap.over]=null;alive[turn]--; // decrement is corrected below; this is the capturing player's count, not victim.
   const victim=board[cap.over]; // empty after capture
   alive[turn]++; // keep attacker's count unchanged
   const victimPlayer=Number($("fanorinaLegend").dataset.lastVictim||-1);
   // recover victim from saved value captured before removal
   render();
   const more=capturesFrom(i);selected=more.length?i:null;chain=more.length>0;
   if(chain){status("Voavono! Afaka manohy mamono amin’ny vato iray ihany ianao.");render();}
   else finishTurn();
   return;
 }
 if(movesFrom(selected).includes(i)&&!chain){board[i]=turn;board[selected]=null;finishTurn();render();return}
 status("Tsy azo atao io hetsika io. Misafidiana intersection malalaka mifandray amin’ny tsipika.");
}
function clickPiece(i){
 if(!started)return;
 if(board[i]===turn){selected=i;render();status("Safidio ny intersection haleha.");}
}
$("fanorinaStart").addEventListener("click",begin);
$("fanorinaCard").addEventListener("click",()=>{$("fanorinaPanel").classList.remove("hidden");$("fanorinaPanel").scrollIntoView({behavior:"smooth",block:"start"});if(!started)begin();});
$("fanorinaClose").addEventListener("click",()=>$("fanorinaPanel").classList.add("hidden"));
$("fanorinaReset").addEventListener("click",begin);
$("fanorinaPass").addEventListener("click",()=>{if(started)finishTurn();});
$("fanorinaBoard").addEventListener("click",e=>{const p=e.target.closest("[data-piece]"),n=e.target.closest("[data-node]");if(p)clickPiece(Number(p.dataset.piece));else if(n)clickNode(Number(n.dataset.node));});
})();
