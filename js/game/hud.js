"use strict";
/* ---------------- HUD ---------------- */
/* updateHud runs on every world tick, and these strings carry emoji that
   ui-icons.js swaps for inline SVG. Assigning textContent unconditionally
   replaced the text node 60x a second, so the observer rebuilt every chip
   icon each frame. Write only when the string actually changed. */
function setTxt(el,s){s=String(s);if(el.textContent!==s)el.textContent=s;}
/* The XP ring round the ⭐ (css/hud.css) is --p, 0..1. updateHud runs
   every tick, so it is written only when it moved. */
function hudRing(el,p,snap){
  const q=Math.round(Math.max(0,Math.min(1,p))*1000)/1000;
  if(el._p===q)return false;
  el._p=q; el.classList.toggle("lvup",!!snap); el.style.setProperty("--p",q);
  return true;
}
/* An icon that changes (⚡ to 😴) is an emoji ui-icons.js swaps for SVG,
   so the element's text is never the emoji again: remember what was set. */
function hudIcon(el,s){ if(el._s!==s){el._s=s;el.textContent=s;} }
/* 79882 is a number a child has to count the digits of; 79,882 is one
   they can read. Commas in both languages. */
function hudNum(n){ return Math.round(Number(n)||0).toLocaleString("en-US"); }
/* XP is the ring round the ⭐. A rise within the same level earns the one
   ripple (.gain); a level-up starts the ring again from empty without
   unwinding it the whole way round (.lvup). */
let hudXpWas=-1, hudLvlWas=-1;
function hudXp(f){
  const q=Math.round(f*1000)/1000;
  if(q===hudXpWas&&player.level===hudLvlWas)return;
  const rose=hudXpWas>=0&&player.level===hudLvlWas&&q>hudXpWas;
  const lvup=hudLvlWas>=0&&player.level!==hudLvlWas;
  hudXpWas=q; hudLvlWas=player.level;
  const sk=$("lvlChip").querySelector(".sk");
  hudRing(sk,q,lvup);
  if(rose){ sk.classList.remove("gain"); void sk.offsetWidth; sk.classList.add("gain"); }
}
function updateHud(){
  setTxt($("coinsEl"),hudNum(coins));
  setTxt($("lvlEl"),player.level);
  hudXp(Math.min(1,player.xp/xpNeed(player.level)));
  const r=R();
  // was: the top-2 inventory emoji appended here, so the chip's width changed
  // on every collect and the row it sits in could not hold a fixed shape. The
  // bag's contents live in the 🎒 sheet.
  const n=bagCount(r), cap=Math.max(1,r.cap);
  setTxt($("bagEl"),n+"/"+r.cap);
  /* the number warns before the bag is full: a full bag is the robot
     walking home, so it is worth seeing coming */
  const bag=$("bagChip");
  bag.classList.toggle("near",n<cap&&n/cap>=.75);
  bag.classList.toggle("full",n>=cap);
  const en=Math.round(r.energy==null?100:r.energy);
  /* The robot's battery is 🔋: ⚡ at the top is the player's energy now
     (power.js), and one picture must mean one thing. It shows only once it
     is low (.low) — a full battery is not a decision — and .crit keeps it
     whatever folds, because it is about to stop the robot. */
  hudIcon($("energyIc"),r.tired?"😴":"🔋");
  setTxt($("energyEl"),en);
  $("energyChip").classList.toggle("low",en<=30);
  $("energyChip").classList.toggle("crit",en<=20||!!r.tired);
  hudFit();
  if(typeof shopSync==="function")shopSync();
}
/* The pill fits by measuring, not by guessing. A long game brings
   five-digit coins, a 47/112 bag, a three-digit 🪙/min and an order clock
   all at once, and the pill once ran 85px under the tool column on a 393px
   phone. So once it is laid out, if it still overflows, it folds what
   matters least, one at a time, and stops the moment it fits: the battery
   (unless it is about to stop the robot), then the rate's number, then the
   level, and last — only a 320px phone with the battery nearly flat gets
   here — the 📈 handle itself, while the order clock stays.
   Measured only when the text or the screen width changed — it is called
   from the tick. */
