"use strict";
/* =====================================================================
   🌙 The night shift — a program keeps working while you are away
   ---------------------------------------------------------------------
   The problem (the owner, 2026-12-16): no reason to come back tomorrow.
   The world froze the moment the game closed, so the morning held exactly
   what the evening had left, and a program that ran all day was worth no
   more than the minutes someone watched it.

   So the robots keep going. A robot that was RUNNING its program when the
   game closed (or went to the background) works the night shift: the same
   interpreter, the same world, run quietly when the player comes back, and
   a report says what each robot did, where one got stuck, and offers to
   fix its program. Code is what works while you sleep — that is the point.

   How much: an hour away is a minute of work (NIGHT_WORK), up to the
   night's hours (6 to start, each building of the village adds more:
   NIGHT_BUILD). A morning brings back about what ten minutes of watching
   would, so the session still matters and the night is the bonus that
   makes a good program worth writing well.

   How: the first NIGHT_SAMPLE of work is really simulated, tick by tick,
   with everything that makes noise switched off; the rest is that rate
   carried on. A robot that stopped producing during the sample stays
   stopped (a loop that gets stuck at ten past one is still stuck at
   six), and a robot carrying to a build site stops when the site has all
   it needs — the trap a child should see and fix.

   A site that got everything in the night is the player's in the morning:
   the report says so and is the way to the making of the building
   (village.js villageMake). What goes up by itself is the harbour, and the
   boat that sails (isles.js).
   ===================================================================== */

const NIGHT_H0=6;                         // the night's hours at the start
const NIGHT_BUILD={camp:8,charger:10,forge:12,factory:14,hall:16};
const NIGHT_WORK=60000;                   // ms of work per hour away
const NIGHT_AWAY=20*60000;                // less than this away is not a night
const NIGHT_SAMPLE=4*60000;               // simulated for real
const NIGHT_STUCK=45000;                  // nothing done for this long: stuck
const NIGHT_DT=50;                        // the sample's step, ms
const NIGHT_SLICE=24;                     // ms of real time per slice
const NIGHT_RES=["wood","stone","iron","crystal","water"];

let nightBusy=false;                      // the world step is the night's (loop.js)
let nightFrom=0;                          // when the save on this device was written (save.js)
let nightHid=0;                           // when the game went to the background
let nightWallT=0;                         // during the night: the clock on the wall (village.js)

function nightHours(){
  let h=NIGHT_H0;
  for(const id in NIGHT_BUILD)
    if(NIGHT_BUILD[id]>h&&typeof villageHas==="function"&&villageHas(id))h=NIGHT_BUILD[id];
  return h;
}
/* the robots that will work tonight: running, with something to run */
function nightCrew(){ return robots.filter(r=>r.running&&r.program&&r.program.length); }

/* ---------------- a robot that was running keeps running ----------------
   The save says which robots were running (save.js `run`), and the game
   starts them again where their program starts — no sound, no toast. */
function robotResume(r){
  if(!r||!r.program||!r.program.length)return;
  r.frames=[{blocks:r.program,i:0,reps:1}];r.running=true;r.wait=0;r.path=null;r.blocked=false;
}

/* ---------------- state ----------------
   player.night = {r: the last report, seen}. The report is only drawn
   (robot names by textContent), but a save can come from a file, so it
   is read through this. */
function nightState(){
  let n=player.night;
  if(!n||typeof n!=="object"||Array.isArray(n))n=player.night={};
  if(n.r&&(typeof n.r!=="object"||!Array.isArray(n.r.bots)))n.r=null;
  n.seen=n.seen?1:0;
  return n;
}

/* ---------------- quiet ----------------
   Everything a tick can do to the screen or the speakers, switched off
   while the night runs and back on after. Each is a global function, so
   swapping the window property swaps what every caller gets. */
const NIGHT_MUTE=["sfx","sfxIf","toast","bigToast","confetti","burst","addPop","coinFlash",
  "queueSaleToast","ccFeel","say","robotsCheer","worldNews","updateHud","renderMarket","updateChips","updateFab"];
