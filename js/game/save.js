"use strict";
/* ---------------- save / load ---------------- */
const GROW_MS=20000;
// which account this in-memory/local save belongs to (null = guest / never signed in).
// Used to stop one signed-in user's local progress leaking into a different new account.
let saveOwner=null;
/* ---- where a thing stands ----
   A save counts tiles as the first map did, 80 by 80 (MAP0, constants.js): what
   stands on it is in `objects` under its old number, and what stands on the land
   round it in `rim`, by column and row, from -RIM up. So a world keeps its
   places however big the map gets, and a version from before v295 reads the
   middle of it right instead of all of it scrambled. That version must not send
   its half up over the whole, and what stops one is a thing it cannot read
   (cloudAdopt, challenges.js): SAVE_MARK, a friend's level that is none. */
const saveKey=(x,y)=>(y-RIM)*MAP0+x-RIM;
const SAVE_MAP=2, SAVE_MARK={map:SAVE_MAP};
const isMark=l=>isTable(l)&&!!l.map;
function savePlaces(){
  const objs=[], rim=[], back=[], rimBack=[];
  /* the other five tiles of a big building are worked out from its own (town.js) */
  for(const [k2,o1] of objects){
    /* a piece the robot at the site is only trying out: what stood there (plans.js) */
    const o=o1.p==="plan"?o1.was:o1; if(!o||o.p)continue;
    const c={...o}, x=k2%W, y=(k2/W)|0;
    if(c.growAt!==undefined){c.growIn=Math.max(0,c.growAt-now);delete c.growAt;} // timers as ms-remaining
    if(c.type==="item"&&c.until!==undefined){c.goneIn=Math.max(0,c.until-now);delete c.until;}
    if(inMap0(x,y))objs.push([saveKey(x,y),c]); else rim.push([x-RIM,y-RIM,c]);
  }
  for(const e of respawnQ)(inMap0(e.x,e.y)?back:rimBack).push({rin:Math.max(0,e.at-now),x:e.x-RIM,y:e.y-RIM,type:e.type});
  return {map:SAVE_MAP,objects:objs,rim,respawns:back,rimBack};
}
/* the player's record as it is written: the places of work move with the map */
function savePlayerOut(){
  const p=Object.assign({},player,{friendLevels:(player.friendLevels||[]).concat([SAVE_MARK])});
  if(player.jobs)p.jobs=jobsShift(player.jobs,-RIM,0);
  if(player.plans)p.plans=plansShift(player.plans,-RIM);
  return p;
}
let saveAt=0;                      // when the world on screen was last written down (or read from)
/* serialize the whole game into a plain object (used for both localStorage and the cloud).
   The owner is whose world this IS (applySave, cloudAdopt), never who is signed
   in: a guest's world saved in the second a sign-in took was stamped as the
   account's own and newest, and went up over the real one. */
function buildSave(){
  return {v:2,owner:saveOwner,cloudAt:cloudTag||undefined,cloudShut:cloudShut||undefined,savedAt:Date.now(),seed,coins,stash,totals,unlocks,muted,musicOff,sheetFull,lang,selRobot,tutDone:tut.done,player:savePlayerOut(),skills,
    robots:robots.map(r=>({x:r.x-RIM,y:r.y-RIM,dir:r.dir,kind:r.kind||"robo",name:r.name,color:r.color,inv:r.inv,cap:r.cap,speed:r.speed,energy:r.energy,program:packProg(r),vars:r.vars,hat:r.hat,outfit:r.outfit,shoes:r.shoes,
      py:typeof pyKept==="function"?pyKept(r):undefined,      // the Python as the player typed it, notes and all
      run:r.running?1:0})),                                    // 🌙 running when the game closed: it works the night (night.js)
    ...savePlaces(),
    // the living market: prices and the order survive; timers go as ms-remaining
    // so they resume correctly on a clock that restarts at 0. Events are transient
    // by design and simply do not come back.
    market:market?{prices:market.prices,want:market.want,
      wantIn:Math.max(0,market.wantAt-now),
      order:market.order?{need:market.order.need,got:market.order.got,shape:market.order.shape,
        calm:market.order.calm?1:undefined,                    // the first order has no clock (economy.js)
        untilIn:Math.max(0,market.order.until-now),reward:market.order.reward}:null}:null};
}
let saveT=null;
function saveSoon(){if(saveOff)return;clearTimeout(saveT);saveT=setTimeout(saveAuto,1500);}
/* The saves nobody asked for: the clock's, and the one as the page goes away.
   None before ▶ Play. What is in memory until then was only just read, and
   writing it back says "saved now": the hours the robots had worked since
   (night.js counts from savedAt) were gone for a child who opened the first
   screen and closed it. And somebody who has no save yet got one, of a world
   they never saw, and came back as an old player with no lesson. */
