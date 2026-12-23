"use strict";
/* =====================================================================
   🏝️ The boards of a new island, made
   ---------------------------------------------------------------------
   The Island Path ends after 34 stops, and a child who walks three a day is
   there in two weeks. Past it the boat finds islands (isles.js), one after
   another and without an end, so their boards have to be made: an island's
   country, how many times round it is, and its number come in, and six
   boards come out, the same ones every time.

   THE PROGRAM COMES FIRST, as in the Daily Puzzle (daygen.js, whose frozen
   tools these are: `kit`). A small program with a loop in it is written, the
   robot is walked along it, and the board is what the walk leaves behind. So
   there is always an answer (`sol`), a 💡 that can read it and three stars.

   WHAT IS NEW is a country's own thing standing in the way, and it is always
   in the way for real:
     🔑 a wall across the whole board, and the only way through is a 🚪
     🌀 a wall across the board with no way through, and a pair of portals
     🕳️ holes, each with the block that fills it lying before it
     ➡️ one-way tiles where a shorter way would have gone
   and every way round that is as cheap as the program is closed, so a stop
   is about the thing its island is named for.

   ⚠️ FROZEN like daygen.js, and for the same reason. A child's stars and
   programs belong to the boards of an island they are half way across.
   Changing a number here changes the board under a program that worked. To
   change a maker write a new one, and give it to the islands found from
   then on (`g` in what an island remembers, isles.js). test/isles.js holds
   a fingerprint.
   ===================================================================== */
