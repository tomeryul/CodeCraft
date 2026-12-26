"use strict";
/* ---------------- camera & input ---------------- */
const canvas=$("game"), ctx=canvas.getContext("2d");
let cam={x:0,y:0,scale:1}, follow=true, DPR=1, VW=innerWidth, VH=innerHeight;
/* a point the camera glides to while it is not following a robot (the
   village's build card sets it); any drag or pinch lets go of it */
let camAim=null;
let buildMode=false, buildSel=null; // manual (Minecraft-style) build mode — see build.js
// Real screen height: on iOS standalone (black-translucent) innerHeight is the
// SHORT layout viewport; visualViewport.height / 100lvh usually know the true
// size. Take the biggest signal — the canvas is in normal flow, so painting
// past the short viewport down to the physical bottom actually works.
function realVH(){
  let lvh=0;
  try{
    const d=document.createElement("div");
    d.style.cssText="position:absolute;left:0;top:0;width:1px;height:100lvh;visibility:hidden;pointer-events:none;";
    document.body.appendChild(d);lvh=d.getBoundingClientRect().height;d.remove();
  }catch(_){}
  return Math.ceil(Math.max(innerHeight,window.visualViewport?visualViewport.height:0,lvh));
}
function resize(){
  DPR=Math.min(3,window.devicePixelRatio||1);
  VW=innerWidth;VH=realVH();
  canvas.width=VW*DPR;canvas.height=VH*DPR;
  canvas.style.width=VW+"px";canvas.style.height=VH+"px";
  document.documentElement.style.setProperty("--vh",VH+"px"); // splash/shop/celebration overlays match
}
addEventListener("resize",resize);
if(window.visualViewport)visualViewport.addEventListener("resize",resize);
resize();
// the document may be a hair taller than the short viewport — never let it scroll
// (except while the keyboard needs an input in view on the splash)
addEventListener("scroll",()=>{
  const a=document.activeElement;
  if(a&&(a.tagName==="INPUT"||a.tagName==="TEXTAREA"))return;
  if(scrollX||scrollY)scrollTo(0,0);
},{passive:true});
document.addEventListener("focusout",()=>setTimeout(()=>scrollTo(0,0),60));

const pointers=new Map();
let pinchD=0, panMoved=false;
/* The strip of world over a level's header, or a page's, is a picture. A finger
   that reached for the ✕ and landed there picked another robot, opened a
   building's card over the level, or was told "Just a pretty flower" (v286).
   The world's own editor is the one sheet the world goes on under. */
function worldBehind(){
  return !!((typeof mgState!=="undefined"&&mgState)||document.querySelector(".sheet.open:not(#editor),#shopWrap.open"));
}
canvas.addEventListener("pointerdown",e=>{
  if(worldBehind())return;
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  panMoved=false;
  if(pointers.size===2){
    const p=[...pointers.values()];
    pinchD=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
  }
});
canvas.addEventListener("pointermove",e=>{
  const p=pointers.get(e.pointerId);if(!p)return;
  if(pointers.size===1){
    const dx=e.clientX-p.x, dy=e.clientY-p.y;
    if(Math.abs(dx)+Math.abs(dy)>4)panMoved=true;
    if(panMoved){cam.x-=dx/cam.scale;cam.y-=dy/cam.scale;follow=false;camAim=null;}
  }
  p.x=e.clientX;p.y=e.clientY;
  if(pointers.size===2){
    const q=[...pointers.values()];
    const d=Math.hypot(q[0].x-q[1].x,q[0].y-q[1].y);
    if(pinchD>0){cam.scale=clamp(cam.scale*(d/pinchD),.4,2.2);follow=false;camAim=null;panMoved=true;}
    pinchD=d;
  }
});
function endPointer(e){
  if(pointers.size===1&&!panMoved)handleTap(e.clientX,e.clientY);
  pointers.delete(e.pointerId);pinchD=0;
}
canvas.addEventListener("pointerup",endPointer);
canvas.addEventListener("pointercancel",e=>pointers.delete(e.pointerId));
canvas.addEventListener("wheel",e=>{if(worldBehind())return;cam.scale=clamp(cam.scale*(e.deltaY<0?1.1:0.9),.4,2.2);follow=false;e.preventDefault();},{passive:false});
const PLAYER_BUILT={proj:1,chest:1,bridge:1}; // things the player made and may move/remove
/* Which row a tap at world y lands in, in column tx. A terrace's top is
   drawn lifted (terrain.js), so the tile a finger sees there may be the one
   in front, standing higher: the nearest row whose lifted top is under the
   finger wins. */