let nightKept=null;
function nightQuiet(on){
  if(on){
    if(nightKept)return;
    nightKept={};
    for(const k of NIGHT_MUTE)if(typeof window[k]==="function"){nightKept[k]=window[k];window[k]=function(){};}
  }else if(nightKept){
    for(const k in nightKept)window[k]=nightKept[k];
    nightKept=null;
  }
}

/* ---------------- the sample ----------------
   Runs the world for `ms` of work, quietly, and counts, robot by robot,
   what each one gathered and where it took it. `done(stats)` is called
   when the sample is over; it runs in slices so the screen stays alive. */
function nightSnap(){
  const v=typeof villageState==="function"?villageState():{got:{}};
  const jobs={}; for(const J of JOBS)jobs[J.id]=jobsState()[J.id].n;
  return {coins,jobs,stash:Object.assign({},stash),site:Object.assign({},v.got||{}),n:v.n|0};
}
function nightSample(crew,ms,wallOf,done){
  const all=robots.slice(), st=new Map();
  for(const r of crew)st.set(r,{got:{},site:{},bank:{},sold:0,last:0,ended:-1,drops:0,jobs:{}});
  let t=0, xp=0, bonus=0;
  const tick=window.tickRobot, addX=window.addXP;
  /* a robot's every tick, measured: what came into its bag, and where
     what left it went (the build site, the bank, the market) */
  window.tickRobot=function(r){
    const s=st.get(r);
    if(!s){tick(r);return;}
    const inv=Object.assign({},r.inv), a=nightSnap(), was=r.running, bz=bonus;
    tick(r);
    const b=nightSnap();
    let did=false;
    for(const k of NIGHT_RES){
      const d=(r.inv[k]|0)-(inv[k]|0);
      if(d>0){s.got[k]=(s.got[k]||0)+d;did=true;}
    }
    if(b.n===a.n)for(const k of NIGHT_RES){
      const d=(b.site[k]|0)-(a.site[k]|0); if(d>0){s.site[k]=(s.site[k]||0)+d;did=true;s.drops++;}
    }
    for(const k of NIGHT_RES){
      const d=(b.stash[k]|0)-(a.stash[k]|0); if(d>0){s.bank[k]=(s.bank[k]||0)+d;did=true;s.drops++;}
    }
    for(const id in b.jobs){                    // …and what it did at the town's places (jobs.js)
      const d=b.jobs[id]-a.jobs[id]; if(d>0){s.jobs[id]=(s.jobs[id]||0)+d;did=true;}
    }
    /* a level reached on the way pays too, once: it is not a sale, and
       counted as one it would be paid again for every hour of the night */
    const sold=b.coins-a.coins-(bonus-bz);
    if(sold>0){s.sold+=sold;did=true;s.drops++;}
    if(did)s.last=t;
    if(was&&!r.running&&s.ended<0)s.ended=t;
  };
  window.addXP=function(n){ xp+=+n||0; const c=coins, r=addX.apply(this,arguments); bonus+=coins-c; return r; };
  /* only the crew works: a robot standing still tonight stands still */
  const idle=all.filter(r=>!st.has(r)&&r.running);
  for(const r of idle)r.running=false;
  nightBusy=true;
  nightQuiet(true);
  const finish=()=>{
    window.tickRobot=tick; window.addXP=addX; nightWallT=0;
    for(const r of idle)if(r.frames)r.running=true;
    nightQuiet(false);
    nightBusy=false;
    done({st,ms:t,xp});
  };
  const slice=()=>{
    const t0=performance.now();
    try{
      while(t<ms&&performance.now()-t0<NIGHT_SLICE){
        nightWallT=wallOf(t);
        worldStep(NIGHT_DT,true);
        t+=NIGHT_DT;
      }
    }catch(e){ t=ms; }
    if(t<ms){ setTimeout(slice,0); return; }
    finish();
  };
  slice();
}

