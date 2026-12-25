"use strict";
/* ---------------- manual build mode (Minecraft-style placement) ----------------
   Your robots gather resources (with your algorithms); YOU spend them to place
   decor wherever you like and design your own base. Pieces are cosmetic and
   non-solid, so they never break robot pathing. They live in the objects map, so
   they save to localStorage and cloud-sync like everything else.
   Rendering: connecting pieces (walls, roofs, fences, paths, hedges…) are
   autotiled procedurally by CC_DECOR (js/game/decor-tiles.js). */
const DECOR=[
  /* structure */
  {id:"wall",    em:"🧱", name:"Wall",     cat:"structure", cost:{stone:1}, solid:1},
  {id:"roof",    em:"🛖", name:"Roof",     cat:"structure", cost:{wood:1}, solid:1},
  {id:"door",    em:"🚪", name:"Door",     cat:"structure", cost:{wood:1}},
  {id:"window",  em:"🪟", name:"Window",   cat:"structure", cost:{stone:1}, solid:1},
  {id:"glass",   em:"🏬", name:"Storefront",cat:"structure", cost:{stone:1}, solid:1},
  {id:"awning",  em:"⛱️", name:"Awning",    cat:"structure", cost:{wood:1}},
  {id:"roofBlue",  em:"🔵", name:"Blue Roof",  cat:"structure", cost:{wood:1}, solid:1},
  {id:"roofGreen", em:"🟢", name:"Green Roof", cat:"structure", cost:{wood:1}, solid:1},
  {id:"roofPurple",em:"🟣", name:"Purple Roof",cat:"structure", cost:{wood:1}, solid:1},
  {id:"sign",    em:"🪧", name:"Sign",      cat:"structure", cost:{wood:1}},
  {id:"well",    em:"🪣", name:"Well",      cat:"structure", cost:{stone:2}, solid:1},
  {id:"stall",   em:"🏪", name:"Market Stall",cat:"structure", cost:{wood:2}, solid:1},
  /* ground */
  {id:"path",    em:"⬜", name:"Path",     cat:"ground",    cost:{stone:1}},
  {id:"floor",   em:"🟫", name:"Floor",    cat:"ground",    cost:{wood:1}},
  {id:"rug",     em:"🧶", name:"Rug",      cat:"ground",    cost:{water:1}},
  /* nature */
  {id:"tree",    em:"🌳", name:"Tree",     cat:"nature",    cost:{wood:1}, solid:1},
  {id:"bush",    em:"🌿", name:"Hedge",    cat:"nature",    cost:{water:1}, solid:1},
  {id:"flower",  em:"🌷", name:"Flower",   cat:"nature",    cost:{water:1}},
  {id:"planter", em:"🪴", name:"Planter",  cat:"nature",    cost:{stone:1}, solid:1},
  /* decoration */
  {id:"fence",   em:"🚧", name:"Fence",    cat:"decor",     cost:{wood:1}, solid:1},
  {id:"lamp",    em:"🏮", name:"Lamp",     cat:"decor",     cost:{crystal:1}},
  {id:"fountain",em:"⛲", name:"Fountain", cat:"decor",     cost:{stone:2}, solid:1},
  {id:"gem",     em:"💠", name:"Gem",      cat:"decor",     cost:{crystal:1}},
  {id:"bench",   em:"🪑", name:"Bench",    cat:"decor",     cost:{wood:1}, solid:1},
  {id:"table",   em:"🍽️", name:"Table",    cat:"decor",     cost:{wood:1}, solid:1},
  {id:"barrel",  em:"🛢️", name:"Barrel",   cat:"decor",     cost:{wood:1}, solid:1},
  {id:"crate",   em:"📦", name:"Crate",    cat:"decor",     cost:{wood:1}, solid:1},
  {id:"mailbox", em:"📮", name:"Mailbox",  cat:"decor",     cost:{iron:1}},
  {id:"statue",  em:"🗿", name:"Statue",   cat:"decor",     cost:{stone:2}, solid:1},
  {id:"flag",    em:"🚩", name:"Flag",     cat:"decor",     cost:{wood:1}},
  {id:"campfire",em:"🔥", name:"Campfire", cat:"decor",     cost:{wood:1}, solid:1},
];
const DECOR_BY={}; for(const _d of DECOR)DECOR_BY[_d.id]=_d;
const DECOR_CATS=[
  {id:"structure",name:"🧱 Build"},
  {id:"ground",   name:"⬜ Ground"},
  {id:"nature",   name:"🌳 Nature"},
  {id:"decor",    name:"🏮 Decor"},
];
let buildCat="structure";
const RES_EM={wood:"🪵",stone:"🪨",iron:"⛓️",crystal:"💎",water:"💧"};

// resource pool = the Bank (stash) + the selected robot's bag
function resPool(){ const p=Object.assign({},stash); const r=R&&R(); if(r&&r.inv)for(const k in r.inv)p[k]=(p[k]||0)+(r.inv[k]||0); return p; }
function decorAfford(d){ if(d.gift)return isleGiftCan(d.gift); const p=resPool(); for(const k in d.cost)if((p[k]||0)<d.cost[k])return false; return true; }
function decorPay(d){ if(d.gift){isleGiftPay(d.gift);return;} const r=R(); for(const k in d.cost){ let need=d.cost[k]; const fromBank=Math.min(need,stash[k]||0); stash[k]=(stash[k]||0)-fromBank; need-=fromBank; if(need>0&&r&&r.inv)r.inv[k]=(r.inv[k]||0)-need; } }
function decorRefund(o){ const d=DECOR_BY[o.deco]; if(d&&d.gift){isleGiftBack(d.gift);return;} if(d)for(const k in d.cost)stash[k]=(stash[k]||0)+d.cost[k]; }
function costStr(d){ if(d.gift)return isleGiftCost(d.gift); return Object.keys(d.cost).map(k=>(RES_EM[k]||k)+d.cost[k]).join(" "); }

