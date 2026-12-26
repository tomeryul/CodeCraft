"use strict";
/* ---------------- sprites ---------------- */
const spriteCache=new Map();
/* Hebrew on a canvas: told nothing, it puts the "!" of a sentence at the wrong end */
const sayDir=txt=>/[\u0590-\u05ff]/.test(txt)?"rtl":"ltr";
function sprite(ch,size){
  const s=Math.round(size), k=ch+"@"+s;
  let c=spriteCache.get(k);
  /* the world's drawings, then the pages' icons; the phone's emoji font is
     only for a character the game has no picture of at all */
  if(!c){const sc=(window.CC_SPRITES&&CC_SPRITES.canvas(ch,s))||(window.CC_ICONS&&CC_ICONS.canvas(ch,s));if(sc){spriteCache.set(k,sc);return sc;}}
  if(!c){
    const R=3;
    c=document.createElement("canvas");
    c.lw=Math.ceil(s*1.3);
    c.width=c.height=c.lw*R;
    const g=c.getContext("2d");
    g.textAlign="center";g.textBaseline="middle";
    g.font=(s*R)+'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    g.fillText(ch,c.width/2,c.height/2+s*R*.05);
    spriteCache.set(k,c);
  }
  return c;
}

/* ---------------- render ---------------- */
const GRASS=["#79c34e","#71ba47","#7fc957"],SANDC="#ecd9a0",ROCKC=["#a9a9b4","#b3b3be","#9f9faa"],WATERC=["#2f93d6","#2f93d6"];
const OBJ_EM={rock:"🪨",iron:"⛓️",crystal:"💎",home:"🏠",market:"🏪",chest:"📦",bridge:"🌉",flower:"🌼",gift:"🎁",site:"🏗️"};
let now=0, lastDtSec=0.016;
/* What stands on a tile, as a picture: its name in js/sprites.js, how wide
   it is drawn, and where its feet are (a fraction of the tile down). A
   grown tree is the one thing taller than its tile. Its crown reaches a
   third of the way over the tile behind it, which is what makes a stand of
   them a wood and not a grid of stickers — and no further, so what is
   behind a tree can still be seen and counted. */
const TREE_W=TILE*1.02, TREE_FOOT=.9;
/* Which tree: a picture, never a rule — every one is a 🌳 to a program and
   gives the same wood. Pines keep to the rock, palms to the beach, and the
   rest is one wood of round crowns with an apple tree or a blossom here and
   there. Worked out once per tile. */
const treeLook=new Map();
function treeKind(x,y){
  const k=key(x,y);let n=treeLook.get(k);
  if(n)return n;
  let rock=0,sand=0;
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
    const tx=x+i,ty=y+j;if(tx<0||ty<0||tx>=W||ty>=H)continue;
    const tr=terrain[key(tx,ty)];if(tr===T_ROCKY)rock++;else if(tr===T_SAND)sand++;
  }
  const h=tileHash(x*13+5,y*7+11);
  n=rock&&h<.62?"pine":sand&&h<.6?"palm":h>.94?"treeP":h>.86?"treeB":"treeA";
  treeLook.set(k,n);
  return n;
}
/* the long shade of whatever has a picture: [picture, width, height, feet] */
const CAST={tree:1,sprout:.7,rock:1,iron:1,crystal:.7,home:1,market:1,chest:.9,gift:.7,flower:.5,site:.9,vill:1,souv:.9};
/* how wide each is drawn and where its feet are, in tiles. A house is
   bigger than a robot; it stands on its own tile and rises over the one
   behind, like a tree. */
const STAND={tree:[.9,.87],rock:[1,.86],iron:[1.02,.86],crystal:[1.04,.86],home:[1.46,.95],market:[1.36,.95],chest:[1,.87],
  gift:[.86,.84],flower:[.84,.86],site:[1.24,.92],vill:[1.5,.95],boat:[1.34,.86],souv:[1.12,.93]};
const FEET=.9;                 // in every square picture the ground is this far down it
const standOf=type=>STAND[type]||[.88,.86];
const casts=new Map();
/* lay the shade of the picture `name` down from its feet at (fx,fy) */
function castShade(name,w,h,foot,fx,fy,a){
  if(!name||!window.CC_SPRITES||!CC_SPRITES.shade)return;
  const k=name+"@"+Math.round(w);let c=casts.get(k);
  if(!c)casts.set(k,c=CC_SPRITES.shade(name,w,h,foot));
  const was=ctx.globalAlpha;
  ctx.globalAlpha=was*.3*a;
  ctx.drawImage(c,fx-c.bx,fy-c.by,c.lw,c.lh);
  ctx.globalAlpha=was;
}
/* a picture standing on tile (x,y), `type` for its size; no shade when it
   is only being put back in front of something */
function standPic(ch,type,x,y,bare){
  const [wt,ft]=standOf(type), w=wt*TILE, fx=(x+.5)*TILE, fy=(y+ft)*TILE, sp=sprite(ch,w);
  if(!bare)castShade(CC_SPRITES.name(ch),w,w,FEET,fx,fy,CAST[type]||.6);
  ctx.drawImage(sp,fx-sp.lw/2,fy-w*(FEET-.5)-sp.lw/2,sp.lw,sp.lw);
}
/* the same by the picture's own name, for what has no emoji of its own: the
   harbour, the boat and the souvenirs (isles.js). A tall one is 4/3 as high. */
const named=new Map();
function standName(n,type,x,y,bare){
  const [wt,ft]=standOf(type), w=wt*TILE, k=n+"@"+type; let c=named.get(k);
  if(c===undefined)named.set(k,c=CC_SPRITES.tall(n,w));
  if(!c)return;
  const foot=c.lh>w*1.1?60/64:FEET, fx=(x+.5)*TILE, fy=(y+ft)*TILE;
  if(!bare)castShade(n,w,c.lh,foot,fx,fy,CAST[type]||.6);
  ctx.drawImage(c,fx-w/2,fy-c.lh*foot,w,c.lh);
}
const talls=new Map();
function tallPic(n){let c=talls.get(n);if(!c)talls.set(n,c=CC_SPRITES.tall(n,TREE_W));return c;}
/* a grown tree, with the wind in it: it sways from its foot */
function treePic(x,y,t,bare){
  const n=treeKind(x,y), c=tallPic(n);if(!c)return;
  const k=.92+.16*tileHash(x*5+2,y*9+4), fx=(x+.5)*TILE+(tileHash(x*3+8,y*5+1)-.5)*6, fy=(y+TREE_FOOT)*TILE;
  const w=c.lw*k, h=c.lh*k;
  if(!bare)castShade(n,TREE_W,TREE_W*4/3,60/64,fx,fy,CAST.tree);
  ctx.save();ctx.translate(fx,fy);
  ctx.rotate(Math.sin(t/900+(x*13+y*7)%6.28)*(n==="pine"?.016:n==="palm"?.045:.028));
  ctx.drawImage(c,-w/2,-h*60/64,w,h);
  ctx.restore();
}
/* lamps and chimneys: where in its picture a building is lit, as shares of
   its width from the middle and up from its feet; then how far the light
   reaches, in tiles, and how strong */
const LIT={home:[[-.21,.3,.5,.5],[.2,.3,.5,.5],[0,.16,.45,.25]],market:[[-.12,.32,.75,.6],[.24,.26,.4,.35]],
  /* the village's own buildings are lit in town-art.js */
  /* the harbour and the souvenirs (isles.js) */
  vharbour:[[-.08,.33,.7,.8]],g_wind:[[0,.42,.5,.7]],g_forest:[[.08,.5,.6,.8]],g_fog:[[0,.92,1.5,1],[0,.36,.4,.6]],
  g_build:[[0,.74,.45,.7],[-.3,.55,.45,.7],[.3,.55,.45,.7]],g_gem:[[0,.8,1.1,.6,"120,230,255"]],g_portal:[[0,.6,1,.7,"120,180,255"]]};
const SMOKES={home:[.2,.84]};
function lightUp(n,type,x,y){
  if(!window.CC_AIR)return;
  const L=liftOf(x,y), [wt,ft]=standOf(type), w=wt*TILE, fx=(x+.5)*TILE, fy=(y+ft)*TILE-L, S=CC_AIR.seen;
  for(const q of LIT[n]||[])S.lamps.push([fx+q[0]*w,fy-q[1]*w,q[2]*TILE,q[3],q[4]]);
  const m=SMOKES[n];if(m)S.smoke.push([fx+m[0]*w,fy-m[1]*w]);
}
/* The ground, kept in pieces. A chunk is 16x16 tiles drawn once into a
   canvas of its own (js/game/terrain.js draws it) and then only copied to
   the screen. Three things keep that from ever being felt:

   - a chunk about to come into view is drawn AHEAD, in idle time: the one
     the camera is within three tiles of. Walking across the map used to pay
     for a whole new chunk in the frame it appeared;
   - when several are needed at once (a pinch out, a jump to a far robot)
     at most two are drawn per frame, and the rest show as flat squares
     for the frame or two it takes — a soft pop instead of a freeze;
   - and they are not kept for ever. Each is 9MB, the map is twenty-five of
     them, and nothing used to let go: a long walk ended with all of it in
     memory. The ones not seen for longest are dropped. */
