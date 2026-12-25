"use strict";
/* ---------------- boot ---------------- */
function newGame(){
  planDrop();                                 // a robot that was building in the world before (plans.js)
  // a land its robot can work on (worldFits, world.js)
  for(let i=0;i<60;i++){ seed=(Math.random()*1e9)|0; buildTerrain();genObjects(); if(worldFits())break; }
  genAnimals();
  coins=25;stash={wood:0,stone:0,iron:0,crystal:0,water:0};
  totals={collected:0,earned:0,dist:0};
  unlocks=unlocksFrom(null);
  /* Day one's gift is in the starting purse instead of a card: a first
     session is one thing at a time, and a reward the player did nothing to
     earn is not that thing (game-app-design §7). The daily gift starts
     tomorrow, as Day 2. `fresh` keeps the market asleep until graduation. */
  player={xp:0,level:1,quests:[],lastGift:new Date().toDateString(),days:1,projects:{},projPrograms:{},myChallenges:[],academy:{},funcLib:[],fresh:true};
  skills=freshSkills();
  robots=[makeRobot(homePos.x-1,homePos.y+1,"Robo-1")];
  market=freshMarket();
  selRobot=0;
  /* nobody's yet, and nothing of the world that was here before: called in the
     middle of a game (a second account signs in) it kept the old one's trees
     on their way back, its finished tutorial and its owner */
  respawnQ=[]; tut.done=false; saveOwner=null; saveAt=0; cloudTag=cloudShut=null; saveLost=[]; nightFrom=0; pendingAway=null; landGrew=false;
}
// local baseline so a world exists behind the splash and the draw loop has state
isNew=!load();
if(isNew)newGame();
cam.x=(homePos.x+.5)*TILE;cam.y=(homePos.y+.5)*TILE;
fillQuests();updateQuestBadge();
renderPalette();updateChips();updateHud();updateFab();updateUndoBtns();renderProgram();renderPy();
$("questBtn").addEventListener("click",()=>{renderQuests();$("quests").classList.add("open");});
$("qClose").addEventListener("click",()=>$("quests").classList.remove("open"));

/* ---------------- the language, on the first screen ----------------
   The device's own language is already on (langDevice, save.js), and this
   is the switch for a child whose phone is set to one language and who
   reads the other. Hebrew goes on in place; English is a reload, the same
   as Settings, because the Hebrew layer replaced the English strings and
   cannot put them back by guessing. */
(function langPick(){
  const el=$("langPick"); if(!el)return;
  const mark=()=>{ for(const b of el.querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.l===lang)); };
  mark();
  el.addEventListener("click",e=>{
    const b=e.target.closest("button[data-l]"); if(!b)return;
    const v=b.dataset.l, was=lang;
    langSet(v);                     // remembered from now on, even when it is the same
    mark();
    if(v!==was){ sfx("on"); if(v==="en")location.reload(); }
  });
})();

/* ---------------- splash login gate ---------------- */
function splashMsg(t){const el=$("splashStatus");if(el)el.textContent=t||"";}
function startGame(){
  if(started)return;
  $("splash").classList.add("hide");
  started=true;
  worldStay();
  sfx("start");
  if(isNew)say("👋 Hi! I'm Byte, your coding mentor. Let's run through a few quick lessons at the Academy — then the whole open world is yours! 🦉",false);
  /* a world that did not open is spoken of first (worlds.js) */
  if(!worldTell(startOn))startOn();
}
function startOn(){
  /* a link from a friend (share.js) opens their level first; the lesson or
     the coach would land on top of it, so they wait (Later starts the
     lesson this player would have had) */
  const lesson=typeof academyWaits==="function"&&academyWaits();
  const fromFriend=typeof shareArrive==="function"&&shareArrive(lesson);
  // the Academy until its first six are done (academyWaits); after that the map and its coach
  if(fromFriend){}
  else if(lesson)setTimeout(()=>academyStart(),750);
  else if(tutWaits())setTimeout(()=>tutSet(1),800);
  /* world news like any other: it waits for a calm world and its turn in
     the queue, behind the daily gift, instead of landing on top of it */
  if(landGrew){landGrew=false;if(!lesson)worldNews("🌍 The land grew! And by your house there is open ground now, with room to build.",true,Infinity);}
  if(pendingAway){const msg=pendingAway;pendingAway=null;worldNews(msg,true);}
  setTimeout(dailyGift,tut.done?900:9000);
  /* 🌙 what the robots did while the game was closed (night.js) */
  if(typeof nightBoot==="function")setTimeout(nightBoot,600);
}
let entering=false;
async function enterGame(tryCloud){
  if(started||entering)return;
  entering=true;
  let keepLocal=null;
  try{ keepLocal=sessionStorage.getItem("cc_keep_local"); sessionStorage.removeItem("cc_keep_local"); }catch(_){}
  /* a restored session may still be renewing (offline, or a slow network):
     wait for it a moment, never for long */
  if(sbUser&&sbReady()&&typeof sbFresh==="function")
    await Promise.race([sbFresh(),new Promise(r=>setTimeout(r,2500))]);
  if(keepLocal&&sbUser&&sbReady()){
    /* the player just imported a file, asked for a New World or went back to
       a kept one: what is on this device is the world now, here and in their
       account. What the account had is kept here first when it was played on
       another device since (cloudPush, challenges.js): the flag is the copy
       this device had sent */
    saveOwner=sbUser.uid; cloudTag=+keepLocal>1?+keepLocal:null; cloudShut=null;
    try{ await cloudPush(); }catch(_){}
  }else if(tryCloud&&sbUser&&sbReady()){
    // which world the account plays: challenges.js, cloudAdopt
    splashMsg("☁️ Loading your world…");
    try{ await cloudAdopt(); }
    catch(_){ splashMsg("⚠️ Couldn't reach the cloud — playing on this device."); }
  }
  entering=false;
  startGame();
}
const PRIV_LINK='<div class="sp-priv"><a href="./privacy.html" target="_blank" rel="noopener">Privacy policy</a></div>';
/* The first screen asks nothing of a player who is not signed in: ▶ Play
   and the privacy policy. Signing in lives on Me ▸ Account & save
   (renderAuthBox, challenges.js), and a session, once made, is kept until
   the player logs out — a sign-in form on every launch was a website's
   habit, not an app's (the owner, 2026-12-15). Nor does it say what is
   closed to a younger player: that is said where they meet it. */
