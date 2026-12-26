"use strict";
/* =====================================================================
   Big buildings on the map: where they stand, and the player who says so
   ---------------------------------------------------------------------
   A building of the village stands on SIX tiles, three wide and two deep.
   Its record on the map is the middle tile of its front row, the one its
   door is on: {type:"vill",id,w:3} (or {type:"site",w:3} while it is being
   built). The other five hold a filler, the same type with `p:1`, so
   everything that asks "what stands here" (walking, a robot dropping its
   bag, a tree that grows back) needs to know nothing new. The fillers are
   worked out from the record (villageSync) and never saved: a save opened
   by an older version of the game reads as a village on single tiles.

   The harbour and its boat (isles.js) stay on one tile: they have no `w`.

   Who says where: the player. A new building waits at a free place of its
   own choosing, so nothing is ever stuck, and when it is ready to stand it
   is dragged to wherever the player wants it (townPlace). The same from
   inside a building that stands: "Move it".
   ===================================================================== */
const TOWN_W=3, TOWN_D=2;
/* a sentence in the two languages. The ones about placing, making and going
   in change with the building's name, and Hebrew has "he will stand" and "she
   will stand", so they are written out here and not put together (i18n.js
   translates whole sentences it was given). */
const twL=a=>a?a[typeof lang!=="undefined"&&lang==="he"?1:0]:"";
const TOWN_SAY={
  camp:   {name:["Builders' Camp","מחנה הבונים"],where:["Where will the Builders' Camp stand?","איפה יעמוד מחנה הבונים?"],move:["Where to move the Builders' Camp?","לאן להזיז את מחנה הבונים?"]},
  sawmill:{name:["Sawmill","המנסרה"],where:["Where will the Sawmill stand?","איפה תעמוד המנסרה?"],move:["Where to move the Sawmill?","לאן להזיז את המנסרה?"]},
  charger:{name:["Charging Station","תחנת הטעינה"],where:["Where will the Charging Station stand?","איפה תעמוד תחנת הטעינה?"],move:["Where to move the Charging Station?","לאן להזיז את תחנת הטעינה?"]},
  forge:  {name:["Forge","הנפחייה"],where:["Where will the Forge stand?","איפה תעמוד הנפחייה?"],move:["Where to move the Forge?","לאן להזיז את הנפחייה?"]},
  factory:{name:["Robot Factory","מפעל הרובוטים"],where:["Where will the Robot Factory stand?","איפה יעמוד מפעל הרובוטים?"],move:["Where to move the Robot Factory?","לאן להזיז את מפעל הרובוטים?"]},
  hall:   {name:["Town Hall","בניין העירייה"],where:["Where will the Town Hall stand?","איפה יעמוד בניין העירייה?"],move:["Where to move the Town Hall?","לאן להזיז את בניין העירייה?"]},
  /* the places of work (jobs.js) are carried the same way */
  field:  {name:["The Field","השדה"],move:["Where to move the Field?","לאן להזיז את השדה?"]},
  yard:   {name:["The Sorting Yard","חצר המיון"],move:["Where to move the Sorting Yard?","לאן להזיז את חצר המיון?"]},
  post:   {name:["The Post","הדואר"],move:["Where to move the Post?","לאן להזיז את הדואר?"]}
};

/* ---------------- six tiles ---------------- */
function townTiles(x,y){
  const a=[];
  for(let dy=0;dy>-TOWN_D;dy--)for(let dx=-1;dx<=1;dx++)a.push([x+dx,y+dy]);
  return a;
}
/* what a building may be put down on: it is cleared, and the wood comes back
   somewhere else (a tree's tile gets it back when the building moves away) */
const TOWN_SOFT={tree:1,flower:1};
/* every big building on the map and the site, kept: the map holds a thousand
   things and this is asked on every frame. A list that no longer matches the
   map (a save was opened) is made again. */
let townList=[], townOf=null, townStamp=0;
function townScan(){
  townList=[]; townOf=objects; townStamp++;
  for(const [k,o] of objects)if((o.type==="vill"||o.type==="site")&&o.w)townList.push({k,x:k%W,y:(k/W)|0,o});
  townList.sort((a,b)=>a.y-b.y);
}
function townMains(){
  if(townOf!==objects||townList.some(m=>objects.get(m.k)!==m.o))townScan();
  return townList;
}
function townFind(id){ return townMains().find(m=>m.o.type==="vill"&&m.o.id===id)||null; }
/* the record a tile belongs to, whichever of the six it is */
function townAt(x,y){
  return townMains().find(m=>Math.abs(x-m.x)<=1&&y<=m.y&&y>m.y-TOWN_D)||null;
}
/* …and the one whose picture is under a point above them: it is three rows tall,
   and a tap on a roof, or on the tower's wheel, is a tap on the building */
