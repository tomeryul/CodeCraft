"use strict";
/* ---------------- editor UI ---------------- */
let selBlock=null, elseSel=null;
/* the container that is taking the blocks: a new 🔁 Repeat or ❓ If in a level
   (addBlock). It has no bar of actions, which is for a block the child
   picked; at the end of its blocks is the slot, saying the next one goes
   there, with ✓ Done on it (edSlot) */
let selAuto=null;
/* the place a deleted block left, in a level: {own,w,i} — the block it was in
   (null: the program), which of its lists, and where. The next block goes
   there, so a wrong ↩️ is put right by 🗑 and one tap; it used to go to the
   end of the program, and the child had to find out how to carry it back.
   And the one after that goes after it: the place moves on, like a caret. */
let selHole=null;
/* the next block goes at i in o's list w (o null: the program). At the end of
   a loop that is the loop taking blocks; at the end of the program it is
   where blocks go anyway. */
function holeSet(o,w,i){
  selHole=null;
  if(i<(o?o[w]:curList()).length)selHole={own:o?o.uid:null,w:o?w:null,i};
  else if(o&&w==="els")elseSel=o;
  else if(o){selBlock=o;selAuto=o.uid;}
}
/* the block a block sits in, and in which of its lists; null at the top */
function ownerOf(list,blk,own,w){
  for(const b of list){
    if(b===blk)return own?{b:own,w}:null;
    for(const k of ["body","els"])if(b[k]){const f=ownerOf(b[k],blk,b,k);if(f!==undefined)return f;}
  }
  return undefined;
}
function edLevel(){return typeof mgState!=="undefined"&&!!mgState;}
/* ✓ Done, or a tap on the container itself: the next block goes after it. In
   the loop it sits in, if it sits in one: "repeat: if: chop, done; move" is
   how the program reads, and the Move used to land after the 🔁 instead. */
function selDone(){
  const o=selBlock?ownerOf(curList(),selBlock):elseSel?ownerOf(curList(),elseSel):null;
  selBlock=null;elseSel=null;selAuto=null;
  if(o&&edLevel()){ if(o.w==="els")elseSel=o.b; else{selBlock=o.b;selAuto=o.b.uid;} }
  renderProgram();
}
function findList(list,blk){
  for(let i=0;i<list.length;i++){
    if(list[i]===blk)return {list,i};
    if(list[i].body){const f=findList(list[i].body,blk);if(f)return f;}
    if(list[i].els){const f=findList(list[i].els,blk);if(f)return f;}
  }
  return null;
}
function byUid(list,uid){
  for(const b of list){
    if(b.uid===uid)return b;
    if(b.body){const f=byUid(b.body,uid);if(f)return f;}
    if(b.els){const f=byUid(b.els,uid);if(f)return f;}
  }
  return null;
}
function isDescendant(parent,node){
  if(!parent||parent===node)return false;
  const scan=l=>l&&l.some(b=>b===node||scan(b.body)||scan(b.els));
  return scan(parent.body)||scan(parent.els);
}
/* ---------------- routines ----------------
   A robot has a main program plus named routines the program can 🔧 Call. The
   editor shows ONE list at a time; `edTarget` says which, and curList() is what
   every edit operation works on. Execution, persistence and the block budget
   still deal with the whole set. */
