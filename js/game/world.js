"use strict";
/* ---------------- world generation ---------------- */
function noiseFn(rnd,cell){
  const gw=Math.floor(W/cell)+3, gh=Math.floor(H/cell)+3;
  const v=new Float32Array(gw*gh); for(let i=0;i<v.length;i++)v[i]=rnd();
  return (x,y)=>{
    const fx=x/cell, fy=y/cell, x0=Math.floor(fx), y0=Math.floor(fy);
    const tx=fx-x0, ty=fy-y0, sx=tx*tx*(3-2*tx), sy=ty*ty*(3-2*ty);
    const a=v[y0*gw+x0], b=v[y0*gw+x0+1], c=v[(y0+1)*gw+x0], d=v[(y0+1)*gw+x0+1];
    return a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy;
  };
}
/* The height the land is cut from. The points of its net that the first map
   had are drawn in the first map's own order, and those round them from
   somewhere else, so the land a player knows is where it was and simply goes
   on. x and y count from the first map's corner. */
function landNoise(rnd,out,cell){
  const g=Math.floor(MAP0/cell)+3, a=Math.ceil(RIM/cell), n=g+2*a, v=new Float32Array(n*n);
  const first=(x,y)=>x>=a&&y>=a&&x<a+g&&y<a+g;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(first(x,y))v[y*n+x]=rnd();
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!first(x,y))v[y*n+x]=out();
  return (x,y)=>{
    const fx=x/cell, fy=y/cell, x0=Math.floor(fx), y0=Math.floor(fy), i=(y0+a)*n+x0+a;
    const tx=fx-x0, ty=fy-y0, sx=tx*tx*(3-2*tx), sy=ty*ty*(3-2*ty);
    const p=v[i], q=v[i+1], r=v[i+n], s=v[i+n+1];
    return p+(q-p)*sx+(r-p)*sy+(p-q-r+s)*sx*sy;
  };
}
const inMap0=(x,y)=>x>=RIM&&y>=RIM&&x<RIM+MAP0&&y<RIM+MAP0;
/* The green: open, level grass in the middle of the map, where nothing of the
   world grows, so that the town stands where the player wants it. Before it
   (v295) three places in four round the house would not take a building:
   water, a rock, a step in the ground. 14 tiles to each side of the house, 3
   behind it, 16 before it, its corners rounded.
   The house is at its northern side, and right behind the house is the wood
   (WOOD: as far to each side, as deep), where more trees grow than elsewhere.
   They stand for those that stood where the green is: the first robots live
   off the trees by the house, and a green all round it doubled their way. */
const GREEN={side:14,up:3,down:16}, WOOD={side:8,deep:7};
function onGreen(x,y){
  const dx=(x-homePos.x)/(GREEN.side+.5), dy=(y-homePos.y-(GREEN.down-GREEN.up)/2)/((GREEN.down+GREEN.up+1)/2);
  return dx*dx*dx*dx+dy*dy*dy*dy<=1;
}
function inWood(x,y){
  const up=homePos.y-GREEN.up-y;
  return up>0&&up<=WOOD.deep&&Math.abs(x-homePos.x)<=WOOD.side;
}
function buildTerrain(){
  const rnd=mulberry32(seed), out=mulberry32(seed^0x3c9d);
  const n1=landNoise(rnd,out,11), n2=landNoise(rnd,out,5);
  terrain=new Uint8Array(W*H);
  /* the height itself, kept: the picture lifts the highest grass into hills
     and the highest rock into peaks (terrain.js). The rules never read it. */
  terrainN=new Float32Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const n=.62*n1(x-RIM,y-RIM)+.38*n2(x-RIM,y-RIM);
    terrainN[key(x,y)]=n;
    terrain[key(x,y)] = n<.34?T_WATER : n<.40?T_SAND : n<.70?T_GRASS : T_ROCKY;
  }
  homePos={x:W>>1,y:H>>1}; marketPos={x:(W>>1)+2,y:H>>1};
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    if(!onGreen(x,y))continue;
    terrain[key(x,y)]=T_GRASS;
    /* a lake beside it has its beach outside it */
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)
      if(terrain[key(x+dx,y+dy)]===T_WATER)terrain[key(x+dx,y+dy)]=T_SAND;
  }
  terrainSteps();
  /* the ground is drawn once and kept; a new seed makes every kept piece wrong */
  if(typeof terrainReset==="function")terrainReset();
}
/* One step at a time. The ground is drawn as terraces (terrain.js), water <
   sand < grass < rock, and where the noise was steep two of them touched:
   grass straight into a lake, rock onto a beach, a meadow cut off by the sea
   at the map's edge. A drop of two terraces at once read as a mistake. So no
   two tiles that touch, corners included, differ by more than one level, and
   the sea outside the map counts as water. Three passes, each of which keeps
   what the passes before it made true:

     1. the edge: the outer ring is at most sand, the next at most grass
        (this is the only place rock is lowered);
     2. round rock: it never moves, because its nodes are what a mine is
        for — a tile next to rock is at least grass, two away at least sand;
     3. beaches: grass touching water becomes sand. After pass 2 no water is
        within two tiles of rock, so this never puts sand against rock.

   A pure function of the seed, like everything else here: a save keeps its
   objects and rebuilds the ground, so every device draws the same world. */
