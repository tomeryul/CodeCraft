"use strict";
/* =====================================================================
   The Deep: one robot, one program, and a cave with no end
   ---------------------------------------------------------------------
   The owner, about everything there was to do in the open world: "once I have
   written the code for a place it works for ever, I have ten robots that supply
   everything and nothing left to do". Measured, ten programs written once did
   thirty voyages in a row. A program there only works or does not, there is
   never anything in it to make better, and all that was ever added was one more
   request of somebody's.

   So this asks for nothing. There is a cave under the town, and one robot,
   Rocky, goes down it by ONE program of "when, do" rules. Every fifty metres
   the cave has another law, the program that knows them all stops in the very
   next layer, and the only way on is to see what the law is and to say it. How
   deep it gets is how good the program is, and there is always a deeper.

   deepgen.js   the cave, its laws and the robot in it: numbers, no page
   deep-art.js  its pictures
   deep.js      what the world keeps of it, and what the world has of it (here)
   deep-ui.js   the screen

   There is a second way down the same cave, where the code is written while Rocky
   runs (chase.js). The tower's card has a button for each, and what the town has
   of the Deep, here, is of both.

   What the town gives the cave: the STATIONS, every 25 metres, where the
   battery is full again. Nobody orders them and nobody pays: everything the
   robots ever brought counts, and they stand by themselves (deepBuilt).
   What the cave gives the town: a tower, a hot spring, street lamps, an old
   robot, a tree, and from the sixth layer on somebody small from every one.

   The rules of the house, and why (CLAUDE.md, "The Deep"): no clock, no streak,
   nothing is ever lost, nobody asks for it, and it never takes a second robot.
   ===================================================================== */
const DEEP_SEG=CC_DEEP.SEG, DEEP_LAYER=CC_DEEP.LAYER;
const DEEP_ACTS=["mine","bridge","search","take","right","left"], DEEP_MEM=["sideR","sideL","flip","same"];

/* ---------------- the record: player.deep ----------------
     g     the maker of the cave (deepgen.js)
     s     its seed, from the world's: the same world has the same cave
     best  how deep the robot has been, in metres
     r     the rules, {w:[conditions], d:"mine"}, and `l`, the layer, on one that
           remembers something: a law holds in its own layer only
     t     which draw each stretch of the cave turned out to be, so that it is
           made again at once
     q     the program that ran last (deepHash), and it stands where that one
           stopped; 0 is waiting at the top
     b     how many stations stood then
     c     the first layer whose rules changed since, so that the way to it goes by
           at once; null when none did
     n     how many times it went down
     u     how many layers have sent up what was found in them
     h     hints opened, by layer
     o     the tower stands; i  the player has been inside
     at    where its marks stand on the map, from the house; p  the tower is no
           longer in front of it (deepLay) */
const deepKnown=()=>{const d=player.deep;return !isTable(d)||d.g==null||d.g===1;};
const DEEP_RULES=1500, DEEP_FAR=100000;
function deepRule(q){
  if(!isTable(q)||!Array.isArray(q.w))return null;
  const mem=DEEP_MEM.includes(q.d), w=q.w.filter((c,i,a)=>CC_DEEP.isCond(c)&&c!=="always"&&!c.startsWith("in:")&&a.indexOf(c)===i).slice(0,3);
  if(!w.length||(!mem&&!DEEP_ACTS.includes(q.d)))return null;
  if(!mem)return {w,d:q.d};
  return Number.isInteger(q.l)&&q.l>=0&&q.l<DEEP_FAR/DEEP_LAYER?{w,d:q.d,l:q.l}:null;
}
function deepClean(d){
  const o=isTable(d)?d:{}, num=(v,hi,or)=>{v=Math.floor(+v);return v>=0&&v<=hi?v:or||0;};
  o.g=1;
  o.s=num(o.s,4294967295)||CC_DEEP.mix(seed>>>0,0x0DEE9)||41;
  const t=[]; for(const n of Array.isArray(o.t)?o.t:[]){ if(!Number.isInteger(n)||n<0||n>=CC_DEEP.TRIES||t.length>=DEEP_FAR/DEEP_SEG)break; t.push(n); }
  o.t=t;
  /* no deeper than the stretches it knows. One whose list was lost is looked for
     again, and that takes time: as far as a moment allows */
  o.best=num(o.best,DEEP_FAR); o.best=Math.min(o.best,Math.max(t.length*DEEP_SEG-1,499));
  o.r=(Array.isArray(o.r)?o.r:[]).map(deepRule).filter(Boolean).slice(0,DEEP_RULES);
  o.q=num(o.q,4294967295); o.b=num(o.b,DEEP_FAR); o.n=num(o.n,1e9);
  o.c=Number.isInteger(o.c)&&o.c>=0&&o.c<DEEP_FAR/DEEP_LAYER?o.c:null;
  o.u=Math.min(num(o.u,DEEP_FAR),Math.floor(o.best/DEEP_LAYER)); o.o=o.o?1:0; o.i=o.i?1:0; o.p=o.p?1:0;
  const h={}; if(isTable(o.h))for(const l in o.h)if(/^\d{1,4}$/.test(l)&&num(o.h[l],9))h[l]=num(o.h[l],9);
  o.h=h;
  const at={}; if(isTable(o.at))for(const m of DEEP_MARK){const p=o.at[m.id];if(Array.isArray(p)&&p.length===2&&p.every(n=>Number.isInteger(n)&&Math.abs(n)<200))at[m.id]=[p[0],p[1]];}
  o.at=at;
  return o;
}
/* A record this version cannot read (a later one made it) is left as it is, and
   the tower stays away: what is here then belongs to nobody. */
