"use strict";
/* =====================================================================
   The world's block editor
   ---------------------------------------------------------------------
   The same blocks, the same program, the same interpreter — a different
   way of putting them together, for the open world only. A board (any
   level, the designer) keeps the editor exactly as it was: everything
   here asks wedOn() first, which is "no level is open".

   What it fixes, as measured on a phone with four robots and a program
   of six blocks (docs in /mnt/project-files/world-blocks-redesign):
     - the half sheet showed a block and a half, because the palette took
       the bottom of it. The palette now lives in a picker that opens from
       a ＋, so the program has the sheet and the world stays above it;
     - a new block went "after the selected one", so after a new ♾️ the
       next block landed outside the loop unless you tapped the loop
       first. Every seam between two blocks has its own ＋ now, and the
       block goes exactly there;
     - 🚶 Walk To cycled through nine places (the market was five taps,
       the build site eight). A tap on the place opens them all, as
       pictures, and one tap picks; the same for an ❓ If's question;
     - only two of four robots fitted in the row of names. Each is its
       face now, so the whole fleet fits, with a green light on the ones
       that are running;
     - ▶ ran the robot you were looking at, and nothing else. Beside it,
       ▶▶ ALL runs (or stops) every robot that has a program;
     - nothing on the map said where a 🚶 Walk To would go. The block you
       just placed, picked or tapped draws a dashed line to the nearest
       one, ringed and named ("the nearest market").
   ===================================================================== */
function wedOn(){ return !(typeof mgState!=="undefined"&&mgState); }

/* ---------------- ＋ between blocks ----------------
   A ＋ remembers WHERE as the block that owns the list and which of its
   lists (body / els), never as an array: an undo while the picker is open
   replaces every array in the program, and a block's uid survives that. */
let wedIns=null, wedAimUid=null;
/* the ＋ that was pressed, in 🧩 Blocks or in a rule open in 📜 Rules */
const WED_ON="#programEl .wgap.on,#programEl .wadd.on,#rulesEl .wgap.on,#rulesEl .wadd.on";
function wedListOf(owner,which){
  if(owner==null)return curList();
  const b=byUid(curList(),owner); if(!b)return null;
  return which==="els"?(b.els=b.els||[]):(b.body=b.body||[]);
}
function wedTakeIns(){
  const p=wedIns; wedIns=null;
  if(!p||!wedOn())return null;
  const list=wedListOf(p.owner,p.which); if(!list)return null;
  return {list,i:Math.max(0,Math.min(p.i,list.length))};
}
/* One seam. `end` is the last place in a list: in the program itself that
   is the big "＋ Add a block" a child aims for; in an empty loop or If it
   is a dashed slot inside it, "＋ Add inside". */
function wedGap(owner,which,i,end){
  const root=owner==null;
  if(end&&(root||i===0)){
    const bt=document.createElement("button");
    bt.type="button";
    bt.className="wadd"+(root?"":" in");
    if(root)bt.id="wedAdd";
    bt.innerHTML='<span class="wa-plus" aria-hidden="true">＋</span><span class="wa-t">'+(root?"Add a block":"Add inside")+'</span>';
    bt.dataset.at=wedAt(owner,which,i);
    bt.addEventListener("click",e=>{e.stopPropagation();wedPickAt(owner,which,i,bt);});
    const take=root?null:wedScoops(owner,which);
    if(!take)return bt;
    take.appendChild(bt);
    return take;
  }
  const g=document.createElement("div");g.className="wgap";
  g.dataset.at=wedAt(owner,which,i);
  const bt=document.createElement("button");
  bt.type="button";bt.className="wplus";
  bt.setAttribute("aria-label","Add a block here");
  bt.textContent="＋";
  bt.addEventListener("click",e=>{e.stopPropagation();wedPickAt(owner,which,i,g);});
  g.appendChild(bt);
  return g;
}
/* where a seam is, in words the DOM can keep: owner's uid, which list, place */
const wedAt=(owner,which,i)=>(owner==null?":":owner+":"+(which||"body"))+":"+i;
/* An empty loop or ❓ If offers the blocks next to it: "Put the 4 blocks
   above inside". A child writes the four blocks that work and THEN is given
   ♾️ Forever, and the only way to get them into it was to drag them in one
   by one (or write them again). A tap does it, and undo takes it back.
   A loop asks for what is above it first, an ❓ If for what is below it:
   the question goes in front of what depends on it. Another loop is where
   the run of blocks ends. */
