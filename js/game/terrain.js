"use strict";
/* =====================================================================
   The lie of the land
   ---------------------------------------------------------------------
   The world was a sheet of squares: grass, sand and water met in
   staircases, every tile the same flat fill, and nothing said which was
   higher than which. Everything standing ON it — the robot, the trees,
   the houses — had long since been drawn with care, so the ground was
   the one part of the picture that still looked like a placeholder.

   The seed already knows the shape of the land: it is a height map cut at
   three levels (world.js), so water < sand < grass < rock is not only a
   list of types, it is how high each tile stands. This file draws it that
   way — as terraces:

     water   deep, then two bands of shallows hugging every coast
     sand    the beach, darker where it is wet
     grass   a plateau that stands a little above the sand, on a face of
             soil that shows along its southern edges
     rock    a second, higher step, on a face of stone

   and every outline is rounded: an outward corner is cut back (R), an
   inward one is filled in (RC), so a coast is a curve and not a
   staircase.

   What does NOT change is the grid. A tile is still a 48px square and the
   grass still alternates its three greens tile by tile, because this is a
   game where a child counts tiles — "Move 3" has to be countable on the
   ground. Only the edges of a terrace are softened; its tiles are not.
   Nothing here feeds the rules either: what can be walked on is decided
   in interpreter.js from the same `terrain` array, never from a pixel.

   A chunk of ground is drawn once into a canvas and kept (render.js
   getChunk); this file is what draws it. The one thing drawn every frame
   is the foam: two thin rings a few pixels off every coast that fade in
   and out against each other, stroked from an outline kept per chunk.
   ===================================================================== */
(function(){
if(window.CC_LAND)return;

const T=TILE;
const R=15;                 // an outward corner is cut back this far
const RC=11;                // an inward corner is filled in this far
const CUT=R, FILL=RC;       // the same two, for the functions that take their own
/* A terrace that stands up does NOT round the inward corner its face hangs
   under — where the land steps back a tile, the face of the tile behind
   ends square against the top of the tile in front. Rounded, the corner of
   the top bent down over the end of the face and its rim hooked round with
   it, and every step of a staircase coast had a curl joining it to the
   next: "a weird line that connects them by mistake" (the owner, v266).
   A flat coast (sand at the water) keeps every curve. */
const HANG=true;
/* How high each TIER's top is drawn above its own tiles, in world px. A
   tier is a level (0 water, 1 sand, 2 grass, 3 rock); the beach runs down
   into the water, so sand stands at the water's own height. The top of a
   higher tier is drawn that much further up the screen, whole — every tile
   still a 48px square — and what shows under its southern edge is the face
   it stands on. Everything standing on a tile stands that much higher too
   (CC_LAND.lift, render.js). */
const TIER_H=[0,0,10,10,30,30];
/* with hills: a hill stands a step above the meadow, rock a step above
   that. Gentle on purpose (v265): v264 stood grass 16, hills 34, rock 52
   and peaks 72 over the beach, and the owner found it "a little too
   dramatic, all the height differences" — so the steps are lower, there
   are no peaks, and the hills are few and broad (makeTiers). */
const TIER_HILLS=[0,0,10,22,34,34];
/* the shade a tier throws: how far east, how far south and how soft, in
   tier heights */
const SHADE=[.5,.95,.45];
const INK={
  deep:"#2f93d6",
  wet:"#dcc288", sandSpeck:"rgba(150,120,60,.3)",
  soil:"#b27d48", soilLow:"#9a693a", turf:"#5aa636", turfLow:"#478c2c",
  stone:"#84849a", stoneLow:"#6f6f86",
  shade:"rgba(54,38,14,.17)",
  /* one sun, high in the north-west: a face is lit from above, its foot
     is in shadow, and a terrace throws its shade south and east */
  cast:"rgba(40,30,12,.38)", lit:"rgba(255,255,255,.32)", foot:"rgba(24,66,16,.34)",
  soilLine:"rgba(92,56,24,.45)", soilDark:"#7d5530", soilTop:"#c99560",
  stoneLine:"rgba(52,52,70,.5)", stoneDark:"#5c5c72", stoneTop:"#9d9db2"
};

/* A hill is grass on grass. In the meadow's own three greens its northern and
   western sides were one thin light line across a lawn — "from one side it
   looks fine, from the other it is a weird strip in the middle" (the owner,
   v273). So its top is its own three greens, sunlit, the same step apart as
   the meadow's (a child still counts them); the rest of what says "higher"
   on every side of it is in rise(). */
const HILLG=["#93d055","#8bc84d","#9bd75e"];
/* the green a tile is painted: what anything that stands in for the ground
   for a moment (render.js) has to ask for too */
function green(x,y){return (tier(x,y)===3?HILLG:GRASS)[(x*31+y*17)%3];}

/* The water from the shore out: [how far off the coast this colour still
   reaches, the colour]. It is painted from the far end in, each a stroke of
   the land's own outline twice that wide, so every step is a true distance
   from the coast and the twelve together read as one slope from a turquoise
   lagoon to the deep. Two flat bands and a round-cornered patch of "deep"
   used to stand here, and a small lake looked like a stain with a lid. */
const SEA_RAMP=[[41,[52,152,217]],[37,[57,158,219]],[33,[62,164,221]],[29,[68,171,223]],[25,[75,178,225]],
  [21,[83,186,227]],[17,[93,195,229]],[13.5,[106,204,231]],[10,[122,213,233]],[7,[142,222,235]],[4,[168,231,238]]];

/* The tone of the meadow: broad soft patches, warmer where the grass is
   dry and deeper where it is lush, laid over the three greens as a whisper.
   Low and slow on purpose — the tiles are still what a child counts, and
   this only stops eighty of them in a row from being one flat sheet.
   And where the flowers grow: they come in drifts, not one to a tile. */
let toneN=null, bloomN=null;
const BED=.73;
function makeTone(){
  const r=mulberry32((seed^0x70e5)|0);
  const a=noiseFn(r,9), b=noiseFn(r,4), c=noiseFn(r,7), d=noiseFn(r,3);
  toneN=(x,y)=>.65*a(x,y)+.35*b(x,y)-.5;
  bloomN=(x,y)=>.6*c(x,y)+.4*d(x,y);
}
/* how high a tile stands: 0 water, 1 sand, 2 grass, 3 rock. Off the map is sea. */
function lv(x,y){return (x<0||y<0||x>=W||y>=H)?0:terrain[key(x,y)];}
const atLeast=[null,(x,y)=>lv(x,y)>=1,(x,y)=>lv(x,y)>=2,(x,y)=>lv(x,y)>=3];
/* A tile's tier, and how high its top is drawn. A tier is its level, but
   the picture lifts the highest grass into hills: the seed's own height
   (terrainN, world.js), cut finer. Only where every tile round it is grass
   or rock, so the land still comes down one step at a time, and never on
   the green round home (onGreen, world.js). The rules never read a tier. */
let tiers=null;
/* A hill is grass whose own height is over HILL_N, then made broad: its
   notches filled in, then only what a 5x5 square of it fits in is kept, so
   a hill is at least five tiles across and its edge is a few long steps.
   v264 cut the height finer and kept every scrap, and the meadows were a
   staircase of small hills (18 a world; now 3 or 4) — the "number of
   jumps" the owner asked to lower. Peaks were rock cut finer again; they
   are gone. */
const HILL_N=.57;
function makeTiers(){
  tiers=new Uint8Array(W*H);
  /* water 0, sand 1, grass 2, hill 3, rock 4 (5, a peak, is no longer made) */
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const l=lv(x,y);tiers[key(x,y)]=l===3?4:l;}
  if(!CC_LAND.hills||typeof terrainN==="undefined"||!terrainN)return;
  const ring=(x,y)=>{for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(lv(x+dx,y+dy)<2)return false;return true;};
  /* where a hill may stand: grass with no sand or water round it, and not the green round home */
  const ok=new Uint8Array(W*H);
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)
    if(lv(x,y)===2&&ring(x,y)&&!onGreen(x,y)&&!(Math.abs(x-homePos.x)<=5&&Math.abs(y-homePos.y)<=5))ok[key(x,y)]=1;
  let m=new Uint8Array(W*H);
  for(let i=0;i<W*H;i++)if(ok[i]&&terrainN[i]>=HILL_N)m[i]=1;
  /* grow or shrink by one tile, corners counted, never outside `ok` */
  const step=(src,grow)=>{
    const out=new Uint8Array(W*H);
    for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
      const k=key(x,y);if(!ok[k])continue;
      let any=0,all=1;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const v=src[key(x+dx,y+dy)];any|=v;if(!v)all=0;}
      out[k]=grow?any:all;
    }
    return out;
  };
  m=step(step(m,true),false);                       // fill the notches
  m=step(step(step(step(m,false),false),true),true); // keep only what a 5x5 square fits in
  for(let i=0;i<W*H;i++)if(m[i])tiers[i]=3;
}
function tier(x,y){
  if(x<0||y<0||x>=W||y>=H)return 0;
  if(!tiers)makeTiers();
  return tiers[key(x,y)];
}
const TIERS=TIER_H.length;
const above=[];for(let i=0;i<TIERS;i++)above[i]=(x,y)=>tier(x,y)>=i;
function hgt(t){return (CC_LAND.hills?TIER_HILLS:TIER_H)[t];}
function lift(x,y){return hgt(tier(x,y));}
/* open water: a water tile with water on every side of it, corners too */
function deep(x,y){
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(lv(x+dx,y+dy)!==0)return false;
  return true;
}

