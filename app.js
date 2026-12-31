 // Public Supabase configuration. The publishable key is intended for browser use.
// Keep RLS enabled. NEVER put service_role or private API secrets in this file.
const SUPABASE_URL = "https://zdnlwgqodtiieewxzoda.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_KgimutZrYi9tI4ixcbaTvA_0KwxihZ7";
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
window.roscaRescueDb = db;
window.roscaSnakeApi = {
 async startStage(){const {data,error}=await db.rpc("snake_start_stage");if(error)throw error;const row=Array.isArray(data)?data[0]:data;if(!row||!row.stage_number||!row.started_at)throw new Error("Valiny tsy feno avy amin'ny serveur.");return {stage:Number(row.stage_number),startedAt:row.started_at};},
 async completeStage(foodCount){const {data,error}=await db.rpc("snake_complete_stage",{p_food_count:foodCount});if(error)throw error;return Array.isArray(data)?data[0]:data;},
 async restartPreviousStage(){const {data,error}=await db.rpc("snake_restart_previous_stage");if(error)throw error;return Array.isArray(data)?data[0]:data;}
};
window.roscaTapTapApi = {
 async startGame(){
  const {data,error}=await db.rpc("start_tap_tap_game");
  if(error)throw error;
  if(!data)throw new Error("Tsy nahazo ID lalao avy amin'ny serveur.");
  return data;
 },
 async finishGame(gameId,roundTimes){
  const {data,error}=await db.rpc("finish_tap_tap_game",{p_game_id:gameId,p_round_times:roundTimes});
  if(error)throw error;
  return data;
 },
 async falseStart(gameId){
  const {data,error}=await db.rpc("tap_tap_false_start",{p_game_id:gameId});
  if(error)throw error;
  return data;
 },
 async getBalance(){
  if(!currentMember?.id)throw new Error("Tsy mbola fantatra ny kaonty membre.");
  const memberId=currentMember.id;
  const {data,error}=await db.from("ludo_virtual_balances").select("balance_sc").eq("member_id",memberId).maybeSingle();
  if(error)throw error;
  if(!data)throw new Error("Mbola tsy misy solde SC voasoratra ho an’ity kaonty ity.");
  return Number(data.balance_sc||0);
 }
};

const $ = (id) => document.getElementById(id);
(function mountGamesPage(){
  const host=$("gamesPagePanels");
  if(!host)return;
  ["ludoSocialPanel","fanorinaPanel","snakeGamePanel","rescuePanel","tapTapPanel","prisonEscapePanel"].forEach(id=>{
    const panel=$(id);
    if(panel)host.appendChild(panel);
  });
})();
const show = (id, yes=true) => $(id).classList.toggle("hidden", !yes);
const msg = (id, text, error=false) => { $(id).textContent=text; $(id).classList.toggle("error",error); };
// Prison Escape help: delegated click handler.
document.addEventListener("click",(event)=>{
  const button=event.target.closest("#prisonHelpToggle");
  if(!button)return;
  event.preventDefault();
  event.stopPropagation();
  const panel=$("prisonHelpPanel");
  if(!panel)return;
  const opening=panel.classList.contains("hidden");
  panel.classList.toggle("hidden",!opening);
  button.setAttribute("aria-expanded",String(opening));
  button.textContent=opening?"✖ Afeno":"ⓘ Fanazavana";
});
// Ludo help: delegated click handling, reliable even when the accordion is opened/closed.
document.addEventListener("click",(event)=>{
  const button=event.target.closest("#ludoHelpToggle");
  if(!button)return;
  event.preventDefault();
  event.stopPropagation();
  const panel=$("ludoHelpPanel");
  if(!panel)return;
  const opening=panel.classList.contains("hidden");
  panel.classList.toggle("hidden",!opening);
  button.setAttribute("aria-expanded",String(opening));
  button.textContent=opening?"✖ Afeno":"ⓘ Fanazavana";
});
// Admin Service inbox: delegated handler so it remains active if the dashboard is rendered later.
document.addEventListener("click",async(event)=>{
  const button=event.target.closest("#adminServiceInboxBtn");
  if(!button)return;
  event.preventDefault();
  const panel=$("communityChatPanel");
  if(!panel){console.error("communityChatPanel tsy hita ao amin'ny HTML.");return;}
  panel.classList.remove("hidden");
  button.disabled=true;
  try{
    await loadCommunityChatRecipients();
    setCommunityChatMode("service");
    await loadCommunityServiceChat();
    panel.scrollIntoView({behavior:"smooth",block:"start"});
  }catch(error){
    const status=$("communityChatStatus");
    if(status)status.textContent="Tsy afaka manokatra ny Boîte de réception Service: "+(error?.message||error);
    console.error("Admin Service inbox:",error);
  }finally{button.disabled=false;button.textContent="Alefa ny Story";}
});

const memberPageAwayClass = "member-page-away";
let activeMemberPage = null;
function memberTopLevel(node){
  let el=node;
  while(el && el.parentElement && el.parentElement.id!=="appView") el=el.parentElement;
  return el && el.parentElement?.id==="appView" ? el : null;
}
function closeMemberPage(){
  $("gamesView")?.classList.remove("games-page-game-open");
  if(currentProfile?.role==="admin") return;
  // Afeno aloha ilay pejy nosokafana mba hiverenan’ny dashboard tanteraka.
  const pageToClose=activeMemberPage;
  if(pageToClose && pageToClose!=="communityListsPanel" && $(pageToClose)) $(pageToClose).classList.add("hidden");
  document.querySelectorAll("#appView ."+memberPageAwayClass).forEach(el=>el.classList.remove(memberPageAwayClass));
  $("appView")?.classList.remove("member-page-open");
  $("memberPageBackBar")?.classList.add("hidden");
  document.querySelectorAll(".member-inline-back").forEach(button=>button.remove());
  if($("transactionForms")) show("transactionForms",false);
  if($("historyPanel")) show("historyPanel",false);
  ["penaltyPanel","challengePanel","holdingsWingsPanel","communityChatPanel","tapTapPanel","rescuePanel","prisonEscapePanel","profilePanel"].forEach(id=>show(id,false));
  ["ludoSocialPanel","communityListsPanel","communityRules"].forEach(id=>{
    const panel=$(id);
    const details=panel?.querySelector(":scope > details");
    if(details) details.open=false;
    panel?.querySelectorAll(":scope > details > summary").forEach(summary=>summary.hidden=false);
  });
  if($("myReferralsContent")) show("myReferralsContent",false);
  if($("toggleMyReferralsBtn")) $("toggleMyReferralsBtn").hidden=false;
  activeMemberPage=null;
  window.scrollTo({top:0,behavior:"smooth"});
}
function openMemberPage(targetId, innerId=null){
  if(currentProfile?.role==="admin") return false;
  const target=$(targetId);
  if(!target) return false;
  const root=memberTopLevel(target);
  if(!root) return false;
  if(root.id==="gamesView") root.classList.add("games-page-game-open");
  document.querySelectorAll("#appView ."+memberPageAwayClass).forEach(el=>el.classList.remove(memberPageAwayClass));
  document.querySelectorAll("#appView > *").forEach(el=>{if(el!==root)el.classList.add(memberPageAwayClass);});
  if(innerId){
    const inner=$(innerId);
    if(inner){
      Array.from(target.children).forEach(el=>{if(el!==inner)el.classList.add(memberPageAwayClass);});
      inner.classList.remove("hidden");
    }
  }
  target.classList.remove("hidden");
  if(["penaltyPanel","challengePanel","holdingsWingsPanel"].includes(targetId)) target.classList.remove("hidden");
  // Ny pejin'ny membre dia aseho mivantana, fa tsy mijanona ao anaty accordéon.
  const pageDetails=target.querySelector(":scope > details");
  if(pageDetails){
    pageDetails.open=true;
    const summary=pageDetails.querySelector(":scope > summary");
    if(summary) summary.hidden=true;
  }
  if(targetId==="myReferralsPanel"){
    show("myReferralsContent",true);
    if($("toggleMyReferralsBtn")) $("toggleMyReferralsBtn").hidden=true;
  }
  $("appView").classList.add("member-page-open");
  let back=$("memberPageBackBar");
  if(!back){
    back=document.createElement("div");
    back.id="memberPageBackBar";
    back.className="member-page-backbar hidden";
    back.innerHTML='<button type="button" class="btn ghost small" id="memberPageBackBtn">← Hiverina</button><strong id="memberPageTitle">Pejy</strong>';
    $("appView").prepend(back);
    $("memberPageBackBtn").addEventListener("click",closeMemberPage);
  }
  const titles={depositPanel:"DÉPÔT",withdrawPanel:"RETRAIT",historyPanel:"HISTORIQUE",ludoSocialPanel:"ESPACE LUDO",penaltyPanel:"HISTORIQUE PÉNALITÉS",challengePanel:"CHALLENGE MENSUEL",holdingsWingsPanel:"HOLDINGS WINGS",miningBonusPanel:"BONUS PARRAINAGE MINING",communityChatPanel:"CHAT COMMUNAUTAIRE",myReferralsPanel:"MES FILLEULS",communityRules:"RÈGLES & ACCORDS",communityListsPanel:"COMMUNAUTÉ"};
  $("memberPageTitle").textContent=titles[innerId||targetId]||"ESPACE MEMBRE";
  back.classList.remove("hidden");
  activeMemberPage=targetId;
  const memberBackButton=$("memberPageBackBtn");
  if(memberBackButton) memberBackButton.textContent=targetId==="dailyTasksPanel" ? "Hidio" : "← Hiverina";
  window.scrollTo({top:0,behavior:"smooth"});
  return true;
}

const fmt = (n) => `${Number(n||0).toFixed(8)} USDT`;
const fmtMining = (n) => `${Number(n||0).toFixed(12)} USDT`;
let currentUser = null, currentProfile = null, currentMember = null;
let miningTicker = null;
let communityRosterChannel = null;
let communityChatChannel = null;
let communityChatUnreadCount = 0;
let communityChatMode = "member";
let communityChatRoster = [];
let communityChatReplyTarget = null;
function communityChatHiddenIds(mode=communityChatMode){
  try{return new Set(JSON.parse(localStorage.getItem("rosca_hidden_"+(mode==="global"?"global":"member")+"_chat_"+currentUser.id)||"[]"));}
  catch(_){return new Set();}
}
function communityChatParseReply(raw){
  const marker="[[ROSCA_REPLY:";
  const value=String(raw||"");
  if(!value.startsWith(marker))return {text:value,reply:null};
  const end=value.indexOf("]]");
  if(end<0)return {text:value,reply:null};
  try{return {text:value.slice(end+2).replace(/^\\n/,""),reply:JSON.parse(value.slice(marker.length,end))};}
  catch(_){return {text:value,reply:null};}
}
function communityChatSetReply(name,content){
  communityChatReplyTarget={name:String(name||"Mpikambana"),content:String(content||"")};
  const host=$("communityChatReplyPreview");
  if(host){
    host.innerHTML='<div><strong>Hamaly an’i '+esc(communityChatReplyTarget.name)+'</strong><span>'+esc(communityChatReplyTarget.content||"Hafatra")+'</span></div><button type="button" id="communityChatCancelReply" aria-label="Afoana">×</button>';
    host.classList.remove("hidden");
  }
  $("communityChatInput")?.focus();
}
function communityChatClearReply(){
  communityChatReplyTarget=null;
  const host=$("communityChatReplyPreview");
  if(host){host.classList.add("hidden");host.innerHTML="";}
}
let miningDisplayState = null;
let myProfileAvatarUrl="";
function profileAvatarHtml(url,name){
 const label=String(name||"Mpikambana").trim()||"Mpikambana";
 return url?'<img class="profile-avatar-inline" src="'+esc(url)+'" alt="PDP '+esc(label)+'" loading="lazy">':'<span class="profile-avatar-inline profile-avatar-fallback">'+esc(label.slice(0,1).toUpperCase())+'</span>';
}
async function getUserAvatarMap(ids){
 const list=[...new Set((ids||[]).filter(Boolean))];if(!list.length)return new Map();
 const {data,error}=await db.rpc("get_member_avatar_urls",{p_user_ids:list});if(error)throw error;
 return new Map((data||[]).map(p=>[p.user_id,p.avatar_url||""]));
}
async function getMemberAvatarMap(ids){
 const list=[...new Set((ids||[]).filter(Boolean))];if(!list.length)return new Map();
 const {data,error}=await db.rpc("get_member_avatars_by_member_ids",{p_member_ids:list});if(error)throw error;
 return new Map((data||[]).map(p=>[p.member_id,p.avatar_url||""]));
}
async function openMemberSpotlight(memberId){
 const host=$("memberSpotlight");if(!host||!memberId)return;
 if(host.parentElement!==document.body)document.body.appendChild(host);
 show("memberSpotlight",true);host.setAttribute("aria-hidden","false");document.body.classList.add("member-spotlight-open");
 $("memberSpotlightContent").innerHTML='<p class="member-spotlight-loading">Ampidirina ny mombamomba...</p>';
 try{
  const {data,error}=await db.rpc("get_public_member_profile",{p_member_id:memberId});if(error)throw error;
  const p=Array.isArray(data)?data[0]:data;if(!p)throw new Error("Tsy hita ny mombamomba.");
  const photo=p.avatar_url||"";$("memberSpotlightPhoto").style.backgroundImage=photo?'url("'+String(photo).replace(/"/g,"%22")+'")':"linear-gradient(145deg,#173f5f,#17202b)";
  $("memberSpotlightPhoto").innerHTML=photo?"":'<span class="member-spotlight-initial">'+esc((p.full_name||"R").trim().slice(0,1).toUpperCase())+"</span>";
  $("memberSpotlightContent").innerHTML='<div class="member-spotlight-name">'+esc(p.full_name||"Mpikambana")+'</div><div class="member-spotlight-stats">'+
   '<div class="member-spotlight-stat"><span>💰 SC TOTAL</span><strong>'+Number(p.balance_sc||0).toLocaleString("fr-FR")+' SC</strong></div>'+
   '<div class="member-spotlight-stat"><span>👑 COURONNES REHETRA</span><strong>'+Number(p.total_couronnes||0).toLocaleString("fr-FR")+'</strong></div>'+
   '<div class="member-spotlight-stat"><span>🤝 PARRAIN</span><strong>'+esc(p.sponsor_name||"Tsy misy")+'</strong></div>'+
   '<div class="member-spotlight-stat"><span>👥 FILLEULS</span><strong>'+Number(p.filleuls_count||0).toLocaleString("fr-FR")+'</strong></div></div>'+
   (p.bio?'<div class="member-spotlight-bio"><span>✍️ MOMBA NY TENAKO</span><p>'+esc(p.bio)+'</p></div>':'');
 }catch(error){$("memberSpotlightContent").innerHTML='<p class="member-spotlight-error">'+esc(error?.message||String(error))+"</p>";}
}
$("closeMemberSpotlight")?.addEventListener("click",()=>{
 const host=$("memberSpotlight");
 show("memberSpotlight",false);
 host?.setAttribute("aria-hidden","true");
 document.body.classList.remove("member-spotlight-open");
 const roster=$("memberRoster");
 if(roster)roster.scrollIntoView({behavior:"smooth",block:"start"});
});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("memberSpotlight")&&!$("memberSpotlight").classList.contains("hidden"))$("closeMemberSpotlight").click();});

function renderMyProfileAvatar(url){
 myProfileAvatarUrl=url||"";
 ["myProfileAvatar","profileAvatarPreview"].forEach(id=>{const el=$(id);if(el){el.src=myProfileAvatarUrl||"";el.classList.toggle("is-empty",!myProfileAvatarUrl);}});
}
async function saveProfileBio(value){
 const bio=String(value||"").trim();
 if(bio.length>300)throw new Error("Tsy tokony hihoatra ny 300 caractères.");
 const {error}=await db.from("profiles").update({bio:bio||null}).eq("id",currentUser.id);
 if(error)throw error;
 currentProfile.bio=bio;
 return bio;
}
function renderProfileBio(value){
 const field=$("profileBioInput");
 if(field)field.value=value||"";
 const count=$("profileBioCount");
 if(count)count.textContent=String((value||"").length)+"/300";
}
$("profileBioInput")?.addEventListener("input",()=>{const field=$("profileBioInput");if(field)$("profileBioCount").textContent=String(field.value.length)+"/300";});
$("saveProfileBioBtn")?.addEventListener("click",async()=>{
 const button=$("saveProfileBioBtn"),status=$("profileBioMsg");
 button.disabled=true;
 try{await saveProfileBio($("profileBioInput").value);status.textContent="Voatahiry ny mombamomba anao.";status.classList.remove("error");}
 catch(error){status.textContent="Tsy tafavoaka: "+(error?.message||error);status.classList.add("error");}
 finally{button.disabled=false;}
});
async function saveProfileAvatar(file){
 if(!file)throw new Error("Misafidiana sary aloha.");
 if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("JPG, PNG na WEBP ihany no azo ampidirina.");
 if(file.size>3*1024*1024)throw new Error("Aza mihoatra ny 3 MB ny sary.");
 const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg",path=currentUser.id+"/avatar."+ext;
 const {error:uploadError}=await db.storage.from("member-avatars").upload(path,file,{upsert:true,contentType:file.type,cacheControl:"3600"});if(uploadError)throw uploadError;
 const {data}=db.storage.from("member-avatars").getPublicUrl(path),url=data?.publicUrl||"";
 const {error:updateError}=await db.from("profiles").update({avatar_url:url}).eq("id",currentUser.id);if(updateError)throw updateError;
 renderMyProfileAvatar(url);return url;
}
$("openProfileBtn")?.addEventListener("click",()=>{show("profilePanel",true);if(currentProfile?.role!=="admin")openMemberPage("profilePanel");});
$("closeProfileBtn")?.addEventListener("click",()=>{show("profilePanel",false);if(currentProfile?.role!=="admin")closeMemberPage();else window.scrollTo({top:0,behavior:"smooth"});});
$("profileAvatarInput")?.addEventListener("change",()=>{const file=$("profileAvatarInput").files?.[0];if(file&&["image/jpeg","image/png","image/webp"].includes(file.type)&&file.size<=3*1024*1024)$("profileAvatarPreview").src=URL.createObjectURL(file);});
$("saveProfileAvatarBtn")?.addEventListener("click",async()=>{const b=$("saveProfileAvatarBtn");b.disabled=true;try{const url=await saveProfileAvatar($("profileAvatarInput").files?.[0]);$("profileAvatarPreview").src=url;$("profileAvatarMsg").textContent="Voatahiry ny sary mombamomba anao.";$("profileAvatarInput").value="";}catch(e){$("profileAvatarMsg").textContent="Tsy tafavoaka: "+(e?.message||e);$("profileAvatarMsg").classList.add("error");}finally{b.disabled=false;}});
$("removeProfileAvatarBtn")?.addEventListener("click",async()=>{const b=$("removeProfileAvatarBtn");b.disabled=true;try{const {error}=await db.from("profiles").update({avatar_url:null}).eq("id",currentUser.id);if(error)throw error;renderMyProfileAvatar("");$("profileAvatarInput").value="";$("profileAvatarMsg").textContent="Nesorina ny sary mombamomba.";}catch(e){$("profileAvatarMsg").textContent="Tsy afaka nanala sary: "+(e?.message||e);$("profileAvatarMsg").classList.add("error");}finally{b.disabled=false;}});


let miningAudio = null;
function toggleMiningSound(){
  const button=$("miningSoundBtn");
  if(!button)return;
  if(miningAudio){
    const old=miningAudio;
    old.master.gain.setTargetAtTime(0,old.context.currentTime,0.06);
    miningAudio=null;
    setTimeout(()=>{try{old.context.close()}catch(_){}},180);
    button.classList.remove("is-playing");
    button.setAttribute("aria-pressed","false");
    button.title="Alefaso ny feon'ny machine";
    button.innerHTML='<span aria-hidden="true">🎧</span><span class="sound-label">FEo</span>';
    return;
  }
  const AudioCtx=window.AudioContext||window.webkitAudioContext;
  if(!AudioCtx){button.title="Tsy tohanan'ity navigateur ity ny feo";return;}
  try{
    const context=new AudioCtx();
    const master=context.createGain();
    master.gain.value=0.0001;
    master.connect(context.destination);
    const length=context.sampleRate*3;
    const buffer=context.createBuffer(1,length,context.sampleRate);
    const samples=buffer.getChannelData(0);
    for(let i=0;i<length;i++)samples[i]=(Math.random()*2-1)*0.32;
    const noise=context.createBufferSource();
    noise.buffer=buffer;noise.loop=true;
    const fanFilter=context.createBiquadFilter();
    fanFilter.type="bandpass";fanFilter.frequency.value=235;fanFilter.Q.value=0.7;
    const fanGain=context.createGain();fanGain.gain.value=0.24;
    noise.connect(fanFilter).connect(fanGain).connect(master);noise.start();
    const hum=context.createOscillator();hum.type="sawtooth";hum.frequency.value=58;
    const humFilter=context.createBiquadFilter();humFilter.type="lowpass";humFilter.frequency.value=115;
    const humGain=context.createGain();humGain.gain.value=0.035;
    hum.connect(humFilter).connect(humGain).connect(master);hum.start();
    const pulse=context.createOscillator();pulse.type="sine";pulse.frequency.value=116;
    const pulseGain=context.createGain();pulseGain.gain.value=0.012;
    pulse.connect(pulseGain).connect(master);pulse.start();
    context.resume().then(()=>master.gain.setTargetAtTime(0.46,context.currentTime,0.35));
    miningAudio={context,master,noise,hum,pulse};
    button.classList.add("is-playing");
    button.setAttribute("aria-pressed","true");
    button.title="Ajanony ny feon'ny machine";
    button.innerHTML='<span aria-hidden="true">🎧</span><span class="sound-label">MUTE</span>';
  }catch(error){console.warn("Mining audio unavailable:",error);button.title="Tsy afaka manomboka ny feo";}
}


function startMiningTicker(serverBalance, bonusActive, bonusUntil, referralCount, savings, commission){
  if(miningTicker) clearInterval(miningTicker);
  const startedAt = Date.now();
  const bonusEnd = bonusUntil ? new Date(bonusUntil).getTime() : 0;
  miningDisplayState = {
    balance: Number(serverBalance || 0),
    startedAt,
    bonusActive: Boolean(bonusActive),
    bonusEnd,
    referralCount: Number(referralCount || 0),
    savings: Number(savings || 0),
    commission: Number(commission || 0)
  };
  const render = () => {
    if(!miningDisplayState) return;
    const now = Date.now();
    const elapsed = Math.max(0, (now - miningDisplayState.startedAt) / 1000);
    const baseGain = elapsed * (0.0055555 / 86400);
    const bonusSeconds = miningDisplayState.bonusActive && miningDisplayState.bonusEnd
      ? Math.max(0, (Math.min(now, miningDisplayState.bonusEnd) - miningDisplayState.startedAt) / 1000)
      : 0;
    const bonusGain = bonusSeconds * (0.03433 * miningDisplayState.referralCount / 86400);
    const liveMining = miningDisplayState.balance + baseGain + bonusGain;
    $("miningBalance").textContent = fmtMining(liveMining);
    $("totalBalance").textContent = fmtMining(miningDisplayState.savings + miningDisplayState.commission + liveMining);
    const status = $("miningLiveStatus");
    if(status){
      status.textContent = miningDisplayState.bonusActive && now < miningDisplayState.bonusEnd
        ? "Mining automatique + bonus parrainage · miakatra izao"
        : "Mining automatique · miakatra izao";
    }
  };
  render();
  miningTicker = setInterval(render, 100);
}

document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{
  document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active")); b.classList.add("active");
  show("loginForm",b.dataset.tab==="login"); show("signupForm",b.dataset.tab==="signup"); msg("authMsg","");
}));

const recoveryResetForm=$("passwordResetForm");
let recoveryOtpPollTimer=null;
function stopRecoveryOtpPolling(){
  if(recoveryOtpPollTimer)clearTimeout(recoveryOtpPollTimer);
  recoveryOtpPollTimer=null;
}
if(!$("recoveryRequestId")){
  recoveryResetForm.insertAdjacentHTML("afterbegin",`
    <input id="recoveryRequestId" type="hidden">
    <div id="recoveryOtpPanel" class="notice" style="margin:12px 0;padding:12px;border-radius:10px;background:rgba(30,120,80,.10)">
      <strong id="recoveryOtpTitle">Miandry fanekena Admin</strong>
      <p id="recoveryOtpStatus" class="muted">Hiseho eto ny OTP rehefa neken'ny Admin ny fangatahanao.</p>
      <div id="recoveryOtpDisplay" hidden style="font-size:28px;font-weight:800;letter-spacing:6px;padding:10px 0"></div>
    </div>
    <label>Kaody OTP 8 isa<input id="recoveryOtp" type="text" inputmode="numeric" maxlength="8" pattern="[0-9]{8}" autocomplete="one-time-code" required disabled></label>
  `);
}

async function checkMemberRecoveryOtp(requestId){
  stopRecoveryOtpPolling();
  const status=$("recoveryOtpStatus");
  const title=$("recoveryOtpTitle");
  const display=$("recoveryOtpDisplay");
  const input=$("recoveryOtp");
  if(!requestId)return;
  try{
    const {data,error}=await db.rpc("get_member_password_recovery_code",{
      p_request_id:requestId
    });
    if(error)throw error;
    if(data?.success && data.recovery_code){
      input.value=String(data.recovery_code);
      input.disabled=false;
      display.textContent=String(data.recovery_code);
      display.hidden=false;
      title.textContent="EFA NEKENA NY FANGATAHANA";
      status.textContent="Ity ny OTP-nao. Manan-kery 15 minitra manomboka amin'ny fanekena. Ampiasao eto ambany.";
      msg("authMsg","Tonga ny OTP. Afaka mametraka teny miafina vaovao ianao izao.");
      return;
    }
    if(data?.status==="expired"){
      title.textContent="LANY DATY NY OTP";
      status.textContent="Efa tapitra ny fe-potoana. Mila manao fangatahana vaovao ianao.";
      return;
    }
    if(data?.status==="used"){
      title.textContent="EFA NAMPIASAINA NY OTP";
      status.textContent="Efa nampiasaina ity kaody ity. Raha mbola tsy tafiditra ianao dia manaova fangatahana vaovao.";
      return;
    }
    status.textContent="Mbola miandry fanamarinana Admin... Hojerena ho azy indray afaka 5 segondra.";
  }catch(error){
    status.textContent="Tsy afaka nijery ny OTP: "+(error?.message||String(error));
  }
  recoveryOtpPollTimer=setTimeout(()=>checkMemberRecoveryOtp(requestId),5000);
}

$("openPasswordRecoveryBtn").addEventListener("click",()=>{
  stopRecoveryOtpPolling();
  show("loginForm",false);
  show("signupForm",false);
  show("passwordRecoveryForm",true);
  show("passwordResetForm",false);
  msg("authMsg","");
});

$("cancelPasswordRecoveryBtn").addEventListener("click",()=>{
  stopRecoveryOtpPolling();
  show("passwordRecoveryForm",false);
  show("passwordResetForm",false);
  show("loginForm",true);
  msg("authMsg","");
});

$("passwordRecoveryForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const button=e.currentTarget.querySelector('button[type="submit"]');
  button.disabled=true;
  try{
    const {data,error}=await db.rpc("submit_password_recovery_request",{
      p_full_name:$("recoveryFullName").value.trim(),
      p_email:$("recoveryEmail").value.trim(),
      p_phone:$("recoveryPhone").value.trim()
    });
    if(error)throw error;
    if(!data?.request_id)throw new Error("Tsy nahazo ny numéro fangatahana.");

    $("passwordRecoveryForm").reset();
    $("recoveryRequestId").value=data.request_id;
    $("recoveryOtp").value="";
    $("recoveryOtp").disabled=true;
    $("recoveryOtpDisplay").hidden=true;
    $("recoveryOtpTitle").textContent="Miandry fanekena Admin";
    $("recoveryOtpStatus").textContent="Voaray ny fangatahana. Hiseho eto ny OTP rehefa neken'ny Admin.";
    show("passwordRecoveryForm",false);
    show("passwordResetForm",true);
    msg("authMsg","Voaray ny fangatahana. Miandrasa ny fanamarinana Admin; ho hita eto amin'ity pejy ity ny OTP.");
    checkMemberRecoveryOtp(data.request_id);
  }catch(error){
    msg("authMsg","Tsy tafavoaka ny fangatahana: "+(error?.message||String(error)),true);
  }finally{
    button.disabled=false;
  }
});

$("passwordResetForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const password=$("newRecoveryPassword").value;
  const code=$("recoveryOtp").value.trim();
  const requestId=$("recoveryRequestId").value;

  if(password!==$("confirmRecoveryPassword").value)
    return msg("authMsg","Tsy mitovy ny teny miafina roa.",true);

  if(!/^[0-9]{8}$/.test(code))
    return msg("authMsg","Miandrasa ny OTP 8 isa hiseho, na ampidiro raha efa azonao.",true);

  const button=e.currentTarget.querySelector('button[type="submit"]');
  button.disabled=true;

  try{
    const response=await fetch("/api/password-recovery",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      cache:"no-store",
      body:JSON.stringify({request_id:requestId,code,password})
    });
    const result=await response.json().catch(()=>({}));
    if(!response.ok||!result.success)
      throw new Error(result.error||"Tsy nahomby ny fanovana teny miafina.");

    stopRecoveryOtpPolling();
    await db.auth.signOut();
    $("passwordResetForm").reset();
    show("authView",true);
    show("appView",false);
    show("logoutBtn",false);
    show("passwordResetForm",false);
    show("passwordRecoveryForm",false);
    show("loginForm",true);
    msg("authMsg","Voavao ny teny miafina. Afaka miditra ianao izao.");
  }catch(error){
    msg("authMsg","Tsy afaka nanavao teny miafina: "+(error?.message||String(error)),true);
  }finally{
    button.disabled=false;
  }
});

$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const email=$("loginEmail").value.trim();
  const password=$("loginPassword").value;
  msg("authMsg","Miditra...");
  const button=$("loginForm").querySelector('button[type="submit"]');
  if(button){button.disabled=true;button.textContent="Miandry...";}
  try{
    if(!window.supabase || !db || !db.auth) throw new Error("Tsy tafiditra ny service de connexion. Havaozy ny pejy ary hamarino ny Internet.");
    const {data,error}=await db.auth.signInWithPassword({email,password});
    if(error) throw error;
    if(!data?.session?.user) throw new Error("Voaray ny fangatahana connexion fa tsy nahazo session. Hamarino ny kaonty sy ny connexion Internet.");
    const result=await boot(true);
    if(result!==true) throw new Error("Tafiditra ny kaonty fa tsy vita ny fanokafana ny espace membre. Avereno indray ny connexion.");
  }catch(error){
    console.error("Login error:",error);
    show("authView",true);show("appView",false);show("logoutBtn",false);
    show("loginForm",true);
    msg("authMsg",error.message||"Tsy nahomby ny fidirana. Andramo indray.",true);
  }finally{
    if(button){button.disabled=false;button.textContent="Hiditra";}
  }
});
$("signupForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const full_name=$("fullName").value.trim();
  const phone=$("signupPhone").value.trim();
  if(!/^\+[1-9][0-9]{7,14}$/.test(phone)){
    return msg("authMsg","Ampidiro ny numéro amin'ny endrika iraisam-pirenena, ohatra +261341234567.",true);
  }
  msg("authMsg","Manamarina raha mbola azo ampiasaina ilay anarana...");
  const {data:nameAvailable,error:nameCheckError}=await db.rpc("is_member_full_name_available",{p_full_name:full_name});
  if(nameCheckError){
    return msg("authMsg","Tsy afaka nanamarina ny anarana amin'izao fotoana izao. Andramo indray afaka kelikely.",true);
  }
  if(nameAvailable!==true){
    return msg("authMsg","Efa misy mpikambana mampiasa io anarana io. Misafidiana anarana hafa azafady.",true);
  }
  msg("authMsg","Mamorona kaonty...");
  const {data,error}=await db.auth.signUp({email:$("signupEmail").value.trim(),password:$("signupPassword").value,options:{data:{full_name,phone,...(new URLSearchParams(window.location.search).get("ref")?{sponsor_id:new URLSearchParams(window.location.search).get("ref")}: {})}}});
  if(error){
    const duplicateName=error.code==="23505" || /members_full_name_unique_ci|duplicate key value.*full_name|database error saving new user/i.test(error.message||"");
    return msg("authMsg",duplicateName?"Efa misy mpikambana mampiasa io anarana io. Misafidiana anarana hafa azafady.":(error.message||"Tsy nahomby ny fisoratana anarana."),true);
  }
  if(data.session){
    await boot();
  } else {
    msg("authMsg","Jereo ny email-nao hanamafisana ny fisoratana anarana. Rehefa voamarina dia midira.");
  }
});
$("logoutBtn").addEventListener("click",async()=>{if(communityChatChannel){await db.removeChannel(communityChatChannel);communityChatChannel=null;}await db.auth.signOut();currentUser=null;show("appView",false);show("authView",true);show("logoutBtn",false);});
$("refreshBtn").addEventListener("click",loadMemberData);
$("miningSoundBtn").addEventListener("click",toggleMiningSound);
$("openPenaltyHistoryBtn").addEventListener("click",()=>{if(currentProfile?.role==="admin"){show("penaltyPanel",true);$("penaltyPanel").scrollIntoView({behavior:"smooth",block:"start"});}else openMemberPage("penaltyPanel");});
$("closePenaltyHistoryBtn").addEventListener("click",()=>{if(currentProfile?.role==="admin")show("penaltyPanel",false);else closeMemberPage();});

$("rescueCloseBtn")?.addEventListener("click",()=>{if(currentProfile?.role==="admin")show("rescuePanel",false);else closeMemberPage();});

