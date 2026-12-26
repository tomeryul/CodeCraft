"use strict";
/* =====================================================================
   The Deep: the cave, its laws, and the robot that goes down by its rules
   ---------------------------------------------------------------------
   Nothing here touches the page: deep-ui.js plays what `descend` worked out,
   and test/deep.js runs the same file for eighty layers at a time.

   THE CAVE is nine columns wide and has no floor. Every 25 rows is a STATION
   (the battery is full again there), every 50 a new LAYER with a hidden LAW of
   its own: what stands beside an opening says on which side the next one is.
   A stretch between two stations is drawn again and again until it does what
   it is there for. The first of a layer can be got through by looking about,
   which is how its openings come into the journal; the second only by knowing
   the law. A battery is just enough for a robot that knows, and not for one
   that looks on the wrong side three times.

   So a program is never finished: it stops in the next layer, and what it
   needs there is not more of the same but a rule nobody has told it yet.
   Measured: four caves of eighty layers, eighty different laws in each, all of
   them passable, and in 310 of 320 the program that knew every law so far
   stopped in the very next layer.

   THIS FILE IS FROZEN from the day it ships (v298), as daygen.js and islegen.js
   are: a save holds a number and how deep the robot got, and the cave, its
   signs and the journal are made again from those. A different maker is
   another number (`g` in player.deep, deep.js) for what lies deeper than the
   player has been. test/deep.js pins it.
   ===================================================================== */