/* ---------------- shapes ----------------
   Everything is drawn in the chunk's own pixels: (ox,oy) is the world
   pixel at the chunk's corner. */
function rrect(p,x1,y1,x2,y2,tl,tr,br,bl){
  p.moveTo(x1+tl,y1);
  p.lineTo(x2-tr,y1); if(tr)p.arcTo(x2,y1,x2,y1+tr,tr);
  p.lineTo(x2,y2-br); if(br)p.arcTo(x2,y2,x2-br,y2,br);
  p.lineTo(x1+bl,y2); if(bl)p.arcTo(x1,y2,x1,y2-bl,bl);
  p.lineTo(x1,y1+tl); if(tl)p.arcTo(x1,y1,x1+tl,y1,tl);
  p.closePath();
}
/* the sliver that rounds an inward corner: between the corner at (cx,cy)
   and a circle of radius rc tucked into it.
   Drawn from the corner, with arc() and always the same way round — never
   arcTo() straight after a moveTo. That was the old shape, and Safari drew
   two of the four corners (open to the south-west and to the north-east,
   the ones whose arc turned clockwise) as the thin crescent between the arc
   and its chord, with the corner itself left empty: a pale curved line
   across every such step of rock, which the owner circled on his iPhone
   (v267). Chrome drew all four right, so no test here could see it. */
function fillet(p,cx,cy,sx,sy,rc){
  const ox=cx+sx*rc, oy=cy+sy*rc;                  // the circle's centre
  const a=Math.atan2(-sy,0), b=sx>0?Math.PI:0;     // where it touches the two edges
  /* anticlockwise always: start on whichever edge makes that the short way */
  const fromA=sx*sy>0, s=fromA?a:b, e=fromA?b:a;
  p.moveTo(cx,cy);
  p.lineTo(ox+rc*Math.cos(s),oy+rc*Math.sin(s));
  p.arc(ox,oy,rc,s,e,true);
  p.closePath();
}
/* Every tile `inside` says yes to, as one area. With `lift`, a tile whose
   southern neighbour is outside stops that many pixels short — what is
   left uncovered below it is the face the terrace stands on. With `hang`
   (a terrace that stands up, rise), an inward corner a face hangs under is
   left square: see HANG. */
