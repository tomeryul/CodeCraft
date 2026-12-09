"use strict";
/* ---------------- boot ---------------- */
function newGame(){
  seed=(Math.random()*1e9)|0;
  buildTerrain();genObjects();genAnimals();
  coins=25;stash={wood:0,stone:0,iron:0,crystal:0,water:0};
  totals={collected:0,earned:0,dist:0};
  unlocks={loops:false,logic:false,smart:false,vars:false,team:false};
  /* Day one's gift is in the starting purse instead of a card: a first
     session is one thing at a time, and a reward the player did nothing to
     earn is not that thing (game-app-design §7). The daily gift starts
     tomorrow, as Day 2. `fresh` keeps the market asleep until graduation. */
  player={xp:0,level:1,quests:[],lastGift:new Date().toDateString(),days:1,projects:{},projPrograms:{},myChallenges:[],academy:{},funcLib:[],fresh:true};
  skills=freshSkills();
  robots=[makeRobot(homePos.x-1,homePos.y+1,"Robo-1")];
  market=freshMarket();
  selRobot=0;
}
// local baseline so a world exists behind the splash and the draw loop has state
isNew=!load();
if(isNew)newGame();
cam.x=(homePos.x+.5)*TILE;cam.y=(homePos.y+.5)*TILE;
fillQuests();updateQuestBadge();
renderPalette();updateChips();updateHud();updateFab();updateUndoBtns();renderProgram();renderPy();
$("questBtn").addEventListener("click",()=>{renderQuests();$("quests").classList.add("open");});
$("qClose").addEventListener("click",()=>$("quests").classList.remove("open"));

