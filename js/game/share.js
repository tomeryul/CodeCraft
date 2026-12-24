"use strict";
/* =====================================================================
   📤 Send a level to a friend — a link, or a QR code, and nothing else
   ---------------------------------------------------------------------
   Below 13 there is no account and no Community (agegate.js), so a child
   who designed a level had no way at all to give it to anybody. This is
   the way that needs neither: the level itself is written INTO the link.

     https://…/CodeCraft/#lv=z<the level, deflated, base64url>

   No server is asked anything, on either side. The part after # is never
   sent to a server by a browser, so even GitHub Pages, which serves the
   page, never sees the level; the game reads it back out of the address
   on the friend's device. What goes in is the level and only the level:
   its board, its blocks, its name — never the player's nickname, account,
   save, or the author's solution. The name and the hint line go through
   the same sieve as a published name (moderation.js) on the way out, and
   again on the way in, because anybody can type a link.

   A link is someone else's data the moment it arrives, so nothing in it
   is trusted: every field is rebuilt from a whitelist (shareClean), sizes
   are clamped to the designer's own limits, block types must exist, text
   loses anything that could become markup, and the inflated size is
   capped before it is parsed.

   What arrives is kept in `player.friendLevels` (My Challenges ▸ From
   friends), so a level can be played again without the link, and plays
   for no reward — a link anybody can make cannot be a coin machine.
   ===================================================================== */
