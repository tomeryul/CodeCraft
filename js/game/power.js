"use strict";
/* =====================================================================
   ⚡ Energy — what the world makes, and what everything else costs
   ---------------------------------------------------------------------
   The problem (the owner, 2026-12-15): a new player met nineteen open
   doors on the first day and nothing that said why to pick one. The open
   world earned coins that bought robots that earned coins; nothing in it
   opened or powered anything else, and nothing outside it needed the
   world. A child could jump from lesson two to the Cyber Lab, get stuck,
   and leave.

   So the world becomes the power plant, and two things hang off it:

     ⚡ ENERGY is the player's, not a robot's. Ten to start, one more every
       half hour, filling while the game is closed. Opening a level for the
       first time costs one (outside the Academy); making a new piece of
       clothing costs two. A level once opened is yours: every run, every
       retry, every hint and every replay is free — failing costs nothing,
       because trying and failing is how programs get written.

     🏘️ THE VILLAGE opens the game. Each of the six buildings the robots
       build also opens a mode (PW_GATE) and makes energy faster or bigger
       (PW_BUILD). On day one the world, the Academy, the Puzzle Chapters
       and the clothes maker are open; the rest wait for their building.

   Never sold for money, no ads, no streak to lose. The robots' own
   battery is 🔋 now, so the ⚡ at the top means one thing.

   A save keeps what it earned: a mode it already played stays open, a
   level it already solved stays free, and its energy starts full.
   ===================================================================== */

/* the start, and what each building raises it to */
const PW_MAX0=10, PW_MIN0=30;               // ⚡ max, minutes per ⚡
const PW_BUILD={camp:{max:12},sawmill:{min:25},charger:{min:20},forge:{max:15},factory:{min:15},hall:{max:20,min:10}};
/* which building opens which mode */
const PW_GATE={builds:"camp",create:"sawmill",cyber:"charger",tower:"forge",python:"factory",community:"hall"};
const PW_MODES={builds:{em:"🏗️",name:"Build Projects"},create:{em:"✏️",name:"Create"},
  cyber:{em:"🔐",name:"Cyber Lab"},tower:{em:"🧊",name:"Tower Mode"},
  python:{em:"🐍",name:"Python"},community:{em:"🌍",name:"Community"}};
const PW_LEVEL=1, PW_WEAR=2;
/* rewards may fill past the top; not without end */
const PW_CEIL=99, PW_KEYS=2000;

const pwHas=id=>typeof villageHas==="function"&&villageHas(id);

/* ---------------- state ----------------
   player.power = {n, at, open:{key:1}, seen}. `at` is when the next ⚡
   started filling. A save can come from a file someone else wrote, so it
   is read through this and cleaned once per object it is handed. */
let pwFor=null;
function powerState(){
  let p=player.power;
  if(p&&pwFor===p)return p;
  if(!p||typeof p!=="object"||Array.isArray(p))p=player.power={};
  const n=Math.floor(+p.n);
  p.n=isFinite(n)?Math.max(0,Math.min(PW_CEIL,n)):PW_MAX0;
  const at=+p.at;
  p.at=isFinite(at)&&at>0?at:Date.now();
  const o=(p.open&&typeof p.open==="object"&&!Array.isArray(p.open))?p.open:{}, clean={};
  let k=0;
  for(const key of Object.keys(o)){
    if(k>=PW_KEYS)break;
    if(typeof key==="string"&&key.length<=80&&key!=="__proto__"&&o[key]){clean[key]=1;k++;}
  }
  p.open=clean;
  const t=(p.tried&&typeof p.tried==="object"&&!Array.isArray(p.tried))?p.tried:{}, tc={};
  for(const m in PW_GATE)if(t[m])tc[m]=1;
  p.tried=tc;
  p.seen=p.seen?1:0;
  pwFor=p;
  return p;
}
function powerMax(){
  let m=PW_MAX0;
  for(const id in PW_BUILD){ const b=PW_BUILD[id]; if(b.max&&b.max>m&&pwHas(id))m=b.max; }
  return m;
}
function powerEvery(){
  let m=PW_MIN0;
  for(const id in PW_BUILD){ const b=PW_BUILD[id]; if(b.min&&b.min<m&&pwHas(id))m=b.min; }
  return m*60000;
}
/* what there is right now, time counted in. A clock put back gives
   nothing and takes nothing: the wait just starts again. */