function saveAuto(){if(typeof started!=="undefined"&&started)saveNow();}
// Set while an account is being erased. Without it the autosave interval, or
// the visibilitychange handler firing as the page reloads, writes the live
// in-memory game straight back over the local save we just deleted.
let saveOff=false;
/* The page is away — another app, another tab, a phone in a pocket — or is
   just back and has not looked round yet (saveBack). Nothing is written then:
   the world stands still while nobody sees it, and what another tab or another
   device did meanwhile must not be written over with how it was before. */
let saveAway=false;
function saveNow(){
  if(saveOff)return;
  if(saveAway){ if(!document.hidden)saveBack(); if(saveAway||saveOff)return; }   // it may have found this one to be the old one
  const data=buildSave();
  const json=JSON.stringify(data);
  saveAt=data.savedAt;
  if(!savePut(json))worldFull();
  // iOS can evict a webview's localStorage; in the native shell the save is
  // also mirrored into real device storage. No-op in a browser.
  if(typeof nativeMirror==="function")nativeMirror(SAVE_KEY,json);
  cloudSoon(); // logged-in players also sync to their account (challenges.js)
}
/* No room left on the device: an older world kept beside it (worlds.js) gives
   way to the one being played, and only then has it failed. */
function savePut(json){
  for(;;){
    try{localStorage.setItem(SAVE_KEY,json);return true;}
    catch(_){if(!worldsRoom())return false;}
  }
}
/* ---- away and back ---- */
let saveLeft=0;
function saveLeave(){
  if(saveAway){saveBack.again=true;return;}          // gone again before it had looked round: still away
  saveAuto();
  saveAway=true; saveLeft=Date.now();
  cloudNow();                      // the account gets how it was left, now or never
}
async function saveBack(){
  if(!saveAway||saveBack.on)return;
  saveBack.on=true; saveBack.again=false;
  try{
    if(saveOff||!started)return;
    /* another tab of the game was played, or took the world away: this one is
       the old one. (A save that is simply not there was thrown out by the
       browser, and what this page holds is the only copy.) */
    let at=0; try{at=+JSON.parse(localStorage.getItem(SAVE_KEY)).savedAt||0;}catch(_){}
    if(saveGone||(saveAt&&at>saveAt)){saveOff=true;location.reload();return;}
    /* and so is a phone that slept while the account was played on another */
    if(Date.now()-saveLeft>60000&&await cloudMoved()){cloudBehind();return;}
  }finally{ saveAway=!!saveBack.again; saveBack.on=false; }
}
// rebuild live game state from a save object (localStorage OR cloud). Returns true on success.
/* ---- language: a device preference, stored beside the save ---- */
function langStored(){
  try{ return localStorage.getItem(LANG_KEY); }catch(_){ return null; }
}
function langSet(v){
  lang=(v==="he")?"he":"en";
  try{ localStorage.setItem(LANG_KEY,lang); }catch(_){}
  if(typeof i18nApply==="function")i18nApply();
}
/* What the device itself is set to, for a player who has never picked.
   The game used to open in English everywhere, so a child on a Hebrew
   iPhone met a birthday form in a language they may not read and had to
   find the switch in Settings. Hebrew is the one other language the game
   speaks; any other device language stays English. Not stored: a player
   who never picks keeps following the device, and the first tap on the
   switch (langPick, boot.js) is what is remembered. */