(function(){
if(window.__share)return; window.__share=1;

/* where a link points when the game is not on the web itself — the app,
   or the file opened from disk: the one public copy (README.md) */
const SHARE_HOME="https://tomeryul.github.io/CodeCraft/";
const KEY="lv";
const FORMAT=1;
/* An address this long still opens everywhere we have tried, and a code
   for it is a version-25-ish QR that a phone reads off another phone's
   screen. Past it the level does not fit in a link. */
const MAX_CODE=2600;
const MAX_JSON=256*1024;      // an inflated link may not grow past this
const MAX_FRIEND=30;          // levels kept from friends; the oldest goes first

const has=n=>typeof window[n]==="function";

/* ---------------- bytes ---------------- */
function utf8(s){return new TextEncoder().encode(s);}
function unutf8(b){return new TextDecoder().decode(b);}
function b64u(bytes){
  let s="";
  for(let i=0;i<bytes.length;i+=0x8000)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000));
  return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
function unb64u(s){
  s=s.replace(/-/g,"+").replace(/_/g,"/"); while(s.length%4)s+="=";
  const b=atob(s), u=new Uint8Array(b.length);
  for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
  return u;
}
async function through(bytes,stream,max){
  const w=stream.writable.getWriter();
  w.write(bytes).catch(()=>{}); w.close().catch(()=>{});
  const r=stream.readable.getReader(), parts=[]; let n=0;
  for(;;){
    const x=await r.read(); if(x.done)break;
    n+=x.value.length;
    if(n>max){ r.cancel().catch(()=>{}); throw new Error("big"); }
    parts.push(x.value);
  }
  const out=new Uint8Array(n); let o=0;
  for(const p of parts){out.set(p,o);o+=p.length;}
  return out;
}
const canZip=()=>typeof CompressionStream==="function"&&typeof DecompressionStream==="function";

/* ---------------- what travels ----------------
   The fields each kind of level is made of — the same ones its own Save
   writes (saveMyChallenge, and the Tower and Cyber versions of it) minus
   the author's solution, the save's own id and the reward. */
const FLAT=["maxBlocks","gw","gh","allowed","goTargets","start","cells","initial","tiles","cases","preset"];
const T3=["maxBlocks","gw","gh","allowed","start","plan","terrain","holes","desc"];
const CY=["maxBlocks","gw","gh","allowed","start","tiles","cases","goal","strikes","desc"];
function dropUids(v){
  if(Array.isArray(v))return v.map(dropUids);
  if(v&&typeof v==="object"){const o={};for(const k of Object.keys(v))if(k!=="uid")o[k]=dropUids(v[k]);return o;}
  return v;
}
function pick(o,keys){
  const r={};
  for(const k of keys){
    const v=o[k];
    if(v==null||(Array.isArray(v)&&!v.length))continue;
    r[k]=k==="preset"?dropUids(v):v;
  }
  /* the whole flat toolbox is the default at the other end too, so it is
     left out rather than spelled out — a third of a small level's link */
  if(r.allowed&&typeof CREATOR_BLOCKS!=="undefined"&&keys===FLAT&&
     r.allowed.length===CREATOR_BLOCKS.length&&CREATOR_BLOCKS.every(b=>r.allowed.indexOf(b)>=0))delete r.allowed;
  return r;
}
function shareStrip(e){
  const head={v:FORMAT,name:e.name,diff:e.diff||1};
  if(e.pack)return Object.assign(head,{k:"p",stages:(e.stages||[]).map(s=>pick(s,FLAT))});
  if(e.t3)return Object.assign(head,{k:"t"},pick(e,T3));
  if(e.cy)return Object.assign(head,{k:"c"},pick(e,CY));
  return Object.assign(head,{k:"f"},pick(e,FLAT));
}

async function shareEncode(entry){
  const bytes=utf8(JSON.stringify(shareStrip(entry)));
  if(canZip()){
    try{ return "z"+b64u(await through(bytes,new CompressionStream("deflate-raw"),MAX_JSON)); }catch(_){}
  }
  return "j"+b64u(bytes);
}
const REVIVE=(k,v)=>(k==="__proto__"||k==="constructor"||k==="prototype")?undefined:v;
async function shareDecode(code){
  code=String(code||"");
  if(!code||code.length>MAX_CODE*2||!/^[zj][A-Za-z0-9_-]+$/.test(code))throw new Error("bad");
  let bytes=unb64u(code.slice(1));
  if(code[0]==="z"){
    if(!canZip())throw new Error("old");
    bytes=await through(bytes,new DecompressionStream("deflate-raw"),MAX_JSON);
  }
  if(bytes.length>MAX_JSON)throw new Error("big");
  const lv=shareClean(JSON.parse(unutf8(bytes),REVIVE));
  if(!lv)throw new Error("bad");
  return lv;
}

/* ---------------- what is let in ---------------- */
const WORD=/^[a-z][a-z0-9_]{0,15}$/i;
const int=(v,lo,hi,d)=>{v=Math.round(Number(v)); return isFinite(v)?Math.max(lo,Math.min(hi,v)):d;};
const isBlock=t=>typeof DEFS==="object"&&DEFS!==null&&Object.prototype.hasOwnProperty.call(DEFS,t);
function text(s,max){
  return String(s==null?"":s).replace(/[\u0000-\u001f\u007f<>"`]/g,"").replace(/\s+/g," ").trim().slice(0,max);
}
const FRIEND_NAME="A friend's level";
function cleanName(s){
  const n=text(s,30);
  if(has("nameOk"))return nameOk(n)?FRIEND_NAME:n;
  return n.length>=2?n:FRIEND_NAME;
}
function textOk(s){
  return !(typeof NAME_BAD!=="undefined"&&NAME_BAD.test(s))&&!(typeof NAME_PII!=="undefined"&&NAME_PII.test(s));
}
function cleanDesc(s,fallback){const d=text(s,160);return d&&textOk(d)?d:fallback;}
/* one square's worth: [x, y, then numbers, nulls or a tile's type] */
function grid(a,gw,gh){
  if(!Array.isArray(a))return [];
  const out=[], seen=new Set();
  for(const e of a){
    if(out.length>=gw*gh)break;
    if(!Array.isArray(e)||e.length<2||e.length>5)continue;
    const x=e[0],y=e[1];
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=gw||y>=gh)continue;
    let ok=true; const r=[x,y];
    for(let i=2;i<e.length&&ok;i++){
      const v=e[i];
      if(v===null)r.push(null);
      else if(typeof v==="number"&&isFinite(v))r.push(Math.max(-1e6,Math.min(1e6,v)));
      else if(typeof v==="string"&&WORD.test(v))r.push(v);
      else ok=false;
    }
    const k=x+"_"+y+"_"+(typeof r[2]==="string"?"t":"c");
    if(ok&&!seen.has(k)){seen.add(k);out.push(r);}
  }
  return out;
}
function start(s,gw,gh){
  s=s||{};
  return {x:int(s.x,0,gw-1,0),y:int(s.y,0,gh-1,0),dir:int(s.dir,0,3,1)};
}
function words(a,max){
  if(!Array.isArray(a))return null;
  const r=[];
  for(const w of a)if(typeof w==="string"&&WORD.test(w)&&r.indexOf(w)<0&&r.length<max)r.push(w);
  return r.length?r:null;
}
function blocks(a){const r=words(a,48);return r?r.filter(t=>isBlock(t)||Object.prototype.hasOwnProperty.call(FEATS,t)):null;}
/* A program the author hands out: blocks of types that exist, no keys
   that reach an object's prototype, and a cap on its size. Anything off
   and the whole starter is dropped — the level still plays without it. */
function prog(p){
  if(p==null)return null;
  const B={n:0};
  const val=(v,d)=>{
    if(++B.n>4000||d>16)throw 0;
    if(v===null||typeof v==="boolean")return v;
    if(typeof v==="number")return isFinite(v)?v:0;
    if(typeof v==="string")return v.slice(0,60);
    if(Array.isArray(v))return v.map(x=>val(x,d+1)).filter(x=>!(x&&typeof x==="object"&&!Array.isArray(x)&&
      typeof x.t==="string"&&!isBlock(x.t)));
    if(typeof v==="object"){
      const o={};
      for(const k of Object.keys(v)){
        if(k==="uid"||k==="__proto__"||k==="constructor"||k==="prototype")continue;
        o[k]=val(v[k],d+1);
      }
      return o;
    }
    return null;
  };
  try{
    const r=val(p,0);
    if(!r||typeof r!=="object")return null;
    /* and each block holds what its kind holds, as one out of a save does */
    if(has("saveBlocks")){
      const f=r.routines&&typeof r.routines==="object"?Object.values(r.routines):[];
      for(const l of [r,r.main].concat(f,f.map(x=>x&&x.body)))if(Array.isArray(l))saveBlocks(l);
    }
    return r;
  }catch(_){return null;}
}
function cases(a,gw,gh){
  if(!Array.isArray(a))return [];
  const out=[];
  for(const c of a.slice(0,8)){
    if(!c||typeof c!=="object")continue;
    const w=c.gw!=null?int(c.gw,2,12,gw):gw, h=c.gh!=null?int(c.gh,2,12,gh):gh;
    /* only what the input has: a field it leaves out is the level's own
       (mgApplyCase), and an empty one put in its place would replace it */
    const r={};
    for(const k of ["initial","cells","tiles"])if(Array.isArray(c[k]))r[k]=grid(c[k],w,h);
    if(c.start&&typeof c.start==="object")r.start=start(c.start,w,h);
    if(c.gw!=null)r.gw=w;
    if(c.gh!=null)r.gh=h;
    if(Array.isArray(c.goal))r.goal=[int(c.goal[0],0,w-1,0),int(c.goal[1],0,h-1,0)];
    if(typeof c.expect==="number"&&isFinite(c.expect))r.expect=c.expect;
    if(c.hidden===true)r.hidden=true;
    out.push(r);
  }
  return out;
}
function flat(s){
  if(!s||typeof s!=="object")return null;
  const gw=int(s.gw,2,12,8), gh=int(s.gh,2,12,6);
  const lv={maxBlocks:int(s.maxBlocks,3,999,12),gw,gh,
    allowed:blocks(s.allowed)||(typeof CREATOR_BLOCKS!=="undefined"?CREATOR_BLOCKS.slice():null),
    goTargets:words(s.goTargets,8),
    start:start(s.start,gw,gh),
    cells:grid(s.cells,gw,gh),initial:grid(s.initial,gw,gh),tiles:grid(s.tiles,gw,gh),
    cases:cases(s.cases,gw,gh),preset:prog(s.preset)};
  if(has("mgHasDesign")&&!mgHasDesign(lv))return null;   // a level with nothing to do
  /* the line under the board says what to do, as a level's own does
     (snapshotStage); who made it is the card's and the list's to say */
  const sort=has("mgHasNumbers")&&mgHasNumbers(lv);
  lv.em=sort?"🔢":"🧩";
  lv.desc=sort?"Sort the numbered blocks into order":"Fill the whole blueprint";
  return lv;
}
/* FNV-1a: the same link is the same level, so playing it again finds the
   program you left on it, and a second tap on the link adds no copy */
function idOf(o){
  const s=JSON.stringify(o); let h=0x811c9dc5;
  for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}
  return "fr_"+(h>>>0).toString(36);
}
function shareClean(raw){
  if(!raw||typeof raw!=="object"||raw.v!==FORMAT)return null;
  const name=cleanName(raw.name), diff=int(raw.diff,1,3,1);
  let lv=null;
  if(raw.k==="p"){
    const st=(Array.isArray(raw.stages)?raw.stages:[]).slice(0,12).map(flat).filter(Boolean);
    if(!st.length)return null;
    for(const s of st){s.name=name;s.diff=diff;}
    lv={pack:true,em:"🎬",name,diff,stages:st};
  }else if(raw.k==="f"){
    const s=flat(raw); if(!s)return null;
    lv=Object.assign(s,{name,diff});
  }else if(raw.k==="t"){
    const gw=int(raw.gw,2,12,6), gh=int(raw.gh,2,12,4);
    const plan=grid(raw.plan,gw,gh).filter(c=>c.length===3&&typeof c[2]==="number").map(c=>[c[0],c[1],int(c[2],1,9,1)]);
    if(!plan.length)return null;
    lv={t3:true,em:"🧊",name,diff,maxBlocks:int(raw.maxBlocks,3,999,10),gw,gh,
      allowed:blocks(raw.allowed)||["move","turnL","turnR","build","climb","repeat"],
      start:start(raw.start,gw,gh),plan,
      terrain:grid(raw.terrain,gw,gh).filter(c=>c.length===3&&typeof c[2]==="number").map(c=>[c[0],c[1],int(c[2],0,9,0)]),
      holes:grid(raw.holes,gw,gh).map(c=>[c[0],c[1]]),
      desc:cleanDesc(raw.desc,"Rebuild the blueprint in 3D.")};
  }else if(raw.k==="c"){
    const gw=int(raw.gw,2,12,8), gh=int(raw.gh,2,12,6);
    if(!Array.isArray(raw.goal))return null;
    lv={cy:true,cyber:true,goalType:"reach",em:"🔐",name,diff,maxBlocks:int(raw.maxBlocks,3,999,12),gw,gh,
      allowed:blocks(raw.allowed)||["move","turnL","turnR","tryCode","repeat","countLoop","read","if"],
      start:start(raw.start,gw,gh),tiles:grid(raw.tiles,gw,gh),cells:[],initial:[],
      cases:cases(raw.cases,gw,gh),goal:[int(raw.goal[0],0,gw-1,0),int(raw.goal[1],0,gh-1,0)],
      strikes:int(raw.strikes,0,99,0),
      desc:cleanDesc(raw.desc,"🔐 Open the keypad and reach the 🚩 flag — a Cyber level somebody built.")};
  }
  if(!lv)return null;
  lv.id=idOf(lv);
  lv.friend=true;lv.coins=0;lv.xp=0;
  return lv;
}

/* ---------------- the link ---------------- */
function shareHome(){
  const L=location;
  if(/^https?:$/.test(L.protocol)&&!/^(localhost|127\.|0\.0\.0\.0)/.test(L.hostname))return L.origin+L.pathname;
  return SHARE_HOME;
}
async function shareLink(entry){return shareHome()+"#"+KEY+"="+(await shareEncode(entry));}
function hashCode(){
  const m=new RegExp("[#&]"+KEY+"=([A-Za-z0-9_-]+)").exec(location.hash||"");
  return m?m[1]:null;
}
/* the Daily Puzzle's link holds a date, not a level (daily.js) */
function dayCode(){
  const m=/[#&]day=([0-9.]{8,12})(?:&|$)/.exec(location.hash||"");
  return m?m[1]:null;
}
function clearHash(){
  try{history.replaceState(null,"",location.pathname+location.search);}catch(_){}
}

/* ---------------- one card, two uses ----------------
   The card that shows the code and the card a friend's level arrives on
   are the same surface: a dialog, because each is a moment the player
   caused (they pressed 📤, or they opened a link) and each asks for one
   choice. It is NOT the win card — that one is the celebration, with its
   own curve (--ease-celebrate) and confetti, and nothing else may use it.
   This one appears and settles (--ease-settle, css/share.css). */
let card=null;
function closeCard(){
  const c=card; if(!c)return;
  card=null;
  c.classList.remove("on");
  if(c._onClose)c._onClose();
  if(c._back&&c._back.focus)try{c._back.focus();}catch(_){}
  setTimeout(()=>c.remove(),280);
  document.removeEventListener("keydown",onKey,true);
}
function onKey(e){ if(e.key==="Escape"&&card){e.preventDefault();closeCard();} }
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
function openCard(build,label){
  if(card){card.remove();card=null;}
  const o=el("div","sh-veil"); o.id="shareCard";
  const c=el("div","sh-card");
  c.setAttribute("role","dialog");c.setAttribute("aria-modal","true");c.setAttribute("aria-label",label);
  const x=el("button","sh-x","✕");x.type="button";x.setAttribute("aria-label","Close");
  x.addEventListener("click",closeCard);
  c.appendChild(x);
  build(c);
  o.appendChild(c);
  o.addEventListener("click",e=>{if(e.target===o)closeCard();});
  o._back=document.activeElement;
  document.body.appendChild(o);
  card=o;
  document.addEventListener("keydown",onKey,true);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{ if(card===o)o.classList.add("on"); }));
  const first=c.querySelector(".sh-go")||x; try{first.focus({preventScroll:true});}catch(_){}
  return o;
}

