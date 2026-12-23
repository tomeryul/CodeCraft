"use strict";
/* ---------------- save / load ---------------- */
const GROW_MS=20000;
// which account this in-memory/local save belongs to (null = guest / never signed in).
// Used to stop one signed-in user's local progress leaking into a different new account.
let saveOwner=null;
// serialize the whole game into a plain object (used for both localStorage and the cloud)
function buildSave(){
  return {v:2,owner:(typeof sbUser!=="undefined"&&sbUser)?sbUser.uid:saveOwner,savedAt:Date.now(),seed,coins,stash,totals,unlocks,muted,musicOff,sheetFull,lang,selRobot,tutDone:tut.done,player,skills,
    robots:robots.map(r=>({x:r.x,y:r.y,dir:r.dir,kind:r.kind||"robo",name:r.name,color:r.color,inv:r.inv,cap:r.cap,speed:r.speed,energy:r.energy,program:packProg(r),vars:r.vars,hat:r.hat,outfit:r.outfit,shoes:r.shoes,
      py:typeof pyKept==="function"?pyKept(r):undefined,      // the Python as the player typed it, notes and all
      run:r.running?1:0})),                                    // 🌙 running when the game closed: it works the night (night.js)
    objects:[...objects.entries()].map(([k2,o])=>{
      const c={...o};
      if(c.growAt!==undefined){c.growIn=Math.max(0,c.growAt-now);delete c.growAt;} // timers as ms-remaining
      if(c.type==="item"&&c.until!==undefined){c.goneIn=Math.max(0,c.until-now);delete c.until;}
      return [k2,c];
    }),
    respawns:respawnQ.map(e=>({rin:Math.max(0,e.at-now),x:e.x,y:e.y,type:e.type})),
    // the living market: prices and the order survive; timers go as ms-remaining
    // so they resume correctly on a clock that restarts at 0. Events are transient
    // by design and simply do not come back.
    market:market?{prices:market.prices,want:market.want,
      wantIn:Math.max(0,market.wantAt-now),
      order:market.order?{need:market.order.need,got:market.order.got,shape:market.order.shape,
        calm:market.order.calm?1:undefined,                    // the first order has no clock (economy.js)
        untilIn:Math.max(0,market.order.until-now),reward:market.order.reward}:null}:null};
}
let saveT=null, cloudT=null;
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
function saveNow(){
  if(saveOff)return;
  const data=buildSave();
  const json=JSON.stringify(data);
  try{localStorage.setItem(SAVE_KEY,json);}catch(_){}
  // iOS can evict a webview's localStorage; in the native shell the save is
  // also mirrored into real device storage. No-op in a browser.
  if(typeof nativeMirror==="function")nativeMirror(SAVE_KEY,json);
  scheduleCloud(data); // logged-in players also sync to their account
}
function scheduleCloud(data){
  // cloudHold: while cloudAdopt (challenges.js) decides which world the
  // account keeps, this device's world must not go up over it
  if(!(sbUser&&sbReady())||cloudHold)return;
  clearTimeout(cloudT);
  cloudT=setTimeout(()=>{cloudSave(data||buildSave()).catch(()=>{});},4000);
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

function applySave(d){
  // a different save is a different starting point: record where THIS
  // player already is without celebrating steps they finished days ago
  if(typeof journeyPrimeReset==="function")journeyPrimeReset();
  try{
    if(!d||(d.v!==1&&d.v!==2))return false;
    saveOwner=d.owner||null; // remember whose data this is (null for old/guest saves)
    seed=d.seed;buildTerrain();
    objects=new Map(d.objects);
    coins=d.coins;stash=Object.assign({wood:0,stone:0,iron:0,crystal:0,water:0},d.stash);
    /* never undefined: everything that asks "has anything been sold yet"
       (the journey, the 📈, the blocks) reads it every second */
    totals=Object.assign({collected:0,earned:0},d.totals);
    unlocks=Object.assign({loops:false,logic:false,smart:false,vars:false,team:false},d.unlocks);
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
    tut.done=d.v===1?true:!!d.tutDone;
    player=Object.assign({xp:0,level:1,quests:[],lastGift:"",days:0,projects:{},projPrograms:{},myChallenges:[],academy:{},funcLib:[]},d.player||{});
    if(!player.academy)player.academy={};
    if(!player.funcLib)player.funcLib=[];
    if(typeof starsClean==="function")player.stars=starsClean(player.stars);   // ⭐ stars.js
    if(typeof dayClean==="function")player.daily=dayClean(player.daily);       // 🧩 daily.js
    /* pieces the player painted. A save can come from a file somebody else
       wrote, and these are both drawn and named on screen, so they are
       re-encoded from the allowed alphabet rather than trusted. */
    player.myWear=window.CC_WEAR?CC_WEAR.clean(player.myWear):[];
    market=freshMarket();
    if(d.market){
      market.prices=Object.assign(market.prices,d.market.prices||{});
      if(d.market.want)market.want=d.market.want;
      market.wantAt=(d.market.wantIn||MKT_WANT_MS);
      const o=d.market.order;
      // an order whose clock ran out while you were away is simply gone, and
      // so is a FIRST one from before v280: nobody could fill it (economy.js)
      if(o&&o.untilIn>0&&(o.calm||(player.orders|0)>0))market.order={need:o.need,got:o.got||{},until:o.untilIn,reward:o.reward,shape:o.shape||'spread',calm:o.calm?1:0};
    }
    skills=freshSkills();
    if(d.skills)for(const k in skills)if(d.skills[k])skills[k]=d.skills[k];
    robots=d.robots.map(rd=>{
      /* A save can arrive from a file someone else wrote, and the name and
         colour are both rendered. They are cleaned here, where untrusted
         data enters the game, as well as escaped where it is drawn. */
      /* a kind this game does not know is a Robo: it is read off a list, never trusted */
      const r=makeRobot(rd.x,rd.y,safeText(rd.name,24),ROBOT_KINDS[rd.kind]?rd.kind:"robo");
      Object.assign(r,{dir:rd.dir,color:safeColor(rd.color),cap:rd.cap,speed:rd.speed,
        vars:rd.vars||{},hat:rd.hat||null,outfit:rd.outfit||null,shoes:rd.shoes||null,
        inv:Object.assign({wood:0,stone:0,iron:0,crystal:0,water:0},rd.inv),
        energy:rd.energy==null?100:rd.energy});
      applyProg(r,rd.program); // an array (old saves) or {main,routines} — both load
      if(typeof pyRestore==="function")pyRestore(r,rd.py);
      /* 🌙 a robot that was running keeps running, from its program's start */
      if(rd.run&&typeof robotResume==="function")robotResume(r);
      return r;
    });
    selRobot=clamp(d.selRobot||0,0,robots.length-1);
    if(typeof fsLoaded==="function")fsLoaded();   // the first steps, for a save from before they were counted
    // fast-forward growth and respawns by the real time spent away (sim clock restarts at 0)
    const elapsed=Math.max(0,Date.now()-(d.savedAt||Date.now()));
    /* 🌙 the night shift counts from here once the game starts (night.js) */
    if(typeof nightFrom!=="undefined"){
      nightFrom=+d.savedAt>0&&+d.savedAt<=Date.now()?+d.savedAt:0;
      /* a save adopted mid-game (the cloud's) is read at once */
      if(typeof started!=="undefined"&&started&&typeof nightBoot==="function")setTimeout(nightBoot,600);
    }
    let grew=0,back=0;
    /* what lies on the grass keeps its clock while the game is closed; one
       from a save older than the clock has its whole time from now */
    for(const [k2,o] of [...objects]){
      if(o.type!=="item")continue;
      const rem=o.goneIn!==undefined?o.goneIn-elapsed:ITEM_LIFE_MS;
      delete o.goneIn;
      if(rem<=0)objects.delete(k2);else o.until=now+rem;
    }
    for(const [,o] of objects){
      if(o.type==="tree"&&o.stage<2){
        let rem=(o.growIn!==undefined?o.growIn:GROW_MS)-elapsed;
        while(o.stage<2&&rem<=0){o.stage++;grew++;rem+=GROW_MS;}
        delete o.growIn;
        if(o.stage<2)o.growAt=rem;
      }
    }
    respawnQ=[];
    for(const e of (d.respawns||[])){
      const rem=e.rin-elapsed;
      if(rem>0){respawnQ.push({at:rem,x:e.x,y:e.y,type:e.type});continue;}
      const k2=key(e.x,e.y);
      if(objects.has(k2))continue;
      if(e.type==="tree"){
        const stage=Math.min(2,Math.floor(-rem/GROW_MS));
        const o={type:"tree",stage};
        if(stage<2)o.growAt=GROW_MS+rem%GROW_MS;
        objects.set(k2,o);grew++;
      }else{objects.set(k2,{type:e.type});back++;}
    }
    worldTidy(); // seams that outlived their event, and what they left behind
    if(elapsed>60000&&(grew||back))
      pendingAway="🌍 While you were away: "+(grew?grew+" 🌳 grew":"")+(grew&&back?", ":"")+(back?back+" 🪨 returned":"")+"!";
    genAnimals();
    return true;
  }catch(_){return false;}
}
function load(){ // load from this device's localStorage
  try{
    const raw=localStorage.getItem(SAVE_KEY);
    if(!raw)return false;
    return applySave(JSON.parse(raw));
  }catch(_){return false;}
}
// refresh every screen after the world was swapped in (e.g. cloud save applied post-login)
function refreshAllUI(){
  cam.x=(homePos.x+.5)*TILE;cam.y=(homePos.y+.5)*TILE;follow=true;
  fillQuests();updateQuestBadge();
  renderPalette();updateChips();updateHud();updateFab();updateUndoBtns();renderProgram();renderPy();
}
function reUid(list){for(const b of list){b.uid=uid();if(b.t==="if"&&!b.els)b.els=[];if(b.body)reUid(b.body);if(b.els)reUid(b.els);}}
setInterval(saveAuto,8000);
document.addEventListener("visibilitychange",()=>{if(document.hidden)saveAuto();});