$("prisonEscapeCard")?.addEventListener("click",()=>{
  const panel=$("prisonEscapePanel");if(!panel)return;
  panel.classList.remove("hidden");
  if(currentProfile?.role!=="admin")openMemberPage("prisonEscapePanel");
  else gamesView?.classList.add("games-page-game-open");
  requestAnimationFrame(()=>window.initPrisonEscapeGame?.());
});
$("closePrisonEscapeBtn")?.addEventListener("click",()=>{
  window.stopPrisonEscapeGame?.();
  $("prisonEscapePanel")?.classList.remove("prison-fullscreen-active");
  if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(()=>{});
  if(currentProfile?.role==="admin"){show("prisonEscapePanel",false);gamesView?.classList.remove("games-page-game-open");}
  else closeMemberPage();
});

$("rescueHeroCard").addEventListener("click",()=>{
  const panel=$("rescuePanel");if(!panel)return;
  panel.classList.remove("hidden");
  if(currentProfile?.role!=="admin")openMemberPage("rescuePanel");
  requestAnimationFrame(()=>panel.scrollIntoView({behavior:"smooth",block:"start"}));
});
$("snakeGameCard").addEventListener("click",()=>{
  if(currentProfile?.role==="admin") show("snakeGamePanel",true);
  else openMemberPage("snakeGamePanel");
  $("snakeGamePanel").scrollIntoView({behavior:"smooth",block:"start"});
  requestAnimationFrame(()=>{window.renderSnakeBoard?.();setTimeout(()=>window.renderSnakeBoard?.(),250);});
});
$("closeSnakeGameBtn").addEventListener("click",()=>{
  if(currentProfile?.role==="admin") show("snakeGamePanel",false);
  else closeMemberPage();
});
$("tapTapCard").addEventListener("click",(event)=>{
  event.preventDefault();
  const panel=$("tapTapPanel");
  if(!panel){console.error("TAP TAP panel tsy hita.");return;}
  panel.classList.remove("hidden");
  if(currentProfile?.role!=="admin"){
    const opened=openMemberPage("tapTapPanel");
    if(!opened){
      document.querySelectorAll("#appView > *").forEach(el=>{if(el!==panel)el.classList.add("member-page-away");});
      $("appView")?.classList.add("member-page-open");
    }
  }
  panel.classList.remove("hidden");
  // Vakio ny solde vao miseho ny pejy TAP TAP.
  if(window.roscaTapTapRefreshBalance)window.roscaTapTapRefreshBalance();
  requestAnimationFrame(()=>panel.scrollIntoView({behavior:"smooth",block:"start"}));
});
$("closeTapTapBtn").addEventListener("click",()=>{
  if(currentProfile?.role==="admin") show("tapTapPanel",false);
  else closeMemberPage();
});
$("challengeCard").addEventListener("click",async()=>{
  if(currentProfile?.role==="admin")show("challengePanel",true);else openMemberPage("challengePanel");
  await loadChallengeData();
  $("challengePanel").scrollIntoView({behavior:"smooth",block:"start"});
});
$("closeChallengeBtn").addEventListener("click",()=>{if(currentProfile?.role==="admin")show("challengePanel",false);else closeMemberPage();});
$("holdingsWingsCard").addEventListener("click",async()=>{
  if(currentProfile?.role==="admin")show("holdingsWingsPanel",true);else openMemberPage("holdingsWingsPanel");
  await loadHoldingsWingsHistory(currentMember);
  $("holdingsWingsPanel").scrollIntoView({behavior:"smooth",block:"start"});
});
$("closeHoldingsWingsBtn").addEventListener("click",()=>{if(currentProfile?.role==="admin")show("holdingsWingsPanel",false);else closeMemberPage();});

function openMiningBonusPage(){
  const panel=$("miningBonusPanel");
  panel.hidden=false;
  panel.classList.remove("hidden");
  if(currentProfile?.role!=="admin") openMemberPage("miningBonusPanel");
  panel.scrollIntoView({behavior:"smooth",block:"start"});
}
function closeMiningBonusPage(){
  const panel=$("miningBonusPanel");
  panel.hidden=true;
  panel.classList.add("hidden");
  if(currentProfile?.role!=="admin") closeMemberPage();
  else window.scrollTo({top:0,behavior:"smooth"});
}
$("miningCard").addEventListener("click",e=>{
  if(e.target.closest("#miningSoundBtn")) return;
  openMiningBonusPage();
});
$("miningCard").addEventListener("keydown",e=>{
  if(e.target.closest("#miningSoundBtn")) return;
  if(e.key==="Enter" || e.key===" "){e.preventDefault();openMiningBonusPage();}
});
$("closeMiningBonusBtn").addEventListener("click",e=>{
  e.preventDefault();
  e.stopPropagation();
  closeMiningBonusPage();
});
$("activateMiningBonusBtn").addEventListener("click",async()=>{
  const button=$("activateMiningBonusBtn");
  if(!currentUser || !currentMember || String(currentMember.status).toLowerCase()!=="active") return;
  button.disabled=true;
  msg("miningBonusInfo","Activation du bonus en cours...");
  try{
    const {data,error}=await db.rpc("activate_referral_mining");
    if(error) throw error;
    if(data?.error==="no_active_referrals"){
      msg("miningBonusInfo","Tsy mbola manana filleul ACTIVE ianao. Rehefa misy dia afaka manetsika ny bonus.");
    }else if(data?.error==="bonus_already_active"){
      msg("miningBonusInfo","Efa mandeha ny bonus parrainage-nao. Mbola tsy tapitra ny 24 ora.");
    }else if(data?.success){
      msg("miningBonusInfo","Vo activation! Filleul ACTIVE voaisa: "+Number(data.referral_count||0)+". Miasa mandritra ny 24 ora ny bonus.");
      await loadMemberData();
    }else{
      msg("miningBonusInfo","Tsy nahomby ny activation. Havaozy ny pejy ary andramo indray.",true);
    }
  }catch(error){
    msg("miningBonusInfo","Erreur activation: "+(error?.message||String(error)),true);
  }finally{
    button.disabled=false;
  }
});
$("openDepositBtn").addEventListener("click",()=>{if(currentProfile?.role==="admin"){show("transactionForms",true);show("depositPanel",true);show("withdrawPanel",false);show("historyPanel",false);}else openMemberPage("transactionForms","depositPanel");});
$("openWithdrawBtn").addEventListener("click",()=>{if(currentProfile?.role==="admin"){show("transactionForms",true);show("depositPanel",false);show("withdrawPanel",true);show("historyPanel",false);}else openMemberPage("transactionForms","withdrawPanel");});
$("openHistoryBtn").addEventListener("click",()=>{if(currentProfile?.role==="admin"){show("transactionForms",false);show("historyPanel",true);}else openMemberPage("historyPanel");});
document.querySelectorAll("[data-close-forms]").forEach(b=>b.addEventListener("click",()=>{if(currentProfile?.role==="admin")show("transactionForms",false);else closeMemberPage();}));

let currentLudoRoomId = null;
let ludoChatChannel = null;
let ludoChatChannelRoomId = null;
let ludoRoomMembers = [];
let ludoGameSnapshot = null;
let ludoLastDiceRoomId = null;
let ludoLastDiceValue = null;
let ludoBoardBusy = false;
let ludoStatePoller = null;
let ludoStateLoading = false;
let ludoStateRequestId = 0;
let ludoHistoryCacheRoomId = null;
let ludoHistoryCache = [];
let ludoHistoryLastFetchedAt = 0;
let ludoPlayerMetaCacheRoomId = null;
let ludoPlayerMetaCache = { participation: {}, balances: {} };
let ludoAvatarCacheRoomId=null;
let ludoAvatarCache=new Map();
let ludoPlayerMetaLastFetchedAt = 0;