/* ---------------- the night ----------------
   away: ms the game was closed; from: when it closed. Calls done(report)
   (or done(null) when there was no night). */
function nightRun(away,from,done){
  const crew=nightCrew();
  const H=nightHours(), hrs=Math.min(away/3600000,H);
  const work=Math.round(hrs*NIGHT_WORK);
  const span=hrs*3600000;                  // the part of the absence the robots worked
  const R={at:Date.now(),from,away,hours:Math.round(hrs*10)/10,cap:H,bots:[],idle:[],tot:{},jobs:{},coins:0,built:[]};
  for(const r of robots)if(!crew.includes(r))R.idle.push(r.name);
  if(!crew.length||work<=0){ done(R); return; }
  const sampleMs=Math.min(work,NIGHT_SAMPLE);
  const v0=typeof villageState==="function"?villageState():null;
  const site0=v0&&v0.open&&typeof villageCur==="function"&&villageCur()?villageCur().id:null;
  const lvl0=player.level|0;
  const wall=t=>from+Math.round(t/work*span); // work-time to the clock on the wall
  nightSample(crew,sampleMs,wall,({st,ms,xp})=>{
    const k=ms>0?Math.max(0,(work-ms)/ms):0;   // the rest of the night, as multiples of the sample
    /* who stopped, and why */
    const v=typeof villageState==="function"?villageState():null;
    const cur=v&&v.open&&typeof villageCur==="function"?villageCur():null;
    const left=cur&&typeof villageLeft==="function"?villageLeft(cur):{};
    const rows=[];
    for(const r of crew){
      const s=st.get(r);
      let stop=null;
      if(s.ended>=0){
        stop={t:s.ended,why:"ended"};
      }else if(ms-s.last>=NIGHT_STUCK){
        const full=typeof bagCount==="function"&&bagCount(r)>=r.cap;
        let why="stuck";
        if(full){
          const inBag=NIGHT_RES.filter(x=>(r.inv[x]|0)>0);
          why=cur&&inBag.length&&!inBag.some(x=>left[x]>0)?"site":"bag";
        }else if((r.energy==null?100:r.energy)<10)why="tired";
        /* 🥕 it watered whatever it came to, so nothing ever dried (jobs.js) */
        if(why==="stuck"&&jobOfRobot(r)==="field"&&fsAny(r.program,b=>b.t==="water")&&!fsAny(r.program,b=>jobAsks(b,"bedDry")))why="wet";
        stop={t:s.last,why};
      }
      rows.push({r,s,stop});
    }
    /* the rest of the night, robot by robot, at the rate of the sample.
       What goes to the build site stops when the site has enough of it. */
    const add=(o,kk,n)=>{ if(n>0)o[kk]=(o[kk]||0)+n; };
    const siteRate={};
    for(const x of rows)if(!x.stop)for(const kk in x.s.site)add(siteRate,kk,x.s.site[kk]/ms);
    const fullAt={};                           // work-time when the site had all of a resource
    for(const kk in siteRate){
      const need=left[kk]||0;
      fullAt[kk]=need<=0?ms:ms+need/siteRate[kk];
    }
    /* …and what the town makes for the boat, at the rate of its places */
    const madeRate={};
    for(const x of rows)if(!x.stop)for(const id in x.s.jobs)if(JOB_BY[id].good)add(madeRate,JOB_BY[id].good,x.s.jobs[id]/ms);
    for(const g in madeRate)if(left[g]>0)fullAt[g]=ms+left[g]/madeRate[g];
    let coinsX=0, xpX=0;
    for(const x of rows){
      const s=x.s, out={got:{},site:{},bank:{},sold:s.sold,jobs:Object.assign({},s.jobs)};
      for(const kk in s.got)out.got[kk]=s.got[kk];
      for(const kk in s.site)out.site[kk]=s.site[kk];
      for(const kk in s.bank)out.bank[kk]=s.bank[kk];
      if(!x.stop&&k>0){
        /* a site robot works until the site stops taking what it brings. One
           that takes the rest to the market (or a chest) goes on all night:
           what the site has no use for is sold (fullbag.js). */
        const on=fbEmpties(x.r);
        let until=work, rest=0;
        if(!on)for(const kk in s.site)if(fullAt[kk]!=null&&fullAt[kk]<until)until=fullAt[kk];
        const kr=Math.max(0,(until-ms)/ms);
        for(const kk in s.got)add(out.got,kk,Math.round(s.got[kk]*kr));
        for(const kk in s.site){
          const all=Math.round(s.site[kk]*kr), to=on&&fullAt[kk]!=null?Math.max(0,Math.min(1,(fullAt[kk]-ms)/(until-ms||1))):1;
          add(out.site,kk,Math.round(all*to)); rest+=(all-Math.round(all*to))*priceOf(kk);
        }
        for(const kk in s.bank){const n=Math.round(s.bank[kk]*kr);add(out.bank,kk,n);stash[kk]=(stash[kk]||0)+n;}
        for(const id in s.jobs){const n=Math.round(s.jobs[id]*kr);add(out.jobs,id,n);xpX+=n*2;jobNight(id,n);}
        const c=Math.round(s.sold*kr+rest*(1+skills.trade.lvl*.02)); out.sold+=c; coinsX+=c;
        if(until<work&&Object.keys(s.site).length)x.stop={t:until,why:"site"};
        xpX+=s.sold*kr/2+Object.values(s.got).reduce((a,b)=>a+b,0)*kr*2;
      }
      x.out=out;
    }
    /* the site's share, capped at what it still needs */
    if(cur&&v){
      for(const kk in siteRate){
        const extra=rows.reduce((a,x)=>a+Math.max(0,(x.out.site[kk]||0)-(x.s.site[kk]||0)),0);
        const give=Math.min(left[kk]||0,Math.round(extra));
        if(give>0)v.got[kk]=(v.got[kk]||0)+give;
      }
    }
    coins+=coinsX;
    let collected=0;
    for(const x of rows)for(const kk in x.out.got)collected+=Math.max(0,x.out.got[kk]-(x.s.got[kk]||0));
    if(typeof totals!=="undefined"&&totals){
      totals.collected=(totals.collected||0)+collected;
      totals.earned=(totals.earned||0)+coinsX;
    }
    /* the report */
    for(const x of rows){
      const r=x.r, o=x.out;
      const main=Object.keys(o.got).sort((a,b)=>o.got[b]-o.got[a])[0]||null;
      const sumO=ob=>Object.values(ob).reduce((a,b)=>a+b,0);
      const job=Object.keys(o.jobs).sort((a,b)=>o.jobs[b]-o.jobs[a])[0]||null;
      const to=job?"job":sumO(o.site)>0?"site":o.sold>0?"market":sumO(o.bank)>0?"bank":main?"bag":null;
      R.bots.push({name:r.name,kind:r.kind||"robo",color:r.color,idx:robots.indexOf(r),
        res:job?null:main,job,n:job?o.jobs[job]:main?o.got[main]:0,to,coins:o.sold|0,
        stop:x.stop?{at:wall(x.stop.t),why:x.stop.why}:null});
      for(const kk in o.got)R.tot[kk]=(R.tot[kk]||0)+o.got[kk];
      for(const id in o.jobs)R.jobs[id]=(R.jobs[id]||0)+o.jobs[id];
      R.coins+=o.sold|0;
    }
    /* the site filled tonight: it was ready when its last resource came
       (before anything else can look at the site and call it ready now) */
    if(cur&&v&&typeof villageLeft==="function"&&!Object.keys(villageLeft(cur)).length&&!v.ready&&villageFleetOk(cur)){
      let t=ms;
      for(const kk in fullAt)if(fullAt[kk]>t&&fullAt[kk]<=work)t=fullAt[kk];
      v.ready=Math.min(Date.now(),wall(t));
    }
    /* a site that has everything is a job done, not a robot that failed */
    if(cur&&v&&v.ready){
      R.ready=cur.id;
      for(const b of R.bots)if(b.stop&&b.stop.why==="site")b.stop.why="full";
    }
    if(xpX>0&&typeof addXP==="function")addXP(Math.round(xpX));
    R.lvl=(player.level|0)>lvl0?player.level|0:0;
    R.site=site0;
    done(R);
  });
}