let deepFor=null;
function deepState(){
  const d=player.deep;
  if(d&&d===deepFor)return d;
  if(!deepKnown())return deepClean(null);
  return deepFor=player.deep=deepClean(d);
}

/* ---------------- the cave ---------------- */
let deepC=null;
function deepCave(){
  const d=deepState();
  if(!deepC||deepC.seed!==d.s||deepC.of!==d){ deepC=CC_DEEP.cave(d.s,d.t); deepC.of=d; d.t=deepC.tries; }
  return deepC;
}
const deepLayerOf=y=>Math.floor(y/DEEP_LAYER);

/* ---------------- the program ----------------
   The rules, in the order they are read. What is remembered comes first, layer
   by layer, and the last one that fits is what counts: so they go from the
   plainest to the most exact, and one that turns a side round comes after the
   one that names it. Then what is done, the rare thing first. A child may teach
   them in any order and it still means what it says. */
const DEEP_RANK={crystal:0,rock:1,water:1,wall:2};
const deepIsMem=r=>r.l!=null;
const deepExact=r=>r.w.filter(c=>c!=="passed").length;
const deepRank=r=>Math.min(...r.w.map(c=>DEEP_RANK[c]==null?3:DEEP_RANK[c]));
const deepMem=l=>deepState().r.filter(r=>deepIsMem(r)&&(l==null||r.l===l)).sort((a,b)=>a.l-b.l||(a.d==="flip")-(b.d==="flip")||deepExact(a)-deepExact(b));
const deepAct=()=>deepState().r.filter(r=>!deepIsMem(r)).sort((a,b)=>deepRank(a)-deepRank(b));
/* …as the robot reads them (CC_DEEP.descend), each with the rule it came from */
function deepProgram(){
  return deepMem().map(r=>({when:["in:"+r.l].concat(r.w),do:r.d,r})).concat(deepAct().map(r=>({when:r.w,do:r.d,r})),[{when:["always"],do:"down",r:null}]);
}
/* which program this is: the same rules, the same number */
function deepHash(){
  const s=JSON.stringify(deepProgram().map(q=>[q.when,q.do])); let h=2166136261;
  for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
  return (h>>>0)||1;
}

/* ---------------- the journal ----------------
   Every opening the robot has been through, with what stood beside it, and what
   the program says of it now. Nothing of it is saved: how deep it has been says
   which there are. */
let deepBook={at:-1,of:null,L:[]};
function deepOpenings(l){
  const C=deepCave(), best=deepState().best;
  if(deepBook.at!==best||deepBook.of!==C)deepBook={at:best,of:C,L:[]};
  if(deepBook.L[l])return deepBook.L[l];
  const out=[];
  for(let k=l*DEEP_LAYER/DEEP_SEG;k<(l+1)*DEEP_LAYER/DEEP_SEG&&k*DEEP_SEG<=best;k++){
    const s=C.seg(k), m=Object.assign({},s.mem0);
    for(const g of s.gaps){
      if(!g.dir)continue;
      if(g.y+g.t-1<=best)out.push({g,m:{last:m.last,num:m.num,i:m.i}});
      m.last=g.dir;m.num=g.sign.num||m.num;m.i++;
    }
  }
  return deepBook.L[l]=out;
}
/* the layers it has been in */
const deepLayers=()=>{const n=deepLayerOf(deepState().best);return Array.from({length:n+1},(_,i)=>i).filter(l=>deepOpenings(l).length);};
/* what the rules of its layer say about an opening: "yes" the side it is on,
   "no" the other, "none" nothing */