let hudFitSig="";
function hudFit(){
  const st=$("stats"); if(!st)return;
  /* the clock ticks every second in tabular figures and the XP ring fills
     without changing a width: neither is a reason to measure */
  const sig=st.innerHTML.replace(/\d+:\d\d/g,"0:00").replace(/width:[^;"]*/g,"").replace(/--p:[^;"]*/g,"")+
    "|"+innerWidth+"|"+(($("ticker")||{}).style||{}).display;
  if(sig===hudFitSig)return;
  hudFitSig=sig;
  const folds=["fit-en","fit-rate","fit-lvl","fit-tk"];
  st.classList.remove(...folds);
  for(const f of folds){
    if(st.scrollWidth<=st.clientWidth+1)break;
    st.classList.add(f);
  }
}
addEventListener("resize",()=>{hudFitSig="";hudFit();});
/* and whenever a part changes size for any other reason — the game font
   arriving after the first measure widens every number without changing a
   character. Next frame, so a fold is never measured mid-resize. */
if(typeof ResizeObserver==="function"){
  let fitRaf=0;
  const ro=new ResizeObserver(()=>{
    if(fitRaf)return;
    fitRaf=requestAnimationFrame(()=>{fitRaf=0;hudFitSig="";hudFit();});
  });
  ro.observe($("statCap"));
  ro.observe($("ticker"));
  ro.observe($("topbar"));
}
function updateFab(){
  const r=R(), f=$("fabRun");
  if(r.running){setTxt(f,"⏹");f.classList.add("running");}
  else{setTxt(f,"▶");f.classList.remove("running");}
  // the bottom action bar shows exactly one primary: Run, or Stop while running
  const live=(typeof mgState!=="undefined"&&mgState)?!!mgState.running:!!r.running;
  $("editor").classList.toggle("running",live);
  if(typeof wedRunAllSync==="function")wedRunAllSync();   // ▶▶ ALL beside it (world-editor.js)
  if(typeof wedWatchSync==="function")wedWatchSync(live);  // and the room the world has while it runs
}
/* typed Python with a mistake in it is answered before anything runs
   (pyHold in pyedit.js) — never skipped past to run the older blocks */
const runHeld=()=>typeof pyHold==="function"&&pyHold();
$("fabRun").addEventListener("click",()=>{
  if(mgState){ if(mgState.running){sfx("off");mgStop();} else if(!runHeld())mgRun(); return; }
  const r=R();
  if(r.running){sfx("off");stopRobot(r);} else if(!runHeld())startRobot(r);
});
/* in the world ▶ is watching and ■ is writing again (wedWatch, world-editor.js) */
$("runBtn").addEventListener("click",()=>{if(runHeld())return;if(mgState){mgRun();return;}startRobot(R());if(R().running)wedWatch(true);});
$("stopBtn").addEventListener("click",()=>{sfx("off");if(mgState){mgStop();return;}stopRobot(R());wedWatch(false);});
$("mgStepBtn").addEventListener("click",()=>{if(!(mgState&&mgState.running)&&runHeld())return;mgStep();});
$("mgSpeedBtn").addEventListener("click",()=>mgSpeedCycle());
$("mgResetBtn").addEventListener("click",()=>{
  mgStop();
  // back to the FIRST input, not whichever test case the last run ended on
  if(mgState&&mgState.cases){mgState.ci=0;mgState.results=[];mgState.failAt=-1;mgState.stepping=false;
    mgApplyCase(mgState.cases[0]);mgCaseStrip();mgVarsUI();$("mgCost").innerHTML="";}
  else mgReset();
});
$("mgExitBtn").addEventListener("click",()=>mgExit(true));
/* ⚙️ used to fold a panel open above the board. That panel IS the Design
   tab now, so the button goes there instead of toggling anything. */
$("mgSetup").addEventListener("click",()=>{setTab("design");sfx("tap");});
/* The goal folds at three lines. It was silently clamped, so a Tower
   level's instructions simply did not exist as far as a player could tell.
   The button appears only when something is actually folded away. */
