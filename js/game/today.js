"use strict";
/* =====================================================================
   📜 Today — three small tasks a day
   ---------------------------------------------------------------------
   The quests were three drawn at random from thirteen, with no day to
   them: a to-do list, never a reason to come back tomorrow. The owner
   asked for "a few things to do every day to improve your game".

   So, every day: three tasks, one of each kind — something in the WORLD,
   a LEVEL, and something to MAKE — drawn only from what this player can
   already do (a task never asks for a shut mode). Each pays ⚡ 2 and a
   few coins; all three open a chest. They turn over at midnight on the
   device. A day skipped costs nothing, and there is no streak to lose
   (game-app-design §10: no loss aversion).

   They start when the market wakes (economy.js marketAwake: the Academy
   done, or level 3), so the first lesson has nothing on it. They live on
   the energy sheet (#quests, power.js), and the ⚡ button carries a dot
   when one is waiting to be claimed.
   ===================================================================== */

const TODAY_TASKS=[
  /* the world */
  {id:"wood", col:"world",em:"🪓",txt:"Gather 20 wood",ev:"collect",res:"wood",n:20},
  {id:"stone",col:"world",em:"⛏️",txt:"Gather 12 stone",ev:"collect",res:"stone",n:12},
  {id:"earn", col:"world",em:"💰",txt:"Earn 60 coins at the market",ev:"earn",n:60},
  {id:"order",col:"world",em:"📋",txt:"Fill a market order",ev:"order",n:1},
  {id:"site", col:"world",em:"🏗️",txt:"Bring 15 things to the build site",ev:"site",n:15,
   need:()=>typeof villageIsOpen==="function"&&villageIsOpen()&&!!villageCur()},
  {id:"duo",  col:"world",em:"🤖",txt:"Run 2 robots at the same time",ev:"duo",n:1,
   need:()=>robots.length>=2},
  /* a level */
  {id:"solve",col:"play",em:"🧩",txt:"Solve a level",ev:"solve",n:1},
  {id:"two",  col:"play",em:"🧩",txt:"Solve 2 levels",ev:"solve",n:2},
  {id:"stars",col:"play",em:"🏆",txt:"Win 2 new puzzle stars",ev:"star",n:2},
  {id:"clean",col:"play",em:"💡",txt:"Solve a level without a hint",ev:"clean",n:1},
  /* something to make */
  {id:"dress",col:"make",em:"🎩",txt:"Dress a robot in something new",ev:"dress",n:1},
  {id:"wear", col:"make",em:"🎨",txt:"Make a piece of clothing",ev:"wear",n:1},
  {id:"design",col:"make",em:"✏️",txt:"Save a level you designed",ev:"design",n:1,
   need:()=>typeof powerModeOpen==="function"&&powerModeOpen("create")},
  {id:"friend",col:"make",em:"🌍",txt:"Solve a level by another player",ev:"community",n:1,
   need:()=>typeof powerModeOpen==="function"&&powerModeOpen("community")&&(typeof ageOk!=="function"||ageOk())}
];
const TODAY_BY={}; for(const t of TODAY_TASKS)TODAY_BY[t.id]=t;
const TODAY_COLS=["world","play","make"];
/* what one task pays, and the chest for all three */
const TODAY_PW=2, TODAY_COINS=25, TODAY_XP=10, CHEST_PW=3, CHEST_COINS=50;

function todayKey(d){
  d=d||new Date();
  const two=v=>(v<10?"0":"")+v;
  return d.getFullYear()+"-"+two(d.getMonth()+1)+"-"+two(d.getDate());
}
function todayOn(){ return typeof marketAwake==="function"?marketAwake():true; }

/* ---------------- state ----------------
   player.today = {d, t:[{id, p, c}], chest}. Read through this: a save can
   come from a file, and a task id it names may no longer exist. */
