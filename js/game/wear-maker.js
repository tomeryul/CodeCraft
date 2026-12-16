"use strict";
/* =====================================================================
   Make a piece — the player paints their own hat, outfit or shoes
   ---------------------------------------------------------------------
   A 12×12 grid, sixteen colours and an eraser. That is the whole tool,
   and it is deliberately the whole tool: a free colour picker and a fine
   grid would let a child spend an hour making something that then reads
   as a smudge at 34 pixels tall. Twelve cells is the resolution the robot
   actually renders at, so what you paint is what you get.

   The canvas underneath shows the robot part you are painting onto — the
   body top for a hat, the body square for an outfit, the leg for shoes —
   because "paint in this box" is meaningless without knowing where the
   box sits on the robot.

   Everything a made piece needs lives in js/game/cosmetics.js: the
   palette, the grid decoder and the three body-unit boxes. This file is
   only the sheet.
   ===================================================================== */

/* the working piece: slot, id, name, and the boxes it is made of */
let mkSlot="hat", mkId=null, mkName="", mkColor=0, mkRaf=0, mkPaint=null;
let mkParts=[], mkSel=-1, mkDrag=null;
/* A piece painted before there were boxes. It still renders everywhere it
   is worn (js/game/cosmetics.js keeps the grid painter), but there is no
   brush here any more: what gets built over it replaces it on Save, and
   the Boxes tab says so. */
let mkWasGrid=false;
/* the piece itself is a box too: it has padding, and it can lay its own
   children out instead of letting each of them say where it goes */
let mkRoot={lay:0,pad:0,gap:0,jus:0,ali:0};
/* which token in the code is being edited: {k, i} for the two values an
   element owns, {k, g} for the five the shared rule owns, null for none */
let mkVal=null;
/* Which component has the screen to itself, or null for the whole piece.
   The two screens share every function below — the canvas, the drag, the
   code, the editing strip — because a component screen is not a second
   editor, it is this one with a filter. Only the ids differ, so that both
   sheets can be in the DOM at once. */
let mkFocus=null;
let mkFromStyle=false;   // was the maker opened FROM Style, or straight from the menu?
/* which of the dock's four tabs is showing. A tab switch repaints the
   dock and nothing else, so the canvas is never torn down under the
   player's finger. */
let mkTab="boxes";
/* which Layout row has its sentence open */
let mkLHelp=null;
/* Wide: the canvas gives most of its height to the dock, the way Focus in
   the code sheet drops everything that is not the program. It is this
   screen's own control, not the shared sheet size — a pinned canvas does
   not fit in 56vh — so it is a flag here rather than body.sheets-full, and
   it is remembered for the session. */
let mkWide=false;
const mkRender=()=>renderMaker();
const PART_WORD=["Box","Tile","Pill","Dot"];
/* which pose the preview robot holds. A piece has to be judged on a moving
   robot, not a standing one: a brim that clears the antenna at rest can
   still swing through it on a chop, and shoes only make sense mid-stride. */
let mkPose="idle";
const POSES=[["idle","Idle"],["walk","Walk"],["work","Chop"]];

function myWear(){ if(!player.myWear)player.myWear=[]; return player.myWear; }
function wearOf(slot){ return myWear().filter(p=>p.slot===slot); }
function wearFind(id){ return myWear().find(p=>p.id===id)||null; }
function wearNewId(){
  /* short, lowercase and unique among what this player already has — the
     save's cleaner rejects anything else */
  let id;
  do{ id=CC_WEAR.prefix+Math.random().toString(36).slice(2,9).replace(/[^a-z0-9]/g,"x"); }
  while(wearFind(id));
  return id;
}

/* ---------------- open / close ---------------- */
function makerOpen(slot,id){
  const st=$("style"); mkFromStyle=!!(st&&st.classList.contains("open"));
  mkSlot=(slot==="outfit"||slot==="shoes")?slot:"hat";
  const p=id?wearFind(id):null;
  mkParts=[]; mkSel=-1; mkDrag=null; mkWasGrid=false;
  mkRoot={lay:0,pad:0,gap:0,jus:0,ali:0};
  mkTab="boxes"; mkFocus=null; mkVal=null; mkLHelp=null;
  if(p){
    mkId=p.id; mkName=p.name;
    if(p.kind==="parts"){ mkParts=p.parts.map(q=>({...q}));
      if(p.root)mkRoot=Object.assign(mkRoot,p.root); }
    else mkWasGrid=true;
  }
  else{
    if(wearOf(mkSlot).length>=CC_WEAR.max){
      toast("You already have "+CC_WEAR.max+" of these. Delete one to make another.");
      return;
    }
    /* ⚡ a new piece takes two energy, paid when it is saved (power.js).
       The door asks first, so nobody draws a whole hat they cannot keep;
       repainting a piece you have is free. */
    if(typeof powerNow==="function"&&powerNow()<PW_WEAR){ powerEmpty(PW_WEAR); return; }
    mkId=wearNewId(); mkName="";
  }
  mkColor=0;
  $("style").classList.remove("open");
  renderMaker();
  $("maker").classList.add("open");
  if(typeof sfx==="function")sfx(600,.04);
}
/* Two ways out, and they mean what they mean everywhere else in the app:
   ‹ Back is one step, which from here is Style; ✕ is out to the world, and
   js/game/nav.js already adds that to this sheet's ✕. So the ✕ handler only
   puts the sheet away — it must not also open Style, or Exit would flash a
   screen on its way past. */
function makerExit(){
  CC_WEAR.setDraft(null);
  mkFocus=null; mkVal=null;
  $("maker").classList.remove("open");
}

/* ---------------- wide: more dock, less canvas ---------------- */
function makerWideToggle(){
  mkWide=!mkWide;
  mkWideApply();
  if(typeof sfx==="function")sfx(mkWide?600:520,.04);
  /* the canvas changed size under its own backing store */
  requestAnimationFrame(mkDraw);
}
/* Guarded with contains(): an unconditional classList write queues a
   mutation record, and the i18n observer answering one of those is how
   this screen froze once. */
function mkWideApply(){
  const sh=$("maker"); if(!sh)return;
  if(mkWide&&!sh.classList.contains("wide"))sh.classList.add("wide");
  else if(!mkWide&&sh.classList.contains("wide"))sh.classList.remove("wide");
}
/* The maker is usually opened FROM Style, and closing it went back there
   unconditionally — including when it had been opened straight from the
   menu, which dropped you on a page you were never on. */
function makerClose(){
  const fromStyle=mkFromStyle;
  makerExit();
  if(fromStyle)styleOpen(); else if(typeof hubOpen==="function")hubOpen();
}

/* ---------------- the painting surface ---------------- */
/* The guide is the robot, not a ruler: whatever the piece is worn on is
   drawn faintly under the grid, in the same body units the piece uses, so
   a brim painted on row 8 is a brim that will sit on the body. */
function mkGuide(g,W,H){
  const b=CC_WEAR.box[mkSlot], S=TILE*.72;
  const X=u=>(u-b.x)/b.w*W, Y=u=>(u-b.y)/b.h*H, K=W/b.w;
  g.save();
  g.globalAlpha=.30;
  if(mkSlot==="shoes"){
    g.strokeStyle="#9aa3b5";g.lineWidth=5*K;g.lineCap="round";
    g.beginPath();g.moveTo(X(0),Y(-4));g.lineTo(X(0),Y(0));g.stroke();
  }else{
    g.fillStyle="#9aa3b5";
    rr(g,X(-S/2),Y(-S/2),S*K,S*K,11*K);g.fill();
    if(mkSlot==="hat"){
      /* the antenna, so the player can see what a tall hat has to clear */
      g.strokeStyle="#9aa3b5";g.lineWidth=2.5*K;
      g.beginPath();g.moveTo(X(0),Y(-S/2));g.lineTo(X(0),Y(-S/2-7));g.stroke();
      g.beginPath();g.arc(X(0),Y(-S/2-9),3.5*K,0,7);g.fill();
    }else{
      g.fillStyle="#fff";g.globalAlpha=.22;
      g.beginPath();g.arc(X(-6.5),Y(-3),5*K,0,7);g.moveTo(X(11.5),Y(-3));g.arc(X(6.5),Y(-3),5*K,0,7);g.fill();
    }
  }
  g.restore();
}
function mkDraw(){
  const c=$("mkCanvas"); if(!c)return;
  const W=Math.max(120,Math.round(c.clientWidth||264)), H=W;
  const d=Math.min(2,window.devicePixelRatio||1);
  if(c.width!==Math.round(W*d)){c.width=Math.round(W*d);c.height=Math.round(H*d);}
  const g=c.getContext("2d");
  g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);
  mkGuide(g,W,H);
  /* the canvas shows the piece the way the robot will wear it, in the
     same body units the piece is stored in */
  const b=CC_WEAR.box[mkSlot], k=W/b.w;
  g.save();
  g.setTransform(d*k,0,0,d*k,-b.x*k*d,-b.y*k*d);
  CC_WEAR.parts(g,mkSlot,mkParts,mkFocus,mkRoot,true);
  g.restore();
  mkHandles(g,W,H);
}
/* Where the boxes actually landed. Everything that has to agree about a
   box's position — the paint, the drag, the overlay — reads this one
   answer, so they cannot disagree. */
