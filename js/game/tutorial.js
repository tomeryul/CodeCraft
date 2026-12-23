"use strict";
/* ---------------- the world's coach ----------------
   One line and one pulse, once in a life: where the program is written. It
   was three steps, and the last ended with "🎉 You're a programmer now!" at
   the first ▶, before the first log and whatever the program did. From the
   editor on, the step on the strip over the program is the guide, for as
   long as it takes (firststeps.js).
   Each line is ONE text node: a <b> welded into the sentence split it into
   fragments no Hebrew entry could match. */
let tutTarget=null;
function tutSet(step){
  if(step>0&&mgState)step=0; // never let the onboarding coach cover a challenge
  tut.step=step;
  if(tutTarget){tutTarget.classList.remove("tut-pulse");tutTarget=null;}
  const coach=$("coach");
  if(step===1){
    coach.innerHTML='<span>👋 Your robot only moves when you program it!</span><small>Tap 🧩 Code to write its program.</small>';
    tutTarget=$("codeBtn");
    tutTarget.classList.add("tut-pulse");
  }
  coach.classList.toggle("show",step===1);
}
/* the editor was opened (hud.js, the journey card) or a program was run:
   the way in is known. Whether the line was up at the time does not matter:
   who found 🧩 Code before it came was told "your robot only moves when you
   program it" the next day, over two robots at work. */
function tutFinish(){
  if(tut.done)return;
  tut.done=true;tutSet(0);
  saveSoon();
}
/* is there anybody to say it to? */
function tutWaits(){
  if(!tut.done&&robots.some(r=>progSize(r)>0))tutFinish();   // a save from before: its robots have programs
  return !tut.done;
}

/* ---------------- the lesson nudge ----------------
   Testers did not know where to start: lesson 1 opens on the Board, which
   shows the goal, but the ⬆️ Move it asks for lives on the Blocks tab, and
   the biggest thing on screen is ▶ Run — which, with no program, did nothing
   anyone could see. So inside an Academy lesson the NEXT tap is pointed at:
   a pulse on the control (three times, then still) and a small bubble over
   it, never over the board.
     no blocks yet, not on Blocks  → the 🧩 Blocks tab
     no blocks yet, on Blocks      → the first block in the palette
     blocks in the program         → ▶ Run
   In lessons 1–2 the first two come at once; everything else waits for a
   player who has stopped — NUDGE_IDLE with no touch. Any touch takes it
   away and starts the wait again, and ▶ with no program points at Blocks
   straight away. It is advice, not a lock: every control still works. */
