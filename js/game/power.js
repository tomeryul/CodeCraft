"use strict";
/* =====================================================================
   🏘️ The village opens the game, and the Today button
   ---------------------------------------------------------------------
   v253 (2026-12-15) made the world the power plant: ⚡ energy, spent on
   every new level and piece of clothing, and each building of the village
   opening a mode. The owner played it and said it gave no reason to come
   back and no real progression (2026-12-16): energy only ever stopped the
   keen child, and the village was built in one sitting.

   v254 keeps what worked and drops what did not:
     - THE VILLAGE STILL OPENS THE GAME. Each of the six buildings opens a
       mode (PW_GATE): Camp → Build Projects, Sawmill → Create, Charging
       Station → Cyber Lab, Forge → Tower, Factory → Python, Town Hall →
       Community. A mode this save already played stays open.
     - NOTHING COSTS ENERGY. No ticket on a level, none on clothing. The
       buildings make the NIGHT SHIFT longer instead (night.js).
     - THE BUTTON AT THE TOP is today's stops (0/3 to 3/3, today.js) and
       opens the Today sheet (#quests): last night's report, the night
       shift, today's stops and the week.
   ===================================================================== */

/* which building opens which mode */
const PW_GATE={builds:"camp",create:"sawmill",cyber:"charger",tower:"forge",python:"factory",community:"hall"};
const PW_MODES={builds:{em:"🏗️",name:"Build Projects"},create:{em:"✏️",name:"Create"},
  cyber:{em:"🔐",name:"Cyber Lab"},tower:{em:"🧊",name:"Tower Mode"},
  python:{em:"🐍",name:"Python"},community:{em:"🌍",name:"Community"}};
const PW_KEYS=2000;

const pwHas=id=>typeof villageHas==="function"&&villageHas(id);

/* ---------------- state ----------------
   player.power = {tried:{mode:1}, seen}. The ⚡ count, its clock and the
   levels it had opened (v253) are gone: nothing costs anything to open
   any more. `tried` is which opened modes the bar already pointed at. */
let pwFor=null;
function powerState(){
  let p=player.power;
  if(p&&pwFor===p)return p;
  if(!p||typeof p!=="object"||Array.isArray(p))p=player.power={};
  const t=(p.tried&&typeof p.tried==="object"&&!Array.isArray(p.tried))?p.tried:{}, tc={};
  for(const m in PW_GATE)if(t[m])tc[m]=1;
  p.tried=tc;
  p.seen=p.seen?1:0;
  delete p.n; delete p.at; delete p.open;
  pwFor=p;
  return p;
}
/* v253 spent and filled energy here. Kept as names that do nothing, so a
   caller that still asks gets a free door and no error. */
function powerGive(){}
function powerFill(){}
function powerCost(){ return 0; }
function powerOwned(){ return true; }
function powerTicket(key,go){ go(); return true; }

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

/* ---------------- the cards ----------------
   A dialog over a dimmed screen, like 📤 Send to a friend (css/power.css):
   each answers a tap the player just made — a mode that is still shut, a
   region of the path that is still shut, the day's three stops done — and
   wants one answer. */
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
  if(c._bye)setTimeout(c._bye);        // what was waiting for the card (worldTell), after its own button has had its say
}
function powerDialogOpen(){ return !!pwDlg; }
function pwOpen(build,label){
  if(pwDlg){const was=pwDlg;was.remove();pwDlg=null;clearInterval(pwDlgT);if(was._bye)setTimeout(was._bye);}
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
  if(typeof sfx==="function")sfx("open");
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
  const opens=powerOpensOf(id);
  let h='';
  for(const m of opens){
    const M=PW_MODES[m];
    h+='<div class="pw-gl"><span class="pw-gk">Opens</span><span class="pw-gv"><span aria-hidden="true">'+M.em+'</span> <span>'+M.name+'</span></span></div>';
  }
  /* 🏝️ the next region of the Island Path (island.js) */
  if(typeof ISL_GATE!=="undefined"&&typeof puzzlePack==="function")
    for(const pid in ISL_GATE)if(ISL_GATE[pid]===id){
      const p=puzzlePack(pid);
      if(p)h+='<div class="pw-gl"><span class="pw-gk">Island Path</span><span class="pw-gv"><span aria-hidden="true">'+p.em+'</span> <span>'+p.name+'</span></span></div>';
    }
  /* 🌙 the night shift gets longer (night.js) */
  const H=typeof NIGHT_BUILD!=="undefined"&&NIGHT_BUILD[id];
  if(H)h+='<div class="pw-gl"><span class="pw-gk">Night shift</span><span class="pw-gv"><span aria-hidden="true">🌙</span> <span>'+H+' hours</span></span></div>';
  h=jobGiftHTML(id)+planOpensHTML(id)+h;                            // the place of work it opens (jobs-ui.js)
  return h?'<div class="pw-gift">'+h+'</div>':'';
}

