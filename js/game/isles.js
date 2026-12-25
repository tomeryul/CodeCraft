"use strict";
/* =====================================================================
   ⛵ New islands — what there is after the village
   ---------------------------------------------------------------------
   MEASURED (2026-12-23), with a child played by a script on the real game:
   the village is complete on the sixth or seventh day, and the Island Path
   ends between the twelfth and the seventeenth. After that nothing asked
   for anything. The bar in the world was gone, there was no stop left for
   today's three or for the week's chest, and the robots brought in twenty
   thousand coins with nothing to spend them on. The last line of the path
   said "More of the island is on its way", and it was not.

   So the two halves of the game go on feeding each other, without an end:

     - THE HARBOUR. When the village is complete the robots build one more
       thing, on the shore nearest home. It is a building like the six: the
       same 🏗️ site, the same 🚶 Walk To and ⤵️ Drop, the same card.
     - THE BOAT. Then the crane loads a boat, and the site a program walks
       to is the harbour. A full boat sails at the builders' hour (4 a.m.,
       village.js) and by the morning it has found an island. Which one, of
       two, is the player's to choose.
     - AN ISLAND is six stops on a road of its own (island.js draws it): new
       boards every time (islegen.js), about the one thing the island is
       named for, and the third time round harder than the first.
     - A SOUVENIR stands at the end of every road. It goes into the player's
       world, wherever they put it (🔨 Build).

   What it is NOT, on purpose: an island never goes away, nothing counts
   down, and there is no list of what was missed. With two islands still to
   walk the boat waits in the harbour, full, and says so: a heap of them
   would be homework.

   WHERE IT IS KEPT. player.isles = {o, h, list:[{t,r}], to, free}:
     o     the card that says there is a sea was shown, and the site is on the shore
     h     the harbour stands
     list  the islands found, in order: t the land, r how many times that land
           was met, and g which maker made its boards (none: this one,
           islegen.js). Island number k is pack "isle<k>", with its stars,
           its programs and its reward where every chapter's are
     to    the land the boat is loaded for
     free  souvenirs on the shelf, by land
     v     what of it was looked at: 0 the harbour, 1 the first voyage… (-1 nothing)
   The boat's load is the village's own record (village.got, village.ready):
   it is the seventh thing on the site, and all that comes after it.
   village.n stays 6, so an older version of the game reads this save.
   ===================================================================== */
const ISLE_OPEN=2;                         // islands still being walked: with this many the boat waits
const ISLE_KEEP=4;                         // how many islands back a program is kept
const ISLE_LANDS=[
  {id:"gem",   em:"💎",name:"Crystal Island",  line:"Crystals to collect, one loop after another.",               gift:"Crystal Tree"},
  {id:"keys",  em:"🔑",name:"Key Island",      line:"Locked doors, and keys you have to go and find.",            gift:"Treasure Chest"},
  {id:"wind",  em:"💨",name:"Windy Island",    line:"One-way tiles: here the wind decides.",                      gift:"Windmill"},
  {id:"forest",em:"🌲",name:"Forest Island",   line:"Trees in rows, in stairs and in circles.",                   gift:"Treehouse"},
  {id:"portal",em:"🌀",name:"Portal Island",   line:"Walls with no way through, and portals that know one.",      gift:"Portal Ring"},
  {id:"bridge",em:"🌉",name:"Bridge Island",   line:"Holes in the ground, and the blocks that fill them.",        gift:"Stone Arch"},
  {id:"fog",   em:"❓",name:"Foggy Island",    line:"You can't count your steps here. Ask, and then decide.",     gift:"Lighthouse"},
  {id:"build", em:"🧱",name:"Builders' Island",line:"Patterns to build, one tile after another.",                 gift:"Little Castle"},
  {id:"stone", em:"⛰️",name:"Rocky Island",    line:"Winding roads, and a loop hiding in every one.",             gift:"Stone Robot"}
];
const ISLE_BY=Object.create(null); for(const L of ISLE_LANDS)ISLE_BY[L.id]=L;   // looked up by a word from a save: no "constructor" in it

/* ---------------- state ----------------
   Read through islesState: a save can come from a file. A land or a maker
   this version does not know (a later one found it) keeps its place, or every
   island after it would take another one's number and stars; it is only not
   shown. */
function islesClean(v){
  const o={o:0,h:0,list:[],to:null,free:{},v:-1};
  if(!v||typeof v!=="object"||Array.isArray(v))return o;
  o.h=v.h?1:0; o.o=v.o||o.h?1:0;
  if(Array.isArray(v.list))for(const q of v.list.slice(0,500)){
    const t=q&&typeof q.t==="string"&&/^[a-z]{2,12}$/.test(q.t)?q.t:"stone", r=Math.floor(+(q&&q.r)), g=Math.floor(+(q&&q.g));
    o.list.push({t,r:r>=1&&r<=99?r:1});
    if(g>0&&g<100)o.list[o.list.length-1].g=g;
  }
  if(typeof v.to==="string"&&ISLE_BY[v.to])o.to=v.to;
  if(v.free&&typeof v.free==="object")for(const L of ISLE_LANDS){
    const n=Math.floor(+v.free[L.id]); if(n>0)o.free[L.id]=Math.min(99,n);
  }
  o.v=Number.isInteger(v.v)?clamp(v.v,-1,501):o.h?o.list.length+1:-1;      // a save from before it was asked has seen its boat
  return o;
}
function islesState(){
  const s=player.isles;
  if(!s||!Array.isArray(s.list)||!s.free)player.isles=islesClean(s);
  return player.isles;
}
/* the harbour, or this voyage: has its card been open? Until it has, the bar in
   the world names it before a drawing (plans-ui.js) */
