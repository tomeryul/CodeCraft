"use strict";
/* =====================================================================
   The town's places of work: the card, the strip over the program, the bar
   ---------------------------------------------------------------------
   jobs.js has the rules and jobs-map.js the map. What is said here is said in
   two languages in this file ([English, Hebrew], twL), like the building of
   the village (town.js): the sentences are about blocks, and the dictionary
   would take a "red" or a "belt" in them for a word of its own.

   - A tap on a place opens its card, on the village's card (village.js vc…):
     what is done there, how much a minute, who works there, and the way to
     the program.
   - Over the program of a robot that works there stands what the place asks
     and the blocks it still takes, and once they are all in, how it is doing.
     It is advice: it never writes the program without a tap.
   - The bar in the world names a place that just opened, once, and a place
     whose robot stands still.
   ===================================================================== */
const JOB_TXT={
  field:{say:["Water only the beds that are dry.","להשקות רק ערוגות שהתייבשו."],goal:["The Field: water only what is dry","השדה: להשקות רק מה שיבש"],
    unit:["beds watered","ערוגות הושקו"],size:["{0} beds","{0} ערוגות"],
    open:["The Field is open","השדה נפתח"],openHint:["Teach a robot to water what is dry.","מלמדים רובוט להשקות מה שיבש."],
    idle:["The Field is drying out","השדה מתייבש"],idleHint:["{0} beds are waiting for water.","{0} ערוגות מחכות למים."]},
  yard:{say:["Take a plank off the belt and put it in the crate of its colour.","לקחת קרש מהמסוע ולשים בארגז של הצבע שלו."],goal:["The Sorting Yard: each colour in its crate","חצר המיון: כל צבע בארגז שלו"],
    unit:["planks sorted","קרשים מוינו"],size:["{0} colours","{0} צבעים"],
    open:["The Sorting Yard is open","חצר המיון נפתחה"],openHint:["Every plank in the crate of its colour.","כל קרש בארגז של הצבע שלו."],
    idle:["The belt is full of planks","המסוע מלא בקרשים"],idleHint:["Nobody is sorting them now.","אף אחד לא ממיין אותם עכשיו."]},
  post:{say:["Read the number on the letter and take it to that house.","לקרוא את המספר על המכתב ולקחת אותו לבית הזה."],goal:["The Post: each letter to its house","הדואר: כל מכתב לבית שלו"],
    unit:["letters delivered","מכתבים נמסרו"],size:["{0} houses","{0} בתים"],
    open:["The Post is open","הדואר נפתח"],openHint:["Read the number, walk to that house.","קוראים את המספר והולכים לבית."],
    idle:["Letters are waiting","מכתבים מחכים"],idleHint:["Nobody is delivering them now.","אף אחד לא מחלק אותם עכשיו."]}
};
const JOB_UI={
  close:["Close","לסגור"],
  now:["a minute","בדקה"],best:["best minute","דקת השיא"],
  none:["Nobody works here yet.","עוד אין כאן רובוט שעובד."],
  code:["Write its code","לכתוב את הקוד"],fix:["Change the code","לשנות את הקוד"],
  move:["Move it","להעביר מקום"],bigger:["Make it bigger","להגדיל"],
  next:["Next size","הגודל הבא"],folk:["{0} of {1} residents","{0} מתוך {1} תושבים"],coins:["{0} coins","{0} מטבעות"],
  room:["There is no room for it here. Move it first.","אין כאן מספיק מקום. קודם להעביר אותו."],
  grew:["It grew!","המקום גדל!"],
  rate:["Now {0} a minute. Your best: {1}","עכשיו {0} בדקה. השיא שלך: {1}"],
  first:["Everything is in. Run it and watch.","הכול בפנים. להריץ ולהסתכל."],
  other:["The other colours too","גם שאר הצבעים"],numbers:["The number it reads","המספר שהוא קורא"],
  fresh:["Start a new program","להתחיל תוכנית חדשה"],busy:["{0} already has another job.","ל-{0} כבר יש עבודה אחרת."],
  wet:["It watered a bed that was still wet. Ask first: is it dry?","הוא השקה ערוגה רטובה. קודם שואלים: יבש כאן?"],
  crate:["{0} went to the {1} crate. Ask for its colour first.","{0} הלך לארגז ה{1}. קודם שואלים מה הצבע."],
  house:["A letter for house {0} went to house {1}.","מכתב לבית {0} הלך לבית {1}."],
  away:["It was put down in the wrong place.","זה הונח במקום הלא נכון."],
  stop:["{0} stopped.","{0} עצר."]
};
const jobT=(k,...a)=>a.reduce((s,v,i)=>s.replace("{"+i+"}",v),twL(JOB_UI[k]));

