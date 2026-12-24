"use strict";
/* ---------------- build projects (mini-games) ---------------- */
// full programming toolbox available inside every challenge (loops, conditions, variables, values)
// every challenge (built-in, community, custom) gets the full toolbox — incl.
// ✊ Lift / ⤵️ Drop so bricks can be moved when PLAYING, not just while editing
const CHALLENGE_BLOCKS=["move","turnL","turnR","build","pickUp","drop","wait","repeat","forever","whileLoop","countLoop","if","setVar","changeVar","read","say","call","ret"];
// sorting toolbox: lift/drop, no build — for rearranging numbered bricks
const SORT_BLOCKS=["move","turnL","turnR","pickUp","drop","wait","repeat","forever","whileLoop","countLoop","if","setVar","changeVar","read","say","call","ret"];
const CREATOR_BLOCKS=CHALLENGE_BLOCKS;
const PROJECTS=[
  {id:"house",em:"🏡",name:"Big House",diff:1,coins:150,xp:60,maxBlocks:8,gw:8,gh:7,
   desc:"Lay the walls of the Big House: paint every tile of the 4×4 outline. Your robot drops a brick on the tile it's STANDING on. Budget: 8 blocks — you'll need a loop inside a loop!",
   allowed:CHALLENGE_BLOCKS,
   start:{x:2,y:2,dir:1},
   cells:[[2,2],[3,2],[4,2],[5,2],[5,3],[5,4],[5,5],[4,5],[3,5],[2,5],[2,4],[2,3]],
   idea:"A wall is a row of bricks, and the house is four walls the same length — a loop inside a loop.",
   sol:[{t:"repeat",n:4,body:[{t:"repeat",n:3,body:[{t:"build"},{t:"move"}]},{t:"turnR"}]}]},
  {id:"car",em:"🚗",name:"Race Car",diff:2,coins:250,xp:100,maxBlocks:12,gw:8,gh:6,needs:"house",
   desc:"Build the car body: fill the whole 5×2 plate. Paint one row, make a U-turn, paint the row back. Budget: 12 blocks.",
   allowed:CHALLENGE_BLOCKS,
   start:{x:1,y:2,dir:1},
   cells:[[1,2],[2,2],[3,2],[4,2],[5,2],[1,3],[2,3],[3,3],[4,3],[5,3]],
   idea:"Two rows: one going, one coming back. The U-turn in between is two turns, a step down and a step back.",
   sol:[{t:"repeat",n:5,body:[{t:"build"},{t:"move"}]},{t:"turnR"},{t:"move"},{t:"turnR"},{t:"move"},{t:"repeat",n:5,body:[{t:"build"},{t:"move"}]}]},
  {id:"park",em:"🎡",name:"Theme Park",diff:3,coins:400,xp:160,maxBlocks:9,gw:8,gh:7,needs:"car",
   desc:"Fence the whole Theme Park: paint the 6×5 outline. The sides have DIFFERENT lengths — two loops inside one loop. Budget: 9 blocks. This is expert work!",
   allowed:CHALLENGE_BLOCKS,
   start:{x:1,y:1,dir:1},
   cells:[[1,1],[2,1],[3,1],[4,1],[5,1],[6,1],[6,2],[6,3],[6,4],[6,5],[5,5],[4,5],[3,5],[2,5],[1,5],[1,4],[1,3],[1,2]],
   idea:"The fence has two long sides and two short ones. One loop for a long side, one for a short side — and a loop round both.",
   sol:[{t:"repeat",n:2,body:[{t:"repeat",n:5,body:[{t:"build"},{t:"move"}]},{t:"turnR"},{t:"repeat",n:4,body:[{t:"build"},{t:"move"}]},{t:"turnR"}]}]},
  {id:"sort",em:"🔢",name:"Sort the Blocks",diff:2,coins:300,xp:120,maxBlocks:30,gw:3,gh:2,needs:"house",
   desc:"The numbered blocks are jumbled! The top row is free space. Use ✊ Lift and ⤵️ Drop to arrange them 1·2·3 across the bottom row — your very first sorting algorithm!",
   allowed:SORT_BLOCKS,
   start:{x:0,y:0,dir:1},
   initial:[[0,1,2],[1,1,3],[2,1,1]],      // pre-placed numbered bricks (x,y,number) to rearrange
   goalOrder:[[0,1,1],[1,1,2],[2,1,3]],    // each target cell must end up holding this number
   cells:[]},
];
function countBlocks(list){let n=0;for(const b of list){n++;if(b.body)n+=countBlocks(b.body);if(b.els)n+=countBlocks(b.els);}return n;}

/* ---------------- online: Supabase (username + password, zero-dependency REST) ---------------- */
const SB={url:"https://tqeswkurpznpwefbdoig.supabase.co",key:"sb_publishable_EPoUdw-xJZClvtN61SrwnA_aTQI8Uym"}; // CodeCraft — publishable anon key, safe for client use (RLS enforced)
const SB_AUTH_KEY="codecraft_auth_v1";
let sbUser=null;
const sbReady=()=>!!(SB.url&&SB.key);

/* ---- a username, not an email (2026-12-15, the owner's call) ----
   The mail Supabase sends on its own reaches only the project's own team,
   so a child who signed up with an email waited for a confirmation that
   never came. Now there is no email at all: a player picks a username and
   a password, and the username is turned into an address that can never
   receive anything (".invalid" is reserved for exactly that, RFC 2606).
   Supabase's "Confirm email" is off, so a new account is ready at once and
   no mail is ever sent. The cost, said on the form: a forgotten password
   cannot be reset by mail.

   The username is a credential, never a name other players see: what goes
   on a published level is the nickname (moderation.js). An address typed
   with an @ still logs in, for the accounts made before. */
const USER_HOST="players.codecraft.invalid";
const USER_RE=/^[a-z0-9_]{3,16}$/;
function userClean(s){ return String(s||"").trim().toLowerCase(); }
function userAddr(name){ const n=userClean(name); return n.indexOf("@")>=0?n:n+"@"+USER_HOST; }
/* what to call the account on screen: its username, or an old address */
function userName(u){
  const e=String((u&&u.email)||"");
  return e.endsWith("@"+USER_HOST)?e.slice(0,-USER_HOST.length-1):e;
}
/* Supabase's sentences are English and technical ("new row violates
   row-level security policy"), so none of them is ever shown: what went
   wrong is said in the game's own words, and the server's are kept for the
   developer (CC_ERR, oops.js). `own` marks a sentence that is ours. */
function sbSay(err){
  CC_ERR.note(err);
  if(err&&err.own)return err.message;
  const c=(err&&err.code)||"";
  if(c==="invalid_credentials")return "Wrong username or password.";
  if(c==="user_already_exists"||c==="email_exists")return "That username is taken. Try another one.";
  if(c==="weak_password")return "Pick a longer password: 6 or more characters.";
  if(c==="over_request_rate_limit"||(err&&err.status===429))return "Too many tries. Wait a minute and try again.";
  if(err&&!err.status)return "Couldn't reach the server. Check the internet and try again.";
  return "Something went wrong. Try again in a little while.";
}

function sbHeaders(auth){
  const h={"apikey":SB.key,"Content-Type":"application/json"};
  if(auth&&sbUser)h["Authorization"]="Bearer "+sbUser.access;
  return h;
}
/* A failure carries the server's status and code, so a caller can tell
   "that password is wrong" from "there is no internet" (no status). */
async function sbAuth(path,body){
  const res=await fetch(SB.url+"/auth/v1/"+path,{method:"POST",headers:sbHeaders(false),body:JSON.stringify(body)});
  const d=await res.json().catch(()=>({}));
  if(!res.ok){
    const e=new Error(d.msg||d.error_description||d.message||("error "+res.status));
    e.status=res.status; e.code=d.error_code||d.code||""; throw e;
  }
  return d;
}
function sbSaveSession(d){
  if(!d.access_token)return false;
  sbUser={email:(d.user&&d.user.email)||(sbUser&&sbUser.email)||"",uid:(d.user&&d.user.id)||(sbUser&&sbUser.uid)||"",
    access:d.access_token,refresh:d.refresh_token,exp:Date.now()+(d.expires_in||3600)*1000};
  const json=JSON.stringify(sbUser);
  try{localStorage.setItem(SB_AUTH_KEY,json);}catch(_){}
  /* iOS can throw a web view's storage away. The save is mirrored to the
     device for that reason (native.js), and the session is too, or a
     player who never logs out would find themselves logged out one day. */
  if(typeof nativeMirror==="function")nativeMirror(SB_AUTH_KEY,json);
  return true;
}
function sbDrop(){
  sbUser=null;
  try{localStorage.removeItem(SB_AUTH_KEY);}catch(_){}
  if(typeof nativeMirror==="function")nativeMirror(SB_AUTH_KEY,null);
}
/* signed out here and now, and nothing more goes up */
function sbOut(){sbDrop();renderAuthBox();if(typeof renderSplashAuth==="function")renderSplashAuth();}
/* Log out: the last minute goes up first, since a brother who signs in next puts
   his own world on this screen. The button says so at once, and a server that
   does not answer does not keep you in. */
async function sbLogout(){
  const b=document.querySelector("#authBox .authbtn.out");
  if(b){b.disabled=true;b.textContent="One moment…";}
  if(started)saveNow();
  await Promise.race([cloudNow(),new Promise(r=>setTimeout(r,2500))]);
  sbOut();
}

/* ---- staying signed in ----
   An access token lasts an hour; the refresh token lasts until the player
   logs out. So the session is renewed whenever it is close to running out,
   before any request, and a launch with no internet keeps it: only the
   SERVER saying the refresh token is no good ends a session. It used to
   end on any failure, so opening the app offline logged you out. */
let sbFreshP=null;
function sbFresh(){
  if(!sbUser||!sbReady()||Date.now()<sbUser.exp-120000)return Promise.resolve();
  if(sbFreshP)return sbFreshP;
  sbFreshP=sbAuth("token?grant_type=refresh_token",{refresh_token:sbUser.refresh})
    .then(r=>{sbSaveSession(r);})
    .catch(e=>{ if(e.status>=400&&e.status<500){ sbDrop(); if(typeof renderSplashAuth==="function")renderSplashAuth(); } })
    .finally(()=>{sbFreshP=null;});
  return sbFreshP;
}
async function sbRestore(){
  if(ageNo()){sbDrop();return;}           // under the cutoff there is no account (agegate.js)
  try{
    const d=JSON.parse(localStorage.getItem(SB_AUTH_KEY));
    if(!d||!d.access||!d.refresh)return;
    sbUser=d;
  }catch(_){sbDrop();return;}
  await sbFresh();
}
async function sbRest(path,opts){
  await sbFresh();
  const o=Object.assign({headers:sbHeaders(true)},opts||{});
  if(o.body&&!o.method)o.method="POST";
  const res=await fetch(SB.url+"/rest/v1/"+path,o);
  if(!res.ok){const d=await res.json().catch(()=>({}));const e=new Error(d.message||("error "+res.status));e.status=res.status;throw e;}
  /* what was only written (return=minimal) is answered 201 with nothing in it.
     That was read as JSON and failed, so every world that went up right after a
     sign-up was followed by "couldn't reach the cloud" */
  const t=await res.text();
  return t?JSON.parse(t):null;
}
/* ---- cloud player save (Supabase 'saves' table, one row per user) ----
   Every copy that goes up carries the moment it went (updated_at), and the
   world on this device remembers which one it last wrote or read (cloudTag,
   saved as cloudAt). Another moment there means another device has played. */
let cloudTag=null;
let cloudTry=null;                               // the last one sent: ours, even when the answer never came (a phone put away)
const cloudWere=new Set();                       // and those before it: a question asked as a copy goes up is answered with the last one
const tagOf=s=>Date.parse(s||"")||null;          // "…Z" and "…+00:00" are one moment
const cloudOurs=t=>{if(t===cloudTry)cloudTag=t;return t===cloudTag||cloudWere.has(t);};
const cloudMine=()=>!!(sbUser&&sbReady()&&saveOwner===sbUser.uid);
async function cloudRow(){
  if(!sbUser||!sbReady())return null;
  const rows=await sbRest("saves?select=data,updated_at&user_id=eq."+encodeURIComponent(sbUser.uid),{method:"GET"});
  return (rows&&rows[0]&&rows[0].data)?{data:rows[0].data,tag:tagOf(rows[0].updated_at)}:null;
}
async function cloudLoad(){const r=await cloudRow();return r?r.data:null;}
/* which copy is there, without fetching the whole of it */
async function cloudStamp(){
  const rows=await sbRest("saves?select=updated_at&user_id=eq."+encodeURIComponent(sbUser.uid),{method:"GET"});
  return (rows&&rows[0])?tagOf(rows[0].updated_at):null;
}
async function cloudSave(data,last){
  if(!sbUser||!sbReady())return;
  const at=Date.now(), body=JSON.stringify({user_id:sbUser.uid,data,updated_at:new Date(at).toISOString()});
  cloudWere.add(cloudTag).add(at); cloudTry=cloudSent=at;
  await sbRest("saves?on_conflict=user_id",{method:"POST",
    headers:Object.assign(sbHeaders(true),{Prefer:"resolution=merge-duplicates,return=minimal"}),
    body,keepalive:!!last&&body.length<60000});    // sent on the way out: it outlives the page, if it is small enough
  cloudTag=at;
}
/* ---- when it goes up ----
   At most once in CLOUD_MS while playing, and as the player leaves. It was the
   whole world every eight seconds: fifty megabytes an hour of a child's data. */
const CLOUD_MS=45000;
let cloudT=null, cloudSent=0;
function cloudSoon(){
  // cloudHold: while cloudAdopt decides which world the account keeps, this
  // device's must not go up over it; nor may one that is not the account's
  if(!cloudMine()||cloudHold||cloudT)return;
  cloudT=setTimeout(()=>{cloudT=null;cloudPush().catch(()=>{});},Math.max(4000,cloudSent+CLOUD_MS-Date.now()));
}
/* now, if anything is waiting to go */
function cloudNow(){
  if(!cloudT)return Promise.resolve();
  clearTimeout(cloudT);cloudT=null;
  return cloudPush(true).catch(()=>{});
}
async function cloudPush(last){
  if(!cloudMine()||cloudHold)return;
  cloudSent=Date.now();                            // also when it comes to nothing: not again in a second
  const uid=sbUser.uid, data=buildSave();
  /* something this device never saw is in the account: it was played on another
     one meanwhile. If nobody has touched this one for a while, it was only left
     open, and the other is where the player is. Otherwise this one is being
     played now: it goes on, and what is there is kept here (worlds.js) instead
     of being written over. (Two devices' clocks never quite agree: a screen that
     was touched this minute is never taken away for what a clock says.) */
  const there=await cloudStamp();
  if(there&&!cloudOurs(there)){
    if(cloudTag&&there>touchedAt&&Date.now()-touchedAt>120000){if(!last)cloudBehind();return;}
    const row=await cloudRow();
    if(row)worldKeep("device",JSON.stringify(row.data));
  }
  if(!cloudMine()||cloudHold||sbUser.uid!==uid)return;
  await cloudSave(data,last);
}
/* Back from a sleep (saveBack, save.js): was the account played elsewhere? No
   answer in four seconds is a no; the next one to go up asks again. */
async function cloudMoved(){
  if(!cloudMine()||cloudHold||!cloudTag)return false;
  try{
    const there=await Promise.race([cloudStamp(),new Promise(r=>setTimeout(r,4000,null))]);
    return !!there&&!cloudOurs(there);
  }catch(_){return false;}
}
/* This device holds yesterday: start again, and ▶ Play brings the account's
   world (cloudAdopt). Nothing more is written from here. */
function cloudBehind(){
  saveOff=true;
  try{sessionStorage.setItem("cc_moved","1");}catch(_){}
  location.reload();
}
/* ---- which world an account plays ----
   Run when a session starts: on ▶ Play with a session kept from before,
   and the moment a player logs in or signs up inside the game. Logging in
   inside the game used to set the session and nothing else, so the next
   autosave sent THIS device's world up over the one in the account.

   - The account has a world, and this device's copy of it holds something
     newer that never went up (it was played with no internet): this device's
     copy is kept, and sent up. So it is when nobody else has written there.
   - The account has a world otherwise: it replaces the one on screen.
   - The account has none yet (it is new): the world on screen becomes its
     world — unless that world belongs to a DIFFERENT account, which stays
     theirs, so this one starts fresh.
   Nothing goes up while this is being decided (cloudHold). Which world is on
   screen, whose it is and when it was played is read off the world itself
   (saveOwner, saveAt), never off the storage: an autosave used to land there
   while the answer was on its way, and a guest's world then passed for the
   account's own newest one and was sent up over it.

   Whichever world has to go is kept on this device (worldKeep, worlds.js), when
   it holds anything the other does not.

   And one from the account that does not open whole here stays there untouched:
   the app on a phone can be days behind the site, and its half of a world went
   up over the whole of it. `cloudShut` is which copy it was, and in which
   version; until one of the two changes, this device plays on by itself. */
let cloudHold=false, cloudShut=null;
async function cloudAdopt(){
  if(!sbUser||!sbReady())return "none";
  const uid=sbUser.uid;
  let held=false;
  cloudHold=true;
  try{
    const row=await cloudRow();
    if(!sbUser||sbUser.uid!==uid)return "none";
    const mine=saveOwner===uid, here=()=>JSON.stringify(buildSave());
    if(row){
      const cloud=row.data, raw=JSON.stringify(cloud), copy=row.tag+CC_BUILD;
      if(mine&&cloudShut===copy){ held=true; return "shut"; }       // as it was the last time
      const seen=!!row.tag&&row.tag===cloudTag;                     // nobody has written there since this device did
      const unsent=!cloudTag||!!cloudShut||saveAt-cloudTag>60000;   // more than a moment here never went up
      const lost=saveLost.filter(n=>!SAVE_LIGHT.includes(n));       // what is here did not open whole (load, save.js)
      if(mine&&!cloudShut&&(unsent&&saveAt>(+cloud.savedAt||0)?!lost.some(n=>SAVE_HEAVY.includes(n)):seen&&!lost.length)){
        if(!seen&&cloudTag)worldKeep("device",raw);
        await cloudSave(buildSave());
        return "kept";
      }
      const shut=how=>{ held=true; cloudShut=copy; worldKeep("bad",raw); loadHow=how; };
      if(!saveReads(cloud)){ shut("cloud"); return "shut"; }
      /* what goes: a guest's world, another account's, this account's own with
         play in it that never went up — or one a New World elsewhere replaced */
      if(!mine||unsent||cloud.seed!==seed)worldKeep(!mine?"account":cloud.seed!==seed?"reset":"device",here());
      applySave(cloud);
      isNew=false; saveOwner=uid; cloudTag=row.tag; cloudShut=null; loadHow="whole";
      cloudSent=Date.now();                                         // it has only just come from there
      if(saveLost.some(n=>!SAVE_LIGHT.includes(n)))shut("part");
      refreshAllUI();
      return "loaded";
    }
    if(saveOwner&&saveOwner!==uid){ worldKeep("account",here()); newGame(); isNew=true; refreshAllUI(); }
    saveOwner=uid; cloudTag=null;
    await cloudSave(buildSave());
    return "new";
  }finally{
    cloudHold=held;
    if(typeof saveNow==="function")saveNow();
  }
}

/* The keyboard's return key on a phone was dead on both sign-in forms:
   there is no <form> and nothing listened for Enter, so a child who typed
   a name and pressed "next" on the keyboard got nothing, and pressing
   "go" after the password got nothing either. The key now does what it
   says — next field, then the primary button — and enterkeyhint in the
   markup makes the key SAY that, so the label and the action agree. */
function authKeys(name,pass,go){
  if(!name||!pass||!go)return;
  name.addEventListener("keydown",e=>{
    if(e.key!=="Enter")return;
    e.preventDefault(); pass.focus();
  });
  pass.addEventListener("keydown",e=>{
    if(e.key!=="Enter")return;
    e.preventDefault(); go.click();
  });
}

/* The one place to sign in: Me ▸ Account & save. It is not on the first
   screen any more — the app opens on ▶ Play, and a session, once made,
   stays until the player logs out (the owner: "it is a real app now"). */
function renderAuthBox(){
  const box=$("authBox");
  box.className="";
  if(!sbReady()){box.innerHTML='<div class="authnote">🔌 Online accounts & shared challenges are coming online soon — everything else works offline!</div>';return;}
  if(ageNo()){box.innerHTML='<div class="agenote">'+AGE_NOTE+'</div>';return;}
  if(sbUser){
    const who=userName(sbUser);
    /* the same rows as Settings (v263): an icon, a title, the line under
       it and the button at the right edge — it was a dark strip with a
       35px Log out and a 31px Delete account under it */
    box.innerHTML="";
    const row=(cls,em,title,sub)=>{ const d=document.createElement("div");d.className="authrow "+cls;
      d.innerHTML='<span class="pico">'+em+'</span><span class="at-t"><b></b><span></span></span>';
      d.querySelector("b").textContent=title; d.querySelector(".at-t span").textContent=sub;
      box.appendChild(d); return d; };
    const me=row("authme","👤",who,cloudMine()&&!cloudHold?"Signed in · your world is saved online.":"Signed in · playing on this device for now.");
    me.querySelector("b").title=who;
    const out=document.createElement("button");out.className="authbtn out";out.textContent="Log out";
    out.addEventListener("click",sbLogout);
    me.appendChild(out);
    // Deleting the account has to be reachable from inside the app, not by
    // writing to support — see js/game/account.js.
    const del=row("authdel","🗑","Delete account","Your account and its online save, for good.");
    const db=delAccBtn("authbtn danger");db.textContent="Delete";
    del.appendChild(db);
    return;
  }
  // signed out: a single quiet line — the form unfolds only when it is tapped,
  // so the sheet opens on challenges instead of on a login prompt
  const tog=document.createElement("button");
  tog.className="authtoggle";
  /* the same row as every other entry on these pages — icon, title, the
     line under it — not a strip of its own (design-audit stage 5) */
  tog.innerHTML='<span class="pico">🌍</span><span class="at-t"><b>Sign in</b><span>publish challenges &amp; sync progress</span></span><span class="at-chev" aria-hidden="true">›</span>';
  /* an account needs an answer to "when were you born?" (agegate.js): asked
     here, once, by the player who wants one, and the form opens after it */
  tog.addEventListener("click",()=>{
    if(ageAsked()){box.classList.toggle("open");return;}
    ageAsk(ok=>{renderAuthBox();if(ok)box.classList.add("open");});
  });
  /* a username is not a sentence: no capital letter, no autocorrect */
  box.innerHTML='<div class="authform">'+
    '<input id="authUser" type="text" placeholder="Username" aria-label="Username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="64" enterkeyhint="next">'+
    '<input id="authPass" type="password" placeholder="Password (6+)" aria-label="Password" autocomplete="current-password" enterkeyhint="go">'+
    '<div class="authbtns"><button class="authbtn go" id="authLogin">Log in</button>'+
    '<button class="authbtn" id="authSignup">Sign up</button></div>'+
    '<div class="authhint">No email needed, so a forgotten password can\'t be reset. Write it down somewhere safe.</div>'+
    '<div id="authMsg"></div></div>';
  box.insertBefore(tog,box.firstChild);
  const msg=t=>{$("authMsg").textContent=t;};
  const creds=()=>[userClean($("authUser").value),$("authPass").value||""];
  let busy=false;
  /* both buttons end the same way: the session is kept, and the account's
     world is the one on screen */
  const signedIn=async(hi)=>{
    msg("⏳ Loading your world…");
    try{ await cloudAdopt(); }catch(_){ toast("⚠️ Couldn't reach the cloud — playing on this device."); }
    renderAuthBox(); renderProjects(); toast(hi);
    worldTell(()=>{});                       // when the account's world did not open whole (worlds.js)
    if(typeof renderSplashAuth==="function")renderSplashAuth();
  };
  authKeys($("authUser"),$("authPass"),$("authLogin"));
  $("authLogin").addEventListener("click",async()=>{
    if(busy)return;
    const[u,p]=creds();
    if(!u||p.length<6)return msg("Enter your username and a password of 6 or more characters.");
    busy=true; msg("⏳ Logging in…");
    try{ sbSaveSession(await sbAuth("token?grant_type=password",{email:userAddr(u),password:p})); await signedIn("🟢 Welcome back!"); }
    catch(err){ msg("⚠️ "+sbSay(err)); }
    busy=false;
  });
  $("authSignup").addEventListener("click",async()=>{
    if(busy)return;
    const[u,p]=creds();
    if(!USER_RE.test(u))return msg("A username is 3 to 16 English letters, numbers or _.");
    if(p.length<6)return msg("Pick a password of 6 or more characters.");
    busy=true; msg("⏳ Creating account…");
    try{
      const d=await sbAuth("signup",{email:userAddr(u),password:p});
      /* with "Confirm email" on in Supabase there is no session here, and
         a mail that can never arrive: say so rather than wait for it */
      if(sbSaveSession(d))await signedIn("🎉 Account created!");
      else msg("⚠️ Sign-up isn't open right now. Try again later.");
    }catch(err){ msg("⚠️ "+sbSay(err)); }
    busy=false;
  });
}
const CC_ALLOWED=["move","turnL","turnR","build","repeat","countLoop"];
function ccToProj(row){
  const initial=row.initial||[], sort=initial.some(c=>c.length>2&&c[2]!=null)||(row.cells||[]).some(c=>c.length>2&&c[2]!=null);
  return {id:"cc_"+row.id,community:row.id,em:sort?"🔢":"🌍",name:row.name,diff:row.diff||2,coins:60,xp:30,
    maxBlocks:row.max_blocks,gw:row.gw,gh:row.gh,
    desc:"Community challenge by "+row.author_name+(sort?" — sort the numbered blocks into order":" — paint the whole blueprint")+" within "+row.max_blocks+" blocks!",
    allowed:CHALLENGE_BLOCKS,start:{x:row.start_x,y:row.start_y,dir:row.start_dir},cells:row.cells,initial:initial,tiles:row.tiles||[],
    cases:row.cases||[],preset:row.preset||null,
    sol:row.solution||null};   // the author's proof: only the 💡 hints read it (hints.js)
}
// a multi-level community challenge → a playable pack (levels stored in row.stages)
function ccToPack(row){
  return {id:"cc_"+row.id, community:row.id, em:"🎬", name:row.name, diff:row.diff||2,
    stages:JSON.parse(JSON.stringify(row.stages||[]))};
}
/* A level's difficulty is three bars, not stars (v263). ⭐ is XP — a Build
   Project's row read "Big House ⭐ … +150🪙 +60⭐", a star twice for two
   different things — and a level's EARNED stars are the .star shape
   (stars.js), which is why the chapter cards lost their ⭐ already. The
   rows that still rated with ⭐ (Build Projects, Tower, Cyber Lab,
   Community, My Challenges, a friend's level) and the designer's own
   Difficulty row all draw this one mark now. */
const DIFF_SAY=["","Difficulty: easy","Difficulty: medium","Difficulty: hard"];
function ccDiff(n){
  n=Math.max(1,Math.min(3,(n|0)||1));
  return '<span class="dif" data-d="'+n+'" role="img" aria-label="'+DIFF_SAY[n]+'"><i></i><i></i><i></i></span>';
}
/* One compact challenge row: icon tile · name + meta + clamped blurb · state badge.
   The whole row is the tap target, so no per-card action button is needed; small
   round side-buttons (✏️ / 🗑) hang off the right for rows the player owns. */