function tileUnder(tx,wy){
  const L=window.CC_LAND?CC_LAND.lift:()=>0;
  const ty=Math.floor(wy/TILE);
  if(Math.floor((wy+L(tx,ty+1))/TILE)===ty+1)return ty+1;
  if(Math.floor((wy+L(tx,ty))/TILE)===ty)return ty;
  return ty-1;
}
/* the tile a finger at screen (sx,sy) sees */
function screenTile(sx,sy){
  const wx=(sx-VW/2)/cam.scale+cam.x, wy=(sy-VH/2)/cam.scale+cam.y, tx=Math.floor(wx/TILE);
  return [tx,tileUnder(tx,wy),wx,wy];
}
function handleTap(sx,sy){
  const [tx,ty,wx,wy]=screenTile(sx,sy);
  if(typeof villageCardAway==="function")villageCardAway(tx,ty,wx,wy);   // the build card: any tap but its own building closes it
  if(!inB(tx,ty)){closeObjMenu();return;}
  if(typeof townTap==="function"&&townTap(tx,ty))return;           // a building is being given its place (town.js)
  if(buildMode){buildTap(tx,ty);return;} // manual build mode owns taps (place/remove decor)
  // relocating a build: second tap drops it on an empty walkable tile
  if(movingObj){
    const nk=key(tx,ty), no=objects.get(nk);
    if(!no && ((movingObj.o.type==="bridge")?terrain[nk]===T_WATER:(terrain[nk]!==T_WATER))){
      objects.delete(movingObj.k);objects.set(nk,movingObj.o);
      burst(tx,ty,"sparkle");toast("🚚 Moved!");sfx("brick");saveSoon();
      movingObj=null;return;
    }
    toast(movingObj.o.type==="bridge"?"🌉 Bridges go on water.":"🚫 Pick an empty spot on land.");
    return;
  }
  /* a robot is picked by its body, not only by its tile: it stands low on
     its tile and its head reaches into the one above (CC_RIG.FOOT) */
  const ri=(()=>{
    const U=window.CC_RIG?TILE*CC_RIG.UNIT:0, F=window.CC_RIG?TILE*CC_RIG.FOOT:0;
    let best=-1,bd=1e9;
    planCrew().forEach((r,i)=>{                       // the one that builds is at its site (plans.js)
      const cx=(r.rx+.5)*TILE, gy=(r.ry+.5)*TILE+F-(typeof liftAt==="function"?liftAt(r.rx,r.ry):0);
      const tall=CC_RIG.tallOf?CC_RIG.tallOf(r.kind):CC_RIG.TALL;
      const inBody=U&&Math.abs(wx-cx)<TILE*.42&&wy<gy+TILE*.12&&wy>gy-(tall+4)*U;
      if(!inBody&&!(Math.round(r.rx)===tx&&Math.round(r.ry)===ty))return;
      const d=Math.abs(wx-cx)+Math.abs(wy-(gy-tall*.45*U));
      if(d<bd){bd=d;best=i;}
    });
    return best;
  })();
  if(ri>=0){selRobot=ri;selBlock=null;elseSel=null;follow=true;updateChips();updateHud();updateFab();renderProgram();renderPy();toast("🤖 Selected "+robots[ri].name);
    if(typeof robotHello==="function")robotHello(planCrew()[ri]);return;}
  if(folkTap(wx,wy)||deepFolkTap(wx,wy))return;                    // somebody who lives in the town (jobs-map.js, deep.js)
  if(planTap(tx,ty,sx,sy))return;                                  // an idea on the grass, or what was built by a program (plans-map.js)
  const o=objects.get(key(tx,ty));
  if(o&&o.type==="job"){villageCardOpen("job:"+o.id,sx,sy);return;}
  if(o&&PLAYER_BUILT[o.type]){openObjMenu(key(tx,ty),o,sx,sy);return;}
  if(o&&(o.type==="site"||o.type==="vill"||o.type==="boat")&&typeof villageTap==="function"){villageTap(o,sx,sy);return;}
  if(!o||TOWN_SOFT[o.type]){const m=townRoof(wx,wy);if(m){villageTap(m.o,sx,sy);return;}}
  const names={tree:"🌳 Tree — chop it for wood!",rock:"🪨 Rock — mine it for stone!",iron:"⛓️ Iron ore — mine it, worth 6🪙!",crystal:"💎 Crystal — mine it, worth 15🪙!",home:"🏠 Home base",market:"🏪 Market — sell resources here!",flower:"🌼 Just a pretty flower",item:"📦 Dropped items — a robot can collect these!",gift:"🎁 Treasure! Send a robot to collect it!",decor:"🔨 Your creation — tap 🔨 Build to move or remove it."};
  if(o){
    if(o.type==="tree"&&o.stage<2)toast("🌱 A young tree… it's still growing!");
    else toast(names[o.type]||o.type);
  }else if(terrain[key(tx,ty)]===T_WATER)toast("🌊 Water — face it and 🪣 Scoop for water 💧, or 🔨 Build a bridge (2🪨) to cross!");
}
let movingObj=null;
function closeObjMenu(){const m=$("objMenu");if(m)m.classList.remove("open");}
/* The menu is about ONE thing in the world, and it used to appear in the
   middle of the screen with nothing linking it to that thing. It now grows
   out of the spot that was tapped — and shrinks back into it — so the
   relationship between the object and its menu is visible rather than
   remembered. The origin is a point on the menu's own box, so the growth
   points at the object even though the menu itself stays where it fits. */