/* ---------------- which robot works where ----------------
   A program works at a place when it goes there. jobGoal is a robot the
   player has just sent to one from its card, before it has a block. */
const JOB_WHERE={"next bed":"field",belt:"yard",mailbox:"post"}; for(const c of JOB_COL)JOB_WHERE[c+" crate"]="yard";
/* the place an answer of the picker belongs to: a target's, a question's */
const jobPlaceOf=v=>JOB_WHERE[v]||(v==="bedDry"?"field":String(v).slice(-5)==="Plank"?"yard":null);
const jobGoal=new WeakMap();
function jobOfProg(r){
  for(const b of fsFlat(r.program))if(b.t==="goNear"&&!b.src&&JOB_WHERE[b.opt]&&jobOpen(JOB_WHERE[b.opt]))return JOB_WHERE[b.opt];
  return null;
}
const jobOfRobot=r=>jobOfProg(r)||(jobGoal.has(r)&&jobOpen(jobGoal.get(r))?jobGoal.get(r):null);
const jobCrew=id=>robots.filter(r=>jobOfProg(r)===id);

/* ---------------- the blocks a place takes ----------------
   In the order they run. `ok` is read off the program however it was written:
   a yard that sorts by the number on the plank is as right as one that asks. */
/* does this block ask it, alone or joined to another question? */
function jobAsks(b,c){ let y=false; if(b.cond)condEach(b.cond,q=>{ if(typeof q==="string"&&condBase(q)===c)y=true; }); return y; }
function jobNeeds(id,p){
  const any=f=>fsAny(p,f), to=v=>any(b=>b.t==="goNear"&&!b.src&&b.opt===v), byVar=any(b=>b.t==="goNear"&&!!b.src);
  const asks=c=>any(b=>(b.t==="if"||b.t==="whileLoop")&&jobAsks(b,c));
  const has=t=>any(b=>b.t===t), reads=any(b=>b.t==="read"&&b.src==="held");
  const round=v=>any(b=>fsLoop(b)&&fsAny(b.body,x=>x.t==="goNear"&&x.opt===v));
  if(id==="field")return [
    {t:"forever",ok:any(fsLoop)&&(!to("next bed")||round("next bed"))},{t:"goNear",opt:"next bed",ok:to("next bed")},
    {t:"if",cond:"bedDry",ok:asks("bedDry")},{t:"water",ok:has("water")}];
  if(id==="yard"){
    const n=jobPlot("yard").S.n, cols=JOB_COL.slice(0,n), done=cols.filter(c=>to(c+" crate"));
    const own=reads&&byVar, first=cols.find(c=>asks(c+"Plank"))||done[0]||"red";
    return [
      {t:"forever",ok:any(fsLoop)&&(!to("belt")||round("belt"))},{t:"goNear",opt:"belt",ok:to("belt")},{t:"collect",ok:has("collect")},
      {t:"if",cond:first+"Plank",ok:own||cols.some(c=>asks(c+"Plank"))},{t:"goNear",opt:first+" crate",ok:own||done.length>0},{t:"drop",ok:jobPuts(p)},
      {inside:twL(JOB_UI.other),ok:own||done.length===n}];
  }
  return [
    {t:"forever",ok:any(fsLoop)&&(!to("mailbox")||round("mailbox"))},{t:"goNear",opt:"mailbox",ok:to("mailbox")},{t:"collect",ok:has("collect")},
    {t:"read",ok:reads},{t:"goNear",em:"📦",src:1,ok:byVar},{t:"drop",ok:jobPuts(p)}];
}
/* is what was carried put down, wherever the program carries it? A ⤵️ Drop
   after the walk, in its own row or after the question it stands in. */