function deepForetell(q){
  const V={sign:q.g.sign,m:q.m,y:q.g.land.y}; let side=q.m.last, said=false;
  for(const r of deepMem(deepLayerOf(q.g.land.y)))if(r.w.every(c=>CC_DEEP.holds(c,V))){said=true;side=CC_DEEP.sideAfter(r.d,side,q.m.last);}
  return said?side===q.g.dir?"yes":"no":"none";
}
/* how much of a layer the rules explain */
function deepSolved(l){
  const L=deepOpenings(l), v=L.map(deepForetell), yes=v.filter(q=>q==="yes").length;
  return {n:L.length,yes,said:v.some(q=>q!=="none"),v,all:L.length>0&&yes===L.length};
}
/* what the robot has met, for the list of what a rule can ask */
const DEEP_MET={rock:3,wall:6,water:9,crystal:21};
const deepMet=k=>deepState().best>=DEEP_MET[k];

/* ---------------- the stations ----------------
   Every 25 metres. The first below ground is there from the start; for each one
   after it the town has to have brought so many things more, 40, 60, 80 … and
   200 from the tenth on. Nothing is paid and nothing is taken away: what counts
   is everything the robots ever brought (totals.collected) and everything the
   places of work ever made. A town that worked for a month has stations waiting. */
const deepNeed=k=>k<2?0:k<=10?10*k*(k+1)-20:1080+(k-10)*200;
const deepHave=()=>Math.max(0,Math.floor(saveNum(totals.collected,0)))+(typeof jobTotal==="function"?jobTotal():0);
function deepBuilt(){
  const h=deepHave(); if(h>=1080)return 10+Math.floor((h-1080)/200);
  let k=1; while(deepNeed(k+1)<=h)k++;
  return k;
}
/* how many things station k still waits for */
const deepShort=k=>Math.max(0,deepNeed(k)-deepHave());

/* ---------------- going down ----------------
   Worked out here at once, and played by deep-ui.js. Until it was seen to the
   end it did not happen: a robot whose game was closed on the way waits at the
   top (`q`), and only the depth it was seen at is kept. */
function deepDescend(){
  const d=deepState(), b=deepBuilt();
  const run=CC_DEEP.descend(deepCave(),deepProgram(),{built:b});
  run.b=b; d.q=0; d.n++;
  return run;
}
function deepStopped(run){
  const d=deepState(); d.q=deepHash(); d.b=run.b; d.c=null;
  if(typeof saveSoon==="function")saveSoon();
}
/* a rule was taught, changed or taken out: `l` is its layer, or null for one
   that does something, which holds everywhere */
function deepTouched(l){
  const d=deepState(), at=l==null?0:l;
  d.c=d.c==null?at:Math.min(d.c,at);
  if(l!=null&&d.h[l]>1)d.h[l]=1;                                 // the next rule is asked for again
  if(typeof saveSoon==="function")saveSoon();
}
/* where the last program stopped, worked out again: null when the program has
   changed since, or it never ran */
function deepAgain(){
  const d=deepState();
  return d.q&&d.q===deepHash()?CC_DEEP.descend(deepCave(),deepProgram(),{built:d.b}):null;
}
/* a deeper place than ever: true when it is in a layer nobody has seen */
function deepReach(y){
  const d=deepState(); if(y<=d.best)return false;
  const was=deepLayerOf(d.best); d.best=y;
  const l=deepLayerOf(y); if(l<=was)return false;
  if(typeof todayStop==="function")todayStop("deep:"+l);          // one of the day's three (today.js)
  if(typeof addXP==="function")addXP(DEEP_XP);
  return true;
}
const DEEP_XP=15;

/* =====================================================================
   What the world has of it
   ===================================================================== */