function area(inside,x0,y0,x1,y1,ox,oy,lift,r,rc,edgeOnly,hang){
  if(r==null)r=R;
  if(rc==null)rc=RC;
  const p=new Path2D();
  let any=false;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const px=x*T-ox, py=y*T-oy;
    const n=inside(x,y-1), e=inside(x+1,y), s=inside(x,y+1), w=inside(x-1,y);
    if(inside(x,y)){
      if(edgeOnly&&n&&e&&s&&w)continue;      // a plain square: the caller draws those itself
      any=true;
      const bottom=py+T-((lift&&!s)?lift:0);
      /* half a pixel into a neighbour of the same terrace, so no seam shows */
      rrect(p,px,py,px+T+(e?.5:0),bottom+(s?.5:0),
        (!n&&!w)?r:0,(!n&&!e)?r:0,(!s&&!e)?r:0,(!s&&!w)?r:0);
    }else{
      /* an inward corner needs all three neighbours: two tiles that only
         touch at a point stay two rounded tiles */
      const up=py-(lift||0);        // the top corners sit under the lip of the tile above
      if(!hang&&n&&w&&inside(x-1,y-1))fillet(p,px,up,1,1,rc);
      if(!hang&&n&&e&&inside(x+1,y-1))fillet(p,px+T,up,-1,1,rc);
      if(s&&w&&inside(x-1,y+1))fillet(p,px,py+T,1,-1,rc);
      if(s&&e&&inside(x+1,y+1))fillet(p,px+T,py+T,-1,-1,rc);
    }
  }
  return any?p:null;
}
/* The edge of that area as a line — only the sides that face lower ground,
   with the same rounding — moved `d` pixels outward (inward if negative).
   `which` leaves out the tiles it says no to.
   Each side is its own stroke; round caps join them. With `hang`, the
   inward corners a face hangs under are square, as in area(), and a line
   stops that far short of one (half its width), so its round cap ends
   where the face ends instead of poking over the tile beside it. */
const SIDES=[[1,0,0,-1],[0,1,1,0],[-1,0,0,1],[0,-1,-1,0]];   // along x,y · outward x,y — N,E,S,W
function edge(inside,x0,y0,x1,y1,ox,oy,d,R,RC,sides,hang,which){
  if(R==null)R=CUT;
  if(RC==null)RC=FILL;
  if(sides==null)sides=15;              // N E S W, one bit each from the left
  const p=new Path2D();
  let any=false;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    if(!inside(x,y)||(which&&!which(x,y)))continue;
    const px=x*T-ox, py=y*T-oy;
    for(let k=0;k<4;k++){
      const ax=SIDES[k][0], ay=SIDES[k][1], qx=SIDES[k][2], qy=SIDES[k][3];
      if(inside(x+qx,y+qy))continue;                      // this side faces its own kind
      if(!(sides&(8>>k)))continue;
      any=true;
      const sx=px+((k===1||k===2)?T:0), sy=py+((k===2||k===3)?T:0);
      const ex=sx+ax*T, ey=sy+ay*T;
      /* the lower tile this side faces: a corner on ITS northern edge is one
         a face hangs under */
      const sq=hang?(y+qy)*T-oy:NaN, back=+hang||0;
      let t0=0, t1=T, turn=0;
      if(!inside(x-ax,y-ay))t0=R;                         // outward corner behind
      else if(inside(x-ax+qx,y-ay+qy))t0=sy===sq?back:RC; // inward corner behind
      if(!inside(x+ax,y+ay)){t1=T-R;turn=1;}              // outward corner ahead
      else if(inside(x+ax+qx,y+ay+qy)){if(ey===sq)t1=T-back;else{t1=T-RC;turn=2;}}   // inward corner ahead
      p.moveTo(sx+ax*t0+qx*d,sy+ay*t0+qy*d);
      p.lineTo(sx+ax*t1+qx*d,sy+ay*t1+qy*d);
      if(turn===1)
        p.arc(ex-ax*R-qx*R,ey-ay*R-qy*R,Math.max(.01,R+d),Math.atan2(qy,qx),Math.atan2(ay,ax),false);
      else if(turn===2)
        p.arc(ex-ax*RC+qx*RC,ey-ay*RC+qy*RC,Math.max(.01,RC-d),Math.atan2(-qy,-qx),Math.atan2(ay,ax),true);
    }
  }
  return any?p:null;
}

/* ---------------- one chunk of ground ----------------
   A terrace is mostly plain squares. Only the tiles on its edge have a
   rounded corner or stop short above a face, so only those go through the
   outline: the inside is filled tile by tile, straight. (Putting every
   tile through one big outline was 11ms a chunk; this is 4.) */
function terrace(g,inside,a,b,c,d,ox,oy,lift,r,rc,base,tile,hang){
  for(let y=b;y<=d;y++)for(let x=a;x<=c;x++)
    if(inside(x,y)&&inside(x,y-1)&&inside(x+1,y)&&inside(x,y+1)&&inside(x-1,y))tile(x,y,x*T-ox,y*T-oy);
  const rim=area(inside,a,b,c,d,ox,oy,lift,r,rc,true,hang);
  if(!rim)return;
  g.save();g.clip(rim);
  /* one flat fill first: the slivers that round an inward corner lie in a
     tile OUTSIDE the terrace, which the tile-by-tile painting never reaches.
     When a terrace is of two kinds (a hill beside rock), each edge tile
     fills the slivers round it in its own colour instead. */
  if(typeof base==="function"){
    for(let y=b;y<=d;y++)for(let x=a;x<=c;x++)
      if(inside(x,y)&&!(inside(x,y-1)&&inside(x+1,y)&&inside(x,y+1)&&inside(x-1,y))){
        g.fillStyle=base(x,y);g.fillRect(x*T-ox-rc,y*T-oy-rc,T+2*rc,T+2*rc);
      }
  }else{g.fillStyle=base;g.fill(rim);}
  for(let y=b;y<=d;y++)for(let x=a;x<=c;x++)
    if(inside(x,y)&&!(inside(x,y-1)&&inside(x+1,y)&&inside(x,y+1)&&inside(x-1,y)))tile(x,y,x*T-ox,y*T-oy);
  g.restore();
}
/* the face a terrace stands on: under every southern edge. It ends square
   where the land steps back a tile (HANG). */
function faces(inside,a,b,c,d,ox,oy,lip,which){
  const p=new Path2D();
  let any=false;
  const ok=which||(()=>true);
  for(let y=b;y<=d;y++)for(let x=a;x<=c;x++){
    if(!inside(x,y)||inside(x,y+1)||!ok(x,y))continue;
    const px=x*T-ox, py=y*T-oy;
    any=true;
    const e=inside(x+1,y), w=inside(x-1,y);
    /* tall enough to reach up behind the rounded corner of the top */
    rrect(p,px,py+T-lip-R,px+T+(e?.5:0),py+T,0,0,e?0:R,w?0:R);
  }
  return any?p:null;
}
function bake(g,cx,cy){bakeBox(g,cx*CHUNK,cy*CHUNK,CHUNK,CHUNK);}
/* Any box of tiles, NX by NY from (X0,Y0) — a chunk, or a strip of the sea
   just off the map (render.js seaStrip): off the map is water, so the same
   drawing carries a coast's shallows out past the map's edge. */
