"use strict";
/* =====================================================================
   🧩 The Daily Puzzle — one board a day, the same for everybody
   ---------------------------------------------------------------------
   A reason to come back tomorrow that asks nothing of today: one new
   puzzle every day, made from the date (daygen.js), so every child in the
   world has the same one without a server, and "did you get it?" is a
   question two friends can ask each other.

   What it is NOT, on purpose: no streak, no countdown to the next one, no
   badge that nags, no list of the days you missed. A day nobody played is
   simply gone, and nothing on screen says so (game-app-design §10).

   IT IS A LEVEL LIKE ANY OTHER. dayLevel() dresses the maker's plain
   letters as a level — board, blocks to use, budget, `sol` — and mgEnter
   plays it: the same desk, the same 💡 (it has a `sol`), the same time
   machine. Its three stars are counted by the chapters' own rule
   (starTiers, stars.js); only where they are kept differs:

     player.daily = {"20261222":{s:3,n:7}}    best stars, fewest blocks
     player.projects["day_20261222"]          solved (counts in "Solved")
     player.projPrograms["day_20261222"]      the program, for a week

   IT PAYS ONCE, AND ONLY WHILE IT IS FRESH — today's, or yesterday's for
   a child who started before midnight. A link can open any past day, and a
   calendar of old puzzles must not be a way to print coins.

   SENDING IT costs no server either: the link is a date and a number,
   #day=20261222.7 — "I did it in 7 blocks" — and nothing else. The card
   and the arrival are share.js's.
   ===================================================================== */
const DAY_COINS=60, DAY_XP=40;       // a day's puzzle, solved the first time
const DAY_KEEP=60;                   // days whose stars are remembered
const DAY_PROGS=7;                   // days whose program is kept to come back to
const DAY_NAME="Daily Puzzle";

/* ---------------- which day ----------------
   The date on this device, as a number: 20261222. */
function dayToday(d){
  d=d||new Date();
  return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
}
const dayStep=(date,n)=>{
  const t=new Date(Date.UTC((date/10000)|0,((date/100)|0)%100-1,date%100+n));
  return t.getUTCFullYear()*10000+(t.getUTCMonth()+1)*100+t.getUTCDate();
};
/* today's puzzle, or null: the clock is set to before the first one */
function dayNow(){ const d=dayToday(); return CC_DAYGEN.real(d)?d:null; }
/* on the menu once a child knows the blocks it is made of: the Academy's
   six basic lessons are exactly those */
function dayOn(){ return dayNow()!=null&&todayOn(); }
const dayId=date=>"day_"+date;
/* "December 22" · "22 בדצמבר": written by the language, not the dictionary */
function dayText(date){
  const t=new Date(Date.UTC((date/10000)|0,((date/100)|0)%100-1,date%100));
  try{ return new Intl.DateTimeFormat(lang==="he"?"he":"en-US",{month:"long",day:"numeric",timeZone:"UTC"}).format(t); }
  catch(_){ return (date%100)+"."+((date/100)|0)%100; }
}

/* ---------------- the level ---------------- */
const DAY_ACT={collect:{t:"collect"},chop:{t:"chop"},build:{t:"build",opt:"sapling"}};
function dayProg(p,act){
  return p.map(b=>
    b==="m"?{t:"move"}:b==="l"?{t:"turnL"}:b==="r"?{t:"turnR"}:b==="a"?Object.assign({},DAY_ACT[act]):
    b==="p"?{t:"pickUp"}:b==="d"?{t:"drop"}:      // a new island's bridges (isles.js)
    b.ask?{t:"if",cond:b.ask,body:dayProg(b.b,act),els:dayProg(b.els||[],act)}:
    b.ever?{t:"forever",body:dayProg(b.b,act)}:
    {t:"repeat",n:b.n,body:dayProg(b.b,act)});
}
/* what the robot says over the board: the job, and where to look */
const DAY_SAY={
  walk :"Take me to the 🚩. Which steps come back again and again?",
  gems :"Collect every 💎. Which steps come back again and again?",
  trees:"Chop every 🌳. Which steps come back again and again?",
  build:"Build on every marked tile, and nowhere else.",
  ask  :"Build on the marked tiles only. There is no pattern in them, so I have to look before I build.",
  feel :"Take me to the 🚩. Don't count my steps: the walls can tell me when to turn.",
  feelgems:"Collect every 💎. Don't count my steps: the walls can tell me when to turn."
};
const DAY_BUG={
  walk :"This program should take me to the 🚩, but one thing in it is wrong. Find it and fix it.",
  gems :"This program should collect every 💎, but one thing in it is wrong. Find it and fix it.",
  build:"This program should build on every marked tile, but one thing in it is wrong. Find it and fix it."
};
/* the first rung of the 💡, where the ladder's own (autoIdea, read off the
   solution's blocks) would say too little */