function langDevice(){
  try{
    const ls=(navigator.languages&&navigator.languages.length)?navigator.languages:[navigator.language||""];
    for(const l of ls){
      const p=String(l||"").toLowerCase().slice(0,2);
      if(p==="he"||p==="iw")return "he";
      if(p==="en")return "en";
    }
  }catch(_){}
  return "en";
}
function langInit(){
  const v=langStored();
  if(v)langSet(v);
  else if(langDevice()==="he"){ lang="he"; if(typeof i18nApply==="function")i18nApply(); }
}
langInit();

/* ---- reading a save ----
   Piece by piece, each on its own. It was one `try` round a hundred and thirty
   lines, so one thing in it the game could not read — an order with no list, a
   robot with no bag — and the answer was "no save": a new, empty world, written
   over the real one eight seconds later. Now a piece that does not read is
   left as it is in a new game, its name goes in `saveLost`, and the save it
   came from is kept as it was (load below, worlds.js). */
let saveLost=[];
/* what a world IS. Without one of these, yesterday's is the better world */
const SAVE_HEAVY=["player","objects","robots"];
/* and what nobody would miss, so nobody is told */
const SAVE_LIGHT=["market","respawns","settings","animals","journey","thing"];
/* a save at all? Asked before anything on screen is touched, so what is not
   one leaves the world as it was */
function saveReads(d){
  return !!d&&typeof d==="object"&&(d.v===1||d.v===2)&&typeof d.seed==="number"&&isFinite(d.seed);
}
const isTable=o=>!!o&&typeof o==="object"&&!Array.isArray(o);
const saveNum=(v,or)=>typeof v==="number"&&isFinite(v)?v:or;
function saveLose(name){if(!saveLost.includes(name))saveLost.push(name);}
/* a number a player would miss: a sum that went wrong is written down as null */
function saveSum(name,v,or){if(typeof v==="number"&&isFinite(v))return v;if(v!==undefined)saveLose(name);return or;}
function savePart(name,fn,or){
  try{fn();}
  catch(e){saveLose(name);CC_ERR.note(e);if(or)try{or();}catch(_){}}
}
/* counts by name: what is not a number is none */
function saveCounts(base,from){
  const o=Object.assign({},base);
  if(isTable(from))for(const k in from)o[k]=saveNum(from[k],typeof from[k]==="number"?0:from[k]);
  for(const k in base)o[k]=saveNum(o[k],base[k]);
  return o;
}
/* A program is blocks this game has. A gap in the list, or a block from a
   version newer than this one, stopped the editor from drawing — and the game
   from starting, every time. Cleaned in place; true when something went. */
function saveBlocks(list){
  let went=false;
  for(let i=list.length-1;i>=0;i--){
    const b=list[i];
    if(!isTable(b)||typeof b.t!=="string"||!Object.prototype.hasOwnProperty.call(DEFS,b.t)){list.splice(i,1);went=true;continue;}
    for(const k of ["body","els"]){
      if(Array.isArray(b[k])){if(saveBlocks(b[k]))went=true;}
      else if(b[k]!=null||(k==="body"&&DEFS[b.t].container)){b[k]=[];went=true;}
    }
    if(saveFields(b))went=true;
  }
  return went;
}
/* what it asks, what it holds: the editor and the interpreter both lean on the
   shape of these, so one that has none is the plainest there is */
