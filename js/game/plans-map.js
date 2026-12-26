"use strict";
/* =====================================================================
   🧩 Build with code, on the map: the idea on the grass, the camera, and the
   hand that moves it or a building that stands
   ---------------------------------------------------------------------
   plans.js has the rules. Here is only what is seen:

   - what the program lays, see-through, where it will stand: the very pieces,
     joined to each other the way they will be, with a dashed line round what is
     still missing. A piece that was laid takes its tile out of that line.
   - after a run, a red line round every piece there was no room for.
   - the camera: while a site's program is written or runs, all of it stands in the
     strip of world over the sheet, as near as it fits, and the world is as near as
     the player had it when that is over.
   ===================================================================== */

/* ---------------- a building as a picture ----------------
   Walls and fences look at what stands beside them on the map (decor-tiles.js),
   so a picture of a building is made on a map with nothing else on it. `lift`
   is how high each tile stands there. However far apart its pieces lie the
   picture stays under PLAN_PX: Safari paints nothing at all on a canvas that is
   too big, and lets go of one late, so what is done with is let go here. */
const PLAN_PX=4e6, planFree=c=>{if(c)c.width=c.height=0;};
function planPaint(cells,X,Y,S,lift){
  const T=TILE, up=lift?lift:()=>0;
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const [i,j] of cells){const u=up(X+i,Y+j)/T;x0=Math.min(x0,i);x1=Math.max(x1,i);y0=Math.min(y0,j-u);y1=Math.max(y1,j-u);}
  const c=document.createElement("canvas"), w=(x1-x0+2)*T, h=(y1-y0+2.4)*T;
  if(cells.length)S=Math.min(S,Math.sqrt(PLAN_PX/(w*h)));
  c.width=Math.max(1,Math.ceil(w*S));c.height=Math.max(1,Math.ceil(h*S));
  c.lw=w;c.lh=h;c.ox=(x0-.5)*T;c.oy=(y0-1)*T;                   // from its start tile's corner
  if(!cells.length)return c;
  const g=c.getContext("2d"), keep=objects;
  g.setTransform(S,0,0,S,0,0);g.translate(-X*T-c.ox,-Y*T-c.oy);
  const L=cells.map(q=>[X+q[0],Y+q[1],q[2]]).sort((p,q)=>p[1]-q[1]);
  objects=new Map(L.map(q=>[key(q[0],q[1]),{type:"decor",deco:q[2]}]));
  try{
    for(const ly of ["ground","mid","roof"])for(const [x,y,id] of L){
      if((CC_DECOR.layer(id)||"mid")!==ly)continue;
      const u=up(x,y); if(u)g.translate(0,-u);
      if(id==="tree"){const s=sprite("🌳",T*.88);g.drawImage(s,(x+.5)*T-s.lw/2,(y+.5)*T-s.lw/2,s.lw,s.lw);}
      else CC_DECOR.draw(g,id,x,y,0);
      if(u)g.translate(0,u);
    }
  }finally{objects=keep;}
  return c;
}
/* small, for a block, a row or a card: `px` is how many pixels its longer side
   has. Kept by what is in it. */