const LUDO_TRACK = [
  [6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],
  [1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],
  [8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],
  [14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],
  [8,1],[8,0],[7,0],[6,0]
];
const LUDO_HOME_LANES = {
  1:[[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
  2:[[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
  3:[[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]],
  4:[[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]]
};
const LUDO_YARDS = {
  1:[[2,2],[2,4],[4,2],[4,4]],
  2:[[2,10],[2,12],[4,10],[4,12]],
  3:[[10,10],[10,12],[12,10],[12,12]],
  4:[[10,2],[10,4],[12,2],[12,4]]
};
const LUDO_COLORS = {1:"red",2:"green",3:"yellow",4:"blue"};

function ludoCoord(seat,pos,index){
  if(pos===-1) return LUDO_YARDS[seat]?.[index] || [7,7];
  // Position 51 enters the colored home lane directly; position 56 is the center finish.
  if(pos===56) return [7,7];
  if(pos>=51) return LUDO_HOME_LANES[seat]?.[Math.min(4,pos-51)] || [7,7];
  return LUDO_TRACK[((seat-1)*13+pos)%52] || [7,7];
}
function animateLudoPawnPath(pawn,seat,oldPos,newPos,index){
  if(!pawn || Number(oldPos)===Number(newPos)) return;
  const steps=[];
  if(Number(oldPos)<0){ steps.push(Number(newPos)); }
  else if(Number(newPos)>Number(oldPos) && Number(newPos)<=56){
    for(let p=Number(oldPos)+1;p<=Number(newPos);p++) steps.push(p);
  }else{ steps.push(Number(newPos)); }
  const board=$("ludoBoard");
  if(!board || !steps.length) return;
  const finalCoord=ludoCoord(seat,Number(newPos),index);
  const cellSize=board.clientWidth/15;
  const keyframes=[];
  const startCoord=Number(oldPos)<0?(LUDO_YARDS[seat]?.[index]||finalCoord):ludoCoord(seat,Number(oldPos),index);
  keyframes.push({transform:`translate(${(startCoord[1]-finalCoord[1])*cellSize}px, ${(startCoord[0]-finalCoord[0])*cellSize}px) scale(.78)`});
  steps.forEach((pos,i)=>{
    const coord=ludoCoord(seat,pos,index);
    keyframes.push({transform:`translate(${(coord[1]-finalCoord[1])*cellSize}px, ${(coord[0]-finalCoord[0])*cellSize}px) scale(${i===steps.length-1?1:.86})`});
  });
  keyframes.push({transform:"translate(0,0) scale(1)"});
  pawn.animate(keyframes,{duration:Math.min(360,Math.max(120,steps.length*36)),easing:"ease-out"});
}
function renderLudoActionFeed(players,moves){
  const host=$("ludoActionFeed");
  if(!host) return;
  const names=new Map((players||[]).map(p=>[Number(p.seat_number),p.full_name||(p.is_bot?"BOT":"Seat "+p.seat_number)]));
  const rows=(moves||[]).slice().reverse();
  if(!rows.length){host.innerHTML='<p class="muted">Mbola tsy misy hetsika.</p>';return;}
  host.innerHTML=rows.map(m=>{
    const d=m.move_data||{};
    const seat=Number(d.seat);
    const who=esc(names.get(seat)||(seat===2?"BOT":"Seat "+seat));
    const dice=d.dice==null?"":(' · 🎲 '+esc(String(d.dice)));
    let detail='Nanao hetsika';
    if(d.passed_turn) detail='Tsy nisy pion azo afindra — nifindra ny tour';
    else if(d.pawn_index!=null) detail='Pion '+(Number(d.pawn_index)+1)+' : '+(d.old_position<0?'Yard':('case '+d.old_position))+' → case '+d.new_position;
    else if(d.action==='move') detail='Namindra pion';
    if(Number(d.captured_count||0)>0) detail+=' · naka pion '+Number(d.captured_count);
    if(d.extra_turn) detail+=' · tour fanampiny';
    const time=new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'});
    return '<div class="ludo-action-item"><strong>'+who+'</strong><span>'+esc(detail)+dice+'</span><small>'+esc(time)+'</small></div>';
  }).join("")
}
function renderLudoDiceHistory(players, moves, roundNumber, readError = null) {
  const host = $("ludoDiceHistory");
  if (!host) return;

  const parseMoveData = (move) => {
    let d = move?.move_data || {};
    if (typeof d === "string") {
      try { d = JSON.parse(d); } catch (_) { d = {}; }
    }
    return d;
  };

  const rollRows = (moves || [])
    .map(m => ({ ...m, parsedData: parseMoveData(m) }))
    .filter(m =>
      m.parsedData.action === "roll" &&
      m.parsedData.seat != null &&
      m.parsedData.dice != null
    )
    .sort((a, b) => {
      const byRound = Number(b.round_number || 0) - Number(a.round_number || 0);
      if (byRound !== 0) return byRound;
      const byMove = Number(b.move_number || 0) - Number(a.move_number || 0);
      if (byMove !== 0) return byMove;
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });

  let html =
    '<div class="ludo-dice-history-head">' +
      '<strong>🎲 5 derniers tirages</strong>' +
      '<small>Lalao manontolo</small>' +
    '</div>';

  if (readError) {
    host.innerHTML = html +
      '<p class="error">Tsy afaka mamaky ny tirage: ' +
      esc(readError) + '</p>';
    return;
  }

  if (!players || !players.length) {
    host.innerHTML = html +
      '<p class="muted">Tsy mbola misy mpilalao.</p>';
    return;
  }

  // Lokoina ny chiffre fotsiny: tirage mifanesy an'ny seat iray = loko iray.
  // Ny fanisana dia atao amin'ny filaharana taloha -> vaovao, fa tsy ovaina ny tableau.
  const sequenceColors = ["red", "green", "violet"];
  const sequenceCounts = new Map();
  let previousSeat = null;
  [...rollRows].reverse().forEach(m => {
    const seat = Number(m.parsedData.seat);
    if (seat !== previousSeat) {
      sequenceCounts.set(seat, (sequenceCounts.get(seat) || 0) + 1);
    }
    const sequenceIndex = Math.max(0, (sequenceCounts.get(seat) || 1) - 1);
    m.sequenceColor = sequenceColors[sequenceIndex % sequenceColors.length];
    previousSeat = seat;
  });

  // Mpilalao iray = andalana iray, miaraka amin'ny tirage 5 farany nataony.
  const grouped = new Map();
  rollRows.forEach(m => {
    const seat = Number(m.parsedData.seat);
    if (!grouped.has(seat)) grouped.set(seat, []);
    const playerRolls = grouped.get(seat);
    if (playerRolls.length < 5) playerRolls.push(m);
  });

  const playerGroups = Array.from(grouped.entries())
    .map(([seat, rolls]) => ({
      seat,
      rolls,
      latestMove: rolls[0]
    }))
    // Filaharana raikitra araka ny seat: tsy mihetsika rehefa misy manao tirage.
    .sort((a, b) => a.seat - b.seat);

  if (!playerGroups.length) {
    host.innerHTML = html +
      '<p class="muted">Mbola tsy nisy tirage.</p>';
    return;
  }

  html += '<div class="ludo-dice-history-grid">';
  playerGroups.forEach((group, index) => {
    const seat = group.seat;
    const player = players.find(p => Number(p.seat_number) === seat);
    const who = esc(
      player?.full_name || (player?.is_bot ? "BOT" : "Seat " + seat)
    );
    const latestTime = group.latestMove.created_at
      ? new Date(group.latestMove.created_at).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit"
        })
      : "";
    const diceChips = group.rolls.map(m =>
      '<span class="ludo-dice-history-chip">🎲 <b class="ludo-dice-history-number ' +
        esc(m.sequenceColor || "red") + '">' + esc(String(m.parsedData.dice)) + '</b></span>'
    ).join("");

    html +=
      '<div class="ludo-dice-history-player ' + (LUDO_COLORS[seat] || "red") + '">' +
        '<strong>' + String(index + 1) + '. ' + who +
          (player?.is_bot ? ' · BOT' : '') + '</strong>' +
        '<div class="ludo-dice-history-rolls">' +
          diceChips +
          (latestTime ? '<small>' + esc(latestTime) + '</small>' : '') +
        '</div>' +
      '</div>';
  });

  html += '</div>';
  host.innerHTML = html;
}
function renderLudoBoard(snapshot,previousSnapshot=null){
  const board=$("ludoBoard");
  if(!board) return;
  if(!snapshot?.state){
    $("ludoParticipationControls")?.classList.add("hidden");
    board.innerHTML='<p class="muted ludo-board-empty">Miandry ny hanombohan’ny lalao...</p>';
    $("ludoDiceValue").textContent="–";
    $("ludoTurnInfo").textContent=snapshot?.status==="waiting"?"Miandry mpilalao":"Tsy misy lalao";
    $("ludoRollBtn").disabled=true;
    return;
  }
  const state=snapshot.state;
  // Filaharana raikitra araka ny seat_number, na dia miova aza ny current turn.
  const players=[...(snapshot.players||[])].sort((a,b)=>Number(a.seat_number)-Number(b.seat_number));
  const ownPlayer=players.find(p=>p.member_id===currentMember?.id);
  const ownSeat=ownPlayer?.seat_number;
  const ownStatus=String(ownPlayer?.participation_status||"active").toLowerCase();
  const myTurn=Number(state.current_turn_seat)===Number(ownSeat);
 console.log("LUDO DEBUG", {
  currentMemberId: currentMember?.id,
  ownPlayerId: ownPlayer?.member_id,
  ownSeat,
  currentTurnSeat: state.current_turn_seat,
  myTurn,
  diceRolled: state.dice_rolled,
  roomStatus: snapshot.status,
  boardBusy: ludoBoardBusy
});
  const participationControls=$("ludoParticipationControls");
  if(participationControls) participationControls.classList.remove("hidden");
  const participationStatus=$("ludoParticipationStatus");
  if(participationStatus) participationStatus.textContent=
    ownStatus==="paused"?"⏸ PAUSE — Miandry PLAY ianao.":
    ownStatus==="off"?"⛔ OFF — Tsy afaka miverina amin’ity partie ity ianao.":
    "ACTIVE — Afaka milalao ianao.";
  const pauseButton=$("ludoPauseBtn");
  const playButton=$("ludoPlayBtn");
  const offButton=$("ludoOffBtn");
  if(pauseButton) pauseButton.classList.toggle("hidden",ownStatus!=="active");
  if(playButton) playButton.classList.toggle("hidden",ownStatus!=="paused");
  if(offButton) offButton.classList.toggle("hidden",ownStatus==="off");
  const cells=[];
  const safeTrack=[8,21,33,46];
  for(let r=0;r<15;r++) for(let c=0;c<15;c++){
    let base="";
    if(r<6&&c<6) base="yard-red";
    else if(r<6&&c>8) base="yard-green";
    else if(r>8&&c>8) base="yard-yellow";
    else if(r>8&&c<6) base="yard-blue";
    const inYard=(r<6&&c<6)||(r<6&&c>8)||(r>8&&c>8)||(r>8&&c<6);
    const innerYard=inYard&&((r>=1&&r<=4&&(c<=4||c>=10))||(c>=1&&c<=4&&(r>=10&&r<=13))||(c>=10&&c<=13&&(r>=10&&r<=13)));
    const trackIndex=LUDO_TRACK.findIndex(([rr,cc])=>rr===r&&cc===c);
    const laneSeat=Object.entries(LUDO_HOME_LANES).find(([s,coords])=>coords.some(([rr,cc])=>rr===r&&cc===c))?.[0];
    // Hide the two excess outer-left tiles explicitly marked by the user.
    // Keep LUDO_TRACK coordinates unchanged so pawn movement/history are preserved.
    const userMarkedExcessTile=(c===0&&(r===4||r===5)&&trackIndex<0); // never hide a real pawn-track coordinate
    // No decorative filler tiles: render only real track and home-lane squares.
    // Keep every coordinate in LUDO_TRACK visible as a real square.
    // Outer-track squares stay white even when they pass through a colored yard quadrant.
    if(trackIndex>=0) base="";
    let cls="ludo-cell "+base;
    if(r===7&&c===14) cls+=" entry-yellow";
    // A real track coordinate inside the yard must stay an opaque white tile.
    // Apply transparent yard-inner styling only to non-track yard decoration.
    if(innerYard&&trackIndex<0) cls+=" yard-inner";
    if(trackIndex>=0) cls+=" track"+(safeTrack.includes(trackIndex)?" safe":"");
    if(laneSeat) cls+=" lane lane-"+laneSeat;
    if(r===6&&c===1) cls+=" start-red";
    if(r===1&&c===8) cls+=" start-green";
    if(r===8&&c===13) cls+=" start-yellow";
    if(r===13&&c===6) cls+=" start-blue";

    // Build all four arms as complete 3-by-6 tile grids, matching the blue reference arms.
    const inHorizontalArm=(r>=6&&r<=8&&((c>=0&&c<=5)||(c>=9&&c<=14)));
    const inVerticalArm=(c>=6&&c<=8&&((r>=0&&r<=5)||(r>=9&&r<=14)));
    if(userMarkedExcessTile) continue;
    if(trackIndex<0&&!laneSeat&&!inHorizontalArm&&!inVerticalArm) continue;
    // Missing outer white squares are decorative track tiles, not pawn path coordinates.
    if(trackIndex<0&&!laneSeat&&(inHorizontalArm||inVerticalArm)) cls+=" track";
    // The yellow entry outer tile is white like the other track squares.
    if(r===7&&c===14) cls+=" entry-yellow";
    cells.push('<div class="'+cls+'" style="grid-row:'+(r+1)+';grid-column:'+(c+1)+'"></div>');
  }
  const homes='<div class="ludo-home home-red"><i></i><i></i><i></i><i></i></div>'+
    '<div class="ludo-home home-green"><i></i><i></i><i></i><i></i></div>'+
    '<div class="ludo-home home-yellow"><i></i><i></i><i></i><i></i></div>'+
    '<div class="ludo-home home-blue"><i></i><i></i><i></i><i></i></div>';
  const balances=snapshot.virtualBalances||{};
  const balanceStrip='<div class="ludo-player-balances">'+players.map(p=>{
    const seat=Number(p.seat_number);
    const amount=balances[p.member_id];
    const shown=amount==null?"—":Number(amount).toLocaleString("fr-FR");
    return '<div class="ludo-player-balance '+(LUDO_COLORS[seat]||"red")+'"><strong class="game-chat-author">'+profileAvatarHtml(ludoAvatarCache.get(p.member_id),p.full_name||("Seat "+seat))+esc(p.full_name||("Seat "+seat))+'</strong><span>🪙 '+shown+' SC</span></div>';
  }).join("")+'</div>';
  board.innerHTML=cells.join("")+homes+'<div class="ludo-center" aria-hidden="true"><span class="center-red"></span><span class="center-green"></span><span class="center-yellow"></span><span class="center-blue"></span></div>';
  const balanceHost=$("ludoPlayerBalances");
  if(balanceHost) balanceHost.innerHTML=balanceStrip;
  players.forEach(player=>{
    const seat=Number(player.seat_number);
    const positions=state.pawns?.[String(seat)]?.pawns||[-1,-1,-1,-1];
    positions.forEach((pos,index)=>{
      const [r,c]=ludoCoord(seat,Number(pos),index);
      const pawn=document.createElement("button");
      pawn.type="button";
      pawn.className="ludo-pawn "+(LUDO_COLORS[seat]||"red");
      pawn.setAttribute("aria-label","Pion "+(index+1)+" de "+(player.full_name||("Seat "+seat)));
      const pawnGradients={1:["#ff9a9e","#ed1c2b","#8f0712"],2:["#a7f3b0","#08a84a","#075c2c"],3:["#fff39a","#ffd51b","#a87800"],4:["#8de2ff","#159bd7","#07518a"]};
      const pg=pawnGradients[seat]||pawnGradients[1];
      const gid="pawn-gradient-"+seat+"-"+index;
      pawn.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><defs><linearGradient id="'+gid+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+pg[0]+'"/><stop offset=".48" stop-color="'+pg[1]+'"/><stop offset="1" stop-color="'+pg[2]+'"/></linearGradient></defs><ellipse cx="50" cy="85" rx="31" ry="10" fill="'+pg[2]+'" opacity=".55"/><path class="pawn-shape" fill="url(#'+gid+')" d="M50 5C32 5 21 19 23 35c1 11 8 19 19 23L13 80c-5 7 0 15 9 15h56c9 0 14-8 9-15L58 58c11-4 18-12 19-23C79 19 68 5 50 5Z"/><ellipse cx="50" cy="29" rx="17" ry="19" fill="white" opacity=".18"/><path d="M35 17c-6 8-5 19 1 25" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/><path d="M25 79h50" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/></svg>';
      pawn.style.gridRow=String(r+1);
      pawn.style.gridColumn=String(c+1);
      pawn.title=(player.full_name||("Seat "+seat))+" · pion "+(index+1)+" · position "+pos;
      pawn.dataset.pawnIndex=String(index);
      pawn.dataset.seat=String(seat);
      const isMyPawn=seat===Number(ownSeat);
      pawn.disabled=!myTurn||!isMyPawn||!state.dice_rolled||ludoBoardBusy;
      pawn.style.pointerEvents=isMyPawn&&myTurn?"auto":"none";
      pawn.style.zIndex=isMyPawn?"5":"3";
      pawn.addEventListener("click",()=>{if(isMyPawn&&myTurn) moveLudoPawn(index);});
      board.appendChild(pawn);
      const oldPos=previousSnapshot?.state?.pawns?.[String(seat)]?.pawns?.[index];
      if(oldPos!==undefined && Number(oldPos)!==Number(pos)) animateLudoPawnPath(pawn,seat,Number(oldPos),Number(pos),index);
    });
  });
  const stackGroups=new Map();
  board.querySelectorAll('.ludo-pawn').forEach(pawn=>{
    const key=pawn.style.gridRow+'|'+pawn.style.gridColumn;
    if(!stackGroups.has(key)) stackGroups.set(key,[]);
    stackGroups.get(key).push(pawn);
  });
  stackGroups.forEach(group=>{
    const count=group.length;
    if(count<2) return;
    const size=count===2?68:count===3?58:50;
    const offsets=count===2?[[-17,0],[17,0]]:count===3?[[-15,-13],[15,-13],[0,15]]:[[-15,-15],[15,-15],[-15,15],[15,15]];
    group.forEach((pawn,i)=>{
      pawn.style.width=size+'%'; pawn.style.height=size+'%';
      pawn.style.translate=offsets[i][0]+'% '+offsets[i][1]+'%';
      pawn.style.zIndex=String(8+i);
    });
  });
  const shownDiceValue = state.dice_value != null
    ? state.dice_value
    : (ludoLastDiceRoomId === currentLudoRoomId ? ludoLastDiceValue : null);
  $("ludoDiceValue").textContent=shownDiceValue==null?"–":String(shownDiceValue);
  const winnerPlayer=players.find(p=>{
    const pp=state.pawns?.[String(p.seat_number)]?.pawns||[];
    return pp.length===4 && pp.every(pos=>Number(pos)===56);
  });
  const winnerPanel=$("ludoWinnerPanel");
  const winnerSeat=winnerPlayer?Number(winnerPlayer.seat_number):null;
  if(winnerPanel){
    const hasWinner=snapshot.status==="completed";
    winnerPanel.classList.toggle("hidden",!hasWinner);
    if(hasWinner){
      $("ludoWinnerTitle").textContent="🏆 WIN !";
      $("ludoWinnerName").textContent=winnerPlayer?.full_name||(winnerPlayer?.is_bot?"BOT MASTER":"Vainqueur");
    }
  }
  if(snapshot.status==="completed" && winnerSeat){
    const crown=document.createElement("div");
    crown.className="ludo-board-winner-crown";
    crown.innerHTML='<span aria-hidden="true">👑</span><strong>WIN</strong>';
    const crownCell={1:[4,4],2:[4,12],3:[12,12],4:[12,4]}[winnerSeat]||[8,8];
    crown.style.gridRow=String(crownCell[0]);
    crown.style.gridColumn=String(crownCell[1]);
    board.appendChild(crown);
  }
  const active=players.find(p=>Number(p.seat_number)===Number(state.current_turn_seat));
  $("ludoTurnInfo").textContent="Tour: "+(active?.full_name||(active?.is_bot?"BOT":"Seat "+state.current_turn_seat))+" — Miandry";
  $("ludoRollBtn").disabled=!myTurn||Boolean(state.dice_rolled)||ludoBoardBusy||snapshot.status!=="playing";
}
async function loadLudoGameState(force = false) {
  if (!currentLudoRoomId) {
    renderLudoBoard(null);
    return;
  }

  // Ny polling mandeha isaky ny segondra dia tsy tokony hanakana ny
  // famakiana vaovao avy hatrany aorian'ny tirage na hetsika iray.
  if (ludoStateLoading && !force) return;

  const roomId = currentLudoRoomId;
  const requestId = ++ludoStateRequestId;

  try {
    ludoStateLoading = true;

    const { data, error } = await db.rpc(
      "get_ludo_game_state",
      { p_room_id: roomId }
    );

    if (error) throw error;

    if (roomId !== currentLudoRoomId || requestId !== ludoStateRequestId) return;

    const players = data?.players || [];
    const playerIds = players.map(p => p.member_id).filter(Boolean);
    if(ludoAvatarCacheRoomId!==roomId){
      try{ludoAvatarCache=await getMemberAvatarMap(playerIds);ludoAvatarCacheRoomId=roomId;}
      catch(avatarError){console.warn("Ludo avatars:",avatarError.message||avatarError);ludoAvatarCache=new Map();}
    }

    // Ny état an'ny lalao ihany no vakiana matetika. Ny participation sy solde
    // dia cache-na 10s mba tsy hanao requêtes fanampiny isaky ny polling.
    const refreshPlayerMeta =
      ludoPlayerMetaCacheRoomId !== roomId ||
      Date.now() - ludoPlayerMetaLastFetchedAt >= 10000;

    if (refreshPlayerMeta) {
      const [participationResult, walletResult] = await Promise.all([
        db.from("ludo_room_players")
          .select("member_id,seat_number,is_bot,participation_status")
          .eq("room_id", roomId),
        playerIds.length
          ? db.from("ludo_virtual_balances")
              .select("member_id,balance_sc")
              .in("member_id", playerIds)
          : Promise.resolve({ data: [], error: null })
      ]);

      const participation = {};
      if (!participationResult.error) {
        (participationResult.data || [])
          .filter(p => !p.is_bot && p.member_id)
          .forEach(p => { participation[p.member_id] = p.participation_status; });
      } else {
        console.warn("Ludo participation not readable:", participationResult.error.message);
      }

      const balances = {};
      if (!walletResult.error) {
        (walletResult.data || []).forEach(w => {
          balances[w.member_id] = Number(w.balance_sc || 0);
        });
      } else {
        console.warn("Ludo virtual balances not readable:", walletResult.error.message);
      }

      ludoPlayerMetaCacheRoomId = roomId;
      ludoPlayerMetaCache = { participation, balances };
      ludoPlayerMetaLastFetchedAt = Date.now();
    }

    data.players = (data.players || []).map(p => ({
      ...p,
      participation_status: ludoPlayerMetaCache.participation[p.member_id] || p.participation_status || "active"
    }));
    const virtualBalances = { ...ludoPlayerMetaCache.balances };

    if (roomId !== currentLudoRoomId || requestId !== ludoStateRequestId) return;

    data.virtualBalances = virtualBalances;

    const previous = ludoGameSnapshot;
    ludoGameSnapshot = data;

    renderLudoBoard(data, previous);
    const roundNumber = Number(data?.state?.round_number || 1);

    // Tsy alaina isaky ny segondra intsony ny historique feno.
    // Havaozina rehefa misy action force (tirage/mouvement), na indray mandeha isaky ny 15s.
    let moves = ludoHistoryCacheRoomId === roomId ? ludoHistoryCache : [];
    let moveError = null;
    const refreshHistory =
      ludoHistoryCacheRoomId !== roomId ||
      Date.now() - ludoHistoryLastFetchedAt >= 15000;

    if (refreshHistory) {
      const freshMoves = [];
      let moveOffset = 0;

      while (true) {
        const { data: page, error } = await db
          .from("ludo_moves")
          .select("round_number,move_number,move_data,created_at")
          .eq("room_id", roomId)
          .order("round_number", { ascending: false })
          .order("move_number", { ascending: false })
          .range(moveOffset, moveOffset + 999);

        if (error) {
          moveError = error;
          break;
        }

        freshMoves.push(...(page || []));
        if (!page || page.length < 1000) break;
        moveOffset += 1000;
      }

      if (!moveError) {
        moves = freshMoves;
        ludoHistoryCacheRoomId = roomId;
        ludoHistoryCache = freshMoves;
        ludoHistoryLastFetchedAt = Date.now();
      }
    }

    if (roomId !== currentLudoRoomId || requestId !== ludoStateRequestId) return;

    if (moveError) {
      console.error("Ludo moves read error:", moveError);
      renderLudoDiceHistory(players, moves, roundNumber, moveError.message);
      // Aza ajanona ny affichage an'ny plateau raha tsy afaka mamaky historique.
    }

    // Ny action feed dia mijanona amin'ny manche ankehitriny; ny dice history kosa manerana ny lalao.
    if (!moveError) {
      renderLudoActionFeed(
        players,
        moves.filter(m => Number(m.round_number) === roundNumber)
      );

      renderLudoDiceHistory(
        players,
        moves,
        roundNumber
      );
    }

  } catch (error) {
    console.error("Ludo game state error:", error);

    if (roomId === currentLudoRoomId) {
      $("ludoBoard").innerHTML =
        '<p class="error ludo-board-empty">' +
        'Tsy afaka mamaky ny lalao: ' +
        esc(error?.message || String(error)) +
        '</p>';
    }

  } finally {
    if (requestId === ludoStateRequestId) ludoStateLoading = false;
  }
}
async function setLudoParticipationStatus(status, roomId=currentLudoRoomId, options={}){
  if(!roomId || ludoStatusBusy) return;
  if(!["paused","active","off"].includes(status)) return;
  if(status==="off" && !options.skipConfirm &&
     !window.confirm("Hiala tanteraka amin'ity partie ity ve ianao? Tsy afaka miverina ary tsy mahazo loka intsony.")) return;
  ludoStatusBusy=true;
  ["ludoPauseBtn","ludoPlayBtn","ludoOffBtn"].forEach(id=>{const b=$(id);if(b)b.disabled=true;});
  const labels={paused:"PAUSE",active:"PLAY",off:"OFF"};
  try{
    const {data,error}=await db.rpc("set_ludo_player_status",{
      p_room_id:roomId,
      p_status:status
    });
    if(error) throw error;
    if(data?.error) throw new Error(data.message||data.error);
    ludoPlayerMetaLastFetchedAt = 0;
    if(status==="off"){
      if(roomId===currentLudoRoomId){
        currentLudoRoomId=null;
        ludoGameSnapshot=null;
        $("ludoRoomSelect").value="";
        renderLudoBoard(null);
        await loadLudoRoomMembers();
        await loadLudoChat();
      }
      const actorName=String(currentMember?.full_name||"Mpilalao");
      msg("ludoParticipationMsg",actorName+" niala tamin'ny room. (OFF)");
      await loadLudoRooms();
    }else{
      const actorName=String(currentMember?.full_name||"Mpilalao");
      msg("ludoParticipationMsg",
        status==="paused"
          ? actorName+" nanao PAUSE tao amin'ny room."
          : actorName+" niverina PLAY tao amin'ny room.");
      await loadLudoGameState(true);
      await loadLudoRooms();
    }
  }catch(error){
    msg("ludoParticipationMsg","Tsy nahomby ny "+labels[status]+": "+(error?.message||String(error)),true);
  }finally{
    ludoStatusBusy=false;
    ["ludoPauseBtn","ludoPlayBtn","ludoOffBtn"].forEach(id=>{const b=$(id);if(b)b.disabled=false;});
  }
}
let ludoStatusBusy=false;

async function rollLudoDice(){
  if(!currentLudoRoomId||ludoBoardBusy) return;
  ludoBoardBusy=true;
  const roomId=currentLudoRoomId;
  const rollButton=$("ludoRollBtn");
  const diceDisplay=$("ludoDiceValue");
  const diceStatus=$("ludoDiceStatus");
  if(rollButton) rollButton.disabled=true;
  if(diceStatus) diceStatus.textContent="Manao tirage...";
  if(diceDisplay){
    diceDisplay.textContent="🎲";
    diceDisplay.animate?.(
      [{transform:"rotate(0deg) scale(1)"},{transform:"rotate(180deg) scale(1.18)"},{transform:"rotate(360deg) scale(1)"}],
      {duration:420,iterations:Infinity}
    );
  }
  try{
    const {data,error}=await db.rpc("roll_ludo_dice",{p_room_id:roomId});
    if(error) throw error;
    const rolledValue=Number(data);
    if(!Number.isInteger(rolledValue)||rolledValue<1||rolledValue>6){
      throw new Error("Valin'ny dés tsy ara-dalàna: "+String(data));
    }
    ludoLastDiceRoomId=roomId;
    ludoLastDiceValue=rolledValue;
    diceDisplay && (diceDisplay.textContent=String(rolledValue));
    diceStatus && (diceStatus.textContent="Isa azo: "+rolledValue);
    msg("ludoSocialMsg","Nahazo "+rolledValue+" tamin'ny dés.");
    diceDisplay?.getAnimations?.().forEach(animation=>animation.cancel());
    // Ny hafatra sy ny isa dia efa aseho; tohizana misaraka ny fanavaozana ny plateau.
    try{
      await loadLudoGameState(true);
    }catch(refreshError){
      console.warn("Ludo state refresh after dice:",refreshError);
    }
    if(roomId===currentLudoRoomId){
      const resultDisplay=$("ludoDiceValue");
      if(resultDisplay) resultDisplay.textContent=String(rolledValue);
      const state=ludoGameSnapshot?.state;
      if(state&&!state.dice_rolled){
        msg("ludoSocialMsg","Nahazo "+rolledValue+" ny dés, saingy tsy misy pion azo afindra. Nifindra ho azy ny tour.");
      }
    }
  }catch(error){
    const errorText=String(error?.message||error||"Erreur tsy fantatra");
    if(diceStatus) diceStatus.textContent="ERREUR: "+errorText;
    msg("ludoSocialMsg","Erreur dés: "+errorText,true);
    console.error("LUDO DICE RPC ERROR",error);
  }finally{
    diceDisplay?.getAnimations?.().forEach(animation=>animation.cancel());
    ludoBoardBusy=false;
    if(ludoGameSnapshot) renderLudoBoard(ludoGameSnapshot);
    if(ludoLastDiceRoomId===currentLudoRoomId&&ludoLastDiceValue!=null){
      const resultDisplay=$("ludoDiceValue");
      if(resultDisplay) resultDisplay.textContent=String(ludoLastDiceValue);
      if(diceStatus) diceStatus.textContent="Isa farany: "+ludoLastDiceValue;
    }
  }
}
async function moveLudoPawn(index){
  if(!currentLudoRoomId||ludoBoardBusy) return;
  ludoBoardBusy=true;
  if(ludoGameSnapshot) renderLudoBoard(ludoGameSnapshot);
  const ownSeat=ludoGameSnapshot?.players?.find(p=>p.member_id===currentMember?.id)?.seat_number;
  const tappedPawn=document.querySelector('.ludo-pawn[data-seat="'+Number(ownSeat)+'"][data-pawn-index="'+Number(index)+'"]');
  tappedPawn?.animate?.(
    [{transform:"scale(1)"},{transform:"scale(1.22)"},{transform:"scale(.94)"},{transform:"scale(1)"}],
    {duration:110,easing:"ease-out"}
  );
  try{
    const {data,error}=await db.rpc("move_ludo_pawn",{p_room_id:currentLudoRoomId,p_pawn_index:index});
    if(error) throw error;
    msg("ludoSocialMsg",data?.winner?"🎉 Nandresy ianao!":("Pion nafindra. Voasambotra: "+Number(data?.captured_count||0)+". "+(data?.extra_turn?"Mahazo tour fanampiny ianao!":"")));
    await loadLudoGameState(true);
  }catch(error){
    msg("ludoSocialMsg","Tsy afaka mamindra pion: "+(error?.message||String(error)),true);
  }finally{
    ludoBoardBusy=false;
    if(ludoGameSnapshot) renderLudoBoard(ludoGameSnapshot);
  }
}
$("ludoContinueBtn").addEventListener("click",async()=>{
  if(!currentLudoRoomId || ludoBoardBusy) return;
  const button=$("ludoContinueBtn");
  button.disabled=true;
  msg("ludoSocialMsg","Manomboka manche vaovao ao amin'ity room ity...");
  try{
    const {error}=await db.rpc("continue_ludo_room",{p_room_id:currentLudoRoomId});
    if(error) throw error;
    ludoGameSnapshot=null;
    await loadLudoGameState();
    msg("ludoSocialMsg","Manche vaovao natomboka! Mbola ireo mpilalao sy BOT teo ihany, ary voatahiry ny solde SC sy ny historique.");
  }catch(error){
    msg("ludoSocialMsg","Tsy afaka manohy: "+(error?.message||String(error)),true);
  }finally{button.disabled=false;}
});
$("ludoStopBtn").addEventListener("click",async()=>{
  const stoppedRoom=currentLudoRoomId;
  currentLudoRoomId=null;
  ludoGameSnapshot=null;
  $("ludoRoomSelect").value="";
  renderLudoBoard(null);
  $("ludoWinnerPanel").classList.add("hidden");
  await loadLudoRoomMembers();
  await loadLudoChat();
  msg("ludoSocialMsg","Niala tamin'ny room "+String(stoppedRoom||"").slice(0,8)+". Tsy voafafa ny tantara na ny solde SC.");
});

$("ludoRollBtn").addEventListener("click",rollLudoDice);
$("ludoPauseBtn")?.addEventListener("click",()=>setLudoParticipationStatus("paused"));
$("ludoPlayBtn")?.addEventListener("click",()=>setLudoParticipationStatus("active"));
$("ludoOffBtn")?.addEventListener("click",()=>setLudoParticipationStatus("off"));
if(ludoStatePoller) clearInterval(ludoStatePoller);
ludoStatePoller=setInterval(()=>{if(currentLudoRoomId && !ludoBoardBusy) loadLudoGameState();},1000);


async function loadLudoCrownGiftStats(){
  const sentEl=$("ludoCrownSent");
  const receivedEl=$("ludoCrownReceived");
  if(!sentEl || !receivedEl || !currentMember?.id) return;
  try{
    // Code exact confirmé dans ludo_gift_catalog : couronne
    const [{count:sent,error:sentError},{count:received,error:receivedError}]=await Promise.all([
      db.from("ludo_gift_transfers")
        .select("id",{count:"exact",head:true})
        .in("gift_code",["couronne","couronne_vip"])
        .eq("sender_member_id",currentMember.id),
      db.from("ludo_gift_transfers")
        .select("id",{count:"exact",head:true})
        .in("gift_code",["couronne","couronne_vip"])
        .eq("recipient_member_id",currentMember.id)
    ]);
    if(sentError) throw sentError;
    if(receivedError) throw receivedError;
    sentEl.textContent=Number(sent||0).toLocaleString("fr-FR");
    receivedEl.textContent=Number(received||0).toLocaleString("fr-FR");
  }catch(error){
    console.warn("Ludo crown gift history not readable:",error?.message||error);
    sentEl.textContent="—";
    receivedEl.textContent="—";
  }
}

async function loadLudoVipRecipients(){
  const target=$("ludoVipGiftRecipient");
  if(!target || !currentMember?.id) return;
  target.innerHTML='<option value="">Ampidirina ny mpikambana...</option>';
  try{
    const {data,error}=await db.rpc("get_ludo_vip_recipients");
    if(error) throw error;
    target.innerHTML='<option value="">Safidio ny mpandray Couronne VIP</option>'+
      (data||[]).map(m=>'<option value="'+esc(m.id)+'">'+esc(m.full_name||"Membre")+'</option>').join("");
    if(!data?.length) target.innerHTML='<option value="">Tsy misy mpikambana hafa</option>';
  }catch(error){
    target.innerHTML='<option value="">Tsy afaka namaky ny lisitry ny mpikambana</option>';
    console.warn("Ludo VIP crown recipients:",error?.message||error);
  }
}
async function loadLudoHeaderBalance(){
  const host=$("ludoHeaderBalance");
  if(!host) return;
  if(!currentMember?.id){
    host.textContent="Solde : — SC";
    return;
  }
  const {data,error}=await db.from("ludo_virtual_balances")
    .select("balance_sc")
    .eq("member_id",currentMember.id)
    .maybeSingle();
  if(error){
    host.textContent="Solde : — SC";
    console.warn("Ludo header balance not readable:",error.message);
    return;
  }
  const formattedBalance=Number(data?.balance_sc||0).toLocaleString("fr-FR");
  host.textContent="Solde : "+formattedBalance+" SC";
  const prisonBalance=document.getElementById("prisonEscapeBalance");
  if(prisonBalance)prisonBalance.textContent="💰 SOLDE SC : "+formattedBalance+" SC";
  await loadLudoCrownGiftStats();
  await loadLudoVipRecipients();
}

// Prison Escape: credit SC rewards through a server-side, daily-capped RPC.
// Prison Escape: charge the fixed death penalty on the server (idempotent per death).
window.penalizePrisonEscapeDeath=async function(missionNumber,deathId){
  if(!currentMember?.id)throw new Error("Midira amin'ny kaontinao aloha.");
  if(String(currentMember.status).toLowerCase()!=="active")throw new Error("Mpikambana ACTIVE ihany no iharan'ity rafitra ity.");
  const {data,error}=await db.rpc("claim_prison_escape_death_penalty",{
    p_mission_number:Number(missionNumber),
    p_death_id:deathId
  });
  if(error)throw error;
  await loadLudoHeaderBalance();
  return data;
};

window.claimPrisonEscapeReward=async function(missionNumber,claimId){
  if(!currentMember?.id)throw new Error("Midira amin'ny kaontinao aloha.");
  if(String(currentMember.status).toLowerCase()!=="active")throw new Error("Mpikambana ACTIVE ihany no mahazo valisoa SC.");
  const {data,error}=await db.rpc("claim_prison_escape_reward",{
    p_mission_number:Number(missionNumber),
    p_claim_id:claimId
  });
  if(error)throw error;
  if(data?.status==="credited")await loadLudoHeaderBalance();
  return data;
};

async function initializeLudoVirtualBalance(){
  if(!currentMember?.id || String(currentMember.status).toLowerCase()!=="active"){
    throw new Error("Mpikambana ACTIVE ihany no mahazo bonus Ludo.");
  }
  const {data,error}=await db.rpc("initialize_ludo_virtual_balance");
  if(error) throw error;
  const balance=Number(data||0);
  msg("ludoSocialMsg","Solde Ludo virtuel: "+balance.toLocaleString("fr-FR")+" SC. Bonus 5 000 SC indray mandeha ihany.");
  await loadLudoHeaderBalance();
  return balance;
}

$("ludoRefreshBtn").addEventListener("click", loadLudoRooms);
$("ludoSCRequestRefreshBtn").addEventListener("click",loadMyLudoSCRequests);


// Fangatahana SC fanampiny: wallet Ludo ihany.

async function loadLudoWithdrawalData(){
  const statusHost=$("ludoWithdrawalStatus");
  const historyHost=$("myLudoWithdrawals");
  if(!currentMember?.id || !statusHost || !historyHost) return;
  statusHost.innerHTML='<p class="muted">Ampidirina ny fepetra retrait...</p>';
  const emailInput=$("ludoWithdrawalEmail");
  if(emailInput && !emailInput.value) emailInput.value=currentUser?.email||"";
  const [{data:status,error:statusError},{data:rows,error:rowsError}]=await Promise.all([
    db.rpc("get_ludo_withdrawal_status"),
    db.from("ludo_withdrawal_requests")
      .select("id,amount_sc,amount_usdt,faucetpay_email,status,admin_message,faucetpay_tx_id,created_at,reviewed_at,paid_at")
      .eq("member_id",currentMember.id)
      .order("created_at",{ascending:false})
  ]);
  if(statusError){
    statusHost.innerHTML='<p class="error">Statut retrait: '+esc(statusError.message)+'</p>';
  }else{
    const unlocked=Boolean(status?.unlocked);
    const method=status?.unlock_method==="referrals"?"15 filleuls directs L1 ACTIVE":"20 couronnes ou Couronnes VIP (envoyées + reçues, avec au moins 1 de chaque)";
    statusHost.innerHTML=
      '<div class="ludo-withdrawal-metrics">'+
        '<div><small>Solde Ludo</small><strong>'+Number(status?.balance_sc||0).toLocaleString("fr-FR")+' SC</strong></div>'+
        '<div><small>Filleuls L1 ACTIVE</small><strong>'+Number(status?.active_l1||0)+'/15</strong></div>'+
        '<div><small>Couronnes envoyées</small><strong>'+Number(status?.crown_sent||0)+'</strong></div>'+
        '<div><small>Couronnes reçues</small><strong>'+Number(status?.crown_received||0)+'</strong></div>'+
      '</div>'+
      (unlocked
        ? '<p class="success-text">Déblocage acquis définitivement · '+esc(method)+'.</p>'
        : '<p class="muted">Premier retrait mbola mihidy. Déblocage raha mahafeno ny iray amin’ireto: 15 filleuls directs L1 ACTIVE, na 20 couronnes na Couronnes VIP total (farafahakeliny 1 nalefa sy 1 voaray).</p>');
    const form=$("ludoWithdrawalForm");
    if(form){
      form.classList.remove("hidden");
      form.dataset.withdrawalUnlocked=unlocked?"true":"false";
      const submit=form.querySelector('button[type="submit"]');
      if(submit) submit.disabled=false;
    }
  }
  if(rowsError){
    historyHost.innerHTML='<p class="error">Historique: '+esc(rowsError.message)+'</p>';
    return;
  }
  if(!rows?.length){
    historyHost.innerHTML='<p class="muted">Mbola tsy misy fangatahana retrait Ludo.</p>';
    return;
  }
  historyHost.innerHTML='<div class="table-wrap"><table><thead><tr><th>SC</th><th>USDT</th><th>Sata</th><th>FaucetPay TxID</th><th>Fanazavana Admin</th><th>Daty</th></tr></thead><tbody>'+
    rows.map(x=>'<tr><td>'+Number(x.amount_sc).toLocaleString("fr-FR")+'</td><td>'+Number(x.amount_usdt).toFixed(3)+'</td><td>'+esc(String(x.status||"").toUpperCase())+'</td><td>'+esc(x.faucetpay_tx_id||"—")+'</td><td>'+esc(x.admin_message||"—")+'</td><td>'+esc(date(x.created_at))+'</td></tr>').join("")+
    '</tbody></table></div>';
}
function updateLudoWithdrawalEstimate(){
  const amount=Number($("ludoWithdrawalAmount")?.value||0);
  const usdt=Number.isSafeInteger(amount)&&amount>0?amount/1000:0;
  const output=$("ludoWithdrawalUsdt");
  if(output) output.textContent=usdt.toFixed(3)+" USDT";
}
$("ludoWithdrawalAmount").addEventListener("input",updateLudoWithdrawalEstimate);
$("ludoWithdrawalRefreshBtn").addEventListener("click",loadLudoWithdrawalData);
let ludoWithdrawalUnlockMessageTimer=null;
$("ludoWithdrawalForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const form=e.target;
  if(!currentUser||!currentMember?.id) return;
  if(form.dataset.withdrawalUnlocked!=="true"){
    const unlockMessage="Tsy mbola nahatratra ny déblocage premier retrait ianao. Fenoy aloha ny iray amin’ireto fepetra ireto: 15 filleuls directs L1 ACTIVE, na 20 couronnes na Couronnes VIP total (farafahakeliny 1 nalefa sy 1 voaray). Tsy nalefa ny demande ary tsy nisy SC nesorina.";
    msg("ludoWithdrawalMsg",unlockMessage,true);
    if(ludoWithdrawalUnlockMessageTimer) clearTimeout(ludoWithdrawalUnlockMessageTimer);
    ludoWithdrawalUnlockMessageTimer=setTimeout(()=>{
      const messageHost=$("ludoWithdrawalMsg");
      if(messageHost && messageHost.textContent===unlockMessage){
        messageHost.textContent="";
        messageHost.classList.remove("error");
      }
      ludoWithdrawalUnlockMessageTimer=null;
    },60000);
    return;
  }
  const amount=Number($("ludoWithdrawalAmount").value);
  const email=$("ludoWithdrawalEmail").value.trim();
  if(!Number.isSafeInteger(amount)||amount<1000){
    msg("ludoWithdrawalMsg","Retrait minimum: 1 000 SC.",true);return;
  }
  if(!email){msg("ludoWithdrawalMsg","Ampidiro ny email FaucetPay.",true);return;}
  const button=form.querySelector('button[type="submit"]');
  button.disabled=true;
  msg("ludoWithdrawalMsg","Alefa ny fangatahana retrait Ludo...");
  try{
    const {data,error}=await db.rpc("request_ludo_withdrawal",{
      p_amount_sc:amount,
      p_faucetpay_email:email
    });
    if(error) throw error;
    form.reset();
    $("ludoWithdrawalEmail").value=currentUser.email||"";
    msg("ludoWithdrawalMsg","Voaray ny fangatahana: "+Number(data?.amount_sc||amount).toLocaleString("fr-FR")+" SC = "+Number(data?.amount_usdt||amount/1000).toFixed(3)+" USDT. Miandry fanamarinana Admin.");
    await loadLudoWithdrawalData();
    await loadLudoHeaderBalance();
  }catch(error){
    msg("ludoWithdrawalMsg","Tsy tafiditra ny fangatahana: "+(error?.message||String(error)),true);
  }finally{button.disabled=false;}
});

async function loadMyLudoSCRequests(){
  if(!currentMember?.id) return;
  const host=$("myLudoSCRequests");
  if(!host) return;
  host.innerHTML='<p class="muted">Ampidirina...</p>';
  const {data,error}=await db.from("ludo_sc_requests")
    .select("id,requested_sc,request_message,status,admin_message,created_at,reviewed_at")
    .eq("member_id",currentMember.id)
    .order("created_at",{ascending:false});
  if(error){host.innerHTML='<p class="error">'+esc(error.message)+'</p>';return;}
  if(!data?.length){host.innerHTML='<p class="muted">Mbola tsy nandefa fangatahana SC ianao.</p>';return;}
  host.innerHTML="<table><thead><tr><th>SC</th><th>Hafatra</th><th>Sata</th><th>Valin'ny Admin</th><th>Daty</th></tr></thead><tbody>"+
    data.map(x=>'<tr><td>'+Number(x.requested_sc).toLocaleString("fr-FR")+'</td><td>'+esc(x.request_message)+'</td><td>'+esc(x.status.toUpperCase())+'</td><td>'+esc(x.admin_message||"—")+'</td><td>'+esc(date(x.created_at))+'</td></tr>').join("")+
    "</tbody></table>";
}
$("ludoSCRequestForm").addEventListener("submit",async e=>{
  e.preventDefault();
  if(!currentUser||!currentMember?.id){msg("ludoSCRequestMsg","Midira amin'ny kaontinao aloha.",true);return;}
  const form=e.currentTarget,button=form.querySelector('button[type="submit"]');
  const amount=Number($("ludoSCRequestAmount").value);
  const message=$("ludoSCRequestMessage").value.trim();
  if(!Number.isInteger(amount)||amount<5000||amount>100000){msg("ludoSCRequestMsg","5 000 hatramin'ny 100 000 SC ihany no azo angatahina.",true);return;}
  if(!message){msg("ludoSCRequestMsg","Tsy maintsy manoratra hafatra ianao.",true);return;}
  button.disabled=true;
  try{
    const {error}=await db.rpc("request_ludo_sc",{p_requested_sc:amount,p_request_message:message});
    if(error) throw error;
    form.reset();
    msg("ludoSCRequestMsg","Voaray ny fangatahanao. Miandry fanamarinana Admin.");
    await loadMyLudoSCRequests();
  }catch(error){msg("ludoSCRequestMsg","Tsy tafiditra: "+(error?.message||String(error)),true);}
  finally{button.disabled=false;}
});

 
$("ludoCreateRoomBtn").addEventListener("click", async () => {
  const button = $("ludoCreateRoomBtn");

  if (!currentMember?.id || String(currentMember.status).toLowerCase() !== "active") {
    msg("ludoSocialMsg", "Kaonty ACTIVE ihany no afaka mamorona room.", true);
    return;
  }

  const enteredPin = window.prompt("Ampidiro ny Code PIN Ludo (6 chiffres):");

  if (enteredPin === null) {
    msg("ludoSocialMsg", "Nofoanana ny famoronana room.");
    return;
  }

  const createPin = enteredPin.trim();

  if (!/^[0-9]{6}$/.test(createPin)) {
    msg("ludoSocialMsg", "PIN diso endrika: chiffres 6 no ilaina.", true);
    return;
  }

  button.disabled = true;
  msg("ludoSocialMsg", "Fanamarinana PIN sy famoronana room...");

  try {
    const { data, error } = await db.rpc("create_ludo_room", {
      p_game_mode: $("ludoGameMode").value,
      p_player_count: Number($("ludoPlayerCount").value),
      p_stake_sc: Number($("ludoStakeSC").value),
      p_create_pin: createPin
    });

    if (error) throw error;

    currentLudoRoomId = data;
    await initializeLudoVirtualBalance();

    msg("ludoSocialMsg", "Voaforona ny room! Solde Ludo virtuel voamarina.");
    await loadLudoRooms();
    $("ludoRoomSelect").value = data;
    await loadLudoRoomMembers();
    await loadLudoChat();

  } catch (error) {
    msg("ludoSocialMsg", "Tsy nahomby ny famoronana room: " + (error?.message || String(error)), true);
  } finally {
    button.disabled = false;
  }
});

$("ludoJoinRoomBtn").addEventListener("click", async () => {
  const roomId=$("ludoOpenRoomSelect").value;
  const button=$("ludoJoinRoomBtn");
  if(!roomId){
    msg("ludoRoomStatus","Safidio aloha ny room ONLINE.",true);
    msg("ludoSocialMsg","Safidio aloha ny room ONLINE.",true);
    return;
  }
  button.disabled=true;
  msg("ludoRoomStatus","Miditra ao amin'ny room...");
  msg("ludoSocialMsg","Miditra ao amin'ny room...");
  try{
    const {data,error}=await db.rpc("join_ludo_room",{p_room_id:roomId});
    if(error) throw error;
    currentLudoRoomId=data;
    await initializeLudoVirtualBalance();
    await loadLudoRooms();
    $("ludoRoomSelect").value=data;
    await loadLudoRoomMembers();
    await loadLudoChat();
    msg("ludoRoomStatus","Tafiditra soa aman-tsara ao amin'ny room "+String(data).slice(0,8)+".");
    msg("ludoSocialMsg","Tafiditra soa aman-tsara ao amin'ny room! Solde Ludo virtuel voamarina.");
  }catch(error){
    const detail="Tsy tafiditra ao amin'ny room: "+(error?.message||String(error));
    msg("ludoSocialMsg",detail,true);
    await loadLudoRooms();
    msg("ludoRoomStatus",detail,true);
  }finally{button.disabled=false;}
});
$("ludoRoomSelect").addEventListener("change", async e => {
  currentLudoRoomId = e.target.value || null;
  renderLudoRoomOptions();
  if(currentLudoRoomId){
    try{ await initializeLudoVirtualBalance(); }
    catch(error){ msg("ludoSocialMsg","Tsy afaka nanamarina ny solde Ludo: "+(error?.message||String(error)),true); }
  }
  await loadLudoRoomMembers();
  await loadLudoChat();
});
$("ludoChatForm").addEventListener("submit", async e => {
  e.preventDefault();
  const content=$("ludoChatInput").value.trim();
  if(!currentLudoRoomId || !content) return;
  const button=e.currentTarget.querySelector('button[type="submit"]');
  button.disabled=true;
  msg("ludoSocialMsg","Alefa ny hafatra...");
  try{
    const {error}=await db.rpc("send_ludo_chat_message",{
      p_room_id:currentLudoRoomId,
      p_message_type:"text",
      p_content:content,
      p_audio_path:null,
      p_recipient_member_id:null
    });
    if(error) throw error;
    $("ludoChatInput").value="";
    msg("ludoSocialMsg","Voaray ny hafatra.");
    await loadLudoChat();
  }catch(error){
    msg("ludoSocialMsg","Tsy tafavoaka ny hafatra: "+(error?.message||String(error)),true);
  }finally{button.disabled=false;}
});
$("ludoSendGiftBtn").addEventListener("click", async () => {
  const recipient=$("ludoGiftRecipient").value;
  const gift=$("ludoGiftCode").value;
  if(!currentLudoRoomId || !recipient || !gift){
    msg("ludoSocialMsg","Safidio aloha ny room, ny mpandray ary ny cadeau.",true);
    return;
  }
  const button=$("ludoSendGiftBtn");
  button.disabled=true;
  msg("ludoSocialMsg","Alefa ny cadeau...");
  try{
    const {data,error}=await db.rpc("send_ludo_virtual_gift",{
      p_room_id:currentLudoRoomId,
      p_recipient_member_id:recipient,
      p_gift_code:gift
    });
    if(error) throw error;
    const transfer=Array.isArray(data)?data[0]:data;
    if(transfer){
      msg("ludoSocialMsg","Cadeau nalefa! Niala "+Number(transfer.charged_sc||0)+" SC taminao; nahazo "+Number(transfer.recipient_sc||0)+" SC ny mpandray. Sarany: "+Number(transfer.fee_sc||0)+" SC.");
    }else{
      msg("ludoSocialMsg","Cadeau nalefa ary voaisa ny SC.");
    }
    await loadLudoChat();
    await loadLudoHeaderBalance();
  }catch(error){
    msg("ludoSocialMsg","Tsy tafavoaka ny cadeau: "+(error?.message||String(error)),true);
  }finally{button.disabled=false;}
});

$("ludoSendVipCrownBtn").addEventListener("click",async()=>{
  const recipient=$("ludoVipGiftRecipient").value;
  if(!recipient){
    msg("ludoVipCrownMsg","Safidio aloha ny mpandray ny Couronne VIP.",true);
    return;
  }
  if(!confirm("Handefa Couronne VIP ve? Hiala 3 500 SC amin'ny solde-nao; 1 500 SC no ho azon'ny mpandray ary 2 000 SC ny frais.")) return;
  const button=$("ludoSendVipCrownBtn");
  button.disabled=true;
  msg("ludoVipCrownMsg","Alefa ny Couronne VIP...");
  try{
    const {data,error}=await db.rpc("send_ludo_vip_crown",{
      p_recipient_member_id:recipient
    });
    if(error) throw error;
    const transfer=Array.isArray(data)?data[0]:data;
    msg("ludoVipCrownMsg","Couronne VIP nalefa! Niala 3 500 SC taminao; nahazo 1 500 SC ny mpandray. Frais: 2 000 SC.");
    await loadLudoHeaderBalance();
    await loadLudoWithdrawalData();
  }catch(error){
    msg("ludoVipCrownMsg","Tsy tafavoaka ny Couronne VIP: "+(error?.message||String(error)),true);
  }finally{
    button.disabled=false;
  }
});

let ludoJoinedRoomCache = [];
let ludoOpenRoomCache = [];
function renderLudoRoomOptions(){
  const term=String($("ludoRoomSearch")?.value||"").trim().toLowerCase();
  const select=$("ludoRoomSelect");
  const openSelect=$("ludoOpenRoomSelect");
  const matches=r=>{
    const id=String(r.id||"").toLowerCase();
    const shortId=id.slice(0,8);
    return !term || id.includes(term) || shortId.includes(term) ||
      String(r.game_mode||"").toLowerCase().includes(term) ||
      String(r.status||"").toLowerCase().includes(term) ||
      String(r.search_names||"").toLowerCase().includes(term);
  };
  const joined=ludoJoinedRoomCache.filter(matches);
  const open=ludoOpenRoomCache.filter(matches);
  select.innerHTML='<option value="">Safidio ny room efa nidiranao ('+joined.length+')</option>'+joined.map(r=>
    '<option value="'+esc(r.id)+'">Room '+esc(String(r.id).slice(0,8))+' · '+esc(r.game_mode)+' · '+esc(r.status)+'</option>'
  ).join("");
  const joinedHost=$("ludoJoinedRoomList");
  if(joinedHost){
    joinedHost.innerHTML=joined.length?joined.map(r=>
      '<div class="ludo-joined-room-row'+(r.id===currentLudoRoomId?' is-selected':'')+'" data-room-id="'+esc(r.id)+'">'+
        '<button type="button" class="ludo-joined-room-open" data-room-open="'+esc(r.id)+'" aria-label="Hiditra ao amin’ny room '+esc(String(r.id).slice(0,8))+'">'+
          '<span class="ludo-joined-room-check" aria-hidden="true">✓</span>'+
          '<span class="ludo-joined-room-info"><span class="ludo-joined-room-name">Room '+esc(String(r.id).slice(0,8))+'</span>'+
          '<small>'+esc(r.game_mode)+' · '+esc(r.status)+'</small></span>'+
        '</button>'+
        '<button type="button" class="ludo-room-trash" data-room-off="'+esc(r.id)+'" aria-label="OFF sy esory ao amin’ny lisitra" title="Ataovy OFF ary esory amin’ny lisitra">🗑</button>'+
      '</div>'
    ).join(""):'<p class="muted ludo-joined-empty">Tsy mbola misy room nidiranao.</p>';
  }
  openSelect.innerHTML='<option value="">Safidio ny room ONLINE misokatra ('+open.length+')</option>'+open.map(r=>
    '<option value="'+esc(r.id)+'">Room '+esc(String(r.id).slice(0,8))+' · '+r.player_count+' joueurs · miandry</option>'
  ).join("");
  if(term && !joined.length && !open.length){
    msg("ludoRoomStatus","Tsy nahitana room mifanaraka amin'ny recherche: "+esc(term));
  }
}
async function loadLudoRooms(){
  const select=$("ludoRoomSelect");
  const openSelect=$("ludoOpenRoomSelect");
  select.innerHTML='<option value="">Mitady room...</option>';
  openSelect.innerHTML='<option value="">Mitady room...</option>';
  $("ludoChatFeed").innerHTML='<p class="muted">Ampidirina...</p>';
  if(!currentMember?.id){
    select.innerHTML='<option value="">Tsy mbola misy profil membre</option>';
    openSelect.innerHTML='<option value="">Tsy mbola misy profil membre</option>';
    msg("ludoRoomStatus","Mila kaonty membre ianao vao afaka miditra amin'ny chat.",true);
    return;
  }
  try{
    const [{data:joined,error:joinedError},{data:openRooms,error:openError}]=await Promise.all([
      db.from("ludo_room_players").select("room_id,participation_status").eq("member_id",currentMember.id).neq("participation_status","off"),
      db.from("ludo_rooms").select("id,game_mode,player_count,status,created_at")
        .eq("game_mode","online").eq("status","waiting")
        .order("created_at",{ascending:false}).limit(100)
    ]);
    if(joinedError) throw joinedError;
    if(openError) throw openError;
    const ids=[...new Set((joined||[]).map(x=>x.room_id).filter(Boolean))];
    const {data:rooms,error:roomError}=ids.length
      ? await db.from("ludo_rooms").select("id,game_mode,player_count,status,created_at")
          .in("id",ids).in("status",["waiting","playing"]).order("created_at",{ascending:false})
      : {data:[],error:null};
    if(roomError) throw roomError;
    ludoJoinedRoomCache=rooms||[];
    ludoOpenRoomCache=(openRooms||[]).filter(r=>!ids.includes(r.id));
    const searchableRoomIds=[...new Set([...ludoJoinedRoomCache,...ludoOpenRoomCache].map(r=>r.id))];
    if(searchableRoomIds.length){
      const {data:roomPlayers,error:playersError}=await db.from("ludo_room_players")
        .select("room_id,member_id").in("room_id",searchableRoomIds);
      if(playersError) throw playersError;
      const memberIds=[...new Set((roomPlayers||[]).map(p=>p.member_id).filter(Boolean))];
      let memberNames=[];
      if(memberIds.length){
        const {data:names,error:namesError}=await db.from("members").select("id,full_name").in("id",memberIds);
        if(namesError) throw namesError;
        memberNames=names||[];
      }
      const namesById=new Map(memberNames.map(m=>[m.id,m.full_name||""]));
      const namesByRoom=new Map();
      (roomPlayers||[]).forEach(p=>{
        if(!p.member_id) return;
        const list=namesByRoom.get(p.room_id)||[];
        const name=namesById.get(p.member_id);
        if(name) list.push(name);
        namesByRoom.set(p.room_id,list);
      });
      [...ludoJoinedRoomCache,...ludoOpenRoomCache].forEach(room=>{
        room.search_names=(namesByRoom.get(room.id)||[]).join(" ");
      });
    }
    renderLudoRoomOptions();
    if(currentLudoRoomId && ludoJoinedRoomCache.some(r=>r.id===currentLudoRoomId)){
      select.value=currentLudoRoomId;
      await loadLudoRoomMembers();
      await loadLudoChat();
    }else{
      currentLudoRoomId=null;
      msg("ludoRoomStatus","Mitadiava room amin'ny code/ID, na safidio amin'ny lisitra.");
      $("ludoChatFeed").innerHTML='<p class="muted">Tsy mbola nisafidy room ianao.</p>';
      $("ludoGiftRecipient").innerHTML='<option value="">Tsy misy mpandray</option>';
    }
  }catch(error){
    select.innerHTML='<option value="">Tsy afaka mamaky room</option>';
    openSelect.innerHTML='<option value="">Tsy afaka mamaky room</option>';
    msg("ludoRoomStatus","Erreur room: "+(error?.message||String(error)),true);
  }
}
let ludoJoinedRoomsExpanded=false;
$("ludoJoinedRoomsToggle")?.addEventListener("click",()=>{
  ludoJoinedRoomsExpanded=!ludoJoinedRoomsExpanded;
  const list=$("ludoJoinedRoomList");
  const button=$("ludoJoinedRoomsToggle");
  list?.classList.toggle("hidden",!ludoJoinedRoomsExpanded);
  button?.setAttribute("aria-expanded",String(ludoJoinedRoomsExpanded));
  if(button) button.textContent=ludoJoinedRoomsExpanded
    ? "↩ Hanafina ny Room efa nidiranao"
    : "📂 Asehoy ny Room efa nidiranao";
});
$("ludoRoomSearch").addEventListener("input",renderLudoRoomOptions);
$("ludoJoinedRoomList")?.addEventListener("click",async e=>{
  const offButton=e.target.closest("[data-room-off]");
  if(offButton){
    const roomId=offButton.dataset.roomOff;
    if(!roomId || offButton.disabled) return;
    offButton.disabled=true;
    await setLudoParticipationStatus("off",roomId,{skipConfirm:true});
    return;
  }
  const openButton=e.target.closest("[data-room-open]");
  if(openButton){
    const roomId=openButton.dataset.roomOpen;
    if(!roomId) return;
    const select=$("ludoRoomSelect");
    select.value=roomId;
    select.dispatchEvent(new Event("change",{bubbles:true}));
  }
});
async function loadLudoRoomMembers(){
  const target=$("ludoGiftRecipient");
  target.innerHTML='<option value="">Ampidirina...</option>';
  if(!currentLudoRoomId) return;
  try{
    const {data:members,error}=await db.rpc("get_ludo_room_members",{
      p_room_id:currentLudoRoomId
    });
    if(error) throw error;
    ludoRoomMembers=members||[];
    target.innerHTML='<option value="">Safidio ny mpandray</option>'+ludoRoomMembers
      .filter(m=>m.id!==currentMember?.id)
      .map(m=>'<option value="'+esc(m.id)+'">'+esc(m.full_name||"Membre")+'</option>').join("");
    const debugNames=ludoRoomMembers.map(m=>m.full_name||"Membre").join(", ");
    msg("ludoRoomStatus","Room voafidy. Mpikambana hitan'ny navigateur: "+ludoRoomMembers.length+(debugNames?" — "+debugNames:" — Tsy nisy anarana naverin'ny RPC."));
  }catch(error){
    ludoRoomMembers=[];
    target.innerHTML='<option value="">Tsy afaka mamaky mpilalao</option>';
    msg("ludoRoomStatus","Erreur mpilalao: "+(error?.message||String(error)),true);
  }
}
let ludoUnreadCount=0;
let ludoMessageAudioContext=null;
function updateLudoUnreadBadge(){
  const badge=$("ludoUnreadBadge");
  if(!badge)return;
  badge.textContent=ludoUnreadCount>99?"99+":String(ludoUnreadCount);
  badge.hidden=ludoUnreadCount===0;
}
function playLudoIncomingSound(){
  const choice=$("ludoMessageSound")?.value||"ding";
  const AudioCtx=window.AudioContext||window.webkitAudioContext;
  if(!AudioCtx)return;
  try{
    if(!ludoMessageAudioContext)ludoMessageAudioContext=new AudioCtx();
    const ctx=ludoMessageAudioContext;
    if(ctx.state==="suspended")ctx.resume();
    const patterns={
      ding:[{f:880,t:0,d:.16},{f:1175,t:.12,d:.22}],
      bell:[{f:660,t:0,d:.32},{f:880,t:.18,d:.38}],
      pop:[{f:520,t:0,d:.07},{f:760,t:.08,d:.09}],
      chime:[{f:784,t:0,d:.18},{f:988,t:.16,d:.18},{f:1175,t:.32,d:.28}]
    };
    (patterns[choice]||patterns.ding).forEach(note=>{
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type=choice==="pop"?"triangle":"sine";
      osc.frequency.setValueAtTime(note.f,ctx.currentTime+note.t);
      gain.gain.setValueAtTime(.0001,ctx.currentTime+note.t);
      gain.gain.exponentialRampToValueAtTime(.65,ctx.currentTime+note.t+.015);
      gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+note.t+note.d);
      osc.connect(gain);gain.connect(ctx.destination);
      osc.start(ctx.currentTime+note.t);osc.stop(ctx.currentTime+note.t+note.d+.02);
    });
  }catch(_){}
}
const ludoSocialAccordion=document.querySelector(".ludo-social-accordion");
if(ludoSocialAccordion){
  ludoSocialAccordion.addEventListener("toggle",()=>{
    if(ludoSocialAccordion.open){ludoUnreadCount=0;updateLudoUnreadBadge();}
  });
}
$("ludoMessageSound")?.addEventListener("change",()=>{
  try{localStorage.setItem("roscaLudoMessageSound",$("ludoMessageSound").value);}catch(_){}
  playLudoIncomingSound();
});
try{
  const savedLudoSound=localStorage.getItem("roscaLudoMessageSound");
  if(savedLudoSound&&$("ludoMessageSound")?.querySelector('option[value="'+savedLudoSound+'"]'))$("ludoMessageSound").value=savedLudoSound;
}catch(_){}
updateLudoUnreadBadge();