function bakeBox(g,X0,Y0,NX,NY){
  const ox=X0*T, oy=Y0*T, SW=NX*T, SH=NY*T;
  /* a margin all round: a neighbour's shallows and rounding reach into
     this chunk, and a terrace two rows below it reaches up into it, lifted */
  const a=X0-1, b=Y0-1, c=X0+NX, d=Y0+NY+1;
  g.lineJoin="round";g.lineCap="round";
  let kinds=0;
  for(let y=b;y<=d;y++)for(let x=a;x<=c;x++)kinds|=1<<lv(x,y);

  /* ---- level 0: water ----
     The deep everywhere, then the slope up to the shore (SEA_RAMP): the
     coast's own outline stroked from the widest to the narrowest. The
     outline is taken from two tiles further out than the box, because the
     widest stroke reaches nearly a tile. */
  if(kinds===1){g.fillStyle=INK.deep;g.fillRect(0,0,SW,SH);waterMarks(g,a,b,c,d,ox,oy);return;}
  if(kinds&1){
    g.fillStyle=INK.deep;g.fillRect(0,0,SW,SH);
    const shore=edge(atLeast[1],a-1,b-1,c+1,d+1,ox,oy,0);
    if(shore)for(const [r,q] of SEA_RAMP){g.strokeStyle="rgb("+q+")";g.lineWidth=r*2;g.stroke(shore);}
    waterMarks(g,a,b,c,d,ox,oy);
  }

  /* ---- level 1: everything that is not water ---- */
  terrace(g,atLeast[1],a,b,c,d,ox,oy,0,R,RC,SANDC,(x,y,px,py)=>{
    g.fillStyle=SANDC;g.fillRect(px,py,T+1,T+1);
    if(lv(x,y)===1)sandMarks(g,x,y,px,py);
  });
  /* wet sand: a band just inside the shoreline. Its own line, drawn 3.75px
     in from the coast and 7.5 wide, so it needs no clipping — clipped to
     the terrace's edge tiles it lost its curve wherever a bay turned a
     corner, because the tile in that corner is not an edge tile. A second,
     paler and wider, under it: the reach of the last wave, drying. */
  const damp=edge(atLeast[1],a,b,c,d,ox,oy,-7);
  if(damp){g.strokeStyle="rgba(214,186,124,.42)";g.lineWidth=12;g.stroke(damp);}
  const wet=edge(atLeast[1],a,b,c,d,ox,oy,-3.75);
  if(wet){g.strokeStyle=INK.wet;g.lineWidth=7.5;g.stroke(wet);}

  /* ---- the tiers that stand above the beach: grass, then rock ---- */
  let most=0;
  for(let y=b;y<=d;y++)for(let x=a;x<=c;x++){const t=tier(x,y);if(t>most)most=t;}
  for(let t=2;t<=most;t++)rise(g,t,a,b,c,d,ox,oy);
}
/* ---------------- what lies on the ground ----------------
   All of it is baked with the ground, so it costs a frame nothing, and all
   of it comes from the tile's own hash, so a world looks the same on every
   phone. None of it is a thing: nothing here can be picked, walked into or
   counted, and it stays small and low so it never reads as one. */