function terrainSteps(){
  const at=(x,y)=>terrain[key(x,y)];
  // 1. the edge
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const d=Math.min(x,y,W-1-x,H-1-y);
    if(d<2)terrain[key(x,y)]=Math.min(at(x,y),d+1);
  }
  // 2. round rock
  const rock=[];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(at(x,y)===T_ROCKY)rock.push(x,y);
  for(let i=0;i<rock.length;i+=2){
    const rx=rock[i], ry=rock[i+1];
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
      const x=rx+dx, y=ry+dy; if(x<0||y<0||x>=W||y>=H)continue;
      const need=Math.max(Math.abs(dx),Math.abs(dy))<=1?T_GRASS:T_SAND;
      if(at(x,y)<need)terrain[key(x,y)]=need;
    }
  }
  // 3. beaches
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    if(at(x,y)!==T_GRASS)continue;
    wet: for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const nx=x+dx, ny=y+dy;
      if(nx>=0&&ny>=0&&nx<W&&ny<H&&at(nx,ny)===T_WATER){terrain[key(x,y)]=T_SAND;break wet;}
    }
  }
}

/* What the seed itself puts in the world: trees, flowers and the rock, iron
   and crystal nodes. A node is mined and comes back on the same tile, so this
   is also the full list of tiles where a node may ever stand — see worldTidy. */
/* each tile with the number the seed gave it: the first map in its own order,
   then the land round it (landNoise). Nothing grows round the house itself. */
function seedTiles(fn){
  const r1=mulberry32(seed^0x9e37), r2=mulberry32(seed^0x6b1d);
  const each=(first,rnd)=>{
    for(let y=0;y<H;y++)for(let x=0;x<W;x++)
      if(inMap0(x,y)===first&&!(Math.abs(x-homePos.x)<=3&&Math.abs(y-homePos.y)<=3))fn(x,y,rnd());
  };
  each(true,r1); each(false,r2);
}
function baseObjects(){
  const objects=new Map();
  seedTiles((x,y,r)=>{
    if(onGreen(x,y))return;
    const t=terrain[key(x,y)];
    if(t===T_GRASS){
      if(r<(inWood(x,y)?WOOD_R:TREE_R))objects.set(key(x,y),{type:"tree",stage:2});
      else if(r<FLOWER_R)objects.set(key(x,y),{type:"flower"});
    }else if(t===T_ROCKY){
      if(r<.16)objects.set(key(x,y),{type:"rock"});
      else if(r<.24)objects.set(key(x,y),{type:"iron"});
      else if(r<.255)objects.set(key(x,y),{type:"crystal"});
    }
  });
  return objects;
}
const TREE_R=.13, FLOWER_R=.17, WOOD_R=.24;
/* A world from before v295, opened for the first time on the bigger map: its
   green is cleared of what the seed had put there (what a player planted or
   built there stays, and worldTidy takes the rocks), a treasure on it is hidden
   again further out, a bridge that stands on dry land now gives its stone back,
   and the new land all round is planted. */
function worldGrow(){
  const wild=new Set();
  seedTiles((x,y,r)=>{if(r<FLOWER_R&&onGreen(x,y))wild.add(key(x,y));});
  for(const k of wild){const o=objects.get(k);if(o&&(o.type==="tree"||o.type==="flower"))objects.delete(k);}
  respawnQ=respawnQ.filter(e=>!(e.type==="tree"&&wild.has(key(e.x,e.y))));
  for(const [k,o] of [...objects])if(o.type==="bridge"&&terrain[k]!==T_WATER){objects.delete(k);stash.stone+=2;}
  for(const [k,o] of baseObjects())if(!inMap0(k%W,(k/W)|0)&&!objects.has(k))objects.set(k,o);
  const rnd=mulberry32(seed^0xabcd);
  for(const [k,o] of [...objects]){
    if(o.type!=="gift"||!onGreen(k%W,(k/W)|0))continue;
    for(let i=0;i<800;i++){
      const x=2+Math.floor(rnd()*(W-4)), y=2+Math.floor(rnd()*(H-4)), to=key(x,y);
      if(inMap0(x,y)||terrain[to]===T_WATER||objects.has(to))continue;
      objects.delete(k);objects.set(to,o);break;
    }
  }
}
function genObjects(){
  objects=baseObjects();
  objects.set(key(homePos.x,homePos.y),{type:"home"});
  objects.set(key(marketPos.x,marketPos.y),{type:"market"});
  objects.set(key(homePos.x-2,homePos.y),{type:"chest"});
  // hidden treasure far from home rewards explorers
  const rnd2=mulberry32(seed^0xabcd);
  let placed=0,tries=0;
  while(placed<10&&tries++<800){
    const x=2+Math.floor(rnd2()*(W-4)), y=2+Math.floor(rnd2()*(H-4));
    if(Math.abs(x-homePos.x)+Math.abs(y-homePos.y)>18&&!onGreen(x,y)&&terrain[key(x,y)]!==T_WATER&&!objects.has(key(x,y))){
      objects.set(key(x,y),{type:"gift"});placed++;
    }
  }
}
/* What a new world has to have, on foot from where the first robot stands: how
   many of each, and within how many steps. Any seed used to do. One in 450 put
   the home on an island with not a tree and not a rock on it, where "send your
   robot for wood" is a step nobody can take, and one in seventy had its nearest
   stone over thirty steps away. Four seeds in five have all of this, so
   newGame (boot.js) rarely looks twice. A saved world keeps its own seed. */