const isleLeg=()=>islesState().h?islesState().list.length+1:0;
const isleAsks=()=>isleOn()&&!villageReady()&&islesState().v!==isleLeg();
/* past the sixth building: the harbour, or the boat */
const isleOn=()=>villageIsOpen()&&villageCount()>=VILLAGE.length;
const isleHarbour=()=>isleOn()&&!!islesState().h;
const isleLand=k=>{const q=islesState().list[k]; return q&&!q.g&&ISLE_BY[q.t]||null;};
const isleDone=k=>!!(player.projects&&player.projects["pack_isle"+(k+1)]);
/* the islands found and not finished, by number */
function isleOpenList(){ return islesState().list.map((q,k)=>k).filter(k=>isleLand(k)&&!isleDone(k)); }
const isleRoom=()=>isleOpenList().length<ISLE_OPEN;

/* ---------------- where the boat could go ----------------
   Two lands to choose from: the ones met least, in the order above. The one
   not chosen is offered again, so in nine voyages a child has seen all nine,
   in an order that was partly theirs; then each comes round again, harder. */
function isleChoices(){
  const n={}; for(const q of islesState().list)n[q.t]=(n[q.t]||0)+1;
  return ISLE_LANDS.map((L,i)=>[n[L.id]||0,i,L.id]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).slice(0,2).map(q=>q[2]);
}
function isleTo(){ const c=isleChoices(), t=islesState().to; return c.includes(t)?t:c[0]; }
function isleChoose(t){
  if(!isleChoices().includes(t)||villageReady())return;
  islesState().to=t;
  if(typeof sfx==="function")sfx("snap");
  if(typeof saveSoon==="function")saveSoon();
}

/* ---------------- what the site asks for ----------------
   The two stages past the village's six, in the shape of a building
   (VILLAGE in village.js), so the site, the bar, the card and the night all
   read them as they read those. */
const ISLE_HARBOUR={id:"harbour",em:"⚓",name:"Harbour",need:{wood:60,stone:60,iron:20},coins:300,xp:150,
  perk:"Your robots have a boat now. Fill it, and it finds new islands!",
  title:"Build the Harbour",
  hint:"It stands on the shore: 🚶 Walk To 🏗️ and ⤵️ Drop, like every building.",
  tip:"The programs that built the village can build this too: 🏗️ is where the harbour goes now."};
VILLAGE_BY.harbour=ISLE_HARBOUR;           // the night's report names it like the others (night.js)
/* A voyage's load. It grows a little every time, and what it is made of
   changes, so a fleet that brought wood last time has a program to change. */
const ISLE_LOAD=[{wood:.5,stone:.3,water:.2},{stone:.45,iron:.3,water:.25},{wood:.45,iron:.3,water:.25},{wood:.35,stone:.35,iron:.3}];
function isleCargo(v){
  const sum=Math.min(600,150+30*v), mix=ISLE_LOAD[v%ISLE_LOAD.length], need={};
  /* a town that works sends what it makes (jobs.js): a fifth of the load is
     vegetables and a fifth is planks, from the first voyage after its places
     opened. A boat half loaded on that day keeps the list it had. */
  const from=jobsState().sail, town=from>=0&&v>=from;
  for(const k in mix)need[k]=Math.round(sum*mix[k]*(town?.6:1)/5)*5;
  if(town)need.veg=need.plank=Math.min(80,Math.round(sum/25)*5);
  if(v%3===2)need.crystal=Math.min(20,4+v);
  return need;
}
let isleVoyage=null;
function isleStage(){
  const s=islesState();
  if(!s.h)return ISLE_HARBOUR;
  const v=s.list.length;
  if(!isleVoyage||isleVoyage.v!==v)isleVoyage={id:"boat",v,em:"⛵",name:"The Boat",need:isleCargo(v),coins:0,xp:0,
    title:"Load the boat",
    hint:"🚶 Walk To 🏗️ and ⤵️ Drop: the crane puts it on board.",
    tip:"After that ⤵️ Drop, add 🚶 Walk To 🏪 and one more ⤵️ Drop: what the boat doesn't need gets sold, and the robot never stops."};
  return isleVoyage;
}
/* May what is ready go up, or sail? The harbour stands at once, like the
   first building did: it is a door, and a child who opened it wants to see
   what is behind it. The boat sails at the builders' hour, and only while
   there is room for one more island. Neither inside a night's sample. */
function isleDue(ready){
  if(typeof nightBusy!=="undefined"&&nightBusy)return false;
  if(!islesState().h)return true;
  if(!window.ccBuildNow&&villageDay(Date.now())<=villageDay(ready))return false;
  if(isleRoom())return true;
  isleHeld=true;
  return false;
}
/* the boat is full while somebody is watching */
function isleFullNews(){
  return isleRoom()?"⛵ The boat is full! It sails at 4 a.m. Come back in the morning to see which island it found."
    :"⛵ The boat is full! It sails as soon as one of your islands is finished.";
}