const planThumbs=new Map();
let planArt=false;                                 // the tree's own picture has come (sprites.js)
function planThumb(cells,px){
  if(!planArt)planArt=!window.CC_SPRITES||CC_SPRITES.ready(()=>{planArt=true;planThumbs.clear();planUnseen();});
  const at=px+"|"+cells.map(c=>c.join(",")).join(";"); let u=planThumbs.get(at); if(u)return u;
  /* all of it, but of a long row only as much as leaves its pieces to be seen */
  const c=planPaint(cells,40,40,1), b=planBox(cells), wide=b[2]-b[0]+1.3, high=b[3]-b[1]+1.7;
  const k=px/(Math.max(Math.min(wide,high),Math.max(wide,high)*.62)*TILE);
  const o=document.createElement("canvas");o.width=o.height=px;
  const g=o.getContext("2d");g.imageSmoothingQuality="high";
  /* its middle in the middle, the little that stands over its top row counted in */
  const mx=((b[0]+b[2]+1)/2)*TILE-c.ox, my=((b[1]+b[3]+1)/2)*TILE-c.oy-TILE*.15;
  const big=cells.length?planPaint(cells,40,40,Math.min(3,Math.max(.25,k))):c;
  g.drawImage(big,px/2-mx*k,px/2-my*k,c.lw*k,c.lh*k);
  u=o.toDataURL(); [c,big,o].forEach(planFree);
  if(planThumbs.size>160)planThumbs.clear();
  if(planArt)planThumbs.set(at,u);
  return u;
}
/* all of it, as wide as it is, no more than w by h pixels */
function planPicWide(cells,w,h){
  const b=planBox(cells), W1=(b[2]-b[0]+1.6)*TILE, H1=(b[3]-b[1]+2)*TILE, k=Math.min(w/W1,h/H1);
  const c=planPaint(cells,40,40,Math.min(3,k)), o=document.createElement("canvas"); o.width=Math.round(W1*k); o.height=Math.round(H1*k);
  const g=o.getContext("2d"); g.imageSmoothingQuality="high";
  g.drawImage(c,(c.ox-(b[0]-.3)*TILE)*k,(c.oy-(b[1]-.75)*TILE)*k,c.lw*k,c.lh*k);
  const u=o.toDataURL(); [c,o].forEach(planFree);
  return u;
}
/* …of one of the list: of what its program leaves */
const planPicOf=(L,px)=>planThumb(planCells(L).cells,px||96);

/* ---------------- what a site shows ---------------- */
let planSeenV=null;
function planUnseen(){ if(planSeenV)planFree(planSeenV.c); planSeenV=null; }
/* {S, cells: [[x,y,piece]] from the start, at: "x,y" → piece, box, c: the picture} */
function planView(){
  const S=planSite(); if(!S)return null;
  const of=siteBot?planNow(siteBot):S.dry&&S.dry.of===S.prog?S.dry:planOwnDry(S);
  let V=planSeenV;
  if(!V||V.of!==of||V.x!==S.x||V.y!==S.y||V.S!==S||V.seed!==seed){
    planUnseen();
    /* what an endless program lays is not looked at to its end */
    const cells=of.cells.filter(c=>inB(S.x+c[0],S.y+c[1])).slice(-900);
    V=planSeenV={S,of,x:S.x,y:S.y,seed,cells,at:new Set(cells.map(c=>c[0]+","+c[1])),box:planBox(cells.length?cells.concat([[0,0]]):[[-1,-1],[3,2]]),c:null,sig:""};
  }
  return V;
}
function planOwnDry(S){ const d=planDry(S.prog); d.of=S.prog; Object.defineProperty(S,"dry",{value:d,enumerable:false,configurable:true,writable:true}); return d; }
/* the tiles that are still to come, and the line round them: asked again when a
   piece was laid */