const DEEP_SAY={
  name:["The Deep","המעמקים"], ways:["Two ways down","שתי דרכים לרדת"],
  quiet:["The quiet way","הירידה השקטה"], quietLine:["Teach Rocky rules, and take your time.","מלמדים את רוקי חוקים, בלי למהר."],
  runLine:["Write the code while Rolly rolls after him.","כותבים את הקוד בזמן שרולי מתגלגל אחריו."], fresh:["New","חדש"],
  pool:["The Hot Spring","המעיין החם"], poolLine:["It comes from 50 m down, and it is always warm.","הוא מגיע מעומק של 50 מטר, ותמיד חם בו."],
  dtree:["The Glowing Tree","העץ הזוהר"], dtreeLine:["It grew from a seed that lay under the ice, 200 m down. It glows at night.","הוא צמח מזרע שהיה מתחת לקרח, בעומק 200 מטר. בלילה הוא זוהר."],
  move:["Move it","להזיז"], close:["Close","לסגור"],
  kick:["NEW IN TOWN","חדש בעיר"],
  line:["There is a tower in your town, and a cave under it.","בעיר שלך קם מגדל, ומתחתיו יש מערה."],
  have:["Your robots have already built {0} stations down there.","הרובוטים שלך כבר בנו שם {0} תחנות."],
  go:["Look inside","להציץ פנימה"],
  bar:["There is a cave under your town","יש מערה מתחת לעיר שלך"], barHint:["Tap to look inside.","לוחצים כדי להציץ פנימה."],
  bar2:["Something new in the Deep","משהו חדש במעמקים"], bar2Hint:["Somebody big is asleep down there.","מישהו גדול ישן שם למטה."],
  at:["The Deep, {0} m","המעמקים, {0} מ׳"],
  goHint:["Rocky waits at the tower with your program.","רוקי מחכה במגדל עם התוכנית שלך."],
  upHint:["The next station is built. Rocky can go on.","התחנה הבאה נבנתה. רוקי יכול להמשיך."],
  stopHint:["Rocky stopped there. See what he found.","שם רוקי נעצר. אפשר לראות מה הוא מצא."],
  rose:["Something came up from the Deep!","משהו עלה מהמעמקים!"]
};
const deepT=(k,...a)=>a.reduce((s,v,i)=>s.replace("{"+i+"}",v),twL(DEEP_SAY[k]));
Object.assign(TOWN_SAY,{
  deep: {name:DEEP_SAY.name,move:["Where to move the tower?","לאן להזיז את המגדל?"]},
  pool: {name:DEEP_SAY.pool,move:["Where to move the Hot Spring?","לאן להזיז את המעיין החם?"]},
  dtree:{name:DEEP_SAY.dtree,move:["Where to move the Glowing Tree?","לאן להזיז את העץ הזוהר?"]}
});

/* ---------------- on the map ----------------
   Three things stand on it, each six tiles like a building (town.js) and moved
   like one: the tower, and what the first and the fourth layer gave. There are
   never more than these three. `up`: how many layers have sent up what was in
   them before it stands; `near`: where it looks for a place, from the house,
   the first of them that has one. */
const DEEP_MARK=[{id:"deep",up:0,near:[[0,6],[-4,8],[4,8],[8,-2]]},{id:"pool",up:1,near:[[7,1]]},{id:"dtree",up:4,near:[[-7,1]]}];
const deepMarkOf=id=>DEEP_MARK.find(m=>m.id===id);
const deepIsOpen=()=>deepKnown()&&villageHas("camp")&&!!deepState().o;
const deepMarks=()=>deepIsOpen()?DEEP_MARK.filter(m=>deepState().u>=m.up).map(m=>m.id):[];
/* Right in front of the house is where the robots stand and where a program
   begins, and a tower there is drawn over all of them. */
const deepInFront=(x,y)=>Math.abs(x-homePos.x)<=2&&y>homePos.y&&y<=homePos.y+5;
function deepSeat(id,own){
  let any=null;
  for(const [i,j] of deepMarkOf(id).near){
    const to=townNear(homePos.x+i,homePos.y+j,own);
    if(to&&!deepInFront(to.x,to.y))return to;
    any=any||to;
  }
  return any;
}
/* villageSync puts back on the map what is missing of them (`on` says what is
   there): where it stood before, and else in the nearest free place */
function deepLay(on){
  if(!deepIsOpen())return;
  const d=deepState();
  for(const id of deepMarks()){
    if(on[id])continue;
    const p=d.at[id], x=p&&homePos.x+p[0], y=p&&homePos.y+p[1];
    const to=p&&!townWhy(x,y,townCtx())?{x,y}:deepSeat(id);
    if(to)townLay({type:"vill",id},to.x,to.y);
  }
  /* Until v300 the tower went up right in front of the house. It steps aside
     once; where the player puts it after that is the player's. */
  if(!d.p){
    const m=townFind("deep"); if(m)d.p=1;
    if(m&&deepInFront(m.x,m.y)){
      const to=deepSeat("deep",townOwn(m));
      if(to&&!deepInFront(to.x,to.y)){townLift(m);townLay(m.o,to.x,to.y);}
    }
  }
  deepStands();
}
/* where they stand is in the record as well as on the map: an older version of
   the game does not know them and takes them off it */
function deepStands(){
  if(!deepIsOpen())return;
  const at=deepState().at;
  for(const id of deepMarks()){const m=townFind(id);if(m)at[id]=[m.x-homePos.x,m.y-homePos.y];}
}
/* What moves of them: the tower's wheel, slowly, with the deepest Rocky has been,
   either way, on its board, and Rocky beside it, in what he wears, who waves now and
   then; and the steam over the spring. */
