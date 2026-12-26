"use strict";
/* =====================================================================
   The town's places of work on the map, and the people who live there
   ---------------------------------------------------------------------
   jobs.js has the rules and jobs-art.js the pictures. This draws them where
   they stand: the ground of a place under everything (jobGroundDraw), what is
   on each of its tiles in its own row like every other thing on the map
   (jobDraw), its wooden sign, and the people on the streets.

   A picture never runs ahead of the robot: a bed is wet when the water lands
   on it (o.wet) and a crate gives when the plank does (o.got), which is the
   moment the interpreter's atContact says.
   ===================================================================== */
const JOB_PLANTS=["plant0","plant1","plant2"];
const jobEase=k=>1-Math.pow(1-Math.max(0,Math.min(1,k)),3);
/* a thing that was just given something: down a little and back */
function jobGive(at){
  const k=at?(performance.now()-at)/420:1;
  return k<0||k>=1?0:Math.sin(k*Math.PI*2)*(1-k);
}

/* ---------------- the ground ---------------- */
/* a plot of sandy earth, w by h px */
function jobSoil(x,y,w,h){
  ctx.fillStyle="rgba(60,84,24,.3)";rr(ctx,x-2,y+3,w+4,h+4,18);ctx.fill();
  ctx.fillStyle="#d3bb80";rr(ctx,x,y,w,h,16);ctx.fill();
  ctx.fillStyle="rgba(255,240,196,.38)";rr(ctx,x+5,y+5,w-10,h-10,12);ctx.fill();
}
function jobBeltPic(x,y,w,t){
  ctx.fillStyle="rgba(60,48,20,.3)";rr(ctx,x+4,y+10,w,40,10);ctx.fill();
  ctx.fillStyle="#8a8fa5";rr(ctx,x,y+4,w,40,10);ctx.fill();
  ctx.fillStyle="#c9ccda";rr(ctx,x,y,w,38,10);ctx.fill();
  const g=ctx.createLinearGradient(0,y,0,y+38);g.addColorStop(0,"#4a4668");g.addColorStop(1,"#2b2844");
  ctx.fillStyle=g;rr(ctx,x+4,y+5,w-8,27,7);ctx.fill();
  /* its chevrons run on while a plank is moving up */
  let run=0;for(const at of jobBeltT)if(at)run=Math.max(run,1-(performance.now()-at)/JOB_SLIDE);
  const o=run>0?(1-jobEase(1-run))*-16:0;
  ctx.save();rr(ctx,x+4,y+5,w-8,27,7);ctx.clip();
  ctx.strokeStyle="rgba(255,255,255,.12)";ctx.lineWidth=2;ctx.beginPath();
  for(let a=x-4+o;a<x+w;a+=16){ctx.moveTo(a,y+7);ctx.lineTo(a+5,y+18);ctx.lineTo(a,y+30);}
  ctx.stroke();ctx.restore();
}
/* the ground of a place whose top left corner is at (X,Y) */
function jobBase(S,X,Y,t){
  const w=S.w*TILE, h=S.d*TILE;
  if(S.id==="post"){
    ctx.lineJoin=ctx.lineCap="round";ctx.beginPath();jobRoadLine(S,X,Y);townEarth();return;
  }
  jobSoil(X-9,Y-7,w+18,h+15);
  if(S.id==="yard")jobBeltPic(X-2,Y+3,w+4,t);
}
/* the Post's street: one in front of each row of houses, joined in the middle */
function jobRoadLine(S,X,Y,gate){
  const mx=X+(S.hw+.5)*TILE, y0=Y+(S.d-.5)*TILE;
  for(let r=1;r<S.d;r+=2){ctx.moveTo(X+TILE*.4,Y+(r+.5)*TILE);ctx.lineTo(X+(S.w-.4)*TILE,Y+(r+.5)*TILE);}
  if(gate===0){ctx.moveTo(mx,y0);ctx.lineTo(mx,Y+S.d*TILE+4);}
  else if(gate===1){ctx.moveTo(X+TILE*.4,y0);ctx.lineTo(X-4,y0);}
  else if(gate===3){ctx.moveTo(X+(S.w-.4)*TILE,y0);ctx.lineTo(X+S.w*TILE+4,y0);}
}
const jobLeft=P=>[(P.x-P.S.hw)*TILE,(P.y-P.S.d+1)*TILE];
/* where a street may meet a place: [tile, tile, the way from it to the place] */
function jobGates(P){
  const {x,y,S}=P, side=S.id==="post"?y:y-(S.d>>1);
  const G=[[x-S.hw-1,side,1],[x+S.hw+1,side,3],[x,y+1,0]];
  if(S.id==="field")G.push([x,y-S.d,2]);
  return G;
}
/* added to the line townPathDraw is drawing, when the Post stands at the same
   height as the streets */