function mkLayout(){ return CC_WEAR.layout(mkParts,mkRoot); }
/* the content box a part's own numbers are measured against: its holder's,
   or the piece's */
function mkHolderBox(L,i){
  const p=mkParts[i]; if(!p)return L.rootContent;
  if(p.pin==null)return L.rootContent;
  const at=mkParts.findIndex(q=>q.pid===p.pin);
  return (at>=0&&L.content[at])?L.content[at]:L.rootContent;
}
function mkHolderBoxObj(i){
  const p=mkParts[i]; if(!p||p.pin==null)return mkRoot;
  return mkParts.find(q=>q.pid===p.pin)||mkRoot;
}
const mkFlows=o=>(CC_WEAR.lay[CC_WEAR.field(o,"lay")]||"free")!=="free";

/* The box model, drawn the way devtools draws it: margin, border, padding,
   content, out from the middle. It is the single picture that makes CSS
   click, and it costs four rectangles. The container's centre lines are
   drawn with it, because "is this centred" is the question the whole
   layout section exists to answer. */
const RING=[["margin","rgba(246,178,107,.30)"],["border","rgba(255,214,107,.32)"],
            ["padding","rgba(147,224,155,.30)"],["content","rgba(120,180,255,.34)"]];
const HANDLE=13;
function mkHandles(g,W,H){
  const p=mkParts[mkSel]; if(!p)return;
  const L=mkLayout(), r=L.rect[mkSel]; if(!r)return;
  const K=W/100;
  const x=r.x*K, y=r.y*K, w=r.w*K, h=r.h*K;
  const rings=CC_WEAR.rings(x,y,w,h,p,K);

  /* the holder's centre lines: what "centre" means for THIS box */
  const hb=mkHolderBox(L,mkSel);
  if(hb){
    g.save();g.setLineDash([3,5]);g.lineWidth=1;g.strokeStyle="rgba(255,255,255,.30)";
    const hx=(hb.x+hb.w/2)*K, hy=(hb.y+hb.h/2)*K;
    g.beginPath();g.moveTo(hx,hb.y*K);g.lineTo(hx,(hb.y+hb.h)*K);g.stroke();
    g.beginPath();g.moveTo(hb.x*K,hy);g.lineTo((hb.x+hb.w)*K,hy);g.stroke();
    g.restore();
  }

  /* each ring as the band between it and the next one in */
  for(let i=0;i<RING.length-1;i++){
    const a=rings[i], b=rings[i+1];
    if(a[3]<=0||a[4]<=0)continue;
    if(Math.abs(a[1]-b[1])<.3&&Math.abs(a[2]-b[2])<.3)continue;
    g.save();
    g.beginPath();g.rect(a[1],a[2],a[3],a[4]);
    g.rect(b[1]+b[3],b[2],-b[3],b[4]);   /* reverse-wound hole */
    g.fillStyle=RING[i][1];g.fill("evenodd");
    g.restore();
  }
  g.setLineDash([5,4]);
  g.strokeStyle="#fff";g.lineWidth=2;g.strokeRect(x,y,w,h);
  g.setLineDash([]);
  /* a box the layout is placing cannot be dragged, so it is not offered a
     grip — the grip is a promise that dragging will do something */
  if(!mkFlows(mkHolderBoxObj(mkSel))){
    g.fillStyle="#ffb830";g.strokeStyle="#241b45";g.lineWidth=2;
    g.beginPath();g.arc(x+w,y+h,HANDLE/2+2,0,7);g.fill();g.stroke();
  }
}
/* one loop for the live preview; it stops itself when the sheet closes, so
   Back and Exit in the shared header need to know nothing about it */
function mkPlay(){
  if(mkRaf)return;
  const step=ts=>{
    mkRaf=0;
    const sheet=$("maker");
    /* the loop feeds every live box that exists and stops when none does */
    const lives=[...document.querySelectorAll("canvas.mk-live")].filter(c=>c.isConnected&&c.clientWidth>0);
    if(!sheet||!sheet.classList.contains("open")||!lives.length){CC_WEAR.setDraft(null);return;}
    CC_WEAR.setDraft({id:mkId,kind:"parts",parts:mkParts,root:mkRoot});
    const r=robots[selRobot]||robots[0];
    for(const cv of (r?lives:[])){
      /* the box is the whole dock, so the robot gets read at a size a
         child can actually judge — it used to be 58 body units in a 132px
         column and looked like a token */
      const w=Math.max(80,Math.round(cv.clientWidth||120));
      const h=Math.max(120,Math.round(cv.clientHeight||220));
      const d=Math.min(2,window.devicePixelRatio||1);
      if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){
        cv.width=Math.round(w*d);cv.height=Math.round(h*d);
      }
      const g=cv.getContext("2d");
      g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
      const wear={hat:r.hat,outfit:r.outfit,shoes:r.shoes};
      wear[mkSlot]=mkId;
      /* A chopping robot is 1.9 body-widths across once the axe is out and
         about 1.6 tall from the light to the sole, so the fit is against
         both — and one size for all three poses, because a robot
         that changes size when you switch pose is a robot you cannot
         compare. Its feet stand near the bottom, so the hat has the room.
         The chop reaches to the right, so the body sits a little left of
         centre on that one. */
      const s2=Math.min(w/1.95,h*.5);
      drawBoardRobot(g,w/2-(mkPose==="work"?s2*.2:0),h*.94-s2*.66,s2,
        "E",safeColor(r.color),false,ts||0,wear,mkPose,r.kind);
    }
    mkRaf=requestAnimationFrame(step);
  };
  mkRaf=requestAnimationFrame(step);
}

/* ================= the sheet, in four regions =================
   head · top · a PINNED stage · a dock with three tabs.

   The whole editor used to be one scrolling column, which meant the canvas
   scrolled away while you edited the code that describes it, and the strip
   that changes a value you just tapped appeared below three screens of
   stylesheet. So the robot and the canvas are pinned, the dock owns the
   only scrollbar, and the inspector is docked to the bottom of it: tapping
   a number now moves nothing.
   ============================================================== */
function renderMaker(){
  /* the lesson watches the piece rather than a Next button, so the check
     belongs wherever the piece is about to be drawn again */
  if(typeof feCheck==="function")feCheck();
  mkWideApply();
  mkHead(); mkStage(); mkDock();
}
/* a tab switch, or a value being chosen, only ever repaints the dock */
function mkDockOnly(){ mkDock(); }

/* ---- head: where you are, and Save ---- */
function mkHead(){
  const el=$("mkCrumb"); if(!el)return;
  el.innerHTML="";
  const crumb=(lab,on,fn)=>{
    const b=document.createElement("button");b.type="button";
    b.className="mk-crumb-b"+(on?" on":"");b.textContent=lab;
    if(fn)b.addEventListener("click",fn); else b.disabled=true;
    el.appendChild(b);
  };
  crumb("."+mkSlot,mkFocus==null,mkFocus==null?null:mkFocusOff);
  if(mkFocus!=null){
    const sep=document.createElement("span");sep.className="mk-crumb-s";sep.textContent="›";
    el.appendChild(sep);
    const names=CC_CODE.classNames(mkParts), n=mkGroupSize(mkFocus);
    crumb("."+(names[mkFocus]||"?")+(n>1?" ×"+n:""),true,null);
  }
  const sv=$("mkSaveBtn");
  if(sv&&!sv.dataset.wired){ sv.dataset.wired="1"; sv.addEventListener("click",mkSave); }
}

/* ---- stage: the canvas and the box-model key. Pinned. ---- */
function mkStage(){
  const el=$("mkStage"); if(!el)return;
  el.innerHTML="";
  const pad=document.createElement("div");pad.className="mk-pad";
  const cc=document.createElement("canvas");cc.id="mkCanvas";pad.appendChild(cc);
  el.appendChild(pad);
  el.appendChild(mkBoxKey());
  /* the lesson sits between the key and the dock, where it is read without
     covering either */
  if(typeof feBanner==="function")el.appendChild(feBanner());
  wireParts(cc);
  requestAnimationFrame(mkDraw);
}

