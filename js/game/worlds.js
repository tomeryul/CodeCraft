"use strict";
/* =====================================================================
   A world is never lost
   ---------------------------------------------------------------------
   The world a child built is the one thing in this game that cannot be made
   again, and until v283 it could go without a word. One thing in the save the
   game could not read, and a new, empty world was written over all of it. A
   New World, a file brought in or a sign-in put another in its place. All
   eight ways were tried for real, and all eight lost it.

   So a world that gives up its place is KEPT, here on this device, and can be
   gone back to — which keeps the one it replaces, so there is no wrong button.
   And each new day puts aside how the last one was left: that is what opens
   when today's will not.

   What is kept is the save as it was written, letter for letter (`raw`), never
   a copy made by reading it: the point of keeping one that did not open is
   that a later version may read what this one could not (worldMend).

   Reading a save piece by piece is save.js; which world an account plays is
   challenges.js (cloudAdopt). test/worlds.js.
   ===================================================================== */
const KEPT_KEY="codecraft_kept_v1";
const KEPT_MAX=3;                    // beside the day's copy
/* why: "day" how a day was left · "reset" a New World · "import" a file ·
   "account" signing in · "device" played on another device too · "swap" went
   back to another · "bad" did not open whole · "mended" opens again now */

/* ---------------- the shelf ---------------- */
function keptAll(){
  try{const a=JSON.parse(localStorage.getItem(KEPT_KEY));return Array.isArray(a)?a.filter(e=>e&&typeof e.raw==="string"&&e.raw):[];}
  catch(_){return [];}
}
function keptWrite(a){
  const json=a.length?JSON.stringify(a):null;
  try{if(json)localStorage.setItem(KEPT_KEY,json);else localStorage.removeItem(KEPT_KEY);}
  catch(_){return false;}
  if(typeof nativeMirror==="function")nativeMirror(KEPT_KEY,json,true);   // the phone may throw a web view's storage away (native.js)
  return true;
}
/* The one to part with first: the oldest of what the player put away, then the
   oldest that did not open, and the day's copy last of all */
function keptLeast(a,hold){
  const rank=e=>e.why==="day"?2:e.why==="bad"||e.why==="mended"?1:0;
  let k=-1;
  a.forEach((e,i)=>{if(!(hold||[]).includes(e.id)&&(k<0||rank(e)<rank(a[k])||(rank(e)===rank(a[k])&&e.kept<a[k].kept)))k=i;});
  return k;
}
function keptPut(a,hold){
  while(a.filter(e=>e.why!=="day").length>KEPT_MAX){
    const others=a.filter(e=>e.why!=="day"), k=keptLeast(others,hold);
    if(k<0)break;
    a.splice(a.indexOf(others[k]),1);
  }
  /* no room on the device: one fewer, until they fit */
  while(!keptWrite(a)){const k=keptLeast(a,hold);if(k<0)return false;a.splice(k,1);}
  return true;
}
/* room for the world being played (savePut, save.js): one kept world less */
function worldsRoom(){
  const a=keptAll(); if(!a.length)return false;
  a.splice(keptLeast(a),1);
  return keptWrite(a)||keptWrite([]);
}
/* worth keeping: something was done in it. The world a new player is given
   while they look for the sign-in form is not */
function worldWorth(d){
  if(!d)return true;                 // it could not even be read: who knows
  const p=isTable(d.player)?d.player:{}, t=isTable(d.totals)?d.totals:{};
  return (p.level|0)>1||(t.collected|0)>0||(t.earned|0)>0||(Array.isArray(d.robots)&&d.robots.length>1)||
    Object.keys(p.academy||{}).length>0||(p.myChallenges||[]).length>0;
}
function worldEntry(why,raw,d){
  const p=d&&isTable(d.player)?d.player:{};
  return {id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),why,kept:Date.now(),build:CC_BUILD,
    at:d&&+d.savedAt||0,seed:d&&d.seed||0,owner:d&&d.owner||null,lvl:p.level|0,bots:d&&Array.isArray(d.robots)?d.robots.length:0,raw};
}
const worldRead=raw=>{try{return JSON.parse(raw);}catch(_){return null;}};
/* → false only when there is no room for it: a world with nothing in it, or one
   that is here already, needs no keeping */
