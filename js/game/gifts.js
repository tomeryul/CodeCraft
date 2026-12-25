"use strict";
/* =====================================================================
   🧰 Ready-made functions — a level that hands them out
   ---------------------------------------------------------------------
   The owner (2026-12-24): "I'd also like minigame questions where I am
   given a function or two, already built, and I only make the main with
   them. Say, a function that swaps numbers, and with it I do the sorting."

   A level names them (`gifts:["swap","back"]`), in the order of the slots
   A, B… of ROUTINE_IDS. From there each is an ordinary function record,
   {params, body, name}, with one thing more: `gift`, its key in the table
   below. It is made of the same blocks as everything else and is run by the
   same interpreter; there is no second way to do anything. What the mark
   changes is whose it is:

   - The palette has a block for each, by its name, where a level with
     functions of its own has one 🔧 Call. It makes that same Call block.
   - It is not in the budget (progSize) and is not kept with the player's
     program (packProg): the level brings it again every time, so a function
     mended here is mended for everybody.
   - Its tab beside 🧩 Main shows what is inside, to read and not to change.
   - What it remembers is its own (fnEnter), inputs or not: a "best" of its
     own must not turn up among the player's variables.
   - It runs as ONE step of the player's program. The robot does all of it,
     quickly (GIFT_PACE); the block that called it stays lit; the variables
     on the board's edge stand still; the time machine and the hints see one
     step; ⏭ Step goes over it, not into it. The player wrote the main, so
     the main is what is walked through.

   In Python they are functions somebody else wrote, so the listing opens the
   way such a program does, `from toolbox import swap`, and each is called by
   its name. What it can be called: letters, digits and _, ten at the most.
   ===================================================================== */
const GIFT_PACE=.2;        // a step inside one takes this much of the level's own step
const GIFT_CAP=900;        // steps inside one call: past it, it is lost and the run is over
const GIFTS=(()=>{
  const wh=(cond,body)=>({t:"whileLoop",cond,body}), not=c=>"!"+c, give=v=>({t:"ret",vals:[{k:"var",name:v}]});
  const at=(v,op,w)=>typeof w==="number"?cmpN(v,op,w):cmpV(v,op,w);
  const home=[tL,tL,wh(not("blocked"),[mv]),tL,tL];        // to the edge of the board, and round again
  /* along the row until the robot stands in column `to` */
  const along=(op,to)=>[rd("c","x"),wh(at("c",op,to),[mv,rd("c","x")])];
  /* walk the row, keep the number that wins, come back with it */
  const best=op=>[rd("best"),wh("brickHere",[rd("v"),iff(at("v",op,"best"),[setV("best","v")]),mv])].concat(home,[give("best")]);
  return {
    hop:{em:"🦘",lbl:"Hop Over",name:"hop",
      line:"Walks round the wall in front and stops right behind it.",
      body:[tL,mv,tR,mv,mv,tR,mv,tL]},
    tower:{em:"🗿",lbl:"Tower",name:"tower",
      line:"Builds a tower three blocks tall, comes down and takes one step on.",
      body:[tL,rep(2,[bdSeen,mv]),bdSeen,tR,tR,rep(2,[mv]),tL,mv]},
    wall:{em:"🧱",lbl:"Wall",name:"wall",
      line:"Builds a low wall two blocks long and steps off its end.",
      body:[rep(2,[bdSeen,mv])]},
    /* the free row above is where one of the two waits */
    swap:{em:"🔀",lbl:"Swap",name:"swap",
      line:"Trades the number under the robot with the next one. The robot ends where it began.",
      body:[mv,pk,tL,mv,dr,tL,mv,tL,mv,pk,tL,mv,dr,tL,mv,pk,tL,mv,tL,mv,dr,tL]},
    back:{em:"🏁",lbl:"Back to Start",name:"back",
      line:"Walks back to the start of the row and turns round, ready to go again.",
      body:home},
    biggest:{em:"📈",lbl:"Biggest",name:"biggest",outs:["big"],
      line:"Walks the row, comes back and hands you its biggest number.",
      body:best(">")},
    smallest:{em:"📉",lbl:"Smallest",name:"smallest",outs:["small"],
      line:"Walks the row, comes back and hands you its smallest number.",
      body:best("<")},
    deliver:{em:"🚚",lbl:"Deliver",name:"deliver",params:["n"],
      line:"Carries the block under the robot to place n on the top row, and comes back.",
      body:[rd("s","x"),pk,tL,mv,tR,
        iff(at("n","<","s"),[tL,tL])].concat(along("!=","n"),[dr,tL,tL],along("!=","s"),
        [iff(at("n","<","s"),[tR],[tL]),mv,tL])},
    /* the two ends trade places, then the two inside them, to the middle */
    flip:{em:"↔️",lbl:"Flip",name:"flip",params:["n"],
      line:"Turns the first n blocks around: 3 1 2 becomes 2 1 3.",
      body:[setN("i",1),wh(at("i","<","n"),
        [mv,pk,tL,mv,dr,tR].concat(along("<","n"),[tR,mv,pk,tR],along(">","i"),
        [dr,tR,mv,pk,tR],along("<","n"),[tR,mv,dr,tR],along(">","i"),
        [tL,tL,addN("i",1),addN("n",-1)]))].concat(home)},
    where:{em:"🔍",lbl:"Find the Biggest",name:"where",params:["n"],outs:["p"],
      line:"Looks at the first n blocks and tells you the place of the biggest.",
      body:[setN("best",0),{t:"repeat",n:3,src:"n",body:[mv,rd("v"),iff(at("v",">","best"),[setV("best","v"),rd("at","x")])]}]
        .concat(home,[give("at")])},
  };
})();