function ccCard(parent,o){
  const d=document.createElement("div");
  d.className="pcard"+(o.locked?" locked":"")+(o.done?" done":"")+(o.hot?" hot":"")+(o.cls?" "+o.cls:"");
  d.innerHTML='<div class="pico">'+o.em+'</div>'+
    '<div class="pmain"><div class="pname">'+o.name+(o.stars?' <s>'+o.stars+'</s>':'')+'</div>'+
    (o.meta?'<div class="pmeta">'+o.meta+'</div>':'')+
    (o.desc?'<div class="pdesc">'+o.desc+'</div>':'')+'</div>'+
    /* the amber circle means "play this", and only that: a ＋, a ⤓ or a 📖
       is another kind of action and gets the quiet circle (design-audit
       stage 4) */
    '<div class="pgo">'+
    '<span class="pbadge'+(o.badge&&o.badge!=="▶"?" pb-alt":"")+'">'+(o.badge||"▶")+'</span></div>';
  if(!o.locked&&o.onTap)d.addEventListener("click",o.onTap);
  parent.appendChild(d);
  return d;
}
function ccSideBtn(card,em,title,fn){
  const b=document.createElement("button");b.className="pside";b.title=title;b.textContent=em;
  b.addEventListener("click",e=>{e.stopPropagation();fn();});
  card.querySelector(".pgo").appendChild(b);
  return b;
}
async function loadCommunity(){
  const el=$("ccList");if(!el)return;
  if(!sbReady()){el.innerHTML='<div class="authnote">🔌 Not connected yet.</div>';return;}
  el.innerHTML='<div class="authnote">⏳ Loading challenges…</div>';
  try{
    if(typeof loadBlocks==="function")await loadBlocks();
    const all=await sbRest("challenges?select=*&order=created_at.desc&limit=30",{method:"GET"});
    // A block and a report are promises to the child that they will not see
    // that thing again — so both are applied here, before anything renders,
    // rather than left to depend on the server having hidden it yet.
    const rows=all.filter(r=>!(typeof isBlocked==="function"&&isBlocked(r.author))
                          && !(typeof wasReported==="function"&&wasReported(r.id)));
    el.innerHTML="";
    if(!rows.length){
      el.innerHTML='<div class="authnote">No challenges yet — be the first to publish one! ✏️</div>';
      const b=document.createElement("button");b.type="button";b.className="ord-go ord-code";
      b.textContent="✏️ Publish yours";
      b.addEventListener("click",()=>{ document.querySelectorAll(".sheet.open").forEach(x=>x.classList.remove("open")); mgEnterCreator(); });
      el.appendChild(b);
      return;
    }
    const myUid=(sbUser&&sbUser.uid)||null;
    for(const row of rows){
      const solved=!!player.projects["cc_"+row.id];
      const multi=!!(row.stages&&row.stages.length);
      const sortC=(row.initial||[]).some(c=>c.length>2&&c[2]!=null)||(row.cells||[]).some(c=>c.length>2&&c[2]!=null);
      const mine=!!(myUid&&row.author===myUid);
      const card=ccCard(el,{em:multi?"🎬":(sortC?"🔢":"🌍"),name:esc(row.name),done:solved,
        stars:ccDiff(row.diff||2),
        meta:'<i>'+(multi?"🎬 "+row.stages.length+" lv":"🧩 "+row.max_blocks)+' · ✅ '+row.solves+'</i> by '+esc(row.display_name||row.author_name)+(mine?" (you)":""),
        badge:solved?"🏅":"▶",
        ticket:"cc_"+row.id,
        onTap:()=> multi?packEnter(ccToPack(row),0):mgEnter(ccToProj(row))});
      // authors can edit their own published challenge (add levels, tweak it)
      if(mine)ccSideBtn(card,"✏️","Edit this challenge",()=>{$("projects").classList.remove("open");mgEditCommunity(row);});
      // every level someone ELSE made can be reported, and its author hidden
      else{
        if(typeof reportChallenge==="function")
          ccSideBtn(card,"\u{1F6A9}","Report this challenge",()=>reportChallenge(row));
        if(typeof blockAuthor==="function")
          ccSideBtn(card,"\u{1F6AB}","Hide everything by this player",
            ()=>blockAuthor(row.author,row.display_name||row.author_name||"builder"));
      }
    }
  }catch(e){
    /* "Failed to fetch" is the browser talking to a developer; the player
       needs to know what happened and what to do about it */
    const offline=navigator.onLine===false||/fetch|network|load failed/i.test(String(e&&e.message));
    el.innerHTML='<div class="authnote">'+(offline?"📡 Can't reach the internet right now.":"⚠️ The levels didn't load.")+
      '<small>Tap ↻ to try again.</small></div>';
  }
}
/* ---- the author's draft ----
   The creator had no memory. mgEnterCreator() always built a blank board,
   and nothing anywhere wrote the half-finished one down — so ANY way out
   (‹ Back, ✕ Exit, the tab bar, a reload) threw the work away, silently,
   with no way back to it. And 💾 Save cannot be the safety net: it stays
   locked until the level is proven solvable, which is exactly the state a
   half-built board is not in.

   So the creator keeps a draft. It is written on every edit and on the way
   out, restored on the way in, and cleared only when the work has a
   permanent home (saved or published) or the author asks for a new board. */
function mgDraftHasWork(d){
  if(!d||!d.proj)return false;
  const p=d.proj;
  return !!((p.cells&&p.cells.length)||(p.initial&&p.initial.length)||
            (p.tiles&&p.tiles.length)||(p.plan&&p.plan.length)||
            (p.terrain&&p.terrain.length)||(p.holes&&p.holes.length)||
            (d.stages&&d.stages.length)||(d.program&&d.program.length)||
            (p.cases&&p.cases.length)||p.cyber||p.mode3d||
            (p.name&&p.name!=="My Challenge"));
}
function mgSaveDraft(){
  if(!mgState||!mgState.creator)return;
  try{
    const d={
      proj:JSON.parse(JSON.stringify(mgState.proj)),
      program:mgRobot?packProg(mgRobot):[],
      stages:JSON.parse(JSON.stringify(mgState.stages||[])),
      solved:!!mgState.solved,
      /* which saved thing this draft belongs to, so Save still updates in
         place instead of making a second copy */
      editingId:mgState.editingId||null,
      publishId:mgState.publishId||null,
      at:Date.now()
    };
    /* Opening a blank board must not destroy the draft behind it. Once
       there is something on the new board it becomes the draft — that is
       the author building something else, on purpose. */
    if(!mgDraftHasWork(d)&&mgDraftHasWork(player.draft))return;
    player.draft=d;
    saveSoon();
  }catch(e){}   // a draft is a convenience; never let it break the creator
}
function mgClearDraft(){ if(player.draft){player.draft=null;saveSoon();} }
window.mgSaveDraft=mgSaveDraft; window.mgClearDraft=mgClearDraft;
/* NOT window.mgDraftHasWork: `function mgDraftHasWork(){}` at the top level
   of a classic script IS window.mgDraftHasWork, so assigning a wrapper over
   that name replaces the declaration and the wrapper calls itself. One
   blown stack, and every file after this one never loads. */
window.mgHasDraft=function(){return mgDraftHasWork(player.draft);};

/* start a brand-new board, throwing the draft away on purpose */
function mgNewChallenge(){ mgClearDraft(); mgEnterCreator(); }
window.mgNewChallenge=mgNewChallenge;

function mgEnterCreator(){
  mgEnter({id:"custom",em:"✏️",name:"My Challenge",diff:1,coins:0,xp:0,maxBlocks:12,gw:8,gh:6,
    desc:"Pick a tool under the board and tap tiles to design a level.",
    allowed:CREATOR_BLOCKS,start:{x:0,y:0,dir:1},cells:[],initial:[],tiles:[],cases:[],preset:null});
  // Every creator session shares player.projPrograms["custom"], so a new challenge
  // used to open with the PREVIOUS one's program — which could then be run with ▶ and
  // "prove" a level the author never solved. Start blank; the edit flows
  // (mgEditStage / mgEditMyChallenge / mgEditCommunity) load their saved solution after this.
  /* {A:[],B:[]} is the LEGACY shape robotRoutines() exists to upgrade away
     ({params,body}); writing it here left the robot in a shape that the
     next thing to touch it silently rewrote. Ask for empty canonical
     routines instead. */
  if(mgRobot){mgRobot.program=[];mgRobot.routines={};robotRoutines(mgRobot);
    mgRobot.hist=[];mgRobot.redoS=[];}
  edTarget="main";
  mgState.creator=true;mgState.solved=false;mgState.paintMode="paint";mgState.brickNum=1;mgState.tileArg=1;
  if(typeof acadOff==="function")acadOff();   // the designer keeps its tabs (academy.js lvOne)
  mgState.stages=[];        // banked levels for a multi-level pack (empty = single challenge)
  mgState.editIndex=null;   // when re-editing a banked level, the slot to put it back
  mgState.caseEdit=null;    // when re-editing a banked input, the slot to put it back
  mgState.draftBoard=null;// the board the author was editing when they pressed ▶
  mgState.editingId=null;   // when editing an already-saved My Challenges entry, its id (→ Save updates in place)
  mgState.publishId=null;   // when editing an already-published community challenge, its id (→ Publish PATCHes it)
  $("mgCreatorBar").classList.add("on");
  $("mgPanel").classList.add("mk");   // the bar is in another tab now; the dock rides on this
  $("editor").classList.add("mk");    // and the designer's own tabs are styled by it (codecraft-v7.css)

  /* Designing needs the room, and on a half-height sheet the box of tools
     is below the fold with nothing saying so. Playing a challenge still
     opens at whatever size the player chose — this does NOT touch that
     preference, and mgExit puts their size back. */
  (window.ccSizeFlip||(f=>f()))(()=>$("editor").classList.add("max"));
  mgCreatorUI();
  /* the board shares the tab with the box of tools, which only exists
     now — fit to it at once rather than shrinking half a second later */
  if(window.mgFitReset){ mgFitReset(); mgDraw(); }
}
/* Resuming is its own door, NOT something mgEnterCreator() does for you.
   Seven callers funnel through that function and every one of them means
   "a blank board of this kind" — cyDesign() in particular does
   mgEnterCreator() then setMode(true), so restoring a Tower draft under it
   would flag the board BOTH kinds at once, which is the bug v164 fixed.
   The Projects card and the menu tile say "Continue" and come here. */
function mgResumeDraft(){
  const d=player.draft;
  mgEnterCreator();
  if(!mgDraftHasWork(d))return;
  mgState.proj=JSON.parse(JSON.stringify(d.proj));
  mgState.stages=JSON.parse(JSON.stringify(d.stages||[]));
  mgState.solved=!!d.solved;
  mgState.editingId=d.editingId||null;
  mgState.publishId=d.publishId||null;
  if(mgRobot&&d.program&&d.program.length)applyProg(mgRobot,d.program);
  const rb=mgState.robot;
  rb.x=mgState.proj.start.x;rb.y=mgState.proj.start.y;rb.dir=mgState.proj.start.dir;
  if(rb.h){rb.h={};rb.base={};rb.z=0;}
  mgSeed(rb,mgState.proj);
  renderPalette();renderProgram();renderPy();updateUndoBtns();mgUpdateCount();
  mgCreatorUI();mgDraw();
  toast("↩️ Picked up where you left off — “"+mgState.proj.name+"”.");
}
window.mgResumeDraft=mgResumeDraft;
// open the creator loaded with a community challenge the player published, so they
// can tweak it or add levels; Publish then UPDATES that row instead of inserting.
function mgEditCommunity(row){
  mgEnterCreator();
  const p=mgState.proj;
  p.name=row.name; p.diff=row.diff||2;
  mgState.publishId=row.id;
  const stages=(row.stages&&row.stages.length)?row.stages:null;
  let sol=[]; // author's solution to reload into the editor
  if(stages){ // already multi-level: load levels into the strip, canvas empty
    mgState.stages=JSON.parse(JSON.stringify(stages));
    p.cells=[]; p.initial=[]; p.tiles=[]; p.start={x:0,y:0,dir:1};
    mgState.robot={x:0,y:0,dir:1}; mgSeed(mgState.robot,p);
  }else{ // single-level: load its blueprint onto the canvas (add ➕ levels to grow it)
    p.gw=row.gw||8; p.gh=row.gh||6; p.maxBlocks=row.max_blocks||12; p.allowed=CREATOR_BLOCKS;
    p.cells=JSON.parse(JSON.stringify(row.cells||[]));
    p.tiles=JSON.parse(JSON.stringify(row.tiles||[]));
    p.initial=JSON.parse(JSON.stringify(row.initial||[]));
    p.start={x:row.start_x||0,y:row.start_y||0,dir:row.start_dir==null?1:row.start_dir};
    p.cases=JSON.parse(JSON.stringify(row.cases||[]));
    p.preset=row.preset&&(row.preset.routines||row.preset.length)?JSON.parse(JSON.stringify(row.preset)):null;
    mgSelectFirstCase();
    sol=row.solution||[]; // reload the author's own solution program (edit mode only)
  }
  mgLoadSolution(sol);
  mgState.solved=false;
  renderPalette();renderProgram();renderPy();updateUndoBtns();mgUpdateCount();
  mgCreatorUI(); mgDraw();
  toast("✏️ Editing your published challenge — your saved solution is loaded. Add ➕ levels or tweak it, prove ▶, then 🌍 Publish to update.");
}
// load a saved solution program back into the creator robot (fresh uids). Used
// only in edit mode — solving a challenge never loads it.
function mgLoadSolution(prog){
  if(!mgRobot)return;
  applyProg(mgRobot,prog);
}
// open the creator loaded with an already-saved My Challenges entry so it can be
// changed and re-saved in place (single challenge OR a multi-level pack).
function mgEditMyChallenge(entry){
  mgEnterCreator();
  const p=mgState.proj;
  p.name=entry.name; p.diff=entry.diff||1;
  mgState.editingId=entry.id;
  let sol=[];
  if(entry.pack){
    // load its levels into the strip; the canvas starts empty (tweak levels via ✏️, or ➕ add more)
    mgState.stages=JSON.parse(JSON.stringify(entry.stages||[]));
    p.cells=[]; p.initial=[]; p.tiles=[]; p.start={x:0,y:0,dir:1};
    mgState.robot={x:0,y:0,dir:1}; mgSeed(mgState.robot,p);
  }else{
    p.gw=entry.gw||8; p.gh=entry.gh||6; p.maxBlocks=entry.maxBlocks||12;
    p.allowed=entry.allowed||CREATOR_BLOCKS;
    p.goTargets=entry.goTargets||null;
    p.cells=JSON.parse(JSON.stringify(entry.cells||[]));
    p.tiles=JSON.parse(JSON.stringify(entry.tiles||[]));
    p.initial=JSON.parse(JSON.stringify(entry.initial||[]));
    p.start=JSON.parse(JSON.stringify(entry.start||{x:0,y:0,dir:1}));
    p.cases=JSON.parse(JSON.stringify(entry.cases||[]));
    p.preset=entry.preset?JSON.parse(JSON.stringify(entry.preset)):null;
    mgSelectFirstCase();
    sol=entry.sol||[]; // reload the author's own solution program (edit mode only)
  }
  mgState.solved=false; // must re-prove after any change
  mgLoadSolution(sol);
  renderPalette();renderProgram();renderPy();updateUndoBtns();mgUpdateCount();
  mgCreatorUI(); mgDraw();
  toast("✏️ Editing “"+esc(entry.name)+"” — change it, prove it ▶, then 💾 Save to update.");
}
/* Old saves stored only `initial` per input — the blueprint, terrain and start
   were shared by all of them. Now an input owns its whole board, so fill the
   missing halves from the level's own board: that is exactly the fallback
   mgApplyCase has always applied at run time, so the level keeps playing
   identically while becoming editable per input. */
function migrateCases(p){
  for(const c of (p.cases||[])){
    if(!c.initial)c.initial=[];
    if(!c.cells)c.cells=JSON.parse(JSON.stringify(p.cells||[]));
    if(!c.tiles)c.tiles=JSON.parse(JSON.stringify(p.tiles||[]));
    if(!c.start)c.start=JSON.parse(JSON.stringify(p.start||{x:0,y:0,dir:1}));
  }
}
// A level that has inputs always opens with input 1 on the board, so the creator
// is never showing a board that belongs to none of them.
function mgSelectFirstCase(){
  const p=mgState.proj;
  migrateCases(p);
  if((p.cases||[]).length){mgState.caseEdit=0;putBoard(p,p.cases[0]);}
  else mgState.caseEdit=null;
  mgState.robot={x:p.start.x,y:p.start.y,dir:p.start.dir};mgSeed(mgState.robot,p);
}
/* A line under a board being designed is one height in every state.
   Its height is part of what mgFitBoard leaves the board, so a line that
   went from one row ("Nothing on the board yet") to two ("Now write it in
   Blocks…") the moment the first tile was placed shrank the BOARD under
   the author's finger — the thing being drawn on must not move because
   the sentence under it changed (the tool's tip learnt this first, see
   .cy-tip-t). So the box holds every sentence it normally says, stacked
   in one grid cell and hidden (`.st-z`), and is as tall as the tallest of
   them at this width, in this language — the dictionary and the icon swap
   reach the hidden copies like any other text, so Hebrew and the icon
   art are measured too. The sentence on show (`.st-t`) adds nothing to
   that height (contain:size): one shorter sits in the middle, and a
   longer one — a Cyber or Tower warning with a coordinate in it — scrolls
   inside the box with its bottom edge faded, as the tip does. */
function mgSteady(el,lines){
  if(!el)return null;
  let t=el.querySelector(":scope > .st-t > .st-in");
  if(!t){
    el.textContent="";
    for(const s of lines){
      const z=document.createElement("span");z.className="st-z";
      z.setAttribute("aria-hidden","true");z.textContent=s;el.appendChild(z);
    }
    const box=document.createElement("span");box.className="st-t";
    t=document.createElement("span");t.className="st-in";
    box.appendChild(t);el.appendChild(box);
    if(typeof edgeFade==="function")edgeFade(box);
  }
  return t;
}
/* writes the sentence on show; a line with no sizers is written whole */
function mgSay(el,txt){
  if(!el)return;
  const t=el.querySelector(":scope > .st-t > .st-in")||el;
  if(t.textContent!==txt)t.textContent=txt;
}
window.mgSteady=mgSteady; window.mgSay=mgSay;
/* every sentence the board's status line says, in one place: mgStatus
   says them and the box is sized by them */
const MG_STATUS={
  /* the line over the board already says how to start, so this one only
     says where the design is — and it is not an error to have begun */
  bad:"Nothing on the board yet.",
  hmm:"Now write it in 🧩 Blocks and press ▶ — a level counts as a level once you have solved it yourself.",
  ok:"✅ Solved — 💾 Save it, ➕ Add another level, or 🌍 Publish it.",
  okKid:"✅ Solved — 💾 Save it, ➕ Add another level, or 📤 Send it to a friend."
};
/* Where the design is, in one line: nothing yet, something unproven, or
   proven and ready to keep. The 3D designer's strip is the same idea and
   the same three colours — see check() in js/game/tower-editor.js. */
function mgStatusBox(){
  const el=$("mgStatus"); mgSteady(el,[MG_STATUS.bad,MG_STATUS.hmm,MG_STATUS.ok,MG_STATUS.okKid]); return el;
}
window.mgStatusBox=mgStatusBox;
function mgStatus(has,solved,banked){
  const el=mgStatusBox(); if(!el)return;
  /* the Design tab carries the same line over its Save button */
  const both=(f)=>{ f(el); const d=$("dsReady"); if(d)f(d); };
  if(typeof on3d==="function"&&on3d()){ both(e=>{e.style.display="none";}); return; }
  both(e=>{e.style.display="";});
  /* `away` is the same line as read on the Design tab, where the tools are
     not "below" — they are a tab away */
  const say=(cls,txt,away)=>both(e=>{ const t=(e===el||!away)?txt:away;
    e.className="t3warn "+cls; mgSay(e,t); });
  if(!has&&!banked){ say("todo",MG_STATUS.bad,
    "Nothing on the board yet — go to the 🗺️ Board tab and tap tiles."); return; }
  if(!solved&&has){ say("hmm",MG_STATUS.hmm); return; }
  /* below 13 there is no Publish to point at; there is 📤 Send (share.js) */
  say("ok",ageNo()?MG_STATUS.okKid:MG_STATUS.ok);
}
function mgSetBtn(id,on){const b=$(id);if(!b)return;b.style.opacity=on?"":".4";b.classList.toggle("locked",!on);}
// The creator's tool strip: the fixed board tools plus one chip per terrain type,
// so adding a tile type in puzzle-tiles.js adds its tool here automatically.
function mgToolList(){
  /* `tip` is what the tool DOES, in one sentence, written for somebody who
     has never placed one. Eleven glyphs in a row is eleven things to guess
     otherwise, and the tile types carry their own in puzzle-tiles.js. */
  const base=[{id:"paint",em:"🖌️",lbl:"Target",num:true,
    tip:"The tiles the robot has to fill with blocks. Give one a number below and only that exact block will do."},
              {id:"bot",em:"🤖",lbl:"Start",
    tip:"Where the robot begins, facing right."},
              {id:"brick",em:"🔢",lbl:"Block",num:true,
    tip:"A block already on the board when the level starts. Number it below so a program can 📖 Read and compare them."}];
  const tiles=(window.CC_TILES?CC_TILES.TYPES:[]).map(t=>({id:t,em:CC_TILES.DEFS[t].em,lbl:CC_TILES.DEFS[t].lbl,
    tip:CC_TILES.DEFS[t].tip||"",
    colour:CC_TILES.DEFS[t].arg==="colour",dir:CC_TILES.DEFS[t].arg==="dir"}));
  return base.concat(tiles,[{id:"erase",em:"🧹",lbl:"Erase",
    tip:"Clears whatever is on the tile you tap."}]);
}
/* ---- which blocks the player gets ----
   Both the Tower and the Cyber designers ask the same question and used to
   draw it the same wrong way: a bank of chips with nothing but a name on
   them. "Count" and "While" mean nothing to somebody who has not met them,
   and this screen is where you DECIDE whether a child will meet them.

   So each one is a row that says what it does. The name, the sentence and
   the state are separate elements: the Hebrew dictionary matches whole
   text nodes, and a name welded into its sentence matches nothing. */
function mgBlockRows(host,list,allowed,locked,onToggle,tips){
  if(!host)return;
  host.innerHTML="";
  const set=new Set(allowed||[]);
  for(const t of list){
    const d=(typeof DEFS!=="undefined")&&(DEFS[t]||FEATS[t]); if(!d)continue;
    const lock=!!(locked&&locked[t]), on=set.has(t)||lock;
    const b=document.createElement("button");
    b.className="blkrow"+(on?" on":"")+(lock?" lock":"");
    b.dataset.blk=t;   // so a caller can find one row without reading its label
    const ic=document.createElement("span");ic.className="br-ic";ic.textContent=d.ic;
    const mid=document.createElement("span");mid.className="br-mid";
    const nm=document.createElement("b");nm.textContent=d.lbl;
    /* `tips` lets a designer say what a shared block means on ITS boards —
       🔨 Build paints the tile underfoot on a flat one and the tile ahead
       in 3D, and one registry entry cannot say both */
    const tx=document.createElement("span");tx.className="br-tip";
    tx.textContent=(tips&&tips[t])||d.tip||"";
    mid.appendChild(nm);mid.appendChild(tx);
    const sw=document.createElement("i");sw.className="br-sw";
    sw.textContent=lock?"always":(on?"✓":"＋");
    b.appendChild(ic);b.appendChild(mid);b.appendChild(sw);
    b.title=lock?"Always available":(on?"Tap to take it away":"Tap to allow it");
    if(!lock)b.addEventListener("click",()=>onToggle(t,!set.has(t)));
    host.appendChild(b);
  }
}
window.mgBlockRows=mgBlockRows;

/* ---- the blocks a FLAT board hands out ----
   Tower and the Cyber Lab have let an author choose since they were
   written; a flat 2D board handed out the whole toolbox and gave no say
   in it. So the section existed on two kinds of level and not on the
   third, which is exactly how it read from the outside — a part of the
   screen that is sometimes not there.

   None of the plumbing was missing: `allowed` is already per-project,
   already saved with the challenge, and already what the palette reads
   (see dragdrop.js). Only the UI was. */
/* There used to be three of these lists — a flat one here, Tower's and the
   Cyber Lab's, each built in its own file, each showing and hiding itself
   at its own moment. The Design tab then worked out whether the section
   had anything in it by looking at whichever of the three happened to be
   visible when it looked, so the answer depended on which file had run
   last. That is the whole reason the section came and went.

   One host, one renderer, one question asked at the moment of drawing:
   what kind of board is this? A designer REGISTERS its block set and never
   touches the DOM, so there is no ordering left to get wrong. */
const MG_SETS=[];
function mgRegisterBlocks(set){MG_SETS.push(set);}
window.mgRegisterBlocks=mgRegisterBlocks;

/* the flat board's own set. `allowed` is per-project, saved with the
   challenge, and already what the palette reads (see dragdrop.js).
   🚶 Walk To is on the LIST but never in anybody's default: every level
   that already exists keeps exactly the blocks it had, and an author has
   to choose to hand it out. */
const FLAT_BLOCKS=CHALLENGE_BLOCKS.slice(0,3).concat(["goNear"],CHALLENGE_BLOCKS.slice(3));
/* What the last two regions of the Island Path teach is on the list once this
   author has learned it, or once this level has it. In nobody's default either. */
const FLAT_LATER=["brk","andor","calc"].concat(LIST_BLOCKS);
const flatLater=p=>FLAT_LATER.filter(t=>(p&&p.allowed||[]).indexOf(t)>=0||(FEATS[t]?lockOpen(t):typeOpen(t)));
/* a single level's row in the table has no column for its blocks: one that
   hands out any of these goes up as a level of a pack, which has */
const flatOwnBlocks=p=>["goNear"].concat(FLAT_LATER).some(t=>(p.allowed||[]).indexOf(t)>=0);
mgRegisterBlocks({
  id:"flat",
  when:p=>!p.cyber&&!p.mode3d,
  list:()=>FLAT_BLOCKS.concat(flatLater(mgState&&mgState.proj)),
  locked:{move:1,turnL:1,turnR:1},  // a board you cannot walk is not a level
  tips:()=>({goNear:"Walks to the nearest thing you name — a target, a block, a key — and finds its own way round walls on the way. That makes a level about WHAT to fetch and in which order, not about the route, so hand it out only where that is the point."}),
  after:host=>mgGoPick(host)
});
/* Where a 🚶 Walk To may go on THIS level, chosen by its author. Shown only
   while the block is handed out, right under its row, because it is a
   setting of that block and nothing else. At least one stays on: a Walk To
   with nowhere to go is a block that can only bump. */
const MG_GO_WORD={target:"target",block:"block",flag:"flag",key:"key",door:"door",plate:"plate"};
// on first hand-out: whatever this board actually has, so it starts useful
function mgGoDefault(p){
  const have=[];
  const T=t=>(p.tiles||[]).some(c=>c&&c[2]===t);
  if((p.cells||[]).length)have.push("target");
  if((p.initial||[]).length)have.push("block");
  if(p.goal)have.push("flag");
  for(const t of ["key","door","plate"])if(T(t))have.push(t);
  return have.length?have:["target"];
}
function mgGoPick(host){
  const p=mgState&&mgState.proj; if(!p)return;
  const row=host.querySelector('[data-blk="goNear"]');
  if(!row||(p.allowed||[]).indexOf("goNear")<0)return;
  const on=new Set(mgGoList(p));
  const box=document.createElement("div");
  box.id="mgGoPick";box.className="mg-gopick";
  const lbl=document.createElement("span");lbl.className="gp-l";lbl.textContent="It can walk to";
  const chips=document.createElement("div");chips.className="t3chips";
  // the flag is only a destination on a level that has one
  const kinds=MG_GO.filter(k=>k!=="flag"||p.goal);
  for(const k of kinds){
    const c=document.createElement("button");
    c.className="t3chip"+(on.has(k)?" on":"");c.dataset.go=k;
    c.setAttribute("aria-pressed",String(on.has(k)));
    const em=document.createElement("span");em.textContent=TGT_EM[k];
    const w=document.createElement("span");w.textContent=MG_GO_WORD[k];
    c.appendChild(em);c.appendChild(w);
    c.addEventListener("click",()=>{
      if(on.has(k)){
        if(on.size<2){toast("🚶 Walk To needs somewhere to go — leave at least one.");sfx("no");return;}
        on.delete(k);
      }else on.add(k);
      p.goTargets=MG_GO.filter(x=>on.has(x));
      mgState.solved=false;
      sfx("tap");
      renderProgram();mgCreatorUI();
    });
    chips.appendChild(c);
  }
  box.appendChild(lbl);box.appendChild(chips);
  row.insertAdjacentElement("afterend",box);
}