function worldKeep(why,raw,hold){
  if(!raw)return true;
  const d=worldRead(raw);
  if(d&&why!=="bad"&&!worldWorth(d))return true;
  const e=worldEntry(why,raw,d), a=keptAll();
  /* the same moment of the same world twice is once; and a world that keeps
     not opening whole is put aside once a version, not once a start */
  if(a.some(k=>k.raw===raw||(d&&k.why!=="day"&&k.seed===e.seed&&(k.at===e.at||(why==="bad"&&k.why==="bad"&&k.build===e.build)))))return true;
  /* two devices played at once hand the same world to and fro: one place on
     the shelf for that, or they would push everything else off it */
  const b=why==="device"?a.filter(k=>k.why!=="device"||k.seed!==e.seed):a;
  b.unshift(e);
  return keptPut(b,[e.id].concat(hold||[]));
}
/* How the last day was left. Written at the first start of a new day and never
   twice in one: today's own mistakes must not push yesterday out. */
function worldDay(raw){
  const d=worldRead(raw), a=keptAll(), i=a.findIndex(e=>e.why==="day"), day=t=>new Date(t).toDateString();
  if(!d||!worldWorth(d))return;
  if(i>=0&&(a[i].at===d.savedAt||(a[i].seed===d.seed&&day(d.savedAt)===day(Date.now()))))return;
  if(i>=0)a.splice(i,1);
  a.push(worldEntry("day",raw,d));
  keptPut(a);
}
function worldDayRaw(){const e=keptAll().find(e=>e.why==="day");return e?e.raw:null;}

/* A world that did not open is tried again by every new version, once. The one
   being played is put back after it: reading a save is what puts it on screen. */
let worldMended=null;
function worldMend(raw){
  const a=keptAll(), due=a.filter(e=>e.why==="bad"&&e.build!==CC_BUILD);
  if(!due.length)return;
  for(const e of due){
    e.build=CC_BUILD;
    if(saveOpen(e.raw)==="whole"){e.why="mended";worldMended=e;}
  }
  keptWrite(a);
  saveOpen(raw);
}

/* ---------------- going back to one ---------------- */
/* The world being played, written down and put on the shelf; from here on
   nothing is saved over what takes its place. Stopped at any moment, both
   exist. → false, and the game goes on as it was, when there is no room. */
function worldAside(why,hold){
  saveAway=false; saveNow();
  let cur=null; try{cur=localStorage.getItem(SAVE_KEY);}catch(_){}
  saveOff=true; clearTimeout(saveT);
  return worldKeep(why,cur,hold)||worldNoRoom();
}
function worldNoRoom(){ saveOff=false; toast("⚠️ There is no room on this device for two worlds."); return false; }
function worldBack(e){
  if(!worldAside("swap",[e.id]))return;
  if(!savePut(e.raw))return worldNoRoom();
  keptWrite(keptAll().filter(k=>k.id!==e.id));       // and only now does the shelf let go of it
  worldStart();
}
/* Start again from what is on this device, whatever the account has. The flag
   is which copy of the account's this device had last (enterGame, boot.js). */
function worldStart(){
  try{sessionStorage.setItem("cc_keep_local",String(cloudMine()&&cloudTag||1));}catch(_){}
  location.reload();
}
/* A New World (settings.js). In the app a missing save is one the phone threw
   away, and it is put back from the device's own copy (nativeRestore), so a New
   World came back as the old one: that copy has to go first. */
function worldNew(){
  if(!worldAside("reset"))return;
  try{localStorage.removeItem(SAVE_KEY);}catch(_){}
  (typeof nativeForget==="function"?nativeForget(SAVE_KEY):Promise.resolve()).then(worldStart);
}
/* A file (shop.js) → false when it is not a world. It is looked at before
   anything is replaced: {"v":2} used to be enough to lose the world for. */