/* ---------------- the level's, on its robot ---------------- */
/* (and at a building site, a building of the player's that is one block: plans.js) */
const giftOf=f=>(f&&f.gift&&(GIFTS[f.gift]||planGift(f)))||null;
function giftOn(){ return typeof mgState!=="undefined"&&!!mgState&&!!(mgState.proj.gifts||[]).length; }
/* the slots that hold one, in order */
function giftIds(r){ return ROUTINE_IDS.concat(r.site?PLAN_SLOTS:[]).filter(id=>r.routines&&r.routines[id]&&isGift(r,id)); }
function giftsPut(r,proj){
  (proj.gifts||[]).forEach((k,i)=>{
    const G=GIFTS[k], id=ROUTINE_IDS[i]; if(!G||!id)return;
    r.routines[id]={params:(G.params||[]).slice(),body:JSON.parse(JSON.stringify(G.body)),name:G.name,gift:k};
    reUid(r.routines[id].body);
  });
}
/* the block that calls slot `id`: an input starts at 1, what comes back goes
   into the variable the function names for it */
function giftCall(id){
  const b=newBlock("call"), G=giftOf(routineOf(R(),id)); b.fn=id;
  if(G){ b.args=(G.params||[]).map(()=>({k:"num",n:1})); b.outs=(G.outs||[]).slice(); }
  return b;
}

/* ---------------- on screen ---------------- */
/* its picture and its name, each its own element: Hebrew matches whole text
   nodes, and a name like "Wall" is looked up only in here (SCOPED, i18n.js) */
function giftName(G){ return '<span class="gf-e">'+G.em+'</span><span class="gf-n'+(G.plan?' jb" translate="no':"")+'">'+G.lbl+'</span>'; }
function giftPalette(r){
  return giftIds(r).map(id=>'<button class="pblk c-funcs gf" data-t="call" data-fn="'+id+'">'+giftName(giftOf(routineOf(r,id)))+'</button>').join("");
}
/* writing goes on in the main: a tap on a block while one is being read */
function giftPeekOff(){
  if(edTarget==="main"||!isGift(R(),edTarget))return;
  edTarget="main"; selBlock=null; elseSel=null; selHole=null;
}
/* a look into one: what it does, in a line, and the blocks that do it. The
   editor's own rows with nothing on them to press */
function giftRead(f,root){
  const G=giftOf(f), d=document.createElement("div"); d.className="gf-note";
  d.innerHTML='<span class="gf-k">Ready-made</span><span class="gf-l">'+G.line+'</span>';
  const l=document.createElement("div"); l.className="gf-read";
  renderList(f.body,l);
  l.querySelectorAll("button").forEach(b=>{ b.disabled=true; });
  root.appendChild(d); root.appendChild(l);
}

