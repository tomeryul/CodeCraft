"use strict";
/* ---------------- Academy: guided starter tutorials ----------------
   A short ladder of tiny mini-games that teach the core mechanics before the
   open world: move → turn → chop → collect → loop → condition. Each stage
   reuses the challenge engine (mgEnter / mgTick / mgDraw / mgFinish) — it just
   supplies a growing `allowed` block set and a simple goal (reach a 🚩 flag,
   chop every 🌳 tree, or collect every 💎 gem). Progress lives in
   player.academy (an id→1 map), saved + cloud-synced like everything else. */
/* brief: what a basic lesson says over its board (NOT goal — that is
   already the 🚩's cell, and a second goal key silently replaced it) — one short line a child
   reads at a glance. The longer desc is the first thing in its 📖 "How do
   I do this?" card, so nothing is lost; testers did not read 23-word
   paragraphs, they looked for something to tap. */
const TUTS=[
  {id:"t_move",tut:true,em:"👣",name:"First Steps",diff:1,coins:0,xp:15,maxBlocks:6,gw:5,gh:3,
   allowed:["move"],start:{x:0,y:1,dir:1},goal:[4,1],goalType:"reach",
   brief:"Get the robot to the 🚩",
   desc:"Robots do exactly what your code says. Add ⬆️ Move blocks until the robot reaches the 🚩 flag, then press ▶ to run.",
   teach:[{em:"⬆️",name:"Move",txt:"One step forward, in whatever direction the robot is already facing."},
          {em:"▶",name:"Run",txt:"Runs your blocks from top to bottom, one at a time. Watch the robot follow them."}],
   steps:["Tap ⬆️ Move at the bottom to add it to your program.",
          "Add enough of them to cross the gap to the 🚩 flag.",
          "Press ▶ and watch. Too few or too many and it won't land on the flag."]},
  {id:"t_turn",tut:true,em:"🧭",name:"Turn & Go",diff:1,coins:0,xp:15,maxBlocks:8,gw:4,gh:4,
   allowed:["move","turnL","turnR"],start:{x:0,y:0,dir:1},goal:[3,3],goalType:"reach",
   brief:"The 🚩 is round the corner: ↪️ turn, then ⬆️ go",
   desc:"The flag is around a corner! Use ↪️ Turn Right to change the way the robot faces, then ⬆️ Move toward the 🚩.",
   teach:[{em:"↪️",name:"Turn Right",txt:"Turns the robot on the spot. It does NOT move — turning costs a step but changes nothing else."},
          {em:"↩️",name:"Turn Left",txt:"The same, the other way."}],
   steps:["Move across until the robot is under the 🚩 flag.",
          "Add ↪️ Turn Right so it faces the flag.",
          "Add ⬆️ Move blocks to finish the trip."]},
  {id:"t_chop",tut:true,em:"🪓",name:"Timber!",diff:1,coins:0,xp:20,maxBlocks:8,gw:5,gh:3,
   allowed:["move","turnL","turnR","chop"],start:{x:0,y:1,dir:1},trees:[[4,1]],goalType:"chop",
   brief:"Walk to the 🌳 and 🪓 chop it",
   desc:"Walk up to the 🌳 tree and use 🪓 Chop to clear it — exactly how your robots gather wood out in the world.",
   teach:[{em:"🪓",name:"Chop",txt:"Cuts down the 🌳 tree the robot is facing. If there is no tree there it just does nothing."}],
   steps:["⬆️ Move until the robot is standing right next to the 🌳 tree.",
          "Add 🪓 Chop.",
          "You do NOT need to stand on the tree — chopping reaches the tile ahead."]},
  {id:"t_collect",tut:true,em:"💎",name:"Treasure Hunt",diff:1,coins:0,xp:20,maxBlocks:10,gw:5,gh:3,
   allowed:["move","turnL","turnR","collect"],start:{x:0,y:1,dir:1},items:[[4,1]],goalType:"collect",
   brief:"Reach the 💎 and ✋ collect it",
   desc:"Reach the 💎 gem and use ✋ Collect to pick it up — the same way you gather crystals and resources.",
   teach:[{em:"✋",name:"Collect",txt:"Picks up the 💎 gem the robot is on, or the one right in front of it."}],
   steps:["⬆️ Move toward the 💎 gem.",
          "Add ✋ Collect to pick it up.",
          "This is exactly how your robots gather wood, stone and crystal out in the world."]},
  {id:"t_loop",tut:true,em:"🔁",name:"Loop the Forest",diff:2,coins:0,xp:30,maxBlocks:4,gw:6,gh:3,
   allowed:["move","turnL","turnR","chop","repeat"],start:{x:0,y:1,dir:1},trees:[[1,1],[2,1],[3,1],[4,1],[5,1]],goalType:"chop",
   brief:"5 trees, 4 blocks: use 🔁 Repeat",
   desc:"Five trees, but only 4 blocks! Put ⬆️ Move and 🪓 Chop INSIDE a 🔁 Repeat so one small loop does the work of many.",
   teach:[{em:"🔁",name:"Repeat",txt:"Runs the blocks INSIDE it again and again, a set number of times."},
          {em:"🧩",name:"The block budget",txt:"The 🧩 counter shows blocks used / allowed. A loop is how you do a lot of work with few blocks."}],
   steps:["Add a 🔁 Repeat block and set its number to 5.",
          "Drag ⬆️ Move and 🪓 Chop INSIDE the loop — blocks inside are indented.",
          "5 trees, 3 blocks. That is the whole idea of a loop."]},
  {id:"t_if",tut:true,em:"❓",name:"Smart Chopper",diff:3,coins:0,xp:40,maxBlocks:6,gw:6,gh:3,
   allowed:["move","turnL","turnR","chop","repeat","if"],start:{x:0,y:1,dir:1},trees:[[1,1],[3,1],[5,1]],goalType:"chop",
   brief:"🪓 Chop only where there is a 🌳: use ❓ If",
   desc:"Trees are scattered with gaps. 🔁 Repeat: ❓ If 🌳 tree ahead → 🪓 Chop, then ⬆️ Move. The robot decides for itself!",
   teach:[{em:"❓",name:"If",txt:"Asks a question RIGHT NOW, and only runs the blocks inside when the answer is yes."}],
   steps:["Put a 🔁 Repeat around everything so the robot walks the whole row.",
          "Inside it, add ❓ If and set the question to “🌳 tree ahead”.",
          "Put 🪓 Chop INSIDE the If, and ⬆️ Move after it — so it only chops when there is something to chop."]},

  /* ---- Lessons 7-11: the half nobody had been taught. The first six get a
     player moving; these are the ones that turn moving into programming. ---- */

  {id:"t_while",tut:true,em:"🔄",name:"Until It's Done",diff:3,coins:0,xp:45,maxBlocks:4,gw:13,gh:3,
   allowed:["move","turnL","turnR","chop","repeat","whileLoop","if"],start:{x:0,y:1,dir:1},
   trees:[[1,1],[2,1],[3,1],[4,1],[5,1],[6,1],[7,1],[8,1],[9,1],[10,1],[11,1]],goalType:"chop",
   desc:"A whole forest — and you get 4 blocks. 🔄 While 🌳 tree ahead → 🪓 Chop, ⬆️ Move. It keeps going until the trees run out, so you never have to count them.",
   teach:[{em:"🔄",name:"While",txt:"A loop that asks a question before EVERY turn, and keeps looping while the answer stays yes."},
          {em:"🔁",name:"Repeat vs While",txt:"🔁 Repeat needs a number: “do this 5 times”. 🔄 While needs a question: “keep going until there are none left”."}],
   steps:["Count the trees if you like — then don't. You won't need the number.",
          "Add a 🔄 While block and set its question to “🌳 tree ahead”.",
          "Inside it put 🪓 Chop then ⬆️ Move.",
          "Run it. The same 3 blocks would clear 5 trees or 500."]},

  {id:"t_var",tut:true,em:"🔢",name:"Keep Count",diff:3,coins:0,xp:50,maxBlocks:7,gw:8,gh:3,
   allowed:["move","turnL","turnR","chop","repeat","whileLoop","if","setVar","changeVar","say"],
   start:{x:0,y:1,dir:1},initial:[[1,1],[3,1],[4,1],[6,1]],goalType:"answer",expect:4,
   question:"How many 🧱 blocks are in the row?",
   desc:"Walk the row and count the 🧱 blocks, then 💬 Say the answer. The robot has to work it out — you can't just look and type the number.",
   teach:[{em:"🔢",name:"Set variable",txt:"Makes a named box to remember a number. Start your counter at 0."},
          {em:"➕",name:"Change by",txt:"Adds to the box. Add 1 each time you find a block."},
          {em:"💬",name:"Say",txt:"Tells us the answer. The level checks what the robot says."}],
   steps:["🔢 Set a variable — call it count — to 0.",
          "🔁 Repeat 8 times: ❓ If 🧱 block here → ➕ Change count by 1, then ⬆️ Move.",
          "After the loop, 💬 Say count."]},

  {id:"t_func",tut:true,em:"🔧",name:"Name the Job",diff:4,coins:0,xp:60,maxBlocks:13,gw:12,gh:3,
   allowed:["move","turnL","turnR","chop","build","repeat","whileLoop","if","setVar","changeVar","say","call"],
   start:{x:0,y:1,dir:1},cells:[[0,1],[2,1],[5,1],[7,1],[9,1],[11,1]],
   desc:"Three pairs of 🧱 blocks, spaced unevenly — so one 🔁 Repeat can't do it. Teach the robot the little job ONCE inside 🔧 A, then call it three times.",
   teach:[{em:"🔧",name:"Function (A)",txt:"A job you write once and give a name. Tap the 🔧 A tab to write inside it."},
          {em:"🔧",name:"Call",txt:"Runs the job. Calling A three times costs 3 blocks — writing it out three times costs a lot more."},
          {em:"🧩",name:"Why it's cheaper",txt:"The blocks inside 🔧 A are counted ONCE, however many times you call it. That's the whole point of a function."}],
   steps:["Tap the 🔧 A tab at the top of the Blocks screen.",
          "Inside A, write the little job: 🧱 Build, ⬆️ Move, ⬆️ Move, 🧱 Build.",
          "Go back to 🧩 Main and add 🔧 Call, set to A.",
          "Add ⬆️ Move blocks to walk to the next pair, then 🔧 Call A again — three times in all.",
          "Writing the job out three times needs 17 blocks. You only have 13."]},

  {id:"t_algo",tut:true,em:"🧠",name:"One Program, Any Row",diff:5,coins:0,xp:80,maxBlocks:8,gw:8,gh:3,
   allowed:["move","turnL","turnR","chop","build","repeat","whileLoop","if","setVar","changeVar","say","call"],
   start:{x:0,y:1,dir:1},initial:[[1,1],[3,1],[4,1],[6,1]],goalType:"answer",expect:4,
   question:"How many 🧱 blocks are in the row?",
   cases:[{initial:[[1,1],[3,1],[4,1],[6,1]],expect:4},
          {initial:[[0,1],[1,1],[2,1]],expect:3},
          {initial:[[5,1]],expect:1},
          {initial:[],expect:0}],
   desc:"The same counting job — but now on FOUR different rows, and your one program has to get all four right. Guessing the number works for one row and fails the rest.",
   teach:[{em:"🧠",name:"Algorithm",txt:"A set of steps that works for every case, not just the one in front of you. This is the real thing programmers write."},
          {em:"🔢",name:"Try the lazy way first",txt:"💬 Say 4 passes the first row and fails the other three. That failure IS the lesson."}],
   steps:["Look at the row of inputs at the top — your program runs once for each.",
          "Write the counting program from the last lesson: count = 0, walk the row, add 1 for each 🧱, then 💬 Say count.",
          "Press ▶. It has to pass all four rows to win.",
          "Nothing about your program mentions 4, or 3, or 1 — that's what makes it an algorithm."]},
];
for(const t of TUTS)if(!t.cells)t.cells=[]; // engine expects a (possibly empty) blueprint list
/* The first six lessons are the ones that must be finished before the open
   world makes any sense: move, turn, chop, collect, loop, if. The last four —
   while, variables, functions, algorithms — are what a player needs to write
   anything REAL, but gating the whole game behind them would keep a seven year
   old on a tutorial board for an hour. So graduation, and the Journey's first
   step, still mean the core six; the advanced four sit open next to them. */