const WED_LOOPS={repeat:1,forever:1,whileLoop:1,countLoop:1,eachLoop:1};
function wedRun(b,below){
  const f=findList(curList(),b); if(!f)return null;
  let a=f.i, z=f.i;
  if(below){ a=f.i+1; z=a; while(z<f.list.length&&!WED_LOOPS[f.list[z].t])z++; }
  else while(a>0&&!WED_LOOPS[f.list[a-1].t])a--;
  return z>a?{list:f.list,from:a,to:z}:null;
}
function wedScoops(owner,which){
  const b=byUid(curList(),owner);
  if(!b||which==="els"||!(b.body&&!b.body.length))return null;
  const box=document.createElement("div"); box.className="wtake";
  for(const below of b.t==="if"?[true,false]:[false,true]){
    const run=wedRun(b,below); if(!run)continue;
    const n=run.to-run.from, bt=document.createElement("button");
    bt.type="button"; bt.className="wscoop"+(below?" up":""); bt.dataset.o=b.uid;
    bt.innerHTML='<i class="ws-a" aria-hidden="true"></i><span></span>';
    bt.lastChild.textContent=n===1?(below?"Put the block below inside":"Put the block above inside")
      :"Put the "+n+" blocks "+(below?"below":"above")+" inside";
    bt.addEventListener("click",e=>{e.stopPropagation();wedScoop(b.uid,below);});
    box.appendChild(bt);
  }
  return box.firstChild?box:null;
}
function wedScoop(uid,below){
  const b=byUid(curList(),uid); if(!b)return;
  const run=wedRun(b,below); if(!run)return;
  pushUndo();
  b.body.push(...run.list.splice(run.from,run.to-run.from));
  selBlock=null;elseSel=null;
  if(typeof ccFeel==="function")ccFeel("snap");
  if(typeof sfx==="function")sfx("snap");
  programChanged();
  /* the loop with its blocks in it, from the top: it is what was just made */
  wedReveal(document.querySelector('#programEl .blk[data-uid="'+uid+'"]'),true);
}
/* An ❓ If whose Else is empty: one slim row under it, in the If's purple,
   that opens the picker for the Else. Once a block is in it, the Else is
   drawn the way it always was (editor.js renderList). */
function wedElse(b){
  const bt=document.createElement("button");
  bt.type="button";
  bt.className="wadd in welse";
  bt.dataset.els=b.uid;                                   // a carried block lands in it (dragdrop.js)
  bt.setAttribute("aria-label","Add a block to Else");
  bt.innerHTML='<span class="wa-plus" aria-hidden="true">＋</span><span class="wa-t">Else</span>';
  bt.addEventListener("click",e=>{e.stopPropagation();wedPickAt(b.uid,"els",0,bt);});
  return bt;
}
function wedPickAt(owner,which,i,el){
  wedIns={owner,which,i};
  document.querySelectorAll(WED_ON).forEach(x=>x.classList.remove("on"));
  if(el)el.classList.add("on");
  wedPickOpen("blocks",null,false);
}

/* ---------------- the picker ----------------
   One panel at the bottom of the editor, over the program's lower half
   (the seam you pressed stays in view above it). It rises from the bottom
   and leaves the same way. In "blocks" it holds the palette itself —
   renderPalette() puts #palette here whenever no level is open, so the
   locked categories, ➕ More blocks and every test that reads the palette
   are the same palette as before. In "tgt" and "cond" it is a grid of
   pictures for one block's choice. */
let wedMode=null, wedFor=null, wedFresh=false;
const WED_TITLE={blocks:"Add a block",tgt:"Where to?",cond:"Which question?",name:"Which variable?",text:"What should it say?"};
const WED_IC={blocks:"＋",tgt:"🚶",cond:"❓",name:"📦",text:"💬"};
function wedPickIsOpen(){ const p=$("wedPick"); return !!(p&&p.classList.contains("open")); }
function wedPickOpen(mode,b,fresh){
  const p=$("wedPick"); if(!p)return;
  wedMode=mode; wedFor=b?b.uid:null; wedFresh=!!fresh;
  $("wedPickT").textContent=WED_TITLE[mode];
  $("wedPickIc").textContent=WED_IC[mode];
  p.dataset.mode=mode;
  const grid=$("wedGrid");
  if(mode==="blocks"){ grid.innerHTML=""; if($("palette").parentNode!==$("wedPickBody")||($("palette").dataset.site||"")!==planPalSig())renderPalette(); }
  else if(WED_FILL[mode]){ grid.innerHTML=""; WED_FILL[mode](b); }      // values.js
  else if(mode==="name"||mode==="text")wedFillName(mode,b);
  else wedFillGrid(mode,b);
  $("wedPickBody").scrollTop=0;
  p.classList.add("open");
  $("editor").classList.add("wpick");
  wedKeepInView(b);
  if(typeof sfx==="function")sfx("open");
  /* 👣 the step's pulse was on a ＋; in here it is on the block, the place
     or the question the step asks for (firststeps.js fsTarget) */
  if(typeof fsSync==="function")fsSync();
}
/* the ＋ that was pressed (or the block being asked about) stays in view
   above the picker: the program gets the picker's height as room at its
   end, and scrolls by as much as the panel would cover */
function wedKeepInView(b){
  /* 📜 a rule open in Rules is edited in place: that list scrolls instead,
     and a new rule's If is its card, not a row */
  const rl=typeof rulesShown==="function"&&rulesShown();
  const p=$("wedPick"), ed=$("editor"), wrap=rl?$("rulesEl"):$("programWrap"), host=rl?"#rulesEl":"#programEl";
  if(!p||!wrap)return;
  const ph=p.offsetHeight;
  ed.style.setProperty("--wp-h",ph+"px");
  const el=b?(document.querySelector(host+' .blk[data-uid="'+b.uid+'"]')||document.querySelector(host+' .rl[data-at="'+b.uid+'"] .rl-top'))
            :document.querySelector(host+" .wgap.on,"+host+" .wadd.on");
  if(!el)return;
  const top=ed.getBoundingClientRect().bottom-ph, r=el.getBoundingClientRect(), wr=wrap.getBoundingClientRect();
  const over=r.bottom-(top-14);
  if(over>0)wrap.scrollTop+=Math.min(over,Math.max(0,r.top-wr.top-8));
}
/* A row of the program, or a block in the picker, brought into sight with
   some of what stands round it (`top`: to the top of the list, for a loop
   that has just taken its blocks in). Nothing moves when it is in sight
   already: a list that scrolls by itself is a jump. */
