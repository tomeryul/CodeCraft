"use strict";
/* =====================================================================
   🏝️ Today — three stops a day, and the week
   ---------------------------------------------------------------------
   v253 had three random chores a day (gather 12 stone, dress a robot)
   that a fleet finished in twenty seconds and that led nowhere. The owner
   asked for a reason to play every day and for real progress (2026-12-16),
   and picked two directions together: the night shift (night.js) and the
   Island Path (island.js).

   So the day asks one thing: THREE STOPS. A stop is a level solved for
   the first time (anywhere but the Academy) or a new star on a level
   already solved — a step along the path, or a better program. Three is
   the day's goal, never its limit: "Keep going" is always there.

   THE WEEK is seven days, Sunday to Saturday on this device. A day with
   three stops is a ✓, five of them open the weekly chest. A day missed
   costs nothing and there is no streak to lose (game-app-design §10: no
   loss aversion) — Duolingo found the streak that pressures children is
   the part to take out, and we never put it in.
   ===================================================================== */

const TODAY_GOAL=3;                 // stops a day
const WEEK_GOAL=5;                  // days of the week with three stops
const WEEK_COINS=300, WEEK_XP=150;  // the weekly chest
const TODAY_MAX=40;                 // keys kept for one day

function todayKey(d){
  d=d||new Date();
  const two=v=>(v<10?"0":"")+v;
  return d.getFullYear()+"-"+two(d.getMonth()+1)+"-"+two(d.getDate());
}
/* the Sunday that starts the week of d */
function weekKey(d){
  d=d||new Date();
  return todayKey(new Date(d.getFullYear(),d.getMonth(),d.getDate()-d.getDay()));
}
function todayOn(){ return typeof marketAwake==="function"?marketAwake():true; }

/* ---------------- state ----------------
   player.today = {d, s:[the keys of today's stops]}
   player.week  = {w, days:{date: stops}, chest}
   Read through these: a save can come from a file. */
function todayState(){
  let s=player.today;
  if(!s||typeof s!=="object"||Array.isArray(s))s=player.today={d:"",s:[]};
  if(typeof s.d!=="string"||s.d.length>12)s.d="";
  if(!Array.isArray(s.s))s.s=[];
  s.s=s.s.filter(k=>typeof k==="string"&&k.length<=80).slice(0,TODAY_MAX);
  delete s.t; delete s.chest;          // v253's three tasks
  if(s.d!==todayKey()){s.d=todayKey();s.s=[];}
  return s;
}
function weekState(){
  let w=player.week;
  if(!w||typeof w!=="object"||Array.isArray(w))w=player.week={w:"",days:{},chest:0};
  if(w.w!==weekKey()){w.w=weekKey();w.days={};w.chest=0;}
  const d=(w.days&&typeof w.days==="object"&&!Array.isArray(w.days))?w.days:{}, c={};
  for(const k of Object.keys(d).slice(0,7))
    if(/^\d{4}-\d\d-\d\d$/.test(k)){const n=Math.floor(+d[k]);if(n>0)c[k]=Math.min(TODAY_MAX,n);}
  w.days=c;
  w.chest=w.chest?1:0;
  return w;
}
function todayStops(){ return todayOn()?todayState().s.length:0; }
function weekDays(){
  const w=weekState(); let n=0;
  for(const k in w.days)if(w.days[k]>=TODAY_GOAL)n++;
  return n;
}
function weekClaimable(){ return todayOn()&&!weekState().chest&&weekDays()>=WEEK_GOAL; }

/* ---------------- a stop ----------------
   Called with the level's key when one is solved for the first time
   (challenges.js mgSuccess) or wins a new star (stars.js), with a layer of the
   Deep the first time a robot is in it (deep.js), and with the first station of
   the day on the way that is run (chase.js). One level is one stop a day, however
   often it is won. */
function todayStop(key){
  if(!todayOn()||!key)return false;
  const s=todayState();
  key=String(key).slice(0,80);
  if(s.s.indexOf(key)>=0||s.s.length>=TODAY_MAX)return false;
  s.s.push(key);
  const w=weekState(); w.days[s.d]=s.s.length;
  if(typeof pwSync==="function")pwSync();
  if(typeof pwBump==="function")pwBump();
  if(typeof saveSoon==="function")saveSoon();
  todayLive();
  if(s.s.length===TODAY_GOAL)whenCalm("today:done",todayDone,Infinity,true);
  return true;
}