const ROUTINE_IDS=["A","B","C","D","E","F"];
let edTarget="main";
function robotRoutines(r){
  if(!r.routines)r.routines={};
  for(const id of ROUTINE_IDS)routineOf(r,id);   // normalises old array-shaped saves
  return r.routines;
}
function curList(){
  const r=R();
  return edTarget==="main"?r.program:routineOf(r,edTarget).body;
}
// total blocks the player has written: a routine body counts ONCE however many
// times it's called, so factoring repeated work into a routine is rewarded by
// the budget instead of punished by it.
function progSize(r){
  let n=countBlocks(r.program);
  for(const id of ROUTINE_IDS)if(!isGift(r,id))n+=countBlocks(routineOf(r,id).body);   // a ready-made one is nobody's work (gifts.js)
  return n;
}
// stored form: a plain array while no routines are used (so every existing save
// and every stored solution keeps loading), an object once they are.
function packProg(r){
  const R2=robotRoutines(r);
  const used=ROUTINE_IDS.some(id=>!isGift(r,id)&&routineOf(r,id).body.length);   // the level brings its own again (gifts.js)
  return used?{main:r.program,routines:JSON.parse(JSON.stringify(R2))}:r.program;
}
function unpackProg(stored){
  if(Array.isArray(stored)||!stored)return {program:stored?JSON.parse(JSON.stringify(stored)):[],routines:null};
  return {program:JSON.parse(JSON.stringify(stored.main||[])),
          routines:JSON.parse(JSON.stringify(stored.routines||{}))};
}
function applyProg(r,stored){
  const u=unpackProg(stored);
  r.program=u.program; reUid(r.program);
  const had=r.routines||{};
  r.routines={};
  for(const id of ROUTINE_IDS){
    if(had[id]&&had[id].gift){r.routines[id]=had[id];continue;}     // the level's, whatever program goes in (gifts.js)
    r.routines[id]=(u.routines&&u.routines[id])||{params:[],body:[]};
    reUid(routineOf(r,id).body);          // routineOf upgrades an old bare array
  }
  if(r.site)planKeepSlots(r,u.routines);  // and the buildings that are blocks (plans.js)
}
/* move a block to a new spot in the program tree (drag & drop core; also unit-tested) */
function moveBlock(dragUid,mode,anchorUid,which){
  const prog=curList();
  const dragBlk=byUid(prog,dragUid);
  if(!dragBlk)return false;
  let anchor=null;
  if(mode!=="root-end"){
    anchor=byUid(prog,anchorUid);
    if(!anchor||anchor===dragBlk||isDescendant(dragBlk,anchor))return false;
  }
  pushUndo();
  const f=findList(prog,dragBlk);f.list.splice(f.i,1);
  if(mode==="root-end")prog.push(dragBlk);
  else if(mode==="into"){
    const tgt=which==="els"?(anchor.els=anchor.els||[]):(anchor.body=anchor.body||[]);
    tgt.push(dragBlk);
  }else{
    const g=findList(prog,anchor);
    if(!g)prog.push(dragBlk);
    else g.list.splice(mode==="before"?g.i:g.i+1,0,dragBlk);
  }
  /* in the world the block stays picked; on a board its bar would float over
     the rows it was just put between, so there it lands and is let go */
  selBlock=edLevel()?null:dragBlk;elseSel=null;selHole=null;
  lastAdded=dragUid;
  programChanged();
  return true;
}
// snapshot the WHOLE set — main plus every routine — or an undo taken after a
// routine edit would silently throw that edit away
function progSnapshot(r){return JSON.stringify({main:r.program,routines:robotRoutines(r)});}
function pushUndo(r=R()){
  if(!r.hist)r.hist=[];
  r.hist.push(progSnapshot(r));
  if(r.hist.length>50)r.hist.shift();
  r.redoS=[];
}
function restoreProgram(r,json,toStack){
  toStack.push(progSnapshot(r));
  const s=JSON.parse(json);
  r.program=s.main||[];reUid(r.program);
  r.routines={};
  for(const id of ROUTINE_IDS){
    r.routines[id]=(s.routines&&s.routines[id])||{params:[],body:[]};
    reUid(routineOf(r,id).body);
  }
  if(r.site)planKeepSlots(r,s.routines);
  selBlock=null;elseSel=null;selHole=null;programChanged();
}
function doUndo(){const r=R();if(r.hist&&r.hist.length)restoreProgram(r,r.hist.pop(),(r.redoS=r.redoS||[]));}
function doRedo(){const r=R();if(r.redoS&&r.redoS.length)restoreProgram(r,r.redoS.pop(),(r.hist=r.hist||[]));}
function updateUndoBtns(){
  const r=R();
  $("undoBtn").style.opacity=(r.hist&&r.hist.length)?"1":".35";
  $("redoBtn").style.opacity=(r.redoS&&r.redoS.length)?"1":".35";
}
$("undoBtn").addEventListener("click",()=>{if((R().hist||[]).length)sfx("undo");doUndo();});
/* in a level a tap on the program's empty space lets go of the selection,
   so a loop that took the last blocks lets the next one land after it */
$("programWrap").addEventListener("click",e=>{
  if(!edLevel()||(!selBlock&&!elseSel&&!selHole))return;
  if(e.target.closest(".blk,button,input,select,.wgap,.slot"))return;
  selBlock=null;elseSel=null;selHole=null;renderProgram();
});
$("redoBtn").addEventListener("click",()=>{if((R().redoS||[]).length)sfx("undo");doRedo();});
function programChanged(){
  const r=R();
  if(mgState){
    if(mgState.running)mgStop();
    mgUpdateCount();
    renderProgram();renderPy();updateUndoBtns();
    if(typeof acadFresh==="function")acadFresh();   // what the robot said about the last run may not be so any more
    return;
  }
  /* at a building site what the last run left goes, and nothing has to be said */
  if(r.site)planEdited(r);
  else if(r.running){stopRobot(r);toast("⏹ "+r.name+" stopped — program changed");}
  renderProgram();renderPy();saveSoon();updateUndoBtns();
}
let lastAdded=null, lastTapDel={uid:0,t:0};
/* `fn`: which function a 🔧 Call calls, when the palette has a block for each (gifts.js) */
function addBlock(t,fn){
  giftPeekOff();                      // a ready-made function is read, never written in
  pushUndo();
  const b=fn?giftCall(fn):newBlock(t), r=R();
  lastAdded=b.uid;
  /* in the world a ＋ between two blocks says exactly where (world-editor.js);
     without one — a level, or a test calling this directly — it goes where
     it always went: inside the selected container, else after the selection */
  const seam=(typeof wedTakeIns==="function")?wedTakeIns():null, hole=seam?null:holeAt(), at=seam||hole;
  if(at){at.list.splice(at.i,0,b);if(hole)holeSet(hole.o,hole.w,hole.i+1);}
  else if(elseSel){elseSel.els.push(b);}
  else if(selBlock&&selBlock.body){selBlock.body.push(b);}
  else if(selBlock){
    const f=findList(curList(),selBlock);if(f)f.list.splice(f.i+1,0,b);else curList().push(b);
    selBlock=b;               // and the one after that goes after this one: two taps used to come out the wrong way round
  }
  else curList().push(b);
  /* in a level a new 🔁 Repeat or ❓ If takes the blocks that come after it:
     it is selected as it lands, so the next tap goes inside, the way a child
     reads "repeat: move, chop". It used to be left unselected, the next block
     landed after the loop, and the child had to tap the loop first — onto
     its middle, where the − sits. A tap on the loop again, or on the empty
     program, lets go (and the world has its ＋ seams instead) */
  if(b.body&&edLevel()){selBlock=b;elseSel=null;selAuto=b.uid;selHole=null;}
  programChanged();
  CC_SOUND.blockSound(b);             // its click, and the note it will have when it runs
  if(typeof wedAdded==="function")wedAdded(b);
}
/* where the hole is now, as a list and a place in it — or null when there is
   none, or its block has gone. Asking uses it up. */