const DEEP_RED="#ff6b6b";                    // Rocky's own colour, here and in the cave
function deepDraw(id,x,y,t){
  if(!deepMarkOf(id)||(townUp&&townUp.id===id))return;
  const fx=townFx(x), fy=townFy(y), calm=folkStill();
  if(id==="pool"&&!calm){
    ctx.fillStyle="#fff";
    for(let i=0;i<5;i++){const q=(t/3200+i/5)%1;ctx.globalAlpha=Math.sin(q*Math.PI)*.3;ctx.beginPath();ctx.ellipse(fx-34+i*17+Math.sin(t/900+i*2)*4,fy-30-q*46,9+q*8,7+q*6,0,0,7);ctx.fill();}
    ctx.globalAlpha=1;
  }
  if(id!=="deep")return;
  const W=CC_TOWN.wheel, S=CC_TOWN.stand, B=CC_TOWN.board, l=chaseLook(), n=Math.max(deepState().best,chaseIsOpen()?chaseMost():0);
  CC_DEEPART.wheel(ctx,fx+W[0],fy-W[1],W[2],calm?0:t/2600);
  const k=(t/1000)%9, P=CC_RIG.pose(!calm&&k<1.5?"wave":"idle",k/1.5,calm?0:t,{fs:0,dir:2});P.bulb="run";
  CC_RIG.drawStill(ctx,fx+S[0],fy-S[1],TILE*CC_RIG.UNIT*.96,CC_RIG.DIRYAW[2],l.c,P,{t:calm?0:t,glow:false,kind:"rocky",wear:{},look:l.rig});
  if(!n)return;
  ctx.save();ctx.font='700 11px "Fredoka",sans-serif';ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#4d2a10";ctx.direction=lang==="he"?"rtl":"ltr";
  ctx.fillText(CC_DEEPART.metres(n>9999?Math.floor(n/1000)+"k":n),fx+B[0],fy-B[1]);ctx.restore();
}
/* a tap on one: the tower's two ways down, or what a thing is and where it came from */
function deepTap(o,sx,sy){
  if(!o||!deepMarkOf(o.id)||!deepIsOpen())return false;
  return o.id==="deep"?deepDoor(sx,sy):villageCardOpen("deep:"+o.id,sx,sy);
}
/* The tower's door is a card with the two ways, out of what was tapped (village.js).
   Who has seen it knows of both, and the bar does not name them again. */
function deepDoor(sx,sy){
  if(!chaseIsOpen())return sx==="journey"?deepShow(...deepAt()):deepShow(sx,sy);          // a record of the run from a later version
  const q=chaseState(); if(!q.i){q.i=1;if(typeof saveSoon==="function")saveSoon();}
  return villageCardOpen("deep:deep",sx,sy);
}
const deepCardOk=id=>deepMarks().includes(id)&&!!townFind(id);
const deepWays=()=>[{a:"quiet",art:"deep",name:deepT("quiet"),line:deepT("quietLine"),far:deepState().best},
  {a:"run",art:"chase",name:chaseT("title"),line:deepT("runLine"),far:chaseMost(),fresh:chaseState().i<2}];
const deepCardShape=id=>[id].concat(id==="deep"?deepWays().map(q=>q.far+(q.fresh?"n":"")):[]).join();
function deepCardHTML(id){
  const tower=id==="deep", move='<button type="button" class="vc-btn" data-act="move">'+deepT("move")+'</button>',
    head=(pic,t,sub,end)=>'<div class="vc-head jb" translate="no">'+pic+'<div class="vil-hd"><b id="vcName">'+t+'</b><small>'+sub+'</small></div>'+end+
      '<button type="button" class="vc-x" data-act="x" aria-label="'+deepT("close")+'">✕</button></div>';
  if(!tower)return head('<span class="dp-find" data-l="'+deepMarkOf(id).up+'"></span>',deepT(id),deepT(id+"Line"),"")+'<div class="vil-btns jb" translate="no">'+move+'</div>';
  return head("",deepT("name"),deepT("ways"),move)+'<div class="dp-ways jb" translate="no">'+deepWays().map(q=>
    '<button type="button" class="dp-way" data-act="'+q.a+'"><canvas data-art="'+q.art+'" aria-hidden="true"></canvas><b>'+q.name+(q.fresh?'<em>'+deepT("fresh")+'</em>':"")+'</b><span>'+q.line+'</span>'+
    (q.far?'<small><i class="dp-em" aria-hidden="true">🚩</i>'+CC_DEEPART.metres(hudNum(q.far))+'</small>':"")+'</button>').join("")+'</div>';
}
function deepCardFill(el){
  el.querySelectorAll(".dp-find[data-l]").forEach(e=>{if(!e.firstChild)e.appendChild(deepPic(+e.dataset.l,58));});
  el.querySelectorAll("canvas[data-art]").forEach(e=>{if(!e.dataset.on&&e.clientWidth){e.dataset.on=1;CC_SCENE.paint(e,e.dataset.art,e.clientWidth,e.clientHeight);}});
}
/* a button of the card: down one of the two ways, out of its own picture, or a new place for it */
function deepCardAct(id,b){
  if(b.dataset.act==="move"){townPlace("move",id);return;}
  const r=b.firstChild.getBoundingClientRect();
  (b.dataset.act==="run"?chaseShow:deepShow)(r.left+r.width/2,r.top+r.height/2);
}
/* what a layer gave, as a picture of its own for a card or a list */
function deepPic(l,s){
  const q=document.createElement("canvas"), put=n=>{
    const c=CC_DEEPART.find(l,s);q.width=c.width;q.height=c.height;q.getContext("2d").drawImage(c,0,0);
    if(c.late&&n<20)setTimeout(put,150,n+1);                    // a picture of the town's that is still on its way
  };
  q.style.width=q.style.height=s+"px";q.setAttribute("aria-hidden","true");put(0);return q;
}

