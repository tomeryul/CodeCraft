"use strict";
/* =====================================================================
   👣 First steps — a new player's first hour in the open world
   ---------------------------------------------------------------------
   The Academy is a guided room; the world after it was a field with a
   sentence. Walked with real taps on a phone (2026-12-22), this is where a
   new player was lost, and what each part here is for:

     - the coach stopped at the first ▶, before the first wood and the
       first coin, and every later step was a toast gone in two seconds,
       with four taps still to make. So THE STEP STANDS IN THE EDITOR
       (#fsGoal): what to do, the blocks it takes, a ✓ on each one that is
       in, and one soft pulse on the next thing to tap;
     - the program was written and then a loop was unlocked, and the only
       way to get four blocks into it was to drag them one by one. An empty
       loop or ❓ If offers THE BLOCKS NEXT TO IT ("Put the 4 blocks above
       inside", world-editor.js wedScoops);
     - "Do it again — with a loop" was done the moment an EMPTY loop was
       dropped in, so nobody saw a robot work on its own — the idea the
       whole game is about. It is done when a robot starts its second round;
     - the second robot, the biggest thing bought so far, arrived with no
       program and nobody said so. It says so itself, and offers the first
       one's (fsWelcome).

   It is advice, not a lock: every step is done by what HAPPENS in the
   world (a log in the bag, a coin, a second round, a full bag sold),
   whatever blocks it was done with, and nothing here ever writes the
   program without a tap. A player past these steps never sees any of it.
   ===================================================================== */
const FS_STEPS={chop:1,sell:1,loop:1,full:1};
/* what each gathering block works on: a 🪓 at a rock is a swing at nothing */
const FS_GET={chop:["tree"],mine:["rock","iron","crystal"],scoop:["water"],collect:["tree","rock","iron","crystal","water"]};
const FS_PUT={drop:1,sellAll:1};
const FS_NODE={tree:1,rock:1,iron:1,crystal:1,water:1};
const fsMarket=b=>b.t==="goNear"&&b.opt==="market";
const fsToSite=b=>b.t==="goNear"&&b.opt==="site";
const fsFullIf=b=>b.t==="if"&&typeof b.cond==="string"&&condBase(b.cond)==="bagFull";
const fsLoop=b=>!!WED_LOOPS[b.t];
function fsAny(list,f){ return (list||[]).some(b=>f(b)||fsAny(b.body,f)||fsAny(b.els,f)); }
/* the program as it reads, top to bottom, whatever is inside what */
function fsFlat(list,out){
  out=out||[];
  for(const b of list||[]){ out.push(b); fsFlat(b.body,out); fsFlat(b.els,out); }
  return out;
}
/* where the first (or the last) block that f says yes to stands: the block
   that owns its list, which of its lists, and its place in it */
function fsFind(list,f,last,owner,which){
  let hit=null;
  for(let i=0;i<(list||[]).length;i++){
    const b=list[i];
    const at=f(b)?{owner:owner==null?null:owner,which:which||null,i,b}
      :fsFind(b.body,f,last,b.uid,"body")||fsFind(b.els,f,last,b.uid,"els");
    if(at){ hit=at; if(!last)return hit; }
  }
  return hit;
}

/* ---------------- the step, and the blocks it takes ----------------
   The journey's own next step (journey.js), while it is one that is written
   in the code editor. */
function fsNow(){
  if(typeof journeyStep!=="function"||!wedOn()||edTarget!=="main")return null;
  const s=journeyStep();
  if(s)return FS_STEPS[s.id]?s:null;
  const v=fsSite(); return v&&!v.make&&!fsBringer()?v:null;
}
/* The two steps after them are not written in the editor, but it is where the
   player stands when they come: the robot is at work under it, and the bar
   that asks for them is behind it. The strip says the step and is the way
   there; how the coins or the order are doing is on it. */