function holeAt(){
  const h=selHole; selHole=null;
  if(!h||!edLevel())return null;
  const o=h.own!=null?byUid(curList(),h.own):null;
  if(h.own!=null&&!o)return null;
  const list=o?o[h.w]:curList();
  return list?{o,w:h.w,list,i:Math.min(h.i,list.length)}:null;
}
/* 🗑, and the double tap: the block goes and its place is kept, unless it was
   the last of the program, where the next block goes anyway */
function deleteBlock(b){
  const f=findList(curList(),b); if(!f)return;
  const o=ownerOf(curList(),b);
  pushUndo();
  f.list.splice(f.i,1);
  selBlock=null;elseSel=null;selHole=null;
  if(edLevel())holeSet(o&&o.b,o&&o.w,f.i);
  programChanged();
  if(typeof lvFollow==="function")lvFollow();
}
/* ▶ and ⏭: a block picked by hand is let go, or its bar lies over the loop's
   own + when the child comes back to change the number. A loop that is still
   taking blocks goes on taking them, and a hole stays a hole: both are said
   on the slot. */
function edRun(){
  if(!selBlock||selAuto===selBlock.uid)return;
  selBlock=null; renderProgram();
}
/* The slot: where the next block goes, said where it goes. A dashed row the
   height of a block at the end of the container that is taking blocks, or in
   the place a deleted one left; its ✓ closes it. The way out of a loop was
   "Tap Repeat again when it has all its blocks", a line that floated over
   the loop's own − 3 +. */
