"use strict";
/* ---------------- blocks ---------------- */
const CONDS=["treeAhead","rockAhead","ironAhead","waterAhead","blocked","bagFull","bagEmpty","tired","taken",
  "bedDry","redPlank","bluePlank","yellowPlank","greenPlank","purplePlank"];     // …at the town's places of work (jobs.js)
const COND_LBL={treeAhead:"tree ahead 🌳",rockAhead:"rock ahead 🪨",ironAhead:"iron ahead ⛓️",waterAhead:"water ahead 🌊",blocked:"blocked 🚧",bagFull:"bag full 🎒",bagEmpty:"bag empty 🕳️",tired:"tired 😴",
  taken:"another robot called it 🤝",
  bedDry:"dry here 💧",redPlank:"red plank 🟥",bluePlank:"blue plank 🟦",yellowPlank:"yellow plank 🟨",greenPlank:"green plank 🟩",purplePlank:"purple plank 🟪",
  // challenge-board sensors (see CHALLENGE_CONDS in challenges.js)
  wallAhead:"wall ahead 🧱",pitAhead:"pit ahead 🕳️",brickHere:"block under me 🟧",onTarget:"on a target 🎯",holding:"carrying a block ✊",
  doorAhead:"locked door ahead 🚪",keyAhead:"key ahead 🔑",gateAhead:"closed gate ahead 🚧",onPlate:"on a plate 🔘",
  /* Cyber Lab sensors (see js/game/cyber.js). They are offered only by a
     board that could make them true, so they never turn up in the world. */
  jammed:"keypad jammed ⛔",sealAhead:"sealed note ahead 🔏",
  /* two numbers side by side the wrong way round: only where a level names it
     (`sees`, the 🧰 Toolbox chapter), or every sort would be one question */
  bigger:"bigger than the next one 🔢"};
/* ---- negation ----
   A sensor condition is a name; the same name with a "!" in front is that
   sensor answered the other way round. Keeping it inside the string rather
   than wrapping the condition in an object means every save ever written
   still loads, every stored solution still runs, and negating costs no
   block — "while NOT blocked" is one block, exactly like "while blocked".

   It is worth having because half of what a program wants to say is
   negative. "Keep going while the way is NOT blocked" is the shape of every
   wall-follower; without it a child has to invert the whole program instead
   of the one word they meant. */
const condNeg  = c => typeof c==="string" && c.charAt(0)==="!";
const condBase = c => condNeg(c) ? c.slice(1) : c;
const condFlip = c => (typeof c!=="string") ? c : (condNeg(c) ? c.slice(1) : "!"+c);
/* a save from someone else can carry a name this build has never heard of:
   show the name rather than the word "undefined" */
const condLbl  = c => COND_LBL[condBase(c)] || String(condBase(c));

const BUILDS=["sapling","bridge","chest"];
const BUILD_LBL={sapling:"🌱 sapling (1🪵)",bridge:"🌉 bridge (2🪨)",chest:"📦 chest (5🪵)"};
// Everywhere 🚶 Walk To / 🧭 Face Nearest can send a robot. Water is TERRAIN, not
// an object, and market/home/chest are places you go to finish a job — all four
// were missing, so half the world was unreachable by name.
/* 🏗️ site is the Robot Village's build site (village.js): a robot walks
   there and ⤵️ Drops what the next building needs. */
/* 🎁 gift is a treasure hidden far from home: ✋ Collect always opened one, and
   until v294 no block could reach it. The rest are the town's places of work
   (jobs.js); which of all of these a player may pick is villageTargets(). */
const TARGETS=["tree","rock","iron","crystal","water","market","home","chest","site","gift",
  "next bed","belt","red crate","blue crate","yellow crate","green crate","purple crate","mailbox"];
const TGT_EM={tree:"🌳",rock:"🪨",iron:"⛓️",crystal:"💎",water:"💧",market:"🏪",home:"🏠",chest:"📦",site:"🏗️",gift:"🎁",
  "next bed":"🥕",belt:"🚃","red crate":"🟥","blue crate":"🟦","yellow crate":"🟨","green crate":"🟩","purple crate":"🟪",mailbox:"📮",
  target:"🎯",block:"🟧",flag:"🚩",key:"🔑",door:"🚪",plate:"🔘"};