/* ---- dock: three tabs, a scroll area, and the docked inspector ---- */
/* The four tabs sit at the bottom of the sheet, where the code page keeps
   its Blocks / Python / Board — the same row in the same place, so a thumb
   that has learned one screen already knows the other. Outfit is the whole
   robot: what it wears, live, in the three poses the world actually shows. */
const MK_TABS=[["boxes","Boxes"],["code","Code"],["layout","Layout"],["outfit","Outfit"]];
function mkDock(){
  const row=$("mkTabs"), body=$("makerBody"), ins=$("mkInsDock");
  if(!row||!body||!ins)return;
  row.innerHTML="";
  MK_TABS.forEach(([k,lab])=>{
    const b=document.createElement("button");b.type="button";
    b.className="mk-dtab"+(mkTab===k?" on":"");b.textContent=lab;
    b.addEventListener("click",()=>{ if(mkTab===k)return; mkTab=k; mkDockOnly(); });
    row.appendChild(b);
  });

  /* the panel is rebuilt in place, so the scroll has to be put back: a
     keyword three rows down the Layout tab changes which rows exist, and
     losing your place every time you tapped one would make the tab
     unusable for exactly the thing it is for */
  const top=body.scrollTop;
  body.innerHTML="";
  if(mkTab==="code")mkCodePanel(body);
  else if(mkTab==="layout")mkLayoutPanel(body);
  else if(mkTab==="outfit")mkOutfitPanel(body);
  else mkBoxesPanel(body);
  body.scrollTop=top;

  /* nothing on the Outfit tab is a value, so the strip has nothing to say */
  ins.innerHTML="";
  if(mkTab!=="outfit")ins.appendChild(mkInspector());
}

/* ---- Outfit: the robot, wearing everything, in the pose you pick ---- */
function mkOutfitPanel(body){
  const wrap=document.createElement("div");wrap.className="mk-outfit";
  const pv=document.createElement("div");pv.className="mk-prev";
  const pc=document.createElement("canvas");pc.id="mkPrev";pc.className="mk-live";pv.appendChild(pc);
  pv.appendChild(mkPoseRow());
  wrap.appendChild(pv);
  const cap=document.createElement("div");cap.className="mk-cap";
  cap.textContent="worn, live · pick a pose";
  wrap.appendChild(cap);
  body.appendChild(wrap);
  mkPlay();
}

/* the sixteen colours. They recolour the box you have chosen — and a
   colour lives in the shared rule, so every box in that group changes. */
function mkPalette(){
  const pal=document.createElement("div");pal.className="mk-pal";
  const sel=mkParts[mkSel];
  /* -1 first: no colour at all. A box that only holds other boxes is what
     most of a page's divs are, and it should not have to pretend to be
     the colour of whatever is behind it. */
  for(let i=-1;i<CC_WEAR.pal.length;i++){
    const b=document.createElement("button");b.type="button";
    b.className="mk-dot"+(i<0?" none":"")+((!!sel&&sel.c===i)?" on":"");
    if(i<0){ b.textContent="div"; b.setAttribute("aria-label","No colour — just a div"); }
    else{ b.style.background=CC_WEAR.pal[i]; b.setAttribute("aria-label",CC_WEAR.names[i]); }
    b.addEventListener("click",()=>{
      mkColor=i;
      if(mkParts[mkSel]){ mkGroup(p=>{p.c=i;}); mkDraw(); }
      mkDockOnly();
    });
    pal.appendChild(b);
  }
  return pal;
}

/* a section label, the way the design writes them: the name in small
   capitals, and after a dot the one thing worth knowing about it. Two
   spans, so each half reaches the dictionary on its own. */
function mkSec(title,detail){
  const h=document.createElement("div");h.className="mk-sec";
  const t=document.createElement("span");t.className="mk-sect";t.textContent=title;
  h.appendChild(t);
  if(detail){
    /* the dot is its own element: as the first character of a Hebrew
       sentence it went wherever that sentence starts, which is its far
       (right) end — away from the title it was meant to separate */
    const dot=document.createElement("span");dot.className="mk-secd";
    dot.setAttribute("aria-hidden","true");dot.textContent="·";
    const d=document.createElement("span");d.className="mk-secd";
    d.textContent=detail.replace(/^·\s*/,"");
    h.appendChild(dot);h.appendChild(d);
  }
  return h;
}

function mkNameRow(){
  const row=document.createElement("div");row.className="mk-row";
  const lab=document.createElement("span");lab.className="mk-rowlab";
  const focused=mkFocus!=null;
  const names=focused?CC_CODE.classNames(mkParts):null;
  lab.textContent=focused?"Class name":"Piece name";
  row.appendChild(lab);
  if(focused){
    const who=document.createElement("span");who.className="mk-rowsel";
    who.textContent="."+(names[mkFocus]||"");
    row.appendChild(who);
  }
  const nm=document.createElement("input");
  nm.type="text";nm.id="mkName";nm.maxLength=focused?16:18;
  nm.className=focused?"cp-input":"";
  nm.placeholder=focused?"class":"Name it";
  nm.setAttribute("aria-label",focused?"Class name":"Piece name");
  nm.value=focused?(names[mkFocus]||""):mkName;
  nm.addEventListener("input",()=>{
    if(focused){
      const n=CC_CODE.cleanName(nm.value);
      for(const q of mkParts)if(q.cls===mkFocus){ if(n)q.cn=n; else delete q.cn; }
      mkHead(); mkCodeRefresh();
    }else{ mkName=nm.value; mkCodeRefresh(); }
  });
  row.appendChild(nm);
  return row;
}
/* Save lives in the header; what is left down here is the one destructive
   action, which does not belong next to it */
function mkPieceActs(){
  const acts=document.createElement("div");acts.className="mk-acts";
  if(wearFind(mkId)){
    const del=document.createElement("button");del.type="button";del.className="mk-btn danger";
    del.textContent="Delete this piece";
    del.addEventListener("click",mkDelete);
    acts.appendChild(del);
  }
  return acts;
}

/* ---- Boxes: the direct-manipulation tab ---- */
function mkBoxesPanel(body){
  if(mkWasGrid){
    const hint=document.createElement("div");hint.className="mk-hint mk-was";
    hint.textContent="This one was painted. The boxes you build here take its place when you save.";
    body.appendChild(hint);
  }
  mkBuildUI(body);
  body.appendChild(mkNameRow());
  body.appendChild(mkPieceActs());
}

/* ---- Code: the stylesheet, with the canvas still above it ---- */
function mkCodePanel(body){
  body.appendChild(mkCodeBlock());
}

/* ================= Layout: the rule, asked as questions =================
   The Code tab shows the stylesheet. This tab used to show the same
   declarations as a list — thirteen rows in the order a stylesheet writes
   them — and a child looking for "how do I put this inside that" found it
   at the bottom, under rotate. A stylesheet's order is not a person's.

   So the rule is asked the way a person asks it, one card per question:

     Where          inside what, and where in it
     Size           how wide, how tall
     Shape          the corners, the turn
     Space around   padding · border · margin — the box model
     Boxes inside   how it arranges what it holds
     The piece      the box every other box is inside

   A card folded shows its values in its header, so the whole rule is
   readable at a glance and only the card being edited is open. A number
   is a slider with a −/+ either side: the slider is the rough move, the
   buttons the exact one, and the value is on the card whichever you use.

   Nothing here is a new capability. Every row writes through the same
   rules the code block does — left and top belong to the element, and
   everything else to the class, so a change lands on every box wearing it.
   ===================================================================== */

/* which cards are open. Where and Size to begin with: the first two
   questions anyone asks of a box they just made. */
const mkSecOpen={where:true,size:true};
/* which row has its sentence open. A value you can change and cannot name
   is a slider, so every property is a button that says what it does. */
function mkLTipRow(host,key,tip){
  if(mkLHelp!==key||!tip)return;
  host.appendChild(mkTip(tip));
}

/* one card: a header that says what the question is and what the answer
   currently is, and a body that opens under it */