/* ---------------- the week, drawn ----------------
   Seven circles, Sunday first, a ✓ in each day that had three stops and
   a ring round today. The letters come from the language, not the
   dictionary: one letter is too short to translate on its own. */
function weekDots(){
  const w=weekState(), base=new Date(), sun=new Date(base.getFullYear(),base.getMonth(),base.getDate()-base.getDay());
  const L=(typeof lang!=="undefined"&&lang==="he")?["א","ב","ג","ד","ה","ו","ש"]:["S","M","T","W","T","F","S"];
  const box=document.createElement("div");box.className="wk-dots";
  for(let i=0;i<7;i++){
    const d=todayKey(new Date(sun.getFullYear(),sun.getMonth(),sun.getDate()+i));
    const on=(w.days[d]||0)>=TODAY_GOAL, now=d===todayKey();
    const c=document.createElement("div");c.className="wk-day"+(on?" on":"")+(now?" now":"");
    const o=document.createElement("span");o.className="wk-o";o.setAttribute("aria-hidden","true");
    if(on)o.textContent="✓";
    const l=document.createElement("span");l.className="wk-l";l.textContent=L[i];l.setAttribute("aria-hidden","true");
    c.appendChild(o);c.appendChild(l);box.appendChild(c);
  }
  box.setAttribute("role","img");
  box.setAttribute("aria-label",weekDays()+" of 7 days");
  return box;
}
function weekLine(){
  const n=weekDays(), w=weekState();
  if(w.chest)return "The weekly chest is open. A new week starts on Sunday.";
  if(n>=WEEK_GOAL)return "The weekly chest is ready!";
  return n+" of 7 days. "+WEEK_GOAL+" days open the weekly chest. A missed day costs nothing.";
}
function weekChest(){
  if(!weekClaimable())return false;
  const w=weekState(); w.chest=1;
  coins+=WEEK_COINS; if(typeof addXP==="function")addXP(WEEK_XP);
  if(typeof confetti==="function")confetti();
  if(typeof coinFlash==="function")coinFlash();
  if(typeof ccFeel==="function")ccFeel("success");
  if(typeof sfx==="function"){sfx("level");}
  if(typeof updateHud==="function")updateHud();
  if(typeof pwSync==="function")pwSync();
  if(typeof saveSoon==="function")saveSoon();
  return true;
}

/* ---------------- the day's three, done ----------------
   A card at the next calm moment — after the level's own win card, never
   on top of it. It ends the day well ("See you tomorrow") and leaves the
   door open ("Keep going"). */
function todayDone(){
  if(typeof pwOpen!=="function")return;
  pwOpen(c=>{
    c.classList.add("td-done");
    c.appendChild(pwEl("div","pw-ic","✅"));
    c.appendChild(pwEl("div","pw-kick","Today"));
    c.appendChild(pwEl("div","pw-title","Today's 3 stops: done!"));
    c.appendChild(pwEl("p","pw-how","Three steps forward in one day."));
    const wk=pwEl("div","wk-box");
    wk.appendChild(pwEl("div","wk-h","This week"));
    wk.appendChild(weekDots());
    wk.appendChild(pwEl("p","wk-line",weekLine()));
    c.appendChild(wk);
    const bs=pwEl("div","pw-btns");
    if(weekClaimable())pwBtn(bs,"pw-go","🎁","Open the weekly chest",()=>{ weekChest(); });
    pwBtn(bs,weekClaimable()?"pw-alt":"pw-go","🌙","See you tomorrow",()=>{});
    pwBtn(bs,"pw-alt","🏝️","Keep going",()=>{ if(typeof hubPage==="function")hubPage("puzzles"); });
    c.appendChild(bs);
  },"Today's 3 stops: done!");
  if(typeof confetti==="function")confetti();
  sfx("done");
  if(typeof ccFeel==="function")ccFeel("success");
}

/* ---------------- the section on the Today sheet ----------------
   Today's three as three boxes, then the week. Every word its own
   element (Hebrew matches whole text nodes). */