const ACADEMY_CORE=6;
function academyIndex(id){return TUTS.findIndex(t=>t.id===id);}
function academyDoneCount(){player.academy=player.academy||{};return TUTS.filter(t=>player.academy[t.id]).length;}
function academyCoreDone(){player.academy=player.academy||{};return TUTS.slice(0,ACADEMY_CORE).filter(t=>player.academy[t.id]).length;}
function academyComplete(){return academyCoreDone()>=ACADEMY_CORE;}   // graduated to the world
function academyAllDone(){return academyDoneCount()>=TUTS.length;}    // finished every lesson
// enter a stage by index (fresh clone — mgEnter reads start/cells and the engine mutates robot state)
function academyEnter(i){
  if(i<0||i>=TUTS.length)return;
  mgEnter(JSON.parse(JSON.stringify(TUTS[i])));
  acadLayout(i);
  if(typeof nudgeSoon==="function")nudgeSoon();   // point at the first tap
}

/* ---------------- a lesson is one screen ----------------
   Testers got lost before they wrote a block. A lesson opened as a half
   sheet over the world: the board on one tab, the blocks on another, so a
   child adding ⬆️ Moves could no longer see the 🚩 they were counting
   towards — while the top of the phone showed coins, a bag and a battery
   they had not met yet. Twelve controls on the first screen (three tabs,
   two sizes, ✕, ‹, Reset, Step, speed, ▶ and the lesson card), the only
   welcome went into the mentor's chat where nobody saw it, and a run that
   missed said so in a toast that was gone before it was read.

   Now a lesson is a scene (game-app-design §1): full height, the board on
   top with the robot SAYING what to do above it, the program and the
   blocks under it, ▶ at the bottom. No tabs. The first six lessons keep
   only ↺ and ▶; Step and the speed come with the four that need them.
   When a run misses, the robot says what happened in words a seven year
   old can act on ("Almost! 1 more step to the 🚩"), where the eyes already
   are. The lesson card is still there, behind the ? on the bubble.

   Since v256 every level PLAYED on a flat board is the same one screen
   (`lvOne`, class .acad-lv): a chapter level, a build project, a friend's
   or a community level. Each try used to cost a tap back from the Board
   tab ▶ had jumped to, and at half height the Blocks tab showed two blocks
   of five with its palette cut. The bubble says the level's own words, the
   💡 sits in it instead of the ?, ↺ ↻ go up to the header beside a 🐍 that
   swaps the program for its Python (.lv-py). Since v260 the Tower, the
   Cyber Lab and a 🐍 Python lesson (pytrack.js) are one screen too; only
   the designer keeps its tabs. */