const CC_ISLEGEN=(function(){
const {dice,size,unroll,least,trace,draft,scatter,openShare,uniq,walkDay,actDay,askDay,feelDay,letters,other}=CC_DAYGEN.kit;
const DX4=[0,1,0,-1], DY4=[-1,0,1,0];        // 0 north, 1 east, 2 south, 3 west
const K=(x,y)=>x+"_"+y;
const at2=k=>{const q=k.split("_");return [+q[0],+q[1]];};

/* ---------------- one step, by the board's own rules ----------------
   (puzzle-tiles.js and mgMoveAhead). `keys` is a row of bits, one a colour;
   a hole counts as a wall here, because these are the ways that fill none. */
function step(B,x,y,d,keys){
  const here=B.arrow&&B.arrow.get(K(x,y)); if(here!==undefined&&here!==null&&here!==d)return null;
  let nx=x+DX4[d], ny=y+DY4[d], k=K(nx,ny);
  if(nx<0||ny<0||nx>=B.gw||ny>=B.gh||B.wall.has(k)||(B.pit&&B.pit.has(k)))return null;
  const door=B.door&&B.door.get(k); if(door&&!(keys&(1<<door)))return null;
  const key=B.key&&B.key.get(k); if(key)keys|=1<<key;
  const twin=B.portal&&B.portal.get(k); if(twin)[nx,ny]=at2(twin);
  return [nx,ny,keys];
}
/* Every place the robot can be, with what it carries, and the cheapest way to
   (gx,gy) made of straight runs and corners: a run is one block or two, a
   corner one. {c, cells} or null. */
function runs(B,gx,gy){
  const cost=new Map(), from=new Map(), bucket=[];
  const put=(id,c,f)=>{if(cost.has(id)&&cost.get(id)<=c)return;cost.set(id,c);from.set(id,f);(bucket[c]=bucket[c]||[]).push(id);};
  const name=(x,y,d,keys)=>((keys*B.gh+y)*B.gw+x)*4+d;
  const read=id=>{const d=id%4;let r=(id-d)/4;const x=r%B.gw;r=(r-x)/B.gw;const y=r%B.gh;return [x,y,d,(r-y)/B.gh];};
  put(name(B.start.x,B.start.y,B.start.dir,0),0,-1);
  for(let c=0;c<bucket.length;c++){
    const l=bucket[c]; if(!l)continue;
    for(let q=0;q<l.length;q++){
      const id=l[q]; if(cost.get(id)!==c)continue;
      const [x,y,d,keys]=read(id);
      if(x===gx&&y===gy){
        const all=[];let v=id;
        while(v>=0){const [vx,vy]=read(v),f=from.get(v);all.push([vx,vy]);
          /* and the tiles the run went over */
          if(f>=0){let [fx,fy,fd,fk]=read(f);const over=[];while(fx!==vx||fy!==vy){over.push([fx,fy]);const s=step(B,fx,fy,fd,fk);if(!s)break;[fx,fy,fk]=s;}all.push(...over.reverse());}
          v=f;}
        return {c,cells:all.reverse()};
      }
      put(name(x,y,(d+1)%4,keys),c+1,id);put(name(x,y,(d+3)%4,keys),c+1,id);
      let nx=x,ny=y,nk=keys;
      for(let k=1;k<=12;k++){const s=step(B,nx,ny,d,nk);if(!s)break;[nx,ny,nk]=s;put(name(nx,ny,d,nk),c+(k>1?2:1),id);}
    }
  }
  return null;
}
/* the shortest walks to (gx,gy), up to `max` of them, as rows of letters */
function walks(B,gx,gy,max){
  const id=(x,y,k)=>(k*B.gh+y)*B.gw+x, D=new Map(), back=new Map(), s0=[B.start.x,B.start.y,0];
  D.set(id(...s0),0); const q=[s0], ends=[]; let end=1e9;
  while(q.length){
    const [x,y,k]=q.shift(), n=D.get(id(x,y,k));
    if(n>end)break;
    if(x===gx&&y===gy){end=n;ends.push(id(x,y,k));continue;}
    for(let d=0;d<4;d++){
      const s=step(B,x,y,d,k); if(!s)continue;
      const v=id(...s);
      if(!D.has(v)){D.set(v,n+1);q.push(s);}
      if(D.get(v)===n+1){if(!back.has(v))back.set(v,[]);back.get(v).push(id(x,y,k));}
    }
  }
  /* which places lie on a shortest way at all */
  const on=new Set(ends), todo=ends.slice();
  while(todo.length)for(const u of back.get(todo.pop())||[])if(!on.has(u)){on.add(u);todo.push(u);}
  const out=[];
  const go=(x,y,k,d,s,cells)=>{
    if(out.length>=max)return;
    if(x===gx&&y===gy){out.push({s,cells});return;}
    const n=D.get(id(x,y,k));
    for(const [e,t] of [[0,""],[1,"r"],[3,"l"],[2,"rr"]]){
      const nd=(d+e)%4, v=step(B,x,y,nd,k); if(!v)continue;
      const w=id(...v); if(on.has(w)&&D.get(w)===n+1)go(v[0],v[1],v[2],nd,s+t+"m",cells.concat([[v[0],v[1]]]));
    }
  };
  if(on.has(id(...s0)))go(B.start.x,B.start.y,0,B.start.dir,"",[[B.start.x,B.start.y]]);
  return out;
}
/* Close every way to (gx,gy) that costs `n` blocks or fewer, off the walk
   itself: with a stone, or on a windy island with a one-way tile that points
   somewhere else. False where the walk is the only thing in the way. */
function close(R,B,keep,gx,gy,n,wind){
  for(let g=0;g<(wind?30:16);g++){
    const a=runs(B,gx,gy);
    const way=a&&a.c<=n?a:walks(B,gx,gy,24).find(w=>least(w.s)<n);
    if(!way)return true;
    const free=c=>{const k=K(c[0],c[1]);return !keep.has(k)&&!(B.key&&B.key.has(k))&&!(B.portal&&B.portal.has(k))&&!(B.arrow&&B.arrow.has(k))&&!(B.door&&B.door.has(k));};
    const o=way.cells.filter(free); if(!o.length)return false;
    const c=R.pick(o), k=K(c[0],c[1]);
    if(wind&&R.int(100)<62){
      /* where this way leaves the tile, the arrow does not point */
      const i=way.cells.findIndex(q=>q[0]===c[0]&&q[1]===c[1]);
      let e=-1; for(let j=i+1;j<way.cells.length&&e<0;j++){const q=way.cells[j];if(q[0]!==c[0]||q[1]!==c[1])e=[0,1,2,3].find(d=>c[0]+DX4[d]===q[0]&&c[1]+DY4[d]===q[1]);}
      const ds=[0,1,2,3].filter(d=>d!==e&&c[0]+DX4[d]>=0&&c[0]+DX4[d]<B.gw&&c[1]+DY4[d]>=0&&c[1]+DY4[d]<B.gh);
      if(ds.length){B.arrow.set(k,R.pick(ds));continue;}
    }
    B.wall.add(k);
  }
  return false;
}

/* ---------------- a program run on a board ----------------
   Only to be sure of the bugs: that the program handed out fails and the right
   one wins. (The board's own interpreter is the only thing that ever runs a
   level; test/isles.js holds the two to each other.) */
function wins(L,p){
  const B=L.B, left=new Set((L.acts||[]).map(c=>K(c[0],c[1]))), built=new Set(), bricks=new Set((L.bricks||[]).map(c=>K(c[0],c[1])));
  let x=B.start.x,y=B.start.y,d=B.start.dir,keys=0,held=false,left0=600,ever=0;
  const pits=B.pit||new Set(), B2=Object.assign({},B,{pit:{has:k=>pits.has(k)&&!bricks.has(k)}});
  const won=()=>L.goal?x===L.goal[0]&&y===L.goal[1]:L.act==="build"?built.size===left.size&&[...left].every(k=>built.has(k)):!left.size;
  const act=c=>{
    if(--left0<0)throw 0;
    const here=K(x,y), ahead=K(x+DX4[d],y+DY4[d]);
    if(c==="l")d=(d+3)%4; else if(c==="r")d=(d+1)%4;
    else if(c==="m"){const s=step(B2,x,y,d,keys);if(s)[x,y,keys]=s;}
    else if(c==="p"){if(!held&&bricks.has(here)){held=true;bricks.delete(here);}}
    else if(c==="d"){if(held){if(B2.pit.has(ahead)){bricks.add(ahead);held=false;}else if(!bricks.has(here)){bricks.add(here);held=false;}}}
    else if(L.act==="build")built.add(here);
    else if(!left.delete(here))left.delete(ahead);
    if(ever&&won())throw 1;
  };
  const ask=q=>q==="blocked"?!step(B2,x,y,d,keys):left.has(K(x,y));
  const run=l=>{for(const b of l){
    if(typeof b==="string")act(b);
    else if(b.ask)run(ask(b.ask)?b.b:b.els||[]);
    else if(b.ever){ever++;for(;;){const was=left0;run(b.b);if(left0===was)throw 0;}}
    else for(let i=0;i<b.n;i++)run(b.b);
  }};
  try{run(p);}catch(e){if(e===1)return true;if(e===0)return false;throw e;}
  return won();
}
/* one block of a program that works, made wrong */
function spoil(R,L){
  const spots=[], copy=p=>p.map(b=>typeof b==="string"?b:Object.assign({},b,{b:copy(b.b)},b.els?{els:copy(b.els)}:{}));
  const each=(l,path)=>l.forEach((b,i)=>{
    if(typeof b==="string"){
      if(b==="l"||b==="r")spots.push([path,i,"turn"],[path,i,"turn"]);
      if(typeof l[i+1]==="string"&&l[i+1]!==b)spots.push([path,i,"swap"]);
      spots.push([path,i,"gone"]);
    }else{
      if(b.n)spots.push([path,i,"more"],[path,i,"less"]);
      if(b.ask&&b.els&&b.els.length)spots.push([path,i,"flip"],[path,i,"flip"]);
      each(b.b,path.concat([[i,"b"]])); if(b.els)each(b.els,path.concat([[i,"els"]]));
    }
  });
  each(L.p,[]); R.shuffle(spots);
  for(const [path,i,how] of spots){
    const q=copy(L.p); let l=q; for(const [j,part] of path)l=l[j][part];
    if(how==="more")l[i].n++; else if(how==="less"){if(l[i].n<3)continue;l[i].n--;}
    else if(how==="turn")l[i]=other(l[i]);
    else if(how==="swap"){const t=l[i];l[i]=l[i+1];l[i+1]=t;}
    else if(how==="flip"){const t=l[i].b;l[i].b=l[i].els;l[i].els=t;}
    else{l.splice(i,1);if(!l.length)continue;}
    if(!wins(L,q))return q;
  }
  return null;
}

/* ---------------- the walk under a board ---------------- */
const steps=s=>(s.match(/m/g)||[]).length;
/* a walk worth a board of its own: far enough, with corners, crossing nothing */
function walkOf(R,hard){
  const D=draft(R,hard,false); if(!D)return null;
  const t=D.B.t;
  if(t.at.length<7||!uniq(t.at)||D.s[D.s.length-1]!=="m"||least(D.s)<D.n)return null;
  if((D.s.match(/[lr]/g)||[]).length<(hard===1?2:3))return null;
  return D;
}
const keepOf=l=>new Set(l.map(c=>K(c[0],c[1])));
/* The rows and columns the walk crosses once, straight through: a wall can
   stand there with the walk's own tile as the only gap in it. */
function lines(B,at){
  const out=[];
  const look=(v,lo,hi)=>{for(let c=lo;c<=hi;c++){
    const on=[];at.forEach((q,j)=>{if(q[v]===c)on.push(j);});
    if(on.length!==1)continue;
    const j=on[0]; if(j<1||j>=at.length-1)continue;
    const a=at[j-1],b=at[j],e=at[j+1], w=1-v;
    if(a[w]!==b[w]||e[w]!==b[w]||a[v]+e[v]!==2*c)continue;
    out.push({v,c,j});
  }};
  look(0,1,B.gw-2); look(1,1,B.gh-2);
  return out;
}
const lineCells=(B,l)=>{const o=[];if(l.v===0)for(let y=0;y<B.gh;y++)o.push([l.c,y]);else for(let x=0;x<B.gw;x++)o.push([x,l.c]);return o;};

/* 🔑 the 🚩 is behind a locked door */
function keysDay(R,hard){
  const D=walkOf(R,hard); if(!D)return null;
  const {B,n}=D, at=B.t.at, keep=keepOf(at), goal=[B.t.x,B.t.y];
  B.wall=new Set();B.door=new Map();B.key=new Map();
  const L=R.shuffle(lines(B,at)).filter(l=>l.j>=3), want=hard===1?1:hard===2?R.between(1,2):2;
  const pick=[];
  for(const l of L){
    if(pick.length>=want)break;
    /* two walls never share a door, and a door never stands in the other's wall */
    if(pick.some(q=>Math.abs(q.j-l.j)<2||at[l.j][q.v]===q.c||at[q.j][l.v]===l.c||(q.v===l.v&&Math.abs(q.c-l.c)<2)))continue;
    pick.push(l);
  }
  if(pick.length<want)return null;
  pick.sort((a,b)=>a.j-b.j);
  const used=new Set(pick.map(l=>l.j)), man=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
  let from=0, far=0;
  for(let c=0;c<pick.length;c++){
    const l=pick[c], door=at[l.j];
    /* the key lies on the walk before its door; on a harder board, well off
       the straight way from the last door to this one */
    let o=[];for(let i=1;i<l.j-(hard===1?0:1);i++)if(!used.has(i))o.push(i);
    if(!o.length)return null;
    const off=i=>man(at[from],at[i])+man(at[i],door)-man(at[from],door);
    if(hard>1){const top=Math.max(...o.map(off));far=Math.max(far,top);o=o.filter(i=>off(i)>=top-(top>3?1:0));}
    const i=R.pick(o); used.add(i); from=l.j;
    B.key.set(K(...at[i]),c+1); B.door.set(K(...door),c+1);
  }
  if(hard>1&&far<2)return null;
  for(const l of pick)for(const c of lineCells(B,l)){const k=K(...c);if(!keep.has(k))B.wall.add(k);}
  if(!close(R,B,keep,goal[0],goal[1],n))return null;
  if(openShare(B,keep,B.wall)<.34)return null;
  return {kind:"keys",B,p:D.p,n,goal};
}

/* 🌀 a wall with no way through it, and two portals: the same loop goes on,
   on the other side */
function portalDay(R,hard){
  const D=walkOf(R,hard); if(!D)return null;
  const M=steps(D.s); if(M<6)return null;
  const cut=R.between(2,M-3), d0=R.int(4);
  let i=0,c=0; while(c<cut){if(D.s[i]==="m")c++;i++;}
  const a=trace(D.s.slice(0,i),0,0,d0), b=trace(D.s.slice(i),0,0,a.d);
  const box=t=>{const X=t.at.map(q=>q[0]),Y=t.at.map(q=>q[1]),x=Math.min(...X),y=Math.min(...Y);return {x,y,w:Math.max(...X)-x+1,h:Math.max(...Y)-y+1};};
  const A=box(a),Z=box(b), tall=R.one(4);        // now and then the wall lies across instead
  let gw,gh,oa,ob,wall;
  const first=R.one(2);
  if(!tall){
    const wa=A.w+(A.w<3?R.between(1,2):R.int(2)), wz=Z.w+(Z.w<3?R.between(1,2):R.int(2));
    gw=wa+wz+1; gh=Math.max(4,Math.max(A.h,Z.h)+R.int(2));
    if(gw>8||gh>6||gw<gh)return null;
    const ax=first?0:wz+1, zx=first?wa+1:0, w=first?wa:wz;
    oa=[ax+R.int(wa-A.w+1)-A.x,R.int(gh-A.h+1)-A.y]; ob=[zx+R.int(wz-Z.w+1)-Z.x,R.int(gh-Z.h+1)-Z.y];
    wall=[];for(let y=0;y<gh;y++)wall.push([w,y]);
  }else{
    const ha=Math.max(2,A.h), hz=Math.max(2,Z.h);
    gh=ha+hz+1; gw=Math.max(5,Math.max(A.w,Z.w)+R.int(3));
    if(gw>8||gh>6||gw<gh)return null;
    const ay=first?0:hz+1, zy=first?ha+1:0, w=first?ha:hz;
    oa=[R.int(gw-A.w+1)-A.x,ay+R.int(ha-A.h+1)-A.y]; ob=[R.int(gw-Z.w+1)-Z.x,zy+R.int(hz-Z.h+1)-Z.y];
    wall=[];for(let x=0;x<gw;x++)wall.push([x,w]);
  }
  const ca=a.at.map(q=>[q[0]+oa[0],q[1]+oa[1]]), cb=b.at.map(q=>[q[0]+ob[0],q[1]+ob[1]]);
  if(!uniq(ca.concat(cb)))return null;
  const B={gw,gh,start:{x:ca[0][0],y:ca[0][1],dir:d0},wall:new Set(wall.map(q=>K(...q))),portal:new Map()};
  const p=K(...ca[ca.length-1]), q=K(...cb[0]);
  B.portal.set(p,q);B.portal.set(q,p);
  const keep=keepOf(ca.concat(cb)), goal=cb[cb.length-1];
  /* a second pair on a hard board, and stepping on it helps nobody */
  if(hard===3){
    const free=[];for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const k=K(x,y);if(!keep.has(k)&&!B.wall.has(k))free.push(k);}
    R.shuffle(free); if(free.length<8)return null;
    B.portal.set(free[0],free[1]);B.portal.set(free[1],free[0]);B.twin=[free[0],free[1]];
  }
  if(!close(R,B,keep,goal[0],goal[1],D.n))return null;
  const share=openShare(B,keep,B.wall); if(share<.34)return null;
  return {kind:"portal",B,p:D.p,n:D.n,goal};
}

/* ➡️ one-way tiles: where a shorter way would have gone, and a few the walk
   itself goes with */
function windDay(R,hard){
  const D=walkOf(R,hard); if(!D)return null;
  const {B,n}=D, at=B.t.at, keep=keepOf(at), goal=[B.t.x,B.t.y];
  if(Math.abs(goal[0]-B.start.x)+Math.abs(goal[1]-B.start.y)<3)return null;
  B.wall=new Set();B.arrow=new Map();
  if(!close(R,B,keep,goal[0],goal[1],n,true))return null;
  const off=B.arrow.size; if(off<2||off>9||openShare(B,keep,B.wall)<.5)return null;
  const o=[];for(let i=1;i<at.length-1;i++)o.push(i);
  R.shuffle(o);
  for(const i of o.slice(0,hard===1?2:3)){
    const a=at[i],b=at[i+1];
    B.arrow.set(K(...a),[0,1,2,3].find(d=>a[0]+DX4[d]===b[0]&&a[1]+DY4[d]===b[1]));
  }
  return {kind:"wind",B,p:D.p,n,goal};
}

/* 🕳️ holes, and before each the block that fills it: lift, carry, face the
   hole, drop, and walk over */
function bridgeShape(R,hard){
  const T=R.pick(["l","r"]), U=other(T), few=o=>R.pick(o), w=letters;
  if(hard===1)return [].concat(few([[],["m"],[T,"m"]]),{n:R.between(2,3),b:w(few(["pdmm","mpdmm","pmdmm"]))},few([[],[T,"m"],[T,"m","m"]]));
  if(hard===2)return R.one(2)?[].concat(few([[],["m"]]),{n:R.between(2,3),b:w(few(["pdmm"+T,"pmdmm"+T,"pdm"+T+"m","p"+T+"dmm","pdm"+T+"mm"]))},few([[],["m"],[U,"m"]]))
    :[].concat({n:2,b:w("pdmm")},T,{n:2,b:w(few(["pdmm","pmdm"]))});
  return R.one(2)?[].concat(few([[],["m"]]),{n:R.between(2,3),b:[{n:2,b:w("pdmm")},T]},few([[],["m"]]))
    :[].concat(few([[],["m"]]),{n:2,b:w(few(["pdmm"+T+"pdmm"+U,"pdmm"+T+"mm"+U,"pmdmm"+T+"m"+U,"p"+T+"mdmm"+U+"m"]))},few([[],["m"]]));
}
function bridgeDay(R,hard,spare){
  const p=bridgeShape(R,hard), n=size(p), s=unroll(p), d0=R.int(4);
  if(least(s)<n||s.length<n+4)return null;
  let x=0,y=0,d=d0,held=false; const at=[[0,0]], bricks=[], pits=[];
  for(let i=0;i<s.length;i++){
    const c=s[i];
    if(c==="m"){x+=DX4[d];y+=DY4[d];at.push([x,y]);}
    else if(c==="l")d=(d+3)%4; else if(c==="r")d=(d+1)%4;
    else if(c==="p"){if(held||pits.some(q=>q[0]===x&&q[1]===y))return null;held=true;bricks.push([x,y]);}
    else{if(!held||s[i+1]!=="m")return null;held=false;pits.push([x+DX4[d],y+DY4[d]]);}
  }
  if(held||pits.length<2||!uniq(at)||s[s.length-1]!=="m")return null;
  const X=at.map(q=>q[0]),Y=at.map(q=>q[1]),x0=Math.min(...X),y0=Math.min(...Y),w=Math.max(...X)-x0+1,h=Math.max(...Y)-y0+1;
  if(w>8||h>6)return null;
  const gw=Math.min(8,Math.max(5,w+R.int(2))), gh=Math.min(6,Math.max(3,h+R.int(3))); if(gw<gh)return null;
  const ox=R.int(gw-w+1)-x0, oy=R.int(gh-h+1)-y0, mv=l=>l.map(q=>[q[0]+ox,q[1]+oy]);
  const A=mv(at), P=mv(pits), keep=keepOf(A), goal=A[A.length-1];
  const B={gw,gh,start:{x:ox,y:oy,dir:d0},wall:new Set(),pit:new Set(P.map(q=>K(...q)))};
  /* a hole the walk crosses once is a crack across the whole island */
  const cracks=lines(B,A).filter(l=>B.pit.has(K(...A[l.j])));
  for(const l of cracks)for(const c of lineCells(B,l)){const k=K(...c);if(!keep.has(k))B.pit.add(k);}
  if(!close(R,B,keep,goal[0],goal[1],n+spare))return null;
  const shut=new Set([...B.wall,...B.pit].filter(k=>!keep.has(k)));
  if(gw*gh-keep.size-shut.size<3)return null;
  return {kind:"bridge",B,p,n,goal,bricks:mv(bricks)};
}

/* the plain countries, by the day's own makers */
const plain=(L,act)=>{if(!L)return null;L.B.wall=L.wall;if(act)L.act=act;return L;};
const ACT={gems:"collect",trees:"chop",build:"build",ask:"build",feelgems:"collect"};
const MAKE={
  stone :(R,hard)=>plain(walkDay(R,hard)),
  gem   :(R,hard)=>plain(actDay(R,hard,"gems"),"collect"),
  forest:(R,hard)=>plain(actDay(R,hard,"trees"),"chop"),
  build :(R,hard)=>plain(actDay(R,hard,"build"),"build"),
  /* feel the walls, or look before you build */
  fog   :(R,hard,spare,i)=>{const L=i%3===1?askDay(R):feelDay(R,i%3===2);return plain(L,L&&ACT[L.kind]);},
  keys  :keysDay, portal:portalDay, wind:windDay, bridge:bridgeDay
};

/* ---------------- an island's six stops ----------------
   Easy to hard, with a bug to find on the way, and each time round the same
   country a little tighter: [how hard, blocks to spare, a bug]. */
const PLAN=[
  [[1,4],[1,4],[2,4],[2,0,1],[2,3],[3,3]],
  [[1,3],[2,3],[2,3],[2,0,1],[3,3],[3,2]],
  [[2,3],[2,2],[3,2],[3,0,1],[3,2],[3,1]]
];
const STOPS=6;
const plan=(round,i)=>PLAN[Math.min(PLAN.length,Math.max(1,round))-1][i];
const tilesOf=B=>{
  const o=[], put=(m,t,f)=>{if(m)for(const e of m){const k=Array.isArray(e)?e[0]:e,v=Array.isArray(e)?e[1]:0,q=at2(k);o.push([q[0],q[1],t,f?f(k,v):v]);}};
  put(B.wall,"wall",()=>0);put(B.pit,"pit",()=>0);put(B.key,"key");put(B.door,"door");put(B.arrow,"arrow");
  put(B.portal,"portal",k=>B.twin&&B.twin.includes(k)?2:1);
  return o.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
};
/* how many blocks a program is, what is in an Else with the rest (the Daily
   Puzzle's `size` is never asked about one) */
const blocks=p=>p.reduce((s,b)=>s+1+(b.b?blocks(b.b):0)+(b.els?blocks(b.els):0),0);
/* the stop number `i` (0 to 5) of island number `no`, a `land` met for the
   `round`th time; or null for a land there is no maker for */
function make(land,round,no,i){
  const f=Object.prototype.hasOwnProperty.call(MAKE,land)&&MAKE[land], P=plan(round,i); if(!f||!P)return null;
  const [hard,spare,bug]=P;
  const R=dice(Math.imul(no*64+i*8+round,2654435761)^Math.imul(land.length*31+land.charCodeAt(0)*7+land.charCodeAt(1),0x5bd1e995));
  for(let t=0;t<60000;t++){
    const L=f(R,hard,spare,i); if(!L)continue;
    if(!wins(L,L.p))continue;                      // never yet, and never on a child's screen
    let bad=null; if(bug){bad=spoil(R,L); if(!bad)continue;}
    const B=L.B;
    return {land,kind:L.kind,act:L.act||null,hard,gw:B.gw,gh:B.gh,start:B.start,goal:L.goal||null,acts:L.acts||[],
      bricks:L.bricks||[],tiles:tilesOf(B),sol:L.p,bad,best:blocks(L.p),
      /* with a bug to find, the budget is the program that works */
      max:bug?blocks(L.p):Math.max(blocks(L.p)+spare,L.max&&spare>2?L.max:0),tries:t+1};
  }
  return null;
}
return {make,STOPS,plan,LANDS:Object.keys(MAKE),wins};
})();