function renderSplashAuth(){
  const box=$("splashAuth"); if(!box)return;
  $("playBtn").textContent="▶ Play";
  if(!sbReady()){ box.innerHTML=PRIV_LINK; return; }
  if(sbUser&&ageOk()){
    // "delete account" sits next to "log out" so it is findable without
    // digging — App Store review has to be able to reach it too. Every
    // part is its own element: Hebrew matches whole text nodes.
    box.innerHTML='<div class="sp-welcome"><span>☁️ Signed in as</span> <b></b> · <button id="spLogout" class="sp-link">log out</button> · <button id="spDelete" class="sp-link danger">delete account</button></div>';
    box.querySelector(".sp-welcome b").textContent=userName(sbUser)||"player";
    $("spLogout").addEventListener("click",()=>{sbLogout();renderSplashAuth();});
    $("spDelete").addEventListener("click",openDeleteAccount);
    box.insertAdjacentHTML("beforeend",PRIV_LINK);
    return;
  }
  box.innerHTML=PRIV_LINK;
}
// In the native shell the save may need recovering from device storage
// before anything reads it; nativeInit resolves true only when it reloaded.
// In a browser it resolves false immediately and changes nothing.
(typeof nativeInit==="function"?nativeInit():Promise.resolve(false)).then(reloading=>{
  if(reloading)return;
  // the age is asked where it matters (agegate.js), and here only for a
  // session kept from before there was a question: sbRestore goes to the server
  ageGateInit(()=>{ renderSplashAuth(); sbRestore().then(renderSplashAuth).catch(()=>{}); });
  /* The first real screen is in the page now. Two frames so it has actually
     been painted, then the native launch screen lifts off it. Not inside
     ageGateInit's callback: if there is a question, that waits for the child
     to answer it, and they cannot answer what they cannot see. */
  if(typeof nativeSplashHide==="function")
    requestAnimationFrame(()=>requestAnimationFrame(nativeSplashHide));
});
$("playBtn").addEventListener("click",()=>enterGame(true));
/* Under ▶ Play, for somebody who comes back: the one thing that is waiting,
   when something is. It said "Day 2 of your adventure" every time the game
   was opened on day one, a day that had not come and a gift that did not. */
(function splashBack(){
  if(isNew)return;
  const lesson=academyWaits(), today=new Date().toDateString();
  let moved=false; try{moved=sessionStorage.getItem("cc_moved")==="1";sessionStorage.removeItem("cc_moved");}catch(_){}
  const night=nightFrom&&Date.now()-nightFrom>=NIGHT_AWAY&&robots.some(r=>r.running);
  const say=moved?"☁️ Your world from your other device is ready!"
    :lesson?"🎓 Carry on from lesson "+(academyNextI()+1)+" — welcome back!"
    :night?"🌙 Your robots worked while you were away!"
    :player.lastGift!==today?"🎁 Day "+((player.days|0)+1)+" of your adventure — welcome back!":"";
  if(!say)return;
  const p=$("playBtn"), b=document.createElement("button");
  b.id="contBtn"; b.type="button"; b.textContent=say;
  b.addEventListener("click",()=>p.click());
  $("splashSay").appendChild(b);            // its place is kept from the first moment (early.js)
})();
/* From here the child can play. A script that broke before this line is a
   game that never started, and oops.js says so; one that breaks after it
   (the picture behind the splash, say) is not worth stopping anyone. */
CC_ERR.booted=true;

/* The picture behind it (scene-art.js): painted once for this screen, with
   its hilltop under the robot's feet wherever the layout has put them —
   and again only when that moves, by a turn of the phone or by the small
   print arriving under Play. */