/* ---------------- what comes up ----------------
   What was found below comes up when the player is back in the world to see it:
   the camera goes to it, it rises, and one line says what it is. More than one
   at a time comes up together. */
const deepWaits=()=>deepIsOpen()&&(deepLayerOf(deepState().best)>deepState().u||chaseWaits());
function deepRise(){
  if(!deepWaits())return false;
  const d=deepState(), was=deepMarks(), friend=chaseWaits()?chaseCame():"";
  d.u=deepLayerOf(d.best);
  const fresh=deepMarks().filter(id=>!was.includes(id));
  if(fresh.length)villageSync();
  const id=fresh[0], m=id&&townFind(id);
  if(m){
    townRise(id); townDust(m.x,m.y);
    follow=false; camAim={x:townFx(m.x),y:townFy(m.y)-liftOf(m.x,m.y)-40};
    if(typeof sfx==="function")sfx("build");
  }else if(typeof sfx==="function")sfx("hello");
  worldNews(!m&&friend||deepT("rose"),false,60000);
  if(typeof saveSoon==="function")saveSoon();
  return true;
}

/* ---- the street lamps of the second layer ----
   Along the streets of the town, one every few tiles, on ground nothing stands
   on. They are worked out and not saved, and nobody walks into one: they stand
   on the edge of a tile. */
let deepLampsAt={at:-1,of:null,L:[]};
function deepLamps(){
  if(!deepIsOpen()||deepState().u<2)return [];
  if(deepLampsAt.at===townStamp&&deepLampsAt.of===objects)return deepLampsAt.L;
  const L=[], on=new Set(), P=townPaths(); for(const p of P)for(const [x,y] of p)on.add(key(x,y));
  const lift=liftOf(homePos.x,homePos.y), free=(x,y)=>{const k=key(x,y);return inB(x,y)&&!on.has(k)&&!objects.has(k)&&terrain[k]!==T_WATER&&liftOf(x,y)===lift&&!townAt(x,y);};
  for(const p of P)for(let i=1;i<p.length-1;i++){
    const [x,y]=p[i];
    if(L.some(q=>Math.abs(q.x-x)+Math.abs(q.y-y)<4))continue;
    for(const s of [1,-1])if(free(x+s,y)){L.push({x:x+s,y,s});break;}
  }
  deepLampsAt={at:townStamp,of:objects,L};
  return L;
}
/* one row of them, with whatever else stands on that row (render.js) */
function deepLampDraw(y,x0,x1){
  const L=deepLamps(); if(!L.length)return;
  for(const q of L){
    if(q.y!==y||q.x<x0||q.x>x1||objects.has(key(q.x,q.y)))continue;
    const c=CC_SPRITES.tall("dlamp",TILE*.74); if(!c)return;
    const X=(q.x+.5-q.s*.3)*TILE, Y=(q.y+.74)*TILE-liftOf(q.x,q.y);
    ctx.fillStyle="rgba(20,28,10,.24)";ctx.beginPath();ctx.ellipse(X+5,Y-1,TILE*.24,TILE*.09,0,0,7);ctx.fill();
    ctx.drawImage(c,X-c.lw/2,Y-c.lh*60/64,c.lw,c.lh);
    if(window.CC_AIR)CC_AIR.seen.lamps.push([X,Y-c.lh*.66,TILE*1.5,.95,"150,225,255"]);
  }
}

/* ---- who came up to live there ----
   The friends from the way that is run (chase.js), the old robot of the fourth
   layer, and from the sixth on one from each. They walk the streets of the town with
   the people who live there (jobs-map.js), a few at a time, the ones that came last
   first, and never two of a kind: a friend is one of the cave's ten creatures. */
