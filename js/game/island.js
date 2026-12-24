"use strict";
/* =====================================================================
   🏝️ The Island Path — the chapters, as one road
   ---------------------------------------------------------------------
   The Puzzle Chapters were seven cards, all open, in a list: a child could
   start anywhere and nothing said where they were or what came next. The
   owner picked two directions together (2026-12-16): the night shift
   (night.js) and this — a path of stops on an island, the shape every
   game a child already knows uses for "how far have I come".

   THE PATH is the 59 chapter levels in order, one REGION per chapter.
   Stops are taken in order: the next stop glows with your robot on it,
   stops behind you are green with their stars, stops ahead wait. A stop
   behind you can always be played again — a better program is a new star,
   and a new star is a stop for today (today.js).

   THE WORLD OPENS THE PATH, AND THE PATH TEACHES THE WORLD. Each region
   after the first opens when the robots build the next building of the
   village (ISL_GATE) — and the buildings take a night each (village.js).
   The path teaches the robots things they can then do in the open world
   (ISL_TEACH): The Machine → 🤝 teamwork, Errands → 🧭 smart blocks, and
   from Algorithms on one block at a time, after the stop where it was used:
   nobody is handed ten new blocks at once. Code you learn on the path makes
   the night shift better; the town you build opens more path.

   A save keeps what it played: a region with a stop already solved is
   open whatever was built, and a block the world already gave stays.
   ===================================================================== */

/* the building that opens each region (the first needs only the Academy) */
const ISL_GATE={gap:"camp",keys:"sawmill",machine:"charger",errands:"forge",bugs:"factory",algo:"hall"};
/* what the robots in the world learn on the road, in its order (shop.js
   checkUnlocks): after stop `n` of a region, or after all of it */
const ISL_TEACH=[
  {ab:"team",id:"machine"},{ab:"smart",id:"errands"},
  {ab:"read",id:"algo",n:1},{ab:"vars",id:"algo",n:2},{ab:"funcs",id:"algo",n:6},
  {ab:"calc",id:"numbers",n:2},{ab:"andor",id:"numbers",n:4},{ab:"brk",id:"numbers",n:6},
  {ab:"lists",id:"lists",n:3}];
const ISL_ABIL={
  team :{em:"🤝",name:"Teamwork",cat:"team",types:["broadcast","goTo","give"],
         line:"Your robots can share the work: one finds the spot, and the whole fleet goes there."},
  smart:{em:"🧭",name:"Smart blocks",cat:"smart",types:["goHome","sellAll","bankAll"],
         line:"Go Home, Sell All and Bank All: one block for a whole errand."},
  read :{em:"📖",name:"Read",cat:"vars",types:["read"],
         line:"Your robots can find things out: how far the nearest tree is, how much is in the bag or the bank, and what the market pays."},
  vars :{em:"🧠",name:"Memory",cat:"vars",types:["setVar","changeVar","countLoop"],
         line:"Your robots can remember and count: put a number in a box, change it, and use it anywhere."},
  funcs:{em:"🔧",name:"Functions",cat:"funcs",types:["call","ret"],
         line:"Write a job once, give it a name, and call it as often as you need."},
  calc :{em:"🧮",name:"Work Out",cat:"vars",types:["calc"],
         line:"Your robots can do sums: add, take away, times, share out, and what is left over."},
  andor:{em:"🔗",name:"And / Or",cat:"logic",types:["andor"],
         line:"Two questions in one: tap ＋ and beside a question. And comparing can say ≥ and ≤."},
  brk  :{em:"🛑",name:"Stop Loop",cat:"loops",types:["brk"],
         line:"Found it? A robot can leave a loop in the middle and go on with the next block."},
  lists:{em:"📋",name:"Lists",cat:"lists",types:["listNew","listAdd","listGet","eachLoop"],
         line:"One box that holds many things, in order: add to it, look in it, go over all of it."}
};
const islTeach=ab=>ISL_TEACH.find(t=>t.ab===ab);
/* where a stop sits across the map, for stop i: a road that winds */
const ISL_X=[.5,.24,.42,.76,.58,.26,.5,.78];
const ISL_STEP=78, ISL_TOP=44;

