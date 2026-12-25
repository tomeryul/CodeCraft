"use strict";
/* =====================================================================
   The town works: places on the map that each need a different program
   ---------------------------------------------------------------------
   Measured before this was built (v290): one program of eight blocks, only
   its nouns changed, did all six buildings, the harbour and the first boat.
   The world kept asking for MORE and never for something ELSE, so there was
   nothing left to think about. A building opens a place of work now, and what
   changes there by itself is something a robot has to LOOK at:

     the Field   (Builders' Camp)  beds dry out one by one. Watering a wet bed
                 only puts off the moment it dries, so a program that waters
                 everything grows nothing: a loop with an ❓ If in it.
     the Yard    (Sawmill)  coloured planks come down a belt, and each goes in
                 the crate of its own colour: ❓ If and Else.
     the Post    (Town Hall)  a number is written on every letter, and that is
                 the house it goes to: 📖 Read, and a Walk To from a variable.

   A place never ends. Its sign says how many jobs were done in the last
   minute, its card remembers the best minute there ever was, people move into
   the town as the work goes on, and a place can grow.

   One record a place, in player.jobs. What stands on the map is worked out
   from it (jobsSync), as the village's buildings are, and never saved: every
   tile of a place holds an object {type:"job",id,p,...}, and `p` is what keeps
   it out of the save (save.js), so an older version sees plain ground there.
   `s` is the parts a robot cannot walk through.

   jobs-art.js draws the pictures, jobs-ui.js the signs, the people, the card
   and the strip over the program.
   ===================================================================== */
const JOB_COL=["red","blue","yellow","green","purple"];
/* w and d in tiles, and what is in them; the anchor is the middle of the front
   row. `cost` and `folk` are what it takes to grow into this size. */
const JOBS=[
  {id:"field",vill:"camp",em:"🥕",good:"veg",pay:2,at:[0,6],
   lv:[{w:5,d:4,cols:[0,2,4]},{w:9,d:4,cols:[0,2,3,5,6,8],cost:400,folk:4},{w:9,d:8,cols:[0,2,3,5,6,8],cost:2000,folk:12}]},
  {id:"yard",vill:"sawmill",em:"🟫",good:"plank",pay:3,at:[0,6],
   lv:[{w:5,d:4,n:3},{w:9,d:4,n:5,cost:600,folk:6}]},
  {id:"post",vill:"hall",em:"📮",good:null,pay:4,at:[0,4],
   lv:[{w:7,d:2,n:6},{w:7,d:4,n:12,cost:1500,folk:10}]}
];
const JOB_BY={}; for(const J of JOBS)JOB_BY[J.id]=J;
/* what the town makes, in the shape of RES: it is never in a bag or a bank, it
   goes from its place straight onto the boat that asks for it */
const GOODS={veg:{em:"🥕",name:"Vegetables",from:"from the Field"},plank:{em:"🟫",name:"Planks",from:"from the Sorting Yard"}};
const resOf=k=>RES[k]||GOODS[k];
const JOB_DRY=[30000,75000];               // a watered bed is dry again after this long, world ms
const JOB_MIN=60000;                       // the sign's minute

/* ---------------- state ----------------
   x,y: the anchor (-1: no place yet), lv: its size, n: jobs done in all,
   best: the most in one minute, hi: its card has been seen. `sail` is the
   first voyage whose load asks for what the town makes (isles.js). */
function jobsClean(v){
  const o={sail:-1}, t=isTable(v)?v:{};
  const num=(a,lo,hi,no)=>{const n=Math.floor(+a);return n>=lo&&n<=hi?n:no;};
  o.sail=num(t.sail,0,9999,-1);
  o.hi=t.hi?1:0;
  for(const J of JOBS){
    const q=isTable(t[J.id])?t[J.id]:{};
    o[J.id]={x:num(q.x,1,W-2,-1),y:num(q.y,1,H-2,-1),lv:num(q.lv,0,J.lv.length-1,0),n:num(q.n,0,1e9,0),best:num(q.best,0,999,0),hi:q.hi?1:0};
  }
  return o;
}
/* the record with every place that is at least `least` moved d tiles each way:
   a save counts tiles from another corner (save.js). Below that is no place. */