/* ---------------- the button at the top ----------------
   The raised button at the top of the right-hand column (css/hud.css):
   today's stops, 0/3 to 3/3 (today.js), and a tap opens the Today sheet.
   It comes when it first matters: a robot goes round on its own (the
   night shift needs one), a stop is done, or it is the second day — so
   neither the first lesson nor the first program in the world has a button
   beside it that nobody has explained. A dot when something waits: the
   night's report, or the week's chest. */
function pwShown(){
  const p=powerState();
  if(p.seen)return true;
  const awake=typeof marketAwake==="function"?marketAwake():true;
  const on=awake&&((totals.laps|0)>0||(player.days|0)>1||(typeof todayStops==="function"&&todayStops()>0));
  if(on)p.seen=1;
  return on;
}
let pwHudSig="";
function pwSync(){
  const b=$("pwBtn"); if(!b)return;
  const show=pwShown();
  if(b.hidden===show)b.hidden=!show;
  if(!show)return;
  const n=typeof todayStops==="function"?todayStops():0, goal=typeof TODAY_GOAL!=="undefined"?TODAY_GOAL:3;
  const wait=(typeof nightFresh==="function"&&nightFresh())||(typeof weekClaimable==="function"&&weekClaimable());
  const sig=n+"|"+(wait?1:0);
  if(sig===pwHudSig)return;
  pwHudSig=sig;
  const t=Math.min(n,goal)+"/"+goal;
  const el=$("pwEl"); if(el&&el.textContent!==t)el.textContent=t;
  b.classList.toggle("full",n>=goal);
  b.classList.toggle("empty",false);
  b.classList.toggle("badge",!!wait);
}
/* a stop came in: the button hops once */
function pwBump(){
  const b=$("pwBtn"); if(!b||b.hidden)return;
  b.classList.remove("got"); void b.offsetWidth; b.classList.add("got");
}

/* ---------------- the Today sheet ----------------
   The button opens #quests, which is the Today sheet: last night's report
   on top while it is new (night.js), the night shift, today's three stops
   and the week (today.js), then the skills. */