const CHUNK=16, chunks=new Map();
/* how much of a robot shows through the cliff in front of it */
let LIP_GHOST=.38;
let chunkClock=0, chunkWarming=false;
function tileHash(x,y){let h=(x*374761393+y*668265263)^(seed|0);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
/* How high the ground stands under a point of the map, in world px: the
   top of a terrace is drawn lifted (terrain.js), and whatever stands on it
   stands that much higher. Between two tiles of different heights the step
   is taken in the middle of the crossing, like a step up. */
function liftOf(x,y){return window.CC_LAND?CC_LAND.lift(Math.round(x),Math.round(y)):0;}
function liftAt(rx,ry){
  if(!window.CC_LAND)return 0;
  const L=CC_LAND.lift, x0=Math.floor(rx), y0=Math.floor(ry), fx=rx-x0, fy=ry-y0;
  const a=L(x0,y0);
  if(fx<.001&&fy<.001)return a;
  const st=f=>{f=(f-.25)/.5;return f<=0?0:f>=1?1:f*f*(3-2*f);};
  const ex=st(fx), ey=st(fy);
  const b=ex?L(x0+1,y0):a, c=ey?L(x0,y0+1):a, d=(ex&&ey)?L(x0+1,y0+1):c;
  return (a+(b-a)*ex)*(1-ey)+(c+(d-c)*ex)*ey;
}
function bakeChunk(cx,cy){
  const c=document.createElement("canvas");c.width=c.height=CHUNK*TILE*2;
  const g=c.getContext("2d");g.scale(2,2);
  CC_LAND.bake(g,cx,cy);
  c.seen=chunkClock;
  chunks.set(cx+"_"+cy,c);
  return c;
}
function getChunk(cx,cy){
  const c=chunks.get(cx+"_"+cy)||bakeChunk(cx,cy);
  c.seen=chunkClock;
  return c;
}
/* a new seed is a new landscape: nothing drawn for the old one is true */
function terrainReset(){chunks.clear();seaStrips.clear();treeLook.clear();CC_LAND.reset();}
/* The sea goes on past the map. The camera can look half a screen beyond
   its edge, and that used to be a flat blue of its own, darker than any
   water on the map, with the edge of the world a ruled line across it.
   Off the map is water (terrain.js), so the sea there is the map's own deep
   water (the canvas's fill, CC_LAND.SEA), its ripples, and — in the ONE
   ring of tiles touching the map — the shallows a coast at the edge throws
   out, baked like a chunk. That ring is all a coast can reach (the deep
   starts 30px off it), so it is kept as strips a tile wide, one per chunk
   of the edge and one per corner: small, kept until the seed changes. */
const seaStrips=new Map();
function seaStrip(X0,Y0,NX,NY){
  const k=X0+"_"+Y0;
  let c=seaStrips.get(k);
  if(!c){
    c=document.createElement("canvas");c.width=NX*TILE*2;c.height=NY*TILE*2;
    const g=c.getContext("2d");g.scale(2,2);
    CC_LAND.bakeBox(g,X0,Y0,NX,NY);
    seaStrips.set(k,c);
  }
  ctx.drawImage(c,X0*TILE,Y0*TILE,NX*TILE,NY*TILE);
}
/* the strips of that ring the view [x0..x1]×[y0..y1] (tiles, not clamped
   to the map) takes in */
function drawSeaRing(x0,y0,x1,y1){
  if(x0>=0&&y0>=0&&x1<W&&y1<H)return;
  for(const y of [-1,H]){
    if(y<y0||y>y1)continue;
    if(x0<=-1)seaStrip(-1,y,1,1);
    if(x1>=W)seaStrip(W,y,1,1);
    for(let cx=Math.floor(Math.max(0,x0)/CHUNK);cx<=Math.floor(Math.min(W-1,x1)/CHUNK);cx++)
      seaStrip(cx*CHUNK,y,Math.min(CHUNK,W-cx*CHUNK),1);
  }
  for(const x of [-1,W]){
    if(x<x0||x>x1)continue;
    for(let cy=Math.floor(Math.max(0,y0)/CHUNK);cy<=Math.floor(Math.min(H-1,y1)/CHUNK);cy++)
      seaStrip(x,cy*CHUNK,1,Math.min(CHUNK,H-cy*CHUNK));
  }
}
/* a chunk that is not ready yet, for one frame: its tiles as plain squares */
function roughChunk(cx,cy,x0,y0,x1,y1){
  const ax=Math.max(x0,cx*CHUNK), bx=Math.min(x1,cx*CHUNK+CHUNK-1);
  const ay=Math.max(y0,cy*CHUNK), by=Math.min(y1,cy*CHUNK+CHUNK-1);
  for(let y=ay;y<=by;y++)for(let x=ax;x<=bx;x++){
    const tr=terrain[key(x,y)];
    ctx.fillStyle=tr===T_WATER?WATERC[0]:tr===T_SAND?SANDC:tr===T_GRASS?(window.CC_LAND?CC_LAND.green(x,y):GRASS[(x*31+y*17)%3]):ROCKC[(x*31+y*17)%3];
    ctx.fillRect(x*TILE,y*TILE,TILE+1,TILE+1);
  }
}
function drawGround(x0,y0,x1,y1){
  chunkClock++;
  const cx0=Math.floor(x0/CHUNK),cx1=Math.floor(x1/CHUNK),cy0=Math.floor(y0/CHUNK),cy1=Math.floor(y1/CHUNK);
  /* the very first picture is drawn whole; after that, two new chunks a frame */
  let fresh=chunks.size?2:99;
  for(let cy=cy0;cy<=cy1;cy++)for(let cx=cx0;cx<=cx1;cx++){
    let c=chunks.get(cx+"_"+cy);
    if(!c){
      if(fresh<=0){roughChunk(cx,cy,x0,y0,x1,y1);continue;}
      fresh--;c=bakeChunk(cx,cy);
    }
    c.seen=chunkClock;
    ctx.drawImage(c,cx*CHUNK*TILE,cy*CHUNK*TILE,CHUNK*TILE,CHUNK*TILE);
  }
  /* What is near stays: every kept chunk within three tiles of the view is
     as good as seen, so it is never the one let go. */
  const M=3;
  const wx0=Math.floor(Math.max(0,x0-M)/CHUNK), wx1=Math.floor(Math.min(W-1,x1+M)/CHUNK);
  const wy0=Math.floor(Math.max(0,y0-M)/CHUNK), wy1=Math.floor(Math.min(H-1,y1+M)/CHUNK);
  let next=null;
  for(let cy=wy0;cy<=wy1;cy++)for(let cx=wx0;cx<=wx1;cx++){
    const c=chunks.get(cx+"_"+cy);
    if(c)c.seen=chunkClock;else if(!next)next=[cx,cy];
  }
  /* let go of the ground furthest behind */
  const cap=Math.max(8,(wx1-wx0+1)*(wy1-wy0+1)+2);
  while(chunks.size>cap){
    let old=null,ok=null;
    for(const [k,c] of chunks)if(c.seen<chunkClock&&(!old||c.seen<old.seen)){old=c;ok=k;}
    if(!old)break;
    old.width=old.height=0;          // hand the memory back now, not at the next collection
    chunks.delete(ok);
  }
  /* and get the next one ready, in idle time: the first that is missing */
  if(next&&!chunkWarming){
    chunkWarming=true;
    const go=()=>{chunkWarming=false;if(!chunks.has(next[0]+"_"+next[1]))bakeChunk(next[0],next[1]);};
    if(window.requestIdleCallback)requestIdleCallback(go,{timeout:400});else setTimeout(go,60);
  }
}
/* drifting clouds (air.js draws them) */
const clouds=Array.from({length:7},(_,i)=>({
  x:(i*1319)%(W*TILE),y:((i*761)%(H*TILE)),s:.8+(i%3)*.35,v:6+(i%4)*3}));
/* The seven tiles by seven round the house: a line of pale stones on the
   grid's own lines, and a post with a pennant at each corner. It used to
   be a dashed yellow frame that marched, over the sand and the rocks. */
function homeFence(x0,y0,x1,y1){
  const ax=homePos.x-3, ay=homePos.y-3;
  if(ax>x1+1||ay>y1+1||ax+7<x0||ay+7<y0)return;
  const L=liftOf(homePos.x,homePos.y);
  ctx.save();ctx.translate(ax*TILE,ay*TILE-L);
  ctx.lineCap="round";
  ctx.setLineDash([.1,TILE/3]);
  ctx.strokeStyle="rgba(40,84,24,.2)";ctx.lineWidth=4;ctx.strokeRect(.7,1.2,7*TILE,7*TILE);
  ctx.strokeStyle="rgba(255,247,214,.62)";ctx.lineWidth=3.2;ctx.strokeRect(0,0,7*TILE,7*TILE);
  ctx.setLineDash([]);
  for(const [px,py] of [[0,0],[7,0],[0,7],[7,7]]){
    const x=px*TILE,y=py*TILE;
    ctx.fillStyle="rgba(24,48,12,.24)";ctx.beginPath();ctx.ellipse(x+5,y+3,8,2.6,.3,0,7);ctx.fill();
    ctx.strokeStyle="#8a5a30";ctx.lineWidth=3.4;ctx.beginPath();ctx.moveTo(x,y+2);ctx.lineTo(x,y-19);ctx.stroke();
    ctx.strokeStyle="#c58a52";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x-.9,y+1);ctx.lineTo(x-.9,y-19);ctx.stroke();
    ctx.fillStyle="#f5a623";ctx.beginPath();ctx.moveTo(x+1.2,y-19.5);ctx.lineTo(x+14,y-14.6);ctx.lineTo(x+1.2,y-9.6);ctx.closePath();ctx.fill();
    ctx.fillStyle="#ffc94f";ctx.beginPath();ctx.moveTo(x+1.2,y-19.5);ctx.lineTo(x+14,y-14.6);ctx.lineTo(x+1.2,y-14.6);ctx.closePath();ctx.fill();
  }
  ctx.restore();
}
/* How far above the middle of the screen a followed robot stands: with the
   editor's half sheet up, in the middle of what is left of the world between
   the bar at the top and the sheet, its name tag counted in. It was a flat
   quarter of the screen, which is that place on a phone 844 tall; on the same
   phone in its browser, where the page is 664, it is behind the sheet, and a
   child told "now watch your robot" saw its name and nothing of it (v286).
   Read ten times a second, not on every frame, the way worldHidden is. */
