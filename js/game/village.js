"use strict";
/* =====================================================================
   🏘️ The Robot Village — the long goal after the journey
   ---------------------------------------------------------------------
   The journey ends at nine steps, and on the tenth day the game had no
   answer to "what now" again: the bar simply vanished. A child who had
   learned loops, a second robot, an order on a clock and a level of
   their own was left with a world that asked for nothing.

   So the bar goes on, and asks for something big: a village of six
   buildings, one after another, each one built out of what the robots
   gather. The amounts are set so that one robot driven by hand gets
   nowhere and a FLEET running loops on its own gets there — which is
   the whole idea the game has been teaching, given a reason.

   How a building gets built:
     - one 🏗️ build site stands in the world at a time, where the next
       building will go. It is a 🚶 Walk To target like the market;
     - a robot facing it that does ⤵️ Drop hands over what the site still
       needs from its bag, and keeps the rest;
     - what is already in the 🏦 Bank can be sent from the village page;
     - when nothing is missing (and, for two of them, the fleet is big
       enough) it stands, pays out, and gives the fleet a power.

   Everything here is keyed off `player.village`, which the save already
   carries and the cloud already syncs, and off objects on the map
   ("site", "vill"), which save like any other. Nothing to migrate.
   ===================================================================== */

/* the six, in order. `need` is per resource; `robots` is the size of
   fleet the building asks for. `title` and `hint` are what the bar in
   the world says while this one is being built. */
const VILLAGE=[
  {id:"camp", em:"⛺", name:"Builders' Camp", need:{wood:30}, coins:60, xp:40,
   perk:"The builders move in. The village starts here!",
   title:"Build the Builders' Camp",
   hint:"Bring 30 🪵 to the 🏗️ site: 🚶 Walk To 🏗️, then ⤵️ Drop.",
   tip:"One robot can build this one. Gather wood until the bag is full, then 🚶 Walk To 🏗️ and ⤵️ Drop — and put it all inside ♾️ Forever so it never stops."},
  {id:"sawmill", em:"🪚", name:"Sawmill", need:{wood:50,stone:20}, coins:100, xp:60,
   perk:"Trees grow back twice as fast.",
   title:"Build the Sawmill",
   hint:"It needs wood and stone. Give each to a different robot.",
   tip:"Two things at once: one robot gathers wood and another gathers stone, each running its own loop. That is a fleet working in parallel."},
  {id:"charger", em:"🔋", name:"Charging Station", need:{stone:40,iron:15,water:10}, coins:140, xp:80,
   perk:"Robots recharge their ⚡ battery twice as fast.",
   title:"Build the Charging Station",
   hint:"Stone, iron and water. 🪣 Scoop water at the shore.",
   tip:"Water is gathered with 🚶 Walk To 💧 and then 🪣 Scoop. Tipi floats on water, so its trips are the shortest."},
  {id:"forge", em:"⚒️", name:"Forge", need:{wood:40,stone:50,iron:30}, robots:3, coins:200, xp:100,
   perk:"Every robot's bag holds 2 more.",
   title:"Build the Forge",
   hint:"A big one: it needs a fleet of 3 robots.",
   tip:"Give a third robot the same loop. 🚶 Walk To already sends each robot to a different tree or rock, so the fleet spreads out on its own."},
  {id:"factory", em:"🏭", name:"Robot Factory", need:{stone:60,iron:50,crystal:6}, coins:260, xp:120,
   perk:"A free robot rolls off the line: Sabli the porter.",
   title:"Build the Robot Factory",
   hint:"💎 Crystals are rare: send a scout to find them.",
   tip:"Crystals hide among the rocks and come back slowly. Let one robot hunt for 💎 while the others keep bringing stone and iron."},
  {id:"hall", em:"🏛️", name:"Town Hall", need:{wood:80,stone:80,iron:40,crystal:12,water:30}, robots:4, coins:500, xp:200,
   perk:"The village is finished — and you are its founder!",
   title:"Build the Town Hall",
   hint:"The last and biggest. Every robot, every loop.",
   tip:"Everything you have learned, at once: a fleet of four, each on its own loop. What you put in the 🏦 Bank can go straight to the site too."}
];
const VILLAGE_BY={}; for(const s of VILLAGE)VILLAGE_BY[s.id]=s;
/* where each one stands, counted from home: the four corners of the
   home ground, then south and north of the house — a village round the
   house the player started in, inside the dashed line */
