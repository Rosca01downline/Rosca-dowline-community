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
    // Connect only neighboring intersections on each horizontal and vertical line.
    for(let row=0;row<3;row++)for(let col=0;col<3;col++){
      if(col<2)edge(g[row][col],g[row][col+1]);
      if(row<2)edge(g[row][col],g[row+1][col]);
    }
    // Diagonal paths pass through the center intersection.
    edge(g[0][0],g[1][1]);edge(g[1][1],g[2][2]);
    edge(g[0][2],g[1][1]);edge(g[1][1],g[2][0]);
    starts[pi]=pi===0?[g[0][0],g[0][1],g[0][2],g[1][0],g[1][1],g[1][2],g[2][1]]:pi===1?[g[0][1],g[0][2],g[1][1],g[1][2],g[2][1],g[2][2],g[1][0]]:pi===2?[g[1][0],g[1][1],g[1][2],g[2][0],g[2][1],g[2][2],g[0][1]]:[g[0][0],g[0][1],g[1][0],g[1][1],g[1][2],g[2][0],g[2][1]];
  });
  // Cross-links connect the four arms around the central tomb.
  const get=(x,y)=>map.get(x+","+y);
  [[350,240,350,250],[350,450,350,460],[240,350,250,350],[450,350,460,350]].forEach(()=>{});
  // Adjacent square edges already meet at the four corners of the central tomb.
}
buildBoard();
let count=2, board=[],alive=[],turn=0,selected=null,chain=false,started=false,capturedStones=[];
let fanorinaPlayerStatuses=[],fanorinaOwnStatus="active";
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
 // A stone advances one connected intersection at a time; it cannot pass through another stone.
 return neighbors(from).filter(to=>board[to]===null);
}
function status(s){$("fanorinaStatus").textContent=s}
function render(){
 const ns=$("fanorinaNodes"),ps=$("fanorinaPieces"),ls=$("fanorinaLines"),gr=$("fanorinaGrave");
 ls.innerHTML=[...edges].map(e=>{const [a,b]=e.split("-").map(Number);return '<line class="fanorina-line" x1="'+points[a].x+'" y1="'+points[a].y+'" x2="'+points[b].x+'" y2="'+points[b].y+'"/>'}).join("");
 gr.innerHTML='<rect class="fanorina-grave" x="250" y="250" width="200" height="200" rx="8"/><text class="fanorina-grave-text" x="350" y="315">TOMBEAU</text><text class="fanorina-grave-text" x="350" y="342" style="font-size:15px">⚰</text>'+
 capturedStones.slice(0,21).map((v,i)=>'<circle cx="'+(284+(i%7)*22)+'" cy="'+(385+Math.floor(i/7)*22)+'" r="8" fill="'+colors[v]+'" stroke="#27231d" stroke-width="2"/>').join("")+
 (capturedStones.length>21?'<text class="fanorina-grave-text" x="350" y="445" style="font-size:13px">+'+(capturedStones.length-21)+'</text>':'');
 const legal=selected===null?[]:(chain?capturesFrom(selected).map(x=>x.to):[...new Set([...movesFrom(selected),...capturesFrom(selected).map(x=>x.to)])]);
 ns.innerHTML=points.map((p,i)=>'<circle class="fanorina-node '+(selected===i?'selected ':'')+(legal.includes(i)?'legal-move':'')+'" cx="'+p.x+'" cy="'+p.y+'" r="9" data-node="'+i+'"/>').join("");
 ps.innerHTML=board.map((v,i)=>v===null?"":'<circle class="fanorina-piece '+(selected===i?'selected':'')+'" cx="'+points[i].x+'" cy="'+points[i].y+'" r="18" fill="'+colors[v]+'" data-piece="'+i+'" pointer-events="all"/>').join("");
 // Bind touch-friendly click handlers directly to freshly rendered SVG targets.
 ps.querySelectorAll("[data-piece]").forEach(el=>{
   el.addEventListener("click",ev=>{ev.preventDefault();ev.stopPropagation();clickPiece(Number(el.getAttribute("data-piece")));});
 });
 ns.querySelectorAll("[data-node]").forEach(el=>{
   el.addEventListener("click",ev=>{ev.preventDefault();ev.stopPropagation();clickNode(Number(el.getAttribute("data-node")));});
 });
 if(typeof fanorinaRenderPlayerLegend==="function"&&fanorinaPlayerCache.length)fanorinaRenderPlayerLegend();else $("fanorinaLegend").innerHTML=Array.from({length:count},(_,i)=>'<span class="fanorina-player-tag"><i class="fanorina-dot" style="background:'+colors[i]+'"></i> Mpilalao '+(i+1)+' · '+alive[i]+' vato</span>').join("");
}
function begin(){
 if(!fanorinaStartingOnline||!fanorinaRoomId||fanorinaRoomStatus!=="playing"){status("Tsy afaka milalao raha tsy misy room ONLINE feno.");return;}
 count=Number($("fanorinaPlayers").value);board=Array(points.length).fill(null);alive=Array(count).fill(7);capturedStones=[];turn=0;selected=null;chain=false;started=true;
 const armOrder=count===2?[0,2]:count===3?[0,1,2]:[0,1,2,3];
 for(let p=0;p<count;p++)for(const node of starts[armOrder[p]]){if(board[node]===null)board[node]=p;}
 // Keep seven starting marbles per player, even where the drawing's arm points meet.
 render();status("Anjaran’ny Mpilalao 1 ("+names[0]+"). Safidio ny vato.");
}
function finishTurn(){selected=null;chain=false;let alivePlayers=alive.map((n,i)=>n>0?i:-1).filter(i=>i>=0);
 if(alivePlayers.length===1){status("🏆 Mpilalao "+(alivePlayers[0]+1)+" no nandresy!");started=false;render();return alivePlayers[0]+1}
 for(let step=0;step<count;step++){turn=(turn+1)%count;if(alive[turn]>0&&fanorinaPlayerStatuses[turn]!=="paused"&&fanorinaPlayerStatuses[turn]!=="off")break;}
 status("Anjaran’ny Mpilalao "+(turn+1)+". Safidio ny vato.");
 return null;
}
function clickNode(i){
 if(!fanorinaOnline||fanorinaRoomStatus!=="playing"||!fanorinaRoomId||!fanorinaSeat||fanorinaSeat!==turn+1||fanorinaOwnStatus!=="active"){if(fanorinaOnline)status(fanorinaOwnStatus!=="active"?"PAUSE/OFF ianao. Tsy afaka milalao izao.":"Tsy anjaranao izao. Miandrasa ny anjaranao.");return;}
 if(!started||fanorinaSaving||fanorinaLoading)return;
 if(selected===null){if(board[i]===turn){selected=i;render();status("Safidio ny toerana haleha.");}return}
 if(board[i]===turn){
   if(chain){status("Tohizo ilay vato vao namono; mbola misy famonoana azo atao.");return;}
   selected=i;render();return;
 }
 const caps=capturesFrom(selected);
 const cap=caps.find(c=>c.to===i);
 if(cap){const from=selected,victim=board[cap.over],attacker=turn;board[from]=null;board[cap.over]=null;board[i]=attacker;alive[victim]--;capturedStones.push(victim);
   render();
   const more=capturesFrom(i);selected=more.length?i:null;chain=more.length>0;
   if(chain){status("Voavono! Afaka manohy mamono amin’ny vato iray ihany ianao.");render();}
   const winnerSeat=chain?null:finishTurn();
   fanorinaPersistMove(attacker+1,chain?attacker+1:turn+1,chain?i:null,"capture",{from,to:i,captured_position:cap.over,captured_player:victim,chain_capture:chain},winnerSeat);
   return;
 }
 if(movesFrom(selected).includes(i)&&!chain){const from=selected,actor=turn;board[i]=turn;board[from]=null;const winnerSeat=finishTurn();render();fanorinaPersistMove(actor+1,turn+1,null,"move",{from,to:i},winnerSeat);return;}
 status("Tsy azo atao io hetsika io. Misafidiana intersection malalaka mifandray amin’ny tsipika.");
}
function clickPiece(i){
 if(!fanorinaOnline||fanorinaRoomStatus!=="playing"||!fanorinaRoomId||!fanorinaSeat||fanorinaOwnStatus!=="active"){if(fanorinaOnline)status(fanorinaOwnStatus!=="active"?"PAUSE/OFF ianao. Tsy afaka mikitika vato izao.":"Tsy anjaranao izao. Tsy afaka mikitika vato an’ny mpilalao hafa ianao.");return;}
 if(!started)return;
 if(board[i]===turn){if(chain&&i!==selected){status("Tohizo ilay vato vao namono; aza mifidy vato hafa.");return;}selected=i;render();status("Safidio ny intersection haleha.");}
}