/* …and everywhere it can send a robot on a challenge BOARD, where there are
   no trees or markets but there are targets, blocks, a flag, keys, doors and
   plates. A level's author chooses which of these its player may name; see
   mgGoList() in challenges.js. */
const BOARD_TARGETS=["target","block","flag","key","door","plate"];
const DEFS={
  /* `tip` is what the block does, in one sentence, written for the person
     DESIGNING a level rather than solving one — they are choosing which of
     these the player gets, and a row of names told them nothing. Only the
     blocks a designer can hand out carry one; see the chip rows in
     js/game/tower-editor.js and js/game/cyber-editor.js. */
  move:{cat:"basic",ic:"⬆️",lbl:"Move",
    tip:"One step forward, in whatever direction the robot is already facing."},
  turnL:{cat:"basic",ic:"↩️",lbl:"Turn Left",
    tip:"Turns on the spot, to the left. It does not move — turning costs a block and changes only which way the robot looks."},
  turnR:{cat:"basic",ic:"↪️",lbl:"Turn Right",
    tip:"The same, to the right. Without one of these a robot can only ever walk in a straight line."},
  collect:{cat:"basic",ic:"✋",lbl:"Collect"},
  chop:{cat:"basic",ic:"🪓",lbl:"Chop"},
  mine:{cat:"basic",ic:"⛏️",lbl:"Mine"},
  scoop:{cat:"basic",ic:"🪣",lbl:"Scoop"},
  water:{cat:"basic",ic:"🚿",lbl:"Water it"},          // the Field's: the bed in front (jobs.js)
  drop:{cat:"basic",ic:"⤵️",lbl:"Drop",
    tip:"Puts the carried brick down. Into a 🕳️ pit straight ahead if there is one — that is the only way to bridge a gap — otherwise on the tile underneath."},
  pickUp:{cat:"basic",ic:"✊",lbl:"Lift",   // challenge-only: lift a numbered brick to carry it
    tip:"Lifts the brick the robot is standing on and carries it. Give it out with ⤵️ Drop on any level that asks for things to be put in order."},
  /* on a flat board this paints the tile the robot is STANDING on; in 3D
     it is the tile ahead. One entry, two meanings — the Tower designer
     passes its own sentence for this row, see T3_TIPS in tower3d.js. */
  build:{cat:"basic",ic:"🔨",lbl:"Build",
    tip:"Drops a brick on the tile the robot is STANDING on. To lay a row the robot builds, then moves on, then builds again — which is what a loop is for."},
  /* Cyber Lab only: punch a number into the keypad in front. It is in DEFS
     rather than in a CATS row because no world palette offers it — a level
     hands it out through its own `allowed` list. */
  tryCode:{cat:"basic",ic:"🔢",lbl:"Try Code",
    tip:"Punches a number into the 🔢 keypad in front. Right number and it opens for good; wrong one and it counts against the player."},
  rest:{cat:"basic",ic:"😴",lbl:"Rest"},
  wait:{cat:"basic",ic:"⏱️",lbl:"Wait",
    tip:"Does nothing, for a moment. Give it out when something on the board needs time to change — a jammed keypad cooling down."},
  repeat:{cat:"loops",ic:"🔁",lbl:"Repeat",container:true,
    tip:"Does the blocks inside it a set number of times. This is how a short program does a long job — keep it out and your level can only be walked step by step."},
  forever:{cat:"loops",ic:"♾️",lbl:"Forever",container:true,
    tip:"Never stops. The level ends when the goal is met, so this is for “keep doing it until it is done” — pair it with ❓ If."},
  /* 🛑 out of the loop it stands in (memory.js loopBreak) */
  brk:{cat:"loops",ic:"🛑",lbl:"Stop Loop",
    tip:"Leaves the loop it stands in, at once, and goes on with what comes after. Give it out when the player should stop as soon as something is found."},
  // "keep going UNTIL" — the loop every algorithm needs. repeat/count run a KNOWN
  // number of times, so neither can express "while it isn't sorted yet".
  whileLoop:{cat:"loops",ic:"🔄",lbl:"While",container:true,
    tip:"Asks a question before every turn and keeps going while the answer is yes. Give it out when the player cannot know the number in advance."},
  "if":{cat:"logic",ic:"❓",lbl:"If",container:true,
    tip:"Asks a question right now and only runs the blocks inside when the answer is yes. This is what lets the robot LOOK at your board instead of following a memorised route."},
  faceNearest:{cat:"smart",ic:"🧭",lbl:"Face Nearest"},
  /* 🚶 Walk To is how you travel in the world — the FIRST block a player meets,
     not a reward. Stepping one tile at a time (⬆️ Move + ↩️/↪️) is a puzzle-board
     skill: on an open map it is all bookkeeping and no thinking, and it made
     every world program a fragile list of steps that broke the moment a tree
     grew in the way. Naming a destination is the real idea, and it composes —
     "go to the nearest X" is what a loop over a changing world needs. */
  goNear:{cat:"basic",ic:"🚶",lbl:"Walk To"},
  goHome:{cat:"smart",ic:"🏠",lbl:"Go Home"},
  sellAll:{cat:"smart",ic:"💰",lbl:"Sell All"},
  bankAll:{cat:"smart",ic:"🏦",lbl:"Bank All"},
  setVar:{cat:"vars",ic:"📦",lbl:"Set",
    tip:"Puts a number in a named box, so the program can remember something. A counter starts life here."},
  changeVar:{cat:"vars",ic:"➕",lbl:"Change",
    tip:"Adds to a box — plus one each time round a loop, or plus the key that unscrambles a note."},
  countLoop:{cat:"vars",ic:"🔢",lbl:"Count",container:true,
    tip:"A loop that counts as it goes: 1, 2, 3… and the blocks inside can use the number it is on. Trying every code from 1 to 10 is one of these."},
  // reads a value FROM the world INTO a variable. Without this the board is opaque:
  // the robot could carry a numbered block but never look at its number, so no
  // sorting/searching/counting algorithm was expressible at all.
  read:{cat:"vars",ic:"📖",lbl:"Read",
    tip:"Copies a number OFF the board into a box — the number on a brick, or the one written on a 📝 note. Without it the player has to already know the answer."},
  /* 🧮 any sum between two values, into a box (memory.js calcOf) */
  calc:{cat:"vars",ic:"🧮",lbl:"Work Out",
    tip:"Does a sum with two numbers or boxes and keeps the answer: + − × ÷, and % for what is left over. Give it out when adding one at a time is not the point."},
  say:{cat:"vars",ic:"💬",lbl:"Say",
    tip:"The robot says a number out loud. On a level that asks a question, this is how the answer is given."},
  // 🔧 Call a function. A function takes PARAMETERS and can hand a value BACK,
  // so "do this thing" becomes "work this out for me" — the step from a named
  // block of steps to an actual abstraction.
  call:{cat:"funcs",ic:"🔧",lbl:"Call",
    tip:"Runs a job the player wrote once and named. The blocks inside are counted once however many times it is called — that is what makes it worth doing."},
  ret:{cat:"funcs",ic:"🔙",lbl:"Give Back",
    tip:"Ends a routine and hands a number back to whoever called it. This is what turns “do these steps” into “work this out for me”."},
  /* 📋 lists: many numbers under one name (memory.js) */
  listNew:{cat:"lists",ic:"📋",lbl:"New List",
    tip:"Starts an empty list. A list is one box that holds many numbers in a row, so nobody has to count the bricks first."},
  listAdd:{cat:"lists",ic:"📥",lbl:"Add to List",row:"Add",
    tip:"Puts a number at the end of a list. Walk the row, read a brick, add it: now the robot remembers the whole row."},
  listGet:{cat:"lists",ic:"🔍",lbl:"Look in List",row:"Look",
    tip:"Copies one number out of a list by its place. The first place is 0, as in real Python."},
  listSet:{cat:"lists",ic:"✏️",lbl:"Put in List",row:"Put",
    tip:"Writes a new number over one place in a list. Two of these swap two numbers without lifting a brick."},
  listPop:{cat:"lists",ic:"📤",lbl:"Take from List",row:"Take",
    tip:"Takes the first or the last number out of a list and hands it over. The last one back is how a robot retraces its steps."},
  eachLoop:{cat:"lists",ic:"🔂",lbl:"For Each",container:true,
    tip:"Goes over a list, one number at a time, and does the blocks inside with each. The player never needs to know how long it is."},
  /* 🤝 the team blocks. One program pasted onto every robot makes them all walk to
     the SAME nearest tree; these are how a fleet divides the work instead. */
  claim:{cat:"team",ic:"🤝",lbl:"Call It"},        // reserve what I'm facing
  broadcast:{cat:"team",ic:"📡",lbl:"Tell Team"},  // pin this spot to a channel
  goTo:{cat:"team",ic:"📻",lbl:"Go To Call"},      // walk to what the team pinned
  // Hand your whole bag to the robot in front of you. This is the primitive that
  // makes a PIPELINE expressible — gatherers stay on the seam, one hauler runs the
  // route — as opposed to N robots each doing the whole job in parallel.
  give:{cat:"team",ic:"📦",lbl:"Give Bag"},
};
/* Comparisons. The block shows maths (x ≠ 3); the Python tab shows Python
   (x != 3). "not equal" is the one every real loop needs — "keep going while the
   answer ISN'T what I want" cannot be said with >, < or = alone.
   Stored as ASCII so a save file, a published solution and the database row all
   stay readable; ≠ is presentation only. */