function powerNow(){
  const p=powerState(), now=Date.now(), max=powerMax(), every=powerEvery();
  if(p.at>now)p.at=now;
  if(p.n>=max){p.at=now;return p.n;}
  const k=Math.floor((now-p.at)/every);
  if(k>0){ p.n=Math.min(max,p.n+k); p.at=p.n>=max?now:p.at+k*every; }
  return p.n;
}
/* ms to the next ⚡, and to full; 0 when it is full */
function powerNext(){
  const n=powerNow(), p=powerState();
  return n>=powerMax()?0:Math.max(0,p.at+powerEvery()-Date.now());
}
function powerFullIn(){
  const n=powerNow(), max=powerMax();
  return n>=max?0:powerNext()+(max-n-1)*powerEvery();
}
function powerGive(n){
  n=Math.floor(+n); if(!(n>0))return;
  powerNow();
  const p=powerState();
  p.n=Math.min(PW_CEIL,p.n+n);
  if(p.n>=powerMax())p.at=Date.now();
  pwBump(); pwSync();
  if(typeof saveSoon==="function")saveSoon();
}
/* a level up, a new building: topped up to the max (never down from above it) */
function powerFill(){
  powerNow();
  const p=powerState(), max=powerMax();
  if(p.n<max){ p.n=max; p.at=Date.now(); pwBump(); }
  pwSync();
}
function powerSpend(n){
  powerNow();
  const p=powerState(), max=powerMax();
  if(p.n<n)return false;
  const was=p.n; p.n-=n;
  if(was>=max&&p.n<max)p.at=Date.now();     // the wait starts now, not when it was last full
  p.seen=1;
  pwSync();
  if(typeof saveSoon==="function")saveSoon();
  return true;
}

/* ---------------- what is open ---------------- */
/* a mode this save already played stays open whatever was built */
function powerKept(mode){
  const P=player.projects||{};
  try{
    if(mode==="builds")return typeof PROJECTS!=="undefined"&&PROJECTS.some(x=>P[x.id]);
    if(mode==="create")return (player.myChallenges||[]).length>0;
    if(mode==="cyber")return !!(window.CC_CYBER&&CC_CYBER.levels.some(l=>P[l.id]));
    if(mode==="tower")return typeof TOWER_LEVELS!=="undefined"&&TOWER_LEVELS.some(l=>P[l.id]);
    if(mode==="python")return typeof pyTrackDone==="function"&&pyTrackDone()>0;
    if(mode==="community")return Object.keys(P).some(k=>k.indexOf("cc_")===0);
  }catch(_){}
  return false;
}
function powerModeOpen(mode){
  const b=PW_GATE[mode]; if(!b)return true;
  return pwHas(b)||powerKept(mode);
}
/* the building that opens a mode, or null */
function powerGateOf(mode){
  const b=PW_GATE[mode];
  return b&&typeof VILLAGE_BY!=="undefined"?VILLAGE_BY[b]:null;
}
/* the modes a building opens */
function powerOpensOf(id){ return Object.keys(PW_GATE).filter(m=>PW_GATE[m]===id); }

/* a level that is already yours: opened before, or solved before there was
   any energy */