function jobsShift(v,d,least){
  if(!isTable(v))return v;
  const o=Object.assign({},v);
  for(const J of JOBS){
    const q=o[J.id]; if(!isTable(q))continue;
    const on=q.x>=least&&q.y>=least;
    o[J.id]=Object.assign({},q,{x:on?q.x+d:JOB_NONE,y:on?q.y+d:JOB_NONE});
  }
  return o;
}
const JOB_NONE=-99;
let jobsFor=null;
function jobsState(){
  if(player.jobs&&jobsFor===player.jobs)return jobsFor;
  return jobsFor=player.jobs=jobsClean(player.jobs);
}
const jobTotal=()=>JOBS.reduce((a,J)=>a+jobsState()[J.id].n,0);
/* the people of the town: they come for the work that is done, the first after
   ten jobs, each a little later than the one before */
const jobFolkAt=k=>Math.round(2.5*k*(k+3));
function jobFolk(){ return Math.min(99,Math.floor((Math.sqrt(9+1.6*jobTotal())-3)/2+1e-9)); }

/* ---------------- a size of a place, tile by tile ---------------- */
const jobShapes={};
function jobShape(id,lv){
  const at=id+lv; if(jobShapes[at])return jobShapes[at];
  const L=JOB_BY[id].lv[lv], w=L.w, d=L.d, hw=w>>1, parts=[];
  const add=(c,r,p,i,s)=>parts.push({dx:c-hw,dy:r-d+1,p,i,s:s?1:0});
  for(let r=0;r<d;r++)for(let c=0;c<w;c++){
    if(id==="field"){
      /* the beds are numbered the way a robot walks them: down one column, up the next */
      const q=L.cols.indexOf(c);
      if(q<0)add(c,r,"soil"); else add(c,r,"bed",q*d+(q%2?d-1-r:r),1);
    }else if(id==="yard"){
      if(r===0)add(c,r,"belt",c,1);
      else if(r===d-1&&c%2===0)add(c,r,"crate",c/2+1,1);
      else add(c,r,"soil");
    }else{
      /* houses in every other row with their street before them, the mailbox in
         the middle of the front one */
      const back=r<d-2;
      if(r%2)add(c,r,"road");
      else if(c===hw)back?add(c,r,"road"):add(c,r,"mail",0,1);
      else add(c,r,"house",(back?6:0)+(c<hw?c+1:c),1);
    }
  }
  /* the row before it is its own too: its sign stands there, and no tree does */
  for(let c=0;c<w;c++)add(c,d,"front");
  const on=l=>(x,y)=>l.map(q=>[x+q.dx,y+q.dy]);
  return jobShapes[at]={id,lv,w,d,hw,parts,tiles:on(parts),solid:on(parts.filter(q=>q.s)),
    beds:parts.filter(q=>q.p==="bed").sort((a,b)=>a.i-b.i),
    n:id==="field"?parts.filter(q=>q.p==="bed").length:L.n};
}

/* ---------------- where it stands ---------------- */
let jobPlots=[], jobOf=null;
/* the places on this map: {id,x,y,S}. A save was opened: none, until they are
   laid again (villageSync) */
function jobsHere(){ return jobOf===objects?jobPlots:[]; }
function jobPlot(id){ return jobsHere().find(P=>P.id===id)||null; }
const jobOpen=id=>!!jobPlot(id);
function jobAt(x,y){ return jobsHere().find(P=>Math.abs(x-P.x)<=P.S.hw&&y<=P.y&&y>P.y-P.S.d)||null; }
/* a tile of air between a place and what is built (townRoom, town.js) */
function jobNear(x0,y0,x1,y1,own){
  return jobsHere().some(P=>P.id!==own&&P.x-P.S.hw<=x1+1&&P.x+P.S.hw>=x0-1&&P.y-P.S.d+1<=y1+1&&P.y>=y0-1);
}
function jobAir(S,x,y){
  const x0=x-S.hw, x1=x+S.hw, y0=y-S.d+1;
  if(jobNear(x0,y0,x1,y,S.id))return false;
  if(x0<=homePos.x+3&&x1>=homePos.x-3&&y0<=homePos.y+3&&y>=homePos.y-3)return false;    // the yard before the house stays open
  /* a building is three tiles tall: what is behind it stands further off */
  return !townMains().some(m=>m.x-1<=x1+1&&m.x+1>=x0-1&&m.y-TOWN_D-1<=y&&m.y>=y0-2);
}
const JOB_NEAR=(()=>{
  const a=[];
  for(let j=-34;j<=34;j++)for(let i=-34;i<=34;i++)a.push([i,j]);
  return a.sort((p,q)=>p[0]*p[0]+p[1]*p[1]-q[0]*q[0]-q[1]*q[1]);
})();
const JOB_ROOM=80;                          // how far, squared, it goes for room to grow
/* the free ground nearest to (px,py) for a place of this shape: flat and with
   air round it, then without the air, then on a slope */