/* open water: long soft folds of light, and a darker one here and there */
function waterMarks(g,a,b,c,d,ox,oy){
  g.lineCap="round";
  for(let y=b;y<=d;y++)for(let x=a;x<=c;x++){
    if(lv(x,y)!==0)continue;
    const h1=tileHash(x*5+3,y*3+1), h2=tileHash(x*3+7,y*7+2);
    if(h1>.34)continue;
    const px=x*T-ox+h2*26, py=y*T-oy+8+h1*44, w=12+h2*16;
    g.strokeStyle=h2<.3?"rgba(20,92,160,.13)":"rgba(255,255,255,.11)";g.lineWidth=2.6;
    g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(px+w*.25,py-3.4,px+w*.5,py);g.quadraticCurveTo(px+w*.75,py+3.4,px+w,py);g.stroke();
  }
}
function sandMarks(g,x,y,px,py){
  const h1=tileHash(x,y), h2=tileHash(x*3+1,y), h3=tileHash(x,y*5+2), h4=tileHash(x*7+2,y*3+5);
  /* the wind's ripples, a shade each way */
  g.lineCap="round";g.lineWidth=1.6;
  if(h4<.3){
    const ry=py+8+h2*30, rx=px+4+h3*12, w=20+h1*10;
    g.strokeStyle="rgba(176,140,74,.2)";
    g.beginPath();g.moveTo(rx,ry);g.quadraticCurveTo(rx+w*.3,ry-3,rx+w*.55,ry);g.quadraticCurveTo(rx+w*.8,ry+2.6,rx+w,ry-.6);g.stroke();
    g.strokeStyle="rgba(255,248,222,.5)";
    g.beginPath();g.moveTo(rx+1,ry+2);g.quadraticCurveTo(rx+w*.3,ry-1,rx+w*.55,ry+2);g.quadraticCurveTo(rx+w*.8,ry+4.6,rx+w-1,ry+1.4);g.stroke();
  }
  g.fillStyle=INK.sandSpeck;
  if(h2<.36){dot(g,px+h1*T,py+h2*T,1.6);dot(g,px+h3*T,py+h1*T,1.3);}
  const cx=px+13+h2*22, cy=py+13+h3*22;
  if(h4>.975){                             // a starfish
    g.save();g.translate(cx,cy);g.rotate(h1*6);
    g.fillStyle="rgba(120,84,30,.22)";star5(g,.8,1.4,5.4);g.fill();
    g.fillStyle="#ff9270";star5(g,0,0,5.2);g.fill();
    g.fillStyle="#ffd0b4";g.beginPath();for(let i=0;i<5;i++){const k=i*1.2566-1.57;g.moveTo(Math.cos(k)*2.3+.6,Math.sin(k)*2.3);g.arc(Math.cos(k)*2.3,Math.sin(k)*2.3,.6,0,7);}g.fill();
    g.restore();
  }else if(h4>.945){                       // a shell
    g.fillStyle="rgba(120,84,30,.22)";g.beginPath();g.ellipse(cx+1,cy+2.2,4.2,2,0,0,7);g.fill();
    g.fillStyle=h1<.5?"#fff3ea":"#ffd9dc";
    g.beginPath();g.moveTo(cx-4,cy+.6);g.quadraticCurveTo(cx-4,cy-4.4,cx,cy-4.4);g.quadraticCurveTo(cx+4,cy-4.4,cx+4,cy+.6);g.lineTo(cx,cy+2.6);g.closePath();g.fill();
    g.strokeStyle="rgba(190,120,110,.5)";g.lineWidth=.8;g.beginPath();
    for(const k of [-2,0,2]){g.moveTo(cx,cy+2.2);g.lineTo(cx+k*1.1,cy-3.4);}g.stroke();
  }else if(h4>.9)pebble(g,cx,cy,2.6+h1*1.4,"#d2c3a2","#f0e6cb");
}
function dot(g,x,y,r){g.beginPath();g.arc(x,y,r,0,7);g.fill();}
function star5(g,x,y,r){
  g.beginPath();
  for(let i=0;i<10;i++){const k=i*.62832-1.5708,q=i&1?r*.46:r;i?g.lineTo(x+Math.cos(k)*q,y+Math.sin(k)*q):g.moveTo(x+Math.cos(k)*q,y+Math.sin(k)*q);}
  g.closePath();
}
function pebble(g,x,y,r,c,hi){
  g.fillStyle="rgba(40,34,20,.2)";g.beginPath();g.ellipse(x+r*.35,y+r*.5,r*1.1,r*.6,0,0,7);g.fill();
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,r*.74,-.2,0,7);g.fill();
  g.fillStyle=hi;g.beginPath();g.ellipse(x-r*.26,y-r*.26,r*.48,r*.26,-.3,0,7);g.fill();
}
/* a tuft: three blades from one foot, the middle one lit */
function tuft(g,x,y,k,lean){
  g.lineCap="round";
  g.strokeStyle="rgba(44,112,30,.5)";g.lineWidth=1.7*k;
  g.beginPath();
  g.moveTo(x-1.4*k,y);g.quadraticCurveTo(x-2.4*k,y-3*k,x-4.6*k+lean,y-4.6*k);
  g.moveTo(x+1.4*k,y);g.quadraticCurveTo(x+2.4*k,y-3*k,x+4.4*k+lean,y-4.2*k);
  g.stroke();
  g.strokeStyle="rgba(196,238,130,.75)";g.lineWidth=1.6*k;
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+.2*k,y-4*k,x+lean*1.2,y-6.8*k);g.stroke();
}
const PETALS=["#ffffff","#ffffff","#ffe066","#ff9ec4","#c9b4ff"];
function bloom(g,x,y,c,r){
  g.fillStyle="rgba(34,90,24,.3)";g.beginPath();g.ellipse(x+.8,y+1.6,r*1.5,r*.8,0,0,7);g.fill();
  g.fillStyle=c;g.beginPath();
  for(let i=0;i<5;i++){const k=i*1.2566-1.57,qx=x+Math.cos(k)*r,qy=y+Math.sin(k)*r;g.moveTo(qx+r*.72,qy);g.arc(qx,qy,r*.72,0,7);}
  g.fill();
  g.fillStyle=c==="#ffe066"?"#e8902c":"#ffc93c";g.beginPath();g.arc(x,y,r*.6,0,7);g.fill();
}
/* The path worn between the chest, the front door and the market: the first
   thing the world says about how it is used. The three never move and the
   meadow round them is always level grass (world.js), so it is baked into
   the ground like everything else here. Thin enough that the grid still
   shows through it. */
function homePath(g,ox,oy){
  const hx=homePos.x*T-ox, hy=homePos.y*T-oy;
  if(hx+4*T<0||hy+3*T<0||hx-3*T>CHUNK*T+T||hy-2*T>CHUNK*T+T)return;
  g.save();g.lineCap="round";g.lineJoin="round";
  const way=()=>{
    g.beginPath();g.moveTo(hx-1.5*T,hy+.98*T);
    g.bezierCurveTo(hx-.9*T,hy+1.5*T,hx-.1*T,hy+1.36*T,hx+.5*T,hy+1.42*T);
    g.bezierCurveTo(hx+1.2*T,hy+1.5*T,hx+1.9*T,hy+1.5*T,hx+2.5*T,hy+.98*T);
    g.moveTo(hx+.5*T,hy+.96*T);g.lineTo(hx+.5*T,hy+1.42*T);
  };
  g.strokeStyle="rgba(92,120,40,.3)";g.lineWidth=27;way();g.stroke();
  g.strokeStyle="rgba(205,170,112,.62)";g.lineWidth=22;way();g.stroke();
  g.strokeStyle="rgba(233,206,150,.55)";g.lineWidth=12;way();g.stroke();
  /* grass creeping in at its edges, and the stones feet have turned up */
  for(let i=0;i<15;i++){
    const u=i/14, x=hx-1.5*T+u*4*T, y=hy+(1+.44*Math.sin(Math.PI*Math.min(1,Math.max(0,u*1.02))))*T;
    const h=tileHash(i*7+1,5), k=tileHash(i*3+2,9);
    if(i%3===0)tuft(g,x,y+(h<.5?-9:14),.8+k*.3,(k-.5)*3);
    else pebble(g,x+k*8-4,y+(h-.5)*13,1.7+k*1.5,"#c0a378","#eedfbd");
  }
  g.restore();
}
/* what a tile's top is painted with: the grid a child counts on, the same
   three greens or greys tile by tile, and what grows on it */