function powerOwned(key){
  if(!key)return true;
  const p=powerState(); if(p.open[key])return true;
  const P=player.projects||{}; if(P[key])return true;
  if(player.stars&&player.stars[key]>0)return true;
  if(player.pyTrack&&player.pyTrack[key])return true;
  const m=/^pack_(.+)_\d+$/.exec(key); if(m&&P["pack_"+m[1]])return true;
  return false;
}
function powerCost(key){ return powerOwned(key)?0:PW_LEVEL; }
/* The door to every level outside the Academy: free if it is yours, one ⚡
   the first time, and the empty card when there is none. Only the taps go
   through here — mgEnter itself charges nothing, so a level the game opens
   for its own reasons (a test, a link from a friend) is never billed. */
function powerTicket(key,go){
  if(powerOwned(key)){go();return true;}
  if(powerSpend(PW_LEVEL)){
    const p=powerState();
    const ks=Object.keys(p.open); if(ks.length>=PW_KEYS)delete p.open[ks[0]];
    p.open[key]=1;
    go();
    return true;
  }
  powerEmpty(PW_LEVEL);
  return false;
}

/* ---------------- the clock, as words ---------------- */
function pwClock(ms){
  const s=Math.max(0,Math.ceil(ms/1000)), h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=s%60;
  const two=v=>(v<10?"0":"")+v;
  return h?h+":"+two(m)+":"+two(x):m+":"+two(x);
}

/* ---------------- the cards ----------------
   A dialog over a dimmed screen, like 📤 Send to a friend (css/power.css):
   each answers a tap the player just made — a level with no ⚡ left, a
   mode that is still shut — and wants one answer. */
let pwDlg=null, pwDlgT=0;
function pwEl(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
function pwKey(e){ if(e.key==="Escape"&&pwDlg){e.preventDefault();powerDialogClose();} }
function powerDialogClose(){
  const c=pwDlg; if(!c)return;
  pwDlg=null; clearInterval(pwDlgT); pwDlgT=0;
  c.classList.remove("on");
  document.removeEventListener("keydown",pwKey,true);
  if(c._back&&c._back.focus)try{c._back.focus({preventScroll:true});}catch(_){}
  setTimeout(()=>c.remove(),280);
}
function powerDialogOpen(){ return !!pwDlg; }
function pwOpen(build,label){
  if(pwDlg){pwDlg.remove();pwDlg=null;clearInterval(pwDlgT);}
  const o=pwEl("div","pw-veil"); o.id="pwDlg";
  const c=pwEl("div","pw-card");
  c.setAttribute("role","dialog");c.setAttribute("aria-modal","true");c.setAttribute("aria-label",label);
  const x=pwEl("button","pw-x","✕");x.type="button";x.setAttribute("aria-label","Close");
  x.addEventListener("click",powerDialogClose);
  c.appendChild(x);
  build(c);
  o.appendChild(c);
  o.addEventListener("click",e=>{if(e.target===o)powerDialogClose();});
  o._back=document.activeElement;
  document.body.appendChild(o);
  pwDlg=o;
  document.addEventListener("keydown",pwKey,true);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{ if(pwDlg===o)o.classList.add("on"); }));
  const first=c.querySelector(".pw-go")||x; try{first.focus({preventScroll:true});}catch(_){}
  if(typeof sfx==="function")sfx(300,.05);
  return o;
}
function pwBtn(c,cls,em,txt,fn){
  const b=pwEl("button",cls); b.type="button";
  b.appendChild(pwEl("span","pw-bi",em)); b.appendChild(pwEl("span","pw-bt",txt));
  b.addEventListener("click",()=>{ powerDialogClose(); fn(); });
  c.appendChild(b); return b;
}
/* to the world, and to the build site if there is one */
function pwToWorld(){
  if(typeof navHome==="function")navHome();
  if(typeof villageIsOpen==="function"&&villageIsOpen()&&typeof villageCur==="function"&&villageCur()&&
     typeof villageCardOpen==="function")setTimeout(()=>villageCardOpen(),320);
}
function pwToToday(){
  if(typeof powerSheet==="function")powerSheet();
}
/* "No ⚡ left": when the next one comes, and the two ways to more */
function powerEmpty(need){
  pwOpen(c=>{
    c.classList.add("pw-empty");
    c.appendChild(pwEl("div","pw-ic","⚡"));
    c.appendChild(pwEl("div","pw-kick","Out of energy"));
    const t=pwEl("div","pw-title");
    t.appendChild(pwEl("span","pw-tl","Next one in"));
    const clk=pwEl("b","pw-clock",pwClock(powerNext()));
    t.appendChild(clk);
    c.appendChild(t);
    c.appendChild(pwEl("p","pw-how",need>=PW_WEAR?"A new piece of clothing takes 2 energy.":"A new level takes 1 energy. Levels you opened before are free."));
    c.appendChild(pwEl("p","pw-how","Energy fills up by itself, and every building in your village makes it faster."));
    const bs=pwEl("div","pw-btns");
    pwBtn(bs,"pw-go","🏘️","Build in my world",pwToWorld);
    if(typeof todayOn==="function"&&todayOn())pwBtn(bs,"pw-alt","📜","Today's tasks give more",pwToToday);
    c.appendChild(bs);
    pwDlgT=setInterval(()=>{
      if(!pwDlg){clearInterval(pwDlgT);return;}
      const ms=powerNext();
      if(powerNow()>=need){ powerDialogClose(); return; }
      const s=pwClock(ms); if(clk.textContent!==s)clk.textContent=s;
    },1000);
  },"Out of energy");
}
/* A mode that is still shut: which building opens it, and where that
   building is — on the site now, later in the plan, or after the journey */