/* ---------------- on the shore ----------------
   The land tile nearest home, on foot, that has open water beside it. The
   boat lies on that water. A pond does not count (30 tiles do), and neither
   does a tile that would be the cork in somebody's way. Water to the north (the
   harbour would stand in front of its own boat) and a building next door are
   worth eight steps more. */
const ISLE_SEA=30;
function isleSea(k0){
  const seen=new Set([k0]), todo=[k0];
  while(todo.length&&seen.size<ISLE_SEA){
    const k=todo.pop(), x=k%W, y=(k/W)|0;
    for(let d=0;d<4;d++){
      const nx=x+DX[d], ny=y+DY[d]; if(!inB(nx,ny))continue;
      const n=key(nx,ny); if(terrain[n]===T_WATER&&!seen.has(n)){seen.add(n);todo.push(n);}
    }
  }
  return seen.size>=ISLE_SEA;
}
/* the water beside (x,y) a boat could lie on: [direction, key], or null */
function isleBerth(x,y){
  for(const d of [1,3,2,0]){                       // east, west, south, and north last
    const nx=x+DX[d], ny=y+DY[d]; if(!inB(nx,ny))continue;
    const n=key(nx,ny), o=objects.get(n);
    if(terrain[n]===T_WATER&&(!o||o.type==="boat")&&isleSea(n))return [d,n];
  }
  return null;
}
/* a building on a tile beside it: the two pictures would stand in each other */
function isleCrowded(x,y){
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const o=inB(x+dx,y+dy)&&objects.get(key(x+dx,y+dy));
    if(o&&(o.type==="vill"||o.type==="home"||o.type==="market"||o.type==="chest"))return true;
  }
  return false;
}
function isleSpot(){
  const keep=[[homePos.x,homePos.y],[marketPos.x,marketPos.y],[homePos.x-2,homePos.y]];
  const start=key(homePos.x,homePos.y+1), far=new Map([[start,0]]), todo=[start];
  let best=null;
  for(let i=0;i<todo.length;i++){
    const k=todo[i], x=k%W, y=(k/W)|0, n=far.get(k);
    if(best&&n>best.n)break;
    if(!objects.has(k)&&x>0&&y>0&&x<W-1&&y<H-1&&terrain[k]!==T_WATER&&
       !keep.some(p=>Math.max(Math.abs(x-p[0]),Math.abs(y-p[1]))<3)&&!robots.some(r=>r.x===x&&r.y===y)){
      let open=0; for(let d=0;d<4;d++)if(canWalk(x+DX[d],y+DY[d]))open++;
      const b=open>=2&&isleBerth(x,y);
      if(b){ const c=n+(b[0]===0?8:0)+(isleCrowded(x,y)?8:0); if(!best||c<best.n)best={n:c,x,y}; }
    }
    for(let d=0;d<4;d++){
      const nx=x+DX[d], ny=y+DY[d], v=inB(nx,ny)?key(nx,ny):-1;
      if(v>=0&&!far.has(v)&&canWalk(nx,ny)){far.set(v,n+1);todo.push(v);}
    }
  }
  return best;
}
/* The map and the record agree: one site, on a shore, and beside it the boat
   once the harbour stands. (villageSync, village.js, asks this past the
   sixth building.) */
let isleLook=0;
function isleSync(){
  let site=-1, boat=-1;
  for(const [k,o] of [...objects]){
    if(o.type==="site"){ if(site<0&&isleBerth(k%W,(k/W)|0))site=k; else objects.delete(k); }
    else if(o.type==="boat"){ if(boat<0)boat=k; else objects.delete(k); }
  }
  /* no way to the sea (a wall right round the house): it is looked for again
     every few seconds, not every time a number on the screen moves */
  if(site<0&&islesState().o&&performance.now()>=isleLook){
    const p=isleSpot();
    if(p){site=key(p.x,p.y);objects.set(site,{type:"site"});}
    else isleLook=performance.now()+5000;
  }
  const b=site>=0&&islesState().h?isleBerth(site%W,(site/W)|0):null;
  if(boat>=0&&(!b||b[1]!==boat))objects.delete(boat);
  if(b&&boat!==b[1])objects.set(b[1],{type:"boat"});
}
/* how much of the load is on board, 0 to 1 */
function isleLoaded(){ const p=villageProg(villageCur()); return villageReady()?1:p[1]?p[0]/p[1]:0; }

/* ---------------- it is all there ----------------
   Called by villageCheck when what the site asked for is in and due.
   `overnight` is what the morning's report tells first: the harbour when the
   night's own work finished it, and the boat unless it had been lying there
   full, waiting for an island to be finished. */