const VIL_SPOT=[[-3,3],[3,3],[-3,-3],[3,-3],[0,4],[0,-3]];
const VIL_RES=["wood","stone","iron","crystal","water"];
const vHasOwn=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);

/* ---------------- state ---------------- */
/* `player.village` can come from a file someone else wrote, like the rest
   of a save: it is read through this, never trusted as it is */
function villageState(){
  let v=player.village;
  if(!v||typeof v!=="object"||Array.isArray(v))v=player.village={};
  v.open=v.open?1:0;
  v.n=Math.max(0,Math.min(VILLAGE.length,Math.floor(+v.n||0)));
  if(!v.got||typeof v.got!=="object"||Array.isArray(v.got))v.got={};
  for(const k of Object.keys(v.got)){
    const n=Math.floor(+v.got[k]);
    if(VIL_RES.indexOf(k)<0||!(n>0))delete v.got[k]; else v.got[k]=n;
  }
  return v;
}
const villageIsOpen=()=>!!villageState().open;
const villageCount=()=>villageState().n;
function villageCur(){ return VILLAGE[villageState().n]||null; }
function villageHas(id){
  const i=VILLAGE.findIndex(s=>s.id===id);
  return i>=0&&villageState().n>i;
}
/* what the building on the site still needs, resource by resource */
function villageLeft(st){
  const v=villageState(), out={};
  if(!st)return out;
  for(const k in st.need){ const l=st.need[k]-(v.got[k]||0); if(l>0)out[k]=l; }
  return out;
}
function villageFleetOk(st){ return !st||!st.robots||robots.length>=st.robots; }
/* delivered and needed, over all the site's resources: the bar's count */
function villageProg(st){
  const v=villageState(); let got=0, need=0;
  if(st)for(const k in st.need){ need+=st.need[k]; got+=Math.min(st.need[k],v.got[k]||0); }
  return [got,need];
}

/* ---------------- the powers a building gives ----------------
   Read where the rule lives (loop.js, robot.js, shop.js) rather than
   written into those systems once, so a save that has the building has
   the power and nothing has to be kept in step. */
const villageTreeMul=()=>villageHas("sawmill")?.5:1;    // 🪚 trees come back in half the time
const villageCharge =()=>villageHas("charger")?6:3;     // 🔋 ⚡ a second, resting or not
const villageBag    =()=>villageHas("forge")?2:0;       // ⚒️ every bag, two more

/* ---------------- where it stands ----------------
   The spot for building i, or the nearest free one to it. Never on
   water, never on anything, and never right beside the house, the market
   or the chest — a robot has to be able to reach all three. */
function villageSpot(i){
  const want=VIL_SPOT[i]||[0,4];
  const px=homePos.x+want[0], py=homePos.y+want[1];
  const keep=[[homePos.x,homePos.y],[marketPos.x,marketPos.y],[homePos.x-2,homePos.y]];
  const ok=(x,y)=>{
    if(!inB(x,y)||x<1||y<1||x>W-2||y>H-2)return false;
    const k=key(x,y);
    if(terrain[k]===T_WATER||objects.has(k))return false;
    for(const p of keep)if(Math.max(Math.abs(x-p[0]),Math.abs(y-p[1]))<2)return false;
    if(robots.some(r=>r.x===x&&r.y===y))return false;
    let open=0;
    for(let d=0;d<4;d++)if(canWalk(x+DX[d],y+DY[d]))open++;
    return open>=2;                       // reachable, and not the cork in a corridor
  };
  for(let d=0;d<=10;d++)
    for(let dy=-d;dy<=d;dy++)for(let dx=-d;dx<=d;dx++){
      if(Math.max(Math.abs(dx),Math.abs(dy))!==d)continue;
      if(ok(px+dx,py+dy))return {x:px+dx,y:py+dy};
    }
  return null;
}
function villageSiteKey(){
  for(const [k,o] of objects)if(o.type==="site")return k;
  return -1;
}
/* The map and the record agree: one building per stage built, one site
   for the stage being built, nothing for a stage not reached. A save
   edited by hand, a world loaded on top, a building lost — all of it
   comes back to that. */
