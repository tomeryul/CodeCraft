"use strict";
/* ---------------- toasts ----------------
   Two rules, both learned the hard way: never stack the SAME line twice, and
   never let more than a few on screen at once. Removing eight decorations in
   Build mode fired eight identical banners and buried the game behind them;
   a journey step that clears several at once did the same. A repeat now bumps
   a counter on the line already showing. */
const TOAST_MAX=3;
/* The stack used to jump. Toasts sit in a column, and every one that
   arrived or left moved the others by a whole row in a single frame —
   several times a minute, since this game narrates nearly everything.

   FLIP: note where each toast is, make the change, then start each one
   back where it WAS and let it glide to where it now is. Transform only,
   so nothing is laid out per frame; and under reduced motion the global
   rule in css/apple.css zeroes the duration, so it simply lands. A toast
   that is still in its own entrance keeps it — an animation outranks an
   inline style, and 250ms later it is settled anyway. */
function tFlip(box,change){
  if(!box){change();return;}
  const was=new Map([...box.children].map(k=>[k,k.getBoundingClientRect().top]));
  change();
  for(const k of box.children){
    const t0=was.get(k); if(t0==null)continue;      // a newcomer has its own entrance
    const dy=t0-k.getBoundingClientRect().top;
    if(Math.abs(dy)<1)continue;
    k.style.transition="none";
    k.style.transform="translateY("+dy+"px)";
    k.getBoundingClientRect();                       // commit the old position first
    /* opacity stays in the list so a toast already fading out keeps fading */
    k.style.transition="transform var(--dur-move) var(--ease-settle),opacity .2s";
    k.style.transform="";
  }
}
function tKill(d){clearTimeout(d._f);clearTimeout(d._g);d.remove();}
function tArm(d,fade,gone){
  clearTimeout(d._f);clearTimeout(d._g);
  d.style.opacity="";d.style.transition="";
  d._f=setTimeout(()=>{d.style.opacity="0";d.style.transition="opacity .2s";},fade);
  d._g=setTimeout(()=>tFlip(d.parentNode,()=>d.remove()),gone);
}
function tDrop(d){tFlip(d.parentNode,()=>tKill(d));}
function toast(t){
  const box=$("toasts");
  const small=[...box.querySelectorAll(".toast:not(.big)")];
  const same=small.find(d=>d.dataset.msg===t);
  if(same){
    const n=(+same.dataset.n||1)+1;
    same.dataset.n=n;
    /* the count is a node of its own. The Hebrew layer matches WHOLE text
       nodes, and a sentence with "  ×2" glued to its end matched nothing —
       so a message said twice in a row came back in English. */
    let c=same.querySelector(".tn");
    if(!c){c=document.createElement("span");c.className="tn";same.appendChild(c);}
    c.textContent="  ×"+n;
    tArm(same,2600,3100);
    return;
  }
  const d=document.createElement("div");
  d.className="toast";d.textContent=t;d.dataset.msg=t;d.dataset.n="1";
  /* the arrival and any overflow it pushes out happen as ONE change, so
     the stack makes one move rather than two */
  tFlip(box,()=>{
    box.appendChild(d);
    for(let i=0;i<=small.length-TOAST_MAX;i++)tKill(small[i]);
  });
  tArm(d,2600,2850);
}
function bigToast(t){
  if(window.CC_EXTRAS&&CC_EXTRAS.maybeCelebrate(t))return;
  const box=$("toasts");
  // one banner at a time: a big toast is an announcement, and two
  // announcements on screen at once is neither
  const d=document.createElement("div");d.className="toast big";d.textContent=t;
  tFlip(box,()=>{
    box.querySelectorAll(".toast.big").forEach(tKill);
    box.appendChild(d);
  });
  tArm(d,4200,4450);
}
/* ---------------- the world waits its turn ----------------
   (.claude/skills/game-app-design §3.) A message is sorted by what CAUSED
   it. What the player just did answers at once — that is toast() above.
   What the world or the clock did — the market moving, night falling, an
   order arriving or filling, robots selling in the background — is news,
   and news waits until the player is back in the world with nothing else
   open. The audit found it everywhere it should not be: a new order over
   the menu, a price rush inside the shop, nightfall inside the level
   designer, a full-screen "order filled" card in the middle of a level.

   Held messages are delivered when calm returns, ONE at a time, each given
   its time in the lane before the next — two announcements a beat apart
   is the pile-up this exists to stop. Rewards go first; of the news only
   the newest three are kept. Each carries how long it stays true —
   "prices spiked for a minute" is a lie ten minutes later — and a reward
   never expires. */