function jobPuts(p){
  let n=0, ok=true;
  const look=(l,after)=>{ (l||[]).forEach((b,i)=>{
    const then=after||l.slice(i+1).some(x=>x.t==="drop");
    if(b.t==="goNear"&&(b.src||/ crate$/.test(b.opt))){ n++; if(!then)ok=false; }
    if(b.body){ const on=fsLoop(b)?false:then; look(b.body,on); look(b.els,on); }
  }); };
  look(p,false);
  return n>0?ok:fsAny(p,b=>b.t==="drop");
}
/* where the next block of the list goes: after the one before it that is in,
   or inside that one when it is a loop or a question */
function jobSeat(need,it){
  const p=curList(); let at=null;
  for(const q of need){
    if(q===it)break;
    if(!q.ok||!q.t)continue;
    const f=b=>b.t===q.t&&(!q.opt||b.opt===q.opt)&&(!q.src||!!b.src)&&(!q.cond||jobAsks(b,q.cond))||(q.t==="forever"&&fsLoop(b));
    /* a Drop goes after the question, once for every answer in it */
    if(it.t==="drop"&&q.t==="goNear"&&at&&at.b.t==="if")continue;
    at=fsFind(p,f)||at;
  }
  if(!at)return {owner:null,which:null,i:it.t==="forever"?0:p.length};
  if(at.b.body&&it.t!=="drop")return {owner:at.b.uid,which:"body",i:it.t==="water"||it.opt?at.b.body.length:0};
  return {owner:at.owner,which:at.which,i:at.i+1};
}

/* ---------------- the strip over the program (firststeps.js fsSync) ---------------- */
function jobHere(){
  if(!wedOn()||edTarget!=="main")return null;
  const r=R(), id=r&&jobOfRobot(r); return id?{r,id}:null;
}
/* While the program of a place is written, the place is what stands over it: the
   beds and the crates are what the blocks are about. ▶, and the camera is with
   the robot again (render.js). In world px, the middle of the place. */
let jobEyeAt=-1e9, jobEyeP=null;
function jobEye(r,t){
  if(r.running||!$("editor").classList.contains("open"))return jobEyeP=null;
  if(Math.abs(t-jobEyeAt)>120||!jobEyeP){
    jobEyeAt=t;
    const h=jobHere(), P=h&&h.r===r?jobPlot(h.id):null;
    jobEyeP=P?{x:(P.x+.5)*TILE,y:(P.y+1-P.S.d/2)*TILE-liftOf(P.x,P.y)+16}:null;
  }
  return jobEyeP;
}
/* the last thing that went wrong there, for a moment after it did */
const JOB_SLIP_MS=25000;
function jobSlipText(id){
  const s=jobSlips[id]; if(!s||now-s.t>JOB_SLIP_MS||now<s.t)return "";
  if(s.k==="wet")return jobT("wet");
  if(s.k==="away")return jobT("away");
  return id==="yard"?jobCap(jobT("crate",jobCol(s.a),jobCol(s.b))):jobT("house",s.a,s.b);
}
/* it has a program for something else: more than the first blocks of one for
   this place, a ♾️ still empty or a 🚶 whose place was not picked yet */
