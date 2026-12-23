"use strict";
/* =====================================================================
   🧩 The Puzzle of the Day, made — one date in, one puzzle out
   ---------------------------------------------------------------------
   Every child gets the SAME puzzle on the same date, with no server to ask:
   the date is the seed, and this file turns it into a board the same way on
   every device. (The page round it — the menu's card, the win, sending it
   to a friend — is daily.js.)

   THE PROGRAM COMES FIRST. A random board may have no answer; so a random
   PROGRAM is written, small and with a loop in it, the robot is walked
   along it on an empty field, and the board is what that walk leaves
   behind: a 🚩 where it stopped, 💎 where it collected, targets where it
   built. The program is the level's `sol`, so there is always an answer,
   the 💡 hint ladder has one to read and the stars have one to count.

   THE BOARD DOES NOT DRAW THE ROUTE (the owner's rule for this puzzle). A
   way to the 🚩 hemmed in by walls on both sides would be the answer drawn
   on the grass. Walls go up only where they close a way that is CHEAPER in
   blocks than `sol`, plus a few stones off to the side; everything else
   stays open grass, and there is more than one way to walk.

   `sol` IS AS SHORT AS WE CAN MAKE IT. Its own walk is squeezed again
   (`least`: the fewest blocks that write a row of steps with 🔁 loops), and
   a puzzle whose walk squeezes smaller than its program is thrown away. So
   is a walking puzzle where straight runs and corners would do it in fewer.

   THE WEEK HAS A SHAPE, Sunday to Saturday, easy to hard, like a
   newspaper's: walk, gather, build, fix a bug, walk, ask a question
   (❓ If), build or gather with a loop in a loop. All of it is what the
   Academy's six basic lessons teach.

   ⚠️ THIS FILE IS FROZEN. Two devices on two versions of the game must
   give the same date the same board, and a link to a friend names only the
   date. ANY change here that moves one random number changes every puzzle.
   To change the maker, copy it: the old one keeps the dates before a day in
   the future, the new one starts there. test/daily.js holds a fingerprint
   of forty dates and fails when one moves. Only whole numbers are used —
   no Math.sin, no Math.random, no sort without an order for ties.
   ===================================================================== */