(function(root){
const W=9, SEG=25, LAYER=50, B=64;                 // columns, rows between stations, rows in a layer, steps in a battery
const COST={step:1,mine:2,bridge:2,take:1}, CRYSTAL=6;
const TRIES=4000;                                  // how often a stretch is drawn before the nearest one is taken

function rng(s){return ()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};}
function mix(a,b){let h=(a^0x9E3779B9)>>>0;h=Math.imul(h^(b+0x7F4A7C15),0x85EBCA6B)>>>0;h^=h>>>13;h=Math.imul(h,0xC2B2AE35)>>>0;return (h^(h>>>16))>>>0;}

/* ---------------- the laws ----------------
   What stands beside an opening is {mush,arrow,lamp,num}, and `m` is what came
   before it: the side of the last one, its number, and which one this is since
   the layer began. A law says "right" when its test is true. */
const P={
  blue:s=>s.mush==="blue", lit:s=>!!s.lamp, arrow:s=>s.arrow==="R", even:s=>s.num%2===0,
  last:(s,m)=>m.last==="R", more:(s,m)=>s.num>m.num, third:(s,m)=>m.i%3===2
};
const NEED={blue:"mush",lit:"lamp",arrow:"arrow",even:"num",more:"num"};
const big=k=>s=>s.num>k, sum=k=>(s,m)=>s.num+m.num>k;
function test(name){
  if(P[name])return P[name];
  const [n,k]=name.split(":"); return n==="big"?big(+k):sum(+k);
}
const needOf=name=>NEED[name]||(name.startsWith("big")||name.startsWith("sum")?"num":null);
function law(kind,parts){
  const T=parts.map(test), f=
    kind==="is"?T[0]:
    kind==="not"?(s,m)=>!T[0](s,m):
    kind==="same"?(s,m)=>T[0](s,m)===T[1](s,m):               // the second tells the truth only while the first holds
    kind==="and"?(s,m)=>T[0](s,m)&&T[1](s,m):
    kind==="or"?(s,m)=>T[0](s,m)||T[1](s,m):
    (s,m)=>T[0](s,m)?T[1](s,m):T[2](s,m);                     // if … then … else …
  return {kind,parts,f,signs:[...new Set(parts.map(needOf).filter(Boolean))],id:kind+"("+parts.join(",")+")"};
}
/* the first eight layers are written by hand: one new idea each */
const FIRST=[
  ()=>law("not",["blue"]),              // a sign says a side
  ()=>law("same",["lit","arrow"]),      // one sign says whether to believe the other
  ()=>law("is",["big:5"]),              // a number, big or small
  ()=>law("not",["last"]),              // no sign: the order is the law
  ()=>law("same",["last","lit"]),       // a sign that says "as before" or "the other side"
  ()=>law("is",["more"]),               // a number against the one before it
  ()=>law("and",["blue","big:5"]),      // two signs, and both have to be there
  ()=>law("is",["third"])               // counting
];
const NAMES=["blue","lit","arrow","even","last","more","third"];
function anyTest(r){
  const n=Math.floor(r()*(NAMES.length+4));
  return n<NAMES.length?NAMES[n]:n<NAMES.length+2?"big:"+(3+Math.floor(r()*4)):"sum:"+(7+Math.floor(r()*6));
}
/* the first ones the cave makes up have two parts, and only what was met before; later anything goes */
const EASY=["blue","lit","arrow","even","last","big:5","third"];
function makeLaw(r,i){
  const soon=i<12, kind=(soon?["same","same","and","or"]:["is","not","same","same","and","or","if","if","if"])[Math.floor(r()*(soon?4:9))],
    n=kind==="if"?3:(kind==="is"||kind==="not")?1:2, parts=[];
  while(parts.length<n){const t=soon?EASY[Math.floor(r()*EASY.length)]:anyTest(r); if(!parts.some(p=>p.split(":")[0]===t.split(":")[0]))parts.push(t);}
  return law(kind,parts);
}
function sample(signs,r){
  const s={};
  if(signs.includes("mush"))s.mush=r()<.5?"blue":"red";
  if(signs.includes("arrow"))s.arrow=r()<.5?"R":"L";
  if(signs.includes("lamp"))s.lamp=r()<.5;
  if(signs.includes("num"))s.num=1+Math.floor(r()*9);
  return s;
}
const ALL=["mush","arrow","lamp","num"];
/* how often two laws say the same, over a long made-up walk where every sign is there */
function agree(a,b,seed){
  const r=rng(seed||5), m={last:"R",num:5,i:0}, N=400; let same=0;
  for(let i=0;i<N;i++){const s=sample(ALL,r), A=a.f(s,m), C=b.f(s,m); if(A===C)same++; m.last=A?"R":"L";m.num=s.num;m.i++;}
  return same/N;
}
/* a law has to split its openings evenly enough to be seen */
function balance(a){
  const r=rng(9), m={last:"R",num:5,i:0}; let n=0;
  for(let i=0;i<400;i++){const s=sample(ALL,r), A=a.f(s,m); if(A)n++; m.last=A?"R":"L";m.num=s.num;m.i++;}
  return n/400;
}
const NEAR=.8;                                        // and not to be one the cave has already
const STAY=law("is",["last"]);                       // what a robot does that was told nothing: it tries the side that was right last

/* ---------------- the cave ----------------
   `known`: which draw each stretch turned out to be, from an earlier visit
   (C.tries). Looking for one takes up to a tenth of a second on a good phone;
   drawing one that is known takes nothing. */
/* the first stretch is written by hand: a free walk down, a rock, a wall, a
   stream, and five openings with the first law beside them */
const TOP=["##......#","##......#","####.####","####.####","####o####","#........","##.......","######.##","######.##",
  "##.......","##~~~~~~~","##.......","###.#####","###.#####","#......##",".......##","#.#######","#.#######","......###","...o..###",
  "####.####","####.####","##*.....#","##.....##","###.#####"];
function cave(seed,known){
  const laws=[], segs=[], tries=[];
  for(const n of Array.isArray(known)?known:[]){ if(!(Number.isInteger(n)&&n>=0&&n<TRIES))break; tries.push(n); }
  function lawOf(l){
    while(laws.length<=l){
      const i=laws.length;
      if(i<FIRST.length){laws.push(FIRST[i]());continue;}
      const r=rng(mix(seed,7000+i)); let L, n=0;
      do{
        L=makeLaw(r,i);n++; const b=balance(L); if(b<.3||b>.7||!L.signs.length){L=null;continue;}
        const near=n<400?NEAR:.9;
        if(laws.some(o=>agree(o,L,i)>near))L=null;
      }while(!L&&n<4000);
      laws.push(L||law("same",["lit","arrow"]));
    }
    return laws[l];
  }
  function top(){
    const G=(y,t,x,from,ly,mush,dir,a,b,i)=>({y,t,x,from,land:{y:ly,x:from},sign:mush?{mush}:null,dir,a,b,i});
    const gaps=[G(2,3,4,4,0,null,null,2,7,0),G(7,2,6,4,5,"red","R",2,8,0),G(12,2,3,6,9,"blue","L",2,8,1),
      G(16,2,1,3,14,"blue","L",0,6,2),G(20,2,4,1,18,"red","R",0,5,3),G(24,1,3,4,22,"blue","L",2,6,4)];
    return {k:0,rows:TOP.map(t=>t.split("")),gaps,out:3,mem:{last:"L",num:0,i:5},mem0:{last:"R",num:0,i:0},layer:0,off:0};
  }
  /* one stretch between two stations: 25 rows of cells and its openings, or
     null when this draw did not come out */
  function draw(k,r){
    const l=Math.floor(k*SEG/LAYER), L=lawOf(l), rows=[], gaps=[], y0=k*SEG;
    const prev=segs[k-1], mem=Object.assign({},prev.mem);
    if(k%(LAYER/SEG)===0){mem.i=0;mem.num=0;}              // a layer counts from its own first opening
    const mem0=Object.assign({},mem);
    let c=prev.out;
    const row=(a,b)=>{const q=Array(W).fill("#");for(let x=a;x<=b;x++)q[x]=".";return q;};
    /* a chamber round column c, with room on both sides of it */
    const span=(c,min)=>{const w=min+Math.floor(r()*(W-min+1)), lo=Math.max(0,c+2-w), hi=Math.min(W-w,c-1);
      const a=lo+Math.floor(r()*(hi-lo+1));return [a,a+w-1];};
    // the station: two rows, its lift at one end
    const a0=Math.max(0,Math.min(c-2,W-6)); let bounds=[a0,a0+5];
    rows.push(row(...bounds),row(...bounds));
    /* how thick each floor is and how high each chamber, so that it comes to 25 */
    const n=6+(r()<.4?1:0), T=Array(n).fill(1), H=Array(n-1).fill(2);
    for(let left=SEG-2-n-2*(n-1);left>0;){const i=Math.floor(r()*(2*n-1));if(i<n){if(T[i]<2){T[i]++;left--;}}else if(H[i-n]<3){H[i-n]++;left--;}}
    let land={y:0,x:c};
    /* on the second stretch of a layer the signs are chosen so that none of the
       laws already known reads most of them right */
    const old=k%(LAYER/SEG)?[()=>true,()=>false,STAY.f].concat(laws.slice(Math.max(0,l-8),l).map(o=>o.f)):[], bad=old.map(()=>0);
    const pick=mem=>{
      if(!old.length)return sample(L.signs,r);
      let best=null,top=-1;
      for(let q=0;q<4;q++){const s=sample(L.signs,r), w=L.f(s,mem), t=Math.min(...old.map((f,j)=>bad[j]+(f(s,mem)!==w?1:0)))+r()*.5;if(t>top){top=t;best=s;}}
      const w=L.f(best,mem);old.forEach((f,j)=>{if(f(best,mem)!==w)bad[j]++;});
      return best;
    };
    for(let i=0;i<n;i++){
      const s=pick(mem), want=L.f(s,mem), lim=want?Math.min(W-2,bounds[1]):Math.max(1,bounds[0]), room=want?lim-c:c-lim;
      if(room<1)return null;
      const g=want?c+1+Math.floor(r()*room):c-1-Math.floor(r()*room), at=rows.length;
      if(i===n-1&&(g<3||g>W-4))return null;                     // a stretch lets out near the middle
      for(let q=0;q<T[i];q++)rows.push(row(g,g));
      gaps.push({y:y0+at,t:T[i],x:g,from:c,land:{y:y0+land.y,x:land.x},sign:s,dir:want?"R":"L",a:bounds[0],b:bounds[1],i:mem.i});
      mem.last=want?"R":"L";mem.num=s.num||mem.num;mem.i++;
      c=g;
      if(i===n-1)break;
      bounds=span(c,old.length?8:6);land={y:rows.length,x:c};
      for(let q=0;q<H[i];q++){const z=row(bounds[0],bounds[1]);
        // a chamber is not a box: its upper rows may be narrower
        if(q<H[i]-1&&r()<.6){const s2=r()<.5;if(s2&&bounds[0]<c-1)z[bounds[0]]="#";else if(!s2&&bounds[1]>c+1)z[bounds[1]]="#";}
        rows.push(z);}
    }
    /* things in the way */
    const put=(x,y,ch)=>{if(rows[y]&&rows[y][x]===".")rows[y][x]=ch;};
    gaps.forEach(q=>{
      const by=q.y-y0-1;
      if(r()<.34)put(q.x,q.y-y0,"o");                           // a rock in the opening
      if(r()<.3){const a=Math.min(q.from,q.x),b=Math.max(q.from,q.x);if(b-a>1)put(a+1+Math.floor(r()*(b-a-1)),by,"o");}
      if(r()<.16){const x=q.dir==="R"?q.from-1-Math.floor(r()*2):q.from+1+Math.floor(r()*2);if(x>=q.a&&x<=q.b)put(x,by,"o");}
    });
    {const q=gaps[1+Math.floor(r()*(gaps.length-1))], y=q.land.y-y0+1;   // a stream right across a chamber
      if(y<q.y-y0-1&&r()<.8)for(let x=0;x<W;x++)if(rows[y][x]==="."||rows[y][x]==="o")rows[y][x]="~";}
    /* one crystal, beside the way in */
    for(let n=0;n<8;n++){const q=gaps[1+Math.floor(r()*(gaps.length-1))], y=q.land.y-y0, x=q.land.x+(r()<.5?-1:1);
      if(rows[y][x]==="."){rows[y][x]="*";break;}}
    return {k,rows,gaps,out:c,mem,mem0,layer:l};
  }
  const drawn=(k,n)=>draw(k,rng(mix(seed,k*4099+n)));
  /* how far a stretch is from what is asked of it; 0 is all of it */
  function offOf(s,k){
    const first=k%(LAYER/SEG)===0, know=price(s,true), hi=price(s,STAY);
    let lo=Math.min(hi,price(s,false,"R"),price(s,false,"L"));
    if(!first&&know<=B*.84&&lo>=B*1.1)for(let j=Math.max(0,s.layer-8);j<s.layer;j++)lo=Math.min(lo,price(s,laws[j]));   // nor by one of the laws found last
    let off=0;
    if(know>B*.84)off+=know-B*.84;
    if(first){if(hi>B*.99)off+=hi-B*.99;if(lo<B*.7)off+=(B*.7-lo)*.5;}
    else if(lo<B*1.1)off+=B*1.1-lo;
    if(new Set(s.gaps.map(g=>g.dir)).size<2)off+=6;
    return off;
  }
  /* find stretch k, for at most `ms`: true once it is there. In slices, so that
     the next layer is looked for while the player reads (deep-ui.js) */
  let hunt=null;
  function look(k,ms){
    const end=ms===Infinity?0:performance.now()+ms;
    for(let j=segs.length;j<=k;j++){
      if(!j){lawOf(0);segs[0]=top();tries[0]=0;continue;}
      if(tries[j]!=null){const s=drawn(j,tries[j]);if(s){s.off=0;segs[j]=s;continue;}tries.length=j;}
      if(!hunt||hunt.k!==j)hunt={k:j,n:0,best:null,off:1e9,at:0};
      while(hunt.n<TRIES){
        if(end&&hunt.n%16===0&&performance.now()>end)return false;
        const n=hunt.n++, s=drawn(j,n); if(!s)continue;
        const off=offOf(s,j);
        if(off<hunt.off){hunt.off=off;hunt.best=s;hunt.at=n;}
        if(!off)break;
      }
      hunt.best.off=hunt.off;segs[j]=hunt.best;tries[j]=hunt.at;tries.length=j+1;hunt=null;
    }
    return true;
  }
  const seg=k=>{ if(!segs[k])look(k,Infinity); return segs[k]; };
  /* what a stretch costs a robot that can do everything, with or without the law */
  function price(s,know,side){
    const old=typeof know==="object"?know:null, m=old?Object.assign({},s.mem0):null;
    let c=0;const at=(x,y)=>s.rows[y][x], enter=ch=>ch==="o"?COST.step+COST.mine:ch==="~"?COST.step+COST.bridge:COST.step;
    const y0=s.k*SEG;let y=0,x=s.gaps[0].from;
    for(const g of s.gaps){
      if(!g.dir){while(y<g.y-y0+g.t-1){y++;c+=enter(at(x,y));}continue;}
      const by=g.y-y0-1;
      while(y<by){y++;c+=enter(at(x,y));}
      if(old){side=old.f(g.sign,m)?"R":"L";m.last=g.dir;m.num=g.sign.num||m.num;m.i++;}
      else if(know)side=g.dir;
      const dug=new Set(), go=d=>{x+=d;const ch=at(x,y);c+=dug.has(x)?COST.step:enter(ch);dug.add(x);};
      if(side!==g.dir){const d=side==="R"?1:-1;while(x+d>=0&&x+d<W&&at(x+d,y)!=="#")go(d);side=g.dir;}
      while(x!==g.x)go(x<g.x?1:-1);
      for(let i=0;i<g.t;i++){y++;c+=enter(at(x,y));}
    }
    return c+1;
  }
  const cell=(x,y)=>x<0||x>=W||y<0?"#":seg(Math.floor(y/SEG)).rows[y%SEG][x];
  return {seed,cell,seg,lawOf,price,look,tries,has:k=>!!segs[k]};
}

/* ---------------- a rule ----------------
   {when:[condition,…], do}. The conditions about an opening are true for one
   beat only, on the tile where the robot comes out of it. */
const REMEMBER={sideL:1,sideR:1,flip:1,same:1};
/* what is remembered: a side by its name, the one of the opening before, or the
   other one than was said so far */
const sideAfter=(d,side,last)=>d==="sideL"?"L":d==="sideR"?"R":d==="same"?last:side==="L"?"R":"L";
const ASKS={always:0,rock:0,water:0,wall:0,crystal:0,passed:0,blue:0,red:0,arrR:0,arrL:0,lit:0,dark:0,even:0,odd:0,more:0,less:0,lastR:0,lastL:0,third:0,nthird:0,
  big:1,small:1,sum:1,sumle:1,in:1};
const isCond=c=>{if(typeof c!=="string")return false;const [n,k,z]=c.split(":");return Object.prototype.hasOwnProperty.call(ASKS,n)&&z===undefined&&(ASKS[n]?/^\d{1,5}$/.test(k):k===undefined);};
function holds(c,V){
  const [n,k]=c.split(":"), s=V.sign;
  switch(n){
    case "always":return true;
    case "rock":return V.ahead==="o";
    case "water":return V.ahead==="~";
    case "wall":return V.below==="#";
    case "crystal":return !!V.crystal;
    case "in":return Math.floor(V.y/LAYER)===+k;
  }
  if(!s)return false;
  switch(n){
    case "passed":return true;
    case "blue":return s.mush==="blue";
    case "red":return s.mush==="red";
    case "arrR":return s.arrow==="R";
    case "arrL":return s.arrow==="L";
    case "lit":return s.lamp===true;
    case "dark":return s.lamp===false;
    case "lastR":return V.m.last==="R";
    case "lastL":return V.m.last==="L";
    case "third":return V.m.i%3===2;
    case "nthird":return V.m.i%3!==2;
  }
  if(s.num==null)return false;
  switch(n){
    case "big":return s.num>+k;
    case "small":return s.num<=+k;
    case "even":return s.num%2===0;
    case "odd":return s.num%2===1;
    case "more":return s.num>V.m.num;
    case "less":return s.num<=V.m.num;
    case "sum":return s.num+V.m.num>+k;
    case "sumle":return s.num+V.m.num<=+k;
  }
  return false;
}

/* ---------------- the robot ----------------
   A program is a list of rules, read from the top every beat. A rule that
   remembers something is done at once and the reading goes on; the first one
   that DOES something ends the beat.
   o.built: how many stations stand below the first; the run ends at one that
   does not (deep.js says when the town has built it). */
function robot(C,rules,o){
  o=o||{};
  const built=o.built==null?1e9:o.built;
  const R={x:4,y:0,h:2,side:"R",bat:B,done:null,mods:new Map(),beats:0,waste:0,wrong:0,crystals:0,missed:0,log:[],m:{last:"R",num:0,i:0},
    station:0,rule:-1,act:null,seen:new Set()};
  const at=(x,y)=>R.mods.get(x+","+y)||C.cell(x,y);
  const free=ch=>ch==="."||ch==="="||ch==="*";
  const gapAt=y=>C.seg(Math.floor(y/SEG)).gaps.find(g=>y<g.y+g.t);
  let landed=null;
  const near=()=>[[0,1],[1,0],[-1,0],[0,-1]].map(([a,b])=>[R.x+a,R.y+b]).find(([x,y])=>y>=0&&at(x,y)==="*");
  const view=()=>{
    const dx=R.h===1?1:R.h===3?-1:0, dy=R.h===2?1:R.h===0?-1:0;
    const g=gapAt(R.y), sign=g&&g.land.y===R.y&&g.land.x===R.x&&landed!==g?g.sign:null;
    return {ahead:at(R.x+dx,R.y+dy),below:at(R.x,R.y+1),crystal:near(),sign,gap:g,y:R.y,m:R.m};
  };
  function step(dx,dy){
    const ch=at(R.x+dx,R.y+dy);
    R.h=dy>0?2:dy<0?0:dx>0?1:3;
    if(!free(ch)){R.act={t:"bump",ch,dx,dy};return ch;}
    if(R.bat<COST.step){R.done={why:"battery"};R.act={t:"empty"};return null;}
    const g=gapAt(R.y);
    R.bat-=COST.step;R.x+=dx;R.y+=dy;
    if(ch==="*")R.mods.set(R.x+","+R.y,".");
    if(dx&&g&&R.y<g.y&&(g.x-R.x)*dx<0){                     // walking away from the opening is waste
      R.waste++;if(R.wrongAt!==g){R.wrongAt=g;R.wrong++;}
    }
    if(dy>0&&g&&R.y===g.y+g.t){                              // through an opening
      if(g.dir){R.m={last:g.dir,num:g.sign.num||R.m.num,i:R.m.i+1};R.log.push({g,wrong:R.wrongAt===g});}
      landed=null;
    }
    if(dy>0&&R.y%SEG===0){
      if(R.y/SEG>built){R.done={why:"station",k:R.y/SEG};R.act={t:"unbuilt",dx,dy};return null;}
      R.bat=B;R.station=R.y/SEG;if(R.y%LAYER===0){R.m.i=0;R.m.num=0;}
      R.act={t:"station",dx,dy};
    }else R.act={t:"step",dx,dy};
    return null;
  }
  /* one beat; true while there is more to do */
  R.tick=function(){
    if(R.done)return false;
    R.beats++;
    const V=view();R.V=V;
    const key=[R.x,R.y,R.h,R.side,R.mods.size,R.station].join();
    if(R.seen.has(key)){
      const ch=V.ahead;R.done={why:ch==="o"?"rock":ch==="~"?"water":"loop"};R.act={t:"stuck"};return false;}
    R.seen.add(key);
    if(V.crystal){const c=V.crystal.join();if(R.lastCr!==c){R.lastCr=c;R.missed++;}}
    let hit=null;R.fired=[];R.rule=-1;
    for(let i=0;i<rules.length;i++){
      const r=rules[i], mem=REMEMBER[r.do];if((mem&&!V.sign)||!r.when.every(c=>holds(c,V)))continue;
      if(mem){R.side=sideAfter(r.do,R.side,R.m.last);R.fired.push(i);continue;}
      hit=r;R.rule=i;break;
    }
    if(V.sign)landed=V.gap;
    if(!hit){R.done={why:"norule",ch:V.ahead};R.act={t:"stuck"};return false;}
    let bad=null;
    switch(hit.do){
      case "down":bad=step(0,1);break;
      case "left":bad=step(-1,0);if(bad==null&&!R.done)R.h=2;break;
      case "right":bad=step(1,0);if(bad==null&&!R.done)R.h=2;break;
      case "search":{
        let d=R.side==="R"?1:-1;
        if(at(R.x+d,R.y)==="#"){R.side=R.side==="R"?"L":"R";d=-d;if(at(R.x+d,R.y)==="#"){bad="#";break;}}
        if(free(at(R.x+d,R.y))){step(d,0);if(!R.done)R.h=2;}
        else{R.h=d>0?1:3;R.act={t:"turn"};}
        break;}
      case "mine":case "bridge":{
        const dx=R.h===1?1:R.h===3?-1:0, dy=R.h===2?1:R.h===0?-1:0, ch=at(R.x+dx,R.y+dy), need=hit.do==="mine"?"o":"~";
        if(ch!==need){R.done={why:"useless",act:hit.do,ch};R.act={t:hit.do,miss:1,dx,dy};break;}
        if(R.bat<COST[hit.do]){R.done={why:"battery"};R.act={t:"empty"};break;}
        R.bat-=COST[hit.do];R.mods.set((R.x+dx)+","+(R.y+dy),need==="o"?".":"=");
        R.act={t:hit.do,dx,dy};break;}
      case "take":{
        const c=V.crystal;if(!c){R.done={why:"useless",act:"take"};R.act={t:"stuck"};break;}
        R.bat=Math.min(B,R.bat-COST.take+CRYSTAL);R.mods.set(c.join(),".");R.crystals++;R.act={t:"take",x:c[0],y:c[1]};break;}
    }
    if(bad)R.done={why:bad==="o"?"rock":bad==="~"?"water":"wall",act:hit.do};
    return !R.done;
  };
  R.run=function(max){while(R.beats<(max||1e6)&&R.y<(o.limit||1e9)&&R.tick());return R;};
  return R;
}
/* a whole descent, worked out at once: one frame a beat, for the page to play */
const FAR=60000;                                     // beats, some 25,000 m
function descend(C,rules,o){
  const R=robot(C,rules,o), F=[{x:R.x,y:R.y,h:R.h,bat:R.bat,act:null,rule:-1,fired:[]}];
  let more=true;
  while(more&&R.beats<FAR){
    more=R.tick();
    F.push({x:R.x,y:R.y,h:R.h,bat:R.bat,act:R.act,rule:R.rule,fired:R.fired||[],sign:R.V&&R.V.sign?R.V.gap:null});
  }
  return {frames:F,done:R.done||{why:"far"},R,depth:R.y};
}

/* ---------------- a law, said as rules ----------------
   The way a child would write it: what counts is the last rule that fits, read
   from the plainest to the most exact, and one that turns the side round comes
   after the one that names it (deep.js, deepProgram). For the hints. */
const YES={blue:"blue",lit:"lit",arrow:"arrR",even:"even",last:"lastR",more:"more",third:"third"};
const NO={blue:"red",lit:"dark",arrow:"arrL",even:"odd",last:"lastL",more:"less",third:"nthird"};
const cond=(t,v)=>{const [n,k]=t.split(":");return k?(n==="big"?(v?"big:":"small:"):(v?"sum:":"sumle:"))+k:(v?YES:NO)[n];};
function rulesOf(L){
  const [a,b,c]=L.parts, R=(w,d)=>({when:w,do:d}), pair=(t,more)=>[R((more||[]).concat(cond(t,true)),"sideR"),R((more||[]).concat(cond(t,false)),"sideL")];
  if(L.kind==="is")return pair(a);
  if(L.kind==="not")return a==="last"?[R(["passed"],"flip")]:pair(a).map(r=>R(r.when,r.do==="sideR"?"sideL":"sideR"));
  if(L.kind==="same"){
    if(a==="last"||b==="last"){const o=a==="last"?b:a;return [R([cond(o,true)],"same"),R([cond(o,false)],"flip")];}
    /* the arrow points; whatever stands with it says if that is true */
    const says=a==="arrow"?a:b, truth=says===a?b:a;
    return pair(says).concat(R([cond(truth,false)],"flip"));
  }
  if(L.kind==="and")return [R(["passed"],"sideL"),R([cond(a,true),cond(b,true)],"sideR")];
  if(L.kind==="or")return [R(["passed"],"sideR"),R([cond(a,false),cond(b,false)],"sideL")];
  return pair(b).concat(pair(c,[cond(a,false)]));
}
root.CC_DEEP={W,SEG,LAYER,B,COST,CRYSTAL,TRIES,rng,mix,cave,robot,descend,law,agree,balance,rulesOf,holds,isCond,sideAfter,REMEMBER};
})(typeof window!=="undefined"?window:globalThis);