function planLeft(V){
  const sig=planStamp+"|"+(siteBot?planAt+"|"+planLaid.size:"");
  if(V.sig===sig&&V.fill)return V;
  V.sig=sig;
  const S=V.S, T=TILE, left=V.cells.filter(c=>{const l=siteBot&&planLaid.get(key(S.x+c[0],S.y+c[1]));return !(l&&l.ok);});
  const has=new Set(left.map(c=>c[0]+","+c[1])), F=new Path2D(), E=new Path2D(), B=new Path2D(); let bad=0;
  for(const [i,j] of left){
    const x=S.x+i, y=S.y+j, X=x*T, Y=y*T-liftOf(x,y);
    F.rect(X,Y,T,T);
    if(!has.has((i-1)+","+j)){E.moveTo(X,Y);E.lineTo(X,Y+T);}
    if(!has.has((i+1)+","+j)){E.moveTo(X+T,Y);E.lineTo(X+T,Y+T);}
    if(!has.has(i+","+(j-1))){E.moveTo(X,Y);E.lineTo(X+T,Y);}
    if(!has.has(i+","+(j+1))){E.moveTo(X,Y+T);E.lineTo(X+T,Y+T);}
    /* it lies on water, or on something that stands */
    if(!planRoom(x,y)){B.rect(X+3,Y+3,T-6,T-6);bad++;}
  }
  Object.assign(V,{fill:F,edge:E,shut:bad?B:null,left:left.length});
  return V;
}
function planRoom(x,y){
  const k=key(x,y), o=objects.get(k);
  return terrain[k]!==T_WATER&&(!o||!!PLAN_SOFT[o.type]||o.p==="plan");
}
const planOff=(V,x0,y0,x1,y1)=>V.x+V.box[2]<x0-1||V.x+V.box[0]>x1+1||V.y+V.box[3]<y0-1||V.y+V.box[1]>y1+2;
/* how much of a tree can be seen that stands where the idea is */
function planFade(k,o){
  const V=planSeenV; if(!V||!PLAN_SOFT[o.type]||V.S!==planSite())return 1;
  return V.at.has((k%W-V.x)+","+(((k/W)|0)-V.y))?.3:1;
}
/* render.js, over the ground and under everything that stands */
function planGroundDraw(t,x0,y0,x1,y1){
  const V=planOpen()&&planView(); if(!V||planInHand("own")||planOff(V,x0,y0,x1,y1))return;
  planLeft(V);
  if(!V.c&&V.cells.length){V.c=planPaint(V.cells,V.x,V.y,2,liftOf);if(!planArt)planThumb([[0,0,"tree"]],8);}
  ctx.save();
  if(V.left){
    ctx.fillStyle="rgba(255,255,255,.2)";ctx.fill(V.fill);
    /* small, it has to be told from the grass all the same */
    if(V.c){ctx.globalAlpha=clamp(.9-cam.scale*.5,.55,.75);ctx.drawImage(V.c,V.x*TILE+V.c.ox,V.y*TILE+V.c.oy,V.c.lw,V.c.lh);ctx.globalAlpha=1;}
    ctx.strokeStyle="rgba(255,255,255,.95)";ctx.lineWidth=2.4;ctx.lineCap="round";ctx.setLineDash([7,7]);ctx.stroke(V.edge);
    if(V.shut){ctx.strokeStyle="#ff5d73";ctx.lineWidth=3;ctx.stroke(V.shut);}
    ctx.setLineDash([]);
  }
  planStart(V);
  ctx.restore();
}
/* the tile the robot starts from, and which way it looks */
function planStart(V){
  const r=siteBot;
  if(r&&(planLaid.has(key(V.x,V.y))||(Math.abs(r.rx-V.x)+Math.abs(r.ry-V.y)<.4&&(r.running||V.cells.length))))return;
  const X=(V.x+.5)*TILE, Y=(V.y+.5)*TILE-liftOf(V.x,V.y);
  ctx.fillStyle="rgba(255,255,255,.92)";ctx.beginPath();ctx.arc(X,Y,TILE*.27,0,7);ctx.fill();
  ctx.fillStyle="#6a45d6";ctx.beginPath();ctx.moveTo(X-4.5,Y-7);ctx.lineTo(X+7.5,Y);ctx.lineTo(X-4.5,Y+7);ctx.closePath();ctx.fill();
}
/* a piece that was laid this moment comes down onto its tile */
const PLAN_FALL=150;
function planFall(o,t){
  const u=(t-o.t0)/PLAN_FALL; return u>=1||u<0||planCalm()?0:-(1-u)*(1-u)*15;
}
/* over what stands: what there was no room for (render.js) */
function planOverDraw(t){
  if(!planGot||!planGot.L||!siteBot||siteBot.running)return;
  const first=planGot.L, k=planCalm()?0:Math.sin(t/260);
  ctx.save();ctx.setLineDash([6,6]);ctx.lineCap="round";
  for(const l of planLaid.values()){
    if(l.ok)continue;
    const X=l.x*TILE, Y=l.y*TILE-liftOf(l.x,l.y), me=l===first;
    if(me){ctx.fillStyle="rgba(255,70,95,"+(.3+k*.08)+")";rr(ctx,X+1,Y+1,TILE-2,TILE-2,9);ctx.fill();}
    ctx.strokeStyle="#ff5d73";ctx.lineWidth=me?4.5:3;rr(ctx,X+2.5,Y+2.5,TILE-5,TILE-5,8);ctx.stroke();
  }
  ctx.restore();
}