/* ---------------- running one ----------------
   st.gift is the call that is running: its block, the board as it was, how
   many steps it has taken and the pace to go back to. mgTick (challenges.js)
   asks for it by these names. */
/* the block that is lit: inside one it is the block that called it */
function giftLit(st,b){ mgRobot.curUid=(st.gift?st.gift.b:b).uid; }
function giftIn(st,b){
  const rb=st.robot;
  st.gift={b,n:0,ms:st.tickMs,was:{x:rb.x,y:rb.y,z:rb.z||0,held:rb.held,items:rb.items?rb.items.size:0,trees:rb.trees?rb.trees.size:0}};
  if(st.sim)return;
  mgSound(st,b,null);                     // its own note, once
  giftPace(st,Math.max(16,Math.round((st.tickMs||340)*GIFT_PACE)));
}
/* it is done: one step of the player's program, recorded as one */
function giftOut(st){
  const g=st.gift; st.gift=null; mgRobot.curUid=g.b.uid;
  if(!st.sim)giftPace(st,g.ms);
  mgRec(st,g.b,g.was);
  if(st.sim)return;
  mgDraw(); mgVarsUI();
}
function giftPace(st,ms){
  st.tickMs=ms;
  /* the main may be on the quicker clock of a program that remembers (mgRunTick) */
  if(st.timer){ clearInterval(st.timer); st.timer=setInterval(mgRunTick,(ms||340)/(st.gift?1:st.quick||1)); }
}
/* A hop is eight steps and a flip of four is sixty: the longer one goes on, the
   more of its steps go into a beat, so that waiting for it is never the level */
function giftHurry(st){
  for(let k=Math.min(6,Math.floor(st.gift.n/14));k>0&&st.gift&&st.running;k--)mgTick();
}
/* what it does to its own variables takes no time at all */
function giftThink(b){
  if(b.t!=="read")return memAct(mgRobot,b);            // boxes, sums and lists (memory.js)
  mgRobot.vars[b.name]=mgReadSrc(mgState,b.src,b.opt);
  return true;
}
/* what the robot says after a miss, where this level is about them: [what
   happened, what to do] for acadWhy (academy.js), or null */
function giftWhy(st){
  const ids=giftIds(mgRobot), all=acadProg().map(x=>x.b);
  if(!ids.length)return null;
  const used=ids.filter(id=>all.some(b=>b.t==="call"&&(b.fn||"A")===id));
  if(!used.length)return ids.length>1?["I never used the ready-made functions!","They do the hard part for you."]
    :["I never used the ready-made function!","It does the hard part for you."];
  if(used.length<ids.length)return ["I used only one of the two functions!","This level needs them both."];
  /* numbers that have a place: the first two still the wrong way round, else
     the first that is not where it belongs. Never of the secret row */
  const c=st.cases&&st.cases[st.failAt], no=st.robot.brickNo||{};
  const want=(st.proj.cells||[]).filter(k=>k.length>2&&k[2]!=null);
  if(!want.length||(c&&c.hidden))return null;
  for(const [x,y] of want){
    const a=no[x+"_"+y], b=no[(x+1)+"_"+y];
    if((st.proj.sees||[]).length&&a!=null&&b!=null&&a>b)return [a+" still stands before "+b+".",ACAD_AGAIN];
  }
  const off=want.find(k=>no[k[0]+"_"+k[1]]!==k[2]);
  return off?[off[2]+" is not home yet.",ACAD_AGAIN]:null;
}
/* ⏭ Step goes over one: the tap that starts it plays it to its end. Another tap
   before that, or a hand on the time machine, and the rest of it has happened. */
function giftStep(st){
  if(!st.gift||!st.running)return;
  clearInterval(st.giftT);
  st.giftT=setInterval(()=>{
    if(mgState===st&&st.running&&st.gift){ mgTick(); if(st.gift)giftHurry(st); }
    if(mgState===st&&st.running&&st.gift)return;
    clearInterval(st.giftT); st.giftT=null;
    if(mgState===st){ updateChips(); updateFab(); }
  },st.tickMs||68);
}
function giftFlush(st){
  if(st.giftT){ clearInterval(st.giftT); st.giftT=null; }
  for(let i=0;st.gift&&st.running&&i<=GIFT_CAP+2;i++)mgTick();
}