function wedReveal(el,top){
  const box=el&&el.closest("#wedPickBody,#programWrap"); if(!box)return;
  const r=el.getBoundingClientRect(), w=box.getBoundingClientRect(), room=w.height-r.height;
  /* where the list is hardly taller than the row (wedWatch) the row stands in its middle */
  const pad=top?10:room<24?Math.max(0,room/2):Math.min(48,Math.max(8,room/3));
  const d=top||r.top<w.top+pad?r.top-w.top-pad:r.bottom>w.bottom-pad?r.bottom-w.bottom+pad:0;
  if(Math.abs(d)<2)return;
  let still=false; try{still=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(_){}
  box.scrollBy({top:d,behavior:still?"auto":"smooth"});
}
function wedPickClose(){
  const p=$("wedPick");
  if(p)p.classList.remove("open");
  /* a name half typed: the phone's keyboard goes with the picker */
  const f=$("wedNameIn"); if(f&&document.activeElement===f)f.blur();
  const nf=$("wedNumIn"); if(nf&&document.activeElement===nf)nf.blur();
  wedNameAt=null; wedValAt=null; wedPart=0;
  $("editor").classList.remove("wpick");
  wedIns=null; wedFor=null; wedMode=null; wedFresh=false;
  document.querySelectorAll(WED_ON).forEach(x=>x.classList.remove("on"));
  if(typeof fsSync==="function")fsSync();
}
/* a label that ends in its emoji ("bag full 🎒") as a picture and a word */
const WED_EM_TAIL=/^(.*?)\s*((?:\p{Extended_Pictographic}|️|‍)+)\s*$/u;
function wedSplitEm(s){
  const m=WED_EM_TAIL.exec(String(s));
  return m?{em:m[2],t:m[1]}:{em:"",t:String(s)};
}
/* A level asks the same two questions with the same pictures (v275): it
   used to step a chip to the next place or question on every tap, so the
   fifth of six took four taps past the one you wanted. On a board the
   choices are the board's — the places its author allowed (mgGoList), the
   sensors that can come true on it (mgCondList) — and "Compare numbers"
   only where the level hands out a variable to compare. */
const WED_VARS=["setVar","changeVar","countLoop","read","calc","listGet","listPop","eachLoop"];
function wedLvVars(b){
  if(b&&isCmp(b.cond))return true;
  const p=mgState&&mgState.proj, allow=(p&&p.allowed)||(typeof CHALLENGE_BLOCKS!=="undefined"?CHALLENGE_BLOCKS:[]);
  return allow.some(t=>WED_VARS.indexOf(t)>=0);
}
function wedFillGrid(mode,b){
  const grid=$("wedGrid"); grid.innerHTML="";
  const lv=!wedOn();
  let opts=[];
  if(mode==="tgt"){
    const L=lv?(typeof mgGoList==="function"?mgGoList(mgState.proj):BOARD_TARGETS)
      :(typeof villageTargets==="function"?villageTargets():TARGETS);
    opts=L.map(v=>({v,em:TGT_EM[v]||"❓",t:v,on:(b.t==="read"||!b.src)&&b.opt===v}));
    /* "wherever a variable says" is one more place, not a 📦 switch on
       every Walk To (the block keeps its 🗺️ way back while it is one) */
    if(!lv&&boxesOpen()&&b.t!=="read")
      opts.push({v:WED_VAR,em:"📦",t:"From a variable",on:!!b.src});
  }else if(mode==="cond"){
    const c=condAt(b,wedPart), base=condBase(c);
    const L=lv&&typeof mgCondList==="function"?mgCondList():edSite()?[]:jobConds(CONDS);      // nothing there to see (plans.js)
    opts=L.map(v=>{const s=wedSplitEm(COND_LBL[v]);return {v,em:s.em,t:s.t,on:base===v};});
    if(lv?wedLvVars(b):boxesOpen())
      opts.push({v:"cmp",em:"📦",t:"Compare numbers",on:isCmp(c)});
    /* of two or three questions, one can go again */
    if(condJoin(b.cond))opts.push({v:WED_OUT,em:"🗑",t:"Take this question out",on:false});
    /* is / is not: the block shows only "not", so the switch is here, over
       the questions — the answer the If waits for */
    if(!isCmp(c))grid.appendChild(wedSeg(c));
  }
  /* what the place this robot works at takes comes first (jobs-ui.js) */
  const here=lv?null:jobHere();
  if(here){ const mine=o=>jobPlaceOf(o.v)===here.id||(o.v===WED_VAR&&here.id==="post"); opts=opts.filter(mine).concat(opts.filter(o=>!mine(o))); }
  for(const o of opts){
    const t=document.createElement("button");
    t.type="button";t.className="wtile"+(o.on?" on":"");
    t.dataset.v=o.v;
    t.setAttribute("aria-pressed",o.on?"true":"false");
    t.innerHTML='<span class="wt-em" aria-hidden="true">'+o.em+'</span><span class="wt-l">'+esc(o.t)+'</span>';
    t.addEventListener("click",()=>wedChooseVal(o.v));
    grid.appendChild(t);
  }
}
const WED_VAR="@var", WED_OUT="@out";
/* two halves of one switch: the If runs its blocks when the answer is yes,
   or when it is no. A tap changes the block at once and leaves the picker
   open, so the question can still be picked after it. */
function wedSeg(c){
  const s=document.createElement("div");
  s.className="wseg";s.setAttribute("role","group");
  s.setAttribute("aria-label","Run the blocks when");
  [["0","When yes"],["1","When no"]].forEach(([n,t])=>{
    const o=document.createElement("button");
    o.type="button";o.dataset.neg=n;o.textContent=t;
    o.addEventListener("click",()=>wedNeg(n==="1"));
    s.appendChild(o);
  });
  wedSegSync(s,condNeg(c));
  return s;
}
function wedSegSync(s,neg){
  s.querySelectorAll("button").forEach(o=>{
    const on=(o.dataset.neg==="1")===neg;
    o.classList.toggle("on",on);o.setAttribute("aria-pressed",on?"true":"false");
  });
}
function wedNeg(want){
  const b=wedFor!=null?byUid(curList(),wedFor):null;
  const c=b?condAt(b,wedPart):null;
  if(!b||isCmp(c)||condNeg(c)===want)return;
  if(!wedFresh)pushUndo();
  condPut(b,wedPart,condFlip(c));
  const s=document.querySelector("#wedGrid .wseg"); if(s)wedSegSync(s,want);
  programChanged();
}
function wedChooseVal(v){
  const b=wedFor!=null?byUid(curList(),wedFor):null;
  const mode=wedMode, fresh=wedFresh, at=wedPart;
  wedPickClose();
  if(!b)return;
  if(!fresh)pushUndo();
  if(mode==="tgt"&&b.t==="read")b.opt=v;            // how far the nearest one is
  else if(mode==="tgt"&&v===WED_VAR){ b.src=b.src||wedReadName(); }
  else if(mode==="tgt"){ b.opt=v; b.src=null; if(wedOn())wedAimUid=b.uid; }
  else if(mode==="cond"){
    const c=condAt(b,at);
    if(v===WED_OUT)condDrop(b,at);
    else if(v==="cmp"){ if(!isCmp(c))condPut(b,at,{var:wedNames("box")[0]||"x",op:">",val:3}); }
    else condPut(b,at,(condNeg(c)?"!":"")+v);
  }
  if(typeof ccFeel==="function")ccFeel("snap");
  programChanged();
}
/* a chip on a block was tapped: the place and the question open as
   pictures instead of stepping to the next one — in the world and, since
   v275, in a level too */
function wedChoose(b,p,el){
  if(p==="tgt"&&(b.t==="goNear"||b.t==="faceNearest")){ if(wedOn())wedAimUid=b.uid; wedPickOpen("tgt",b,false); return true; }
  if(p==="cond"&&(b.t==="if"||b.t==="whileLoop")){ wedPart=+(el&&el.dataset&&el.dataset.i)||0; wedPickOpen("cond",b,false); return true; }
  return false;
}
/* ---------------- a name, picked in the game (v275) ----------------
   A variable's name was asked by the phone's own dialog (prompt()): a grey
   box over the game that knew nothing of the program. Now it is this
   picker: the names the program already uses, a couple of free letters,
   and a field for a new one. What a 💬 Say says is the field alone. */
const WED_NAME={vname:1,nname:1,cvar:1,crname:1,tsrc:1,rname:1,aname:1,vvar:1,vtxt:1,lname:1,toname:1,gout:1};
const WED_FREE=["x","y","n","i","a","b","c"], WED_FREE_L=["nums","row","path"];
/* a chip that takes a box, one that takes a list, and the ones that take either:
   what a Set, a Say or a function is given can be a whole list */
const wedNameKind=p=>p==="lname"?"list":p==="vvar"||p==="aname"?"":"box";
let wedNameAt=null;   // which of the block's names: its chip and, in a list, its place
function wedNameGet(b,p,i){
  if(p==="vname")return b.name;
  if(p==="nname")return b.n&&b.n.name;
  if(p==="lname")return b.t==="read"?b.opt:b.list;
  if(p==="toname")return b.to&&b.to.name;
  if(p==="cvar")return b.cond&&condAt(b,i).var;
  if(p==="crname")return b.cond&&b.cond.val&&b.cond.val.name;
  if(p==="tsrc")return b.src;
  if(p==="rname")return b.t==="ret"?(retVals(b)[i]||{}).name:b.src;
  if(p==="aname")return ((b.args||[])[i]||{}).name;
  if(p==="gout")return callOuts(b)[i];        // what a ready-made function hands back (gifts.js)
  if(p==="vvar")return b.val&&b.val.name;
  if(p==="vtxt")return b.val&&b.val.s;
}
function wedNameSet(b,p,i,v){
  if(p==="vname")b.name=v;
  else if(p==="nname")b.n={k:"var",name:v};
  else if(p==="lname"){ if(b.t==="read")b.opt=v; else b.list=v; }
  else if(p==="toname")b.to={k:"var",name:v};
  else if(p==="cvar")condAt(b,i).var=v;
  else if(p==="crname")b.cond.val={k:"var",name:v};
  else if(p==="tsrc")b.src=v;
  else if(p==="rname"&&b.t==="ret"){
    b.vals=retVals(b).map(x=>Object.assign({},x)); delete b.val;
    if(!b.vals[i])b.vals[i]={k:"var",name:v}; else b.vals[i].name=v;
  }
  else if(p==="rname")b.src=v;
  else if(p==="aname"){ b.args=b.args||[]; if(!b.args[i])b.args[i]={k:"var",name:v}; else b.args[i].name=v; }
  else if(p==="gout"){ b.outs=callOuts(b).slice(); b.outs[i]=v; delete b.out; }
  else if(p==="vvar")b.val.name=v;
  else if(p==="vtxt")b.val.s=v;
}
/* what a "from a variable" starts with: the name the program's last 📖 Read gave */
function wedReadName(){
  let n="what";
  const walk=l=>{ for(const b of l||[]){ if(b.t==="read")n=b.name; walk(b.body); walk(b.els); } };
  walk(curList());
  return n;
}
/* every name the robot's program and its functions use, in order of use: the
   boxes ("box"), the lists ("list"), or all of them. What a function takes in
   may be either, so it is in both. */
function wedNames(kind){
  const box=[], list=[], all=[];
  const put=L=>n=>{ if(typeof n==="string"&&/^\w{1,10}$/.test(n)){ if(L.indexOf(n)<0)L.push(n); if(all.indexOf(n)<0)all.push(n); } };
  const add=put(box), addL=put(list);
  const r=typeof R==="function"?R():null; if(!r)return [];
  const isVar=v=>v&&typeof v==="object"&&v.k==="var", val=v=>{ if(isVar(v))add(v.name); };
  const walk=l=>{ for(const b of l||[]){
    if(["setVar","changeVar","countLoop","read","calc","listGet","listPop","eachLoop"].includes(b.t))add(b.name);
    if(b.list)addL(b.list);
    if(b.t==="read"&&b.src==="len")addL(b.opt);
    if(b.cond)condEach(b.cond,c=>{ if(isCmp(c)){ add(c.var); val(c.val); } });
    val(b.n); val(b.val); val(b.a); val(b.b); val(b.at); val(b.to);
    if(b.src&&b.t!=="read")add(b.src);
    (b.args||[]).forEach(val);
    if(b.t==="ret")retVals(b).forEach(val);
    if(b.t==="call")callOuts(b).forEach(add);
    walk(b.body); walk(b.els);
  }};
  walk(r.program);
  for(const id of ROUTINE_IDS){ const f=routineOf(r,id); (f.params||[]).forEach(n=>{add(n);addL(n);}); walk(f.body); }
  /* a list handed on by name is a list, not one more box */
  const only=new Set(list); ROUTINE_IDS.forEach(id=>routineOf(r,id).params.forEach(n=>only.delete(n)));
  return kind==="list"?list:kind==="box"?box.filter(n=>!only.has(n)):all;
}
function wedFillName(mode,b){
  const grid=$("wedGrid"), at=wedNameAt||{p:"vname",i:0}; grid.innerHTML="";
  const cur=String(wedNameGet(b,at.p,at.i)==null?"":wedNameGet(b,at.p,at.i));
  if(mode==="name"){
    const kind=wedNameKind(at.p), all=wedNames(), used=wedNames(kind);
    const free=(kind==="list"?WED_FREE_L:WED_FREE).filter(v=>all.indexOf(v)<0).slice(0,used.length?2:4);
    grid.appendChild(wedNameRow(used.concat(free),used,v=>v===cur,v=>wedNameUse(v)));
  }
  /* a new one: the code's letters, so a field in the code's type (ltr) */
  const f=document.createElement("form"); f.className="wfield"+(mode==="name"?" code":"");
  const lbl=mode==="name"?"New name":"Words to say";
  f.innerHTML='<input id="wedNameIn" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done">'+
    '<button type="submit" class="wuse">Use</button>';
  const inp=f.firstChild;
  inp.maxLength=mode==="name"?10:30;
  inp.placeholder=lbl; inp.setAttribute("aria-label",lbl);
  /* a name is the code's letters, left to right; its "New name" reads the
     page's way until there is one */
  inp.dir="auto";
  if(mode==="text")inp.value=cur;
  f.addEventListener("submit",e=>{
    e.preventDefault();
    const v=mode==="name"?wedNameClean(inp.value):inp.value.slice(0,30);
    if(mode==="name"&&!v){ inp.focus(); return; }
    wedNameUse(v);
  });
  grid.appendChild(f);
}
function wedNameClean(v){ return String(v||"").trim().replace(/\W+/g,"_").slice(0,10); }
function wedNameUse(v){
  const b=wedFor!=null?byUid(curList(),wedFor):null, at=wedNameAt, mode=wedMode;
  wedPickClose();
  if(!b||!at)return;
  if(String(wedNameGet(b,at.p,at.i)==null?"":wedNameGet(b,at.p,at.i))===v)return;
  pushUndo();
  wedNameSet(b,at.p,at.i,v);
  if(typeof ccFeel==="function")ccFeel("snap");
  programChanged();
}
/* a name chip was tapped: in the world and in a level alike */
function wedName(b,p,el){
  if(!WED_NAME[p])return false;
  if(p==="cvar"&&!isCmp(condAt(b,+(el&&el.dataset&&el.dataset.i)||0)))return false;
  if(p==="vtxt"&&!(b.val&&b.val.k==="str"))return false;
  wedNameAt={p,i:+(el&&el.dataset&&el.dataset.i)||0};
  wedPickOpen(p==="vtxt"?"text":"name",b,false);
  if(p==="lname")$("wedPickT").textContent="Which list?";
  return true;
}
/* after a block went in: a block that cannot do anything until its choice
   is made asks for it straight away, in the same picker */
function wedAdded(b){
  if(!wedOn())return;
  if(b.t==="goNear"||b.t==="faceNearest")wedAimUid=b.uid;
  if(!wedPickIsOpen()||wedMode!=="blocks")return;
  if(b.t==="goNear"||b.t==="faceNearest"){ wedPickOpen("tgt",b,true); return; }
  const site=edSite();
  if(site&&b.t==="build"&&planPieces().length>1){ wedPickOpen("piece",b,true); return; }
  if(!site&&(b.t==="if"||b.t==="whileLoop")){ wedPickOpen("cond",b,true); return; }     // at a site it asks about a number already
  wedPickClose();
}
/* The same in a level (v281): a tap on ❓ If in the palette asks its question
   there and then. It came in asking "blocked", which is right one time in
   five, and nothing on the screen said that the grey chip on it was a
   question to be changed. Only where there is something to choose, and only
   from the palette: a block that is carried in is put down first. */
function wedAsk(t){
  if(wedOn())return;
  const b=byUid(curList(),lastAdded); if(!b||b.t!==t)return;
  if((t==="if"||t==="whileLoop")&&(mgCondList().length>1||wedLvVars(b)))wedPickOpen("cond",b,true);
  else if((t==="goNear"||t==="faceNearest")&&mgGoList(mgState.proj).length>1)wedPickOpen("tgt",b,true);
}
/* a tap anywhere else puts it away; a ＋ or a block's place, question or
   name opens it again for that one, so those are left to their own click */
const WED_KEEP="#wedPick,.wplus,.wadd,.rtab[data-func],"+["tgt","cond","val","piece","calcop","rsrc","pres","rtgt","fn","out","cadd"].concat(Object.keys(WED_NAME)).map(p=>'.pbtn[data-p="'+p+'"]').join(",");
document.addEventListener("pointerdown",e=>{
  if(!wedPickIsOpen())return;
  const t=e.target;
  if(!t||!t.closest)return;
  if(t.closest(WED_KEEP))return;
  wedPickClose();
},true);
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&wedPickIsOpen()){ wedPickClose(); e.stopPropagation(); }
});
(function(){
  const x=$("wedPickX"); if(x)x.addEventListener("click",()=>wedPickClose());
  /* the editor closing, or a level opening or closing in it, takes the
     picker along (a level has its own since v275) */
  const ed=$("editor"); if(!ed)return;
  let mg=ed.classList.contains("mg");
  new MutationObserver(()=>{
    const m=ed.classList.contains("mg"), flip=m!==mg; mg=m;
    if(wedPickIsOpen()&&(!ed.classList.contains("open")||flip))wedPickClose();
    if(!ed.classList.contains("open"))wedAimUid=null;
  }).observe(ed,{attributes:true,attributeFilter:["class"]});
})();

