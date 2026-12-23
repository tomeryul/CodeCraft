"use strict";
/* =====================================================================
   When the game itself breaks
   ---------------------------------------------------------------------
   A mistake in the game's own code used to be read out to the child: a
   toast of the browser's sentence ("Uncaught TypeError: Cannot read
   properties of undefined…"), once a frame when it was in the draw loop,
   and "JSERR" in the browser tab. It says nothing a nine-year-old can do.

   Now a fault is written down, and shown only when it matters:

     - once, and the game went on: nothing on screen. It is in the
       console and in CC_ERR.list, for whoever is developing.
     - the same fault again and again (HITS of them, over more than
       LASTS ms), or a game that never finished starting: one card, in the
       child's words, with the one thing that helps — Restart.

   The suites ask CC_ERR.list. On a phone with no console, open the page
   with ?dev and every fault is a toast again, word for word.

   This is the FIRST script on the page and leans on nothing: it has to
   work when any other file is the one that broke. So its few sentences
   are here in both languages, not in i18n.js, and everything it borrows
   (the robot, the save) is asked for inside a try.
   ===================================================================== */
(function(){
const HITS=5, LASTS=1500, GAP=10000, KEEP=20;
const DEV=/[?&]dev\b/.test(location.search);
const T={
  title:["Oops! The game got stuck","אופס! המשחק נתקע"],
  saved:["Your world is saved.","העולם שלך שמור."],
  how:["Restart to keep playing.","צריך להפעיל מחדש כדי להמשיך לשחק."],
  go:["Restart","להפעיל מחדש"],
  later:["Not now","לא עכשיו"]
};
const list=[];            // what went wrong, oldest first: {kind,msg,at,stack,n,t}
const seen=new Map();     // a fault → {n,first,last}, for "again and again"
let card=null, dismissed=false;

/* ---------------- writing it down ---------------- */
function put(kind,msg,at,stack){
  const was=list.find(e=>e.kind===kind&&e.msg===msg&&e.at===at);
  if(was){was.n++;was.t=Date.now();return;}
  list.push({kind,msg,at,stack:stack||"",n:1,t:Date.now()});
  if(list.length>KEEP)list.shift();
}
/* true once the same fault has kept coming */
function again(k){
  const t=performance.now(); let s=seen.get(k);
  if(!s||t-s.last>GAP){
    if(seen.size>50)seen.clear();
    seen.set(k,s={n:0,first:t,last:t});
  }
  s.n++;s.last=t;
  return s.n>=HITS&&t-s.first>=LASTS;
}
addEventListener("error",e=>{
  try{
    const msg=String(e.message||e.error||"error");
    /* not faults: the browser put a resize off to the next frame, or a
       script that is not ours (an extension) threw and it may not say what */
    if(/^ResizeObserver loop/.test(msg)||/^Script error\.?$/.test(msg))return;
    const at=String(e.filename||"").split("/").pop()+":"+(e.lineno||0)+":"+(e.colno||0);
    put("error",msg,at,e.error&&e.error.stack);
    if(DEV&&typeof toast==="function")toast("⚠️ "+msg);
    if(again(e.lineno?at:msg))show();
  }catch(_){}
});
/* a promise nobody caught is nearly always the network, or a sound the
   browser would not play yet: written down, never a reason for the card */
addEventListener("unhandledrejection",e=>{
  try{const r=e.reason;put("promise",String((r&&r.message)||r),"",r&&r.stack);}catch(_){}
});
/* a failure the game caught and answered in its own words (sbSay): what
   the server really said is kept for the developer */
function note(err){
  try{put("note",String((err&&err.message)||err),"",err&&err.stack);console.warn("CodeCraft:",err);}catch(_){}
}

/* ---------------- the card ---------------- */
/* Is the world really saved? Asked, never assumed. And a game that did
   not finish starting must not autosave: what it holds is not the
   child's world, and it would be written over the one that is. */
function saved(){
  try{
    if(!API.booted){saveOff=true;return !!localStorage.getItem(SAVE_KEY);}
    if(!started)return !!localStorage.getItem(SAVE_KEY);     // still on the first screen: as it was
    saveNow();
    return Date.now()-JSON.parse(localStorage.getItem(SAVE_KEY)).savedAt<3000;
  }catch(_){return false;}
}
function hebrew(){
  if(API.booted)return document.documentElement.lang==="he";
  let l=null; try{l=localStorage.getItem("codecraft_lang");}catch(_){}
  return /^(he|iw)/i.test(l||navigator.language||"");
}
function el(tag,cls,txt){const e=document.createElement(tag);e.className=cls;if(txt)e.textContent=txt;return e;}
function key(e){if(e.key==="Escape"&&card&&API.booted){e.preventDefault();e.stopPropagation();close();}}
function close(){
  const o=card; if(!o||!API.booted)return;
  card=null;dismissed=true;
  o.classList.remove("on");
  document.removeEventListener("keydown",key,true);
  setTimeout(()=>o.remove(),280);
}
function show(){
  if(card||dismissed)return;       // once: a child who said "Not now" is left alone
  const he=hebrew(), t=k=>T[k][he?1:0], safe=saved();
  const o=el("div",""); o.id="oops"; o.lang=he?"he":"en";
  const c=el("div","oo-card");
  c.setAttribute("role","alertdialog");c.setAttribute("aria-modal","true");
  c.setAttribute("aria-labelledby","ooTitle");c.setAttribute("aria-describedby","ooSay");
  try{                             // the robot, with a shrug
    const cv=el("canvas","oo-bot"), W=150, H=128, d=Math.min(2,devicePixelRatio||1), g=cv.getContext("2d");
    cv.width=W*d;cv.height=H*d;cv.setAttribute("aria-hidden","true");g.scale(d,d);
    CC_RIG.drawStill(g,W/2,H-12,1.25,.25,"#ffb830",CC_RIG.pose("oops",.4,400,{fs:0}),{t:0});
    c.appendChild(cv);
  }catch(_){}
  const h=el("div","oo-title",t("title")); h.id="ooTitle";
  const p=el("div","oo-say"); p.id="ooSay";
  if(safe)p.appendChild(el("p","",t("saved")));
  p.appendChild(el("p","",t("how")));
  const b=el("div","oo-btns"), go=el("button","oo-go",t("go"));
  go.type="button";go.addEventListener("click",()=>{go.disabled=true;fresh();});
  b.appendChild(go);
  /* a game that never started has nothing to go back to */
  if(API.booted){const l=el("button","oo-later",t("later"));l.type="button";l.addEventListener("click",close);b.appendChild(l);}
  c.append(h,p,b);o.appendChild(c);document.body.appendChild(o);
  card=o;
  document.addEventListener("keydown",key,true);
  /* a timer, not a frame: the frames may be what broke */
  setTimeout(()=>{if(card===o)o.classList.add("on");},30);
  try{go.focus({preventScroll:true});}catch(_){}
}
/* Opens the game again with the server's files, not with the copy this device
   keeps (sw.js): a copy with something wrong in it would open wrong every time,
   and Restart would be a button that does nothing. It goes only once the server
   has answered: with no internet it is all there is. */
async function fresh(){
  try{
    if(navigator.serviceWorker&&navigator.serviceWorker.controller){
      const r=await Promise.race([fetch("./sw.js",{cache:"no-store"}),new Promise(ok=>setTimeout(ok,3000))]);
      if(r&&r.ok)await Promise.all((await caches.keys()).filter(k=>/^codecraft-/.test(k)).map(k=>caches.delete(k)));
    }
  }catch(_){}
  location.reload();
}
/* every script has run by now; boot.js says so once ▶ Play works */
document.addEventListener("DOMContentLoaded",()=>{if(!API.booted)show();});

const API={list,note,fresh,booted:false,isOpen:()=>!!card,close};
window.CC_ERR=API;
})();