function villageSync(){
  const v=villageState();
  if(!v.open)return;
  const seen={}; let site=-1;
  for(const [k,o] of [...objects]){
    if(o.type==="vill"){
      const i=VILLAGE.findIndex(s=>s.id===o.id);
      if(i<0||i>=v.n||seen[o.id]){objects.delete(k);continue;}
      seen[o.id]=1;
    }else if(o.type==="site"){
      if(site>=0||v.n>=VILLAGE.length){objects.delete(k);continue;}
      site=k;
    }
  }
  for(let i=0;i<v.n;i++){
    const s=VILLAGE[i]; if(seen[s.id])continue;
    const p=villageSpot(i); if(p)objects.set(key(p.x,p.y),{type:"vill",id:s.id});
  }
  if(v.n<VILLAGE.length&&site<0){
    const p=villageSpot(v.n); if(p)objects.set(key(p.x,p.y),{type:"site"});
  }
}

/* ---------------- delivering ----------------
   ⤵️ Drop while facing the site (interpreter.js). The site takes what it
   still needs and nothing else; a bag of the wrong things is a bump, the
   same as a drop that cannot happen anywhere else. */
function villageDrop(r,ax,ay){
  const st=villageCur();
  if(!villageIsOpen()||!st){r.blocked=true;return 0;}
  const v=villageState(), left=villageLeft(st);
  let n=0;
  for(const res in left){
    const give=Math.min(r.inv[res]||0,left[res]);
    if(give>0){r.inv[res]-=give;v.got[res]=(v.got[res]||0)+give;n+=give;}
  }
  if(!n){r.blocked=true;if(typeof sfxIf==="function")sfxIf(r,180,.05);return 0;}
  r.pop=1;
  if(typeof addPop==="function")addPop(ax,ay,"🏗️ +"+n);
  if(typeof burst==="function")burst(ax,ay,"stone");
  if(typeof sfxIf==="function")sfxIf(r,620,.06);
  villageCheck();
  if(typeof updateHud==="function")updateHud();
  return n;
}
/* the page's button: what the 🏦 Bank holds of what the site needs */
function villageBankHas(){
  const left=villageLeft(villageCur()); let n=0;
  for(const k in left)n+=Math.min(stash[k]||0,left[k]);
  return n;
}
function villageFromBank(){
  const st=villageCur(); if(!st||!villageIsOpen())return 0;
  const v=villageState(), left=villageLeft(st);
  let n=0;
  for(const k in left){
    const give=Math.min(stash[k]||0,left[k]);
    if(give>0){stash[k]-=give;v.got[k]=(v.got[k]||0)+give;n+=give;}
  }
  if(n){
    if(typeof ccFeel==="function")ccFeel("commit");
    if(typeof sfx==="function")sfx(620,.06);
    const k=villageSiteKey(); if(k>=0&&typeof burst==="function")burst(k%W,(k/W)|0,"stone");
    if(!villageCheck())toast("🏦 "+n+" from the bank went to the build site.");
    if(typeof updateHud==="function")updateHud();
    if(typeof saveSoon==="function")saveSoon();
  }
  return n;
}