function mgBlocksUI(){
  const bar=$("mgCreatorBar"); if(!bar)return;
  let host=$("mgBlocks");
  if(!host){
    host=document.createElement("div");host.id="mgBlocks";host.className="t3chips";
    bar.appendChild(host);        // mgDesignLayout() files it into its section
  }
  const p=mgState&&mgState.creator&&mgState.proj;
  /* first match wins, and the three `when`s are mutually exclusive — a
     board is one kind of board (see the mode buttons in tower-editor.js) */
  const set=p?MG_SETS.find(x=>x.when(p)):null;
  host.style.display=set?"":"none";
  host.dataset.set=set?set.id:"";     // the tests read this, and so can you
  if(!set){host.innerHTML="";return;}
  const list=set.list();
  const lock=set.locked||{};
  const have=new Set(p.allowed||list);
  mgBlockRows(host,list,p.allowed||list,lock,(t,give)=>{
    if(give)have.add(t); else have.delete(t);
    if(give&&t==="goNear"&&!(p.goTargets&&p.goTargets.length))p.goTargets=mgGoDefault(p);
    p.allowed=list.filter(k=>have.has(k)||lock[k]);
    mgState.solved=false;
    sfx("tap");
    renderPalette();mgUpdateCount();mgCreatorUI();mgDraw();
  },set.tips&&set.tips());
  if(set.after)set.after(host);
}
window.mgBlocksUI=mgBlocksUI;

/* ---- the Design tab, in sections ----
   Everything about designing a level ends up in one tab, and it arrived as
   a pile: a strikes row, three buttons, six rowbtns, a bank of block chips
   and three steppers, in the order the files that own them happened to
   inject them. Nothing said what any group WAS.

   So the tab is arranged here, in one place, by id — the three files that
   inject into it (this one, tower-editor.js, cyber-editor.js) each call
   this after their own chrome is in, and anything they add that is not
   named below is left where it fell rather than lost.

   Each section is a heading and one line saying what it is for, because
   "Block budget" and "Starter routines" are only obvious to somebody who
   already knows what they do. */
/* Six topics, each one a card you can shut.
   ---------------------------------------------------------------------
   The tab was right in substance and wrong to look at: six headings
   separated by hairlines, 2400px of scroll, and ONE of them — the block
   list — was 1667px of it. An author looking for "When it is ready" had
   to scroll past fourteen paragraphs about blocks to find it.

   So each section is a card with a head you can press, and each head
   carries the answer it is holding: the board says 8×6, the block list
   says 11/14. That is what makes shutting one safe — a shut section
   still tells you its value. The block list starts shut for the same
   reason it needed this: it is four times the size of everything else.

   `sum` returns DIGITS and short words that need no translation ("2D",
   "3D", "Cyber", "8×6", "11/14"). It is deliberately not a sentence:
   the Hebrew dictionary matches whole text nodes, and a summary glued
   into a heading would match nothing. */
const MG_SECTIONS=[
  {id:"dsKind",  em:"🧭", name:"Kind of level",
   sub:"Tap a kind to switch to it. Switching clears the board you built.",
   has:["dsModes"],
   sum:p=>p.cyber?"Cyber":p.mode3d?"3D":"2D"},
  {id:"dsBoard", em:"📐", name:"The board",
   sub:"How big it is, and how many blocks the player is allowed to use.",
   has:["mgSizeRow","mgDiff"],
   sum:p=>(p.gw&&p.gh)?(p.gw+"×"+p.gh):""},
  {id:"dsBlocks",em:"🧩", name:"Blocks the player gets",
   sub:"Tap one to give it to them or take it away. Dimmed means they will not have it.",
   has:["mgBlocks"], shut:true,
   sum:()=>{
     const rows=document.querySelectorAll("#mgBlocks .blkrow");
     if(!rows.length)return "";
     let on=0; for(const r of rows) if(r.classList.contains("on"))on++;
     return on+"/"+rows.length;
   }},
  {id:"dsWords", em:"💬", name:"What the player reads",
   sub:"The level's name, and the line they see when it opens.",
   has:["mgName","t3Hint","cyHint","mgGuide"]},
  {id:"dsHard",  em:"🎯", name:"Make it harder",
   sub:"Optional. Each of these asks the player for something more.",
   has:["cyEdRow","mgAddCase","mgCaseNow","mgPreset","mgCaseEdit","mgLevels","mgStageInfo"]},
  {id:"dsDone",  em:"🏁", name:"When it is ready",
   /* below 13 there is no Publish (agegate.js), so the line does not
      promise one; 📤 Send is there for everybody (share.js) */
   sub:()=>!ageNo()
     ?"Save keeps it for you. Send it to a friend, or publish it for everybody."
     :"Save keeps it for you. Send it to a friend with a link or a code.",
   has:["dsReady","mgActRow"]}
];
/* Which sections the author has shut, for this session. Not in the save:
   it is a view preference, and a save format is a thing you have to keep
   reading forever. */
const MG_SHUT={};
const CHEV='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" '+
  'stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';

function mgSecToggle(id){
  const el=$(id); if(!el)return;
  MG_SHUT[id]=!MG_SHUT[id];
  el.classList.toggle("shut",!!MG_SHUT[id]);
  const h=el.querySelector(".ds-head");
  if(h)h.setAttribute("aria-expanded",MG_SHUT[id]?"false":"true");
  if(typeof sfx==="function")sfx(MG_SHUT[id]?"off":"on");
}
window.mgSecToggle=mgSecToggle;

function mgDesignLayout(){
  const bar=$("mgCreatorBar"); if(!bar)return;
  /* the size steppers and the action row are wrapped once, so they can be
     moved as a unit rather than three and four loose children */
  if(!$("mgSizeRow")){
    const sr=bar.querySelector(".stprow"); if(sr)sr.id="mgSizeRow";
  }
  if(!$("mgActRow")){
    const ar=bar.querySelector(".cb-act"); if(ar)ar.id="mgActRow";
  }
  /* the mode buttons are injected into the action row by the two other
     files; they belong at the top with the question they answer */
  let modes=$("dsModes");
  if(!modes){
    modes=document.createElement("div");modes.id="dsModes";modes.className="cb-row cb-act";
    /* into the document first: the section loop below finds its contents
       by id, and an element that is not in the document is not findable */
    bar.appendChild(modes);
  }
  /* The three kinds of board as one choice, the current one lit. There was
     no 2D button at all: on a flat board the row offered "3D · Cyber" with
     nothing lit, and the way back to flat was tapping the lit mode again. */
  let flat=$("flatBtn");
  if(!flat){
    flat=document.createElement("button");flat.id="flatBtn";flat.type="button";flat.className="ibtn wide";
    flat.textContent="🗺️ 2D";flat.title="A flat 2D board";flat.setAttribute("aria-label","A flat 2D board");
    /* the lit mode's own button already asks before clearing its board */
    flat.addEventListener("click",()=>{
      const t3=typeof on3d==="function"&&on3d(), cy=typeof onCyP==="function"&&onCyP();
      const b=$(t3?"t3Btn":cy?"cyBtn":""); if(b)b.click();
    });
  }
  if(flat.parentNode!==modes)modes.insertBefore(flat,modes.firstChild);
  for(const id of ["t3Btn","cyBtn"]){
    const b=$(id); if(b&&b.parentNode!==modes)modes.appendChild(b);
  }
  flat.classList.toggle("on",!(typeof on3d==="function"&&on3d())&&!(typeof onCyP==="function"&&onCyP()));
  /* Save was a dim square at the bottom of this tab and the reason it was
     dim was on ANOTHER tab, under the board. The same line (mgStatus) is
     written here too, right above the button it explains. */
  if(!$("dsReady")){
    const rd=document.createElement("div");rd.id="dsReady";rd.className="t3warn";
    rd.setAttribute("role","status");
    bar.appendChild(rd);
  }
  const proj=(mgState&&mgState.proj)||{};
  let prev=null;
  for(const sec of MG_SECTIONS){
    let el=$(sec.id);
    if(!el){
      el=document.createElement("div");el.id=sec.id;el.className="dsec";
      /* A button, not a div with a handler: it is a real control, so it
         gets a real control's keyboard and screen-reader behaviour. */
      const head=document.createElement("button");
      head.type="button";head.className="ds-head";
      const em=document.createElement("span");em.className="ds-em";em.textContent=sec.em;
      /* h4 and p stay separate text nodes inside their own box — the
         dictionary matches whole nodes, and the summary beside them is a
         third node so it never welds itself into the heading. */
      const t=document.createElement("span");t.className="ds-t";
      const h=document.createElement("h4");h.textContent=sec.name;
      const pp=document.createElement("p");pp.textContent=typeof sec.sub==="function"?sec.sub():sec.sub;
      t.appendChild(h);t.appendChild(pp);
      const sum=document.createElement("i");sum.className="ds-sum";
      const ch=document.createElement("span");ch.className="ds-chev";ch.innerHTML=CHEV;
      head.appendChild(em);head.appendChild(t);head.appendChild(sum);head.appendChild(ch);
      head.addEventListener("click",()=>mgSecToggle(sec.id));
      const body=document.createElement("div");body.className="ds-body";
      const inner=document.createElement("div");inner.className="ds-in";
      body.appendChild(inner);
      el.appendChild(head);el.appendChild(body);
      if(sec.shut)MG_SHUT[sec.id]=MG_SHUT[sec.id]===undefined?true:MG_SHUT[sec.id];
      el.classList.toggle("shut",!!MG_SHUT[sec.id]);
      head.setAttribute("aria-expanded",MG_SHUT[sec.id]?"false":"true");
    }
    /* Put in its place only when it is not there already. This runs after
       every tap on the page, and taking a section out and back in dropped the
       focus inside it and the page's scroll with it: each − and + threw the
       author back to the top (v282). */
    if(el.parentNode!==bar||(prev&&prev.nextElementSibling!==el)){ if(prev)prev.after(el); else bar.appendChild(el); }
    prev=el;
    const inner=el.querySelector(".ds-in");
    for(const id of sec.has){
      const c=$(id); if(c&&c.parentNode!==inner)inner.appendChild(c);
    }
    const sv=el.querySelector(".ds-sum");
    if(sv)sv.textContent=sec.sum?(sec.sum(proj)||""):"";
    /* a section with nothing in it says nothing — the Cyber strikes row is
       not there on a flat board, and 3D has no inputs */
    const live=[...inner.children].filter(c=>getComputedStyle(c).display!=="none");
    el.style.display=live.length?"":"none";
  }
  /* The fold-out panel is an empty shell once its rows have been filed into
     sections — it was the ⚙️ drawer, and there is no drawer here. Checked
     last, when everything that was going to leave it has left. */
  const pane=bar.querySelector(".cb-panel");
  if(pane)pane.classList.toggle("cb-empty",
    !pane.querySelector("button,.stprow,.cb-row,.cb-note"));
}
window.mgDesignLayout=mgDesignLayout;

/* ---- what the tool in your hand does ----
   One line under the tools, in every designer: the flat board's, Tower's
   and the Cyber Lab's all feed the same element, because they all have the
   same problem — a row of glyphs that says nothing. The 📘 rides here too,
   since the dock is the part of the panel that is always on screen.

   Separate text nodes, never one glued string: the Hebrew dictionary
   matches WHOLE text nodes and a name welded to its sentence matches
   nothing. */
function mgTipUI(em,label,tip,guide){
  const dock=$("mgDock"); if(!dock)return;
  let el=$("mgTip");
  if(!el){
    el=document.createElement("div");el.id="mgTip";el.className="cy-tip";
    el.innerHTML='<button class="cy-help" id="mgTipGuide">📘 <span>Guide</span></button>'+
      '<span class="cy-tip-t"></span>';
    /* between the tools and the value control, not after both */
    dock.insertBefore(el,$("mgBrickStp")||null);
    $("mgTipGuide").addEventListener("click",()=>{
      const bar=$("mgCreatorBar"); if(bar)bar.classList.remove("setup");
      if(typeof openGuide==="function")openGuide();
    });
  }
  el.style.display=(mgState&&mgState.creator)?"":"none";
  const g=$("mgTipGuide"); if(g)g.style.display=guide?"":"none";
  const tx=el.querySelector(".cy-tip-t"); if(!tx)return;
  /* the box keeps its height so the board never moves, and scrolls when a
     tool's sentence is longer: its bottom edge fades then, the app's one
     way of saying "there is more", or the rest was simply never found */
  if(typeof edgeFade==="function")edgeFade(tx);
  tx.textContent="";
  const b=document.createElement("b");b.textContent=em+" "+label;
  tx.appendChild(b);
  tx.appendChild(document.createTextNode(" — "));
  tx.appendChild(document.createTextNode(tip||""));
}
const DIR_EM=["⬆️","➡️","⬇️","⬅️"]; // matches DX/DY: 0=N 1=E 2=S 3=W
// One shared −/+ stepper: it edits the block number for 🖌️/🔢, the colour (1-4,
// pairing keys to doors, portals to portals, plates to gates) for coloured tiles,
// and the direction for ➡️ one-way tiles.
function mgStepArg(d){
  if(!mgState)return;
  const t=mgToolList().find(x=>x.id===mgState.paintMode);
  if(t&&t.dir)mgState.tileArg=(((mgState.tileArg|0)+d)%4+4)%4;
  else if(t&&t.colour){
    const n=(mgState.tileArg||1)+d;
    mgState.tileArg=n<1?4:n>4?1:n; // wraps — only four colours
  }else if(d>0)mgState.brickNum=mgState.brickNum==null?1:Math.min(99,mgState.brickNum+1);
  else mgState.brickNum=mgState.brickNum==null?null:(mgState.brickNum<=1?null:mgState.brickNum-1);
  mgCreatorUI();
}
/* ---- the board tab, in two parts ------------------------------------
   It was one 272px scroller holding up to 654px of column, so on a
   half-height sheet the board itself was cut off at the bottom and
   everything under it — the 3D rotate buttons, the Academy's lesson, the
   hint — was below a fold nothing announced. The board is what is being
   looked at, so it is pinned: goal, board, and the board's own status bar.
   Everything that is READING goes into #mgRead underneath, which is the
   one thing that scrolls and always shows a line of itself, so it reads as
   a place to scroll rather than an edge.

   The creator's tools dock to the bottom of that reading area:
   position:sticky never leaves its parent, and their parent used to be a
   bar that sits below the board. Done once, at load. */
(function(){
  const panel=$("mgPanel"), tools=$("mgTools"), stp=$("mgBrickStp");
  if(!panel||!tools||!stp||$("mgDock"))return;
  const dock=document.createElement("div");dock.id="mgDock";
  /* Tools first, then the line that explains one, and the value control
     LAST. It used to be first, above the tools — so picking a tool that
     carries a number pushed the whole grid of tools down by the height of
     a stepper, and picking one that does not pulled it back up. The tools
     are the thing you are aiming at; they do not move. What comes and goes
     comes and goes at the bottom, next to Run, where there is already
     space for it. (mgTipUI inserts #mgTip between these two.) */
  dock.appendChild(tools);dock.appendChild(stp);
  const read=document.createElement("div");read.id="mgRead";
  panel.appendChild(read);
  /* Designing a level and drawing one are two different jobs, and the first
     was sitting on top of the second: 3D / Cyber / Setup / Save and a
     fold-out panel of settings, wedged between the tools and the board they
     act on. The whole bar goes to a tab of its own, after Python — moved
     whole rather than row by row, so every rule written as
     "#mgCreatorBar .cb-act" still finds its element. The ⚙️ fold-out goes
     with it and stops being a fold-out: in a tab of its own it is open.

     What stays on the board is the one line that belongs beside the work:
     where the design stands. */
  const design=$("designTab"), bar=$("mgCreatorBar"), status=$("mgStatus");
  if(status)read.appendChild(status);
  /* the lesson's "How do I do this?" first: the strip under the board shows
     a line of itself, and that line has to be the help, not the variable
     watch — which, a little taller at the type scale's sizes, pushed the
     help below the fold (design-audit stage 2) */
  for(const id of ["mgLesson","mgVars","mgCost","mgBoardHint","mgBug"]){
    const el=$(id); if(el)read.appendChild(el);
  }
  read.appendChild(dock);
  if(design&&bar)design.appendChild(bar);
})();

/* The board fits the space there is. All three drawers — the flat board,
   the Tower plan view and the 3D scene — size themselves from the canvas's
   own width, so capping the width is the one lever that fits all three.
   Rechecked a few times a second rather than per frame: the 3D loop runs
   at 60fps and layout is not a per-frame question.
   A scene is not a grid: a Tower level's view of the sky may be any shape,
   so it says how flat it can go (`flat`) and is as wide as the screen at the
   height there is — mgFitAspect is the shape it got. */
let mgFitAt=0, mgFitW=0;
function mgFitBoard(aspect,cols,rows,flat){
  const cv=$("mgCanvas"), panel=cv&&cv.parentNode; if(!panel)return;
  const t=Date.now();
  if(t-mgFitAt<250&&mgFitW)return;
  /* while a level's words stand aside for its program (academy.js .lv-hush)
     the board is still the size it is with them there: nothing to measure
     again, and a first measure is taken with them back */
  const ed=$("editor");
  if(ed&&ed.classList.contains("lv-hush")){
    if(mgFitW)return;
    ed.classList.remove("lv-hush"); mgFitBoard(aspect,cols,rows,flat); ed.classList.add("lv-hush");
    return;
  }
  mgFitAt=t;
  /* the panel takes its natural height now, so the room to fit into is the
     scrollport's — the visible part of the board tab */
  let ph=(panel.parentNode&&panel.parentNode.clientHeight)||panel.clientHeight;
  /* a one-screen level or lesson whose card (the lesson's, or the hint's)
     has borrowed the program's room: the board keeps the size it had */
  const one=$("editor");
  if(one&&(one.classList.contains("hn-pop")||one.classList.contains("ls-pop"))&&panel.parentNode){
    const v=parseFloat(panel.parentNode.style.getPropertyValue("--acad-h"));
    if(v)ph=Math.min(ph,v-(panel.parentNode.offsetHeight-panel.parentNode.clientHeight));
  }
  /* a level's board that stepped back while the program is written
     (academy.js lvMini) is the same board, drawn smaller by a transform:
     it is fitted to the room it has when it is whole, never to the strip
     it shrank into, or it would shrink twice */
  else if(one&&one.classList.contains("lv-mini")&&panel.parentNode){
    const v=parseFloat(panel.parentNode.style.getPropertyValue("--acad-h"));
    if(v)ph=v-(panel.parentNode.offsetHeight-panel.parentNode.clientHeight);
  }
  if(ph<40)return;
  /* every row's margins too, and the board's own, and the tab's padding:
     a flat "-8" stood in for 16px of them, and the strip under the board
     came out 6-15px past the tab, its last line cut by the fade */
  const mg=el=>{const c=getComputedStyle(el);return (parseFloat(c.marginTop)||0)+(parseFloat(c.marginBottom)||0);};
  const tab=getComputedStyle(panel.parentNode);
  let used=mg(cv)+(parseFloat(tab.paddingTop)||0)+(parseFloat(tab.paddingBottom)||0);
  for(const el of panel.children){
    // the rotate buttons beside a Tower board share the board's row
    if(el===cv||el.id==="mgOver"||el.id==="mgRead"||el.id==="mgHintBtn"||!el.offsetParent||el.classList.contains("t3side-btn"))continue;
    /* whole pixels: a chip whose ▶ is an eighth of a pixel taller than its ○
       took a pixel off every cell of the board at the first step of a run */
    used+=Math.round(el.getBoundingClientRect().height)+mg(el);
  }
  /* What is left after the fixed rows is shared. The reading area keeps a
     line of itself on screen — but only as much as it actually has to say,
     so a Tower level with nothing but the hint under it does not hand the
     board's height to an empty panel, and never more than its share, so a
     191px board tab on a small phone does not end up with an 8px scroller
     under a board too tall to fit beside it. */
  const room=Math.max(60,ph-used);
  const bt=$("boardTab"); if(bt&&bt._fade)requestAnimationFrame(bt._fade);
  /* a strip of what is under the board stays in view, so the scroll
     announces itself — but only as much as there is to say, and never more
     than its share, so a board is not handed to an empty panel */
  const read=$("mgRead");
  /* While DESIGNING, what is under the board is not "a strip of reading" —
     it is the box of tools, and a tool you cannot see is a tool you do not
     use. It gets the height it actually needs and the board takes what is
     left, which is the other way round from playing. */
  const dock=$("mgDock"), bar=$("mgCreatorBar");
  const making=!!(bar&&bar.classList.contains("on")&&dock&&dock.offsetParent);
  const natural=read?(read.scrollHeight||0):0;
  /* Same measurement either way; only the cap differs. Playing, the strip
     under the board is a hint that a scroll exists and gets a sliver.
     Designing, it is the box of tools and the line that says what the one
     in your hand does — all of it, up to most of the panel, and the board
     takes what is left. Capping it at the DOCK alone was not enough: the
     status line and the rest of the strip are in there too, and the panel
     came out taller than the tab it lives in. */
  /* Playing, the strip's share is FIXED, not "as much as it has to say":
     a run fills it (the robot's variables, what each input cost) and an
     empty one lets it go, and every time it did the board changed size
     under the player's eyes (docs/ux-roadmap.md topic 2). The board is the
     same size from the moment the level opens to the moment it is won. */
  /* Designing, the board you are designing comes first: the box of tools
     and its notes get at most 35% at half height (the tools are one row
     there) and half at full height — they scroll under the board. It was
     70%, and a half-height designer board came out 96×66. */
  const half=!$("editor").classList.contains("max");
  /* …but never less than the box of tools itself: it is the thing you
     design WITH, and it stays whole on screen under the board (at full
     height the board is held by its width anyway, so this costs it
     nothing). At half height it is the one row of tools that has to
     show; the notes under it scroll. */
  const toolRow=making&&half?dock.querySelector(".cb-row.tools"):null;
  /* everything in the strip down to the bottom of the tools, measured, not
     guessed: the status line above them and the strip's own padding were an
     "+8" that held until the type scale made those lines fractional, and the
     tray came out a pixel and a quarter below the tab (design-audit stage 2) */
  let dockH=0;
  if(making&&toolRow) dockH=Math.ceil(toolRow.getBoundingClientRect().height)+6;   // half: the one row; what is above it scrolls
  else if(making){
    let above=parseFloat(getComputedStyle(read).paddingTop)||0;
    for(const el of read.children){ if(el===dock)break; if(el.offsetParent)above+=el.getBoundingClientRect().height; }
    dockH=Math.ceil(above+dock.getBoundingClientRect().height);
  }
  const want=making
    ? Math.min(natural,Math.max(dockH+2,Math.round(room*(half?.35:.5))))
    : (one&&one.classList.contains("acad"))?lvStrip()     // one screen: the time machine's whole row, always (academy.js)
    : Math.min(Math.round(room*.30),64);
  const capH=Math.max(72,room-want);
  if(flat)aspect=Math.max(flat,Math.min(aspect,capH/Math.max(1,panel.clientWidth)));
  window.mgFitAspect=aspect;
  /* no floor under the width: a floor here would put the height back over
     the cap it was just given, which is the whole point of the cap */
  let capW=Math.floor(capH/Math.max(.2,aspect));
  /* A flat board is drawn in whole cells (cell = floor(width / columns)), so
     its box has to be whole cells too. A 305px cap left 303px inside the
     border: the board was drawn 300px wide and stretched across 303 — the
     grid no longer the grid. It held only while the cap happened to land on
     a multiple (the lesson's text above the board was two lines then). */
  /* The border is part of the box on both axes: the cell is the largest
     that fits the width AND the height left once the border is paid for —
     a board 2px over its height budget pushed the strip under it into the
     tab's fade (test/design.js, on a Cyber Lab level). */
  if(cols&&rows){
    const cs=getComputedStyle(cv), bb=cs.boxSizing==="border-box";
    const ew=bb?(parseFloat(cs.borderLeftWidth)||0)+(parseFloat(cs.borderRightWidth)||0):0;
    const eh=bb?(parseFloat(cs.borderTopWidth)||0)+(parseFloat(cs.borderBottomWidth)||0):0;
    const cell=Math.max(1,Math.floor(Math.min((capH-eh)/rows,(Math.min(capW,panel.clientWidth)-ew)/cols)));
    capW=cell*cols+ew;
  }
  if(capW!==mgFitW){ mgFitW=capW; cv.style.maxWidth=capW+"px"; }
}
window.mgFitBoard=mgFitBoard;
/* a size change (⛶, rotation, focus) has to re-fit before the next draw */
window.mgFitReset=()=>{mgFitAt=0;mgFitW=0;};
function mgToolsUI(){
  const el=$("mgTools");if(!el)return;
  const cur=mgState.paintMode, list=mgToolList();
  el.innerHTML="";
  for(const t of list){
    /* the name under the icon: eleven unlabelled glyphs in a row was the
       one part of the creator that needed the guide open beside it */
    const b=document.createElement("button");
    b.className="tool"+(t.id===cur?" on":"");
    b.title=t.lbl;
    const em=document.createElement("span");em.className="tl-em";em.textContent=t.em;
    const lb=document.createElement("span");lb.className="tl-lb";lb.textContent=t.lbl;
    b.appendChild(em);b.appendChild(lb);
    b.addEventListener("click",()=>{mgState.paintMode=t.id;sfx("tap");mgCreatorUI();});
    el.appendChild(b);
  }
  const t=list.find(x=>x.id===cur);
  /* the flat designer has a guide of its own; Tower has none, and its
     starter boards would paint a flat board under a 3D blueprint */
  if(t)mgTipUI(t.em,t.lbl,t.tip,!(typeof on3d==="function"&&on3d()));
  // the stepper only appears for tools that carry a value, and relabels itself
  const stp=$("mgBrickStp");
  if(stp){
    const on=!!(t&&(t.num||t.colour||t.dir));
    /* A tool with no value keeps the row's SPACE and gives up its pixels,
       so the dock is the same height either way and the board above it does
       not move. The inline display is cleared as well as the class: the
       Tower designer hides this element outright, and without the reset the
       number stepper stayed gone for the rest of the session once you had
       been in 3D. */
    stp.style.display="";
    stp.classList.toggle("empty",!on);
    if(on){
      const lab=stp.querySelector(".clab");
      if(lab)lab.textContent=t.dir?"🧭 Direction":t.colour?"🎨 Colour":"🔢 Block number";
      $("mgBrickN").textContent=t.dir?DIR_EM[(mgState.tileArg|0)%4]
        :t.colour?(mgState.tileArg||1)
        :(mgState.brickNum==null?"—":mgState.brickNum);
    }
  }
}
/* The action row was four icons in 34px squares: a cube, a gear the icon
   pack draws as a sun, a floppy disk and a plus. Nothing said which was
   Setup and which was Save, and the two that were greyed out gave no
   reason. They say their names now, the way the tool row does. */