function jobSpot(S,px,py){
  const P=jobPlot(S.id), C=townCtx(new Set(P?P.S.tiles(P.x,P.y).map(t=>key(t[0],t[1])):[]));
  const fits=(Q,x,y,air,easy)=>!(x-Q.hw<1||x+Q.hw>W-2||y-Q.d+1<1||y>H-3||(air&&!jobAir(Q,x,y))||townWhy(x,y,C,easy,Q));
  /* first where the next size has room too, so that it grows where it stands */
  const lv=JOB_BY[S.id].lv.length>S.lv+1?jobShape(S.id,S.lv+1):null;
  if(lv)for(const [i,j] of JOB_NEAR){
    if(i*i+j*j>JOB_ROOM)break;
    if(fits(S,px+i,py+j,1,0)&&fits(lv,px+i,py+j,1,0))return {x:px+i,y:py+j};
  }
  for(const [air,easy] of [[1,0],[0,0],[0,1]])for(const [i,j] of JOB_NEAR)if(fits(S,px+i,py+j,air,easy))return {x:px+i,y:py+j};
  return null;
}
/* put it down at (x,y). What the beds were like stays, when it is the same size. */
function jobLay(id,x,y,was){
  const s=jobsState()[id], S=jobShape(id,s.lv);
  s.x=x;s.y=y;
  for(const q of S.parts){
    const o={type:"job",id,p:q.p};
    if(q.s)o.s=1;
    if(q.i!=null)o.i=q.i;
    if(q.p==="bed")o.dryAt=was&&was.length===S.n?was[q.i]:Math.random()<.34?0:now+Math.random()*JOB_DRY[1];
    objects.set(key(x+q.dx,y+q.dy),o);
  }
  const B=S.solid(x,y), on=r=>B.some(p=>p[0]===r.x&&p[1]===r.y);
  for(const r of robots)if(on(r)){townAside(r,y);r.path=null;}
  for(const a of animals)if(on(a))townAside(a,y);
  if(jobOf!==objects){jobPlots=[];jobOf=objects;}
  jobPlots=jobPlots.filter(P=>P.id!==id); jobPlots.push({id,x,y,S});
  jobPlots.sort((a,b)=>a.y-b.y);
  if(id==="yard")jobBeltFill(S.w);
  townStamp++;                              // the streets are laid again (townPaths)
}
/* take it off the map; gives back how long each bed still had */
function jobLift(P){
  const dry=[];
  for(const q of P.S.parts){
    const k=key(P.x+q.dx,P.y+q.dy), o=objects.get(k);
    if(o&&o.type==="job"){ if(q.p==="bed")dry[q.i]=o.dryAt; objects.delete(k); }
  }
  jobPlots=jobPlots.filter(p=>p!==P); townStamp++;
  return dry;
}
/* The map and the record agree (villageSync calls it last): a place for every
   building that opened one, at its own spot while that still holds, else at the
   nearest free ground to the building. */