let eyeUp=0, eyeAt=-1e9;
function camEye(t){
  const ed=$("editor"), C=ed.classList;
  if(!C.contains("open")||C.contains("max")||innerWidth>=920)return 0;
  if(Math.abs(t-eyeAt)>100){
    eyeAt=t;
    const hud=$("stats"), top=hud?hud.getBoundingClientRect().bottom:0, bot=ed.offsetTop;
    const tag=48*cam.scale, feet=16*cam.scale;    // from the tile's centre up to its name, down to its feet
    /* a sheet that leaves no world at all: anywhere behind it will do */
    eyeUp=bot-top<48?VH*.24:VH/2-Math.min((top+bot+tag-feet)/2,bot-feet-8);
  }
  return eyeUp;
}
function draw(t){
  const w=VW,h=VH;
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.fillStyle=CC_LAND.SEA;ctx.fillRect(0,0,w,h);
  if(follow){
    /* the WORLD's robot, never R(): inside a level R() is the level's robot,
       made at (0,0), so the camera drifted to the corner of the map behind
       every level and flew the whole map back on the way out */
    const r=robots[selRobot]||R();
    // the robot stays in sight above the editor's sheet (not at full size: the world is meant to be hidden then)
    const J=planEye(t)||jobEye(r,t), ty=(J?J.y:(r.ry+.5)*TILE-liftAt(r.rx,r.ry))+(J&&J.up!=null?J.up:camEye(t))/cam.scale;
    cam.x=lerp(cam.x,J?J.x:(r.rx+.5)*TILE,.12);cam.y=lerp(cam.y,ty,.12);
  }else if(camAim){
    cam.x=lerp(cam.x,camAim.x,.12);cam.y=lerp(cam.y,camAim.y,.12);
    if(camAim.z&&planCam){cam.scale=lerp(cam.scale,camAim.z,.12);planCam.w=cam.scale;}      // a whole building in view (planAim)
  }
  else if(!siteBot)planBack();
  cam.x=clamp(cam.x,0,W*TILE);
  /* a robot on the south shore is seen above the sheet too: the sea goes on
     past the map, so the camera may stand over it while it follows */
  if(!follow)cam.y=clamp(cam.y,0,H*TILE+camEye(t)/cam.scale);
  ctx.translate(w/2,h/2);ctx.scale(cam.scale,cam.scale);ctx.translate(-cam.x,-cam.y);
  const x0=clamp(Math.floor((cam.x-w/2/cam.scale)/TILE)-1,0,W-1);
  const x1=clamp(Math.ceil((cam.x+w/2/cam.scale)/TILE)+1,0,W-1);
  const y0=clamp(Math.floor((cam.y-h/2/cam.scale)/TILE)-1,0,H-1);
  const y1=clamp(Math.ceil((cam.y+h/2/cam.scale)/TILE)+1,0,H-1);
  /* the same, not clamped: what of the sea past the map is in view */
  const sx0=Math.floor((cam.x-w/2/cam.scale)/TILE)-1, sx1=Math.ceil((cam.x+w/2/cam.scale)/TILE)+1;
  const sy0=Math.floor((cam.y-h/2/cam.scale)/TILE)-1, sy1=Math.ceil((cam.y+h/2/cam.scale)/TILE)+1;
  // terrain via cached chunks
  const cx0=Math.floor(x0/CHUNK),cx1=Math.floor(x1/CHUNK),cy0=Math.floor(y0/CHUNK),cy1=Math.floor(y1/CHUNK);
  drawGround(x0,y0,x1,y1);
  drawSeaRing(sx0,sy0,sx1,sy1);
  // what is in view, in world px: [left, top, right, bottom]
  const view=[cam.x-w/2/cam.scale,cam.y-h/2/cam.scale,cam.x+w/2/cam.scale,cam.y+h/2/cam.scale];
  const air=window.CC_AIR&&CC_AIR.on?CC_AIR:null, hr=air?air.hour(simTime):{night:0,gold:0};
  if(air)air.clear();
  // the light on open water, and on the sea past the map
  if(air)air.water(ctx,sx0,sy0,sx1,sy1,t);
  /* foam: two rings off every coast, following its curve (it was a straight
     white bar along the north and west side of each water tile) */
  CC_LAND.foam(ctx,cx0,cy0,cx1,cy1,t);
  /* the line round the house is there until the village is: then the paths to
     its doors say where home is (town.js) */
  if(villageIsOpen()&&villageCount())townPathDraw();
  else homeFence(x0,y0,x1,y1);
  jobGroundDraw(t,x0,y0,x1,y1);            // the ground of the town's places of work (jobs-map.js)
  planGroundDraw(t,x0,y0,x1,y1);           // an idea that waits to be built (plans-map.js)
  /* What stands on the map, row by row from the back. A row's paths and
     floors, then what stands on it, then the lip of any terrace in the row
     in front that stands higher: its lifted top covers the bottom of this
     row, so whatever stands at the foot of a cliff is behind it, not
     painted over it (frontLip). */
  const es=TILE*.88;
  const tNow=performance.now();
  /* a building of the village is drawn whole from one tile, and reaches three
     rows up from it and nearly two tiles to each side (town.js): the ones whose
     own tile is just out of view are drawn all the same */
  const town=townMains().filter(m=>m.x>=x0-2&&m.x<=x1+2&&m.y>=y0&&m.y<=y1+3&&!(m.x>=x0&&m.x<=x1&&m.y<=y1));
  for(let y=y0;y<=y1;y++){
    for(let x=x0;x<=x1;x++)groundDecor(x,y);
    for(let x=x0;x<=x1;x++)standing(x,y);
    for(const m of town)if(m.y===y)standing(m.x,y);
    deepLampDraw(y,x0,x1);                 // the crystal street lamps (deep.js)
    frontLip(y,x0,x1);
  }
  for(const m of town)if(m.y>y1)standing(m.x,m.y);
  // player-built ground layer (paths / wooden floors) — under what stands
  function groundDecor(x,y){
    const o=objects.get(key(x,y));
    if(o&&o.type==="decor"&&window.CC_DECOR&&CC_DECOR.layer(o.deco)==="ground"){
      const L=liftOf(x,y)-(o.t0?planFall(o,tNow):0);if(L)ctx.translate(0,-L);
      CC_DECOR.put(ctx,o.deco,x,y,t,DPR*cam.scale);
      if(L)ctx.translate(0,L);
    }
  }
  function standing(x,y){
    const k2=key(x,y);
    let o=objects.get(k2), fade=1;
    /* taken this moment, still there until the tool reaches it, then
       fading; put down this moment, not there until the hands let go
       (robot.js, atContact) */
    if(!o&&nodeGhosts.size){
      const g=nodeGhosts.get(k2);
      if(g){o=g.o;fade=tNow<g.until?1:1-(tNow-g.until)/GHOST_FADE;}
    }
    if(!o||fade<=0)return;
    if(nodeHidden.size&&nodeHidden.has(k2)&&tNow<nodeHidden.get(k2))return;
    /* what lies on the grass fades out over its last seconds (loop.js) */
    if(o.type==="item"&&o.until!==undefined)fade=Math.min(fade,Math.max(0,Math.min(1,(o.until-now)/ITEM_FADE_MS)));
    if(PLAN_SOFT[o.type])fade*=planFade(k2,o);                // a tree where an idea will stand (plans-map.js)
    if(fade<1)ctx.globalAlpha=fade;
    const L=liftOf(x,y)-(o.t0?planFall(o,tNow):0);if(L)ctx.translate(0,-L);
    drawObj(o,x,y);
    if(L)ctx.translate(0,L);
    if(fade<1)ctx.globalAlpha=1;
  }
  /* The lip of the row in front: where a tile of row y+1 stands higher than
     the ground behind it (row y, or a robot's own ground, `base`), its top
     reaches up over the bottom of row y. That band is painted again from
     the kept ground, and with `again` what stands on those tiles too, so
     it stays in front. Repainting the kept ground can only ever put back
     the ground's own pixels, so the band needs no exact shape. */
  function frontLip(y,xa,xb,base,again){
    const fy=y+1;if(fy>=H||!window.CC_LAND)return null;
    let clip=null;const tiles=[];let ya=1e9,yb=-1e9;
    for(let x=Math.max(0,xa);x<=Math.min(W-1,xb);x++){
      const Lf=CC_LAND.lift(x,fy), Lb=base==null?CC_LAND.lift(x,y):base;
      if(Lf<=Lb+.5)continue;
      if(!clip)clip=new Path2D();
      /* the shade of what stands on the low ground lies on toward the
         south-east, past the band: it does not climb the terrace in front.
         Only the band put back left its far end lying loose on the hilltop. */
      const cast=!again&&(objects.has(key(x,y))||(x>0&&objects.has(key(x-1,y))))?20:0;
      clip.rect(x*TILE,fy*TILE-Lf,TILE,Lf-Lb+cast);
      ya=Math.min(ya,fy*TILE-Lf);yb=Math.max(yb,fy*TILE-Lb+cast);
      tiles.push(x);
    }
    if(!clip)return null;
    ctx.save();ctx.clip(clip);
    /* only the band's own box of each kept chunk is copied, not the chunk */
    const S=CHUNK*TILE, xa2=tiles[0]*TILE, xb2=(tiles[tiles.length-1]+1)*TILE;
    for(let cy=Math.floor(ya/S);cy<=Math.floor((yb-.01)/S);cy++)for(let cx=Math.floor(xa2/S);cx<=Math.floor((xb2-.01)/S);cx++){
      const c=chunks.get(cx+"_"+cy);if(!c)continue;
      const x0=Math.max(xa2,cx*S), x1=Math.min(xb2,cx*S+S), y0=Math.max(ya,cy*S), y1=Math.min(yb,cy*S+S);
      if(x1<=x0||y1<=y0)continue;
      const k=c.width/S;
      ctx.drawImage(c,(x0-cx*S)*k,(y0-cy*S)*k,(x1-x0)*k,(y1-y0)*k,x0,y0,x1-x0,y1-y0);
    }
    if(tiles.some(x=>jobAt(x,fy)))jobGroundDraw(t,xa,fy,xb,fy);        // a place of work on that ground (jobs-map.js)
    if(again)for(const x of tiles){groundDecor(x,fy);standing(x,fy);}
    ctx.restore();
    return clip;
  }
  function drawObj(o,x,y,bare){
    // the Robot Village: its build site and its buildings (village.js)
    if(o.type==="site"||o.type==="vill"){if(typeof villageDraw==="function")villageDraw(o,x,y,t,es,bare);return;}
    if(o.type==="boat"){if(typeof isleDraw==="function")isleDraw(o,x,y,t,bare);return;}
    if(o.type==="job"){jobDraw(o,x,y,t,bare);return;}
    if(o.type==="tree"&&o.stage>=2){treePic(x,y,t,bare);return;}
    let ch=null,sz=es;
    if(o.type==="tree")ch=o.stage===0?"🌱":"🌿";
    else if(o.type==="item"){ch=RES[o.item].em;sz=es*.6;}
    else if(o.type==="proj"){ch=o.em;sz=es*1.2;}
    else if(o.type==="decor"){ // player-placed build-mode piece
      if(DECOR_BY[o.deco]&&DECOR_BY[o.deco].gift){isleGiftDraw(o,x,y,t,bare);return;}   // a souvenir (isles.js)
      if(window.CC_DECOR){
        const ly=CC_DECOR.layer(o.deco);
        if(ly==="ground"||ly==="roof")return;       // handled in their own passes
        if(ly==="mid"&&CC_DECOR.put(ctx,o.deco,x,y,t,DPR*cam.scale))return; // autotiled / procedural
      }
      ch=o.em;
    }
    else ch=OBJ_EM[o.type];
    if(ch){
      if(o.type==="item"||o.type==="proj"||o.type==="decor"){
        const sp=sprite(ch,sz), up=o.type==="item"?Math.sin(t/420+x*2+y)*1.4:0;
        if(!bare)castShade(CC_SPRITES.name(ch),sz,sz,FEET,(x+.5)*TILE,(y+.5)*TILE+sz*(FEET-.5),.7);
        ctx.drawImage(sp,(x+.5)*TILE-sp.lw/2,(y+.5)*TILE-sp.lw/2+up,sp.lw,sp.lw);
      }else if(o.type==="flower"||o.type==="tree"){
        // wind sway, pivoting at the foot
        const fx=(x+.5)*TILE, fy=(y+standOf(o.type)[1])*TILE;
        ctx.save();ctx.translate(fx,fy);ctx.rotate(Math.sin(t/900+(x*13+y*7)%6.28)*.05);ctx.translate(-fx,-fy);
        standPic(ch,o.type,x,y,bare);
        ctx.restore();
        if(air&&o.type==="flower")air.seen.flowers.push([x,y,liftOf(x,y)]);
      }else if(o.type==="gift"){
        const bob2=Math.sin(t/400+x)*2.5;
        ctx.save();ctx.translate(0,bob2);standPic(ch,"gift",x,y,bare);ctx.restore();
        ctx.globalAlpha=.35+.25*Math.sin(t/300+y);
        const gl=sprite("✨",TILE*.4);
        ctx.drawImage(gl,(x+.85)*TILE-gl.lw/2,(y+.1)*TILE,gl.lw,gl.lw);
        ctx.globalAlpha=1;
      }else{
        standPic(ch,o.type,x,y,bare);
        if(air&&!bare){
          if(o.type==="home"||o.type==="market")lightUp(o.type,o.type,x,y);
          else if(o.type==="crystal")air.seen.lamps.push([(x+.5)*TILE,(y+.5)*TILE-liftOf(x,y),TILE*.75,.55,"150,190,255"]);
        }
      }
      if(o.type==="crystal"&&Math.random()<.02)burst(x,y,"sparkle");
      if(o.type==="item"&&o.n>1){
        ctx.fillStyle="#fff";ctx.font="bold 11px sans-serif";ctx.textAlign="center";
        ctx.fillText("x"+o.n,(x+.5)*TILE+10,(y+.5)*TILE+12);
      }
    }
  }
  /* A tree or a house on the row in front rises over the robot behind it:
     put back over its feet, without its shade. */
  function tallFront(r){
    const fy=Math.round(r.ry)+1;if(fy>=H)return;
    for(let x=Math.floor(r.rx);x<=Math.ceil(r.rx);x++){
      const o=x>=0&&x<W?objects.get(key(x,fy)):null;
      if(!o||!(o.type==="home"||o.type==="market"||(o.type==="tree"&&o.stage>=2)||
         (o.type==="decor"&&DECOR_BY[o.deco]&&DECOR_BY[o.deco].gift)||(o.type==="site"&&typeof isleHarbour==="function"&&isleHarbour())||(o.type==="job"&&o.p==="house")))continue;
      const L=liftOf(x,fy);if(L)ctx.translate(0,-L);
      drawObj(o,x,fy,true);
      if(L)ctx.translate(0,L);
    }
  }
  /* The same for a building of the village, which is three tiles tall: what
     stands in the two rows behind it is behind it. Only the piece of it over
     whoever stands there is put back, a box round (cx, feet), so nothing in
     front of the building is painted over. True when there was one. */
  function townFront(rx,ry,cx,feet,tall){
    let hid=false;
    for(const m of townMains()){
      const back=m.y-1-Math.round(ry);                 // rows from its back row
      if(back<1||back>2||Math.abs(m.x-rx)>2.3)continue;
      const L=liftOf(m.x,m.y);
      ctx.save();ctx.beginPath();ctx.rect(cx-TILE*.8,feet-tall,TILE*1.6,tall+TILE*.25);ctx.clip();
      ctx.translate(0,-L);drawObj(m.o,m.x,m.y,true);ctx.restore();
      hid=true;
    }
    return hid;
  }
  // roof layer — drawn above walls so buildings read as solid structures
  if(window.CC_DECOR)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const o=objects.get(key(x,y));
    if(o&&o.type==="decor"&&CC_DECOR.layer(o.deco)==="roof"){
      const L=liftOf(x,y)-(o.t0?planFall(o,tNow):0);if(L)ctx.translate(0,-L);
      CC_DECOR.put(ctx,o.deco,x,y,t,DPR*cam.scale);
      if(L)ctx.translate(0,L);
    }
  }
  drawTeamLayer(t,x0,y0,x1,y1);
  jobSigns(t,x0,y0,x1,y1);
  /* the people of the town, on its streets (jobs-map.js) */
  const folkFront=(rx,ry,L,cx,feet,tall)=>{
    frontLip(Math.round(ry),Math.floor(rx+.1),Math.floor(rx+.9),L,true);
    tallFront({rx,ry});
    townFront(rx,ry,cx,feet,tall);
  };
  folkDraw(t,x0,y0,x1,y1,folkFront);
  deepFolkDraw(t,x0,y0,x1,y1,folkFront);   // and who came up from the Deep to live there (deep.js)
  planOverDraw(t);                         // what has no room of the building that is tried out (plans-map.js)
  /* where the 🚶 Walk To being edited goes (world-editor.js) */
  if(typeof wedAimDraw==="function")wedAimDraw(t);
  townAimDraw(t);                          // a building being given its place (town.js)
  // animals
  for(const a of animals){
    a.rx=lerp(a.rx,a.x,.08);a.ry=lerp(a.ry,a.y,.08);
    const sp=sprite(a.em,TILE*.62);
    const La=liftAt(a.rx,a.ry);
    ctx.drawImage(sp,(a.rx+.5)*TILE-sp.lw/2,(a.ry+.5)*TILE-La-sp.lw/2-Math.abs(Math.sin(t/300+a.x))*3,sp.lw,sp.lw);
    frontLip(Math.round(a.ry),Math.floor(a.rx+.1),Math.floor(a.rx+.9),La,true);
    townFront(a.rx,a.ry,(a.rx+.5)*TILE,(a.ry+.9)*TILE-La,TILE*.9);
  }
  // robots
  /* nearer the camera (further down the map) is drawn later, so in front;
     the index stays the robot's own (selection, the stagger of their idles) */
  planCrew().map((r,i)=>[r,i]).sort((a,b)=>a[0].ry-b[0].ry).forEach(([r,i])=>{
    /* a step is walked at an even pace that fills the tick, so a run of
       steps is one unbroken walk rather than a dart and a wait */
    const stepMs=robotStepMs(r), v=lastDtSec*1000/(stepMs*.96);
    r.rx=glide(r.rx,r.x,v);r.ry=glide(r.ry,r.y,v);
    const cx=(r.rx+.5)*TILE, cy=(r.ry+.5)*TILE-liftAt(r.rx,r.ry), s2=TILE*.72;
    /* the robot stands where the trees and rocks stand on their tiles, its
       feet at gy (CC_RIG.FOOT): rs is one rig unit in world px, hy is just
       above the antenna (or the hat) */
    const rs=TILE*CC_RIG.UNIT, gy=cy+TILE*CC_RIG.FOOT, hy0=gy-CC_RIG.tallOf(r.kind,r.hat)*rs;
    if(air&&hr.night>.02)air.seen.lamps.push([cx,hy0+TILE*.1,TILE*.42,.7,"120,255,214"],[cx,cy+TILE*.05,TILE*.6,.3,"190,220,255"]);
    if(i===selRobot){
      ctx.save();
      const k=Math.sin(t/250);
      ctx.beginPath();ctx.ellipse(cx,gy,TILE*.4+k*1.5,TILE*.16+k*.6,0,0,7);
      ctx.strokeStyle="rgba(255,214,107,.9)";ctx.lineWidth=3;
      ctx.setLineDash([10,7]);ctx.lineDashOffset=-t/30;ctx.stroke();ctx.setLineDash([]);
      ctx.restore();
    }
    const moving=Math.abs(r.rx-r.x)+Math.abs(r.ry-r.y)>.001;
    // per-action tell (r.anim set by the interpreter)
    let A=r.anim, ap=1, atype=null;
    /* a robot that is walking is walking: a clip of standing work that
       is still playing when it sets off ends there, or it would slide
       across the grass mid-swing or asleep. Only a moment that is kept
       (a cheer) rides on top of the walk */
    if(A&&!A.keep&&STAND_CLIPS[A.type]&&Math.abs(r.rx-r.x)+Math.abs(r.ry-r.y)>.05){r.anim=A=null;}
    if(A){
      /* a tool swing stretches to fill the gap until the next sim step, so
         a faster robot swings faster; a turn is quick, a rest is long */
      const dur=animMs(A.type,stepMs,r,A);
      /* an action is stamped with performance.now() during the frame, and the
         frame is drawn with the time it STARTED, a moment earlier — so the
         first frame of a clip reads a little below zero. That is the clip
         starting, not a stale one; clearing it there is what used to make
         every action vanish before it was ever drawn. */
      ap=Math.max(0,(t-A.t0)/dur);
      if(ap>=1){r.anim=null;ap=1;}else atype=A.type;
    }
    const B=CC_RIG.botFor(r);
    B.color=safeColor(r.color);B.face(r.dir);
    const P=robotPose(r,B,atype,ap,moving,t,i);
    B.update(lastDtSec*1000,P);
    const look={t,glow:false,kind:r.kind,wear:{hat:r.hat,outfit:r.outfit,shoes:r.shoes}};
    B.draw(ctx,P,cx+B.st.nx,gy+B.st.ny,rs,look);
    /* at the foot of a cliff, the cliff's top is in front of it — and the
       robot still shows through it, faintly, so it is never lost */
    const lip=frontLip(Math.round(r.ry),Math.floor(r.rx+.05),Math.floor(r.rx+.95),liftAt(r.rx,r.ry),true);
    if(lip&&LIP_GHOST){
      ctx.save();ctx.clip(lip);ctx.globalAlpha=LIP_GHOST;
      look.noShadow=true;B.draw(ctx,P,cx+B.st.nx,gy+B.st.ny,rs,look);
      ctx.restore();
    }
    tallFront(r);
    /* and behind a building it shows through it, as faintly as through a cliff */
    if(townFront(r.rx,r.ry,cx,gy,gy-hy0+6)){
      ctx.save();ctx.globalAlpha=LIP_GHOST;look.noShadow=true;
      B.draw(ctx,P,cx+B.st.nx,gy+B.st.ny,rs,look);ctx.restore();
    }
    /* what floats over the head — the name, a speech bubble, the 💢 — rides
       up with a jump, or the jump hides behind its own name tag */
    const hy=hy0-Math.max(0,P.lift||0)*rs;
    robotFx(r,B,atype,ap,cx,gy,t);
    // sleepy Zzz while resting, or dozing off with nothing to do
    if(atype==="rest"||B.st.key==="doze"){
      ctx.font='bold 11px "Fredoka",sans-serif';ctx.textAlign="center";ctx.fillStyle="#e6ecff";
      const zp=(t/450)%1, zp2=(zp+.5)%1;
      ctx.globalAlpha=.8*(1-zp);ctx.fillText("z",cx+s2*.42,hy+10-zp*11);
      ctx.globalAlpha=.6*(1-zp2);ctx.fillText("z",cx+s2*.56,hy+4-zp2*11);
      ctx.globalAlpha=1;
    }
    // name
    ctx.fillStyle="rgba(20,14,45,.75)";
    const nm=r.name;ctx.font='bold 11px "Fredoka",sans-serif';ctx.textAlign="center";
    const tw=ctx.measureText(nm).width;
    rr(ctx,cx-tw/2-5,hy-14,tw+10,15,7);ctx.fill();
    ctx.fillStyle="#fff";ctx.fillText(nm,cx,hy-2.5);
    // speech bubble
    if(r.say){
      if(now>r.say.until)r.say=null;
      else{
        ctx.font='bold 12px "Fredoka",sans-serif';
        const sw2=ctx.measureText(r.say.txt).width;
        const bx=cx-sw2/2-8, by=hy-38;
        ctx.fillStyle="#fff";
        rr(ctx,bx,by,sw2+16,20,9);ctx.fill();
        ctx.beginPath();ctx.moveTo(cx-4,by+19);ctx.lineTo(cx+5,by+19);ctx.lineTo(cx,by+26);ctx.closePath();ctx.fill();
        ctx.fillStyle="#241b45";ctx.direction=sayDir(r.say.txt);ctx.fillText(r.say.txt,cx,by+14);ctx.direction="ltr";
      }
    }
    /* 💢 says "stuck" after the fact; while a bump, a teeter or a bag that
       will not shut is still playing, the robot is already saying it */
    if(r.blocked&&!(atype&&MOMENT_SAYS[atype])){
      const sp=sprite(r.tired?"😴":"💢",r.tired?16:14);ctx.drawImage(sp,cx+s2*.42,hy+12,sp.lw,sp.lw);
    }
    /* What it is DOING is not said over its head: the clip shows it, tool in
       hand. A badge used to stand here with the tool and what it was used on
       (until v291; the owner: "I can see that from the robot's animation"). */
    // energy bar under the robot when not full
    const en=r.energy==null?100:r.energy;
    if(en<100){
      const bw=s2*.9, bx=cx-bw/2, by=gy+3;
      ctx.fillStyle="rgba(0,0,0,.4)";rr(ctx,bx,by,bw,4,2);ctx.fill();
      ctx.fillStyle=en<25?"#ff5d73":en<55?"#ffb830":"#54d66a";
      rr(ctx,bx,by,Math.max(2,bw*en/100),4,2);ctx.fill();
    }
  });
  /* …and its name, over the robots so none of them hides it */
  if(typeof wedAimLabel==="function")wedAimLabel();
  // world particles
  for(let i=parts.length-1;i>=0;i--){
    const p=parts[i];p.t+=lastDtSec;
    if(p.t>=p.life){parts.splice(i,1);continue;}
    p.vy+=p.g*lastDtSec;p.x+=p.vx*lastDtSec;p.y+=p.vy*lastDtSec;
    ctx.globalAlpha=1-p.t/p.life;
    ctx.fillStyle=p.c;
    ctx.beginPath();ctx.arc(p.x,p.y,p.s,0,7);ctx.fill();
  }
  ctx.globalAlpha=1;
  /* the air over it all: the clouds' shade, what flies, then the light of
     the hour with the lamps lit in it, and from high up the clouds (air.js) */
  if(air){
    air.cloudMove(clouds,lastDtSec);
    air.cloudShades(ctx,clouds,view,hr.night);
    air.butterflies(ctx,t,hr.night);
    air.smoke(ctx,t);
    air.gulls(ctx,view,t,lastDtSec,hr.night);
    const m=ctx.getTransform();
    ctx.setTransform(DPR,0,0,DPR,0,0);air.light(ctx,w,h,hr);ctx.setTransform(m);
    air.lamps(ctx,t,hr.night,view);
    air.cloudTops(ctx,clouds,view,cam.scale,hr.night);
  }
  // what an action brought in, rising from where it was taken
  for(let i=pops.length-1;i>=0;i--){
    const p=pops[i], age=(t-p.t0)/1000;
    if(age>1.1){pops.splice(i,1);continue;}
    popDraw(p,Math.max(0,age/1.1));
  }
  // screen-space: confetti
  ctx.setTransform(DPR,0,0,DPR,0,0);
  for(let i=fx.length-1;i>=0;i--){
    const p=fx[i];p.t+=lastDtSec;
    if(p.t>=p.life){fx.splice(i,1);continue;}
    p.vy+=800*lastDtSec;p.x+=p.vx*lastDtSec;p.y+=p.vy*lastDtSec;p.rot+=p.vr*lastDtSec;
    ctx.save();
    ctx.globalAlpha=Math.min(1,2*(1-p.t/p.life));
    ctx.translate(p.x,p.y);ctx.rotate(p.rot);
    ctx.fillStyle=p.c;ctx.fillRect(-4,-2.5,8,5);
    ctx.restore();
  }
}
/* A pop is a number and a picture, "+1 🪵", and the picture is the game's own
   drawing of the thing, the one that lies on the ground and rides in the bag.
   Every piece that has art is drawn (popBits) wherever it stands in the
   line: only "🪵 +1" used to be, and nobody wrote it that way round, so
   every log came up in the phone's emoji font. What was gathered is as big
   as it is on the ground, a coin or the 🏦 as tall as the number. It stands
   clear for most of its second and only then fades. */