function mgActLabels(){
  const say=(id,txt)=>{
    const b=$(id); if(!b||b.dataset.lb)return;
    b.dataset.lb="1";
    /* the glyph is MOVED, not re-read as text: by the time this runs
       ui-icons.js has usually swapped the 💾 for its own <span>, whose
       textContent is empty — and Save lost its icon that way */
    const e=document.createElement("span");e.className="tl-em";
    while(b.firstChild){
      const n=b.firstChild;
      if(n.nodeType===3&&!n.nodeValue.trim())b.removeChild(n); else e.appendChild(n);
    }
    const l=document.createElement("span");l.className="tl-lb";l.textContent=txt;
    b.appendChild(e);b.appendChild(l);
  };
  say("mgSetup","Setup"); say("mgSave","Save");
}
function mgCreatorUI(){
  if(!mgState||!mgState.creator)return;
  mgSaveDraft();   // every edit routes through here, so this is the autosave
  $("designTabBtn").style.display="";
  /* the other two designers call this again after their own chrome is in */
  mgBlocksUI();
  mgDesignLayout();
  mgActLabels();
  mgToolsUI();
  const p=mgState.proj;
  $("mgBudget").textContent=p.maxBlocks;
  $("mgW").textContent=p.gw;
  $("mgH").textContent=p.gh;
  // (#mgBrickN is owned by mgToolsUI — it shows a block number or a colour)
  /* "⭐ Easy" on its own is a rating of nothing in particular. Two nodes,
     not one glued string — the dictionary matches whole text nodes. */
  const dl=["","Easy","Medium","Hard"];
  const df=$("mgDiff");
  if(df){
    df.textContent="";
    /* its own icon, like every other row of the board card (designer.css) */
    const ic=document.createElement("span");ic.className="df-ic";ic.textContent="🔥";
    const l=document.createElement("span");l.className="lb";l.textContent="Difficulty";
    /* the rows' own mark, then the word: two nodes, for the dictionary */
    const v=document.createElement("b");v.innerHTML=ccDiff(p.diff||1);
    const w=document.createElement("span");w.textContent=dl[p.diff||1];v.appendChild(w);
    df.appendChild(ic);df.appendChild(l);df.appendChild(v);
  }
  const banked=(mgState.stages&&mgState.stages.length)||0, editing=mgState.editIndex!=null;
  // Edit mode used to be invisible (this element was `hidden`), so after tapping
  // ✏️ on a banked level the ➕ button quietly REPLACED that level instead of
  // adding a new one — the author designed what they thought was the next level
  // and watched an earlier one change. Say which level is open, and give a way out.
  const si=$("mgStageInfo");
  if(si){
    si.style.display=editing?"flex":"none";
    if(editing)si.innerHTML='<span class="edchip">✏️ Editing level <b>'+(mgState.editIndex+1)+
      '</b> — ➕ updates it<button id="mgCancelEdit" title="Leave edit mode and start a new level" aria-label="Leave edit mode and start a new level">✕</button></span>';
    const cb=$("mgCancelEdit");
    if(cb)cb.addEventListener("click",()=>mgCancelEdit());
  }
  if($("mgAddStage"))$("mgAddStage").textContent=editing?"➕ Update level":"➕ Add level";
  $("mgTitle").textContent="✏️ "+p.name+(banked?" · 🎬"+(banked+(editing?0:1)):"");
  // ---- gate Save / Add / Publish behind proving the level solvable ----
  const curHas=mgHasDesign(p);
  const solved=!!mgState.solved;
  /* Save was greyed out and nothing said why. The 3D designer has had a
     strip that says where you are since it was written; the flat one is
     the same three states, so it gets the same strip. */
  mgStatus(curHas,solved,banked);
  const canSaveCur=curHas&&solved;               // current design proven
  mgSetBtn("mgAddStage",canSaveCur);             // must prove before banking
  mgSetBtn("mgSave",canSaveCur||(banked>0&&!curHas)); // proven current, or already-proven banked levels
  mgSetBtn("mgShare",canSaveCur||(banked>0&&!curHas)); // 📤 sends what Save keeps (share.js)
  // Publish (or Update) — available once there's proven content: a proven single
  // level, or one or more banked levels (a multi-level challenge). Hidden only
  // while a banked level is pulled out for editing.
  const canPublish=(canSaveCur||banked>0)&&!editing&&!ageNo();
  const pub=$("mgPublish");
  if(pub){pub.style.display=canPublish?"":"none"; pub.textContent=mgState.publishId?"🌍 Update":"🌍 Publish";}
  // 🔢 inputs and 🎁 starter routines
  const nc=(p.cases||[]).length, ce=mgState.caseEdit;
  const ac=$("mgAddCase")&&$("mgAddCase").querySelector(".lb");
  // ➕ clears the board FIRST and you draw after, so the label promises a blank
  // board rather than describing something that gets saved.
  if(ac)ac.textContent=nc?"New blank input (this makes it "+(nc+1)+")"
    :"Split into inputs — this board becomes input 1";
  const ce2=$("mgCaseNow");
  if(ce2){
    ce2.style.display=(ce!=null&&nc)?"":"none";
    if(ce!=null&&nc)ce2.textContent="✏️ You are drawing input "+(ce+1)+" of "+nc;
  }
  const pr=$("mgPreset")&&$("mgPreset").querySelector(".lb");
  if(pr)pr.textContent=p.preset
    ?"Starter routines: ON ("+presetSize(p.preset)+" blocks)":"Starter routines: off";
  renderMgLevels();renderMgCaseEdit();
}
// the strip of banked levels with ✏️ edit / 🗑 delete
function renderMgLevels(){
  const el=$("mgLevels"); if(!el)return;
  const st=mgState.stages||[];
  if(!st.length){el.style.display="none";el.innerHTML="";return;}
  el.style.display="flex";
  el.innerHTML='<span class="clab">🎬 Levels</span>';
  st.forEach((s,i)=>{
    const chip=document.createElement("span");
    chip.className="lvchip"+(mgState.editIndex===i?" ed":"");
    chip.innerHTML=(s.em||"🧩")+' <b>'+(i+1)+'</b> '+
      '<button data-e="'+i+'" title="Edit level">✏️</button><button data-d="'+i+'" title="Delete level">🗑</button>';
    el.appendChild(chip);
  });
  el.querySelectorAll("[data-e]").forEach(b=>b.addEventListener("click",()=>mgEditStage(+b.dataset.e)));
  el.querySelectorAll("[data-d]").forEach(b=>b.addEventListener("click",()=>mgDeleteStage(+b.dataset.d)));
}
// pull a banked level back into the editor to tweak it (remembering its slot)
function mgEditStage(i){
  if(!mgState||!mgState.creator)return;
  const st=mgState.stages||[]; if(i<0||i>=st.length)return;
  const s=st[i], p=mgState.proj;
  p.cells=JSON.parse(JSON.stringify(s.cells||[]));
  p.tiles=JSON.parse(JSON.stringify(s.tiles||[]));
  p.initial=JSON.parse(JSON.stringify(s.initial||[]));
  p.start=JSON.parse(JSON.stringify(s.start||{x:0,y:0,dir:1}));
  p.gw=s.gw;p.gh=s.gh;p.maxBlocks=s.maxBlocks;if(s.diff)p.diff=s.diff;
  // the blocks it hands out are part of the level too (they used to be left
  // behind, so a banked level reopened with whatever the last one had)
  if(s.allowed)p.allowed=s.allowed.slice();
  p.goTargets=s.goTargets?s.goTargets.slice():null;
  p.cases=JSON.parse(JSON.stringify(s.cases||[]));
  p.preset=s.preset?JSON.parse(JSON.stringify(s.preset)):null;
  const sol=s.sol||[];       // this level's saved solution
  // Leave it in `stages`. It used to be spliced out and only put back by
  // "➕ Update level", so exiting or editing a different level lost it silently.
  mgState.editIndex=i;
  mgState.caseBase=null;mgState.draftBoard=null;
  mgSelectFirstCase();       // this level's input 1 goes on the board
  mgState.solved=false;
  mgLoadSolution(sol);
  renderPalette();renderProgram();renderPy();updateUndoBtns();mgUpdateCount();
  toast("✏️ Editing Level "+(i+1)+" — your solution is loaded; tweak it, run ▶ to prove it, then ➕ Update level.");
  sfx("open");mgCreatorUI();mgDraw();
}
function mgDeleteStage(i){
  if(!mgState||!mgState.creator)return;
  const st=mgState.stages||[]; if(i<0||i>=st.length)return;
  if(!confirm("Delete Level "+(i+1)+"?"))return;
  st.splice(i,1);
  if(mgState.editIndex!=null){ if(i===mgState.editIndex)mgState.editIndex=null; else if(i<mgState.editIndex)mgState.editIndex--; }
  sfx("gone");toast("🗑 Level removed.");
  mgCreatorUI();mgDraw();
}
/* ---------------- authored inputs: one program, several boards ----------------
   The Algorithms chapter proves a program by running it against every input the
   level ships with; this is the same thing in the creator's hands. Only `initial`
   — the pre-placed 🔢 blocks — varies between inputs. The geometry, the targets
   and the terrain stay shared, because for an algorithm question the thing that
   has to change is the DATA, and one varying axis keeps the strip readable and the
   authoring loop obvious: lay out the numbers, bank it, move them, bank again. */
/* ---------------- inputs: the board IS the selected input ----------------
   An input is a whole board of its own — its 🖌️ blueprint, its terrain, its 🔢
   blocks and where the robot starts — not just the numbers laid over one shared
   picture. mgApplyCase has always been able to swap all of that per input; this
   is the creator finally storing it.

   There is no "bank the board" step. `mgState.caseEdit` says which input is on
   screen, and every stroke lands in it immediately (mgSyncCase). So ➕ means
   "give me a blank board for a NEW input" — you press it FIRST and draw after,
   which is the only order in which a new input can't start life as a copy of
   the last one. Board size and block budget stay pack-wide: they describe the
   challenge, not one test of it. */
function boardOf(p){
  return JSON.parse(JSON.stringify({
    initial:p.initial||[], cells:p.cells||[], tiles:p.tiles||[], start:p.start||{x:0,y:0,dir:1}}));
}
function putBoard(p,b){
  b=b||{};
  p.initial=JSON.parse(JSON.stringify(b.initial||[]));
  p.cells=JSON.parse(JSON.stringify(b.cells||[]));
  p.tiles=JSON.parse(JSON.stringify(b.tiles||[]));
  p.start=JSON.parse(JSON.stringify(b.start||{x:0,y:0,dir:1}));
}
function caseEmpty(c){return !((c&&(c.initial||[]).length)||(c&&(c.cells||[]).length)||(c&&(c.tiles||[]).length));}
// write the live board back into the input it belongs to. Called after every
// edit, so there is never an unsaved board to lose.
function mgSyncCase(){
  const st=mgState; if(!st||!st.creator)return;
  const i=st.caseEdit, cs=(st.proj&&st.proj.cases)||[];
  if(i==null||!cs[i])return;
  const hid=cs[i].hidden;
  cs[i]=boardOf(st.proj); if(hid)cs[i].hidden=true;
}
// every 🔢 block in the level, wherever it lives
function caseBricks(p){
  return ((p&&p.cases)||[]).reduce((a,c)=>a.concat((c&&c.initial)||[]),[]);
}
// Does this level have any content at all — on the board or inside any input?
// Gates ➕ Add level / 💾 Save / 🌍 Publish.
function mgHasDesign(p){
  if((p.cells||[]).length||(p.initial||[]).length)return true;
  return ((p.cases)||[]).some(c=>(c&&(c.cells||[]).length)||(c&&(c.initial||[]).length));
}
/* A stable fingerprint of one input: sorted, so two boards built the same way
   match no matter which order the author tapped them in. Two inputs with the
   same fingerprint are the same test — whatever program solves one solves the
   other, so the second proves nothing. */
function caseKey(c){
  c=c||{};
  const pts=a=>((a)||[]).map(v=>v.join(",")).sort().join("|");
  const s=c.start||{};
  return pts(c.initial)+"/"+pts(c.cells)+"/"+pts(c.tiles)+"/"+s.x+","+s.y+","+s.dir;
}
// which OTHER input is identical to this one? -1 = none. An input that hasn't
// been drawn yet is "not finished", not a duplicate, so it never matches.
function dupCaseIndex(p,c,skip){
  if(caseEmpty(c))return -1;
  const k=caseKey(c), cs=(p&&p.cases)||[];
  for(let i=0;i<cs.length;i++){ if(i===skip)continue; if(caseKey(cs[i])===k)return i; }
  return -1;
}
/* ➕ — clear the board and start a new input on it. The FIRST press also turns
   whatever is already drawn into input 1, so nothing the author has done is
   thrown away by splitting the level into inputs. */
function mgNewCase(){
  if(!mgState||!mgState.creator)return;
  const p=mgState.proj;
  p.cases=p.cases||[];
  if(!p.cases.length&&!mgHasDesign(p)){
    toast("🖌️ Draw a board first — the first ➕ turns it into input 1 and hands you a blank one for input 2.");
    sfx("no");return;}
  mgSyncCase();
  const cur=mgState.caseEdit;
  if(cur!=null&&caseEmpty(p.cases[cur])){
    toast("✏️ Input "+(cur+1)+" is still blank — draw it before starting another.");sfx("no");return;}
  if(!p.cases.length)p.cases.push(boardOf(p));   // the board so far becomes input 1
  if(p.cases.length>=8){toast("🔢 Eight inputs is the maximum.");sfx("no");return;}
  // A blank board: no blueprint, no terrain, no blocks. The robot keeps its
  // current corner so it doesn't jump around between inputs.
  p.cases.push({initial:[],cells:[],tiles:[],start:JSON.parse(JSON.stringify(p.start))});
  mgState.caseEdit=p.cases.length-1;
  putBoard(p,p.cases[mgState.caseEdit]);
  mgState.brickNum=1;   // the 🔢 No. picker restarts too — "blank" means blank
  mgState.solved=false;mgState.caseBase=null;
  mgReset();mgCreatorUI();mgDraw();
  toast("➕ Input "+p.cases.length+" — blank board. Draw its blueprint and place its blocks; everything you do now belongs to this input.");
  sfx("snap");
}
var mgAddCase=mgNewCase; // the ⚙️ panel's button
// put an input on the board. Whatever the author changes from here belongs to it.
function mgLoadCase(i){
  if(!mgState||!mgState.creator)return;
  const p=mgState.proj,cs=p.cases||[];
  if(i<0||i>=cs.length)return;
  mgSyncCase();                       // don't lose edits to the input we're leaving
  mgState.caseEdit=i;mgState.caseBase=null;
  putBoard(p,cs[i]);
  mgState.solved=false;
  mgReset();mgCreatorUI();mgDraw();
  toast("✏️ Input "+(i+1)+" is on the board — everything you change now belongs to it.");
  sfx("tap");
}
function mgDeleteCase(i){
  if(!mgState||!mgState.creator)return;
  const p=mgState.proj, cs=p.cases||[];
  if(i<0||i>=cs.length)return;
  mgSyncCase();
  cs.splice(i,1);
  if(mgState.caseEdit!=null){
    if(i===mgState.caseEdit){
      // the board was showing the input that just went — show its neighbour, or
      // fall back to being a plain single-board level if that was the last one
      mgState.caseEdit=cs.length?Math.min(i,cs.length-1):null;
      if(mgState.caseEdit!=null)putBoard(p,cs[mgState.caseEdit]);
    }else if(i<mgState.caseEdit)mgState.caseEdit--;
  }
  mgState.solved=false;mgState.caseBase=null;
  mgReset();
  sfx("gone");toast("🗑 Input removed.");mgCreatorUI();mgDraw();
}
// 🙈 a hidden input is never shown to the player — they cannot study it while
// writing, which is the only way to be sure they generalised instead of guessed
function mgToggleCaseHidden(i){
  if(!mgState||!mgState.creator)return;
  const cs=mgState.proj.cases||[];
  if(i<0||i>=cs.length)return;
  cs[i].hidden=!cs[i].hidden;
  sfx(cs[i].hidden?"off":"on");toast(cs[i].hidden?"🙈 Input "+(i+1)+" is now a secret test.":"👁 Input "+(i+1)+" is visible again.");
  mgCreatorUI();
}
function renderMgCaseEdit(){
  const el=$("mgCaseEdit");if(!el)return;
  const p=mgState&&mgState.proj, cs=(p&&p.cases)||[];
  if(!mgState||!mgState.creator||!cs.length){el.style.display="none";el.innerHTML="";return;}
  el.style.display="flex";
  el.innerHTML='<span class="clab">🔢 Inputs</span>';
  cs.forEach((c,i)=>{
    const chip=document.createElement("span");
    // A twin of an EARLIER input is dead weight — one program solves both for
    // free. Flagged live as the author draws, and it also catches the twins that
    // levels designed before ➕ cleared the board are still carrying.
    const twin=dupCaseIndex(p,c,i);
    const dup=twin>=0&&twin<i;
    chip.className="lvchip"+(mgState.caseEdit===i?" ed":"")+(dup?" dup":"");
    chip.innerHTML='<b>'+(i+1)+'</b> '+esc(c.hidden?"?":mgCaseLabel(c,i))+
      (dup?'<span class="dupw" title="The same board as input '+(twin+1)+
           ' — it tests nothing extra. 🗑 to remove it.">⚠️</span>':'')+
      '<button data-h="'+i+'" title="Hide this input from the player">'+(c.hidden?"🙈":"👁")+'</button>'+
      '<button data-e="'+i+'" title="Put this input on the board">✏️</button>'+
      '<button data-d="'+i+'" title="Delete this input">🗑</button>';
    el.appendChild(chip);
  });
  el.querySelectorAll("[data-h]").forEach(b=>b.addEventListener("click",()=>mgToggleCaseHidden(+b.dataset.h)));
  el.querySelectorAll("[data-e]").forEach(b=>b.addEventListener("click",()=>mgLoadCase(+b.dataset.e)));
  el.querySelectorAll("[data-d]").forEach(b=>b.addEventListener("click",()=>mgDeleteCase(+b.dataset.d)));
}
/* ---------------- 🎁 starter routines ----------------
   Hand the player a ready-made 🔧 routine so the exercise is writing the
   ALGORITHM rather than re-deriving its building block — the same trick the
   built-in "Sort Any Row" uses to ship a ready 🔧 Swap. Only the routines travel:
   sending the main program too would just be giving away the answer. */
function presetSize(preset){
  const r=preset&&preset.routines;
  // a routine may be stored as a bare array (old saves) or {params,body}
  const bodyOf=v=>Array.isArray(v)?v:((v&&v.body)||[]);
  return r?ROUTINE_IDS.reduce((a,id)=>a+countBlocks(bodyOf(r[id])),0):0;
}
function mgTogglePreset(){
  if(!mgState||!mgState.creator)return;
  const p=mgState.proj;
  if(p.preset){p.preset=null;toast("🎁 Starter routines off — players begin from a blank program.");}
  else{
    const R2=robotRoutines(mgRobot);
    const n=ROUTINE_IDS.reduce((a,id)=>a+countBlocks(routineOf(mgRobot,id).body),0);
    if(!n){toast("🔧 Write a function first — that is what players will be given.");sfx("no");return;}
    p.preset={main:[],routines:JSON.parse(JSON.stringify(R2))};
    toast("🎁 Players will open this challenge with your routines ("+n+" blocks) already written.");
  }
  sfx("on");mgCreatorUI();
}
// a self-contained snapshot of the current creator design (one level of a pack)
/* The board a level OPENS on. With inputs it must mirror input 1: `cases` are
   layered over this base, and it's also what a client that ignores `cases`
   plays. Left as "whichever input happened to be on screen when the author hit
   Save", a level would open showing input 3's blueprint with input 1's blocks
   on it. Without inputs the level's single board is the base, as it always was. */
function baseBoard(p){
  const b=(p.cases&&p.cases.length)?p.cases[0]:p;
  return {cells:b.cells||[], initial:b.initial||[], tiles:b.tiles||[], start:b.start||p.start};
}
function snapshotStage(p){
  mgSyncCase();               // the live board belongs to an input — put it there first
  const sort=mgHasNumbers(p), b=baseBoard(p);
  return JSON.parse(JSON.stringify({
    em:sort?"🔢":"🧩", name:p.name, diff:p.diff||1, maxBlocks:p.maxBlocks, gw:p.gw, gh:p.gh,
    allowed:p.allowed, goTargets:p.goTargets||null, start:b.start, cells:b.cells, initial:b.initial, tiles:b.tiles,
    cases:p.cases||[],        // the inputs one program has to handle
    preset:p.preset||null,    // starter routines handed to the player
    sol:(mgRobot?packProg(mgRobot):[]), // author's proving solution — loaded only in edit mode
    desc:(sort?"Sort the numbered blocks into order":"Fill the whole blueprint")}));
}
// bank the current design as a level and clear the board for the next one
function mgAddStage(){
  if(!mgState||!mgState.creator)return;
  const p=mgState.proj;
  if(!mgHasDesign(p)){toast("🖌️ Design this level first — paint tiles or 🔢 place blocks.");sfx("no");return;}
  if(!mgState.solved){toast("▶ First prove this level is solvable — write a program and run it, then it can be added!");sfx("no");return;}
  mgState.stages=mgState.stages||[];
  if(mgState.editIndex!=null&&mgState.editIndex<mgState.stages.length){ // replace the level in place
    const idx=mgState.editIndex;
    mgState.stages[idx]=snapshotStage(p);
    mgState.editIndex=null;
    toast("✅ Level "+(idx+1)+" updated!");
  }else{
    mgState.stages.push(snapshotStage(p));
    toast("🎬 Level "+mgState.stages.length+" banked — design the next, then 💾 Save the pack!");
  }
  // Reset EVERYTHING that belongs to a level, not just the tiles. Size, budget,
  // difficulty and name are pack-wide and stay; the board, its 🔢 inputs, its 🎁
  // starter routines and the author's solution are per level. Leaving any of them
  // behind leaked one level's settings into the next — and because the next level
  // then re-banked them, editing them looked like it was reaching back and
  // changing the level before it.
  p.cells=[]; p.initial=[]; p.tiles=[]; p.start={x:0,y:0,dir:1};
  p.cases=[]; p.preset=null;
  mgState.robot={x:0,y:0,dir:1}; mgSeed(mgState.robot,p);
  mgState.solved=false;
  mgState.caseEdit=null;      // or ➕ would UPDATE the old level's input
  mgState.caseBase=null;
  mgState.draftBoard=null;
  if(mgRobot){mgRobot.program=[];mgRobot.routines={A:{params:[],body:[]},B:{params:[],body:[]}};}
  edTarget="main";
  renderProgram();mgUpdateCount();
  sfx("save");
  mgCreatorUI(); mgDraw();
}
// step out of "editing level N" without touching it: the board clears and ➕ goes
// back to adding a new level
function mgCancelEdit(){
  if(!mgState||!mgState.creator||mgState.editIndex==null)return;
  const was=mgState.editIndex+1;
  mgState.editIndex=null;
  const p=mgState.proj;
  p.cells=[]; p.initial=[]; p.tiles=[]; p.start={x:0,y:0,dir:1};
  p.cases=[]; p.preset=null;
  mgState.robot={x:0,y:0,dir:1}; mgSeed(mgState.robot,p);
  mgState.solved=false;
  mgState.caseEdit=null;mgState.caseBase=null;mgState.draftBoard=null;
  if(mgRobot){mgRobot.program=[];mgRobot.routines={A:{params:[],body:[]},B:{params:[],body:[]}};}
  edTarget="main";
  toast("✖ Left level "+was+" as it was — designing a new level now.");
  sfx("back");
  renderProgram();mgUpdateCount();mgCreatorUI();mgDraw();
}
/* ---------------- creator: painting the board ----------------
   Every tool goes through mgPaintTile, which is the SINGLE place that clears
   mgState.solved — so a newly added tool can never forget to re-lock
   Save / Add level / Publish after the design changed. */