/* ---------------- what is done, open, next ---------------- */
function islKey(pack,i){ return "pack_"+pack.id+"_"+i; }
function islStopDone(pack,i){
  if(typeof puzzleDone==="function"&&puzzleDone(pack))return true;
  return !!(player.stars&&player.stars[islKey(pack,i)]>0);
}
function islRegionDone(pack){
  if(typeof puzzleDone==="function"&&puzzleDone(pack))return true;
  return pack.stages.every((s,i)=>islStopDone(pack,i));
}
function islStarted(pack){ return pack.stages.some((s,i)=>islStopDone(pack,i)); }
/* why a region is shut, or null when it is open:
   {why:"academy"} | {why:"before", pack} | {why:"build", b} */
function islShut(pack){
  if(islStarted(pack))return null;                    // a save keeps what it played
  if(typeof todayOn==="function"&&!todayOn())return {why:"academy"};
  /* the one before it on the road. A region beside the road (`side`: the
     Toolbox) keeps nobody waiting, and is open to whoever is past it already */
  let k=PUZZLE_PACKS.indexOf(pack)-1;
  while(k>0&&PUZZLE_PACKS[k].side)k--;
  if(k>=0&&!islRegionDone(PUZZLE_PACKS[k])&&!(pack.side&&PUZZLE_PACKS.slice(k+2).some(islStarted)))
    return {why:"before",pack:PUZZLE_PACKS[k]};
  const b=ISL_GATE[pack.id];
  if(b&&!(typeof villageHas==="function"&&villageHas(b)))
    return {why:"build",b:typeof VILLAGE_BY!=="undefined"?VILLAGE_BY[b]:{em:"🏗️",name:b}};
  return null;
}
/* the next stop: [pack, i], or null when the whole path is walked or shut.
   The big island first, then the ones the boat found, in the order it did
   (isles.js); any of them can be walked at any time. */
function islNext(){
  const first=p=>{ const i=p.stages.findIndex((s,j)=>!islStopDone(p,j)); return i<0?null:[p,i]; };
  for(const p of PUZZLE_PACKS){
    if(islRegionDone(p))continue;
    if(islShut(p))break;
    return first(p);
  }
  if(typeof isleOpenList==="function")for(const k of isleOpenList()){ const n=first(islePack(k)); if(n)return n; }
  return null;
}
/* can stop i of this region be played now? */
function islPlayable(pack,i){
  if(islStopDone(pack,i))return true;
  if(islShut(pack))return false;
  return pack.stages.findIndex((s,j)=>!islStopDone(pack,j))===i;
}
function islCount(){
  let n=0,all=0;
  for(const p of PUZZLE_PACKS){ all+=p.stages.length; p.stages.forEach((s,i)=>{if(islStopDone(p,i))n++;}); }
  /* a finished island is six stops without making its boards to count them */
  if(typeof islesState==="function")islesState().list.forEach((q,k)=>{
    if(!isleLand(k))return;
    all+=CC_ISLEGEN.STOPS;
    for(let i=0;i<CC_ISLEGEN.STOPS;i++)if(isleDone(k)||starsGet("pack_isle"+(k+1)+"_"+i)>0)n++;
  });
  return [n,all];
}

/* ---------------- the page ----------------
   One section of the Projects sheet (#projList), shown by the "puzzles"
   page (hub.js). Every word its own element: Hebrew matches whole text
   nodes. The road is an SVG; the stops are buttons over it, so a finger
   and VoiceOver both find them. */