const POP_IC=20, POP_RES=28, POP_GAP=2;
const popIsRes=ch=>Object.keys(RES).some(k=>RES[k].em===ch);
function popBits(txt){
  const out=[];
  for(const w of String(txt).split(" ")){
    if(!w)continue;
    if((window.CC_SPRITES&&CC_SPRITES.has(w))||(window.CC_ICONS&&CC_ICONS.has(w)))out.push({ic:w,sz:popIsRes(w)?POP_RES:POP_IC});
    else if(out.length&&out[out.length-1].s)out[out.length-1].s+=" "+w;
    else out.push({s:w});
  }
  return out;
}
function popDraw(p,k){
  const calm=!!(window.CC_LAND&&CC_LAND.calm());
  if(!p.bits){
    p.bits=popBits(p.txt);
    /* what happens to a robot (a sale, the 🏦) starts over its name, not on it */
    const r=robots.find(q=>q.x===p.x&&q.y===p.y);
    p.from=r?(.5+CC_RIG.FOOT-CC_RIG.tallOf(r.kind,r.hat)*CC_RIG.UNIT)*TILE-26:TILE*.2;
  }
  const bits=p.bits;
  ctx.save();
  ctx.globalAlpha=k<.6?1:Math.max(0,1-(k-.6)/.4);
  ctx.font='bold 15px "Fredoka",sans-serif';ctx.textAlign="left";ctx.textBaseline="middle";
  ctx.fillStyle="#fff";ctx.strokeStyle="rgba(20,14,45,.6)";ctx.lineWidth=3;ctx.lineJoin="round";
  let w=POP_GAP*(bits.length-1);
  for(const b of bits)w+=b.w=b.sz||ctx.measureText(b.s).width;
  let x=(p.x+.5)*TILE-w/2;
  const y=p.y*TILE+p.from-liftOf(p.x,p.y)-(calm?12:24*(1-(1-k)*(1-k)))-(p.up||0)*POP_RES;
  for(const b of bits){
    if(b.ic){const sp=sprite(b.ic,b.sz);ctx.drawImage(sp,x+b.sz/2-sp.lw/2,y-sp.lw/2,sp.lw,sp.lw);}
    else{ctx.strokeText(b.s,x,y+1);ctx.fillText(b.s,x,y+1);}
    x+=b.w+POP_GAP;
  }
  ctx.restore();
}
/* What a world robot is doing this frame, as one pose of the rig
   (robot-rig.js): the clip of the block it is running, or of what that
   block came to (robotMoment: a bump, a bag that will not shut, a sale),
   else its walk, else waiting, tired or idle. The walk is driven by
   distance, not the clock, so the feet keep pace with the tile and a speed
   upgrade lengthens the stride into a run; a full bag turns it into a slog
   and an empty battery into a shuffle. */