const FS_AWAY={robot2:1,order:1};
function fsAway(){
  if(typeof journeyStep!=="function"||!wedOn()||edTarget!=="main")return null;
  const s=journeyStep();
  if(s)return FS_AWAY[s.id]?s:null;
  const v=fsSite(); return v&&(v.make||fsBringer())?v:null;
}
/* The village's first building is the last thing the strip asks for. The
   program the journey ends with SELLS, and the site stood there at 0/30 with
   a toast saying what to add. It is the first time a program is changed
   rather than written: the 🏪 in one robot's 🚶 Walk To becomes a 🏗️. Once a
   robot is bringing, the strip only counts, and when everything is there it
   is the way to the making of the building (village.js villageMake). */
function fsSite(){
  if(typeof villageState!=="function"||typeof villageStep!=="function")return null;
  const v=villageState();
  if(!v.open||v.n||(v.ready&&!villageCanMake()))return null;
  const s=villageStep(); if(s)s.id="site";
  return s;
}
/* a program that goes to the site and puts down what it carries there */
function fsBrings(list){
  let at=false;
  for(const b of fsFlat(list)){
    if(b.t==="goNear"||b.t==="goHome")at=fsToSite(b);
    else if(at&&b.t==="drop")return true;
  }
  return false;
}
const fsBringer=()=>robots.some(r=>(r.running||r!==R())&&fsBrings(r.program));
/* still learning to write in the world: 🧩 Code opens on 🧩 Blocks for them
   (rules.js), not on 📜 Rules, which they have never seen */
function fsEarly(){ return !!fsNow(); }
/* Does the program do it, in an order that can work? Read top to bottom:
   the walk before the axe, the axe that fits what it walked to, the selling
   after both. Inside a loop the round comes again, so order is free. */
function fsReads(){
  const p=curList(), L=fsFlat(p), looped=fsAny(p,fsLoop);
  const walks=b=>b.t==="goNear"&&(FS_NODE[b.opt]||!!b.src), gets=b=>!!FS_GET[b.t];
  const o={walk:L.some(walks),got:false,wrong:null,market:false,put:false};
  let at=null, early=null, met=false;
  for(const b of L){
    if(walks(b)){ at=b; continue; }
    if(gets(b)){
      if(!at){ early=b; continue; }
      if(at.src||FS_GET[b.t].indexOf(at.opt)>=0){ o.got=true; met=true; }
      else if(!o.wrong)o.wrong={b,walk:at};
      continue;
    }
    if(fsMarket(b)||b.t==="goHome"){ if(met||looped)o.market=true; at=null; continue; }
    if(FS_PUT[b.t]&&(o.market||looped))o.put=true;
  }
  if(!o.got&&early&&looped&&o.walk&&!o.wrong)o.got=true;
  if(o.got)o.wrong=null;
  else if(early&&o.walk&&!o.wrong)o.wrong={b:early,first:true};
  return o;
}
/* what the program still needs for a step. A robot whose program does not
   even gather yet (a new one) starts from the first line of the recipe. */
function fsNeeds(id){
  const p=curList(), o=fsReads();
  const chop=[{t:"goNear",opt:"tree",ok:o.walk},{t:"chop",ok:o.got}];
  const sell=[{t:"goNear",opt:"market",ok:o.market},{t:"drop",ok:o.put}];
  if(id==="chop"||!o.got)return chop;
  if(id==="site")return [{t:"goNear",opt:"site",ok:fsAny(p,fsToSite)},{t:"drop",ok:fsBrings(p)}];
  if(id==="sell"||!o.market||!o.put)return sell;
  if(id==="loop")return [
    {t:"forever",ok:fsAny(p,fsLoop)},
    {inside:"Your blocks inside",ok:fsAny(p,b=>fsLoop(b)&&fsAny(b.body,x=>x.t==="goNear"))}];
  return [
    {t:"if",cond:"bagFull",ok:fsAny(p,fsFullIf)},
    {inside:"The selling inside",ok:fsAny(p,b=>fsFullIf(b)&&fsAny(b.body,x=>FS_PUT[x.t]))}];
}
/* A program that has its blocks and still cannot work says why, before the
   robot goes out and comes back with nothing. One sentence, about the block
   that is wrong, and the pulse is on it. */