const DAY_IDEA={
  ask :"Walk the same round for every side, and at every step ask: am I on a target? Build only when the answer is yes.",
  feel:"At every step ask: is the way blocked? If it is, turn. If not, move.",
  feelgems:"At every step ask: is the way blocked? If it is, turn. If not, move. Then collect, whatever is there.",
  bug :"Run it and watch for the first step that surprises you. The mistake is right before it."
};
const DAY_BLOCKS={
  walk :["move","turnL","turnR","repeat"],
  gems :["move","turnL","turnR","collect","repeat"],
  trees:["move","turnL","turnR","chop","repeat"],
  build:["move","turnL","turnR","build","repeat"],
  ask  :["move","turnL","turnR","build","repeat","if"],
  feel :["move","turnL","turnR","repeat","forever","if"],
  feelgems:["move","turnL","turnR","collect","repeat","forever","if"]
};
let dayMade=null;                    // the last one made: the menu asks every time it opens
function dayLevel(date){
  if(dayMade&&dayMade.day===date)return dayMade;
  const p=CC_DAYGEN.make(date); if(!p)return null;
  const bug=p.kind==="bug", k=p.made;
  const lv={id:dayId(date),day:date,em:"🧩",name:DAY_NAME,diff:p.hard,
    gw:p.gw,gh:p.gh,start:p.start,tiles:p.tiles,cells:[],initial:[],
    allowed:DAY_BLOCKS[k].slice(),maxBlocks:p.max,coins:0,xp:0,
    desc:bug?DAY_BUG[k]:DAY_SAY[k],sol:dayProg(p.sol,p.act)};
  if(p.act==="collect"){lv.items=p.acts;lv.goalType="collect";}
  else if(p.act==="chop"){lv.trees=p.acts;lv.goalType="chop";}
  else if(p.goal){lv.goal=p.goal;lv.goalType="reach";}
  else lv.cells=p.acts;
  if(bug){lv.bug=1;lv.preset=dayProg(p.bad,p.act);}
  const idea=DAY_IDEA[p.kind]; if(idea)lv.idea=idea;
  return dayMade=lv;
}

/* ---------------- what is remembered ----------------
   Read through dayGet: a save can come from a file. */
function dayClean(d){
  const out={};
  if(d&&typeof d==="object"&&!Array.isArray(d))
    for(const k of Object.keys(d).filter(k=>/^\d{8}$/.test(k)&&CC_DAYGEN.real(+k)).sort().slice(-DAY_KEEP)){
      const v=d[k]||{}, s=v.s|0, n=v.n|0;
      if(s>=1&&s<=3&&n>=1&&n<=99)out[k]={s,n};
    }
  return out;
}
function dayGet(date){
  const v=player.daily&&player.daily[date];
  return v&&v.s>=1?{s:Math.min(3,v.s|0),n:v.n|0}:null;
}
/* old programs go: a year of puzzles is not a year of saved programs */
function dayTidy(){
  const old=dayStep(dayToday(),-DAY_PROGS);
  for(const box of [player.projPrograms,player.projPy])
    for(const k of Object.keys(box||{})){
      const m=/^day_(\d{8})$/.exec(k); if(m&&+m[1]<old)delete box[k];
    }
}

/* ---------------- playing it ----------------
   ‹ and the win card's button land where it was opened: the Today sheet for
   its row there, and else the Play tab, where it lives. */