const DEEP_WALK=6, DEEP_OLD=3, DEEP_FOLK0=5;
let deepFolk=[], deepFolkAt=-1;
function deepFolkWho(){
  const n=deepState().u, old=n>=DEEP_OLD, most=DEEP_WALK-old, out=[], kinds=new Set();
  const add=l=>{const k=CC_DEEPART.kindOf(l);if(out.length<most&&!kinds.has(k)){kinds.add(k);out.push(l);}};
  chaseFolk().forEach(add);
  for(let l=n;l>=DEEP_FOLK0&&out.length<most;l--)add(l);
  if(old)out.push(DEEP_OLD);
  return out;
}
/* who lives there changes only when somebody comes up */
const deepFolkKey=()=>deepState().u*100+(chaseIsOpen()?chaseState().c:0);
function deepFolkDraw(t,x0,y0,x1,y1,over){
  const n=deepIsOpen()?deepFolkKey():0, M=n?folkStreets():null;
  if(!M||!M.size){deepFolk=[];deepFolkAt=-1;return;}
  if(deepFolkAt!==n){
    deepFolkAt=n;
    deepFolk=deepFolkWho().map((l,i)=>deepFolk.find(f=>f.l===l)||Object.assign(folkNew(i,M),{l,born:0,wait:i*.7}));
  }
  folkWalk(deepFolk,M,Math.min(.1,lastDtSec),f=>f.l===DEEP_OLD?1500:1150);
  const L=liftOf(homePos.x,homePos.y), calm=folkStill();
  for(const f of [...deepFolk].sort((a,b)=>a.k-b.k)){
    f.rx=f.k%W+DX[f.dir]*f.u; f.ry=((f.k/W)|0)+DY[f.dir]*f.u;
    if(f.rx<x0-1||f.rx>x1+1||f.ry<y0-1||f.ry>y1+1){f.cx=null;continue;}
    f.cx=(f.rx+.5)*TILE; f.gy=(f.ry+.5+CC_RIG.FOOT)*TILE-L;
    if(DX[f.dir])f.face=DX[f.dir];
    if(f.l===DEEP_OLD){
      const go=f.u>0, d=go?f.dir:2, P=CC_RIG.pose(go?"walk":"idle",0,calm?0:go?t*.7:t,{fs:go?DX[d]||0:0,dir:d,turn:1}); P.bulb="run";
      CC_RIG.drawStill(ctx,f.cx,f.gy,TILE*CC_RIG.UNIT*.92,CC_RIG.DIRYAW[d],CC_DEEPART.OLD,P,{t:calm?0:t,glow:false,kind:"robo",wear:{}});
    }else CC_DEEPART.creature(ctx,f.l,f.cx,f.gy,TILE*.72,calm?0:t+f.l*700,f.face||1);
    over(f.rx,f.ry,L,f.cx,f.gy,TILE*.8);
  }
  for(const f of deepFolk){
    if(!f.say)continue;
    if(performance.now()>f.say.until){f.say=null;continue;}
    if(f.cx!=null)folkBubble(f.say.txt,f.cx,f.gy-TILE*(f.l===DEEP_OLD?1.05:.7));
  }
}
/* one of them tapped. The old robot says something true about the layer the
   program is stuck in; the others say who they are */
function deepFolkTap(wx,wy){
  const f=deepFolk.find(f=>f.cx!=null&&Math.abs(wx-f.cx)<TILE*.42&&wy<f.gy+8&&wy>f.gy-TILE*.95); if(!f)return false;
  f.wait=Math.max(f.wait,3.4);
  f.say={txt:f.l===DEEP_OLD?deepRiddle():twL(CC_DEEPART.FOLK[CC_DEEPART.kindOf(f.l)]),until:performance.now()+(f.l===DEEP_OLD?4200:2400)};
  if(typeof sfx==="function")sfx("bip");
  return true;
}
/* what it remembers of a sign in that layer, and never the law itself */
const DEEP_OLDSAY={any:["Down there everything has a reason","שם למטה לכל דבר יש סיבה"],mush:["Mushrooms do not lie to me","לי הפטריות לא משקרות"],
  arrow:["An arrow can point the wrong way","חץ יכול גם לטעות"],lamp:["Look which lamps are lit","תראו אילו פנסים דולקים"],num:["I used to count the numbers","פעם ספרתי את המספרים"],
  last:["I always remember the last opening","אני תמיד זוכר את הפתח הקודם"],third:["One, two, three. One, two, three","אחת, שתיים, שלוש. אחת, שתיים, שלוש"],done:["You know my cave better than I do","אתם מכירים את המערה שלי טוב ממני"]};
function deepRiddle(){
  const l=deepLayerOf(deepState().best);
  if(deepSolved(l).all)return twL(DEEP_OLDSAY.done);
  const L=deepCave().lawOf(l), of=p=>p==="last"?"last":p==="third"?"third":p==="blue"?"mush":p==="lit"?"lamp":p==="arrow"?"arrow":"num";
  const say=L.parts.map(of).concat("any");
  return twL(DEEP_OLDSAY[say[Math.floor(performance.now()/5000)%say.length]]);
}