function saveFields(b){
  let went=false;
  if((b.t==="if"||b.t==="whileLoop")&&!isTable(b.cond)&&!(b.cond&&typeof b.cond==="string")){b.cond="treeAhead";went=true;}
  const j=condJoin(b.cond);
  if(j){                                             // joined questions: the ones that are questions
    const q=b.cond[j].filter(c=>typeof c==="string"?!!c:isTable(c)&&typeof c.var==="string").slice(0,COND_MAX);
    if(q.length!==b.cond[j].length)went=true;
    b.cond=q.length?condMake(j,q):"treeAhead";
  }
  /* 🧮 and 📋: a value is a number, a text or a box, and a name is a name */
  if(b.t==="calc"||LIST_BLOCKS.includes(b.t)){
    const d=newBlock(b.t);
    for(const k of ["a","b","at","val"])if(k in d&&!saveVal(b[k])){b[k]=d[k];went=true;}
    for(const k of ["name","list","end","op"])if(k in d&&(typeof b[k]!=="string"||!b[k])){b[k]=d[k];went=true;}
    if(b.t==="calc"&&!CALC_OPS.includes(b.op)){b.op="+";went=true;}
  }
  if(["setVar","say","tryCode"].includes(b.t)&&!isTable(b.val)){
    b.val=b.t==="say"?{k:"str",s:String(b.val==null?"":b.val)}:{k:"num",n:Number(b.val)||0};went=true;
  }
  for(const k of ["args","outs","vals"])if(b[k]!=null&&!Array.isArray(b[k])){delete b[k];went=true;}
  return went;
}
const saveVal=v=>isTable(v)&&(v.k==="num"?typeof v.n==="number"&&isFinite(v.n):v.k==="var"?typeof v.name==="string"&&!!v.name:v.k==="str"&&typeof v.s==="string");
/* what a robot had in its boxes: numbers, words, and lists of those */
function saveVars(v){
  const o={}, one=x=>(typeof x==="number"&&isFinite(x))||typeof x==="string";
  if(isTable(v))for(const k in v){
    if(one(v[k]))o[k]=v[k];
    else if(Array.isArray(v[k]))o[k]=v[k].filter(one).slice(0,LIST_MAX);
  }
  return o;
}
function saveProgram(p){
  const u=JSON.parse(JSON.stringify(p||[]));
  if(!Array.isArray(u)&&!isTable(u))throw new Error("a program that is no program");
  let went=false;
  const list=l=>{if(l==null)return [];if(!Array.isArray(l)){went=true;return [];}if(saveBlocks(l))went=true;return l;};
  let out;
  if(Array.isArray(u))out=list(u);
  else{
    out={main:list(u.main),routines:{}};
    if(isTable(u.routines))for(const id in u.routines){
      const r=u.routines[id];                       // {params,body}, or a bare list from an old save
      out.routines[id]=Array.isArray(r)?list(r):isTable(r)?Object.assign({},r,{params:Array.isArray(r.params)?r.params:[],body:list(r.body)}):{params:[],body:[]};
    }
  }
  if(went)saveLose("program");
  return out;
}
/* A player's record, held to the shape every page draws it by without asking
   again. A part that has another is as in a new game; of a list, what is broken
   goes and the rest of it stays. */
const isLevel=p=>isTable(p)&&typeof p.name==="string"&&(!p.pack||(Array.isArray(p.stages)&&p.stages.length>0&&p.stages.every(isTable)));
const SAVE_LISTS={myChallenges:isLevel,friendLevels:isLevel,
  funcLib:f=>isTable(f)&&Array.isArray(f.body)&&(f.params==null||Array.isArray(f.params))};