const ACAD_SAY={
  t_move:   ["Hi! I'm Robo. Get me to the 🚩!","I only do what my blocks say. Tap ⬆️ Move once for every step."],
  t_turn:   ["The 🚩 is round the corner!","⬆️ Move me along, ↪️ turn me, then ⬆️ Move again."],
  t_chop:   ["Chop down the 🌳!","Walk me up next to it, then 🪓 Chop."],
  t_collect:["Grab the 💎!","Walk me onto it, then ✋ Collect."],
  t_loop:   ["5 trees, but only 4 blocks!","Put ⬆️ Move and 🪓 Chop inside a 🔁 Repeat."],
  t_if:     ["Only chop where there is a 🌳!","Inside a 🔁 Repeat, ask ❓ If there is a tree ahead."],
  t_while:  ["Clear the whole forest!","🔄 While there is a 🌳 ahead: 🪓 Chop, then ⬆️ Move."],
  t_var:    ["How many 🧱 are in the row?","Count them in a 🔢 variable, then 💬 Say it."],
  t_func:   ["Build three pairs of 🧱!","Write the job once in 🔧 A, then call it three times."],
  t_algo:   ["Count the 🧱 on every row!","One program has to get all four rows right."],
};
function acadOn(){
  if(typeof mgState==="undefined"||!mgState||!mgState.proj)return false;
  if(mgState.proj.tut)return true;
  const ed=$("editor"); return !!(ed&&ed.classList.contains("acad-lv"));
}
function acadLayout(i){
  const ed=$("editor"), p=mgState&&mgState.proj; if(!ed||!p)return;
  ed.classList.add("acad","desk");
  ed.classList.toggle("acad-core",i<ACADEMY_CORE);
  ed.classList.remove("ls-pop","lv-mini");
  lvDesk();
  /* full height, the way the creator borrows it: mgExit hands the
     player's own size back */
  (window.ccSizeFlip||(f=>f()))(()=>ed.classList.add("max"));
  /* the engine stays on its Board tab, so the board draws and refits as it
     always has; the stylesheet shows the blocks under it as well */
  setTab("board");
  acadIntro();
  acadBoardRoom();
  /* again once the bubble has its words (and its Hebrew) and its height */
  requestAnimationFrame(()=>{ if(acadOn()){ acadBoardRoom(); mgDraw(); acadTail(); } });
  acadCardHook();
}
/* the card is the bubble's ?; its ✕ puts the lesson back (the card is
   drawn afresh for every lesson, so its ✕ is too) */
function acadCardHook(){
  const x=$("lsClose");
  if(x&&!x._acad){ x._acad=1; x.addEventListener("click",e=>{
    if(!acadOn())return;
    e.stopImmediatePropagation();
    $("mgLesson").classList.remove("hid"); if(typeof lessonBtn==="function")lessonBtn(false);
    acadCard(false);
  },true); }
}
/* The board's share of the screen is set from the board itself: a 5×3
   lesson and a 13×3 one are not the same height, and the program under
   it gets everything the board does not need. The time machine's strip
   under the board is counted in, so a run does not move anything. */