function mgPaintTile(x,y){
  const st=mgState, p=st.proj, k=x+"_"+y, mode=st.paintMode;
  const tool=(window.CC_TILES&&CC_TILES.DEFS[mode])?mode:null; // a terrain tool?
  if(mode==="bot"){
    // only SOLID terrain is a problem — a key, portal, plate or arrow is walkable,
    // so the robot is allowed to start on one
    const t=mgTileAt(p,x,y);
    if(t&&mgProbeSolid(t[2],t[3]||0,x,y)){
      toast("🚧 The robot can't start on "+(CC_TILES.DEFS[t[2]]||{lbl:"terrain"}).lbl.toLowerCase()+" — pick an open tile!");return;}
    p.start={x,y,dir:1};
    st.robot.x=x;st.robot.y=y;st.robot.dir=1;
  }else if(mode==="brick"){
    p.initial=p.initial||[];
    const i=p.initial.findIndex(c=>c[0]===x&&c[1]===y);
    if(i>=0)p.initial.splice(i,1);
    else{mgClearTile(p,x,y);p.initial.push(st.brickNum!=null?[x,y,st.brickNum]:[x,y]);}
    mgSeed(st.robot,p); // re-seed so the new bricks render immediately
  }else if(mode==="erase"){
    mgClearTile(p,x,y);
    const i=p.cells.findIndex(c=>c[0]===x&&c[1]===y);
    if(i>=0)p.cells.splice(i,1);
    mgSeed(st.robot,p);
  }else if(tool){
    // terrain: tapping the same type again removes it, a different type replaces it
    p.tiles=p.tiles||[];
    const def=CC_TILES.DEFS[tool];
    /* a tile whose argument is a plain NUMBER — a keypad's code, the number
       on a note (see js/game/cyber.js) — carries its value in its own field,
       so switching between a coloured tool and a numbered one does not
       scramble either */
    const arg=def.arg==="colour"?(st.tileArg||1):def.arg==="dir"?(st.tileArg|0)%4
             :def.arg==="num"?(st.tileNum|0):0;
    const i=p.tiles.findIndex(t=>t[0]===x&&t[1]===y);
    const had=i>=0?p.tiles[i]:null;
    if(i>=0)p.tiles.splice(i,1);
    // same tool AND same colour = remove; a different colour re-labels it
    if(!had||had[2]!==tool||(had[3]||0)!==arg){
      if(p.start.x===x&&p.start.y===y&&mgProbeSolid(tool,arg,x,y))
        toast("🤖 The robot starts here — move it first!");
      else{mgClearTile(p,x,y);p.tiles.push([x,y,tool,arg]);}
    }
    mgSeed(st.robot,p);
  }else{ // 🖌️ paint a target tile
    if(mgTileAt(p,x,y)){toast("🧱 There's terrain here — 🧹 erase it first.");}
    else{
      const i=p.cells.findIndex(c=>c[0]===x&&c[1]===y);
      if(i>=0){
        const curN=p.cells[i].length>2?p.cells[i][2]:null;
        if(curN===st.brickNum)p.cells.splice(i,1);
        else p.cells[i]=st.brickNum!=null?[x,y,st.brickNum]:[x,y];
      }else p.cells.push(st.brickNum!=null?[x,y,st.brickNum]:[x,y]);
    }
  }
  st.solved=false;      // design changed — must re-prove (re-locks Save/Publish)
  st.caseBase=null;     // ...and any board snapshot taken by a previous run is now void
  mgSyncCase();         // the board IS an input — the stroke belongs to it
  sfx("paint");mgDraw();mgCreatorUI();
}
// Would a tile of this type block the robot on an empty board? Answered with a
// COMPLETE probe state — a gate's solid() calls platesPressed, which iterates
// rs.tiles, so a partial stub threw "rs.tiles is not iterable".
function mgProbeSolid(type,arg,x,y){
  const def=window.CC_TILES&&CC_TILES.DEFS[type];
  if(!def||!def.solid)return false;
  const probe={keys:new Set(),bricks:new Set(),open:new Set(),tiles:new Map(),x:-1,y:-1};
  probe.tiles.set(x+"_"+y,{t:type,a:arg});
  return !!def.solid(probe,x+"_"+y,{t:type,a:arg});
}
function mgTileAt(p,x,y){return (p.tiles||[]).find(t=>t[0]===x&&t[1]===y)||null;}
function mgTileMap(p){const m=new Map();for(const t of (p.tiles||[]))m.set(t[0]+"_"+t[1],{t:t[2],a:t[3]||0});return m;}
// a cell holds ONE thing: placing terrain wipes the target/brick there and vice versa
function mgClearTile(p,x,y){
  p.tiles=(p.tiles||[]).filter(t=>!(t[0]===x&&t[1]===y));
  p.initial=(p.initial||[]).filter(c=>!(c[0]===x&&c[1]===y));
}
function mgSetSize(dw,dh){
  if(!mgState||!mgState.creator)return;
  const p=mgState.proj;
  p.gw=clamp(p.gw+dw,4,10); p.gh=clamp(p.gh+dh,4,8); // DB limits: gw 4-10, gh 4-8
  p.cells=p.cells.filter(c=>c[0]<p.gw&&c[1]<p.gh);
  p.initial=(p.initial||[]).filter(c=>c[0]<p.gw&&c[1]<p.gh);
  p.tiles=(p.tiles||[]).filter(t=>t[0]<p.gw&&t[1]<p.gh); // a clipped-off wall would block invisibly
  mgState.caseBase=null; // the board changed shape — drop any snapshot of the old one
  if(p.start.x>=p.gw)p.start.x=p.gw-1;
  if(p.start.y>=p.gh)p.start.y=p.gh-1;
  // Size is pack-wide, so shrinking has to clip EVERY input — an off-board block
  // in an input the author isn't looking at would be invisible and unreachable.
  for(const c of (p.cases||[])){
    if(c.initial)c.initial=c.initial.filter(v=>v[0]<p.gw&&v[1]<p.gh);
    if(c.cells)c.cells=c.cells.filter(v=>v[0]<p.gw&&v[1]<p.gh);
    if(c.tiles)c.tiles=c.tiles.filter(v=>v[0]<p.gw&&v[1]<p.gh);
    if(c.start){c.start.x=Math.min(c.start.x,p.gw-1);c.start.y=Math.min(c.start.y,p.gh-1);}
  }
  mgSyncCase();
  mgState.robot.x=Math.min(mgState.robot.x,p.gw-1);
  mgState.robot.y=Math.min(mgState.robot.y,p.gh-1);
  mgState.solved=false;
  mgCreatorUI();mgDraw();
}
// publish (insert) a new community challenge, or UPDATE (PATCH) one the player is
// editing. Supports multi-level challenges: extra levels ride along in `stages`
// while the top-level columns mirror the FIRST level (so old clients still play it).
async function publishChallenge(){
  // The button is hidden below the cutoff, but hiding a button is not a guard.
  // hud.js asks a player who was never asked; nothing goes up without a yes.
  if(!ageOk()){toast("🎈 Publishing opens up when you're older.");return;}
  const p=mgState.proj, diff=p.diff||2;
  // Nothing reaches the public list unsigned or unscreened. The nickname is
  // asked for once; the name filter is a first sieve, not a content policy —
  // what it lets through is what reporting is for.
  if(typeof nameOk==="function"){
    const bad=nameOk(p.name);
    if(bad){toast("\u270F\uFE0F "+bad);sfx("no");return;}
  }
  if(typeof askNick==="function"&&!askNick()){toast("\u270F\uFE0F Pick a name to publish under first.");return;}
  mgSyncCase();               // the live board belongs to an input — put it there first
  const banked=mgState.stages||[];
  const curHas=mgHasDesign(p);
  // multi-level only when there are banked levels; a lone current design stays single
  let stages=[];
  if(banked.length)stages=(curHas&&mgState.solved)?banked.concat([snapshotStage(p)]):banked.slice();
  /* A single level's row has columns for its board but none for the blocks
     it hands out — a published level has always been played with the full
     toolbox. That was harmless while nothing was withheld by default; 🚶
     Walk To is, and its destinations are the author's choice. So a level
     that hands it out goes up as a one-level pack, whose level carries
     `allowed` and `goTargets` whole — the way a Tower level already does. */
  else if(curHas&&flatOwnBlocks(p))stages=[snapshotStage(p)];
  const multi=stages.length>0;
  const base=multi?stages[0]:Object.assign(baseBoard(p),{maxBlocks:p.maxBlocks,gw:p.gw,gh:p.gh});
  // Author's solution: level 1's for the top-level column (multi levels keep their
  // own sol in `stages`). packProg, NOT mgRobot.program — publishing used to send
  // the bare main list, so a challenge solved with 🔧 Routines lost A and B and
  // came back from ✏️ Edit with only half the solution.
  const solution=multi?(base.sol||[]):(mgRobot?packProg(mgRobot):[]);
  const body={name:p.name,gw:base.gw,gh:base.gh,start_x:base.start.x,start_y:base.start.y,start_dir:base.start.dir,
    cells:base.cells,initial:base.initial||[],tiles:base.tiles||[],max_blocks:base.maxBlocks,diff,stages:multi?stages:[],solution,
    cases:multi?(base.cases||[]):(p.cases||[]),
    preset:multi?(base.preset||[]):(p.preset||[]),
    // NEVER the email: its local part is very often a child's real name
    display_name:(typeof nickOf==="function")?nickOf():"builder",
    author_name:(typeof nickOf==="function")?nickOf():"builder"};
  try{
    if(mgState.publishId){ // update the player's already-published challenge
      await sbRest("challenges?id=eq."+encodeURIComponent(mgState.publishId),{method:"PATCH",
        headers:Object.assign(sbHeaders(true),{Prefer:"return=minimal"}),
        body:JSON.stringify(Object.assign({updated_at:new Date().toISOString()},body))});
      sfx("done");
      if(window.CC_EXTRAS)CC_EXTRAS.celebrate("🌍","UPDATED!",p.name+" is updated!","Your changes are live for everyone who plays it!","Nice! 🎉");
      else bigToast("🌍 Updated “"+p.name+"”!");
    }else{
      await sbRest("challenges",{method:"POST",headers:Object.assign(sbHeaders(true),{Prefer:"return=minimal"}),body:JSON.stringify(body)});
      sfx("level");
      if(window.CC_EXTRAS)CC_EXTRAS.celebrate("🌍","PUBLISHED!",p.name+" is live!","Players everywhere can now try to solve your challenge!","Awesome! 🎉");
    }
    mgExit(true);
  }catch(e){toast("⚠️ Publish failed: "+sbSay(e));}
}
// save the current creator design into the player's own library (persisted with
// the normal save + cloud sync). Sorting designs live here since the community
// table can't yet store pre-placed bricks.
function saveMyChallenge(){
  if(!mgState||!mgState.creator)return;
  const p=mgState.proj, sort=mgHasNumbers(p), diff=p.diff||1;
  mgSyncCase();               // the live board belongs to an input — put it there first
  const curHas=mgHasDesign(p);
  const banked=mgState.stages||[];
  // Save unlocks only once a level is proven solvable: the current design must be
  // solved to be saved/included; a pack of already-proven banked levels can save
  // even with the current canvas empty.
  if(curHas&&!mgState.solved){toast("▶ First prove it's solvable — write a program and run it, then 💾 Save opens up!");sfx("no");return;}
  if(!curHas&&!banked.length){toast("🖌️ Design a level and solve it first, then Save it!");return;}
  player.myChallenges=player.myChallenges||[];
  const editId=mgState.editingId||null;
  // save a fresh entry, or replace the one being edited (keeping its id + position)
  const commit=(entry,doneMsg)=>{
    if(editId){
      entry.id=editId;
      const i=player.myChallenges.findIndex(x=>x.id===editId);
      if(i>=0)player.myChallenges[i]=entry; else player.myChallenges.push(entry);
    }else{
      player.myChallenges.push(entry);
      /* From here on this board IS that saved level: saving again — or after
         picking the draft back up — updates it. Without this every Save of a
         tweak added another copy to My Challenges. */
      mgState.editingId=entry.id;
      if(typeof todayEv==="function")todayEv("design");   // 📜 today's tasks (today.js)
    }
    saveNow();
    toast((editId?"✅ Updated ":doneMsg)); sfx("save");
  };
  // multi-level pack: one or more banked levels (+ the current one if it has content)
  if(banked.length){
    const stages=curHas?banked.concat([snapshotStage(p)]):banked.slice();
    if(!stages.length){toast("🎬 Add at least one level first!");return;}
    const pack=JSON.parse(JSON.stringify({
      id:"my_"+Date.now(), mine:true, pack:true, em:"🎬", name:p.name, diff,
      stages, desc:stages.length+" levels · "+["","Easy","Medium","Hard"][diff]+" — your multi-level minigame!"}));
    commit(pack,"🎬 Saved “"+p.name+"” — "+stages.length+" levels!");
    return;
  }
  // single challenge — proven solvable above
  if(!curHas){toast("🖌️ Paint target tiles or 🔢 place some blocks first!");return;}
  const b=baseBoard(p);       // with inputs, the level opens on input 1's board
  const copy=JSON.parse(JSON.stringify({
    id:"my_"+Date.now(), mine:true, em:sort?"🔢":"🧩", name:p.name, diff,
    coins:0, xp:0, maxBlocks:p.maxBlocks, gw:p.gw, gh:p.gh,
    allowed:p.allowed, goTargets:p.goTargets||null, start:b.start, cells:b.cells, initial:b.initial, tiles:b.tiles,
    cases:p.cases||[], preset:p.preset||null,
    sol:(mgRobot?packProg(mgRobot):[]), // author's solution (loaded only when editing)
    desc:(sort?"Sort the numbered blocks into order ":"Fill the blueprint ")+"— your custom challenge!"}));
  commit(copy,"💾 Saved to “My Challenges”!");
}
// ---- play a multi-level pack: run its levels in sequence (like the Academy) ----
function packEnter(pack,i){
  const stage=JSON.parse(JSON.stringify(pack.stages[i]));
  stage.id="pack_"+pack.id+"_"+i; // per-level program storage
  mgEnter(stage);
  mgState.packCtx={packId:pack.id,i,total:pack.stages.length,name:pack.name,em:pack.em,stages:pack.stages,
    community:pack.community||null,isle:pack.isle==null?null:pack.isle,coins:pack.coins||0,xp:pack.xp||0};
  mgState.proj.name=pack.name+" — Level "+(i+1)+"/"+pack.stages.length;
  $("mgTitle").textContent=(pack.em||"🎬")+" "+mgState.proj.name;
  /* ⭐ what this level's stars ask for (stars.js). mgEnter already fitted
     the board without that line; fit it again now, before anything is
     painted, or the board would shrink a quarter-second later */
  if(typeof starsLine==="function"){ starsLine();
    if(typeof acadOn==="function"&&acadOn())acadBoardRoom();
    if(window.mgFitReset){ mgFitReset(); mgDraw(); } }
}
function packStageSolved(){
  const c=mgState.packCtx, next=c.i+1;
  confetti();sfx("win");
  /* ⭐ a chapter level's stars head its card (stars.js) */
  const stars=typeof starsAward==="function"?starsCard(starsAward()):"";
  if(next<c.total){
    const here=c.stages[c.i]||{}, nx=c.stages[next]||{}, st=mgState;
    mgWinCard(here.em||c.em||"✅","Level "+(c.i+1)+" of "+c.total,esc(here.name||c.name),
      stars+mgNextLine((nx.em?nx.em+" ":"")+(nx.name||"")),"Next level ▶",
      {alt:"Not now",onClose:why=>{
        if(why!=="cta"||mgState!==st)return;
        const go=()=>packEnter({id:c.packId,name:c.name,em:c.em,stages:c.stages,community:c.community,isle:c.isle,coins:c.coins,xp:c.xp},next);
        /* ⚡ the next chapter level is a new level like any other (power.js);
           a community pack was paid for once, at its row, and your own are yours */
        const chap=typeof puzzlePack==="function"&&puzzlePack(c.packId);
        if(chap&&typeof powerTicket==="function")powerTicket("pack_"+c.packId+"_"+next,go); else go();
      }});
  }else{
    if(c.community&&!player.projects["cc_"+c.community]){ // first clear of a community pack: count the solve
      player.projects["cc_"+c.community]=1;
      sbRest("rpc/add_solve",{method:"POST",body:JSON.stringify({cid:c.community})}).catch(()=>{});
    }
    // first clear pays out the chapter's reward (packs used to award nothing at all)
    let earned=0;
    if(!player.projects["pack_"+c.packId]){
      player.projects["pack_"+c.packId]=1;
      if(c.coins){coins+=c.coins;earned=c.coins;coinFlash();}
      if(c.xp)addXP(c.xp);
      qProg("proj");updateHud();saveNow();
    }
    if(c.isle!=null&&typeof isleWon==="function"&&isleWon(c,stars,earned))return;   // ⛵ an island's last stop (isles.js)
    mgWinCard(c.em||"🎬","CHAPTER COMPLETE!",c.name,
      stars+(earned?"+"+earned+" 🪙 +"+c.xp+" ⭐ — ":"")+"You cleared all "+c.total+" levels! 🎉","Awesome! 🎉",
      {onClose:mgLeaveAfter(mgState)});
  }
}
// (re)build the challenge robot's brick state, seeding any pre-placed numbered
// bricks from proj.initial. bricks = Set of "x_y"; brickNo = {"x_y":order#};
// held = number being carried (null if empty hand); nextNo = next auto number.
function mgSeed(rs,proj){
  rs.bricks=new Set(); rs.brickNo={}; rs.held=null; rs.nextNo=1;
  if(proj.initial)for(const c of proj.initial){
    const kk=c[0]+"_"+c[1]; rs.bricks.add(kk);
    if(c.length>2&&c[2]!=null){ rs.brickNo[kk]=c[2]; if(c[2]>=rs.nextNo)rs.nextNo=c[2]+1; } // numbered brick
  }
  // tutorial props: choppable trees + collectable gems (Academy stages)
  rs.trees=new Set((proj.trees||[]).map(c=>c[0]+"_"+c[1]));
  rs.items=new Set((proj.items||[]).map(c=>c[0]+"_"+c[1]));
  /* 🌼 what a 🪓 must leave alone: a Chop that finds no tree cuts the flower
     in front of it, and the run is over there and then (lesson 6, where it
     is what makes a question worth asking) */
  if(proj.flowers){rs.flowers=new Set(proj.flowers.map(c=>c[0]+"_"+c[1]));rs.cut=new Set();}
  // puzzle terrain (walls, pits, …). Absent on every pre-existing project → empty board.
  if(window.CC_TILES)CC_TILES.seed(rs,proj);
  else{rs.tiles=new Map();rs.keys=new Set();rs.open=new Set();}
}
// can the robot stand on this cell? (grid bounds + solid terrain)
function mgWalkable(st,x,y){
  if(x<0||y<0||x>=st.proj.gw||y>=st.proj.gh)return false;
  return !(window.CC_TILES&&CC_TILES.solid(st.robot,x+"_"+y));
}
/* One step forward, by every rule a board has: a one-way tile you may not
   leave this way, a cell you cannot stand on, and whatever the cell does
   when you arrive (a key picked up, a portal crossed). ⬆️ Move is this and
   nothing else, and so is every step of a 🚶 Walk To — the two can never
   disagree about where a robot is allowed to go. */
function mgMoveAhead(st,rb){
  const nx=rb.x+DX[rb.dir],ny=rb.y+DY[rb.dir];
  if(window.CC_TILES&&!CC_TILES.canLeave(rb,rb.x,rb.y,rb.dir)){if(!st.sim)sfx("bump",{at:.1});return false;}
  if(!mgWalkable(st,nx,ny)){if(!st.sim)sfx("bump",{at:.1});return false;}   // a wall, a shut door, the edge
  rb.x=nx;rb.y=ny;
  // the tile may relocate the robot (portals) or hand it something (keys)
  if(window.CC_TILES){
    const to=CC_TILES.enter(st,rb,nx+"_"+ny);
    if(to){const q=to.split("_");rb.x=+q[0];rb.y=+q[1];}
  }
  return true;
}

/* ---------------- 🚶 Walk To, on a board ----------------
   The world has always travelled by naming a destination; a board only by
   counting steps and turns. Some levels are better for the first — an
   errand across a room is about WHAT to fetch and in which order, not
   about spelling out every corner on the way — so a level can hand this
   out, and its author picks which destinations the player may name
   (`proj.goTargets`, see the Design tab). It is never on by default: on a
   level that is about the route, it would solve the level.

   It walks, one tile a tick, by exactly the rules ⬆️ Move obeys — it can
   be stopped by a wall, a shut door, a closed gate or an open pit like
   anyone else. It locks onto the NEAREST one when it sets off and plans
   again every step, so a gate that closes behind a plate it just left
   stops it honestly instead of walking it through. A place it cannot
   stand on (a locked door) is reached by stopping next to it, facing it.
   Nothing of that kind, or no way there: a bump, and the program goes on. */
const MG_GO=BOARD_TARGETS;
function mgGoList(p){
  const g=((p&&p.goTargets)||[]).filter(k=>MG_GO.indexOf(k)>=0);
  return g.length?g:["target"];
}
// every tile that counts as `kind` right now
function mgGoDests(st,kind){
  const rb=st.robot,p=st.proj,out=new Set(),T=window.CC_TILES;
  const cells=p.cells||[];
  if(kind==="target"){
    // a target still waiting: no block on it, or (numbered) the wrong one
    for(const c of cells){const k=c[0]+"_"+c[1];
      if(!rb.bricks.has(k)||(c.length>2&&c[2]!=null&&rb.brickNo[k]!==c[2]))out.add(k);}
  }else if(kind==="block"){
    // a loose one: not already placed on a target, not spent as a bridge
    const placed=new Set(cells.map(c=>c[0]+"_"+c[1]));
    for(const k of rb.bricks){
      if(placed.has(k)||(T&&T.isFilledPit(rb,k)))continue;
      out.add(k);
    }
  }else if(kind==="flag"){
    if(p.goal)out.add(p.goal[0]+"_"+p.goal[1]);
  }else if(rb.tiles){
    for(const [k,t] of rb.tiles)if(t.t===kind)out.add(k);
  }
  return out;
}
/* Shortest route to the nearest `kind` (or to the one already chosen).
   Returns {goal, steps:[dir…], face} or null. `face` is set when the goal
   is somewhere to stand NEXT to. Breadth-first over the board as it is
   this tick: walls, doors without their key, gates, open pits and one-way
   tiles all hold, and a portal is a door to its twin. */
function mgGoPlan(st,kind,lock){
  const rb=st.robot,T=window.CC_TILES;
  let dests=mgGoDests(st,kind);
  if(lock){ if(!dests.has(lock))return null; dests=new Set([lock]); }
  if(!dests.size)return null;
  const K=(x,y)=>x+"_"+y;
  const goalAt=(x,y)=>{
    const k=K(x,y);
    if(dests.has(k)&&mgWalkable(st,x,y))return {goal:k,face:null};
    for(let d=0;d<4;d++){
      const nx=x+DX[d],ny=y+DY[d],nk=K(nx,ny);
      if(dests.has(nk)&&!mgWalkable(st,nx,ny))return {goal:nk,face:d};
    }
    return null;
  };
  const twin=k=>{
    const t=rb.tiles&&rb.tiles.get(k);
    if(!t||t.t!=="portal")return k;
    for(const [k2,t2] of rb.tiles)if(k2!==k&&t2.t==="portal"&&t2.a===t.a)return k2;
    return k;
  };
  const start=K(rb.x,rb.y), prev=new Map([[start,null]]), q=[start];
  while(q.length){
    const k=q.shift(), xy=k.split("_"), x=+xy[0], y=+xy[1];
    const g=goalAt(x,y);
    if(g){
      const steps=[];
      for(let c=k;prev.get(c);c=prev.get(c).from)steps.unshift(prev.get(c).dir);
      return {goal:g.goal,steps,face:g.face};
    }
    for(let d=0;d<4;d++){
      if(T&&!T.canLeave(rb,x,y,d))continue;
      const nx=x+DX[d],ny=y+DY[d];
      if(!mgWalkable(st,nx,ny))continue;
      const nk=twin(K(nx,ny));
      if(prev.has(nk))continue;
      prev.set(nk,{from:k,dir:d});
      q.push(nk);
    }
  }
  return null;
}
/* One tick of a 🚶 Walk To. True while it is still on its way — the same
   block runs again next tick — and false once it has arrived or given up,
   so the program moves on. The step that arrives is the tick that ends it:
   a walk of four tiles costs four ticks, not five. */
function mgWalkTick(st,b,fr){
  const rb=st.robot;
  let w=st.walk;
  if(!w||w.fr!==fr||w.i!==fr.i)w=st.walk={fr,i:fr.i,goal:null};
  /* only where this level lets it go — a program from somewhere else can
     carry a destination this level's author did not hand out */
  let plan=mgGoList(st.proj).indexOf(b.opt)>=0?mgGoPlan(st,b.opt,w.goal):null;
  if(!plan){st.walk=null;if(!st.sim)sfx("bump",{at:.1});return false;}
  w.goal=plan.goal;
  if(plan.steps.length){
    rb.dir=plan.steps[0];
    if(!mgMoveAhead(st,rb)){st.walk=null;return false;}
    plan=mgGoPlan(st,b.opt,w.goal);
    if(!plan){st.walk=null;return false;}   // arrived ON it and it went (a key, picked up)
    if(plan.steps.length)return true;
  }
  if(plan.face!=null)rb.dir=plan.face;
  st.walk=null;
  return false;
}
// does this project use numbered bricks / numbered target cells (→ numbers matter)?
function mgHasNumbers(proj){
  const numbered=a=>(a||[]).some(c=>c.length>2&&c[2]!=null);
  // the inputs count too: each one owns its whole board, so a finished sort level
  // can have all of its numbers inside `cases` and none on the live canvas.
  if(numbered(proj.initial)||numbered(proj.cells))return true;
  return ((proj.cases)||[]).some(c=>numbered(c&&c.initial)||numbered(c&&c.cells));
}
// the win target: an explicit goalOrder, or the Paint-mode per-cell target numbers,
// or (for pre-placed numbered bricks) derived as "the blueprint cells, row-major,
// must hold the brick numbers in ascending order".
function mgSortGoalOrder(proj){
  if(proj.goalOrder)return proj.goalOrder;
  // Paint mode: the author tapped cells while a number was selected, so each of
  // those cells must hold that exact brick number.
  const explicit=(proj.cells||[]).filter(c=>c.length>2&&c[2]!=null).map(c=>[c[0],c[1],c[2]]);
  if(explicit.length)return explicit;
  if(!(proj.initial||[]).some(c=>c.length>2&&c[2]!=null))return null;
  const cells=proj.cells.slice().sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
  const nums=proj.initial.filter(c=>c.length>2&&c[2]!=null).map(c=>c[2]).sort((a,b)=>a-b);
  const n=Math.min(cells.length,nums.length),g=[];
  for(let i=0;i<n;i++)g.push([cells[i][0],cells[i][1],nums[i]]);
  return g.length?g:null;
}
/* Back means "one step, to wherever you came from" (see js/game/nav.js),
   but mgExit always reopened Projects — so a lesson entered from the
   Academy, or a creator opened from the menu, both dropped you into a
   list you had never been on. Whatever sheet was open when the challenge
   started is the way back. */
let mgCameFrom=null;
const MG_BACKABLE=["projects","quests","mentor","hub"];
function mgNoteOrigin(){
  const open=MG_BACKABLE.find(id=>{const e=$(id);return e&&e.classList.contains("open");});
  /* a sheet that closed itself on the way here leaves a hint behind */
  mgCameFrom=open||(MG_BACKABLE.indexOf(window.mgOriginHint)>=0?window.mgOriginHint:null);
  window.mgOriginHint=null;
}
function mgEnter(proj0){
  mgNoteOrigin();
  if(typeof acadOff==="function")acadOff();   // academyEnter puts it back for a lesson
  /* a new level fits its board NOW, not on the first throttled pass a
     quarter of a second in — that late re-fit was a visible jump */
  if(window.mgFitReset)mgFitReset();
  // Own a private copy. Two callers hand us LIVE objects — the PROJECTS entry and a
  // saved player.myChallenges entry — so anything that writes to mgState.proj during
  // play (the test-case loop does) would corrupt the built-in level for the session,
  // or worse, mutate persisted save data.
  const proj=JSON.parse(JSON.stringify(proj0));
  if(window.tmClear)tmClear();   // a recording belongs to the level it was made on
  mgRobot=makeRobot(0,0,proj.name);
  applyProg(mgRobot,player.projPrograms[proj.id]);
  if(typeof pyUnstash==="function")pyUnstash(proj.id,mgRobot);   // …and its Python, as it was typed
  // a level may HAND the player a starter routine (e.g. a ready-made 🔧 Swap) so the
  // exercise is writing the algorithm, not re-deriving its primitive. Only applied
  // when they have nothing of their own saved for this level yet.
  if(proj.preset&&!mgRobot.program.length&&!ROUTINE_IDS.some(id=>routineOf(mgRobot,id).body.length))
    applyProg(mgRobot,proj.preset);
  giftsPut(mgRobot,proj);      // …or functions that are the level's to the end: ready-made ones (gifts.js)
  const rs={x:proj.start.x,y:proj.start.y,dir:proj.start.dir};mgSeed(rs,proj);
  mgState={proj,robot:rs,
    steps:0,running:false,frames:null,timer:null};
  $("projects").classList.remove("open");
  tutSet(0); // dismiss the onboarding coach — it doesn't belong over a challenge
  /* The size the player chose is a preference, not something a challenge
     gets to set. Opening one used to force full screen and leaving used to
     restore whatever it was before, so the choice reset every time you went
     in and out of code. */
  $("editor").classList.add("open");
  $("boardTabBtn").style.display="";
  $("designTabBtn").style.display="none";   // creators turn it on below
  $("editor").classList.add("mg");    // reveals RESET/STEP in the bottom action bar
  $("editor").classList.remove("pyl"); // a 🐍 Python lesson turns it back on (pytrack.js)
  $("mgTitle").textContent=proj.em+" "+proj.name;
  /* Two nodes, not one string. Joining the goal to its question made a
     sentence that exists nowhere in the source, so the Hebrew dictionary —
     which matches whole strings — could never hit either half. Built as
     text nodes so a published challenge's own words still cannot inject
     markup. */
  (function(){
    const g=$("mgGoal"); g.textContent="";
    g.appendChild(document.createTextNode(proj.brief||proj.desc||""));   // a lesson's short brief (academy.js)
    if(proj.question){
      const q=document.createElement("span");
      q.className="mg-q";
      q.textContent="❓ "+proj.question;
      g.appendChild(q);
    }
  })();
  // Academy stages carry their own teaching card (what each new block does,
  // and the steps to take). Everything else clears it.
  if(typeof renderLessonCard==="function"){
    $("mgLesson").classList.remove("hid");
    if(typeof lessonBtn==="function")lessonBtn(false);
    renderLessonCard(proj);
  }
  selBlock=null;elseSel=null;selHole=null;
  renderPalette();updateChips();renderProgram();renderPy();updateUndoBtns();
  /* ▶ or ■ is this level's own from here: with the world's robot running, every
     level opened on a red Stop that stopped nothing */
  updateFab();
  mgUpdateCount();
  // a multi-input level shows its FIRST input, and the verdict strip up front, so
  // it's obvious from the start that one program has to handle all of them
  mgState.cases=mgCases(proj);mgState.ci=0;mgState.results=[];mgState.failAt=-1;mgState.costs=[];
  // A single-board level never calls mgApplyCase, so its expected answer was
  // never picked up and an "answer" goal could not be won at all — it always
  // reported "this level is missing its expected answer". Seed it here.
  mgState.caseExpect=proj.expect;
  if(mgState.cases.length>1)mgApplyCase(mgState.cases[0]);
  mgCaseStrip();mgVarsUI();
  $("mgCost").innerHTML="";
  $("mgSpeedBtn").textContent=(player.mgSpeed||1)+"×";
  if(window.hintEnter)hintEnter();   // 💡 the hint ladder, on a level that has a solution (hints.js)
  if(typeof starsLine==="function")starsLine();   // off, until packEnter says which level this is
  setTab("board"); // show the goal & blueprint first, code is one tap away
  if(typeof lvOne==="function")lvOne();   // a level played on a flat board is one screen (academy.js)
}
function mgExit(reopen){
  if(!mgState)return;
  mgStop();
  if(window.tmClear)tmClear();
  if(window.hintExit)hintExit();
  player.projPrograms[mgState.proj.id]=packProg(mgRobot);
  if(typeof pyStash==="function")pyStash(mgState.proj.id,mgRobot);
  mgSaveDraft();          // leaving is the commonest way work was lost
  mgState=null;mgRobot=null;
  if(typeof bugHuntSync==="function")bugHuntSync();
  if(typeof starsLine==="function")starsLine();
  $("boardTabBtn").style.display="none";
  $("designTabBtn").style.display="none";
  $("designTab").style.display="none";
  /* and empty the block list on the way out. Nothing draws it once the
     creator is gone, so a list left standing is the next session's stale
     list — which is the bug this whole arrangement exists to prevent. */
  mgBlocksUI();
  /* the creator borrowed full height; hand the player's own size back —
     with no glide when the level is leaving under a copy of itself
     (edGhost in nav.js): a spring started on a sheet that is closing held
     it on screen, as the world's editor, until the spring ran out */
  const flip=(window.edGhostUp&&edGhostUp())?(f=>f()):(window.ccSizeFlip||(f=>f()));
  flip(()=>$("editor").classList.toggle("max",!!sheetFull));
  $("editor").classList.remove("mg","pyl");
  if(typeof acadOff==="function")acadOff();   // an Academy lesson's one screen (academy.js)
  { const pn=$("mgCanvas")&&$("mgCanvas").parentNode; if(pn)pn.classList.remove("t3side"); }  // the Tower designer's board row
  $("mgCreatorBar").classList.remove("on");
  $("mgPanel").classList.remove("mk");
  $("editor").classList.remove("mk");
  setTab("blocks");
  selBlock=null;elseSel=null;selHole=null;
  renderPalette();updateChips();updateFab();renderProgram();renderPy();updateUndoBtns();
  saveSoon();
  if(reopen!==false){
    $("editor").classList.remove("open");
    /* the page it was opened from, not always the challenge list */
    const to=mgCameFrom||"projects";
    if(to==="hub"&&typeof hubOpen==="function")hubOpen();
    else{
      /* fill the page before showing it, where it has a renderer */
      if(to==="quests"&&typeof renderQuests==="function")renderQuests();
      else if(typeof renderProjects==="function"&&to==="projects")renderProjects();
      ($(to)||$("projects")).classList.add("open");
    }
  }
}
function mgReset(){
  if(!mgState)return;
  // the time machine lets go of the board it was showing — never for a hint's
  // quiet run (hints.js), which is not the board on screen
  if(window.tmReset&&!mgState.sim)tmReset();
  const p=mgState.proj;
  const rs={x:p.start.x,y:p.start.y,dir:p.start.dir};mgSeed(rs,p);
  mgState.robot=rs;
  mgState.steps=0;mgDraw();
  if(!mgState.sim&&typeof acadRun==="function")acadRun();
}
function mgUpdateCount(){
  if(!mgState)return;
  const n=progSize(mgRobot);
  const over=n>mgState.proj.maxBlocks;
  const el=$("mgCount");
  el.textContent="🧩 "+n+"/"+mgState.proj.maxBlocks;
  el.style.color=over?"#ff5d73":"";
  if(typeof lvCountSync==="function")lvCountSync(n,mgState.proj.maxBlocks);   // the desk's own count (academy.js)
  if(window.tmProg)tmProg();     // a recording of the old program is not this program's
  if(typeof bugHuntSync==="function")bugHuntSync();   // 🐞 a bug level's line under the board
  if(window.hintSync)hintSync();     // 💡 what a hint said was about the old program
  updateChips(); // keep the block budget visible on the challenge chip while coding
}
/* ---------------- test cases: one program, many inputs ----------------
   A level may ship several starting boards. The SAME program runs against every
   one of them and only passes if it solves them all — which is the difference
   between an algorithm and a lucky hardcoded path. A level with no `cases` has a
   single implicit case, so it behaves exactly as it always did. */