const WORLD_HAS={tree:[8,12],rock:[6,24],iron:[4,30],crystal:[2,50]};
function worldFits(){
  const left={}, far={}, need=Object.keys(WORLD_HAS), last=Math.max(...need.map(t=>WORLD_HAS[t][1]));
  for(const t of need)[left[t],far[t]]=WORLD_HAS[t];
  const start=key(homePos.x-1,homePos.y+1), seen=new Uint8Array(W*H), q=[start], at=[0];
  seen[start]=1;
  for(let h=0;h<q.length&&at[h]<=last;h++){
    const x=q[h]%W, y=(q[h]/W)|0;
    for(let d=0;d<4;d++){
      const nx=x+DX[d], ny=y+DY[d];
      if(!inB(nx,ny)||seen[key(nx,ny)])continue;
      const k=key(nx,ny), o=objects.get(k);
      seen[k]=1;
      if(o&&left[o.type]>0&&at[h]<=far[o.type]&&!--left[o.type]&&need.every(t=>left[t]<1))return true;
      if(canWalk(nx,ny)){q.push(k);at.push(at[h]+1);}
    }
  }
  return false;
}
function genAnimals(){
  const rnd=mulberry32(seed^0x51f1);
  animals=[]; const kinds=["🐰","🐑","🐰","🦆","🐿️"];
  let tries=0;
  while(animals.length<16&&tries++<600){
    const x=1+Math.floor(rnd()*(W-2)), y=1+Math.floor(rnd()*(H-2));
    if(terrain[key(x,y)]===T_GRASS&&!objects.has(key(x,y)))
      animals.push({x,y,rx:x,ry:y,em:kinds[animals.length%kinds.length],next:rnd()*2000});
  }
}
/* A 💎 rich seam is a visit, not a feature: it sinks away when its event
   ends. Two ways it used to stay for good, and the world near home slowly
   filled with stone until a robot could not take a step:
   - the event is not saved, so a seam up when the game closed (every update
     reloads it) never got its ending, and its nodes stayed;
   - a seam node that was mined went on the respawn queue like any other, and
     came back as a plain, permanent node.
   Both are closed at the source (hitNode, applySave). This also heals a world
   that already filled up: any rock, iron or crystal on a tile where the seed
   never put one — standing, or waiting to come back — is removed. */
const NODE_TYPES={rock:1,iron:1,crystal:1};
function worldTidy(){
  const base=baseObjects();
  const stray=(k,type)=>NODE_TYPES[type]&&!(base.get(k)&&base.get(k).type===type);
  let gone=0;
  for(const [k,o] of [...objects]){
    if(o.lode||stray(k,o.type)){objects.delete(k);gone++;}
  }
  respawnQ=respawnQ.filter(e=>!stray(key(e.x,e.y),e.type));
  /* A node of the world that is neither on the map nor on its way back
     comes back. Until v261 a respawn that found a dropped item on its tile
     was thrown away, so every log a robot put down where a tree had stood
     took that tree off the map for good. Anything else standing there now
     (a chest, a floor, a building) keeps its place. */
  const coming=new Set(respawnQ.map(e=>key(e.x,e.y)));
  for(const [k,o] of base){
    if(!NODE_YIELD[o.type]||coming.has(k))continue;
    const here=objects.get(k);
    if(here&&here.type!=="item")continue;
    respawnQ.push({at:now+2000+Math.random()*NODE_RESPAWN[o.type],x:k%W,y:(k/W)|0,type:o.type});
  }
  /* one building per finished build project: replaying one used to add
     another copy beside home each time (challenges.js mgSuccess) */
  const seenBuild=new Set();
  for(const [k,o] of [...objects]){
    if(o.type!=="proj")continue;
    if(seenBuild.has(o.em)){objects.delete(k);gone++;}else seenBuild.add(o.em);
  }
  return gone;
}