(function(){
  const g=$("mgGoal"); if(!g||$("mgMore"))return;
  const b=document.createElement("button");
  b.type="button";b.id="mgMore";
  b.innerHTML='<i></i><span id="mgMoreT">More</span>';
  g.parentNode.insertBefore(b,g.nextSibling);
  const sync=()=>{
    const open=g.classList.contains("open");
    b.classList.toggle("on",open||g.scrollHeight>g.clientHeight+2);
    $("mgMoreT").textContent=open?"Less":"More";
  };
  const flip=()=>{ g.classList.toggle("open"); sync(); if(window.mgFitReset)mgFitReset(); if(typeof mgDraw==="function")mgDraw(); };
  g.addEventListener("click",flip);
  b.addEventListener("click",flip);
  /* the goal is rewritten whenever a level opens, and a new one folds by
     a different amount */
  new MutationObserver(()=>{
    if(g.classList.contains("open"))return;   /* a class write of our own */
    sync();
  }).observe(g,{childList:true,characterData:true,subtree:true});
  window.mgGoalSync=sync;
})();
$("projClose").addEventListener("click",()=>$("projects").classList.remove("open"));
$("mgGuide").addEventListener("click",()=>{$("mgCreatorBar").classList.remove("setup");openGuide();});
$("guideClose").addEventListener("click",()=>closeGuide());
$("funcLibClose").addEventListener("click",()=>closeFuncLib());
/* --- challenge creator controls (the tool strip renders itself in mgToolsUI) --- */
$("mgBrickDec").addEventListener("click",()=>mgStepArg(-1));
$("mgBrickInc").addEventListener("click",()=>mgStepArg(1));
$("mgSave").addEventListener("click",()=>saveMyChallenge());
$("mgDiff").addEventListener("click",()=>{if(mgState&&mgState.creator){const d=mgState.proj;d.diff=((d.diff||1)%3)+1;mgCreatorUI();sfx("tap");}});
$("mgAddStage").addEventListener("click",()=>mgAddStage());
$("mgAddCase").addEventListener("click",()=>mgAddCase());
$("mgPreset").addEventListener("click",()=>mgTogglePreset());
/* 🧩 block budget, 3…999. One tap per block would be 987 taps to reach the top, so
   the step grows with the number — and tapping the number itself types an exact one. */