/* ---------------- splash login gate ---------------- */
function splashMsg(t){const el=$("splashStatus");if(el)el.textContent=t||"";}
function startGame(){
  if(started)return;
  $("splash").classList.add("hide");
  started=true;
  sfx(660,.08);sfx(880,.08,.1);
  if(isNew)say("👋 Hi! I'm Byte, your coding mentor. Let's run through a few quick lessons at the Academy — then the whole open world is yours! 🦉",false);
  /* a link from a friend (share.js) opens their level first; the lesson or
     the coach would land on top of it, so they wait (Later starts the
     lesson a new player would have had) */
  const fromFriend=typeof shareArrive==="function"&&shareArrive(isNew);
  // brand-new players start with the guided Academy; returning players get the map coach
  if(fromFriend){}
  else if(isNew&&typeof academyComplete==="function"&&!academyComplete())
    setTimeout(()=>academyStart(),750);
  else if(!tut.done)setTimeout(()=>tutSet(1),800);
  /* world news like any other: it waits for a calm world and its turn in
     the queue, behind the daily gift, instead of landing on top of it */
  if(pendingAway){const msg=pendingAway;pendingAway=null;worldNews(msg,true);}
  setTimeout(dailyGift,tut.done?900:9000);
}
let entering=false;
async function enterGame(tryCloud){
  if(started||entering)return;
  entering=true;
  let keepLocal=false;
  try{ keepLocal=sessionStorage.getItem("cc_keep_local")==="1"; sessionStorage.removeItem("cc_keep_local"); }catch(_){}
  if(keepLocal&&sbUser&&sbReady()){
    /* the player just imported a file or asked for a New World: what is on
       this device is the world now, here and in their account */
    try{ saveOwner=sbUser.uid; await cloudSave(buildSave()); }catch(_){}
  }else if(tryCloud&&sbUser&&sbReady()){
    splashMsg("☁️ Loading your world…");
    try{
      const cloud=await cloudLoad();
      if(cloud){ if(applySave(cloud)){isNew=false;saveOwner=sbUser.uid;refreshAllUI();} }
      else {
        // brand-new account with no cloud save yet. Only keep the current on-screen
        // progress if it's this account's own (or a guest's) — never inherit a
        // DIFFERENT signed-in user's local data (that leaked their My Challenges etc.)
        if(saveOwner&&saveOwner!==sbUser.uid){ newGame(); isNew=true; refreshAllUI(); }
        saveOwner=sbUser.uid;
        await cloudSave(buildSave());
      }
    }catch(_){ splashMsg("⚠️ Couldn't reach the cloud — playing on this device."); }
  }
  entering=false;
  startGame();
}
const PRIV_LINK='<div class="sp-priv"><a href="./privacy.html" target="_blank" rel="noopener">Privacy policy</a></div>';
function renderSplashAuth(){
  const box=$("splashAuth"); if(!box)return;
  if(!sbReady()){ box.innerHTML=PRIV_LINK; $("playBtn").textContent="▶ Play"; return; }
  // under the cutoff: no sign-in offered, and nothing to try
  if(!ageOk()){ box.innerHTML='<div class="agenote">'+AGE_NOTE+'</div>'+PRIV_LINK; $("playBtn").textContent="▶ Play"; return; }
  if(sbUser){
    // "delete account" sits next to "log out" so it is findable without
    // digging — App Store review has to be able to reach it too.
    box.innerHTML='<div class="sp-welcome">☁️ Signed in as <b>'+esc(sbUser.email||"player")+'</b> · <button id="spLogout" class="sp-link">log out</button> · <button id="spDelete" class="sp-link danger">delete account</button></div>';
    $("playBtn").textContent="▶ Play";
    $("spLogout").addEventListener("click",()=>{sbLogout();renderSplashAuth();});
    $("spDelete").addEventListener("click",openDeleteAccount);
    box.insertAdjacentHTML("beforeend",PRIV_LINK);
    return;
  }
  box.innerHTML=
    '<div class="sp-card"><div class="sp-h">☁️ Sign in to save your world to your account</div>'+
    '<input id="spEmail" type="email" placeholder="Email" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next">'+
    '<input id="spPass" type="password" placeholder="Password (6+)" autocomplete="current-password" enterkeyhint="go">'+
    '<div class="sp-row"><button class="authbtn go" id="spLogin">Log in</button><button class="authbtn" id="spSignup">Sign up</button></div>'+
    '<div id="spMsg" class="sp-msg"></div></div>'+PRIV_LINK;
  $("playBtn").textContent="▶ Play offline";
  const m=t=>{$("spMsg").textContent=t;};
  const creds=()=>[($("spEmail").value||"").trim(),$("spPass").value||""];
  if(typeof authKeys==="function")authKeys($("spEmail"),$("spPass"),$("spLogin"));
  $("spLogin").addEventListener("click",async()=>{
    const[e,p]=creds(); if(!e||p.length<6)return m("Enter your email and a 6+ character password");
    m("⏳ Logging in…");
    try{ sbSaveSession(await sbAuth("token?grant_type=password",{email:e,password:p})); if(typeof renderAuthBox==="function")renderAuthBox(); enterGame(true); }
    catch(err){ m("⚠️ "+err.message); }
  });
  $("spSignup").addEventListener("click",async()=>{
    const[e,p]=creds(); if(!e||p.length<6)return m("Enter your email and a 6+ character password");
    m("⏳ Creating your account…");
    try{
      const d=await sbAuth("signup",{email:e,password:p});
      if(sbSaveSession(d)){ if(typeof renderAuthBox==="function")renderAuthBox(); enterGame(true); }
      else m("📧 Check your email to confirm your address, then log in!");
    }catch(err){ m("⚠️ "+err.message); }
  });
}
// In the native shell the save may need recovering from device storage
// before anything reads it; nativeInit resolves true only when it reloaded.
// In a browser it resolves false immediately and changes nothing.
(typeof nativeInit==="function"?nativeInit():Promise.resolve(false)).then(reloading=>{
  if(reloading)return;
  // The age answer decides whether a sign-in box is offered at all, so it has
  // to be settled before the splash renders one.
  ageGateInit(()=>{ renderSplashAuth(); sbRestore().then(renderSplashAuth).catch(()=>{}); });
  /* The first real screen — the age gate, or the splash behind it — is in
     the page now. Two frames so it has actually been painted, then the
     native launch screen lifts off it. Not inside ageGateInit's callback:
     that waits for the child to answer the gate, and they cannot answer
     a gate they cannot see. */
  if(typeof nativeSplashHide==="function")
    requestAnimationFrame(()=>requestAnimationFrame(nativeSplashHide));
});
$("playBtn").addEventListener("click",()=>enterGame(true));

/* The splash's robot is the game's own, drawn by the rig and waving hello.
   The CSS mascot it replaces was the old robot, so the first thing a
   player saw was a robot they would never meet. It is drawn only while
   the splash is up and nothing covers it (the age gate sits on top of it
   at first), and it stops for good once the splash is hidden — the splash
   has paid for animating after it was gone before (test/perf.js). */
(function splashBot(){
  const cv=$("splashBot"); if(!cv||!window.CC_RIG)return;
  const W=180, H=160, d=Math.min(2,window.devicePixelRatio||1);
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
      g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);
      CC_RIG.drawStill(g,W/2,H-14,1.5,.25,"#ffb830",P,{t});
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
   local, www/ deliberately ships no sw.js, and a network-first worker aimed
   at capacitor://localhost would only add a way to fail. */
if("serviceWorker" in navigator&&location.protocol.indexOf("http")===0
   &&!(typeof isNative==="function"&&isNative())){
  navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(reg=>{
    const check=()=>{ try{ reg.update(); }catch(e){} };
    check();
    document.addEventListener("visibilitychange",()=>{ if(!document.hidden)check(); });
    window.addEventListener("focus",check);
  }).catch(()=>{});
  /* Read before the event, not inside it: by the time controllerchange fires
     there is always a controller, so the first install would look like an
     update and reload a page that is already running the newest code. */
  const hadController=!!navigator.serviceWorker.controller;
  let reloading=false;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{
    if(reloading||!hadController)return;
    reloading=true;
    location.reload();
  });
}
