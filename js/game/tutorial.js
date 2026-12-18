"use strict";
/* ---------------- tutorial ---------------- */
let tutTarget=null;
/* Each line of the coach is ONE text node: a <b> welded into the sentence
   split it into fragments no Hebrew entry could match, and "program" stayed
   English in the middle of a Hebrew line. Step 2 names the same blocks the
   journey card does — 🚶 Walk To 🌳, then 🪓 Chop — not a second recipe. */
function tutSet(step){
  if(step>0&&mgState)step=0; // never let the onboarding coach cover a challenge
  tut.step=step;
  if(tutTarget){tutTarget.classList.remove("tut-pulse");tutTarget=null;}
  const coach=$("coach");
  coach.classList.remove("hi");
  if(step===1){
    coach.innerHTML='<span>👋 Your robot only moves when you program it!</span><small>Step 1 of 3 — tap the 🧩 Code button</small>';
    tutTarget=$("codeBtn");
  }else if(step===2){
    coach.innerHTML='<span>🚶 Walk To 🌳, then 🪓 Chop!</span><small>Step 2 of 3 — tap ＋ to add a block</small>';
    coach.classList.add("hi");
    tutTarget=tutStep2Target();
  }else if(step===3){
    coach.innerHTML='<span>🚀 Press ▶ Run and watch your robot!</span><small>Step 3 of 3</small>';
    coach.classList.add("hi");
    tutTarget=$("runBtn");
  }
  if(step>=1&&step<=3){coach.classList.add("show");if(tutTarget)tutTarget.classList.add("tut-pulse");}
  else coach.classList.remove("show");
}
/* Step 2's pulse follows the hand. In the world the palette opens from ＋
   (world-editor.js): ＋ first, then 🚶 Walk To inside the picker, then the
   🌳 among the places — and back to ＋ for the 🪓 Chop. The program is
   redrawn after every block, so the ＋ it pointed at is a new element. */
function tutStep2Target(){
  const pick=typeof wedPickIsOpen==="function"&&wedPickIsOpen();
  if(!mgState&&pick&&typeof wedMode!=="undefined"&&wedMode==="tgt")
    return $("wedGrid").querySelector('.wtile[data-v="tree"]')||$("wedGrid").querySelector(".wtile");
  if(!mgState&&!pick&&$("wedAdd"))return $("wedAdd");
  return $("palette").querySelector(".pblk");
}
function tutRepoint(){
  if(tut.done||tut.step!==2)return;
  const t=tutStep2Target();
  if(t===tutTarget)return;
  if(tutTarget)tutTarget.classList.remove("tut-pulse");
  tutTarget=t; if(t)t.classList.add("tut-pulse");
}
function tutFinish(){
  if(tut.done)return;
  tut.done=true;tutSet(0);
  setTimeout(()=>bigToast("🎉 You're a programmer now! Collect 🌳, sell at the 🏪, and unlock new powers!"),900);
  saveSoon();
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
  const ed=$("editor"); if(!ed||!ed.classList.contains("open")||ed.classList.contains("ls-pop"))return null;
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
  if(empty)return {el:$("palette").querySelector(".pblk"),txt:"Tap this block",start:true};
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