function dayPlay(date){
  const lv=dayLevel(date||dayNow()); if(!lv)return;
  dayTidy();
  const today=$("quests").classList.contains("open");
  if(typeof hubTabSet==="function")hubTabSet("play");
  if(typeof navHome==="function")navHome();
  window.mgOriginHint=today?"quests":"hub";
  mgEnter(lv);
}
/* solved (mgSuccess, challenges.js) */
function daySolved(proj){
  const st=mgState, date=proj.day, had=dayGet(date), first=!player.projects[proj.id];
  const fresh=date===dayToday()||date===dayStep(dayToday(),-1);
  const run=starsRun(proj);
  player.projects[proj.id]=1;
  player.projPrograms[proj.id]=packProg(mgRobot);
  let pay=0, xp=0, card="";
  if(run){
    const best=Math.max(had?had.s:0,run.got);
    if(!player.daily)player.daily={};
    player.daily[date]={s:best,n:Math.min(had?had.n:99,run.n)};
    player.daily=dayClean(player.daily);
    if(fresh)pay=(best-(had?had.s:0))*STAR_COINS;
    card=starsCard({got:run.got,n:run.n,capped:run.capped,tiers:run.tiers,best,pay:0,last:false});
  }
  if(first&&fresh){pay+=DAY_COINS;xp=DAY_XP;}
  if(pay){coins+=pay;if(typeof coinFlash==="function")coinFlash();}
  if(xp)addXP(xp);
  if(pay||xp)card+='<span class="star-pay">+'+pay+" 🪙"+(xp?" +"+xp+" ⭐":"")+"</span>";
  sfx("win");
  confetti();updateHud();saveNow();
  starsLine();
  mgWinCard("🧩","SOLVED!",DAY_NAME,card,"Nice! 🎉",{alt:"📤 Send to a friend",onClose:why=>{
    if(mgState!==st)return;          // the player already left
    mgExit(true);
    if(why==="alt")daySend(date);
  }});
}

/* ---------------- sending it ----------------
   A date and how many blocks it took. Not the program, not a name: what a
   friend gets is the puzzle, never its answer. */
function dayLink(date){
  const g=dayGet(date);
  return ccShare.home()+"#day="+date+(g&&g.n?"."+g.n:"");
}
/* Read back: digits, a real day, and not one that has not come yet — with a
   day's grace, because a friend further east is already in tomorrow. */
function dayRead(code){
  const m=/^(\d{8})(?:\.(\d{1,2}))?$/.exec(String(code||"")); if(!m)return null;
  const date=+m[1], n=m[2]?+m[2]:0;
  if(!CC_DAYGEN.real(date)||date>dayStep(dayToday(),1))return null;
  return {date,n:n>=2?n:0};
}
/* what is sent with the link, in the sender's language: how it went, and
   nothing about how it is done */
function dayMessage(date){
  const g=dayGet(date), he=lang==="he";
  const L=["🧩 "+(he?"חידת היום ב-CodeCraft":"CodeCraft Daily Puzzle")+" · "+dayText(date)];
  if(g)L.push("⭐".repeat(g.s)+" "+(he?g.n+" בלוקים":g.n+" blocks"));
  L.push(he?"תצליח לפתור אותה?":"Can you solve it?");
  return L.join("\n");
}
function daySend(date){
  const g=dayGet(date), url=dayLink(date);
  const qr=window.ccQRSvg?ccQRSvg(url,"A code to scan for this puzzle"):null;
  ccShare.open(c=>{
    const el=ccShare.el;
    c.classList.add("sh-send","sh-day");
    c.appendChild(el("div","sh-kick","Send to a friend"));
    c.appendChild(el("h3","sh-title",DAY_NAME));
    c.appendChild(el("div","sh-date",dayText(date)));
    if(g){
      const m=el("div","sh-meta");
      m.innerHTML=starsRow(g.s,"star-row");
      m.appendChild(el("span","",g.n+" blocks"));
      c.appendChild(m);
    }
    if(qr){const q=el("div","sh-qr");q.innerHTML=qr;c.appendChild(q);}
    c.appendChild(el("p","sh-how","Your friend gets the same puzzle, not your answer."));
    ccShare.sendRow(c,{text:dayMessage(date),url,copy:dayMessage(date)+"\n"+url});
    c.appendChild(el("p","sh-priv","Only the date and your number of blocks go in the link."));
  },"Send to a friend");
  sfx("open");
}
/* one arriving (share.js reads the address and calls back) */
function dayArrive(d,lesson){
  ccShare.arrive({ic:"🧩",title:DAY_NAME,label:"A puzzle from a friend",go:"▶ Play",meta:dayText(d.date),
    how:d.n?"A friend solved it in "+d.n+" blocks. Can you?":"A friend sent you this puzzle. Can you solve it?",
    play:()=>dayPlay(d.date),
    /* today's waits on the menu; an older one is only in the link */
    later:()=>{ if(dayOn()&&d.date===dayNow())toast("🧩 It's waiting on the Play tab."); }},lesson);
}

/* ---------------- its picture ----------------
   Today's own board, small: the one picture on the menu that changes. It
   shows what is there and never the way (the owner's rule), so it is the
   board before anything has run. (x,y) is its top left corner, in a box w
   by h; it is centred in it. */
