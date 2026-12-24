"use strict";
/* ---------------- what a robot keeps in its head ----------------
   Boxes, sums, lists and questions, and when each of them reaches a player.
   The world (interpreter.js) and a board (challenges.js) run the same program
   by the same rules, so what a memory block does is written here once and both
   of them call it.

   A box holds a number, a piece of text or a LIST. A list is a real one: two
   boxes can hold the same list, as in Python, and the first thing in it is
   number 0, as in Python. Lists hold numbers and text, never other lists. */

/* the steps that happen in the robot's head: nothing on the map or the board
   moves. A run goes through them fast (mgRunTick, tickRobot), or a sort spends
   its time remembering and none of it moving. */
const THINK={setVar:1,changeVar:1,calc:1,read:1,listNew:1,listAdd:1,listGet:1,listSet:1,listPop:1};
/* how many of them fit in one beat of a robot in the world, and in one step
   of a ▶ run on a board, where each is still seen */
const THINK_BEAT=8, THINK_STEP=4;
const LIST_MAX=100;
const SAY_MAX=40;
const NUM_MAX=1e12;
const isList=v=>Array.isArray(v);
/* a box as a number: a list is not one, and neither is a word */
function numVal(v){
  if(typeof v==="number")return isFinite(v)?v:0;
  return isList(v)?0:(Number(v)||0);
}
const numCap=n=>isFinite(n)?Math.max(-NUM_MAX,Math.min(NUM_MAX,n)):0;
/* a box the way Python prints it */
function valText(v){ return isList(v)?"["+v.map(valText).join(", ")+"]":String(v); }

/* ---- 🧮 the five sums ---- */
const CALC_OPS=["+","-","*","/","%"];
const CALC_LBL={"+":"+","-":"−","*":"×","/":"÷","%":"%"};
/* `/` is the whole part and `%` what is left over, the way Python's // and %
   are: they always fit together, below zero too. Nothing can be shared among
   none, so that is 0 and not a program that dies. */
function calcOf(a,op,b){
  a=numVal(a); b=numVal(b);
  const n=op==="+"?a+b:op==="-"?a-b:op==="*"?a*b:
    !b?0:op==="/"?Math.floor(a/b):op==="%"?a-b*Math.floor(a/b):0;
  return numCap(n);
}

/* ---- 📋 lists ---- */
const LIST_BLOCKS=["listNew","listAdd","listGet","listSet","listPop","eachLoop"];
function listIn(r,name){ const v=r.vars[name]; return isList(v)?v:null; }
/* where in a list: 0 is the first, -1 the last, and -1 back when it is not there */
function listAt(L,v){
  let i=Math.floor(numVal(v)); if(i<0)i+=L.length;
  return i>=0&&i<L.length?i:-1;
}
const listCell=v=>isList(v)?0:v;

/* One memory block, done. False for a block that is not one of these. */
function memAct(r,b){
  const V=r.vars;
  switch(b.t){
    case "setVar":V[b.name]=resolveVal(r,b.val);return true;
    case "changeVar":V[b.name]=numCap(numVal(V[b.name])+changeBy(r,b));return true;
    case "calc":V[b.name]=calcOf(resolveVal(r,b.a),b.op,resolveVal(r,b.b));return true;
    case "listNew":V[b.list]=[];return true;
    case "listAdd":{
      const L=listIn(r,b.list)||(V[b.list]=[]);
      if(L.length<LIST_MAX)L.push(listCell(resolveVal(r,b.val)));
      return true;}
    case "listGet":{
      const L=listIn(r,b.list), i=L?listAt(L,resolveVal(r,b.at)):-1;
      V[b.name]=i<0?0:L[i];return true;}
    case "listSet":{
      const L=listIn(r,b.list), i=L?listAt(L,resolveVal(r,b.at)):-1;
      if(i>=0)L[i]=listCell(resolveVal(r,b.val));
      return true;}
    case "listPop":{
      const L=listIn(r,b.list);
      V[b.name]=L&&L.length?(b.end==="first"?L.shift():L.pop()):0;return true;}
  }
  return false;
}

/* ---- loops both interpreters keep on their stack ----
   `lp` marks a frame that goes round, for 🛑 Stop Loop to find. */
function repTimes(r,b){ return b.src?Math.floor(numVal(r.vars[b.src])):Math.max(1,b.n|0); }
/* how far 🔢 Count goes: a number, or what a box holds */
function countTo(r,b){ return Math.floor(b.to&&typeof b.to==="object"?numVal(resolveVal(r,b.to)):(b.to|0)); }
/* 📋 For Each: the frame of its first round, or null when there is nothing */
function eachStart(r,b){
  const L=listIn(r,b.list);
  if(!L||!L.length||!b.body.length)return null;
  r.vars[b.name]=L[0];
  return {blocks:b.body,i:0,reps:1,lp:1,ev:b.name,each:L,at:0};
}
/* the next round, if there is one. The list is the live one, as Python's is */
function eachNext(r,fr){
  if(++fr.at>=fr.each.length)return false;
  fr.i=0; r.vars[fr.ev]=fr.each[fr.at];
  return true;
}
/* 🛑 out of the loop it stands in, never out of the function. With no loop
   round it, it does nothing and the program goes on. */
function loopBreak(frames){
  let j=frames.length-1;
  while(j>=0&&!frames[j].lp&&!frames[j].fn)j--;
  if(j>0&&frames[j].lp)frames.length=j;
  frames[frames.length-1].i++;
}
/* does block `b` of a program stand in a loop? A 🛑 that does not says so (editor.js) */
function inLoop(list,b,lp){
  for(const x of list){
    if(x===b)return !!lp;
    for(const k of ["body","els"])if(x[k]){
      const r=inLoop(x[k],b,lp||x.t!=="if");
      if(r!==undefined)return r;
    }
  }
}
/* how deep functions may call each other before it is one that never ends */
const DEEP_MAX=160;