function mgCases(proj){const c=proj&&proj.cases;return (c&&c.length)?c:[null];} // null = the level's own board
// swap the board over to a case. Never touches the caller's data — mgEnter cloned it.
function mgApplyCase(c){
  const st=mgState,p=st.proj;
  st.caseExpect=(c&&c.expect!=null)?c.expect:p.expect; // the answer this input should produce
  // A single-input level (mgCases returned [null]) has nothing to swap: the board IS
  // the level. Touching it here used to overwrite live edits — in the creator, painting
  // a block then pressing ▶ restored a stale snapshot and the block vanished.
  if(!c){mgReset();return;}
  // Snapshot by VALUE. The creator replaces these arrays rather than mutating them
  // (mgClearTile/mgSetSize/mgEditStage all reassign), so holding references went stale.
  if(!st.caseBase)st.caseBase=JSON.parse(JSON.stringify(
    {initial:p.initial,start:p.start,cells:p.cells,tiles:p.tiles,gw:p.gw,gh:p.gh,goal:p.goal||null}));
  // A level need not define every field (a counting level has no tiles, a
  // reach level has no cells). JSON.stringify(undefined) is undefined, and
  // JSON.parse(undefined) throws — so entering such a level crashed outright.
  const b=st.caseBase, pick=k=>{
    const v=(c&&c[k])?c[k]:b[k];
    return v===undefined?undefined:JSON.parse(JSON.stringify(v));
  };
  p.initial=pick("initial");p.start=pick("start");p.cells=pick("cells");p.tiles=pick("tiles");
  // a case may also resize the board and move the goal — that's how "escape ANY maze"
  // can hand the same program four mazes of different shapes
  p.gw=pick("gw");p.gh=pick("gh");if(b.goal||(c&&c.goal))p.goal=pick("goal");
  mgReset();
}
// a compact label for an input, so a failure can name the case that broke
function mgCaseLabel(c,i){
  const init=(c&&c.initial)||(mgState&&mgState.caseBase&&mgState.caseBase.initial)||[];
  const nums=init.filter(x=>x.length>2&&x[2]!=null).map(x=>x[2]);
  if(nums.length)return nums.join(" ");                       // "3 1 2" — the data itself
  if(caseEmpty(c))return "blank";                              // ➕'d but not drawn yet
  if(init.length)return "🔢"+init.length;                      // unnumbered blocks
  if(c&&(c.cells||[]).length)return "🖌️"+c.cells.length;       // a blueprint of its own
  if(c&&c.start)return "start "+c.start.x+","+c.start.y;       // cases that move the robot
  return "#"+(i+1);
}
// start (or restart) the frame stack for the current case
function mgStartCase(fast){
  const st=mgState;
  st.frames=[{blocks:mgRobot.program,i:0,reps:1}];
  st.steps=0;st.thinks=0;st.slot=0;st.wait=0;st.walk=null;
  st.broke=null;st.saw={air:0,hit:0,went:0,goal:0};   // academy.js acadMiss reads it
  st.gift=null;clearInterval(st.giftT);st.giftT=null;
  mgRobot.vars={};mgRobot.say=null;mgRobot.curUid=null;
  st.running=true;mgRobot.running=true;
  clearInterval(st.timer);st.timer=null;
  // ⏭ Step mode drives mgTick by hand, so no timer at all
  /* 1× is a step a third of a second: slow enough to see the robot walk
     and swing. A later input re-runs quick (fast) — it has been seen. */
  st.hold=0;st.fast=!!fast;st.tickMs=0;
  if(!st.stepping){
    const base=fast?60:340;
    st.tickMs=Math.max(25,Math.round(base/(player.mgSpeed||1)));
    /* a program that remembers things gets a quicker clock inside the step (mgRunTick) */
    st.quick=progThinks(mgRobot)?THINK_STEP:1;
    st.timer=setInterval(mgRunTick,st.tickMs/st.quick);
  }
  if(window.tmBegin)tmBegin(st);   // js/game/timemachine.js: step 0 of this input
  mgCaseStrip();mgVarsUI();
}
/* ---------------- the instruments ----------------
   You cannot design an algorithm you cannot watch. A sort is 60+ steps and all
   of its meaning is in the variables, so: step one action at a time, change the
   speed, see the variables, and see how the cost grows with the input. */
function mgStep(){
  if(!mgState)return;
  const st=mgState;
  giftFlush(st);                         // still going through a ready-made one: that step is over
  if(!st.running){                       // first tap: set the run up, then advance once
    const prog=mgRobot.program;
    if(!progSize(mgRobot)){
      if(st.proj.pyl||typeof acadCant!=="function"||!acadCant("empty"))toast(st.proj.pyl?"🐍 Type your program first!":"🧩 Add some blocks first!");
      return;}
    if(typeof edRun==="function")edRun();
    setTab("board");
    if(typeof lvMini==="function")lvMini(false);   // the board is whole again to watch the run (academy.js)
    if(window.hintRunStart)hintRunStart();
    st.cases=mgCases(st.proj);st.ci=0;st.results=[];st.failMsg=null;st.failAt=-1;st.costs=[];
    st.stepping=true;
    st.runSize=progSize(mgRobot);         // ⭐ stars.js
    mgApplyCase(st.cases[0]);
    mgStartCase(false);
  }else{clearInterval(st.timer);st.timer=null;st.stepping=true;} // pause a live run
  mgTick();
  if(mgState){giftStep(st);mgVarsUI();updateChips();updateFab();}
}
function mgSpeedCycle(){
  const steps=[1,2,4];
  player.mgSpeed=steps[(steps.indexOf(player.mgSpeed||1)+1)%steps.length];
  $("mgSpeedBtn").textContent=player.mgSpeed+"×";
  if(mgState&&mgState.running&&mgState.timer)mgStartCase(mgState.ci>0);
  saveSoon();
}
/* a box on its chip: a long list shows its two ends */
function boxText(v){
  return isList(v)&&v.length>9?"["+v.slice(0,4).map(valText).join(", ")+", … "+v.slice(-3).map(valText).join(", ")+"]":valText(v);
}
// the robot's variables, live, right under the board
function mgVarsUI(){
  const el=$("mgVars");if(!el||(mgState&&(mgState.sim||mgState.gift)))return;
  const v=(mgRobot&&mgRobot.vars)||{},ks=Object.keys(v);
  const rb=mgState&&mgState.robot; // `held` lives on the BOARD state, not on mgRobot
  /* a carried block is worth a chip too, before the program has set a variable.
     Written only when it says something else: this is asked at every step */
  const h=ks.slice(0,8).map(k=>'<span class="vchip">📦 '+esc(k)+" = "+esc(boxText(v[k]))+"</span>").join("")+
    (rb&&rb.held!=null?'<span class="vchip">✊ holding '+rb.held+"</span>":"");
  if(el._h!==h){ el._h=h; el.innerHTML=h; }
}
// how many steps each input cost — the same program, bigger rows
function mgCostUI(){
  const el=$("mgCost");if(!el)return;
  const st=mgState,cs=(st&&st.cases)||[],costs=(st&&st.costs)||[];
  if(!st||cs.length<2||!costs.length){el.innerHTML="";return;}
  const max=Math.max.apply(null,costs.concat([1]));
  const size=c=>((c&&c.initial)||(st.caseBase&&st.caseBase.initial)||[]).length;
  el.innerHTML='<div class="ctitle">⏱ How much work each row took:</div>'+
    cs.map((c,i)=>{
      const n=size(c),st2=costs[i]||0;
      return '<div class="crow"><span class="clbl">'+(n?n+" blocks":"input "+(i+1))+
        '</span><span class="cbar" style="width:'+Math.round(st2/max*58)+'%"></span><span>'+st2+" steps</span></div>";
    }).join("");
}
// the per-case ✓/✗ strip above the board (only when there's more than one case)
function mgCaseStrip(){
  const el=$("mgCases");if(!el)return;
  const st=mgState, cs=(st&&st.cases)||[], say=$("mgSay");
  if(say)say.classList.toggle("over-cases",cs.length>1);      // the bubble over it has no tail then (academy.css)
  if(!st||cs.length<2){el.style.display="none";el.innerHTML="";return;}
  el.style.display="";
  el.innerHTML=cs.map((c,i)=>{
    const r=st.results?st.results[i]:undefined;
    const cls=r===true?"ok":r===false?"bad":(i===st.ci&&st.running)?"now":"";
    const mark=r===true?"✓":r===false?"✗":(i===st.ci&&st.running)?"▶":"○";
    const lab=(c&&c.hidden)?"?":esc(mgCaseLabel(c,i));
    /* after a run an input can be tapped to put ITS run on the time
       machine — never the secret one, which stays unseen */
    const tm=window.tmCase?tmCase(i):"";
    return '<span class="lvchip casechip '+cls+(tm?" "+tm+'" role="button" tabindex="0" data-ci="'+i:"")+'">'+mark+" "+lab+'</span>';
  }).join("");
}
// Undo the board-swapping a creator run does: a run overlays every input onto the
// canvas in turn, so the input the author was actually drawing has to come back
// afterwards — whether the run finished or was stopped half-way.
function mgRestoreDraft(){
  const st=mgState;
  if(!st||!st.draftBoard)return;
  putBoard(st.proj,st.draftBoard);st.draftBoard=null;st.caseBase=null;mgReset();
}
function mgRun(){
  if(!mgState)return;
  // ⏹ half-way through a creator run: put the author's own board back, exactly as
  // finishing the run does, or the aborted input's board stays on the canvas and
  // the next stroke would be recorded into the wrong input.
  if(mgState.running){mgStop();mgRestoreDraft();return;}
  const prog=mgRobot.program;
  /* a 🐍 Python lesson has no blocks to add, and its budget is lines */
  const py=!!mgState.proj.pyl;
  /* the robot says it in its own bubble (academy.js); a toast only where
     there is no bubble, or where the program is typed */
  const cant=(why,a,b)=>!py&&typeof acadCant==="function"&&acadCant(why,a,b);
  if(!prog.length){if(!cant("empty"))toast(py?"🐍 Type your program first!":"🧩 Add some blocks first!");if(typeof nudgeEmptyRun==="function")nudgeEmptyRun();return;}
  const n=progSize(mgRobot);
  if(n>mgState.proj.maxBlocks){if(!cant("many",n,mgState.proj.maxBlocks))toast(py?"🚫 Too long ("+n+"/"+mgState.proj.maxBlocks+") — let a loop do the repeating! 🔁"
    :"🚫 Too many blocks ("+n+"/"+mgState.proj.maxBlocks+") — squeeze more into loops! 🔁");return;}
  if(typeof acadRun==="function")acadRun();   // a lesson's bubble goes back to the lesson's words
  mgState.runSize=n;                    // what this run is worth in ⭐ (stars.js)
  if(typeof edRun==="function")edRun();   // a block picked by hand is let go (editor.js)
  setTab("board"); // watch the robot build
  if(typeof lvMini==="function")lvMini(false);   // the board is whole again to watch the run (academy.js)
  if(window.hintRunStart)hintRunStart();
  mgState.cases=mgCases(mgState.proj);
  mgState.ci=0;mgState.results=[];mgState.failMsg=null;mgState.failAt=-1;mgState.costs=[];
  mgState.stepping=false;               // ▶ takes over from ⏭ Step
  // A creator run overlays each input onto the board in turn, ending on the LAST
  // one. The board the author was drawing — blueprint, terrain, blocks and start —
  // has to come back, or they'd carry on editing while looking at another input.
  mgState.draftBoard=(mgState.creator&&(mgState.proj.cases||[]).length)
    ? boardOf(mgState.proj) : null;
  $("mgCost").innerHTML="";
  mgApplyCase(mgState.cases[0]);
  mgStartCase(false);
  sfx("run");updateChips();updateFab();
}
function mgStop(){
  if(!mgState)return;
  if(mgState.sim){mgState.running=false;return;}   // a hint's quiet run (hints.js)
  clearInterval(mgState.timer);mgState.timer=null;
  clearInterval(mgState.giftT);mgState.giftT=null;mgState.gift=null;
  mgState.running=false;
  if(mgRobot){mgRobot.running=false;mgRobot.curUid=null;}
  if(window.tmStop)tmStop();
  updateChips();updateFab();
}
/* ▶ Run's timer. A swing — a block set down, a tree felled — holds the
   board for a tick more than a step does (mgLookAct says how long), so it
   can be seen. Only the timer waits: ⏭ Step, and anything that calls
   mgTick itself, gets one action per call exactly as before.
   A step in the robot's head (THINK, memory.js) takes a quarter of a step on
   the board: between two beats the run goes on for as long as it is only
   remembering, and waits for the next beat with anything that moves. A program
   that sorts spent most of its time on "x = x + 1", at the pace of a walk. */
function mgRunTick(){
  const st=mgState;
  if(st&&st.running){
    if(st.quick>1&&!st.gift&&st.slot++%st.quick){
      if(!(st.hold>0)&&!(st.wait>0)&&!st.broke)mgTick(true);
      return;
    }
    if(st.hold>0){st.hold--;return;}
  }
  mgTick();
  if(st&&st.gift)giftHurry(st);         // a long ready-made function picks up speed (gifts.js)
}
/* does it remember anything at all? */
function progThinks(r){
  const any=l=>(l||[]).some(b=>THINK[b.t]||any(b.body)||any(b.els));
  return any(r.program)||ROUTINE_IDS.some(id=>!isGift(r,id)&&any(routineOf(r,id).body));
}
/* how many of those a run may take: no program of a level's size needs a
   tenth of it, so it is one that never ends */
const THINK_CAP=3000;
/* One action has run. On the board it is a step on the time machine's
   track; in a hint's quiet run (hints.js, `st.sim`) it is a line in that
   run's own trace instead, and nothing on screen hears of it. */
function mgRec(st,b,was){
  if(st.sim){if(st.onRec)st.onRec(st,b,was);return;}
  if(window.tmRec)tmRec(st,b,was);
}
/* `only`: take the next step if it is one in the robot's head, and otherwise
   leave it for the beat it belongs to (the program has nowhere else to go in
   between, so it stands ready at that block) */
function mgTick(only){
  const st=mgState;
  if(!st||!st.running)return;
  // the time machine may be showing an earlier step: the run carries on from
  // where it really is, never from the step being looked at
  if(window.tmLive&&!st.sim)tmLive();
  /* inside a ready-made function: one step of the player's, however many it
     takes. One that is lost (sent to a place there is none of) ends the run */
  if(st.gift){ if(++st.gift.n>GIFT_CAP){giftOut(st);mgFinish();return;} }
  // Runaway guard. It has to scale with the level's own block budget: a
  // straight-line program executes every block at least once, so a 999-block level
  // could never finish under a flat 500. ×20 leaves generous room for loops, and
  // every level built before budgets grew past 25 keeps exactly the old cap.
  else if(!only)st.steps++;
  if(st.steps-st.thinks>Math.max(500,(st.proj.maxBlocks|0)*20)||st.thinks>THINK_CAP){
    if(st.sim){st.running=false;st.end="long";return;}   // judged by the hint, not told
    mgStop();
    // A ♾️ program is SUPPOSED to run out of steps — it wins early when the goal
    // is met, so reaching the cap just means it isn't there yet. Judge it properly
    // instead of scolding, so the player gets the specific "what's missing" nudge.
    if(st.frames&&st.frames.some(f=>f.reps===Infinity)){mgFinish();return;}
    // A runaway on one input means THAT input failed — not that the whole run is
    // void. Go through mgFinish so the remaining cases still get their turn.
    if(st.cases&&st.cases.length>1){mgFinish();return;}
    if(!(typeof acadCant==="function"&&acadCant("long")))toast("♾️ Your program ran too long — something is looping forever!");return;
  }
  if(st.broke){mgFinish();return;}      // the 🌼 it cut on the last action: nothing after that counts
  if(st.wait>0){st.wait--;mgRec(st,null,null);mgDraw();return;} // ⏱️ Wait holds the robot still for n ticks
  let guard=0;
  while(guard++<60){
    const fr=st.frames[st.frames.length-1];
    if(!fr){if(!only)mgFinish();return;}
    if(fr.i>=fr.blocks.length){
      // a 🔄 While frame re-checks its condition here and falls out when it's false
      if(fr.wc!==undefined&&!mgCond(st,fr.wc)){st.frames.pop();const pw=st.frames[st.frames.length-1];if(pw)pw.i++;continue;}
      if(fr.each&&eachNext(mgRobot,fr))continue;
      if(fr.reps===Infinity){fr.i=0;continue;}
      if(fr.reps>1){
        fr.reps--;fr.i=0;
        if(fr.cv!==undefined){fr.cur++;mgRobot.vars[fr.cv]=fr.cur;}
        continue;
      }
      st.frames.pop();
      // falling off the end of a function returns 0 and restores the caller's scope
      if(fr.fn)fnExit(mgRobot,fr,[]);
      const p=st.frames[st.frames.length-1];
      if(p&&fr.gift)return mgGiftDone(st,p);
      if(p)p.i++;
      continue;                            // the last one gone: the run ends on its beat, above
    }
    const b=fr.blocks[fr.i];
    if(st.gift&&giftThink(b)){fr.i++;continue;}
    if(b.t==="repeat"){
      const times=repTimes(mgRobot,b);
      if(!b.body.length||times<1){fr.i++;continue;}
      st.frames.push({blocks:b.body,i:0,reps:times,lp:1});continue;
    }
    if(b.t==="call"){
      const f=routineOf(mgRobot,b.fn);
      if(!f.body.length){fr.i++;continue;}
      if(st.frames.length>DEEP_MAX){ // recursion without a base case — say so, don't hang
        if(st.sim){st.running=false;st.end="deep";return;}
        mgStop();toast("🔁 Function "+fnName(mgRobot,b.fn)+" called itself too many times — it never stops!");return;
      }
      const gift=!!f.gift&&!st.gift;
      if(gift){ if(only)return; giftIn(st,b); }   // the call of one is a step of its own
      const saved=fnEnter(mgRobot,f,b);
      giftLit(st,b);
      st.frames.push({blocks:f.body,i:0,reps:1,fn:1,outs:callOuts(b),saved,gift});continue;
    }
    if(b.t==="ret"){
      // hand a value back: unwind to and including the nearest function frame
      const vals=retVals(b).map(v=>resolveVal(mgRobot,v));
      let done=false, gift=false;
      while(st.frames.length){
        const f2=st.frames.pop();
        if(f2.fn){fnExit(mgRobot,f2,vals);done=true;gift=f2.gift;break;}
      }
      const pr=st.frames[st.frames.length-1];
      if(pr&&gift)return mgGiftDone(st,pr);
      if(pr&&done)pr.i++; else st.frames.length=0;
      continue;
    }
    if(b.t==="whileLoop"){
      // re-tests its condition every pass: an endless frame tagged with the cond,
      // popped by the frame-exhausted branch above the moment it goes false
      if(!b.body.length||!mgCond(st,b.cond)){fr.i++;continue;}
      giftLit(st,b);
      st.frames.push({blocks:b.body,i:0,reps:Infinity,lp:1,wc:b.cond});continue;
    }
    if(b.t==="forever"){
      // same shape as the world interpreter: an endless frame. The program never
      // drains its stack, so the goal is checked after every action instead.
      if(!b.body.length){fr.i++;continue;}
      giftLit(st,b);
      st.frames.push({blocks:b.body,i:0,reps:Infinity,lp:1});continue;
    }
    if(b.t==="countLoop"){
      const to=countTo(mgRobot,b);
      if(!b.body.length||to<1){fr.i++;continue;}
      mgRobot.vars[b.name]=1;
      st.frames.push({blocks:b.body,i:0,reps:to,lp:1,cv:b.name,cur:1});continue;
    }
    if(b.t==="eachLoop"){
      const f=eachStart(mgRobot,b);
      if(!f){fr.i++;continue;}
      giftLit(st,b);st.frames.push(f);continue;
    }
    if(b.t==="brk"){loopBreak(st.frames);continue;}
    if(b.t==="if"){
      const br=mgCond(st,b.cond)?b.body:(b.els||[]);
      if(br.length){giftLit(st,b);st.frames.push({blocks:br,i:0,reps:1});}
      else fr.i++;
      continue;
    }
    if(THINK[b.t]){st.thinks++;if(only)st.steps++;}
    else if(only)return;
    giftLit(st,b);
    const rb=st.robot;
    // what the board was, so the look can tell a step from a bump
    let snd=null;                          // what this action sounds like (mgSound)
    const was={x:rb.x,y:rb.y,z:rb.z||0,held:rb.held,items:rb.items?rb.items.size:0,trees:rb.trees?rb.trees.size:0};
    // 3D levels handle their own actions before anything falls through
    // to the flat-board rules. Answers false off 3D levels, and no-ops when the
    // file isn't loaded.
    if(window.T3Act&&T3Act(st,b)){}
    // the Cyber Lab's keypad, same idea: answers false anywhere else
    else if(window.CCAct&&CCAct(st,b)){}
    else if(b.t==="move")mgMoveAhead(st,rb);
    // 🚶 Walk To takes one tile a tick, so the same block stays current
    // until it arrives
    else if(b.t==="goNear"&&mgWalkTick(st,b,fr)){mgWent(st,rb,was);mgRec(st,b,was);mgLookAct(st,b.t,was);mgSound(st,b,null);mgDraw();mgVarsUI();return;}
    else if(b.t==="turnL")rb.dir=(rb.dir+3)%4;
    else if(b.t==="turnR")rb.dir=(rb.dir+1)%4;
    else if(b.t==="build"){const kk=rb.x+"_"+rb.y;if(!rb.bricks.has(kk)){rb.bricks.add(kk);rb.brickNo[kk]=rb.nextNo++;snd="brick";}else snd="miss";}
    else if(b.t==="pickUp"){const kk=rb.x+"_"+rb.y;
      if(rb.held==null&&rb.bricks.has(kk)){rb.held=rb.brickNo[kk]!=null?rb.brickNo[kk]:rb.nextNo++;rb.bricks.delete(kk);delete rb.brickNo[kk];snd="lift";}
      else snd="miss";}
    else if(b.t==="drop"){const kk=rb.x+"_"+rb.y, ka=(rb.x+DX[rb.dir])+"_"+(rb.y+DY[rb.dir]);
      // a pit straight ahead takes priority: dropping into the gap bridges it,
      // which is the only way across (the robot can't stand on an open pit).
      if(rb.held!=null&&window.CC_TILES&&CC_TILES.openPit(rb,ka)){
        rb.bricks.add(ka);rb.brickNo[ka]=rb.held;rb.held=null;snd="fill";}
      else if(rb.held!=null&&!rb.bricks.has(kk)){rb.bricks.add(kk);rb.brickNo[kk]=rb.held;rb.held=null;snd="brick";}
      else snd="miss";}
    else if(b.t==="chop"){ // fell a tree on the tile the robot stands on, else the one it faces
      const kk=rb.x+"_"+rb.y, ka=(rb.x+DX[rb.dir])+"_"+(rb.y+DY[rb.dir]);
      const hit=rb.trees&&(rb.trees.has(kk)?kk:rb.trees.has(ka)?ka:null);
      if(hit){rb.trees.delete(hit);snd="chop";}
      else{ snd="miss";
        if(rb.flowers&&rb.flowers.has(ka)){rb.flowers.delete(ka);rb.cut.add(ka);st.broke=b.uid;} }
      mgSaw(st,hit?"hit":"air");}
    else if(b.t==="collect"){ // gather a gem on the current tile, else the one ahead
      const kk=rb.x+"_"+rb.y, ka=(rb.x+DX[rb.dir])+"_"+(rb.y+DY[rb.dir]);
      const hit=rb.items&&(rb.items.has(kk)?kk:rb.items.has(ka)?ka:null);
      if(hit){rb.items.delete(hit);snd="get";}else snd="miss";
      mgSaw(st,hit?"hit":"air");}
    else if(b.t==="read")mgRobot.vars[b.name]=mgReadSrc(st,b.src,b.opt);
    else if(memAct(mgRobot,b)){}            // boxes, sums and lists (memory.js)
    else if(b.t==="say")mgRobot.say={txt:valText(resolveVal(mgRobot,b.val)).slice(0,SAY_MAX),until:1e18};
    else if(b.t==="wait")st.wait=Math.max(0,(b.n|0)-1); // this tick counts as the first
    // any remaining world-only action is a harmless no-op on the challenge grid
    mgWent(st,rb,was);
    fr.i++;
    // one action, one step on the time machine's track — taken before the
    // goal is judged, so the step that wins a level is on it too
    if(!st.gift)mgRec(st,b,was);
    if(!only){mgLookAct(st,b.t,was);mgSound(st,b,snd);}
    mgDraw();mgVarsUI();
    // A ♾️ Forever program never runs out of blocks, so the goal can't be checked
    // when the stack empties — check it after every action instead. This is also
    // what makes "loop until it's done" puzzles work.
    // via mgFinish, not mgSuccess — the run may still have other inputs to try
    if(!st.gift&&st.frames.some(f=>f.reps===Infinity)&&mgGoalMet(st)){mgFinish();return;}
    return;
  }
}
/* a ready-made function has handed back: a tick of its own, on the way to the
   next block of the main (gifts.js) */