function mkCard(body,key,icon,title,meaning,summary){
  const open=!!mkSecOpen[key];
  const card=document.createElement("section");card.className="mk-lgrp"+(open?" open":"");
  card.dataset.sec=key;
  const h=document.createElement("button");h.type="button";h.className="mk-lgh";
  h.setAttribute("aria-expanded",open?"true":"false");
  const ic=document.createElement("span");ic.className="mk-lgi";ic.textContent=icon;
  h.appendChild(ic);
  const tw=document.createElement("span");tw.className="mk-lgtw";
  const t=document.createElement("span");t.className="mk-lgt";t.textContent=title;
  tw.appendChild(t);
  const m=document.createElement("span");m.className="mk-lgm";m.textContent=meaning;
  tw.appendChild(m);
  h.appendChild(tw);
  /* the values, in the code's own colours, so a folded card is still read */
  const sm=document.createElement("span");sm.className="mk-lgs";
  (summary||[]).forEach(([prop,val])=>{
    const chip=document.createElement("span");chip.className="mk-lgsv";
    const pn=document.createElement("i");pn.textContent=prop;chip.appendChild(pn);
    chip.appendChild(document.createTextNode(String(val)));
    sm.appendChild(chip);
  });
  h.appendChild(sm);
  const cv=document.createElement("span");cv.className="mk-lgv";h.appendChild(cv);
  h.addEventListener("click",()=>{ mkSecOpen[key]=!mkSecOpen[key]; mkDockOnly(); });
  card.appendChild(h);
  const bd=document.createElement("div");bd.className="mk-lgb";
  if(!open)bd.hidden=true;
  card.appendChild(bd);
  body.appendChild(card);
  return bd;
}

/* a row: the property on the first line with its value on the right, the
   control on the second. The property is the button that says what it
   does — a value you can change and cannot name is a slider, not a lesson. */
function mkLRow(host,key,prop,tip,ctrl,valueEl){
  const row=document.createElement("div");row.className="mk-lrow";
  const head=document.createElement("div");head.className="mk-lrh";
  const b=document.createElement("button");b.type="button";
  b.className="mk-lprop"+(mkLHelp===key?" on":"");
  b.textContent=prop;
  b.setAttribute("aria-label",prop+" - what it does");
  b.addEventListener("click",()=>{ mkLHelp=(mkLHelp===key)?null:key; mkDockOnly(); });
  head.appendChild(b);
  if(valueEl)head.appendChild(valueEl);
  row.appendChild(head);
  row.appendChild(ctrl);
  host.appendChild(row);
  mkLTipRow(host,key,tip);
}

/* a number: a slider between − and +. The slider is the rough move, the
   buttons the exact one; the range is the one the canvas drag itself
   produces, so the two ways of editing cannot disagree about what is
   legal. Sliding paints live; letting go is when the lesson checks. */
function mkLNum(host,key,list,k,prop,tip,dot){
  const f=CC_CODE.field[k];
  const now=()=>CC_WEAR.field(list[0],k)|0;
  const v=document.createElement("span");v.className="mk-lval";
  v.textContent=now()+f.unit;
  const box=document.createElement("div");box.className="mk-lctl";
  const write=(next,settle)=>{
    next=Math.max(f.lo,Math.min(f.hi,next|0));
    const cur=now(); if(next===cur)return;
    for(const q of list)q[k]=next;
    v.textContent=next+f.unit;
    rng.value=next;
    mkDraw(); mkCodeRefresh(); mkInsRefresh();
    if(settle){
      if(typeof sfx==="function")sfx(620,.02);
      if(typeof feCheck==="function"&&feCheck())mkRender();
    }
  };
  const step=(d,txt)=>{
    const b=document.createElement("button");b.type="button";b.className="mk-lb";
    b.textContent=txt;b.setAttribute("aria-label",(prop||f.prop)+" "+txt);
    b.addEventListener("click",()=>write(now()+d,true));
    box.appendChild(b);
  };
  /* a plain hyphen, not U+2212: js/ui-icons.js swaps the typographic minus
     for an SVG glyph, which would leave one button an icon and its twin
     across the value plain text */
  step(-f.step,"-");
  const rng=document.createElement("input");rng.type="range";rng.className="mk-rng";
  rng.min=f.lo;rng.max=f.hi;rng.step=f.step;rng.value=now();
  rng.setAttribute("aria-label",prop||f.prop);
  rng.addEventListener("input",()=>write(+rng.value,false));
  rng.addEventListener("change",()=>{
    if(typeof sfx==="function")sfx(620,.02);
    if(typeof feCheck==="function"&&feCheck())mkRender();
  });
  box.appendChild(rng);
  step(f.step,"+");
  /* the property name carries the colour the canvas paints that ring in,
     so padding on the card and padding on the picture are the same green */
  let label=prop||f.prop;
  const valueEl=v;
  const dotEl=dot?(()=>{const i=document.createElement("i");i.className="mk-ldot";i.style.background=dot;return i;})():null;
  mkLRow(host,key,label,tip||f.tip,box,valueEl);
  if(dotEl){ const pb=host.querySelector('.mk-lrow:last-of-type .mk-lprop'); if(pb)pb.insertBefore(dotEl,pb.firstChild); }
}

/* a keyword is not a range — it is a short list of words, and the words
   themselves are the buttons. `display` decides whether left and top exist
   at all, so a keyword rebuilds the screen rather than repainting a value. */
function mkLKw(host,key,list,k,prop,tip,labels){
  const K=CC_CODE.keyword[k];
  const cur=CC_WEAR.field(list[0],k);
  const words=labels||K.opts();
  const v=document.createElement("span");v.className="mk-lval kw";v.textContent=words[cur]||"";
  const box=document.createElement("div");box.className="mk-lctl words";
  words.forEach((word,i)=>{
    const b=document.createElement("button");b.type="button";
    b.className="mk-kw"+(cur===i?" on":"");
    b.textContent=word;
    b.addEventListener("click",()=>{
      if(CC_WEAR.field(list[0],k)===i)return;
      for(const q of list)q[k]=i;
      if(typeof sfx==="function")sfx(660,.03);
      mkRender();
    });
    box.appendChild(b);
  });
  mkLRow(host,key,prop||K.prop,tip||K.tip,box,v);
}

/* the sentences that say what this component IS, before any number: how
   many elements wear the class, what it sits in, and what it holds. Three
   text nodes — js/game/i18n.js looks a text node up whole. */
function mkWhat(body,list,one,holder,names){
  const holdCount=mkParts.filter(q=>q.pin===one.pid).length;
  const inName=(one.pin!=null)?"."+(names[holder.cls]||"?"):"."+mkSlot;
  const what=document.createElement("div");what.className="cp-what";
  const line=t=>{const sp=document.createElement("span");sp.textContent=t;what.appendChild(sp);};
  line(list.length===1
    ?"One <div> wears this class."
    :list.length+" <div>s wear this class — one rule paints them all.");
  line("It sits inside "+inName+".");
  line(holdCount===0?"It holds nothing yet."
      :(holdCount===1?"It holds one box.":"It holds "+holdCount+" boxes."));
  body.appendChild(what);
  return holdCount;
}

/* a lesson step that lives on one card unfolds that card, so "give the
   outer box some padding" is not also "and find where padding is" */