const HELD=[];
let heldT=0;
function calmNow(){
  if(sideways)return false;                                         // under the card that asks to turn the phone (early.js)
  if(typeof mgState!=="undefined"&&mgState)return false;            // in a level
  if(typeof buildMode!=="undefined"&&buildMode)return false;        // a piece in the hand (build.js)
  if(typeof townPlacing==="function"&&townPlacing())return false;   // a whole building in it (town.js)
  if(document.querySelector("#oops,#room,#deep,#chase,.sheet.open,#shopWrap.open,#agegate.open,#ccCele,#pwDlg,#shareCard,#askDlg"))return false;
  if(document.querySelector("#vilCard.open .dp-ways"))return false;  // at the cave's door (deep.js): a card came down on the button the finger was on its way to
  const sp=$("splash"); if(sp&&!sp.classList.contains("hide"))return false;
  return true;
}
/* News waits for a building's card too: it came down over the site the camera
   had just gone to, and on a short screen over the card's own name (v286). A
   reward does not wait for it, since it may be that building going up. */
function newsCalm(){
  const c=$("vilCard");
  return calmNow()&&!(c&&c.classList.contains("open"));
}
/* run(now) if the player is calm and nothing is queued, otherwise in its
   turn. `key` replaces an older copy of the same message; `ttl` ms it
   stays worth saying (Infinity for a reward); a `reward` (a card) goes
   first; `gap` is how long it holds the lane before the next one. */
function whenCalm(key,run,ttl,reward,gap){
  if((reward?calmNow():newsCalm())&&!HELD.length&&!heldT){run();return;}
  for(let i=HELD.length-1;i>=0;i--)if(HELD[i].key===key)HELD.splice(i,1);
  HELD.push({key,run,at:performance.now(),ttl:ttl==null?60000:ttl,reward:!!reward,gap:gap||1100});
  const news=HELD.filter(h=>!h.reward);
  for(const h of news.slice(0,Math.max(0,news.length-3)))HELD.splice(HELD.indexOf(h),1);
  heldSoon();
}
/* News is about the world, so it leaves when the world is covered: a
   toast that arrived in the world does not stay on over the page that
   opened after it, where it sat on the page's title (design-audit bug 2). */
/* `snd` is its sound, and it waits with it: an order that came up inside a
   level used to ring there, about nothing the player could see */
function worldNews(t,big,ttl,snd){ whenCalm("n:"+t,()=>{ if(snd)sfx(snd); (big?bigToast:toast)(t); newsMark(t,big); },ttl,false,big?3000:1100); }
function newsMark(t,big){
  const box=$("toasts"); if(!box)return;
  const d=big?box.querySelector(".toast.big:last-child")||[...box.querySelectorAll(".toast.big")].pop()
             :[...box.querySelectorAll(".toast:not(.big)")].find(e=>e.dataset.msg===t);
  if(d)d.classList.add("news");
}
function newsLeave(){ document.querySelectorAll("#toasts .toast.news").forEach(tKill); }
/* After the surface that just closed has finished leaving. Scheduled once,
   not restarted: confetti adds and removes nodes for seconds, and a timer
   pushed back on every one of them never fired. */
function heldSoon(ms){
  if(heldT)return;
  heldT=setTimeout(()=>{heldT=0;heldFlush();},ms||700);
}
function heldFlush(){
  if(!HELD.length||!calmNow())return;
  const t=performance.now();
  for(let i=HELD.length-1;i>=0;i--)if(t-HELD[i].at>HELD[i].ttl)HELD.splice(i,1);
  if(!HELD.length)return;
  const r=HELD.findIndex(h=>h.reward);
  if(r<0&&!newsCalm())return;                                        // (villageCardClose calls again)
  const h=HELD.splice(r>=0?r:0,1)[0];
  h.run();
  // the next one waits its turn; a card instead holds calm off until it closes
  if(HELD.length)heldT=setTimeout(()=>{heldT=0;heldFlush();},h.reward?700:h.gap);
}
/* Calm returns when a surface closes or a card leaves — watch exactly
   those, not the whole document. */