function townRoof(wx,wy){
  return townMains().find(m=>{const L=liftOf(m.x,m.y);return m.o.type==="vill"&&Math.abs(wx-townFx(m.x))<TILE*.9&&wy<(m.y-1)*TILE-L&&wy>townFy(m.y)-L-CC_TOWN.FOOT;})||null;
}
/* put it down: the record and its fillers, and whoever stood there steps aside */
function townLay(o,x,y){
  o.w=TOWN_W; delete o.p;
  const T=townTiles(x,y);
  for(const [i,j] of T)objects.set(key(i,j),i===x&&j===y?o:o.id?{type:o.type,id:o.id,p:1}:{type:o.type,p:1});
  for(const r of robots)if(T.some(p=>p[0]===r.x&&p[1]===r.y))townAside(r,y);
  for(const a of animals)if(T.some(p=>p[0]===a.x&&p[1]===a.y))townAside(a,y);
  townScan();
}
function townLift(m){
  for(const [i,j] of townTiles(m.x,m.y)){
    const k=key(i,j), q=inB(i,j)&&objects.get(k);
    if(q&&(q===m.o||(q.p&&q.type===m.o.type&&q.id===m.o.id)))objects.delete(k);
  }
  townScan();
}
/* the nearest tile that can be stood on, in front before behind */
function townAside(r,fy){
  let best=null;
  for(let d=1;d<=8&&!best;d++)for(let j=-d;j<=d;j++)for(let i=-d;i<=d;i++){
    if(Math.max(Math.abs(i),Math.abs(j))!==d)continue;
    const x=r.x+i, y=r.y+j; if(!inB(x,y)||!canWalk(x,y))continue;
    if(robots.some(q=>q!==r&&q.x===x&&q.y===y))continue;
    const c=Math.abs(i)+Math.abs(j)+(y>fy?0:.5);
    if(!best||c<best.c)best={c,x,y};
  }
  if(best){r.x=best.x;r.y=best.y;}
}

/* ---------------- does it fit ----------------
   townCtx is what stays the same while one building looks for a place: the
   tiles it holds now (`own`, free for it), what it must leave room round, and
   how much of the land a robot can walk to from the house without it. */
function townCtx(own){
  const C={own:own||new Set(),keep:[[homePos.x,homePos.y],[marketPos.x,marketPos.y]]};
  for(const [k,o] of objects)if(o.type==="chest")C.keep.push([k%W,(k/W)|0]);
  C.free=townWalk(C,null);
  return C;
}
/* the tiles a robot gets to from the front door, with `T` built on */
function townWalk(C,T){
  const seen=new Uint8Array(W*H), q=[], stop=new Set(T?T.map(p=>key(p[0],p[1])):[]);
  const open=(x,y)=>{const k=key(x,y);return !stop.has(k)&&(canWalk(x,y)||(C.own.has(k)&&terrain[k]!==T_WATER));};
  for(let d=0;d<4;d++){
    const x=homePos.x+DX[d], y=homePos.y+DY[d];
    if(inB(x,y)&&open(x,y)&&!seen[key(x,y)]){seen[key(x,y)]=1;q.push(key(x,y));}
  }
  for(let i=0;i<q.length;i++){
    const x=q[i]%W, y=(q[i]/W)|0;
    for(let d=0;d<4;d++){
      const nx=x+DX[d], ny=y+DY[d]; if(!inB(nx,ny))continue;
      const k=key(nx,ny); if(seen[k]||!open(nx,ny))continue;
      seen[k]=1;q.push(k);
    }
  }
  return {seen,n:q.length};
}
/* how many tiles may be cut off from the rest of the island: a corner behind
   the building, never a wood or a quarry */
const TOWN_CUT=4;
/* why it cannot stand at (x,y), as a word TOWN_WHY explains; "" when it can.
   `easy` lets a slope and a cut-off corner pass: the last thing tried for a
   village on an island with hardly any room. `S` is the shape of a place of
   work (jobShape, jobs.js): its tiles, and of those the ones that are solid. */