function powerHead(){
  const q=$("quests"); if(!q)return;
  const fresh=typeof nightFresh==="function"&&nightFresh();
  const face=q.querySelector(".m-head .face"), h=q.querySelector(".m-head h3"), p=q.querySelector(".m-head h3+p");
  const em=fresh?"🌙":"🏝️";
  if(face&&face.dataset.em!==em){face.dataset.em=em;face.textContent=em;}
  let t="Today", sub="Today's stops and the night shift.";
  if(fresh){
    const R=player.night.r;
    t=typeof nightGreeting==="function"?nightGreeting():"Welcome back!";
    sub="While you were away: "+(typeof nightAway==="function"?nightAway(R.away):"");
  }
  if(h&&h.dataset.v!==t){h.dataset.v=t;h.textContent=t;}
  if(p&&p.dataset.v!==sub){p.dataset.v=sub;p.textContent=sub;}
}
function powerSheet(){
  powerHead();
  if(typeof renderQuests==="function")renderQuests();
  $("quests").classList.add("open");
  if(typeof sfx==="function")sfx("open");
}
/* the top of the sheet: the report while it is new, then the night shift */
function powerCard(el){
  if(typeof nightFresh==="function"&&nightFresh()&&typeof nightReport==="function")nightReport(el);
  const H=typeof nightHours==="function"?nightHours():6;
  const crew=typeof nightCrew==="function"?nightCrew():[];
  const c=document.createElement("div");c.className="nt-card";
  c.innerHTML='<div class="nt-ctop"><span class="nt-moon" aria-hidden="true">🌙</span>'+
    '<div class="nt-ch"><b class="nt-ct"><span>Night shift</span><span class="nt-h"></span></b>'+
    '<small class="nt-cs"></small></div></div>'+
    '<div class="nt-how">When the game is closed, every robot that is running its program keeps working, up to this many hours. Each new building adds more.</div>'+
    '<div class="nt-crew"></div>';
  c.querySelector(".nt-h").textContent=H+" h";
  c.querySelector(".nt-cs").textContent=!crew.length?"No robot is running. Press ▶ before you go.":
    crew.length===1?"1 robot will work tonight":crew.length+" robots will work tonight";
  const cr=c.querySelector(".nt-crew");
  for(const r of robots){
    const k=document.createElement("span");k.className="nt-chip"+(crew.includes(r)?" on":"");
    const a=document.createElement("span");a.setAttribute("aria-hidden","true");a.textContent=crew.includes(r)?"▶":"💤";
    const b=document.createElement("span");b.textContent=r.name;
    k.appendChild(a);k.appendChild(b);cr.appendChild(k);
  }
  const n=typeof nightState==="function"?nightState():null;
  if(n&&n.r&&n.seen){
    const again=document.createElement("button");again.type="button";again.className="nt-again";
    again.textContent="Last night's report";
    again.addEventListener("click",()=>{ n.seen=0; powerHead(); renderQuests(); });
    c.appendChild(again);
  }
  el.appendChild(c);
}

/* ---------------- "try what it opened" ----------------
   When a building opens a mode, the bar in the world says so once, ahead
   of the next building: one step that goes there. It is gone after one tap
   or once something in that mode is played — the village is still the
   long goal, this is only the door that just opened. */
const PW_TRY={
  builds   :{title:"Try a Build Project",hint:"What you build joins your world.",
             go:()=>hubPage("builds")},
  create   :{title:"Design your first level",hint:"Draw a board, solve it, share it.",
             go:()=>hubOpen("create")},
  cyber    :{title:"Open the Cyber Lab",hint:"Locks, codes and notes that lie.",
             go:()=>hubPage("cyber")},
  tower    :{title:"Build upwards in Tower Mode",hint:"The board gets a third dimension.",
             go:()=>hubPage("tower")},
  python   :{title:"Type real Python",hint:"No blocks, just code.",
             go:()=>hubPage("python")},
  community:{title:"Play levels by other players",hint:"Try one, or publish yours.",
             go:()=>hubPage("community")}
};
function powerTryStep(){
  if(typeof VILLAGE==="undefined")return null;
  const p=powerState();
  for(const b of VILLAGE){
    if(!pwHas(b.id))break;
    for(const m of powerOpensOf(b.id)){
      if(p.tried[m]||powerKept(m))continue;
      if(m==="community"&&typeof ageNo==="function"&&ageNo())continue;
      const T=PW_TRY[m], M=PW_MODES[m];
      return {id:"try-"+m,em:M.em,title:T.title,hint:T.hint,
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
  try{pwSync();}catch(_){}
  return r;
};
(function(){
  const b=$("pwBtn"); if(!b)return;
  b.addEventListener("click",()=>{ powerSheet(); });
})();