const jobBusy=r=>fsFlat(r.program).filter(b=>!b.body).length>1;
function jobStripOf(h){
  const need=jobNeeds(h.id,h.r.program).filter(x=>!x.ok), other=!jobOfProg(h.r)&&jobBusy(h.r);
  const s=jobsState()[h.id], n=jobRate(h.id);
  const line=other||need.length?"":jobSlipText(h.id)||(n||s.best?jobT("rate",n,s.best):jobT("first"));
  return {need,other,line,sig:["job",h.id,robots.indexOf(h.r),other?1:0,line,need.map(x=>(x.t||"in")+(x.opt||x.cond||"")).join(),lang].join("|")};
}
function jobStrip(g,h,S){
  const head=fsHead(JOB_BY[h.id].em,twL(JOB_TXT[h.id].goal)); g.appendChild(head);
  g.classList.toggle("job",true);
  if(S.line){ const l=fsEl("small","fs-sub",S.line); l.setAttribute("role","status"); head.lastChild.appendChild(l); return; }
  const row=fsEl("div","fs-r");
  if(S.other){
    row.appendChild(fsEl("span","fs-say",jobT("busy",h.r.name)));
    const b=fsEl("button","fs-b fs-in"); b.type="button"; b.appendChild(fsEl("span","wl",jobT("fresh")));
    b.addEventListener("click",()=>jobFresh(h.r));
    row.appendChild(b);
  }else{
    const all=jobNeeds(h.id,h.r.program);
    S.need.slice(0,innerWidth<520?3:4).forEach((it,i)=>{      // one row of them
      if(i)row.appendChild(fsEl("i","fs-a"));
      const at=all.find(x=>(x.t||"")===(it.t||"")&&x.opt===it.opt&&x.cond===it.cond);
      const b=fsChip(it,()=>{ if(it.inside)return; const s=jobSeat(all,at),
        el=document.querySelector('#programEl [data-at="'+wedAt(s.owner,s.which,s.i)+'"]'); wedPickAt(s.owner,s.which,s.i,el); });
      row.appendChild(b);
    });
  }
  g.appendChild(row);
}
function jobFresh(r){
  if(r.running)stopRobot(r);
  pushUndo(r); r.program.length=0; selBlock=null; elseSel=null;
  if(typeof sfx==="function")sfx("pick");
  renderProgram();renderPy();updateUndoBtns();updateHud();saveSoon();
}