function worldImport(text){
  /* JSON.parse keeps a literal "__proto__" as an own property, and the
     loader hands these objects to Object.assign, whose [[Set]] would run
     the prototype setter. Drop those keys before anything touches them. */
  let d=null;
  try{d=JSON.parse(text,(k,v)=>(k==="__proto__"||k==="constructor"||k==="prototype")?undefined:v);}catch(_){}
  if(!saveReads(d)||!Array.isArray(d.objects)||!Array.isArray(d.robots)||!d.robots.length||(d.v===2&&!isTable(d.player)))return false;
  /* whose it was, and which copy of an account's, is another device's business */
  d.owner=null; delete d.cloudAt; delete d.cloudShut;
  /* The reload fires visibilitychange, whose save wrote the world still in
     memory straight back over the file just brought in: saving is off from
     here (worldAside), the switch account deletion uses for the same race. */
  if(worldAside("import")){ if(savePut(JSON.stringify(d)))worldStart(); else worldNoRoom(); }
  return true;
}
/* A copy as a file. In the app a web view saves no files: the phone's own share
   sheet does ("Save to Files"), and it said "World exported!" over nothing. */
const WORLD_FILE="codecraft-world.json";
function worldFile(raw){try{return new File([raw],WORLD_FILE,{type:"application/json"});}catch(_){return null;}}
function worldExportable(){
  if(!isNative())return true;
  const f=worldFile("{}");
  try{return !!(f&&navigator.canShare&&navigator.canShare({files:[f]}));}catch(_){return false;}
}
function worldExport(raw){
  if(!raw){ saveNow(); try{raw=localStorage.getItem(SAVE_KEY);}catch(_){} }
  raw=raw||JSON.stringify(buildSave());
  if(isNative()){
    navigator.share({files:[worldFile(raw)]}).then(()=>toast("💾 World exported!")).catch(()=>{});
    return;
  }
  const a=document.createElement("a"), u=URL.createObjectURL(new Blob([raw],{type:"application/json"}));
  a.href=u;a.download=WORLD_FILE;a.click();
  setTimeout(()=>URL.revokeObjectURL(u),2000);
  toast("💾 World exported!");
}

/* ---------------- on Me ▸ Account & save ---------------- */
const WORLD_WHY={
  day:"How you left it that day.",
  reset:"From before you started a new world.",
  import:"From before you brought in a file.",
  account:"It was here when you signed in.",
  device:"It was played on another device.",
  swap:"From before you went back to another one.",
  bad:"It did not open whole. An update may open it.",
  mended:"It did not open before. Now it does."
};
function worldDate(t){
  try{return new Date(t).toLocaleDateString(lang==="he"?"he-IL":"en-US",{day:"numeric",month:"long"});}catch(_){return "";}
}
/* the worlds this player may see: another account's stay with it */
function worldsShown(){
  const uid=sbUser&&sbUser.uid;
  return keptAll().filter(e=>!(uid&&e.owner&&e.owner!==uid)).sort((a,b)=>(b.at||b.kept)-(a.at||a.kept));
}
/* Safari, and every browser on an iPhone, clears what a site stored when it has
   not been opened for a week. Said where a world can be kept from it — not to
   whoever has an account, the app, or the game on their home screen. */