let isleHeld=false;
function isleBuilt(){
  const v=villageState(), s=islesState(), at=villageSiteKey();
  const overnight=!window.ccBuildNow&&(villageMorning||(!!s.h&&!isleHeld));
  isleHeld=false;
  v.got={}; v.ready=0;
  if(!s.h){ s.h=1; villageSync(); isleCheer(at); isleOpened(overnight); }
  else isleFound(overnight);
  if(typeof updateHud==="function")updateHud();
  if(typeof saveSoon==="function")saveSoon();
  return true;
}
function isleCheer(at){
  if(at>=0&&typeof burst==="function")for(const how of ["sparkle","coin","water"])burst(at%W,(at/W)|0,how);
  if(typeof robotsCheer==="function")robotsCheer();
  coins+=ISLE_HARBOUR.coins; if(typeof addXP==="function")addXP(ISLE_HARBOUR.xp);
  if(typeof coinFlash==="function")coinFlash();
}
function isleParty(){
  if(typeof confetti==="function")confetti();
  if(typeof sfx==="function"){sfx("build");sfx("level",{at:.5});}
  if(typeof ccFeel==="function")ccFeel("success");
}
function isleOpened(overnight){
  villageCardClose();
  if(overnight)villageNightBuilt.push("harbour");
  villageCele(overnight,"isle:harbour",()=>{
    isleParty();
    CC_EXTRAS.celebrate("⚓","BUILT!","Harbour",'<span>'+ISLE_HARBOUR.perk+'</span>',"Load the boat",
      {onClose:why=>{ if(why==="cta"){ if(typeof navHome==="function")navHome(); villageCardOpen(); } }});
  });
}
function isleFound(overnight){
  const s=islesState(), t=isleTo(), k=s.list.length;
  s.list.push({t,r:s.list.filter(q=>q.t===t).length+1});
  s.to=null;
  isleTidy(); villageCardClose();
  if(overnight){ villageNightBuilt.push("isle:"+(k+1)); if(villageNightBuilt.length>6)villageNightBuilt.shift(); }
  villageCele(overnight,"isle:"+k,()=>isleFoundCard(k));
}
function isleFoundCard(k){
  const L=isleLand(k); if(!L)return;
  isleParty();
  CC_EXTRAS.celebrate("⛵","NEW ISLAND!",L.name,islePicHTML(L.id,"isle-big")+'<span>'+L.line+'</span>'+
    '<span class="isle-sub">Six new stops, and a souvenir at the end of the road.</span>',
    "Take me there",{onClose:why=>{ if(why==="cta")isleGo(k); }});
  islePaint($("ccCele"));
}
/* the programs of islands far behind go; their stars stay */
function isleTidy(){
  const old=islesState().list.length-ISLE_KEEP;
  for(const box of [player.projPrograms,player.projPy])for(const k of Object.keys(box||{})){
    const m=/^pack_isle(\d+)_/.exec(k); if(m&&+m[1]<=old&&isleDone(+m[1]-1))delete box[k];
  }
}

/* ---------------- the six stops ----------------
   A made board (islegen.js) dressed as a chapter's level: the blocks it hands
   out, its words, its 💡 and its answer. Nothing below is random: an island's
   number picks its boards and their names. */
const ISLE_NAMES={
  gem   :["The Glitter Trail","Crystal Stairs","Pick and Go","The Treasure Walk","The Miner's Round","Shiny Steps","The Deep Cave","Sparkle by Sparkle"],
  keys  :["The Old Gate","A Key in the Grass","The Locked Garden","Who Locked This?","The Rusty Lock","The Quiet Room","The Long Way to the Key","The Magic Word"],
  wind  :["The North Wind","A Strong Breeze","The Windy Pass","Blown Off Course","The Whirlwind","Tailwind","Follow the Arrows","The Weather Vane"],
  forest:["The Lumber Trail","Into the Woods","Between the Pines","The Old Forest","The Woodcutter's Round","Look Out Below!","The Shady Path","Tree by Tree"],
  portal:["Through the Wall","Here and There","The Other Side","One Step, Far Away","In and Out","The Swirl","A Hole in the Air","The Shortcut"],
  bridge:["Stepping Stones","Over the River","The Broken Bridge","Dry Feet","The Deep Ditch","One Block at a Time","The Careful Crossing","The Bridge Builder"],
  build :["Brick by Brick","The Brick Stairs","The Mason's Round","A Pattern in the Grass","The Little Wall","The Endless Row","Lay and Step","The Brick Carpet"],
  stone :["The Stone Stairs","The Winding Road","Round the Rocks","The Goat Path","The Long Ridge","The Quarry Road","The Lookout","Zig and Zag"],
  /* Foggy Island: three kinds of stop */
  feel    :["Feel the Wall","The Misty Maze","Follow the Wall","The Hidden Way"],
  ask     :["Look Before You Build","A Question at Every Step","Here? Or Here?","The Patchy Field"],
  feelgems:["Lights in the Fog","What Glitters There?","The Foggy Round","The Lost Crystals"],
  bug     :["One Thing Wrong","The Sneaky Bug","So Near!","So Close!","Not Quite Right","The Stubborn Bug","Something's Off","A Tiny Mistake"]
};
/* what the robot says over the board; the kinds the Daily Puzzle has too are
   said in its words (DAY_SAY, daily.js) */