let fanorinaRoomId=null,fanorinaSeat=null,fanorinaRealtime=null,fanorinaOnline=false,fanorinaStartingOnline=false,fanorinaRoomStatus="none",fanorinaSaving=false,fanorinaLoading=false,fanorinaStatusBusy=false;
async function fanorinaMember(){
  const {data:{user},error}=await db.auth.getUser();
  if(error||!user)throw new Error("Midira amin’ny kaontinao aloha.");
  const {data:member,error:memberError}=await db.from("members").select("id,full_name,status").eq("auth_user_id",user.id).maybeSingle();
  if(memberError)throw memberError;
  if(!member||member.status!=="active")throw new Error("Mpikambana ACTIVE ihany no afaka milalao.");
  return member;
}
function fanorinaEscape(value){return String(value??"").replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));}

let fanorinaChatChannel=null,fanorinaChatChannelRoomId=null;
async function fanorinaCloseChatChannel(){
  if(fanorinaChatChannel){await db.removeChannel(fanorinaChatChannel);fanorinaChatChannel=null;}
  fanorinaChatChannelRoomId=null;
}
async function fanorinaLoadChat(){
  const feed=$("fanorinaChatFeed"),input=$("fanorinaChatInput"),send=$("fanorinaChatForm")?.querySelector('button[type="submit"]');
  const giftRecipient=$("fanorinaGiftRecipient"),giftCode=$("fanorinaGiftCode"),giftButton=$("fanorinaSendGiftBtn");
  if(!feed)return;
  const accordion=$("fanorinaChatAccordion");if(fanorinaRoomId&&accordion)accordion.open=true;
  if(!fanorinaRoomId||!["waiting","playing"].includes(fanorinaRoomStatus)){
    await fanorinaCloseChatChannel();
    feed.innerHTML='<p class="muted">Midira room aloha vao afaka mi-chat.</p>';
    if(input)input.disabled=true;if(send)send.disabled=true;
    if(giftRecipient)giftRecipient.disabled=true;if(giftCode)giftCode.disabled=true;if(giftButton)giftButton.disabled=true;
    return;
  }
  try{
    const roomId=fanorinaRoomId;
    const member=await fanorinaMember();
    const [{data:players,error:playersError},{data:messages,error:messagesError},{data:gifts,error:giftsError},{data:catalog,error:catalogError}]=await Promise.all([
      db.from("fanorina_room_players").select("member_id,participation_status,members(full_name)").eq("room_id",roomId),
      db.from("fanorina_chat_messages").select("id,sender_member_id,content,created_at").eq("room_id",roomId).order("created_at",{ascending:true}).limit(100),
      db.from("fanorina_chat_gift_events").select("id,sender_member_id,recipient_member_id,gift_code,created_at").eq("room_id",roomId).order("created_at",{ascending:true}).limit(100),
      db.from("ludo_gift_catalog").select("gift_code,gift_name,price_sc").eq("active",true).order("price_sc",{ascending:true})
    ]);
    if(playersError)throw playersError;if(messagesError)throw messagesError;if(giftsError)throw giftsError;if(catalogError)throw catalogError;
    if(fanorinaRoomId!==roomId)return;
    const own=players.find(p=>p.member_id===member.id);
    if(own)fanorinaOwnStatus=own.participation_status||"active";
    const canSend=!!own&&fanorinaOwnStatus==="active";
    if(input)input.disabled=!canSend;if(send)send.disabled=!canSend;
    if(giftRecipient){
      const selected=giftRecipient.value;
      giftRecipient.innerHTML='<option value="">Safidio ny mpilalao...</option>'+(players||[]).filter(p=>p.member_id!==member.id&&p.participation_status!=="off").map(p=>'<option value="'+p.member_id+'">'+fanorinaEscape(p.members?.full_name||"Mpilalao")+'</option>').join("");
      if(selected&&[...giftRecipient.options].some(o=>o.value===selected))giftRecipient.value=selected;
      giftRecipient.disabled=!canSend||!(players||[]).some(p=>p.member_id!==member.id&&p.participation_status!=="off");
    }
    if(giftCode){
      const selected=giftCode.value;
      giftCode.innerHTML='<option value="">Safidio ny cadeau...</option>'+(catalog||[]).map(g=>'<option value="'+fanorinaEscape(g.gift_code)+'">'+fanorinaEscape(g.gift_name)+' · '+Number(g.price_sc).toLocaleString()+' SC</option>').join("");
      if(selected&&[...giftCode.options].some(o=>o.value===selected))giftCode.value=selected;
      giftCode.disabled=!canSend||!(catalog||[]).length;
    }
    if(giftButton)giftButton.disabled=!canSend||!giftRecipient?.value||!giftCode?.value;
    if(giftRecipient&&!giftRecipient.dataset.bound){giftRecipient.addEventListener("change",()=>{if(giftButton)giftButton.disabled=giftRecipient.disabled||giftCode?.disabled||!giftRecipient.value||!giftCode?.value;});giftRecipient.dataset.bound="1";}
    if(giftCode&&!giftCode.dataset.bound){giftCode.addEventListener("change",()=>{if(giftButton)giftButton.disabled=giftRecipient?.disabled||giftCode.disabled||!giftRecipient?.value||!giftCode.value;});giftCode.dataset.bound="1";}
    const names=new Map((players||[]).map(p=>[p.member_id,p.members?.full_name||"Membre"]));
    const giftNames=new Map((catalog||[]).map(g=>[g.gift_code,g]));
    const timeline=[
      ...(messages||[]).map(m=>({...m,_kind:"message"})),
      ...(gifts||[]).map(g=>({...g,_kind:"gift"}))
    ].sort((x,y)=>new Date(x.created_at)-new Date(y.created_at));
    feed.innerHTML=timeline.length?timeline.map(item=>{
      const date=item.created_at?new Date(item.created_at).toLocaleString():"";
      if(item._kind==="gift"){
        const gift=giftNames.get(item.gift_code);
        const giftName=gift?.gift_name||item.gift_code;
        const price=gift?Number(gift.price_sc).toLocaleString()+" SC":"";
        return '<article class="ludo-chat-item fanorina-chat-gift"><strong>🎁 '+fanorinaEscape(names.get(item.sender_member_id)||"Membre")+'</strong><p>nandefa <strong>'+fanorinaEscape(giftName)+'</strong> ho an’i <strong>'+fanorinaEscape(names.get(item.recipient_member_id)||"Membre")+'</strong> '+(price?'· '+price:'')+'</p><small>'+fanorinaEscape(date)+'</small></article>';
      }
      return '<article class="ludo-chat-item"><strong class="game-chat-author">'+profileAvatarHtml(fanorinaAvatars.get(item.sender_member_id),names.get(item.sender_member_id)||"Membre")+fanorinaEscape(names.get(item.sender_member_id)||"Membre")+'</strong><p>'+fanorinaEscape(item.content)+'</p><small>'+fanorinaEscape(date)+'</small></article>';
    }).join(""):'<p class="muted">Mbola tsy misy hafatra na cadeau. Atombohy ny resaka!</p>';
    feed.scrollTop=feed.scrollHeight;
    if(fanorinaChatChannelRoomId!==roomId){
      await fanorinaCloseChatChannel();
      fanorinaChatChannel=db.channel("fanorina-chat-"+roomId)
        .on("postgres_changes",{event:"INSERT",schema:"public",table:"fanorina_chat_messages",filter:"room_id=eq."+roomId},()=>{if(fanorinaRoomId===roomId)fanorinaLoadChat();})
        .on("postgres_changes",{event:"INSERT",schema:"public",table:"fanorina_chat_gift_events",filter:"room_id=eq."+roomId},()=>{if(fanorinaRoomId===roomId)fanorinaLoadChat();})
        .subscribe();
      fanorinaChatChannelRoomId=roomId;
    }
  }catch(error){
    feed.innerHTML='<p class="muted">Tsy afaka nampiditra ny chat: '+fanorinaEscape(error.message||String(error))+'</p>';
  }
}
$("fanorinaSendGiftBtn")?.addEventListener("click",async()=>{
  const recipient=$("fanorinaGiftRecipient")?.value;
  const gift=$("fanorinaGiftCode")?.value;
  const button=$("fanorinaSendGiftBtn"),msg=$("fanorinaGiftMsg");
  if(!fanorinaRoomId||!recipient||!gift)return;
  button.disabled=true;
  if(msg)msg.textContent="Alefa ny cadeau...";
  try{
    const {data,error}=await db.rpc("send_fanorina_virtual_gift",{
      p_room_id:fanorinaRoomId,
      p_recipient_member_id:recipient,
      p_gift_code:gift
    });
    if(error)throw error;
    const transfer=Array.isArray(data)?data[0]:data;
    if(msg)msg.textContent="Voaray ny cadeau! "+Number(transfer?.charged_sc||0).toLocaleString()+" SC no nalaina · "+Number(transfer?.recipient_sc||0).toLocaleString()+" SC azon’ny mpandray.";
    $("fanorinaGiftCode").value="";
    await fanorinaLoadChat();
    await fanorinaLoadPlayerStatuses();
    await fanorinaRefreshDashboardBalance();
  }catch(error){
    if(msg)msg.textContent="Tsy tafavoaka ny cadeau: "+(error.message||String(error));
  }finally{
    button.disabled=false;
    await fanorinaLoadChat();
  }
});
$("fanorinaChatForm")?.addEventListener("submit",async e=>{
  e.preventDefault();
  const content=$("fanorinaChatInput").value.trim();
  if(!fanorinaRoomId||!content)return;
  const button=e.currentTarget.querySelector('button[type="submit"]');
  button.disabled=true;
  const statusEl=$("fanorinaChatMsg");
  if(statusEl)statusEl.textContent="Alefa ny hafatra...";
  try{
    const {error}=await db.rpc("send_fanorina_chat_message",{
      p_room_id:fanorinaRoomId,
      p_content:content,
      p_recipient_member_id:null
    });
    if(error)throw error;
    $("fanorinaChatInput").value="";
    if(statusEl)statusEl.textContent="Voaray ny hafatra.";
    await fanorinaLoadChat();
  }catch(error){
    if(statusEl)statusEl.textContent="Tsy tafavoaka ny hafatra: "+(error.message||String(error));
  }finally{
    button.disabled=false;
    await fanorinaLoadChat();
  }
});