/* ---------------- sending ---------------- */
function copyText(s){
  const fallback=()=>{
    const t=document.createElement("textarea");
    t.value=s;t.setAttribute("readonly","");t.style.cssText="position:fixed;top:0;left:0;opacity:0;";
    document.body.appendChild(t);t.select();
    let ok=false; try{ok=document.execCommand("copy");}catch(_){}
    t.remove();
    return Promise.resolve(ok);
  };
  if(navigator.clipboard&&navigator.clipboard.writeText)
    return navigator.clipboard.writeText(s).then(()=>true,fallback);
  return fallback();
}
/* The two ways out of a card that sends: the phone's own share sheet, where
   there is one, and Copy. `o.copy` is what Copy takes when it is more than
   the link (the Daily Puzzle's message, daily.js). */
function sendRow(c,o){
  const row=el("div","sh-btns");
  const canShare=typeof navigator.share==="function";
  if(canShare){
    const go=el("button","sh-go","📤 Share the link");go.type="button";
    go.addEventListener("click",()=>{
      navigator.share({title:"CodeCraft",text:o.text,url:o.url})
        .then(()=>{ if(has("ccFeel"))ccFeel("commit"); })
        .catch(()=>{});
    });
    row.appendChild(go);
  }
  /* the answer is said on the button that was pressed — a toast would
     be under this card, and is the wrong place for it anyway */
  const cp=el("button",canShare?"sh-alt":"sh-go");cp.type="button";
  const cpEm=el("span","sh-em","📋"), cpT=el("span","sh-t","Copy the link");
  cp.appendChild(cpEm);cp.appendChild(cpT);
  let cpTimer=0;
  cp.addEventListener("click",()=>copyText(o.copy||o.url).then(ok=>{
    cpEm.textContent=ok?"✅":"⚠️";
    cpT.textContent=ok?"Copied! Paste it to your friend.":"Could not copy the link.";
    if(ok&&has("ccFeel"))ccFeel("commit");
    clearTimeout(cpTimer);
    cpTimer=setTimeout(()=>{cpEm.textContent="📋";cpT.textContent="Copy the link";},2600);
  }));
  row.appendChild(cp);
  c.appendChild(row);
}
const say=s=>has("ccTr")?ccTr(s):s;
async function shareLevel(entry){
  if(!entry)return;
  /* the same sieve a published name goes through; a level is for a
     friend, but a name is still the one thing in it a child typed */
  const bad=has("nameOk")?nameOk(entry.name):null;
  if(bad){toast("✏️ "+bad);if(has("sfx"))sfx("no");return;}
  if(entry.desc&&!textOk(entry.desc)){toast("✏️ Names can't contain links, contact details or long numbers.");return;}
  let url;
  try{url=await shareLink(entry);}catch(_){url=null;}
  if(!url){toast("⚠️ This level could not be turned into a link.");return;}
  const code=url.slice(url.indexOf("#"+KEY+"=")+KEY.length+2);
  if(code.length>MAX_CODE){
    toast("📏 This level is too big for a link. Try fewer inputs or fewer levels.");
    if(has("sfx"))sfx("no");
    return;
  }
  const qr=window.ccQRSvg?ccQRSvg(url,"A code to scan for this level"):null;
  openCard(c=>{
    c.classList.add("sh-send");
    c.appendChild(el("div","sh-kick","Send to a friend"));
    /* the name alone: quote marks turn round in a Hebrew line */
    c.appendChild(el("h3","sh-title",entry.name));
    if(qr){const q=el("div","sh-qr");q.innerHTML=qr;c.appendChild(q);}
    c.appendChild(el("p","sh-how","Your friend points their camera at the code, or opens the link."));
    sendRow(c,{text:say("🤖 Can you solve the level I made in CodeCraft?"),url});
    c.appendChild(el("p","sh-priv","Only the level goes in the link: not your name, not your account."));
  },"Send to a friend");
  if(has("sfx"))sfx("open");
}
/* From the designer: the level is saved first (all three kinds have their
   own Save, which also refuses an unproven level and says why), and the
   saved entry is what is sent — so what the friend gets is what My
   Challenges holds. */