const ISLE_SAY={
  keys   :"The 🚪 is locked. Take me over the 🔑 first, and then to the 🚩.",
  keys2  :"Two locked doors! Each 🚪 opens with the 🔑 of its own colour. Take me to the 🚩.",
  portal :"There is no way through this wall. Lead me into the 🌀: I come out of the other one, still facing the same way.",
  portal2:"Two pairs of 🌀! I go into one and come out of the other one of the same colour. Take me to the 🚩.",
  wind   :"It is windy here: I can leave an ➡️ arrow tile only the way it points. Take me to the 🚩.",
  bridge :"I can't walk over a 🕳️. But a block I carry there and drop in fills it. Take me to the 🚩."
};
const ISLE_BUG={chop:"This program should chop every 🌳, but one thing in it is wrong. Find it and fix it."};
const ISLE_IDEA={
  keys  :"Go over the way with your finger: to the 🔑, then through the 🚪. Which steps come back again and again?",
  portal:"Read the steps before the 🌀 and the steps after it as one long row. Which of them come back again and again?",
  wind  :"An arrow that points away from where you want to go is as good as a wall. Look for the way where every arrow agrees with you.",
  bridge:"Every hole is the same job: pick up, face the hole, drop, walk over. Write it for one hole, then repeat it."
};
const ISLE_BLOCKS={bridge:["move","turnL","turnR","pickUp","drop","repeat"]};
function isleLevel(q,k,i){
  const p=CC_ISLEGEN.make(q.t,q.r,k,i), L=ISLE_BY[q.t], bug=!!p.bad;
  const say=p.kind+((p.kind==="keys"&&p.tiles.filter(t=>t[2]==="key").length>1)||(p.kind==="portal"&&p.tiles.filter(t=>t[2]==="portal").length>2)?"2":"");
  const pool=ISLE_NAMES[bug?"bug":ISLE_NAMES[p.kind]&&q.t==="fog"?p.kind:q.t];
  const lv={em:bug?"🐞":L.em,name:pool[(pool.length===8?bug?k:k*3+i:k+(i/3|0))%pool.length],diff:p.hard,maxBlocks:p.max,
    gw:p.gw,gh:p.gh,start:p.start,tiles:p.tiles,cells:[],initial:p.bricks,
    allowed:(ISLE_BLOCKS[p.kind]||DAY_BLOCKS[p.kind]||DAY_BLOCKS.walk).slice(),
    desc:bug?(p.act==="chop"?ISLE_BUG.chop:DAY_BUG[p.act==="collect"?"gems":p.act==="build"?"build":"walk"]):ISLE_SAY[say]||DAY_SAY[p.kind],
    sol:dayProg(p.sol,p.act)};
  if(p.act==="collect"){lv.items=p.acts;lv.goalType="collect";}
  else if(p.act==="chop"){lv.trees=p.acts;lv.goalType="chop";}
  else if(p.goal){lv.goal=p.goal;lv.goalType="reach";}
  else lv.cells=p.acts;
  if(bug){lv.bug=1;lv.preset=dayProg(p.bad,p.act);}
  const idea=bug?DAY_IDEA.bug:ISLE_IDEA[p.kind]||DAY_IDEA[p.kind]; if(idea)lv.idea=idea;
  return lv;
}
/* island number k as a chapter: everything that knows a chapter (the path,
   the stars, the win cards) knows this one. Made when it is first looked at,
   and kept while the page is open. */
const isleMade=new Map();
function islePack(k){
  const q=islesState().list[k], L=isleLand(k); if(!L)return null;
  const id=k+q.t+q.r; let p=isleMade.get(id);
  if(!p){
    p={id:"isle"+(k+1),isle:k,land:q.t,em:L.em,name:L.name,diff:Math.min(3,q.r),coins:150+50*Math.min(5,q.r),xp:80+20*Math.min(5,q.r),desc:L.line,stages:[]};
    for(let i=0;i<CC_ISLEGEN.STOPS;i++)p.stages.push(isleLevel(q,k,i));
    isleMade.set(id,p);
  }
  return p;
}
/* by the name a chapter has: "isle12" (puzzlePack, chapters.js) */
function islePackOf(id){ const m=/^isle(\d{1,3})$/.exec(id||""); return m&&+m[1]?islePack(+m[1]-1):null; }
const islePacks=()=>islesState().list.map((q,k)=>islePack(k)).filter(Boolean);

/* ---------------- the end of a road ----------------
   packStageSolved (challenges.js) hands the last stop of an island here. The
   souvenir is on the shelf the moment the card is; the card is the way to
   put it in the world. */
function isleWon(c,stars,earned){
  const L=isleLand(c.isle), s=islesState(), st=mgState; if(!L)return false;
  if(earned){ s.free[L.id]=(s.free[L.id]||0)+1; if(typeof saveSoon==="function")saveSoon(); }
  const mine=s.free[L.id]>0;
  mgWinCard("🎁","ISLAND COMPLETE!",L.name,stars+(earned?'<span class="star-pay">+'+earned+' 🪙 +'+c.xp+' ⭐</span>':'')+
    '<span class="isle-won">'+isleGiftHTML(L.id)+'<span class="isle-wt"><span class="isle-wk">Your souvenir</span><b>'+L.gift+'</b></span></span>',
    mine?"Put it in my world":"Awesome! 🎉",
    {alt:mine?"Later":null,onClose:why=>{
      if(mgState!==st)return;
      if(why==="cta"&&mine){ mgExit(false); isleGiftPlace(L.id); }
      else mgExit(true);
    }});
  return true;
}

/* ---------------- the bar in the world ----------------
   While the boat is loaded, the load. Full, it asks for nothing: then the
   next stop is what there is to do, and with no stop left, the morning. */
function isleStep(){
  const st=villageCur(), ready=villageReady(), s=islesState();
  const card={id:"village",go:()=>villageCardOpen(null,"journey")};
  if(!ready)return Object.assign(card,{em:st.em,title:st.title,hint:st.hint,prog:()=>villageProg(st),chips:()=>villageChips(villageCount())});
  if(s.h){
    const nx=islNext();
    if(nx)return {id:"village",em:"🏝️",title:nx[0].stages[nx[1]].name,
      hint:"The next stop on "+(nx[0].isle==null?"the Island Path":nx[0].name)+".",
      go:()=>isleGo(nx[0].isle==null?null:nx[0].isle)};
  }
  return Object.assign(card,{em:"🌙",title:"The boat sails at 4 a.m.",hint:"Come back in the morning to see which island it found."});
}