function fsWrong(){
  const w=fsReads().wrong; if(!w)return null;
  if(w.first)return {t:"Walk first. Then the robot is next to it.",uid:w.b.uid};
  if(w.b.t==="chop")return {t:"🪓 Chop is for trees. Send it to a 🌳.",uid:w.walk.uid,p:"tgt"};
  if(w.b.t==="mine")return {t:"⛏️ Mine is for rocks. A 🌳 needs 🪓 Chop.",uid:w.b.uid};
  return {t:"🪣 Scoop is for water. A 🌳 needs 🪓 Chop.",uid:w.b.uid};
}
/* where a block of the recipe goes: the ❓ If right before the walk to the
   market, the selling after the last block that gathers or walks there, and
   everything else at the end of the program */
function fsSeat(it){
  const p=curList(); let at=null;
  if(it.t==="if"){ at=fsFind(p,fsMarket); if(at)return at; at=fsFind(p,b=>!!FS_GET[b.t],true); }
  else if(it.opt==="market"||it.opt==="site"||it.t==="drop")at=fsFind(p,b=>!!FS_GET[b.t]||fsMarket(b)||fsToSite(b),true);
  return at?{owner:at.owner,which:at.which,i:at.i+1}:{owner:null,which:null,i:p.length};
}
/* the ＋ on that seam, or the big "＋ Add a block" at the end of a list */
function fsSeam(it){
  const s=fsSeat(it), el=document.querySelector('#programEl [data-at="'+wedAt(s.owner,s.which,s.i)+'"]');
  return el&&(el.classList.contains("wgap")?el.firstChild:el);
}

/* ---------------- the strip ----------------
   On the row of undo and redo, whose other half is empty until a program
   has functions. Every word its own element: Hebrew matches whole text
   nodes. A tap on a block of the recipe opens the picker in the right
   place — it shows the way in, it does not do the step. */
let fsSig="", fsPulse=null, fsCheerT=0;
function fsShown(){
  const g=$("fsGoal"), ed=$("editor");
  return !!(g&&!g.hidden&&ed&&ed.classList.contains("open")&&!ed.classList.contains("mg"));
}
const fsEl=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
function fsHead(em,title){
  const t=fsEl("b","fs-t"), i=fsEl("span","fs-em",em); i.setAttribute("aria-hidden","true");
  t.appendChild(i); t.appendChild(fsEl("span",null,title));
  return t;
}
function fsChip(it,go){
  const b=fsEl("button"); b.type="button";
  const D=it.t&&DEFS[it.t];
  b.className="fs-b"+(D?" c-"+D.cat:" fs-in")+(it.ok?" ok":"");
  const pic=(txt,cls)=>{const s=fsEl("span",cls||"ic",txt);s.setAttribute("aria-hidden","true");b.appendChild(s);};
  if(D){
    pic(D.ic); b.appendChild(fsEl("span","wl",D.lbl));
    if(it.opt||it.em)pic(it.em||TGT_EM[it.opt]||"","wt");
    if(it.cond)b.appendChild(fsEl("span","wl",wedSplitEm(COND_LBL[it.cond]).t));
  }else b.appendChild(fsEl("span","wl",it.inside));
  if(it.ok)pic("✓","fs-ok");
  b.disabled=!!it.ok;
  b.addEventListener("click",()=>{ if(typeof sfx==="function")sfx("tap"); go?go():fsGo(it); });
  return b;
}
/* the walk that sells is the one that will bring: its place is changed */
function fsTurn(it){ const m=it&&it.opt==="site"?fsFind(curList(),fsMarket,true):null; return m&&m.b; }
function fsGo(it){
  if(it.inside){ const s=fsTarget(true); if(s)s.click(); return; }
  const m=fsTurn(it);
  if(m){ wedChoose(m,"tgt"); return; }
  const at=fsSeat(it), el=fsSeam(it);
  wedPickAt(at.owner,at.which,at.i,el&&(el.closest(".wgap")||el));
}
function fsRunBtn(){
  const b=fsEl("button","fs-b fs-run"); b.type="button";
  b.innerHTML='<span class="ic" aria-hidden="true">▶</span><span class="wl">Run</span>';
  b.addEventListener("click",()=>{ $("runBtn").click(); });
  return b;
}
function fsCount(s){
  if(s.id==="robot2")return "🪙 "+Math.max(0,Math.min(100,Math.floor(coins)))+"/100";
  if(s.id==="order")return market&&market.order?orderText(market.order):"";
  if(s.make)return villageMade()?"Choose its place":"Make it";
  const st=villageCur(), got=villageState().got||{};
  return Object.keys(st.need).map(k=>resOf(k).em+" "+Math.min(st.need[k],got[k]||0)+"/"+st.need[k]).join("  ");
}
/* 🪙 84/100, then the way to the shop; 🪵 3/16, and the way to the board or
   to the site */