/* ---------------- the card ---------------- */
/* a picture of the place, painted once a card */
function jobPicTo(cv,id){
  const g=cv.getContext("2d"), k=cv.width/60; g.setTransform(k,0,0,k,0,0); g.clearRect(0,0,60,60);
  const pic=(n,x,y,s)=>{const c=CC_JOBS.get(n); if(c)g.drawImage(c,x-c.lw*s/2,y-c.lh*s/2,c.lw*s,c.lh*s);};
  if(id==="field"){pic("bedwet",30,38,.9);pic("plant0",30,23,.95);}
  else if(id==="yard"){pic("crate1",30,34,.98);}
  else pic("mail",31,31,.98);
}
function jobStat(v,l){ return '<div class="jb-n"><b data-n>'+v+'</b><small>'+l+'</small></div>'; }
function jobCardHTML(id){
  const T=JOB_TXT[id], s=jobsState()[id], crew=jobCrew(id), nx=jobNext(id);
  let h='<div class="vc-head jb" translate="no"><canvas class="jb-ic" width="132" height="132" aria-hidden="true"></canvas>'+
    '<div class="vil-hd"><b id="vcName">'+twL(TOWN_SAY[id].name)+'</b><small>'+twL(T.say)+'</small></div>'+
    '<button type="button" class="vc-x" data-act="x" aria-label="'+jobT("close")+'">✕</button></div>';
  h+='<div class="jb-ns jb" translate="no">'+jobStat(jobRate(id),jobT("now"))+jobStat(s.best,jobT("best"))+jobStat(hudNum(s.n),twL(T.unit))+'</div>';
  const slip=crew.length?jobSlipText(id):"";
  h+='<div class="jb-crew jb" translate="no">'+(crew.length?crew.slice(0,5).map(r=>
      '<button type="button" class="jb-who" data-act="who-'+robots.indexOf(r)+'"><i></i><span>'+esc(r.name)+'</span></button>').join(""):
      '<small>'+jobT("none")+'</small>')+(slip?'<small class="jb-slip">'+slip+'</small>':'')+'</div>';
  h+='<div class="vil-btns jb" translate="no"><button type="button" class="vc-btn main" data-act="code">'+jobT(crew.length?"fix":"code")+'</button>'+
     '<button type="button" class="vc-btn" data-act="move">'+jobT("move")+'</button></div>';
  if(nx){
    const L=JOB_BY[id].lv[s.lv+1], n=id==="field"?L.cols.length*L.d:L.n;
    h+='<div class="jb-grow jb" translate="no"><div class="vil-hd"><b>'+jobT("next")+': '+twL(T.size).replace("{0}",n)+'</b>'+
       '<small class="jb-folk">'+jobT("folk",Math.min(jobFolk(),nx.folk),nx.folk)+'</small></div>'+
       '<button type="button" class="vc-btn jb-buy" data-act="grow"'+(nx.ok?'':' disabled')+' aria-label="'+jobT("bigger")+', '+jobT("coins",hudNum(nx.cost))+'">'+
       '<span>'+jobT("bigger")+'</span><span class="jb-cost"><span aria-hidden="true">🪙</span> <span>'+hudNum(nx.cost)+'</span></span></button></div>';
  }
  return h;
}
function jobCardShape(id){
  const s=jobsState()[id], nx=jobNext(id);
  return ["job",id,s.lv,jobCrew(id).map(r=>r.name+r.color+(r.hat||"")+(r.outfit||"")).join(),jobSlipText(id),nx?(nx.ok?1:0)+"/"+Math.min(jobFolk(),nx.folk):"",lang].join("|");
}
/* the numbers, in place; the pictures, when they are new */
function jobCardFill(el,id){
  const s=jobsState()[id], v=[jobRate(id),s.best,hudNum(s.n)];
  el.querySelectorAll("[data-n]").forEach((b,i)=>{ const t=String(v[i]); if(b.textContent!==t)b.textContent=t; });
  const cv=el.querySelector(".jb-ic");
  if(cv&&!cv.dataset.on){
    const go=()=>{ jobPicTo(cv,id); };
    cv.dataset.on=1; if(CC_JOBS.ready(go))go();
  }
  el.querySelectorAll(".jb-who").forEach(b=>{
    const i=b.firstChild; if(!i.firstChild)i.appendChild(wedFace(robots[+b.dataset.act.slice(4)]));
  });
}
const JOB_FAR=6;
function jobCardAct(id,a){
  if(a==="grow"){
    const was=jobPlot(id), why=jobGrow(id);
    if(!why){
      villageCardClose(); const P=jobPlot(id);
      townDust(P.x,P.y); burst(P.x,P.y-1,"sparkle");
      sfx("build"); if(typeof ccFeel==="function")ccFeel("success"); toast(JOB_BY[id].em+" "+jobT("grew"));
      /* no room for it there: the player sees where it went, and may choose */
      if(Math.abs(P.x-was.x)+Math.abs(P.y-was.y)>JOB_FAR)townPlace("move",id);
    }else if(why==="room")toast(jobT("room"));
    return;
  }
  villageCardClose();
  if(a==="move")townPlace("move",id);
  else if(a==="code")jobCode(id);
  else if(a.slice(0,4)==="who-")jobCode(id,robots[+a.slice(4)]);
}
/* The program of whoever works there; else of the robot in view if it has
   nothing to do, of one that has not, or of the robot in view. */
function jobCode(id,r){
  r=r||jobCrew(id)[0]||(R()&&!R().program.length?R():null)||robots.find(q=>!q.program.length)||R(); if(!r)return;
  jobGoal.set(r,id); jobsState()[id].hi=1;
  selRobot=Math.max(0,robots.indexOf(r)); selBlock=null; elseSel=null; follow=true;
  if(typeof navHome==="function"&&document.querySelector(".sheet.open:not(#editor),#shopWrap.open"))navHome();
  $("editor").classList.add("open");
  updateChips();updateHud();updateFab();updateUndoBtns();
  if(typeof setTab==="function")setTab("blocks");
  renderProgram();renderPy();
  fsSync();
}

/* ---------------- the bar in the world ----------------
   A place that opened is named until its card has been seen; one that has
   been worked and whose robot now stands still says so. Both come before what
   the next building needs, and after the journey's own steps. */