const OPS=[">","<","=","!=",">=","<="];      // the last two come with "and / or" (opsHere, memory.js)
const OP_LBL={">":">","<":"<","=":"=","!=":"≠",">=":"≥","<=":"≤"};
const OP_PY={">":">","<":"<","=":"==","!=":"!=",">=":">=","<=":"<="};
function opLbl(op){return OP_LBL[op]||op;}
// what 📖 Read can look at
/* `order` and `orderLeft` are what make the 📋 board programmable: without
   them a child has to READ the order themselves and hard-code the answer,
   which is the opposite of the thing this game teaches. `order` answers with
   a 🚶 Walk To target, not a resource name, so it can be fed straight into
   the next block. */
/* `dist`, `bag` and `bank` are the world's: how far, and how many. `len` is a
   list's, wherever there are lists. */
const READ_SRC=["here","ahead","held","x","y","dist","bag","bank","price","order","orderLeft","len"];
const READ_LBL={here:"number under me 🟧",ahead:"number ahead ⬆️",held:"number I'm holding ✊",
  x:"my column ↔️",y:"my row ↕️",price:"💰 market price of",
  dist:"👣 steps to",bag:"🎒 in my bag",bank:"🏦 in the bank",
  order:"📋 what the order wants",orderLeft:"📋 how many it still needs",len:"📋 how many in"};