function townWhy(x,y,C,easy,S){
  const T=S?S.tiles(x,y):townTiles(x,y), B=S?S.solid(x,y):T;
  for(const [i,j] of T)if(i<1||j<1||i>W-2||j>H-2)return "edge";
  for(const [i,j] of T)if(terrain[key(i,j)]===T_WATER)return "water";
  for(const [i,j] of T){
    const k=key(i,j), o=objects.get(k);
    if(o&&!C.own.has(k)&&!TOWN_SOFT[o.type])return o.type==="home"||o.type==="market"||o.type==="chest"?"close":"taken";
  }
  for(const [i,j] of T)for(const p of C.keep)if(Math.max(Math.abs(i-p[0]),Math.abs(j-p[1]))<2)return "close";
  /* nobody builds on another one's doorstep, or walls it in */
  const doors=easy?[]:townMains().filter(m=>!C.own.has(m.k)&&inB(m.x,m.y+1)&&C.free.seen[key(m.x,m.y+1)]).map(m=>key(m.x,m.y+1));
  if(T.some(([i,j])=>doors.includes(key(i,j))))return "shut";
  if(!easy&&window.CC_LAND){
    const l=CC_LAND.lift(x,y);
    for(const [i,j] of T)if(CC_LAND.lift(i,j)!==l)return "step";
  }
  const A=townWalk(C,B);
  let lost=0, ring=0;
  for(const [i,j] of B)if(C.free.seen[key(i,j)])lost++;
  if(S){                                        // every bed, crate and house of it can be walked up to
    if(!B.every(([i,j])=>DX.some((_,d)=>inB(i+DX[d],j+DY[d])&&A.seen[key(i+DX[d],j+DY[d])])))return "shut";
  }else for(let j=y-TOWN_D;j<=y+1;j++)for(let i=x-2;i<=x+2;i++)
    if(inB(i,j)&&A.seen[key(i,j)])ring++;
  if(!S&&ring<2)return "shut";                  // nobody could bring it anything
  if(!easy){
    if(C.free.n-lost-A.n>TOWN_CUT||doors.some(k=>!A.seen[k]))return "shut";
    for(const r of robots){
      const k=key(r.x,r.y);
      if(C.free.seen[k]&&!A.seen[k]&&!B.some(p=>p[0]===r.x&&p[1]===r.y))return "shut";
    }
  }
  return "";
}
/* a tile of air between it and the next building */
function townRoom(x,y,C){
  return !townMains().some(m=>!C.own.has(m.k)&&Math.abs(m.x-x)<TOWN_W+1&&Math.abs(m.y-y)<TOWN_D+1)&&
    !jobNear(x-1,y-TOWN_D,x+1,y);        // and not on the road behind it: a building is three tiles tall
}
const TOWN_NEAR=(()=>{
  const a=[];
  for(let j=-16;j<=16;j++)for(let i=-16;i<=16;i++)a.push([i,j]);
  return a.sort((p,q)=>p[0]*p[0]+p[1]*p[1]-q[0]*q[0]-q[1]*q[1]);
})();
/* the tile before its door: open ground at its own height, where nothing of
   the world ever grows, so a path can come to it */
function townDoor(x,y,base,C){
  const k=key(x,y+1);
  return inB(x,y+1)&&C.free.seen[k]&&!objects.has(k)&&!base.has(k)&&canWalk(x,y+1)&&liftOf(x,y+1)===liftOf(x,y);
}
/* the free place nearest to (px,py). What it would like, and then what it
   puts up with: a clear door and air round it, no air, no clear door, a slope. */
function townNear(px,py,own){
  const C=townCtx(own), base=baseObjects();
  for(const [door,air,easy] of [[1,1,0],[1,0,0],[0,0,0],[0,0,1]])for(const [i,j] of TOWN_NEAR){
    const x=px+i, y=py+j;
    if(!inB(x,y)||(air&&!townRoom(x,y,C))||(door&&!townDoor(x,y,base,C))||townWhy(x,y,C,easy))continue;
    return {x,y,door,air,easy};
  }
  return null;
}
function townOwn(m){ return new Set(m?townTiles(m.x,m.y).map(p=>key(p[0],p[1])):[]); }
/* a building that stands goes somewhere else, and what grew where it stood
   grows there again (worldTidy) */
function townMove(id,x,y){
  const m=townFind(id); if(!m)return false;
  if(townWhy(x,y,townCtx(townOwn(m))))return false;
  const o=m.o;
  townLift(m); townLay(o,x,y); deepStands();
  if(typeof worldTidy==="function")worldTidy();
  if(typeof saveSoon==="function")saveSoon();
  return true;
}

/* ---------------- the way to each door ----------------
   A path of trodden earth from the front of every building, and of every place
   of work (jobs.js, from its front or its back edge), to the front of the
   house, in the colours of the one worn at home (terrain.js). It is laid over
   tiles a robot can walk, prefers one that is already there and does not like
   turning, so six buildings share a street and not six lines. Worked out when
   the village changes and drawn as a few strokes a frame. */