const FE_CARD={nest:"where",pad:"space",flex:"inside",center:"inside"};
function mkLayoutPanel(body){
  if(typeof feOn==="function"&&feOn()){
    const st=FE_STEPS[feStep()]; if(st&&FE_CARD[st.id])mkSecOpen[FE_CARD[st.id]]=true;
  }
  const names=CC_CODE.classNames(mkParts);
  const cls=(mkFocus!=null&&mkParts.some(p=>p.cls===mkFocus))
    ?mkFocus:(mkParts[mkSel]?mkParts[mkSel].cls:null);
  if(cls==null){
    const hint=document.createElement("div");hint.className="mk-hint";
    hint.textContent=mkParts.length
      ?"Choose a box in Boxes, and its rule appears here."
      :"Add a box in Boxes first — a rule is always about something.";
    body.appendChild(hint);
    mkLayoutRoot(body);
    return;
  }
  const list=mkParts.filter(p=>p.cls===cls);
  /* left and top belong to ONE element, so they follow the selection; the
     rest of the rule belongs to the class and follows the group */
  const one=(mkParts[mkSel]&&mkParts[mkSel].cls===cls)?mkParts[mkSel]:list[0];
  const holder=(one.pin!=null)?(mkParts.find(q=>q.pid===one.pin)||mkRoot):mkRoot;
  const hf=mkFlows(holder);
  const F=CC_CODE.field, KW=CC_CODE.keyword, fv=(o,k)=>CC_WEAR.field(o,k)|0;

  /* the name, and what it is */
  const head=document.createElement("div");head.className="mk-lname";
  const sel=document.createElement("span");sel.className="mk-lsel";sel.textContent="."+(names[cls]||"");
  head.appendChild(sel);
  body.appendChild(head);
  const holdCount=mkWhat(body,list,one,holder,names);

  /* ---- Where: inside what, and where in it. First, because it is the
     question the whole idea of nesting lives in. ---- */
  const inName=(one.pin!=null)?"."+(names[holder.cls]||"?"):"."+mkSlot;
  const whereSum=hf?[["inside",inName],["placed by",inName]]
                   :[["inside",inName],["left",one.x+"%"],["top",one.y+"%"]];
  const w=mkCard(body,"where","🧭","Where","Inside what, and where in it",whereSum);
  mkLInside(w,cls,names,one);
  if(hf){
    /* its holder lays it out: left and top are not used, and the way to
       move it is on the holder — so offer the holder */
    const note=document.createElement("div");note.className="mk-lnote";
    note.textContent="The box it lives in lays it out, so left and top are not used - justify-content, align-items and its own margin are what move it.";
    w.appendChild(note);
    if(holder!==mkRoot){
      const go=document.createElement("button");go.type="button";go.className="mk-btn mk-lgo";
      go.textContent="Open "+inName;
      go.addEventListener("click",()=>{ mkSecOpen.inside=true; mkFocusOn(holder.cls); });
      w.appendChild(go);
    }
  }else{
    mkLNum(w,"x",[one],"x","left");
    mkLNum(w,"y",[one],"y","top");
    /* Which corner its left and top name. The other half of "where is the
       centre": measuring from the middle instead of the top-left is one
       line of real CSS, and it is the line every front-end developer
       writes. */
    mkLKw(w,"org",list,"org","translate",KW.org.tip,["its top-left","its centre"]);
    const at=document.createElement("div");at.className="mk-instip";
    at.textContent=fv(one,"org")===1
      ?"left and top name its middle — that is translate(-50%, -50%) in the code."
      :"left and top name its top-left corner, the way a browser measures by default.";
    w.appendChild(at);
  }

  /* ---- Size ---- */
  const sz=mkCard(body,"size","📏","Size","How wide and how tall",[["width",one.w+"%"],["height",one.h+"%"]]);
  mkLNum(sz,"w",list,"w","width");
  mkLNum(sz,"h",list,"h","height");

  /* ---- Shape ---- */
  const sh=mkCard(body,"shape","⬜","Shape","The corners, and the turn",[["border-radius",one.r+"%"],["rotate",(one.a|0)+"deg"]]);
  mkLNum(sh,"r",list,"r","border-radius");
  mkLNum(sh,"a",list,"a","rotate");

  /* ---- Space around: the box model, in the canvas's own colours ---- */
  const sp=mkCard(body,"space","📐","Space around","Padding, border and margin - the box model",
    [["padding",fv(one,"pad")+"px"],["border",fv(one,"bw")+"px"],["margin",fv(one,"mg")+"px"]]);
  mkLNum(sp,"pad",list,"pad","padding",null,"#93e09b");
  mkLNum(sp,"bw",list,"bw","border",null,"#ffd66b");
  mkLNum(sp,"mg",list,"mg","margin",null,"#f6b26b");

  /* ---- Boxes inside: how it arranges what it holds ---- */
  const flows=mkFlows(one);
  const inSum=[["display",flows?CC_WEAR.lay[fv(one,"lay")]:"block"]];
  if(flows)inSum.push(["justify",CC_WEAR.jus[fv(one,"jus")]],["align",CC_WEAR.ali[fv(one,"ali")]],["gap",fv(one,"gap")+"px"]);
  const ins=mkCard(body,"inside","🧱","Boxes inside","How it arranges what it holds",inSum);
  if(!holdCount){
    const n=document.createElement("div");n.className="mk-lnote";
    n.textContent="Nothing inside yet. Open another box, set its Inside to this one, and arrange them here.";
    ins.appendChild(n);
  }
  mkLKw(ins,"lay",list,"lay","display");
  if(flows){
    mkLKw(ins,"jus",list,"jus","justify-content");
    mkLKw(ins,"ali",list,"ali","align-items");
    mkLNum(ins,"gap",list,"gap","gap");
  }

  mkLayoutRoot(body);
}

/* Which box this one lives inside. "What I make is inside them" is the
   whole idea of nesting, and it needs one row: the piece, or any box that
   is not this one and not something already inside it. */
function mkLInside(host,cls,names,one){
  const inside=one.pin;
  const v=document.createElement("span");v.className="mk-lval kw";
  v.textContent=(inside==null)?"."+mkSlot:"."+(names[(mkParts.find(q=>q.pid===inside)||{}).cls]||"?");
  const row=document.createElement("div");row.className="mk-lctl words";
  const opt=(lab,pid)=>{
    const b=document.createElement("button");b.type="button";
    b.className="mk-kw"+((pid==null?inside==null:inside===pid)?" on":"");
    b.textContent=lab;
    b.addEventListener("click",()=>{ if(inside!==pid)mkNestInto(pid,cls); });
    row.appendChild(b);
  };
  opt("."+mkSlot,null);
  /* a box may not go inside itself or inside anything it already holds —
     that is what keeps the tree a tree */
  const banned=new Set([cls]);
  mkParts.forEach(q=>{ if(banned.has(q.cls))mkDescend(q.pid).forEach(j=>banned.add(mkParts[j].cls)); });
  const offered=new Set();
  mkParts.forEach(q=>{
    if(banned.has(q.cls)||offered.has(q.cls))return;
    offered.add(q.cls);
    opt("."+names[q.cls],q.pid);
  });
  mkLRow(host,"pin","Inside","Which box this one lives inside. Everything inside a box moves with it, and measures its width and height against it.",row,v);
}

/* The piece itself is a box too — 100px square, the one every other box is
   measured against. Giving it a display is how a whole hat gets laid out
   rather than positioned. */
function mkLayoutRoot(body){
  const F=CC_CODE.field, KW=CC_CODE.keyword, list=[mkRoot], fv=k=>CC_WEAR.field(mkRoot,k)|0;
  const flows=mkFlows(mkRoot);
  const sum=[["display",flows?CC_WEAR.lay[fv("lay")]:"block"],["padding",fv("pad")+"px"]];
  if(flows)sum.push(["gap",fv("gap")+"px"]);
  const g=mkCard(body,"root","🎩","The piece","The box every other box is inside",sum);
  const nm=document.createElement("div");nm.className="mk-lname small";
  const sel=document.createElement("span");sel.className="mk-lsel";sel.textContent="."+mkSlot;
  nm.appendChild(sel);g.appendChild(nm);
  mkLKw(g,"root-lay",list,"lay","display");
  mkLNum(g,"root-pad",list,"pad","padding",null,"#93e09b");
  if(flows){
    mkLNum(g,"root-gap",list,"gap","gap");
    mkLKw(g,"root-jus",list,"jus","justify-content");
    mkLKw(g,"root-ali",list,"ali","align-items");
  }
}

/* ---------------- Build mode: boxes, not cells ----------------
   A part is a box with a position, a size, a corner radius and a colour —
   the five things a CSS rule holds. Position belongs to the element, and
   the other four belong to the class, so changing a colour or a shape
   changes every box in the group. That is not a quirk to work around: it
   is the lesson, and the chip says "×2" so it is never a surprise. */
function mkGroup(fn){
  const sel=mkParts[mkSel]; if(!sel)return;
  for(const p of mkParts)if(p.cls===sel.cls)fn(p);
}
function mkGroupSize(cls){ let n=0; for(const p of mkParts)if(p.cls===cls)n++; return n; }
function mkNewCls(){ let m=-1; for(const p of mkParts)if(p.cls>m)m=p.cls; return m+1; }
function mkNewPid(){ let m=-1; for(const p of mkParts)if(p.pid>m)m=p.pid; return m+1; }
/* a fresh box carries every field, so nothing downstream has to guess what
   a missing one meant */
function mkBox(over){
  return Object.assign({cls:mkNewCls(),pid:mkNewPid(),x:32,y:38,w:36,h:24,
    r:CC_WEAR.rad[1],a:0,c:mkColor<0?0:mkColor,
    pad:0,mg:0,bw:0,bc:15,lay:0,gap:0,jus:0,ali:0,org:0},over||{});
}
function mkAddPart(){
  if(mkParts.length>=CC_WEAR.partMax){ toast("That is as many boxes as one piece can hold."); return; }
  /* a new box joins whatever is open: on a component screen it lands inside
     that component, which is what "add" means while you are looking at one */
  const host=(mkFocus!=null)?mkParts.find(p=>p.cls===mkFocus):null;
  mkParts.push(mkBox(host?{pin:host.pid}:null));
  mkSel=mkParts.length-1;
  mkRender();
  if(typeof sfx==="function")sfx(660,.04);
}
/* the boxes held inside one box, however deep */
function mkDescend(pid,acc){
  acc=acc||[];
  mkParts.forEach((p,i)=>{ if(p.pin===pid){ acc.push(i); mkDescend(p.pid,acc); } });
  return acc;
}
/* Parents come before their children, always: it is what makes a cycle
   impossible and the paint order right. Sending a box to the front takes
   its children with it, and dropping a box lets its children out rather
   than taking them down with it. */