function savePlayer(d){
  const p=Object.assign({xp:0,level:1,quests:[],lastGift:"",days:0,projects:{},projPrograms:{},myChallenges:[],academy:{},funcLib:[]},isTable(d)?d:{});
  for(const k in SAVE_LISTS){
    const was=k==="friendLevels"&&Array.isArray(p[k])?p[k].filter(l=>!isMark(l)):p[k];
    p[k]=Array.isArray(was)?was.filter(SAVE_LISTS[k]):[];
    if(was!=null&&p[k].length!==was.length)saveLose("work");
  }
  if(!Array.isArray(p.quests))p.quests=[];               // nobody keeps any now (engagement.js)
  for(const k of ["projects","projPrograms","academy","projPy","pyTrack","journey"])if(!isTable(p[k])){if(p[k]!=null)saveLose("work");p[k]={};}
  for(const k of ["blocked","reported"])if(p[k]!=null&&!Array.isArray(p[k])){saveLose("work");p[k]=[];}
  for(const k of ["mgSpeed","orders","ordSize","orderBest","tmHint"])if(p[k]!=null&&saveNum(p[k],null)===null)delete p[k];
  /* the programs written on boards: the one level this could not read was a level
     that did not open any more */
  const tidy=(o,k)=>savePart("work",()=>{o[k]=saveProgram(o[k]);},()=>{delete o[k];});
  for(const id in p.projPrograms)tidy(p.projPrograms,id);
  for(const f of p.funcLib)tidy(f,"body");
  if(p.draft!=null){
    if(isTable(p.draft)&&isTable(p.draft.proj)&&isTable(p.draft.proj.start)){tidy(p.draft,"program");if(!Array.isArray(p.draft.stages))p.draft.stages=[];}
    else{saveLose("work");p.draft=null;}
  }
  p.level=Math.max(1,Math.floor(saveSum("level",p.level,1)));
  p.xp=clamp(saveSum("level",p.xp,0),0,xpNeed(p.level));
  p.days=Math.max(0,saveNum(p.days,0)|0);
  return p;
}
function saveRobot(rd){
  /* A save can arrive from a file someone else wrote, and the name and
     colour are both rendered. They are cleaned here, where untrusted
     data enters the game, as well as escaped where it is drawn. */
  /* a kind this game does not know is a Robo: it is read off a list, never trusted */
  const kind=ROBOT_KINDS[rd.kind]?rd.kind:"robo";
  if(rd.kind&&kind!==rd.kind)saveLose("kind");      // one a newer version has, perhaps
  const at=(v,hi,or)=>clamp(Math.round(saveNum(v,or-RIM))+RIM,0,hi-1);
  const r=makeRobot(at(rd.x,W,homePos.x-1),at(rd.y,H,homePos.y+1),safeText(rd.name,24),kind);
  /* a bag only ever grows, and a speed is between a crawl and a dash: at none, or
     less than none, the world's clock would run on the spot (worldStep, loop.js) */
  Object.assign(r,{dir:clamp(saveNum(rd.dir,1)|0,0,3),color:safeColor(rd.color),cap:Math.max(r.cap,saveNum(rd.cap,r.cap)),speed:clamp(saveNum(rd.speed,1),1,8),
    vars:saveVars(rd.vars),hat:rd.hat||null,outfit:rd.outfit||null,shoes:rd.shoes||null,
    inv:saveCounts({wood:0,stone:0,iron:0,crystal:0,water:0},rd.inv),
    energy:clamp(saveNum(rd.energy,100),0,100)});
  applyProg(r,saveProgram(rd.program)); // an array (old saves) or {main,routines} — both load
  savePart("python",()=>{if(typeof pyRestore==="function")pyRestore(r,rd.py);});
  /* 🌙 a robot that was running keeps running, from its program's start */
  if(rd.run&&typeof robotResume==="function")robotResume(r);
  return r;
}
function applySave(d){
  // a different save is a different starting point: record where THIS
  // player already is without celebrating steps they finished days ago
  if(typeof journeyPrimeReset==="function")journeyPrimeReset();
  saveLost=[];
  if(!saveReads(d))return false;
  planDrop();
  if(chaseIs())chaseHide(true);                       // a run holds the record of the world before in its hand (chase-run.js)
  try{seed=d.seed;buildTerrain();}catch(e){CC_ERR.note(e);return false;}
  saveOwner=typeof d.owner==="string"&&d.owner?d.owner:null; // remember whose data this is (null for old/guest saves)
  saveAt=saveNum(d.savedAt,0);
  cloudTag=saveNum(d.cloudAt,0)||null;               // which copy of the account's this one goes on from,
  cloudShut=typeof d.cloudShut==="string"?d.cloudShut:null;   // and which would not open here (challenges.js)
  savePart("objects",()=>{
    const m=new Map();
    const ok=o=>isTable(o)&&typeof o.type==="string";
    for(const e of d.objects){                       // no list at all: thrown, and the land is planted afresh
      const k2=Array.isArray(e)?e[0]:null, o=e&&e[1];
      if(Number.isInteger(k2)&&k2>=0&&k2<MAP0*MAP0&&ok(o))m.set(key(k2%MAP0+RIM,((k2/MAP0)|0)+RIM),o);
      else saveLose("thing");
    }
    for(const e of Array.isArray(d.rim)?d.rim:[]){   // the land round the first map (savePlaces)
      const [x,y,o]=Array.isArray(e)?e:[];
      if(Number.isInteger(x)&&Number.isInteger(y)&&inB(x+RIM,y+RIM)&&ok(o))m.set(key(x+RIM,y+RIM),o);
      else saveLose("thing");
    }
    objects=m;
  },genObjects);
  coins=Math.max(0,saveSum("coins",d.coins,0));
  stash=saveCounts({wood:0,stone:0,iron:0,crystal:0,water:0},d.stash);
  /* never undefined: everything that asks "has anything been sold yet"
     (the journey, the 📈, the blocks) reads it every second */
  totals=saveCounts({collected:0,earned:0},d.totals);
  unlocks=unlocksFrom(isTable(d.unlocks)?d.unlocks:null);
  savePart("settings",()=>{
    muted=!!d.muted;
    musicOff=!!d.musicOff;
    /* the sheet size is a preference like sound: it holds until the player
       presses the control again, across sessions included */
    sheetFull=!!d.sheetFull;
    $("editor").classList.toggle("max",sheetFull);
    /* Not from the save. Loading one used to set the language from its lang
       field, so signing in — which hands this function the cloud save —
       turned Hebrew off for anyone whose cloud save was written before the
       feature existed or on a device set to English. The text already on
       screen stayed Hebrew (it was replaced in place) while everything
       drawn afterwards came out English, which is exactly the half-and-half
       screen this looked like. A save carrying a language it wrote earlier
       is honoured only when the device has no choice of its own yet. */
    if(!langStored()&&d.lang)langSet(d.lang);
  });
  tut.done=d.v===1?true:!!d.tutDone;
  /* a save from before there was a player had none (v1); one that lost it is not whole */
  if(d.v!==1&&(!isTable(d.player)||d.player.level===undefined))saveLose("player");
  player=savePlayer(d.player);
  savePart("stars",()=>{if(typeof starsClean==="function")player.stars=starsClean(player.stars);},()=>{player.stars={};});   // ⭐ stars.js
  savePart("daily",()=>{if(typeof dayClean==="function")player.daily=dayClean(player.daily);},()=>{player.daily={};});       // 🧩 daily.js
  savePart("plans",()=>{plansFor=player.plans=player.plans?plansClean(plansShift(player.plans,RIM)):null;},()=>{plansFor=player.plans=null;});   // 🧩 what is built by a program (plans.js)
  savePart("jobs",()=>{player.jobs=jobsClean(jobsShift(player.jobs,RIM,d.map>=SAVE_MAP?-RIM:0));},()=>{player.jobs=null;});       // 🥕 the town's places of work (jobs.js)
  savePart("deep",()=>{deepFor=null;player.deep=!isTable(player.deep)?null:deepKnown()?deepClean(player.deep):player.deep;},()=>{deepFor=player.deep=null;});   // ⛏️ the cave under the town (deep.js)
  savePart("chase",()=>{chaseFor=null;player.chase=!isTable(player.chase)?null:chaseKnown()?chaseClean(player.chase):player.chase;},()=>{chaseFor=player.chase=null;});   // 🏃 the run down there (chase.js)
  savePart("isles",()=>{if(typeof islesClean==="function")player.isles=islesClean(player.isles);},()=>{player.isles=null;});  // ⛵ isles.js
  /* pieces the player painted. A save can come from a file somebody else
     wrote, and these are both drawn and named on screen, so they are
     re-encoded from the allowed alphabet rather than trusted. */
  savePart("clothes",()=>{player.myWear=window.CC_WEAR?CC_WEAR.clean(player.myWear):[];},()=>{player.myWear=[];});
  market=freshMarket();
  savePart("market",()=>{
    if(!d.market)return;
    for(const k2 in market.prices)market.prices[k2]=saveNum((d.market.prices||{})[k2],market.prices[k2]);
    if(RES[d.market.want])market.want=d.market.want;
    market.wantAt=saveNum(d.market.wantIn,0)||MKT_WANT_MS;
    const o=d.market.order;
    // an order whose clock ran out while you were away is simply gone, and
    // so is a FIRST one from before v280: nobody could fill it (economy.js)
    if(o&&o.untilIn>0&&(o.calm||(player.orders|0)>0)){
      const need=saveCounts({},o.need), reward=saveNum(o.reward,0);
      if(!Object.keys(need).length||Object.keys(need).some(k2=>!RES[k2])||reward<=0)throw new Error("an order for nothing");
      market.order={need,got:saveCounts({},o.got),until:o.untilIn,reward,shape:o.shape||'spread',calm:o.calm?1:0};
    }
  },()=>{market.order=null;});
  skills=freshSkills();
  savePart("skills",()=>{
    if(d.skills)for(const k2 in skills)if(isTable(d.skills[k2]))skills[k2]={xp:Math.max(0,saveNum(d.skills[k2].xp,0)),lvl:clamp(Math.floor(saveNum(d.skills[k2].lvl,0)),0,SKILL_MAX)};
  });
  const crew=[];
  for(const rd of Array.isArray(d.robots)?d.robots:[]){
    try{if(!isTable(rd))throw new Error("a robot that is no robot");crew.push(saveRobot(rd));}
    catch(e){
      saveLose("robot");CC_ERR.note(e);
      const o=isTable(rd)?rd:{}, k=ROBOT_KINDS[o.kind]||ROBOT_KINDS.robo;   // who it is, at least; or a plain one in its place
      try{crew.push(saveRobot({x:o.x,y:o.y,kind:o.kind,name:o.name||k.name+"-"+(crew.length+1),color:o.color}));}catch(_){}
    }
  }
  if(!crew.length){saveLose("robots");crew.push(makeRobot(homePos.x-1,homePos.y+1,"Robo-1"));}
  robots=crew;
  selRobot=clamp(saveNum(d.selRobot,0)|0,0,robots.length-1);
  savePart("journey",()=>{if(typeof fsLoaded==="function")fsLoaded();});   // the first steps, for a save from before they were counted
  // fast-forward growth and respawns by the real time spent away (sim clock restarts at 0)
  const elapsed=Math.max(0,Date.now()-(saveAt||Date.now()));
  /* 🌙 the night shift counts from here once the game starts (night.js) */
  if(typeof nightFrom!=="undefined"){
    nightFrom=saveAt>0&&saveAt<=Date.now()?saveAt:0;
    /* a save adopted mid-game (the cloud's) is read at once */
    if(typeof started!=="undefined"&&started&&typeof nightBoot==="function")setTimeout(nightBoot,600);
  }
  let grew=0,back=0;
  respawnQ=[];
  savePart("respawns",()=>{
    /* what lies on the grass keeps its clock while the game is closed; one
       from a save older than the clock has its whole time from now */
    for(const [k2,o] of [...objects]){
      if(o.type!=="item")continue;
      const rem=saveNum(o.goneIn,0)?o.goneIn-elapsed:o.goneIn===0?-elapsed:ITEM_LIFE_MS;
      delete o.goneIn;
      if(rem<=0)objects.delete(k2);else o.until=now+rem;
    }
    for(const [,o] of objects){
      if(o.type==="tree"&&o.stage<2){
        let rem=saveNum(o.growIn,GROW_MS)-elapsed;
        while(o.stage<2&&rem<=0){o.stage++;grew++;rem+=GROW_MS;}
        delete o.growIn;
        if(o.stage<2)o.growAt=rem;
      }
    }
    for(const e of (d.respawns||[]).concat(d.rimBack||[])){
      if(!isTable(e)||!Number.isInteger(e.x)||!Number.isInteger(e.y)||typeof e.type!=="string")continue;
      const rem=saveNum(e.rin,0)-elapsed, x=e.x+RIM, y=e.y+RIM;
      if(!inB(x,y))continue;
      if(rem>0){respawnQ.push({at:rem,x,y,type:e.type});continue;}
      const k2=key(x,y);
      if(objects.has(k2))continue;
      if(e.type==="tree"){
        const stage=Math.min(2,Math.floor(-rem/GROW_MS));
        const o={type:"tree",stage};
        if(stage<2)o.growAt=GROW_MS+rem%GROW_MS;
        objects.set(k2,o);grew++;
      }else{objects.set(k2,{type:e.type});back++;}
    }
  });
  landGrew=!(d.map>=SAVE_MAP);
  if(landGrew)savePart("respawns",worldGrow);         // a world from before v295, on the bigger map (world.js)
  savePart("respawns",worldTidy); // seams that outlived their event, and what they left behind
  if(elapsed>60000&&(grew||back))
    pendingAway="🌍 While you were away: "+(grew?grew+" 🌳 grew":"")+(grew&&back?", ":"")+(back?back+" 🪨 returned":"")+"!";
  savePart("animals",genAnimals);
  return true;
}
/* What this device's save came to, for the card after ▶ Play (worlds.js):
   "" there was none · "whole" · "part" some of it · "day" yesterday's, since
   today's would not · "shut" nothing opened, and a new world stands in */