/* ---------------- the fleet, as faces ----------------
   drawStill keeps no state, so a face drawn once is the same face until
   the robot's kind, colour or clothes change; the chips are rebuilt on
   every start and stop, and each one only copies its cached picture. */
const wedFaces=new Map();
function wedFace(r){
  const S=40, d=Math.min(2,window.devicePixelRatio||1);
  const sig=[r.kind,r.color,r.hat,r.outfit,r.shoes,d].join("|");
  let src=wedFaces.get(sig);
  if(!src&&window.CC_RIG&&CC_RIG.drawStill){
    src=document.createElement("canvas");
    src.width=src.height=Math.round(S*d);
    const g=src.getContext("2d"); g.setTransform(d,0,0,d,0,0);
    try{
      CC_RIG.drawStill(g,S/2,S-2,.33,.3,safeColor(r.color),CC_RIG.pose("idle",0,0,{fs:0}),
        {t:0,kind:r.kind,wear:{hat:r.hat,outfit:r.outfit,shoes:r.shoes},noShadow:true});
    }catch(_){}
    if(wedFaces.size>24)wedFaces.clear();
    wedFaces.set(sig,src);
  }
  const cv=document.createElement("canvas");
  cv.className="rf";
  cv.width=cv.height=Math.round(S*d);
  cv.style.width=cv.style.height=S+"px";
  cv.setAttribute("aria-hidden","true");
  if(src)cv.getContext("2d").drawImage(src,0,0);
  return cv;
}
function wedChips(wrap){
  const crew=planCrew();                         // the one that builds, with its program there (plans.js)
  crew.forEach((r,i)=>{
    const c=document.createElement("button");
    c.type="button";
    c.className="rchip face"+(i===selRobot?" sel":"")+(r.running?" run":"");
    c.setAttribute("aria-pressed",i===selRobot?"true":"false");
    /* r.name and r.color come out of the save file: escaped, and the colour
       through safeColor, as everywhere a robot is drawn into markup */
    c.innerHTML='<span class="rn">'+esc(r.name)+'</span>'+
      '<span class="dot" style="background:'+safeColor(r.color)+'"></span>'+
      (r.running?'<span class="live"><span class="vh">running</span></span>':'');
    c.insertBefore(wedFace(r),c.firstChild);
    c.addEventListener("click",()=>{
      selRobot=i;selBlock=null;elseSel=null;wedAimUid=null;
      if(wedPickIsOpen())wedPickClose();
      renderProgram();renderPy();updateChips();updateHud();updateFab();updateUndoBtns();follow=true;
      if(typeof robotHello==="function")robotHello(planCrew()[i]);
    });
    wrap.appendChild(c);
  });
  const add=document.createElement("button");
  add.type="button";
  add.className="rchip face add";
  add.setAttribute("aria-label","Get another robot");
  add.innerHTML='<span class="rf-add" aria-hidden="true">＋</span><span class="rn">robot</span>';
  add.addEventListener("click",openShop);
  wrap.appendChild(add);
  $("editor").classList.toggle("multi",robots.length>1);
  /* the one being programmed is always in view, however long the row */
  const on=wrap.querySelector(".rchip.sel");
  if(on&&wrap.scrollWidth>wrap.clientWidth){
    /* from the row's own start: both are measured from the header, and without
       the subtraction the row went 108px too far and the chosen face out of it */
    const l=on.offsetLeft-wrap.offsetLeft, w=on.offsetWidth;
    if(l<wrap.scrollLeft||l+w>wrap.scrollLeft+wrap.clientWidth)wrap.scrollLeft=l-(wrap.clientWidth-w)/2;
  }
}