/* The world's palette. ⬆️ Move / ↩️ Turn Left / ↪️ Turn Right are deliberately NOT
   here: in the open world you travel by naming a destination (🚶 Walk To), never
   by counting tiles. The blocks still exist in DEFS and still run, so every
   program written before this — and every challenge, where stepping IS the
   puzzle — keeps working untouched. */
const CATS=[
  {id:"basic",name:"Basics",types:["goNear","collect","chop","mine","scoop","water","drop","build","rest","wait"],lock:null,locks:{water:"water"}},
  {id:"loops",name:"Loops",types:["repeat","forever","whileLoop","brk"],lock:"loops",locks:{brk:"brk"}},
  {id:"logic",name:"Logic",types:["if"],lock:"logic"},
  {id:"smart",name:"Smart",types:["faceNearest","goHome","sellAll","bankAll"],lock:"smart"},
  /* Memory opens a piece at a time: 📖 Read with the Town Hall, whose post is
     addressed by number, the boxes on the way through 🧠 Algorithms, and the
     sums in the region after it */
  {id:"vars",name:"Memory",types:["read","setVar","changeVar","countLoop","say","calc"],lock:"vars",locks:{read:"read",calc:"calc"}},
  {id:"funcs",name:"Functions",types:["call","ret"],lock:"funcs"},
  {id:"lists",name:"Lists",types:LIST_BLOCKS,lock:"lists"},
  // unlocked by owning a second robot — exactly when "they keep bumping into each
  // other" becomes a problem worth programming around
  {id:"team",name:"Teamwork",types:["claim","broadcast","goTo","give"],lock:"team"},
];
function newBlock(t){
  const b={t,uid:uid()};
  if(t==="repeat"){b.n=3;b.body=[];}
  if(t==="forever"){b.body=[];}
  /* on a board, a question the board can answer (a tree is a world thing) */
  if(t==="if"){b.cond=(typeof mgState!=="undefined"&&mgState)?"blocked":edSite()?planAsk0():"treeAhead";b.body=[];b.els=[];}
  if(t==="whileLoop"){
    const L=(typeof mgState!=="undefined"&&mgState)?mgCondList():null;
    b.cond=L?(L.indexOf("brickHere")>=0?"brickHere":L[0]):edSite()?planAsk0():"treeAhead";b.body=[];
  }
  /* on a board, the brick underfoot; out in the world, what the bag holds, and
     at the Post (jobs.js) the number on the letter */
  if(t==="read"){b.name="x";b.src=typeof mgState!=="undefined"&&mgState?"here":(jobHere()||{}).id==="post"?"held":"bag";b.opt="wood";}
  if(t==="call"){b.fn="A";b.args=[];b.outs=[];}
  if(t==="ret")b.vals=[{k:"num",n:0}];
  if(t==="wait")b.n=1;
  if(t==="rest")b.n=2;
  if(t==="build")b.opt=edSite()?planPiece0():"sapling";
  if(t==="faceNearest"||t==="goNear")b.opt="tree";
  // on a board it starts on the first destination the level allows
  if(t==="goNear"&&typeof mgState!=="undefined"&&mgState&&typeof mgGoList==="function")
    b.opt=mgGoList(mgState.proj)[0];
  if(t==="broadcast"||t==="goTo")b.opt="tree"; // which channel on the noticeboard
  if(t==="setVar"){b.name="x";b.val={k:"num",n:5};}
  if(t==="changeVar"){b.name="x";b.n=1;}
  if(t==="countLoop"){b.name=edSite()?planLetter():"i";b.to=5;b.body=[];}
  if(t==="calc"){b.name="x";b.a={k:"var",name:"x"};b.op="*";b.b={k:"num",n:2};}
  if(LIST_BLOCKS.includes(t))b.list="nums";
  if(t==="listAdd")b.val={k:"var",name:"x"};
  if(t==="listGet"){b.name="x";b.at={k:"num",n:0};}
  if(t==="listSet"){b.at={k:"num",n:0};b.val={k:"var",name:"x"};}
  if(t==="listPop"){b.name="x";b.end="last";}
  if(t==="eachLoop"){b.name="x";b.body=[];}
  /* the words are the program's own, so they are not translated on screen —
     a new one starts in the player's language instead */
  if(t==="say")b.val={k:"str",s:lang==="he"?"שלום!":"Hello!"};
  if(t==="tryCode")b.val={k:"num",n:1};
  return b;
}
// A comparison's right-hand side may be a bare number (old saves) or a value
// object. These two keep the editor's −/+ working either way.
// a block field that may hold either a bare number (old saves) or a value object
function numOf(v){return (v&&typeof v==="object")?(Number(v.n)||0):(Number(v)||0);}
function condNum(c){const v=c.val;return (v&&typeof v==="object")?(Number(v.n)||0):(Number(v)||0);}
function condSetNum(c,n){if(c.val&&typeof c.val==="object")c.val={k:"num",n};else c.val=n;}
// how much ➕ Change adds: a literal, or the current value of another variable
function changeBy(r,b){return (b.n&&typeof b.n==="object")?numVal(resolveVal(r,b.n)):(b.n|0);}
function resolveVal(r,v){
  if(!v)return 0;
  if(v.k==="num")return v.n;
  if(v.k==="str")return v.s;
  if(v.k==="var")return r.vars[v.name]!==undefined?r.vars[v.name]:0;
  return 0;
}
/* ---------------- functions ----------------
   A function is {params:[names], body:[blocks]}. Older saves stored a bare array
   of blocks, so every read goes through routineOf(), which upgrades in place —
   that keeps every existing save, published solution, starter routine and
   campaign level loading unchanged. */