function shareFromCreator(){
  if(typeof mgState==="undefined"||!mgState||!mgState.creator)return;
  const bad=has("nameOk")?nameOk(mgState.proj.name):null;
  if(bad){toast("\u270F\uFE0F "+bad);if(has("sfx"))sfx("no");return;}
  const before=new Set(player.myChallenges||[]);
  const t=window.toast; let said=null;
  window.toast=m=>{said=m;};
  try{ saveMyChallenge(); }finally{ window.toast=t; }
  const e=(player.myChallenges||[]).find(x=>!before.has(x));
  if(!e){ if(said)toast(said); return; }
  mgState.editingId=e.id;          // the next Save or Send updates this one
  shareLevel(e);
}

/* ---------------- receiving ---------------- */
let waiting=null;      // a decoded level, until the game has started
let decoding=null;
function friendLevels(){
  if(!Array.isArray(player.friendLevels))player.friendLevels=[];
  return player.friendLevels;
}
function keep(lv){
  const L=friendLevels(), i=L.findIndex(x=>x&&x.id===lv.id);
  if(i>=0)L.splice(i,1);
  L.unshift(lv);
  if(L.length>MAX_FRIEND)L.length=MAX_FRIEND;
  if(has("saveNow"))saveNow();
}
function playFriend(lv){
  /* My Challenges is the page behind it, the page it is kept on: Back
     from the level lands there. Closed and opened in one task, so the
     page never shows (nav.js swap). */
  if(has("hubPage"))hubPage("mine");
  if(lv.pack)packEnter(lv,0); else mgEnter(lv);
}
/* A brand-new player who plays the friend's level first still gets the
   first lesson — when they come out of the level, not on top of it. */