const RIG_OF={turnL:"turn",turnR:"turn",collect:"collect",chop:"chop",mine:"mine",scoop:"scoop",water:"water",
  drop:"drop",build:"build",rest:"rest",wait:"wait",pickUp:"lift",say:"say",
  bump:"bump",edge:"bump",teeter:"teeter",stuff:"stuff",slump:"slump",sell:"sell",
  done:"done",oops:"oops",hello:"wave",celebrate:"celebrate",cheer:"cheer",yawn:"yawn",startle:"startle"};
/* how long each tell plays. A swing, and what an action turns into, fills
   the ticks it takes (WORK_ACTS); a moment that is not an action has its own */
const MOMENT_MS={done:900,hello:1600,celebrate:2000,cheer:1600,yawn:1800,startle:600,oops:1600,say:1500};
/* A, when given, is the clip itself: one that knows its own length (a
   nap of n, interpreter.js) says so in A.ms */
function animMs(type,stepMs,r,A){
  if(A&&A.ms>0)return A.ms;
  if(MOMENT_MS[type])return MOMENT_MS[type];
  if(type==="rest")return stepMs*REST_TICKS*.97;
  if(type==="wait")return stepMs;
  if(type==="move")return 220;
  if(type==="turnL"||type==="turnR")return Math.max(220,Math.min(560,stepMs*.9));
  return Math.max(320,Math.min(1400,stepMs*(r?workTicks(r,type):(WORK_ACTS[type]||1))*.95));
}
const LEGS=["fLz","fLy","fLp","fRz","fRy","fRp","bob","gp"];
const MOMENT_SAYS={bump:1,edge:1,teeter:1,stuff:1,slump:1};
/* the clips done standing in one place (see the robots in draw) */
const STAND_CLIPS={rest:1,wait:1,chop:1,mine:1,scoop:1,water:1,collect:1,drop:1,build:1,say:1,stuff:1,slump:1,sell:1,done:1,yawn:1};
/* left alone this long, it yawns; this long, it dozes off */
const YAWN_MS=25000, DOZE_MS=45000;
const wrapAng=a=>Math.atan2(Math.sin(a),Math.cos(a));
function robotPose(r,B,atype,ap,moving,t,i){
  const S=B.st||(B.st={gp:(i*.37)%1,runk:0,wb:0,px:r.rx,py:r.ry,anim:null,ap:0,idle0:null});
  const dt=lastDtSec, c={fs:DX[r.dir]||0,dir:r.dir,turn:atype==="turnR"?-1:1};
  const spd=Math.hypot(r.rx-S.px,r.ry-S.py);S.px=r.rx;S.py=r.ry;S.nx=S.ny=0;
  const tps=spd/Math.max(.0001,dt);
  S.runk+=(Math.max(0,Math.min(1,(tps-3.5)/3.5))-S.runk)*Math.min(1,dt*6);
  if(spd>.0005)S.gp=(S.gp+spd/1.15)%1;   // one stride cycle per ~1.15 tiles
  /* one step ends a frame or two before the next begins; the walk does
     not stop for that */
  if(moving)S.mt=t;
  S.wb+=((t-(S.mt==null?-1e9:S.mt)<160?1:0)-S.wb)*Math.min(1,dt*8);
  const n=typeof bagCount==="function"?bagCount(r):0, cap=r.cap||1, heavy=n>0&&n>=cap;
  const en=r.energy==null?100:r.energy;
  const ms=t+i*700, clip=atype==="move"&&r.blocked?"bump":atype&&RIG_OF[atype];
  const walkP=()=>{
    let w;
    if(heavy)w=CC_RIG.pose("heavy",0,S.gp*760,c);
    else{
      w=CC_RIG.pose("walk",0,S.gp*620,c);
      if(S.runk>.02)w=CC_RIG.mix(w,CC_RIG.pose("run",0,S.gp*420,c),S.runk);
      // nearly out of battery: the head hangs and the arms barely swing
      if(en<20){w.headNod+=.24;w.lean+=.08;w.lP*=.35;w.rP*=.35;w.lE*=.5;w.rE*=.5;w.ant=.55*(c.fs||1);w.expr="tired";}
    }
    return w;
  };
  /* Left alone — not running, not walking, nothing to do — it yawns, and
     later dozes off. Anything that happens wakes it, with a start. */
  const still=!r.running&&S.wb<=.02&&!r.tired&&!(r.wait>0)&&(!clip||clip==="yawn");
  if(!still){
    if(S.dozing&&!(r.anim&&r.anim.keep))robotMoment(r,"startle",{keep:true,until:performance.now()+600});
    S.idle0=null;S.yawned=false;S.dozing=false;
  }else if(S.idle0==null)S.idle0=t;
  else if(!S.yawned&&t-S.idle0>YAWN_MS){S.yawned=true;robotMoment(r,"yawn");}
  let P,key;
  if(clip){
    P=CC_RIG.pose(clip,ap,t-r.anim.t0,c);key=clip;
    // a moment that outlasts the step: the legs go on walking under it
    if(r.anim.keep&&S.wb>.02){const w=walkP();for(const k of LEGS)P[k]=w[k];P.lift=0;P.moving=true;}
    if(clip==="bump"){const k=CC_RIG.nudge(ap)*TILE;S.nx=DX[r.dir]*k;S.ny=DY[r.dir]*k;}
    if(clip==="teeter"){const k=CC_RIG.teeter(ap)*TILE;S.nx=DX[r.dir]*k;S.ny=DY[r.dir]*k;}
    // a wave is for the player: it turns to face them, and back
    if(atype==="hello")P.yawAdd+=wrapAng(-B.yaw)*Math.min(1,ap/.12)*Math.min(1,(1-ap)/.15);
  }
  else if(S.wb>.02){
    const w=walkP();
    P=S.wb<.98?CC_RIG.mix(CC_RIG.pose("idle",0,ms,c),w,S.wb):w;key=heavy?"heavy":"walk";
  }
  else if(r.wait>0){P=CC_RIG.pose("wait",0,ms,c);key="wait";}
  else if(r.tired){P=CC_RIG.pose("tired",0,ms,c);key="tired";}
  else if(still&&t-S.idle0>DOZE_MS){P=CC_RIG.pose("rest",0,ms,c);P.charge=false;key="doze";S.dozing=true;}
  else{
    P=CC_RIG.pose("idle",0,ms,c);key="idle";
    // standing under a full bag: bent a little, hands on the straps
    if(heavy){P.lean+=.07;P.crouch+=1.4;P.lP=P.rP=.42;P.lE=P.rE=2.05;P.lR=P.rR=.05;P.lX=P.rX=-.2;P.lG=P.rG=1;}
  }
  S.key=key;
  /* the bulb is the program: green while it runs, gold while it waits,
     red when the robot is stuck */
  if(key==="idle"||key==="walk"||key==="heavy"||key==="wait")P.bulb=r.running?"run":"idle";
  if(r.blocked&&key!=="done")P.bulb="error";
  /* a plank or a letter it carries (jobs.js): in both hands from the moment they
     closed on it, and until they open over the crate, the house or the belt */
  const inHand=r.hold?performance.now()>=(r.hold.from||0)&&jobItem(r.hold):atype==="drop"&&r.anim.item;
  if(inHand)P.carry=inHand;
  P.energy=en/100;
  P.packFill=Math.min(1,n/cap);
  if(heavy){P.packFull=true;P.packScale=Math.max(P.packScale,1.16);}
  if(r.say&&now<r.say.until){P.expr="talk";P.talk=r.say.until-now>900?1:0;}
  // the pop a sale gives
  r.pop=Math.max(0,(r.pop||0)-dt*3);
  if(r.pop){const k=1+r.pop*.22;P.sx*=k;P.sy*=k;}
  return B.blend(P,key,dt*1000);
}
/* the moments a clip crosses become a few of the world's own particles,
   thrown from where the tool or the hand actually is; a bump leaves stars
   circling the head, the edge of the world shows itself, a heavy slog
   sweats */