async function loadLudoChat(){
  const feed=$("ludoChatFeed");
  if(!currentLudoRoomId){
    if(ludoChatChannel){await db.removeChannel(ludoChatChannel);ludoChatChannel=null;ludoChatChannelRoomId=null;}
    feed.innerHTML='<p class="muted">Safidio aloha ny room.</p>';return;
  }
  if(ludoChatChannelRoomId!==currentLudoRoomId){
    if(ludoChatChannel) await db.removeChannel(ludoChatChannel);
    const roomId=currentLudoRoomId;
    ludoChatChannel=db.channel("ludo-chat-"+roomId)
      .on("postgres_changes",{event:"INSERT",schema:"public",table:"ludo_chat_messages",filter:"room_id=eq."+roomId},payload=>{if(currentLudoRoomId!==roomId)return;const incoming=payload?.new;if(incoming?.sender_member_id&&incoming.sender_member_id!==currentMember?.id){if(!ludoSocialAccordion?.open){ludoUnreadCount++;updateLudoUnreadBadge();}playLudoIncomingSound();}loadLudoChat();})
      .on("postgres_changes",{event:"INSERT",schema:"public",table:"ludo_chat_gift_events",filter:"room_id=eq."+roomId},()=>{if(currentLudoRoomId===roomId) loadLudoChat();})
      .subscribe();
    ludoChatChannelRoomId=roomId;
  }
  feed.innerHTML='<p class="muted">Ampidirina ny chat...</p>';
  try{
    await loadLudoRoomMembers();
    const [{data:messages,error:messageError},{data:visualGifts,error:visualGiftError},{data:gifts,error:giftError},{data:catalog,error:catalogError}]=await Promise.all([
      db.from("ludo_chat_messages").select("id,sender_member_id,message_type,content,created_at")
        .eq("room_id",currentLudoRoomId).order("created_at",{ascending:true}).limit(100),
      db.from("ludo_chat_gift_events").select("id,sender_member_id,recipient_member_id,gift_code,created_at")
        .eq("room_id",currentLudoRoomId).order("created_at",{ascending:true}).limit(100),
      db.from("ludo_gift_transfers").select("id,sender_member_id,recipient_member_id,gift_code,amount_sc,recipient_sc,fee_sc,created_at")
        .eq("room_id",currentLudoRoomId).order("created_at",{ascending:true}).limit(100),
      db.from("ludo_gift_catalog").select("gift_code,gift_name,price_sc").eq("active",true)
    ]);
    if(messageError) throw messageError;
    if(visualGiftError) throw visualGiftError;
    if(giftError) throw giftError;
    if(catalogError) throw catalogError;
    const names=new Map((ludoRoomMembers||[]).map(m=>[m.id,m.full_name||"Membre"]));
    const ludoAvatars=await getMemberAvatarMap((ludoRoomMembers||[]).map(m=>m.id));
    const items=[
      ...(messages||[]).map(x=>({...x,kind:"message"})),
      ...(visualGifts||[]).map(x=>({...x,kind:"gift"})),
      ...(gifts||[]).map(x=>({...x,kind:"gift"}))
    ].sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
    if(!items.length){feed.innerHTML='<p class="muted">Mbola tsy misy hafatra. Afaka manomboka ianao!</p>';}
    else feed.innerHTML=items.map(x=>{
      const sender=esc(names.get(x.sender_member_id)||"Membre");
      const time=esc(new Date(x.created_at).toLocaleString());
      if(x.kind==="gift"){
        const g=(catalog||[]).find(c=>c.gift_code===x.gift_code);
        const recipient=esc(names.get(x.recipient_member_id)||"Membre");
        const giftName=String(g?.gift_name||x.gift_code||"cadeau");
                const giftKey=(String(x.gift_code||"")+" "+giftName).toLowerCase().replace(/é/g,"e");
        const giftImage=giftKey.includes("couronne")?"crown":giftKey.includes("efferalgan")?"efferalgan":(giftKey.includes("metro")||giftKey.includes("metronidazole"))?"metro":"";
        const giftAmount=x.amount_sc?(' · '+Number(x.amount_sc)+' SC'): ' · cadeau visuel';
        const giftPicture=giftImage?'<div class="ludo-gift-picture ludo-gift-'+giftImage+'" role="img" aria-label="'+esc(giftName)+'"></div>':"";
        return '<div class="ludo-chat-item gift"><strong>🎁 '+sender+'</strong> nandefa <b>'+esc(giftName)+'</b> ho an’i <strong>'+recipient+'</strong>'+giftPicture+'<span class="ludo-gift-amount">'+esc(giftAmount)+'</span><small>'+time+'</small></div>';
      }
      return '<div class="ludo-chat-item"><strong class="game-chat-author">'+profileAvatarHtml(ludoAvatars.get(x.sender_member_id),names.get(x.sender_member_id)||"Membre")+sender+'</strong><p>'+esc(x.content||"")+'</p><small>'+time+'</small></div>';
    }).join("");
    feed.scrollTop=feed.scrollHeight;
    await loadLudoGameState();
    $("ludoGiftCode").innerHTML='<option value="">Safidio ny cadeau</option>'+(catalog||[]).map(g=>
      '<option value="'+esc(g.gift_code)+'">'+esc(g.gift_name)+' · '+Number(g.price_sc||0)+' SC</option>'
    ).join("");
  }catch(error){
    feed.innerHTML='<p class="error">Tsy afaka mamaky chat: '+esc(error?.message||String(error))+'</p>';
  }
}

$("adminRefresh").addEventListener("click",loadAdminData);
$("communityRefresh").addEventListener("click",loadCommunityLists);
$("memberRoster")?.addEventListener("click",e=>{const card=e.target.closest("[data-member-profile]");if(card?.dataset.memberProfile)openMemberSpotlight(card.dataset.memberProfile);});
$("togglePublicTurnListBtn").addEventListener("click",()=>{
  const button=$("togglePublicTurnListBtn");
  const opening=button.getAttribute("aria-expanded")!=="true";
  button.setAttribute("aria-expanded",String(opening));
  show("publicTurnListPanel",opening);
  $("publicTurnListToggleIcon").textContent=opening?"−":"＋";
  if(opening) $("publicTurnListPanel").scrollIntoView({behavior:"smooth",block:"nearest"});
});
$("rolePill").addEventListener("click",()=>{
  if(currentProfile?.role!=="admin"){openMemberPage("communityListsPanel");return;}
  const section=document.querySelector(".community-lists");
  if(section)section.scrollIntoView({behavior:"smooth",block:"start"});
});

[".ludo-toggle",".community-list-toggle",".rules-toggle"].forEach(selector=>{
  const summary=document.querySelector(selector);
  if(!summary)return;
  summary.addEventListener("click",e=>{
    if(currentProfile?.role==="admin")return;
    e.preventDefault();
    const details=summary.closest("details");
    if(details)details.open=true;
    const target=selector===".ludo-toggle"?"ludoSocialPanel":selector===".community-list-toggle"?"communityListsPanel":"communityRules";
    openMemberPage(target);
  });
});



const communityChatReadKeys={global:"roscaCommunityGlobalRead",service:"roscaCommunityServiceRead",member:"roscaCommunityMemberRead"};
let communityNotificationPoller=null;
function communityChatReadAt(mode,peerId=null){
  try{
    const key=communityChatReadKeys[mode]+":"+currentUser.id+(mode==="member"&&peerId?":"+peerId:"");
    return localStorage.getItem(key)||"1970-01-01T00:00:00.000Z";
  }catch(_){return "1970-01-01T00:00:00.000Z";}
}
function communityChatMarkRead(mode,peerId=null){
  if(!currentUser||!communityChatReadKeys[mode]||$("communityChatPanel")?.classList.contains("hidden"))return;
  try{
    const key=communityChatReadKeys[mode]+":"+currentUser.id+(mode==="member"&&peerId?":"+peerId:"");
    localStorage.setItem(key,new Date().toISOString());
  }catch(_){}
  refreshCommunityNotificationBadges();
}
function setCommunityBadge(id,count){
  const badge=$(id);if(!badge)return;
  badge.textContent=count>99?"99+":String(count);
  badge.hidden=count<=0;
}
async function refreshCommunityNotificationBadges(){
  if(!currentUser)return;
  try{
    const [globalResult,serviceResult,memberResult,missedResult]=await Promise.all([
      db.from("community_chat_messages").select("id",{count:"exact",head:true})
        .is("recipient_user_id",null).neq("sender_user_id",currentUser.id)
        .gt("created_at",communityChatReadAt("global")),
      db.from("community_service_messages").select("id",{count:"exact",head:true})
        .neq("sender_user_id",currentUser.id)
        .gt("created_at",communityChatReadAt("service")),
      db.from("community_chat_messages").select("id,sender_user_id,created_at")
        .eq("recipient_user_id",currentUser.id).neq("sender_user_id",currentUser.id),
      db.from("community_chat_calls").select("id,caller_user_id,updated_at")
        .eq("callee_user_id",currentUser.id).eq("status","ended").is("answer",null)
    ]);
    for(const [label,result] of [["global",globalResult],["service",serviceResult],["member",memberResult],["missed",missedResult]]){
      if(result.error)throw new Error(label+": "+result.error.message);
    }
    const memberUnreadByPeer={};
    for(const row of (memberResult.data||[])){
      const peerId=row.sender_user_id;
      if(peerId&&new Date(row.created_at)>new Date(communityChatReadAt("member",peerId)))
        memberUnreadByPeer[peerId]=(memberUnreadByPeer[peerId]||0)+1;
    }
    for(const row of (missedResult.data||[])){
      const peerId=row.caller_user_id;
      if(peerId&&new Date(row.updated_at)>new Date(communityChatReadAt("member",peerId)))
        memberUnreadByPeer[peerId]=(memberUnreadByPeer[peerId]||0)+1;
    }
    window.communityMemberUnreadByPeer=memberUnreadByPeer;
    const memberTotal=Object.values(memberUnreadByPeer).reduce((sum,n)=>sum+n,0);
    const counts={global:globalResult.count||0,service:serviceResult.count||0,member:memberTotal};
    setCommunityBadge("communityChatGlobalUnread",counts.global);
    setCommunityBadge("communityChatServiceUnread",counts.service);
    setCommunityBadge("communityChatMemberUnread",counts.member);
    communityChatUnreadCount=counts.global+counts.service+counts.member;
    setCommunityBadge("communityChatUnread",communityChatUnreadCount);
    if(communityChatRoster.length)renderCommunityChatRecipients();
  }catch(error){console.warn("Community notification counts:",error.message||error);}
}
function startCommunityNotificationPolling(){
  if(communityNotificationPoller)clearInterval(communityNotificationPoller);
  refreshCommunityNotificationBadges();
  communityNotificationPoller=setInterval(refreshCommunityNotificationBadges,15000);
}

async function loadCommunityChatRecipients(){
  const select=$("communityChatMemberSelect");
  if(!select)return;
  select.innerHTML='<option value="">Ampidirina...</option>';
  const {data,error}=await db.rpc("get_community_service_members");
  if(error){
    select.innerHTML='<option value="">Tsy afaka maka ny lisitra</option>';
    $("communityChatRouteNote").textContent="Tsy afaka maka ny lisitry ny membre: "+error.message;
    return;
  }
  communityChatRoster=(data||[]).filter(x=>x.member_user_id)
    .sort((a,b)=>String(a.full_name||"").localeCompare(String(b.full_name||""),"fr"));
  renderCommunityChatRecipients();
}
function renderCommunityChatRecipients(){
  const select=$("communityChatMemberSelect"),search=$("communityChatSearch");
  if(!select)return;
  const previous=select.value;
  const term=String(search?.value||"").trim().toLowerCase();
  const filtered=communityChatRoster.filter(x=>x.member_user_id!==currentUser?.id&&String(x.full_name||"").toLowerCase().includes(term));
  select.innerHTML='<option value="">-- Misafidiana membre --</option>'+filtered.map(x=>{
    const unread=Number(window.communityMemberUnreadByPeer?.[x.member_user_id]||0);
    return '<option value="'+esc(x.member_user_id)+'">'+esc(x.full_name||"Membre")+(unread?' ('+unread+')':'')+'</option>';
  }).join("");
  if(filtered.some(x=>x.member_user_id===previous))select.value=previous;
}

// ------------------------------------------------------------
// Antso mivantana 1:1 — Supabase ho an'ny invitation/status, MeteredPeer ho an'ny audio/vidéo.
let communityCallPoller=null;
let communityCallPollBusy=false;
let communityActiveCall=null;

function communityCallPeerName(userId){
  return communityChatRoster.find(x=>x.member_user_id===userId)?.full_name||"Mpikambana";
}
function communityCallStatus(message,isError=false){
  const el=$("communityChatCallStatus");
  if(el){el.textContent=message;el.classList.toggle("error",!!isError);}
}
function communityCallShow(incoming=false){
  $("communityChatCallOverlay")?.classList.remove("hidden");
  $("communityChatCallVideoArea")?.classList.toggle("hidden",!communityActiveCall?.video);
  $("communityChatCallAcceptBtn")?.classList.toggle("hidden",!incoming);
  $("communityChatCallRejectBtn")?.classList.toggle("hidden",!incoming);
  $("communityChatCallEndBtn")?.classList.toggle("hidden",incoming);
}
function communityCallHide(){
  $("communityChatCallOverlay")?.classList.add("hidden");
  const audio=$("communityChatRemoteAudio");
  if(audio)audio.srcObject=null;
  const local=$("communityChatLocalVideo"),remote=$("communityChatRemoteVideo");
  if(local)local.srcObject=null;
  if(remote)remote.srcObject=null;
  $("communityChatCallVideoArea")?.classList.add("hidden");
}
async function communityCallFetchMeteredToken(call){
  const {data:{session},error:sessionError}=await db.auth.getSession();
  if(sessionError||!session?.access_token)throw new Error("Session Supabase tapitra. Midira indray.");
  const response=await fetch("/api/mint-call-token",{
    method:"POST",
    headers:{
      "content-type":"application/json",
      Authorization:"Bearer "+session.access_token
    },
    body:JSON.stringify({callId:call.callId})
  });
  const payload=await response.json().catch(()=>({}));
  if(!response.ok||!payload.token)throw new Error(payload.error||"Tsy nahazo token Metered.");
  return payload.token;
}
async function communityCallJoinMetered(call,stream){
  const MeteredPeer=window.MeteredPeer?.MeteredPeer;
  if(!MeteredPeer)throw new Error("Tsy tafiditra ny Metered Realtime SDK. Havaozy ny pejy.");
  const peer=new MeteredPeer({
    tokenProvider:async()=>{
      if(call.meteredToken)return call.meteredToken;
      if(call.tokenPromise){
        const prepared=await call.tokenPromise.catch(()=>null);
        if(prepared)return prepared;
      }
      call.tokenPromise=communityCallFetchMeteredToken(call);
      call.meteredToken=await call.tokenPromise;
      return call.meteredToken;
    }
  });
  call.peer=peer;
  peer.on("peer-joined",({peer:remote})=>{
    remote.on("track",({streams})=>{
      const remoteStream=streams?.[0];
      if(!remoteStream)return;
      const audio=$("communityChatRemoteAudio");
      if(audio){audio.srcObject=remoteStream;audio.play().catch(()=>communityCallStatus("Tsindrio indray ny écran raha tsy re ny feo."));}
      if(call.video){
        const video=$("communityChatRemoteVideo");
        if(video){video.srcObject=remoteStream;video.play().catch(()=>{});}
      }
      communityCallStatus("Mifandray tsara. Afaka miresaka ianao.");
    });
    communityCallStatus("Hita ilay olona. Mampifandray ny feo...");
  });
  peer.on("peer-left",()=>communityCallStatus("Niala tamin'ny antso ilay olona."));
  peer.on("state-change",({to})=>{
    if(to==="reconnecting")communityCallStatus("Tapaka vetivety ny tambajotra; mamerina fifandraisana...");
  });
  peer.on("error",({err})=>{
    console.error("Metered call:",err);
    communityCallStatus("Olana amin'ny Metered: "+(err?.message||err?.name||"fifandraisana"),true);
  });
  peer.addStream(stream,{role:call.video?"camera":"voice"});
  await peer.join("rosca-call-"+call.callId);
}
async function communityCallPoll(){
  if(communityCallPollBusy||!currentUser)return;
  communityCallPollBusy=true;
  try{
    const call=communityActiveCall;
    if(call?.callId){
      const {data,error}=await db.from("community_chat_calls")
        .select("id,status").eq("id",call.callId).maybeSingle();
      if(error)throw error;
      if(!data||["ended","rejected"].includes(data.status)){
        communityCallStatus(data?.status==="rejected"?"Nolavin’ilay olona ny antso.":"Tapitra ny antso.");
        await communityCallCleanup(false);
        return;
      }
      if(data.status==="accepted"&&call.role==="caller")
        communityCallStatus("Voaray ny antso. Mampifandray...");
      return;
    }

    const {data,error}=await db.from("community_chat_calls")
      .select("id,caller_user_id,callee_user_id,status,created_at,offer")
      .eq("callee_user_id",currentUser.id).eq("status","ringing")
      .order("created_at",{ascending:false}).limit(1);
    if(error)throw error;
    const incoming=data?.[0];
    if(incoming){
      communityActiveCall={
        callId:incoming.id,role:"callee-ringing",peerId:incoming.caller_user_id,
        peerName:communityCallPeerName(incoming.caller_user_id),
        video:!!incoming.offer?.video,peer:null,localStream:null,
        meteredToken:null,tokenPromise:null
      };
      // Omano mialoha ny token raha mbola maneno ny antso, mba tsy hiandry azy rehefa Accepté.
      const preparingCall=communityActiveCall;
      preparingCall.tokenPromise=communityCallFetchMeteredToken(preparingCall)
        .then(token=>(preparingCall.meteredToken=token))
        .catch(error=>{console.warn("Metered token prewarm:",error.message||error);return null;});
      $("communityChatCallTitle").textContent=(communityActiveCall.video?"📹 Antso vidéo avy amin’i ":"Antso avy amin’i ")+communityActiveCall.peerName;
      $("communityChatCallSymbol").textContent=communityActiveCall.video?"📹":"☎";
      communityCallStatus("Miantso anao... Raiso sa lavina?");
      communityCallShow(true);
    }
  }catch(error){
    console.warn("Community call polling:",error.message||error);
  }finally{communityCallPollBusy=false;}
}
function communityCallStartPolling(){
  if(communityCallPoller)clearInterval(communityCallPoller);
  communityCallPoller=setInterval(communityCallPoll,1500);
  communityCallPoll();
}
async function communityCallCleanup(updateStatus=true){
  const call=communityActiveCall;
  communityActiveCall=null;
  if(call?.peer){try{await call.peer.close("call ended");}catch(_){}}
  if(call?.localStream)call.localStream.getTracks().forEach(track=>track.stop());
  if(call?.callId&&updateStatus){
    const {error}=await db.from("community_chat_calls")
      .update({status:"ended",updated_at:new Date().toISOString()}).eq("id",call.callId);
    if(error)console.warn("End call:",error.message);
  }
  communityCallHide();
  if(updateStatus)communityCallStatus("Nifarana ny antso.");
}
async function communityCallStart(video=false){
  if(!currentUser){msg("communityChatStatus","Tsy tafiditra ny kaontinao. Midira indray.",true);return;}
  if(communityChatMode!=="member"){msg("communityChatStatus","Midira amin'ny Vers membre aloha.",true);return;}
  if(communityActiveCall)return communityCallStatus("Efa misy antso mandeha na miditra.",true);
  const peerId=$("communityChatMemberSelect")?.value;
  if(!peerId){msg("communityChatStatus","Misafidiana membre hiantsoana aloha.",true);return;}
  if(!navigator.mediaDevices?.getUserMedia||!window.MeteredPeer?.MeteredPeer){
    msg("communityChatStatus","Tsy vonona ny fitaovana antso. Havaozy ny pejy.",true);return;
  }
  const button=$(video?"communityChatVideoCallBtn":"communityChatCallBtn");if(button)button.disabled=true;
  try{
    $("communityChatCallTitle").textContent=video?"Miomana hiantso vidéo...":"Miomana hiantso...";
    $("communityChatCallSymbol").textContent=video?"📹":"☎";
    communityCallStatus(video?"Mangataka alalana amin'ny caméra sy microphone...":"Mangataka alalana amin'ny microphone...");
    communityCallShow(false);
    const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:video?{facingMode:"user"}:false});
    const {data,error}=await db.from("community_chat_calls").insert({
      caller_user_id:currentUser.id,callee_user_id:peerId,status:"ringing",
      offer:{metered:true,video}
    }).select("id").single();
    if(error)throw error;
    const call={
      callId:data.id,role:"caller",peerId,peerName:communityCallPeerName(peerId),video,
      peer:null,localStream:stream
    };
    communityActiveCall=call;
    if(video){
      const local=$("communityChatLocalVideo");
      if(local){local.srcObject=stream;local.play().catch(()=>{});}
    }
    $("communityChatCallTitle").textContent=(video?"📹 Miantso vidéo an’i ":"☎ Miantso an’i ")+call.peerName;
    $("communityChatCallSymbol").textContent=video?"📹":"☎";
    communityCallStatus("Miantso... Miandrasa ny valin’ny antso.");
    communityCallShow(false);
    await communityCallJoinMetered(call,stream);
    communityCallStatus("Miantso... Miandrasa ny valin’ny antso.");
    communityCallStartPolling();
  }catch(error){
    console.error("Start call:",error);
    const message="Tsy afaka manomboka antso: "+(error.message||error);
    await communityCallCleanup(true);
    msg("communityChatStatus",message,true);
  }finally{if(button)button.disabled=false;}
}
async function communityCallAccept(){
  const call=communityActiveCall;
  if(!call||call.role!=="callee-ringing")return;
  const accept=$("communityChatCallAcceptBtn");if(accept)accept.disabled=true;
  try{
    // Antsoy mivantana avy amin'ny tsindry Accepter ny getUserMedia,
    // alohan'ny fangatahana réseau, mba hisehoan'ny permission prompt.
    if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia)
      throw new Error("Mila HTTPS sy navigateur mamela microphone/caméra. Sokafy amin'ny Chrome ary omeo alalana.");
    const mediaPromise=navigator.mediaDevices.getUserMedia({
      audio:true,video:call.video?{facingMode:"user"}:false
    });
    const stream=await mediaPromise;
    const {data:checkData,error:checkError}=await db.from("community_chat_calls")
      .select("id,status").eq("id",call.callId).maybeSingle();
    const check={data:checkData,error:checkError};
    if(check.error||!check.data||check.data.status!=="ringing"){
      stream.getTracks().forEach(track=>track.stop());
      if(check.error)throw check.error;
      throw new Error("Efa tapitra na ilay antso.");
    }
    call.role="callee";call.localStream=stream;
    if(call.video){
      const local=$("communityChatLocalVideo");
      if(local){local.srcObject=stream;local.play().catch(()=>{});}
    }
    await communityCallJoinMetered(call,stream);
    const {error:updateError}=await db.from("community_chat_calls")
      .update({status:"accepted",updated_at:new Date().toISOString()})
      .eq("id",call.callId).eq("status","ringing");
    if(updateError)throw updateError;
    $("communityChatCallTitle").textContent=(call.video?"📹 Antso vidéo amin’i ":"Antso amin’i ")+call.peerName;
    $("communityChatCallSymbol").textContent=call.video?"📹":"☎";
    communityCallStatus("Voaray ny antso. Mampifandray...");
    communityCallShow(false);
    communityCallStartPolling();
  }catch(error){
    const message="Tsy afaka mandray antso: "+(error.message||error);
    await communityCallCleanup(true);
    communityCallStatus(message,true);
  }finally{if(accept)accept.disabled=false;}
}
async function communityCallReject(){
  const call=communityActiveCall;if(!call||call.role!=="callee-ringing")return;
  await db.from("community_chat_calls").update({status:"rejected",updated_at:new Date().toISOString()}).eq("id",call.callId);
  await communityCallCleanup(false);
  communityCallStatus("Nolavinao ny antso.");
}
$("communityChatCallBtn")?.addEventListener("click",()=>communityCallStart(false));
$("communityChatVideoCallBtn")?.addEventListener("click",()=>communityCallStart(true));
$("communityChatCallAcceptBtn")?.addEventListener("click",communityCallAccept);
$("communityChatCallRejectBtn")?.addEventListener("click",communityCallReject);
$("communityChatCallEndBtn")?.addEventListener("click",()=>communityCallCleanup(true));