let townWays={at:-1,of:null,lines:[]};
function townPaths(){
  const mains=townMains();
  if(townWays.at===townStamp&&townWays.of===objects)return townWays.lines;
  townWays={at:townStamp,of:objects,lines:[]};
  const ends=mains.filter(m=>m.o.type==="vill").map(m=>({x:m.x,y:m.y,gates:[[m.x,m.y+1,0]]})); if(!ends.length)return townWays.lines;
  const base=typeof baseObjects==="function"?baseObjects():new Map();
  const lift=liftOf(homePos.x,homePos.y), gx=homePos.x, gy=homePos.y+1, on=new Set([key(gx,gy)]);
  const B=16, free=(x,y)=>{
    if(!inB(x,y)||Math.abs(x-gx)>B||Math.abs(y-gy)>B)return false;
    const k=key(x,y);
    const o=objects.get(k), sign=o&&o.type==="job"&&o.p==="front";      // the ground before a place of work (jobs.js)
    return terrain[k]!==T_WATER&&liftOf(x,y)===lift&&(sign||(!o&&!base.has(k)));
  };
  for(const P of jobsHere()){
    P.gate=null;
    ends.push({x:P.x,y:P.y,P,gates:jobGates(P).sort((a,b)=>Math.abs(a[0]-gx)+Math.abs(a[1]-gy)-Math.abs(b[0]-gx)-Math.abs(b[1]-gy))});
  }
  /* the nearest first, so the far ones join its street */
  ends.sort((a,b)=>Math.abs(a.x-gx)+Math.abs(a.y-gy)-Math.abs(b.x-gx)-Math.abs(b.y-gy));
  for(const m of ends)for(const [sx,sy,side] of m.gates){
    const s=key(sx,sy); if((m.P&&m.P.gate)||!free(sx,sy))continue;
    const best=new Map([[s+"_",0]]), from=new Map(), todo=[[0,s,-1]];
    let end=null;
    while(todo.length){
      let bi=0; for(let i=1;i<todo.length;i++)if(todo[i][0]<todo[bi][0])bi=i;
      const [c,k,dir]=todo.splice(bi,1)[0];
      if(on.has(k)){end=[k,dir];break;}
      if(c>best.get(k+"_"+(dir<0?"":dir)))continue;
      const x=k%W, y=(k/W)|0;
      for(let d=0;d<4;d++){
        const nx=x+DX[d], ny=y+DY[d]; if(!free(nx,ny)&&!(nx===gx&&ny===gy))continue;
        const n=key(nx,ny), nc=c+1+(dir>=0&&dir!==d?.8:0), id=n+"_"+d;
        if(best.has(id)&&best.get(id)<=nc)continue;
        best.set(id,nc);from.set(id,[k,dir]);todo.push([nc,n,d]);
      }
    }
    if(!end)continue;
    const line=[]; let at=end;
    for(let i=0;at&&i<200;i++){ line.push([at[0]%W,(at[0]/W)|0]); on.add(at[0]); at=at[1]<0?null:from.get(at[0]+"_"+at[1]); }
    line.reverse(); line.door=side;        // which way from its first tile the door is, as DX and DY count
    if(m.P)m.P.gate=[sx,sy,side];
    townWays.lines.push(line);
  }
  return townWays.lines;
}
/* the line that was just drawn, as trodden earth */
function townEarth(){
  for(const [w,c] of [[25,"rgba(120,92,46,.38)"],[20,"#cdb377"],[13,"rgba(232,212,158,.55)"]]){ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke();}
}
function townPathDraw(){
  const P=townPaths(); if(!P.length&&!jobPlot("post"))return;
  const L=liftOf(homePos.x,homePos.y), mid=v=>(v+.5)*TILE;
  ctx.save();ctx.translate(0,-L);ctx.lineJoin="round";ctx.lineCap="round";
  ctx.beginPath();
  for(const p of P){
    /* it starts under the doorstep, on the building's own bottom edge */
    ctx.moveTo(mid(p[0][0])+DX[p.door]*(TILE/2+2),mid(p[0][1])+DY[p.door]*(TILE/2+2));
    for(let i=0;i<p.length;i++){
      const q=p[i], n=p[i+1], b=p[i-1]||[q[0]+DX[p.door],q[1]+DY[p.door]];
      if(n&&(n[0]-q[0]!==q[0]-b[0]||n[1]-q[1]!==q[1]-b[1])){       // a bend, rounded
        ctx.lineTo(mid(q[0])+(b[0]-q[0])*15,mid(q[1])+(b[1]-q[1])*15);
        ctx.quadraticCurveTo(mid(q[0]),mid(q[1]),mid(q[0])+(n[0]-q[0])*15,mid(q[1])+(n[1]-q[1])*15);
      }else ctx.lineTo(mid(q[0]),mid(q[1]));
    }
  }
  jobRoads(L);                                  // the Post's own street, one line with them (jobs-map.js)
  townEarth();
  ctx.restore();
}