let lessonAfter=false;
const _mgExit=window.mgExit;
window.mgExit=function(){
  const r=_mgExit.apply(this,arguments);
  if(lessonAfter){
    lessonAfter=false;
    setTimeout(()=>{ if(!(typeof mgState!=="undefined"&&mgState)&&has("academyStart"))academyStart(); },450);
  }
  return r;
};
/* What came is offered — one card, two answers. A new player who says Later
   goes to the first lesson, as they would have; one who plays gets it when
   they come out of the level (lessonAfter). `o`: {ic, title, how, meta,
   label, go, play, later}. */
function arriveCard(o,lesson){
  clearHash();
  const later=()=>{
    o.later();
    if(lesson)setTimeout(academyStart,300);
  };
  let chose=false;
  const v=openCard(c=>{
    c.classList.add("sh-get");
    c.appendChild(el("div","sh-ic",o.ic));
    c.appendChild(el("div","sh-kick","From a friend"));
    c.appendChild(el("h3","sh-title",o.title));
    c.appendChild(el("p","sh-how",o.how));
    if(o.meta)c.appendChild(el("div","sh-meta",o.meta));
    const go=el("button","sh-go",o.go||"▶ Play it");go.type="button";
    go.addEventListener("click",()=>{
      chose=true;closeCard();o.play();
      lessonAfter=!!lesson;
    });
    const no=el("button","sh-alt","Later");no.type="button";
    no.addEventListener("click",()=>{chose=true;closeCard();later();});
    const row=el("div","sh-btns");row.appendChild(go);row.appendChild(no);
    c.appendChild(row);
  },o.label);
  /* ✕, Escape or a tap outside is Later too */
  v._onClose=()=>{ if(!chose){chose=true;later();} };
}
/* the level is read, kept, and offered */
function arrive(lv,lesson){
  keep(lv);
  arriveCard({ic:"📨",title:lv.name,label:"A level from a friend",
    how:lv.pack?"A friend made these levels for you. Can you solve them?":"A friend made this level for you. Can you solve it?",
    /* one text node, so the dictionary finds it and the line runs in
       the reader's direction ("{n} levels" in i18n.js) */
    meta:lv.pack?"🎬 "+lv.stages.length+" levels":"",
    play:()=>playFriend(lv),
    later:()=>toast("📨 It's waiting in My Challenges.")},lesson);
}
function broken(why){
  clearHash();
  toast(why==="old"?"📨 This link needs a newer browser to open."
                   :"📨 That link didn't hold a level we can open.");
}
/* read the address now; show what it holds once the game is running */
function shareCatch(){
  const day=dayCode();
  if(day){ waiting={day}; if(typeof started!=="undefined"&&started)shareArrive(false); return null; }
  const code=hashCode(); if(!code)return null;
  decoding=shareDecode(code).then(lv=>{waiting={lv};},e=>{waiting={err:(e&&e.message)||"bad"};})
    .then(()=>{decoding=null; if(typeof started!=="undefined"&&started)shareArrive(false);});
  return decoding;
}
/* Called by startGame (boot.js). True when a friend's level is opening —
   the game then holds back the lesson (`lesson`: one was waiting for this
   player, academyWaits) and the coach, which would otherwise land on top
   of it. */