/* ---------------- in the morning's report ----------------
   night.js draws the rows; an island found is one of its own. */
const isleOfNight=id=>{ const m=/^isle:(\d{1,3})$/.exec(id||""); return m?+m[1]-1:-1; };
function isleNight(id,el){
  const k=isleOfNight(id), L=k>=0&&isleLand(k); if(!L)return null;
  const c=el("div","nt-built nt-isle"), pic=el("canvas","isle-pic"), m=el("div","nt-mid"), t=el("div","nt-nm");
  pic.dataset.land=L.id; pic.setAttribute("aria-hidden","true");
  t.appendChild(el("span",null,"The boat found:")); t.appendChild(el("span",null,L.name));
  m.appendChild(t); m.appendChild(el("div","nt-job",L.line));
  c.appendChild(pic); c.appendChild(m); islePaint(c);
  return c;
}

/* ---------------- the pictures ----------------
   An island seen from the boat, round (scene-art.js), and its souvenir. A
   canvas is asked for in the markup and painted once the markup is in. */
function islePicHTML(t,cls){ return '<canvas class="isle-pic '+(cls||"")+'" data-land="'+t+'" aria-hidden="true"></canvas>'; }
function isleGiftHTML(t,dark){ return '<span class="isle-gift'+(dark?" dark":"")+'" aria-hidden="true">'+(CC_SPRITES.art?CC_SPRITES.art("g_"+t):"")+'</span>'; }
function islePaint(root){
  if(!root||!window.CC_SCENE||!CC_SCENE.isle)return;
  requestAnimationFrame(()=>root.querySelectorAll("canvas.isle-pic:not(.on)").forEach(cv=>{
    const w=cv.clientWidth; if(!w)return;
    cv.classList.add("on"); CC_SCENE.isle(cv,cv.dataset.land,w);
  }));
}

/* ---------------- the card at the harbour ----------------
   The build card (villageCardOpen, village.js) for the two stages past the
   village. While the harbour is being built it is a building's card; at the
   boat it asks where to, shows the load, and says when it sails. */
const isleSail=()=>isleRoom()
  ?{em:"🌙",t:"Sails at 4 a.m.",s:"The boat is full. Come back in the morning to see which island it found."}
  :{em:"⛵",t:"The boat is full",s:"It sails as soon as one of your islands is finished."};
function isleWhere(){
  const to=isleTo(), ask=islesState().list.length?"Where to now?":"Where to first?";
  let h='<div class="isle-to" role="group" aria-label="'+ask+'">';
  for(const t of isleChoices()){
    const L=ISLE_BY[t], on=t===to;
    h+='<button type="button" class="isle-opt'+(on?" on":"")+'" data-act="to-'+t+'" aria-pressed="'+on+'">'+
      islePicHTML(t)+'<b>'+L.name+'</b></button>';
  }
  return '<div class="vn-h">'+ask+'</div>'+h+'</div>';
}
function isleBodyHTML(){                    // from the choice down: the card's and the page's
  if(villageReady()){ const q=isleSail();
    return '<div class="vc-night"><span class="vc-moon" aria-hidden="true">'+q.em+'</span><div class="vil-hd"><b>'+q.t+'</b><small>'+q.s+'</small></div></div>'; }
  return isleWhere()+villageNeedsHTML(villageCount());
}
function isleCardHTML(){
  const st=villageCur(), s=islesState();
  let h='<div class="vc-head"><span class="vil-em" aria-hidden="true">'+st.em+'</span><div class="vil-hd"><b id="vcName">'+st.name+'</b>'+
    '<small class="isle-voy"><span>Voyage</span> <span>'+(s.list.length+1)+'</span></small></div>'+
    '<button type="button" class="vc-x" data-act="x" aria-label="Close">✕</button></div>'+(villageReady()?isleBodyHTML()+fbCardHTML():fbCardHTML()+isleBodyHTML());
  let bt="";
  if(!villageReady()){
    if(villageBankHas())bt+='<button type="button" class="vc-btn main" data-act="bank"><span aria-hidden="true">🏦</span> <span class="t"></span></button>';
    bt+='<button type="button" class="vc-btn" data-act="code">🧩 Code</button>';
  }
  if(s.list.length)bt+='<button type="button" class="vc-btn" data-act="isles">🏝️ My islands</button>';
  if(bt)h+='<div class="vil-btns">'+bt+'</div>';
  if(!villageReady())h+='<div class="vc-how">'+st.tip+'</div>';
  return h;
}
/* the same on the village page (villagePlan) */
function islePlanHTML(){
  const st=villageCur(), s=islesState(), ready=villageReady();
  let h='<div class="ord-card vil-card now"><div class="vil-head"><span class="vil-em">'+st.em+'</span><div class="vil-hd"><b>'+st.name+'</b>'+
    (s.h?'<small class="isle-voy"><span>Voyage</span> <span>'+(s.list.length+1)+'</span></small>':'<small class="vil-state now">Being built now</small>')+'</div></div>'+
    (s.h?isleBodyHTML():villageNeedsHTML(villageCount()))+'<div class="vil-btns">';
  if(!ready&&villageBankHas())h+='<button type="button" class="ord-go" id="vilBank"><span aria-hidden="true">🏦</span> <span class="t"></span></button>';
  h+='<button type="button" class="ord-go vil-code" id="vilSite">'+(s.h?'⛵ Show the boat':'🏗️ Show the site')+'</button>';
  if(!ready)h+='<button type="button" class="ord-go vil-code" id="vilCode">🧩 Open the code editor</button>';
  if(s.list.length)h+='<button type="button" class="ord-go vil-code" id="vilIsles">🏝️ My islands</button>';
  return h+'</div>'+(ready?'':'<div class="ord-tip">'+st.tip+'</div>')+'</div>';
}
const isleShape=()=>[islesState().h,islesState().list.length,isleTo(),isleRoom()?1:0].join(",");