function objMenuOrigin(m,sx,sy){
  if(sx==null||sy==null){m.style.transformOrigin="";return;}
  /* Measured with the scale AND the transition suppressed.
     getBoundingClientRect reports the visual box, and a closed menu sits
     at scale(.84) — but simply writing an unscaled transform does not
     help, because `transition` then animates towards it and the value
     read back is still the old one. Without the transition:none the box
     came out 192px instead of 229 and every origin landed short, towards
     the middle. Both properties are put back before anything paints. */
  const pt=m.style.transform, pn=m.style.transition;
  m.style.transition="none";
  m.style.transform="translateX(-50%)";
  const r=m.getBoundingClientRect();
  m.style.transform=pt;
  m.style.transition=pn;
  if(!r.width)return;
  const x=Math.max(0,Math.min(r.width, sx-r.left));
  const y=Math.max(0,Math.min(r.height,sy-r.top));
  m.style.transformOrigin=x+"px "+y+"px";
}
function openObjMenu(k,o,sx,sy){
  const m=$("objMenu");
  const label={proj:"🏗️ "+((o.em||"")+" build"),chest:"📦 Chest",bridge:"🌉 Bridge"}[o.type]||"Build";
  m.querySelector(".om-title").textContent=label+" — what to do?";
  m.dataset.k=k;
  /* It sits 90px up, which in build mode is where the build bar is: the
     menu opened on top of the pieces. It opens above the bar instead. */
  const bb=$("buildBar");
  m.style.bottom=(bb&&bb.classList.contains("on"))?(innerHeight-bb.getBoundingClientRect().top+10)+"px":"";
  /* Origin first, then open: the measurement needs the menu at rest, and
     the growth has to know where it is growing from before it starts. */
  objMenuOrigin(m,sx,sy);
  m.classList.add("open");sfx("open");
}
$("objMove").addEventListener("click",()=>{
  const k=+$("objMenu").dataset.k, o=objects.get(k);
  if(o){movingObj={k,o};toast("🚚 Tap an empty spot to move it there.");}
  closeObjMenu();
});
$("objDelete").addEventListener("click",()=>{
  const k=+$("objMenu").dataset.k, o=objects.get(k);
  if(o){objects.delete(k);burst(k%W,(k/W)|0,"stone");toast("🗑 Removed.");sfx("gone");saveSoon();}
  closeObjMenu();
});
$("objCancel").addEventListener("click",closeObjMenu);
/* iOS shows :active — the press state every button and card has — only
   while some touchstart listener is registered above the element. Without
   one a tap gave no answer at all until the page had already changed,
   which is most of what "it feels stuck" was. Passive: it never delays a
   scroll. */
document.addEventListener("touchstart",()=>{},{passive:true});