function mgGiftDone(st,fr){
  fr.i++; giftOut(st);
  if(st.frames.some(f=>f.reps===Infinity)&&mgGoalMet(st))mgFinish();
}
/* what this run did, counted: how often a 🪓 or ✋ found something or only air,
   how many cells it walked, whether it was ever on the 🚩. The rules never read
   it; the robot does, to say what went wrong (academy.js acadMiss). */
function mgSaw(st,k){ if(st.saw)st.saw[k]++; }
function mgWent(st,rb,was){
  if(rb.x===was.x&&rb.y===was.y)return;
  mgSaw(st,"went");
  const g=st.proj.goal; if(g&&rb.x===g[0]&&rb.y===g[1])mgSaw(st,"goal");
}
// Sensors a challenge robot can actually answer. The world robot keeps its own
// CONDS list (blocks.js) — mixing them would put dead sensors in both palettes.
const CHALLENGE_CONDS=["blocked","wallAhead","pitAhead","doorAhead","keyAhead","gateAhead","onPlate","brickHere","onTarget","holding","treeAhead"];
// Only the sensors THIS level can answer, so the picker stays short and a player
// never meets a condition that can never be true. Reads proj (stable), not the
// mutating robot state, so the list doesn't change mid-run. A brick, a target and
// a full hand are asked about only where there can be one (v281): lesson 6 has
// trees and flowers, and offered three questions about bricks beside its own.
function mgCondList(){
  if(!mgState)return CONDS;
  const p=mgState.proj, has=c=>(p.tiles||[]).some(t=>t[2]===c);
  const may=t=>(p.allowed||CHALLENGE_BLOCKS).indexOf(t)>=0;
  const any=k=>[p].concat(p.cases||[]).some(o=>(o[k]||[]).length>0);   // on the board, or on one of its inputs
  const L=["blocked"];
  if(any("initial")||may("build")||may("drop"))L.push("brickHere");
  if(any("cells"))L.push("onTarget");
  if(may("pickUp"))L.push("holding");
  if(has("wall"))L.push("wallAhead");
  if(has("pit"))L.push("pitAhead");
  if(has("door"))L.push("doorAhead");
  if(has("key"))L.push("keyAhead");
  if(has("gate"))L.push("gateAhead");
  if(has("plate"))L.push("onPlate");
  if((p.trees||[]).length)L.push("treeAhead");
  return (p.sees||[]).concat(L);      // a question the level is about comes first
}
// 📖 Read — the only path from the board INTO a variable. This is what makes the
// grid a data structure a program can inspect (and so what makes sorting,
// searching and counting expressible at all). Missing values read as 0.
function mgReadSrc(st,src,opt){
  if(src==="len"){const L=listIn(mgRobot,opt);return L?L.length:0;}
  const rb=st.robot, kh=rb.x+"_"+rb.y, ka=(rb.x+DX[rb.dir])+"_"+(rb.y+DY[rb.dir]);
  if(src==="held")return rb.held!=null?rb.held:0;
  if(src==="x")return rb.x;
  if(src==="y")return rb.y;
  const k=src==="ahead"?ka:kh;
  return rb.brickNo[k]!=null?rb.brickNo[k]:0;
}
function mgCond(st,c){
  if(c&&typeof c==="object"){
    if(c.and)return c.and.every(x=>mgCond(st,x));
    if(c.or)return c.or.some(x=>mgCond(st,x));
    return condCmp(mgRobot,c);
  }
  if(condNeg(c))return !mgCond(st,condBase(c));
  const rb=st.robot, ax=rb.x+DX[rb.dir], ay=rb.y+DY[rb.dir];
  const ka=ax+"_"+ay, kh=rb.x+"_"+rb.y, T=window.CC_TILES;
  switch(c){
    case "blocked":   return !mgWalkable(st,ax,ay);
    case "wallAhead": {const t=T&&T.at(rb,ka);return !!(t&&t.t==="wall");}
    case "pitAhead":  return !!(T&&T.openPit(rb,ka));
    // "a door I can't open yet" — so `if doorAhead → go find the key` is a
    // complete program shape, and the sensor goes quiet once the key is held
    case "doorAhead": {const t=T&&T.at(rb,ka);return !!(t&&t.t==="door"&&!rb.keys.has(t.a));}
    case "keyAhead":  {const t=T&&T.at(rb,ka);return !!(t&&t.t==="key");}
    case "gateAhead": {const t=T&&T.at(rb,ka);return !!(t&&t.t==="gate"&&!T.platesPressed(rb,t.a));}
    case "onPlate":   {const t=T&&T.at(rb,kh);return !!(t&&t.t==="plate");}
    case "treeAhead": return !!(rb.trees&&rb.trees.has(ka));
    case "brickHere": return rb.bricks.has(kh);
    /* two numbers side by side, the first the bigger. Off the end of the row there is no next one */
    case "bigger":    return rb.brickNo[kh]!=null&&rb.brickNo[ka]!=null&&rb.brickNo[kh]>rb.brickNo[ka];
    case "onTarget":  return (st.proj.cells||[]).some(c2=>c2[0]===rb.x&&c2[1]===rb.y);
    case "holding":   return rb.held!=null;
    case "bagEmpty":  return rb.held==null;  // "empty hands" is the challenge-grid reading
    case "bagFull":   return rb.held!=null;
  }
  return false; // world-only sensors don't apply on the challenge grid
}
// A block that was dropped into a pit has been spent as bridge material, and one
// left on a pressure plate is doing a job — neither is a "brick outside the plan".
function mgStray(st,bp){
  const T=window.CC_TILES, rs=st.robot;
  const doingAJob=k2=>{
    if(!T)return false;
    if(T.isFilledPit(rs,k2))return true;
    const t=T.at(rs,k2);
    return !!(t&&t.t==="plate");
  };
  return [...rs.bricks].some(k2=>!bp.has(k2)&&!doingAJob(k2));
}
// The single source of truth for "is this level solved?", returning both the
// verdict and the nudge to show when it isn't. mgGoalMet() is the pure predicate
// (used by ♾️ Forever programs, which never run out of blocks to check at the end).
function mgCheck(st){
  // A board with nothing to achieve is never "won" — otherwise a ♾️ Forever
  // program would instantly succeed on a blank creator canvas.
  if(!st.proj.goalType&&!(st.proj.cells||[]).length&&!(st.proj.initial||[]).length)
    return {ok:false,msg:"🖌️ Nothing to build yet — paint some target tiles first!"};
  // "answer" goals: the level asks a QUESTION and the robot must 💬 Say the right
  // value. The goal is a computed result rather than an arrangement of blocks, which
  // is what makes sum / count / max / search levels possible at all.
  if(st.proj.goalType==="answer"){
    const want=st.caseExpect,said=mgRobot&&mgRobot.say?String(mgRobot.say.txt):null;
    if(want==null)return {ok:false,msg:"⚠️ This level is missing its expected answer."};
    return {ok:said!==null&&said===String(want),
      msg:said===null?"💬 Say your answer at the end — the robot has to tell us!"
        :"❌ You answered "+said+", but that's not right for this row. Check your algorithm!"};
  }
  // Academy goals: reach the flag / chop every tree / collect every gem
  if(st.proj.goalType){
    const rb=st.robot,gt=st.proj.goalType;
    let ok=false;
    if(gt==="reach")ok=!!(st.proj.goal&&rb.x===st.proj.goal[0]&&rb.y===st.proj.goal[1]);
    else if(gt==="chop")ok=!!(rb.trees&&rb.trees.size===0)&&!(rb.cut&&rb.cut.size);
    else if(gt==="collect")ok=!!(rb.items&&rb.items.size===0);
    return {ok,msg:gt==="reach"?"🚩 Not on the flag yet — guide the robot onto it, then run again!":
      gt==="chop"?(rb.cut&&rb.cut.size?"🌼 That was a flower — only chop the trees!":"🌳 Trees still standing — make sure the robot chops every one!"):
      "💎 Gems left behind — collect them all!"};
  }
  // Paint mode with per-cell target numbers: numbered cells must hold that exact
  // number, plain target cells just need a brick, and nothing may land off-plan.
  const numCells=(st.proj.cells||[]).filter(c=>c.length>2&&c[2]!=null);
  if(numCells.length){
    const bp2=new Set(st.proj.cells.map(c=>c[0]+"_"+c[1]));
    const stray=mgStray(st,bp2);
    const numOk=numCells.every(c=>st.robot.brickNo[c[0]+"_"+c[1]]===c[2]);
    const filled=st.proj.cells.every(c=>st.robot.bricks.has(c[0]+"_"+c[1]));
    return {ok:!stray&&numOk&&filled,
      msg:stray?"🚧 A brick landed outside the plan — check your path!":
        !numOk?'🔢 Match every "→n" target — each numbered tile needs that exact block!':
        "🧱 Almost! Fill every target tile, then run again!"};
  }
  // sorting-style goal: each target cell must hold its required number
  const goal=mgSortGoalOrder(st.proj);
  if(goal){
    return {ok:goal.every(g=>st.robot.brickNo[g[0]+"_"+g[1]]===g[2]),
      msg:"🔢 Not sorted yet — get every numbered block onto its target cell in order!"};
  }
  const bp=new Set(st.proj.cells.map(c=>c[0]+"_"+c[1]));
  const stray=mgStray(st,bp);
  const missing=[...bp].filter(k2=>!st.robot.bricks.has(k2)).length;
  return {ok:!stray&&missing===0,
    msg:stray?"🚧 A brick landed outside the plan — check your path!":
      "🧱 Almost! "+missing+" tiles still missing — tweak your loops and run again!"};
}
function mgGoalMet(st){return mgCheck(st||mgState).ok;}
// End of a case: record the verdict, then either move on to the next input or
// deliver the overall result. This is no longer terminal — with several cases the
// program is re-run on each one before anything is celebrated.
function mgFinish(){
  const st=mgState;
  if(st&&st.sim){st.running=false;st.end=st.end||"end";return;}   // hints.js judges it
  mgStop();
  // tolerate being called without mgRun having set the case state up (the smoke
  // suite drives mgTick/mgFinish by hand in a dozen places)
  if(!st.cases){st.cases=mgCases(st.proj);st.ci=0;st.results=[];st.costs=[];st.failAt=-1;}
  const r=mgCheck(st);
  if(window.tmEnd)tmEnd(st,r.ok);
  st.results[st.ci]=r.ok;
  st.costs[st.ci]=st.steps;
  if(!r.ok&&st.failAt<0){st.failAt=st.ci;st.failMsg=r.msg;}
  mgCaseStrip();
  if(st.ci+1<st.cases.length){        // more inputs to try — same program, next board
    st.ci++;
    mgApplyCase(st.cases[st.ci]);
    mgStartCase(true);
    return;
  }
  mgCostUI(); // every input has run — show what each one cost
  mgRestoreDraft(); // give the author their working board back (see mgRun)
  const total=st.cases.length, passed=st.results.filter(Boolean).length;
  /* before the robot reacts: the time machine may put the input that FAILED
     back on the board, and the shrug belongs to the robot standing there */
  if(window.tmDone)tmDone(st);
  mgLookEnd(passed===total);
  if(passed===total){mgSuccess();return;}
  const c=st.cases[st.failAt], on=(c&&c.hidden)?"the secret test":mgCaseLabel(c,st.failAt);
  const tried=total>1?"🧪 Passed "+passed+"/"+total+" — failed on "+on+".":"";
  /* the robot says it, all of it, in its bubble (academy.js). With several
     inputs two toasts used to lie over that bubble as well, one of them its own
     sentence again (v286); the designer has no bubble, and keeps them */
  if(!(typeof acadMiss==="function"&&acadMiss(st,tried))){
    if(tried)bigToast(tried+" One program has to solve them all!");
    toast(st.failMsg);
  }
  sfx("lose");
  if(typeof ccFeel==="function")ccFeel("error");
  if(window.hintFailed)hintFailed();   // 💡 after a second miss, the hint says it is there
}
/* A win is a moment, then a choice (.claude/skills/game-app-design §4).
   It used to be a toast and a jump: an Academy lesson or a chapter level
   loaded the next one 0.7s later, and a build project closed under its own
   card, so the player never saw the robot finish. Now the board stays as
   the robot left it for a beat, the card comes up, and what happens next
   is the button the player presses. `onClose(why)` gets "cta", "alt" or
   "away"; nothing happens behind the card on its own. */