let loadHow="";
function saveOpen(raw){
  try{
    if(!applySave(JSON.parse(raw)))return "shut";
    return saveLost.some(n=>SAVE_HEAVY.includes(n))?"half":saveLost.some(n=>!SAVE_LIGHT.includes(n))?"part":saveLost.length?"light":"whole";
  }catch(e){CC_ERR.note(e);return "shut";}
}
function load(){ // load from this device's localStorage
  let raw=null; try{raw=localStorage.getItem(SAVE_KEY);}catch(_){}
  if(!raw)return false;
  const how=saveOpen(raw);
  if(how==="whole"){loadHow=how;worldDay(raw);worldMend(raw);return true;}
  worldKeep("bad",raw);                              // exactly as it was, before anything can be written over it
  if(how==="light"||how==="part"){loadHow=how==="part"?how:"whole";return true;}
  const day=worldDayRaw();
  if(day&&["whole","light"].includes(saveOpen(day))){loadHow="day";return true;}
  if(how==="half"){saveOpen(raw);loadHow="part";return true;}
  loadHow="shut";
  return false;
}
// refresh every screen after the world was swapped in (e.g. cloud save applied post-login)
function refreshAllUI(){
  cam.x=(homePos.x+.5)*TILE;cam.y=(homePos.y+.5)*TILE;follow=true;
  fillQuests();updateQuestBadge();
  renderPalette();updateChips();updateHud();updateFab();updateUndoBtns();renderProgram();renderPy();
}
function reUid(list){for(const b of list){b.uid=uid();if(b.t==="if"&&!b.els)b.els=[];if(b.body)reUid(b.body);if(b.els)reUid(b.els);}}
setInterval(saveAuto,8000);
document.addEventListener("visibilitychange",()=>{if(document.hidden)saveLeave();else saveBack();});
addEventListener("pageshow",()=>{if(!document.hidden)saveBack();});
/* when the player last did something here (cloudPush): of two devices left open,
   the one being touched is the one being played */
let touchedAt=Date.now();
for(const k of ["pointerdown","keydown"])addEventListener(k,()=>{touchedAt=Date.now();},{capture:true,passive:true});
/* Another tab, or another window beside this one, wrote the world down — or took
   it away: an account deleted, a New World. The window nobody touches is the one
   that was left open, so it stops here and looks round (saveNow, saveBack). */
let saveGone=false;
addEventListener("storage",e=>{
  if(e.key!==SAVE_KEY&&e.key!==null)return;
  saveGone=e.newValue===null;
  if(started&&Date.now()-touchedAt>10000)saveAway=true;
});