function jobsSync(){
  if(!villageIsOpen())return;
  const st=jobsState();
  if(jobOf!==objects){                      // another world: nothing of the last one stands here
    for(const [k,o] of [...objects])if(o.type==="job")objects.delete(k);
    jobPlots=[];jobOf=objects;
  }
  for(const J of JOBS){
    const s=st[J.id], P=jobPlot(J.id), S=jobShape(J.id,s.lv);
    if(!villageHas(J.vill)){ if(P)jobLift(P); continue; }
    if(P&&P.x===s.x&&P.y===s.y&&P.S===S&&S.tiles(P.x,P.y).every(([x,y])=>{const o=objects.get(key(x,y));return o&&o.type==="job"&&o.id===J.id;}))continue;
    const was=P?jobLift(P):null;
    const holds=s.x>0&&S.tiles(s.x,s.y).every(([x,y])=>{
      if(!inB(x,y)||terrain[key(x,y)]===T_WATER)return false;
      const o=objects.get(key(x,y)); return !o||!!TOWN_SOFT[o.type]||o.type==="item"||!!NODE_TYPES[o.type];
    });
    if(holds){jobLay(J.id,s.x,s.y,was);continue;}
    const m=townFind(J.vill), p=m&&jobSpot(S,m.x+J.at[0],m.y+J.at[1]);
    if(p)jobLay(J.id,p.x,p.y,was); else s.x=s.y=-1;
  }
  /* what the town makes goes on board from the next voyage on: a load that is
     half way never changes under the robots */
  if(st.sail<0&&jobOpen("field")&&jobOpen("yard"))st.sail=isleHarbour()?islesState().list.length+1:0;
}
/* the player moves it (town.js), and what grew under it grows there again */
function jobMove(id,x,y){
  const P=jobPlot(id); if(!P)return false;
  if(townWhy(x,y,jobCtx(P),0,P.S))return false;
  jobLay(id,x,y,jobLift(P));
  worldTidy(); saveSoon();
  return true;
}
const jobCtx=P=>townCtx(new Set(P.S.tiles(P.x,P.y).map(t=>key(t[0],t[1]))));
/* what stands between a place and its next size: null when it has none */
function jobNext(id){
  const L=JOB_BY[id].lv[jobsState()[id].lv+1];
  return L?{cost:L.cost,folk:L.folk,ok:coins>=L.cost&&jobFolk()>=L.folk}:null;
}
/* "" when it grew, else why it did not */
function jobGrow(id){
  const s=jobsState()[id], P=jobPlot(id), nx=jobNext(id);
  if(!P||!nx||!nx.ok)return "no";
  const S=jobShape(id,s.lv+1), C=jobCtx(P);
  /* where it is, if it fits: over the same ground, or a step to a side */
  let p=null;
  for(const [i,j] of JOB_NEAR.slice(0,60))if(!townWhy(P.x+i,P.y+j,C,0,S)&&jobAir(S,P.x+i,P.y+j)){p={x:P.x+i,y:P.y+j};break;}
  p=p||jobSpot(S,P.x,P.y);
  if(!p)return "room";
  coins-=nx.cost; jobLift(P); s.lv++;
  jobLay(id,p.x,p.y); worldTidy();
  jobLog[id].length=0;                      // the sign counts the new place from here
  updateHud(); saveSoon();
  return "";
}

/* ---------------- what is done there ----------------
   The interpreter asks these (interpreter.js): is this tile what a Walk To
   looks for, is the bed dry, and what Collect, Water, Drop and Read do. */
function jobAim(what,o){
  if(what==="next bed")return o.p==="bed";
  if(what==="belt")return o.p==="belt";
  if(what==="mailbox")return o.p==="mail";
  const q=what.split(" ");                  // "red crate", or a number's own: "no crate 1", "no house 5"
  if(q[0]==="no")return !!o.s&&o.p===q[1]&&o.i===+q[2];
  return q[1]==="crate"&&o.p==="crate"&&JOB_COL[o.i-1]===q[0];
}
/* a Walk To that is given a NUMBER: the crate of that number with a plank in
   the hands, otherwise the house */
function jobAimNo(r,v){
  const n=Number(v), P=jobPlot(r.hold&&r.hold.t==="plank"?"yard":"post");
  return P&&v!==""&&Number.isInteger(n)&&n>=1&&n<=P.S.n?"no "+(P.id==="yard"?"crate ":"house ")+n:null;
}
/* the places a player may pick for a Walk To (villageTargets, village.js) */
function jobTargets(){
  const out=[], y=jobPlot("yard");
  if(jobOpen("field"))out.push("next bed");
  if(y){out.push("belt");for(let i=0;i<y.S.n;i++)out.push(JOB_COL[i]+" crate");}
  if(jobOpen("post"))out.push("mailbox");
  return out;
}
const JOB_WORLD={"next bed":1,belt:1,mailbox:1}; for(const c of JOB_COL)JOB_WORLD[c+" crate"]=1;
/* the questions a player may pick for an ❓ If, in the world */
function jobConds(L){
  const y=jobPlot("yard");
  return L.filter(c=>c==="bedDry"?jobOpen("field"):c.slice(-5)==="Plank"?!!y&&JOB_COL.indexOf(c.slice(0,-5))<y.S.n:true);
}
const jobDry=o=>!!(o&&o.type==="job"&&o.p==="bed"&&now>=o.dryAt);
/* The bed after the last one this robot was sent to, in the order they stand,
   whether it is dry or not: looking is the program's job. A bed another robot
   has called is passed over, and a second robot starts at the other end, so
   two that run the same program share the field. `at`: the walk is asked again. */