/* ---------------- a tap on the map ---------------- */
/* on the idea, or on something that was built by a program: whose card it is
   ("own", or its number). null for none. */
function planWhich(tx,ty){
  if(!planOpen())return null;
  const V=planSeenV;
  if(V&&V.S===planSite()&&(V.at.has((tx-V.x)+","+(ty-V.y))||(tx===V.x&&ty===V.y)))return "own";
  const B=planBuiltAt(tx,ty);
  return B?planState().built.indexOf(B.b):null;
}
/* true when it was one of them (input.js) */
function planTap(tx,ty,sx,sy){
  const id=planWhich(tx,ty); if(id===null)return false;
  if(siteBot&&id==="own"&&$("editor").classList.contains("open"))return true;         // it is being worked on
  villageCardOpen("plan:"+id,sx,sy); return true;
}

/* ---------------- the camera ---------------- */
let planCam=null;                               // {z: how near the player had it, w: what was set last, off: they took it over}
let planStripAt=-1e9, planStripR=null;
const PLAN_LOW=780, PLAN_ROW=49, PLAN_LEAST=.3;
/* How the page is shared at a site. While its program is WRITTEN the program has
   five rows (three on a short page, whatever comes of the building), or all that
   a flat one leaves; a high one steps back for it, to half the size the world
   is seen at and no further. ▶ is watching: the sheet goes down as far as the
   building has a use for the room (`planGives`, world-editor.js wedWatch), and
   comes up again after. Both are asked when the site is opened and hold until it
   is left, since a sheet that grew with the program would move under the finger. */
let planGives=0;
function planRoomy(){
  const V=siteBot&&planView(), hud=$("stats"), ed=$("editor"), low=innerHeight<=PLAN_LOW; if(!V)return;
  document.body.classList.add("at-site"); ed.classList.add("site");
  const all=innerHeight-(hud?hud.getBoundingClientRect()[low?"top":"bottom"]:60), high=(V.box[3]-V.box[1]+2.6)*TILE;
  const left=z=>all-high*z-24, rest=ed.offsetHeight-$("programWrap").offsetHeight, rows=n=>rest+n*PLAN_ROW+14;
  const least=rows(3), write=clamp(Math.max(left(1),Math.min(left(.5),rows(5))),least,Math.max(least,innerHeight*.7));
  const watch=Math.min(write,Math.max(left(1),372,innerHeight*.42));
  planGives=write-watch<60?0:write-watch;
  ed.style.setProperty("--site-h",Math.round(write)+"px");
  ed.style.setProperty("--site-w",Math.round(write-planGives)+"px");
  planStripAt=-1e9;
}
addEventListener("resize",()=>{
  if(siteBot&&$("editor").classList.contains("open")&&!/^(INPUT|TEXTAREA)$/.test((document.activeElement||{}).tagName||""))planRoomy();
});
/* the strip of world that is left: under the bar at the top, over the sheet (or
   over the bar at the bottom) */
