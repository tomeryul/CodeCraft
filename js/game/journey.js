"use strict";
/* =====================================================================
   The Journey — one ordered spine through everything the game has
   ---------------------------------------------------------------------
   The problem this solves: the game had plenty to DO and no answer to
   "what now". The Academy ended on "the whole open world is yours!",
   which to a nine-year-old reads as "you are on your own", and behind the
   Projects sheet sat five unrelated kinds of content in no order. Quests
   did not fill the gap — three drawn at random from a pool of thirteen is
   a to-do list, not a path.

   So: ONE visible next step, always. It names the thing to do, it says
   where that thing lives, and tapping it GOES there — because "I don't
   know what to do" and "I don't know where it is" are two different
   problems and the second one is the easier to fix.

   Each step is keyed off state the game already keeps (totals, unlocks,
   player.projects, robots.length), so nothing here has to be maintained
   in step with the systems it points at.
   ===================================================================== */

/* the sheet-opening helper: getting to the right SCREEN is half of it,
   getting to the right CARD is the other half — a wall of cards you have
   to scan is the same problem one level down. */
function jGoto(open,find){
  if(typeof mgState!=="undefined"&&mgState&&typeof mgExit==="function")mgExit(false);
  $("editor").classList.remove("open");
  open();
  if(!find)return;
  setTimeout(()=>{
    const el=find();
    if(!el)return;
    el.scrollIntoView({block:"center",behavior:"smooth"});
    el.classList.add("j-point");
    setTimeout(()=>el.classList.remove("j-point"),2600);
  },260);
}
/* opens the page the card lives on — it always opened Build Projects, so
   the Tower step and the Create step pointed at a card on a page that was
   not the one on screen */
function jProjects(find,page){
  jGoto(()=>{if(typeof hubPage==="function")hubPage(page||"builds");
    else{renderProjects();$("projects").classList.add("open");}},find);
}
/* what to write is in the editor itself, on the strip over the program
   (firststeps.js): it used to be a toast, gone before the second block */
function jEditor(){
  jGoto(()=>{$("editor").classList.add("open");if(typeof setTab==="function")setTab("blocks");
    tutFinish();
    if(typeof renderProgram==="function"){renderProgram();renderPy();}});
}
const jCard=re=>()=>[...document.querySelectorAll("#projList .pcard, #projList .t3card")]
  .find(c=>c.offsetParent&&re.test(c.textContent));   // on screen: an Academy lesson is also called "First Steps"

/* ---------------- the spine ----------------
   Ordered so each step is the smallest next thing that is possible, and
   so the thing it teaches is what the NEXT step needs. Seven steps, the
   last six in the world, then the Robot Village (village.js).

   A step is done by what HAPPENS in the world, not by what the program
   looks like: "with a loop" was done by an empty 🔁 dropped into the
   program, so the child never saw the robot go round by itself — the one
   thing the game is about — and was sent to save 100 coins with a robot
   that stopped after every log (v280, js/game/firststeps.js). */
const JOURNEY=[
  {id:"academy", em:"🎓", title:"Finish the Starter Academy",
   hint:"Six short lessons, and you know the blocks.",
   done:()=>typeof academyComplete==="function"&&academyComplete(),
   prog:()=>typeof academyCoreDone==="function"?[academyCoreDone(),ACADEMY_CORE]:null,
   go:()=>{if(typeof academyStart==="function")academyStart();}},

  {id:"chop", em:"🪓", title:"Send your robot for wood",
   hint:"🚶 Walk To 🌳, then 🪓 Chop",
   done:()=>totals.collected>=1,
   go:()=>jEditor()},

  {id:"sell", em:"🏪", title:"Sell what you gathered",
   hint:"Add 🚶 Walk To 🏪, then ⤵️ Drop",
   done:()=>totals.earned>=1,
   go:()=>jEditor()},

  {id:"loop", em:"🔁", title:"Do it again — with a loop",
   hint:"Put your blocks inside ♾️ Forever",
   done:()=>(totals.laps|0)>=1,
   go:()=>jEditor()},

  /* measured (six worlds, 2026-12-22): the loop above brings one log a trip
     and earns 16 🪙 a minute; the same loop that sells only when the bag is
     full earns half as much again, and it is the first real use of ❓ If */
  {id:"full", em:"🎒", title:"Bring a whole bag",
   hint:"❓ If the 🎒 bag is full, only then sell",
   done:()=>(totals.bags|0)>=1,
   go:()=>jEditor()},

  {id:"robot2", em:"🤖", title:"Hire a second robot",
   hint:"100 🪙 in the shop. Two work at once.",
   done:()=>robots.length>=2,
   prog:()=>coins<100?[Math.max(0,Math.floor(coins)),100]:null,
   go:()=>{if(typeof openShop==="function")openShop();}},

  {id:"order", em:"📋", title:"Fill an order at the market",
   hint:"Sell the market what it asks for.",
   done:()=>(player.orders|0)>=1,
   chips:()=>typeof orderChips==="function"?orderChips():"",
   go:()=>{$("editor").classList.remove("open");$("projects").classList.remove("open");
     if(typeof ordersOpen==="function")ordersOpen();
     else{$("ticker").classList.add("open");if(typeof renderMarket==="function")renderMarket();}}},

  /* Build Projects, Tower Mode and designing a level were the last three
     steps. Each is opened by a building of the village now (power.js), so
     the journey ends at the market and the village is the next step: the
     world is what opens the rest of the game. */
];

/* What a step's pill says: the step's OWN progress where it has one (the
   Academy's six basics, "2/6" — the same count its page shows), otherwise
   the way in. It used to be the journey's place, "0/9", printed right
   beside "Six short lessons", and a child read it as nine lessons. */