function powerLocked(mode){
  const M=PW_MODES[mode]||{em:"🔒",name:mode}, b=powerGateOf(mode);
  if(!b)return;
  const v=typeof villageState==="function"?villageState():{open:0,n:0};
  const bi=VILLAGE.findIndex(s=>s.id===b.id);
  pwOpen(c=>{
    c.classList.add("pw-lock");
    c.appendChild(pwEl("div","pw-ic",M.em));
    c.appendChild(pwEl("div","pw-kick","Opens with a building"));
    c.appendChild(pwEl("div","pw-title",M.name));
    const row=pwEl("div","pw-bld");
    row.appendChild(pwEl("span","pw-bem",b.em));
    row.appendChild(pwEl("b","pw-bnm",b.name));
    c.appendChild(row);
    const bs=pwEl("div","pw-btns");
    if(!v.open){
      c.appendChild(pwEl("p","pw-how","The village starts after your journey. The bar in the world shows its next step."));
      pwBtn(bs,"pw-go","▶","The next step",()=>{
        const s=typeof journeyStep==="function"?journeyStep():null;
        if(typeof navHome==="function")navHome();
        if(s)setTimeout(()=>{try{s.go();}catch(_){}},300);
      });
    }else if(bi===v.n){
      c.appendChild(pwEl("p","pw-how","Your robots are building it now. This is what it still needs:"));
      const ch=pwEl("div","pw-chips");
      ch.innerHTML=typeof villageChips==="function"?villageChips(bi):"";
      c.appendChild(ch);
      pwBtn(bs,"pw-go","🏗️","Show the build site",()=>{
        if(typeof navHome==="function")navHome();
        if(typeof villageCardOpen==="function")setTimeout(()=>villageCardOpen(),320);
      });
    }else{
      c.appendChild(pwEl("p","pw-how","It comes after these buildings:"));
      const ch=pwEl("div","pw-chips");
      for(let i=v.n;i<bi;i++){
        const s=VILLAGE[i], k=pwEl("span","j-chip");
        k.appendChild(pwEl("span",null,s.em)); k.appendChild(pwEl("span",null,s.name));
        ch.appendChild(k);
      }
      c.appendChild(ch);
      pwBtn(bs,"pw-go","🏘️","See the village",()=>{ if(typeof hubPage==="function")hubPage("village"); });
    }
    c.appendChild(bs);
  },M.name);
}

/* ---------------- what a building gives, in words ----------------
   The village page and the build card say what each building opens and
   what it does for energy, beside the perk it always had. Each label its
   own element: Hebrew matches whole text nodes. */