/* ---------------- drawing one ---------------- */
const TOWN_FOOT=.96;                         // its feet, this far down its front row
const townFx=x=>(x+.5)*TILE, townFy=y=>(y+TOWN_FOOT)*TILE;
function townShadeAt(id,fx,fy,a){
  const c=CC_TOWN.shade(id), was=ctx.globalAlpha;
  ctx.globalAlpha=was*.3*(a==null?1:a);
  ctx.drawImage(c,fx-c.bx,fy-c.by,c.lw,c.lh);
  ctx.globalAlpha=was;
}
function townPic(id,fx,fy){ ctx.drawImage(CC_TOWN.pic(id),fx-CC_TOWN.MID,fy-CC_TOWN.FOOT,CC_TOWN.W,CC_TOWN.H); }
/* going up: it rises out of the ground behind its scaffold (townRaise) */
let townUp=null;
const TOWN_RISE=1300;
function townRising(id,t){
  if(!townUp||townUp.id!==id)return 1;
  const f=(performance.now()-townUp.t0)/TOWN_RISE;
  if(f>=1){townUp=null;return 1;}
  return Math.max(0,f);
}
function townRise(id){
  let calm=false; try{calm=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(_){}
  townUp=calm?null:{id,t0:performance.now()};
  return calm?0:TOWN_RISE;
}
function townPoles(fx,fy,h,a){
  const was=ctx.globalAlpha; ctx.globalAlpha=was*a;
  const top=fy-h;
  ctx.lineCap="round";
  for(const X of [fx-80,fx-28,fx+28,fx+80]){
    ctx.strokeStyle="#8a5a2c";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(X,top);ctx.lineTo(X,fy+1);ctx.stroke();
    ctx.strokeStyle="#d6a262";ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(X-1,top);ctx.lineTo(X-1,fy);ctx.stroke();
  }
  for(let y=fy-34;y>top+8;y-=42){
    ctx.fillStyle="#7a4a22";rr(ctx,fx-88,y+3,176,6,2);ctx.fill();
    ctx.fillStyle="#dba866";rr(ctx,fx-88,y,176,5.5,2);ctx.fill();
  }
  ctx.globalAlpha=was;
}
/* a building that stands. `bare`: only put back in front of somebody */
function townDraw(id,x,y,t,bare){
  const fx=townFx(x), fy=townFy(y), f=townRising(id,t);
  if(f<1){
    const u=1-Math.pow(1-f,3), h=CC_TOWN.FOOT*u;
    if(!bare)townShadeAt(id,fx,fy,u);
    ctx.save();ctx.beginPath();ctx.rect(fx-90,fy-h,180,h+20);ctx.clip();
    townPic(id,fx,fy);ctx.restore();
    townPoles(fx,fy,Math.min(118,h+26),f<.75?1:(1-f)*4);
    return;
  }
  if(!bare)townShadeAt(id,fx,fy);
  townPic(id,fx,fy);
  if(!bare&&window.CC_AIR){
    const L=liftOf(x,y), S=CC_AIR.seen;
    for(const q of CC_TOWN.lit[id]||[])S.lamps.push([fx+q[0],fy-L-q[1],q[2]*TILE,q[3],q[4]]);
    const m=CC_TOWN.smoke[id];if(m)S.smoke.push([fx+m[0],fy-L-m[1]]);
  }
}
/* the plot it will stand on: the ground turned over, pegs and a string round
   it, and the building itself faintly over it. What the robots brought lies
   in front, a pile a kind that grows. */
function townSite(st,x,y,t,bare){
  const X=(x-1)*TILE, Y=(y-1)*TILE, w=TOWN_W*TILE, h=TOWN_D*TILE, fx=townFx(x), fy=townFy(y), ready=villageReady();
  if(!bare){
    ctx.fillStyle="rgba(70,46,20,.42)";rr(ctx,X+3,Y+5,w-6,h-6,12);ctx.fill();
    ctx.fillStyle="#b98a55";rr(ctx,X+5,Y+4,w-10,h-10,10);ctx.fill();
    ctx.fillStyle="rgba(255,226,170,.28)";rr(ctx,X+9,Y+8,w-18,h-22,8);ctx.fill();
  }
  ctx.globalAlpha=ready?.5:.3; townPic(st.id,fx,fy); ctx.globalAlpha=1;
  /* the string, and a peg at each corner */
  ctx.strokeStyle="rgba(255,244,214,.85)";ctx.lineWidth=1.8;ctx.setLineDash([7,5]);
  rr(ctx,X+7,Y+6,w-14,h-14,7);ctx.stroke();ctx.setLineDash([]);
  for(const [px,py] of [[X+7,Y+6],[X+w-7,Y+6],[X+7,Y+h-8],[X+w-7,Y+h-8]]){
    ctx.strokeStyle="#7a4a22";ctx.lineWidth=4.4;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(px,py+3);ctx.lineTo(px,py-9);ctx.stroke();
    ctx.strokeStyle="#d6a262";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(px-.9,py+2);ctx.lineTo(px-.9,py-9);ctx.stroke();
  }
  /* what came so far */
  const v=villageState(), kinds=Object.keys(st.need), step=Math.min(34,(w-44)/kinds.length);
  kinds.forEach((k,i)=>{
    const got=Math.min(1,(v.got[k]||0)/st.need[k]), n=got>=1?3:got>.45?2:got>0?1:0;
    const bx=fx+(i-(kinds.length-1)/2)*step;
    for(let j=0;j<n;j++){
      const sp=sprite(resOf(k).em,22), dx=j===2?0:j?6:-6, dy=j===2?-9:0;
      ctx.drawImage(sp,bx+(n===1?0:dx)-sp.lw/2,fy-12+dy-sp.lw/2,sp.lw,sp.lw);
    }
  });
}
/* the bar under it: how much of everything is there */
function townBar(x,y){
  const pr=villageProg(villageCur()), f=pr[1]?pr[0]/pr[1]:0, bw=TILE*2.2, bx=townFx(x)-bw/2, by=(y+1)*TILE-3;
  ctx.fillStyle="rgba(20,14,45,.62)";rr(ctx,bx-2,by-2,bw+4,11,5.5);ctx.fill();
  ctx.fillStyle=f>=1?"#5fdb82":"#ffd66b";rr(ctx,bx,by,Math.max(7,bw*f),7,3.5);ctx.fill();
}
/* everything is in and it is the player's turn: a hammer over the plot */
function townCall(x,y,t){
  let calm=false; if(townCalm===null){try{townCalm=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(_){townCalm=false;}} calm=townCalm;
  const cx=townFx(x), cy=(y-1.35)*TILE-(calm?0:Math.abs(Math.sin(t/420))*7);
  ctx.fillStyle="rgba(20,28,10,.22)";ctx.beginPath();ctx.ellipse(cx,(y-.25)*TILE,17,5,0,0,7);ctx.fill();
  ctx.fillStyle="#241b45";ctx.beginPath();ctx.arc(cx,cy,24,0,7);ctx.moveTo(cx-8,cy+20);ctx.lineTo(cx,cy+33);ctx.lineTo(cx+8,cy+20);ctx.fill();
  ctx.fillStyle="#ffcb4d";ctx.beginPath();ctx.arc(cx,cy,20,0,7);ctx.fill();
  const sp=sprite("🔨",25);ctx.drawImage(sp,cx-sp.lw/2,cy-sp.lw/2,sp.lw,sp.lw);
}
let townCalm=null;

/* =====================================================================
   Choosing the place
   ---------------------------------------------------------------------
   The building is lifted off the ground and carried: it stays under the
   point of it the finger took hold of, and the six tiles it would stand on
   light up under it, green where it fits and red where it does not, with the
   reason said on the card. A tap on the map carries it there as well. The
   map is moved by a finger anywhere else, and by itself when the building
   is held at the edge of the screen. It begins on a place that is free, so
   the green button always works at once.
   ===================================================================== */
const TOWN_WHY={
  edge:["Too close to the edge of the world.","קרוב מדי לקצה העולם."],
  water:["Not on the water.","לא על המים."],
  taken:["Something already stands here.","משהו כבר עומד כאן."],
  close:["Too close to the house, the market or the chest. Robots have to get by.","קרוב מדי לבית, לשוק או לתיבה. רובוטים צריכים לעבור."],
  step:["The ground is not flat here.","הקרקע כאן לא ישרה."],
  shut:["Here it would block the robots' way.","כאן הבניין יחסום לרובוטים את הדרך."]
};
const TOWN_TXT={
  drag:["Drag it to a free place. You can move it later too.","גוררים למקום פנוי. אפשר להזיז גם אחר כך."],
  build:["Build here","לבנות כאן"], later:["Later","אחר כך"],
  put:["Put it here","להעמיד כאן"], stop:["Cancel","לבטל"]
};
let TP=null, townBack=0;
const townPlacing=()=>!!TP;
function townCard(){
  let el=$("townCard"); if(el)return el;
  el=document.createElement("div"); el.id="townCard"; el.setAttribute("role","dialog"); el.setAttribute("aria-labelledby","tcT");
  el.innerHTML='<b id="tcT"></b><p id="tcP" role="status"></p><div class="tc-row"><button type="button" id="tcGo"></button><button type="button" id="tcNo"></button></div>';
  document.body.appendChild(el);
  $("tcGo").addEventListener("click",townDone);
  $("tcNo").addEventListener("click",()=>townPlaceEnd());
  return el;
}
/* kind "new": the building on the site, made and ready to stand.
   kind "move": one that stands (id), or a place of work (jobs.js), which is
   carried by the same hand: S is its shape then. */
function townPlace(kind,id){
  const P=jobPlot(id), S=P&&P.S;
  const m=P?{x:P.x,y:P.y,k:-1}:kind==="move"?townFind(id):townMains().find(q=>q.o.type==="site");
  if(!m||!TOWN_SAY[id])return false;
  return townPlaceOpen({kind,id,m,x:m.x,y:m.y,C:P?jobCtx(P):townCtx(townOwn(m)),S,hw:S?S.hw:1,d:S?S.d:TOWN_D},
    TOWN_SAY[id][kind==="move"?"move":"where"],kind==="move"?TOWN_TXT.put:TOWN_TXT.build,kind==="move"?TOWN_TXT.stop:TOWN_TXT.later);
}
/* …and the hand itself. `T.K` is a thing of another shape, with its own way to
   be judged, drawn and put down (what a program builds: planPlace, plans-map.js). */
function townPlaceOpen(T,title,go,no){
  if(TP)townPlaceEnd(true);
  if(typeof navHome==="function"&&document.querySelector(".sheet.open,#shopWrap.open"))navHome();
  if(typeof villageCardClose==="function")villageCardClose();
  if(typeof closeObjMenu==="function")closeObjMenu();
  if(typeof buildMode!=="undefined"&&buildMode&&typeof toggleBuild==="function")toggleBuild();
  const {m,S,K}=TP=Object.assign(T,{px:townFx(T.x),py:townFy(T.y),up:0,why:"",follow,drag:null,free:performance.now()});
  const el=townCard();
  $("tcT").textContent=twL(title);
  $("tcGo").textContent=twL(go);
  $("tcNo").textContent=twL(no||TOWN_TXT.stop);
  document.body.classList.add("placing");
  el.classList.add("open");
  townSay();
  /* the building in the middle of what the card leaves of the world, with
     enough of the village round it to choose from */
  follow=false;
  const z=Math.min(cam.scale,Math.max(.5,Math.min(1,VW/((7.4+TP.hw*2)*TILE))));
  TP.zoom=z; TP.zoom0=townBack||cam.scale; townBack=0;
  const top=($("topbar")||el).getBoundingClientRect().bottom, bot=innerHeight-el.offsetHeight-24;
  camAim={x:TP.px,y:TP.py-liftOf(m.x,m.y)-(S||K?(TP.d-1)*TILE/2:40)-((top+bot)/2-VH/2)/z};
  if(typeof sfx==="function")sfx("open");
  return true;
}
function townSay(){
  if(!TP)return;
  /* The robots work and trees grow back while the place is being chosen, so what is
     asked is whether it would shut anybody in NOW. Measured against the way round as it
     was when the card opened, every tree that had grown back since was somebody shut in,
     and ten seconds after the robots stopped no place on the map was good */
  const t=performance.now(); if(t-TP.free>400){TP.free=t;TP.C.free=townWalk(TP.C,null);}
  const why=TP.K?TP.K.why(TP.x,TP.y):townWhy(TP.x,TP.y,TP.C,0,TP.S), p=$("tcP"), go=$("tcGo"), txt=twL(why?TOWN_WHY[why]:TOWN_TXT.drag);
  TP.why=why;
  if(p.textContent!==txt)p.textContent=txt;
  $("townCard").classList.toggle("no",!!why);
  go.disabled=!!why;
}
function townPlaceEnd(quiet){
  if(!TP)return;
  const T=TP; TP=null;
  document.body.classList.remove("placing");
  $("townCard").classList.remove("open");
  camAim=null; follow=T.follow&&!T.moved;
  townBack=T.zoom0;                     // as near as the player had it
  if(T.K&&T.K.stop&&!T.ok)T.K.stop();
  if(!quiet){ if(typeof sfx==="function")sfx("back"); if(typeof heldSoon==="function"&&HELD.length)heldSoon(); }
}
function townDone(){
  if(!TP||TP.why)return;
  const {kind,id,x,y,K}=TP;
  TP.ok=true; townPlaceEnd(true);
  if(typeof ccFeel==="function")ccFeel("commit");
  if(K){K.done(x,y);return;}
  if(kind==="move"){
    if(!(JOB_BY[id]?jobMove(id,x,y):townMove(id,x,y)))return;
    townDust(x,y); if(typeof sfx==="function")sfx("build");
  }else villageRaise(x,y);
}
function townDust(x,y){
  if(typeof burst==="function")for(const [i,j] of [[-1,0],[0,0],[1,0]])burst(x+i,y+j,"stone");
}
/* a finger on the world: is it on the building that is being placed? */
function townHit(sx,sy){
  if(!TP)return false;
  const wx=(sx-VW/2)/cam.scale+cam.x, wy=(sy-VH/2)/cam.scale+cam.y+liftOf(TP.x,TP.y);
  if(TP.K)return TP.K.hit(wx,wy);
  return Math.abs(wx-TP.px)<TILE*(TP.hw+.75)&&wy<TP.py+TILE*.3&&wy>TP.py-TILE*(TP.S?TP.d:3.1);
}
function townTo(px,py){
  const [x0,y0,x1,y1]=TP.K?TP.K.lim:[TP.hw+1,TP.d,W-2-TP.hw,H-3];
  const x=clamp(Math.round(px/TILE-.5),x0,x1), y=clamp(Math.round(py/TILE-TOWN_FOOT),y0,y1);
  if(x===TP.x&&y===TP.y)return;
  TP.x=x;TP.y=y;TP.moved=true; townSay();
}
/* listened for above the canvas, so a finger that takes the building never
   starts to move the map as well (input.js) */
document.addEventListener("pointerdown",e=>{
  if(!TP||TP.drag||e.target!==canvas||(typeof pointers!=="undefined"&&pointers.size)||!townHit(e.clientX,e.clientY))return;
  e.stopImmediatePropagation(); e.preventDefault();
  canvas.setPointerCapture(e.pointerId);
  camAim=null;
  TP.drag={id:e.pointerId,sx:e.clientX,sy:e.clientY,
    ox:(e.clientX-VW/2)/cam.scale+cam.x-TP.px,oy:(e.clientY-VH/2)/cam.scale+cam.y-TP.py};
  if(typeof ccFeel==="function")ccFeel("snap");
  if(typeof sfx==="function")sfx("lift");
},true);
document.addEventListener("pointermove",e=>{
  if(!TP||!TP.drag||TP.drag.id!==e.pointerId)return;
  e.stopImmediatePropagation();
  TP.drag.sx=e.clientX;TP.drag.sy=e.clientY; townCarry();
},true);
for(const ev of ["pointerup","pointercancel"])document.addEventListener(ev,e=>{
  if(!TP||!TP.drag||TP.drag.id!==e.pointerId)return;
  e.stopImmediatePropagation();
  TP.drag=null;
  if(typeof ccFeel==="function")ccFeel("snap");
  if(typeof sfx==="function")sfx(TP.why?"miss":"brick");
},true);
function townCarry(){
  const d=TP.drag;
  TP.px=clamp((d.sx-VW/2)/cam.scale+cam.x-d.ox,TILE*2,(W-2)*TILE);
  TP.py=clamp((d.sy-VH/2)/cam.scale+cam.y-d.oy,TILE*2,(H-1)*TILE);
  townTo(TP.px,TP.py);
}
/* a tap on the map, while a place is being chosen (input.js) */
function townTap(tx,ty){
  if(!TP)return false;
  townTo(townFx(tx),townFy(ty));
  if(typeof sfx==="function")sfx(TP.why?"miss":"brick");
  return true;
}
addEventListener("keydown",e=>{
  if(!TP)return;
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(d){ e.preventDefault(); e.stopImmediatePropagation(); townTo(townFx(TP.x+d[0]),townFy(TP.y+d[1])); }
  else if(e.key==="Escape"){ e.stopImmediatePropagation(); townPlaceEnd(); }
},true);
/* render.js, over everything that stands and under the robots' names */
function townAimDraw(t){
  if(!TP){
    if(!townBack)return;
    if(pointers.size||Math.abs(cam.scale-townBack)<.003||document.querySelector(".sheet.open"))townBack=0;
    else if(!townUp)cam.scale=lerp(cam.scale,townBack,.1);      // once what went up has been seen
    return;
  }
  /* anything that covers the world ends it, like the build card */
  if(document.querySelector(".sheet.open,#shopWrap.open")||(typeof mgState!=="undefined"&&mgState)){townPlaceEnd(true);return;}
  if(camAim&&Math.abs(cam.scale-TP.zoom)>.002)cam.scale=lerp(cam.scale,TP.zoom,.12);
  const d=TP.drag, dt=Math.min(.05,lastDtSec);
  if(d){
    /* held at the edge of the screen: the map comes to it */
    const top=130, bot=$("townCard").getBoundingClientRect().top-30, S=420*dt/cam.scale;
    let mx=d.sx<56?-1:d.sx>VW-56?1:0, my=d.sy<top?-1:d.sy>bot?1:0;
    if(mx||my){cam.x=clamp(cam.x+mx*S,0,W*TILE);cam.y=clamp(cam.y+my*S,0,H*TILE);townCarry();}
  }else{
    const k=1-Math.pow(.0005,dt*2);
    TP.px=lerp(TP.px,townFx(TP.x),k);TP.py=lerp(TP.py,townFy(TP.y),k);
  }
  TP.up=lerp(TP.up,d?1:.35,1-Math.pow(.001,dt*2));
  const x=TP.x, y=TP.y, L=liftOf(x,y), bad=!!TP.why;
  ctx.save();ctx.translate(0,-L);
  /* the grid round it, so that a tile can be counted */
  ctx.strokeStyle="rgba(255,255,255,.28)";ctx.lineWidth=1.5;
  const w=TP.hw*2+1, h=TP.d, X=(x-TP.hw)*TILE, Y=(y-h+1)*TILE;
  for(let j=-1-h;j<=2;j++)for(let i=-2-TP.hw;i<=2+TP.hw;i++)if(inB(x+i,y+j))ctx.strokeRect((x+i)*TILE+1,(y+j)*TILE+1,TILE-2,TILE-2);
  if(TP.K){TP.K.draw(t,bad);ctx.restore();return;}
  ctx.fillStyle=bad?"rgba(255,86,100,.5)":"rgba(70,240,120,.6)";rr(ctx,X,Y,w*TILE,h*TILE,10);ctx.fill();
  ctx.strokeStyle=bad?"#ffe3e6":"#eafff0";ctx.lineWidth=3.5;ctx.setLineDash(bad?[4,7]:[10,7]);
  rr(ctx,X+2,Y+2,w*TILE-4,h*TILE-4,9);ctx.stroke();ctx.setLineDash([]);
  if(!TP.S){ctx.fillStyle="rgba(20,40,10,.28)";ctx.beginPath();ctx.ellipse(TP.px,TP.py-TILE*.3,62,13,0,0,7);ctx.fill();}
  ctx.globalAlpha=bad?.78:.94;
  if(TP.S)jobGhost(TP.S,TP.px,TP.py-TILE*.2*TP.up,t);
  else townPic(TP.id,TP.px,TP.py-TILE*.42*TP.up);
  ctx.restore();
}
/* what is being placed is in the hand, not on the map */
function townInHand(k){ return !!TP&&!TP.S&&!TP.K&&TP.m.k===k; }
const jobInHand=id=>!!TP&&!!TP.S&&TP.id===id;