const RES_COL={wood:"#c98a4b",stone:"#9aa3b8",iron:"#7f8aa0",crystal:"#7cf1ff",water:"#6fd3ff"};
function robotFx(r,B,atype,ap,cx,gy,t){
  const S=B.st, clip=atype&&RIG_OF[atype];
  const spray=(p,cols,n,sp,up)=>{if(!p)return;
    for(let k=0;k<n;k++)parts.push({x:p.x,y:p.y,vx:(Math.random()-.5)*sp*2,vy:-(up||20)-Math.random()*sp,g:380,
      s:1.3+Math.random()*1.5,c:cols[k%cols.length],t:0,life:.4+Math.random()*.3});
    if(parts.length>280)parts.splice(0,parts.length-280);};
  // where it touched what it walked into
  const hit={x:cx+DX[r.dir]*TILE*.45,y:gy-6+DY[r.dir]*TILE*.3};
  if(r.anim!==S.anim){
    S.anim=r.anim;S.ap=0;
    const ty=r.anim&&r.anim.type;
    if(ty==="bump"||ty==="edge"){S.starT=t;spray(hit,["#e8e2d0","#d8d2c0","#fff"],5,45,30);}
    if(ty==="edge")S.edge={x:r.x,y:r.y,dir:r.dir,t0:t};
  }
  const evs=clip?CC_RIG.events(clip,S.ap,ap):[];
  S.ap=ap;
  const a=B.anchors;
  // dazed: three stars round the head for a second or so
  if(S.starT!=null&&t-S.starT<1300&&a.valid&&a.hat)
    CC_RIG.stars(ctx,a.hat.x,a.hat.y,TILE*CC_RIG.UNIT,t,Math.min(1,(1300-(t-S.starT))/350));
  // the edge of the world, seen for the moment it is touched
  if(S.edge&&t-S.edge.t0<1100)worldEdge(S.edge,1-(t-S.edge.t0)/1100,t);
  // a slog under a full bag: a drop of sweat now and then
  if(S.key==="heavy"&&a.valid&&a.headC&&t-(S.sweatT||0)>700){
    S.sweatT=t;const sd=Math.random()<.5?-1:1;
    parts.push({x:a.headC.x+sd*TILE*.22,y:a.headC.y-TILE*.08,vx:sd*28,vy:-46,g:420,s:2,c:"#a8ecff",t:0,life:.55});
  }
  if(!evs.length||!a.valid)return;
  const tp=a.tool||a.handR;
  for(const k of evs){
    if(k==="hit"&&clip==="chop")spray(tp,["#c98a4b","#ecc08b","#8a5a2c"],5,90);
    else if(k==="hit"&&clip==="mine")spray(tp,["#ffe27a","#ffffff","#9aa3b8","#c3cad9"],7,130);
    else if(k==="hit"||k==="tap")spray(tp,["#e4dcbe","#cfc3a0"],k==="hit"?4:2,50);
    else if(k==="splash"&&clip==="teeter")spray({x:hit.x+DX[r.dir]*TILE*.2,y:hit.y+6},["#6fd3ff","#bff0ff","#ffffff"],6,70,60);
    else if(k==="splash"&&clip==="water"){
      // out of the can and down on the bed
      if(tp)for(let n=0;n<7;n++)parts.push({x:tp.x+(Math.random()-.5)*12,y:tp.y,vx:DX[r.dir]*30+(Math.random()-.5)*34,vy:-12-Math.random()*20,g:420,
        s:1.4+Math.random()*1.2,c:n%2?"#6fd3ff":"#bff0ff",t:0,life:.34+Math.random()*.16});
    }
    else if(k==="splash")spray(tp,["#6fd3ff","#bff0ff"],6,80);
    else if(k==="toss")spray(a.packTop||tp,["#fff6c9","#ffe27a"],3,40);
    else if(k==="pop"){
      // the one thing too many flies back out of the bag
      const most=Object.keys(r.inv||{}).sort((p,q)=>(r.inv[q]||0)-(r.inv[p]||0))[0];
      const col=RES_COL[most]||"#ffe27a", p=a.packTop||a.chest;
      if(p)parts.push({x:p.x,y:p.y,vx:-DX[r.dir]*30+(Math.random()-.5)*50,vy:-170,g:520,s:4.2,c:col,t:0,life:.75});
      spray(p,[col,"#ffffff"],3,40,60);
    }
  }
}
/* The map has an edge, and a robot that reaches it walks into nothing.
   For the moment it does, the edge shows itself: a soft wall of light
   along the tile side it bonked. */
