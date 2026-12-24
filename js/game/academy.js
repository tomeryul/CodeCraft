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
  /* The flowers are what the question is for. The row was three trees with
     gaps, and a 🪓 on an empty tile costs nothing, so lesson 5's program
     (Repeat 5: Chop, Move) won it: a child graduated from a block they had
     never used. A 🪓 cuts a 🌼 too, and that ends the run. In five blocks
     no program without an ❓ If clears this row (test/lessons.js tries every
     one), and no Turn is handed out, because none is needed. */
  {id:"t_if",tut:true,em:"❓",name:"Smart Chopper",diff:3,coins:0,xp:40,maxBlocks:5,gw:7,gh:3,
   allowed:["move","chop","repeat","if"],start:{x:0,y:1,dir:1},
   trees:[[1,1],[2,1],[6,1]],flowers:[[3,1],[4,1],[5,1]],goalType:"chop",
   brief:"🪓 Chop the 🌳, leave the 🌼: use ❓ If",
   desc:"Trees and flowers in one row, and 🪓 Chop cuts both! 🔁 Repeat: ❓ If 🌳 tree ahead → 🪓 Chop, then ⬆️ Move. The robot looks before it chops.",
   teach:[{em:"❓",name:"If",txt:"Asks a question RIGHT NOW, and only runs the blocks inside when the answer is yes."}],
   steps:["Put a 🔁 Repeat around everything and set its number to 6, so the robot walks the whole row.",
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
/* The win card's title: what the child can do now that they could not a
   minute ago, and the block that does it. Every lesson used to end on the
   same card with the lesson's own name on it. */
const ACAD_WON={
  t_move:   ["You wrote your first program!",["move"]],
  t_turn:   ["You can steer a robot!",["turnL","turnR"]],
  t_chop:   ["You can chop wood!",["chop"]],
  t_collect:["You can pick things up!",["collect"]],
  t_loop:   ["A few blocks can do a lot of work!",["repeat"]],
  t_if:     ["The world is yours!",["move","turnL","turnR","chop","collect","repeat","if"]],
  t_while:  ["It stops by itself: no counting!",["whileLoop"]],
  t_var:    ["Your robot can remember a number!",["setVar","changeVar","say"]],
  t_func:   ["Written once, used three times!",["call"]],
};
/* the blocks a lesson taught, as the blocks they are in the palette */
function acadGot(id,names){
  const w=ACAD_WON[id]; if(!w)return "";
  return '<div class="acad-got'+(names?"":" few")+'">'+w[1].map(t=>{const d=DEFS[t];
    return '<span class="acad-b c-'+d.cat+'"'+(names?"":' role="img" aria-label="'+esc(d.lbl)+'"')+'><span class="ic">'+d.ic+'</span>'+
      (names?'<span>'+d.lbl+'</span>':'')+'</span>';}).join("")+'</div>';
}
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
/* Does ▶ Play lead to a lesson? For somebody new, and for a child who closed
   the game half way through the first six: they come back to the lesson they
   stopped at. They used to land in the open world, with no tool in hand and a
   card about it. Who left the Academy FOR the world, and did something there,
   is met by the world (its bar still says how many lessons are left). */
function academyWaits(){
  if(academyComplete())return false;
  return isNew||!(totals.collected||totals.earned||robots.length>1||robots.some(r=>progSize(r)>0));
}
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
  t_if:     ["Chop the 🌳, but not the 🌼!","Put ❓ If inside a 🔁 Repeat, and 🪓 Chop inside the ❓ If."],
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
  ed.classList.remove("ls-pop","lv-mini","lv-hush","lv-lean","lv-more","lv-away");
  lvDesk();
  /* ↺ ↻ are in the header, as in a level: in the four longer lessons they had
     a row of their own over the program, with nothing beside them (the first
     six have none: css/academy.css) */
  if(i>=ACADEMY_CORE)lvBtnsUp(); else lvBtnsDown();
  /* full height, the way the creator borrows it: mgExit hands the
     player's own size back */
  (window.ccSizeFlip||(f=>f()))(()=>{ ed.classList.add("max"); acadSnug(); });
  /* the engine stays on its Board tab, so the board draws and refits as it
     always has; the stylesheet shows the blocks under it as well */
  setTab("board");
  acadIntro();
  acadBoardRoom();
  /* again once the bubble has its words (and its Hebrew) and its height */
  requestAnimationFrame(()=>{ if(acadOn()){ acadBoardRoom(); mgDraw(); acadTail(); lvFitDesk(); } });
  acadCardHook();
}
/* ---------------- a short screen (v286) ----------------
   The phone that is 844 tall in the app is 664 in its browser, where most
   players meet the game, and in the app its notch and home bar take 81 of the
   844. A level's own rows did not know: in the browser 36 of 69 boards opened
   with blocks under the bottom edge — lessons 7 to 10 with nearly all of
   theirs — and on an iPhone mini 24, lesson 4's ✋ Collect among them. .snug
   goes by the ROOM there is between the notch and the home bar, so it is the
   same on every level of one phone: the rows give up their air (never a
   button's 44px), a function's tabs share the desk's head, and the Tower's
   camera stands in the corners of its sky (css/academy.css). */
const SNUG_ROOM=770;
function acadSnug(){
  const ed=$("editor"), cs=getComputedStyle(document.documentElement);
  const px=n=>parseFloat(cs.getPropertyValue(n))||0;
  /* a full sheet's own height (--sheet-full, css/styles.css), the home bar off */
  const room=Math.min(innerHeight*.94,innerHeight-px("--sat")-10)-px("--sab");
  const on=room<SNUG_ROOM;
  if(ed.classList.contains("snug")!==on)ed.classList.toggle("snug",on);
  return on;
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
/* the strip under every board, always there: the time machine's whole row, with
   less air round it on a short screen (css/academy.css .snug) */
function lvStrip(){ return $("editor").classList.contains("snug")?52:64; }
function acadBoardRoom(){
  const ed=$("editor"), bt=$("boardTab"), p=mgState&&mgState.proj; if(!bt||!p)return;
  const snug=acadSnug();
  /* measured with everything there, the words and the blocks too: each steps
     aside only for a while (lvMini, lvAway), and the room is the whole board's */
  for(const c of ["lv-hush","lv-away"])
    if(ed.classList.contains(c)){ ed.classList.remove(c); acadBoardRoom(); ed.classList.add(c); return; }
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
  const h=Math.ceil((parseFloat(cs.paddingTop)||0)+box($("mgSay"),true)+box($("mgCases"))+starsH+bars+board+cvM+lvStrip()+2);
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
  const lv=ed.classList.contains("acad-lv")&&!p.mode3d, whole=pal?pal.scrollHeight:116;
  let palH=lv?Math.min(whole,LV_ROOM_PAL):whole, most=.62;
  /* (a row that is not there still has its margins to read: 16px that were nobody's) */
  const rest=(bc?(parseFloat(bc.paddingTop)||0)+(parseFloat(bc.paddingBottom)||0)+1:20)
    +(row&&getComputedStyle(row).display!=="none"?box(row,true):0)+box($("lvHead"))+60+4;
  /* a small phone gives the board at least this much, and the blocks tab
     scrolls for the rest (css/academy.css) */
  const floor=Math.ceil((parseFloat(cs.paddingTop)||0)+box($("mgSay"),true)+bars+84+cvM+lvStrip());
  /* on a short screen it is one or the other. Either every block stands under
     the whole board, or the level is written with the board stepped back
     (lvFitDesk) and then the whole one, which is for watching a run, does not
     have to leave the blocks any room: half and half was a board of 72px over
     a palette cut in the middle */
  if(snug){ palH=whole; if(avail-rest-whole<Math.min(h,floor+48)){ palH=48; most=.74; } }
  /* and the program of a run that is watched is seen (lvAway): it has a little
     more than half of what the two share and never less than three rows, though no
     more than its whole budget would ask, and a budget that all but fits does. In
     the first six lessons, where the blocks stay, half and half */
  const core=ed.classList.contains("acad-core"), foot=avail-(rest-60)-(core?whole:LV_FOOT), two=foot-(h-board);
  const own=(p.maxBlocks||9)*LV_ROW, part=Math.max((core?2.5:3)*LV_ROW,two*(core?.5:.55)-18);
  const see=(own-part<LV_ROW*.6?own:part)+18;
  const v=Math.max(floor,Math.min(h,Math.round(avail*most),avail-rest-palH,Math.round(foot-see)))+"px";
  if(bt.style.getPropertyValue("--acad-h")!==v){ bt.style.setProperty("--acad-h",v); if(window.mgFitReset)mgFitReset(); }
}
/* The words as they will stand there, before anything measures them: emoji
   turn into pictures and English into Hebrew when a task ends, and what was
   measured inside it was the wrong text. The board gave up a line of itself
   for a quarter of a second on every ▶, and a "More" stood over a sentence that
   was all on screen (v286) */
function wordsNow(){
  const pics=window.iconsNow||(()=>{});
  pics(); if(window.i18nNow){ i18nNow(); pics(); }
}
/* `still`: what makes these words true. "My 🔁 Repeat is empty!" stood over a
   Repeat that had been filled; the moment it is not true any more the lesson's
   own words come back (acadFresh, from programChanged) */
let acadStill=null;
function acadFresh(){
  if(!acadOn()||mgState.running)return;
  if(acadStill&&!acadStill())acadIntro();
  if($("editor").classList.contains("lv-mini"))lvMini(true);     // a block carried in needs its room like one tapped in
}
function acadSay(main,sub,miss,still){
  const m=$("mgSayMain"), s=$("mgSaySub"), box=$("mgSay"); if(!m||!s)return;
  acadStill=still||null;
  /* only words that change: the bubble is read out (aria-live), and every ▶
     had VoiceOver say the whole level again */
  const say=(el,t)=>{ if(el._said!==t){ el._said=t; el.textContent=t; } };
  say(m,main); say(s,sub||"");
  wordsNow();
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
  else lvAway(true);
  if(typeof nudgeHide==="function")nudgeHide();
}
/* ---------------- what the robot says when a run misses ----------------
   One thing, the first that is wrong, in words a seven year old can act on.
   "There is still a 🌳 to chop" said the same to a child who swung three
   tiles too early, to one whose 🔁 was one short and to one who put ⬆️ Move
   inside the ❓ If. The robot was there: it knows how far it stands from the
   🌳, whether its 🪓 only ever met air, and what is inside its loop. So it
   says that. Every line is true of any board (a level has walls), and what
   reads the shape of the program is for the lessons alone, where there is
   one idea to have; a level has its 💡 for that.
   test/lessons.js breaks every lesson the ways a child does and holds the
   robot to the right one. */
const ACAD_AGAIN="Change your blocks and press ▶ again.";
const ACAD_LOOP={repeat:1,forever:1,whileLoop:1,countLoop:1,eachLoop:1};
/* every block of the program with the containers round it, outermost first */
function acadProg(){
  const out=[], go=(l,up)=>{ for(const b of l||[]){ out.push({b,up});
    if(b.body)go(b.body,up.concat([[b,"body"]])); if(b.els)go(b.els,up.concat([[b,"els"]])); } };
  if(mgRobot){ go(mgRobot.program,[]); for(const id of ROUTINE_IDS)if(!isGift(mgRobot,id))go(routineOf(mgRobot,id).body,[]); }
  return out;
}
/* the first loop or question with nothing inside it, or undefined; and what
   goes in there in each lesson, [in the loop, in the ❓] (tutorial.js) */
function acadBare(){
  const x=acadProg().find(x=>x.b.body&&!x.b.body.length&&!(x.b.els&&x.b.els.length));
  return x&&x.b;
}
const ACAD_FILL={t_loop:["chop"],t_if:["if","chop"],t_while:["chop","chop"],t_var:["if","changeVar"],t_algo:["if","changeVar"]};
/* n cells in a straight line from where the robot stands, all of them free */
function acadFree(st,x,y,dx,dy,n){
  for(let k=1;k<=n;k++)if(!mgWalkable(st,x+dx*k,y+dy*k))return false;
  return true;
}
/* how far straight ahead the nearest of these is: 0 under the robot, 1 in
   front of it, -1 when there is none that way */
function acadAhead(st,set){
  const r=st.robot, fx=DX[r.dir], fy=DY[r.dir];
  for(let k=0;k<60;k++){
    const x=r.x+fx*k, y=r.y+fy*k;
    if(set.has(x+"_"+y))return k;
    if(k&&!mgWalkable(st,x,y))return -1;
  }
  return -1;
}
/* [what happened, what to do about it, the block that is about if there is one],
   or null: nothing worth saying */
function acadWhy(st){
  const p=st.proj, r=st.robot, gt=p.goalType, all=acadProg();
  const one=!st.cases||st.cases.length<=1, saw=(one&&st.saw)||{};
  const has=t=>all.some(x=>x.b.t===t);
  const holds=(L,t)=>all.some(x=>x.b.t===t&&x.up.some(u=>u[0]===L));
  /* a loop with nothing in it: whatever else is wrong, that is */
  const bare=acadBare();
  if(bare)return [bare.t==="repeat"?"My 🔁 Repeat is empty!":bare.t==="if"?"My ❓ If is empty!":"One of my loops is empty!",
    "Tap it, then tap the blocks that go inside.",bare];
  const ready=giftWhy(st);               // a level with ready-made functions (gifts.js)
  if(ready)return ready;
  if(gt==="reach"&&p.goal&&r){
    const dx=p.goal[0]-r.x, dy=p.goal[1]-r.y, q=(r.dir+1)%4;
    const on=dx*DX[r.dir]+dy*DY[r.dir], side=dx*DX[q]+dy*DY[q];      // ahead of it, to its right
    const free=(x,y,d,n)=>acadFree(st,x,y,DX[d],DY[d],Math.abs(n));
    /* only where the way to the 🚩 is open: the robot never sends a child
       into a wall */
    if(!side&&on>0&&free(r.x,r.y,r.dir,on))
      return [on===1?"Almost! 1 more step to the 🚩.":"Almost! "+on+" more steps to the 🚩.",ACAD_AGAIN];
    if(!side&&on<0&&free(r.x,r.y,(r.dir+2)%4,on))
      return saw.goal?["I walked past the 🚩!",ACAD_AGAIN]:["The 🚩 is behind me!","Turn me the other way."];
    if(!on&&side&&free(r.x,r.y,side>0?q:(r.dir+3)%4,side))
      return side>0?["The 🚩 is on my right.","↪️ Turn me right first!"]:["The 🚩 is on my left.","↩️ Turn me left first!"];
    if(p.tut&&on>0&&side&&free(r.x,r.y,r.dir,on)&&free(r.x+DX[r.dir]*on,r.y+DY[r.dir]*on,side>0?q:(r.dir+3)%4,side))
      return [on===1?"1 more step, then turn me to the 🚩.":on+" more steps, then turn me to the 🚩.",ACAD_AGAIN];
    return ["I'm not on the 🚩 yet.",ACAD_AGAIN];
  }
  const wood=gt==="chop"&&r&&r.trees, gem=gt==="collect"&&r&&r.items;
  if(!wood&&!gem)return null;
  const act=wood?"chop":"collect", left=wood?r.trees.size:r.items.size, d=acadAhead(st,wood?r.trees:r.items);
  const L=all.map(x=>x.b).find(b=>ACAD_LOOP[b.t]);
  const asks=b=>(b.t==="if"||b.t==="whileLoop")&&typeof b.cond!=="object"&&condBase(b.cond)==="treeAhead";
  if(wood&&r.cut&&r.cut.size){
    const at=all.find(x=>x.b.uid===st.broke), q=at?at.up.filter(u=>u[0].t==="if"||u[0].t==="whileLoop"):[];
    return ["Oh no, that was a 🌼!",
      !has("if")&&!has("whileLoop")?"❓ If can look first: is there a 🌳 ahead?":
      !q.length?"Put 🪓 Chop inside the ❓ If.":
      !q.some(u=>asks(u[0]))?"My ❓ has to ask about the 🌳. Tap its question.":"Only 🪓 Chop when the answer is yes.",q.length&&q[0][0]];
  }
  if(p.tut&&wood&&L){
    if(!holds(L,"chop"))return ["My loop walks, but it never chops!","Put 🪓 Chop inside it too.",L];
    if(!holds(L,"move"))return ["My loop chops, but it never walks!","Put ⬆️ Move inside it too.",L];
    const q=all.map(x=>x.b).find(b=>(b.t==="if"||b.t==="whileLoop")&&holds(b,"chop")&&!asks(b));
    if(q)return ["My question is not about the 🌳!","Tap it and pick the 🌳.",q];
    const no=all.map(x=>x.b).find(b=>b.t==="if"&&holds(b,"chop")&&asks(b)&&condNeg(b.cond));
    if(no)return ["My question is the wrong way round!","Tap it and pick “When yes”.",no];
    /* every ⬆️ Move is inside the ❓: with no 🌳 ahead it stands still */
    if(L.t!=="whileLoop"&&all.every(x=>x.b.t!=="move"||x.up.some(u=>u[0].t==="if"&&u[1]==="body")))
      return ["No 🌳 ahead, so I stood still!","⬆️ Move goes after the ❓ If, not inside it."];
    /* ⬆️ Move, then 🪓 Chop: the 🌳 it was looking at is gone, so the 🔄 ends */
    if(L.t==="whileLoop"&&saw.hit&&left>1)return ["No 🌳 ahead, so my loop stopped!","🪓 Chop first, then ⬆️ Move."];
    if(L.t==="repeat"&&!L.src&&d>0)
      return [left===1?"1 🌳 left!":left+" 🌳 left!","Make the number on my 🔁 Repeat bigger.",L];
  }
  const near=d===0||d===1, go=d-1;       // steps to where a 🪓 or a ✋ reaches it
  const walk=go===1?"Walk me 1 more step first.":"Walk me "+go+" more steps first.";
  if(one&&saw.air&&!saw.hit&&d>=0)       // it swung at nothing, and only at nothing
    return [wood?"I 🪓 chopped too soon!":"I ✋ reached too soon!",near?(wood?"First walk me up to the 🌳, then 🪓 Chop.":"First walk me up to the 💎, then ✋ Collect."):walk];
  if(near&&!has(act))return wood?["I'm next to the 🌳!","Now 🪓 Chop it."]:["The 💎 is right here!","Now ✋ Collect it."];
  if(d>1&&!L)return [wood?"The 🌳 is still too far.":"I can't reach the 💎 yet.",walk];
  if(wood)return [left===1?"There is still a 🌳 to chop.":left+" 🌳 left!",
    p.tut&&left>1&&!L&&(p.allowed||[]).indexOf("repeat")>=0?"Let a 🔁 Repeat do it again and again.":ACAD_AGAIN];
  return ["The 💎 is still here. ✋ Collect it!",ACAD_AGAIN];
}
/* Returns true when the robot said it, so the engine's toasts stay quiet.
   `tried`: with several inputs, how many passed and which one did not. It takes
   the place of "Change your blocks…", never of a line that says how. */
function acadMiss(st,tried){
  if(!acadOn()||!st||st!==mgState)return false;
  const w=acadWhy(st)||(st.failMsg?[st.failMsg,ACAD_AGAIN]:null);
  if(!w)return false;
  acadSay(w[0],tried&&w[1]===ACAD_AGAIN?tried:w[1],true,acadBare()?()=>!!acadBare():null);
  /* the run left the list where it ended: the + it asks for was over the top of it */
  const row=w[2]&&document.querySelector('#programEl .blk[data-uid="'+w[2].uid+'"]');
  if(row)wedReveal(row);
  return true;
}
/* a new run starts from the lesson's own words */
function acadRun(){ if(acadOn())acadIntro(); }
/* ▶ that cannot run: the robot says why, where a toast used to lie over its
   own words. Returns false where there is no bubble to say it in. */
function acadCant(why,n,max){
  if(!acadOn())return false;
  const rep=((mgState.proj.allowed||CHALLENGE_BLOCKS).indexOf("repeat")>=0), is=c=>$("editor").classList.contains(c);
  /* said where it is seen, and of blocks that are there: either may have stepped aside */
  if(is("lv-hush")||(why==="empty"&&is("lv-away")))lvMini(true,false,true);
  if(why==="empty")acadSay("No blocks yet, so I don't know what to do!","👇 Tap a block below to add it.",true,()=>!progSize(mgRobot));
  else if(why==="many")acadSay("That's "+n+" blocks. I can only take "+max+"!",rep?"Let a 🔁 Repeat do it again and again.":"Take some out and press ▶ again.",true,()=>progSize(mgRobot)>max);
  else acadSay("I go round and round and never stop!","One of my loops never ends.",true);
  return true;
}
function acadOff(){
  const ed=$("editor"); if(!ed)return;
  ed.classList.remove("acad","acad-core","ls-pop","acad-lv","lv-py","hn-pop","lv-mini","lv-hush","lv-lean","lv-more","lv-away","desk","snug");
  const bt=$("boardTab"); if(bt)for(const v of ["--acad-h","--lv-mini","--lv-k","--lv-sky"])bt.style.removeProperty(v);
  lvStill();
  const say=$("mgSay"); if(say){say.style.minHeight="";say.classList.remove("open","fold");}
  /* a finger on ✕ takes the pointer away with it; Android's Back is no finger,
     and "Tap this block" stood over the world */
  if(typeof nudgeHide==="function")nudgeHide();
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
  ed.classList.remove("acad-core","ls-pop","lv-py","hn-pop","lv-mini","lv-hush","lv-lean","lv-more","lv-away");
  lvDesk();
  (window.ccSizeFlip||(f=>f()))(()=>{ ed.classList.add("max"); acadSnug(); });
  /* ↺ ↻ up to the header with the 🐍, the 💡 into the bubble */
  lvBtnsUp();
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
  if(!ed||!bk||!pal||!ed.classList.contains("desk")||ed.classList.contains("lv-py")||ed.classList.contains("lv-mini"))return;
  /* a program is there already, a bug to find or one left half way: it is read
     first, and the blocks are a tap away */
  if(progSize(mgRobot)){ lvAway(true); if(ed.classList.contains("lv-away"))return; }
  /* the Tower's camera stands under its board, and a stepped-back board's
     desk would cover it (acadBoardRoom made the room instead). On a short
     screen it stands on the scene, and the blocks come first */
  if(mgState&&mgState.proj&&mgState.proj.mode3d&&!ed.classList.contains("snug"))return;
  if(lvCut()<=1){ ed.classList.remove("lv-more"); return; }
  lvMini(true,true);
  lvSqueeze();
  acadTail();
}
/* how much of the palette is under the desk's bottom edge */
function lvCut(){
  const bk=$("blocksTab"), pal=$("palette");
  return bk&&pal&&pal.offsetParent?Math.ceil(pal.getBoundingClientRect().bottom-bk.getBoundingClientRect().bottom):0;
}
/* A long palette: the small board gives what is missing, down to LV_MINI_LEAST,
   for the blocks and then for three rows of the program (an iPhone SE's browser is
   553 tall); then, on a short screen, .lv-lean folds the words at two lines, not
   three, and stands the rows closer. What even that leaves under the edge (the
   four big build projects in an iPhone SE's browser) fades there, so it reads
   as more to come (.lv-more, gone at the end of the scroll) */
function lvSqueeze(){
  const ed=$("editor"); if(!ed.classList.contains("lv-mini"))return;
  const bk=$("blocksTab"), at=bk.scrollTop; bk.scrollTop=0;
  let cut=lvCut();
  const w=$("programWrap"), short=cut<=1&&ed.classList.contains("lv-hush")?Math.min(w.scrollHeight,LV_ROW*3+18)-w.clientHeight:0;
  if(cut>1||short>0){ lvMiniSize(Math.max(cut,short)); cut=lvCut(); }
  if(cut>1&&ed.classList.contains("snug")&&ed.classList.contains("acad-lv")&&!ed.classList.contains("lv-lean")){
    ed.classList.add("lv-lean"); lvSayFold();
    const say=$("mgSay"); if(say){ say.style.minHeight=""; say.style.minHeight=say.offsetHeight+"px"; }   // (acadBoardRoom kept it at three lines)
    /* and the whole board has the line they gave, from now: found out at some later
       draw, it was another size after ▶, and the small one was sized for the old */
    if(window.mgFitReset)mgFitReset(); mgDraw();
    lvMiniSize(); cut=lvCut(); if(cut>1){ lvMiniSize(cut); cut=lvCut(); }
  }
  bk.scrollTop=at;
  ed.classList.toggle("lv-more",lvCut()>1);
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
      sfx(on?"on":"off");
    });
    btns.insertBefore(b,btns.firstChild);
  }
  return btns;
}
function lvBtnsUp(){
  const hd=document.querySelector("#editor .v5-head"), x=$("edClose"), btns=lvBtns();
  if(hd&&btns&&x&&btns.parentNode!==hd)hd.insertBefore(btns,x);
}
function lvBtnsDown(){
  const btns=$("undoBtn")&&$("undoBtn").parentNode, row=document.querySelector("#editor .v5-edrow");
  if(btns&&row&&btns.parentNode!==row)row.appendChild(btns);
}
/* and everything back where the tabs want it */
function lvHome(){
  lvBtnsDown();
  const hb=$("mgHintBtn"), panel=$("mgPanel");
  if(hb&&panel&&hb.parentNode!==panel)panel.appendChild(hb);
  const py=$("edPy"); if(py)py.setAttribute("aria-pressed","false");
  const stars=$("mgStars"), cases=$("mgCases");
  if(stars&&cases&&stars.parentNode!==cases.parentNode)cases.parentNode.insertBefore(stars,cases);
  const vars=$("mgVars"), cost=$("mgCost"); if(vars&&cost&&vars.nextSibling!==cost)cost.before(vars);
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
const LV_MINI_SNUG=84, LV_MINI_LEAST=48;   // and on a short screen, where a long palette may ask for some of it
/* ---------------- the program has the room (v288) ----------------
   "In some of the levels you see nothing of the code you have to write": the
   owner's iPhone, one of the tallest there are, after a run that missed. One
   row of a program of six, between a whole board and four rows of blocks. In
   43 of 71 lessons and levels it was less than three; what v286 had done about
   it asked for .snug, so only short phones had got it. Now the program is
   asked and never the phone: does it fit its well? When it does not, what is
   not needed just then steps aside for it. While it is WRITTEN (the board
   stepped back) that is the words: the bubble folds into its own button beside
   the small board (.lv-hush), and is back with the whole one. While it is
   WATCHED (the board whole: ▶, ⏭, after a miss) it is the blocks (.lv-away):
   "＋ Add a block" stands in the desk's head, and a tap on it or on the program
   brings them back. For a program that fits nothing moves at all.
   test/code-room.js counts the rows on every lesson and level. */
const LV_ROW=47;    // a block of the program, and the gap under it
const LV_FOOT=8;    // what is left at the desk's foot without the blocks (css/academy.css .lv-away)
function lvOver(){
  const w=$("programWrap");
  return !!w&&!!w.offsetParent&&w.scrollHeight-w.clientHeight>4;
}
/* The blocks step aside, or are back: asked when the board becomes whole, and
   again when another list is shown under it (a function's tab, the 🐍 put away, a
   card closed). One row of blocks stays as long as the program has four beside
   it, and in the first six lessons it always does: there the robot speaks of "a
   block below". */
function lvAwayWant(){
  const ed=$("editor"), pal=$("palette");
  if(!pal||!pal.offsetParent||ed.classList.contains("acad-core"))return false;
  if(lvCut()>1)return true;
  return lvOver()&&(pal.offsetHeight>LV_ROW*1.5||$("programWrap").clientHeight<LV_ROW*4);
}
function lvAway(still){
  const ed=$("editor");
  if(!ed||!acadOn()||!ed.classList.contains("desk")||ed.classList.contains("lv-mini"))return;
  const was=ed.classList.contains("lv-away");
  lvStill(); ed.classList.remove("lv-away");
  const on=lvAwayWant(); ed.classList.toggle("lv-away",on);
  if(on!==was)lvMove(0,0,still?0:on?-1:1);
}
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
  const stars=$("mgStars"); if(stars&&stars.parentNode!==hd)$("lvCount").after(stars);
  /* the way back to the blocks while they are away (lvAway). Beside a function's
     tabs there is room for its verb alone */
  if(!$("lvBlocks")){
    const b=document.createElement("button");
    b.type="button"; b.id="lvBlocks"; b.setAttribute("aria-label","Add a block");
    b.innerHTML='<i aria-hidden="true">＋</i><span>Add</span><span class="what">a block</span>';
    b.addEventListener("click",()=>{ sfx("tap"); lvMini(true); });
    hd.appendChild(b);
  }
  /* a run's variables stand on the board's front edge, where the run is watched:
     over the program they took a row of it (css/academy.css) */
  const vars=$("mgVars"), cv=$("mgCanvas"); if(vars&&cv&&vars.previousSibling!==cv)cv.after(vars);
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
/* whatever was still on its way is where it was going */
function lvStill(){
  lvAnims.forEach(a=>a.cancel()); lvAnims=[];
  const pal=$("palette"); if(pal)pal.classList.remove("lv-bye");
}
/* the desk on screen: the blocks, or the 🐍 listing in their place */
function lvDeskEl(){ const ed=$("editor"); return ed&&ed.classList.contains("lv-py")?$("pyTab"):$("blocksTab"); }
/* `d` is how far the desk's top edge has gone, `dc` the board's: that one
   moves only when the words over it come or go. `pal`: the blocks are leaving
   (-1) or coming back (1). They go down behind the action bar and come up from
   there; leaving, the palette lies over the program that has its room already
   (.lv-bye), so what is uncovered is the program itself. */
const lvT=v=>"translateY("+Math.round(v)+"px)";
function lvCurve(){
  const css=getComputedStyle(document.documentElement);
  return {duration:(parseFloat(css.getPropertyValue("--dur-move"))||.28)*1000,
    easing:css.getPropertyValue("--ease-settle").trim()||"ease-out"};
}
function lvMove(d,dc,pal){
  lvStill();
  dc=dc||0; pal=pal||0;
  const bk=lvDeskEl(), py=bk&&bk.id==="pyTab", P=$("palette");
  if(py)pal=0;
  /* what stays put at the desk's foot: the palette, or the 🐍 keys */
  const foot=py?[$("pyKeys"),$("pySnips")]:pal?[]:[P];
  const bt=$("boardTab");
  const done=()=>{ if(bk){ bk.classList.remove("lv-moving"); bk.style.removeProperty("--lv-fill"); }
    bt.style.removeProperty("--lv-sky"); if(P)P.classList.remove("lv-bye"); lvSelPlace(); };
  if(!bk||(Math.abs(d)<1&&Math.abs(dc)<1&&!pal)||(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)){done();return;}
  const o=lvCurve(), T=lvT;
  bk.classList.add("lv-moving");
  if(pal<0)P.classList.add("lv-bye");
  const ph=pal?P.offsetHeight:0;
  /* the well is short at once when the blocks come back: its colour stays where it
     was until they are over it */
  const fill=Math.max(-d,pal>0?ph-LV_FOOT-d:0);
  if(fill>0)bk.style.setProperty("--lv-fill",Math.ceil(fill)+"px");
  if(d>0)bt.style.setProperty("--lv-sky",Math.ceil(d)+"px");      // and going up, the sky it leaves
  const a=bk.animate([{transform:T(d)},{transform:"none"}],o); lvAnims.push(a);
  for(const f of foot)if(f&&f.offsetParent)lvAnims.push(f.animate([{transform:T(-d)},{transform:"none"}],o));
  if(pal)lvAnims.push(P.animate(pal<0?[{transform:T(-d)},{transform:T(ph)}]:[{transform:T(ph-d)},{transform:"none"}],o));
  /* `translate`, beside the transform that draws the board small */
  if(Math.abs(dc)>=1)for(const f of [$("mgCanvas"),$("mgOver")])
    if(f)lvAnims.push(f.animate([{translate:"0 "+Math.round(dc)+"px"},{translate:"0 0"}],o));
  a.finished.then(()=>{ if(lvAnims[0]===a){ lvAnims=[]; done(); } },()=>{});
}
/* how small the board gets, and the room that leaves it: read off the
   canvas as it is fitted (its layout size; the transform does not count).
   `less`: so many px smaller than it would be (lvFitDesk) */
function lvMiniSize(less){
  const bt=$("boardTab"), cv=$("mgCanvas"); if(!bt||!cv)return false;
  const h=cv.offsetHeight; if(!h)return false;
  const snug=$("editor").classList.contains("snug");
  const want=snug?Math.min(LV_MINI_SNUG,h*.7):Math.max(h*.45,Math.min(h*.7,LV_MINI));
  const k=Math.min(.7,Math.max(LV_MINI_LEAST,want-Math.max(0,less||0))/h);
  bt.scrollTop=0;
  const top=cv.getBoundingClientRect().top-bt.getBoundingClientRect().top;
  /* the slab's face of soil under the board (16px of shadow) shrinks with it */
  bt.style.setProperty("--lv-k",k.toFixed(3));
  bt.style.setProperty("--lv-mini",Math.ceil(top+(h+16)*k+(snug?5:10))+"px");
  return true;
}
let lvSelf=false;   // it stepped back by itself, to show every block (lvFitDesk)
/* `still`: at once, no slide. `say`: with its words, whatever the program has (acadCant) */
function lvMini(on,still,say){
  const ed=$("editor"), bt=$("boardTab"), bk=lvDeskEl(), cv=$("mgCanvas");
  if(!ed||!bt||!bk||!cv||!ed.classList.contains("desk"))return;
  on=!!on;
  const st=typeof mgState!=="undefined"?mgState:null;
  /* never while it runs, never under a card: that is about the board, or
     has the program's room already */
  if(on&&(!st||st.running||st.sim||ed.classList.contains("hn-pop")||ed.classList.contains("ls-pop")))return;
  lvSelf=on&&!!still;
  const mini=ed.classList.contains("lv-mini");
  if(!on&&!mini){ lvAway(still); return; }      // whole already: ▶ again, or a level that opened with its program
  /* stepped back already. The words are still there as long as the program fits
     (and a level that opened stepped back opened with them, to be read): the
     block it has no more room for is what sends them aside */
  const hush=ed.classList.contains("lv-hush");
  if(on&&mini&&(say?!hush:still||hush||!lvOver()))return;
  /* where the desk is on screen, mid-slide included: a second tap turns
     it round from there */
  const y0=bk.getBoundingClientRect().top, c0=cv.getBoundingClientRect().top, away=ed.classList.contains("lv-away");
  lvStill();
  if(say)ed.classList.remove("lv-hush");
  if(on&&!lvMiniSize())return;
  bk.scrollTop=0;
  ed.classList.toggle("lv-mini",on);
  ed.classList.remove("lv-away");
  if(!on){ ed.classList.remove("lv-hush","lv-more"); if(lvAwayWant())ed.classList.add("lv-away"); }
  else if(!still){ if(!say&&lvOver()){ ed.classList.add("lv-hush"); lvMiniSize(); } lvSqueeze(); }
  if(still)lvMove(0,0);
  else lvMove(y0-bk.getBoundingClientRect().top,c0-cv.getBoundingClientRect().top,(away?1:0)-(ed.classList.contains("lv-away")?1:0));
  /* the bubble's tail follows the robot to where the board ends up */
  setTimeout(()=>{ if(acadOn()){ acadTail(); lvSelPlace(); } },320);
}
/* The row that was tapped stands still under the finger and the desk opens round
   it: moving off with the desk, it left the second tap to a row two below. `y` is
   where it stood. As far as its list can scroll, and never out of sight. */
function lvKeep(b,y){
  const w=$("programWrap"), bk=$("blocksTab"); if(!w||!b)return;
  /* the desk is still drawn where it was (lvMove), so far from where it will stand */
  const d=bk.classList.contains("lv-moving")?new DOMMatrixReadOnly(getComputedStyle(bk).transform).m42:0;
  w.scrollTop+=b.getBoundingClientRect().top-d-y;
  const wr=w.getBoundingClientRect(), r=b.getBoundingClientRect(), h=Math.min(r.height,LV_ROW);
  const o=r.top<wr.top+4?r.top-wr.top-8:r.top+h>wr.bottom-4?r.top+h-wr.bottom+12:0;
  if(o)w.scrollTop+=o;
  const p=y-b.getBoundingClientRect().top;
  if(d&&Math.abs(p)>=1)lvAnims.push($("programEl").animate([{transform:lvT(p)},{transform:"none"}],lvCurve()));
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
  const cx=r.left+Math.min(r.width,wr.width)/2-br.left;
  const x=Math.max(6,Math.min(br.width-bw-6,cx-bw/2));
  /* over the block or under it: where it lies on fewer other buttons. Over
     the first block of a loop it lay on the loop's own − 3 +, with 🗑 where
     the + had just been */
  const over=top-br.top-h-gap, under=bottom-br.top+gap;
  const lies=y=>{ let n=0; for(const c of bk.querySelectorAll("#programWrap .blk:not(.sel) > .pbtn,#programWrap .slot-ok,#palette .pblk")){
    const q=c.getBoundingClientRect(), t=q.top-br.top, l=q.left-br.left;
    if(q.width&&t<y+h&&t+q.height>y&&l<x+bw&&l+q.width>x&&(c.closest("#palette")||(q.bottom>wr.top&&q.top<wr.bottom)))n++; } return n; };
  const below=over<0||(under+h<=br.height&&lies(under)<lies(over));
  const y=Math.max(0,Math.min(below?under:over,br.height-h));
  bar.style.top=Math.round(y+bk.scrollTop)+"px";
  bar.style.left=Math.round(x)+"px";
  bar.style.setProperty("--tx",Math.round(Math.max(18,Math.min(bw-18,cx-x)))+"px");
  bar.classList.toggle("below",below);
}
if($("programWrap")){
  /* a tap on the program is writing: the board steps back. Caught on the
     way down, because a block's own tap handler stops the click there */
  $("programWrap").addEventListener("click",e=>{
    if(!acadOn()||!e.target.closest)return;
    /* a number is set where it is seen and tried again: nothing moves for a − or a + */
    const n=e.target.closest(".pbtn"); if(n&&/(inc|dec)$/.test(n.dataset.p))return;
    const b=e.target.closest(".blk,.slot,.elserow"), y=b?b.getBoundingClientRect().top:0;
    lvMini(true); lvKeep(b,y); },true);
  $("programWrap").addEventListener("scroll",()=>{ if($("selActions").classList.contains("show"))lvSelPlace(); },{passive:true});
}
/* the 🐍 listing is writing too: its field, its keys, its chips */
if($("pyTab"))$("pyTab").addEventListener("click",()=>{ if(acadOn())lvMini(true); },true);
/* a tap on the small board makes it whole, to look; and as with ▶, a block
   picked by hand is let go, or its bar lies over the palette */
if($("mgCanvas"))$("mgCanvas").addEventListener("click",()=>{
  const ed=$("editor"); if(!ed||!ed.classList.contains("lv-mini"))return;
  if(typeof edRun==="function")edRun();
  lvMini(false);
});
if($("mgSayHelp"))$("mgSayHelp").addEventListener("click",()=>acadCard(!$("editor").classList.contains("ls-pop")));
/* a level's folded words open where they are: a tap on them or on More */
if($("mgSay"))$("mgSay").addEventListener("click",e=>{
  if(e.target.closest&&e.target.closest("#mgSayHelp,#mgHintBtn"))return;
  lvSayFlip();
});
/* The page is another size: a tablet turned, a window pulled, a phone standing up
   again. (Not while it lies on its side, early.js: the board came back small, and
   a level's words without their "More".) A board that had stepped back by itself
   did it for the size that was, so it is asked again. */
window.addEventListener("resize",()=>{
  if(!acadOn()||sideways)return;
  const ed=$("editor"); ed.classList.remove("lv-lean","lv-away");
  if(lvSelf&&!ed.classList.contains("hn-pop")&&!ed.classList.contains("ls-pop"))ed.classList.remove("lv-mini","lv-more");
  lvSayFold();
  /* the 🐍 listing keeps the room the blocks left it (acadBoardRoom), and that
     is another one now: on a tablet turned to lie it had four lines of code */
  const py=ed.classList.contains("lv-py"), own=ed.classList.contains("pyl");
  if(py){ $("boardTab").style.removeProperty("--acad-h"); if(!own)ed.classList.remove("lv-py"); }
  acadBoardRoom();
  if(py)ed.classList.add("lv-py");
  if(window.mgFitReset)mgFitReset(); mgDraw();
  if(ed.classList.contains("lv-mini")){ lvMiniSize(); lvSqueeze(); } else lvFitDesk();
  acadTail(); lvSelPlace(); });
if($("blocksTab"))$("blocksTab").addEventListener("scroll",()=>{
  const ed=$("editor"); if(ed.classList.contains("lv-mini")&&ed.classList.contains("snug"))ed.classList.toggle("lv-more",lvCut()>1); },{passive:true});
/* a block tapped into the program is a block the player sees land: the
   program is a short window under the board, and lesson 1's fourth Move
   used to go in below its edge */
if($("palette"))$("palette").addEventListener("click",e=>{
  if(!acadOn())return;
  /* a block tapped in is writing: a level's board steps back (lvMini) */
  if(e.target.closest&&e.target.closest(".pblk"))lvMini(true);
  lvFollow();
});
/* What was just written is in sight, and so is the slot that says where the
   next block goes (editor.js edSlot), which stands right under it: after a tap
   on the palette, on an Else, and after a 🗑. Only as far as it takes. */
function lvFollow(){
  if(!acadOn())return;
  requestAnimationFrame(()=>{
    const w=$("programWrap"); if(!w)return;
    const el=w.querySelector(".slot")||w.querySelector(".blk.new"); if(!el)return;
    const wr=w.getBoundingClientRect(), br=el.getBoundingClientRect();
    let d=br.bottom-wr.bottom+8;
    if(d<=0)return;
    /* a block that went into a 🔁 Repeat (editor.js addBlock) keeps the
       loop's own row in view with it, where both fit: the gold frame is
       how the child knows where the blocks are going */
    const host=elseSel?w.querySelector(".elserow.sel"):selBlock&&selBlock.body&&w.querySelector('.blk[data-uid="'+selBlock.uid+'"]');
    if(host){ const top=host.getBoundingClientRect().top-wr.top-4;
      if(top<d&&br.bottom-wr.top-top+8<=wr.height)d=Math.max(top,0); }
    if(d<=0)return;
    const still=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
    w.scrollBy({top:d,behavior:still?"auto":"smooth"});
  });
}
// jump to the first stage the player hasn't cleared yet (or the first, on replay)
/* the first lesson not done yet, or the first of all once they all are */
function academyNextI(){
  player.academy=player.academy||{};
  return Math.max(0,TUTS.findIndex(t=>!player.academy[t.id]));
}
function academyStart(){ academyEnter(academyNextI()); }
// called from mgSuccess when a tutorial stage is solved: record it, celebrate,
// then auto-advance to the next lesson (or graduate to the open world)
function academySolved(proj){
  player.academy=player.academy||{};
  const first=!player.academy[proj.id];
  player.academy[proj.id]=1;
  if(first&&proj.xp)addXP(proj.xp);
  confetti();sfx("win");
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
      acadGot(proj.id,false)+acadPath(ACADEMY_CORE)+'<span>Four harder lessons wait in the Academy, whenever you want them.</span>',"Let's play! 🎉",{onClose:leave});
    return;
  }
  /* the first six count toward the world, and say so: "Lesson 1 of 10"
     read as ten lessons before anything else, and the last four are a
     bonus the player is offered, not a wall */
  const core=i<ACADEMY_CORE, won=(ACAD_WON[proj.id]||[esc(proj.name)])[0];
  /* what the loop was worth, in the numbers of the run that won it: its
     actions (the last tick is the one that found nothing left to do) */
  const did=(st.steps|0)-1, size=st.runSize|0;
  const title=proj.id==="t_loop"&&size>0&&did>size?size+" blocks did the work of "+did+"!":won;
  if(next){
    mgWinCard("✅",core?"Lesson "+(i+1)+" of "+ACADEMY_CORE:"Bonus lesson "+(i+1-ACADEMY_CORE)+" of "+(TUTS.length-ACADEMY_CORE),title,
      acadGot(proj.id,true)+(core?acadPath(i+1):"")+mgNextLine(next.em+" "+next.name),"Next lesson ▶",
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
  if(academyComplete()&&tutWaits())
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