function todayState(){
  let s=player.today;
  if(!s||typeof s!=="object"||Array.isArray(s))s=player.today={d:"",t:[],chest:0};
  if(typeof s.d!=="string"||s.d.length>12)s.d="";
  if(!Array.isArray(s.t))s.t=[];
  s.t=s.t.filter(x=>x&&typeof x==="object"&&TODAY_BY[x.id]).slice(0,3).map(x=>{
    const d=TODAY_BY[x.id];
    return {id:x.id,p:Math.max(0,Math.min(d.n,Math.floor(+x.p)||0)),c:x.c?1:0};
  });
  s.chest=s.chest?1:0;
  return s;
}
/* a small hash, so a day's three are the same however often it is rolled */
function todayHash(str){
  let h=2166136261;
  for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}
  return h>>>0;
}
function todayRoll(force){
  const s=todayState(), d=todayKey();
  if(!force&&s.d===d&&s.t.length)return false;
  if(!todayOn())return false;
  s.d=d; s.t=[]; s.chest=0;
  let h=todayHash(d+"|"+(typeof seed!=="undefined"?seed:0));
  for(const col of TODAY_COLS){
    const can=TODAY_TASKS.filter(t=>{ if(t.col!==col)return false; try{return !t.need||!!t.need();}catch(_){return false;} });
    if(!can.length)continue;
    const pick=can[h%can.length]; h=todayHash(String(h));
    s.t.push({id:pick.id,p:0,c:0});
  }
  return true;
}
function todayTasks(){ todayRoll(); return todayState().t; }
function todayClaimable(){
  if(!todayOn())return false;
  const s=todayState(); if(s.d!==todayKey())return false;
  for(const x of s.t){ const d=TODAY_BY[x.id]; if(d&&x.p>=d.n&&!x.c)return true; }
  return !s.chest&&s.t.length===3&&s.t.every(x=>x.c);
}

/* ---------------- progress ----------------
   Fed by the same events the old quests were (qProg in engagement.js) and
   by the few they never had: a solved level, a star, an order, the site. */
function todayEv(ev,extra,n){
  if(!todayOn())return;
  n=Math.max(1,Math.floor(+n)||1);
  todayRoll();
  const s=todayState(); let changed=false;
  for(const x of s.t){
    const d=TODAY_BY[x.id]; if(!d||d.ev!==ev||x.p>=d.n)continue;
    if(d.res&&d.res!==extra)continue;
    x.p=Math.min(d.n,x.p+n); changed=true;
    if(x.p>=d.n)whenCalm("today:"+x.id,()=>toast("📜 Task done: "+d.txt+" — tap ⚡ to claim!"),Infinity,false);
  }
  if(!changed)return;
  if(typeof pwSync==="function")pwSync();
  todayLive();
}
function todayClaim(id){
  const s=todayState(), x=s.t.find(y=>y.id===id), d=x&&TODAY_BY[x.id];
  if(!d||x.c||x.p<d.n)return false;
  x.c=1;
  coins+=TODAY_COINS; if(typeof addXP==="function")addXP(TODAY_XP);
  if(typeof powerGive==="function")powerGive(TODAY_PW);
  if(typeof coinFlash==="function")coinFlash();
  if(typeof ccFeel==="function")ccFeel("success");
  if(typeof sfx==="function"){sfx(760,.07);sfx(1040,.08,.08);}
  if(typeof updateHud==="function")updateHud();
  if(typeof saveSoon==="function")saveSoon();
  return true;
}
function todayChest(){
  const s=todayState();
  if(s.chest||s.t.length!==3||!s.t.every(x=>x.c))return false;
  s.chest=1;
  coins+=CHEST_COINS;
  if(typeof powerGive==="function")powerGive(CHEST_PW);
  if(typeof confetti==="function")confetti();
  if(typeof coinFlash==="function")coinFlash();
  if(typeof ccFeel==="function")ccFeel("success");
  if(typeof sfx==="function"){sfx(660,.1);sfx(880,.1,.12);sfx(1320,.14,.24);}
  if(typeof updateHud==="function")updateHud();
  if(typeof saveSoon==="function")saveSoon();
  return true;
}

/* ---------------- the section on the energy sheet ----------------
   One row a task: what to do, how far, what it pays, and Claim. Every
   word its own element (Hebrew matches whole text nodes). Numbers move in
   place (todayLive); the rows are rebuilt only when one turns claimable or
   is claimed — the lesson questsRefresh learned: a list rebuilt under a
   finger swaps the button out of it. */