function jobRoads(L){
  const P=jobPlot("post"); if(!P||jobInHand("post")||liftOf(P.x,P.y)!==L)return;
  const [X,Y]=jobLeft(P); jobRoadLine(P.S,X,Y,P.gate?P.gate[2]:-1);
}
function jobGroundDraw(t,x0,y0,x1,y1){
  const home=liftOf(homePos.x,homePos.y);
  for(const P of jobsHere()){
    const S=P.S; if(jobInHand(P.id)||P.x+S.hw+1<x0||P.x-S.hw-1>x1||P.y+1<y0||P.y-S.d>y1)continue;
    const L=liftOf(P.x,P.y);
    if(P.id==="post"&&L===home)continue;                    // drawn with the streets
    ctx.save();ctx.translate(0,-L);jobBase(S,...jobLeft(P),t);ctx.restore();
  }
}

/* ---------------- what is on a tile ----------------
   q is a part of a place (jobShape) and o its object on the map; a place in
   the player's hand (jobGhost) has only the part. */
const JOB_SLIDE=380, JOB_SEEN={bed:1,belt:1,crate:1,house:1,mail:1};
function jobPart(S,q,o,x,y,t){
  const nowP=performance.now(), p=q.p, i=q.i;
  if(p==="bed"){
    const dry=!!o&&(jobDry(o)||(o.wet&&nowP<o.wet)), col=(i/S.d|0)%3, up=o&&o.wet?jobEase((nowP-o.wet)/420):1;
    CC_JOBS.put(ctx,dry?"beddry":"bedwet",x,y,.9,.88,0);
    const pic=JOB_PLANTS[col]+(dry?"d":""), g=jobGive(o&&o.wet);
    if(dry||up>=1&&!g){CC_JOBS.put(ctx,pic,x,y,.82,44/48,13);return;}
    /* it stands up again as it drinks */
    const fx=(x+.5)*TILE, fy=(y+.94)*TILE-13;
    ctx.save();ctx.translate(fx,fy);ctx.scale(1-g*.1,(.6+.4*up)+g*.16);ctx.translate(-fx,-fy);
    CC_JOBS.put(ctx,pic,x,y,.82,44/48,13);ctx.restore();
  }else if(p==="belt"){
    const n=o?jobBelt[i]:i%S.n+1; if(!n)return;
    const k=o&&jobBeltT[i]?jobEase((nowP-jobBeltT[i])/JOB_SLIDE):1;
    if(i===0&&k<1)ctx.globalAlpha=k;
    CC_JOBS.put(ctx,"plank"+(n-1),x-(1-k),y,.84,.75,19);
    ctx.globalAlpha=1;
  }else if(p==="crate"||p==="house"||p==="mail"){
    const g=jobGive(o&&o.got), fx=(x+.5)*TILE, fy=(y+.94)*TILE;
    if(g){ctx.save();ctx.translate(fx,fy);ctx.scale(1+g*.06,1-g*.1);ctx.translate(-fx,-fy);}
    if(p==="crate")CC_JOBS.put(ctx,"crate"+(i-1),x,y,.92,48/54,1);
    else if(p==="mail")CC_JOBS.put(ctx,"mail",x,y,.86,50/56,2);
    else CC_JOBS.put(ctx,"house"+((i-1)%CC_JOBS.HOUSES),x,y,.92,66/72,2,i);
    if(g)ctx.restore();
  }
}
function jobDraw(o,x,y,t,bare){
  if(jobInHand(o.id)||!JOB_SEEN[o.p])return;
  const P=jobPlot(o.id); if(!P)return;
  jobPart(P.S,o,o,x,y,t);
  if(o.p==="house"&&!bare&&window.CC_AIR)CC_AIR.seen.lamps.push([(x+.5)*TILE,(y+.6)*TILE-liftOf(x,y),TILE*.6,.45]);
}
/* the whole of it in the player's hand, its feet at (px,py) (townAimDraw) */
function jobGhost(S,px,py,t){
  const X=px-S.w*TILE/2, Y=py-TOWN_FOOT*TILE-(S.d-1)*TILE;
  ctx.save();ctx.translate(X,Y);
  jobBase(S,0,0,t);
  for(const q of S.parts)if(q.s)jobPart(S,q,null,q.dx+S.hw,q.dy+S.d-1,t);
  ctx.restore();
}