function mkToFront(at){
  const p=mkParts[at], moving=[at].concat(mkDescend(p.pid));
  const set=new Set(moving), keep=[], went=[];
  mkParts.forEach((q,i)=>{ (set.has(i)?went:keep).push(q); });
  mkParts=keep.concat(went);
  mkSel=mkParts.indexOf(p);
}
function mkOrphan(pid){
  for(const q of mkParts)if(q.pin===pid)delete q.pin;
}
function mkBuildUI(body){
  const sel=mkParts[mkSel]||null;
  /* the chips announce themselves by the class they become, because that is
     what they are — and a selector is an identifier, so it stays in English
     the way every identifier in every stylesheet does */
  const cls=CC_CODE.classNames(mkParts);

  /* the boxes, in the order they are drawn: left is behind */
  body.appendChild(mkFocus!=null
    ?mkSec("Boxes","· this component's, back to front")
    :mkSec("Boxes","· back to front, tap twice to open one"));
  const chips=document.createElement("div");chips.className="mk-parts";
  mkParts.forEach((p,i)=>{
    /* a focused component shows its own boxes and nothing else */
    if(mkFocus!=null&&p.cls!==mkFocus)return;
    const b=document.createElement("button");b.type="button";
    b.className="mk-part"+(i===mkSel?" on":"");
    const n=mkGroupSize(p.cls);
    b.innerHTML=((p.c|0)<0?'<span class="pd none">div</span>'
      :'<span class="pd" style="background:'+CC_WEAR.pal[p.c]+'"></span>')+
      (n>1?'<span class="px2">×'+n+'</span>':'');
    b.setAttribute("aria-label","."+cls[p.cls]);
    /* a second tap on the box you already have opens its component — the
       same idiom the Style row uses for a piece you are already wearing */
    b.addEventListener("click",()=>{
      if(i===mkSel&&mkFocus==null){ mkFocusOn(p.cls); return; }
      mkSel=i; mkVal=null; mkRender();
    });
    chips.appendChild(b);
  });
  const add=document.createElement("button");add.type="button";add.className="mk-part add";
  add.innerHTML='<span class="pl">＋</span>';
  add.setAttribute("aria-label","Add a box");
  add.addEventListener("click",mkAddPart);
  chips.appendChild(add);
  body.appendChild(chips);

  if(!sel){
    const hint=document.createElement("div");hint.className="mk-hint";
    hint.textContent="Add a box to start. Drag it to move it, drag its corner to resize it.";
    body.appendChild(hint);
    return;
  }

  /* the corner radius, which is also what the box gets called */
  body.appendChild(mkSec("Shape","· border-radius, shared by the class"));
  const shp=document.createElement("div");shp.className="mk-shapes";
  CC_WEAR.rad.forEach((r,i)=>{
    const b=document.createElement("button");b.type="button";
    b.className="mk-shape"+(sel.r===r?" on":"");b.textContent=PART_WORD[i];
    b.addEventListener("click",()=>{ mkGroup(p=>{p.r=r;}); mkRender(); });
    shp.appendChild(b);
  });
  body.appendChild(shp);

  body.appendChild(mkSec("Colour","· shared by the class"));
  body.appendChild(mkPalette());

  const acts=document.createElement("div");acts.className="mk-acts";
  const btn=(lab,cls,fn)=>{
    const b=document.createElement("button");b.type="button";b.className="mk-btn"+(cls?" "+cls:"");
    b.textContent=lab;b.addEventListener("click",fn);acts.appendChild(b);
  };
  /* Copy is the component button: the twin shares the class, so it shares
     the rule, and only its own left/top says where it stands. */
  btn("Copy","",()=>{ mkCopyPart(mkSel); });
  btn("Front","",()=>{ mkToFront(mkSel); mkRender(); });
  btn("Delete","danger",()=>{
    mkOrphan(mkParts[mkSel].pid);
    mkParts.splice(mkSel,1); mkSel=Math.min(mkSel,mkParts.length-1); mkRender();
    if(typeof sfx==="function")sfx(360,.05);
  });
  body.appendChild(acts);

}

/* Putting a component inside another one. Every box of the group moves,
   because a class is one thing wherever it appears — and the whole group
   has to land after its new parent, or "parents come first" is broken and
   the tree stops being a tree. */
function mkNestInto(pid,cls){
  if(cls==null)cls=mkFocus;
  if(cls==null)return;
  const moving=[];
  mkParts.forEach((q,i)=>{ if(q.cls===cls){ moving.push(i); mkDescend(q.pid).forEach(j=>moving.push(j)); } });
  const set=new Set(moving);
  const went=[], keep=[];
  mkParts.forEach((q,i)=>{ (set.has(i)?went:keep).push(q); });
  for(const q of went)if(q.cls===cls){ if(pid==null)delete q.pin; else q.pin=pid; }
  if(pid==null){ mkParts=went.concat(keep); }
  else{
    /* land directly after the parent's own subtree, so nothing that was
       inside the parent ends up in front of the newcomer by accident */
    let at=keep.findIndex(q=>q.pid===pid);
    if(at<0){ mkParts=keep.concat(went); }
    else{
      at++;
      while(at<keep.length&&mkDescend(pid).length&&keep[at]&&keep[at].pin!=null)at++;
      mkParts=keep.slice(0,at).concat(went,keep.slice(at));
    }
  }
  mkSel=mkParts.findIndex(q=>q.cls===cls);
  mkRender();
  if(typeof sfx==="function")sfx(680,.04);
}

/* A copy shares the class, so it shares the rule — and it takes whatever is
   inside it, because copying an element in HTML copies its children too. */
function mkCopyPart(at){
  const src=mkParts[at];
  if(!src)return;
  const subs=mkDescend(src.pid);
  if(mkParts.length+1+subs.length>CC_WEAR.partMax){
    toast("That is as many boxes as one piece can hold."); return;
  }
  const c={...src}; c.pid=mkNewPid();
  if(c.pin==null)c.x=Math.max(-40,Math.min(140,c.x+Math.round(c.w*.6)));
  mkParts.push(c);
  const map={}; map[src.pid]=c.pid;
  for(const i of subs){
    const q={...mkParts[i]}; q.pid=mkNewPid();
    map[mkParts[i].pid]=q.pid;
    q.pin=map[mkParts[i].pin];
    mkParts.push(q);
  }
  mkSel=mkParts.indexOf(c);
  mkRender();
  if(typeof sfx==="function")sfx(720,.04);
}

/* Drag inside the selected box to move it; drag its corner grip to resize.
   Everything is rounded to whole percent, because whole percent is what
   reads well in the stylesheet underneath. */