function fsAwayRow(s){
  const row=fsEl("div","fs-r"), rich=s.make||(s.id==="robot2"&&coins>=100);
  const b=fsEl("button","fs-b "+(rich?"fs-run":"fs-in")); b.type="button";
  if(rich)b.innerHTML='<span class="ic" aria-hidden="true">'+(s.make?"🔨":"🛒")+'</span><span class="wl">'+(s.make?fsCount(s):"Shop")+'</span>';
  else b.innerHTML='<span class="wl">'+fsCount(s)+'</span>';
  b.addEventListener("click",()=>{
    if(typeof sfx==="function")sfx("tap");
    if(s.id==="site"&&!s.make)navHome();    // its card stands over the world
    s.go();
  });
  row.appendChild(b);
  return row;
}
function fsSync(){
  let g=$("fsGoal");
  const site=edSite();                               // the robot that builds by a program (plans-ui.js)
  const at=site?null:jobHere();                      // a robot at a place of work in the town (jobs-ui.js)
  const s=site||at?null:fsNow(), w=site||s||at?null:fsAway(), full=site||s||w?null:fbHere();   // 🎒 a bag the site has no use for (fullbag.js)
  const job=full?null:at;
  if(!g){
    const row=document.querySelector("#editor .v5-edrow"); if(!row||!(site||s||w||full||job))return;
    g=fsEl("div"); g.id="fsGoal"; g.hidden=true;
    row.insertBefore(g,row.firstChild);
  }
  if(site){planStripSync(g);return;}
  planStripOff(g);
  if(fsCheerT)return;                       // the ✅ of the last step has its moment
  if(!job)g.classList.remove("job");
  if(w&&fsCount(w)){
    const sig=w.id+fsCount(w)+lang;
    if(sig!==fsSig){
      fsSig=sig; g.hidden=false; g.innerHTML=""; g.classList.remove("done");
      g.appendChild(fsHead(w.em,w.title)); g.appendChild(fsAwayRow(w));
    }
    fsPoint(fsShown()&&!wedPickIsOpen()?g.querySelector(".fs-run"):null);
    return;
  }
  if(full){
    const sig="bag|"+full.name+"|"+fbWhy([full])+lang;
    if(sig!==fsSig){ fsSig=sig; g.hidden=false; g.innerHTML=""; g.classList.remove("done"); fbStrip(g,full); }
    fsPoint(null);
    return;
  }
  if(job){
    const S=jobStripOf(job);
    if(S.sig!==fsSig){ fsSig=S.sig; g.hidden=false; g.innerHTML=""; g.classList.remove("done"); jobStrip(g,job,S); }
    fsPoint(null);
    return;
  }
  if(!s){ if(!g.hidden){g.hidden=true;g.classList.remove("done");fsSig="";} fsPoint(null); return; }
  const need=fsNeeds(s.id), all=need.every(x=>x.ok), run=!!R().running, bad=run?null:fsWrong();
  const sig=[s.id,need.map(x=>(x.t||"in")+(x.opt||"")+(x.ok?1:0)).join(),run&&all?1:0,bad?bad.t:"",lang].join("|");
  if(sig!==fsSig){
    fsSig=sig; g.hidden=false; g.innerHTML=""; g.classList.remove("done");
    g.appendChild(fsHead(s.em,s.title));
    const row=fsEl("div","fs-r"); row.setAttribute("role","status");
    if(run&&all)row.appendChild(fsEl("span","fs-say","Now watch your robot."));
    else if(bad)row.appendChild(fsEl("span","fs-say bad",bad.t));
    else{
      need.forEach((it,i)=>{ if(i)row.appendChild(fsEl("i","fs-a")); row.appendChild(fsChip(it)); });
      if(all){ row.appendChild(fsEl("i","fs-a")); row.appendChild(fsRunBtn()); }
    }
    g.appendChild(row);
  }
  fsPoint(fsTarget());
}
/* the next thing to tap, wherever it is by now: the ＋ the block goes to,
   the block in the picker, the place or the question in its grid, the
   button that takes the blocks in, and at the end ▶ */