const NUDGE_SOON=600, NUDGE_IDLE=7000;
let nudgeT=0, nudgeOnEl=null, nudgeKey="";
function nudgeLesson(){
  return typeof mgState!=="undefined"&&!!mgState&&!!mgState.proj&&!!(mgState.proj.tut||mgState.proj.pyl);
}
function nudgeTarget(){
  if(!nudgeLesson()||mgState.running||mgState.solved||$("ccCele"))return null;
  const ed=$("editor"); if(!ed||!ed.classList.contains("open")||ed.classList.contains("ls-pop")||ed.classList.contains("wpick"))return null;
  /* a page or a dialog over the lesson is what the player is looking at */
  for(const s of document.querySelectorAll(".sheet.open"))if(s.id!=="editor")return null;
  const on=document.querySelector("#tabs button.on"), tab=on&&on.dataset.tab;
  const empty=!(typeof mgRobot!=="undefined"&&mgRobot&&mgRobot.program&&mgRobot.program.length);
  /* a 🐍 Python lesson is typed: the way in is the 🐍 tab, and once there
     the editor itself says what the first line is (#pyHint) */
  if(mgState.proj.pyl){
    /* one screen since v260 (academy.js lvOne): the listing is on the desk
       already, with no tab to point at */
    if(empty&&tab!=="python"&&!ed.classList.contains("acad"))
      return {el:document.querySelector('#tabs button[data-tab="python"]'),txt:"Tap 🐍 Python",start:true};
    if(empty)return null;
    return {el:$("runBtn"),txt:"Ready? Press ▶ Run",start:false};
  }
  /* a lesson is one screen now (academy.js): the blocks are already there */
  if(empty&&tab!=="blocks"&&!ed.classList.contains("acad"))
    return {el:document.querySelector('#tabs button[data-tab="blocks"]'),txt:"Tap 🧩 Blocks",start:true};
  /* the blocks may have stepped aside for the program (academy.js lvAway): then
     the button in their place is the next tap */
  const pal=q=>$("palette").offsetParent?$("palette").querySelector(q):$("lvBlocks");
  if(empty)return {el:pal(".pblk"),txt:"Tap this block",start:true};
  /* a 🔁 or ❓ with nothing in it is not ready: what goes inside, or the loop
     itself when it has stopped taking blocks */
  const bare=typeof acadBare==="function"?acadBare():null;
  if(bare){
    if(selBlock!==bare)return {el:document.querySelector('#programEl .blk[data-uid="'+bare.uid+'"]'),txt:"Tap it to fill it",start:false};
    const t=(ACAD_FILL[mgState.proj.id]||[])[bare.t==="if"?1:0];
    return {el:t&&pal('.pblk[data-t="'+t+'"]'),txt:"Put this inside",start:false};
  }
  return {el:$("runBtn"),txt:"Ready? Press ▶ Run",start:false};
}
function nudgeEarly(){
  if(nudgeLesson()&&mgState.proj.pyl)return typeof pyTrackIndex==="function"&&pyTrackIndex(mgState.proj.id)<1;
  return nudgeLesson()&&typeof academyIndex==="function"&&academyIndex(mgState.proj.id)<2;
}
function nudgeHide(){
  if(nudgeOnEl){nudgeOnEl.classList.remove("nudge-on");nudgeOnEl=null;}
  nudgeKey="";
  const b=$("nudge"); if(b)b.classList.remove("show","below");
}
function nudgeShow(t){
  if(!t||!t.el){nudgeHide();return;}
  const r=t.el.getBoundingClientRect();
  if(r.width<4||r.height<4||r.bottom<0||r.top>innerHeight){nudgeHide();return;}
  const key=t.txt+"|"+(t.el.id||t.el.dataset.tab||t.el.dataset.t||"");
  if(key===nudgeKey)return;                 // already pointing there
  nudgeHide(); nudgeKey=key;
  nudgeOnEl=t.el; t.el.classList.add("nudge-on");
  const b=$("nudge"); b.textContent=t.txt;
  /* placed on the next frame: the Hebrew and icon layers rewrite the text
     first, and the bubble is measured as it will read */
  requestAnimationFrame(()=>{
    if(nudgeKey!==key)return;
    b.classList.add("show");
    const w=b.offsetWidth, h=b.offsetHeight, cx=r.left+r.width/2;
    const left=Math.max(8,Math.min(innerWidth-w-8,cx-w/2));
    let top=r.top-h-12; const below=top<80;
    if(below)top=r.bottom+12;
    b.classList.toggle("below",below);
    b.style.left=Math.round(left)+"px"; b.style.top=Math.round(top)+"px";
    b.style.setProperty("--ax",Math.round(cx-left)+"px");
  });
}
function nudgeCheck(){ nudgeShow(nudgeTarget()); }
/* after a touch, or a lesson opening: decide what is next, then point at it
   at once (lesson 1–2, getting started) or once the player has stopped */
function nudgeSoon(){
  clearTimeout(nudgeT);
  /* whatever was pointed at belongs to the moment before: a new lesson
     opened without a touch must not inherit the last one's ▶ */
  nudgeHide();
  if(!nudgeLesson())return;
  nudgeT=setTimeout(()=>{
    const t=nudgeTarget(); if(!t){nudgeHide();return;}
    if(t.start&&nudgeEarly()){nudgeShow(t);return;}
    nudgeT=setTimeout(nudgeCheck,NUDGE_IDLE-NUDGE_SOON);
  },NUDGE_SOON);
}
/* ▶ with nothing to run: the toast says so, and this shows where blocks are */
function nudgeEmptyRun(){
  if(!nudgeLesson())return;
  clearTimeout(nudgeT);
  setTimeout(nudgeCheck,0);
}
document.addEventListener("pointerdown",()=>{
  if(!nudgeLesson()&&!nudgeKey)return;
  nudgeHide(); nudgeSoon();
},{capture:true,passive:true});