function paintTile(g,x,y,px,py){
  const l=lv(x,y), h1=tileHash(x,y), h2=tileHash(x*3+1,y), h3=tileHash(x,y*5+2), h4=tileHash(x*7+2,y*3+5);
  if(l===3){
    g.fillStyle=ROCKC[(x*31+y*17)%3];
    g.fillRect(px,py,T+1,T+1);
    /* here and there a slab of the bedrock shows, lit along its top and
       shaded along its foot; no two alike, and most tiles have none */
    if(h2<.2){
      const n=5+(h1*2|0), cx=px+15+h3*18, cy=py+15+h4*18, r=8+h1*6;
      const P=[];for(let i=0;i<n;i++){const k=i/n*6.283+h3*2, q=r*(.72+.4*tileHash(x*9+i,y*5+i*3));P.push([cx+Math.cos(k)*q*1.25,cy+Math.sin(k)*q*.7]);}
      g.lineCap="round";g.lineJoin="round";
      g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]+1.6):g.moveTo(p[0],p[1]+1.6));g.closePath();
      g.fillStyle="rgba(66,68,92,.24)";g.fill();
      g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();
      g.fillStyle=h4<.5?"#bdbdc9":"#b2b2c0";g.fill();
      g.strokeStyle="rgba(255,255,255,.3)";g.lineWidth=1.2;g.beginPath();
      let on=false;P.concat([P[0]]).forEach((p,i,A)=>{const up=i&&(p[1]+A[i-1][1])/2<cy-1;if(up){if(!on)g.moveTo(A[i-1][0],A[i-1][1]);g.lineTo(p[0],p[1]);}on=up;});
      g.stroke();
    }else if(h2>.9){                       // a crack
      g.strokeStyle="rgba(70,72,96,.3)";g.lineWidth=1.3;g.lineCap="round";g.lineJoin="round";
      const qx=px+10+h1*22, qy=py+8+h3*10;
      g.beginPath();g.moveTo(qx,qy);g.lineTo(qx+5-h4*4,qy+7);g.lineTo(qx+3+h4*5,qy+14);g.lineTo(qx+8+h1*5,qy+20);g.stroke();
      g.beginPath();g.moveTo(qx+4-h4*3,qy+7.6);g.lineTo(qx-3,qy+12);g.stroke();
    }
    if(h4>.93){                            // moss, where the wet stays
      g.fillStyle="rgba(112,168,72,.6)";
      g.beginPath();g.ellipse(px+12+h2*22,py+34,7,3.6,.2,0,7);g.ellipse(px+18+h2*22,py+32,4.4,2.6,0,0,7);g.fill();
    }else if(h4<.07)pebble(g,px+12+h3*24,py+36,2.8+h1*1.6,"#8d8fa2","#c9ccda");
    return;
  }
  g.fillStyle=green(x,y);
  g.fillRect(px,py,T+1,T+1);
  if(!toneN)makeTone();
  /* the patch it is in, corner by corner so it runs on into the next tile */
  const v=toneN(x,y);
  if(Math.abs(v)>.02){
    g.fillStyle=v>0?"rgba(236,240,96,"+Math.min(.13,v*.42).toFixed(3)+")":"rgba(20,120,84,"+Math.min(.12,-v*.4).toFixed(3)+")";
    g.fillRect(px,py,T+1,T+1);
  }
  /* MOST TILES ARE BARE (v272). v271 put blades and a tuft on nearly every
     one and scattered flowers between them, and the meadow was the busiest
     thing on the screen. A tuft on one tile in six; the flowers in a few
     beds, close together, with clean grass between one bed and the next. */
  const f=bloomN(x,y);
  if(h4<.17&&f<=BED)tuft(g,px+8+h2*30,py+14+h1*28,.85+h3*.35,(h1-.5)*3);
  if(f>BED){
    const n=f>BED+.05?4:2, col=PETALS[Math.floor(tileHash((x>>2)+91,(y>>2)+17)*PETALS.length)];
    for(let i=0;i<n;i++){
      const u=tileHash(x*11+i*5,y*13+i), w=tileHash(x*17+i,y*7+i*3);
      bloom(g,px+7+u*34,py+7+w*34,u<.2?"#ffffff":col,1.5+w*.6);
    }
  }else if(h2>.975)pebble(g,px+10+h1*28,py+12+h3*26,2.2+h4*1.2,"#a5a99a","#dfe2d2");
}
/* Grass growing out over a terrace's northern, eastern and western sides:
   short tongues, like the longer ones that hang over its southern bank.
   Never round a corner — the rim alone turns those. */
function fringe(inside,a,b,c,d,ox,oy,which){
  const p=new Path2D();let any=false;
  for(let y=b;y<=d;y++)for(let x=a;x<=c;x++){
    if(!inside(x,y)||!which(x,y))continue;
    const px=x*T-ox, py=y*T-oy;
    for(const k of [0,1,3]){
      const ax=k===0?1:0, ay=1-ax, qx=SIDES[k][2], qy=SIDES[k][3];
      if(inside(x+qx,y+qy))continue;
      const sx=px+(k===1?T:0), sy=py;
      const from=inside(x-ax,y-ay)?(inside(x-ax+qx,y-ay+qy)?RC:0):R;
      const to=T-(inside(x+ax,y+ay)?(inside(x+ax+qx,y+ay+qy)?RC:0):R);
      const at=(u,v)=>[sx+ax*u+qx*v,sy+ay*u+qy*v];
      for(let i=0,u=from;u<to-2;i++){
        const h=tileHash(x*13+i*3+k,y*17+i), w=Math.min(to-u,4.4+h*4.4), l=.8+tileHash(x*7+i,y*31+i*5+k)*2.6;
        any=true;
        p.moveTo(...at(u,-1));p.lineTo(...at(u+w,-1));p.lineTo(...at(u+w,0));
        p.quadraticCurveTo(...at(u+w*.92,l),...at(u+w*.5,l));p.quadraticCurveTo(...at(u+w*.08,l),...at(u,0));p.closePath();
        u+=w;
      }
    }
  }
  return any?p:null;
}
/* One tier, standing on the one below it: first the shade it throws on
   the lower ground, then the face it stands on, then its top, lifted. */