function worldEdge(e,a,t){
  const x0=(e.x+(e.dir===1?1:0))*TILE, y0=(e.y+(e.dir===2?1:0))*TILE;
  const along=(e.dir===1||e.dir===3), L=TILE*2.6, depth=TILE*.42;
  const sx=along?x0:(e.x+.5)*TILE-L/2, sy=along?(e.y+.5)*TILE-L/2:y0;
  ctx.save();
  ctx.globalAlpha=Math.max(0,a);
  // the glow falls off into the world, away from the edge
  const inward=e.dir===1||e.dir===2?-1:1;
  const g=along?ctx.createLinearGradient(x0,0,x0+inward*depth,0):ctx.createLinearGradient(0,y0,0,y0+inward*depth);
  g.addColorStop(0,"rgba(170,225,255,.55)");g.addColorStop(1,"rgba(170,225,255,0)");
  ctx.fillStyle=g;
  if(along)ctx.fillRect(inward<0?x0-depth:x0,sy,depth,L);else ctx.fillRect(sx,inward<0?y0-depth:y0,L,depth);
  ctx.strokeStyle="rgba(225,245,255,.9)";ctx.lineWidth=2.5;ctx.lineCap="round";
  ctx.setLineDash([7,6]);ctx.lineDashOffset=-t/40;
  ctx.beginPath();
  if(along){ctx.moveTo(x0,sy+8);ctx.lineTo(x0,sy+L-8);}else{ctx.moveTo(sx+8,y0);ctx.lineTo(sx+L-8,y0);}
  ctx.stroke();ctx.setLineDash([]);
  ctx.restore();
}
function rr(c,x,y,w2,h2,r2){
  c.beginPath();
  if(c.roundRect){c.roundRect(x,y,w2,h2,r2);return;}
  c.moveTo(x+r2,y);c.arcTo(x+w2,y,x+w2,y+h2,r2);c.arcTo(x+w2,y+h2,x,y+h2,r2);c.arcTo(x,y+h2,x,y,r2);c.arcTo(x,y,x+w2,y,r2);c.closePath();
}
/* ---- shared board visuals: the same toy-bevel robot & bricks as the open
   world, so the mini-game / Academy board matches the main game exactly.
   Drawn at the reference size RS=TILE*0.72 and scaled to fit any cell. ---- */