function heldWatch(){
  const mo=new MutationObserver(()=>{ if(!calmNow())newsLeave(); if(HELD.length)heldSoon(); });
  document.querySelectorAll(".sheet,#shopWrap,#agegate,#splash").forEach(el=>
    mo.observe(el,{attributes:true,attributeFilter:["class"]}));
  mo.observe(document.body,{childList:true});                        // #ccCele comes and goes
}
addEventListener("resize",()=>{ if(HELD.length)heldSoon(); });         // and when a phone on its side stands up
if(document.readyState!=="complete")document.addEventListener("DOMContentLoaded",heldWatch);
else heldWatch();

/* A scroller cut at an arbitrary height cuts a line of text in half, and
   the half-line reads as broken rather than as "there is more". Where there
   is more below, the bottom edge fades instead (design-audit bug 4). */
/* A row that scrolls sideways says so the same way: the edge with more
   beyond it fades. Three rows had three versions of this (a fixed fade that
   dimmed the last chip even when nothing was hidden, a fainter fixed one,
   and none) and three had nothing at all, so four build pieces that ended
   exactly at the edge of a 320px phone looked like all there was. */
function edgeFade(el,axis){
  if(!el||el._fade)return;
  el._fadeAxis=axis;
  const f=el._fade=()=>fadeApply(el,fadeMeasure(el));
  el.addEventListener("scroll",f,{passive:true});
  try{new ResizeObserver(()=>fadeSoon(el)).observe(el);}catch(_){}
  new MutationObserver(()=>fadeSoon(el)).observe(el,{childList:true,subtree:true,characterData:true});
  fadeSoon(el);
}
/* and the top edge too, once something has scrolled up under the header:
   text cut hard against the header's line reads as glued to it. Only
   content counts as "more": what is left to scroll inside the scroller's
   own end padding is empty space, and fading over it dimmed a last line
   that was fully on screen. */
function fadeMeasure(el){
  const cs=getComputedStyle(el), pad=side=>parseFloat(cs["padding"+side])||0;
  /* a box that does not scroll has nothing more to show: a level's board,
     stepped back while the program is written, lets its canvas overhang
     (overflow:visible) and its fade would mask the small board's foot */
  const still=(el._fadeAxis==="x"?cs.overflowX:cs.overflowY)==="visible";
  return el._fadeAxis==="x"
    ?{"fade-r":!still&&el.scrollWidth-el.clientWidth-el.scrollLeft-pad("Right")>4,"fade-l":!still&&el.scrollLeft>4}
    :{"fade-b":!still&&el.scrollHeight-el.clientHeight-el.scrollTop-pad("Bottom")>4,"fade-t":!still&&el.scrollTop>4};
}
function fadeApply(el,m){for(const k in m)el.classList.toggle(k,m[k]);}
/* Every row a page builds asks once, in the next frame, all together: every
   size read first, then every class written. Asked one by one, each read
   came straight after the last row's write and forced a fresh layout — the
   Style page has a row per kind of piece, and that was a fifth of its tap. */
const fadeQ=new Set(); let fadeRaf=0;
function fadeSoon(el){
  fadeQ.add(el);
  if(fadeRaf)return;
  fadeRaf=requestAnimationFrame(()=>{
    fadeRaf=0;
    const all=[...fadeQ].filter(e=>e.isConnected); fadeQ.clear();
    const ms=all.map(fadeMeasure);
    all.forEach((e,i)=>fadeApply(e,ms[i]));
  });
}
function edgeFadeWire(){ ["boardTab","programWrap","palette","designTab","pyTab"].forEach(id=>edgeFade($(id)));
  ["robotChips","chips","routineTabs","pySnips","pyKeys"].forEach(id=>edgeFade($(id),"x")); }
if(document.readyState!=="complete")document.addEventListener("DOMContentLoaded",edgeFadeWire);
else edgeFadeWire();