/* ---------------- on the map ----------------
   The site is the harbour, with a ghost of it while it is being built; the
   boat lies on the water beside it, lower the more there is on board. */
function isleDraw(o,x,y,t,bare){
  if(o.type==="boat"){
    const f=isleLoaded(), still=!!(window.CC_LAND&&CC_LAND.calm&&CC_LAND.calm());
    const up=still?0:Math.sin(t/900)*1.3, tip=still?0:Math.sin(t/1300)*.03;
    const fx=(x+.5)*TILE, fy=(y+.86)*TILE;
    ctx.save();
    ctx.fillStyle="rgba(8,40,80,.26)";ctx.beginPath();ctx.ellipse(fx,fy-3,TILE*.5,TILE*.13,0,0,6.2832);ctx.fill();
    ctx.translate(fx,fy+up+f*3);ctx.rotate(tip);ctx.translate(-fx,-fy);
    standName(f>=1?"boatfull":f>0?"boathalf":"boat","boat",x,y,true);
    ctx.restore();
    return;
  }
  if(!islesState().h){
    ctx.globalAlpha=.3;standName("vharbour","vill",x,y,true);ctx.globalAlpha=1;
    standPic("🏗️","site",x,y,bare);
  }else{
    standName("vharbour","vill",x,y,bare);
    if(!bare)lightUp("vharbour","vill",x,y);
  }
  if(!villageReady())villageBar(x,y);
}

/* ---------------- souvenirs ----------------
   One a land, in 🔨 Build (build.js, the 🎁 shelf), once its island was
   finished. The first is a gift. One more of the same costs coins, and one
   taken off the map goes back on the shelf: it is never lost and never sold. */
const ISLE_COPY=500;
for(const L of ISLE_LANDS){
  const d={id:"g_"+L.id,em:"🎁",name:L.gift,cat:"gifts",cost:{},solid:1,gift:L.id};
  DECOR.push(d);DECOR_BY[d.id]=d;
}
DECOR_CATS.push({id:"gifts",name:"🎁 Souvenirs",show:()=>ISLE_LANDS.some(L=>isleGiftMine(L.id))});
/* was one ever won? */
function isleGiftMine(t){
  const s=islesState();
  return isleGiftFree(t)>0||s.list.some((q,k)=>q.t===t&&isleDone(k));
}
const isleGiftFree=t=>islesState().free[t]|0;                 // on the shelf, paid for
const isleGiftCan=t=>isleGiftFree(t)>0||coins>=ISLE_COPY;
const isleGiftCost=t=>{const n=isleGiftFree(t); return n>1?"Free ×"+n:n?"Free":ISLE_COPY+" 🪙";};
function isleGiftPay(t){
  const s=islesState();
  if(s.free[t]>0){ if(!--s.free[t])delete s.free[t]; }
  else{ coins-=ISLE_COPY; if(typeof coinFlash==="function")coinFlash(); }
}
function isleGiftBack(t){ const s=islesState(); s.free[t]=(s.free[t]||0)+1; }
/* from the win card: the world, in Build, with it in the hand */
function isleGiftPlace(t){
  if(typeof navHome==="function")navHome();
  buildCat="gifts"; buildSel="g_"+t;
  follow=false;
  setTimeout(()=>{ if(typeof mgState==="undefined"||!mgState)toggleBuild(true); },260);
}
/* What turns on one of them is a picture of its own, laid over the rest or
   under it: which, the middle of it on the picture (of 48), its size, its
   speed (radians a ms) and how it stands when nothing may move. */
const ISLE_TURN={
  g_wind  :{still:"g_windb",turn:"sails",cy:24,k:1,v:.0009,at:.3},
  g_portal:{still:"g_portalb",turn:"swirl",cy:32,k:.61,v:.0012,at:0,under:1}
};
const isleTurned={};
function isleTurn(m,x,y,a){
  const [wt,ft]=standOf("souv"), w=wt*TILE, s=w*m.k, c=isleTurned[m.turn]||(isleTurned[m.turn]=CC_SPRITES.tall(m.turn,s));
  ctx.save();ctx.translate((x+.5)*TILE,(y+ft)*TILE-w*1.25+m.cy*w/48);ctx.rotate(a);ctx.drawImage(c,-s/2,-s/2,s,s);ctx.restore();
}
function isleGiftDraw(o,x,y,t,bare){
  const n=o.deco, m=ISLE_TURN[n];
  if(!m)standName(n,"souv",x,y,bare);
  else{
    const a=m.at+(window.CC_LAND&&CC_LAND.calm&&CC_LAND.calm()?0:t*m.v);
    if(m.under)isleTurn(m,x,y,a);
    standName(m.still,"souv",x,y,bare);
    if(!m.under)isleTurn(m,x,y,a);
  }
  if(!bare)lightUp(n,"souv",x,y);
}