function rise(g,t,a,b,c,d,ox,oy){
  const inside=above[t], lo=hgt(t-1), hi=hgt(t), dh=hi-lo;
  if(dh<=0)return;
  /* what a tile stands on is its own kind: soil under grass and a hill,
     stone under rock — one tier can hold both */
  const rocky=(x,y)=>lv(x,y)===3;
  /* 1. the shade, south and east of its foot, soft. Only the tiles that can
     throw a shade anyone sees: one with lower ground east, south or
     south-east of it. The path is drawn far off and only its blurred
     shadow lands here — a blur is the one soft edge a canvas gives for free. */
  const sh=new Path2D();let anyS=false;
  for(let y=b;y<=d;y++)for(let x=a;x<=c;x++){
    if(!inside(x,y))continue;
    const e=inside(x+1,y), s=inside(x,y+1), n=inside(x,y-1), w=inside(x-1,y);
    if(e&&s&&inside(x+1,y+1))continue;
    anyS=true;
    const px=x*T-ox, py=y*T-oy;
    rrect(sh,px,py,px+T,py+T,(!n&&!w)?R:0,(!n&&!e)?R:0,(!s&&!e)?R:0,(!s&&!w)?R:0);
  }
  if(anyS){
    const k=g.getTransform().a||1, FAR=4000;
    g.save();
    g.shadowColor=INK.cast;g.shadowBlur=dh*SHADE[2]*k;
    g.shadowOffsetX=(FAR+dh*SHADE[0])*k;g.shadowOffsetY=dh*SHADE[1]*k;
    g.translate(-FAR,-lo);
    g.fillStyle="#000";g.fill(sh);
    g.restore();
  }
  /* A hill is as green as what it stands on, so its cast shade alone left
     its north and west with nothing: the grass at its foot is a little
     darker all the way round, which is what tells the eye which of two
     lawns is the lower one. */
  const hill=t===3?(x,y)=>!rocky(x,y):null;
  if(hill){
    const p=new Path2D();let any=false;
    for(let y=b;y<=d;y++)for(let x=a;x<=c;x++){
      if(!inside(x,y)||!hill(x,y))continue;
      const e=inside(x+1,y), s=inside(x,y+1), n=inside(x,y-1), w=inside(x-1,y);
      if(e&&s&&n&&w)continue;
      any=true;
      const px=x*T-ox, py=y*T-oy;
      rrect(p,px,py,px+T,py+T,(!n&&!w)?R:0,(!n&&!e)?R:0,(!s&&!e)?R:0,(!s&&!w)?R:0);
    }
    if(any){
      const k=g.getTransform().a||1, FAR=4000;
      g.save();
      g.shadowColor=INK.foot;g.shadowBlur=14*k;g.shadowOffsetX=FAR*k;g.shadowOffsetY=0;
      g.translate(-FAR,-hi);
      g.fillStyle="#000";g.fill(p);
      g.restore();
    }
  }
  /* 2. the face: soil under grass, stone under rock. Lit along its top,
     layered, darker at its foot. */
  for(const stone of [false,true]){
  const f=faces(inside,a,b,c,d,ox,oy,dh,stone?rocky:(x,y)=>!rocky(x,y));
  if(f){
    g.save();g.translate(0,-lo);
    g.fillStyle=stone?INK.stone:INK.soil;g.fill(f);
    g.save();g.clip(f);
    for(let y=b;y<=d;y++)for(let x=a;x<=c;x++){
      if(!inside(x,y)||inside(x,y+1)||rocky(x,y)!==stone)continue;
      const px=x*T-ox, y1=y*T-oy+T, y0=y1-dh, h1=tileHash(x,y+7), h2=tileHash(x+5,y);
      if(stone){
        /* natural rock, not masonry: lit at the top and darker toward its
           foot, a ledge that wanders across the whole cliff (drawn from
           world x, so it runs on from one tile into the next), and a few
           cracks running down */
        const gr=g.createLinearGradient(0,y0,0,y1);
        gr.addColorStop(0,INK.stoneTop);gr.addColorStop(.5,INK.stone);gr.addColorStop(1,INK.stoneLow);
        g.fillStyle=gr;g.fillRect(px,y0,T+1,dh+1);
        g.strokeStyle=INK.stoneLine;g.lineWidth=1.5;g.beginPath();
        for(let i=0;i<=6;i++){
          const wx=x*T+i*8, ly=y0+dh*(.46+.13*Math.sin(wx/23)+.06*Math.sin(wx/7.3));
          i?g.lineTo(px+i*8,ly):g.moveTo(px,ly);
        }
        for(let i=0;i<2;i++){
          const h=tileHash(x*7+i,y*3+1), cx0=px+5+h*(T-10), k=(tileHash(x+i,y*11)-.5);
          g.moveTo(cx0,y0+2);g.lineTo(cx0+k*7,y0+dh*.42);g.lineTo(cx0+k*3+2,y0+dh*.78);
        }
        g.stroke();
        g.fillStyle="rgba(255,255,255,.16)";
        g.fillRect(px,y0+dh*(.5+.13*Math.sin((x*T+24)/23)),T+1,1.2);
        g.fillStyle=INK.stoneDark;g.fillRect(px,y1-3,T+1,3);
      }else{
        /* soil: dark right under the turf, a seam of earth, a pebble or a
           root, and a darker foot */
        g.fillStyle=INK.soilDark;g.globalAlpha=.55;g.fillRect(px,y0,T+1,2.5);g.globalAlpha=1;
        g.strokeStyle=INK.soilLine;g.lineWidth=1.4;g.beginPath();
        for(let i=0;i<=6;i++){
          const wx=x*T+i*8, ly=y0+dh*(.5+.1*Math.sin(wx/19));
          i?g.lineTo(px+i*8,ly):g.moveTo(px,ly);
        }
        g.stroke();
        g.fillStyle=INK.soilTop;
        g.beginPath();g.ellipse(px+6+h1*34,y0+dh*.72,2.6,1.6,0,0,7);g.ellipse(px+4+h2*38,y0+dh*.3,1.8,1.2,0,0,7);g.fill();
        if(h1>.55){
          g.strokeStyle=INK.soilDark;g.lineWidth=1.2;g.beginPath();
          const rx=px+8+h2*30;g.moveTo(rx,y0+2);g.quadraticCurveTo(rx+3,y0+dh*.3,rx+1,y0+dh*.45);g.stroke();
        }
        g.fillStyle=INK.soilLow;g.fillRect(px,y1-4,T+1,4);
      }
    }
    g.restore();
    g.restore();
  }
  }
  /* 3. the top, lifted */
  g.save();g.translate(0,-hi);
  terrace(g,inside,a,b,c,d,ox,oy,0,R,RC,(x,y)=>rocky(x,y)?ROCKC[0]:(t===3?HILLG:GRASS)[0],(x,y,px,py)=>paintTile(g,x,y,px,py),HANG);
  if(t===2)homePath(g,ox,oy);
  /* its edges in the sun: lit where it faces north and west, a darker rim
     where it ends above its face, so it reads as a thing with an edge and
     not a colour that stops */
  const litE=edge(inside,a,b,c,d,ox,oy,-1.4,R,RC,0b1001,HANG&&1.2,hill&&rocky);
  if(litE){g.strokeStyle=INK.lit;g.lineWidth=2.4;g.stroke(litE);}
  const dark=edge(inside,a,b,c,d,ox,oy,-1.2,R,RC,0b0010,HANG&&1.3);
  if(dark){g.strokeStyle=t<4?INK.turf:"rgba(30,36,40,.3)";g.lineWidth=2.6;g.stroke(dark);}
  /* a hill's other three sides end in the same turf as its southern one: a
     darker rim with grass growing out over it, not a pale ruled line */
  if(hill){
    const rim=edge(inside,a,b,c,d,ox,oy,-1.2,R,RC,0b1101,HANG&&1.3,hill);
    if(rim){g.strokeStyle=INK.turf;g.lineWidth=2.6;g.stroke(rim);}
    const fr=fringe(inside,a,b,c,d,ox,oy,hill);
    if(fr){g.fillStyle=INK.turf;g.fill(fr);}
  }
  /* the turf hangs over its bank in tongues of its own green, longer and
     shorter, so the edge is grass and not a ruled line. Never by a corner:
     where the face ends square (HANG) the last few pixels stay bare. */
  if(t<4){
    const lip=new Path2D();let anyL=false;
    for(let y=b;y<=d;y++)for(let x=a;x<=c;x++){
      if(!inside(x,y)||inside(x,y+1)||rocky(x,y))continue;
      const px=x*T-ox, py=y*T-oy+T-.6;
      const x0=px+(inside(x-1,y)&&!inside(x-1,y+1)?0:9), x1=px+T-(inside(x+1,y)&&!inside(x+1,y+1)?0:9);
      for(let i=0,q=x0;q<x1-2;i++){
        const h=tileHash(x*19+i*3,y*23+i), w=Math.min(x1-q,4.6+h*4.2), l=1.6+tileHash(x*5+i,y*29+i*7)*3.6;
        anyL=true;
        lip.moveTo(q,py-1.4);lip.lineTo(q+w,py-1.4);lip.lineTo(q+w,py);
        lip.quadraticCurveTo(q+w*.92,py+l,q+w*.5,py+l);lip.quadraticCurveTo(q+w*.08,py+l,q,py);lip.closePath();
        q+=w;
      }
    }
    if(anyL){
      g.save();g.translate(0,1.3);g.fillStyle="rgba(52,34,12,.3)";g.fill(lip);g.restore();
      g.fillStyle=INK.turf;g.fill(lip);
    }
  }
  g.restore();
}