const LV_ROOM_PAL=132;   // the part of a level's palette the whole board makes room for
function acadBoardRoom(){
  const ed=$("editor"), bt=$("boardTab"), p=mgState&&mgState.proj; if(!bt||!p)return;
  /* a level's words are its own, often three lines: the bubble keeps the
     height they need, so a shorter "not on the 🚩 yet" after a run does not
     hand the board new room — the board would grow under the player's eyes */
  const say=$("mgSay");
  if(say&&ed.classList.contains("acad-lv")&&!say.classList.contains("miss")){
    say.style.minHeight=""; say.style.minHeight=say.offsetHeight+"px"; }
  /* the 🐍 listing has the board's room as the blocks left it: the board
     does not change size because the program is shown another way */
  if(ed.classList.contains("lv-py")&&bt.style.getPropertyValue("--acad-h"))return;
  const cs=getComputedStyle(bt);
  const w=Math.max(200,(bt.clientWidth||ed.clientWidth||360)-(parseFloat(cs.paddingLeft)||0)-(parseFloat(cs.paddingRight)||0));
  const head=ed.querySelector(".v5-head"), bar=$("actionBar");
  const avail=ed.clientHeight-(head?head.offsetHeight:0)-(bar?bar.offsetHeight:0);
  const box=(el,always)=>{ if(!el||!(always||el.offsetParent))return 0; const c=getComputedStyle(el);
    return el.offsetHeight+(parseFloat(c.marginTop)||0)+(parseFloat(c.marginBottom)||0); };
  /* the board as wide as the screen allows, in whole cells, but never
     more than a third of the room: the blocks under it are the lesson */
  /* (the Tower's is a scene, not cells: half as tall as it is wide) */
  const cell=Math.floor(w/p.gw), board=Math.min(p.mode3d?Math.round(w*.5):cell*p.gh+2,Math.round(avail*.36));
  const cv=$("mgCanvas"), cc=cv?getComputedStyle(cv):null;
  const cvM=cc?(parseFloat(cc.marginTop)||0)+(parseFloat(cc.marginBottom)||0):19;
  /* + the strip mgFitBoard keeps under every board for the time machine */
  /* a level's stars line is on the desk now (lvDesk), not over the board */
  const stars=$("mgStars"), starsH=stars&&bt.contains(stars)?box(stars):0;
  /* the Tower's camera bar and the Cyber Lab's line of codes tried stand
     under the board: they are room the board does not get (v260) */
  const bars=box($("t3Bar"))+box($("cyBar"));
  const h=Math.ceil((parseFloat(cs.paddingTop)||0)+box($("mgSay"),true)+box($("mgCases"))+starsH+bars+board+cvM+64+2);
  /* and never so tall that a block of the lesson is pushed off the screen:
     the blocks tab keeps its row over the program, a program box a couple
     of blocks tall, and the whole palette */
  const bk=$("blocksTab"), pal=$("palette"), row=bk&&bk.querySelector(".v5-edrow");
  const bc=bk?getComputedStyle(bk):null;
  /* a level's palette is whole (v275), but the board's room counts only two
     rows and a bit of it, as it always did: where the rest does not fit
     under the whole board, the level opens with the board stepped back
     (lvFitDesk), rather than with a smaller board for good. The Tower is
     not stepped back — its camera's ↺ ↻ under the board are how a 3D board
     is looked at, and the desk would cover them — so there the board makes
     room for the whole palette */
  const lv=ed.classList.contains("acad-lv")&&!p.mode3d, palH=pal?(lv?Math.min(pal.scrollHeight,LV_ROOM_PAL):pal.scrollHeight):116;
  const need=(bc?(parseFloat(bc.paddingTop)||0)+(parseFloat(bc.paddingBottom)||0)+1:20)
    +box(row,true)+box($("lvHead"))+60+palH+4;
  /* a small phone gives the board at least this much, and the blocks tab
     scrolls for the rest (css/academy.css) */
  const floor=Math.ceil((parseFloat(cs.paddingTop)||0)+box($("mgSay"),true)+bars+84+cvM+64);
  const v=Math.max(floor,Math.min(h,Math.round(avail*.62),avail-need))+"px";
  if(bt.style.getPropertyValue("--acad-h")!==v){ bt.style.setProperty("--acad-h",v); if(window.mgFitReset)mgFitReset(); }
}
function acadSay(main,sub,miss){
  const m=$("mgSayMain"), s=$("mgSaySub"), box=$("mgSay"); if(!m||!s)return;
  if(m.textContent!==main)m.textContent=main;
  if(s.textContent!==(sub||""))s.textContent=sub||"";
  box.classList.toggle("miss",!!miss);
  if(miss){ box.classList.remove("pop"); void box.offsetWidth; box.classList.add("pop"); }
  lvSayFold();
  acadTail();
}
/* A level's words can run to eight lines (the Cyber Lab's do), and the
   bubble took the board's room for them: at 390 a Cyber board was 72px.
   In a level the words fold at three lines, a "More" says so, and a tap on
   the bubble unfolds them — the board gives room only for what the player
   asked to read (acadBoardRoom measures the bubble as it is). */
function lvSayFold(){
  const box=$("mgSay"), m=$("mgSayMain"), b=$("mgSayMore"); if(!box||!m||!b)return;
  const open=box.classList.contains("open");
  box.classList.toggle("fold",open||m.scrollHeight>m.clientHeight+2);
  b.setAttribute("aria-expanded",open?"true":"false");
  const t=$("mgSayMoreT"), w=open?"Less":"More";
  if(t&&t.dataset.w!==w){ t.dataset.w=w; t.textContent=w; }
}
function lvSayFlip(){
  const box=$("mgSay"); if(!box||!box.classList.contains("fold")||!acadOn())return;
  box.classList.toggle("open");
  lvSayFold();
  acadBoardRoom(); if(window.mgFitReset)mgFitReset(); mgDraw(); acadTail();
  if($("editor").classList.contains("lv-mini"))lvMiniSize();
}
function acadIntro(){
  const p=mgState&&mgState.proj; if(!p)return;
  /* a level says its own words, and its question under them (the line
     #mgGoal used to hold, which the one screen hides) */
  const l=ACAD_SAY[p.id]||[p.brief||p.desc||"",p.tut||!p.question?"":"❓ "+p.question];
  acadSay(l[0],l[1],false);
}
/* the bubble's tail points at the robot where it stands now */
function acadTail(){
  const box=$("mgSay"), cv=$("mgCanvas"), st=mgState; if(!box||!cv||!st||!st.robot)return;
  const br=box.getBoundingClientRect(), cr=cv.getBoundingClientRect();
  if(!br.width||!cr.width)return;
  const x=cr.left+(st.robot.x+.5)*cr.width/st.proj.gw-br.left;
  box.style.setProperty("--tx",Math.round(Math.max(22,Math.min(br.width-22,x)))+"px");
}
function acadCard(open){
  const ed=$("editor"); if(!ed)return;
  ed.classList.toggle("ls-pop",open);
  if(open){ const l=$("mgLesson"); if(l){l.classList.remove("hid");l.scrollTop=0;} }
  if(typeof nudgeHide==="function")nudgeHide();
}
/* A run that missed, in the robot's words. Returns true when it said
   something, so the engine's toast can stay quiet. */