/* ---------------- coming back ----------------
   From the save at boot, or from the background. Anything under
   NIGHT_AWAY is not a night; a clock put back is not one either. */
let nightOn=false;
/* a report is still to come: the save's time is not read yet, or a night
   is being worked out. A building finished by the night waits for it. */
function nightPending(){ return nightOn||!!nightFrom; }
function nightCheck(away,from){
  const r=nightCheck0(away,from);
  if(!r&&!nightOn&&typeof villageCeleFlush==="function")villageCeleFlush();
  return r;
}
function nightCheck0(away,from){
  if(nightOn||!(away>=NIGHT_AWAY)||!isFinite(from))return false;
  if(typeof marketAwake==="function"&&!marketAwake())return false;   // the first lesson has no night
  const crew=nightCrew();
  const due=typeof villageDue==="function"&&villageDue();
  const went=typeof villageNightBuilt!=="undefined"&&villageNightBuilt.length;
  if(!crew.length&&!due&&!went)return false;
  if(siteBot){$("editor").classList.remove("open");planLeave();}      // nobody builds in the dark: its own work is what it did (plans.js)
  nightOn=true;
  nightRun(away,from,R=>{
    /* the buildings whose night has passed go up now (village.js), and
       any that already went up since the game opened. The night is still on
       while they do: it is what puts their cards behind the report. */
    try{ if(typeof villageWake==="function")villageWake(); }finally{ nightOn=false; }
    if(typeof villageNightBuilt!=="undefined")R.built=villageNightBuilt.splice(0);
    if(R.ready&&R.built.some(id=>id===R.ready||(R.ready==="boat"&&id.indexOf("isle:")===0)))R.ready=null;
    const flush=()=>{ if(typeof villageCeleFlush==="function")villageCeleFlush(); };
    if(!R.bots.length&&!R.built.length){ flush(); return; }
    const n=nightState(); n.r=R; n.seen=0;
    if(typeof updateHud==="function")updateHud();
    if(typeof updateChips==="function")updateChips();
    if(typeof saveSoon==="function")saveSoon();
    whenCalm("night:report",()=>{sfx("dawn");nightShow();},Infinity,true,400);
    flush();                             // behind the report, in the order they came
  });
  return true;
}
/* the save on this device was written at nightFrom: boot.js calls this
   once the game has started */