/* One tile of a level's board: the same grass as the world's, without the
   patches of tone — a board is counted harder than a map, so its greens
   are the bare three. `h(x,y)` is the board's own hash: a level looks the
   same whatever the world's seed. Drawn at 48 to the tile; the caller scales. */
function turf(g,x,y,h){
  const h1=h(x,y), h2=h(x*3+1,y), h3=h(x,y*5+2), h4=h(x*7+2,y*3+5);
  g.fillStyle=GRASS[(x*31+y*17)%3];g.fillRect(0,0,T+1,T+1);
  if(h4<.2)tuft(g,8+h2*30,16+h1*26,.85+h3*.3,(h1-.5)*3);
  else if(h2>.95)bloom(g,9+h1*30,9+h3*30,h3<.5?"#ffffff":"#ffe066",1.5);
}

/* ---------------- the foam ----------------
   Two rings a few pixels off every coast. They are kept per chunk as
   outlines and stroked each frame; one is bright while the other is
   faint, and they change places — which reads as water lapping at the
   shore, for the price of two strokes a chunk. */
const coasts=new Map();
function coast(cx,cy){
  const k=cx+"_"+cy;
  let c=coasts.get(k);
  if(c!==undefined)return c;
  const X0=cx*CHUNK, Y0=cy*CHUNK;
  const near=edge(atLeast[1],X0,Y0,X0+CHUNK-1,Y0+CHUNK-1,0,0,3.5);
  c=near?{near,far:edge(atLeast[1],X0,Y0,X0+CHUNK-1,Y0+CHUNK-1,0,0,9.5)}:null;
  coasts.set(k,c);
  return c;
}
function foam(ctx,cx0,cy0,cx1,cy1,t){
  const still=calm();
  const ph=still?.6:t/1300;
  const a1=.34+.26*Math.sin(ph), a2=.20+.18*Math.sin(ph+2.4);
  ctx.save();
  ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#fff";
  for(let cy=cy0;cy<=cy1;cy++)for(let cx=cx0;cx<=cx1;cx++){
    const c=coast(cx,cy);if(!c)continue;
    ctx.setLineDash([]);
    ctx.globalAlpha=a1;ctx.lineWidth=2.4;ctx.stroke(c.near);
    /* the outer ring is broken and drifts along the shore: foam, not a contour */
    ctx.setLineDash([15,11]);ctx.lineDashOffset=still?0:-t/160;
    ctx.globalAlpha=a2;ctx.lineWidth=1.8;ctx.stroke(c.far);
  }
  ctx.setLineDash([]);
  ctx.restore();
}
let calmAt=0, calmIs=false;
function calm(){
  const n=Date.now();
  if(n-calmAt>2000){
    calmAt=n;
    try{calmIs=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(_){calmIs=false;}
  }
  return calmIs;
}

window.CC_LAND={turf,green,bake,bakeBox,foam,calm,level:lv,tier,lift,hills:true,SEA:INK.deep,reset(){coasts.clear();tiers=null;toneN=bloomN=null;},
  /* for the suite: the shapes themselves */
  _area:area,_edge:edge,R,RC,TIER_H,TIER_HILLS};
})();