function shareArrive(lesson){
  if(decoding)return true;      // it will call back in a moment
  const w=waiting; if(!w)return false;
  waiting=null;
  const day=w.day&&has("dayRead")?dayRead(w.day):null;
  setTimeout(()=>{
    if(w.lv)arrive(w.lv,lesson);
    else if(day)dayArrive(day,lesson);
    else broken(w.err);
  },600);
  return !!(w.lv||day);
}
/* a link pasted into a tab where the game is already open changes only
   the part after #, which loads nothing */
window.addEventListener("hashchange",()=>{ if(hashCode()||dayCode())shareCatch(); });
shareCatch();

/* ---------------- the designer's button ---------------- */
function wire(){
  const b=document.getElementById("mgShare");
  if(b&&!b._wired){b._wired=1;b.addEventListener("click",shareFromCreator);}
}
if(document.readyState!=="complete")document.addEventListener("DOMContentLoaded",wire); else wire();

window.ccShare={encode:shareEncode,decode:shareDecode,clean:shareClean,strip:shareStrip,link:shareLink,
  home:shareHome,MAX_CODE,FRIEND_NAME,
  /* the card itself, for the other thing that is sent and arrives: the
     Daily Puzzle (daily.js) */
  open:openCard,el,sendRow,arrive:arriveCard};
window.shareLevel=shareLevel;
window.shareFromCreator=shareFromCreator;
window.shareArrive=shareArrive;
window.shareCloseCard=closeCard;
window.shareCardOpen=()=>!!card;
window.friendLevels=friendLevels;
window.playFriend=playFriend;
})();