function acadMiss(st){
  if(!acadOn()||!st||st!==mgState)return false;
  const p=st.proj, r=st.robot, gt=p.goalType;
  const again="Change your blocks and press ▶ again.";
  if(gt==="reach"&&p.goal&&r){
    const gx=p.goal[0], gy=p.goal[1], dx=gx-r.x, dy=gy-r.y;
    const fx=DX[r.dir], fy=DY[r.dir];
    /* a level has walls: "1 more step" or "turn me" is only said where the
       line to the 🚩 is open, so the robot never sends a child into one */
    let open=dx===0||dy===0;
    if(open&&typeof mgWalkable==="function")
      for(let k=1,n=Math.abs(dx)+Math.abs(dy),sx=Math.sign(dx),sy=Math.sign(dy);k<=n&&open;k++)
        open=mgWalkable(st,r.x+sx*k,r.y+sy*k);
    if(!open){ acadSay("I'm not on the 🚩 yet.",again,true); return true; }
    /* straight ahead: how many more steps */
    const ahead=(dx===0||dy===0)&&(dx*fx+dy*fy)>0&&(dx*fy===dy*fx);
    if(ahead){
      const n=Math.abs(dx)+Math.abs(dy);
      acadSay(n===1?"Almost! 1 more step to the 🚩.":"Almost! "+n+" more steps to the 🚩.",again,true);
      return true;
    }
    if(dx===0||dy===0){ acadSay("The 🚩 is not in front of me. ↪️ Turn me first!",again,true); return true; }
    acadSay("I'm not on the 🚩 yet.",again,true); return true;
  }
  if(gt==="chop"){ acadSay("There is still a 🌳 to chop.",again,true); return true; }
  if(gt==="collect"){ acadSay("The 💎 is still here. ✋ Collect it!",again,true); return true; }
  if(st.failMsg){ acadSay(st.failMsg,again,true); return st.cases&&st.cases.length<=1; }
  return false;
}
/* a new run starts from the lesson's own words */
function acadRun(){ if(acadOn())acadIntro(); }
function acadOff(){
  const ed=$("editor"); if(!ed)return;
  ed.classList.remove("acad","acad-core","ls-pop","acad-lv","lv-py","hn-pop","lv-mini","desk");
  const bt=$("boardTab"); if(bt){bt.style.removeProperty("--acad-h");bt.style.removeProperty("--lv-mini");bt.style.removeProperty("--lv-k");}
  const bk=$("blocksTab"); if(bk){bk.style.transform="";bk.style.transition="";}
  const say=$("mgSay"); if(say){say.style.minHeight="";say.classList.remove("open","fold");}
  lvHome();
}

/* ---------------- a level is one screen too (v256) ----------------
   mgEnter ends here. Everything but a lesson (academyEnter puts its own
   layout on after) and the designer (mgEnterCreator takes it off). Since
   v260 that includes the Tower's 3D board, the Cyber Lab and a 🐍 lesson
   that is typed: the owner asked for the desk in every minigame. A 🐍
   lesson has no blocks, so its desk holds the listing (.lv-py, and no 🐍
   button to leave it), and its bubble keeps the ? for its lesson card. */
function lvOne(){
  const ed=$("editor"), st=typeof mgState!=="undefined"?mgState:null, p=st&&st.proj;
  if(!ed||!p||p.tut||st.creator||p.id==="custom")return;
  ed.classList.add("acad","acad-lv","desk");
  ed.classList.remove("acad-core","ls-pop","lv-py","hn-pop","lv-mini");
  lvDesk();
  (window.ccSizeFlip||(f=>f()))(()=>ed.classList.add("max"));
  /* ↺ ↻ up to the header with the 🐍, the 💡 into the bubble */
  const hd=ed.querySelector(".v5-head"), x=$("edClose"), btns=lvBtns();
  if(hd&&btns&&x&&btns.parentNode!==hd)hd.insertBefore(btns,x);
  const say=$("mgSay"), hb=$("mgHintBtn");
  if(say)say.classList.remove("open");
  if(say&&hb&&hb.parentNode!==say)say.appendChild(hb);
  setTab(p.pyl?"python":"board");
  acadIntro();
  acadBoardRoom();
  /* again once the Hebrew layer has rewritten the words: they fold
     somewhere else */
  requestAnimationFrame(()=>{ if(acadOn()){ lvSayFold(); acadBoardRoom(); mgDraw(); acadTail(); lvFitDesk(); } });
  if(p.pyl)acadCardHook();
}
/* Every block a level hands out is on screen. On a small phone the whole
   palette and a program box do not fit under the whole board (the
   Algorithms chapter's fifteen blocks at 390): such a level opens the way
   writing looks, with the board stepped back, rather than with blocks under
   the bottom edge. ▶ still makes the board whole to watch. */
function lvFitDesk(){
  const ed=$("editor"), bk=$("blocksTab"), pal=$("palette");
  if(!ed||!bk||!pal||!ed.classList.contains("acad-lv")||ed.classList.contains("lv-py")||ed.classList.contains("lv-mini"))return;
  /* the Tower's camera stands under its board, and a stepped-back board's
     desk would cover it (acadBoardRoom made the room instead) */
  if(mgState&&mgState.proj&&mgState.proj.mode3d)return;
  const b=pal.getBoundingClientRect().bottom, end=bk.getBoundingClientRect().bottom;
  if(b>end+1)lvMini(true,true);
}
/* the header's group: ↺ ↻ and the 🐍, made once */
function lvBtns(){
  const btns=$("undoBtn")&&$("undoBtn").parentNode; if(!btns)return null;
  if(!$("edPy")){
    const b=document.createElement("button");
    b.type="button";b.id="edPy";b.className="lv-py-btn";b.textContent="🐍";
    b.title="Python";b.setAttribute("aria-label","Python");b.setAttribute("aria-pressed","false");
    b.addEventListener("click",()=>{
      const on=!$("editor").classList.contains("lv-py");
      setTab(on?"python":"blocks");
      sfx(on?620:460,.04);
    });
    btns.insertBefore(b,btns.firstChild);
  }
  return btns;
}
/* and everything back where the tabs want it */
function lvHome(){
  const btns=$("undoBtn")&&$("undoBtn").parentNode, row=document.querySelector("#editor .v5-edrow");
  if(btns&&row&&btns.parentNode!==row)row.appendChild(btns);
  const hb=$("mgHintBtn"), panel=$("mgPanel");
  if(hb&&panel&&hb.parentNode!==panel)panel.appendChild(hb);
  const py=$("edPy"); if(py)py.setAttribute("aria-pressed","false");
  const stars=$("mgStars"), cases=$("mgCases");
  if(stars&&cases&&stars.parentNode!==cases.parentNode)cases.parentNode.insertBefore(stars,cases);
  const sa=$("selActions"); if(sa){sa.style.top="";sa.style.left="";sa.classList.remove("below");}
}

/* ---------------- the desk, and the board that steps back (v259) ----------------
   Chosen by the owner from three mock-ups ("C", /mnt/project-files/
   level-desk-sketch): the program is written on a surface of its own under
   the board — the desk, with the count and the stars at its head — and
   while it is being written the board steps back to a strip at the top, so
   the program has the room. ▶ and ⏭ make the board whole again to watch,
   and so does a tap on the small board. The board is the same canvas,
   fitted to the same room (mgFitBoard reads --acad-h while .lv-mini is on)
   and drawn smaller by a transform, so it never refits or blurs. */