function fsTarget(inside){
  const s=fsNow(); if(!s||!fsShown())return null;
  const it=fsNeeds(s.id).find(x=>!x.ok);
  if(!it&&R().running)return null;
  if(wedPickIsOpen()){
    if(wedMode==="tgt")return $("wedGrid").querySelector('.wtile[data-v="'+(it&&it.opt||(s.id==="chop"?"tree":"market"))+'"]');
    if(wedMode==="cond")return $("wedGrid").querySelector('.wtile[data-v="bagFull"]');
    return wedMode==="blocks"&&it&&it.t?$("palette").querySelector('.pblk[data-t="'+it.t+'"]'):null;
  }
  /* on 📜 Rules the program is said another way: the way in is the strip's
     own block (or its ▶) */
  if($("blocksTab").style.display==="none"&&!inside)return $("fsGoal").querySelector(".fs-b:not(.ok)");
  const bad=R().running?null:fsWrong();
  if(bad){
    const row=document.querySelector('#programEl .blk[data-uid="'+bad.uid+'"]');
    return row&&(bad.p?row.querySelector('[data-p="'+bad.p+'"]'):null)||row;
  }
  if(!it)return $("runBtn");
  const turn=fsTurn(it);
  if(turn){ const row=document.querySelector('#programEl .blk[data-uid="'+turn.uid+'"]'); return row&&(row.querySelector('[data-p="tgt"]')||row); }
  if(!it.inside)return fsSeam(it);
  const box=fsFind(curList(),s.id==="loop"?fsLoop:fsFullIf,true);
  return box&&document.querySelector('#programEl .wscoop[data-o="'+box.b.uid+'"]');
}
let fsAt="", fsKey="", fsLast="", fsReveal=0;
function fsPoint(el){
  if(el===fsPulse&&(!el||el.isConnected))return;
  if(fsPulse)fsPulse.classList.remove("fs-next");
  fsPulse=el||null;
  if(el)el.classList.add("fs-next");
  /* A new target is brought into sight, once: ❓ If was under the picker's
     fold, and a pulse nobody sees helps nobody. "The same target" is what it
     points at — the program is drawn again at every change — and it is asked
     on the next frame: closing the picker and then changing the block are
     one tap, with a target of its own in between. */
  const D=el?el.dataset:{}, seam=el&&el.closest("[data-at]");
  fsKey=el?(wedMode||"")+" "+(D.t||D.v||D.o||D.uid||(seam?seam.dataset.at:el.id)):"";
  /* A NEXT tap in the program brings the sheet back up from watching. Not the
     same one drawn again: ▶ on a program that is not done yet is still worth
     watching (world-editor.js wedWatch) */
  if(fsKey){
    if(fsKey!==fsLast&&el.closest("#programEl")&&typeof wedWatch==="function")wedWatch(false);
    fsLast=fsKey;
  }
  if(!fsReveal)fsReveal=requestAnimationFrame(()=>{
    fsReveal=0;
    if(fsKey===fsAt)return;
    fsAt=fsKey; if(fsPulse&&fsPulse.isConnected)wedReveal(fsPulse);
  });
}
/* a step done with the editor open is said where it was asked: the strip
   turns green for a moment, then asks for the next one */