/* ---------------- the page ----------------
   The Island Path (island.js) shows one road at a time. Once there is a
   harbour, or an island, a strip across the top holds them all: the first,
   big island, every one found since, and the boat, which is where the next
   one comes from. */
let isleSel=null, isleWant;                // the island on the page (null: the big one); one asked for from outside
function isleGo(k){ isleWant=k; if(typeof hubPage==="function")hubPage("puzzles"); }
/* the page is opened afresh: on the island asked for, or where the next stop is */
function isleFresh(){
  if(isleWant!==undefined)isleSel=isleWant;
  else{ const nx=islNext(); isleSel=nx&&nx[0].isle!=null?nx[0].isle:null; }
  isleWant=undefined;
}
/* the pack whose road is on the page, or null for the big island's regions */
function isleShown(){ return isleSel==null?null:islePack(isleSel); }
function isleStrip(sec){
  const s=islesState(); if(!isleHarbour()&&!s.list.length)return;
  const row=islEl("div","isle-strip"); row.setAttribute("role","group"); row.setAttribute("aria-label","Your islands");
  const item=(on,pic,name,sub,fn,cls)=>{
    const b=islEl("button","isle-it"+(on?" on":"")+(cls?" "+cls:"")); b.type="button";
    b.setAttribute("aria-pressed",String(!!on));
    b.appendChild(pic); b.appendChild(islEl("b",null,name)); if(sub)b.appendChild(sub);
    b.addEventListener("click",fn); row.appendChild(b); return b;
  };
  const pic=t=>{const c=islEl("canvas","isle-pic"); c.dataset.land=t; c.setAttribute("aria-hidden","true"); return c;};
  const count=(n,all)=>islEl("small",n>=all?"ok":null,n>=all?"✓":n+"/"+all);
  const pick=k=>()=>{ if(isleSel===k)return; isleSel=k; if(typeof sfx==="function")sfx("tap"); isleRedraw(); };
  let n=0,all=0; for(const p of PUZZLE_PACKS)p.stages.forEach((x,i)=>{all++;if(islStopDone(p,i))n++;});
  item(isleSel==null,pic("home"),"The Big Island",count(n,all),pick(null));
  /* the newest first: with thirty of them, the one being walked is not at the far end */
  s.list.map((q,k)=>k).reverse().forEach(k=>{
    const p=islePack(k); if(!p)return;
    item(isleSel===k,pic(p.land),p.name,count(p.stages.filter((x,i)=>islStopDone(p,i)).length,p.stages.length),pick(k));
  });
  if(isleHarbour()){
    const ic=islEl("span","isle-bt"); ic.setAttribute("aria-hidden","true"); ic.appendChild(islEl("span",null,"⛵"));
    const f=Math.round(isleLoaded()*100);
    const b=item(false,ic,"The Boat",islEl("small",f>=100?"ok":null,f>=100?"Full":f+"%"),()=>{
      if(typeof navHome==="function")navHome(); setTimeout(()=>villageCardOpen(),320); },"next");
    row.insertBefore(b,row.children[1]);
  }
  sec.appendChild(row);
  if(typeof edgeFade==="function")edgeFade(row,"x");
  islePaint(row);
  requestAnimationFrame(()=>{ const on=row.querySelector(".isle-it.on"); if(on)row.scrollLeft=Math.max(0,on.offsetLeft-row.clientWidth/2+on.offsetWidth/2); });
}
/* another island picked on the strip: only the page's own section changes,
   and the strip stays where the finger left it */
function isleRedraw(){
  const old=document.querySelector("#projList .isl-sec"); if(!old)return;
  const x=old.querySelector(".isle-strip"), left=x?x.scrollLeft:0, box=document.createElement("div");
  renderIsland(box);
  const sec=box.firstChild; old.replaceWith(sec);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{ const r=sec.querySelector(".isle-strip"); if(r)r.scrollLeft=left; }));
}
/* what stands at the end of the big island's road: where more comes from */
function isleMore(){
  if(!isleOn())return "When your village is complete, the robots build a harbour. Then a boat finds new islands.";
  if(!islesState().h)return "Your robots are building a harbour. Then a boat finds new islands.";
  return "The boat in your harbour finds new islands.";
}

/* ---------------- the first time ----------------
   The village is complete (just now, or long ago in a save from before there
   was a harbour): a card says there is a sea, and where. After the morning's
   report and the Town Hall's own card, never before, and over the world only:
   nothing the player is doing in the editor brought it, and it came down over
   the program they were writing. (villageTick.) */
function isleTick(){
  const s=islesState();
  if(s.o||performance.now()<isleLook||villageCeleQ.length||(typeof nightPending==="function"&&nightPending()))return;
  s.o=1; villageSync();
  if(villageSiteKey()<0){ s.o=0; return; }           // no way to the sea yet (isleSync)
  if(typeof saveSoon==="function")saveSoon();
  whenCalm("isle:open",()=>{
    isleParty();
    CC_EXTRAS.celebrate("⚓","A NEW GOAL","The Harbour",
      '<span>Your village is complete, and past the shore there is a whole sea. Build a harbour, fill the boat, and see which islands are out there.</span>',
      "Show me where",{onClose:why=>{ if(why==="cta"){ if(typeof navHome==="function")navHome(); villageCardOpen(); } }});
  },Infinity,true);
}