function worldNote(el){
  const ua=navigator.userAgent;
  const clears=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&/Safari/.test(ua)&&!/Chrome|Chromium|Edg|Firefox/.test(ua));
  let home=!!navigator.standalone; try{home=home||matchMedia("(display-mode: standalone)").matches;}catch(_){}
  if(!clears||home||isNative()||sbUser)return;
  const d=document.createElement("div");d.className="authnote kw-note";
  d.textContent="This browser can clear a world that was not opened for a week. "+(ageNo()?"A copy":"An account or a copy")+" keeps it safe.";
  el.appendChild(d);
}
function worldRows(el){
  const a=worldsShown(); if(!a.length)return;
  const h=document.createElement("h4");h.className="qsec";h.dataset.band="account";h.textContent="🌍 Kept worlds";el.appendChild(h);
  for(const e of a){
    /* each word and each number its own element: Hebrew matches whole text nodes */
    const c=ccCard(el,{em:e.why==="bad"?"🧩":e.why==="day"?"🌙":"🌍",name:"Your world on "+worldDate(e.at||e.kept),
      meta:(e.lvl?'<span>Lv '+(e.lvl|0)+'</span>':'')+(e.bots?' · <span class="kw-n"><span>'+(e.bots|0)+'</span> <span>'+(e.bots===1?"robot":"robots")+'</span></span>':''),
      desc:WORLD_WHY[e.why]||"",badge:"↩",cls:"kw-row",onTap:()=>worldAsk(e)});
    c.dataset.why=e.why;
  }
}
function worldCard(ic,title,how,btns){
  return pwOpen(c=>{
    c.classList.add("kw-card");
    c.appendChild(pwEl("div","pw-ic",ic));
    c.appendChild(pwEl("div","pw-title",title));
    c.appendChild(pwEl("p","pw-how",how));
    const bs=pwEl("div","pw-btns");
    for(const b of btns)pwBtn(bs,b[0],b[1],b[2],b[3]||(()=>{}));
    c.appendChild(bs);
  },title);
}
/* One that did not open whole is not a place to go: what there is of it is what
   is being played. It can leave the device as a file, for whoever can help. */
function worldAsk(e){
  if(e.why==="bad")worldCard("🧩","This world does not open yet","It is kept on this device. An update may open it, and then you can go back to it.",
    [["pw-go","👍","OK"]].concat(worldExportable()?[["pw-alt","💾","Export a copy",()=>worldExport(e.raw)]]:[]));
  else worldCard("🌍","Go back to this world?","The one you have now will be kept here too.",
    [["pw-go","↩","Go back to it",()=>worldBack(e)],["pw-alt","","Not now"]]);
}

/* ---------------- what is said ----------------
   After ▶ Play, once, and only when something did not open: never a word of
   what was wrong with it, always where the world is. `go` is the rest of the
   start (the lesson, the coach, the gift), which waits for the answer. */
const WORLD_SAY={
  shut:["Your world did not open","It is not lost: it is kept on this device. Play in a new one for now. An update may open it, and then you can go back.","Play in a new world"],
  day:["This is your world from the last time you played","What you did after that did not open. It is kept on this device.","Go on"],
  part:["Part of your world did not open","The rest is here, and the whole of it is kept on this device.","Go on"],
  cloud:["The world in your account did not open","It is not lost: it is still there, and kept on this device too. An update may open it. You can go on here for now.","Go on"]
};
function worldTell(go){
  const m=worldMended, s=WORLD_SAY[loadHow];
  if(!m&&!s)return false;
  worldMended=null; loadHow=loadHow==="shut"?"":"whole";
  const o=m?worldCard("🎉","Your old world opens again!","You can go back to it. The one you have now will be kept too.",
      [["pw-go","↩","Go back to it",()=>worldBack(m)],["pw-alt","","Stay here"]])
    :worldCard("🌍",s[0],s[1],[["pw-go","▶",s[2]]]);
  o._bye=()=>{if(!saveOff)go();};
  return true;
}
/* The device has no room and nothing left to throw out, or lets nothing be
   written at all: said once a session. A game that only looks as if it saves is
   the worst of all. */
let worldFullSaid=false;
function worldFull(){
  if(worldFullSaid||!started)return;
  worldFullSaid=true;
  worldCard("💾","Your world is not being saved","This device is full, or does not let the game save. Ask a grown-up to help.",[["pw-go","👍","OK"]]);
}
/* A browser short of room throws out what it was not asked to keep. Asked on
   ▶ Play, quietly: only Firefox would put a question to the child for it. */
function worldStay(){
  try{ if(!isNative()&&!/firefox/i.test(navigator.userAgent)&&navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{}); }catch(_){}
}