const CC_DAYGEN=(function(){
const DX4=[0,1,0,-1], DY4=[-1,0,1,0];        // 0 north, 1 east, 2 south, 3 west
const GW_MAX=8, GH_MAX=6;

/* ---------------- dates as numbers: 20261222 ---------------- */
const FIRST=20261222;                        // puzzle number 1
const utc=d=>Date.UTC((d/10000)|0,((d/100)|0)%100-1,d%100);
const num=d=>Math.round((utc(d)-utc(FIRST))/864e5)+1;
const weekday=d=>new Date(utc(d)).getUTCDay();
/* a number that is a real date, and not before the first puzzle */
function real(d){
  d=+d; if(!Number.isInteger(d)||d<FIRST||d>99991231)return false;
  const t=new Date(utc(d));
  return t.getUTCFullYear()*10000+(t.getUTCMonth()+1)*100+t.getUTCDate()===d;
}

/* ---------------- chance, from a seed ---------------- */
function dice(seed){
  let a=seed>>>0;
  const next=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return (t^(t>>>14))>>>0;};
  const R={int:n=>next()%n, between:(a2,b)=>a2+next()%(b-a2+1), pick:l=>l[next()%l.length], one:n=>next()%n===0};
  R.shuffle=l=>{for(let i=l.length-1;i>0;i--){const j=next()%(i+1),t=l[i];l[i]=l[j];l[j]=t;}return l;};
  return R;
}

/* ---------------- a program, while it is being made ----------------
   'm' ⬆️ · 'l' ↩️ · 'r' ↪️ · 'a' the day's action (collect, chop, build) ·
   {n,b} 🔁 n times. Unrolled, it is a row of letters: a drawing of the
   walk, not a run of it — the board's own interpreter is the only thing
   that ever runs a level. */
const size=p=>p.reduce((s,b)=>s+1+(b.b?size(b.b):0),0);
const unroll=p=>p.reduce((s,b)=>s+(b.b?unroll(b.b).repeat(b.n):b),"");
/* the fewest blocks that write the row `s`: letters, and 🔁 of a part that
   comes round and round */
function least(s){
  const n=s.length, C=[];
  for(let i=0;i<=n;i++)C.push(new Array(n+1).fill(0));
  for(let len=1;len<=n;len++)for(let i=0;i+len<=n;i++){
    const j=i+len; let best=len;
    for(let k=i+1;k<j;k++){const c=C[i][k]+C[k][j]; if(c<best)best=c;}
    for(let u=1;u*2<=len;u++){
      if(len%u||C[i][i+u]+1>=best)continue;
      let same=true; for(let q=i+u;q<j&&same;q++)same=s[q]===s[q-u];
      if(same)best=C[i][i+u]+1;
    }
    C[i][j]=best;
  }
  return C[0][n];
}
/* where a row of letters goes from (x,y) facing d, on open ground */
function trace(s,x,y,d){
  const at=[[x,y]], acts=[];
  for(const c of s){
    if(c==="m"){x+=DX4[d];y+=DY4[d];at.push([x,y]);}
    else if(c==="l")d=(d+3)%4;
    else if(c==="r")d=(d+1)%4;
    else acts.push([x,y]);
  }
  return {at,acts,x,y,d};
}
const K=(x,y)=>x+"_"+y;

/* ---------------- the body of a loop ----------------
   A handful of steps with no nonsense in them: no turn undone by the next,
   no spinning, no action done twice on one tile. */
function body(R,len,act,turns){
  for(let t=0;t<40;t++){
    let s="";
    for(let i=0;i<len;i++){
      const last=s[s.length-1], o=["m","m"];
      if(last!=="l"&&last!=="r")o.push("l","r");
      if(act&&last!=="a")o.push("a","a");
      s+=R.pick(o);
    }
    const nt=(s.match(/[lr]/g)||[]).length, na=(s.match(/a/g)||[]).length, nm=(s.match(/m/g)||[]).length;
    const wrap=s[len-1]+s[0];                         // the seam, where it comes round again
    if(nt<turns||nm<1||(act&&na<1)||(wrap!=="mm"&&/^([lr][lr]|aa)$/.test(wrap)))continue;
    if(/^(.+)\1+$/.test(s))continue;                  // a loop inside it would do
    return s;
  }
  return null;
}
const letters=s=>s.split("");

/* ---------------- the board under a walk ---------------- */
/* the walk set down on a board a little bigger than it, or null */
function place(R,s,min){
  const d=R.int(4), t=trace(s,0,0,d);
  let x0=0,x1=0,y0=0,y1=0;
  for(const [x,y] of t.at){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  const w=x1-x0+1, h=y1-y0+1;
  if(w>GW_MAX||h>GH_MAX)return null;
  const gw=Math.min(GW_MAX,Math.max(min[0],w+R.int(2))), gh=Math.min(GH_MAX,Math.max(min[1],h+R.int(2)));
  if(gw<gh)return null;                               // a board is wider than it is tall, as every level's is
  const ox=-x0+R.int(gw-w+1), oy=-y0+R.int(gh-h+1);
  return {gw,gh,start:{x:ox,y:oy,dir:d},t:trace(s,ox,oy,d)};
}
const uniq=l=>{const s=new Set(l.map(c=>K(c[0],c[1])));return s.size===l.length;};

/* The cheapest way to (gx,gy) made of straight runs and corners: a run is
   one block or two (⬆️, or 🔁 round it), a corner one. Returns {c, cells}. */
function runs(B,wall,gx,gy){
  const N=B.gw*B.gh*4, cost=new Array(N).fill(1e9), from=new Array(N).fill(-1), done=new Array(N).fill(false);
  const id=(x,y,d)=>(y*B.gw+x)*4+d, s0=id(B.start.x,B.start.y,B.start.dir);
  cost[s0]=0;
  for(;;){
    let u=-1; for(let i=0;i<N;i++)if(!done[i]&&cost[i]<1e9&&(u<0||cost[i]<cost[u]))u=i;
    if(u<0)return null;
    done[u]=true;
    const d=u%4, c=(u-d)/4, x=c%B.gw, y=(c-x)/B.gw;
    if(x===gx&&y===gy){
      const cells=[]; let v=u;
      while(v>=0){const q=(v-v%4)/4;cells.push([q%B.gw,(q-q%B.gw)/B.gw]);v=from[v];}
      /* and the tiles each run goes over */
      const all=[];for(let i=0;i<cells.length-1;i++){let [ax,ay]=cells[i];const [bx,by]=cells[i+1];all.push([ax,ay]);
        while(ax!==bx||ay!==by){ax+=Math.sign(bx-ax);ay+=Math.sign(by-ay);all.push([ax,ay]);}}
      return {c:cost[u],cells:all};
    }
    for(const e of [1,3]){const v=id(x,y,(d+e)%4);if(cost[u]+1<cost[v]){cost[v]=cost[u]+1;from[v]=u;}}
    let nx=x,ny=y;
    for(let k=1;;k++){
      nx+=DX4[d];ny+=DY4[d];
      if(nx<0||ny<0||nx>=B.gw||ny>=B.gh||wall.has(K(nx,ny)))break;
      const v=id(nx,ny,d), w=cost[u]+(k>1?2:1);
      if(w<cost[v]){cost[v]=w;from[v]=u;}
    }
  }
}
/* the shortest walks to (gx,gy), up to `max` of them, as rows of letters */
function walks(B,wall,gx,gy,max){
  const D=new Map([[K(gx,gy),0]]), q=[[gx,gy]];
  while(q.length){const [x,y]=q.shift();for(let d=0;d<4;d++){const nx=x+DX4[d],ny=y+DY4[d],k=K(nx,ny);
    if(nx<0||ny<0||nx>=B.gw||ny>=B.gh||wall.has(k)||D.has(k))continue;D.set(k,D.get(K(x,y))+1);q.push([nx,ny]);}}
  const out=[];
  const go=(x,y,d,s,cells)=>{
    if(out.length>=max)return;
    const left=D.get(K(x,y)); if(left===0){out.push({s,cells});return;}
    for(const [e,t] of [[0,""],[1,"r"],[3,"l"],[2,"rr"]]){const nd=(d+e)%4,nx=x+DX4[nd],ny=y+DY4[nd];
      if(D.get(K(nx,ny))===left-1)go(nx,ny,nd,s+t+"m",cells.concat([[nx,ny]]));}
  };
  if(D.has(K(B.start.x,B.start.y)))go(B.start.x,B.start.y,B.start.dir,"",[]);
  return out;
}
/* A stone on every way to (gx,gy) that is as cheap as `n` blocks — off the
   walk itself, so where the walk is the only thing in the way there is no
   puzzle here (false) */
function close(R,B,keep,wall,gx,gy,n){
  for(let g=0;g<16;g++){
    const a=runs(B,wall,gx,gy);
    const way=a&&a.c<=n?a:walks(B,wall,gx,gy,24).find(w=>least(w.s)<n);
    if(!way)return true;
    const o=way.cells.filter(c=>!keep.has(K(c[0],c[1]))); if(!o.length)return false;
    const c=R.pick(o); wall.add(K(c[0],c[1]));
  }
  return false;
}
/* stones off to the side: never on the walk, never so many that the walk
   is the only grass left */
function scatter(R,B,keep,wall,n){
  const free=[];
  for(let y=0;y<B.gh;y++)for(let x=0;x<B.gw;x++)if(!keep.has(K(x,y))&&!wall.has(K(x,y)))free.push(K(x,y));
  R.shuffle(free);
  for(let i=0;i<n&&i<free.length;i++)wall.add(free[i]);
}
const openShare=(B,keep,wall)=>{const all=B.gw*B.gh-keep.size;return all?1-wall.size/all:1;};
const tilesOf=wall=>[...wall].map(k=>{const q=k.split("_");return [+q[0],+q[1],"wall",0];})
  .sort((a,b)=>a[1]-b[1]||a[0]-b[0]);

/* ---------------- the kinds of day ---------------- */
/* a program of one of a few shapes, by how hard the day is: 1, 2 or 3 */
const run=n=>n>2?[{n,b:["m"]}]:letters("m".repeat(n));    // three ⬆️ in a row are a loop of their own
const other=T=>T==="l"?"r":"l";
/* a walk that crosses nothing it has walked: stairs, a battlement, a hook,
   or one stair after another */
function wayShape(R,hard){
  const T=R.pick(["l","r"]), U=other(T), few=o=>R.pick(o);
  const stairs=(x,y)=>[].concat(run(x),T,run(y),U), wall=(x,y,z)=>[].concat(run(x),T,run(y),U,run(z),U,run(y),T);
  const roll=(b,k)=>b.slice(k).concat(b.slice(0,k));
  const pre=few([[],[],["m"],["l"],["r"]]), post=few([[],[],["m"],["m","m"]]);
  if(hard===1){const b=stairs(R.between(1,2),R.between(1,2));return pre.concat({n:R.between(3,4),b:roll(b,R.int(b.length))},few([[],["m"]]));}
  switch(R.int(4)){
    case 0:{const b=wall(R.between(1,2),R.between(1,2),R.between(1,2));return pre.concat({n:R.between(2,3),b:roll(b,R.int(b.length))},post);}
    case 1:{const b=stairs(R.between(2,4),R.between(1,2));return pre.concat({n:R.between(2,3),b:roll(b,R.int(b.length))},post);}
    case 2:{const b=[].concat(run(R.between(2,4)),T,run(R.between(1,3)));return pre.concat({n:R.between(2,3),b},few([[],["l","m"],["r","m"],["m"]]));}
    default:{const x=stairs(1,1), y=[].concat(run(R.between(1,2)),few([T,U]),"m",few([T,U]));
      return pre.concat({n:R.between(2,4),b:x},few([[],["l"],["r"]]),{n:R.between(2,3),b:y});}
  }
}
function shape(R,hard,act){
  if(!act)return wayShape(R,hard);
  const n=()=>R.between(2,4), few=o=>R.pick(o);
  if(hard===1){const b=body(R,R.between(3,5),act,1);return b&&[].concat(few([[],["m"],["m"]]),{n:R.between(3,4),b:letters(b)});}
  if(hard===2){const b=body(R,R.between(4,6),act,R.between(1,2));
    return b&&[].concat(few([[],["m"],["m"],["l"],["r"]]),{n:n(),b:letters(b)},few([[],[],["m","a"]]));}
  /* a loop in a loop, or two loops one after the other */
  if(R.one(3)){const a=body(R,R.between(2,3),act,0), b=body(R,R.between(3,4),act,1);
    return a&&b&&[].concat({n:n(),b:letters(a)},few([[],["l"],["r"]]),{n:n(),b:letters(b)});}
  const inner={n:R.between(2,4),b:letters(few(["am","ma","mma","amm"]))};
  /* rows, there and back, or a loop and a corner */
  if(R.one(3)){const T=R.pick(["l","r"]), U=other(T);
    return [{n:2,b:[inner,T,"m",T,{n:inner.n,b:inner.b.slice()},U,"m",U]}];}
  const tail=body(R,R.between(1,3),R.one(2)?act:false,1);
  return tail&&[].concat(few([[],[],["m"]]),{n:n(),b:R.one(4)?[].concat(letters(few(["m","r","l"])),inner,letters(tail)):[inner].concat(letters(tail))});
}
const WANT={1:[5,7],2:[6,10],3:[7,12]}, SPARE=4;
/* the start, the walk and the size every kind asks of its program */
function draft(R,hard,act){
  const p=shape(R,hard,act); if(!p)return null;
  const n=size(p), w=WANT[hard]; if(n<w[0]||n>w[1])return null;
  const s=unroll(p);
  if(s.length>46||s.length<n+SPARE+2)return null;      // written out step by step it must not fit
  if(/lr|rl|lll|rrr|aa/.test(s))return null;
  const B=place(R,s,[5,4]); if(!B)return null;
  return {p,n,s,B};
}
/* the last thing that matters is the last action or the last step: what
   follows it is no part of the walk to squeeze */
const trim=(s,act)=>act?s.slice(0,s.lastIndexOf("a")+1):s.slice(0,s.lastIndexOf("m")+1);

/* 🚩 walk: get there */
function walkDay(R,hard){
  const D=draft(R,hard,false); if(!D)return null;
  const {B,n,s}=D, t=B.t, steps=t.at.length-1;
  if(steps<6||!uniq(t.at)||s[s.length-1]!=="m")return null;
  if((s.match(/[lr]/g)||[]).length<3||least(s)<n)return null;
  const keep=new Set(t.at.map(c=>K(c[0],c[1]))), wall=new Set(), gx=t.x, gy=t.y;
  if(Math.abs(gx-B.start.x)+Math.abs(gy-B.start.y)<3)return null;
  if(!close(R,B,keep,wall,gx,gy,n))return null;
  const share=openShare(B,keep,wall); if(share<.45)return null;
  if(share>.85)scatter(R,B,keep,wall,R.between(1,2));
  if(wall.size<2)return null;
  return {kind:"walk",B,p:D.p,n,goal:[gx,gy],wall};
}
/* 💎 🌳 gather, or 🔨 build */
function actDay(R,hard,kind){
  const D=draft(R,hard,true); if(!D)return null;
  const {B,n,s}=D, t=B.t, acts=t.acts;
  if(acts.length<4||acts.length>12||!uniq(acts)||least(trim(s,true))<n)return null;
  if(acts.some(c=>c[0]===B.start.x&&c[1]===B.start.y)&&kind!=="build")return null;
  /* a picture worth looking at: not one straight row, not a handful in one
     corner */
  const wide=i=>{const v=acts.map(c=>c[i]);return Math.max(...v)-Math.min(...v);}, a=wide(0), b=wide(1);
  if(hard===1?Math.min(a,b)<1||Math.max(a,b)<2:Math.min(a,b)<2||acts.length<5)return null;
  const keep=new Set(t.at.map(c=>K(c[0],c[1])));
  if(t.at.length-keep.size>(hard===3?6:1))return null;                               // treading its own path
  const wall=new Set(); if(kind!=="build")scatter(R,B,keep,wall,R.between(1,3));
  return {kind,B,p:D.p,n,acts,wall};
}
/* ❓ build only where there is a target: the same round, a pattern with no
   pattern in it */
function askDay(R){
  const sides=R.between(2,4), k=R.between(3,5), T=R.pick(["l","r"]);
  const s=(("m".repeat(k)+T).repeat(sides)), B=place(R,s,[5,4]); if(!B)return null;
  const t=B.t, seen=[], keep=new Set(t.at.map(c=>K(c[0],c[1])));
  for(const c of t.at.slice(1))if(!(c[0]===B.start.x&&c[1]===B.start.y)&&!seen.some(q=>q[0]===c[0]&&q[1]===c[1]))seen.push(c);
  const acts=seen.filter(()=>R.int(100)<55); if(acts.length<4||acts.length>seen.length-3)return null;
  /* told step by step — go, build, go, go, build — it must cost more than the budget */
  const on=new Set(acts.map(c=>K(c[0],c[1]))); let q="",i=0;
  for(const c of s){q+=c;if(c==="m"){i++;const a=t.at[i];if(on.has(K(a[0],a[1]))){q+="a";on.delete(K(a[0],a[1]));}}}
  const p=[{n:sides,b:[{n:k,b:["m",{ask:"onTarget",b:["a"]}]},T]}], n=6, max=n+3;
  if(least(trim(q,true))<=max+1)return null;
  return {kind:"ask",B,p,n,acts,wall:new Set(),max,keep};
}
/* 🚧 feel the way: every corner is the same turn, no two runs the same
   length, and only the stones say where the corners are. To a 🚩, or to 💎
   dropped along the way */
function feelDay(R,gems){
  const T=R.pick([1,3]), gw=R.between(6,GW_MAX), gh=R.between(5,GH_MAX), B={gw,gh,start:{x:R.int(gw),y:R.int(gh),dir:R.int(4)}};
  let x=B.start.x,y=B.start.y,d=B.start.dir; const keep=new Set([K(x,y)]), wall=new Set(), lens=[], went=[]; let s="";
  const inb=(a,b)=>a>=0&&b>=0&&a<gw&&b<gh, arms=R.between(4,6);
  for(let a=0;a<arms;a++){
    let room=0,nx=x+DX4[d],ny=y+DY4[d];
    while(inb(nx,ny)&&!wall.has(K(nx,ny))&&!keep.has(K(nx,ny))){room++;nx+=DX4[d];ny+=DY4[d];}
    const crossed=inb(nx,ny)&&keep.has(K(nx,ny));
    if(room<(crossed?2:1))return null;
    const len=R.between(1,crossed?room-1:room); lens.push(len);
    for(let i=0;i<len;i++){x+=DX4[d];y+=DY4[d];keep.add(K(x,y));went.push([x,y,s+="m"]);}
    if(a<arms-1){const ax=x+DX4[d],ay=y+DY4[d];
      if(inb(ax,ay)){if(keep.has(K(ax,ay)))return null;wall.add(K(ax,ay));}
      d=(d+T)%4;s+=T===1?"r":"l";}
  }
  if(lens.filter(l=>l===lens[0]).length>2||wall.size<2)return null;
  if([...wall].some(k=>keep.has(k)))return null;
  if(gems){
    if(!uniq(went))return null;
    const acts=went.filter((c,i)=>i===went.length-1||R.int(100)<45); if(acts.length<5||acts.length>went.length-3)return null;
    let q="",at=0; for(const c of acts){q+=c[2].slice(at)+"a";at=c[2].length;}
    const max=8; if(least(q)<=max+1||openShare(B,keep,wall)<.4)return null;
    return {kind:"feelgems",B,p:[{ever:1,b:[{ask:"blocked",b:[T===1?"r":"l"],els:["m"]},"a"]}],n:5,acts:acts.map(c=>[c[0],c[1]]),wall,max};
  }
  const max=7; if(!close(R,B,keep,wall,x,y,max+1)||openShare(B,keep,wall)<.4)return null;
  return {kind:"feel",B,p:[{ever:1,b:[{ask:"blocked",b:[T===1?"r":"l"],els:["m"]}]}],n:4,goal:[x,y],wall,max};
}
/* 🐞 somebody wrote it, with one thing wrong */
function bugDay(R){
  const L=R.pick(["walk","gems","build"]), hard=R.between(1,2);
  const L0=L==="walk"?walkDay(R,hard):actDay(R,hard,L); if(!L0)return null;
  /* every place one block can be wrong */
  const spots=[], copy=p=>p.map(b=>b.b?{n:b.n,b:copy(b.b)}:b);
  const each=(l,path)=>l.forEach((b,i)=>{
    if(b.b){spots.push([path,i,"more"],[path,i,"less"]);each(b.b,path.concat(i));}
    else{if(b==="l"||b==="r")spots.push([path,i,"turn"]);
      if(i+1<l.length&&!l[i+1].b&&l[i+1]!==b)spots.push([path,i,"swap"]);
      spots.push([path,i,"gone"]);}
  });
  each(L0.p,[]); R.shuffle(spots);
  for(const [path,i,how] of spots){
    const q=copy(L0.p); let l=q; for(const k of path)l=l[k].b;
    if(how==="more")l[i].n++; else if(how==="less"){if(l[i].n<3)continue;l[i].n--;}
    else if(how==="turn")l[i]=l[i]==="l"?"r":"l";
    else if(how==="swap"){const t=l[i];l[i]=l[i+1];l[i+1]=t;}
    else{l.splice(i,1);if(!l.length)continue;}
    if(!lands(L0,unroll(q)))return Object.assign(L0,{made:L0.kind,kind:"bug",bad:q,max:L0.n});
  }
  return null;
}
/* would this walk still do the day's job, on this board? */
function lands(L,s){
  let {x,y,dir:d}=L.B.start; const did=new Set();
  for(const c of s){
    if(c==="l")d=(d+3)%4; else if(c==="r")d=(d+1)%4;
    else if(c==="m"){const nx=x+DX4[d],ny=y+DY4[d];if(nx>=0&&ny>=0&&nx<L.B.gw&&ny<L.B.gh&&!L.wall.has(K(nx,ny))){x=nx;y=ny;}}
    else{let k=K(x,y);
      /* ✋ and 🪓 reach the tile ahead when there is nothing underfoot */
      if(L.kind!=="build"&&!(L.acts.some(a=>K(a[0],a[1])===k)&&!did.has(k)))k=K(x+DX4[d],y+DY4[d]);
      did.add(k);}
  }
  if(L.goal)return x===L.goal[0]&&y===L.goal[1];
  return L.acts.every(a=>did.has(K(a[0],a[1])))&&(L.kind!=="build"||did.size===L.acts.length);
}

/* Sunday to Saturday */
const WEEK=[
  {hard:1,make:R=>walkDay(R,1)},
  {hard:1,make:(R,w)=>actDay(R,1,w%2?"trees":"gems")},
  {hard:2,make:R=>actDay(R,2,"build")},
  {hard:2,make:R=>bugDay(R)},
  {hard:2,make:R=>walkDay(R,2)},
  {hard:3,make:(R,w)=>w%2?feelDay(R,w%4===3):askDay(R)},
  {hard:3,make:(R,w)=>actDay(R,3,["build","gems","build","trees"][w%4])}
];
const ACT={gems:"collect",trees:"chop",build:"build",ask:"build",feelgems:"collect"};

/* the puzzle of a date, in plain numbers and letters (daily.js dresses it
   as a level), or null for a number that is no date of ours */
function make(date){
  if(!real(date))return null;
  const day=WEEK[weekday(date)], week=Math.floor((num(date)+1)/7);
  const R=dice(Math.imul(date,2654435761)^0x5bd1e995);
  for(let i=0;i<40000;i++){
    const L=day.make(R,week); if(!L)continue;
    return {date,num:num(date),kind:L.kind,made:L.made||L.kind,hard:day.hard,act:ACT[L.made||L.kind]||null,
      gw:L.B.gw,gh:L.B.gh,start:L.B.start,goal:L.goal||null,acts:L.acts||[],tiles:tilesOf(L.wall),
      sol:L.p,bad:L.bad||null,best:L.n,max:L.max||L.n+SPARE,tries:i+1};
  }
  return null;
}
/* `kit`: the frozen tools, for the makers of other boards (islegen.js). Handed
   out, never changed: what they give is what every date is made of. */
const kit={dice,size,unroll,least,trace,place,draft,scatter,openShare,uniq,walkDay,actDay,askDay,feelDay,letters,other,run,SPARE};
return {make,real,num,weekday,FIRST,least,unroll,size,kit};
})();