function planStrip(t){
  if(planStripR&&Math.abs(t-planStripAt)<100)return planStripR;
  planStripAt=t;
  const ed=$("editor"), C=ed.classList, open=C.contains("open")&&!C.contains("max")&&innerWidth<920, bar=$("bottombar");
  /* on a short page the coins step aside for it (css/plans.css) */
  const hud=$("stats"), top=(hud?hud.getBoundingClientRect()[open&&innerHeight<=PLAN_LOW?"top":"bottom"]:0)+(open&&innerHeight<=PLAN_LOW?0:10);
  const bot=(open?ed.offsetTop:bar?Math.min(bar.getBoundingClientRect().top||innerHeight,innerHeight):innerHeight)-10;
  return planStripR={top,bot:Math.max(bot,top+60)};
}
/* where the camera looks while the robot in view is at a site, in world px: the
   middle of the building. `up` is how far over the screen's middle it stands.
   null when there is none (render.js) */
function planEye(t){
  const r=siteBot; if(!r||selRobot!==r.of||mgState){planBack();return null;}
  const V=planView()||planLast; if(!V)return null;
  planLast=V;
  const b=V.box, s=planStrip(t), h=s.bot-s.top;
  const w=b[2]-b[0]+2.2, d=b[3]-b[1]+2.6, z=clamp(Math.min(VW/(w*TILE),h/(d*TILE)),PLAN_LEAST,1.25);
  if(!planCam)planCam={z:cam.scale,w:cam.scale};
  if(Math.abs(cam.scale-planCam.w)>.004)planCam.off=true;        // two fingers, or the wheel
  if(!planCam.off){cam.scale=Math.abs(cam.scale-z)<.002?z:lerp(cam.scale,z,.12);planCam.w=cam.scale;}
  return {x:(V.x+(b[0]+b[2]+1)/2)*TILE,y:(V.y+(b[1]+b[3]+1)/2)*TILE-liftOf(V.x,V.y)-TILE*.3,up:VH/2-(s.top+s.bot)/2};
}
/* The card of the idea, or of a building that stands, is open: all of it is in the
   world that is left over the card, no nearer than the player had it (vcAim,
   village.js). `r` is the card's box. */
function planAim(k,r){
  const B=k==="own"?null:planState().built[+k], L=B&&planLib(B.l);
  const V=L?{x:B.x,y:B.y,box:planBox(planCells(L).cells)}:B?null:planView(); if(!V)return;
  const s=planStrip(performance.now()), top=s.top, bot=Math.max(top+80,r.top-10), b=V.box;
  if(!planCam||planCam.off)planCam={z:cam.scale,w:cam.scale};
  const w=(b[2]-b[0]+1.8)*TILE, d=(b[3]-b[1]+2.6)*TILE, near=Math.max(PLAN_LEAST,planCam.z), fit=W1=>clamp(Math.min(W1/w,(bot-top)/d),PLAN_LEAST,near);
  /* the column of round buttons stands at the right: a wide one is moved out from under it */
  const col=$("tbBtns"), c=col&&innerWidth<920?col.getBoundingClientRect():null, side=c&&c.width&&c.bottom>top?Math.max(0,VW-c.left+4):0;
  const over=fit(VW)*w>VW-2*side, z=over?fit(VW-side):fit(VW);
  camAim={z,x:(V.x+(b[0]+b[2]+1)/2)*TILE+(over?side/2/z:0),y:(V.y+(b[1]+b[3]+1)/2)*TILE-liftOf(V.x,V.y)-TILE*.3-((top+bot)/2-VH/2)/z};
}
let planLast=null;                              // it was built this moment, and is still what is looked at
function planBack(){
  planLast=null;
  if(!planCam)return;
  if(planCam.off||pointers.size||Math.abs(cam.scale-planCam.z)<.003||Math.abs(cam.scale-planCam.w)>.004){planCam=null;return;}
  if(worldBehind())return;
  cam.scale=lerp(cam.scale,planCam.z,.1);planCam.w=cam.scale;
}