const LV_MINI=112;   // the small board's height, about: a 6×3 board at half size
function lvDesk(){
  const bk=$("blocksTab"); if(!bk)return;
  let hd=$("lvHead");
  if(!hd){
    hd=document.createElement("div"); hd.id="lvHead";
    /* the number and the word are separate nodes: the Hebrew layer matches
       whole text nodes, and "4 / 11 blocks" as one matched nothing */
    hd.innerHTML='<span id="lvCount"><b dir="ltr"></b> <span>blocks</span></span>';
  }
  if(hd.parentNode!==bk)bk.insertBefore(hd,bk.firstChild);
  const stars=$("mgStars"); if(stars&&stars.parentNode!==hd)hd.appendChild(stars);
  if(typeof mgState!=="undefined"&&mgState&&mgState.proj)lvCountSync(progSize(mgRobot),mgState.proj.maxBlocks);
}
function lvCountSync(n,max){
  const b=document.querySelector("#lvCount b"); if(!b)return;
  const t=n+" / "+max; if(b.textContent!==t)b.textContent=t;
  $("lvCount").classList.toggle("over",n>max);
}
/* The desk's top edge moves and its bottom — the palette, ▶ — does not.
   The layout changes at once and the eye is shown the way there (FLIP):
   the desk slides from where it was while its palette slides the other
   way, so it stays put; the action bar and the palette (above the desk,
   css/academy.css) cover what overhangs. Going down, what the desk and the
   program well uncover under themselves is their own colour (--lv-fill),
   never the board. */
let lvAnims=[];
/* the desk on screen: the blocks, or the 🐍 listing in their place */
function lvDeskEl(){ const ed=$("editor"); return ed&&ed.classList.contains("lv-py")?$("pyTab"):$("blocksTab"); }
function lvMove(d){
  lvAnims.forEach(a=>a.cancel()); lvAnims=[];
  const bk=lvDeskEl(), py=bk&&bk.id==="pyTab";
  /* what stays put at the desk's foot: the palette, or the 🐍 keys */
  const foot=py?[$("pyKeys"),$("pySnips")]:[$("palette")];
  const done=()=>{ if(bk){ bk.classList.remove("lv-moving"); bk.style.removeProperty("--lv-fill"); } lvSelPlace(); };
  if(!bk||Math.abs(d)<1||(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)){done();return;}
  const css=getComputedStyle(document.documentElement);
  const o={duration:(parseFloat(css.getPropertyValue("--dur-move"))||.28)*1000,
    easing:css.getPropertyValue("--ease-settle").trim()||"ease-out"};
  const T=v=>"translateY("+Math.round(v)+"px)";
  bk.classList.add("lv-moving");
  if(d<0)bk.style.setProperty("--lv-fill",Math.ceil(-d)+"px");
  const a=bk.animate([{transform:T(d)},{transform:"none"}],o); lvAnims.push(a);
  for(const f of foot)if(f&&f.offsetParent)lvAnims.push(f.animate([{transform:T(-d)},{transform:"none"}],o));
  a.finished.then(()=>{ if(lvAnims[0]===a){ lvAnims=[]; done(); } },()=>{});
}
/* how small the board gets, and the room that leaves it: read off the
   canvas as it is fitted (its layout size; the transform does not count) */
function lvMiniSize(){
  const bt=$("boardTab"), cv=$("mgCanvas"); if(!bt||!cv)return false;
  const h=cv.offsetHeight; if(!h)return false;
  const k=Math.max(.45,Math.min(.7,LV_MINI/h));
  bt.scrollTop=0;
  const top=cv.getBoundingClientRect().top-bt.getBoundingClientRect().top;
  /* the slab's face of soil under the board (16px of shadow) shrinks with it */
  bt.style.setProperty("--lv-k",k.toFixed(3));
  bt.style.setProperty("--lv-mini",Math.ceil(top+(h+16)*k+10)+"px");
  return true;
}
function lvMini(on,still){
  const ed=$("editor"), bt=$("boardTab"), bk=lvDeskEl(), cv=$("mgCanvas");
  if(!ed||!bt||!bk||!cv||!ed.classList.contains("desk"))return;
  on=!!on;
  const st=typeof mgState!=="undefined"?mgState:null;
  /* never while it runs, never under a card: that is about the board, or
     has the program's room already */
  if(on&&(!st||st.running||st.sim||ed.classList.contains("hn-pop")||ed.classList.contains("ls-pop")))return;
  if(ed.classList.contains("lv-mini")===on)return;
  /* where the desk is on screen, mid-slide included: a second tap turns
     it round from there */
  const y0=bk.getBoundingClientRect().top;
  if(on&&!lvMiniSize())return;
  lvAnims.forEach(a=>a.cancel()); lvAnims=[];
  bk.scrollTop=0;
  ed.classList.toggle("lv-mini",on);
  lvMove(still?0:y0-bk.getBoundingClientRect().top);
  /* the bubble's tail follows the robot to where the board ends up */
  setTimeout(()=>{ if(acadOn()){ acadTail(); lvSelPlace(); } },320);
}
/* A picked block's actions float over it, the way a menu grows from what
   opened it: the fixed bar under the program took 74px of a five-row
   program, and with a block picked a 390px phone showed none of it. Above
   the block, or under it where there is no room above. */
function lvSelPlace(){
  const ed=$("editor"), bar=$("selActions"), bk=$("blocksTab"), w=$("programWrap");
  if(!ed||!bar||!bk||!w)return;
  if(!ed.classList.contains("desk")||!bar.classList.contains("show")){
    if(bar.style.top){bar.style.top="";bar.style.left="";bar.classList.remove("below");}
    return;
  }
  const b=w.querySelector(".blk.sel"); if(!b)return;
  const br=bk.getBoundingClientRect(), wr=w.getBoundingClientRect(), r=b.getBoundingClientRect();
  const h=bar.offsetHeight, bw=bar.offsetWidth, gap=8;
  /* the block as far as it is in view: one scrolled away keeps its bar at
     the edge of the program, pointing the way */
  const top=Math.max(r.top,wr.top), bottom=Math.min(r.bottom,wr.bottom);
  let y=top-br.top-h-gap, below=false;
  if(y<0){ y=bottom-br.top+gap; below=true; }
  y=Math.max(0,Math.min(y,br.height-h));
  const cx=r.left+Math.min(r.width,wr.width)/2-br.left;
  const x=Math.max(6,Math.min(br.width-bw-6,cx-bw/2));
  bar.style.top=Math.round(y+bk.scrollTop)+"px";
  bar.style.left=Math.round(x)+"px";
  bar.style.setProperty("--tx",Math.round(Math.max(18,Math.min(bw-18,cx-x)))+"px");
  bar.classList.toggle("below",below);
}
if($("programWrap")){
  /* a tap on the program is writing: the board steps back. Caught on the
     way down, because a block's own tap handler stops the click there */
  $("programWrap").addEventListener("click",()=>{ if(acadOn())lvMini(true); },true);
  $("programWrap").addEventListener("scroll",()=>{ if($("selActions").classList.contains("show"))lvSelPlace(); },{passive:true});
}
/* the 🐍 listing is writing too: its field, its keys, its chips */
if($("pyTab"))$("pyTab").addEventListener("click",()=>{ if(acadOn())lvMini(true); },true);
/* a tap on the small board makes it whole, to look */
if($("mgCanvas"))$("mgCanvas").addEventListener("click",()=>{
  const ed=$("editor"); if(ed&&ed.classList.contains("lv-mini"))lvMini(false);
});
if($("mgSayHelp"))$("mgSayHelp").addEventListener("click",()=>acadCard(!$("editor").classList.contains("ls-pop")));
/* a level's folded words open where they are: a tap on them or on More */
if($("mgSay"))$("mgSay").addEventListener("click",e=>{
  if(e.target.closest&&e.target.closest("#mgSayHelp,#mgHintBtn"))return;
  lvSayFlip();
});
window.addEventListener("resize",()=>{ if(acadOn()){ acadBoardRoom(); if(window.mgFitReset)mgFitReset(); mgDraw();
  if($("editor").classList.contains("lv-mini"))lvMiniSize();
  acadTail(); lvSelPlace(); } });