function powerGiftHTML(id){
  const B=PW_BUILD[id]||{}, opens=powerOpensOf(id);
  let h='';
  for(const m of opens){
    const M=PW_MODES[m];
    h+='<div class="pw-gl"><span class="pw-gk">Opens</span><span class="pw-gv"><span aria-hidden="true">'+M.em+'</span> <span>'+M.name+'</span></span></div>';
  }
  if(B.max)h+='<div class="pw-gl"><span class="pw-gk">Energy</span><span class="pw-gv"><span aria-hidden="true">⚡</span> <span>Holds '+B.max+'</span></span></div>';
  if(B.min)h+='<div class="pw-gl"><span class="pw-gk">Energy</span><span class="pw-gv"><span aria-hidden="true">⚡</span> <span>One every '+B.min+' min</span></span></div>';
  return h?'<div class="pw-gift">'+h+'</div>':'';
}

/* ---------------- the button at the top ----------------
   A raised button in the HUD row (css/hud.css), like the market and the
   order: what you have, and a tap opens the energy sheet. It comes when
   it first matters — the Academy done, or the first ⚡ spent — so the
   first lesson has nothing on it. */
function pwShown(){
  const p=powerState();
  if(p.seen)return true;
  const on=typeof marketAwake==="function"?marketAwake():true;
  if(on)p.seen=1;
  return on;
}
let pwHudSig="";
function pwSync(){
  const b=$("pwBtn"); if(!b)return;
  const show=pwShown();
  if(b.hidden===show)b.hidden=!show;
  if(!show)return;
  const n=powerNow(), max=powerMax();
  const claim=typeof todayClaimable==="function"&&todayClaimable();
  const sig=n+"|"+max+"|"+(claim?1:0);
  if(sig===pwHudSig)return;
  pwHudSig=sig;
  const el=$("pwEl"); if(el&&el.textContent!==String(n))el.textContent=String(n);
  b.classList.toggle("empty",n<=0);
  b.classList.toggle("full",n>=max);
  b.classList.toggle("badge",!!claim);
}
/* a ⚡ came in: the bolt hops once */
function pwBump(){
  const b=$("pwBtn"); if(!b||b.hidden)return;
  b.classList.remove("got"); void b.offsetWidth; b.classList.add("got");
}

/* ---------------- the sheet ----------------
   The ⚡ button opens #quests, which is the energy sheet now: the meter
   and its clock on top, today's three tasks (today.js), then the skills.
   The random quests it used to hold are gone — today's tasks took their
   place. */
function powerSheet(){
  if(typeof renderQuests==="function")renderQuests();
  $("quests").classList.add("open");
  if(typeof sfx==="function")sfx(560,.04);
}
function powerCard(el){
  const n=powerNow(), max=powerMax();
  const c=document.createElement("div");c.className="pw-meter"+(n>=max?" full":"")+(n<=0?" none":"");
  c.innerHTML='<div class="pw-mtop"><span class="pw-mic" aria-hidden="true">⚡</span>'+
    '<b class="pw-mn"><span class="pw-n"></span><span class="pw-of">/</span><span class="pw-max"></span></b>'+
    '<span class="pw-mline"><span class="pw-next-k">Next one in</span><b class="pw-next"></b>'+
      '<b class="pw-full-k">Full</b></span></div>'+
    '<div class="pw-bar" aria-hidden="true"><i></i></div>'+
    '<div class="pw-mrate"><span class="pw-rv"></span><i aria-hidden="true">·</i><span class="pw-rmax"></span></div>'+
    '<div class="pw-mhow">New levels take 1, a new piece of clothing 2. Levels you opened before are free.</div>';
  el.appendChild(c);
  pwCardLive();
}
/* the numbers move in place, once a second while the sheet is open */
function pwCardLive(){
  const c=document.querySelector("#questList .pw-meter"); if(!c)return;
  const n=powerNow(), max=powerMax(), full=n>=max;
  const set=(s,v)=>{const e=c.querySelector(s); if(e&&e.textContent!==v)e.textContent=v;};
  set(".pw-n",String(n)); set(".pw-max",String(max));
  set(".pw-next",full?"":pwClock(powerNext()));
  set(".pw-rv","One every "+Math.round(powerEvery()/60000)+" min");
  set(".pw-rmax","Holds "+max);
  if(c.classList.contains("full")!==full)c.classList.toggle("full",full);
  const nk=c.querySelector(".pw-next-k"), fk=c.querySelector(".pw-full-k");
  if(nk&&nk.hidden!==full)nk.hidden=full;
  if(fk&&fk.hidden===full)fk.hidden=!full;
  const bar=c.querySelector(".pw-bar i");
  const f=Math.max(0,Math.min(1,n/max)).toFixed(3);
  if(bar&&bar.style.transform!=="scaleX("+f+")")bar.style.transform="scaleX("+f+")";
}