/* ---------------- ▶▶ every robot ---------------- */
function wedReady(){ return planCrew().filter(r=>r.program&&r.program.length); }
function wedRunAllSync(){
  const b=$("runAllBtn"); if(!b)return;
  const ready=wedReady(), all=ready.length>0&&ready.every(r=>r.running);
  b.classList.toggle("halt",all);
  const lb=all?"Stop every robot":"Run every robot";
  if(b.dataset.lb!==lb){ b.dataset.lb=lb; b.title=lb; b.setAttribute("aria-label",lb); }
}
function wedRunAll(){
  if(!wedOn())return;
  const ready=wedReady();
  if(!ready.length){ startRobot(R()); return; }      // says there is nothing to run yet
  const idle=ready.filter(r=>!r.running);
  if(idle.length){
    if(typeof runHeld==="function"&&runHeld())return;   // typed Python with a mistake in it
    idle.forEach(r=>startRobot(r));
  }else ready.forEach(r=>stopRobot(r));
  if(typeof ccFeel==="function")ccFeel("commit");
  wedRunAllSync();
  if(R().running)wedWatch(true);
}
(function(){ const b=$("runAllBtn"); if(b)b.addEventListener("click",wedRunAll); })();

/* ---------------- ▶ gives the world the room (v286) ----------------
   The half sheet is never under 520px, because under that there is no
   program to write in (codecraft-v4.css). In a phone's browser the page is
   some 660 tall, so that is four fifths of the screen, and the moment a
   child's first program runs was watched through a slit. ▶ is watching: the
   sheet steps down to a true half, the way a level's board comes back whole
   on its ▶ (academy.js lvMini). A tap in the program is writing and brings it
   back; so do ■, the end of the run once it has been seen, and the next step
   pointing into the program (firststeps.js fsPoint). Where half is a half
   already — a phone 780 tall or more — nothing moves; at a building site it
   is the drawing that says how much room it has a use for (plans-map.js
   planRoomy). */
