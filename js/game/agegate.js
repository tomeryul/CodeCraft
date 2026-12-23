"use strict";
/* =====================================================================
   Age gate
   ---------------------------------------------------------------------
   CodeCraft offers accounts (a username and a password) and a public list of
   player-made levels. Collecting either from a child under 13 needs
   verifiable parental consent under COPPA — which a game cannot do
   honestly with a checkbox. So it does not collect it at all: below the
   cutoff there is no account, no publishing and no community list.

   Nothing is taken away from the game itself. The world, the challenges,
   Tower, the level editor and market orders never look at an account —
   a younger player gets all of it, on the device, with no sign-in.

   So it is asked where an answer changes something, and nowhere else: at
   the sign-in form, at Publish, at the Community's door (ageAsk). It was
   the first thing on the first screen until v282, a birthday form in front
   of a game nobody had seen yet, for a player who may never want any of the
   three. Until it is answered nothing is sent to the server at all. A
   session from before there was a question is the one case left at launch.

   Two deliberate choices:

   - The question is neutral. It asks when you were born, not "are you
     over 13?" — a yes/no gate teaches the child which answer unlocks
     the app, which is the pattern the FTC calls out.

   - The DATE IS NEVER STORED. It is turned into one yes/no the moment
     it is entered, and only that is kept. Asking a child their birthday
     and then filing it away would be the very thing this screen exists
     to avoid.

   The answer lives under its own key, not in the game save, so that
   deleting the account or clearing progress cannot be used to re-roll
   the question until it gives the wanted answer.
   ===================================================================== */

/* The cutoff. COPPA's line is 13; GDPR lets member states pick 13-16, so
   a strict EU reading would want 16 and would need country detection.
   One constant, one place, if that ever changes. */
const AGE_MIN_ACCOUNT=13;
const AGE_KEY="codecraft_age_v1";

let ageBracket=null;               // "y" old enough · "n" not · null not asked
function ageLoad(){
  try{const v=localStorage.getItem(AGE_KEY);ageBracket=(v==="y"||v==="n")?v:null;}
  catch(_){ageBracket=null;}
}
function ageAsked(){return ageBracket!==null;}
function ageOk(){return ageBracket==="y";}
/* said to be under the cutoff. Not the same as !ageOk(): a player who was
   never asked is neither, and is shown what asks (never what a server sent) */
function ageNo(){return ageBracket==="n";}
function ageSet(ok){
  ageBracket=ok?"y":"n";
  try{localStorage.setItem(AGE_KEY,ageBracket);}catch(_){}
  if(typeof nativeMirror==="function")nativeMirror(AGE_KEY,ageBracket);
}

const AGE_MONTHS=["January","February","March","April","May","June",
                  "July","August","September","October","November","December"];

/* month granularity: a birthday later this year has not happened yet */
function ageFrom(month,year){
  const now=new Date();
  let a=now.getFullYear()-year;
  if((now.getMonth()+1)<month)a--;
  return a;
}

/* `ask` is the question met inside the game: the same card over a dimmed
   screen, with a way to leave it unanswered — ✕, Back, Escape, or a tap
   beside it — because what it stands in front of can be left too. */
let ageBack=null;
function ageGateShow(done,ask){
  const el=$("agegate"); if(!el){if(done)done();return;}
  const yNow=new Date().getFullYear();
  let ys='<option value="">Year</option>';
  for(let y=yNow;y>=yNow-99;y--)ys+='<option value="'+y+'">'+y+'</option>';
  let ms='<option value="">Month</option>';
  for(let i=0;i<12;i++)ms+='<option value="'+(i+1)+'">'+AGE_MONTHS[i]+'</option>';
  $("ageSelects").innerHTML='<select id="ageMonth" aria-label="Birth month">'+ms+'</select><select id="ageYear" aria-label="Birth year">'+ys+'</select>';
  const go=$("ageGo");
  go.disabled=true;
  const check=()=>{go.disabled=!($("ageMonth").value&&$("ageYear").value);};
  $("ageMonth").addEventListener("change",check);
  $("ageYear").addEventListener("change",check);
  go.onclick=()=>{
    const m=parseInt($("ageMonth").value,10), y=parseInt($("ageYear").value,10);
    if(!m||!y)return;
    const ok=ageFrom(m,y)>=AGE_MIN_ACCOUNT;
    ageSet(ok);                                   // the date itself stops here
    // Someone already signed in who turns out to be under the cutoff must not
    // keep using the account. Logging out leaves their progress on the device.
    // At launch the session is still only a line in the storage (sbUser is
    // read after this), and it has to go from there too: it was not, and the
    // next thing the game did was sign them in with it (until v282).
    if(!ok&&typeof sbDrop==="function"){ if(sbUser)sbOut(); else sbDrop(); }   // at once: Log out sends the world up first
    ageGateHide();
    sfx("on");
    if(done)done();
  };
  el.classList.toggle("ask",!!ask);
  el.classList.add("open");
  if(ask){
    ageBack=document.activeElement;
    sfx("open");
    try{el.querySelector(".age-card").focus({preventScroll:true});}catch(_){}
  }
}
function ageGateHide(){
  const el=$("agegate"); if(!el)return;
  el.classList.remove("open","ask");
  if(ageBack&&ageBack.focus)try{ageBack.focus({preventScroll:true});}catch(_){}
  ageBack=null;
}
/* Leaving it unanswered. False when it may not be left: at launch, over a
   session that was never asked, it is a gate. */
function ageGateLeave(){
  const el=$("agegate");
  if(!el||!el.classList.contains("open")||!el.classList.contains("ask"))return false;
  ageGateHide();
  return true;
}
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&ageGateLeave()){e.preventDefault();e.stopPropagation();}},true);
(function(){
  const el=$("agegate"), x=$("ageX");
  if(x)x.addEventListener("click",ageGateLeave);
  if(el)el.addEventListener("click",e=>{if(e.target===el)ageGateLeave();});
})();

/* What needs an answer asks here: then(ok) runs at once when it is known,
   after the question when it is not, and never when the player leaves it. */
function ageAsk(then){
  if(ageAsked()){then(ageOk());return;}
  ageGateShow(()=>then(ageOk()),true);
}

/* Called from boot before the splash offers anything. A session kept from
   before the question existed is asked now: the first thing ▶ Play does with
   it is go to the server. */
function ageGateInit(done){
  ageLoad();
  let session=false;
  try{session=!!localStorage.getItem(SB_AUTH_KEY);}catch(_){}
  if(!ageAsked()&&session){ageGateShow(done);return;}
  if(done)done();
}

/* The line shown where a sign-in box would otherwise be. It is a full stop,
   not a locked door with a key next to it — there is nothing to try. */
const AGE_NOTE='🎈 Everything in the game is yours to play, right here on this device. '+
               'Accounts and publishing challenges open up when you\'re older.';