/* 🤝 the team layer: a claimed tile wears a rotating ring in its owner's colour,
   and a 📡 broadcast pings out from the spot it pinned. Without this the whole
   mechanic is invisible — you could never SEE that four robots were fighting over
   one tree, or that claiming made them fan out, which is the entire lesson. */
function drawTeamLayer(t,x0,y0,x1,y1){
  if(typeof claims==="undefined")return;
  for(const [k,c] of claims){
    if(now>=c.until){claims.delete(k);continue;}
    const x=k%W, y=(k/W)|0;
    if(x<x0||x>x1||y<y0||y>y1||jobAt(x,y))continue;      // a bed, a crate: which one is whose is no riddle there
    const owner=robots[c.by];
    const col=(owner&&owner.color)||"#ffd66b";
    const left=(c.until-now)/CLAIM_MS;               // ring drains as the claim ages
    const cx=(x+.5)*TILE, cy=(y+.5)*TILE-liftOf(x,y), rad=TILE*.42;
    ctx.save();
    ctx.strokeStyle=col;ctx.lineWidth=2.5;ctx.globalAlpha=.85;
    ctx.setLineDash([5,4]);ctx.lineDashOffset=-t/70;
    ctx.beginPath();ctx.arc(cx,cy,rad,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(0,left));ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha=.16;ctx.fillStyle=col;
    ctx.beginPath();ctx.arc(cx,cy,rad,0,6.2832);ctx.fill();
    ctx.restore();
  }
  if(typeof radio==="undefined")return;
  for(const ch in radio){
    const m=radio[ch];
    const age=now-m.at;
    if(age>RADIO_MS){delete radio[ch];continue;}
    if(m.x<x0||m.x>x1||m.y<y0||m.y>y1)continue;
    const cx=(m.x+.5)*TILE, cy=(m.y+.5)*TILE-liftOf(m.x,m.y);
    const owner=robots[m.by], col=(owner&&owner.color)||"#5ab8ff";
    // three expanding rings, so a fresh call is loud and an old one is a whisper
    ctx.save();
    const fade=Math.max(0,1-age/RADIO_MS);
    for(let i=0;i<3;i++){
      const ph=((t/900)+i/3)%1;
      ctx.globalAlpha=(1-ph)*.5*fade;
      ctx.strokeStyle=col;ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(cx,cy,TILE*(.2+ph*.75),0,6.2832);ctx.stroke();
    }
    ctx.globalAlpha=fade;
    const sp=sprite(RADIO_EM[ch]||"📻",TILE*.42);
    ctx.drawImage(sp,cx-sp.lw/2,cy-TILE*.72,sp.lw,sp.lw);
    ctx.restore();
  }
}
/* The board robot is the world robot, standing still: the same rig, the
   same clips, the same wearables (robot-rig.js). (cx,cy) and s2 are the
   centre and size of the old square body, so every caller keeps its
   layout: the feet land where they always did. `wear` is optional: {hat,outfit,shoes}. `pose` is
   optional too: without it the robot is a token with no breath and no
   glance, exactly what the Academy board wants; with it, it plays the
   world robot's own idle, walk or chop. A board has no memory, so the
   robot it draws has none either: the same inputs give the same pixels. */
function boardPose(pose,t){return CC_RIG.boardPose(pose,t);}
function drawBoardRobot(g,cx,cy,s2,dir,color,running,t,wear,pose,kind){
  if(!window.CC_RIG)return;
  const P=pose?CC_RIG.boardPose(pose,t):CC_RIG.P0();
  if(!pose)P.blink=(!running&&((t+cx*7)%3400)<110)?1:0;
  if(P.bulb==="idle"||P.bulb==="run")P.bulb=running?"run":"idle";
  const yaw=typeof dir==="number"?CC_RIG.DIRYAW[dir&3]:.45;
  CC_RIG.drawStill(g,cx,cy+s2*.66,s2/55.5,yaw,color,P,{t,wear:wear||{},kind});
}
function drawBoardBrick(g,px,py,cell,onPlan,no){
  const m=Math.max(3,cell*0.08), x=px+m, y=py+m, s=cell-2*m;
  /* The inset is at least 3px a side, so under ~8px there is no brick left
     — s goes NEGATIVE, and ellipse() throws on a negative radius. That was
     an uncaught exception in the middle of mgDraw, every frame, whenever a
     big board met a small screen: the carried brick (drawn at half a cell)
     hit it first. Too small to see is too small to draw. */
  if(s<2)return;
  const rad=Math.min(Math.max(4,cell*.15),s/2);
  /* a block of wood with a top and a front, the way everything here is seen */
  const C=onPlan?["#f3cf93","#dfae69","#c48646","#935a28"]:["#ffb0bc","#ff8094","#e2476a","#a8203f"];
  const fh=s*.3;
  g.fillStyle="rgba(24,34,10,.26)";g.beginPath();g.ellipse(px+cell/2+s*.09,y+s-1,s*.5,s*.13,.12,0,7);g.fill();
  const grd=g.createLinearGradient(0,y+s-fh,0,y+s);
  grd.addColorStop(0,C[2]);grd.addColorStop(1,C[3]);
  g.fillStyle=grd;rr(g,x,y+rad*.4,s,s-rad*.4,rad);g.fill();
  const top=g.createLinearGradient(x,y,x+s*.6,y+s);
  top.addColorStop(0,C[0]);top.addColorStop(1,C[1]);
  g.save();rr(g,x,y,s,s-fh,rad*.9);g.fillStyle=top;g.fill();g.clip();
  g.strokeStyle=onPlan?"rgba(146,92,38,.3)":"rgba(150,20,50,.24)";g.lineWidth=Math.max(1,s*.03);g.beginPath();
  g.moveTo(x,y+s*.24);g.bezierCurveTo(x+s*.3,y+s*.17,x+s*.6,y+s*.31,x+s,y+s*.22);
  g.moveTo(x,y+s*.48);g.bezierCurveTo(x+s*.35,y+s*.42,x+s*.65,y+s*.55,x+s,y+s*.47);g.stroke();
  g.fillStyle="rgba(255,255,255,.5)";g.fillRect(x,y,s,Math.max(1.4,s*.045));
  g.restore();
  if(no!=null){
    g.font="900 "+Math.floor(cell*0.4)+"px Fredoka,sans-serif";g.textAlign="center";g.textBaseline="middle";
    g.lineWidth=3;g.strokeStyle="rgba(0,0,0,.32)";g.strokeText(no,px+cell/2,y+(s-fh)/2+1);
    g.fillStyle="#fff";g.fillText(no,px+cell/2,y+(s-fh)/2+1);
  }
}