const FS_CHEER={
  chop:"The first log is in the bag!",
  sell:"Your first coins!",
  loop:"Look: it goes again, all by itself.",
  full:"A whole bag in one trip!"
};
function fsCheer(s){
  if(!fsShown())return false;
  const g=$("fsGoal"); clearTimeout(fsCheerT);
  g.innerHTML=""; g.classList.add("done");
  g.appendChild(fsHead("✅",s.title));
  const row=fsEl("div","fs-r"); row.setAttribute("role","status");
  row.appendChild(fsEl("span","fs-say",FS_CHEER[s.id]||"")); g.appendChild(row);
  fsPoint(null);
  fsCheerT=setTimeout(()=>{ fsCheerT=0; fsSig=""; fsSync(); },FS_CHEER_MS);
  return true;
}
const FS_CHEER_MS=2800;

/* ---------------- the moments that are worth a card ----------------
   Over the world, or over its editor when nothing is being picked there: the
   player pressed ▶ in it and is watching. Never over a level or a page. */
const fsOther=()=>[...document.querySelectorAll(".sheet.open,#shopWrap.open")].some(x=>x.id!=="editor");
/* nothing over the world, or over its editor, but what the player is doing */
function fsFree(){ return wedOn()&&!fsOther()&&!document.querySelector("#ccCele,#pwDlg,#shareCard,#askDlg,#oops"); }
const fsWait={};
function fsCard(key,run){
  clearTimeout(fsWait[key]);
  if(!wedOn()||fsOther()||!$("editor").classList.contains("open"))whenCalm(key,run,Infinity,true);
  else if(fsFree()&&!wedPickIsOpen()&&!dragCtx)run();
  else fsWait[key]=setTimeout(()=>fsCard(key,run),700);   // another card, a block being picked or in the hand: after it
}
/* the blocks a card hands over, in their colour (the chips of an island
   region's card, island.js islLearned) */
const fsBlocks=(cat,types)=>'<span class="isl-blks">'+types.map(t=>{const D=DEFS[t];
  return '<span class="isl-blk" style="background:var(--c-'+cat+')"><span>'+D.ic+'</span> <span>'+D.lbl+'</span></span>';}).join("")+'</span>';
function fsOpen(){ if(typeof jEditor==="function")jEditor(); }
function fsParty(){
  if(typeof confetti==="function")confetti();
  if(typeof sfx==="function")sfx("level");
  if(typeof ccFeel==="function")ccFeel("success");
}
/* The first coins: what the whole world is for, and what comes next. After
   the coins have been seen to fly, not over them. */
const FS_SALE_WAIT=1400;
function fsFirstSale(){
  const n=totals.earned;
  setTimeout(()=>fsCard("first:sale",()=>{
    fsParty();
    CC_EXTRAS.celebrate("🏪","YOUR FIRST SALE!","+"+n+" 🪙",
      '<span>Now teach your robot to do it again and again, all by itself. These blocks are yours:</span>'+fsBlocks("loops",["repeat","forever"]),
      "Show me",{onClose:why=>{ if(why==="cta")fsOpen(); }});
  }),FS_SALE_WAIT);
}
/* ❓ If comes when the loop runs, and not a second before the player has
   seen it go round on its own. Whoever found it by themselves is not told. */
const FS_IF_WAIT=9000;
function fsLogic(){
  setTimeout(()=>{
    if(robots.some(r=>fsAny(r.program,b=>b.t==="if")))return;
    fsCard("first:if",()=>{
      fsParty();
      CC_EXTRAS.celebrate("❓","NEW POWER","Your robots can ask!",
        '<span>One log a trip is a lot of walking. Ask first: is the bag full? Only then go and sell.</span>'+fsBlocks("logic",["if"]),
        "Show me",{onClose:why=>{ if(why==="cta")fsOpen(); }});
    });
  },FS_IF_WAIT);
}

/* ---------------- a new robot ----------------
   It stands by the house with an empty program. The card that says so is the
   answer to a tap the player just made (▸ Get), so it is a dialog, and it
   offers the shortest way to the thing worth seeing: two at work. */