/* ---------------- building ---------------- */
function villageCheck(){
  const v=villageState(), st=villageCur();
  if(!v.open||!st)return false;
  if(Object.keys(villageLeft(st)).length||!villageFleetOk(st))return false;
  let at=villageSiteKey();
  if(at<0){ const p=villageSpot(v.n); if(!p)return false; at=key(p.x,p.y); }
  objects.set(at,{type:"vill",id:st.id});
  v.n++; v.got={};
  coins+=st.coins|0;
  villagePerk(st);
  villageSync();                       // and the next site goes up
  const bx=at%W, by=(at/W)|0;
  if(typeof burst==="function"){burst(bx,by,"sparkle");burst(bx,by,"coin");burst(bx,by,"leaf");}
  if(typeof robotsCheer==="function")robotsCheer();
  if(typeof addXP==="function")addXP(st.xp|0);
  if(typeof coinFlash==="function")coinFlash();
  if(typeof updateHud==="function")updateHud();
  if(typeof saveSoon==="function")saveSoon();
  const done=v.n>=VILLAGE.length;
  /* paid now; the card waits for the world, like an order filled while
     the player is inside a level */
  whenCalm("village:"+st.id,()=>{
    if(typeof confetti==="function")confetti();
    if(typeof sfx==="function"){sfx(660,.1);sfx(880,.1,.12);sfx(1320,.14,.24);}
    if(typeof ccFeel==="function")ccFeel("success");
    if(window.CC_EXTRAS)CC_EXTRAS.celebrate(st.em,done?"VILLAGE COMPLETE!":"BUILT!",st.name,st.perk,
      done?"Hooray! 🎉":"Nice! 🎉",{onClose:why=>{if(why==="cta"&&!done)villageGo();}});
    else bigToast("🎉 "+st.name+" — "+st.perk);
  },Infinity,true);
  villageLive(true);
  return true;
}
function villagePerk(st){
  if(st.id==="forge")for(const r of robots)r.cap+=2;
  if(st.id==="factory"&&typeof makeRobot==="function"){
    const p=typeof robotSpot==="function"?robotSpot():{x:homePos.x,y:homePos.y+1};
    const nr=makeRobot(p.x,p.y,null,"sabli");
    nr.cap+=villageBag();
    robots.push(nr);
    if(typeof checkUnlocks==="function")checkUnlocks();
    if(typeof updateChips==="function")updateChips();
  }
}

/* ---------------- the step on the bar ----------------
   When the journey has no next step, the village is the next step: the
   same bar, the same "Next up" card, the same tap that goes there. */
function villageStep(){
  const st=villageCur();
  if(!villageIsOpen()||!st)return null;
  const short=!Object.keys(villageLeft(st)).length&&!villageFleetOk(st);
  return {id:"village",em:st.em,title:st.title,
    hint:short?"Everything is here — it just needs "+st.robots+" robots.":st.hint,
    where:"Me ▸ Robot Village",
    prog:()=>villageProg(st),
    go:villageGo};
}
function villageGo(){
  if(typeof hubPage==="function")hubPage("village");
}
/* the menu tile's count */
function villageMeta(){ return villageIsOpen()?villageCount()+"/"+VILLAGE.length:"🔒"; }

/* ---------------- the page ----------------
   One page of the Projects sheet (hub.js), like Account: it owns no band
   of the catalogue and draws its own rows. Every label is an element of
   its own — Hebrew matches whole text nodes. */
