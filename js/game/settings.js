"use strict";
/* =====================================================================
   Settings
   ---------------------------------------------------------------------
   These rows used to sit at the bottom of the Shop, under "buy a robot"
   and "sell the bank". Nothing here costs coins and nothing the Shop
   sells is a setting; they shared a sheet, not a subject. Turning the
   music off meant scrolling past four things for sale.

   Export and Import are deliberately NOT here — the Account & save page
   already carries them, and two copies of a destructive-adjacent action
   in two places is how you end up restoring the wrong file.
   ===================================================================== */
function settingsRow(el,em,title,sub,btnText,fn,cls){
  const d=document.createElement("div"); d.className="shopitem";
  d.innerHTML='<div class="em">'+em+'</div><div class="tx"><b>'+title+
              '</b><small>'+sub+'</small></div>';
  /* no action, no button: a greyed "None" still looked like a control
     (design-audit stage 5) — the line under the title already says why */
  if(btnText==null){ el.appendChild(d); return d; }
  const b=document.createElement("button");b.type="button";
  b.textContent=btnText; if(cls)b.className=cls;
  b.addEventListener("click",()=>{fn();});
  d.appendChild(b); el.appendChild(d);
  return d;
}

/* On and off is a switch (css/help.css). Its name is the row's, and what a
   screen reader is told is whether it is on. */
function settingsSwitch(el,em,title,sub,on,fn){
  const d=settingsRow(el,em,title,sub,"",fn,"sw"), b=d.querySelector("button");
  b.setAttribute("role","switch");b.setAttribute("aria-label",title);b.setAttribute("aria-checked",on?"true":"false");
}

function renderSettings(){
  const el=$("settingsList"); if(!el)return;
  el.innerHTML="";

  settingsSwitch(el,muted?"🔇":"🔊","Sound","Tools, coins and your robot's own voice.",!muted,()=>{
      muted=!muted;
      if(muted){musicStop();setTimeout(()=>{if(muted)CC_SOUND.sleep();},400);}
      else{CC_SOUND.wake();sfx("on");if(!musicOff)musicStart();}
      saveSoon(); renderSettings();
    });

  /* Music is its own switch. "Sound off" silences everything; plenty of
     players want the blips that tell them the robot did something and not
     a loop underneath them. */
  settingsSwitch(el,musicOff?"🔇":"🎵","Music","A tune for the world, one for levels, birds and waves.",!musicOff,()=>{
      musicOff=!musicOff;
      if(musicOff){if(typeof musicStop==="function")musicStop();}
      else if(!muted&&typeof musicStart==="function")musicStart();
      saveSoon(); renderSettings();
    });

  /* Switching language reloads. Hebrew is applied by replacing the English
     strings in place, and putting them back by reverse lookup would guess
     wrong the first time a word maps both ways — so the clean state comes
     from a fresh load. Nothing is lost: the choice is saved first. */
  const row=settingsRow(el,"🌐","Language","The whole game, in both.",null);
  const seg=document.createElement("div");seg.className="set-seg";
  for(const [k,t] of [["en","English"],["he","עברית"]]){
    const b=document.createElement("button");b.type="button";b.textContent=t;b.lang=k;
    b.setAttribute("aria-pressed",(lang==="he")===(k==="he")?"true":"false");
    b.addEventListener("click",()=>{
      if((lang==="he")===(k==="he"))return;
      /* langSet writes the device's own key. It used to set the variable and
         call saveNow(), which put the choice inside the world save — where
         the next save to be loaded could overwrite it. */
      langSet(k);
      location.reload();
    });
    seg.appendChild(b);
  }
  row.appendChild(seg);

  /* Naming and safety: a child who wants to change what other players see
     about them should not have to go looking for it, and undoing a block
     has to be as easy as making one. */
  settingsRow(el,"✏️","Your name: "+esc(nickOf()),
    "What other players see on challenges you publish.",
    "Change",()=>askNick(renderSettings));

  /* only for who has hidden somebody: "Hidden players: 0" told every child
     about a thing none of them had met */
  const nb=(player.blocked||[]).length;
  if(nb)settingsRow(el,"\u{1F6AB}","Hidden players: "+nb,"Their challenges are hidden from you.",
    "Show all",()=>unblockAll(renderSettings));

  settingsRow(el,"🌍","New World",
    "Start again from the beginning. The world you have now is kept on Account & save.","Reset",()=>{
      askYes({q:"Start a new world?",sub:"The one you have now is kept on Account & save.",yes:"New world",bad:true},worldNew);   // worlds.js
    },"danger");

  /* The build actually running, and a way to force the newest one. A player
     saying "that change is not here" and this number in the same screenshot
     settles in one look whether their phone ever loaded it — an app resumed
     from the home screen can sit on a build from days ago. */
  const build=(typeof CC_BUILD!=="undefined")?CC_BUILD:"?";
  /* In the app the game's files are inside the app: a reload loads the
     same ones, so an Update button there did nothing (v258: the owner
     pressed it and v257 "did not arrive" — it was waiting in TestFlight).
     A new version is a new build from the store; the row says so, with no
     button, and shows the store's build number beside ours, the one
     TestFlight lists. */
  if(typeof isNative==="function"&&isNative()){
    const and=window.Capacitor&&typeof Capacitor.getPlatform==="function"&&Capacitor.getPlatform()==="android";
    const row=settingsRow(el,"\u{1F4E6}","Version "+build,
      and?"New versions of the app come from Google Play.":"New versions of the app come from the App Store.",null);
    const app=typeof nativePlugin==="function"&&nativePlugin("App");
    if(app&&typeof app.getInfo==="function")
      Promise.resolve(app.getInfo()).then(i=>{
        const n=i&&String(i.build||"").replace(/[^0-9.]/g,"").slice(0,12);
        /* the mark after ")" keeps it with "(9)" in a right-to-left line */
        const b=row.querySelector(".tx b"); if(n&&b)b.textContent="Version "+build+" ("+n+")\u200e";
      }).catch(()=>{});
    return;
  }
  settingsRow(el,"\u{1F4E6}","Version "+build,
    "Tap Update to fetch the newest version of the game.","Update",()=>CC_ERR.fresh());
}

function openSettings(){ renderSettings(); $("settings").classList.add("open"); }

$("setClose").addEventListener("click",()=>$("settings").classList.remove("open"));