function setCommunityChatMode(mode){
  communityChatMode=mode;
  document.querySelectorAll("[data-chat-mode]").forEach(btn=>{
    const active=btn.dataset.chatMode===mode;
    btn.classList.toggle("active",active);
    btn.classList.toggle("primary",active);
    btn.classList.toggle("secondary",!active);
  });
  const recipient=$("communityChatRecipient"),note=$("communityChatRouteNote");
  const isAdmin=currentProfile?.role==="admin";
  if(recipient)recipient.classList.toggle("hidden",!(mode==="member"||(mode==="service"&&isAdmin)));
  if(mode==="member")note.textContent="Misafidiana membre ao amin’ny lisitra, na tadiavo amin’ny anarany.";
  else if(mode==="global")note.textContent="Hita sy azon’ny mpikambana rehetra vakina ny hafatra.";
  else note.textContent=isAdmin?"Safidio ny mpikambana handraisana sy hamaliana ny hafany.":"Alefaso eto ny hafatrao; ny Admin ihany no afaka mamaky sy mamaly azy.";
  const send=$("communityChatForm")?.querySelector('button[type="submit"]');
  if(send)send.disabled=false;
  const imageLabel=$("communityChatImageLabel");
  if(imageLabel)imageLabel.classList.toggle("hidden",mode!=="service"&&mode!=="member");
  const cameraTools=$("communityChatCameraTools");
  if(cameraTools)cameraTools.classList.toggle("hidden",mode!=="member");
  if(mode!=="member")stopCommunityChatCamera();
  const audioTools=$("communityChatAudioTools");
  if(audioTools)audioTools.classList.toggle("hidden",mode!=="member");
  const videoTools=$("communityChatVideoTools");
  if(videoTools)videoTools.classList.toggle("hidden",mode!=="member");
  if(mode!=="member"&&typeof communityChatRecorder!=="undefined"&&communityChatRecorder&&communityChatRecorder.state==="recording")stopCommunityChatRecording();
  if(mode!=="member"&&typeof communityChatVideoRecorder!=="undefined"&&communityChatVideoRecorder&&communityChatVideoRecorder.state==="recording")stopCommunityChatVideoRecording();
  if($("communityChatStatus"))$("communityChatStatus").textContent="";
  if(mode==="member"&&$("communityChatCallBtn"))$("communityChatCallBtn").classList.toggle("hidden",!$("communityChatMemberSelect")?.value);
  if(mode==="member"&&$("communityChatVideoCallBtn"))$("communityChatVideoCallBtn").classList.toggle("hidden",!$("communityChatMemberSelect")?.value);
  if(mode!=="member"){$("communityChatCallBtn")?.classList.add("hidden");$("communityChatVideoCallBtn")?.classList.add("hidden");}
  // Ny fanaraha-maso antso dia mitohy amin’ny pejy rehetra rehefa tafiditra ny membre.
  if(mode==="member"&&$("communityChatFeed"))$("communityChatFeed").innerHTML='<p class="muted">Misafidiana membre iray hanombohana resaka manokana.</p>';
}
document.querySelectorAll("[data-chat-mode]").forEach(btn=>btn.addEventListener("click",async()=>{
  const mode=btn.dataset.chatMode;
  setCommunityChatMode(mode);
  if(mode==="member"||(mode==="service"&&currentProfile?.role==="admin"))await loadCommunityChatRecipients();
  if(mode==="service")await loadCommunityServiceChat();
  else if(mode==="global")await loadCommunityChat();
}));
$("communityChatSearch")?.addEventListener("input",renderCommunityChatRecipients);
$("communityChatMemberSelect")?.addEventListener("change",()=>{
  if(communityChatMode==="service")loadCommunityServiceChat();
  else if(communityChatMode==="member"){const hasPeer=!!$("communityChatMemberSelect").value;if($("communityChatCallBtn"))$("communityChatCallBtn").classList.toggle("hidden",!hasPeer);if($("communityChatVideoCallBtn"))$("communityChatVideoCallBtn").classList.toggle("hidden",!hasPeer);loadCommunityMemberChat();}
});
async function loadCommunityMemberChat(){
  const feed=$("communityChatFeed");
  const peerId=$("communityChatMemberSelect")?.value;
  if(!feed||!currentUser)return;
  if(!peerId){
    feed.innerHTML='<p class="muted">Safidio aloha ny membre hiresahana.</p>';
    return;
  }
  feed.innerHTML='<p class="muted">Ampidirina ny resaka manokana...</p>';
  const {data:messages,error}=await db.from("community_chat_messages")
    .select("id,sender_user_id,recipient_user_id,content,image_path,audio_path,video_path,created_at")
    .or("and(sender_user_id.eq."+currentUser.id+",recipient_user_id.eq."+peerId+"),and(sender_user_id.eq."+peerId+",recipient_user_id.eq."+currentUser.id+")")
    .order("created_at",{ascending:true}).limit(100);
  if(error){
    feed.innerHTML='<p class="error">Tsy afaka mamaky ny resaka: '+esc(error.message)+'</p>';
    return;
  }
  const hiddenIds=communityChatHiddenIds();
  const visibleMessages=(messages||[]).filter(row=>!hiddenIds.has(row.id));
  if(!visibleMessages.length){
    feed.innerHTML='<p class="muted">Mbola tsy misy hafatra amin’ity membre ity. Atombohy ny resaka!</p>';
    communityChatMarkRead("member",peerId);
    return;
  }
  const ids=[...new Set(visibleMessages.map(row=>row.sender_user_id).filter(Boolean))];
  const {data:senders,error:senderError}=await db.rpc("community_chat_sender_names",{p_sender_user_ids:ids});
  if(senderError)console.error("Community chat sender names:",senderError.message);
  const names={};
  (senders||[]).forEach(sender=>{names[sender.sender_user_id]=sender.full_name||"Mpikambana";});
  const avatarMap=await getUserAvatarMap(ids);
  const rendered=await Promise.all(visibleMessages.map(async row=>{
    let imageHtml="",audioHtml="",videoHtml="";
    if(row.image_path){
      const {data:signed,error:signedError}=await db.storage.from("community-service-images").createSignedUrl(row.image_path,3600);
      if(signed?.signedUrl)imageHtml='<a class="community-service-image-link" href="'+esc(signed.signedUrl)+'" target="_blank" rel="noopener"><img class="community-service-image" src="'+esc(signed.signedUrl)+'" alt="Sary nalefa tao amin’ny resaka manokana" loading="lazy"></a>';
      else console.warn("Member chat image URL:",signedError?.message||"Tsy afaka namorona URL");
    }
    if(row.audio_path){
      const {data:signed,error:signedError}=await db.storage.from("community-member-audio").createSignedUrl(row.audio_path,3600);
      if(signed?.signedUrl)audioHtml='<audio class="community-chat-audio" controls preload="none" src="'+esc(signed.signedUrl)+'"></audio>';
      else console.warn("Member chat audio URL:",signedError?.message||"Tsy afaka namorona URL");
    }
    if(row.video_path){
      const {data:signed,error:signedError}=await db.storage.from("community-member-video").createSignedUrl(row.video_path,3600);
      if(signed?.signedUrl)videoHtml='<video class="community-chat-video" controls playsinline preload="metadata" src="'+esc(signed.signedUrl)+'"></video>';
      else console.warn("Member chat video URL:",signedError?.message||"Tsy afaka namorona URL");
    }
    const mine=row.sender_user_id===currentUser.id;
    const name=mine?"Ianao":(names[row.sender_user_id]||"Mpikambana");
    const time=row.created_at?new Date(row.created_at).toLocaleString():"";
    const avatar=profileAvatarHtml(mine?myProfileAvatarUrl:avatarMap.get(row.sender_user_id),name);
    const parsed=communityChatParseReply(row.content||"");
    const quote=parsed.reply?'<div class="community-chat-reply-quote"><strong>'+esc(parsed.reply.name||"Mpikambana")+'</strong><span>'+esc(parsed.reply.content||"Hafatra")+'</span></div>':"";
    const body=parsed.text&&parsed.text!=="📷 Sary"&&parsed.text!=="🎙️ Feo"&&parsed.text!=="🎥 Video"?'<p>'+esc(parsed.text)+'</p>':"";
    const menu=mine?'<button type="button" data-message-action="copy">Copier</button><button type="button" data-message-action="edit" '+(parsed.text?"":"disabled")+'>Modifier</button><button type="button" data-message-action="delete">Supprimer</button>':'<button type="button" data-message-action="profile">Hijery profil</button><button type="button" data-message-action="reply">Répondre</button><button type="button" data-message-action="hide">Supprimer message</button>';
    return '<article class="community-chat-message '+(mine?"mine":"")+'" data-member-chat-message="'+esc(row.id)+'" data-message-owner="'+(mine?"1":"0")+'" data-message-content="'+esc(parsed.text||"")+'" data-message-sender="'+esc(row.sender_user_id||"")+'" data-message-name="'+esc(name)+'" data-message-editable="'+(mine&&!!parsed.text?"1":"0")+'"><div class="community-chat-meta"><span class="chat-author">'+avatar+'<strong>'+esc(name)+'</strong></span><time>'+esc(time)+'</time></div>'+quote+body+imageHtml+audioHtml+videoHtml+'<div class="community-chat-message-actions"><button type="button" class="community-chat-menu-trigger" aria-label="Safidy hafatra" title="Safidy">⋮</button><div class="community-chat-message-menu hidden">'+menu+'</div></div></article>';
  }));
  feed.innerHTML=rendered.join("");
  feed.scrollTop=feed.scrollHeight;
  communityChatMarkRead("member",peerId);
}
document.addEventListener("click",event=>{if(event.target.closest("#communityChatCancelReply"))communityChatClearReply();});
// Menu d'actions des messages privés — Vers membre uniquement.
document.addEventListener("click",async event=>{
  const trigger=event.target.closest(".community-chat-menu-trigger");
  if(trigger){
    if(communityChatMode!=="member"&&communityChatMode!=="global")return;
    const menu=trigger.parentElement.querySelector(".community-chat-message-menu");
    document.querySelectorAll(".community-chat-message-menu").forEach(el=>{if(el!==menu)el.classList.add("hidden");});
    menu?.classList.toggle("hidden");
    event.stopPropagation();
    return;
  }
  const action=event.target.closest("[data-message-action]");
  if(action){
    if(communityChatMode!=="member"&&communityChatMode!=="global")return;
    const actionMode=communityChatMode;
    const article=action.closest("[data-member-chat-message]");
    const id=article?.dataset.memberChatMessage;
    const mine=article?.dataset.messageOwner==="1";
    const content=article?.dataset.messageContent||"";
    const senderId=article?.dataset.messageSender||"";
    const senderName=article?.dataset.messageName||"Mpikambana";
    const kind=action.dataset.messageAction;
    article?.querySelector(".community-chat-message-menu")?.classList.add("hidden");
    if(!id)return;
    if(kind==="copy"){
      try{
        await navigator.clipboard.writeText(content||"");
        $("communityChatStatus").textContent="Voakopia ny hafatra.";
      }catch(_){
        const area=document.createElement("textarea");area.value=content||"";document.body.appendChild(area);area.select();
        try{document.execCommand("copy");$("communityChatStatus").textContent="Voakopia ny hafatra.";}
        catch(e){$("communityChatStatus").textContent="Tsy afaka mandika hafatra."; }
        area.remove();
      }
      return;
    }
    if(!mine&&kind==="profile"){
      action.disabled=true;
      $("communityChatStatus").textContent="Ampidirina ny profil...";
      try{
        const {data:memberId,error}=await db.rpc("get_chat_member_id",{p_user_id:senderId});
        if(error)throw error;
        if(memberId)await openMemberSpotlight(memberId);
        else $("communityChatStatus").textContent="Tsy hita ny mombamomba an’io membre io.";
      }catch(error){
        $("communityChatStatus").textContent="Tsy afaka manokatra profil: "+(error?.message||String(error));
      }finally{action.disabled=false;}
      return;
    }
    if(!mine&&kind==="reply"){communityChatSetReply(senderName,content);return;}
    if(!mine&&kind==="hide"){
      const hidden=communityChatHiddenIds(actionMode);hidden.add(id);
      try{localStorage.setItem("rosca_hidden_"+(actionMode==="global"?"global":"member")+"_chat_"+currentUser.id,JSON.stringify([...hidden]));}
      catch(_){$("communityChatStatus").textContent="Tsy voatahiry ny fanafenana amin’ity fitaovana ity.";return;}
      article?.remove();
      $("communityChatStatus").textContent="Nafenina tao amin’ny kaontinao ity hafatra ity.";
      return;
    }
    if(!mine)return;
    if(kind==="delete"){
      if(!confirm("Tena hofafana ve ity hafatra ity?"))return;
      action.disabled=true;
      const {error}=await db.from("community_chat_messages").delete().eq("id",id).eq("sender_user_id",currentUser.id);
      if(error){$("communityChatStatus").textContent="Tsy afaka mamafa: "+error.message;action.disabled=false;return;}
      $("communityChatStatus").textContent="Voafafa ny hafatra.";
      if(actionMode==="global")await loadCommunityChat();else await loadCommunityMemberChat();
    }else if(kind==="edit"){
      const updated=prompt("Ovay ny hafatra:",content);
      if(updated===null)return;
      if(!updated.trim()){alert("Tsy azo avela ho banga ny hafatra.");return;}
      action.disabled=true;
      const {error}=await db.from("community_chat_messages").update({content:updated.trim()}).eq("id",id).eq("sender_user_id",currentUser.id);
      if(error){$("communityChatStatus").textContent="Tsy afaka manova: "+error.message;action.disabled=false;return;}
      $("communityChatStatus").textContent="Voava ny hafatra.";
      if(actionMode==="global")await loadCommunityChat();else await loadCommunityMemberChat();
    }
    return;
  }
  if(!event.target.closest(".community-chat-message-actions")){
    document.querySelectorAll(".community-chat-message-menu").forEach(el=>el.classList.add("hidden"));
  }
});
async function loadCommunityChat(){
  const feed=$("communityChatFeed");
  if(!feed||!currentUser)return;
  feed.innerHTML='<p class="muted">Ampidirina ny hafatra...</p>';
  const {data:messages,error}=await db.from("community_chat_messages")
    .select("id,sender_user_id,content,created_at")
    .is("recipient_user_id",null)
    .order("created_at",{ascending:true}).limit(100);
  if(error){
    feed.innerHTML='<p class="error">Tsy afaka mamaky chat: '+esc(error.message)+'</p>';
    return;
  }
  const hiddenIds=communityChatHiddenIds("global");
  const visibleMessages=(messages||[]).filter(row=>!hiddenIds.has(row.id));
  const ids=[...new Set(visibleMessages.map(row=>row.sender_user_id).filter(Boolean))];
  let names={};
  if(ids.length){
    const {data:senders,error:senderError}=await db.rpc("community_chat_sender_names",{p_sender_user_ids:ids});
    if(senderError)console.error("Community chat sender names:",senderError.message);
    (senders||[]).forEach(sender=>{names[sender.sender_user_id]=sender.full_name||"Mpikambana";});
  }
  const avatarMap=await getUserAvatarMap(ids);
  if(!visibleMessages.length){
    feed.innerHTML='<p class="muted">Mbola tsy misy hafatra. Atombohy ny resaka!</p>';
    communityChatMarkRead("global");
    return;
  }
  feed.innerHTML=visibleMessages.map(row=>{
    const mine=row.sender_user_id===currentUser.id;
    const name=mine?"Ianao":(names[row.sender_user_id]||"Mpikambana");
    const time=row.created_at?new Date(row.created_at).toLocaleString():"";
    const parsed=communityChatParseReply(row.content||"");
    const quote=parsed.reply?'<div class="community-chat-reply-quote"><strong>'+esc(parsed.reply.name||"Mpikambana")+'</strong><span>'+esc(parsed.reply.content||"Hafatra")+'</span></div>':"";
    const body=parsed.text?'<p>'+esc(parsed.text)+'</p>':"";
    const menu=mine?'<button type="button" data-message-action="copy">Copier</button><button type="button" data-message-action="edit" '+(parsed.text?"":"disabled")+'>Modifier</button><button type="button" data-message-action="delete">Supprimer</button>':'<button type="button" data-message-action="profile">Hijery profil</button><button type="button" data-message-action="reply">Répondre</button><button type="button" data-message-action="hide">Supprimer message</button>';
    return '<article class="community-chat-message '+(mine?"mine":"")+'" data-member-chat-message="'+esc(row.id)+'" data-message-owner="'+(mine?"1":"0")+'" data-message-content="'+esc(parsed.text||"")+'" data-message-sender="'+esc(row.sender_user_id||"")+'" data-message-name="'+esc(name)+'"><div class="community-chat-meta"><span class="chat-author">'+profileAvatarHtml(mine?myProfileAvatarUrl:avatarMap.get(row.sender_user_id),name)+'<strong>'+esc(name)+'</strong></span><time>'+esc(time)+'</time></div>'+quote+body+'<div class="community-chat-message-actions"><button type="button" class="community-chat-menu-trigger" aria-label="Safidy hafatra" title="Safidy">⋮</button><div class="community-chat-message-menu hidden">'+menu+'</div></div></article>';
  }).join("");
  feed.scrollTop=feed.scrollHeight;
  communityChatMarkRead("global");
}
async function loadCommunityServiceChat(){
  const feed=$("communityChatFeed");
  if(!feed||!currentUser)return;
  const isAdmin=currentProfile?.role==="admin";
  const memberId=isAdmin?$("communityChatMemberSelect")?.value:currentUser.id;
  if(isAdmin&&!memberId){
    feed.innerHTML='<p class="muted">Safidio aloha ny mpikambana iray hijerena ny resany.</p>';
    return;
  }
  feed.innerHTML='<p class="muted">Ampidirina ny resaka service...</p>';
  let query=db.from("community_service_messages")
    .select("id,member_user_id,sender_user_id,content,image_path,created_at")
    .order("created_at",{ascending:true}).limit(300);
  query=query.eq("member_user_id",isAdmin?memberId:currentUser.id);
  const {data:messages,error}=await query;
  if(error){
    feed.innerHTML='<p class="error">Tsy afaka mamaky ny hafatra service: '+esc(error.message)+'</p>';
    return;
  }
  if(!messages?.length){
    feed.innerHTML='<p class="muted">'+(isAdmin?"Mbola tsy nandefa hafatra tamin’ny service ity mpikambana ity.":"Mbola tsy misy hafatra. Azonao alefa eto ny hafatrao amin’ny Admin.")+'</p>';
    communityChatMarkRead("service");
    return;
  }
  const memberName=communityChatRoster.find(x=>x.member_user_id===memberId)?.full_name||"Mpikambana";
  const rendered=await Promise.all(messages.map(async row=>{
    let imageHtml="";
    if(row.image_path){
      const {data:signed,error:signedError}=await db.storage.from("community-service-images").createSignedUrl(row.image_path,3600);
      if(signed?.signedUrl)imageHtml='<a class="community-service-image-link" href="'+esc(signed.signedUrl)+'" target="_blank" rel="noopener"><img class="community-service-image" src="'+esc(signed.signedUrl)+'" alt="Sary nalefa tao amin’ny service" loading="lazy"></a>';
      else console.warn("Service image URL:",signedError?.message||"Tsy afaka namorona URL");
    }
    const mine=row.sender_user_id===currentUser.id;
    const name=mine?(isAdmin?"Admin":"Ianao"):(isAdmin?memberName:"Service / Admin");
    const time=row.created_at?new Date(row.created_at).toLocaleString():"";
    const body=row.content&&row.content!=="📷 Sary"?'<p>'+esc(row.content)+'</p>':"";
    return '<article class="community-chat-message '+(mine?"mine":"")+'"><div class="community-chat-meta"><strong>'+esc(name)+'</strong><time>'+esc(time)+'</time></div>'+body+imageHtml+'</article>';
  }));
  feed.innerHTML=rendered.join("");
  feed.scrollTop=feed.scrollHeight;
  communityChatMarkRead("service");
}
function subscribeCommunityChat(){
  if(communityChatChannel)db.removeChannel(communityChatChannel);
  communityChatChannel=db.channel("community-chat-live")
    .on("postgres_changes",{event:"INSERT",schema:"public",table:"community_chat_messages"},payload=>{
      const incoming=payload?.new;
      if(incoming?.sender_user_id&&incoming.sender_user_id!==currentUser?.id){
        refreshCommunityNotificationBadges();
        if(typeof playLudoIncomingSound==="function")playLudoIncomingSound();
      }
      if(communityChatMode==="global")loadCommunityChat();
      else if(communityChatMode==="member"){
        const peerId=$("communityChatMemberSelect")?.value;
        if(peerId&&incoming&&
          ((incoming.sender_user_id===currentUser?.id&&incoming.recipient_user_id===peerId)||
           (incoming.sender_user_id===peerId&&incoming.recipient_user_id===currentUser?.id))){
          loadCommunityMemberChat();
        }
      }
    })
    .on("postgres_changes",{event:"INSERT",schema:"public",table:"community_service_messages"},payload=>{
      const incoming=payload?.new;
      if(incoming?.sender_user_id&&incoming.sender_user_id!==currentUser?.id){
        refreshCommunityNotificationBadges();
        if(typeof playLudoIncomingSound==="function")playLudoIncomingSound();
      }
      if(communityChatMode==="service"){
        const selected=currentProfile?.role==="admin"?$("communityChatMemberSelect")?.value:currentUser?.id;
        if(incoming?.member_user_id===selected)loadCommunityServiceChat();
      }
    }).subscribe();
}

$("communityChatCard")?.addEventListener("click",async()=>{
  communityChatUnreadCount=0;refreshCommunityNotificationBadges();
  if(currentProfile?.role==="admin")show("communityChatPanel",true);
  else openMemberPage("communityChatPanel");
  await loadCommunityChatRecipients();
  setCommunityChatMode("global");
  await loadCommunityChat();
  $("communityChatPanel")?.scrollIntoView({behavior:"smooth",block:"start"});
});
$("closeCommunityChatBtn")?.addEventListener("click",()=>{
  if(currentProfile?.role==="admin")show("communityChatPanel",false);
  else closeMemberPage();
});
$("communityChatRefreshBtn")?.addEventListener("click",()=>{
  if(communityChatMode==="service")loadCommunityServiceChat();
  else if(communityChatMode==="global")loadCommunityChat();
  else if(communityChatMode==="member")loadCommunityMemberChat();
  else loadCommunityChatRecipients();
});
let communityChatRecorder=null,communityChatAudioChunks=[],communityChatAudioBlob=null,communityChatAudioUrl=null,communityChatRecordTimer=null;
let communityChatVideoRecorder=null,communityChatVideoChunks=[],communityChatVideoBlob=null,communityChatVideoUrl=null,communityChatVideoRecordTimer=null;
let communityChatVideoFacing="environment",communityChatVideoStream=null,communityChatVideoTrack=null,communityChatVideoFlash=false;
$("communityChatVideoOpenBtn")?.addEventListener("click",()=>{$("communityChatVideoPanel")?.classList.toggle("hidden");});
$("communityChatVideoFullscreenBtn")?.addEventListener("click",async()=>{
  const video=$("communityChatVideoPreview");
  if(!video||video.classList.contains("hidden"))return;
  try{
    if(video.requestFullscreen)await video.requestFullscreen();
    else if(video.webkitEnterFullscreen)video.webkitEnterFullscreen();
    else if(video.webkitRequestFullscreen)video.webkitRequestFullscreen();
    else if(video.parentElement?.requestFullscreen)await video.parentElement.requestFullscreen();
  }catch(error){
    if(video.webkitEnterFullscreen)video.webkitEnterFullscreen();
    else if($("communityChatVideoStatus"))$("communityChatVideoStatus").textContent="Tsy afaka manokatra plein écran amin’ity navigateur ity.";
  }
});
let communityChatCameraStream=null,communityChatCameraFacing="environment",communityChatCameraTrack=null,communityChatCameraFlash=false,communityChatCapturedImageFile=null;
function clearCommunityChatAudio(){
  if(communityChatAudioUrl){URL.revokeObjectURL(communityChatAudioUrl);communityChatAudioUrl=null;}
  communityChatAudioBlob=null;
  const preview=$("communityChatAudioPreview");
  if(preview){preview.pause();preview.removeAttribute("src");preview.load();preview.classList.add("hidden");}
  const clear=$("communityChatAudioClearBtn");
  if(clear)clear.classList.add("hidden");
  const status=$("communityChatAudioStatus");
  if(status)status.textContent="";
}
function stopCommunityChatRecording(){
  if(communityChatRecordTimer){clearTimeout(communityChatRecordTimer);communityChatRecordTimer=null;}
  if(communityChatRecorder&&communityChatRecorder.state!=="inactive")communityChatRecorder.stop();
}
$("communityChatRecordBtn")?.addEventListener("click",async()=>{
  const button=$("communityChatRecordBtn"),status=$("communityChatAudioStatus");
  if(communityChatMode!=="member")return;
  if(communityChatRecorder&&communityChatRecorder.state==="recording"){
    stopCommunityChatRecording();
    return;
  }
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
    if(status)status.textContent="Tsy tohanan’ity navigateur ity ny enregistrement son.";
    return;
  }
  try{
    clearCommunityChatAudio();
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});
    const candidates=["audio/webm;codecs=opus","audio/mp4","audio/ogg;codecs=opus","audio/webm"];
    const mimeType=candidates.find(type=>MediaRecorder.isTypeSupported(type))||"";
    communityChatAudioChunks=[];
    communityChatRecorder=new MediaRecorder(stream,mimeType?{mimeType}:undefined);
    communityChatRecorder.ondataavailable=e=>{if(e.data?.size)communityChatAudioChunks.push(e.data);};
    communityChatRecorder.onerror=()=>{if(status)status.textContent="Nisy olana nandritra ny fandraisam-peo.";stream.getTracks().forEach(track=>track.stop());};
    communityChatRecorder.onstop=()=>{
      stream.getTracks().forEach(track=>track.stop());
      const type=communityChatRecorder.mimeType||communityChatAudioChunks[0]?.type||"audio/webm";
      const normalized=type.includes("mp4")?"audio/mp4":type.includes("ogg")?"audio/ogg":type.includes("mpeg")?"audio/mpeg":"audio/webm";
      const blob=new Blob(communityChatAudioChunks,{type:normalized});
      if(blob.size>10*1024*1024){
        communityChatAudioBlob=null;
        if(status)status.textContent="Mihoatra ny 10 MB ny feo. Raketo fohy kokoa azafady.";
        button.textContent="🎙️ Raketo feo";
        return;
      }
      if(!blob.size){
        if(status)status.textContent="Tsy nisy feo voarakitra.";
        button.textContent="🎙️ Raketo feo";
        return;
      }
      communityChatAudioBlob=blob;
      communityChatAudioUrl=URL.createObjectURL(blob);
      const preview=$("communityChatAudioPreview");
      if(preview){preview.src=communityChatAudioUrl;preview.classList.remove("hidden");}
      $("communityChatAudioClearBtn")?.classList.remove("hidden");
      if(status)status.textContent="Feo voarakitra ("+(blob.size/1024/1024).toFixed(2)+" MB). Azonao henoina alohan’ny handefasana.";
      button.textContent="🎙️ Raketo indray";
    };
    communityChatRecorder.start();
    button.textContent="⏹️ Atsaharo";
    if(status)status.textContent="Mandrakitra feo... (2 minitra farafahabetsany)";
    communityChatRecordTimer=setTimeout(()=>stopCommunityChatRecording(),120000);
  }catch(error){
    if(status)status.textContent="Tsy afaka mampiasa microphone: "+(error?.message||String(error));
  }
});
$("communityChatAudioClearBtn")?.addEventListener("click",clearCommunityChatAudio);
function clearCommunityChatVideo(){
  if(communityChatVideoUrl){URL.revokeObjectURL(communityChatVideoUrl);communityChatVideoUrl=null;}
  communityChatVideoBlob=null;
  const preview=$("communityChatVideoPreview");
  if(preview){preview.pause();preview.srcObject=null;preview.removeAttribute("src");preview.load();preview.classList.add("hidden");}
  $("communityChatVideoFullscreenBtn")?.classList.add("hidden");
  if(communityChatVideoStream){communityChatVideoStream.getTracks().forEach(track=>track.stop());communityChatVideoStream=null;}
  communityChatVideoTrack=null;
  communityChatVideoFlash=false;
  const flashButton=$("communityChatVideoFlashBtn");
  if(flashButton){flashButton.disabled=true;flashButton.textContent="⚡ Flash: OFF";}
  const clear=$("communityChatVideoClearBtn");
  if(clear)clear.classList.add("hidden");
  const status=$("communityChatVideoStatus");
  if(status)status.textContent="";
}
function stopCommunityChatVideoRecording(){
  if(communityChatVideoRecordTimer){clearTimeout(communityChatVideoRecordTimer);communityChatVideoRecordTimer=null;}
  if(communityChatVideoRecorder&&communityChatVideoRecorder.state!=="inactive")communityChatVideoRecorder.stop();
}
$("communityChatVideoRecordBtn")?.addEventListener("click",async()=>{
  const button=$("communityChatVideoRecordBtn"),status=$("communityChatVideoStatus");
  if(communityChatMode!=="member")return;
  if(communityChatVideoRecorder&&communityChatVideoRecorder.state==="recording"){stopCommunityChatVideoRecording();return;}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
    if(status)status.textContent="Tsy tohanan’ity navigateur ity ny enregistrement video.";
    return;
  }
  try{
    clearCommunityChatVideo();
    const videoPanel=$("communityChatVideoPanel");
    if(videoPanel){
      videoPanel.classList.remove("hidden");
      videoPanel.classList.add("is-recording-fullscreen");
      if(videoPanel.requestFullscreen){
        try{const fullscreenPromise=videoPanel.requestFullscreen();if(fullscreenPromise?.catch)fullscreenPromise.catch(()=>{});}catch(_){}
      }
    }
    const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:{facingMode:{ideal:communityChatVideoFacing},width:{ideal:640},height:{ideal:480}}});
    communityChatVideoStream=stream;
    communityChatVideoTrack=stream.getVideoTracks()[0]||null;
    const videoCaps=communityChatVideoTrack?.getCapabilities?.()||{};
    const videoFlashButton=$("communityChatVideoFlashBtn");
    if(videoFlashButton){videoFlashButton.disabled=communityChatVideoFacing!=="environment"||!videoCaps.torch;videoFlashButton.textContent="⚡ Flash: OFF";}
    const switchButton=$("communityChatVideoSwitchBtn");
    if(switchButton)switchButton.textContent="🔄 Caméra "+(communityChatVideoFacing==="environment"?"arrière":"avant");
    const livePreview=$("communityChatVideoPreview");
    if(livePreview){
      livePreview.pause();
      livePreview.removeAttribute("src");
      livePreview.srcObject=stream;
      livePreview.muted=true;
      livePreview.autoplay=true;
      livePreview.playsInline=true;
      livePreview.classList.remove("hidden");
      await livePreview.play().catch(()=>{});
    }
    const candidates=["video/webm;codecs=vp8,opus","video/webm","video/mp4"];
    const mimeType=candidates.find(type=>MediaRecorder.isTypeSupported(type))||"";
    communityChatVideoChunks=[];
    communityChatVideoRecorder=new MediaRecorder(stream,mimeType?{mimeType,videoBitsPerSecond:700000}:undefined);
    communityChatVideoRecorder.ondataavailable=e=>{if(e.data?.size)communityChatVideoChunks.push(e.data);};
    communityChatVideoRecorder.onerror=()=>{
      if(status)status.textContent="Nisy olana nandritra ny fakana video.";
      stream.getTracks().forEach(track=>track.stop());
    };
    communityChatVideoRecorder.onstop=()=>{
      stream.getTracks().forEach(track=>track.stop());
      const videoPanel=$("communityChatVideoPanel");
      videoPanel?.classList.remove("is-recording-fullscreen");
      if(document.fullscreenElement===videoPanel){document.exitFullscreen?.().catch?.(()=>{});}
      communityChatVideoStream=null;communityChatVideoTrack=null;communityChatVideoFlash=false;
      const flashButton=$("communityChatVideoFlashBtn");
      if(flashButton){flashButton.disabled=true;flashButton.textContent="⚡ Flash: OFF";}
      const livePreview=$("communityChatVideoPreview");
      if(livePreview){livePreview.pause();livePreview.srcObject=null;livePreview.muted=false;}
      const type=communityChatVideoRecorder.mimeType||communityChatVideoChunks[0]?.type||"video/webm";
      const normalized=type.includes("mp4")?"video/mp4":"video/webm";
      const blob=new Blob(communityChatVideoChunks,{type:normalized});
      if(blob.size>25*1024*1024){
        communityChatVideoBlob=null;
        if(status)status.textContent="Mihoatra ny 25 MB ny video. Raketo fohy kokoa azafady.";
        button.textContent="🎥 Raketo video";
        return;
      }
      if(!blob.size){
        if(status)status.textContent="Tsy nisy video voarakitra.";
        button.textContent="🎥 Raketo video";
        return;
      }
      communityChatVideoBlob=blob;
      communityChatVideoUrl=URL.createObjectURL(blob);
      const preview=$("communityChatVideoPreview");
      if(preview){preview.src=communityChatVideoUrl;preview.classList.remove("hidden");}
      $("communityChatVideoFullscreenBtn")?.classList.remove("hidden");
      $("communityChatVideoClearBtn")?.classList.remove("hidden");
      if(status)status.textContent="Video voarakitra ("+(blob.size/1024/1024).toFixed(2)+" MB). Azonao jerena alohan’ny handefasana.";
      button.textContent="🎥 Raketo indray";
    };
    communityChatVideoRecorder.start(1000);
    button.textContent="⏹️ Atsaharo ny video";
    if(status)status.textContent="Maka video... (60 segondra farafahabetsany)";
    communityChatVideoRecordTimer=setTimeout(()=>stopCommunityChatVideoRecording(),60000);
  }catch(error){
    const videoPanel=$("communityChatVideoPanel");
    videoPanel?.classList.remove("is-recording-fullscreen");
    if(document.fullscreenElement===videoPanel){document.exitFullscreen?.().catch?.(()=>{});}
    if(status)status.textContent="Tsy afaka mampiasa caméra/microphone: "+(error?.message||String(error));
  }
});
$("communityChatVideoSwitchBtn")?.addEventListener("click",()=>{
  if(communityChatVideoRecorder&&communityChatVideoRecorder.state==="recording"){
    $("communityChatVideoStatus").textContent="Atsaharo aloha ny fakana video vao hanova caméra.";
    return;
  }
  communityChatVideoFacing=communityChatVideoFacing==="environment"?"user":"environment";
  $("communityChatVideoSwitchBtn").textContent="🔄 Caméra "+(communityChatVideoFacing==="environment"?"arrière":"avant");
  $("communityChatVideoFlashBtn").disabled=true;
  $("communityChatVideoFlashBtn").textContent="⚡ Flash: OFF";
  $("communityChatVideoStatus").textContent="Caméra "+(communityChatVideoFacing==="environment"?"arrière":"avant")+" no hofidiana amin’ny fakana video manaraka.";
});
$("communityChatVideoFlashBtn")?.addEventListener("click",async()=>{
  if(!communityChatVideoTrack)return;
  const caps=communityChatVideoTrack.getCapabilities?.()||{};
  if(!caps.torch)return;
  try{
    communityChatVideoFlash=!communityChatVideoFlash;
    await communityChatVideoTrack.applyConstraints({advanced:[{torch:communityChatVideoFlash}]});
    $("communityChatVideoFlashBtn").textContent="⚡ Flash: "+(communityChatVideoFlash?"ON":"OFF");
  }catch(error){
    communityChatVideoFlash=false;
    $("communityChatVideoStatus").textContent="Tsy afaka mampiasa flash amin’ity caméra ity.";
  }
});
$("communityChatVideoClearBtn")?.addEventListener("click",clearCommunityChatVideo);
$("communityChatImage")?.addEventListener("change",()=>{
  const file=$("communityChatImage").files?.[0];
  const preview=$("communityChatImagePreview");
  if(preview)preview.textContent=file?("Sary voafidy: "+file.name):"";
});
function stopCommunityChatCamera(){
  if(communityChatCameraStream){communityChatCameraStream.getTracks().forEach(track=>track.stop());communityChatCameraStream=null;}
  communityChatCameraTrack=null;
  const live=$("communityChatCameraLive");
  if(live){live.pause();live.srcObject=null;}
  $("communityChatCameraPanel")?.classList.add("hidden");
  const flash=$("communityChatCameraFlashBtn");
  if(flash){flash.disabled=true;flash.textContent="⚡ Flash: OFF";}
  communityChatCameraFlash=false;
}
async function startCommunityChatCamera(){
  const status=$("communityChatCameraStatus");
  try{
    stopCommunityChatCamera();
    communityChatCameraStream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:communityChatCameraFacing},width:{ideal:1280},height:{ideal:720}}});
    communityChatCameraTrack=communityChatCameraStream.getVideoTracks()[0]||null;
    const live=$("communityChatCameraLive");
    if(live){live.srcObject=communityChatCameraStream;await live.play().catch(()=>{});}
    $("communityChatCameraPanel")?.classList.remove("hidden");
    const caps=communityChatCameraTrack?.getCapabilities?.()||{};
    const flash=$("communityChatCameraFlashBtn");
    if(flash){
      flash.disabled=communityChatCameraFacing!=="environment"||!caps.torch;
      flash.textContent="⚡ Flash: OFF";
    }
    if(status)status.textContent=communityChatCameraFacing==="environment"?"Caméra arrière":"Caméra avant";
  }catch(error){
    stopCommunityChatCamera();
    if(status)status.textContent="Tsy afaka manokatra caméra: "+(error?.message||String(error));
  }
}
$("communityChatCameraOpenBtn")?.addEventListener("click",()=>{
  if(!navigator.mediaDevices?.getUserMedia){$("communityChatCameraStatus").textContent="Tsy tohanan’ity navigateur ity ny caméra.";return;}
  communityChatCameraFacing="environment";
  startCommunityChatCamera();
});
$("communityChatCameraSwitchBtn")?.addEventListener("click",()=>{
  communityChatCameraFacing=communityChatCameraFacing==="environment"?"user":"environment";
  startCommunityChatCamera();
});
$("communityChatCameraFlashBtn")?.addEventListener("click",async()=>{
  if(!communityChatCameraTrack)return;
  const caps=communityChatCameraTrack.getCapabilities?.()||{};
  if(!caps.torch)return;
  try{
    communityChatCameraFlash=!communityChatCameraFlash;
    await communityChatCameraTrack.applyConstraints({advanced:[{torch:communityChatCameraFlash}]});
    $("communityChatCameraFlashBtn").textContent="⚡ Flash: "+(communityChatCameraFlash?"ON":"OFF");
  }catch(error){
    communityChatCameraFlash=false;
    $("communityChatCameraStatus").textContent="Tsy afaka mampiasa flash amin’ity caméra ity.";
  }
});
$("communityChatCameraCaptureBtn")?.addEventListener("click",()=>{
  const live=$("communityChatCameraLive");
  if(!live||!live.videoWidth||!live.videoHeight)return;
  const canvas=document.createElement("canvas");
  canvas.width=live.videoWidth;canvas.height=live.videoHeight;
  canvas.getContext("2d").drawImage(live,0,0,canvas.width,canvas.height);
  canvas.toBlob(blob=>{
    if(!blob)return;
    communityChatCapturedImageFile=new File([blob],"community-photo-"+Date.now()+".jpg",{type:"image/jpeg"});
    const preview=$("communityChatCapturedPreview");
    if(preview){if(preview.src)URL.revokeObjectURL(preview.src);preview.src=URL.createObjectURL(blob);preview.classList.remove("hidden");}
    $("communityChatImagePreview").textContent="Sary nalaina. Vonona halefa.";
    stopCommunityChatCamera();
  },"image/jpeg",0.88);
});
$("communityChatCameraCloseBtn")?.addEventListener("click",stopCommunityChatCamera);
$("communityChatImage")?.addEventListener("change",()=>{
  communityChatCapturedImageFile=null;
  const preview=$("communityChatCapturedPreview");
  if(preview){if(preview.src)URL.revokeObjectURL(preview.src);preview.removeAttribute("src");preview.classList.add("hidden");}
});
$("communityChatForm")?.addEventListener("submit",async event=>{
  event.preventDefault();
  const input=$("communityChatInput");
  let content=input.value.trim();
  if((communityChatMode==="member"||communityChatMode==="global")&&communityChatReplyTarget){
    content="[[ROSCA_REPLY:"+JSON.stringify(communityChatReplyTarget)+"]]\\n"+content;
  }
  const imageFile=communityChatCapturedImageFile||$("communityChatImage")?.files?.[0]||null;
  const audioBlob=communityChatAudioBlob;
  const videoBlob=communityChatVideoBlob;
  if(!content&&!imageFile&&!audioBlob&&!videoBlob||!currentUser)return;
  if((audioBlob||videoBlob)&&communityChatMode!=="member"){
    $("communityChatStatus").textContent="Ao amin’ny Vers membre ihany no azo andefasana feo na video.";
    return;
  }
  if(communityChatMode==="member"&&!$("communityChatMemberSelect")?.value){
    $("communityChatStatus").textContent="Safidio aloha ny membre handefasana hafatra.";
    return;
  }
  if(imageFile){
    if(!["image/jpeg","image/png","image/webp","image/gif"].includes(imageFile.type)){
      $("communityChatStatus").textContent="JPG, PNG, WEBP na GIF ihany no azo alefa.";
      return;
    }
    if(imageFile.size>5*1024*1024){
      $("communityChatStatus").textContent="Mihoatra ny 5 MB ny sary. Ahena aloha ny habeny.";
      return;
    }
    if(communityChatMode!=="service"&&communityChatMode!=="member"){
      $("communityChatStatus").textContent="Ao amin’ny Vers membre na Vers service ihany no azo andefasana sary.";
      return;
    }
  }
  const button=event.currentTarget.querySelector('button[type="submit"]');
  button.disabled=true;
  $("communityChatStatus").textContent=videoBlob?"Alefa ny video...":audioBlob?"Alefa ny feo sy hafatra...":imageFile?"Alefa ny sary sy hafatra...":"Alefa ny hafatra...";
  try{
    let error=null;
    if(communityChatMode==="service"){
      const isAdmin=currentProfile?.role==="admin";
      const memberId=isAdmin?$("communityChatMemberSelect")?.value:currentUser.id;
      if(!memberId)throw new Error("Safidio aloha ny mpikambana hamaliana.");
      let imagePath=null;
      if(imageFile){
        const ext=({ "image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif" })[imageFile.type];
        imagePath=memberId+"/"+currentUser.id+"/"+crypto.randomUUID()+"."+ext;
        const {error:uploadError}=await db.storage.from("community-service-images").upload(imagePath,imageFile,{contentType:imageFile.type,upsert:false});
        if(uploadError)throw uploadError;
      }
      const result=await db.from("community_service_messages").insert({
        member_user_id:memberId,
        sender_user_id:currentUser.id,
        content:content||"📷 Sary",
        image_path:imagePath
      });
      error=result.error;
    }else{
      const recipientId=communityChatMode==="member"?$("communityChatMemberSelect")?.value:null;
      let imagePath=null,audioPath=null,videoPath=null;
      if(communityChatMode==="member"&&imageFile){
        const ext=({ "image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif" })[imageFile.type];
        imagePath="member-chat/"+currentUser.id+"/"+recipientId+"/"+crypto.randomUUID()+"."+ext;
        const {error:uploadError}=await db.storage.from("community-service-images").upload(imagePath,imageFile,{contentType:imageFile.type,upsert:false});
        if(uploadError)throw uploadError;
      }
      if(communityChatMode==="member"&&audioBlob){
        const ext=audioBlob.type==="audio/mp4"?"m4a":audioBlob.type==="audio/ogg"?"ogg":audioBlob.type==="audio/mpeg"?"mp3":"webm";
        audioPath="member-audio/"+currentUser.id+"/"+recipientId+"/"+crypto.randomUUID()+"."+ext;
        const {error:uploadError}=await db.storage.from("community-member-audio").upload(audioPath,audioBlob,{contentType:audioBlob.type,upsert:false});
        if(uploadError)throw uploadError;
      }
      if(communityChatMode==="member"&&videoBlob){
        const ext=videoBlob.type==="video/mp4"?"mp4":"webm";
        videoPath="member-video/"+currentUser.id+"/"+recipientId+"/"+crypto.randomUUID()+"."+ext;
        const {error:uploadError}=await db.storage.from("community-member-video").upload(videoPath,videoBlob,{contentType:videoBlob.type,upsert:false});
        if(uploadError)throw uploadError;
      }
      const result=await db.from("community_chat_messages").insert({
        sender_user_id:currentUser.id,
        recipient_user_id:recipientId,
        content:content||(imagePath?"📷 Sary":audioPath?"🎙️ Feo":videoPath?"🎥 Video":""),
        image_path:imagePath,
        audio_path:audioPath,
        video_path:videoPath
      });
      error=result.error;
    }
    if(error)throw error;
    input.value="";
    communityChatClearReply();
    if($("communityChatImage"))$("communityChatImage").value="";
    if($("communityChatImagePreview"))$("communityChatImagePreview").textContent="";
    communityChatCapturedImageFile=null;
    stopCommunityChatCamera();
    const capturedPreview=$("communityChatCapturedPreview");
    if(capturedPreview){if(capturedPreview.src)URL.revokeObjectURL(capturedPreview.src);capturedPreview.removeAttribute("src");capturedPreview.classList.add("hidden");}
    clearCommunityChatAudio();
    clearCommunityChatVideo();
    $("communityChatRecordBtn").textContent="🎙️ Raketo feo";
    $("communityChatVideoRecordBtn").textContent="🎥 Raketo video";
    $("communityChatStatus").textContent=videoBlob?"Voaray ny video.":audioBlob?"Voaray ny feo.":imageFile?"Voaray ny sary.":"Voaray ny hafatra.";
    if(communityChatMode==="service")await loadCommunityServiceChat();
    else if(communityChatMode==="member")await loadCommunityMemberChat();
    else await loadCommunityChat();
  }catch(error){
    $("communityChatStatus").textContent="Tsy tafavoaka ny hafatra: "+(error?.message||String(error));
  }finally{button.disabled=false;}
});
async function boot(requireAuthenticatedUser=false){
  const {data:{user},error:authError}=await db.auth.getUser();
  if(authError) throw authError;
  if(!user){
    document.body.classList.remove("admin-mode");show("authView",true);show("appView",false);show("logoutBtn",false);
    if(requireAuthenticatedUser) throw new Error("Tsy mbola misy session connexion mavitrika. Andramo indray.");
    return false;
  }
  currentUser=user;
  let {data:profile,error:pErr}=await db.from("profiles").select("id,full_name,email,role,avatar_url,bio").eq("id",user.id).single();
  // Fallback for deployments where the optional bio migration has not reached the database yet.
  if(pErr && /bio|column|schema cache/i.test(pErr.message||"")){
    const fallback=await db.from("profiles").select("id,full_name,email,role,avatar_url").eq("id",user.id).single();
    profile=fallback.data;
    pErr=fallback.error;
    if(profile) profile.bio="";
  }
  if(pErr){
    console.error("Profile load error:",pErr);
    show("authView",true);show("appView",false);show("logoutBtn",false);
    msg("authMsg","Tafiditra ny kaonty fa tsy afaka namaky profil: "+pErr.message,true);
    return;
  }
  currentProfile=profile;
  document.body.classList.toggle("admin-mode",profile.role==="admin");
  const {data:member}=await db.from("members").select("id,full_name,phone,status,membership_fee_paid").eq("auth_user_id",user.id).maybeSingle();
  currentMember=member;
  await updateDailyTaskDashboardCount();
  show("authView",false);show("appView",true);show("logoutBtn",true);
  $("welcomeName").textContent=profile.full_name||user.email;
  renderMyProfileAvatar(profile.avatar_url||"");
  renderProfileBio(profile.bio||"");
  $("welcomeEmail").textContent=user.email;
  $("rolePill").textContent=profile.role==="admin"?"ADMIN":"MEMBRE";
  show("adminView",profile.role==="admin");
  await loadMemberData();
  if(currentMember?.status==="active") await loadMemberStories();
  if(typeof window.fanorinaCheckWinnerNotice==="function") await window.fanorinaCheckWinnerNotice();
  await loadCommunityLists();
  subscribeCommunityRoster();
  await loadCommunityChat();
  subscribeCommunityChat();
  startCommunityNotificationPolling();
  communityCallStartPolling();
  await loadLudoRooms();
  await loadLudoWithdrawalData();
  if(profile.role==="admin") await loadAdminData();
  return true;
}