function nightBoot(){
  if(!nightFrom)return;
  const from=nightFrom; nightFrom=0;
  nightCheck(Date.now()-from,from);
}
document.addEventListener("visibilitychange",()=>{
  if(document.hidden){ nightHid=Date.now(); return; }
  const from=nightHid; nightHid=0;
  if(from&&typeof started!=="undefined"&&started)nightCheck(Date.now()-from,from);
});

/* ---------------- the report ----------------
   On the Today sheet (#quests, power.js), at the top, until it has been
   collected. Each word its own element: Hebrew matches whole text nodes. */
const NIGHT_TO={site:"→ build site",boat:"→ the boat",market:"→ market",bank:"→ bank",bag:"kept in its bag"};
const JOB_NIGHT={field:["Vegetables","→ the Field"],yard:["Planks","→ the Sorting Yard"],post:["Letters","→ the Post"]};   // the total's word, the robot's line
const NIGHT_WHY={
  ended:"Its program came to an end. ♾️ Forever keeps it going all night.",
  site:"The build site already had all of what it brought, so its bag stayed full.",
  full:"The build site has everything it needs. Its job is done: give it a new one.",
  fullSell:"The build site has everything it needs. It can sell the rest.",   // with the button that does it (fullbag.js)
  /* ⛵ the same two when the site is the harbour's boat (isles.js) */
  siteBoat:"The boat already had all of what it brought, so its bag stayed full.",
  fullBoat:"The boat is full. Its job is done: give it a new one.",
  fullSellBoat:"The boat is full. It can sell the rest.",
  bag:"Its bag was full, and its program never emptied it.",
  tired:"Its 🔋 battery ran out.",
  wet:"It watered beds that were still wet, so nothing grew. Ask if a bed is dry first.",
  stuck:"It kept trying the same thing, and nothing happened."
};
function nightFresh(){ const n=nightState(); return !!(n.r&&!n.seen); }
/* the time on the wall, the way this device writes it (3:16 AM, 3:16) */
function nightClock(t){
  const d=new Date(t);
  try{ return d.toLocaleTimeString(typeof lang!=="undefined"&&lang==="he"?"he-IL":undefined,{hour:"numeric",minute:"2-digit"}); }
  catch(_){ const two=x=>(x<10?"0":"")+x; return d.getHours()+":"+two(d.getMinutes()); }
}
/* a night's length is said in hours: "23 h 36 min" ran out of the header on a
   360px phone, and nobody asks for the 36 */
