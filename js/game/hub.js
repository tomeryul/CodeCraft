"use strict";
/* =====================================================================
   The Hub — one door to everything
   ---------------------------------------------------------------------
   The problem: the game had eleven destinations and no map. Four of them
   were icon buttons in the top bar, one was a chip on the ticker, Export
   and Import were inside the SHOP, "Delete account" was inside Projects,
   and the Projects sheet itself was a single scroll holding SEVEN
   unrelated kinds of content — Academy, Puzzle Chapters, Build Projects,
   Tower Mode, My Challenges, the design guide and Community, one after
   another. Tower Mode is 3D and sat in the same list as the 2D boards,
   so "which of these is the 3D one" was a reading exercise.

   So: ONE button, one grouped menu, and every destination gets its own
   page with its own title. 2D and 3D are separate pages, named as such.

   Implementation note — this file adds, it does not rewrite. Every
   section still renders through the existing renderProjects() chain
   (including the two Tower bands that tower3d.js and tower-editor.js
   monkey-patch onto it). The hub renders the whole thing as before and
   then HIDES the bands that are not on the current page. Hiding, not
   removing: loadCommunity() resolves later and writes into #ccList, and
   tower-editor looks up ".t3sec .t3grid" after tower3d built it, so both
   have to still be in the document.
   ===================================================================== */