function renderReferralLink(member){
  const panel=$("referralPanel");
  if(!member || member.status!=="active"){show("referralPanel",false);return;}
  const link=new URL(window.location.pathname,window.location.origin);
  link.searchParams.set("ref",member.id);
  $("referralLink").value=link.toString();
  show("referralPanel",true);
}
$("copyReferralBtn").addEventListener("click",async()=>{
  const value=$("referralLink").value;
  try{await navigator.clipboard.writeText(value);$("referralMsg").textContent="Voacopy ilay lien. Azonao zaraina amin’ny namanao izao.";}
  catch(e){$("referralLink").focus();$("referralLink").select();const ok=document.execCommand("copy");$("referralMsg").textContent=ok?"Voacopy ilay lien.":"Tsindrio ela ilay lien dia safidio Copier.";}
});
$("shareReferralBtn").addEventListener("click",async()=>{
  const value=$("referralLink").value;
  if(navigator.share){try{await navigator.share({title:"ROSCA & DOWNLINE COMMUNITY",text:"Midira amin'ny ROSCA amin'ity lien de parrainage ity:",url:value});}catch(e){}}
  else {try{await navigator.clipboard.writeText(value);$("referralMsg").textContent="Voacopy ilay lien; azonao apetaka amin’ny WhatsApp na Messenger."; }catch(e){$("referralLink").focus();$("referralLink").select();$("referralMsg").textContent="Adikao ilay lien dia zarao amin’ny namanao.";}}
});

let currentDepositDue = null;

function configureDepositOptions(member){
  const select=$("depositType");
  const status=String(member?.status||"").toLowerCase();
  const pending=status==="pending";
  const active=status==="active";
  const combinedOption=select.querySelector('option[value="combined"]');
  const contributionOption=select.querySelector('option[value="contribution"]');

  if(combinedOption) combinedOption.hidden=!pending;
  if(contributionOption) contributionOption.hidden=!active;
  select.value=pending?"combined":active?"contribution":"";
  select.disabled=!(pending||active);
  $("depositAmount").value="";
  $("depositAmount").step="any";

  const button=$("depositForm").querySelector('button[type="submit"]');
  if(button) button.disabled=true;

  let breakdown=$("depositDueBreakdown");
  if(!breakdown){
    breakdown=document.createElement("div");
    breakdown.id="depositDueBreakdown";
    breakdown.className="muted";
    breakdown.style.margin="8px 0 12px";
    $("depositAmount").closest("label").insertAdjacentElement("afterend",breakdown);
  }
  breakdown.textContent=member?"Kajiana ny vola tokony haloanao...":"Tsy misy kaonty mpikambana.";
}

async function loadDepositDue(member){
  currentDepositDue=null;
  const button=$("depositForm").querySelector('button[type="submit"]');
  const amountInput=$("depositAmount");
  const breakdown=$("depositDueBreakdown");
  if(!member){
    amountInput.value="";
    if(button) button.disabled=true;
    if(breakdown) breakdown.textContent="Tsy misy kaonty mpikambana.";
    return null;
  }

  try{
    const {data,error}=await db.rpc("get_my_deposit_due");
    if(error) throw error;
    const due=typeof data==="string"?JSON.parse(data):data;
    if(!due || !Number.isFinite(Number(due.amount)) || Number(due.amount)<0){
      throw new Error("Valin'ny kajy dépôt tsy marina.");
    }

    const status=String(member.status||"").toLowerCase();
    const expectedType=status==="pending"?"combined":status==="active"?"contribution":null;
    if(!expectedType || due.payment_type!==expectedType){
      throw new Error("Tsy mifanaraka amin'ny sata-nao ny kajy dépôt.");
    }

    currentDepositDue=due;
    $("depositType").value=expectedType;
    amountInput.value=Number(due.amount).toFixed(2);
    if(breakdown){
      if(expectedType==="combined"){
        breakdown.textContent="Droit d’adhésion: 1.00 USDT · Contribution initiale: 3.00 USDT · Total: 4.00 USDT";
      }else{
        const weeks=Array.isArray(due.due_weeks)?due.due_weeks:[];
        breakdown.textContent=
          "Contributions ("+Number(due.week_count||0)+" semaine): "+Number(due.contribution_due||0).toFixed(2)+
          " USDT · Pénalités ("+Number(due.penalty_count||0)+"): "+Number(due.penalty_due||0).toFixed(2)+
          " USDT · Total: "+Number(due.amount).toFixed(2)+" USDT"+
          (weeks.length?" · Herinandro: "+weeks.map(dateOnly).join(", "):"");
      }
    }
    if(button) button.disabled=Number(due.amount)<=0;
    if(Number(due.amount)<=0 && breakdown){
      breakdown.textContent="Tsy misy contribution na pénalité tokony haloanao amin'izao fotoana izao.";
    }
    return due;
  }catch(error){
    amountInput.value="";
    if(button) button.disabled=true;
    if(breakdown) breakdown.textContent="Tsy afaka maka ny vola tokony haloanao: "+(error?.message||String(error));
    console.error("get_my_deposit_due:",error);
    return null;
  }
}
async function loadHoldingsWingsHistory(member){
  const targets=["holdingsWingsHistory","myHoldingsWingsHistory"];
  if(!member){
    targets.forEach(id=>{ if($(id)) $(id).innerHTML='<p class="muted">Tsy mbola misy angona.</p>'; });
    return;
  }
  const {data,error}=await db.from("holdings_wings_rewards")
    .select("first_month,second_month,third_month,first_rank,second_rank,third_rank,reward_amount,status,awarded_at")
    .eq("member_id",member.id)
    .order("third_month",{ascending:false});
  if(error){
    targets.forEach(id=>{ if($(id)) $(id).innerHTML='<p class="error">Tsy afaka mamaky ny historique HOLDINGS WINGS: '+esc(error.message)+'</p>'; });
    return;
  }
  const rows=(data||[]).map(x=>[
    [x.first_month,x.second_month,x.third_month].map(m=>m?new Date(m+"T12:00:00").toLocaleDateString("fr-FR",{month:"short",year:"numeric"}):"—").join(" → "),
    [x.first_rank,x.second_rank,x.third_rank].map(r=>r?"Top "+r:"—").join(" / "),
    fmt(x.reward_amount),
    String(x.status||"pending").toUpperCase(),
    date(x.awarded_at)
  ]);
  const markup=rows.length
    ? "<table><thead><tr>"+["Volana 3 misesy","Laharana","Valisoa","Sata historique","Daty"].map(h=>"<th>"+esc(h)+"</th>").join("")+"</tr></thead><tbody>"+rows.map(row=>"<tr>"+row.map(v=>"<td>"+esc(String(v??""))+"</td>").join("")+"</tr>").join("")+"</tbody></table>"
    : '<p class="muted">Mbola tsy nahazo HOLDINGS WINGS ianao.</p>';
  targets.forEach(id=>{ if($(id)) $(id).innerHTML=markup; });
}