function villageRows(){
  const el=$("projList"); if(!el)return;
  el.appendChild(villageSec());
}
function villageSec(){
  const v=villageState(), st=villageCur();
  const sec=document.createElement("div");sec.className="vil-sec";
  sec.dataset.shape=villageShape();
  let h='<div class="vil-strip" aria-hidden="true">';
  VILLAGE.forEach((s,i)=>{
    const c=!v.open?"":i<v.n?" done":i===v.n?" now":"";
    h+='<span class="vil-dot'+c+'">'+s.em+'</span>';
  });
  h+='</div>';
  if(!v.open){
    const jn=typeof journeyProgress==="function"?journeyProgress():0;
    const jt=typeof JOURNEY!=="undefined"?JOURNEY.length:9;
    h+='<div class="ord-none vil-lock"><span class="vil-big">🏘️</span>'+
       '<div class="vil-t">The village opens after your journey.</div>'+
       '<small>Six buildings, built by your robot fleet. Finish the journey first — the bar in the world always shows its next step.</small>'+
       '<div class="vil-jn"><span>Journey</span><b>'+jn+'/'+jt+'</b></div>'+
       '<button type="button" class="ord-go ord-code" id="vilNext">▶ The next step</button></div>';
  }else if(!st){
    h+='<div class="ord-none vil-done"><span class="vil-big">🏆</span>'+
       '<div class="vil-t">Your village is complete!</div>'+
       '<small>Six buildings, built by your robot fleet. You are its founder.</small></div>';
  }else{
    const i=v.n;
    h+='<div class="ord-card vil-card">'+
       '<div class="ord-top"><span class="ord-shape">Stage '+(i+1)+' of '+VILLAGE.length+'</span>'+
       '<span class="spacer"></span><span class="vil-pay">+'+st.coins+' 🪙</span></div>'+
       '<div class="vil-head"><span class="vil-em">'+st.em+'</span>'+
       '<div class="vil-hd"><b>'+st.name+'</b><small>'+st.perk+'</small></div></div>';
    for(const k in st.need){
      const got=Math.min(st.need[k],v.got[k]||0), need=st.need[k];
      h+=villageRow(k,RES[k].em,k,got,need);
    }
    if(st.robots)h+=villageRow("robots","🤖","robots",Math.min(robots.length,st.robots),st.robots);
    h+='<div class="vil-btns">';
    if(villageBankHas())h+='<button type="button" class="ord-go" id="vilBank">🏦 Use the bank</button>';
    if(!villageFleetOk(st))h+='<button type="button" class="ord-go" id="vilShop">🛒 Buy a robot</button>';
    h+='<button type="button" class="ord-go vil-code" id="vilCode">🧩 Open the code editor</button></div>';
    h+='<div class="ord-how">Robots deliver: 🚶 Walk To 🏗️ site, then ⤵️ Drop. The site takes only what it still needs.</div>';
    h+='<div class="ord-tip">'+st.tip+'</div>';
    h+='</div>';
  }
  if(v.n){
    h+='<h4 class="qsec vil-sub">Built</h4><div class="vil-list">';
    for(let i=0;i<v.n;i++){
      const s=VILLAGE[i];
      h+='<div class="vil-built"><span class="vil-em">'+s.em+'</span>'+
         '<div class="vil-hd"><b>'+s.name+'</b><small>'+s.perk+'</small></div></div>';
    }
    h+='</div>';
  }
  sec.innerHTML=h;
  const on=(id,fn)=>{const b=sec.querySelector("#"+id); if(b)b.addEventListener("click",fn);};
  on("vilNext",()=>{
    const s=typeof journeyStep==="function"?journeyStep():null;
    if(s){ if(typeof hubClose==="function")hubClose(); try{s.go();}catch(_){} }
  });
  on("vilBank",()=>{ villageFromBank(); villageLive(true); });
  on("vilShop",()=>{ $("projects").classList.remove("open"); if(typeof openShop==="function")openShop(); });
  on("vilCode",()=>{
    $("projects").classList.remove("open");
    $("editor").classList.add("open");
    if(typeof setTab==="function")setTab("blocks");
    if(typeof renderProgram==="function"){renderProgram();renderPy();}
    toast("Add 🚶 Walk To 🏗️ then ⤵️ Drop at the end of your program.");
  });
  return sec;
}
function villageRow(k,em,label,got,need){
  const pct=Math.max(0,Math.min(100,Math.round(got/Math.max(1,need)*100))), done=got>=need;
  return '<div class="ord-row'+(done?" done":"")+'" data-res="'+k+'">'+
    '<span class="ord-res">'+em+' '+label+'</span>'+
    '<span class="ord-bar"><i style="width:'+pct+'%"></i></span>'+
    '<span class="ord-n">'+got+'/'+need+(done?" ✅":"")+'</span></div>';
}
/* What the page's layout depends on: the stage, which rows are full, and
   which buttons are there. Numbers alone change in place — rewriting the
   page every second swapped its buttons out from under the finger (the
   lesson orders.js learned). */