function fanorinaRoomCard(room,players,joined){
  const names=players.map(p=>p.members?.full_name||"Mpilalao").join(", ");
  const winner=players.find(p=>p.member_id===room.winner_member_id);
  const state=room.status==="finished"?"VITA":room.status==="playing"?"Efa mandeha":"Miandry";
  const action=joined?"Tohizo / Midira":"Midira";
  return '<div class="fanorina-room-entry" style="border:1px solid var(--border,#ccc);border-radius:10px;padding:10px;margin:8px 0">'+
    '<strong>Room '+room.id.slice(0,8)+'</strong><br><small>'+players.length+'/'+room.player_count+' mpilalao · '+state+'</small>'+
    (names?'<p class="muted">'+fanorinaEscape(names)+'</p>':"")+
    (room.status==="finished"&&winner?'<p><strong>🏆 Mpandresy: '+fanorinaEscape(winner.members?.full_name||"Mpilalao")+'</strong></p>':"")+
    (room.status==="waiting"||room.status==="playing"&&joined?'<button type="button" class="btn secondary full fanorina-join-room" data-room="'+room.id+'">'+action+'</button>':"")+
    (joined?'<button type="button" class="fanorina-room-trash" data-room-off="'+room.id+'" aria-label="Esory amin’ny lisitra" title="Ataovy OFF ary esory amin’ny lisitra" style="float:right;border:0;border-radius:8px;padding:7px 10px;margin-top:6px;background:#fee2e2;color:#991b1b;font-size:18px">🗑</button>':"")+
    '<div style="clear:both"></div></div>';
}
async function fanorinaCheckWinnerNotice(){
  const elId="fanorinaWinnerNotice";
  let notice=document.getElementById(elId);
  if(!notice){
    notice=document.createElement("div");notice.id=elId;
    notice.style.cssText="display:none;margin:12px 0;padding:12px;border:1px solid #d6a82e;border-radius:12px;background:rgba(214,168,46,.12)";
    const welcome=document.querySelector(".welcome");
    if(welcome)welcome.insertAdjacentElement("afterend",notice);
  }
  try{
    const member=await fanorinaMember();
    const {data:won,error}=await db.from("fanorina_rooms")
      .select("id,finished_at,winner_seat")
      .eq("status","finished").eq("winner_member_id",member.id)
      .order("finished_at",{ascending:false}).limit(5);
    if(error)throw error;
    if(!notice)return;
    if(!won?.length){notice.style.display="none";return;}
    notice.innerHTML='<strong>🏆 Arahabaina! Nandresy tamin’ny Fanorina Fito ianao.</strong><br><small>'+won.length+' fandresena voatahiry. Hita ao amin’ny lisitry ny room ny valiny.</small>';
    notice.style.display="block";
  }catch(error){console.warn("Fanorina winner notice:",error.message||error);}
}
async function fanorinaLoadRooms(){
  try{
    const member=await fanorinaMember();
    await fanorinaCheckWinnerNotice();
    const {data:rooms,error}=await db.from("fanorina_rooms").select("id,player_count,status,created_at").eq("status","waiting").order("created_at",{ascending:false}).limit(30);
    if(error)throw error;
    const ids=(rooms||[]).map(r=>r.id);
    let players=[];
    if(ids.length){const q=await db.from("fanorina_room_players").select("room_id,member_id,seat_number,members(full_name)").in("room_id",ids);if(q.error)throw q.error;players=q.data||[];}
    $("fanorinaOpenRooms").innerHTML=rooms?.length?rooms.map(room=>fanorinaRoomCard(room,players.filter(p=>p.room_id===room.id),false)).join(""):"Tsy mbola misy room misokatra.";
    const {data:mine,error:mineError}=await db.from("fanorina_room_players").select("room_id,seat_number,participation_status").eq("member_id",member.id).neq("participation_status","off");
    if(mineError)throw mineError;
    const myIds=(mine||[]).map(p=>p.room_id);
    if(!myIds.length){$("fanorinaJoinedRooms").textContent="Mbola tsy niditra room ianao.";return;}
    const {data:myRooms,error:roomsError}=await db.from("fanorina_rooms").select("id,player_count,status,created_at,finished_at,winner_member_id,winner_seat").in("id",myIds).order("created_at",{ascending:false});
    if(roomsError)throw roomsError;
    const {data:myPlayers,error:playersError}=await db.from("fanorina_room_players").select("room_id,member_id,seat_number,participation_status,members(full_name)").in("room_id",myIds);
    if(playersError)throw playersError;
    $("fanorinaJoinedRooms").innerHTML=myRooms?.length?myRooms.map(room=>fanorinaRoomCard(room,myPlayers.filter(p=>p.room_id===room.id),true)).join(""):"Tsy mbola misy room.";
  }catch(error){status("Olana amin’ny room: "+(error.message||String(error)));}
}
async function fanorinaCreateRoom(){
  const button=$("fanorinaCreateRoom");button.disabled=true;
  try{
    await fanorinaMember();
    const {data,error}=await db.rpc("create_fanorina_room",{p_player_count:Number($("fanorinaPlayers").value)});
    if(error)throw error;
    fanorinaRoomId=data.room_id;fanorinaSeat=data.seat_number;fanorinaRoomStatus="waiting";fanorinaOwnStatus="active";
    await fanorinaLoadChat();
    status("Room noforonina: "+fanorinaRoomId.slice(0,8)+". Miandry mpilalao hafa.");
    await fanorinaLoadRooms();
  }catch(error){status("Tsy nahomby ny famoronana room: "+(error.message||String(error)));}
  finally{button.disabled=false;}
}
function fanorinaApplyState(state){
  if(!state)return;
  board=Array.isArray(state.board)?state.board:[];
  alive=Array.isArray(state.alive)?state.alive:[];
  capturedStones=Array.isArray(state.captured_stones)?state.captured_stones:[];
  turn=Math.max(0,(Number(state.current_turn_seat)||1)-1);
  selected=state.selected_position===null||state.selected_position===undefined?null:Number(state.selected_position);
  chain=!!state.chain_capture;
  started=true;render();
  status("Room ONLINE · Anjaran’ny Mpilalao "+(turn+1)+(chain?" · Tohizo ny famonoana.":" · Safidio ny vato."));
}
async function fanorinaLoadState(){
  if(!fanorinaRoomId)return;
  const {data,error}=await db.from("fanorina_game_states").select("*").eq("room_id",fanorinaRoomId).single();
  if(error)throw error;
  if(data&&Array.isArray(data.board))fanorinaApplyState(data);
}
async function fanorinaSubscribe(){
  if(!fanorinaRoomId)return;
  if(fanorinaRealtime){await db.removeChannel(fanorinaRealtime);fanorinaRealtime=null;}
  fanorinaRealtime=db.channel("fanorina-room-"+fanorinaRoomId)
    .on("postgres_changes",{event:"UPDATE",schema:"public",table:"fanorina_game_states",filter:"room_id=eq."+fanorinaRoomId},async payload=>{
      if(fanorinaSaving||fanorinaLoading)return;
      try{await fanorinaLoadState();}catch(error){status("Tsy afaka mamaky ny fiovana: "+(error.message||String(error)));}
    })
    .on("postgres_changes",{event:"UPDATE",schema:"public",table:"fanorina_room_players",filter:"room_id=eq."+fanorinaRoomId},async payload=>{
      const changed=payload.new||{};
      try{await fanorinaLoadPlayerStatuses();const p=fanorinaPlayerCache.find(x=>x.member_id===changed.member_id);if(p){const n=p.members?.full_name||"Mpilalao";const s=changed.participation_status;status(s==="paused"?n+" nanao PAUSE tao amin'ny room.":s==="off"?n+" niala tamin'ny room (OFF).":n+" niverina PLAY tao amin'ny room.");}}catch(error){console.warn("Fanorina status update:",error.message||error);}
    }).subscribe();
}
async function fanorinaPersistMove(actorSeat,nextSeat,selectedPosition,moveType,moveData,winnerSeat){
  if(!fanorinaOnline||!fanorinaRoomId)return;
  fanorinaSaving=true;
  try{
    const {error}=await db.rpc("fanorina_save_move",{
      p_room_id:fanorinaRoomId,p_actor_seat:actorSeat,p_board:board,p_alive:alive,
      p_captured_stones:capturedStones,p_next_turn_seat:nextSeat,
      p_selected_position:selectedPosition,p_chain_capture:chain,
      p_move_type:moveType,p_move_data:moveData||{}
    });
    if(error)throw error;
    if(winnerSeat){
      const {error:finishError}=await db.rpc("fanorina_finish_room",{
        p_room_id:fanorinaRoomId,p_winner_seat:winnerSeat
      });
      if(finishError)throw finishError;
      status("🏆 Vita ny lalao! Mpilalao "+winnerSeat+" no nandresy. Voatahiry ny vokatra.");
      await fanorinaLoadRooms();
    }
  }catch(error){
    status("Tsy voatahiry ny hetsika/vokatra: "+(error.message||String(error)));
    try{await fanorinaLoadState();}catch(_){}
  }finally{fanorinaSaving=false;}
}
let fanorinaPlayerCache=[];
let fanorinaPlayerBalances={};
function fanorinaFormatSC(value){return Number(value||0).toLocaleString("fr-FR")+" SC";}
function fanorinaRenderPlayerLegend(){
 const legend=$("fanorinaLegend");if(!legend)return;
 const sorted=[...fanorinaPlayerCache].sort((a,b)=>a.seat_number-b.seat_number);
 legend.innerHTML=sorted.map(p=>{
  const s=p.participation_status||"active",seat=Number(p.seat_number),balance=fanorinaPlayerBalances[p.member_id];
  return '<span class="fanorina-player-tag"><i class="fanorina-dot" style="background:'+colors[seat-1]+'"></i> '+profileAvatarHtml(p.avatar_url,p.members?.full_name||("Mpilalao "+seat))+' <strong>'+fanorinaEscape(p.members?.full_name||("Mpilalao "+seat))+'</strong> · '+(s==="paused"?"PAUSE":s==="off"?"OFF":"ACTIVE")+'<br><small>🪙 '+(balance==null?"—":fanorinaFormatSC(balance))+'</small></span>';
 }).join("");
}
async function fanorinaLoadPlayerStatuses(){
  if(!fanorinaRoomId)return;
  const {data,error}=await db.rpc("fanorina_get_room_players",{p_room_id:fanorinaRoomId});
  if(error)throw error;
  fanorinaPlayerCache=(data||[]).map(p=>({...p,members:{full_name:p.full_name||null}}));
   const avatarMap=await getMemberAvatarMap(fanorinaPlayerCache.map(p=>p.member_id));
   fanorinaPlayerCache=fanorinaPlayerCache.map(p=>({...p,avatar_url:avatarMap.get(p.member_id)||""}));
  const ids=fanorinaPlayerCache.map(p=>p.member_id).filter(Boolean);
  const {data:wallets,error:walletError}=ids.length?await db.from("ludo_virtual_balances").select("member_id,balance_sc").in("member_id",ids):{data:[],error:null};
  if(walletError)console.warn("Fanorina player balances:",walletError.message);
  fanorinaPlayerBalances={};(wallets||[]).forEach(w=>{fanorinaPlayerBalances[w.member_id]=Number(w.balance_sc||0);});
  fanorinaPlayerStatuses=Array(count).fill("active");
  fanorinaPlayerCache.forEach(p=>{const i=Number(p.seat_number)-1;if(i>=0&&i<count)fanorinaPlayerStatuses[i]=p.participation_status||"active";if(p.member_id===currentFanorinaMemberId)fanorinaOwnStatus=p.participation_status||"active";});
  fanorinaRenderStatusControls();
  fanorinaRenderPlayerLegend();
}
function fanorinaRenderStatusControls(){
 const wrap=$("fanorinaParticipationControls");if(wrap)wrap.hidden=!fanorinaOnline;
 const pause=$("fanorinaPauseBtn"),play=$("fanorinaPlayBtn"),off=$("fanorinaOffBtn"),label=$("fanorinaParticipationStatus");
 if(label)label.textContent=fanorinaOwnStatus==="paused"?"⏸ PAUSE — Miandry PLAY ianao.":fanorinaOwnStatus==="off"?"⛔ OFF — Niala tamin’ity room ity ianao.":"ACTIVE — Afaka milalao ianao.";
 if(pause)pause.hidden=fanorinaOwnStatus!=="active";if(play)play.hidden=fanorinaOwnStatus!=="paused";if(off)off.hidden=fanorinaOwnStatus==="off";
}
async function fanorinaSetParticipationStatus(next){
 if(!fanorinaRoomId||fanorinaStatusBusy||!["paused","active","off"].includes(next))return;
 if(next==="off"&&!confirm("Hiala tanteraka amin’ity room ity ve ianao? Tsy afaka miverina amin’ity partie ity intsony ianao."))return;
 fanorinaStatusBusy=true;["fanorinaPauseBtn","fanorinaPlayBtn","fanorinaOffBtn"].forEach(id=>{const b=$(id);if(b)b.disabled=true;});
 try{
  const {data,error}=await db.rpc("fanorina_set_player_status",{p_room_id:fanorinaRoomId,p_status:next});if(error)throw error;if(data?.error)throw new Error(data.message||data.error);
  await fanorinaLoadPlayerStatuses();await fanorinaLoadRooms();await fanorinaLoadChat();
  const boardWrap=$("fanorinaBoard").closest(".fanorina-board-wrap");
  if(next==="active"&&fanorinaRoomStatus==="playing")boardWrap?.classList.add("fanorina-online-active");else boardWrap?.classList.remove("fanorina-online-active");
  status(next==="paused"?"Nanao PAUSE ianao.":next==="off"?"Niala tamin’ny room ianao (OFF).":"Niverina PLAY ianao.");
 }catch(error){status("Tsy nahomby ny fanovana status: "+(error.message||String(error)));}
 finally{fanorinaStatusBusy=false;["fanorinaPauseBtn","fanorinaPlayBtn","fanorinaOffBtn"].forEach(id=>{const b=$(id);if(b)b.disabled=false;});}
}
let currentFanorinaMemberId=null;
async function fanorinaShowBoard(playerCount,seat){
  if(!fanorinaRoomId)throw new Error("Tsy misy room voafidy.");
  const {data:room,error:roomError}=await db.from("fanorina_rooms").select("id,status,player_count").eq("id",fanorinaRoomId).single();
  if(roomError)throw roomError;
  const {data:players,error:playersError}=await db.from("fanorina_room_players").select("member_id,seat_number,participation_status").eq("room_id",fanorinaRoomId);
  if(playersError)throw playersError;
  const fm=await fanorinaMember();
  const own=players.find(p=>p.member_id===fm.id);
  if(room.status!=="playing"||players.length!==Number(room.player_count)||!own||own.participation_status!=="active"||Number(own.seat_number)!==Number(seat)){
    fanorinaOnline=false;fanorinaRoomStatus=room.status||"waiting";started=false;
    $("fanorinaBoard").closest(".fanorina-board-wrap")?.classList.remove("fanorina-online-active");
    $("fanorinaBoard").closest(".fanorina-board-wrap")?.setAttribute("hidden","hidden");
    status("Miandry mpilalao hafa ny room. Tsy mbola afaka milalao.");return;
  }
  fanorinaRoomStatus="playing";
  $("fanorinaBoard").closest(".fanorina-board-wrap")?.classList.add("fanorina-online-active");
  count=Number(playerCount)||2;
  $("fanorinaPlayers").value=String(count);
  fanorinaStartingOnline=true;
  fanorinaOnline=true;
  currentFanorinaMemberId=fm.id;fanorinaOwnStatus=own.participation_status||"active";
  begin();
  fanorinaStartingOnline=false;
  $("fanorinaBoard").closest(".fanorina-board-wrap")?.removeAttribute("hidden");
  $("fanorinaLegend").hidden=false;
  turn=0;selected=null;chain=false;render();
  try{
    const {error:initError}=await db.rpc("fanorina_initialize_state",{
      p_room_id:fanorinaRoomId,p_board:board,p_alive:alive,p_captured_stones:capturedStones
    });
    if(initError)throw initError;
    await fanorinaLoadState();
    await fanorinaLoadPlayerStatuses();
    await fanorinaSubscribe();
    await fanorinaLoadChat();
    status("Room ONLINE · Toerana "+seat+" · Anjaran’ny Mpilalao "+(turn+1)+".");
  }catch(error){status("Olana amin’ny fampidirana plateau: "+(error.message||String(error)));}
  $("fanorinaBoard").scrollIntoView({behavior:"smooth",block:"center"});
}
async function fanorinaJoinRoom(roomId){
  try{
    const {data,error}=await db.rpc("join_fanorina_room",{p_room_id:roomId});
    if(error)throw error;
    fanorinaRoomId=data.room_id;fanorinaSeat=data.seat_number;
    if(data.status==="playing"){
      await fanorinaShowBoard(data.player_count,fanorinaSeat);
      status("Room "+roomId.slice(0,8)+" feno · Toerana "+fanorinaSeat+". Miseho ny plateau Fanorina Fito.");
    }else{
      fanorinaOnline=false;fanorinaRoomStatus="waiting";started=false;
      $("fanorinaBoard").closest(".fanorina-board-wrap")?.classList.remove("fanorina-online-active");
      $("fanorinaBoard").closest(".fanorina-board-wrap")?.setAttribute("hidden","hidden");
      status("Tafiditra ao amin’ny room "+roomId.slice(0,8)+" · Toerana "+fanorinaSeat+". Miandry mpilalao hafa.");
    }
    await fanorinaLoadChat();
    await fanorinaLoadRooms();
  }catch(error){status("Tsy afaka miditra: "+(error.message||String(error)));}
}
$("fanorinaCreateRoom").disabled=false;
$("fanorinaRefreshRooms").disabled=false;
$("fanorinaPauseBtn")?.addEventListener("click",()=>fanorinaSetParticipationStatus("paused"));
$("fanorinaPlayBtn")?.addEventListener("click",()=>fanorinaSetParticipationStatus("active"));
$("fanorinaOffBtn")?.addEventListener("click",()=>fanorinaSetParticipationStatus("off"));
$("fanorinaCreateRoom").addEventListener("click",fanorinaCreateRoom);
$("fanorinaRefreshRooms").addEventListener("click",fanorinaLoadRooms);
async function fanorinaHideJoinedRoom(roomId){
  if(!roomId||!confirm("Esorina amin’ny lisitry ny room nidiranao ve ity room ity? Hatao OFF ianao, fa tsy hofafana ny room na ny tantaran’ny lalao."))return;
  try{
    const {data,error}=await db.rpc("fanorina_set_player_status",{p_room_id:roomId,p_status:"off"});
    if(error)throw error;
    if(data?.error)throw new Error(data.message||data.error);
    if(fanorinaRoomId===roomId){
      await fanorinaCloseChatChannel();
      fanorinaRoomId=null;fanorinaSeat=null;fanorinaOnline=false;fanorinaRoomStatus="none";fanorinaOwnStatus="off";started=false;
      const wrap=$("fanorinaBoard").closest(".fanorina-board-wrap");
      wrap?.classList.remove("fanorina-online-active");wrap?.setAttribute("hidden","hidden");
      $("fanorinaLegend").hidden=true;
      fanorinaRenderStatusControls();
    }
    await fanorinaLoadRooms();
    status("Nesorina tamin’ny lisitry ny room nidiranao. Tsy voafafa ny room na ny tantara.");
  }catch(error){status("Tsy nahomby ny fanesorana room: "+(error.message||String(error)));}
}
document.addEventListener("click",e=>{
  const trash=e.target.closest?.(".fanorina-room-trash");
  if(trash){e.preventDefault();e.stopPropagation();fanorinaHideJoinedRoom(trash.dataset.roomOff);return;}
  const btn=e.target.closest?.(".fanorina-join-room");
  if(btn)fanorinaJoinRoom(btn.dataset.room);
});