async function loadMemberData(){
  if(!currentUser)return;
  const {data:member,error:memberError}=await db.from("members").select("id,status,membership_fee_paid,unpaid_weeks,total_penalty").eq("auth_user_id",currentUser.id).maybeSingle();
  if(memberError){msg("globalMsg","Erreur lecture membre: "+memberError.message,true);return;}
  currentMember=member;
  await loadLudoHeaderBalance();
  if(member) await loadMyLudoSCRequests();
  configureDepositOptions(member);
  await loadDepositDue(member);
  await loadHoldingsWingsHistory(member);
  if(member)msg("globalMsg","Membre trouvé dans l’application : "+member.status);
  renderReferralLink(member);
  if(member){
    const {data:b}=await db.from("member_balances").select("savings_balance,commission_balance,reserved_savings,reserved_commission").eq("member_id",member.id).maybeSingle();
    const penaltyTotal=Number(member.total_penalty||0);
    const unpaidWeeks=Number(member.unpaid_weeks||0);
    $("totalPenalty").textContent=fmt(penaltyTotal);
    $("unpaidWeeks").textContent=String(unpaidWeeks)+" semaine(s)";
    const {data:penalties,error:penaltyError}=await db.from("member_penalties").select("week_date,amount,status").eq("member_id",member.id).order("week_date",{ascending:false});
    if(penaltyError){
      msg("penaltyMsg","Tsy afaka mamaky ny historique pénalité: "+penaltyError.message,true);
    }else{
      const penaltyRows=(penalties||[]).map(x=>[
        date(x.week_date),
        fmt(x.amount),
        String(x.status||"").toLowerCase()==="paid"?"Voaloa":String(x.status||"").toLowerCase()==="unpaid"?"Tsy mbola voaloa":x.status||""
      ]);
      renderTable("myPenalties",["Herinandro","Vola","Sata"],penaltyRows);
      msg("penaltyMsg",penaltyTotal>0?"Pénalité voarakitra ao amin'ny kaontinao.":"Tsy mbola misy pénalité voarakitra.");
    }
    const savings=Number(b?.savings_balance||0), commission=Number(b?.commission_balance||0);
    let mining=0;
    show("miningBonusPanel",String(member.status).toLowerCase()==="active");
    if(String(member.status).toLowerCase()==="active"){
      const {data:mine,error:miningError}=await db.rpc("get_my_mining");
      if(miningError){
        msg("miningBonusInfo","Tsy afaka mamaky ny Mining: "+miningError.message,true);
      }else if(mine?.error){
        msg("miningBonusInfo","Mining: "+mine.error,true);
      }else{
        mining=Number(mine?.mining_balance||0);
        startMiningTicker(mining, mine?.bonus_active, mine?.bonus_until, mine?.bonus_referral_count, savings, commission);
        if(mine?.bonus_active && mine?.bonus_until){
          msg("miningBonusInfo","Bonus parrainage mandeha hatramin'ny "+new Date(mine.bonus_until).toLocaleString()+" · Filleul ACTIVE voaisa: "+Number(mine.bonus_referral_count||0));
        }else{
          msg("miningBonusInfo","Base Mining mandeha ho azy. Azonao alefa mandritra ny 24 ora ny bonus raha manana filleul ACTIVE.");
        }
      }
    }else{
      if(miningTicker) clearInterval(miningTicker);
      miningTicker=null; miningDisplayState=null;
      msg("miningBonusInfo","Miandry activation ho ACTIVE ny kaontinao vao manomboka ny Mining.");
    }
    await loadMyReferrals(member);
    $("savings").textContent=fmt(savings);$("commission").textContent=fmt(commission);
    $("miningBalance").textContent=fmt(mining);
    $("totalBalance").textContent=fmt(savings+commission+mining);
    $("reservedSavings").textContent="Voatokana: "+fmt(b?.reserved_savings);
    $("reservedCommission").textContent="Voatokana: "+fmt(b?.reserved_commission);
    const {data:d}=await db.from("deposit_requests").select("amount,status,tx_hash,created_at,admin_note").eq("member_id",member.id).order("created_at",{ascending:false});
    const {data:w}=await db.from("withdrawal_requests").select("amount,status,withdrawal_type,faucetpay_email,faucetpay_tx_id,created_at,admin_note").eq("member_id",member.id).order("created_at",{ascending:false});
    const {data:ludoWithdrawals,error:ludoWithdrawalsError}=await db.from("ludo_withdrawal_requests").select("amount_sc,status").eq("member_id",member.id);
    if(ludoWithdrawalsError) msg("globalMsg","Retrait total Ludo SC: "+ludoWithdrawalsError.message,true);
    const ludoWithdrawalTotal=(ludoWithdrawals||[]).filter(x=>String(x.status||"").toLowerCase()==="completed").reduce((sum,x)=>sum+Number(x.amount_sc||0),0);
    const depositTotal=(d||[]).filter(x=>["approved","completed"].includes(x.status)).reduce((sum,x)=>sum+Number(x.amount||0),0);
    const withdrawalBase=(w||[]).filter(x=>x.status==="completed").reduce((sum,x)=>sum+Number(x.amount||0),0);
    const {data:paidTurnTotal,error:turnTotalError}=await db.rpc("get_my_paid_turn_total");
    if(turnTotalError) msg("globalMsg","Retrait total tour: "+turnTotalError.message,true);
    const withdrawalTotal=withdrawalBase+Number(paidTurnTotal||0);
    $("totalDeposits").textContent=fmt(depositTotal);
    $("totalWithdrawals").textContent=fmt(withdrawalTotal);
    const ludoTotalHost=$("totalLudoWithdrawals");
    if(ludoTotalHost) ludoTotalHost.textContent=ludoWithdrawalTotal.toLocaleString("fr-FR")+" SC";
    renderTable("myDeposits",["Vola","Sata","TxID","Daty","Fanamarihana"],(d||[]).map(x=>[fmt(x.amount),x.status,x.tx_hash||"",date(x.created_at),x.admin_note||""]));
    renderTable("myWithdrawals",["Vola","Karazana","Sata","FaucetPay","Transaction ID","Daty","Fanamarihana"],(w||[]).map(x=>[fmt(x.amount),x.withdrawal_type,x.status,x.faucetpay_email,x.faucetpay_tx_id||"Miandry ID",date(x.created_at),x.admin_note||""]));
  } else {
    if(miningTicker) clearInterval(miningTicker);
    miningTicker=null; miningDisplayState=null;
    $("savings").textContent=fmt(0);$("commission").textContent=fmt(0);
    $("miningBalance").textContent=fmt(0);$("totalBalance").textContent=fmt(0);
    show("miningBonusPanel",false);
    $("totalDeposits").textContent=fmt(0);$("totalWithdrawals").textContent=fmt(0);
    if($("totalLudoWithdrawals")) $("totalLudoWithdrawals").textContent="0 SC";
    $("totalPenalty").textContent=fmt(0);$("unpaidWeeks").textContent="0 semaine(s)";
    msg("penaltyMsg","Tsy mbola misy pénalité.");
    renderTable("myPenalties",["Herinandro","Vola","Sata"],[]);
    renderTable("myDeposits",["Dépôt"],[]);renderTable("myWithdrawals",["Retrait"],[]);
    msg("globalMsg","Tsy mbola mifandray amin'ny kaonty membre ny profil. Mifandraisa amin'ny Admin.",true);
  }
}
async function loadChallengeData(){
  const now = new Date();
  const monthStart = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-01`;
  $("challengeMonthLabel").textContent = "Volana: " + now.toLocaleDateString("fr-FR",{month:"long",year:"numeric"});
  $("challengeLeaderboard").innerHTML='<p class="muted">Ampidirina...</p>';
  $("challengeWinners").innerHTML='<p class="muted">Ampidirina...</p>';

  const [{data:ranking,error:rankingError},{data:winners,error:winnersError}] = await Promise.all([
    db.rpc("get_monthly_challenge_leaderboard",{p_month:monthStart}),
    db.from("monthly_challenge_results")
      .select("challenge_month,winner_name,rank,qualifying_referrals,prize_amount")
      .order("challenge_month",{ascending:false})
      .order("rank",{ascending:true})
      .limit(3)
  ]);

  if(rankingError){
    $("challengeLeaderboard").innerHTML='<p class="error">Tsy afaka mamaky ny classement: '+esc(rankingError.message)+'</p>';
  }else{
    const rows=(ranking||[]).map(x=>[
      x.challenge_rank,
      x.full_name||"—",
      Number(x.qualifying_referrals||0),
      Number(x.total_active_referrals||0),
      x.eligible?"ÉLIGIBLE":"Tsy mbola eligible"
    ]);
    renderTable("challengeLeaderboard",["Laharana","Anarana","Filleuls ACTIVE tamin’ity volana ity","Total ACTIVE","Sata"],rows);
  }

  if(winnersError){
    $("challengeWinners").innerHTML='<p class="error">Tsy afaka mamaky ny mpandresy: '+esc(winnersError.message)+'</p>';
  }else{
    const rows=(winners||[]).map(x=>[
      new Date(x.challenge_month+"T12:00:00").toLocaleDateString("fr-FR",{month:"long",year:"numeric"}),
      x.rank,
      x.winner_name,
      Number(x.qualifying_referrals||0),
      fmt(x.prize_amount)+" · Commission"
    ]);
    renderTable("challengeWinners",["Volana","Laharana","Anarana","Filleuls","Loka"],rows);
  }
}

$("toggleMyReferralsBtn").addEventListener("click",()=>{
  if(currentProfile?.role!=="admin"){openMemberPage("myReferralsPanel");show("myReferralsContent",true);return;}
  const content=$("myReferralsContent");
  const opening=content.classList.contains("hidden");
  content.classList.toggle("hidden",!opening);
  $("toggleMyReferralsBtn").setAttribute("aria-expanded",String(opening));
  $("toggleMyReferralsBtn").querySelector(".referrals-toggle-icon").textContent=opening?"−":"＋";
});

async function loadMyReferrals(member){
  const panel=$("myReferralsPanel");
  if(!member || String(member.status).toLowerCase()!=="active"){
    show("myReferralsPanel",false);
    return;
  }
  show("myReferralsPanel",true);
  const {data:earnedCommissions,error:earnedError}=await db.from("referral_commissions").select("amount").eq("member_id",member.id);
  const earnedTotal=(earnedCommissions||[]).reduce((sum,item)=>sum+Number(item.amount||0),0);
  $("referralEarnedTotal").textContent=earnedError?"Bonus: — USDT":"Bonus: "+earnedTotal.toFixed(8)+" USDT";
  show("myReferralsContent",false);
  $("toggleMyReferralsBtn").setAttribute("aria-expanded","false");
  $("toggleMyReferralsBtn").querySelector(".referrals-toggle-icon").textContent="＋";
  $("myReferralsList").innerHTML='<p class="muted">Ampidirina...</p>';
  const {data:referrals,error}=await db.rpc("get_my_referrals");
  if(error){
    $("myReferralsList").innerHTML='<p class="error">Tsy afaka mamaky ny filleuls: '+esc(error.message)+'</p>';
    $("myReferralsCounts").textContent="";
    return;
  }
  const rows=referrals||[];
  const active=rows.filter(x=>String(x.member_status).toLowerCase()==="active").length;
  const pending=rows.filter(x=>String(x.member_status).toLowerCase()==="pending").length;
  $("myReferralsCounts").textContent="Total: "+rows.length+" · ACTIVE: "+active+" · PENDING: "+pending;
  renderTable("myReferralsList",["Anarana","Sata","Daty nisoratana"],rows.map(x=>[
    x.full_name||"—",
    String(x.member_status||"").toUpperCase(),
    date(x.joined_at)
  ]));
}
function subscribeCommunityRoster(){
  if(communityRosterChannel) db.removeChannel(communityRosterChannel);
  communityRosterChannel=db.channel("community-roster-live")
    .on("postgres_changes",{event:"*",schema:"public",table:"members"},()=>{
      loadCommunityLists();
    })
    .subscribe();
}

async function loadCommunityLists(){
  const rosterEl=$("memberRoster"),turnEl=$("publicTurnList");
  rosterEl.innerHTML='<p class="muted">Ampidirina...</p>';
  turnEl.innerHTML='<p class="muted">Ampidirina...</p>';
  const [{data:roster,error:rosterError},{data:turns,error:turnError}]=await Promise.all([
    db.rpc("get_member_roster"),
    db.rpc("get_public_turn_list")
  ]);

  // Ny gross sy datin'ny tour manaraka an'ity membre ity ihany no aseho eo amin'ny bokotra.
  const myTurnButton=$("togglePublicTurnListBtn");
  if(myTurnButton && currentMember?.id){
    const {data:myTurn,error:myTurnError}=await db
      .from("member_turns")
      .select("scheduled_date,gross_amount")
      .eq("member_id",currentMember.id)
      .eq("status","waiting")
      .order("turn_number",{ascending:true})
      .limit(1)
      .maybeSingle();

    const icon='<span id="publicTurnListToggleIcon" aria-hidden="true">＋</span>';
    if(myTurnError){
      console.warn("Tsy afaka mamaky ny tour manokan'ny membre:",myTurnError.message);
      myTurnButton.innerHTML='📋 LISITRY NY FANDRAISANA TOUR '+icon;
    }else if(myTurn){
      const parts=String(myTurn.scheduled_date||"").slice(0,10).split("-");
      const shortDate=parts.length===3?parts[2]+"-"+parts[1]+"-"+parts[0].slice(-2):"—";
      const gross=Number(myTurn.gross_amount||0).toLocaleString("en-US",{maximumFractionDigits:2});
      myTurnButton.innerHTML='📋 LISITRY NY FANDRAISANA TOUR '+gross+'$ ['+shortDate+'] '+icon;
    }else{
      myTurnButton.innerHTML='📋 LISITRY NY FANDRAISANA TOUR '+icon;
    }
  }

  if(rosterError) rosterEl.innerHTML='<p class="error">Tsy afaka mamaky ny lisitry ny mpikambana: '+esc(rosterError.message)+'</p>';
  else {
    // Show ACTIVE members first and move PENDING members to the end.
    // Keep the original member_number values and preserve order within each status.
    const orderedRoster=[...(roster||[])].sort((a,b)=>{
      const rank=status=>{
        const value=String(status||"").toLowerCase();
        return value==="active"?0:value==="pending"?2:1;
      };
      return rank(a.member_status)-rank(b.member_status);
    });
    const rosterIds=orderedRoster.map(x=>x.member_id).filter(Boolean);
    const rosterAvatars=await getMemberAvatarMap(rosterIds);
    rosterEl.innerHTML='<div class="member-roster-cards">'+orderedRoster.map(x=>{
      const id=x.member_id||"";
      return '<button type="button" class="member-roster-card" data-member-profile="'+esc(id)+'" '+(!id?"disabled":"")+'>'+profileAvatarHtml(rosterAvatars.get(id)||"",x.full_name)+'<span class="member-roster-number">'+esc(x.member_number||"")+'</span><span class="member-roster-name">'+esc(x.full_name||"Mpikambana")+'</span><span class="member-roster-status">'+esc(x.member_status||"")+'</span><span class="member-roster-open">Hijery profil ›</span></button>';
    }).join("")+"</div>";
    if(currentProfile?.role!=="admin" && currentMember){
      const myName=currentMember.full_name||currentProfile?.full_name||"";
      const myIndex=orderedRoster.findIndex(x=>String(x.full_name||"").trim().toLowerCase()===String(myName).trim().toLowerCase());
      if(myIndex>=0){
        const myNumber=orderedRoster[myIndex].member_number||myIndex+1;
        $("rolePill").textContent=String(myNumber)+"/"+String(roster.length);
      } else {
        $("rolePill").textContent="MEMBRE";
      }
    }
  }
  if(turnError) turnEl.innerHTML='<p class="error">Tsy afaka mamaky ny lisitry ny tours: '+esc(turnError.message)+'</p>';
  else {
    // In the community section, show only turns assigned to ACTIVE members.
    // Sort by scheduled date first, then by the official turn number.
    const activeNames=new Set((roster||[])
      .filter(x=>String(x.member_status||"").toLowerCase()==="active")
      .map(x=>String(x.full_name||"").trim().toLowerCase()));
    const activeTurns=(turns||[])
      .filter(x=>activeNames.has(String(x.receiver_name||"").trim().toLowerCase()))
      .sort((a,b)=>{
        const da=String(a.scheduled_date||"9999-12-31");
        const db=String(b.scheduled_date||"9999-12-31");
        return da.localeCompare(db)||Number(a.turn_number||0)-Number(b.turn_number||0);
      });
    renderTurnRows("publicTurnList",activeTurns.map(x=>({turn_number:x.turn_number,scheduled_date:x.scheduled_date,receiver_name:x.receiver_name,status:x.turn_status,faucetpay_tx_id:x.faucetpay_tx_id,paid_at:x.paid_at})),false);
  }
}
function turnStatusBadge(status){
  const value=String(status||"").toLowerCase();
  const label=value==="paid"?"PAID":value==="waiting"?"WAITING":String(status||"—").toUpperCase();
  const cls=value==="paid"?"paid":value==="waiting"?"waiting":"other";
  return '<span class="turn-status-badge '+cls+'">'+esc(label)+'</span>';
}
function renderTurnRows(target,rows,withActions){
  const el=$(target);
  if(!rows.length){el.innerHTML='<p class="muted">Tsy mbola misy tour.</p>';return;}
  const heads=["Tour","Daty","Mpandray","Sata"];
  if(withActions) heads.push("Gross","Épargne","Net à envoyer");
  heads.push("FaucetPay TxID","Daty nandoavana");
  el.innerHTML="<table><thead><tr>"+heads.map(h=>'<th>'+esc(h)+'</th>').join("")+(withActions?"<th>Action</th>":"")+"</tr></thead><tbody>"+
    rows.map(t=>{
      const amountCells=withActions
        ? '<td>'+esc(fmt(t.gross_amount))+'</td><td>'+esc(fmt(t.savings_amount))+'</td><td><strong>'+esc(fmt(t.net_amount))+'</strong></td>'
        : "";
      const actionCell=withActions
        ? '<td>'+(String(t.status||"").toLowerCase()==="waiting"
          ? '<button class="action" data-action="mark-turn-paid" data-type="turn" data-id="'+esc(String(t.id))+'" data-net-amount="'+esc(String(t.net_amount??0))+'" data-receiver-name="'+esc(t.receiver_name||"Mpandray")+'">CONFIRMER PAIEMENT + TxID</button>'
          : "—")+'</td>'
        : "";
      return '<tr><td>'+esc(String(t.turn_number??""))+'</td><td>'+esc(dateOnly(t.scheduled_date))+'</td><td>'+esc(t.receiver_name||"—")+'</td><td>'+turnStatusBadge(t.status)+'</td>'+amountCells+'<td>'+esc(t.faucetpay_tx_id||"—")+'</td><td>'+esc(date(t.paid_at)||"—")+'</td>'+actionCell+'</tr>';
    }).join("")+
    "</tbody></table>";
}
function dateOnly(s){
  if(!s)return "";
  const parts=String(s).split("-");
  return parts.length===3?new Date(Number(parts[0]),Number(parts[1])-1,Number(parts[2])).toLocaleDateString():String(s);
}
function date(s){return s?new Date(s).toLocaleString():"";}
function renderTable(target,heads,rows){
  const el=$(target); if(!rows.length){el.innerHTML='<p class="muted">Tsy mbola misy angona.</p>';return;}
  el.innerHTML="<table><thead><tr>"+heads.map(h=>`<th>${esc(h)}</th>`).join("")+"</tr></thead><tbody>"+rows.map(r=>"<tr>"+r.map(v=>`<td>${esc(String(v??""))}</td>`).join("")+"</tr>").join("")+"</tbody></table>";
}
function esc(s){return String(s??"").replace(/[&<>"\']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","\'":"&#39;"}[c]));}

$("depositType").addEventListener("change",()=>{
  loadDepositDue(currentMember);
});
const depositMessage=(text,error=false)=>{
  msg("depositMsg",text,error);
  msg("globalMsg",text,error);
};
$("depositForm").querySelector('button[type="submit"]').addEventListener("click",()=>{
  depositMessage("Voatsindry ny bokotra. Jerena ny formulaire...");
});
$("depositForm").addEventListener("invalid",()=>{
  depositMessage("Misy saha tsy feno na tsy mety ny format. Hamarino ny email sy TxID.",true);
},true);
$("depositForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const form=e.currentTarget;
  const button=form.querySelector('button[type="submit"]');
  if(!currentUser){
    depositMessage("Tsy hita ny session-nao. Mivoaha (Déconnexion), dia midira indray vao mandefa dépôt.",true);
    return;
  }
  if(button) button.disabled=true;
  depositMessage("Havaozina aloha ny kajy contribution sy pénalité...");
  try{
    const due=await loadDepositDue(currentMember);
    if(!due) throw new Error("Tsy afaka nanamarina ny vola tokony haloanao. Havaozy ny pejy ary andramo indray.");
    if(Number(due.amount)<=0) throw new Error("Tsy misy vola tokony haloanao amin'izao fotoana izao.");
    if(!form.reportValidity()) return;
    if(Number($("depositAmount").value)!==Number(due.amount) || $("depositType").value!==due.payment_type){
      throw new Error("Niova ny kajy dépôt. Hamarino indray ny vola aseho.");
    }
    depositMessage("Alefa any amin'ny serveur ny fangatahana dépôt...");
    const {data,error}=await db.rpc("submit_deposit_request",{
      p_amount:Number(due.amount),
      p_faucetpay_email:$("depositEmail").value.trim(),
      p_tx_hash:$("depositTx").value.trim(),
      p_payment_type:due.payment_type
    });
    if(error) throw error;
    form.reset();
    configureDepositOptions(currentMember);
    depositMessage("Voaray ny fangatahana dépôt. Mbola miandry fanamarinana.");
    await loadMemberData();
  }catch(error){
    depositMessage("Tsy tafiditra ny fangatahana dépôt: "+(error?.message||String(error)),true);
  }finally{
    if(button) button.disabled=!currentDepositDue || Number(currentDepositDue.amount)<=0;
  }
});
function updateWithdrawalMinimum(){
  const type=$("withdrawType").value;
  const minimum=type==="commission"?1:15;
  $("withdrawAmount").min=String(minimum);
  $("withdrawAmount").placeholder="Minimum "+minimum+" USDT";
  $("withdrawMinimumInfo").textContent="Minimum: "+minimum+" USDT";
}
$("withdrawType").addEventListener("change",updateWithdrawalMinimum);
updateWithdrawalMinimum();
$("withdrawForm").addEventListener("submit",async e=>{
  e.preventDefault(); if(!currentUser)return;
  const type=$("withdrawType").value;
  const amount=Number($("withdrawAmount").value);
  const minimum=type==="commission"?1:15;
  if(!Number.isFinite(amount)||amount<minimum){
    return msg("globalMsg","Minimum retrait "+(type==="commission"?"Commission":"Épargne/Mining")+" = "+minimum+" USDT.",true);
  }
  msg("globalMsg","Alefa ny fangatahana retrait...");
  const {data,error}=await db.rpc("submit_withdrawal_request",{p_amount:amount,p_faucetpay_email:$("withdrawEmail").value.trim(),p_withdrawal_type:type});
  if(error)return msg("globalMsg",error.message,true);
  e.target.reset();updateWithdrawalMinimum();msg("globalMsg","Voaray ny fangatahana retrait. Ny vola dia voatokana mandra-pitsarana.");
  await loadMemberData();
});



// =========================================
// TACHES DU JOUR — membre + administration
// =========================================
function renderDailyTaskCounts(tasks,submissions){
  const badge=$("dailyTasksCount");
  if(!badge)return;
  const latestByTask=new Map();
  (submissions||[]).forEach(sub=>{
    if(!latestByTask.has(sub.task_id))latestByTask.set(sub.task_id,sub);
  });
  const completed=(tasks||[]).filter(task=>String(latestByTask.get(task.id)?.status||"").toLowerCase()==="approved").length;
  const unfinished=(tasks||[]).filter(task=>String(latestByTask.get(task.id)?.status||"").toLowerCase()!=="approved");
  const remaining=unfinished.length;
  const rewardRemaining=unfinished.reduce((sum,task)=>sum+Math.max(0,Number(task.reward_sc)||0),0);
  badge.textContent="Mbola tsy vita: "+remaining+" · Vita: "+completed+" · Valisoa: "+rewardRemaining.toLocaleString("fr-FR")+" SC";
}
async function updateDailyTaskDashboardCount(){
  const badge=$("dailyTasksCount");
  if(!badge)return;
  if(!currentUser||!currentMember?.id){badge.textContent="Mbola tsy vita: — · Vita: —";return;}
  const {data:tasks,error}=await db.from("daily_tasks").select("id,reward_sc").eq("is_active",true);
  if(error){badge.textContent="Isa tsy azo";return;}
  const {data:submissions,error:submissionError}=await db.from("daily_task_submissions")
    .select("task_id,status,submitted_at").eq("member_id",currentMember.id).order("submitted_at",{ascending:false});
  if(submissionError){badge.textContent="Isa tsy azo";return;}
  renderDailyTaskCounts(tasks||[],submissions||[]);
}

async function loadDailyTasks(){
  const host=$("dailyTasksList");
  if(!host || !currentUser)return;
  host.innerHTML='<p class="muted">Ampidirina ny asa...</p>';
  const {data:tasks,error}=await db.from("daily_tasks")
    .select("id,title,description,reward_sc,is_automatic,require_text,require_image,require_facebook_name,require_group_name")
    .eq("is_active",true).order("created_at",{ascending:false});
  if(error){host.innerHTML='<p class="error">Tsy afaka mamaky ny asa: '+esc(error.message)+'</p>';return;}
  const {data:submissions,error:submissionError}=await db.from("daily_task_submissions")
    .select("id,task_id,status,admin_message,submitted_at,reviewed_at")
    .eq("member_id",currentMember?.id||"00000000-0000-0000-0000-000000000000");
  renderDailyTaskCounts(tasks||[],submissions||[]);
  if(submissionError){host.innerHTML='<p class="error">Tsy afaka mamaky ny satan’ny porofo: '+esc(submissionError.message)+'</p>';return;}
  const byTask=new Map((submissions||[]).map(s=>[s.task_id,s]));
  if(!tasks?.length){host.innerHTML='<p class="muted">Tsy mbola misy asa azo atao amin’izao fotoana izao.</p>';return;}
  host.innerHTML=tasks.map(task=>{
    const sub=byTask.get(task.id);
    const status=String(sub?.status||"").toLowerCase();
    const locked=status==="pending"||status==="approved";
    const fields=[];
    if(task.require_text)fields.push('<label>Porofo soratra / lien<textarea name="proof_text" rows="3" placeholder="Apetraho eto ny lien na porofo..." '+(locked?'disabled':'')+' required></textarea></label>');
    if(task.require_facebook_name)fields.push('<label>Anarana Facebook<input name="facebook_name" type="text" '+(locked?'disabled':'')+' required></label>');
    if(task.require_group_name)fields.push('<label>Anaran’ny groupe<input name="group_name" type="text" '+(locked?'disabled':'')+' required></label>');
    if(task.require_image)fields.push('<label>Capture d’écran<input name="proof_image" type="file" accept="image/jpeg,image/png,image/webp" '+(locked?'disabled':'')+' required></label>');
    let state=status==="pending"?'Porofo nalefa — miandry fanamarinana':status==="approved"?'Nankatoavina — valisoa efa nampidirina':status==="rejected"?'Nolavina — afaka mandefa porofo vaovao':"Mbola tsy nandefa porofo";
    return '<article class="daily-task-card"><div class="daily-task-head"><div><h3>'+esc(task.title)+'</h3><span class="daily-task-reward">'+Number(task.reward_sc).toLocaleString("fr-FR")+' SC</span></div><span class="daily-task-status '+(status||"new")+'">'+esc(state)+'</span></div><p>'+esc(task.description)+'</p>'+
      (sub?.admin_message?'<p class="daily-task-admin-note"><strong>Hafatra Admin:</strong> '+esc(sub.admin_message)+'</p>':'')+
      (locked?'':'<form class="daily-task-submit-form" data-task-id="'+esc(task.id)+'">'+fields.join("")+'<button class="btn primary" type="submit">Alefa ny porofo</button></form>')+
      '</article>';
  }).join("");
}

async function loadAdminDailyTasks(){
  const taskHost=$("adminDailyTasks");
  const submissionHost=$("adminDailyTaskSubmissions");
  if(!taskHost||!submissionHost)return;
  taskHost.innerHTML='<p class="muted">Ampidirina...</p>';
  submissionHost.innerHTML='<p class="muted">Ampidirina...</p>';
  const {data:tasks,error:taskError}=await db.from("daily_tasks")
    .select("id,title,reward_sc,is_active,is_automatic,created_at")
    .order("created_at",{ascending:false});
  if(taskError){taskHost.innerHTML='<p class="error">'+esc(taskError.message)+'</p>';return;}
  taskHost.innerHTML=tasks?.length
    ?'<div class="table-wrap"><table><thead><tr><th>Asa</th><th>Valisoa</th><th>Karazana</th><th>Sata</th><th>Action</th></tr></thead><tbody>'+
      tasks.map(t=>'<tr><td>'+esc(t.title)+'</td><td>'+Number(t.reward_sc).toLocaleString("fr-FR")+' SC</td><td>'+(t.is_automatic?'Automatique':'Admin')+'</td><td>'+(t.is_active?'ACTIVE':'INACTIVE')+'</td><td><button type="button" class="action" data-action="daily-task-toggle" data-id="'+esc(t.id)+'" data-active="'+String(t.is_active)+'">'+(t.is_active?'Désactiver':'Activer')+'</button></td></tr>').join("")+
      '</tbody></table></div>'
    :'<p class="muted">Tsy mbola misy asa.</p>';
  const {data:subs,error:subsError}=await db.from("daily_task_submissions")
    .select("id,task_id,member_id,proof_text,proof_image_path,facebook_name,group_name,status,admin_message,submitted_at")
    .order("submitted_at",{ascending:false});
  if(subsError){submissionHost.innerHTML='<p class="error">'+esc(subsError.message)+'</p>';return;}
  if(!subs?.length){submissionHost.innerHTML='<p class="muted">Mbola tsy misy porofo nalefan’ny mpikambana.</p>';return;}
  const taskIds=[...new Set(subs.map(s=>s.task_id))], memberIds=[...new Set(subs.map(s=>s.member_id))];
  const [{data:taskRows},{data:memberRows}]=await Promise.all([
    db.from("daily_tasks").select("id,title,reward_sc").in("id",taskIds),
    db.from("members").select("id,full_name").in("id",memberIds)
  ]);
  const taskMap=new Map((taskRows||[]).map(t=>[t.id,t]));
  const memberMap=new Map((memberRows||[]).map(m=>[m.id,m.full_name||"—"]));
  const rendered=await Promise.all(subs.map(async s=>{
    let imageLink="—";
    if(s.proof_image_path){
      const {data}=await db.storage.from("daily-task-proofs").createSignedUrl(s.proof_image_path,3600);
      if(data?.signedUrl)imageLink='<a href="'+esc(data.signedUrl)+'" target="_blank" rel="noopener">Hijery capture</a>';
    }
    const status=String(s.status||"").toUpperCase();
    const action=s.status==="pending"
      ?'<button type="button" class="action" data-action="daily-task-review" data-decision="approved" data-id="'+esc(s.id)+'">APPROUVER</button> <button type="button" class="action reject" data-action="daily-task-review" data-decision="rejected" data-id="'+esc(s.id)+'">REFUSER</button>'
      :"—";
    return '<tr><td>'+esc(memberMap.get(s.member_id)||"—")+'</td><td>'+esc(taskMap.get(s.task_id)?.title||"—")+'</td><td>'+esc(s.proof_text||"—")+'</td><td>'+esc(s.facebook_name||"—")+'</td><td>'+esc(s.group_name||"—")+'</td><td>'+imageLink+'</td><td>'+esc(status)+'</td><td>'+esc(date(s.submitted_at))+'</td><td>'+action+'</td></tr>';
  }));
  submissionHost.innerHTML='<div class="table-wrap"><table><thead><tr><th>Mpikambana</th><th>Asa</th><th>Porofo / lien</th><th>Facebook</th><th>Groupe</th><th>Capture</th><th>Sata</th><th>Daty</th><th>Action</th></tr></thead><tbody>'+rendered.join("")+'</tbody></table></div>';
}

document.addEventListener("click",async e=>{
const recoveryReview=e.target.closest('button[data-action="password-recovery-review"]');
if(recoveryReview){
  const decision=recoveryReview.dataset.decision;
  let note=null;

  if(decision==="rejected"){
    note=prompt("Antony handavana (tsy maintsy fenoina):");
    if(note===null)return;
    if(!note.trim())return alert("Ilaina ny antony.");
  }else{
    if(!confirm("Hanaiky ity fangatahana ity ary hanala 500 SC ve? Haseho eto ny OTP 8 isa."))return;
  }

  recoveryReview.disabled=true;
  try{
    const {data,error}=await db.rpc("review_password_recovery_request",{
      p_request_id:recoveryReview.dataset.id,
      p_decision:decision,
      p_admin_note:note
    });

    if(error)throw error;
    if(!data?.success)throw new Error("Tsy nahomby ny fanamarinana.");

    if(decision==="approved"){
      if(!data.recovery_code)throw new Error("Tsy niverina ny OTP. Jereo ny valin'ny SQL.");

      alert(
        "FANGATAHANA NEKENA\\n\\n"+
        "500 SC nesorina.\\n"+
        "Solde sisa: "+data.remaining_sc+" SC\\n\\n"+
        "Hiseho ho azy ao amin'ny app-n'ilay mpikambana ny OTP mandritra ny 15 minitra."
      );

      msg("globalMsg","Nekena ny fangatahana. 500 SC nesorina; hiseho mivantana amin'ny app-n'ilay mpikambana ny OTP.");
    }else{
      msg("globalMsg","Nolavina ny fangatahana. Tsy nisy SC nesorina.");
    }

    await loadAdminPasswordRecoveryRequests();
  }catch(error){
    msg("globalMsg","Fangatahana récupération: "+(error?.message||String(error)),true);
    recoveryReview.disabled=false;
  }
  return;
}
 
  const closeDailyTasks=e.target.closest("#closeDailyTasksPageBtn");
  if(closeDailyTasks){closeMemberPage();return;}
  const taskCard=e.target.closest("#openDailyTasksBtn");
  if(taskCard){
    if(openMemberPage("dailyTasksPanel"))await loadDailyTasks();
    return;
  }
  const toggle=e.target.closest('button[data-action="daily-task-toggle"]');
  if(toggle){
    const active=toggle.dataset.active==="true";
    if(!confirm(active?"Hanafoana vetivety ity asa ity ve?":"Hampavitrika indray ity asa ity ve?"))return;
    toggle.disabled=true;
    const {error}=await db.from("daily_tasks").update({is_active:!active}).eq("id",toggle.dataset.id);
    if(error){msg("globalMsg","Fanovana asa: "+error.message,true);toggle.disabled=false;return;}
    await loadAdminDailyTasks();
    msg("globalMsg","Voatahiry ny fanovana ny asa.");
    return;
  }
  const review=e.target.closest('button[data-action="daily-task-review"]');
  if(review){
    const decision=review.dataset.decision;
    let note=null;
    if(decision==="rejected"){
      note=prompt("Antony handavana ny porofo (tsy maintsy fenoina):");
      if(note===null)return;
      if(!note.trim())return alert("Ilaina ny antony handavana.");
    }else if(!confirm("Hankato ity porofo ity ary hampiditra ny valisoa SC ao amin’ny wallet Ludo ve?"))return;
    review.disabled=true;
    const {data,error}=await db.rpc("review_daily_task_submission",{
      p_submission_id:review.dataset.id,p_decision:decision,p_admin_message:note
    });
    if(error){msg("globalMsg","Fanamarinana porofo: "+error.message,true);review.disabled=false;return;}
    msg("globalMsg",decision==="approved"?"Nankatoavina ny porofo ary nampidirina ny valisoa SC.":"Nolavina ny porofo ary voatahiry ny antony.");
    await loadAdminDailyTasks();
    if($("dailyTasksPanel")&&!$("dailyTasksPanel").classList.contains("hidden"))await loadDailyTasks();
  }
});

document.addEventListener("submit",async e=>{
  const taskForm=e.target.closest(".daily-task-submit-form");
  if(taskForm){
    e.preventDefault();
    if(!currentUser||!currentMember){msg("dailyTasksMsg","Tsy hita ny kaonty membre. Midira indray.",true);return;}
    const button=taskForm.querySelector('button[type="submit"]');
    button.disabled=true;button.textContent="Alefa...";
    try{
      const fd=new FormData(taskForm);
      const proofText=String(fd.get("proof_text")||"").trim();
      const facebookName=String(fd.get("facebook_name")||"").trim();
      const groupName=String(fd.get("group_name")||"").trim();
      const file=fd.get("proof_image");
      let imagePath=null;
      if(file instanceof File&&file.size>0){
        if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("JPG, PNG na WEBP ihany no azo alefa.");
        if(file.size>8*1024*1024)throw new Error("Lehibe loatra ny sary (8 MB maximum).");
        const ext=file.type==="image/jpeg"?"jpg":file.type==="image/png"?"png":"webp";
        imagePath=currentUser.id+"/"+crypto.randomUUID()+"."+ext;
        const {error:uploadError}=await db.storage.from("daily-task-proofs").upload(imagePath,file,{contentType:file.type,upsert:false});
        if(uploadError)throw uploadError;
      }
      const {error}=await db.rpc("submit_daily_task_proof",{
        p_task_id:taskForm.dataset.taskId,
        p_proof_text:proofText||null,
        p_proof_image_path:imagePath,
        p_facebook_name:facebookName||null,
        p_group_name:groupName||null
      });
      if(error)throw error;
      msg("dailyTasksMsg","Voaray ny porofo. Miandry fanamarinana Admin.");
      await loadDailyTasks();
    }catch(error){
      msg("dailyTasksMsg","Tsy tafavoaka ny porofo: "+(error?.message||String(error)),true);
      button.disabled=false;button.textContent="Alefa ny porofo";
    }
    return;
  }
  if(e.target?.id==="adminDailyTaskForm"){
    e.preventDefault();
    if(currentProfile?.role!=="admin")return;
    const form=e.target,button=form.querySelector('button[type="submit"]');
    const reward=Number($("adminDailyTaskReward").value);
    if(!Number.isSafeInteger(reward)||reward<=0){msg("adminDailyTaskMsg","Ampidiro valisoa SC integer mihoatra ny 0.",true);return;}
    button.disabled=true;
    const {error}=await db.from("daily_tasks").insert({
      title:$("adminDailyTaskTitle").value.trim(),
      description:$("adminDailyTaskDescription").value.trim(),
      reward_sc:reward,
      is_automatic:false,is_active:true,
      require_text:$("adminDailyTaskRequireText").checked,
      require_image:$("adminDailyTaskRequireImage").checked,
      require_facebook_name:$("adminDailyTaskRequireFacebook").checked,
      require_group_name:$("adminDailyTaskRequireGroup").checked,
      created_by:currentUser.id
    });
    if(error){msg("adminDailyTaskMsg","Tsy afaka namorona asa: "+error.message,true);button.disabled=false;return;}
    form.reset();$("adminDailyTaskRequireText").checked=true;
    msg("adminDailyTaskMsg","Voaforona ny asa vaovao.");
    button.disabled=false;
    await loadAdminDailyTasks();
  }
});



async function loadAdminPasswordRecoveryRequests(){
  const host=$("adminPasswordRecoveryRequests"); if(!host)return;
  host.innerHTML='<p class="muted">Ampidirina...</p>';
  const {data,error}=await db.rpc("get_admin_password_recovery_requests");
  if(error){host.innerHTML='<p class="error">'+esc(error.message)+'</p>';return;}
  if(!data?.length){host.innerHTML='<p class="muted">Tsy mbola misy fangatahana.</p>';return;}
  host.innerHTML='<table><thead><tr><th>Anarana</th><th>Email</th><th>Numéro</th><th>Sata</th><th>Daty</th><th>Fanapahan-kevitra</th></tr></thead><tbody>'+
    data.map(x=>'<tr><td>'+esc(x.full_name)+'</td><td>'+esc(x.email)+'</td><td>'+esc(x.phone)+'</td><td>'+esc(x.status)+'</td><td>'+esc(date(x.created_at))+'</td><td>'+(x.status==="pending"?'<button class="action" data-action="password-recovery-review" data-decision="approved" data-id="'+esc(x.id)+'">ACCEPTER + GÉNÉRER OTP</button> <button class="action reject" data-action="password-recovery-review" data-decision="rejected" data-id="'+esc(x.id)+'">REFUSER</button>':'—')+'</td></tr>').join("")+
    '</tbody></table>';
}

async function loadAdminData(){
  const {data:d,error:de}=await db.from("deposit_requests").select("id,member_id,amount,payment_type,status,tx_hash,faucetpay_email,created_at").order("created_at",{ascending:false});
  if(de){msg("globalMsg","Dépôt admin: "+de.message,true);return;}
  $("adminDeposits").innerHTML=tableWithActions(["Vola","Karazana","Sata","TxID","Email FaucetPay","Daty"],(d||[]).map(x=>({id:x.id,status:x.status,values:[fmt(x.amount),x.payment_type,x.status,x.tx_hash||"",x.faucetpay_email,date(x.created_at)]})), "deposit");
  const {data:w,error:we}=await db.from("withdrawal_requests").select("id,member_id,amount,status,withdrawal_type,faucetpay_email,faucetpay_tx_id,created_at").order("created_at",{ascending:false});
  if(we){msg("globalMsg","Retrait admin: "+we.message,true);return;}
  $("adminWithdrawals").innerHTML=tableWithActions(["Vola","Karazana","Sata","Email FaucetPay","Transaction ID","Daty"],(w||[]).map(x=>({id:x.id,status:x.status,values:[fmt(x.amount),x.withdrawal_type,x.status,x.faucetpay_email,x.faucetpay_tx_id||"—",date(x.created_at)]})),"withdrawal");
  const {data:m,error:me}=await db.from("members").select("id,full_name,phone,status,created_at,activated_at,auth_user_id").order("created_at",{ascending:false});
  if(me){msg("globalMsg","Membre admin: "+me.message,true);return;}
  renderMemberTable(m||[]);
  await loadAdminWeeklyContributions(m||[]);
  await loadAdminTurns();
  await loadAdminLudoSCRequests();
  await loadAdminLudoWithdrawals();
  await loadAdminDailyTasks();
  await loadAdminPasswordRecoveryRequests();

}
async function loadAdminWeeklyContributions(members){
  const paidHost=$("adminContributionsPaid");
  const unpaidHost=$("adminContributionsUnpaid");
  if(!paidHost||!unpaidHost)return;
  paidHost.innerHTML='<p class="muted">Ampidirina...</p>';
  unpaidHost.innerHTML='<p class="muted">Ampidirina...</p>';
  const active=(members||[]).filter(m=>String(m.status||"").toLowerCase()==="active");
  if(!active.length){
    paidHost.innerHTML='<p class="muted">Tsy mbola misy mpikambana ACTIVE.</p>';
    unpaidHost.innerHTML='<p class="muted">Tsy mbola misy mpikambana ACTIVE.</p>';
    return;
  }
  const ids=active.map(m=>m.id);
  const {data:contributions,error:ce}=await db.from("contributions").select("id,member_id,amount,paid_at,status,week_date,created_at").in("member_id",ids).eq("status","approved").order("paid_at",{ascending:false});
  if(ce){
    paidHost.innerHTML='<p class="muted">Tsy afaka namaky ny contribution: '+esc(ce.message)+'</p>';
    unpaidHost.innerHTML='<p class="muted">Tsy afaka namaky ny contribution.</p>';
    return;
  }
  const localDateKey=value=>{
    if(!value)return "";
    const d=new Date(value);
    if(Number.isNaN(d.getTime()))return "";
    const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Indian/Antananarivo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(d);
    const get=t=>parts.find(p=>p.type===t)?.value||"";
    return get("year")+"-"+get("month")+"-"+get("day");
  };
  const dateKey=value=>{
    if(!value)return "";
    const str=String(value);
    if(/^\d{4}-\d{2}-\d{2}$/.test(str))return str;
    return localDateKey(str);
  };
  const plusDays=(key,n)=>{
    const [y,m,d]=key.split("-").map(Number);
    const x=new Date(Date.UTC(y,m-1,d+n));
    return x.toISOString().slice(0,10);
  };
  const saturdayOnOrAfter=key=>{
    const [y,m,d]=key.split("-").map(Number);
    const weekday=new Date(Date.UTC(y,m-1,d)).getUTCDay();
    return plusDays(key,(6-weekday+7)%7);
  };
  const today=localDateKey(new Date());
  const endWeek=saturdayOnOrAfter(today);
  const names=new Map(active.map(m=>[m.id,m.full_name||"—"]));
  const paidByWeek=new Map();
  const paidRows=(contributions||[]).map(c=>{
    const member=active.find(m=>m.id===c.member_id);
    const paidDay=localDateKey(c.paid_at||c.created_at);
    const wk=dateKey(c.week_date)||(paidDay?saturdayOnOrAfter(paidDay):"");
    if(wk){
      const key=c.member_id+"|"+wk;
      const existing=paidByWeek.get(key);
      if(!existing||new Date(c.paid_at||c.created_at||0)>new Date(existing.paid_at||existing.created_at||0))paidByWeek.set(key,c);
    }
    return [member?.full_name||"—",wk?dateOnly(wk):"—",fmt(c.amount),date(c.paid_at||c.created_at)||"—",wk||"",c.paid_at||c.created_at||""];
  });
  paidRows.sort((a,b)=>String(b[5]).localeCompare(String(a[5]))||String(b[4]).localeCompare(String(a[4]))||String(a[0]).localeCompare(String(b[0])));
  if(!paidRows.length){
    paidHost.innerHTML='<p class="muted">Tsy mbola misy contribution voaloa.</p>';
  }else{
    const weekColors=new Map();
    const weekKeys=[...new Set(paidRows.map(row=>String(row[1])))].sort((a,b)=>b.localeCompare(a));
    weekKeys.forEach((week,index)=>weekColors.set(week,index%2===0?"weekly-week-a":"weekly-week-b"));
    paidHost.innerHTML="<table><thead><tr>"+["Mpikambana","Herinandro / Tour","Contribution","Daty nandoavana"].map(h=>'<th>'+esc(h)+'</th>').join("")+"</tr></thead><tbody>"+
      paidRows.map(row=>'<tr class="'+weekColors.get(String(row[1]))+'">'+row.slice(0,4).map(value=>'<td>'+esc(String(value??""))+'</td>').join("")+"</tr>").join("")+
      "</tbody></table>";
  }

  const {data:penalties,error:pe}=await db.from("member_penalties").select("id,member_id,week_date,amount,status,created_at").in("member_id",ids).order("week_date",{ascending:false});
  if(pe){
    unpaidHost.innerHTML='<p class="muted">Tsy afaka namaky ny pénalité: '+esc(pe.message)+'</p>';
    return;
  }
  const penaltyByWeek=new Map();
  (penalties||[]).forEach(p=>{
    const key=p.member_id+"|"+dateKey(p.week_date);
    const prev=penaltyByWeek.get(key);
    if(!prev||String(p.status).toLowerCase()==="unpaid")penaltyByWeek.set(key,p);
  });
  const unpaidByMember=new Map();
  active.forEach(m=>{
    const activated=dateKey(m.activated_at||m.created_at);
    if(!activated)return;
    let wk=saturdayOnOrAfter(activated);
    while(wk<=endWeek){
      const key=m.id+"|"+wk;
      const payment=paidByWeek.get(key);
      const penalty=penaltyByWeek.get(key);
      const penaltyStatus=String(penalty?.status||"").toLowerCase();
      const penaltyAmount=penaltyStatus==="unpaid"?Number(penalty.amount||0):0;
      if(!payment||penaltyAmount>0){
        let summary=unpaidByMember.get(m.id);
        if(!summary){
          summary={name:m.full_name||"—",oldWeeks:[],oldAmount:0,newAmount:0,penaltyAmount:0,penaltyWeeks:[]};
          unpaidByMember.set(m.id,summary);
        }
        if(!payment){
          if(wk===endWeek)summary.newAmount+=3;
          else {summary.oldWeeks.push(dateOnly(wk));summary.oldAmount+=3;}
        }
        if(penaltyAmount>0){
          summary.penaltyAmount+=penaltyAmount;
          summary.penaltyWeeks.push(dateOnly(wk));
        }
      }
      wk=plusDays(wk,7);
    }
  });
  paidRows.sort((a,b)=>String(b[1]).localeCompare(String(a[1]))||String(a[0]).localeCompare(String(b[0])));
  const unpaidRows=[...unpaidByMember.values()]
    .filter(x=>x.oldAmount+x.newAmount+x.penaltyAmount>0)
    .sort((a,b)=>a.name.localeCompare(b.name))
    .map(x=>[
      x.name,
      x.oldWeeks.length?x.oldWeeks.join(", "):"—",
      fmt(x.oldAmount),
      fmt(x.newAmount),
      fmt(x.penaltyAmount),
      fmt(x.oldAmount+x.newAmount+x.penaltyAmount),
      x.penaltyWeeks.length?"Misy pénalité tsy voaloa":"Contribution tsy vita"
    ]);
  renderTable("adminContributionsUnpaid",["Mpikambana","Herinandro taloha tsy voaloa","Trosa taloha","Contribution vaovao","Pénalité tsy voaloa","TOTAL tokony haloana","Sata"],unpaidRows);
}
async function loadAdminLudoSCRequests(){
  const host=$("adminLudoSCRequests");
  if(!host) return;
  host.innerHTML='<p class="muted">Ampidirina...</p>';
  const {data,error}=await db.from("ludo_sc_requests")
    .select("id,member_id,requested_sc,request_message,status,admin_message,created_at")
    .order("created_at",{ascending:false});
  if(error){host.innerHTML='<p class="error">'+esc(error.message)+'</p>';return;}
  if(!data?.length){host.innerHTML='<p class="muted">Tsy mbola misy fangatahana SC.</p>';return;}
  const ids=[...new Set(data.map(x=>x.member_id))];
  const {data:members,error:memberError}=await db.from("members").select("id,full_name").in("id",ids);
  if(memberError){host.innerHTML='<p class="error">'+esc(memberError.message)+'</p>';return;}
  const names=new Map((members||[]).map(x=>[x.id,x.full_name]));
  host.innerHTML="<table><thead><tr><th>Mpikambana</th><th>SC angatahina</th><th>Hafatra</th><th>Sata</th><th>Valin'ny Admin</th><th>Daty</th><th>Action</th></tr></thead><tbody>"+
    data.map(x=>'<tr><td>'+esc(names.get(x.member_id)||"—")+'</td><td>'+Number(x.requested_sc).toLocaleString("fr-FR")+'</td><td>'+esc(x.request_message)+'</td><td>'+esc(x.status.toUpperCase())+'</td><td>'+esc(x.admin_message||"—")+'</td><td>'+esc(date(x.created_at))+'</td><td>'+(x.status==="pending"?'<button class="action" data-action="review-ludo-sc" data-decision="approved" data-id="'+esc(x.id)+'">CONFIRMER</button> <button class="action reject" data-action="review-ludo-sc" data-decision="rejected" data-id="'+esc(x.id)+'">REFUSER</button>':"—")+'</td></tr>').join("")+
    "</tbody></table>";
}

async function loadAdminLudoWithdrawals(){
  const host=$("adminLudoWithdrawals");
  if(!host) return;
  host.innerHTML='<p class="muted">Ampidirina...</p>';
  const {data,error}=await db.from("ludo_withdrawal_requests")
    .select("id,member_id,amount_sc,amount_usdt,faucetpay_email,status,admin_message,faucetpay_tx_id,created_at")
    .order("created_at",{ascending:false});
  if(error){host.innerHTML='<p class="error">'+esc(error.message)+'</p>';return;}
  if(!data?.length){host.innerHTML='<p class="muted">Tsy mbola misy fangatahana retrait Ludo.</p>';return;}
  const ids=[...new Set(data.map(x=>x.member_id))];
  const {data:members,error:memberError}=await db.from("members").select("id,full_name").in("id",ids);
  if(memberError){host.innerHTML='<p class="error">'+esc(memberError.message)+'</p>';return;}
  const names=new Map((members||[]).map(x=>[x.id,x.full_name]));
  host.innerHTML='<div class="table-wrap"><table><thead><tr><th>Mpikambana</th><th>SC</th><th>USDT</th><th>Email FaucetPay</th><th>Sata</th><th>TxID</th><th>Daty</th><th>Action</th></tr></thead><tbody>'+
    data.map(x=>{
      let action="—";
      if(x.status==="pending") action='<button class="action" data-action="review-ludo-withdrawal" data-decision="approved" data-id="'+esc(x.id)+'">APPROUVER</button> <button class="action reject" data-action="review-ludo-withdrawal" data-decision="rejected" data-id="'+esc(x.id)+'">REFUSER</button>';
      else if(x.status==="approved") action='<button class="action" data-action="complete-ludo-withdrawal" data-id="'+esc(x.id)+'">CONFIRMER PAIEMENT + TxID</button>';
      return '<tr><td>'+esc(names.get(x.member_id)||"—")+'</td><td>'+Number(x.amount_sc).toLocaleString("fr-FR")+'</td><td>'+Number(x.amount_usdt).toFixed(3)+'</td><td>'+esc(x.faucetpay_email)+'</td><td>'+esc(String(x.status).toUpperCase())+'</td><td>'+esc(x.faucetpay_tx_id||"—")+'</td><td>'+esc(date(x.created_at))+'</td><td>'+action+'</td></tr>';
    }).join("")+
    '</tbody></table></div>';
}

async function loadAdminTurns(){

  const [{data:current,error:currentError},{data:history,error:historyError}]=await Promise.all([
    db.from("member_turns").select("id,turn_number,scheduled_date,status,gross_amount,savings_amount,net_amount,faucetpay_tx_id,paid_at,members(full_name)").order("turn_number",{ascending:true}),
    db.from("member_turns_history").select("history_id,member_id,turn_number,scheduled_date,status,gross_amount,savings_amount,net_amount,faucetpay_tx_id,paid_at").order("turn_number",{ascending:true})
  ]);
  if(currentError){msg("globalMsg","Lisitra tour admin: "+currentError.message,true);return;}
  if(historyError){msg("globalMsg","Historique tour admin: "+historyError.message,true);return;}
  const historyMemberIds=[...new Set((history||[]).map(t=>t.member_id).filter(Boolean))];
  const {data:historyMembers,error:historyMembersError}=historyMemberIds.length
    ? await db.from("members").select("id,full_name").in("id",historyMemberIds)
    : {data:[],error:null};
  if(historyMembersError){msg("globalMsg","Anaran'ny mpandray ao amin'ny historique: "+historyMembersError.message,true);return;}
  const historyNames=new Map((historyMembers||[]).map(m=>[m.id,m.full_name]));
  const rows=[
    ...(history||[]).map(t=>({id:t.history_id,status:t.status,turn_number:t.turn_number,scheduled_date:t.scheduled_date,receiver_name:historyNames.get(t.member_id)||"—",gross_amount:t.gross_amount,savings_amount:t.savings_amount,net_amount:t.net_amount,faucetpay_tx_id:t.faucetpay_tx_id,paid_at:t.paid_at})),
    ...(current||[]).map(t=>({id:t.id,status:t.status,turn_number:t.turn_number,scheduled_date:t.scheduled_date,receiver_name:t.members?.full_name||"—",gross_amount:t.gross_amount,savings_amount:t.savings_amount,net_amount:t.net_amount,faucetpay_tx_id:t.faucetpay_tx_id,paid_at:t.paid_at}))
  ].sort((x,y)=>Number(x.turn_number)-Number(y.turn_number));
  renderTurnRows("adminTurns",rows,true);
}
function renderMemberTable(members){
  const el=$("adminMembers");
  if(!members.length){el.innerHTML='<p class="muted">Tsy mbola misy mpikambana.</p>';return;}
  el.innerHTML="<table><thead><tr><th>Anarana</th><th>Finday</th><th>Email / Fanamarinana</th><th>Sata / Action</th><th>Daty</th></tr></thead><tbody>"+
    members.map(x=>`<tr><td>${esc(x.full_name||"")}</td><td>${esc(x.phone||"")}</td><td>${x.auth_user_id ? '<button class="action" data-action="confirm-member-email" data-id="' + esc(x.id) + '" data-user-id="' + esc(x.auth_user_id) + '">Confirmer email</button>' : "Tsy misy kaonty Auth"}</td><td><span>${esc(x.status||"")}</span> ${x.status==="pending"?`<button class="action" data-action="activate-member" data-type="member" data-id="${x.id}">Activer</button>`:"—"}</td><td>${esc(date(x.created_at))}</td></tr>`).join("")+
    "</tbody></table>";
}
function tableWithActions(heads,rows,type){
  if(!rows.length)return '<p class="muted">Tsy mbola misy fangatahana.</p>';
  return "<table><thead><tr>"+heads.map(h=>`<th>${esc(h)}</th>`).join("")+"<th>Action</th></tr></thead><tbody>"+rows.map(r=>`<tr>${r.values.map(v=>`<td>${esc(String(v??""))}</td>`).join("")}<td>${r.status==="pending"?`<button class="action" data-action="approve" data-type="${type}" data-id="${r.id}">Ekena</button><button class="action reject" data-action="reject" data-type="${type}" data-id="${r.id}">Lavina</button>`:type==="withdrawal"&&r.status==="approved"?`<button class="action" data-action="complete-withdrawal" data-type="${type}" data-id="${r.id}">MARQUER COMME PAYÉ</button>`:type==="turn"&&r.status==="waiting"?`<button class="action" data-action="mark-turn-paid" data-type="turn" data-id="${r.id}">CONFIRMER PAIEMENT + TxID</button>`:"—"}</td></tr>`).join("")+"</tbody></table>";
}
document.addEventListener("click",async e=>{
  const b=e.target.closest("button[data-action]");if(!b)return;
  const decision=b.dataset.action;const type=b.dataset.type;const id=b.dataset.id;
  if(decision==="review-ludo-sc"){
    const review=b.dataset.decision;
    let adminMessage=null;
    if(review==="rejected"){
      adminMessage=prompt("Antony na hafatra fanazavana (tsy maintsy fenoina):");
      if(adminMessage===null)return;
      if(!adminMessage.trim()){alert("Ilaina ny hafatra fanazavana rehefa mandà.");return;}
    }else if(!confirm("Hampiditra ny SC angatahina ao amin'ny solde Ludo ve? Tsy azo averina indroa ity crédit ity."))return;
    b.disabled=true;
    const {error}=await db.rpc("review_ludo_sc_request",{p_request_id:id,p_decision:review,p_admin_message:adminMessage});
    if(error){msg("globalMsg","Fangatahana SC: "+error.message,true);b.disabled=false;return;}
    msg("globalMsg",review==="approved"?"Voamarina ny fangatahana ary nampidirina ao amin'ny solde Ludo ny SC.":"Nolavina ny fangatahana ary voatahiry ny fanazavana.");
    await loadAdminLudoSCRequests();
    await loadLudoGameState();
    return;
  }


  if(decision==="review-ludo-withdrawal"){
    const review=b.dataset.decision;
    let note=null;
    if(review==="rejected"){
      note=prompt("Antony handavana ny retrait (tsy maintsy fenoina):");
      if(note===null)return;
      if(!note.trim())return alert("Ilaina ny antony handavana.");
    }else if(!confirm("Hankato ny fangatahana retrait Ludo ve? Hamarino fa misy vola ampy ao amin'ny mpamatsy alohan'ny handoavana."))return;
    b.disabled=true;
    const {error}=await db.rpc("review_ludo_withdrawal_request",{
      p_request_id:id,p_decision:review,p_admin_message:note
    });
    if(error){msg("globalMsg",error.message,true);b.disabled=false;return;}
    msg("globalMsg",review==="approved"?"Nankatoavina ny retrait Ludo. Alefaso ny paiement vao ampidirina ny TxID.":"Nolavina ny retrait Ludo ary naverina amin'ny solde SC ilay vola.");
    await loadAdminLudoWithdrawals();
    await loadLudoWithdrawalData();
    await loadLudoHeaderBalance();
    return;
  }
  if(decision==="complete-ludo-withdrawal"){
    if(!confirm("Efa nalefanao tamin'ny FaucetPay ve ny vola?"))return;
    const txid=prompt("Ampidiro ny FaucetPay Transaction ID (obligatoire):");
    if(txid===null)return;
    if(!txid.trim())return alert("Tsy maintsy misy FaucetPay TxID.");
    b.disabled=true;
    const {error}=await db.rpc("finalize_ludo_withdrawal_request",{
      p_request_id:id,p_faucetpay_tx_id:txid.trim()
    });
    if(error){msg("globalMsg",error.message,true);b.disabled=false;return;}
    msg("globalMsg","Vita ny retrait Ludo. Voatahiry ny FaucetPay TxID.");
    await loadAdminLudoWithdrawals();
    await loadLudoWithdrawalData();
    await loadLudoHeaderBalance();
    return;
  }

  if(decision==="confirm-member-email"){
    if(!id || !b.dataset.userId)return;
    if(!confirm("Hamarino aloha fa an'ilay mpikambana tokoa ity kaonty ity. Hanamarina ny email nefa tsy handefa mail ve?"))return;
    b.disabled=true;
    const {data,error}=await db.functions.invoke("admin-confirm-member-email",{body:{user_id:b.dataset.userId}});
    if(error){msg("globalMsg","Fanamarinana email: "+(error.message||"Tsy tontosa."),true);b.disabled=false;return;}
    msg("globalMsg",data?.already_confirmed?"Efa voamarina ny email an'ity mpikambana ity.":"Voamarina soa aman-tsara ny email. Tsy niova ny sata maha-mpikambana.");
    b.textContent="Email confirmé";b.disabled=true;
    return;
  }
  if(decision==="activate-member"){
    if(!confirm("Hampavitrika ity mpikambana ity ve?"))return;
    b.disabled=true;
    const {data,error}=await db.rpc("admin_activate_member",{p_member_id:id});
    if(error){msg("globalMsg",error.message,true);b.disabled=false;return;}
    if(data!==true){msg("globalMsg","Tsy niova ny sata. Mety efa active ilay mpikambana na tsy pending intsony.",true);}
    else {msg("globalMsg","Voavitrika soa aman-tsara ny mpikambana.");}
    await loadAdminData();
    return;
  }
  if(decision==="mark-turn-paid"){
    if(type!=="turn")return;
    const netAmount=Number(b.dataset.netAmount||0);
    const receiverName=b.dataset.receiverName||"mpandray tour";
    if(!Number.isFinite(netAmount)||netAmount<=0){
      alert("Tsy mbola voafaritra ny Net à envoyer. Havaozy ny liste Waiting ary aza manamarina aloha.");
      return;
    }
    if(!confirm("Hamarino ny transfert: "+fmt(netAmount)+" no tokony halefa amin'i "+receiverName+". Efa nalefanao tokoa ve io vola io?"))return;
    const txid=prompt("Ampidiro ny FaucetPay Transaction ID an'ilay transfert "+fmt(netAmount)+":");
    if(txid===null)return;
    if(!txid.trim())return alert("Tsy maintsy ampidirina ny FaucetPay Transaction ID.");
    b.disabled=true;
    const {error}=await db.rpc("admin_mark_turn_paid",{p_turn_id:id,p_tx_id:txid.trim()});
    if(error){msg("globalMsg",error.message,true);b.disabled=false;return;}
    msg("globalMsg","Voamarika ho PAID ny tour ary voatahiry ny FaucetPay TxID.");
    await loadAdminData();await loadCommunityLists();
    return;
  }
  if(decision==="complete-withdrawal"){
    if(type!=="withdrawal")return;
    if(!confirm("Efa nalefanao tamin’ny FaucetPay ve ny vola? Tsindrio OK raha efa vita tokoa ny transfert. Ity hetsika ity no hanala ny vola amin’ny solde."))return;
    const txid=prompt("OBLIGATOIRE: Ampidiro ny FaucetPay Transaction ID:");
    if(txid===null)return;
    if(!txid.trim()){alert("Tsy maintsy ampidirina ny FaucetPay Transaction ID vao afaka mamita retrait.");return;}
    b.disabled=true;
    const {error}=await db.rpc("finalize_withdrawal_request",{p_request_id:id,p_faucetpay_tx_id:txid.trim()});
    if(error){msg("globalMsg",error.message,true);b.disabled=false;return;}
    msg("globalMsg","Retrait voamarika ho completed; voava ny solde sy ny réservation.");
    await loadAdminData();await loadMemberData();
    return;
  }
  let note="";
  if(decision==="reject"){note=prompt("Antony handavana (tsy maintsy fenoina):")||"";if(!note.trim())return alert("Ilaina ny antony.");}
  else if(!confirm("Hanova ny sata ho approved ve? Tsy midika izany fa voamarina na nalefa ny vola."))return;
  const rpc=type==="deposit"?"review_deposit_request":"review_withdrawal_request";
  const {error}=await db.rpc(rpc,{p_request_id:id,p_decision:decision==="approve"?"approved":"rejected",p_admin_note:note||null});
  if(error){msg("globalMsg",error.message,true);return;}
  msg("globalMsg","Voavaova ny sata fangatahana.");await loadAdminData();await loadMemberData();
});

db.auth.onAuthStateChange((event,session)=>{
  if(event==="PASSWORD_RECOVERY"){
    show("authView",true);show("appView",false);show("logoutBtn",false);
    show("loginForm",false);show("signupForm",false);show("passwordRecoveryForm",false);show("passwordResetForm",true);
    msg("authMsg","Ampidiro ny teny miafina vaovao.");
  }
  if(event==="SIGNED_OUT"){show("appView",false);show("authView",true);show("logoutBtn",false);}
});
const openGamesViewBtn=$("openGamesViewBtn"),closeGamesViewBtn=$("closeGamesViewBtn"),gamesView=$("gamesView");
if(openGamesViewBtn&&closeGamesViewBtn&&gamesView){
  openGamesViewBtn.addEventListener("click",()=>{
    gamesView.classList.remove("hidden");
    $("appView").classList.add("games-view-active");
    window.scrollTo({top:0,behavior:"instant"});
  });
  closeGamesViewBtn.addEventListener("click",()=>{
    $("appView").classList.remove("games-view-active","games-page-game-open","member-page-open");
    document.querySelectorAll("#appView .member-page-away").forEach(el=>el.classList.remove("member-page-away"));
    gamesView.classList.add("hidden");
    window.scrollTo({top:0,behavior:"instant"});
  });
}

// ROSCA member Stories. Reward timing and balance updates are enforced atomically by Postgres.
let memberStoryGroups=[];
let activeStoryGroup=0;
let activeStoryIndex=0;
function openStoryViewer(groupIndex,storyIndex=0){
 const group=memberStoryGroups[groupIndex];if(!group?.items?.length)return;
 activeStoryGroup=groupIndex;activeStoryIndex=storyIndex;
 const overlay=$("storyViewerOverlay");overlay.classList.remove("hidden");
 document.body.classList.add("story-viewer-open");
 renderStoryViewer();
}
function closeStoryViewer(){
 $("storyViewerOverlay")?.classList.add("hidden");
 document.body.classList.remove("story-viewer-open");
 const media=$("storyViewerMedia");if(media)media.innerHTML="";
}
function renderStoryViewer(){
 const group=memberStoryGroups[activeStoryGroup];const item=group?.items?.[activeStoryIndex];if(!item)return closeStoryViewer();
 $("storyViewerName").textContent=group.name;
 $("storyViewerTime").textContent=new Date(item.created_at).toLocaleString("fr-FR",{timeZone:"Indian/Antananarivo"});
 $("storyViewerAvatar").src=group.avatar||"";
 $("storyViewerCaption").textContent=item.caption||"";
 $("storyViewerProgress").innerHTML=group.items.map((x,i)=>'<span class="'+(i<activeStoryIndex?'done':i===activeStoryIndex?'current':'')+'"><i></i></span>').join("");
 const media=$("storyViewerMedia");
 if(item.media_type==="video")media.innerHTML='<video src="'+item.url.replace(/"/g,"&quot;")+'" autoplay controls playsinline class="story-viewer-video"></video>';
 else media.innerHTML='<img src="'+item.url.replace(/"/g,"&quot;")+'" class="story-viewer-image" alt="Story">';
}
function moveStoryViewer(direction){
 const group=memberStoryGroups[activeStoryGroup];if(!group)return;
 const next=activeStoryIndex+direction;
 if(next>=0&&next<group.items.length){activeStoryIndex=next;renderStoryViewer();return;}
 const nextGroup=activeStoryGroup+direction;
 if(nextGroup>=0&&nextGroup<memberStoryGroups.length){activeStoryGroup=nextGroup;activeStoryIndex=direction>0?0:memberStoryGroups[nextGroup].items.length-1;renderStoryViewer();}
 else closeStoryViewer();
}
async function loadMemberStories(){
 const strip=$("memberStoriesStrip"),feed=$("memberStoriesFeed");
 if(strip)strip.innerHTML='<span class="muted">Ampidirina...</span>';
 if(feed)feed.innerHTML='<p class="muted">Ampidirina...</p>';
 const {data:stories,error}=await db.from("member_stories").select("id,member_id,media_path,media_type,caption,reward_sc,created_at").order("created_at",{ascending:true}).limit(100);
 if(error){if(strip)strip.textContent="Tsy afaka maka Story: "+error.message;if(feed)feed.textContent=error.message;return;}
 if(!stories?.length){memberStoryGroups=[];if(strip)strip.innerHTML='<span class="muted">Mbola tsy misy Story.</span>';if(feed)feed.innerHTML='<p class="muted">Mbola tsy misy Story.</p>';return;}
 const ids=[...new Set(stories.map(s=>s.member_id))];
 const {data:owners,error:ownersError}=await db.rpc("get_member_story_owners",{p_member_ids:ids});
 if(ownersError){console.error("Story owners lookup:",ownersError);if(strip)strip.textContent="Tsy afaka maka ny lisitry ny mpandefa Story: "+ownersError.message;if(feed)feed.textContent=ownersError.message;return;}
 const memberMap=new Map((owners||[]).map(m=>[m.member_id,m]));
 const grouped=new Map();
 for(const s of stories){const m=memberMap.get(s.member_id);if(!m)continue;if(!grouped.has(s.member_id))grouped.set(s.member_id,{member_id:s.member_id,name:m.full_name||"Membre ROSCA",avatar:m.avatar_url||"",items:[]});}
 const groups=[...grouped.values()];
 for(const group of groups){
  const own=stories.filter(s=>s.member_id===group.member_id);
  for(const s of own){
   const {data:signed,error:signedError}=await db.storage.from("member-stories").createSignedUrl(s.media_path,3600);
   if(signedError){console.error("Story media signing failed:",s.media_path,signedError);throw new Error("Tsy afaka manokatra ny rakitra Story ("+(signedError.message||"Storage error") + ").");}
   if(!signed?.signedUrl)throw new Error("Tsy nahazo rohy hijerena ny rakitra Story.");
   group.items.push({...s,url:signed.signedUrl});
  }
 }
 memberStoryGroups=groups.filter(g=>g.items.length);
 if(strip){
  strip.innerHTML=memberStoryGroups.map((g,i)=>{
   const avatar=g.avatar?'<img src="'+g.avatar.replace(/"/g,"&quot;")+'" alt="">':'<span class="story-avatar-fallback">👤</span>';
   return '<button type="button" class="member-story-bubble" data-story-group="'+i+'"><span class="member-story-ring">'+avatar+'</span><small>'+String(g.name).replace(/[&<>"']/g,"")+'</small></button>';
  }).join("")||'<span class="muted">Mbola tsy misy Story.</span>';
  strip.querySelectorAll("[data-story-group]").forEach(btn=>btn.addEventListener("click",()=>openStoryViewer(Number(btn.dataset.storyGroup))));
 }
 if(feed){
  feed.innerHTML=memberStoryGroups.map((g,i)=>'<button type="button" class="member-story-feed-card" data-story-group="'+i+'"><span class="member-story-ring">'+(g.avatar?'<img src="'+g.avatar.replace(/"/g,"&quot;")+'" alt="">':'<span class="story-avatar-fallback">👤</span>')+'</span><strong>'+String(g.name).replace(/[&<>"']/g,"")+'</strong><small>'+g.items.length+' Story</small></button>').join("")||'<p class="muted">Tsy misy Story azo aseho amin’izao.</p>';
  feed.querySelectorAll("[data-story-group]").forEach(btn=>btn.addEventListener("click",()=>openStoryViewer(Number(btn.dataset.storyGroup))));
 }
}
$("closeStoryViewerBtn")?.addEventListener("click",closeStoryViewer);
$("storyViewerPrevBtn")?.addEventListener("click",()=>moveStoryViewer(-1));
$("storyViewerNextBtn")?.addEventListener("click",()=>moveStoryViewer(1));
$("storyViewerOverlay")?.addEventListener("click",e=>{if(e.target?.id==="storyViewerOverlay")closeStoryViewer();});
let storyTouchStartX=0,storyTouchStartY=0;
$("storyViewerOverlay")?.addEventListener("touchstart",e=>{const t=e.changedTouches?.[0];if(t){storyTouchStartX=t.clientX;storyTouchStartY=t.clientY;}},{passive:true});
$("storyViewerOverlay")?.addEventListener("touchend",e=>{const t=e.changedTouches?.[0];if(!t)return;const dx=t.clientX-storyTouchStartX,dy=t.clientY-storyTouchStartY;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.25)moveStoryViewer(dx<0?1:-1);},{passive:true});
document.addEventListener("keydown",e=>{if($("storyViewerOverlay")?.classList.contains("hidden"))return;if(e.key==="Escape")closeStoryViewer();if(e.key==="ArrowRight")moveStoryViewer(1);if(e.key==="ArrowLeft")moveStoryViewer(-1);});

async function publishMemberStory(event){
 event?.preventDefault?.();
 const file=$("memberStoryFile")?.files?.[0];
 if(!file){msg("memberStoryMsg","Misafidiana sary na vidéo aloha vao tsindriana Alefa ny Story.",true);return;}
 const ext=(file.name.split(".").pop()||"").toLowerCase();
 const mimeByExt={jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",gif:"image/gif",mp4:"video/mp4",webm:"video/webm",mov:"video/quicktime"};
 const mediaType=file.type||mimeByExt[ext]||"";
 const allowed=["image/jpeg","image/png","image/webp","image/gif","video/mp4","video/webm","video/quicktime"];
 if(!allowed.includes(mediaType)){msg("memberStoryMsg","Format tsy ekena. Safidio JPG, PNG, WEBP, GIF, MP4, WEBM na MOV.",true);return;}
 if(file.size>25*1024*1024){msg("memberStoryMsg","Mihoatra ny 25 MB ny rakitra.",true);return;}
 if(!currentUser||!currentMember||currentMember.status!=="active"){msg("memberStoryMsg","Mpikambana ACTIVE ihany no afaka mandefa Story.",true);return;}
 const button=$("publishMemberStoryBtn");if(!button){msg("memberStoryMsg","Tsy hita ny bokotra fandefasana. Havaozy ny pejy.",true);return;}button.disabled=true;button.textContent="Alefa...";msg("memberStoryMsg","Eo am-pandefasana ny Story...");
 try{
  const ext=(file.name.split(".").pop()||"media").toLowerCase().replace(/[^a-z0-9]/g,"");
  const path=currentUser.id+"/"+crypto.randomUUID()+"."+ext;
  const {error:uploadError}=await db.storage.from("member-stories").upload(path,file,{contentType:file.type,upsert:false});if(uploadError)throw uploadError;
  const {data,error}=await db.rpc("create_member_story",{p_media_path:path,p_media_type:mediaType.startsWith("video/")?"video":"image",p_caption:$("memberStoryCaption").value||null});
  if(error)throw error;const result=Array.isArray(data)?data[0]:data;$("memberStoryForm").reset();
  msg("memberStoryMsg",Number(result?.awarded_sc)>0?"Story tafapetraka! Nahazo "+result.awarded_sc+" SC ianao. Solde: "+result.balance_sc+" SC.":"Story tafapetraka! Tsy tao anatin’ny 2 minitra ahazoana SC ianao; tsy nisy SC nomena.");
  await loadMemberStories();
 }catch(error){console.error("Story upload:",error);msg("memberStoryMsg","Tsy tafapetraka ny Story: "+(error?.message||error),true);}
 finally{button.disabled=false;}
}
$("publishMemberStoryBtn")?.addEventListener("click",publishMemberStory);
$("refreshMemberStoriesBtn")?.addEventListener("click",loadMemberStories);
$("openMemberStoriesBtn")?.addEventListener("click",async(event)=>{
 event.preventDefault();
 const panel=$("memberStoriesPanel");
 if(!panel)return;
 if(currentProfile?.role!=="admin"){
  const opened=openMemberPage("memberStoriesPanel");
  if(!opened){
   document.querySelectorAll("#appView > *").forEach(el=>{if(el!==panel)el.classList.add(memberPageAwayClass);});
   panel.classList.remove("hidden");
   $("appView")?.classList.add("member-page-open");
  }
 }else{
  panel.classList.remove("hidden");
 }
 await loadMemberStories();
 panel.scrollIntoView({behavior:"smooth",block:"start"});
});
$("closeMemberStoriesBtn")?.addEventListener("click",()=>{if(currentProfile?.role!=="admin")closeMemberPage();else $("memberStoriesPanel")?.classList.add("hidden");});

// Ludo music: play only the first 33 seconds and repeat from 00:00.
const ludoMusic = new Audio("https://zdnlwgqodtiieewxzoda.supabase.co/storage/v1/object/public/Ludo%20audi/ludo.mp3");
ludoMusic.preload = "auto";
ludoMusic.volume = 0.6;
let ludoMusicEnabled = false;
function startLudoMusic(){
  ludoMusicEnabled = true;
  try { if (ludoMusic.currentTime < 0 || ludoMusic.currentTime >= 33) ludoMusic.currentTime = 0; } catch (_) {}
  const play = ludoMusic.play();
  if (play && typeof play.catch === "function") play.catch(error => {
    ludoMusicEnabled = false;
    const button = $("ludoMusicToggle");
    if (button) button.textContent = "▶ ALEFASO NY HIRA";
    console.warn("Ludo music playback:", error?.message || error);
  });
  const button = $("ludoMusicToggle");
  if (button) button.textContent = "⏸ ATSAHARO NY HIRA";
}
function stopLudoMusic(){
  ludoMusicEnabled = false;
  ludoMusic.pause();
  const button = $("ludoMusicToggle");
  if (button) button.textContent = "▶ ALEFASO NY HIRA";
}
ludoMusic.addEventListener("timeupdate", () => {
  if (ludoMusicEnabled && ludoMusic.currentTime >= 33) {
    ludoMusic.currentTime = 0;
    ludoMusic.play().catch(() => {});
  }
});
$("ludoMusicToggle")?.addEventListener("click", () => {
  if (ludoMusicEnabled && !ludoMusic.paused) stopLudoMusic();
  else startLudoMusic();
});
$("ludoGameCard")?.addEventListener("click",()=>{
  const panel=$("ludoSocialPanel");
  if(!panel)return;
  panel.classList.remove("hidden");
  const details=panel.querySelector(":scope > details");
  if(details)details.open=true;
  if(currentProfile?.role!=="admin")openMemberPage("ludoSocialPanel");
  else gamesView?.classList.add("games-page-game-open");
  panel.scrollIntoView({behavior:"smooth",block:"start"});
  startLudoMusic();
});
$("closeLudoGameBtn")?.addEventListener("click",()=>{
  stopLudoMusic();
  if(currentProfile?.role==="admin"){
    $("ludoSocialPanel")?.classList.add("hidden");
    $("ludoSocialPanel")?.querySelector(":scope > details")?.removeAttribute("open");
    gamesView?.classList.remove("games-page-game-open");
  }else closeMemberPage();
});
document.addEventListener("click",event=>{
  const card=event.target.closest("#fanorinaCard,#snakeGameCard,#rescueHeroCard,#tapTapCard");
  if(card&&gamesView?.classList.contains("games-view-active"))gamesView.classList.add("games-page-game-open");
  if(event.target.closest("#tapTapCard"))window.roscaTapTapRefreshBalance?.();
  const close=event.target.closest("#fanorinaClose,#closeSnakeGameBtn,#rescueCloseBtn,#closeTapTapBtn,#closePrisonEscapeBtn");
  if(close&&currentProfile?.role==="admin")gamesView?.classList.remove("games-page-game-open");
});
const openMoneyMachineBtn=$("openMoneyMachineBtn"),closeMoneyMachineBtn=$("closeMoneyMachineBtn"),moneyMachineView=$("moneyMachineView");
if(openMoneyMachineBtn&&closeMoneyMachineBtn&&moneyMachineView){
  openMoneyMachineBtn.addEventListener("click",()=>{moneyMachineView.classList.remove("hidden");$("appView").classList.add("money-machine-page-active");window.scrollTo({top:0,behavior:"instant"});});
  closeMoneyMachineBtn.addEventListener("click",()=>{$("appView").classList.remove("money-machine-page-active");moneyMachineView.classList.add("hidden");window.scrollTo({top:0,behavior:"instant"});});
}

boot();

if ("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