function islEl(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
function renderIsland(el){
  const sec=islEl("div","isl-sec");
  /* today's three, at the top of the road */
  if(typeof todayOn==="function"&&todayOn()){
    const n=typeof todayStops==="function"?todayStops():0, G=typeof TODAY_GOAL!=="undefined"?TODAY_GOAL:3;
    const t=islEl("div","isl-today"+(n>=G?" done":""));
    t.appendChild(islEl("b","isl-tk","Today"));
    const bx=islEl("span","td-boxes"); bx.setAttribute("aria-hidden","true");
    for(let i=0;i<G;i++){const b=islEl("span","td-box"+(i<n?" on":""),i<n?"✓":null);bx.appendChild(b);}
    t.appendChild(bx);
    const c=islEl("span","isl-tn");
    c.appendChild(islEl("span",null,Math.min(n,G)+" of "+G)); c.appendChild(islEl("span",null,"stops"));
    t.appendChild(c);
    sec.appendChild(t);
  }else{
    const a=islEl("div","isl-today isl-acad");
    a.appendChild(islEl("span",null,"🎓"));
    a.appendChild(islEl("span",null,"The path starts after the Academy's six basic lessons."));
    sec.appendChild(a);
  }
  /* one road at a time: the big island's, or one the boat found (isles.js) */
  if(typeof isleStrip==="function")isleStrip(sec);
  const next=islNext(), own=typeof isleShown==="function"?isleShown():null;
  if(own)sec.appendChild(islRegion(own,own.isle,own.stages.map((s,i)=>[own,i]).find(n=>!islStopDone(n[0],n[1]))||null));
  else{
    PUZZLE_PACKS.forEach((p,k)=>sec.appendChild(islRegion(p,k,next)));
    const end=islEl("div","isl-end");
    end.appendChild(islEl("span","isl-eem","⛵"));
    end.appendChild(islEl("span",null,typeof isleMore==="function"?isleMore():""));
    sec.appendChild(end);
  }
  el.appendChild(sec);
  requestAnimationFrame(()=>islFaces(sec));
}
function islRegion(p,k,next){
  const done=islRegionDone(p), shut=islShut(p);
  const isle=p.isle!=null;                            // a whole island of its own (isles.js)
  const reg=islEl("div","isl-reg"+(done?" done":shut?" shut":" open")+(isle?" isle":""));
  reg.dataset.pack=isle?"isle-"+p.land:p.id;
  /* the region's name, its stars, and what it teaches */
  const hd=islEl("div","isl-rh");
  const pill=islEl("span","isl-rn");
  pill.appendChild(islEl("span",null,isle?"Island":"Region")); pill.appendChild(islEl("span",null,String(k+1)));
  hd.appendChild(pill);
  const nm=islEl("b","isl-rt");
  nm.appendChild(islEl("span","isl-rem",p.em)); nm.appendChild(islEl("span",null,p.name));
  hd.appendChild(nm);
  const won=typeof starsOf==="function"?starsOf(p):null;
  if(won){
    const s=islEl("span","star-sum");
    s.setAttribute("role","img"); s.setAttribute("aria-label",won[0]+" of "+won[1]+" stars");
    s.innerHTML='<i class="star on"></i>'; s.appendChild(document.createTextNode(won[0]+"/"+won[1]));
    hd.appendChild(s);
  }
  reg.appendChild(hd);
  const teach=ISL_TEACH.filter(t=>t.id===p.id);
  if(teach.length){
    const t=islEl("div","isl-teach"+(done?" got":""));
    t.appendChild(islEl("span","isl-tl",done?"Your robots learned:":"Teaches your robots:"));
    for(const k of teach){
      const ab=ISL_ABIL[k.ab], c=islEl("span","isl-abil"+(islTaught(k.ab)?" got":""));
      c.appendChild(islEl("span",null,ab.em)); c.appendChild(islEl("span",null,ab.name));
      t.appendChild(c);
    }
    reg.appendChild(t);
  }
  /* the road */
  const n=p.stages.length, H=ISL_TOP+n*ISL_STEP+30;
  const map=islEl("div","isl-map"); map.style.height=H+"px";
  const pts=[];
  for(let i=0;i<=n;i++)pts.push([ISL_X[(i+k*3)%ISL_X.length],ISL_TOP+i*ISL_STEP]);
  map.innerHTML='<canvas class="isl-land" aria-hidden="true"></canvas>'+islRoad(pts,H);
  map.firstChild._pts=pts;
  const nx=next&&next[0]===p?next[1]:-1;
  p.stages.forEach((s,i)=>{
    const d=islStopDone(p,i), cur=i===nx, can=islPlayable(p,i);
    const b=islEl("button","isl-stop"+(d?" done":cur?" now":" later"));
    b.type="button";
    b.style.left=(pts[i][0]*100)+"%"; b.style.top=pts[i][1]+"px";
    b.dataset.i=String(i);
    b.setAttribute("aria-label",s.name+" — Level "+(i+1));
    if(d){
      b.appendChild(islEl("span","isl-ok","✓"));
      const k2=typeof starsGet==="function"?starsGet(islKey(p,i)):0;
      const m=islEl("i","star-mini"); m.setAttribute("aria-hidden","true");
      m.innerHTML='<i class="star'+(k2>0?" on":"")+'"></i><i class="star'+(k2>1?" on":"")+'"></i><i class="star'+(k2>2?" on":"")+'"></i>';
      b.appendChild(m);
    }else if(cur){
      const cv=islEl("canvas","isl-bot"); cv.setAttribute("aria-hidden","true"); b.appendChild(cv);
    }else b.appendChild(islEl("span","isl-num",String(i+1)));
    if(!can)b.setAttribute("aria-disabled","true");
    b.addEventListener("click",()=>islTap(p,i));
    map.appendChild(b);
    if(cur){
      const tag=islEl("button","isl-tag"+(pts[i][0]>.55?" left":"")); tag.type="button";
      tag.style.left=(pts[i][0]*100)+"%"; tag.style.top=pts[i][1]+"px";
      const nm2=islEl("b",null); nm2.appendChild(islEl("span",null,s.em)); nm2.appendChild(islEl("span",null,s.name));
      tag.appendChild(nm2);
      tag.appendChild(islEl("small",null,"Next stop ›"));
      tag.addEventListener("click",()=>islTap(p,i));
      map.appendChild(tag);
    }
  });
  /* the region's end: a trophy once it is all done. An island's is its
     souvenir, a shape in the mist until the road has been walked. */
  const e=islEl("span","isl-goal"+(done?" done":"")+(isle?" isl-gift":""),isle?null:done?"🏆":"🏁");
  if(isle)e.innerHTML=isleGiftHTML(p.land,!done);
  e.setAttribute("aria-hidden","true");
  e.style.left=(pts[n][0]*100)+"%"; e.style.top=pts[n][1]+"px";
  map.appendChild(e);
  reg.appendChild(map);
  /* a shut region says why, and the way there */
  if(shut){
    const v=islEl("div","isl-lock");
    v.appendChild(islEl("span","isl-lic","🔒"));
    if(shut.why==="build"){
      const l=islEl("div","isl-lt");
      l.appendChild(islEl("span",null,"Opens when your robots build"));
      const bb=islEl("b","isl-bld"); bb.appendChild(islEl("span",null,shut.b.em)); bb.appendChild(islEl("span",null,shut.b.name));
      l.appendChild(bb);
      v.appendChild(l);
      const go=islEl("button","isl-go"); go.type="button";
      go.appendChild(islEl("span",null,"🏘️")); go.appendChild(islEl("span",null,"To the village"));
      go.addEventListener("click",()=>islToVillage());
      v.appendChild(go);
    }else if(shut.why==="before"){
      const l=islEl("div","isl-lt");
      l.appendChild(islEl("span",null,"First finish"));
      const bb=islEl("b","isl-bld"); bb.appendChild(islEl("span",null,shut.pack.em)); bb.appendChild(islEl("span",null,shut.pack.name));
      l.appendChild(bb);
      v.appendChild(l);
    }else{
      v.appendChild(islEl("div","isl-lt","Finish the Academy first."));
    }
    reg.appendChild(v);
  }
  return reg;
}
/* the road under the stops: sand, and a dashed line along it */
function islRoad(pts,H){
  const W=340;
  let d="M"+(pts[0][0]*W)+" "+pts[0][1];
  for(let i=1;i<pts.length;i++){
    const x0=pts[i-1][0]*W,y0=pts[i-1][1],x1=pts[i][0]*W,y1=pts[i][1],ym=(y0+y1)/2;
    d+=" C"+x0+" "+ym+" "+x1+" "+ym+" "+x1+" "+y1;
  }
  return '<svg class="isl-road" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true">'+
    '<path d="'+d+'" class="isl-sand"/><path d="'+d+'" class="isl-dash"/></svg>';
}
/* The land under each road (scene-art.js). The regions in view first, at
   once; the rest one at a time when nothing else is going on, so opening
   the page costs one picture and not seven. */
function islLands(sec){
  if(!window.CC_SCENE)return;
  const list=[...sec.querySelectorAll("canvas.isl-land")];
  const one=cv=>{
    const m=cv.parentNode, w=m.clientWidth, h=m.clientHeight; if(!w||!cv.isConnected)return;
    CC_SCENE.region(cv,m.closest(".isl-reg").dataset.pack,w,h,cv._pts.map(p=>[p[0]*w,p[1]]));
    m.classList.add("painted");
  };
  const later=[];
  for(const cv of list){const r=cv.getBoundingClientRect(); if(r.width&&r.top<innerHeight+80&&r.bottom>-80)one(cv);else later.push(cv);}
  const idle=window.requestIdleCallback?f=>requestIdleCallback(f,{timeout:900}):f=>setTimeout(f,80);
  const next=()=>{const cv=later.shift();if(!cv||!sec.isConnected)return;one(cv);idle(next);};
  if(later.length)idle(next);
}
/* the robot standing on the next stop: the one you play as */
function islFaces(sec){
  islLands(sec);
  const r=(typeof styleRobot==="function"&&styleRobot())||robots[selRobot]||robots[0];
  if(!r||typeof drawBoardRobot!=="function")return;
  for(const cv of sec.querySelectorAll("canvas.isl-bot")){
    const S=46, d=Math.min(2,window.devicePixelRatio||1);
    cv.width=S*d; cv.height=S*d;
    const g=cv.getContext("2d"); g.setTransform(d,0,0,d,0,0);
    const col=typeof safeColor==="function"?safeColor(r.color):(r.color||"#ffb830");
    try{ drawBoardRobot(g,S/2,S*.56,S*.54,"E",col,false,0,{hat:r.hat,outfit:r.outfit,shoes:r.shoes},null,r.kind); }catch(_){}
  }
}
/* the next stop in view when the page opens (not when Back returns to it) */
function islFocus(){
  const pl=$("projList"), c=pl&&pl.querySelector(".isl-stop.now");
  if(!c)return;
  const pr=pl.getBoundingClientRect(), cr=c.getBoundingClientRect();
  /* in sight from the top of the page, or from the strip of islands (isles.js):
     then that is what to show, not a strip cut in half */
  const y=pl.scrollTop+cr.top-pr.top, strip=pl.querySelector(".isle-strip");
  const tops=[0]; if(strip)tops.push(pl.scrollTop+strip.getBoundingClientRect().top-pr.top-8);
  const top=tops.find(t=>y+cr.height+14<t+pr.height);
  pl.scrollTop=top!=null?top:Math.max(0,y-pr.height*.42);
}
function islToVillage(){
  if(typeof hubPage==="function")hubPage("village");
}
function islTap(p,i){
  if(islPlayable(p,i)){
    if(typeof sfx==="function")sfx("tap");
    $("projects").classList.remove("open");
    packEnter(p,i);
    return;
  }
  if(typeof sfx==="function")sfx("locked");
  const shut=islShut(p);
  if(shut&&shut.why==="build"&&typeof pwOpen==="function"){
    pwOpen(c=>{
      c.appendChild(pwEl("div","pw-ic",p.em));
      c.appendChild(pwEl("div","pw-kick","Opens with a building"));
      c.appendChild(pwEl("div","pw-title",p.name));
      const row=pwEl("div","pw-bld");
      row.appendChild(pwEl("span","pw-bem",shut.b.em)); row.appendChild(pwEl("b","pw-bnm",shut.b.name));
      c.appendChild(row);
      c.appendChild(pwEl("p","pw-how","Every building your robots finish opens the next part of the island. Buildings go up overnight."));
      const bs=pwEl("div","pw-btns");
      pwBtn(bs,"pw-go","🏘️","To the village",islToVillage);
      c.appendChild(bs);
    },p.name);
    return;
  }
  toast(shut&&shut.why==="before"?"🏝️ First finish "+shut.pack.name+".":
    shut?"🎓 The path starts after the Academy.":"🏝️ One stop at a time: solve the glowing stop first.");
}

/* ---------------- a region teaches the world ----------------
   shop.js checkUnlocks asks islTaught(); when a block arrives this way the
   moment is a card, not a toast: what the robots can do now, the blocks
   themselves, and a way to go and try it. */
const islHallRead=()=>typeof villageHas==="function"&&villageHas("hall");
function islTaught(ab){
  const t=islTeach(ab), p=t&&typeof puzzlePack==="function"&&puzzlePack(t.id);
  if(!p)return false;
  /* 📖 Read comes with the Town Hall too: that is what opens the region */
  if(ab==="read"&&islHallRead())return true;
  return t.n?p.stages.filter((s,i)=>islStopDone(p,i)).length>=t.n:islRegionDone(p);
}
function islLearned(ab){
  const A=ISL_ABIL[ab]; if(!A)return;
  const t=islTeach(ab), p=t&&puzzlePack(t.id), st=p&&t.n?p.stages[t.n-1]:p;
  const from=ab==="read"&&islHallRead()?["You built","🏛️","Town Hall"]:st?[t.n?"You solved":"You finished",st.em,st.name]:null;
  whenCalm("learned:"+ab,()=>{
    if(typeof confetti==="function")confetti();
    if(typeof sfx==="function"){sfx("level");}
    const chips=A.types.map(t=>{const D=DEFS[t]||FEATS[t]||{ic:"",lbl:t};
      return '<span class="isl-blk" style="background:var(--c-'+A.cat+')"><span>'+D.ic+'</span> <span>'+D.lbl+'</span></span>';}).join("");
    const desc='<span>'+A.line+'</span><span class="isl-blks">'+chips+'</span>'+
      (from?'<span class="isl-from">'+from.map(w=>'<span>'+w+'</span>').join(" ")+'</span>':'');
    if(window.CC_EXTRAS)CC_EXTRAS.celebrate(A.em,"YOUR ROBOTS LEARNED",A.name,desc,"Try it in the world",
      {onClose:why=>{ if(why==="cta"){ if(typeof mgState!=="undefined"&&mgState&&typeof mgExit==="function")mgExit(false);
        if(typeof navHome==="function")navHome(); setTimeout(()=>{const c=$("codeBtn"); if(c)c.click();},320); } }});
    else bigToast(A.em+" "+A.name);
  },Infinity,true);
}

/* the page's count on the Play tab: stops walked */
function islMeta(){ const c=islCount(); return c[0]+"/"+c[1]; }

/* a region finished while a level was open: the block it teaches arrives
   on the next tick, through checkUnlocks like every other block */
const _islUpdateHud=window.updateHud;
window.updateHud=function(){
  const r=_islUpdateHud.apply(this,arguments);
  try{
    if(typeof checkUnlocks==="function"&&typeof unlocks!=="undefined"&&
       ISL_TEACH.some(t=>!unlocks[t.ab]&&islTaught(t.ab)))checkUnlocks();
  }catch(_){}
  return r;
};