function villageShape(){
  const v=villageState(), st=villageCur();
  if(!v.open)return "shut|"+(typeof journeyProgress==="function"?journeyProgress():0);
  if(!st)return "done";
  const left=villageLeft(st);
  return [v.n,Object.keys(left).join(","),villageFleetOk(st)?1:0,villageBankHas()?1:0].join("|");
}
function villageLive(force){
  const p=$("projects");
  if(!p||!p.classList.contains("open")||p.dataset.page!=="village")return;
  const sec=document.querySelector("#projList .vil-sec"); if(!sec)return;
  if(force||sec.dataset.shape!==villageShape()){sec.replaceWith(villageSec());return;}
  const v=villageState(), st=villageCur(); if(!st)return;
  sec.querySelectorAll(".ord-row[data-res]").forEach(row=>{
    const k=row.dataset.res;
    const need=k==="robots"?st.robots:st.need[k];
    if(!need)return;
    const got=Math.min(need,k==="robots"?robots.length:(v.got[k]||0));
    const bar=row.querySelector(".ord-bar i"); if(bar)bar.style.width=Math.round(got/need*100)+"%";
    const n=row.querySelector(".ord-n"), t=got+"/"+need+(got>=need?" ✅":"");
    if(n&&n.textContent!==t)n.textContent=t;
  });
}

/* ---------------- in the world ---------------- */
/* render.js hands each site and building here, in the objects pass. The
   site shows what it will become, faintly, behind its scaffold, and a bar
   under it fills as the robots deliver. */
function villageDraw(o,x,y,t,es){
  const cx=(x+.5)*TILE, cy=(y+.5)*TILE;
  if(o.type==="vill"){
    const s=VILLAGE_BY[o.id]; if(!s)return;
    const sp=sprite(s.em,es*1.25);
    ctx.drawImage(sp,cx-sp.lw/2,cy-sp.lw/2-TILE*.1,sp.lw,sp.lw);
    return;
  }
  const st=villageCur(); if(!st)return;
  const g=sprite(st.em,es*1.25);
  ctx.globalAlpha=.3;
  ctx.drawImage(g,cx-g.lw/2,cy-g.lw/2-TILE*.1,g.lw,g.lw);
  ctx.globalAlpha=1;
  const sc=sprite("🏗️",es*1.05);
  ctx.drawImage(sc,cx-sc.lw/2,cy-sc.lw/2,sc.lw,sc.lw);
  const pr=villageProg(st), f=pr[1]?pr[0]/pr[1]:0;
  const bw=TILE*.84, bx=cx-bw/2, by=(y+1)*TILE-4;
  ctx.fillStyle="rgba(20,14,45,.6)";rr(ctx,bx-1,by-1,bw+2,7,3.5);ctx.fill();
  ctx.fillStyle="#ffd66b";rr(ctx,bx,by,Math.max(4,bw*f),5,2.5);ctx.fill();
}
/* a tap on the site or on a building opens the page that explains it */
function villageTap(o){
  if(typeof sfx==="function")sfx(560,.04);
  villageGo();
}
/* the world's 🚶 Walk To targets: the site only once there is one */
function villageTargets(){
  return villageIsOpen()&&villageCur()?TARGETS:TARGETS.filter(t=>t!=="site");
}

/* ---------------- the tick ----------------
   Rides updateHud like the journey does (once a second, and after
   anything that changes a number): opens the village the moment the
   journey ends, keeps the map in step with a newly loaded save, builds
   when a robot was bought for a building that waited on the fleet, and
   moves the page's numbers. */
let vFor=null;
function villageTick(){
  const v=villageState();
  if(!v.open){
    if(typeof journeyStep!=="function"||journeyStep()!==null)return;
    v.open=1;vFor=player;
    villageSync();
    if(typeof worldNews==="function")
      worldNews("🏘️ A new goal: the Robot Village! Your robots build it, one building at a time.",true,Infinity);
    if(typeof saveSoon==="function")saveSoon();
    return;
  }
  if(vFor!==player){vFor=player;villageSync();}
  else if(villageCur()&&villageSiteKey()<0)villageSync();
  villageCheck();
  villageLive(false);
}
const _vUpdateHud=window.updateHud;
window.updateHud=function(){
  const r=_vUpdateHud.apply(this,arguments);
  try{villageTick();}catch(_){}
  return r;
};