(function(){
if(window.__hub)return; window.__hub=1;

const has=n=>typeof window[n]==="function";
const num=fn=>{try{const v=fn();return v==null?null:v;}catch(_){return null;}};

/* ---------------- the pages ----------------
   key -> which band of #projList belongs to it, and what to call it.
   A band's key is the data-band of the title it starts with. */
const PAGES={
  academy  :{em:"🎓",title:"Academy",     sub:"A lesson for every block.",bands:["academy"]},
  python   :{em:"🐍",title:"Python",      sub:"No blocks. Type real code.",bands:["python"]},
  /* the chapters, as one road (island.js) */
  puzzles  :{em:"🏝️",title:"The Island Path",sub:"One stop at a time. Three a day.",bands:["puzzles"]},
  builds   :{em:"🏗️",title:"Build Projects",sub:"Each joins your world.",bands:["builds"]},
  tower    :{em:"🧊",title:"Tower Mode — 3D",sub:"The board, with height.",bands:["tower"]},
  cyber    :{em:"🔐",title:"Cyber Lab",     sub:"Locks, codes, lying notes.",bands:["cyber"]},
  mine     :{em:"🛠️",title:"My Challenges",sub:"Levels you designed.",bands:["mine"]},
  community:{em:"🌍",title:"Community",   sub:"Levels by other players.",bands:["community"]},
  account  :{em:"👤",title:"Account & save",sub:"Your world on any device.",bands:["account"],auth:true},
  /* the long goal after the journey (village.js): like Account, it owns
     no band of the catalogue and draws its own rows */
  village  :{em:"🏘️",title:"Robot Village",sub:"Six buildings. Your robots build them.",bands:["village"]}
};

/* ---------------- the menu ----------------
   Three groups, because there are exactly three reasons to leave the
   world: to play something, to make something, or to deal with your
   world's money and settings. `tag` is the dimension — the one label
   that was missing everywhere. */
const GROUPS=[
  {name:"Play",tab:"play",tiles:[
    /* today's puzzle (daily.js), first and as wide as the grid: its picture
       is today's own board, and it is the one tile that is new every day.
       `more` is what stands under the name in place of a count. */
    {em:"🧩",art:"daily",name:"Daily Puzzle",tag:"a new one every day",wide:true,
     show:()=>has("dayOn")&&dayOn(),sig:()=>daySig(),
     more:()=>'<span class="ht-when">'+esc(dayText(dayNow()))+'</span>'+dayMark(dayNow()),
     go:()=>{hubClose();dayPlay();}},
    {em:"🎓",art:"academy",name:"Academy",tag:"lessons",page:"academy",
     meta:()=>num(()=>academyDoneCount()+"/"+TUTS.length)},
    /* the lessons you type (pytrack.js): beside the Academy, the lessons you drag */
    {em:"🐍",art:"python",name:"Python",tag:"real code",page:"python",mode:"python",
     meta:()=>num(()=>pyTrackDone()+"/"+PY_TRACK.length)},
    /* the chapters as one road (island.js): the stops walked so far */
    {em:"🏝️",art:"puzzles",name:"Island Path",tag:"3 a day",page:"puzzles",
     meta:()=>num(()=>islMeta())},
    /* the cave under the town (deep-ui.js), from the day its tower stands. It
       opens out of the tile and closes back into it, so the menu stays where it is */
    {em:"⛏️",art:"deep",name:"The Deep",tag:"one robot, one program",show:()=>typeof deepIsOpen==="function"&&deepIsOpen(),
     meta:()=>num(()=>CC_DEEPART.metres(hudNum(deepState().best))),
     go:b=>{const r=b.getBoundingClientRect();deepShow(r.left+r.width/2,r.top+r.height/2);}},
    /* the other way down it, by code written on the way (chase-ui.js), and how deep that went */
    {em:"🏃",art:"chase",name:"Run, Rocky!",tag:"quick code, on the run",show:()=>typeof chaseIsOpen==="function"&&chaseIsOpen(),
     meta:()=>num(()=>CC_DEEPART.metres(hudNum(chaseMost()))),
     go:b=>{const r=b.getBoundingClientRect();chaseShow(r.left+r.width/2,r.top+r.height/2);}},
    /* `mode`: a building of the village opens it (power.js PW_GATE). Until
       then the tile stays, quiet, and says which building — a tap explains
       instead of opening it. */
    {em:"🏗️",art:"builds",name:"Build Projects",tag:"2D",page:"builds",mode:"builds",
     meta:()=>num(()=>PROJECTS.filter(p=>player.projects[p.id]).length+"/"+PROJECTS.length)},
    {em:"🔐",art:"cyber",name:"Cyber Lab",tag:"security",page:"cyber",mode:"cyber",
     meta:()=>{const L=(window.CC_CYBER&&CC_CYBER.levels)||[];
       return L.length?(L.filter(l=>player.projects[l.id]).length+"/"+L.length):null;}},
    {em:"🧊",art:"tower",name:"Tower Mode",tag:"3D",page:"tower",mode:"tower",
     meta:()=>num(()=>TOWER_LEVELS.filter(l=>player.projects[l.id]).length+"/"+TOWER_LEVELS.length)},
    {em:"🌍",art:"community",name:"Community",tag:"2D + 3D",page:"community",mode:"community",
     show:()=>!has("ageNo")||!ageNo()}
  ]},
  {name:"Create",tab:"create",tiles:[
    /* same rule as the Projects card: the creator resumes, so say so */
    /* a function, not a string: GROUPS is built once at load, so a fixed
       label here would answer "is there a draft?" before there ever is one */
    {em:"✏️",art:"newlevel",name:()=>(window.mgHasDraft&&mgHasDraft())?"Continue my challenge":"New challenge",
     tag:"2D + 3D",mode:"create",go:()=>{hubClose();
       if(window.mgHasDraft&&mgHasDraft())mgResumeDraft(); else mgEnterCreator();}},
    /* A tower level had a tile of its own here. The designer's first card asks
       which of the three kinds it is to be, so it was a second door to the
       same room, and the odd tile at the end of the grid (v300) */
    {em:"🛠️",art:"mine",name:"My Challenges",tag:"yours",page:"mine",mode:"create",
     meta:()=>num(()=>((player.myChallenges||[]).length||null)+"")},
    {em:"📚",art:"functions",name:"My Functions",tag:"reusable",go:()=>{hubClose();openFuncLib();}},
    {em:"📘",art:"guide",name:"How to design",tag:"guide",mode:"create",go:()=>{hubClose();openGuide();}}
  ]},
  {name:"Your world",tab:"me",tiles:[
    {em:"🏘️",art:"village",name:"Robot Village",tag:"the big goal",page:"village",
     meta:()=>num(()=>villageMeta())},
    {em:"🛒",art:"shop",name:"Shop",tag:"robots & upgrades",go:()=>{hubClose();openShop();}},
    {em:"🎩",art:"style",name:"Style",tag:"dress your robots",go:()=>{hubClose();styleOpen();}},
    {em:"⚙️",art:"settings",name:"Settings",tag:"sound & world",go:()=>{hubClose();openSettings();}},
    /* The market's order and Today were tiles here too. Both have a button of
       their own at the top of the world, and the menu kept a second door to
       each (game-app-design §2, one way to each place). */
    {em:"👤",art:"account",name:"Account & save",tag:"sign in · export",page:"account"},
    /* how the robots are doing, and the questions children ask (help.js) */
    {em:"💡",art:"help",name:"Help",tag:"questions & answers",go:()=>{hubClose();openHelp();}}
  ]}
];

/* ---------------- the tabs ----------------
   The menu was one scroll of three groups behind a ☰. Each group is a tab
   of its own now (tabbar.js), and this sheet shows one at a time: the same
   sheet, retitled, the way a page of #projects is. `head` is the heading
   over the tab's tiles, where there is something above them to set apart. */
const TABS={
  play  :{title:"Play",  sub:"Lessons, puzzles and levels to beat.",head:"Everything to play"},
  create:{title:"Create",sub:"Make levels for other players.",head:null},
  me    :{title:"Me",    sub:"Your robot, your world, your save.",head:"Your world"}
};
const TAB_ORDER=["world","play","create","me"];
/* which tab a page belongs to, so Back from it lands on that tab */
const PAGE_TAB={academy:"play",python:"play",puzzles:"play",builds:"play",tower:"play",cyber:"play",
  community:"play",mine:"create",account:"me",village:"me"};
let hubTab="play";

/* the tab's own glyph, from its button, in the header's face */
function hubHead(){
  const hub=$("hub"); if(hub.dataset.tab===hubTab)return;
  hub.dataset.tab=hubTab;
  const T=TABS[hubTab], h=hub.querySelector(".m-head");
  const face=h&&h.querySelector(".face"), t=h&&h.querySelector("h3"), p=h&&h.querySelector("h3+p");
  const ic=document.querySelector('#tabbar .tb[data-tab="'+hubTab+'"] svg');
  if(face&&ic)face.innerHTML=ic.outerHTML.replace(/tbm/g,"tbh");
  if(t)t.textContent=T.title;
  if(p)p.textContent=T.sub;
}

/* ---------------- open / close ---------------- */
/* hubOpen() opens the tab you were last on; hubOpen("me") that tab. It is
   also a click handler in places, so anything but a tab's name is "the last
   one". Moving between two tabs while the sheet is up changes what is in it,
   not the sheet: the contents step in from the side of the tab you went to. */
function hubOpen(tab){
  const hub=$("hub"), was=hub.classList.contains("open"), from=hubTab;
  if(typeof tab==="string"&&TABS[tab])hubTab=tab;
  hubHead();
  hubRender();
  hub.classList.add("open");
  if(was&&from!==hubTab)hubStep(TAB_ORDER.indexOf(hubTab)>TAB_ORDER.indexOf(from)?1:-1);
  if(has("sfx"))sfx("open");
}
function hubStep(dir){
  const hub=$("hub"), el=$("hubBody");
  hub.classList.add("swap-in");          // no tile entrance: the page did not arrive, it changed
  el.scrollTop=0;
  if(typeof el.animate!=="function")return;
  let calm=false; try{calm=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(_){}
  const css=getComputedStyle(document.documentElement);
  const ease=css.getPropertyValue("--ease-settle").trim()||"ease-out";
  const ms=(parseFloat(css.getPropertyValue("--dur-move"))||.28)*1000;
  for(const n of [el,hub.querySelector(".m-head > div:not(.face)")]){
    if(!n)continue;
    n.getAnimations().forEach(a=>a.cancel());
    n.animate(calm?[{opacity:0},{opacity:1}]:
      [{opacity:0,transform:"translateX("+(dir*22)+"px)"},{opacity:1,transform:"none"}],
      {duration:calm?140:ms,easing:calm?"linear":ease});
  }
}
/* Every menu row closes the menu and THEN opens its destination, so by the
   time a challenge starts there is no open sheet left to remember. The
   hint says where the journey began; mgEnter reads it and Back returns to
   the menu instead of dumping you in the challenge list. */
function hubClose(){
  if($("hub").classList.contains("open"))window.mgOriginHint="hub";
  $("hub").classList.remove("open");
}

/* ---------------- shut modes (power.js) ----------------
   The first of a tile's modes that no building has opened yet, or null */
function shutOf(t){
  if(!t.mode||!has("powerModeOpen"))return null;
  const ms=Array.isArray(t.mode)?t.mode:[t.mode];
  for(const m of ms)if(!powerModeOpen(m))return m;
  return null;
}
/* which mode a page is, so any way in (a journey step, a link) meets the
   same door as the tile */
const PAGE_MODE={builds:"builds",tower:"tower",cyber:"cyber",python:"python",community:"community",mine:"create"};
/* The Create tab before the Sawmill: one card that says what opens it, in
   place of four tiles that would each say the same thing. */
function createGate(el){
  const b=has("powerGateOf")?powerGateOf("create"):null; if(!b)return;
  const w=document.createElement("div");w.className="pw-gate";
  w.innerHTML='<span class="pw-gem" aria-hidden="true">✏️</span>'+
    '<b>Make your own levels</b>'+
    '<p>It opens when your robots build:</p>'+
    '<span class="pw-bld"><span aria-hidden="true">'+b.em+'</span><span>'+esc(b.name)+'</span></span>'+
    '<button type="button">🏘️ How to get there</button>';
  w.querySelector("button").addEventListener("click",()=>{ if(has("sfx"))sfx("tap"); powerLocked("create"); });
  el.appendChild(w);
}

/* What the menu would show right now, as one string: the journey's next
   step and every tile's name and count. Back to the menu is the commonest
   tap in the game, and rebuilding fourteen tiles that had not changed —
   each walked again by the icon and language observers — was most of it. */
function hubSig(){
  const s=typeof journeyNext==="function"?journeyNext():null;
  const parts=[hubTab,s&&hubTab==="play"?s.title+"|"+s.hint+"|"+journeyProgress()+"|"+journeyBadge(s):"",
    (typeof lang!=="undefined"?lang:"")];
  if(hubTab==="me")parts.push(meSig());
  for(const g of GROUPS){ if(g.tab!==hubTab)continue; for(const t of g.tiles){
    if(t.show&&!t.show())continue;
    parts.push((typeof t.name==="function"?t.name():t.name)+"|"+(t.meta?t.meta():"")+"|"+(shutOf(t)||"")+(t.sig?"|"+t.sig():""));
  }}
  return parts.join("\n");
}
function hubRender(){
  const el=$("hubBody"); if(!el)return;
  const sig=hubSig();
  if(el.children.length&&el.dataset.sig===sig)return;
  el.dataset.sig=sig;
  el.innerHTML="";
  /* The journey's next step, at the top. The hub is where you come when
     you don't know what to do, so the answer goes above the menu — not
     as a fourteenth tile competing with the rest. */
  if(hubTab==="play"&&typeof journeyNext==="function"){
    const s=journeyNext();
    if(s){
      const w=document.createElement("div");w.className="hub-next";
      w.innerHTML='<div class="hub-nlab">Next up</div>'+
        '<button class="j-btn" type="button"><span class="j-em">'+s.em+'</span>'+
        '<span class="j-tx"><b>'+esc(s.title)+'</b><small>'+esc(s.hint)+'</small></span>'+
        journeyBadge(s)+'</button>';
      w.querySelector(".j-btn").addEventListener("click",()=>{
        hubClose();try{s.go();}catch(_){}});
      el.appendChild(w);
    }
  }
  if(hubTab==="me")meCard(el);
  let tileN=0;                 // each tile's place in the entrance stagger
  for(const g of GROUPS){
    if(g.tab!==hubTab)continue;
    let tiles=g.tiles.filter(t=>!t.show||t.show());
    /* before the Sawmill the Create tab is one card, and only what is not
       about designing (My Functions, which the world's editor uses too) */
    if(hubTab==="create"&&has("powerModeOpen")&&!powerModeOpen("create")){
      createGate(el);
      tiles=tiles.filter(t=>!t.mode);
    }
    /* what is open first, then what is shut in the order the village opens
       it — the grid reads as "here now, and next" */
    const order=t=>{const m=shutOf(t); if(!m)return -1;
      const b=has("powerGateOf")&&powerGateOf(m); return b&&typeof VILLAGE!=="undefined"?VILLAGE.indexOf(b):99;};
    tiles=tiles.map((t,i)=>[t,i]).sort((a,b)=>(order(a[0])-order(b[0]))||(a[1]-b[1])).map(x=>x[0]);
    if(!tiles.length)continue;
    const head=TABS[hubTab].head;
    if(head){
      const h=document.createElement("h4");h.className="hub-sec";h.textContent=head;
      el.appendChild(h);
    }
    const grid=document.createElement("div");grid.className="hub-grid";
    const arts=[];
    /* the last of an odd number is as wide as the grid, its name beside its
       picture as today's puzzle has it: it used to stand alone in half a row */
    const end=tiles.filter(t=>!t.wide).length%2?tiles[tiles.length-1]:null;
    for(const t of tiles){
      const shut=shutOf(t), gate=shut&&has("powerGateOf")?powerGateOf(shut):null;
      const m=shut?null:(t.meta?t.meta():null);
      const nm=(typeof t.name==="function")?t.name():t.name;
      const b=document.createElement("button");b.className="hub-tile"+(gate?" pw-shut":"")+(t.wide?" ht-wide":t===end?" ht-end":"");b.type="button";
      b.style.setProperty("--i",String(tileN++));  // its place in the stagger, see apple.css
      /* the place itself, painted (scene-art.js), with its name under the
         picture; a tile without a picture keeps its icon */
      const art=t.art&&window.CC_SCENE&&CC_SCENE.has(t.art), side=t===end;
      if(art)b.classList.add("ht-art");
      b.innerHTML=(art?'<canvas class="ht-pic" aria-hidden="true"></canvas>':'<span class="ht-em">'+t.em+'</span>')+
        (t.more?'<span class="ht-side"><span class="ht-name">'+esc(nm)+'</span><i class="ht-tag">'+esc(t.tag)+'</i>'+t.more()+'</span>':
        (side?'<span class="ht-side">':"")+'<span class="ht-name">'+esc(nm)+'</span>'+
        (t===end&&!gate?'<span class="ht-when">'+esc(t.page&&PAGES[t.page]?PAGES[t.page].sub:t.tag||"")+'</span>':"")+
        (gate?'<span class="ht-foot"><i class="ht-tag">opens with</i><i class="ht-n">'+
            '<span class="ht-lock" aria-hidden="true">🔒</span><span aria-hidden="true">'+gate.em+'</span><span class="pw-vis">'+esc(gate.name)+'</span></i></span>':
        '<span class="ht-foot"><i class="ht-tag">'+esc(t.tag||"")+'</i>'+
        (m&&m!=="null"?'<i class="ht-n">'+esc(m)+'</i>':'')+'</span>')+(side?'</span>':""));
      b.addEventListener("click",()=>{
        if(has("sfx"))sfx("tap");
        if(gate){powerLocked(shut);return;}
        if(t.go)t.go(b); else hubPage(t.page);
      });
      grid.appendChild(b);
      if(art)arts.push([b.firstChild,t.art]);
    }
    el.appendChild(grid);
    /* one width for all of them, read once: a tile is a tile */
    if(arts.length){
      const w=Math.max(120,arts[0][0].clientWidth||170), h=Math.max(48,arts[0][0].clientHeight||68);
      for(const [c,n] of arts)CC_SCENE.paint(c,n,w,h);
    }
  }
  if(hubTab==="me")meSkills(el);
}

/* ---------------- the Me tab's card ----------------
   Who you are in this game, at a glance: your robot as you dressed it, the
   name other players see, how far into this level you are, and three
   counts of all you ever did (what you have now, coins and robots, is over
   the world). Every word is its own element (Hebrew matches whole text nodes),
   and the robot is drawn once, still — a card, not a stage. */
function meSolved(){
  let n=0;
  try{ n+=academyDoneCount(); }catch(_){}
  try{ n+=pyTrackDone(); }catch(_){}
  const P=player.projects||{}; for(const k in P)if(P[k])n++;
  return n;
}
function meBot(){ return (has("styleRobot")&&styleRobot())||(typeof robots!=="undefined"&&robots[0])||null; }
function meSig(){
  const r=meBot()||{};
  return [has("nickOf")?nickOf():"",player.level,Math.floor(player.xp||0),
    typeof coins!=="undefined"?coins:0,typeof robots!=="undefined"?robots.length:0,meSolved(),
    r.color,r.hat,r.outfit,r.shoes,r.kind,Math.floor(totals.earned||0),totals.dist||0,
    Object.keys(SKILL_DEFS).map(k=>skills[k].lvl+"."+skillPct(k)).join(",")].join("|");
}
const skillPct=k=>skills[k].lvl>=SKILL_MAX?100:Math.round(skills[k].xp/skillNeed(skills[k].lvl)*100);
function meCard(el){
  const need=has("xpNeed")?xpNeed(player.level):100;
  const xp=Math.max(0,Math.floor(player.xp||0)), f=Math.max(0,Math.min(1,xp/need));
  const c=document.createElement("div");c.className="me-card";
  c.innerHTML='<canvas class="me-bot" aria-hidden="true"></canvas>'+
    '<div class="me-who"><b class="me-name"></b>'+
    '<div class="me-lvrow"><span class="me-k">Level</span><b class="me-lv"></b>'+
    '<span class="me-xp"></span></div>'+
    '<div class="me-bar"><i></i></div></div>';
  c.querySelector(".me-name").textContent=has("nickOf")?nickOf():"builder";
  c.querySelector(".me-lv").textContent=String(player.level);
  const num=n=>has("hudNum")?hudNum(n):String(n);   // 4,200 as the HUD says it
  c.querySelector(".me-xp").textContent=num(xp)+"/"+num(need);
  c.querySelector(".me-bar i").style.transform="scaleX("+f.toFixed(3)+")";
  el.appendChild(c);
  const st=document.createElement("div");st.className="me-stats";
  const cells=[[Math.floor(totals.earned||0),"Coins earned"],[meSolved(),"Solved"],[totals.dist||0,"Steps walked"]];
  for(const [v,k] of cells){
    const d=document.createElement("div");d.className="me-st";
    d.innerHTML='<b></b><small></small>';
    d.firstChild.textContent=num(v); d.lastChild.textContent=k;
    st.appendChild(d);
  }
  el.appendChild(st);
  meDraw(c.querySelector(".me-bot"));
}
/* What the robots got better at by doing it: five to a row, and what the one
   that is lit gives. They were five long rows on the Today sheet (v300). The
   one that has grown most is lit until another is tapped. */
let meSkill=null;
function meSkills(el){
  const ks=Object.keys(SKILL_DEFS);
  const best=ks.slice().sort((a,b)=>skills[b].lvl-skills[a].lvl||skillPct(b)-skillPct(a))[0];
  const h=document.createElement("h4");h.className="hub-sec";h.textContent="Skills";el.appendChild(h);
  const row=document.createElement("div");row.className="me-sk";
  const say=document.createElement("div");say.className="me-skt";
  const show=k=>{
    const d=SKILL_DEFS[k], l=skills[k].lvl;
    row.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.k===k?"true":"false"));
    say.innerHTML='<b class="sk-nm">'+d.name+'</b><span>'+(l?d.perk(l):"It grows as your robots do it.")+'</span>';
  };
  for(const k of ks){
    const b=document.createElement("button");b.type="button";b.dataset.k=k;b.setAttribute("aria-label",SKILL_DEFS[k].name);
    b.innerHTML='<span class="me-ske" aria-hidden="true">'+SKILL_DEFS[k].em+'</span><b>'+skills[k].lvl+'</b><i><i></i></i>';
    b.querySelector("i i").style.width=skillPct(k)+"%";
    b.addEventListener("click",()=>{ if(has("sfx"))sfx("tap"); meSkill=k; show(k); });
    row.appendChild(b);
  }
  el.appendChild(row);el.appendChild(say);
  show(meSkill||best);
}
function meDraw(cv){
  const r=meBot(); if(!cv||!r||!has("drawBoardRobot"))return;
  const S=72, d=Math.min(2,window.devicePixelRatio||1);
  cv.width=S*d; cv.height=S*d;
  const g=cv.getContext("2d"); g.setTransform(d,0,0,d,0,0); g.clearRect(0,0,S,S);
  const col=has("safeColor")?safeColor(r.color):(r.color||"#ffb830");
  /* a portrait, not a full figure: the head and body fill the round frame
     and the feet run off its bottom edge */
  try{ drawBoardRobot(g,S/2,S*.58,S*.56,"E",col,false,0,{hat:r.hat,outfit:r.outfit,shoes:r.shoes},null,r.kind); }catch(_){}
}

/* ---------------- one page of the Projects sheet ----------------
   Groups #projList's children into bands, then shows only the ones this
   page owns. A band is an h4.qsec plus every sibling up to the next one;
   .t3sec is its own band because tower3d builds it as a single block. */
function bands(){
  const el=$("projList"),out=[];let cur=null;
  for(const n of [...el.children]){
    /* the bolted-on sections each build one .t3sec of their own, so which
       one it is comes from the class beside it rather than from its text */
    if(n.classList&&n.classList.contains("vil-sec")){out.push({key:"village",nodes:[n]});cur=null;continue;}
    if(n.classList&&n.classList.contains("isl-sec")){out.push({key:"puzzles",nodes:[n]});cur=null;continue;}
    if(n.classList&&n.classList.contains("t3sec")){
      out.push({key:n.classList.contains("cy-sec")?"cyber":"tower",nodes:[n]});cur=null;continue;}
    if(n.tagName==="H4"&&n.classList.contains("qsec")){
      cur={key:n.dataset.band||"?",nodes:[n]};out.push(cur);continue;
    }
    if(cur)cur.nodes.push(n);else out.push({key:"?",nodes:[n]});
  }
  return out;
}
/* Back returns to where you were, not to the top: a player who scrolled
   down to the eighth chapter, played a level and came back used to land
   at the first one (game-app-design §2, §4). The list's scroll is noted
   as a level opens from a page and put back when Back returns to it. */
const hubScroll={};
function hubPage(key,restore){
  const p=PAGES[key]; if(!p)return;
  /* Under the age cutoff the community is not part of the game (its band is
     never drawn), so its page matched nothing and fell back to the whole
     catalogue under a "Community" title. The menu hides the row; any other
     way in lands on the menu too. */
  if(key==="community"&&has("ageNo")&&ageNo()){hubOpen();return;}
  /* a mode no building has opened: the card that says which one (power.js) */
  const mode=PAGE_MODE[key];
  if(mode&&has("powerModeOpen")&&!powerModeOpen(mode)){powerLocked(mode);return;}
  /* the first time in, "when were you born?" (agegate.js): nothing is asked
     of the server before that is answered */
  if(key==="community"&&has("ageAsked")&&!ageAsked()){
    ageAsk(ok=>{
      if(ok){hubPage(key,restore);return;}
      hubOpen(); toast("🎈 Community opens up when you're older.");
    });
    return;
  }
  hubClose();
  if(typeof mgState!=="undefined"&&mgState&&has("mgExit"))mgExit(false);
  $("editor").classList.remove("open");
  hubCur=key;
  if(PAGE_TAB[key])hubTab=PAGE_TAB[key];
  /* A tap builds only this page's bands (projWants, challenges.js); any
     other render — a delete, a sign-in — builds them all, and the page on
     screen filters them (the renderProjects wrapper below) */
  window.projWant=p.bands.slice();
  if(key==="puzzles"&&!restore&&has("isleFresh"))isleFresh();   // which island's road it opens on (isles.js)
  $("projects").dataset.page=key;
  try{ renderProjects(); }finally{ window.projWant=null; }
  hubFilter(key);
  $("authBox").style.display=p.auth?"":"none";
  const t=$("projTitle"),s=$("projSub");
  if(t)t.textContent=p.em+" "+p.title;
  if(s)s.textContent=p.sub;
  $("projects").classList.add("open");
  /* this page is now where the journey is. Its cards close it before they
     open their level, so without this the level found nothing open and
     fell back to the menu's hint: Back from an Academy lesson went to the
     menu instead of the Academy. */
  window.mgOriginHint="projects";
  $("projList").scrollTop=restore?(hubScroll[key]||0):0;
  /* the path opens on its next stop, not on its first region */
  if(key==="puzzles"&&!restore&&has("islFocus"))islFocus();
}
// show only the bands that belong to page `key`
function hubFilter(key){
  const p=PAGES[key]; if(!p)return;
  for(const b of bands()){
    const on=p.bands.indexOf(b.key)>=0;
    for(const n of b.nodes)n.style.display=on?"":"none";
  }
}
let hubCur=null;

/* Export and Import were inside the SHOP, between "buy a robot" and
   "reset the world" — they are account actions, so they live on the
   account page now, as the same ccCard rows as everything else in this
   sheet. Deleting the account stays where it was: renderAuthBox() draws
   that button itself, and only when there is an account to delete. */
function accountRows(){
  const el=$("projList");
  const h=document.createElement("h4");h.className="qsec";h.dataset.band="account";h.textContent="💾 Your save";
  el.appendChild(h);
  worldNote(el);
  if(worldExportable())ccCard(el,{em:"📤",name:"Export a copy",badge:"⤓",
    desc:"Saves your whole world to a file on this device. Keep it anywhere.",
    onTap:()=>worldExport()});
  ccCard(el,{em:"📥",name:"Import a save",badge:"⤒",
    desc:"Load a world back from a file. The world you have now is kept here.",
    onTap:()=>$("importFile").click()});
  worldRows(el);                                   // the ones that gave up their place (worlds.js)
}

/* A render while a page is on screen — a deleted challenge, a sign-in —
   keeps that page: its own rows (the account's), and only its bands shown.
   It used to put the whole catalogue under the page's title. hub.js loads
   after every file that wraps renderProjects, so this runs last. */
if(typeof renderProjects==="function"){
  const _rp=window.renderProjects;
  window.renderProjects=function(){
    const r=_rp.apply(this,arguments);
    const key=$("projects").dataset.page;
    if(key==="account")accountRows();
    if(key==="village"&&has("villageRows"))villageRows();
    if(key&&PAGES[key]&&$("projects").classList.contains("open"))hubFilter(key);
    return r;
  };
}

/* ---------------- rewire ---------------- */
$("hubClose").addEventListener("click",hubClose);
/* #projBack is nav.js's: navBack, which puts the menu in the page's place
   in the same task (a second handler here reopened it 120ms later) */

/* The Journey pointed at "Projects ▸ Tower Mode" and scrolled the giant
   list to find a card. Each step now names a page and goes straight to
   it. JOURNEY is a top-level const in a classic script — visible here
   because this file loads after journey.js, but never on `window`. */
if(typeof JOURNEY!=="undefined"){
  const step=id=>JOURNEY.find(s=>s.id===id);
  const go=(id,f)=>{ const s=step(id); if(s)s.go=f; };
  go("academy",()=>hubPage("academy"));
  go("robot2",()=>{hubClose();openShop();});
  go("order",()=>{
    hubClose();$("editor").classList.remove("open");$("projects").classList.remove("open");
    if(has("ordersOpen"))ordersOpen();});
}

/* The journey bar hides itself while any sheet is open; it did not know
   about the hub, so it stayed lit underneath it. */
if(typeof renderJourney==="function"){
  const _rj=window.renderJourney;
  window.renderJourney=function(){
    const r=_rj.apply(this,arguments);
    const j=$("journey");
    if(j&&$("hub").classList.contains("open"))j.style.display="none";
    return r;
  };
}

/* Leaving a challenge reopened #projects directly — no band filter, no
   title — so going into Academy and coming back out landed you in the
   whole seven-section scroll this change exists to remove, still headed
   "Academy". Route the reopen through the page you actually came from.
   mgExit is a function declaration, so reassigning it here rebinds it for
   challenges.js's own internal calls too. */
if(typeof mgExit==="function"){
  const _mgExit=window.mgExit;
  window.mgExit=function(reopen){
    const r=_mgExit.apply(this,arguments);
    if(reopen!==false&&$("projects").classList.contains("open"))
      hubPage(hubCur||"academy",true);
    return r;
  };
}
if(typeof mgEnter==="function"){
  const _mgEnter=window.mgEnter;
  window.mgEnter=function(){
    const pl=$("projList");
    if(hubCur&&pl)hubScroll[hubCur]=pl.scrollTop;   // the sheet may already be shut; its scroll is not
    return _mgEnter.apply(this,arguments);
  };
}

window.hubOpen=hubOpen; window.hubClose=hubClose; window.hubPage=hubPage;
/* tabbar.js: which tab the sheet shows, and which one a page belongs to */
window.hubTabNow=()=>hubTab;
/* what it says may have changed behind something that stood over it */
window.hubAgain=()=>{ if($("hub").classList.contains("open"))hubRender(); };
window.hubTabSet=k=>{ if(TABS[k])hubTab=k; };
window.hubPageTab=k=>PAGE_TAB[k]||null;
})();