function nightAway(ms){
  if(ms>=3*3600000)return Math.round(ms/3600000)+" h";
  const m=Math.round(ms/60000), h=Math.floor(m/60), mm=m%60;
  return h?(mm?h+" h "+mm+" min":h+" h"):mm+" min";
}
function nightGreeting(){
  const h=new Date().getHours();
  return h>=4&&h<12?"Good morning!":"Welcome back!";
}
function nightEl(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
/* the robot's own portrait, still: the same as the Me tab's card */
function nightFace(cv,b){
  if(!cv||typeof drawBoardRobot!=="function")return;
  const S=40, d=Math.min(2,window.devicePixelRatio||1);
  cv.width=S*d; cv.height=S*d;
  const g=cv.getContext("2d"); g.setTransform(d,0,0,d,0,0);
  const r=robots[b.idx]&&robots[b.idx].name===b.name?robots[b.idx]:null;
  const col=typeof safeColor==="function"?safeColor(b.color):(b.color||"#ffb830");
  try{ drawBoardRobot(g,S/2,S*.58,S*.56,"E",col,false,0,r?{hat:r.hat,outfit:r.outfit,shoes:r.shoes}:{},null,b.kind); }catch(_){}
}
function nightReport(el){
  const n=nightState(), R=n.r; if(!R)return;
  const w=nightEl("div","nt-rep");
  /* the buildings that went up: the news of the morning, so first */
  for(const id of R.built||[]){
    const found=typeof isleNight==="function"&&isleNight(id,nightEl); if(found){w.appendChild(found);continue;}
    const s=typeof VILLAGE_BY!=="undefined"&&VILLAGE_BY[id]; if(!s)continue;
    const c=nightEl("div","nt-built");
    c.appendChild(nightEl("span","nt-bem",s.em));
    const m=nightEl("div","nt-mid");
    const t=nightEl("div","nt-nm");
    t.appendChild(nightEl("span",null,"Built overnight:")); t.appendChild(nightEl("span",null,s.name));
    m.appendChild(t);
    m.appendChild(nightEl("div","nt-job",s.perk));
    c.appendChild(m);
    w.appendChild(c);
  }
  /* a site that has everything: the building is made by the player, now or
     from the hour a new one can be (village.js villageCanMake) */
  const rs=R.ready&&typeof VILLAGE_BY!=="undefined"&&VILLAGE_BY[R.ready];
  if(rs&&typeof villageCur==="function"&&villageCur()&&villageCur().id===R.ready){
    const c=nightEl("div","nt-built nt-soon");
    c.appendChild(nightEl("span","nt-bem",rs.em));
    const m=nightEl("div","nt-mid");
    const t=nightEl("div","nt-nm");
    t.appendChild(nightEl("span",null,rs.name)); t.appendChild(nightEl("span",null,"has everything"));
    m.appendChild(t);
    const can=typeof villageCanMake==="function"&&villageCanMake();
    m.appendChild(nightEl("div","nt-job",can?villageMakeSay():"🌙 You can make it from 4 a.m."));
    if(can){
      const go=nightEl("button","nt-fix"); go.type="button"; go.id="ntMake";
      go.appendChild(nightEl("span",null,"🔨")); go.appendChild(nightEl("span",null,villageMade()?"Choose its place":"Make it"));
      go.addEventListener("click",()=>{ nightState().seen=1; if(typeof pwSync==="function")pwSync(); villageMake(); });
      m.appendChild(go);
    }
    c.appendChild(m);
    w.appendChild(c);
  }
  /* the boat filled in the night, and has not sailed yet */
  if(R.ready==="boat"&&typeof villageReady==="function"&&villageReady()){
    const c=nightEl("div","nt-built nt-soon"), q=isleSail(), m=nightEl("div","nt-mid"), t=nightEl("div","nt-nm");
    c.appendChild(nightEl("span","nt-bem",q.em));
    t.appendChild(nightEl("span",null,q.t)); m.appendChild(t); m.appendChild(nightEl("div","nt-job",q.s));
    c.appendChild(m); w.appendChild(c);
  }
  /* what came in, all robots together */
  const tot=nightEl("div","nt-tot");
  const cell=(em,v,lab)=>{
    const c=nightEl("div","nt-cell");
    const b=nightEl("b","nt-v");
    b.appendChild(nightEl("span",null,em)); b.appendChild(nightEl("span",null,"+"+v));
    c.appendChild(b); c.appendChild(nightEl("span","nt-k",lab)); tot.appendChild(c);
  };
  for(const k of NIGHT_RES)if(R.tot[k]>0)cell(RES[k].em,R.tot[k],(typeof VN_NAME!=="undefined"&&VN_NAME[k])||k);
  for(const J of JOBS)if(R.jobs&&R.jobs[J.id]>0)cell(J.em,R.jobs[J.id],JOB_NIGHT[J.id][0]);
  if(R.coins>0)cell("🪙",R.coins,"Coins");
  if(tot.children.length)w.appendChild(tot);
  /* robot by robot */
  if(R.bots.length){
    w.appendChild(nightEl("div","nt-lab","The night shift"));
    const list=nightEl("div","nt-bots");
    for(const b of R.bots){
      const row=nightEl("div","nt-bot"+(b.stop?" stop":""));
      const cv=nightEl("canvas","nt-face"); cv.setAttribute("aria-hidden","true");
      row.appendChild(cv);
      const mid=nightEl("div","nt-mid");
      mid.appendChild(nightEl("div","nt-nm",b.name));
      const job=nightEl("div","nt-job");
      if(b.res){ job.appendChild(nightEl("span",null,RES[b.res]?RES[b.res].em:"")); }
      const sea=R.site==="boat", J=JOB_BY[b.job];
      if(J)job.appendChild(nightEl("span",null,J.em));
      job.appendChild(nightEl("span",null,J?JOB_NIGHT[J.id][1]:b.to?NIGHT_TO[sea&&b.to==="site"?"boat":b.to]:"Nothing to carry"));
      mid.appendChild(job);
      row.appendChild(mid);
      const end=nightEl("div","nt-end");
      const num=nightEl("div","nt-num");
      if(b.res){ num.appendChild(nightEl("span",null,"+"+b.n)); num.appendChild(nightEl("span",null,RES[b.res].em)); }
      else if(J){ num.appendChild(nightEl("span",null,"+"+b.n)); num.appendChild(nightEl("span",null,J.em)); }
      else if(b.coins){ num.appendChild(nightEl("span",null,"+"+b.coins)); num.appendChild(nightEl("span",null,"🪙")); }
      end.appendChild(num);
      const st=nightEl("div","nt-st");
      if(b.stop&&b.stop.why==="full"){ st.classList.add("ok"); st.appendChild(nightEl("span",null,"Done at")); st.appendChild(nightEl("b",null,nightClock(b.stop.at))); }
      else if(b.stop){ st.appendChild(nightEl("span",null,"Stopped at")); st.appendChild(nightEl("b",null,nightClock(b.stop.at))); }
      else st.appendChild(nightEl("span",null,"✅ All night"));
      end.appendChild(st);
      row.appendChild(end);
      list.appendChild(row);
      if(b.stop){
        const why=nightEl("div","nt-why"), sell=fbNight(b), at=b.stop.why+(sell&&b.stop.why==="full"?"Sell":"");
        why.appendChild(nightEl("span",null,(sea&&NIGHT_WHY[at+"Boat"])||NIGHT_WHY[at]||NIGHT_WHY.stuck));
        const fix=nightEl("button","nt-fix"); fix.type="button";
        fix.appendChild(nightEl("span",null,sell?"🏪":"🔧")); fix.appendChild(nightEl("span",null,sell?"Sell the rest":b.stop.why==="full"?"Give it a new job":"Fix the program"));
        /* 🎒 the bag stayed full: the two blocks go in from here (fullbag.js) */
        fix.addEventListener("click",()=>{
          if(!sell){nightFix(b);return;}
          fbFix([sell]); why.innerHTML=""; why.classList.add("ok"); why.setAttribute("role","status");
          why.appendChild(nightEl("span",null,"From now on it sells the rest."));
        });
        why.appendChild(fix);
        list.appendChild(why);
      }
      nightFace(cv,b);
    }
    w.appendChild(list);
  }
  if(R.idle&&R.idle.length){
    const id=nightEl("div","nt-idle");
    id.appendChild(nightEl("span",null,"💤"));
    id.appendChild(nightEl("span",null,"Robots with no program running rested all night. Press ▶ before you go, and they work too."));
    w.appendChild(id);
  }
  const go=nightEl("button","nt-go"); go.type="button";
  go.appendChild(nightEl("span",null,"Collect it all"));
  go.addEventListener("click",nightCollect);
  w.appendChild(go);
  el.appendChild(w);
}
/* the report has been read: the numbers were already in, so this is the
   moment they land — the coins hop, the sound, the sheet's next section */
/* the report is read: back to the world, where anything built overnight
   is waiting to be celebrated (village.js holds it behind the report) */
function nightCollect(){
  const n=nightState(); n.seen=1;
  if(typeof coinFlash==="function")coinFlash();
  if(typeof ccFeel==="function")ccFeel("success");
  if(typeof sfx==="function"){sfx("done");}
  if(typeof saveSoon==="function")saveSoon();
  if(typeof pwSync==="function")pwSync();
  $("quests").classList.remove("open");
  setTimeout(()=>{ if(!$("quests").classList.contains("open")){
    if(typeof powerHead==="function")powerHead();
    if(typeof renderQuests==="function")renderQuests();
  }},420);
}
/* 🔧 straight to that robot's program */
function nightFix(b){
  const i=robots[b.idx]&&robots[b.idx].name===b.name?b.idx:robots.findIndex(r=>r.name===b.name);
  nightState().seen=1;
  $("quests").classList.remove("open");
  if(i>=0)robotCode(i);
}
/* the world's editor, on robot i (Help opens it the same way) */
function robotCode(i){
  selRobot=i;
  if(typeof updateChips==="function")updateChips();
  setTimeout(()=>{ const c=$("codeBtn"); if(c)c.click(); },60);
}
/* the Today sheet with the report on top */
function nightShow(){
  if(typeof powerSheet==="function")powerSheet();
}