/* ---- questions ----
   A question is a sensor's name, "!name" for the same one answered the other
   way round, {var,op,val} to compare, or two or three of those joined:
   {and:[…]} is yes when every one of them is, {or:[…]} when any is. One word
   joins them all: "a and b or c" is a sentence grown-ups get wrong. */
const COND_MAX=3;
const condJoin=c=>c&&typeof c==="object"?(isList(c.and)?"and":isList(c.or)?"or":null):null;
const condParts=c=>{const j=condJoin(c);return j?c[j]:[c];};
const condMake=(j,parts)=>parts.length>1?{[j||"and"]:parts}:parts[0];
/* every plain question inside one */
function condEach(c,fn){ condParts(c).forEach(p=>condJoin(p)?condEach(p,fn):fn(p)); }
/* ---- one question of the ones a block joins ----
   Every chip of a question carries which one it is (data-i); on a block with
   one question that is 0, and everything reads as it always did. */
function condAt(b,i){ return condJoin(b.cond)?condParts(b.cond)[i||0]:b.cond; }
function condPut(b,i,c){
  const j=condJoin(b.cond);
  if(j)b.cond[j][i||0]=c; else b.cond=c;
}
const isCmp=c=>!!c&&typeof c==="object"&&!condJoin(c);
function condCmp(r,c){
  const v=numVal(r.vars[c.var]), w=condRhs(r,c);
  switch(c.op){
    case ">":return v>w; case "<":return v<w; case ">=":return v>=w; case "<=":return v<=w;
    case "!=":return v!==w;
  }
  return v===w;      // no op / "=" — the shape every save before ≠ existed used
}

/* ---------------- what opens when ----------------
   A player meets these one at a time. A row of the palette opens with its own
   lock, or one block of it with a lock of its own (`locks` in CATS), and the
   sentence about a closed one says what opens it. On a board none of this is
   asked: a level hands out what it hands out. */
const LOCK_NEED={          // in the order a player gets to them
  loops:"Sell something at the market 🏪 to unlock 🔁 loops!",
  logic:"Run your program in a 🔁 loop to unlock ❓ If!",
  water:"Build the ⛺ Builders' Camp to unlock 🚿 Water!",
  team:"Finish 🔘 The Machine on the 🏝️ Island Path to unlock 🤝 teamwork blocks!",
  smart:"Finish 🚶 Errands on the 🏝️ Island Path to unlock 🧭 smart blocks!",
  read:"Build the 🏛️ Town Hall to unlock 📖 Read!",
  vars:"Go on along 🧠 Algorithms on the 🏝️ Island Path to unlock 📦 Set!",
  funcs:"Finish 🧠 Algorithms on the 🏝️ Island Path to unlock 🔧 functions!",
  calc:"Play 🧮 Numbers on the 🏝️ Island Path to unlock 🧮 Work Out!",
  andor:"Play 🧮 Numbers on the 🏝️ Island Path to join two questions!",
  brk:"Play 🧮 Numbers on the 🏝️ Island Path to unlock 🛑 Stop Loop!",
  lists:"Play 📋 Lists on the 🏝️ Island Path to unlock 📋 lists!"};
/* A save from before a lock had a name of its own: all of Memory opened at
   once, functions with it. What a player has had is never taken back. */
function unlocksFrom(u){
  const o={loops:false,logic:false,water:false,smart:false,team:false,read:false,vars:false,funcs:false,
    calc:false,andor:false,brk:false,lists:false};
  if(u&&typeof u==="object")for(const k in u)o[k]=!!u[k];
  if(o.vars&&!(u&&"funcs" in u))o.funcs=true;
  if(o.vars)o.read=true;
  return o;
}
/* the next thing to open, or undefined once a player has it all */
const lockNext=()=>Object.keys(LOCK_NEED).find(k=>!lockOpen(k));
const lockOpen=k=>!k||(typeof unlocks!=="undefined"&&!!unlocks[k]);
const typeLock=(c,t)=>(c.locks&&c.locks[t])||c.lock;
const catOf=t=>CATS.find(c=>c.types.indexOf(t)>=0);
/* may the world use this block now? */
function typeOpen(t){ const c=catOf(t); return !!c&&lockOpen(typeLock(c,t)); }
/* the blocks of a row that are open, in the row's order */
const catTypes=c=>c.types.filter(t=>lockOpen(typeLock(c,t)));
/* the sentence about the lock on a block */
function typeNeed(t){ const c=catOf(t); return c?LOCK_NEED[typeLock(c,t)]||"":""; }
/* a box can be asked about, walked to or repeated by as soon as one can be filled */
const boxesOpen=()=>lockOpen("read")||lockOpen("vars");

/* ---------------- what is not a block ----------------
   Joining questions (and ≥ ≤ with it) is a thing a level hands out like a
   block, in the same list, but it never stands in a program. */
const FEATS={andor:{cat:"logic",ic:"🔗",lbl:"And / Or",
  tip:"Lets the player join two questions with “and” or “or”, and use ≥ and ≤. Give it out when one question is not enough."}};
/* is it handed out here? A program that already has one may go on having it */
function featOn(f,b){
  if(b&&b.cond&&(condJoin(b.cond)||(b.cond.op===">="||b.cond.op==="<=")))return true;
  if(typeof mgState!=="undefined"&&mgState)return (mgState.proj.allowed||[]).indexOf(f)>=0;
  return lockOpen(f);
}
/* the comparisons a chip goes through */
const opsHere=b=>featOn("andor",b)?OPS:OPS.filter(o=>o!==">="&&o!=="<=");