const JOB_IDLE_MS=45000;
const jobIdleAt={};
function jobStep(){
  for(const P of jobsHere()){
    const s=jobsState()[P.id], T=JOB_TXT[P.id], em=JOB_BY[P.id].em, go=()=>{ s.hi=1; saveSoon(); villageCardOpen("job:"+P.id,"journey"); };
    if(!s.hi&&!s.n)return {id:"job-"+P.id,em,title:twL(T.open),hint:twL(T.openHint),go};
    const crew=jobCrew(P.id);
    if(!crew.length||crew.some(r=>r.running)){jobIdleAt[P.id]=0;continue;}
    if(!jobIdleAt[P.id]||jobIdleAt[P.id]>now)jobIdleAt[P.id]=now;
    if(s.n<10||now-jobIdleAt[P.id]<JOB_IDLE_MS)continue;
    const dry=P.id==="field"?P.S.beds.filter(q=>jobDry(objects.get(key(P.x+q.dx,P.y+q.dy)))).length:0;
    if(P.id==="field"&&dry<3)continue;
    return {id:"job-"+P.id,em,title:twL(T.idle),hint:twL(T.idleHint).replace("{0}",dry)+" "+jobT("stop",crew[0].name),go};
  }
  return null;
}
const _jobNext=window.journeyNext;
window.journeyNext=function(){
  const s=_jobNext.apply(this,arguments);
  if(s&&s.id!=="village")return s;
  if(villageReady()&&villageCanMake())return s;                  // a building to make is the good news
  return jobStep()||s;
};

/* ---------------- what a building opens ----------------
   A line on its cards (power.js powerGiftHTML), and one card for a town that
   stood before there was any work in it. */
function jobGiftHTML(vill){
  const J=JOBS.find(j=>j.vill===vill); if(!J)return "";
  return '<div class="pw-gl"><span class="pw-gk">Opens</span><span class="pw-gv jb" translate="no"><span aria-hidden="true">'+J.em+'</span> <span>'+twL(TOWN_SAY[J.id].name)+'</span></span></div>';
}
const JOB_NEW={kick:["YOUR TOWN WORKS","העיר שלך עובדת"],title:["New places for your robots","מקומות עבודה לרובוטים"],
  line:["Every place needs a different program. Its sign says how much gets done in a minute.","כל מקום צריך תוכנית אחרת. השלט אומר כמה נעשה בדקה."],go:["Show me","להראות לי"]};
function jobsNews(){
  const st=jobsState(); if(st.hi||!jobsHere().length)return;
  st.hi=1; saveSoon();
  if(jobsHere().length>1)for(const P of jobsHere())if(P.id!=="field")st[P.id].hi=1;           // the card names them all: the bar one
  if(villageCount()<2&&!jobsState()[jobsHere()[0].id].n&&jobsHere().length<2)return;       // a new town: its building's own card says it
  villageCele(false,"jobs:new",()=>{
    if(!window.CC_EXTRAS||!jobsHere().length)return;
    if(typeof sfx==="function")sfx("level");
    CC_EXTRAS.celebrate("🥕",twL(JOB_NEW.kick),twL(JOB_NEW.title),
      '<span class="jb" translate="no">'+twL(JOB_NEW.line)+'</span><span class="jb-new jb" translate="no">'+jobsHere().slice().sort((a,b)=>JOBS.indexOf(JOB_BY[a.id])-JOBS.indexOf(JOB_BY[b.id]))
        .map(P=>'<span class="isl-blk"><span aria-hidden="true">'+JOB_BY[P.id].em+'</span> <span>'+twL(TOWN_SAY[P.id].name)+'</span></span>').join("")+'</span>',
      twL(JOB_NEW.go),{onClose:why=>{ if(why==="cta")setTimeout(()=>villageCardOpen("job:"+JOBS.find(J=>jobOpen(J.id)).id),300); }});
  });
}
const _jobUpdateHud=window.updateHud;
window.updateHud=function(){
  const r=_jobUpdateHud.apply(this,arguments);
  try{ if(started&&!mgState)jobsNews(); }catch(_){}
  return r;
};