/* "Next 🧭 Turn & walk", one piece: in Hebrew it has to be told which way it reads */
const mgNextLine=name=>'<span class="cc-next"><span>Next</span> <b>'+esc(name)+'</b></span>';
function mgWinCard(icon,kick,title,desc,cta,opts){
  const st=mgState; if(!st)return;
  st.winning=true;               // a second Run while the card is coming must not pay twice
  const o=Object.assign({delay:650,guard:()=>mgState===st},opts||{});
  const then=o.onClose;
  o.onClose=why=>{ if(mgState===st)st.winning=false; if(then)then(why); };
  if(window.CC_EXTRAS)CC_EXTRAS.celebrate(icon,kick,title,desc,cta,o);
  else{ bigToast(icon+" "+title); o.onClose("cta"); }
}
// leave a level the card was about — unless the player already has
const mgLeaveAfter=st=>()=>{ if(mgState===st)mgExit(true); };
function mgSuccess(){
  const proj=mgState.proj;
  if(mgState.winning)return;     // its card is already on the way
  /* Every solved challenge comes through this door — Academy, packs, the
     creator proving a level, community boards — so the hand hears it once,
     on the same frame as the sound and the confetti. */
  if(typeof ccFeel==="function")ccFeel("success");
  /* 📜 today's tasks (today.js): a level solved, without a hint, by another
     player. Not an Academy lesson, not the creator proving its own board,
     not your own saved level. */
  /* 🗺️ a stop for today (today.js): a level solved for the first time.
     Not a lesson, not the creator proving its own board, not your own
     saved level. A chapter level counts through its stars instead
     (stars.js), so a better program on an old level is a stop too. */
  if(!proj.tut&&!mgState.creator&&!proj.mine&&typeof todayStop==="function"){
    const pc=mgState.packCtx, chap=pc&&!pc.community&&typeof puzzlePack==="function"&&puzzlePack(pc.packId);
    if(!chap){
      const key=pc?"pack_"+pc.packId+"_"+pc.i:proj.id;
      const P=player.projects||{}, done=proj.pyl?!!(player.pyTrack&&player.pyTrack[proj.id]):
        pc?!!P["pack_"+pc.packId]:!!P[proj.id];
      if(!done)todayStop(key);
    }
  }
  if(proj.tut){academySolved(proj);return;} // Academy stage: record + advance to the next lesson
  if(proj.pyl&&typeof pyTrackSolved==="function"){pyTrackSolved(proj);return;} // 🐍 Python lesson
  if(proj.day&&typeof daySolved==="function"){daySolved(proj);return;} // 🧩 the Daily Puzzle (daily.js)
  if(mgState.packCtx){packStageSolved();return;} // multi-level pack: advance to the next level
  if(mgState.creator){
    // creator proved their level is solvable — this UNLOCKS Save / Add level /
    // Publish. We never auto-publish; the player chooses what to do next.
    mgState.solved=true;
    sfx("win");confetti();
    const banked=(mgState.stages&&mgState.stages.length)||0;
    bigToast("✅ Solvable! Now 💾 Save"+(mgState.editIndex!=null?" or ➕ Update level":" or ➕ Add level")+(sbReady()&&banked===0?" or 🌍 Publish":"")+".");
    mgCreatorUI(); // refresh button states (Save / Add / Publish now available)
    return;
  }
  /* a level from a friend's link (share.js): anybody can make a link, so
     it pays nothing — the moment is the reward. Its name came from the
     link, so it is escaped on its way into the card's markup. */
  if(proj.friend){
    player.projects[proj.id]=1;
    confetti();saveNow();
    mgWinCard(proj.em,"SOLVED!",esc(proj.name),"You solved a level a friend made! 🎉","Nice! 🎉",{onClose:mgLeaveAfter(mgState)});
    return;
  }
  if(proj.mine){ // solving your own saved challenge — celebrate, no farmable reward
    confetti();
    mgWinCard(proj.em,"SOLVED!",proj.name,"You solved your own challenge! 🎉","Nice! 🎉",{onClose:mgLeaveAfter(mgState)});
    return;
  }
  if(proj.community){
    const first=!player.projects[proj.id];
    player.projects[proj.id]=1;
    if(first){coins+=proj.coins;addXP(proj.xp);}
    confetti();coinFlash();updateHud();saveNow();
    sbRest("rpc/add_solve",{method:"POST",body:JSON.stringify({cid:proj.community})}).catch(()=>{});
    mgWinCard("🌍","CHALLENGE SOLVED!",proj.name,(first?"+"+proj.coins+" 🪙 +"+proj.xp+" ⭐ — ":"")+"You beat a challenge made by another player!","Sweet! 🎉",{onClose:mgLeaveAfter(mgState)});
    return;
  }
  const first=!player.projects[proj.id];
  player.projects[proj.id]=1;
  player.projPrograms[proj.id]=packProg(mgRobot);
  /* A build happens once. Solving it again used to pay the reward again AND
     put another copy of the building beside home — every replay of the Big
     House added a house — which is a coin farm and one more way the world
     filled up. A replay is practice now: the card says so, nothing is paid,
     nothing is placed. (worldTidy heals a world that already has copies.) */
  if(!first){
    confetti();saveNow();
    mgWinCard(proj.em,"SOLVED AGAIN!",proj.name,"It already stands next to your home base — this run was practice.","Nice! 🎉",{onClose:mgLeaveAfter(mgState)});
    return;
  }
  // a level opened outside its pack has no reward of its own — never let that
  // turn the player's coin total into NaN
  coins+=(proj.coins|0);addXP(proj.xp|0);qProg("proj");
  // the finished build appears in the real world near home
  let placed=false;
  for(let rad=2;rad<=7&&!placed;rad++)for(let dy=-rad;dy<=rad&&!placed;dy++)for(let dx=-rad;dx<=rad&&!placed;dx++){
    if(Math.max(Math.abs(dx),Math.abs(dy))!==rad)continue;
    const x=homePos.x+dx,y=homePos.y+dy;
    if(inB(x,y)&&canWalk(x,y)&&!objects.has(key(x,y))){objects.set(key(x,y),{type:"proj",em:proj.em});placed=true;}
  }
  confetti();coinFlash();updateHud();saveNow();
  mgWinCard(proj.em,"PROJECT COMPLETE!",proj.name+" built!","+"+proj.coins+" 🪙 +"+proj.xp+" ⭐ — it now stands proudly next to your home base!","Amazing! 🎉",{onClose:mgLeaveAfter(mgState)});
}
// deterministic per-cell hash (independent of the world seed) for grass texture
function mgHash(x,y){let h=(x*374761393+y*668265263)^0x9e3779b9;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
/* Size the board canvas only when its size really changed. Assigning
   width/height reallocates the backing store and clears it, and the board
   is drawn every frame: that was ~120 attribute writes a second, each one
   waking every MutationObserver on the page. Otherwise it is cleared and
   its state reset in place. Returns the context, scaled to CSS pixels. */
function mgCanvasSize(cv,W,H,dpr){
  const w=Math.round(W*dpr), h=Math.round(H*dpr), g=cv.getContext("2d");
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  else if(g.reset)g.reset();
  else{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.globalAlpha=1;g.globalCompositeOperation="source-over";
    g.shadowBlur=0;g.shadowColor="rgba(0,0,0,0)";g.setLineDash([]);g.lineWidth=1;g.textAlign="start";g.textBaseline="alphabetic";}
  /* the height is the drawing's PLUS the border: border-box took the 2px out
     of the drawing, which came out squeezed (read once — .slab changes only
     the border's colour) */
  if(cv._edgeH==null){const c=getComputedStyle(cv);
    cv._edgeH=c.boxSizing==="border-box"?(parseFloat(c.borderTopWidth)||0)+(parseFloat(c.borderBottomWidth)||0):0;}
  const sh=(H+cv._edgeH)+"px"; if(cv.style.height!==sh)cv.style.height=sh;
  g.setTransform(dpr,0,0,dpr,0,0);
  return g;
}
/* ---------------- the board robot, alive ----------------
   The rules move the robot a whole cell at a time, and that is all a
   program or the checker ever sees. What the player sees is this: a robot
   that walks from cell to cell across the tick, turns on the spot, swings
   its hammer, lifts the block, bumps into the wall and jumps when the
   level is solved — the world robot's own rig and clips (robot-rig.js).
   It lives beside the board, never in it, so nothing here can change what
   a program does or how a level is judged. The Tower draws it too
   (mgLookPos). */
const MG_CLIP={turnL:"turn",turnR:"turn",build:"build",pickUp:"lift",drop:"drop",chop:"chop",collect:"collect",dig:"mine"};
const MG_HOLD={build:1,pickUp:1,drop:1,chop:1,collect:1,dig:1,say:1};
const MG_STEPS={move:1,goNear:1,climb:1,descend:1,jump:1};
let mgLk=null;
function mgClock(){return typeof now!=="undefined"?now:Date.now();}
function mgCalm(){try{return matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(_){return false;}}
// the look for the board as it stands — a reset or a new level starts a new one
function mgLook(){
  const st=mgState, rb=st&&st.robot;
  if(!rb||!window.CC_RIG)return null;
  if(!mgLk||mgLk.rb!==rb){
    const B=(mgLk&&mgLk.st===st)?mgLk.B:new CC_RIG.Bot(ROBOT_COLORS[0],rb.dir);
    B.face(rb.dir,true);
    const z=rb.z||0;
    mgLk={st,rb,B,x:rb.x,y:rb.y,z,fx:rb.x,fy:rb.y,fz:z,tx:rb.x,ty:rb.y,tz:z,m0:-1e9,md:1,arc:0,
      anim:null,gp:0,wb:0,runk:0,mt:-1e9,lt:null,px:rb.x,py:rb.y,waitTo:0,sayAt:-1e9,P:null,ap:0,nx:0,ny:0,starT:null};
  }
  return mgLk;
}
/* An action just ran: walk to where it went, or play its clip. Returns
   nothing; sets how many ticks a ▶ run holds for it (mgRunTick). */
function mgLookAct(st,t,was){
  if(st.sim)return;
  const L=mgLook();if(!L)return;
  const rb=L.rb, T=mgClock(), ms=st.tickMs||340, quick=st.stepping||st.fast||!!st.gift;
  const z=rb.z||0, d=Math.abs(rb.x-was.x)+Math.abs(rb.y-was.y);
  if(d>0){
    // a step, a climb, a jump two cells along the facing: walked. A portal is not.
    const along=d<=2&&(rb.x-was.x)*DX[rb.dir]+(rb.y-was.y)*DY[rb.dir]===d;
    if(along){L.fx=L.x;L.fy=L.y;L.fz=L.z;L.m0=T;L.md=ms*.96*(d>1?1.3:1);L.arc=d>1?.9:z!==was.z?.35:0;}
    else{L.fx=L.x=rb.x;L.fy=L.y=rb.y;L.fz=L.z=z;L.m0=-1e9;}
  }
  L.tx=rb.x;L.ty=rb.y;L.tz=z;
  const bump=MG_STEPS[t]&&t!=="goNear"&&d===0;
  /* what it walked into: an open pit is an edge it nearly falls into, the
     rest — a wall, a shut door, the side of the board — it bonks */
  const ak=(rb.x+DX[rb.dir])+"_"+(rb.y+DY[rb.dir]);
  const pit=bump&&window.CC_TILES&&CC_TILES.openPit&&CC_TILES.openPit(rb,ak);
  const clip=bump?(pit?"teeter":"bump"):MG_CLIP[t];
  if(bump&&!pit)L.starT=T;
  const hold=quick?0:(bump||MG_HOLD[t])?1:0;
  if(clip){
    const dur=clip==="turn"?Math.max(220,Math.min(560,ms*.9)):clip==="teeter"?Math.max(700,Math.min(1000,ms*2.6)):
      Math.max(320,Math.min(1250,ms*(1+hold)*.95));
    /* a reach that comes back with nothing shows nothing in the hands */
    const empty=t==="pickUp"?rb.held==null:t==="drop"?(was.held==null||rb.held!=null):
      t==="collect"?!(rb.items&&rb.items.size<was.items):false;
    L.anim={clip,t0:T,dur,turn:t==="turnR"?-1:1,empty};
  }
  if(t==="say")L.sayAt=T;
  if(t==="wait")L.waitTo=T+ms*((st.wait|0)+1);
  st.hold=hold;
}
/* The time machine steps forward by one: stand where the step began and
   let the look play it as it did the first time, at the pace of a 1x run —
   a walk, a swing, the bonk and the stars. Nothing here touches the rules. */
function mgLookReplay(st,t,prev){
  const L=mgLook();if(!L||!prev)return;
  const z=prev.z||0;
  L.x=L.fx=L.tx=L.px=prev.x;L.y=L.fy=L.ty=L.py=prev.y;L.z=L.fz=L.tz=z;L.m0=-1e9;
  L.B.face(prev.dir,true);
  const keep=[st.tickMs,st.fast,st.stepping,st.hold];
  st.tickMs=340;st.fast=false;st.stepping=false;
  mgLookAct(st,t,{x:prev.x,y:prev.y,z,held:prev.held,items:prev.items?prev.items.size:0,trees:prev.trees?prev.trees.size:0});
  st.tickMs=keep[0];st.fast=keep[1];st.stepping=keep[2];st.hold=keep[3];
}
// the run is over: a jump for joy, or a shrug
/* What an action sounds like: the block's own note at once (sound.js, "a
   program is a tune"), and the thing it did — a block set down, a tree
   felled — half way to the moment its clip makes contact, because on a
   board the thing itself changes on the tick and the hands get there later.
   The tune keeps time with the first step and every one after it. */
function mgSound(st,b,snd){
  if(st.sim)return;
  const A=mgLk&&mgLk.anim, c=A&&window.CC_RIG&&CC_RIG.anim[A.clip], ev=c&&c.ev&&c.ev.find(e=>CONTACT[e[1]]);
  const at=ev?A.dur*ev[0]*.0005:0, rb=st.robot;
  if(st.gift&&b!==st.gift.b){ if(snd&&snd!=="miss")sfx(snd,{gain:.4}); return; }   // busy hands, and no tune of its own (gifts.js)
  if(snd)sfx(snd,{at,n:snd==="get"&&rb.items?8-rb.items.size:null});
  if(snd==="chop")sfx("fell",{at:at+.05,gain:.7});
  if(b.t==="say")sfx("talk",{at:.05});
  const first=st.steps===1;
  if(first)CC_SOUND.runStart(mgRobot);
  CC_SOUND.stepNote(mgRobot,b.uid,b.t,st.tickMs);
  if(!st.stepping)CC_MUSIC.follow(st.tickMs||340,first);
}
function mgLookEnd(won){
  sfx(won?"yay":"aww",{at:won?.26:0});
  const L=mgLook();if(!L)return;
  L.anim={clip:won?"celebrate":"oops",t0:mgClock(),dur:won?2000:1600,turn:1};
}
/* advance the look to time T, once per T however many times it is asked */
function mgLookStep(T){
  const L=mgLook();if(!L)return null;
  const st=L.st, rb=L.rb, B=L.B;
  if(L.lt===T&&L.P)return L;
  // moved by something that is not an action (a designer drag): just be there
  const z=rb.z||0;
  if(L.tx!==rb.x||L.ty!==rb.y||L.tz!==z){L.fx=L.x=L.tx=rb.x;L.fy=L.y=L.ty=rb.y;L.fz=L.z=L.tz=z;L.m0=-1e9;B.face(rb.dir,true);}
  const dt=L.lt==null?16:Math.max(0,Math.min(60,T-L.lt)), ds=dt/1000;L.lt=T;
  const k=Math.max(0,Math.min(1,(T-L.m0)/L.md));
  L.x=L.fx+(L.tx-L.fx)*k;L.y=L.fy+(L.ty-L.fy)*k;
  L.z=L.fz+(L.tz-L.fz)*k+L.arc*Math.sin(Math.PI*k);
  // the walk is driven by the distance covered, so the feet keep pace with the cell
  const spd=Math.hypot(L.x-L.px,L.y-L.py);L.px=L.x;L.py=L.y;
  if(spd>.0005){L.gp=(L.gp+spd/1.3)%1;L.mt=T;}
  if(ds>0){
    L.runk+=(Math.max(0,Math.min(1,(spd/ds-3.5)/3.5))-L.runk)*Math.min(1,ds*6);
    L.wb+=((T-L.mt<160?1:0)-L.wb)*Math.min(1,ds*8);
  }
  const c={fs:DX[rb.dir]||0,dir:rb.dir,turn:1};
  let A=L.anim, ap=0, P, key;
  if(A){ap=Math.max(0,(T-A.t0)/A.dur);if(ap>=1){L.anim=A=null;}else c.turn=A.turn;}
  if(A){
    P=CC_RIG.pose(A.clip,ap,T-A.t0,c);key=A.clip;
    if(A.empty)P.carry=null;
    else if(P.carry==="crate")P.carry="brick";      // what a board sets down is a block
    if(A.clip==="lift"&&ap>.72)P.carry=null;          // and up it goes, overhead (below)
    // reduced motion: the joy without the spin and the leap
    if(A.clip==="celebrate"&&mgCalm()){P.yawAdd=0;P.lift*=.25;}
  }
  else if(L.wb>.02){
    let w=CC_RIG.pose("walk",0,L.gp*620,c);
    if(L.runk>.02)w=CC_RIG.mix(w,CC_RIG.pose("run",0,L.gp*420,c),L.runk);
    P=L.wb<.98?CC_RIG.mix(CC_RIG.pose("idle",0,T,c),w,L.wb):w;key="walk";
  }
  else if(T<L.waitTo&&st.running){P=CC_RIG.pose("wait",0,T,c);key="wait";}
  else{P=CC_RIG.pose("idle",0,T,c);key="idle";}
  if(key==="idle"||key==="walk"||key==="wait")P.bulb=st.running?"run":"idle";
  if(T-L.sayAt<1000&&key!=="celebrate"&&key!=="oops"){P.expr="talk";P.talk=1;}
  const n=A&&A.clip==="bump"?CC_RIG.nudge(ap):A&&A.clip==="teeter"?CC_RIG.teeter(ap):0;L.nx=DX[rb.dir]*n;L.ny=DY[rb.dir]*n;
  B.color=ROBOT_COLORS[0];B.face(rb.dir);
  L.P=B.blend(P,key,dt);L.ap=ap;
  B.update(dt,L.P);
  return L;
}
// where the Tower should stand it this frame (null: not the board's robot)
function mgLookPos(r){
  if(!mgState||mgState.robot!==r)return null;
  return mgLookStep(mgClock());
}
/* the flat board's robot, the block it holds overhead and what it said.
   Answers false when there is no rig, and the caller draws the token. */
function mgLookDraw(g,cell,T,wear,CW){
  const L=mgLookStep(T);if(!L)return false;
  // where the world robot stands on its tile, and its size there (CC_RIG.FOOT, UNIT)
  const rb=L.rb, rs=cell*CC_RIG.UNIT;
  const cx=(L.x+L.nx+.5)*cell, gy=(L.y+L.ny+.5)*cell+cell*CC_RIG.FOOT;
  L.B.draw(g,L.P,cx,gy,rs,{t:T,glow:false,wear:wear||{}});
  // dazed for a second after a bump
  const an=L.B.anchors;
  if(L.starT!=null&&T-L.starT<1300&&an.valid&&an.hat)
    CC_RIG.stars(g,an.hat.x,an.hat.y,rs,T,Math.min(1,(1300-(T-L.starT))/350));
  let top=gy-(wear&&wear.hat?CC_RIG.TALL_HAT:CC_RIG.TALL)*rs;
  // the block being carried rides above the head; a fresh one rises up from the hands
  if(rb.held!=null){
    const A=L.anim, lifting=A&&A.clip==="lift"&&!A.empty;
    if(!lifting||L.ap>.72){
      const hs=cell*.52, up=lifting?(L.ap-.72)/.28:1, e=1-Math.pow(1-up,3);
      const hy=top-hs*.2-hs+Math.sin(T/260)*2;
      const hold=CC_RIG.HOLD*rs, y=lifting?gy-hold-hs/2+(hy-(gy-hold-hs/2))*e:hy;
      const sz=hs*(lifting?.6+.4*e:1);
      drawBoardBrick(g,cx-sz/2,y+(hs-sz)/2,sz,true,rb.held);
      top=Math.min(top,hy);
    }
  }
  // 💬 what it said, the way the world robot says it
  const said=mgRobot&&mgRobot.say;
  if(said&&said.txt!==""){
    const fs=Math.max(10,Math.round(cell*.22));
    g.font="bold "+fs+'px "Fredoka",sans-serif';g.textAlign="center";g.textBaseline="middle";
    const tw=g.measureText(said.txt).width, bw=tw+fs, bh=fs*1.6;
    const bx=Math.max(2,Math.min((CW||cx*2)-bw-2,cx-bw/2)), by=Math.max(2,top-bh-fs*.5);
    g.fillStyle="#fff";rr(g,bx,by,bw,bh,bh/2);g.fill();
    const tx=Math.max(bx+bh/2,Math.min(bx+bw-bh/2,cx));
    g.beginPath();g.moveTo(tx-4,by+bh-1);g.lineTo(tx+4,by+bh-1);g.lineTo(tx,by+bh+5);g.closePath();g.fill();
    g.fillStyle="#241b45";g.direction=sayDir(said.txt);g.fillText(said.txt,bx+bw/2,by+bh/2+1);g.direction="ltr";
    g.textBaseline="alphabetic";
  }
  return true;
}
/* a flat board stands on a face of soil; the 3D scene, which is a view of
   a sky, does not. Written only when it changes: this is called per frame. */
function mgSlab(cv,on){
  if(cv._slab===on)return;
  cv._slab=on;cv.classList.toggle("slab",on);
  cv._edgeH=null;           // the slab has no border; mgCanvasSize reads it again
}
/* The flag a level ends at: a pole in the turf and a cloth the wind is in.
   (cx,cy) is the middle of its tile. */
function mgFlag(g,cx,cy,cell,t){
  const u=cell/48, x=cx-8*u, foot=cy+16*u, top=cy-19*u;
  g.save();g.lineCap="round";
  g.fillStyle="rgba(24,40,10,.24)";g.beginPath();g.ellipse(x+7*u,foot+.5*u,11*u,3.2*u,.2,0,7);g.fill();
  g.fillStyle="#8d6a3e";g.beginPath();g.ellipse(x,foot,4.6*u,2.2*u,0,0,7);g.fill();
  const pg=g.createLinearGradient(x-1.6*u,0,x+1.8*u,0);
  pg.addColorStop(0,"#fff6e2");pg.addColorStop(.5,"#e3c89a");pg.addColorStop(1,"#a97e48");
  g.strokeStyle=pg;g.lineWidth=3.2*u;g.beginPath();g.moveTo(x,foot);g.lineTo(x,top);g.stroke();
  g.fillStyle="#ffd257";g.beginPath();g.arc(x,top-1*u,2.7*u,0,7);g.fill();
  /* the cloth, in five strips so its folds can be lit and shaded */
  const L=24*u, H=15*u, N=8, w=i=>Math.sin(t/260-i*.95)*(i/N)*2.6*u, calm=window.CC_LAND&&CC_LAND.calm();
  const yy=i=>calm?Math.sin(i*.8)*(i/N)*1.6*u:w(i);
  g.beginPath();g.moveTo(x+1.4*u,top+1.5*u);
  for(let i=1;i<=N;i++)g.lineTo(x+1.4*u+L*i/N,top+1.5*u+yy(i)+H*.1*i/N);
  g.lineTo(x+1.4*u+L*.78,top+1.5*u+H*.55+yy(N*.78));
  for(let i=N;i>=0;i--)g.lineTo(x+1.4*u+L*i/N,top+1.5*u+H+yy(i)-H*.1*i/N);
  g.closePath();
  const fg=g.createLinearGradient(0,top,0,top+H*1.1);
  fg.addColorStop(0,"#ff8595");fg.addColorStop(.5,"#ff5470");fg.addColorStop(1,"#d92f52");
  g.fillStyle=fg;g.fill();
  g.save();g.clip();
  for(let i=0;i<N;i++){const k=calm?Math.sin(i*.8):Math.cos(t/260-i*.95);
    g.fillStyle=k>0?"rgba(255,255,255,"+(k*.2).toFixed(3)+")":"rgba(110,0,40,"+(-k*.2).toFixed(3)+")";
    g.fillRect(x+1.4*u+L*i/N,top-6*u,L/N+.6,H+14*u);}
  g.restore();g.restore();
}
/* the ground of the board on screen, kept (mgDraw) */
const mgTurf={k:"",c:null};
/* The robot stands taller than its tile, and the canvas ends where the top
   row does: on the second screen a new player sees (lesson 2 starts in that
   corner) its antenna was cut off. The board is not given a margin for it —
   it is fitted, tapped, shaded and tested in whole cells — so what reaches
   past the edge is the same drawing again, on a strip that stands on the
   board's top edge, and only while the robot is up there. */
function mgOver(cell,T,wear,CW,dpr){
  const cv=$("mgCanvas"), L=mgLk; let o=$("mgOver");
  if(!L||L.st!==mgState||L.y+L.ny>.9){ if(o)o.hidden=true; return; }
  if(!o){ o=document.createElement("canvas");o.id="mgOver";o.setAttribute("aria-hidden","true");cv.parentNode.insertBefore(o,cv); }
  /* as far up as the bubble's words, never over them */
  const h=Math.ceil(Math.min(cell*.3,22)), W=Math.round(CW*dpr), H=Math.round(h*dpr);
  o.hidden=false;
  if(o.width!==W||o.height!==H){o.width=W;o.height=H;o.style.width=CW+"px";o.style.height=h+"px";}
  const x=cv.offsetLeft+(cv.offsetWidth-CW)/2, y=cv.offsetTop-h;
  if(o._x!==x||o._y!==y){o._x=x;o._y=y;o.style.left=x+"px";o.style.top=y+"px";}
  const g=o.getContext("2d");
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);
  g.setTransform(dpr,0,0,dpr,0,h*dpr);
  mgLookDraw(g,cell,T,wear,CW);
}
function mgDraw(){
  if(!mgState||mgState.sim||!mgState.robot)return;   // a state with no board yet has nothing to draw
  if($("boardTab").style.display==="none")return; // board hidden — nothing to draw
  const cv=$("mgCanvas"),st=mgState,p=st.proj;
  mgSlab(cv,true);          // before the fit: the slab's face takes room under the board
  mgFitBoard(p.gh/p.gw,p.gw,p.gh);
  const cw=cv.clientWidth||300;
  const cell=Math.floor(cw/p.gw);
  const CW=p.gw*cell, CH=p.gh*cell;
  // render at device-pixel resolution so the board is crisp/HD on retina, then
  // draw in CSS-pixel space (same handling as the main game canvas)
  const dpr=(typeof DPR!=="undefined"?DPR:Math.min(3,window.devicePixelRatio||1));
  const g=mgCanvasSize(cv,CW,CH,dpr);
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
  const bp=new Set((p.cells||[]).map(c=>c[0]+"_"+c[1]));
  const GR=(typeof GRASS!=="undefined")?GRASS:["#79c34e","#71ba47","#7fc957"];
  const T=(typeof now!=="undefined"?now:Date.now());
  /* ---- the ground, the open world's own grass (CC_LAND.turf). It never
     changes while a level is open, so it is drawn once and copied ---- */
  const gk=p.gw+"x"+p.gh+"@"+cell+"*"+dpr;
  if(mgTurf.k!==gk){
    const c=mgTurf.c||(mgTurf.c=document.createElement("canvas"));
    c.width=Math.round(CW*dpr);c.height=Math.round(CH*dpr);
    const q=c.getContext("2d");
    for(let y=0;y<p.gh;y++)for(let x=0;x<p.gw;x++){
      q.setTransform(dpr*cell/48,0,0,dpr*cell/48,x*cell*dpr,y*cell*dpr);
      CC_LAND.turf(q,x,y,mgHash);
    }
    mgTurf.k=gk;
  }
  g.drawImage(mgTurf.c,0,0,CW,CH);
  /* The board is a piece of the world's ground, lifted out: the same greens
     with nothing laid over them (it had a dark vignette, which the world
     never had, and the two grasses did not match), light along the edge
     furthest away and the turf's darker rim along the nearest, above the
     face of soil it stands on. The face is the canvas's own shadow
     (.slab in css/codecraft-v7.css), so the grid is not a pixel smaller. */
  g.fillStyle="rgba(255,255,255,.16)";g.fillRect(0,0,CW,2);
  g.fillStyle="#5fa83a";g.fillRect(0,CH-2.5,CW,2.5);
  // ---- puzzle terrain (walls, pits) — under the plan so targets read on top ----
  if(window.CC_TILES)CC_TILES.draw(g,st.robot,cell);
  // ---- blueprint target outlines (unbuilt cells) ----
  for(const c of (p.cells||[])){
    const k2=c[0]+"_"+c[1]; if(st.robot.bricks.has(k2))continue;
    const px=c[0]*cell,py=c[1]*cell;
    g.fillStyle="rgba(255,226,140,.24)";rr(g,px+4,py+4,cell-8,cell-8,cell*.16);g.fill();
    g.strokeStyle="rgba(96,66,8,.28)";g.lineWidth=2;rr(g,px+4,py+5.2,cell-8,cell-8,cell*.16);g.stroke();
    g.strokeStyle="#ffe08a";g.lineWidth=2.2;g.setLineDash([6,5]);g.lineDashOffset=-T/60;
    rr(g,px+4,py+4,cell-8,cell-8,cell*.16);g.stroke();g.setLineDash([]);g.lineDashOffset=0;
  }
  // ---- placed bricks (HD toy-bevel, like world builds) ----
  for(const k2 of st.robot.bricks){
    const q=k2.split("_");
    // Stray-red means "this is a mistake". A block is only a mistake when there IS
    // a blueprint to violate — on a puzzle level with no target tiles, blocks are
    // tools. A block that bridged a pit is never a mistake either.
    const ok=bp.size===0||bp.has(k2)||!!(window.CC_TILES&&CC_TILES.isFilledPit(st.robot,k2));
    drawBoardBrick(g,(+q[0])*cell,(+q[1])*cell,cell,ok,st.robot.brickNo[k2]);
  }
  // sorting goal hints: show each target's required number in its corner
  const goalHints=mgSortGoalOrder(p);
  if(goalHints)for(const gg of goalHints){
    if(st.robot.brickNo[gg[0]+"_"+gg[1]]===gg[2])continue; // already correct
    g.fillStyle="rgba(255,214,107,.95)";g.font="900 "+Math.floor(cell*0.24)+"px Fredoka,sans-serif";
    g.textAlign="right";g.textBaseline="top";
    g.fillText("→"+gg[2],gg[0]*cell+cell-4,gg[1]*cell+3);
  }
  // ---- Academy props via HD emoji sprites (goal flag, trees, gems) ----
  const spr=(ch,gx,gy,frac,bob)=>{const s=sprite(ch,cell*frac);g.drawImage(s,gx*cell+cell/2-s.lw/2,gy*cell+cell/2-s.lw/2+(bob||0),s.lw,s.lw);};
  /* the shade each throws, south-east like everything in the world */
  const shade=(gx,gy,w,a)=>{const x=(gx+.5)*cell,y=(gy+1)*cell-cell*.13;
    g.fillStyle="rgba(24,40,10,"+a+")";g.beginPath();g.ellipse(x+cell*.13,y,cell*w,cell*w*.34,.24,0,7);g.fill();};
  if(p.goal&&p.goalType==="reach"){
    const gx=p.goal[0],gy=p.goal[1],ccx=gx*cell+cell/2,ccy=gy*cell+cell/2;
    const rg=g.createRadialGradient(ccx,ccy,2,ccx,ccy,cell*.62);
    rg.addColorStop(0,"rgba(255,236,150,.85)");rg.addColorStop(.6,"rgba(255,226,120,.3)");rg.addColorStop(1,"rgba(255,226,120,0)");
    g.fillStyle=rg;g.fillRect(gx*cell-cell*.12,gy*cell-cell*.12,cell*1.24,cell*1.24);
    /* a ring that opens out from the flag: "here" */
    const q=(T%2200)/2200;
    if(!(window.CC_LAND&&CC_LAND.calm())){g.strokeStyle="rgba(255,240,170,"+(.7*(1-q)).toFixed(3)+")";g.lineWidth=2.4;
      g.beginPath();g.ellipse(ccx,ccy+cell*.3,cell*(.12+.36*q),cell*(.05+.15*q),0,0,7);g.stroke();}
    mgFlag(g,ccx,ccy,cell,T);
  }
  if(st.robot.trees)for(const k of st.robot.trees){const q=k.split("_");shade(+q[0],+q[1],.36,.22);spr("🌳",+q[0],+q[1],.98,-cell*.05);}
  if(st.robot.items)for(const k of st.robot.items){const q=k.split("_");shade(+q[0],+q[1],.2,.22);spr("💎",+q[0],+q[1],.66,Math.sin(T/300+(+q[0]))*2-cell*.04);}
  /* a flower the 🪓 cut: its petals on the grass where it stood */
  if(st.robot.cut)for(const k of st.robot.cut){const q=k.split("_"),px=(+q[0]+.5)*cell,py=(+q[1]+.84)*cell;
    [[-.24,.02,.5],[-.1,.08,-.4],[.05,0,.2],[.17,.07,-.7],[.27,-.02,.9],[-.02,-.06,.1]].forEach(([dx,dy,a],i)=>{
      g.fillStyle=i%2?"#ff9dbf":"#ff7fa8";g.beginPath();g.ellipse(px+dx*cell,py+dy*cell,cell*.06,cell*.034,a,0,7);g.fill();});}
  // ---- robot — the open-world look ----
  const rb=st.robot;
  /* the board robot wears what the player's own robot wears, so a hat you
     just unlocked shows up in the Academy too. Not mgRobot: that is a scratch
     robot made for this board and never wears anything. */
  const rw=(typeof robots!=="undefined"&&robots[selRobot])||null;
  const wear=rw?{hat:rw.hat,outfit:rw.outfit,shoes:rw.shoes}:null;
  if(!mgLookDraw(g,cell,T,wear,CW)){
    drawBoardRobot(g,rb.x*cell+cell/2,rb.y*cell+cell/2,cell*.72,rb.dir,ROBOT_COLORS[0],!!mgState.running,T,wear);
    if(rb.held!=null){
      const hs=cell*0.52, cxp=rb.x*cell+cell/2, hy=rb.y*cell+cell/2-cell*.55-hs+Math.sin(T/260)*2;
      drawBoardBrick(g,cxp-hs/2,hy,hs,true,rb.held);
    }
  }
  mgOver(cell,T,wear,CW,dpr);
  /* flowers stand along the near edge of their tile, so the robot walks
     behind them and never on them */
  if(rb.flowers)for(const k of rb.flowers){const q=k.split("_"),s=sprite("🌼",cell*.62);
    g.drawImage(s,(+q[0]+.5)*cell-s.lw/2,(+q[1]+.97)*cell-s.lw*.89,s.lw,s.lw);}
}
/* Which bands of the list to build. The list is one page of the menu at a
   time (hub.js sets window.projWant to that page's bands), and building all
   seven to show one was most of what a tap on a menu tile cost: four times
   the nodes, each one walked by the icon and language observers, and a
   Community fetch on every page. null builds everything. */
function projWants(k){const w=window.projWant;return !w||w.indexOf(k)>=0;}
function renderProjects(){
  renderAuthBox();
  const el=$("projList");el.innerHTML="";
  if(projWants("academy")&&typeof renderAcademySection==="function")renderAcademySection(el); // 🎓 starter tutorials first
  if(projWants("python")&&typeof renderPyTrackSection==="function")renderPyTrackSection(el);   // 🐍 lessons you type
  if(projWants("puzzles")&&typeof renderPuzzleSection==="function")renderPuzzleSection(el);   // 🧩 then the puzzle campaign
  if(projWants("builds")){
  const bh=document.createElement("h4");bh.className="qsec";bh.textContent="🏗️ Build Projects";el.appendChild(bh);
  // Nothing here is locked. `needs` used to bar the door; it now only orders the
  // list and prints a "play X first" suggestion, so a player who wants the hard
  // one can just take it. Rewards still only pay out on a genuine first solve.
  let hot=true; // glow marks only the single suggested next build
  for(const p of PROJECTS){
    const done=!!player.projects[p.id];
    const after=(p.needs&&!player.projects[p.needs])?PROJECTS.find(x=>x.id===p.needs):null;
    const isHot=!done&&!after&&hot; if(isHot)hot=false;
    ccCard(el,{em:p.em,name:p.name,done,hot:isHot,cls:"lvl-row",stars:ccDiff(p.diff),
      meta:'<i>+'+p.coins+'🪙 +'+p.xp+'⭐</i>'+(after?' · 💡 easier after '+after.name:''),
      desc:p.desc,
      badge:done?"✅":"▶",ticket:p.id,
      onTap:()=>mgEnter(p)});
  }
  }
  if(projWants("mine")){
  // player's own saved challenges (incl. sorting games) — persisted + cloud-synced
  const mh=document.createElement("h4");mh.className="qsec";mh.textContent="🛠️ My Challenges";el.appendChild(mh);
  /* The creator reopens on whatever you were last building, so this card
     has to say which of the two it is about to do — and offer the other. */
  const dr=mgDraftHasWork(player.draft)?player.draft:null;
  const nc=ccCard(el,dr
    ? {em:"✏️",name:"Continue “"+esc(dr.proj.name)+"”",cls:"pnew",
       desc:"Your unfinished board is still here. Pick it up where you left it.",
       onTap:()=>{$("projects").classList.remove("open");mgResumeDraft();}}
    : {em:"✏️",name:"Design a level",cls:"pnew",
       desc:"A flat board, a 3D tower or a Cyber lock — you pick inside.",
       onTap:()=>{$("projects").classList.remove("open");mgEnterCreator();}});
  /* set after the card is built, so it takes the quiet circle by hand —
     the amber one is "play this" (design-audit stage 4) */
  const nb=nc.querySelector(".pbadge"); nb.textContent=dr?"↩️":"＋"; nb.classList.add("pb-alt");
  if(dr)ccSideBtn(nc,"＋","Start a new board instead (throws this draft away)",()=>{
    if(!confirm("Start a new board?\n\n“"+dr.proj.name+"” is not saved — it will be gone."))return;
    $("projects").classList.remove("open");mgNewChallenge();
  });
  // "what do I even build?" is where most people stop — so the answer sits right
  // next to the button that asks the question
  if(typeof openGuide==="function")
    ccCard(el,{em:"📘",name:"How to design a great challenge",badge:"📖",cls:"guide-row",
      desc:"Six rules that make a level worth solving, what turns a puzzle into a real algorithm question, and five ready boards you can build on.",
      onTap:()=>openGuide()});
  for(const p of (player.myChallenges||[])){
    const card=ccCard(el,{em:p.em,name:esc(p.name),stars:ccDiff(p.diff||1),cls:"my-row",
      meta:p.pack?'<i>🎬 '+p.stages.length+(p.stages.length===1?' level':' levels')+'</i>':'',
      desc:esc(p.desc||""),
      onTap:()=>p.pack?packEnter(p,0):mgEnter(p)});
    /* 📤 first: it is the new thing a row can do, and the one a child
       below 13 has no other way to do (share.js) */
    if(typeof shareLevel==="function")
      ccSideBtn(card,"📤","Send to a friend",()=>shareLevel(p)).setAttribute("aria-label","Send to a friend");
    ccSideBtn(card,"✏️","Edit",()=>{$("projects").classList.remove("open");mgEditMyChallenge(p);});
    ccSideBtn(card,"🗑","Delete",()=>{
      if(!confirm("Delete “"+p.name+"”?"))return;
      player.myChallenges=player.myChallenges.filter(x=>x!==p);saveNow();renderProjects();});
  }
  /* what friends sent with a link (share.js): play again, or let go of it.
     Not editable — it is somebody else's level. A label of two nodes, not
     an h4.qsec: a heading starts a band of its own (hub.js bands()), and
     these rows belong to My Challenges. */
  const fr=(player.friendLevels||[]).filter(Boolean);
  if(fr.length){
    const fh=document.createElement("div");fh.className="fr-head";
    const fn=document.createElement("span");fn.className="fr-n";fn.textContent="📨 From friends";
    const fs=document.createElement("span");fs.className="fr-s";fs.textContent="Levels a friend sent you with a link.";
    fh.appendChild(fn);fh.appendChild(fs);el.appendChild(fh);
    for(const p of fr){
      const solved=!!(player.projects[p.id]||player.projects["pack_"+p.id]);
      const card=ccCard(el,{em:p.em||"📨",name:esc(p.name),stars:ccDiff(p.diff||1),done:solved,
        meta:p.pack?'<i>🎬 '+p.stages.length+(p.stages.length===1?' level':' levels')+'</i>':'',
        desc:"A level a friend made for you.",badge:solved?"🏅":"▶",
        onTap:()=>{$("projects").classList.remove("open");p.pack?packEnter(p,0):mgEnter(p);}});
      ccSideBtn(card,"🗑","Remove",()=>{
        if(!confirm("Remove “"+p.name+"”?"))return;
        player.friendLevels=player.friendLevels.filter(x=>x!==p);saveNow();renderProjects();
      }).setAttribute("aria-label","Remove");
    }
  }
  }
  // Below the cutoff the community list is not shown at all — not greyed out,
  // not empty: user-made content simply is not part of that player's game.
  if(!ageOk()||!projWants("community"))return;
  const hh=document.createElement("h4");hh.className="qsec";
  hh.innerHTML='🌍 Community <button id="ccRefresh" class="secbtn" title="Refresh">↻</button>';
  el.appendChild(hh);
  const cc=document.createElement("div");cc.id="ccList";el.appendChild(cc);
  hh.querySelector("#ccRefresh").addEventListener("click",loadCommunity);
  loadCommunity();
}