function toggleBuild(on){
  buildMode = on===undefined ? !buildMode : !!on;
  if(buildMode&&!buildSel)buildSel=DECOR[0].id;
  const bb=$("buildBar"); if(bb)bb.classList.toggle("on",buildMode);
  const btn=$("buildBtn"); if(btn){btn.classList.toggle("on",buildMode);btn.textContent=buildMode?"✓ Done":"🔨 Build";}
  if(buildMode){follow=false;toast("🔨 Build mode — tap a tile to place, tap a piece to remove it.");}
  else if(HELD.length)heldSoon(2600);                // what waited while a piece was in the hand; first a look at it
  renderBuildBar();
}
function decorIconHTML(d){
  if(d.gift)return '<span class="be">'+isleGiftHTML(d.gift)+'</span>';
  if(window.CC_DECOR){
    const url=CC_DECOR.icon(d.id);
    if(url)return '<img class="be-img" src="'+url+'" alt="'+d.name+'">';
  }
  return '<span class="be">'+d.em+'</span>';
}
function renderBuildBar(){
  const bar=$("buildBar"); if(!bar)return;
  if(!buildMode){bar.innerHTML="";return;}
  const p=resPool();
  let html='<div class="bb-res">'+Object.keys(RES_EM).map(k=>'<span>'+RES_EM[k]+" "+(p[k]||0)+'</span>').join("")+'</div>';
  html+=planBarHTML()+'<div class="bb-cats">'+DECOR_CATS.filter(c=>!c.show||c.show()).map(c=>
    '<button class="bb-cat'+(c.id===buildCat?" sel":"")+'" data-c="'+c.id+'">'+c.name+'</button>').join("")+'</div>';
  html+='<div class="bb-items">';
  for(const d of DECOR){
    if(d.cat!==buildCat||(d.gift&&!isleGiftMine(d.gift)))continue;
    const ok=decorAfford(d);
    html+='<button class="bb-item'+(d.id===buildSel?" sel":"")+(ok?"":" poor")+'" data-d="'+d.id+'">'+
      decorIconHTML(d)+'<span class="bn">'+d.name+'</span><span class="bc">'+costStr(d)+'</span></button>';
  }
  html+='</div>';
  /* picking a piece rebuilds the bar: keep the row where the player had
     scrolled it, or the piece just picked jumps out of view */
  const was=bar.querySelector(".bb-items"), keep=was&&bar.dataset.cat===buildCat?was.scrollLeft:0;
  bar.dataset.cat=buildCat;
  bar.innerHTML=html;
  const row=bar.querySelector(".bb-items");
  if(row){ row.scrollLeft=keep; if(typeof edgeFade==="function")edgeFade(row,"x"); }
  bar.querySelectorAll(".bb-cat").forEach(b=>b.addEventListener("click",()=>{
    buildCat=b.dataset.c;
    const first=DECOR.find(d=>d.cat===buildCat&&(!d.gift||isleGiftMine(d.gift)));
    if(first&&(!DECOR_BY[buildSel]||DECOR_BY[buildSel].cat!==buildCat))buildSel=first.id;
    renderBuildBar();sfx("tap");
  }));
  bar.querySelectorAll(".bb-item").forEach(b=>b.addEventListener("click",()=>{buildSel=b.dataset.d;renderBuildBar();sfx("tap");}));
  const pc=$("bbCode"); if(pc)pc.addEventListener("click",planBarGo);
}
// place / remove a decor piece at a tapped tile (called from handleTap in build mode)
function buildTap(tx,ty){
  const k=key(tx,ty), o=objects.get(k);
  if(o&&o.p==="plan"){ toast("🚫 That tile is taken — pick an empty spot.");return; }        // a program is laying it (plans.js)
  if(o&&o.type==="decor"){
    const B=planBuiltAt(tx,ty), free=!!B&&!!B.b.m;               // out of the album (plans.js): it cost nothing
    if(!free)decorRefund(o);
    objects.delete(k);if(B)planBare(B.b);burst(tx,ty,"sparkle");
    toast(DECOR_BY[o.deco]&&DECOR_BY[o.deco].gift?"🎁 Back on the shelf. Put it up again any time.":free?"↩️ Removed. It came from your album, for free.":"↩️ Removed — resources refunded to the bank");
    sfx("gone");saveSoon();updateHud();renderBuildBar();return;
  }
  if(o){ toast("🚫 That tile is taken — pick an empty spot.");return; }
  if(terrain[k]===T_WATER){ toast("🌊 Can't build on water.");return; }
  if(robots.some(r=>Math.round(r.rx)===tx&&Math.round(r.ry)===ty)){ toast("🤖 A robot is standing there.");return; }
  const d=DECOR_BY[buildSel]||DECOR[0];
  if(!decorAfford(d)){ toast("😕 Need "+costStr(d)+(d.gift?" for one more.":" — send robots to gather & bank more!"));sfx("no");return; }
  decorPay(d);
  objects.set(k,{type:"decor",deco:d.id,em:d.em});
  burst(tx,ty,d.gift?"sparkle":"leaf");sfx(d.gift?"build":"brick");saveSoon();updateHud();renderBuildBar();
  /* the last souvenir on the shelf is up: Build closes, or the next tap on
     the grass would buy another one for coins */
  if(d.gift&&!isleGiftFree(d.gift)){ toggleBuild(false); toast("🎁 It stands in your world now!"); }
}
if($("buildBtn"))$("buildBtn").addEventListener("click",()=>toggleBuild());