function jobBedWalk(r,at){
  const P=jobPlot("field"); if(!P)return null;
  const n=P.S.n, tile=i=>[P.x+P.S.beds[i].dx,P.y+P.S.beds[i].dy];
  if(at&&r.bed!=null&&r.bed<n){
    const [x,y]=tile(r.bed), path=pathTo(r,x,y);
    if(path)return {x,y,path};
  }
  let i=r.bed!=null&&r.bed<n?r.bed+1:-1;
  if(i<0){
    const q=robots.find(q=>q!==r&&q.running&&q.bed!=null);
    i=q?q.bed+(n>>1):0;
  }
  for(let pass=0;pass<2;pass++)for(let j=0;j<n;j++){
    const b=(i+j)%n, [x,y]=tile(b);
    if(!pass&&claimedByOther(r,key(x,y)))continue;
    const path=Math.abs(r.x-x)+Math.abs(r.y-y)===1?[]:pathTo(r,x,y);
    if(path){r.bed=b;return {x,y,path};}
  }
  return null;
}
/* the planks on the belt, one a tile. One is taken, those before it move up
   and a new one comes in. */
let jobBelt=[], jobBeltT=[];
const jobPlankNew=()=>1+Math.floor(Math.random()*(jobPlot("yard")?jobPlot("yard").S.n:3));
function jobBeltFill(w){ jobBeltT=[]; jobBelt=Array.from({length:w},jobPlankNew); }

function jobCollect(r,a,o){
  if(o.p!=="belt"&&o.p!=="mail"){r.blocked=true;sfxIf(r,"miss");if(o.p==="bed")jobSay(r,"water");return;}
  if(r.hold){r.blocked=true;robotMoment(r,"stuff");jobSay(r,"full");return;}
  if(!useEnergy(r,2))return;
  if(o.p==="belt"){
    const n=jobBelt[o.i]||jobPlankNew();
    r.hold={t:"plank",n};
    const go=()=>{
      jobBelt.splice(o.i,1); jobBelt.unshift(jobPlankNew());
      const t=performance.now(); for(let i=0;i<=o.i;i++)jobBeltT[i]=t;
    };
    const seen=atContact(r,()=>{go();r.pop=1;sfxIf(r,"lift");});
    r.hold.from=performance.now()+seen;
    jobSay(r,"plank",n,true);
  }else{
    const P=jobPlot("post"), n=1+Math.floor(Math.random()*(P?P.S.n:6));
    r.hold={t:"letter",n};
    r.hold.from=performance.now()+atContact(r,()=>{r.pop=1;sfxIf(r,"get",{n:1});});
    jobSay(r,"letter",n,true);
  }
}
function jobWater(r,a,o){
  if(!o||o.type!=="job"||o.p!=="bed"){r.blocked=true;sfxIf(r,"miss");jobSay(r,"nobed");return;}
  if(!useEnergy(r,2))return;
  const dry=jobDry(o);
  o.dryAt=now+JOB_DRY[0]+Math.random()*(JOB_DRY[1]-JOB_DRY[0]);
  const ms=atContact(r,()=>{sfxIf(r,"splash");if(dry){r.pop=1;burst(a.x,a.y,"leaf");}});
  if(dry){o.wet=performance.now()+ms;jobDone(r,"field",a.x,a.y,ms);jobSay(r,"dry",0,true);}
  else{jobSlip("field","wet");jobSay(r,"wet");}
}
function jobDrop(r,a,o){
  const h=r.hold, plank=h.t==="plank", id=plank?"yard":"post", to=o&&o.type==="job"&&o.p===(plank?"crate":"house")?o:null;
  r.hold=null;
  if(r.anim)r.anim.item=jobItem(h);
  if(to&&to.i===h.n){
    const ms=atContact(r,()=>{to.got=performance.now();sfxIf(r,plank?"brick":"good");burst(a.x,a.y,plank?"dust":"sparkle");});
    jobDone(r,id,a.x,a.y,ms);
    return;
  }
  /* the wrong one, or nowhere: it goes back where it came from */
  r.blocked=true;
  atContact(r,()=>sfxIf(r,"no"));
  if(to){jobSlip(id,"wrong",h.n,to.i);jobSay(r,plank?"crate":"house",plank?[h.n,to.i]:h.n);}
  else{jobSlip(id,"away");jobSay(r,plank?"belt":"box");}
}
/* 📖 Read: the number of what is in its hands, or of what stands in front;
   anything else is how full the bag is, as it always was */