(function splashArt(){
  const sp=$("splash"), cv=$("splashArt"), bot=$("splashBot");
  if(!sp||!cv||!bot||!window.CC_SCENE)return;
  let was="";
  const paint=()=>{
    if(sp.classList.contains("hide"))return;
    const w=sp.clientWidth, h=Math.max(sp.clientHeight,sp.scrollHeight);
    const foot=bot.getBoundingClientRect().bottom-sp.getBoundingClientRect().top+sp.scrollTop-12*bot.clientHeight/190;
    const k=[w,h,Math.round(foot)].join();
    if(k===was||w<10)return;was=k;
    cv.style.height=h+"px";
    CC_SCENE.title(cv,w,h,foot);
  };
  paint();
  if(window.ResizeObserver){const ro=new ResizeObserver(paint);ro.observe(sp);for(const id of ["splashAuth","splashStatus"])if($(id))ro.observe($(id));}
  addEventListener("resize",paint);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(paint);
})();

/* The splash's robot is the game's own, drawn by the rig and waving hello.
   The CSS mascot it replaces was the old robot, so the first thing a
   player saw was a robot they would never meet. Somebody who comes back is
   met by THEIRS, in the clothes they gave it. It is drawn only while
   the splash is up and nothing covers it, and it stops for good once the
   splash is hidden — the splash has paid for animating after it was gone
   before (test/perf.js). */
(function splashBot(){
  const cv=$("splashBot"); if(!cv||!window.CC_RIG)return;
  const W=220, H=190, d=Math.min(2,window.devicePixelRatio||1);
  cv.width=W*d; cv.height=H*d;
  const g=cv.getContext("2d"), t0=performance.now();
  const frame=now=>{
    const sp=$("splash"); if(!sp||sp.classList.contains("hide"))return;
    /* the gate is shown by .open — NOT offsetParent, which is null for
       anything position:fixed, the gate included, so that test never saw it
       and the robot was drawn 60 times a second underneath */
    const ag=$("agegate");
    if(!(ag&&ag.classList.contains("open"))){
      /* a wave, then a breath, over and over */
      const t=now-t0, cyc=t%3600, P=cyc<1600?CC_RIG.pose("wave",cyc/1600,t,{fs:0}):CC_RIG.pose("idle",0,t,{fs:0});
      const r=isNew?null:(robots[selRobot]||robots[0]);
      g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);
      CC_RIG.drawStill(g,W/2,H-12,1.72,.25,r?safeColor(r.color):"#ffb830",P,
        {t,kind:r?r.kind:"robo",wear:r?{hat:r.hat,outfit:r.outfit,shoes:r.shoes}:{}});
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();

/* Registering and walking away was not enough to get an update onto a phone.
   Two things kept an old build alive there: the browser serves sw.js itself
   from its own HTTP cache (for up to a day) unless told not to, and a page
   that is already open never re-runs its scripts — an app resumed from the
   home screen can sit on a build from days ago while the server has moved on.

   So: never cache the worker script, check for a new one on load and every
   time the app comes back to the foreground, and reload once when a new
   worker actually takes over. The reload is guarded, because a page that
   reloads on every controllerchange can loop. */
/* And in the packaged app there is no worker at all: the files are already
   local, www/ deliberately ships no sw.js, and a worker aimed at
   capacitor://localhost would only add a way to fail. */
if("serviceWorker" in navigator&&location.protocol.indexOf("http")===0
   &&!(typeof isNative==="function"&&isNative())){
  navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(reg=>{
    const check=()=>{ try{ reg.update().catch(()=>{}); }catch(e){} };   // offline is no news
    check();
    document.addEventListener("visibilitychange",()=>{ if(!document.hidden)check(); });
    window.addEventListener("focus",check);
  }).catch(()=>{});
  /* Read before the event, not inside it: by the time controllerchange fires
     there is always a controller, so the first install would look like an
     update and reload a page that is already running the newest code. */
  const hadController=!!navigator.serviceWorker.controller;
  let reloading=false;
  /* Not over a child who is playing: the new version arrives a few seconds
     after the game opens, in the middle of the first lesson of the day, and
     the page went back to the first screen by itself. It waits for them to
     have been away for five minutes; and any fresh start has it anyway. */
  const go=()=>{ if(reloading)return; reloading=true; location.reload(); };
  let waits=false, left=0;
  navigator.serviceWorker.addEventListener("controllerchange",async()=>{
    if(!hadController)return;
    /* opened while the new version was already out, it came from the server
       (sw.js): this page is that version, and there is nothing to load again.
       The newest copy is the last one; the one before it may still be there */
    try{ if((await caches.keys()).filter(k=>/^codecraft-/.test(k)).pop()==="codecraft-"+CC_BUILD)return; }catch(_){}
    if(started)waits=true; else go();
  });
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden)left=Date.now();
    else if(waits&&left&&Date.now()-left>300000)go();
  });
}