/* a block tapped into the program is a block the player sees land: the
   program is a short window under the board, and lesson 1's fourth Move
   used to go in below its edge */
if($("palette"))$("palette").addEventListener("click",e=>{
  if(!acadOn())return;
  /* a block tapped in is writing: a level's board steps back (lvMini) */
  if(e.target.closest&&e.target.closest(".pblk"))lvMini(true);
  requestAnimationFrame(()=>{
    const w=$("programWrap"), b=w&&w.querySelector(".blk.new"); if(!b)return;
    const wr=w.getBoundingClientRect(), br=b.getBoundingClientRect();
    let d=br.bottom-wr.bottom+8;
    if(d<=0)return;
    /* a block that went into a 🔁 Repeat (editor.js addBlock) keeps the
       loop's own row in view with it, where both fit: the gold frame is
       how the child knows where the blocks are going */
    const host=selBlock&&selBlock.body&&w.querySelector('.blk[data-uid="'+selBlock.uid+'"]');
    if(host){ const top=host.getBoundingClientRect().top-wr.top-4;
      if(top<d&&br.bottom-wr.top-top+8<=wr.height)d=Math.max(top,0); }
    if(d<=0)return;
    const still=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
    w.scrollBy({top:d,behavior:still?"auto":"smooth"});
  });
});
// jump to the first stage the player hasn't cleared yet (or the first, on replay)
function academyStart(){
  player.academy=player.academy||{};
  let i=TUTS.findIndex(t=>!player.academy[t.id]);
  if(i<0)i=0;
  academyEnter(i);
}
// called from mgSuccess when a tutorial stage is solved: record it, celebrate,
// then auto-advance to the next lesson (or graduate to the open world)
function academySolved(proj){
  player.academy=player.academy||{};
  const first=!player.academy[proj.id];
  player.academy[proj.id]=1;
  if(first&&proj.xp)addXP(proj.xp);
  confetti();sfx(760,.08);sfx(1040,.09,.09);
  const i=academyIndex(proj.id), next=TUTS[i+1];
  saveNow();
  // Finishing lesson 6 is graduation: the world opens. The advanced four are
  // offered rather than imposed — a player who wants to go and play should not
  // have to sit through functions first, and one who wants them knows they exist.
  /* every ending is a card; what follows is the player's choice (see
     mgWinCard in challenges.js) — never a lesson loading by itself */
  const st=mgState, leave=()=>{ if(mgState===st)academyExitToWorld(); };
  if(acadOn())acadSay("I did it! 🎉","",false);
  if(i===ACADEMY_CORE-1){
    mgWinCard("🎓","ACADEMY COMPLETE!","The world is yours!",
      acadPath(ACADEMY_CORE)+'<span>Four harder lessons wait in the Academy, whenever you want them.</span>',"Let's play! 🎉",{onClose:leave});
    return;
  }
  /* the first six count toward the world, and say so: "Lesson 1 of 10"
     read as ten lessons before anything else, and the last four are a
     bonus the player is offered, not a wall */
  const core=i<ACADEMY_CORE;
  if(next){
    mgWinCard("✅",core?"Lesson "+(i+1)+" of "+ACADEMY_CORE:"Bonus lesson "+(i+1-ACADEMY_CORE)+" of "+(TUTS.length-ACADEMY_CORE),esc(proj.name),
      (core?acadPath(i+1):"")+'<span>Next</span> <b>'+esc(next.em+" "+next.name)+'</b>',"Next lesson ▶",
      {alt:"Not now",onClose:why=>{ if(why==="cta"&&mgState===st)academyEnter(i+1); }});
  }else{
    mgWinCard("🧠","EVERY LESSON DONE!","You can write real programs now",
      "Loops, conditions, variables, functions and algorithms — that is genuinely what programming is. "+
      "Go and build something nobody has built yet.","Onwards! 🚀",{onClose:leave});
  }
}
/* the way to the world: one dot a basic lesson, the ones done filled in,
   and the world at the end of the row. Drawn, not emoji — the only glyph
   is the 🌍 the dots lead to. Said in words by the card's own kicker. */