function wireParts(c){
  const at=e=>{
    const r=c.getBoundingClientRect();
    return {x:(e.clientX-r.left)/r.width*100, y:(e.clientY-r.top)/r.height*100, w:r.width};
  };
  /* Hit-testing reads the laid-out rectangles, not the raw numbers: a box
     inside a row is nowhere near its own left/top, and a box inside a
     padded parent is inset from them. */
  const hit=q=>{
    const L=mkLayout();
    for(let i=mkParts.length-1;i>=0;i--){
      const p=mkParts[i], r=L.rect[i]; if(!r)continue;
      /* on a component screen the rest of the piece is there to look at,
         not to grab: a stray tap on the hat must not pull the brim */
      if(mkFocus!=null&&p.cls!==mkFocus)continue;
      if(q.x>=r.x&&q.y>=r.y&&q.x<=r.x+r.w&&q.y<=r.y+r.h)return i;
    }
    return -1;
  };
  c.addEventListener("pointerdown",e=>{
    const q=at(e), L=mkLayout(), sr=L.rect[mkSel];
    mkPaint=e.pointerId;
    try{c.setPointerCapture(e.pointerId);}catch(_){}
    e.preventDefault();
    /* the grip wins over everything, including a box sitting on top of it */
    if(sr&&!mkFlows(mkHolderBoxObj(mkSel))){
      const gx=sr.x+sr.w, gy=sr.y+sr.h, near=(HANDLE+9)/q.w*100;
      if(Math.abs(q.x-gx)<near&&Math.abs(q.y-gy)<near){
        mkDrag={mode:"size",ox:q.x-gx,oy:q.y-gy}; return;
      }
    }
    const i=hit(q);
    if(i<0){ if(mkSel!==-1&&mkFocus==null){mkSel=-1;mkRender();} mkDrag=null; return; }
    if(mkFlows(mkHolderBoxObj(i))){
      /* the layout is placing this one. Saying so once beats a drag that
         silently does nothing, and it names the two things that WOULD
         move it. */
      mkDrag=null;
      if(i!==mkSel){ mkSel=i; mkRender(); }
      toast("The layout places this box — change justify-content or its margin.");
      return;
    }
    const r=L.rect[i];
    mkDrag={mode:"move",ox:q.x-r.x,oy:q.y-r.y};
    if(i!==mkSel){ mkSel=i; mkRender(); } else mkDraw();
  });
  c.addEventListener("pointermove",e=>{
    if(mkPaint!==e.pointerId||!mkDrag)return;
    const q=at(e), p=mkParts[mkSel]; if(!p)return;
    /* a box's own numbers are percentages of its holder's content box, so
       that is the space a drag has to be converted into */
    const L=mkLayout(), hb=mkHolderBox(L,mkSel);
    const sx=(hb&&hb.w>0)?hb.w/100:1, sy=(hb&&hb.h>0)?hb.h/100:1;
    if(mkDrag.mode==="move"){
      /* left/top name the box's top-left or its centre, so a drag has to put
         back the half-size the layout took off */
      const off=CC_WEAR.field(p,"org")===1?.5:0;
      p.x=Math.round(Math.max(-40,Math.min(140,(q.x-mkDrag.ox-hb.x)/sx+p.w*off)));
      p.y=Math.round(Math.max(-40,Math.min(140,(q.y-mkDrag.oy-hb.y)/sy+p.h*off)));
    }else{
      /* size belongs to the shared rule, so the whole group grows together */
      const r=L.rect[mkSel];
      const w=Math.round(Math.max(3,Math.min(160,(q.x-mkDrag.ox-r.x)/sx)));
      const h=Math.round(Math.max(3,Math.min(160,(q.y-mkDrag.oy-r.y)/sy)));
      mkGroup(q2=>{q2.w=w;q2.h=h;});
    }
    mkDraw();
  });
  const up=e=>{
    if(mkPaint!==e.pointerId)return;
    mkPaint=null;
    /* the code only has to be right when the finger comes off */
    if(mkDrag){ mkDrag=null; mkCodeRefresh(); }
  };
  c.addEventListener("pointerup",up);
  c.addEventListener("pointercancel",up);
}
/* ---------------- editing a value in the code ----------------
   The token you tapped names what it writes to, so the same strip serves
   every one of them: steppers for a number, the palette for a colour, a
   text field for the selector. Selecting a token also selects its box on
   the canvas, because "which one is this?" is the first question. */
/* what a chosen token writes to: one element, a whole group, or the piece
   itself — the three scopes a CSS declaration can belong to here */
function mkValParts(){
  if(!mkVal)return [];
  if(mkVal.g==="root")return [mkRoot];
  if(mkVal.i!=null){ const p=mkParts[mkVal.i]; return p?[p]:[]; }
  return mkParts.filter(p=>p.cls===mkVal.g);
}
function mkPick(v){
  if(v.k==="name"){
    if(mkFocus!==v.g){ mkFocusOn(v.g); return; }
    const n=$("mkName"); if(n){ n.focus(); n.select&&n.select(); }
    return;
  }
  mkVal=(mkVal&&mkVal.k===v.k&&mkVal.i===v.i&&mkVal.g===v.g)?null:v;
  if(mkVal&&mkVal.g!=="root"){
    const at=mkVal.i!=null?mkVal.i:mkParts.findIndex(p=>p.cls===mkVal.g);
    if(at>=0)mkSel=at;
  }
  mkRender();
  }
const mkValNow=(o,k)=>CC_WEAR.field(o,k)|0;
function mkNudge(d){
  const f=CC_CODE.field[mkVal.k]; if(!f)return;
  const list=mkValParts(); if(!list.length)return;
  const now=mkValNow(list[0],mkVal.k);
  const next=Math.max(f.lo,Math.min(f.hi,now+d));
  if(next===now)return;
  for(const p of list)p[mkVal.k]=next;
  mkDraw(); mkCodeRefresh(); mkInsRefresh();
  if(typeof feCheck==="function"&&feCheck())mkRender();
  if(typeof sfx==="function")sfx(620,.02);
}
function mkInsRefresh(){
  const v=$("mkInsVal"); if(!v||!mkVal)return;
  const f=CC_CODE.field[mkVal.k], list=mkValParts();
  if(f&&list.length)v.textContent=mkValNow(list[0],mkVal.k)+f.unit;
}
/* the sentence for whatever is being edited — a value you can change and
   cannot name is a slider, not a lesson */
function mkTip(text){
  const t=document.createElement("div");t.className="mk-instip";t.textContent=text||"";
  return t;
}
function mkInspector(){
  const wrap=document.createElement("div");wrap.className="mk-inswrap";
  const box=mkInspectorStrip();
  if(!box.hidden){
    const x=document.createElement("button");x.type="button";x.className="mk-insx";
    x.textContent="✕";x.setAttribute("aria-label","Done with this value");
    x.addEventListener("click",()=>{ mkVal=null; mkRender(); });
    box.appendChild(x);
  }
  wrap.appendChild(box);
  if(!box.hidden&&mkVal){
    const KW=CC_CODE.keyword[mkVal.k], f=CC_CODE.field[mkVal.k];
    const tip=(KW&&KW.tip)||(f&&f.tip)||CC_CODE.colTip[mkVal.k]||"";
    if(tip)wrap.appendChild(mkTip(tip));
  }else wrap.hidden=true;
  return wrap;
}
function mkInspectorStrip(){
  const box=document.createElement("div");box.className="mk-ins";box.id="mkIns";
  if(!mkVal||!mkValParts().length){ box.hidden=true; return box; }
  const f=CC_CODE.field[mkVal.k], list=mkValParts(), p=list[0];
  if(!p){ box.hidden=true; return box; }

  /* a keyword is not a range — it is a short list of words, so the strip
     offers the words. This is how flexbox is reachable at all: nothing on
     the canvas can say "justify-content". */
  const KW=CC_CODE.keyword[mkVal.k];
  if(KW){
    const lab=document.createElement("span");lab.className="mk-inslab";lab.textContent=KW.prop;
    box.appendChild(lab);
    const row=document.createElement("div");row.className="mk-inskw";
    KW.opts().forEach((word,v)=>{
      const b=document.createElement("button");b.type="button";
      b.className="mk-kw"+(CC_WEAR.field(p,mkVal.k)===v?" on":"");
      b.textContent=word;
      b.addEventListener("click",()=>{ for(const q of list)q[mkVal.k]=v; mkRender(); });
      row.appendChild(b);
    });
    box.appendChild(row);
    return box;
  }

  if(mkVal.k==="c"||mkVal.k==="bc"){
    const lab=document.createElement("span");lab.className="mk-inslab";
    lab.textContent=mkVal.k==="bc"?"border-color":"background";
    box.appendChild(lab);
    const row=document.createElement("div");row.className="mk-inspal";
    /* the background can be none; a border colour cannot (a border with
       no colour is no border, and that is what border: 0px is for) */
    for(let i=(mkVal.k==="c"?-1:0);i<CC_WEAR.pal.length;i++){
      const b=document.createElement("button");b.type="button";
      b.className="mk-insdot"+(i<0?" none":"")+(CC_WEAR.field(p,mkVal.k)===i?" on":"");
      if(i<0){ b.textContent="div"; b.setAttribute("aria-label","No colour — just a div"); }
      else{ b.style.background=CC_WEAR.pal[i]; b.setAttribute("aria-label",CC_WEAR.names[i]); }
      b.addEventListener("click",()=>{
        const k=mkVal.k;
        for(const q of list)q[k]=i;
        if(k==="c")mkColor=i;
        mkRender();
      });
      row.appendChild(b);
    }
    box.appendChild(row);
    return box;
  }

  if(!f){ box.hidden=true; return box; }
  const lab=document.createElement("span");lab.className="mk-inslab";lab.textContent=f.prop;
  box.appendChild(lab);
  const step=(d,txt)=>{
    const b=document.createElement("button");b.type="button";b.className="mk-step";
    b.textContent=txt;b.setAttribute("aria-label",f.prop+" "+txt);
    b.addEventListener("click",()=>mkNudge(d));
    box.appendChild(b);
  };
  /* a plain hyphen, not U+2212: js/ui-icons.js swaps the typographic minus
     for an SVG glyph, which would leave one button an icon and its twin
     across the value plain text */
  step(-f.big,"-"+f.big); step(-f.step,"-1");
  const v=document.createElement("span");v.className="mk-insval";v.id="mkInsVal";
  v.textContent=mkValNow(p,mkVal.k)+f.unit;
  box.appendChild(v);
  step(f.step,"+1"); step(f.big,"+"+f.big);
  return box;
}