function edSlot(){
  const s=document.createElement("div"); s.className="slot";
  s.innerHTML='<span class="slot-t"><span class="ic" aria-hidden="true">👇</span><span>new blocks go in here</span></span>'+
    '<button type="button" class="slot-ok"><span aria-hidden="true">✓</span><span>Done</span></button>';
  s.querySelector(".slot-ok").addEventListener("click",e=>{
    e.stopPropagation(); sfx("tap");
    if(selHole){selHole=null;renderProgram();}else selDone();
  });
  return s;
}
// tabs for the main program and each routine, with a dot on whichever is running
function renderRoutineTabs(){
  const el=$("routineTabs"); if(!el)return;
  const r=R(), R2=robotRoutines(r);
  /* Functions are shown when they are in reach: a level that hands out the
     🔧 Call block, a world that has unlocked them, or a robot that already
     has one written. Lesson 1 hands out ⬆️ Move and nothing else, and it
     used to open on "Main · A() · B() · 📚" — three things to wonder about
     before the one block it teaches. Only the row goes: its Main tab with
     nothing beside it says nothing the block count does not. */
  const fnOn=(typeof mgState!=="undefined"&&mgState
      ? (mgState.proj.allowed||CHALLENGE_BLOCKS).indexOf("call")>=0
      : lockOpen("funcs"))
    || ROUTINE_IDS.some(id=>countBlocks(routineOf(r,id).body)>0) || !!r.site&&giftIds(r).length>0;
  el.hidden=!fnOn;
  $("editor").classList.toggle("has-fns",fnOn);   // for the stylesheets: a :has() that reads this costs every step of a run
  if(!fnOn){ if(edTarget!=="main"){edTarget="main";selBlock=null;elseSel=null;} el.innerHTML=""; return; }
  const inCur=uid=>uid!=null&&!!byUid(curList(),uid);
  const ids=fnShown(r), next=ROUTINE_IDS.find(id=>ids.indexOf(id)<0);
  const tab=(id,label,list)=>{
    const running=(r.running||r.peek)&&r.curUid!=null&&byUid(list,r.curUid);
    return '<button class="rtab'+(edTarget===id?" on":"")+'" data-rt="'+id+'">'+
      label+' <span class="rn">'+countBlocks(list)+'</span>'+(running?' ●':'')+'</button>';
  };
  /* a level with ready-made functions: the main, and a look into each of them
     (gifts.js). Nothing to count there, no inputs to choose, nothing to save */
  const ready=giftIds(r);
  if(r.site)planTabs(el,r,tab);                    // its own functions and what it built, side by side (plans-ui.js)
  else if(ready.length)el.innerHTML=tab("main","🧩 Main",r.program)+ready.map(id=>'<button class="rtab gf'+(edTarget===id?" on":"")+
    '" data-rt="'+id+'">'+giftName(giftOf(routineOf(r,id)))+'</button>').join("");
  else el.innerHTML=tab("main","🧩 Main",r.program)+
    ids.map(id=>tab(id,"🔧 "+esc(fnLabel(r,id)),routineOf(r,id).body)).join("")+
    (edTarget!=="main"?'<button class="rtab rp" data-func="1" aria-label="Its name and what it takes in">✏️</button>':"")+
    (next?'<button class="rtab rnew" data-new="'+next+'" aria-label="New function">＋</button>':"")+
    '<button class="rtab rlib" data-lib="1" title="My saved functions">📚</button>';
  const go=id=>{
    edTarget=id; selBlock=null; elseSel=null; selHole=null;
    sfx("tap"); renderProgram(); renderPy(); updateSelUI();
    if(typeof lvAway==="function")lvAway();       // another list: does it fit over the blocks (academy.js)
  };
  el.querySelectorAll(".rtab[data-rt]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.rt)));
  const pb=el.querySelector("[data-func]");
  if(pb)pb.addEventListener("click",()=>wedPickOpen("func",null,false));     // values.js
  const nb=el.querySelector("[data-new]");
  if(nb)nb.addEventListener("click",()=>go(nb.dataset.new));
  const lb=el.querySelector("[data-lib]");
  if(lb)lb.addEventListener("click",()=>openFuncLib());
}
/* The functions a player has to choose from: the first, whatever is written,
   named or called, the one that is open, and one more after the last of those
   on a board, where a level's words may speak of A and B. Six empty tabs would
   be five questions. */
function fnShown(r){
  const called=new Set(), scan=l=>{for(const b of l||[]){if(b.t==="call")called.add(b.fn||"A");scan(b.body);scan(b.els);}};
  scan(r.program); for(const id of ROUTINE_IDS)scan(routineOf(r,id).body);
  let last=typeof mgState!=="undefined"&&mgState?1:0;
  ROUTINE_IDS.forEach((id,i)=>{const f=routineOf(r,id);
    if(f.body.length||f.params.length||f.name||called.has(id)||edTarget===id)last=Math.max(last,i);});
  return ROUTINE_IDS.slice(0,last+1);
}
/* What to write, when nothing is written yet. In the world that is a
   recipe from the blocks the world uses; in a challenge those blocks are
   not in the palette at all — it offered Walk To and Chop on a Tower level
   whose whole palette is Move, Turn, Build and Climb — so a challenge is
   told what it actually has: its budget, and that the budget is the
   puzzle. Two text nodes, not one glued sentence: js/game/i18n.js looks a
   text node up whole. */
function emptyMain(r){
  const d=document.createElement("div");d.className="empty";
  const line=t=>{const p=document.createElement("div");p.textContent=t;d.appendChild(p);};
  if(typeof mgState!=="undefined"&&mgState&&mgState.proj){
    /* one line a child acts on; the budget and the 🔁 that stretches it are
       said only on a level that hands out 🔁 Repeat — lesson 1 has Move and
       nothing else, and used to be told about Repeat before anything */
    line("👇 Tap a block below to add it.");
    const n=mgState.proj.maxBlocks|0, allow=mgState.proj.allowed||CHALLENGE_BLOCKS;
    if(n&&allow.indexOf("repeat")>=0)
      line(n+" blocks is the whole budget — a 🔁 Repeat is how a short program does a long job.");
    line("Tap ＋ Add a block to start.");      // while the blocks have stepped aside (academy.js lvAway)
  }else{
    /* the world's palette is behind the ＋ under this (world-editor.js) */
    if(edSite()){ line(planT("fresh")); d.firstChild.className="jb"; d.firstChild.setAttribute("translate","no"); return d.outerHTML; }
    line("Tap ＋ Add a block to start.");
    /* the recipe as the blocks themselves, small, in their own colours —
       it read as a line of text with arrows in it. Each word is a text node
       of its own, so the Hebrew layer finds it */
    const tr=document.createElement("div");tr.className="wtry";
    const lb=document.createElement("span");lb.className="wtry-l";lb.textContent="Try:";tr.appendChild(lb);
    [["goNear","🌳"],["chop"],["goNear","🏪"],["drop"]].forEach(([t,em],i)=>{
      const D=DEFS[t]; if(!D)return;
      if(i){const a=document.createElement("i");a.className="wtry-a";a.setAttribute("aria-hidden","true");tr.appendChild(a);}
      const c=document.createElement("span");c.className="wtry-b c-"+D.cat;
      c.innerHTML='<span class="ic">'+D.ic+'</span><span class="wl">'+D.lbl+'</span>'+(em?'<span class="wt">'+em+'</span>':'');
      tr.appendChild(c);
    });
    d.appendChild(tr);
    /* a robot that joined a team: do what another one does (firststeps.js) */
    const same=typeof fsSameBtn==="function"?fsSameBtn():null; if(same)d.appendChild(same);
  }
  return d.outerHTML;
}
function renderProgram(){
  const r=R(), root=$("programEl");
  renderRoutineTabs();
  root.innerHTML="";
  const gift=edTarget!=="main"&&isGift(r,edTarget)&&routineOf(r,edTarget);
  if(gift)(giftOf(gift).plan?planRead(edTarget,gift,root):giftRead(gift,root));
  else if(!curList().length){
    root.innerHTML=edTarget==="main"?emptyMain(r)
      : '<div class="empty">This function is empty.<br>Put the steps you repeat in here, then 🔧 Call it from your main program.</div>';
    if(typeof wedGap==="function"&&wedOn())root.appendChild(wedGap(null,null,0,true));
  }else renderList(curList(),root);
  updateSelUI();
  if(window.hintMarkSync)hintMarkSync();   // 💡 "show me" marks the block a hint is about
  if(typeof fsSync==="function")fsSync();           // 👣 the step over the program, and its pulse onto the new ＋
  if(typeof rulesSync==="function")rulesSync();     // 📜 the same program as rules (rules.js)
}
/* what VoiceOver says for a chip that is only a sign */
const CHIP_SAYS={"−":"One less","＋":"One more","📦":"From a variable","🔢":"A plain number","🔤":"Plain words","🗺️":"A place on the map"};
/* `owner`/`which` name the list being drawn — the block it belongs to and
   which of its lists — so a ＋ between two of its blocks knows where it is */
/* `rng` draws only blocks from..to-1 of the list (📜 an "Always" rule is a
   run of one list, rules.js); its last ＋ is a seam, never "Add a block" */
function renderList(list,parent,owner,which,rng){
  const gaps=typeof wedGap==="function"&&wedOn();
  const b0=rng?rng.from:0, b1=rng?rng.to:list.length;
  const hole=selHole&&edLevel()&&selHole.own===(owner==null?null:owner)&&(owner==null||selHole.w===which)?Math.min(selHole.i,list.length):-1;
  for(let bi=b0;bi<b1;bi++){
    const b=list[bi];
    if(bi===hole)parent.appendChild(edSlot());
    if(gaps)parent.appendChild(wedGap(owner,which,bi,false));
    const d=DEFS[b.t];
    const row=document.createElement("div");
    row.className="blk c-"+d.cat+(b.t==="countLoop"?" ct":"")+(b===selBlock?" sel":"")+(b.uid===lastAdded?" new":"");
    if(b.uid===lastAdded)setTimeout(()=>{lastAdded=null;},50);
    row.dataset.uid=b.uid;
    /* a ready-made function's block is that function by name, never "Call A" (gifts.js) */
    const G=b.t==="call"?giftOf(routineOf(R(),b.fn||"A")):null;
    let inner='<span class="ic">'+(G?G.em:d.ic)+'</span><span class="lbl'+(G?" gf-n":"")+(G&&G.plan?' jb" translate="no':"")+'">'+(G?G.lbl:d.row||d.lbl)+'</span>'+(G&&G.pic?'<span class="pl-end">'+G.pic+'</span>':"")+memChips(b);
    if(b.t==="brk"&&!inLoop(curList(),b))inner+='<span class="pw lost">needs a loop</span>';
    const valCtl=v=>{
      let s='<button class="pbtn" data-p="vkind">'+(v.k==="num"?"🔢":v.k==="str"?"🔤":"📦")+'</button>';
      if(v.k==="num")s+='<button class="pbtn" data-p="vdec">−</button><span class="num">'+v.n+'</span><button class="pbtn" data-p="vinc">＋</button>';
      else if(v.k==="str")s+='<button class="pbtn" data-p="vtxt">"'+esc(String(v.s).slice(0,10))+'"</button>';
      else s+='<button class="pbtn" data-p="vvar">📦 '+esc(v.name)+'</button>';
      return s;
    };
    if(b.t==="wait"||b.t==="changeVar"){
      if(b.t==="changeVar")inner+='<button class="pbtn" data-p="vname">'+esc(b.name)+'</button><span>by</span>';
      // ➕ Change by a VALUE, so `s = s + v` works — not just `s = s + 1`
      const byVar=b.t==="changeVar"&&b.n&&typeof b.n==="object"&&b.n.k==="var";
      if(byVar)inner+='<button class="pbtn" data-p="nname">📦 '+esc(b.n.name)+'</button>';
      else inner+='<button class="pbtn" data-p="dec">−</button><span class="num">'+numOf(b.n)+'</span><button class="pbtn" data-p="inc">＋</button>';
      if(b.t==="changeVar")inner+='<button class="pbtn" data-p="nkind">'+(byVar?"🔢":"📦")+'</button>';
    }
    if(b.t==="repeat"){
      if(b.src)inner+='<button class="pbtn" data-p="rname">📦 '+esc(b.src)+'</button><button class="pbtn" data-p="rmode">🔢</button>';
      else{
        inner+='<button class="pbtn" data-p="dec">−</button><span class="num">'+b.n+'</span><button class="pbtn" data-p="inc">＋</button>';
        /* "as many times as a variable says": in a level only where it hands
           one out — in lesson 5 it was a brown box nobody could explain */
        if(mgState?(typeof wedLvVars!=="function"||wedLvVars(b)):boxesOpen())inner+='<button class="pbtn" data-p="rmode">📦</button>';
      }
    }
    if(b.t==="countLoop")inner+='<button class="pbtn" data-p="vname">'+esc(b.name)+'</button><span>1→</span>'+
      (b.to&&typeof b.to==="object"
        ? '<button class="pbtn" data-p="toname">📦 '+esc(b.to.name)+'</button><button class="pbtn" data-p="tokind">🔢</button>'
        : '<button class="pbtn" data-p="tdec">−</button><span class="num">'+b.to+'</span><button class="pbtn" data-p="tinc">＋</button><button class="pbtn" data-p="tokind">📦</button>');
    if(b.t==="setVar")inner+='<button class="pbtn" data-p="vname">'+esc(b.name)+'</button><span>=</span>'+valCtl(b.val);
    if(b.t==="say")inner+=valCtl(b.val);
    if(b.t==="tryCode")inner+=valCtl(b.val);
    if(b.t==="read")inner+='<button class="pbtn" data-p="vname">'+esc(b.name)+'</button><span>=</span>'+readChips(b);
    if(b.t==="if"||b.t==="whileLoop"){
      if(condJoin(b.cond))inner+=condChips(b);
      else if(typeof b.cond==="object"){
        // the right side is a VALUE: a number (−/+) or another variable, so `x > y` works
        const rv=b.cond.val, isVar=!!(rv&&typeof rv==="object"&&rv.k==="var");
        let q='<button class="pbtn" data-p="cvar">📦 '+esc(b.cond.var)+'</button><button class="pbtn" data-p="cop">'+opLbl(b.cond.op)+'</button>';
        if(isVar)q+='<button class="pbtn" data-p="crname">📦 '+esc(rv.name)+'</button>';
        else q+='<button class="pbtn" data-p="cvdec">−</button><span class="num">'+condNum(b.cond)+'</span><button class="pbtn" data-p="cvinc">＋</button>';
        inner+=mathBox(q+'<button class="pbtn" data-p="cvkind">'+(isVar?"🔢":"📦")+'</button>');
      }
      else inner+='<button class="pbtn neg'+(condNeg(b.cond)?" on":"")+'" data-p="cneg">'+
        (condNeg(b.cond)?"is not":"is")+
        '</button><button class="pbtn" data-p="cond">'+condLbl(b.cond)+'</button>';
      inner+=condMore(b);
    }
    // on a board a Build lays a brick: there is nothing to pick there and nothing to pay
    if(b.t==="build"&&!edLevel())inner+=edSite()||isPiece(b.opt)?planChipHTML(b):'<button class="pbtn" data-p="build">'+(BUILD_LBL[b.opt]||BUILD_LBL.sapling)+'</button>';
    if(b.t==="faceNearest"||b.t==="goNear"){
      // a fixed place, or wherever a variable says — "walk to what the order wants"
      if(b.src)inner+='<button class="pbtn" data-p="tsrc">📦 '+esc(b.src)+'</button>';
      /* the word in its own element: the Hebrew layer matches whole text
         nodes, and "🔑 key" as one node came back as a word with no icon */
      else inner+='<button class="pbtn" data-p="tgt">'+(TGT_EM[b.opt]||"❓")+' <span>'+b.opt+'</span></button>';
      /* "wherever a variable says" is the world's: a board's destinations are
         the few its author allowed, and a name typed into a box is none of them */
      if(!mgState&&boxesOpen())inner+='<button class="pbtn" data-p="tmode">'+(b.src?"🗺️":"📦")+'</button>';
    }
    if(b.t==="call"){
      const f=routineOf(R(),b.fn||"A");
      if(!G)inner+='<button class="pbtn" data-p="fn">🔧 '+esc(fnName(R(),b.fn||"A"))+'</button>';
      (f.params||[]).forEach((pn,i)=>{
        const av=(b.args&&b.args[i])||{k:"num",n:0};
        inner+='<span class="pnm">'+esc(pn)+'=</span>'+
          '<button class="pbtn" data-p="akind" data-i="'+i+'">'+(av.k==="var"?"📦":"🔢")+'</button>'+
          (av.k==="var"
            ? '<button class="pbtn" data-p="aname" data-i="'+i+'">'+esc(av.name||"x")+'</button>'
            : '<button class="pbtn" data-p="adec" data-i="'+i+'">−</button><span class="num">'+(av.n|0)+'</span><button class="pbtn" data-p="ainc" data-i="'+i+'">＋</button>');
      });
      const outs=callOuts(b);
      if(G)(G.outs||[]).forEach((o,i)=>{ inner+='<span class="pnm">→</span><button class="pbtn" data-p="gout" data-i="'+i+'">📦 '+esc(outs[i]||o)+'</button>'; });
      else inner+='<button class="pbtn" data-p="out">'+(outs.length?"→ 📦 "+outs.map(esc).join(", "):"→ —")+'</button>';
    }
    if(b.t==="ret"){
      // one chip group per value handed back, plus ＋ / ✂ to change how many
      const vs=retVals(b);
      vs.forEach((v,i)=>{
        if(i)inner+='<span class="pnm">,</span>';
        inner+='<button class="pbtn" data-p="rkind" data-i="'+i+'">'+(v.k==="var"?"📦":"🔢")+'</button>'+
          (v.k==="var"
            ? '<button class="pbtn" data-p="rname" data-i="'+i+'">'+esc(v.name||"x")+'</button>'
            : '<button class="pbtn" data-p="rdec" data-i="'+i+'">−</button><span class="num">'+(v.n|0)+'</span><button class="pbtn" data-p="rinc" data-i="'+i+'">＋</button>');
      });
      if(vs.length<4)inner+='<button class="pbtn" data-p="rmore" title="Give back one more value">＋val</button>';
      if(vs.length>1)inner+='<button class="pbtn" data-p="rless" title="One fewer">✂</button>';
    }
    if(b.t==="broadcast"||b.t==="goTo")inner+='<button class="pbtn" data-p="ch">'+(RADIO_EM[b.opt]||"📻")+' '+b.opt+'</button>';
    row.innerHTML=inner.replace(/(<button class="pbtn"[^>]*)>(−|＋|📦|🔢|🔤|🗺️)<\/button>/gu,(m,a,s)=>a+' aria-label="'+CHIP_SAYS[s]+'">'+s+'</button>');
    row.title="Hold & drag to move";
    attachDrag(row,b);
    row.addEventListener("click",e=>{
      if(dragSuppress){dragSuppress=false;e.stopPropagation();return;}
      /* Find the chip that was tapped, not merely whatever pixel the finger hit.
         ui-icons.js swaps every emoji for a <span class="ui-emoji"><svg>…</svg></span>,
         so on a chip like "🔧 A" or "＋" the event target is that span (or the svg
         inside it) and reading dataset.p off it found nothing — the chip looked
         dead. Anything with no [data-p] ancestor inside the row still falls
         through to "select this block", exactly as before. */
      const el=(e.target.closest&&e.target.closest("[data-p]"))||e.target;
      const p=el.dataset&&el.dataset.p;
      if(p){
        /* in the world the place and the question open as pictures */
        if(typeof wedChoose==="function"&&(wedChoose(b,p,el)||memTap(b,p,el))){e.stopPropagation();return;}
        /* and a name is picked there too, never in the phone's own dialog (v275) */
        if(typeof wedName==="function"&&wedName(b,p,el)){e.stopPropagation();return;}
        pushUndo();
        if(p==="inc")b.n=Math.min(99,numOf(b.n)+1);
        if(p==="dec")b.n=b.t==="changeVar"?Math.max(-99,numOf(b.n)-1):Math.max(1,numOf(b.n)-1);
        // toggle "change by a number" ↔ "change by another variable"
        if(p==="nkind")b.n=(b.n&&typeof b.n==="object")?1:{k:"var",name:"v"};
        if(p==="nname")b.n={k:"var",name:promptName(b.n&&b.n.name)};
        if(p==="cond"){
          // inside a challenge the sensor list is the board's, not the world's
          const L=(mgState&&typeof mgCondList==="function")?mgCondList():jobConds(CONDS);
          /* the list holds plain sensors, so cycle the sensor and put the
             player's is/is-not back on the one they land on */
          const neg=condNeg(b.cond), base=condBase(b.cond);
          const ci=L.indexOf(base);  // -1 for a cond carried in from the other list
          if(ci===L.length-1&&(mgState||boxesOpen()))b.cond={var:"x",op:">",val:3}; // compare variables freely
          else b.cond=(neg?"!":"")+L[(ci+1)%L.length];
        }
        /* the comparison form has ≠ among its operators, so is/is-not is only
           offered on the sensors, which had no way to say "not" at all */
        if(p==="cneg"){const i=+el.dataset.i||0;condPut(b,i,condFlip(condAt(b,i)));}
        if(p==="cvar")b.cond.var=promptName(b.cond.var);
        if(p==="cop"){
          // cycle > < = ≠, then fall back out to the sensor list
          const O=opsHere(b), oi=O.indexOf(b.cond.op);
          if(oi>=0&&oi<O.length-1)b.cond.op=O[oi+1];
          else if(edSite())b.cond.op=O[0];
          else b.cond=((mgState&&typeof mgCondList==="function")?mgCondList():CONDS)[0];
        }
        if(p==="cvdec")condSetNum(b.cond,condNum(b.cond)-1);
        if(p==="cvinc")condSetNum(b.cond,condNum(b.cond)+1);
        // toggle the comparison's right side between a number and another variable
        if(p==="cvkind"){
          const rv=b.cond.val;
          b.cond.val=(rv&&typeof rv==="object"&&rv.k==="var")?{k:"num",n:3}:{k:"var",name:"y"};
        }
        if(p==="crname")b.cond.val={k:"var",name:promptName(b.cond.val&&b.cond.val.name)};
        if(p==="build")b.opt=BUILDS[(BUILDS.indexOf(b.opt)+1)%BUILDS.length];
        if(p==="tgt"){
          // on a board, only the destinations this level's author allowed
          const L=(mgState&&typeof mgGoList==="function")?mgGoList(mgState.proj):
            (typeof villageTargets==="function"?villageTargets():TARGETS);
          b.opt=L[(L.indexOf(b.opt)+1)%L.length];
        }
        if(p==="tmode")b.src=b.src?null:wedReadName();
        if(p==="tsrc")b.src=promptName(b.src);
        if(p==="ch")b.opt=RADIO_CH[(RADIO_CH.indexOf(b.opt)+1)%RADIO_CH.length];
        if(b.t==="ret"&&(p==="rkind"||p==="rname"||p==="rdec"||p==="rinc"||p==="rmore"||p==="rless")){
          b.vals=retVals(b).map(v=>Object.assign({},v)); delete b.val;
          if(p==="rmore"){ if(b.vals.length<4)b.vals.push({k:"num",n:0}); }
          else if(p==="rless"){ if(b.vals.length>1)b.vals.pop(); }
          else{
            const i=+el.dataset.i;   // was `btn` — a name that never existed here
            if(!b.vals[i])b.vals[i]={k:"num",n:0};
            const v=b.vals[i];
            if(p==="rkind")b.vals[i]=v.k==="var"?{k:"num",n:0}:{k:"var",name:"x"};
            else if(p==="rname")v.name=promptName(v.name);
            else if(p==="rdec")v.n=(v.n|0)-1;
            else if(p==="rinc")v.n=(v.n|0)+1;
          }
        }
        if(p==="akind"||p==="aname"||p==="adec"||p==="ainc"){
          const i=+el.dataset.i;     // was `btn` — a name that never existed here
          b.args=b.args||[];
          if(!b.args[i])b.args[i]={k:"num",n:0};
          const av=b.args[i];
          // a ready-made one is handed a variable the program has, not an "x" it has never seen
          if(p==="akind")b.args[i]=av.k==="var"?{k:"num",n:G?1:0}:{k:"var",name:(G&&wedNames()[0])||"x"};
          else if(p==="aname")av.name=promptName(av.name);
          else if(p==="adec")av.n=(av.n|0)-1;
          else if(p==="ainc")av.n=(av.n|0)+1;
        }
        if(p==="vname")b.name=promptName(b.name);
        if(p==="vkind")b.val=b.val.k==="num"?{k:"str",s:lang==="he"?"שלום!":"Hello!"}:b.val.k==="str"?{k:"var",name:"x"}:{k:"num",n:5};
        if(p==="vdec")b.val.n--;
        if(p==="vinc")b.val.n++;
        if(p==="vtxt"){const s=prompt("Text:",b.val.s);if(s!==null)b.val.s=s.slice(0,30);}
        if(p==="vvar")b.val.name=promptName(b.val.name);
        if(p==="tdec")b.to=Math.max(1,b.to-1);
        if(p==="tinc")b.to=Math.min(99,b.to+1);
        if(p==="tokind")b.to=b.to&&typeof b.to==="object"?5:{k:"var",name:wedNames("box").find(n=>n!==b.name)||"n"};
        if(p==="rmode")b.src=b.src?null:"x";
        if(p==="rname")b.src=promptName(b.src);
        programChanged();e.stopPropagation();return;
      }
      /* double-tap deletes — only in the maximized (focused coding) editor,
         and never in a lesson: a child taps twice without meaning to, a whole
         🔁 went with it, and a lesson shows no ↺ to bring it back */
      if($("editor").classList.contains("max")&&!(edLevel()&&mgState.proj&&mgState.proj.tut)&&
         lastTapDel.uid===b.uid&&performance.now()-lastTapDel.t<380){
        lastTapDel={uid:0,t:0};
        sfx("gone");
        deleteBlock(b);
        e.stopPropagation();return;
      }
      lastTapDel={uid:b.uid,t:performance.now()};
      e.stopPropagation();
      if(edLevel()&&selBlock===b&&selAuto===b.uid){selDone();return;}   // the loop that is taking blocks has them all
      selBlock=(selBlock===b)?null:b;elseSel=null;selHole=null;
      renderProgram();
    });
    parent.appendChild(row);
    if(b.body){
      const nest=document.createElement("div");
      nest.className="nest";
      const taking=edLevel()&&b===selBlock&&selAuto===b.uid;
      if(!b.body.length&&!gaps&&!taking&&!(selHole&&selHole.own===b.uid&&selHole.w==="body"))
        nest.innerHTML='<div class="hint">'+(b===selBlock?"👇 new blocks go in here":"tap "+d.lbl+" then add blocks inside")+'</div>';
      renderList(b.body,nest,b.uid,"body");
      if(taking)nest.appendChild(edSlot());
      parent.appendChild(nest);
    }
    /* in the world an Else with nothing in it is one slim "＋ Else" row
       that adds into it (world-editor.js wedElse): the bar, the line under
       it and the dashed slot were three things to read under every If */
    if(b.t==="if"&&gaps&&!b.els.length&&typeof wedElse==="function")parent.appendChild(wedElse(b));
    /* the first ❓ If a child meets (lesson 6) has no Else on it: three rows to
       read under a question, two of them about something not asked yet */
    else if(b.t==="if"&&!b.els.length&&edLevel()&&$("editor").classList.contains("acad-core")){}
    else if(b.t==="if"){
      /* an Else with nothing in it is one slim row that says when it is asked:
         tap it and the next blocks go in, or let a block go on it (dragdrop.js) */
      const taking=edLevel()&&elseSel===b, bare=!b.els.length&&!taking;
      const er=document.createElement("div");
      er.className="blk c-logic elserow"+(elseSel===b?" sel":"");
      er.dataset.els=b.uid;
      er.innerHTML='<span class="ic">↪️</span><span class="lbl">Else</span>'+(bare?'<span class="els-h">when the answer is no</span>':'');
      er.addEventListener("click",e=>{e.stopPropagation();
        if(edLevel()&&elseSel===b){selDone();return;}
        elseSel=(elseSel===b)?null:b;selBlock=null;selHole=null;renderProgram();
        if(typeof lvFollow==="function")lvFollow();});
      parent.appendChild(er);
      if(!bare){
        const en=document.createElement("div");
        en.className="nest";
        renderList(b.els,en,b.uid,"els");
        if(taking)en.appendChild(edSlot());
        parent.appendChild(en);
      }
    }
  }
  if(hole===list.length)parent.appendChild(edSlot());
  if(gaps)parent.appendChild(rng?wedGap(owner,which,b1,false):wedGap(owner,which,list.length,true));
}