function routineOf(r,id){
  if(!r.routines)r.routines={};
  let f=r.routines[id];
  if(Array.isArray(f))f=r.routines[id]={params:[],body:f};
  else if(!f||typeof f!=="object")f=r.routines[id]={params:[],body:[]};
  if(!Array.isArray(f.params))f.params=[];
  if(!Array.isArray(f.body))f.body=[];
  if(f.name!==undefined&&!fnNameShape(f.name))delete f.name;
  return f;
}
/* a ready-made function: the level's, not the player's (gifts.js) */
function isGift(r,id){ return !!routineOf(r,id).gift; }
// Arguments are resolved in the CALLER's scope, then the callee gets a fresh one
// with only its parameters bound. That local scope is the whole point: a function
// you can reuse without worrying which variable names it happens to use inside.
function fnEnter(r,f,b){
  // A function with no declared inputs is the old kind of routine and keeps
  // SHARING the caller's variables — that is what every program written before
  // functions existed expects, including saved solutions and the campaign's
  // starter 🔧 Swap. Declare an input and you opt into a private workspace.
  // A ready-made one keeps its own workings to itself, inputs or not (gifts.js).
  if(!(f.params&&f.params.length)&&!f.gift)return null;
  const scope={};
  f.params.forEach((p,i)=>{
    scope[p]=resolveVal(r,((b.args||[])[i])||{k:"num",n:0});
  });
  const saved=r.vars;
  r.vars=scope;
  return saved;
}
// A function hands back a LIST of values and the call names a LIST of variables
// to catch them — the block form of `x, y = f(a, b)`. Both sides accept the old
// single-value shape (`ret.val`, `call.out`), so every program written before
// this keeps running and simply has a list of one.
function retVals(b){return b.vals?b.vals:(b.val!==undefined?[b.val]:[]);}
function callOuts(b){return b.outs?b.outs:(b.out?[b.out]:[]);}
function fnExit(r,fr,vals){
  if(fr.saved)r.vars=fr.saved;   // only a scoped call swapped anything
  const outs=fr.outs||[];
  for(let i=0;i<outs.length;i++)
    r.vars[outs[i]]=(vals&&vals[i]!==undefined)?vals[i]:0;   // missing ones read as 0
}
/* A function is A, B, … until the player calls it something. The letter is
   what a 🔧 Call keeps, so a new name breaks nothing; the name is what every
   chip, tab and `def` says. */
const fnNameShape=n=>typeof n==="string"&&/^[A-Za-z_]\w{0,9}$/.test(n);
function fnName(r,id){ return routineOf(r,id).name||id; }
/* its name in Python, which has no function called A */
function fnPy(r,id){ return routineOf(r,id).name||"routine_"+String(id).toLowerCase(); }
/* may this function be called that? Not what Python keeps for itself, and not
   what another one here is called */
function fnNameOk(r,id,n){
  return fnNameShape(n)&&!PY_KEPT.has(n)&&!PY_BUILT.has(n)&&!ROUTINE_IDS.concat(r.site?planSlots(r):[]).some(o=>o!==id&&(fnName(r,o)===n||fnPy(r,o)===n));
}
function fnLabel(r,id){
  return fnName(r,id)+"("+routineOf(r,id).params.join(",")+")";
}
function promptName(cur){
  const nm=prompt("Variable name:",cur||"x");
  if(nm===null)return cur||"x";
  const cl=nm.trim().replace(/\W+/g,"_").slice(0,10);
  return cl||cur||"x";
}