function fsSame(from,to){
  applyProg(to,packProg(from));
  if(typeof renderProgram==="function"){renderProgram();renderPy();}
  if(typeof updateUndoBtns==="function")updateUndoBtns();
  saveSoon();
}
/* the robot whose program is worth copying: one at work, the newest first.
   Sent to a place of the town (jobs-ui.js), only one that works there: the
   field's program is no use at the sorting yard. */
function fsModel(nr){
  const at=nr?jobOfRobot(nr):null;
  const l=robots.filter(r=>r!==nr&&r.program&&r.program.length&&(!at||jobOfProg(r)===at));
  return l.filter(r=>r.running).pop()||l.pop()||null;
}
function fsWelcome(nr){
  if(!nr||typeof pwOpen!=="function")return;
  if(typeof navHome==="function")navHome();
  $("shopWrap").classList.remove("open"); $("editor").classList.remove("open");
  selRobot=Math.max(0,robots.indexOf(nr)); selBlock=null; elseSel=null; follow=true;
  updateChips();updateHud();updateFab();updateUndoBtns();renderProgram();renderPy();
  if(typeof robotKeep==="function")robotKeep(nr,"hello",2600);
  const from=fsModel(nr);
  setTimeout(()=>{
    if(robots.indexOf(nr)<0||nr.program.length||mgState)return;
    pwOpen(c=>{
      c.classList.add("fs-new");
      const pic=pwEl("div","fs-pic"), cv=document.createElement("canvas"); pic.appendChild(cv); c.appendChild(pic);
      if(window.CC_SCENE)CC_SCENE.portrait(cv,nr.kind,safeColor(nr.color),104,104);
      c.appendChild(pwEl("div","pw-kick","New on your team"));
      const t=pwEl("div","pw-title",nr.name); t.setAttribute("translate","no"); c.appendChild(t);
      c.appendChild(pwEl("p","pw-how","Hello! I have no program yet. What should I do?"));
      const bs=pwEl("div","pw-btns");
      if(from){
        const b=pwBtn(bs,"pw-go","▶","The same as",()=>{ fsSame(from,nr); startRobot(nr); });
        b.classList.add("fs-as");
        const n=pwEl("span","fs-who",from.name); n.setAttribute("translate","no"); b.appendChild(n);
      }
      pwBtn(bs,from?"pw-alt":"pw-go","🧩","Something new",()=>fsOpen());
      c.appendChild(bs);
    },nr.name);
  },750);
}
/* the same offer inside an empty robot's editor (editor.js emptyMain) */
function fsSameBtn(){
  const from=fsModel(R()); if(!from)return null;
  const b=fsEl("button","fs-same"); b.type="button";
  b.appendChild(fsEl("span",null,"The same as"));
  const n=fsEl("b","fs-who",from.name); n.setAttribute("translate","no"); b.appendChild(n);
  return b;
}
$("programEl").addEventListener("click",e=>{
  if(!e.target.closest||!e.target.closest(".fs-same"))return;
  const r=R(), from=fsModel(r); if(!from)return;
  pushUndo(); fsSame(from,r);
  if(typeof sfx==="function")sfx("snap");
});

/* ---------------- a save from before these steps ----------------
   Rounds and full bags were not counted then: a player whose robots loop
   has seen a loop run, and one with a fleet has sold a full bag. */
function fsLoaded(){
  if(!totals||typeof totals!=="object")return;
  if(totals.laps===undefined)totals.laps=robots.some(r=>hasLoop(r.program))||robots.length>1?1:0;
  if(totals.bags===undefined)totals.bags=(player.orders|0)>0||robots.length>1||totals.earned>=150?1:0;
}

/* once a second, with everything else that watches the world */
const _fsUpdateHud=window.updateHud;
window.updateHud=function(){
  const r=_fsUpdateHud.apply(this,arguments);
  try{ if($("editor").classList.contains("open"))fsSync(); }catch(_){}
  return r;
};