function todayShape(){
  const s=todayState();
  return s.d+"|"+s.chest+"|"+s.t.map(x=>{const d=TODAY_BY[x.id];return x.id+(x.c?"c":x.p>=d.n?"!":"");}).join(",");
}
function todayRender(el){
  if(!todayOn()){
    const w=document.createElement("div");w.className="td-sec td-off";
    w.innerHTML='<h4 class="qsec">Today</h4><div class="td-none">Daily tasks start once you finish the Academy\'s six basic lessons.</div>';
    el.appendChild(w);
    return;
  }
  todayRoll();
  const s=todayState();
  const w=document.createElement("div");w.className="td-sec";w.dataset.shape=todayShape();
  let h='<h4 class="qsec">Today</h4><div class="td-list">';
  for(const x of s.t){
    const d=TODAY_BY[x.id], ready=x.p>=d.n&&!x.c;
    h+='<div class="td-row'+(x.c?" done":ready?" ready":"")+'" data-id="'+x.id+'">'+
      '<span class="td-em" aria-hidden="true">'+d.em+'</span>'+
      '<div class="td-main"><div class="td-top"><span class="td-txt">'+d.txt+'</span>'+
        '<span class="td-n"></span></div>'+
        '<div class="td-bar" aria-hidden="true"><i></i></div>'+
        '<div class="td-pay"><span>+'+TODAY_PW+' ⚡</span><span>+'+TODAY_COINS+' 🪙</span></div></div>'+
      (x.c?'<span class="td-ok" aria-label="Claimed">✅</span>':
        ready?'<button type="button" class="td-claim">Claim</button>':'')+
      '</div>';
  }
  h+='</div>';
  const all=s.t.length===3&&s.t.every(x=>x.c);
  h+='<div class="td-chest'+(s.chest?" open":all?" ready":"")+'">'+
     '<span class="td-gem" aria-hidden="true">🎁</span>'+
     '<div class="td-main"><b>'+(s.chest?"Chest opened":"All three: a chest")+'</b>'+
       '<div class="td-pay"><span>+'+CHEST_PW+' ⚡</span><span>+'+CHEST_COINS+' 🪙</span></div></div>'+
     (all&&!s.chest?'<button type="button" class="td-claim td-open">Open</button>':'')+
     '</div>'+
     '<div class="td-note">New tasks every day. A day you skip costs nothing.</div>';
  w.innerHTML=h;
  w.querySelectorAll(".td-row .td-claim").forEach(b=>b.addEventListener("click",()=>{
    const id=b.closest(".td-row").dataset.id;
    if(todayClaim(id)){ todayLive(true); }
  }));
  const ob=w.querySelector(".td-open");
  if(ob)ob.addEventListener("click",()=>{ if(todayChest())todayLive(true); });
  el.appendChild(w);
  todayFill(w);
}
function todayFill(w){
  const s=todayState();
  for(const x of s.t){
    const row=w.querySelector('.td-row[data-id="'+x.id+'"]'), d=TODAY_BY[x.id]; if(!row||!d)continue;
    const n=row.querySelector(".td-n"), t=x.p+"/"+d.n;
    if(n&&n.textContent!==t)n.textContent=t;
    const bar=row.querySelector(".td-bar i"), f=(x.p/d.n).toFixed(3);
    if(bar&&bar.style.transform!=="scaleX("+f+")")bar.style.transform="scaleX("+f+")";
  }
}
function todayLive(force){
  const q=$("quests"); if(!q||!q.classList.contains("open"))return;
  const w=document.querySelector("#questList .td-sec"); if(!w)return;
  if(force||w.dataset.shape!==todayShape()){
    const holder=document.createElement("div");
    todayRender(holder);
    w.replaceWith(holder.firstChild);
    return;
  }
  todayFill(w);
}

/* ---------------- a new day ----------------
   Checked on the slow tick; announced once, in the world, at a calm
   moment (fx.js whenCalm) — never over a lesson or a menu. */
let tdAnnounced="";
function todayTick(){
  if(!todayOn())return;
  const fresh=todayRoll();
  const s=todayState();
  if(fresh&&tdAnnounced!==s.d){
    tdAnnounced=s.d;
    whenCalm("today:new",()=>bigToast("📜 Today's three tasks are ready — tap ⚡ at the top."),Infinity,true,3000);
    if(typeof saveSoon==="function")saveSoon();
  }
}
const _tdUpdateHud=window.updateHud;
window.updateHud=function(){
  const r=_tdUpdateHud.apply(this,arguments);
  try{todayTick();}catch(_){}
  return r;
};