function acadPath(done){
  let h='<span class="acad-path" aria-hidden="true">';
  for(let k=0;k<ACADEMY_CORE;k++)h+='<i class="'+(k<done?"on":"")+(k===done-1?" now":"")+'"></i>';
  return h+'<b class="'+(done>=ACADEMY_CORE?"on":"")+'">🌍</b></span>';
}
// leave the academy straight back to the open world (not the Projects sheet)
function academyExitToWorld(){
  if(mgState)mgExit(false);
  $("editor").classList.remove("open");
  setTab("blocks");
  if(typeof nudgeHide==="function")nudgeHide();
  /* A graduate meets the world with its coach: 🧩 Code, 🚶 Walk To 🌳 → 🪓
     Chop, ▶ Run, each pointed at in turn. It used to start only at boot for
     a returning player, so the players who needed it most never saw it. */
  if(!tut.done&&academyComplete())
    setTimeout(()=>{ if(!mgState&&!tut.done&&tut.step===0)tutSet(1); },800);
}
// a cohesive "🎓 Academy" section for the Projects sheet — uses the same compact
// ccCard as Build Projects / My Challenges, plus a lesson track inside the card.
function renderAcademySection(el){
  const done=academyDoneCount(), total=TUTS.length, all=done>=total;
  const core=academyCoreDone(), grad=academyComplete();
  const nextI=TUTS.findIndex(t=>!player.academy||!player.academy[t.id]);
  const h=document.createElement("h4");h.className="qsec";
  h.textContent="🎓 Academy — learn the basics";
  el.appendChild(h);
  // no `hot` here — .acad-card's purple glow is the Academy's own marker, and
  // .pcard.hot would out-specify it and repaint the border amber
  const card=ccCard(el,{em:all?"🏆":"🎓",name:"Starter Academy",cls:"acad-card",done:all,
    /* each piece its own element: the Hebrew layer matches a text node
       whole, and "· 🎓 graduated · next: 🔁 Until It's Done" as one node
       matched nothing and stayed English (design-audit stage 6) */
    meta:'<i>'+done+'/'+total+' done</i>'+(grad?' · <span>🎓 graduated</span>':' · <span>basics '+core+'/'+ACADEMY_CORE+'</span>')
      +(all?"":' · <span>next:</span> <span>'+TUTS[nextI].em+' '+esc(TUTS[nextI].name)+'</span>'),
    desc:all
      ? "Every lesson done. Replay any of them any time."
      : grad
        ? "You've graduated. The last four lessons are the ones that turn moving a robot into programming: 🔄 While, 🔢 Variables, 🔧 Functions and 🧠 Algorithms."
        : "Six quick lessons take you from your first Move to loops &amp; conditions — then four more teach variables, functions and algorithms.",
    badge:all?"🔁":"▶",
    onTap:()=>{$("projects").classList.remove("open");academyStart();}});
  /* The Academy page used to be this one card and a strip of ten emoji
     dots — a page for a single card, with the lessons as icons you had to
     long-press to name (game-app-design §2: no page for one item). The card
     stays as "carry on where you left off"; under it, every lesson is a row
     of its own, named, in its group, with its state, and a tap opens it. */
  const group=(title,from,to)=>{
    // NOT an h4.qsec: the menu splits #projList into pages at those, and a
    // group heading must stay inside the Academy's page
    const g=document.createElement("div");g.className="acad-grp";g.textContent=title;
    el.appendChild(g);
    for(let i=from;i<to;i++){
      const t=TUTS[i], isDone=!!(player.academy&&player.academy[t.id]), isNext=i===nextI;
      const row=ccCard(el,{em:t.em,name:t.name,cls:"acad-lesson"+(isNext?" hot":""),done:isDone,
        meta:'<i>Lesson '+(i+1)+'</i>'+(isDone?' · <i>✓</i>':isNext?' · <i>next</i>':''),
        badge:isDone?"🔁":"▶",
        onTap:()=>{$("projects").classList.remove("open");academyEnter(i);}});
      row.dataset.lesson=String(i);
    }
  };
  group("The basics",0,ACADEMY_CORE);
  group("Going further",ACADEMY_CORE,TUTS.length);
}

/* ---------------- the lesson card ----------------
   The first six lessons told a player WHAT to do in one line and never said
   what any block actually was. That is fine for ⬆️ Move and useless by the
   time you reach 🔧 functions, which is exactly where players were getting
   stuck. Every lesson now carries two extra things:

     teach[] — what each NEW block is, in one sentence each
     steps[] — the actual moves to make, in order

   It opens with the lesson and folds away; ❓ brings it back, because the
   explanation you need is rarely the one you needed thirty seconds ago. */
function renderLessonCard(proj){
  const el=$("mgLesson"); if(!el)return;
  /* a 🐍 Python lesson (pytrack.js) has the same card: its words have code
     in them, so pyLessonBody builds the inside out of text and <code> */
  const py=!!(proj&&proj.pyl&&typeof pyLessonBody==="function");
  if(!proj||!(proj.tut||py)||(!proj.teach&&!proj.steps)){el.innerHTML="";el.style.display="none";return;}
  el.style.display="";
  const i=py?pyTrackIndex(proj.id):academyIndex(proj.id), of=py?PY_TRACK.length:TUTS.length;
  /* the same count the win card gives: six to the world, then four bonus */
  const badge=py?"Lesson "+(i+1)+" of "+of
    :i<ACADEMY_CORE?"Lesson "+(i+1)+" of "+ACADEMY_CORE:"Bonus lesson "+(i+1-ACADEMY_CORE)+" of "+(TUTS.length-ACADEMY_CORE);
  const teach=py?"":(proj.teach||[]).map(t=>
    '<div class="ls-block"><span class="ls-em">'+t.em+'</span>'+
      '<span><b>'+esc(t.name)+'</b> — '+esc(t.txt)+'</span></div>').join("");
  const steps=py?"":(proj.steps||[]).map((t,n)=>
    '<li><span class="ls-n">'+(n+1)+'</span><span>'+esc(t)+'</span></li>').join("");
  /* At half height the reading area under the board is one line tall, so
     the card showed its badge and ✕ and nothing a child could act on — the
     explanation sat below, in a scroller nothing pointed at. There it is one
     row that says what it holds; a tap presses the sheet's own size button,
     and at full height the whole card is there. */
  el.innerHTML=
    '<button type="button" class="ls-peek" id="lsPeek"><span class="ls-pk-ic">📖</span>'+
      '<span class="ls-pk-t">How do I do this?</span>'+
      '<span class="ls-badge">'+badge+'</span>'+
      '<span class="ls-pk-go" aria-hidden="true">›</span></button>'+
    '<div class="ls-head"><span class="ls-badge">'+badge+'</span>'+
      '<button class="ls-x" id="lsClose" title="Hide">✕</button></div>'+
    (!py&&proj.brief&&proj.desc?'<div class="ls-intro">'+esc(proj.desc)+'</div>':"")+
    (teach?'<div class="ls-sec">🧩 What these blocks do</div>'+teach:"")+
    (steps?'<div class="ls-sec">👣 What to do</div><ol class="ls-steps">'+steps+'</ol>':"");
  if(py)pyLessonBody(proj,el);
  const pk=$("lsPeek");
  if(pk)pk.addEventListener("click",()=>{ const ed=$("editor"), mx=$("edMax"); if(!ed.classList.contains("max")&&mx)mx.click(); });
  const x=$("lsClose");
  if(x)x.addEventListener("click",()=>{el.classList.add("hid");lessonBtn(true);});
}
/* the ❓ that brings the card back, parked next to the board hint */
function lessonBtn(show){
  let b=$("lsShow");
  if(!show){if(b)b.remove();return;}
  if(b)return;
  b=document.createElement("button");
  b.id="lsShow";b.className="ls-show";b.textContent="❓ How do I do this?";
  b.addEventListener("click",()=>{$("mgLesson").classList.remove("hid");b.remove();});
  const hint=$("mgBoardHint");
  if(hint&&hint.parentNode)hint.parentNode.insertBefore(b,hint);
}