/* ---------------- the sign ----------------
   "The Field · 9 a minute": what this place did in the last minute, on a board
   at its front edge. It is gold for a moment when that is its best yet. */
const JOB_MINUTE=["{0} a minute","{0} בדקה"];
const jobGold={};
function jobBestSoon(id){ jobGold[id]=performance.now(); }
function jobSignText(id){
  const n=jobRate(id), name=twL(TOWN_SAY[id].name);
  return n?name+" · "+twL(JOB_MINUTE).replace("{0}",n):name;
}
/* where its middle is, in world px without the lift: before the front edge, in
   the middle, or beside the street when that comes in there */
function jobSignAt(P,w){
  const open=P.gate&&P.gate[2]===0;
  return [open?(P.x-P.S.hw)*TILE+w/2:(P.x+.5)*TILE,(P.y+1)*TILE+(P.id==="post"?13:19)];
}
function jobSigns(t,x0,y0,x1,y1){
  const px=Math.round(clamp(12.5/cam.scale,12.5,20));
  for(const P of jobsHere()){
    const S=P.S; if(jobInHand(P.id)||P.x+S.hw+2<x0||P.x-S.hw-2>x1||P.y+2<y0||P.y>y1)continue;
    const txt=jobSignText(P.id);
    ctx.save();
    ctx.translate(0,-liftOf(P.x,P.y));
    ctx.font='bold '+px+'px "Fredoka",sans-serif';ctx.textAlign="center";ctx.textBaseline="middle";
    const w=ctx.measureText(txt).width+px*1.4, h=px*1.8, [X,Y]=jobSignAt(P,w);
    const k=jobGold[P.id]?(performance.now()-jobGold[P.id])/3500:1, gold=k<1;
    ctx.fillStyle="rgba(20,30,8,.28)";rr(ctx,X-w/2+2,Y-h/2+4,w,h,7);ctx.fill();
    ctx.fillStyle="#8a5426";rr(ctx,X-w/2,Y-h/2+2.5,w,h,7);ctx.fill();
    const g=ctx.createLinearGradient(0,Y-h/2,0,Y+h/2);
    g.addColorStop(0,gold?"#ffeaa0":"#eec28a");g.addColorStop(1,gold?"#ffc23d":"#c4823f");
    ctx.fillStyle=g;rr(ctx,X-w/2,Y-h/2,w,h,7);ctx.fill();
    ctx.fillStyle="#3b2210";ctx.direction=sayDir(txt);ctx.fillText(txt,X,Y+.5);
    ctx.restore();
  }
}

/* ---------------- the people ----------------
   Small robots who live in the town. They walk its streets, stop at a corner
   and walk on; nothing in the rules knows about them. Every one there is lives
   in player.jobs as a number (jobFolk), so nobody is saved. */