const fanorinaStartButton=$("fanorinaStart");
if(fanorinaStartButton){fanorinaStartButton.disabled=true;fanorinaStartButton.hidden=true;}
async function fanorinaRefreshDashboardBalance(){
 const host=$("fanorinaCardBalance");if(!host)return;
 try{
  const {data:{user},error}=await db.auth.getUser();if(error)throw error;
  if(!user){host.textContent="Solde SC : —";return;}
  const {data:member,error:memberError}=await db.from("members").select("id").eq("auth_user_id",user.id).maybeSingle();
  if(memberError)throw memberError;
  if(!member){host.textContent="Solde SC : —";return;}
  const {data:wallet,error:walletError}=await db.from("ludo_virtual_balances").select("balance_sc").eq("member_id",member.id).maybeSingle();
  if(walletError)throw walletError;
  host.textContent="🪙 Solde : "+fanorinaFormatSC(wallet?.balance_sc||0);
 }catch(error){host.textContent="Solde SC : —";console.warn("Fanorina dashboard balance:",error.message||error);}
}
fanorinaRefreshDashboardBalance();
// Delegate the dashboard card click so it still works after app view rendering.
document.addEventListener("click",e=>{
  const card=e.target.closest?.("#fanorinaCard");
  if(!card)return;
  e.preventDefault();
  $("fanorinaPanel").classList.remove("hidden");
  if(typeof openMemberPage==="function")openMemberPage("fanorinaPanel");
  fanorinaRefreshDashboardBalance();
  if(!fanorinaOnline)status("Mba hilalaovana dia mamoròna room na midira room. Miandrasa mpilalao hafa.");
  $("fanorinaPanel").scrollIntoView({behavior:"smooth",block:"start"});
});
const fanorinaHelpToggle=$("fanorinaHelpToggle"),fanorinaHelpPanel=$("fanorinaHelpPanel");if(fanorinaHelpToggle&&fanorinaHelpPanel){fanorinaHelpToggle.addEventListener("click",()=>{const opening=fanorinaHelpPanel.classList.contains("hidden");fanorinaHelpPanel.classList.toggle("hidden",!opening);fanorinaHelpToggle.setAttribute("aria-expanded",String(opening));fanorinaHelpToggle.textContent=opening?"✖ Afeno":"ⓘ Fanazavana";});}
$("fanorinaClose").addEventListener("click",()=>{if(typeof closeMemberPage==="function")closeMemberPage();else $("fanorinaPanel").classList.add("hidden");});
$("fanorinaReset").hidden=true;
$("fanorinaPass").hidden=true;
$("fanorinaBoard").closest(".fanorina-board-wrap")?.classList.remove("fanorina-online-active");
$("fanorinaBoard").closest(".fanorina-board-wrap")?.setAttribute("hidden","hidden");
$("fanorinaLegend").hidden=true;
fanorinaOnline=false;fanorinaRoomStatus="none";started=false;board=[];alive=[];render();
$("fanorinaBoard").addEventListener("click",e=>{const p=e.target.closest?.("[data-piece]"),n=e.target.closest?.("[data-node]");if(p)clickPiece(Number(p.getAttribute("data-piece")));else if(n)clickNode(Number(n.getAttribute("data-node")));});
})();