function jobRead(r,src,o){
  if(src==="held"&&r.hold)return r.hold.n;
  if(src==="ahead"&&o&&o.type==="job"&&(o.p==="house"||o.p==="crate"))return o.i;
  return bagCount(r);
}
const jobItem=h=>h.t==="plank"?"plank:"+(h.n-1):"letter:"+h.n;

/* ---------------- a job done ----------------
   jobLog holds when each was done, for the sign's minute. A night counts its
   jobs and touches neither the sign nor the best minute (night.js). */
const jobLog={field:[],yard:[],post:[]};
function jobRate(id){
  const L=jobLog[id];
  while(L.length&&(L[0]<=now-JOB_MIN||L[0]>now))L.shift();
  return L.length;
}
function jobDone(r,id,x,y,ms){
  const J=JOB_BY[id], s=jobsState()[id], was=jobFolk();
  s.n++; r.jobAt=id;
  coins+=J.pay; totals.earned+=J.pay;
  if(typeof noteEarning==="function")noteEarning(J.pay);
  addXP(2);
  const aboard=J.good&&jobAboard(J.good);
  if(nightBusy)return;
  const L=jobLog[id];
  L.push(now);
  const n=jobRate(id);
  if(n>s.best){ s.best=n; if(n>3)jobBestSoon(id); }
  const pop=()=>{addPop(x,y,aboard?"+1 "+J.em:"+"+J.pay+" 🪙");if(!aboard)coinFlash();};
  if(ms)fxDue.push({at:performance.now()+ms,fn:pop}); else pop();
  if(jobFolk()>was)jobWelcome();
}
/* what the boat asks of the town goes on board by itself; how many it took */
function jobAboard(k,n=1){
  const st=villageCur(), take=st&&st.need[k]?Math.min(n,villageLeft(st)[k]||0):0; if(!take)return 0;
  const v=villageState(); v.got[k]=(v.got[k]||0)+take;
  if(!nightBusy&&!villageLeft(st)[k])villageCheck();
  return take;
}
/* the rest of a night's jobs, at the rate of its sample (night.js): they are
   done and on board, and the coins are the night's own sum */
function jobNight(id,n){
  if(!(n>0))return;
  jobsState()[id].n+=n;
  const v=villageState(), was=nightBusy;
  nightBusy=true; try{ if(JOB_BY[id].good)jobAboard(JOB_BY[id].good,n); }finally{ nightBusy=was; }
}
/* the last thing that went wrong at a place, for its card and the strip */
const jobSlips={};
function jobSlip(id,k,a,b){ if(!nightBusy)jobSlips[id]={k,a,b,t:now}; }

/* ---------------- what the robot says ----------------
   A mistake is said by whoever makes it; what it sees on the way ("it says 5")
   only by the robot the player is with, or four robots talk at once. */
const JOB_CN={red:["red","אדום"],blue:["blue","כחול"],yellow:["yellow","צהוב"],green:["green","ירוק"],purple:["purple","סגול"]};
const jobCol=n=>twL(JOB_CN[JOB_COL[n-1]]);
const JOB_SAY={
  dry:["Dry. Watering!","יבש. משקה!"],
  wet:["It was still wet!","עוד היה רטוב!"],
  water:["This needs water","כאן צריך להשקות"],
  nobed:["There is no bed here","אין כאן ערוגה"],
  plank:["A {0} one!","קרש {0}!"],
  letter:["It says {0}","כתוב כאן {0}"],
  full:["My hands are full!","הידיים שלי מלאות!"],
  crate:["{0} in the {1} crate? No!","{0} לארגז ה{1}? לא!"],
  house:["This one is for house {0}!","המכתב הזה לבית {0}!"],
  belt:["Back to the belt","חוזר למסוע"],
  box:["Back to the mailbox","חוזר לתיבת הדואר"]
};
const jobCap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function jobSay(r,k,a,mine){
  if(nightBusy||(mine&&robots[selRobot]!==r))return;
  let s=twL(JOB_SAY[k]);
  if(k==="plank")s=s.replace("{0}",jobCol(a));
  else if(k==="crate")s=jobCap(s.replace("{0}",jobCol(a[0])).replace("{1}",jobCol(a[1])));
  else s=s.replace("{0}",a);
  r.say={txt:s,until:now+(mine?1100:1900)};
}