/* The code on screen is valid on its own: a div and a stylesheet that work
   in any HTML file. Copying it out is the shortest path from this game to a
   real browser, so it is one button. */
function mkCopy(){
  const src=CC_CODE.code({name:mkName||"my piece",parts:mkParts},mkSlot,mkFocus);
  const done=()=>toast("Copied! Paste it into an HTML file to see it in a browser.");
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(src).then(done).catch(()=>mkCopyFallback(src,done));
  }else mkCopyFallback(src,done);
}
function mkCopyFallback(src,done){
  try{
    const ta=document.createElement("textarea");
    ta.value=src;ta.style.cssText="position:fixed;left:-9999px;top:0";
    document.body.appendChild(ta);ta.select();
    const ok=document.execCommand&&document.execCommand("copy");
    ta.remove();
    if(ok)done(); else toast("Could not copy — select the code and copy it by hand.");
  }catch(_){ toast("Could not copy — select the code and copy it by hand."); }
}

/* which rule a token belongs to: a class id, or the piece itself. The
   piece's own tokens carry the word "root", and a unary plus turns that
   into NaN — which is how the .hat rule's padding and display sat there
   as chips that opened nothing. */
function mkTokGroup(b){
  const g=b.dataset.g;
  if(g==null)return null;
  return g==="root"?"root":+g;
}

/* `el` is passed while the block is still being assembled: getElementById
   cannot find a <pre> that is not in the document yet, and the first fill
   happens before the caller appends it. */
function mkCodeRefresh(el){
  const pre=el||$("mkCode"); if(!pre)return;
  pre.innerHTML=CC_CODE.html({name:mkName||"my piece",parts:mkParts},mkSlot,mkFocus);
  /* the click handler lives on <pre>, so replacing its children keeps it —
     only the mark on the chosen token has to be put back */
  if(!mkVal)return;
  for(const b of pre.querySelectorAll(".val")){
    if(b.dataset.k!==mkVal.k)continue;
    const i=b.dataset.i!=null?+b.dataset.i:null, g=mkTokGroup(b);
    if(i===mkVal.i&&g===mkVal.g){ b.classList.add("on"); break; }
  }
}

/* The four colours on the canvas, named. Without this the overlay is
   decoration; with it, it is the box model — and the box model is the one
   diagram that makes CSS make sense. */
function mkBoxKey(){
  const k=document.createElement("div");k.className="mk-key";
  [["margin","#f6b26b"],["border","#ffd66b"],["padding","#93e09b"],["content","#78b4ff"]]
    .forEach(([lab,col])=>{
      const s2=document.createElement("span");
      const i=document.createElement("i");i.style.background=col;
      s2.appendChild(i);s2.appendChild(document.createTextNode(lab));
      k.appendChild(s2);
    });
  return k;
}

/* Standing, walking, chopping — the three the world actually shows. */
function mkPoseRow(){
  const wrap=document.createElement("div");wrap.className="mk-fin mk-poses";
  const seg=document.createElement("div");seg.className="mk-seg";
  POSES.forEach(([k,lab])=>{
    const b=document.createElement("button");b.type="button";
    b.className="mk-sm"+(mkPose===k?" on":"");b.textContent=lab;
    b.addEventListener("click",()=>{ if(mkPose===k)return; mkPose=k; mkRender(); });
    seg.appendChild(b);
  });
  wrap.appendChild(seg);
  return wrap;
}

/* The code block, on either screen. The same promise the Python tab makes
   about blocks, made about boxes — except every number here is a real
   declaration in a real rule, so every number here can be tapped. Dragging
   roughs a box out; the code is where you say exactly 42%.

   The hint sits ABOVE the code, because a hint under three screens of
   stylesheet is a hint nobody reads. */
function mkCodeBlock(){
  const cw=document.createElement("div");cw.className="mk-code";
  const hint=document.createElement("div");hint.className="mk-tip";
  hint.innerHTML='<span class="mk-tipk">42%</span>'+
    '<span class="mk-tipt">Tap any value like this one to change it</span>';
  cw.appendChild(hint);
  const pre=document.createElement("pre");pre.className="mono";pre.id="mkCode";
  pre.addEventListener("click",e=>{
    const b=e.target.closest(".val"); if(!b)return;
    mkPick({k:b.dataset.k,
      i:b.dataset.i!=null?+b.dataset.i:null,
      g:mkTokGroup(b)});
  });
  cw.appendChild(pre);
  mkCodeRefresh(pre);
  const note=document.createElement("div");note.className="pynote";
  note.textContent=mkFocus!=null
    ?"One class, and every box that wears it. Change the rule and they all change; the code above is the whole component."
    :"This is your piece written in HTML and CSS — the language every web page is made of. Tap a class name to open that component on its own.";
  cw.appendChild(note);
  const cp=document.createElement("button");cp.type="button";cp.className="mk-btn mk-copy";
  cp.textContent="Copy code";
  cp.addEventListener("click",mkCopy);
  cw.appendChild(cp);
  return cw;
}

/* Focusing a component no longer swaps screens. mkFocus keeps its exact
   meaning — a class id, or null for the whole piece — and every region
   below reads it: the canvas dims the rest, the chip row shows only that
   class, the code shows only its rule, and the breadcrumb offers the way
   back out. One editor, filtered. */
function mkFocusOn(cls){
  if(!mkParts.some(p=>p.cls===cls))return;
  mkFocus=cls; mkVal=null;
  const at=mkParts.findIndex(p=>p.cls===cls);
  if(at>=0)mkSel=at;
  mkRender();
  if(typeof sfx==="function")sfx(640,.04);
}
function mkFocusOff(){ mkFocus=null; mkVal=null; mkRender(); }

/* ---------------- save / delete ---------------- */
function mkSave(){
  if(!mkParts.length){ toast("Add a box first!"); return; }
  const list=myWear(), at=list.findIndex(p=>p.id===mkId);
  if(at<0&&wearOf(mkSlot).length>=CC_WEAR.max){
    toast("You already have "+CC_WEAR.max+" of these. Delete one to make another.");
    return;
  }
  const nm=safeText(mkName,18)||"My piece";
  /* ⚡ the first save of a new piece is when it costs (power.js); the door
     already checked there was enough, and a drawing is never lost over it */
  if(at<0){
    if(typeof powerSpend==="function")powerSpend(PW_WEAR);
    if(typeof todayEv==="function")todayEv("wear");
  }
  const piece={id:mkId,slot:mkSlot,name:nm,kind:"parts",parts:mkParts.map(p=>({...p})),root:{...mkRoot}};
  if(at<0)list.push(piece); else list[at]=piece;
  /* wearing it is the point of making it — on the robot Style was
     dressing, which is not always the one selected in the world: a hat
     made for Sparky went onto Robo-1 */
  const r=(mkFromStyle&&typeof styleRobot==="function"&&styleRobot())||robots[selRobot]||robots[0];
  if(r)r[mkSlot]=mkId;
  saveSoon();
  if(typeof feCheck==="function")feCheck();
  if(typeof sfx==="function"){sfx(700,.07);sfx(940,.08,.09);}
  toast("🎨 "+nm+" is yours!");
  makerClose();
}
function mkDelete(){
  const list=myWear(), at=list.findIndex(p=>p.id===mkId);
  /* every other delete in the game asks first, and this one erases
     something a child drew box by box, with no undo */
  if(at>=0&&!confirm("Delete “"+list[at].name+"”?"))return;
  if(at>=0)list.splice(at,1);
  /* a robot cannot go on wearing something that no longer exists */
  robots.forEach(r=>{ if(r.hat===mkId)r.hat=null;
    if(r.outfit===mkId)r.outfit=null; if(r.shoes===mkId)r.shoes=null; });
  saveSoon();
  if(typeof sfx==="function")sfx(360,.08);
  makerClose();
}

$("makerClose").addEventListener("click",makerExit);