function journeyBadge(s){
  let p=null; try{p=s.prog&&s.prog();}catch(_){}
  return p?'<span class="j-go">'+p[0]+'/'+p[1]+'</span>':'<span class="j-go j-arrow" aria-hidden="true">›</span>';
}
function journeyState(){
  player.journey=player.journey||{claimed:{}};
  if(!player.journey.claimed)player.journey.claimed={};
  return player.journey;
}
// the first step not finished — the only thing the player is ever asked for
function journeyStep(){
  for(const s of JOURNEY){ let ok=false; try{ok=!!s.done();}catch(_){}
    if(!ok)return s; }
  return null;
}
/* What the bar shows: the journey's next step, and once there is none,
   the Robot Village's next building (village.js) — the bar used to just
   vanish at the end, which said "you are done here" to a child who had
   only just learned enough to start. */
function journeyNext(){
  const vs=typeof villageStep==="function"?villageStep:()=>null;
  /* A step's own condition is live — a robot reprogrammed without a loop
     makes "Do it again — with a loop" untrue again. Once every step has
     been claimed that is history, not a step: the village is what's next. */
  const st=journeyState();
  if(JOURNEY.every(s=>st.claimed[s.id])&&typeof villageIsOpen==="function"&&villageIsOpen())return vs();
  return journeyStep()||vs();
}
function journeyProgress(){
  let n=0;
  for(const s of JOURNEY){ try{ if(s.done())n++; }catch(_){} }
  return n;
}

/* Award once, the moment a step's condition first becomes true. Checked
   on the world's slow tick rather than wired into a dozen call sites, so
   a step can be keyed off ANY state without that system knowing. */
/* The FIRST run only records where the player already is. A loaded save —
   or a cloud sync onto a fresh device — can satisfy six steps at once, and
   celebrating each of them buries the screen in a stack of banners for
   things the player did days ago. After priming, only real transitions
   are announced, and a check that clears several at once says so once. */
let jPrimed=false;
// loading a different save is a fresh start for the priming rule
function journeyPrimeReset(){jPrimed=false;}
function journeyCheck(){
  const st=journeyState();
  let last=null, n=0;
  for(const s of JOURNEY){
    if(st.claimed[s.id])continue;
    let ok=false; try{ok=!!s.done();}catch(_){}
    if(!ok)break;                       // strictly in order — no skipping ahead
    st.claimed[s.id]=1;last=s;n++;
  }
  if(!jPrimed){jPrimed=true;return false;}   // priming pass: record, never celebrate
  if(!last)return false;
  /* graduating has its own card already (the Academy's last win card, with
     the way to the world on it): a second cheer for the same thing landed
     over the world while the coach was pointing at Code */
  if(n===1&&last.id==="academy"){ if(typeof saveSoon==="function")saveSoon(); return true; }
  /* What was done, said once, and where the player is looking: on the strip
     over the program if it is open (fsCheer), else as a toast. The next step
     is on the bar already. The first sale, a new robot and a filled order
     each have a card of their own, so no toast for those. */
  const own={sell:1,robot2:1,order:1}[last.id];
  if(last.id==="sell"&&typeof fsFirstSale==="function")fsFirstSale();
  else if(!own){
    if(typeof confetti==="function")confetti();
    if(typeof sfx==="function")sfx("done");
    if(!(typeof fsCheer==="function"&&fsCheer(last)))bigToast("✅ "+last.title);
  }
  if(typeof checkUnlocks==="function")checkUnlocks();   // the loop step brings ❓ If
  if(typeof saveSoon==="function")saveSoon();
  return true;
}

/* ---------------- the bar ----------------
   Lives above the bottom bar, in the world, always. Not behind a menu:
   a "what now" you have to go looking for is not an answer. */
/* its picture: an emoji, or a drawing somebody ordered (planStep, plans-ui.js) */
const journeyPic=s=>s.pic?'<img class="j-pic" src="'+s.pic+'" alt="">':'<span class="j-em">'+s.em+'</span>';
function renderJourney(){
  const el=$("journey"); if(!el)return;
  const hidden=$("editor").classList.contains("open")||
               $("projects").classList.contains("open")||
               $("quests").classList.contains("open")||
               $("shopWrap").classList.contains("open")||
               ($("splash")&&!$("splash").classList.contains("hide"));
  const s=journeyNext();
  if(hidden||!s){el.style.display="none";return;}
  el.style.display="";
  /* A step that is a list of things to bring (the village's next building)
     shows the list, one chip a thing, instead of a sentence and a total:
     "23/70" did not say that the 23 were all wood and the stone was 0. */
  const chips=s.chips?s.chips():"";
  const html='<button class="j-btn" type="button">'+
    journeyPic(s)+
    '<span class="j-tx"><b>'+esc(s.title)+'</b>'+
    (chips?'<span class="j-chips">'+chips+'</span>':'<small>'+esc(s.hint)+'</small>')+'</span>'+
    (chips?'<span class="j-go j-arrow" aria-hidden="true">›</span>':journeyBadge(s))+'</button>';
  if(el._html===html)return;   // called every second; the step rarely changes
  el._html=html; el.innerHTML=html;
}
$("journey").addEventListener("click",e=>{
  if(!e.target.closest(".j-btn"))return;
  const s=journeyNext(); if(!s)return;
  if(typeof sfx==="function")sfx("tap");
  try{s.go();}catch(_){}
});

/* One monkey-patch instead of a dozen call sites: updateHud already runs
   on the world's 1s tick and after anything that changes the numbers a
   step could be keyed off. */
const _jUpdateHud=window.updateHud;
window.updateHud=function(){
  const r=_jUpdateHud.apply(this,arguments);
  try{journeyCheck();renderJourney();}catch(_){}
  return r;
};