const BUDGET_MAX=999;
function budStep(v){return v<20?1:v<100?10:50;}
function setBudget(v){
  if(!mgState)return;
  const n=Math.max(3,Math.min(BUDGET_MAX,Math.round(v)||3));
  if(n<mgState.proj.maxBlocks)mgState.solved=false; // a tighter budget must be re-proven
  mgState.proj.maxBlocks=n;
  mgCreatorUI();mgUpdateCount();
}
$("mgBudDec").addEventListener("click",()=>{if(mgState){const v=mgState.proj.maxBlocks;setBudget(v-budStep(v-1));}});
$("mgBudInc").addEventListener("click",()=>{if(mgState){const v=mgState.proj.maxBlocks;setBudget(v+budStep(v));}});
$("mgBudget").addEventListener("click",()=>{
  if(!mgState)return;
  const n=prompt("How many blocks may the player use? (3-"+BUDGET_MAX+")",mgState.proj.maxBlocks);
  if(n!=null&&n.trim()!=="")setBudget(parseInt(n,10));
});
$("mgWDec").addEventListener("click",()=>mgSetSize(-1,0));
$("mgWInc").addEventListener("click",()=>mgSetSize(1,0));
$("mgHDec").addEventListener("click",()=>mgSetSize(0,-1));
$("mgHInc").addEventListener("click",()=>mgSetSize(0,1));
$("mgName").addEventListener("click",()=>{
  if(!mgState)return;
  const n=prompt("Challenge name:",mgState.proj.name);
  if(n&&n.trim().length>=2)mgState.proj.name=n.trim().slice(0,30);
  mgCreatorUI();
});
$("mgPublish").addEventListener("click",()=>{
  if(!mgState||!mgState.creator)return;
  const p=mgState.proj, banked=(mgState.stages||[]).length;
  const curHas=p.cells.length||(p.initial&&p.initial.length);
  if(!banked&&!curHas){toast("🖌️ Paint the target tiles first (where blocks must end up)!");return;}
  if(curHas&&!mgState.solved){toast("🧪 First prove this level is solvable — build a program and press ▶! (or ➕ Add it)");return;}
  if(!sbReady()){toast("🔌 Online mode isn't connected yet.");return;}
  /* the first time, "when were you born?" (agegate.js). Below 13 the button
     goes, and the line over it points at 📤 Send instead */
  ageAsk(ok=>{
    if(!mgState||!mgState.creator)return;
    mgCreatorUI();
    if(ok&&!sbUser){toast("🔐 Log in first: Me ▸ Account & save.");return;}
    publishChallenge();
  });
});
// Thin dispatcher — all the painting rules (and the solved=false invariant) live
// in mgPaintTile so every tool goes through one place.
$("mgCanvas").addEventListener("pointerdown",e=>{
  if(!mgState||!mgState.creator||mgState.running)return;
  const cv=$("mgCanvas"),rect=cv.getBoundingClientRect(),p=mgState.proj;
  const x=Math.floor((e.clientX-rect.left)/rect.width*p.gw);
  const y=Math.floor((e.clientY-rect.top)/rect.height*p.gh);
  if(x<0||y<0||x>=p.gw||y>=p.gh)return;
  mgPaintTile(x,y);
});
$("codeBtn").addEventListener("click",()=>{
  $("editor").classList.add("open");
  if(typeof rulesDefaultTab==="function")rulesDefaultTab();   // 📜 rules first, once there is a program (rules.js)
  renderProgram();renderPy();updateUndoBtns();
  tutFinish();
});
$("edClose").addEventListener("click",()=>{
  if(mgState)mgExit(false);
  $("editor").classList.remove("open");
});
$("edMax").addEventListener("click",()=>{
  let on=false;
  (window.ccSizeFlip||(f=>f()))(()=>{ on=$("editor").classList.toggle("max"); });
  sheetFull=on; saveSoon();
  $("edMax").title=on?"Shrink editor":"Expand editor";
  sfx(on?"on":"off");
  /* Every sheet's size control routes through this button now, so the tip
     has to check that the thing it describes is actually on screen. */
  const blocksShown=$("blocksTab")?$("blocksTab").offsetParent!==null:true;
  if(on&&$("editor").classList.contains("open")&&blocksShown&&!mentorFlags.dblTap){
    mentorFlags.dblTap=true;toast("💡 Tip: in full-screen mode, double-tap a block to delete it!");}
});
$("centerBtn").addEventListener("click",()=>{follow=true;toast("🎯 Following "+R().name);});
document.querySelectorAll("#tabs button").forEach(b=>b.addEventListener("click",e=>{
  const tab=b.dataset.tab;
  $("tabs").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));
  $("blocksTab").style.display=tab==="blocks"?"flex":"none";
  $("rulesTab").style.display=tab==="rules"?"flex":"none";
  $("pyTab").style.display=tab==="python"?"flex":"none";
  /* the block bar has two homes, and the world remembers which of the two
     the player chose to write in (rules.js) */
  if(typeof rulesBarHome==="function")rulesBarHome();
  if(e.isTrusted&&(tab==="blocks"||tab==="rules")&&!mgState&&typeof rulesPref!=="undefined")rulesPref=tab;
  if(tab==="rules"&&typeof rulesRender==="function")rulesRender();
  /* a one-screen level or lesson (academy.js) keeps its board on screen
     whatever tab is asked for — mgDraw draws nothing while it is "none" —
     and the 🐍 swaps the program under it for its Python (.lv-py) */
  const ed=$("editor"), one=ed.classList.contains("acad");
  $("boardTab").style.display=(tab==="board"||one)?"flex":"none";
  /* the designer's settings page has no board to run on: no run row there,
     and Publish is its one commit (codecraft-v7.css) */
  ed.classList.toggle("on-design",tab==="design");
  /* a 🐍 lesson (.pyl) has no blocks: its desk is the listing, whatever
     a hint or the time machine asks for */
  if(one&&tab!=="board"&&!ed.classList.contains("pyl")&&ed.classList.contains("lv-py")!==(tab==="python")){
    ed.classList.toggle("lv-py",tab==="python");
    const py=$("edPy"); if(py)py.setAttribute("aria-pressed",String(tab==="python"));
    if(typeof lvAway==="function")lvAway(true);   // the blocks again: is there room for them (academy.js)
  }
  $("designTab").style.display=tab==="design"?"flex":"none";
  if(tab==="python")renderPy();
  if(tab==="blocks"&&window.tmReveal)tmReveal();   // the step the time machine stands on
  if(tab==="board")mgDraw();
  if(tab==="design"&&typeof mgCreatorUI==="function")mgCreatorUI();
}));
function setTab(t){const b=document.querySelector('#tabs button[data-tab="'+t+'"]');if(b)b.click();}