function dayBoard(g,lv,x,y,w,h){
  const face=.2, c=Math.min(w/lv.gw,h/(lv.gh+face)), W=c*lv.gw, H=c*lv.gh;
  x+=(w-W)/2; y+=(h-H-c*face)/2;
  g.save();g.translate(x,y);
  /* the slab: the shade under it, its face of soil, its turf */
  g.fillStyle="rgba(20,30,70,.26)";g.beginPath();g.ellipse(W/2+c*.2,H+c*face+c*.16,W*.52,c*.3,0,0,7);g.fill();
  g.fillStyle="#8a5a34";g.beginPath();rr(g,0,c*.3,W,H-c*.3+c*face,c*.22);g.fill();
  g.fillStyle="#a9713f";g.beginPath();rr(g,0,c*.3,W,H-c*.3+c*face*.5,c*.22);g.fill();
  g.save();g.beginPath();rr(g,0,0,W,H,c*.2);g.clip();
  for(let j=0;j<lv.gh;j++)for(let i=0;i<lv.gw;i++){
    g.save();g.translate(i*c,j*c);g.scale(c/48,c/48);CC_LAND.turf(g,i,j,mgHash);g.restore();
  }
  const rs={x:lv.start.x,y:lv.start.y,dir:lv.start.dir};mgSeed(rs,lv);
  CC_TILES.draw(g,rs,c);
  g.restore();
  for(const [i,j] of lv.cells){
    g.fillStyle="rgba(255,226,140,.34)";g.beginPath();rr(g,(i+.12)*c,(j+.12)*c,c*.76,c*.76,c*.16);g.fill();
    g.strokeStyle="#ffe08a";g.lineWidth=c*.08;g.stroke();
  }
  const put=(ch,i,j,f)=>{const s=sprite(ch,c*f);g.drawImage(s,(i+.5)*c-c*f/2,(j+.46)*c-c*f/2,c*f,c*f);};
  for(const [i,j] of lv.trees||[])put("🌳",i,j,1);
  for(const [i,j] of lv.items||[])put("💎",i,j,.74);
  if(lv.goal)mgFlag(g,(lv.goal[0]+.5)*c,(lv.goal[1]+.5)*c,c,0);
  drawBoardRobot(g,(rs.x+.5)*c,(rs.y+.5)*c,c*.8,rs.dir,ROBOT_COLORS[0],false,0,null);
  g.restore();
}

/* ---------------- where it is found ----------------
   Two doors to one place: the first tile of the Play tab (hub.js), and a
   row on the Today sheet (today.js). */
/* how hard it is, until it is solved; then the stars it was solved with */
function dayMark(date){
  const g=dayGet(date), lv=dayLevel(date);
  return g?starsRow(g.s,"star-row"):ccDiff(lv?lv.diff:1);
}
function daySig(){ const d=dayNow(), g=d&&dayGet(d); return d+"|"+(g?g.s:"")+"|"+(typeof lang!=="undefined"?lang:""); }
function dayRow(){
  const date=dayNow(), lv=date&&dayLevel(date); if(!lv)return null;
  const got=dayGet(date);
  const row=document.createElement("div");row.className="dy-row"+(got?" done":"");
  row.innerHTML='<canvas class="dy-pic" aria-hidden="true"></canvas>'+
    '<div class="td-tx"><b></b><small class="dy-sub"></small></div>';
  row.querySelector("b").textContent=DAY_NAME;
  row.querySelector("small").innerHTML=got?dayMark(date):'<span>The same one for everybody.</span>';
  if(got){
    const s=document.createElement("button");s.type="button";s.className="td-path dy-send";s.textContent="📤";
    s.setAttribute("aria-label","Send to a friend");
    s.addEventListener("click",()=>daySend(date));
    row.appendChild(s);
  }
  const go=document.createElement("button");go.type="button";go.className="td-path dy-go";
  go.appendChild(Object.assign(document.createElement("span"),{textContent:"Play"}));
  go.addEventListener("click",()=>dayPlay(date));
  row.appendChild(go);
  const cv=row.querySelector("canvas"), W=72, H=54, d=Math.min(2.5,window.devicePixelRatio||1);
  cv.width=W*d;cv.height=H*d;
  const draw=()=>{const g=cv.getContext("2d");g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);dayBoard(g,lv,1,1,W-2,H-3);};
  draw();
  if(window.CC_SPRITES&&CC_SPRITES.ready)CC_SPRITES.ready(draw);
  return row;
}