/* ---------------- "try what it opened" ----------------
   When a building opens a mode, the bar in the world says so once, ahead
   of the next building: one step that goes there. It is gone after one tap
   or once something in that mode is played — the village is still the
   long goal, this is only the door that just opened. */
const PW_TRY={
  builds   :{title:"Try a Build Project",hint:"Your Builders' Camp opened Build Projects. What you build joins your world.",
             go:()=>hubPage("builds")},
  create   :{title:"Design your first level",hint:"Your Sawmill opened the Create tab. Draw a board, solve it, share it.",
             go:()=>hubOpen("create")},
  cyber    :{title:"Open the Cyber Lab",hint:"Your Charging Station opened it: locks, codes and notes that lie.",
             go:()=>hubPage("cyber")},
  tower    :{title:"Build upwards in Tower Mode",hint:"Your Forge opened it: the board gets a third dimension.",
             go:()=>hubPage("tower")},
  python   :{title:"Type real Python",hint:"Your Robot Factory opened the Python lessons. No blocks, just code.",
             go:()=>hubPage("python")},
  community:{title:"Play levels by other players",hint:"Your Town Hall opened the Community. Try one, or publish yours.",
             go:()=>hubPage("community")}
};
function powerTryStep(){
  if(typeof VILLAGE==="undefined")return null;
  const p=powerState();
  for(const b of VILLAGE){
    if(!pwHas(b.id))break;
    for(const m of powerOpensOf(b.id)){
      if(p.tried[m]||powerKept(m))continue;
      if(m==="community"&&typeof ageOk==="function"&&!ageOk())continue;
      const T=PW_TRY[m], M=PW_MODES[m];
      return {id:"try-"+m,em:M.em,title:T.title,hint:T.hint,where:"",
        go:()=>{
          p.tried[m]=1;
          if(typeof saveSoon==="function")saveSoon();
          if(typeof mgState!=="undefined"&&mgState&&typeof mgExit==="function")mgExit(false);
          try{T.go();}catch(_){}
        }};
    }
  }
  return null;
}
/* journeyNext is journey.js's; reassigning it here rebinds it for that
   file's own callers too (a function declaration is a property of window) */
if(typeof journeyNext==="function"){
  const _pwJN=window.journeyNext;
  window.journeyNext=function(){
    const s=_pwJN.apply(this,arguments);
    if(s&&s.id!=="village")return s;          // the journey itself comes first
    return powerTryStep()||s;
  };
}

/* ---------------- the tick ----------------
   Rides updateHud like the journey and the village do: once a second, and
   after anything that changes a number. */
const _pwUpdateHud=window.updateHud;
window.updateHud=function(){
  const r=_pwUpdateHud.apply(this,arguments);
  try{pwSync();
    const q=$("quests"); if(q&&q.classList.contains("open"))pwCardLive();
  }catch(_){}
  return r;
};
(function(){
  const b=$("pwBtn"); if(!b)return;
  b.addEventListener("click",()=>{ powerSheet(); });
})();