const WATCH_AT=window.matchMedia?matchMedia("(max-width:919px) and (max-height:780px)"):{matches:false};
const WATCH_REST=1500;      // what the run left behind is looked at before the sheet comes up
let watchT=0, watchMv=[];
function wedWatch(on){
  const ed=$("editor"), C=ed.classList;
  clearTimeout(watchT); watchT=0;
  on=!!on&&wedOn()&&C.contains("open")&&!C.contains("max")&&!C.contains("focused")&&(siteBot?planGives>0&&innerWidth<920:WATCH_AT.matches);
  if(C.contains("watch")===on)return;
  /* where its top edge is on screen, mid-slide included */
  const y0=ed.getBoundingClientRect().top;
  watchMv.forEach(a=>a.cancel()); watchMv=[];
  C.toggle("watch",on);
  const d=y0-ed.getBoundingClientRect().top;
  let still=false; try{still=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(_){}
  if(Math.abs(d)<1||still||!C.contains("open")||!ed.animate)return;
  /* only the top edge moves: ■ and the tabs stay under the finger, so they
     slide the other way, and what the sheet uncovers under itself on the way
     down is its own colour (--w-fill), never the world */
  const css=getComputedStyle(document.documentElement);
  const o={duration:(parseFloat(css.getPropertyValue("--dur-move"))||.28)*1000,
    easing:css.getPropertyValue("--ease-settle").trim()||"ease-out"};
  const T=v=>"translateY("+Math.round(v)+"px)";
  C.add("wmove"); ed.style.setProperty("--w-fill",Math.max(0,Math.ceil(-d))+"px");
  const a=ed.animate([{transform:T(d)},{transform:T(0)}],o);
  watchMv=[a].concat(["actionBar","tabs"].map(id=>$(id).animate([{transform:T(-d)},{transform:T(0)}],o)));
  a.finished.then(()=>{ C.remove("wmove"); ed.style.removeProperty("--w-fill"); },()=>{});
}
/* updateFab (hud.js) says whenever the robot sets off or stops */
function wedWatchSync(live){
  if(live||planDance){ clearTimeout(watchT); watchT=0; return; }        // it stands: the sheet goes away by itself (planDone)
  if(watchT||!$("editor").classList.contains("watch"))return;
  const up=()=>{ watchT=0;
    /* a step's own cheer is still being read (firststeps.js) */
    if(typeof fsCheerT!=="undefined"&&fsCheerT){ watchT=setTimeout(up,300); return; }
    wedWatch(false); };
  watchT=setTimeout(up,WATCH_REST);
}
(function(){
  const ed=$("editor"); if(!ed)return;
  for(const id of ["blocksTab","rulesTab","pyTab","tabs"])
    if($(id))$(id).addEventListener("click",e=>{ if(ed.classList.contains("watch")&&!e.target.closest(".pl-see"))wedWatch(false); },true);
  /* it opens at the size a program is written at, whatever it left as, and
     full size is full size. Checked before it is changed: taking a class off
     that is not there is a mutation too (v5-ui.js, focus) */
  let was=false;
  new MutationObserver(()=>{
    const C=ed.classList, open=C.contains("open");
    if(C.contains("watch")&&((open&&!was)||C.contains("max")||C.contains("mg")))C.remove("watch");
    if(open&&!was&&!siteBot&&C.contains("site"))C.remove("site");       // the size a drawing left it (planRoomy)
    was=open;
  }).observe(ed,{attributes:true,attributeFilter:["class"]});
})();

/* ---------------- where a 🚶 Walk To goes ----------------
   render.js calls this under the robots, every frame the editor is open
   on the world. The nearest one is looked up at most four times a second
   (the same search the robot itself will make, walkNearest). */
const WED_NEAR={tree:["the nearest tree","העץ הקרוב"],rock:["the nearest rock","הסלע הקרוב"],
  iron:["the nearest iron","הברזל הקרוב"],crystal:["the nearest crystal","הקריסטל הקרוב"],
  water:["the nearest water","המים הקרובים"],market:["the market","השוק"],home:["home","הבית"],
  chest:["the nearest chest","התיבה הקרובה"],site:["the build site","אתר הבנייה"],
  gift:["the nearest treasure","האוצר הקרוב"],"next bed":["the next bed","הערוגה הבאה"],belt:["the belt","המסוע"],
  mailbox:["the mailbox","תיבת הדואר"],"red crate":["the red crate","הארגז האדום"],"blue crate":["the blue crate","הארגז הכחול"],
  "yellow crate":["the yellow crate","הארגז הצהוב"],"green crate":["the green crate","הארגז הירוק"],"purple crate":["the purple crate","הארגז הסגול"]};
let wedAimCache={k:"",at:0,p:null};
function wedAimBlock(){
  if(!wedOn())return null;
  const ed=$("editor"); if(!ed||!ed.classList.contains("open")||ed.classList.contains("max"))return null;
  const r=R(); if(!r||r.running)return null;
  /* on the 🐍 tab nothing on screen is "this block", nor on 📜 Rules
     unless a rule is open there; while a new block is being chosen,
     neither is the last one */
  if(!wedPickIsOpen()&&$("blocksTab").style.display==="none"&&!(typeof rulesEditing==="function"&&rulesEditing()))return null;
  if(wedPickIsOpen()&&wedMode!=="tgt")return null;
  const ok=b=>b&&(b.t==="goNear"||b.t==="faceNearest")&&!b.src&&b.opt;
  if(wedMode==="tgt"&&wedFor!=null){ const b=byUid(curList(),wedFor); if(ok(b))return b; }
  if(ok(selBlock)&&byUid(curList(),selBlock.uid))return selBlock;
  if(wedAimUid!=null){ const b=byUid(curList(),wedAimUid); if(ok(b))return b; }
  return null;
}
let wedAimNow=null;   // what wedAimDraw drew this frame, for wedAimLabel
function wedAimDraw(t){
  wedAimNow=null;
  const b=wedAimBlock(); if(!b)return;
  const r=R(), k=r.x+","+r.y+","+b.opt;
  if(k!==wedAimCache.k||t-wedAimCache.at>250){
    let p=null;
    const bed=r.bed;                       // a look at the next bed is not a step to it
    try{ const L=b.t==='goNear'?aimWalk(r,b.opt):findNearestList(r,b.opt,1)[0]; p=L?{x:L.x,y:L.y}:null; }catch(_){}
    r.bed=bed;
    wedAimCache={k,at:t,p};
  }
  const p=wedAimCache.p; if(!p)return;
  const ax=(r.rx+.5)*TILE, ay=(r.ry+.5)*TILE-liftAt(r.rx,r.ry), bx=(p.x+.5)*TILE, by=(p.y+.5)*TILE-liftOf(p.x,p.y);
  ctx.save();
  ctx.lineCap="round";
  ctx.strokeStyle="rgba(255,214,107,.95)";ctx.lineWidth=3.5;
  ctx.setLineDash([9,9]);ctx.lineDashOffset=-t/45;
  ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
  ctx.setLineDash([]);
  const k2=Math.sin(t/260);
  ctx.lineWidth=4;ctx.strokeStyle="#ffd66b";
  ctx.beginPath();ctx.arc(bx,by,TILE*.62+k2*2,0,6.2832);ctx.stroke();
  ctx.globalAlpha=.16;ctx.fillStyle="#ffd66b";
  ctx.beginPath();ctx.arc(bx,by,TILE*.62+k2*2,0,6.2832);ctx.fill();
  ctx.restore();
  wedAimNow={opt:b.opt,bx,by};
}
/* the name, on a pill under the ring. The canvas is never translated, so
   it carries both languages itself; the place's picture is the world's
   own art (sprite), not the device's emoji font. */
function wedAimLabel(){
  const a=wedAimNow; if(!a)return;
  const he=typeof lang!=="undefined"&&lang==="he";
  const txt=(WED_NEAR[a.opt]||[a.opt,a.opt])[he?1:0];
  ctx.save();
  ctx.font="700 13px Fredoka, system-ui, sans-serif";
  const ic=16, tw=ctx.measureText(txt).width, w=tw+ic+26, h=24, lx=a.bx-w/2, ly=a.by+TILE*.66+4;
  ctx.fillStyle="rgba(30,22,52,.92)";
  rr(ctx,lx,ly,w,h,12);ctx.fill();
  const em=TGT_EM[a.opt];
  if(em&&typeof sprite==="function"){
    const sp=sprite(em,ic);
    ctx.drawImage(sp,(he?lx+w-10-ic:lx+10)+ic/2-sp.lw/2,ly+h/2-sp.lw/2,sp.lw,sp.lw);
  }
  ctx.fillStyle="#fff";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillText(txt,he?lx+10+tw/2:lx+10+ic+6+tw/2,ly+h/2+1);
  ctx.restore();
}