function todayShape(){ return (typeof daySig==="function"?daySig()+"|":"")+todayStops()+"|"+weekDays()+"|"+weekState().chest+"|"+todayKey(); }
function todayRender(el){
  const w=document.createElement("div");w.className="td-sec";
  if(!todayOn()){
    w.classList.add("td-off");
    w.innerHTML='<h4 class="qsec">Today</h4><div class="td-none">The path and the night shift start once you finish the Academy\'s six basic lessons.</div>';
    el.appendChild(w);
    return;
  }
  w.dataset.shape=todayShape();
  const n=todayStops();
  const h=document.createElement("h4");h.className="qsec";h.textContent="Today";
  w.appendChild(h);
  const row=document.createElement("div");row.className="td-stops"+(n>=TODAY_GOAL?" done":"");
  const boxes=document.createElement("div");boxes.className="td-boxes";boxes.setAttribute("aria-hidden","true");
  for(let i=0;i<TODAY_GOAL;i++){
    const b=document.createElement("span");b.className="td-box"+(i<n?" on":"");
    if(i<n)b.textContent="✓";
    boxes.appendChild(b);
  }
  row.appendChild(boxes);
  const tx=document.createElement("div");tx.className="td-tx";
  const t1=document.createElement("b");
  t1.appendChild(Object.assign(document.createElement("span"),{textContent:Math.min(n,TODAY_GOAL)+" of "+TODAY_GOAL}));
  t1.appendChild(Object.assign(document.createElement("span"),{textContent:"stops"}));
  tx.appendChild(t1);
  tx.appendChild(Object.assign(document.createElement("small"),{textContent:n>=TODAY_GOAL?
    "Done for today. More stops still count.":typeof deepIsOpen==="function"&&deepIsOpen()?"A new level, a new star, or 50 m down the Deep.":"A new level, or a new star on an old one."}));
  row.appendChild(tx);
  const go=document.createElement("button");go.type="button";go.className="td-path";
  go.appendChild(Object.assign(document.createElement("span"),{textContent:"🏝️"}));
  go.appendChild(Object.assign(document.createElement("span"),{textContent:"The path"}));
  go.addEventListener("click",()=>{ $("quests").classList.remove("open"); if(typeof hubPage==="function")hubPage("puzzles"); });
  row.appendChild(go);
  w.appendChild(row);
  /* 🧩 one of them can be today's puzzle (daily.js) */
  const day=typeof dayRow==="function"?dayRow():null;
  if(day)w.appendChild(day);
  /* the week */
  const wk=document.createElement("div");wk.className="wk-box";
  const wh=document.createElement("div");wh.className="wk-h";wh.textContent="This week";
  wk.appendChild(wh);
  wk.appendChild(weekDots());
  const ln=document.createElement("p");ln.className="wk-line";ln.textContent=weekLine();
  wk.appendChild(ln);
  const ch=document.createElement("div");ch.className="wk-chest"+(weekState().chest?" open":weekClaimable()?" ready":"");
  ch.innerHTML='<span class="wk-gem" aria-hidden="true">🎁</span><div class="wk-cm"><b></b><small></small></div>';
  ch.querySelector("b").textContent=weekState().chest?"Chest opened":"The weekly chest";
  ch.querySelector("small").textContent="+"+WEEK_COINS+" 🪙";
  if(weekClaimable()){
    const ob=document.createElement("button");ob.type="button";ob.className="td-claim";ob.textContent="Open";
    ob.addEventListener("click",()=>{ if(weekChest())todayLive(true); });
    ch.appendChild(ob);
  }
  wk.appendChild(ch);
  w.appendChild(wk);
  el.appendChild(w);
}
function todayLive(force){
  const q=$("quests"); if(!q||!q.classList.contains("open"))return;
  const w=document.querySelector("#questList .td-sec"); if(!w)return;
  if(!force&&w.dataset.shape===todayShape())return;
  const holder=document.createElement("div");
  todayRender(holder);
  w.replaceWith(holder.firstChild);
}
/* a new day while the sheet is open: its boxes empty again */
const _tdUpdateHud=window.updateHud;
window.updateHud=function(){
  const r=_tdUpdateHud.apply(this,arguments);
  try{ if(todayOn())todayLive(false); }catch(_){}
  return r;
};