/* ---------------- the hand that moves it ----------------
   Where an idea starts, or where a building stands, is said by the same card and
   the same hand as for the buildings of the village (town.js, TP): `K` is what is
   different about it. */
const planInHand=id=>typeof TP!=="undefined"&&!!TP&&!!TP.K&&TP.K.id===id;
/* `then` once it is put down, `stop` when it was not */
function planPlace(id,then,stop){
  const B=typeof id==="number"?planState().built[id]:null, S=B||planSite(), L=B&&planLib(B.l); if(!S||(B&&!L))return false;
  planLeave();
  const V=B?planCells(L):planOwnDry(S), cells=V.cells.length?V.cells:[[0,0,"flower"]], b=planBox(cells);
  const own=B?new Set(cells.map(c=>key(B.x+c[0],B.y+c[1]))):null, C=Object.assign(townCtx(own||new Set()),{off:planOther(id)});
  const mid=(b[0]+b[2])/2, low=b[3], w=planBox([[0,0]].concat(cells));
  let pic=null;
  const K={id,b,stop,
    /* TP counts from the middle of the front row, a building from its start */
    at:(x,y)=>[x-Math.floor(mid),y-low],
    lim:[1+Math.floor(mid)-w[0],1+low-w[1],W-2+Math.floor(mid)-w[2],H-2+low-w[3]],
    why:(x,y)=>{const p=K.at(x,y);return id==="own"?planOwnWhy(p[0],p[1]):planWhy(cells,p[0],p[1],C,own);},
    hit:(wx,wy)=>wx>TP.px+(b[0]-Math.floor(mid)-.9)*TILE&&wx<TP.px+(b[2]-Math.floor(mid)+.9)*TILE&&wy<TP.py+TILE*.7&&wy>TP.py-(b[3]-b[1]+1.9)*TILE,
    done:(x,y)=>{const p=K.at(x,y);
      if(B)planCarry(B,p[0],p[1]);else{S.x=p[0];S.y=p[1];planStamp++;saveSoon();}
      burst(x,y,"sparkle");if(typeof sfx==="function")sfx("brick");
      if(then)then();},
    draw:(t,bad)=>{
      if(!pic)pic=planPaint(cells,40,40,2);
      const ox=TP.px-(Math.floor(mid)+.5)*TILE, oy=TP.py-(low+.9)*TILE, [x,y]=K.at(TP.x,TP.y);
      const F=new Path2D(); for(const [i,j] of cells)F.rect((x+i)*TILE,(y+j)*TILE,TILE,TILE);
      ctx.fillStyle=bad?"rgba(255,86,100,.45)":"rgba(70,240,120,.45)";ctx.fill(F);
      ctx.strokeStyle=bad?"#ffe3e6":"#eafff0";ctx.lineWidth=2.5;ctx.setLineDash(bad?[4,7]:[10,7]);ctx.stroke(F);ctx.setLineDash([]);
      ctx.globalAlpha=bad?.6:.85;ctx.drawImage(pic,ox+pic.ox,oy+pic.oy-TILE*.25*TP.up,pic.lw,pic.lh);ctx.globalAlpha=1;
    }};
  const x=S.x+Math.floor(mid), y=S.y+low;
  return townPlaceOpen({kind:"plan",id,m:{x,y,k:-1},x,y,K,C,hw:Math.ceil((b[2]-b[0]+1)/2),d:b[3]-b[1]+1},
    id==="own"?PLAN_UI.where:PLAN_UI.moving,TOWN_TXT.put);
}
/* an idea may begin anywhere on dry land that is not taken: what there is no room
   for is shown once there is a program */
function planOwnWhy(x,y){
  if(!inB(x,y)||x<1||y<1||x>W-2||y>H-2)return "edge";
  if(terrain[key(x,y)]===T_WATER)return "water";
  const o=objects.get(key(x,y));
  return o&&!PLAN_SOFT[o.type]?"taken":"";
}