const FOLK_COL=["#54d66a","#ff8ad0","#5ab8ff","#ff9d6b","#b184ff","#4dd4c0"];
const FOLK_MOST=12, FOLK_S=.74, FOLK_MS=900;        // on the map at once; their size; a tile's walk
let folk=[], folkMap=null, folkAt=-1;
/* the streets as tiles with their neighbours */
function folkStreets(){
  if(folkMap&&folkAt===townStamp)return folkMap;
  const L=townPaths(), on=new Set(), P=jobPlot("post"), home=liftOf(homePos.x,homePos.y);
  for(const p of L)for(const [x,y] of p)on.add(key(x,y));
  on.delete(key(homePos.x,homePos.y));
  if(P&&P.gate&&liftOf(P.x,P.y)===home)for(let r=1;r<P.S.d;r+=2)for(let i=-P.S.hw;i<=P.S.hw;i++)on.add(key(P.x+i,P.y-P.S.d+1+r));
  folkMap=new Map(); folkAt=townStamp;
  for(const k of on){
    const x=k%W,y=(k/W)|0,to=[];
    for(let d=0;d<4;d++){const n=key(x+DX[d],y+DY[d]);if(inB(x+DX[d],y+DY[d])&&on.has(n))to.push(d);}
    if(to.length)folkMap.set(k,to);
  }
  return folkMap;
}
const folkStill=()=>{try{return matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(_){return false;}};
/* one frame of a walk, drawn once: [colour][which way][which part of the stride] */
const folkPics=new Map(), FOLK_STEPS=8;
function folkPic(col,dir,step){
  const id=col+"_"+dir+"_"+step; let c=folkPics.get(id); if(c)return c;
  const s=TILE*CC_RIG.UNIT*FOLK_S, w=TILE*1.1, h=TILE*1.3, R=2;
  c=document.createElement("canvas");c.width=Math.ceil(w*R);c.height=Math.ceil(h*R);c.lw=w;c.lh=h;
  const g=c.getContext("2d");g.setTransform(R,0,0,R,0,0);
  const at={fs:DX[dir]||0,dir,turn:1};
  const P=step<0?CC_RIG.pose("idle",0,0,at):CC_RIG.pose("walk",0,step/FOLK_STEPS*620,at);
  CC_RIG.drawStill(g,w/2,h-6,s,CC_RIG.DIRYAW[dir]+(dir===2&&step<0?.35:0),FOLK_COL[col],P,{t:0,kind:"robo",wear:{}});
  folkPics.set(id,c);
  return c;
}
/* a new one comes out where a street ends, and hops */
function folkNew(i,M){
  const all=[...M.keys()], ends=all.filter(k=>M.get(k).length===1), k=(ends.length?ends:all)[Math.floor(Math.random()*(ends.length||all.length))];
  return {k,dir:M.get(k)[0],u:0,wait:.4+Math.random()*2,col:i%FOLK_COL.length,born:folk.length&&jobFolk()===i+1?performance.now():0};
}
function folkTick(M,dt){
  const n=Math.min(FOLK_MOST,jobFolk(),Math.max(1,M.size>>1));
  if(!M.size){folk=[];return;}
  if(folk.length>n)folk.length=n;
  while(folk.length<n)folk.push(folkNew(folk.length,M));
  folkWalk(folk,M,dt,()=>FOLK_MS);
}
/* one frame of their walk, and of everybody else's who walks these streets
   (deep.js); `ms` is how long one of them takes for a tile */
function folkWalk(L,M,dt,ms){
  const still=folkStill();
  for(const f of L){
    if(!M.has(f.k)||(f.u&&!M.get(f.k).includes(f.dir))){Object.assign(f,folkNew(L.indexOf(f),M),{born:0});}
    if(still){f.u=0;continue;}
    if(f.wait>0){f.wait-=dt;if(f.wait>0)continue;}
    f.u+=dt*1000/ms(f);
    if(f.u<1)continue;
    f.u=0; f.k=key(f.k%W+DX[f.dir],((f.k/W)|0)+DY[f.dir]);
    const to=M.get(f.k)||[], on=to.filter(d=>d!==(f.dir+2)%4);
    if(!on.length){f.dir=to[0]||0;f.wait=1.2+Math.random()*3;}                    // a dead end: a rest, and back
    else if(!on.includes(f.dir)||Math.random()<.4)f.dir=on[Math.floor(Math.random()*on.length)];
    if(on.length>1&&Math.random()<.25)f.wait=.5+Math.random()*2;
  }
}
/* `over` puts back what stands in front of one (render.js) */
function folkDraw(t,x0,y0,x1,y1,over){
  if(!villageIsOpen()||!jobFolk()){folk=[];return;}
  const M=folkStreets(); folkTick(M,Math.min(.1,lastDtSec));
  const L=liftOf(homePos.x,homePos.y);
  for(const f of [...folk].sort((a,b)=>a.k-b.k)){
    f.rx=f.k%W+DX[f.dir]*f.u; f.ry=((f.k/W)|0)+DY[f.dir]*f.u;
    if(f.rx<x0-1||f.rx>x1+1||f.ry<y0-1||f.ry>y1+1)continue;
    const going=f.u>0, c=folkPic(f.col,going?f.dir:2,going?Math.floor(t/620*FOLK_STEPS+f.col*3)%FOLK_STEPS:-1);
    const hop=f.born?Math.max(0,1-(performance.now()-f.born)/900):0, up=hop?Math.abs(Math.sin(hop*9))*14*hop:0;
    f.cx=(f.rx+.5)*TILE; f.gy=(f.ry+.5+CC_RIG.FOOT)*TILE-L;
    ctx.drawImage(c,f.cx-c.lw/2,f.gy-c.lh+6-up,c.lw,c.lh);
    over(f.rx,f.ry,L,f.cx,f.gy,TILE*.8);
  }
  for(const f of folk){
    if(!f.say)continue;
    if(performance.now()>f.say.until){f.say=null;continue;}
    folkBubble(f.say.txt,f.cx,f.gy-TILE*.86);
  }
}
function folkBubble(txt,x,y){
  ctx.save();
  ctx.font='bold 12px "Fredoka",sans-serif';ctx.textAlign="center";
  const w=ctx.measureText(txt).width+18;
  ctx.fillStyle="#fff";rr(ctx,x-w/2,y-24,w,21,10);ctx.fill();
  ctx.beginPath();ctx.moveTo(x-5,y-4);ctx.lineTo(x+5,y-4);ctx.lineTo(x,y+3);ctx.closePath();ctx.fill();
  ctx.fillStyle="#241b45";ctx.direction=sayDir(txt);ctx.fillText(txt,x,y-9);
  ctx.restore();
}
/* somebody tapped says something: about the place they like, and now and then
   something worth knowing about its program */
const FOLK_SAY={
  any:[["Hello! I live here now","שלום! עכשיו אני גר כאן"],["What a lovely town","איזו עיר יפה"],["Your robots work so well!","איזה יופי הרובוטים עובדים!"]],
  field:[["The carrots here are great","הגזרים כאן מצוינים"],["A wet bed needs no water","ערוגה רטובה לא צריכה מים"]],
  yard:[["Red goes with red","אדום הולך עם אדום"],["The planks go to the boat","הקרשים הולכים לסירה"]],
  post:[["I got a letter today!","קיבלתי היום מכתב!"],["The number says which house","המספר אומר איזה בית"]]
};
function folkTap(wx,wy){
  const f=folk.find(f=>f.cx!=null&&Math.abs(wx-f.cx)<TILE*.42&&wy<f.gy+8&&wy>f.gy-TILE*.8); if(!f)return false;
  const L=FOLK_SAY.any.concat(...jobsHere().map(P=>FOLK_SAY[P.id])), last=f.said==null?Math.floor(Math.random()*L.length):f.said;
  f.said=(last+1)%L.length; f.wait=Math.max(f.wait,2.6);
  f.say={txt:twL(L[f.said]),until:performance.now()+2600};
  if(typeof sfx==="function")sfx("bip");
  return true;
}
/* somebody new moved in (jobDone). The first time, it is said */
function jobWelcome(){
  if(jobFolk()===1)worldNews(twL(["🏡 Somebody moved into your town!","🏡 מישהו עבר לגור בעיר שלך!"]),false,60000,"hello");
}