/* ---------------- the bar in the world, and the news ----------------
   It is named on the bar until the player has seen the tower's two ways, and
   that is once. After that only when the village is whole and nothing else is there
   to say: a station that was built, who is next to meet for somebody who has run, or
   where Rocky stopped. It never asks for anything. */
function deepStep(){
  if(!deepIsOpen())return null;
  const d=deepState(), run=chaseIsOpen()?chaseState():null, say=(title,hint,go)=>({id:"deep",em:"⛏️",title,hint,go}), door=()=>deepDoor("journey");
  if(run?!run.i:!d.i)return d.i?say(deepT("bar2"),deepT("bar2Hint"),door):say(deepT("bar"),deepT("barHint"),door);
  if(villageCount()<VILLAGE.length||(typeof isleAsks==="function"&&isleAsks()))return null;
  const up=d.q&&d.b&&deepBuilt()>d.b&&d.best===(d.b+1)*DEEP_SEG, who=!up&&run&&run.runs?chaseNextSay(run.top[run.lv]):"";
  if(who)return say(chaseT("title"),who,()=>chaseShow(...deepAt()));
  if(!d.i)return say(deepT("bar"),deepT("barHint"),door);
  return say(deepT("at",hudNum(d.best)),deepT(!d.q?"goHint":up?"upHint":"stopHint"),()=>deepShow(...deepAt()));
}
const _deepNext=window.journeyNext;
window.journeyNext=function(){
  const s=_deepNext?_deepNext.apply(this,arguments):null;
  if(s&&s.id!=="village")return s;
  if(villageReady()&&villageCanMake())return s;
  return deepStep()||s;
};
/* where on the screen the tower is, for either way down to open out of and to close into,
   or `or` when it is not there to be seen */
function deepAt(or=[]){
  const m=townFind("deep"); if(!m)return or;
  const x=(townFx(m.x)-cam.x)*cam.scale+VW/2, y=(townFy(m.y)-liftOf(m.x,m.y)-50-cam.y)*cam.scale+VH/2;
  return x>0&&x<VW&&y>0&&y<VH&&!document.querySelector(".sheet.open,#shopWrap.open")?[x,y]:or;
}
/* either screen as it opens, from a dot at (x,y) to all of the page; it closes the other way round */
function deepCircle(x,y){
  const far=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))+4, at="px at "+x+"px "+y+"px)";
  return [{clipPath:"circle(12"+at},{clipPath:"circle("+far+at}];
}
/* The tower goes up by itself, in front of the player: once the Builders' Camp
   stands and what it opened has been said (jobs-ui.js), or in a town that has
   stood for a while, at the first quiet moment. */
const deepDue=()=>deepKnown()&&!deepState().o&&villageHas("camp")&&(villageCount()>1||deepFieldSeen());
const deepFieldSeen=()=>{const f=player.jobs&&player.jobs.field;return !!(f&&(f.n>0||f.hi));};
let deepAsked=null;
function deepNews(){
  if(deepAsked===player||!deepDue()||!window.CC_EXTRAS||nightPending())return;      // a night has its say first (night.js)
  deepAsked=player;
  villageCele(false,"deep:new",()=>{
    if(!deepDue())return;
    const d=deepState(); d.o=1; villageSync();
    const m=townFind("deep"), wait=m?townRise("deep"):0;
    if(m){ townDust(m.x,m.y); follow=false; camAim={x:townFx(m.x),y:townFy(m.y)-liftOf(m.x,m.y)-40}; if(typeof sfx==="function")sfx("build"); }
    if(typeof saveSoon==="function")saveSoon();
    setTimeout(()=>whenCalm("deep:card",deepCard,Infinity,true),wait?wait+350:0);
  });
}
function deepCard(){
  const b=deepBuilt();
  if(typeof sfx==="function")sfx("level");
  CC_EXTRAS.celebrate("⛏️",deepT("kick"),deepT("name"),'<span class="jb" translate="no">'+deepT("line")+'</span>'+(b>2?'<span class="jb dp-more" translate="no">'+deepT("have",b)+'</span>':""),
    deepT("go"),{onClose:why=>{ if(why==="cta")deepDoor(...deepAt()); }});
}
/* rides updateHud like the rest of the village */
const _deepHud=window.updateHud;
window.updateHud=function(){
  const r=_deepHud.apply(this,arguments);
  try{
    if(started&&!mgState){
      deepNews();
      /* a card that is waiting comes first (fx.js): "Today's 3 stops" came down
         over the tree while the tree was still coming up */
      if(deepWaits()&&calmNow()&&!HELD.some(h=>h.reward))deepRise();
    }
    deepLive();
  }catch(_){}
  return r;
};
