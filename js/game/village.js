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
     - what is already in the 🏦 Bank can be sent from the build card
       or the village page;
     - when nothing is missing (and, for two of them, the fleet is big
       enough) it is the player's turn: the building is made in HTML, one
       missing value a part (workshop.js), and put down on the map where
       the player wants it (town.js). Then it stands on six tiles, pays
       out, gives the fleet a power, and can be gone into (rooms.js).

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
   title:"Build the Builders' Camp", make:"Make the Builders' Camp",
   hint:"Bring 30 🪵 to the 🏗️ site: 🚶 Walk To 🏗️, then ⤵️ Drop.",
   tip:"One robot can build this one. Gather wood until the bag is full, then 🚶 Walk To 🏗️ and ⤵️ Drop — and put it all inside ♾️ Forever so it never stops."},
  {id:"sawmill", em:"🪚", name:"Sawmill", need:{wood:50,stone:20}, coins:100, xp:60,
   perk:"Trees grow back twice as fast.",
   title:"Build the Sawmill", make:"Make the Sawmill",
   hint:"It needs wood and stone. Give each to a different robot.",
   tip:"Two things at once: one robot gathers wood and another gathers stone, each running its own loop. That is a fleet working in parallel."},
  {id:"charger", em:"🔋", name:"Charging Station", need:{stone:40,iron:15,water:10}, coins:140, xp:80,
   perk:"Robots recharge their 🔋 battery twice as fast.",
   title:"Build the Charging Station", make:"Make the Charging Station",
   hint:"Stone, iron and water. 🪣 Scoop water at the shore.",
   tip:"Water is gathered with 🚶 Walk To 💧 and then 🪣 Scoop. Tipi floats on water, so its trips are the shortest."},
  {id:"forge", em:"⚒️", name:"Forge", need:{wood:40,stone:50,iron:30}, robots:3, coins:200, xp:100,
   perk:"Every robot's bag holds 2 more.",
   title:"Build the Forge", make:"Make the Forge",
   hint:"A big one: it needs a fleet of 3 robots.",
   tip:"Give a third robot the same loop. 🚶 Walk To already sends each robot to a different tree or rock, so the fleet spreads out on its own."},
  {id:"factory", em:"🏭", name:"Robot Factory", need:{stone:60,iron:50,crystal:6}, coins:260, xp:120,
   perk:"A free robot rolls off the line: Sabli the porter.",
   title:"Build the Robot Factory", make:"Make the Robot Factory",
   hint:"💎 Crystals are rare: send a scout to find them.",
   tip:"Crystals hide among the rocks and come back slowly. Let one robot hunt for 💎 while the others keep bringing stone and iron."},
  {id:"hall", em:"🏛️", name:"Town Hall", need:{wood:80,stone:80,iron:40,crystal:12,water:30}, robots:4, coins:500, xp:200,
   perk:"The village is finished — and you are its founder!",
   title:"Build the Town Hall", make:"Make the Town Hall",
   hint:"The last and biggest. Every robot, every loop.",
   tip:"Everything you have learned, at once: a fleet of four, each on its own loop. What you put in the 🏦 Bank can go straight to the site too."}
];
const VILLAGE_BY={}; for(const s of VILLAGE)VILLAGE_BY[s.id]=s;
/* where each one waits until the player says otherwise, counted from home (the
   middle of its front row, town.js): a village round the house the player
   started in, with a street between any two of them */
const VIL_SPOT=[[-4,4],[4,4],[-4,-2],[4,-2],[0,6],[0,-4]];
const VIL_RES=["wood","stone","iron","crystal","water","veg","plank"];   // the last two are the boat's (jobs.js GOODS)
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
  /* when the site got the last of what it needs, and when the last building
     went up (villageCanMake). A time from the future is no time at all. */
  const when=t=>{t=+t;return isFinite(t)&&t>0&&t<=Date.now()+60000?t:0;};
  v.ready=when(v.ready); v.up=when(v.up);
  /* how many of its parts the player has made so far (workshop.js) */
  v.mk=v.ready?Math.max(0,Math.min(9,Math.floor(+v.mk||0))):0;
  for(const k of Object.keys(v.got)){
    const n=Math.floor(+v.got[k]);
    if(VIL_RES.indexOf(k)<0||!(n>0))delete v.got[k]; else v.got[k]=n;
  }
  return v;
}
const villageIsOpen=()=>!!villageState().open;
const villageCount=()=>villageState().n;
/* stage i: one of the six, and past them the harbour and its boat (isles.js),
   which ask the site for things in the same shape */
function vilAt(i){ return VILLAGE[i]||(i===VILLAGE.length&&typeof isleStage==="function"?isleStage():null); }
function villageCur(){ return vilAt(villageState().n); }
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
   The place building i waits at: free, flat, with room for a robot to pass
   (townNear, town.js), as near to VIL_SPOT as there is one. */
function villageSpot(i){
  const want=VIL_SPOT[i]||[0,6];
  return townNear(homePos.x+want[0],homePos.y+want[1]);
}
/* the site's own tile, the one its record is on (never a filler) */
function villageSiteKey(){
  for(const [k,o] of objects)if(o.type==="site"&&!o.p)return k;
  return -1;
}
/* The map and the record agree: one building per stage built, one site
   for the stage being built, nothing for a stage not reached. A save
   edited by hand, a world loaded on top, a building lost — all of it
   comes back to that. So does a village from before v290, which stood on
   single tiles: a building with no `w` is given six, at the nearest place
   that has them. */
function villageSync(){
  const v=villageState();
  if(!v.open)return;
  const past=v.n>=VILLAGE.length&&typeof isleSync==="function";   // the site is on the shore now
  const seen={}, marks=deepMarks(); let site=null;                // what the Deep has on the map (deep.js)
  for(const [k,o] of [...objects]){
    if(o.type!=="vill"&&o.type!=="site")continue;
    if(o.type==="site"&&past&&!o.p&&!o.w)continue;                // the harbour's
    objects.delete(k);
    if(o.p||!o.w)continue;
    const at={x:k%W,y:(k/W)|0,o};
    if(o.type==="site"){ if(!past&&!site&&v.n<VILLAGE.length)site=at; }
    else{ const i=VILLAGE.findIndex(s=>s.id===o.id); if((i>=0?i<v.n:marks.includes(o.id))&&!seen[o.id])seen[o.id]=at; }
  }
  townScan();
  /* the ones that know their place first, then those that look for one */
  const holds=at=>townTiles(at.x,at.y).every(([x,y])=>{
    if(!inB(x,y)||terrain[key(x,y)]===T_WATER)return false;
    const q=objects.get(key(x,y)); return !q||!!TOWN_SOFT[q.type]||q.type==="item"||!!NODE_TYPES[q.type]||q.type==="job";
  });
  const lay=at=>{ if(at&&holds(at)){townLay(at.o,at.x,at.y);return true;} return false; };
  for(const id in seen)if(!lay(seen[id]))delete seen[id];
  if(site&&!lay(site))site=null;
  for(let i=0;i<v.n;i++){
    const s=VILLAGE[i]; if(seen[s.id])continue;
    const p=villageSpot(i); if(p)townLay({type:"vill",id:s.id},p.x,p.y);
  }
  if(past)isleSync();
  else if(v.n<VILLAGE.length&&!site){
    const p=villageSpot(v.n); if(p)townLay({type:"site"},p.x,p.y);
  }
  jobsSync();                                                     // and the places of work they opened (jobs.js)
  deepLay(seen);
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
  if(!n){r.blocked=true;if(typeof sfxIf==="function")sfxIf(r,"miss");fbLeft(r);return 0;}
  r.pop=1;
  if(typeof todayEv==="function")todayEv("site",null,n);   // 📜 today's tasks (today.js)
  if(typeof addPop==="function")addPop(ax,ay,"🏗️ +"+n);
  if(typeof burst==="function")burst(ax,ay,"stone");
  if(typeof sfxIf==="function")sfxIf(r,"build");
  villageCheck();
  fbLeft(r);                               // 🎒 what it did not want (fullbag.js)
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
    if(typeof todayEv==="function")todayEv("site",null,n);
    if(typeof ccFeel==="function")ccFeel("commit");
    if(typeof sfx==="function")sfx("bank");
    const k=villageSiteKey(); if(k>=0&&typeof burst==="function")burst(k%W,(k/W)|0,"stone");
    if(!villageCheck())toast("🏦 "+n+" from the bank went to the build site.");
    if(typeof updateHud==="function")updateHud();
    if(typeof saveSoon==="function")saveSoon();
  }
  return n;
}

/* ---------------- building ----------------
   A site that has everything it needs is READY, and from there on it is the
   player's: they make the building (workshop.js) and say where it stands
   (town.js), and it goes up while they look (villageRaise). Until v290 the
   builders put it up at the first 4 a.m. after; the owner asked for the
   player to be the one who makes it.

   One a day all the same, however fast the robots are, so the village is a
   week and not an evening: the next one can be made from the first 4 a.m.
   after the last one went up. The first has nothing before it, so it never
   waits (v257: the owner paid for his in the evening, was told to come back
   in the morning, and took the game for broken). And one that waits says from
   WHEN, "from 4 a.m." (those words assume VIL_DAWN is 4; change them in
   i18n.js with it). No countdown: the clock is a fact.

   The harbour and the boat (isles.js) are not made in the workshop. The boat
   sails at the first 4 a.m. after it is full (isleDue). */
const VIL_DAWN=4;                          // the hour a new day starts for the builders
function villageDay(t){
  const d=new Date(t-VIL_DAWN*3600000);
  return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
}
/* a site that has everything */
function villageReady(){ const v=villageState(); return !!(v.open&&villageCur()&&v.ready); }
/* and whose building can be made today */
function villageCanMake(){
  const v=villageState();
  if(!villageReady()||v.n>=VILLAGE.length)return false;
  return !v.up||!!window.ccBuildNow||villageDay(Date.now())>villageDay(v.up);
}
/* all its parts are made: it only needs a place */
function villageMade(){ return villageCanMake()&&typeof workParts==="function"&&villageState().mk>=workParts(villageCur().id); }
/* what goes up with nobody's hand on it: the harbour and the boat, and in a
   test that is about something else (ccBuildNow) any building */
function villageDue(){
  const v=villageState();
  if(!villageReady())return false;
  return v.n>=VILLAGE.length?isleDue(v.ready):!!window.ccBuildNow;
}
/* what went up because a night passed, for the report (isles.js) */
let villageNightBuilt=[], villageMorning=false;
function villageWake(){ villageMorning=true; try{ return villageCheck(); }finally{ villageMorning=false; } }
function villageCheck(){
  const v=villageState(), st=villageCur();
  if(!v.open||!st)return false;
  if(Object.keys(villageLeft(st)).length||!villageFleetOk(st))return false;
  const first=!v.ready;
  if(first){
    v.ready=(typeof nightWallT!=="undefined"&&nightWallT)||Date.now();
    if(typeof saveSoon==="function")saveSoon();
  }
  if(villageDue())return v.n>=VILLAGE.length?isleBuilt():villageRaise();
  /* said once, and never in a night: there the report says it (night.js) */
  if(first&&!(typeof nightBusy!=="undefined"&&nightBusy)){
    if(v.n>=VILLAGE.length)worldNews(isleFullNews(),true,Infinity);
    else if(villageCanMake())villageFull(st);
    else worldNews("🌙 Everything is here! From 4 a.m. you can make it: one building a day.",true,Infinity);
    villageLive(true); villageCardLive();
  }
  return false;
}
/* the robots have brought everything: a moment of its own, and the way in */
function villageFull(st){
  villageCele(false,"village:full:"+st.id,()=>{
    if(typeof sfx==="function")sfx("level");
    if(typeof ccFeel==="function")ccFeel("success");
    CC_EXTRAS.celebrate("🏗️","EVERYTHING IS HERE!",st.name,
      '<span>Your robots brought it all. Now you make the building: in every part one word of the code is missing.</span>',
      "Let's make it",{onClose:why=>{ if(why==="cta")villageMake(); }});
  });
}
/* the next thing to do about a site that has everything */
function villageMake(){
  if(!villageCanMake())return false;
  villageCardClose();
  if(villageMade())return townPlace("new",villageCur().id);
  return typeof workOpen==="function"&&workOpen(villageCur().id);
}
/* It goes up at (x,y), or where the site is: coins, its power, the next site,
   and the card once it stands. */
function villageRaise(x,y){
  const v=villageState(), st=villageCur();
  if(!v.open||!st||v.n>=VILLAGE.length||!v.ready)return false;
  const m=townMains().find(q=>q.o.type==="site");
  if(x==null){ const p=m||villageSpot(v.n); if(!p)return false; x=p.x; y=p.y; }
  if(m)townLift(m);
  townLay({type:"vill",id:st.id},x,y);
  v.n++; v.got={}; v.ready=0; v.mk=0; v.up=Date.now();
  coins+=st.coins|0;
  villagePerk(st);
  villageSync();                       // and the next site opens
  if(typeof worldTidy==="function")worldTidy();     // what grew where the site was grows there again
  const wait=townRise(st.id);
  townDust(x,y);
  if(typeof robotsCheer==="function")robotsCheer();
  if(typeof addXP==="function")addXP(st.xp|0);
  if(typeof coinFlash==="function")coinFlash();
  if(typeof updateHud==="function")updateHud();
  if(typeof saveSoon==="function")saveSoon();
  const done=v.n>=VILLAGE.length;
  villageCardClose();                  // the card was about the site; the celebration has the stage now
  if(typeof sfx==="function"){sfx("build");if(wait)sfx("build",{at:wait/2000});}
  /* paid now; the card once it stands there to be seen, and like an order
     filled while the player is inside a level, not before the world is back */
  const cele=()=>{
    if(typeof burst==="function"){burst(x,y,"sparkle");burst(x,y-1,"coin");burst(x,y,"leaf");}
    villageCele(false,"village:"+st.id,()=>{
      if(typeof confetti==="function")confetti();
      if(typeof sfx==="function")sfx("level",{at:.2});
      if(typeof ccFeel==="function")ccFeel("success");
      if(window.CC_EXTRAS)CC_EXTRAS.celebrate(st.em,done?"VILLAGE COMPLETE!":"BUILT!",st.name,
        '<span>'+st.perk+'</span>'+(typeof powerGiftHTML==="function"?powerGiftHTML(st.id):""),
        "Go in",{onClose:why=>{ if(why==="cta"&&typeof roomOpen==="function")roomOpen(st.id); }});
      else bigToast("🎉 "+st.name+" — "+st.perk);
    });
  };
  if(wait)setTimeout(cele,wait+250); else cele();
  villageLive(true);
  return true;
}
/* A building that went up because a night passed waits for the morning
   report (night.js) to have been seen: the report says what happened, the
   card celebrates it. Built while playing, it celebrates at once. */
let villageCeleQ=[];
function villageCele(overnight,key,run){
  const wait=overnight&&typeof nightPending==="function"&&nightPending();
  if(wait)villageCeleQ.push([key,run]);
  /* the first one was being counted over the program (firststeps.js fsSite):
     the player is watching there, so it is said there */
  else if(villageState().n<=1&&typeof fsCard==="function")fsCard(key,run);
  else whenCalm(key,run,Infinity,true);
}
function villageCeleFlush(){
  for(const [k,run] of villageCeleQ.splice(0))whenCalm(k,run,Infinity,true);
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
  if(villageCount()>=VILLAGE.length)return isleStep();
  const short=!Object.keys(villageLeft(st)).length&&!villageFleetOk(st);
  const ready=villageReady(), can=villageCanMake();
  return {id:"village",em:can?"🔨":ready?"🌙":st.em,title:ready?st.make:st.title,
    hint:can?(villageMade()?"It is ready. Choose where it stands.":"Everything is here. Now you make it, part by part."):
      ready?"Everything is here. You can make it from 4 a.m.":
      short?"Everything is here — it just needs "+st.robots+" robots.":st.hint,
    prog:()=>villageProg(st),
    /* the card in the world says WHAT, not "23/70" of everything at once */
    chips:()=>villageChips(villageState().n),
    make:can,
    go:()=>{ if(!villageMake())villageCardOpen(null,"journey"); }};
}
function villageGo(){
  if(typeof hubPage==="function")hubPage("village");
}
/* the menu tile's count */
function villageMeta(){ return villageIsOpen()?villageCount()+"/"+VILLAGE.length:"🔒"; }

/* ---------------- what a building needs, and what you have ----------------
   The question a child asks at a build site is "what does it still want,
   and have I got it?", and the answer was spread over three places: a bar
   under the scaffold with no numbers on it, a total on the journey card
   (23/70 — of what?), and rows on a page behind the Me tab that never said
   what was already sitting in the bank or riding in a robot's bag.

   So one set of rows, drawn the same way on the village page and on the
   card that opens in the world: each resource with what was delivered,
   how many are still missing, and where the rest could come from (the
   🏦 Bank, the robots' 🎒 bags). The fleet is a row of its own where a
   building asks for one. Every word is its own element, because Hebrew
   matches whole text nodes, and numbers change in place, never by
   rewriting the rows. */
const VN_NAME={wood:"Wood",stone:"Stone",iron:"Iron",crystal:"Crystal",water:"Water"};
function villageOnHand(k){
  let bag=0;
  for(const r of robots)bag+=Math.max(0,(r.inv&&r.inv[k])|0);
  return {bank:Math.max(0,(typeof stash!=="undefined"&&stash&&stash[k])|0),bag};
}
/* building i's rows. One already standing has everything; one still to
   come has had nothing delivered, but what you hold counts all the same. */
function villageNeeds(i){
  const st=vilAt(i); if(!st)return [];
  const v=villageState(), built=v.open&&i<v.n, now=v.open&&i===v.n, out=[];
  for(const k in st.need){
    const need=st.need[k], got=built?need:now?Math.min(need,v.got[k]||0):0, h=villageOnHand(k);
    out.push({k,em:resOf(k).em,name:VN_NAME[k]||resOf(k).name,got,need,left:need-got,bank:h.bank,bag:h.bag});
  }
  if(st.robots){
    const got=built?st.robots:Math.min(robots.length,st.robots);
    out.push({k:"robots",em:"🤖",name:"Robots",got,need:st.robots,left:st.robots-got,bank:0,bag:0});
  }
  return out;
}
/* the journey card's line: one chip a resource, green once it is all in */
function villageChips(i){
  return villageNeeds(i).map(r=>'<span class="j-chip'+(r.left<=0?' ok':'')+'" data-res="'+r.k+'">'+
    r.em+' '+r.got+'/'+r.need+'</span>').join("");
}
function vnRow(r){
  const made=typeof GOODS!=="undefined"&&GOODS[r.k];
  const hold=r.k==="robots"?"":made?'<span class="vn-bag">'+made.from+'</span>':
    '<span class="vn-bank" hidden><span aria-hidden="true">🏦</span><span class="t"></span></span>'+
    '<span class="vn-bag" hidden><span aria-hidden="true">🎒</span><span class="t"></span></span>';
  return '<div class="vn-row" data-res="'+r.k+'">'+
    '<span class="vn-ic" aria-hidden="true">'+r.em+'</span>'+
    '<div class="vn-main">'+
      '<div class="vn-top"><span class="vn-nm">'+r.name+'</span>'+
        '<span class="vn-ok" aria-hidden="true">✅</span><span class="vn-n"></span></div>'+
      '<div class="vn-bar" aria-hidden="true"><i class="vn-got"></i><i class="vn-have"></i></div>'+
      '<div class="vn-sub"><span class="vn-miss"></span>'+hold+'</div>'+
    '</div></div>';
}
function vnGift(st){
  return '<div class="vn-gift"><span class="vn-gem" aria-hidden="true">🎁</span>'+
    '<div class="vil-hd"><b>What it gives</b><small>'+st.perk+'</small>'+
    /* ⚡ the mode it opens and what it does for energy (power.js) */
    (typeof powerGiftHTML==="function"?powerGiftHTML(st.id):"")+'</div>'+
    '<span class="vil-pay">+'+st.coins+' 🪙</span></div>';
}
/* the rows and what the building gives: the same block on the page and on the card */
function villageNeedsHTML(i){
  let h='<div class="vn-list"><div class="vn-h">What it needs</div>';
  for(const r of villageNeeds(i))h+=vnRow(r);
  const st=vilAt(i);
  return h+'</div>'+(st.perk?vnGift(st):"");      // a voyage pays with an island, and says so itself
}
/* text set only when it changed: the language layer rewrites what it
   translates, so the English last written is kept beside it to compare */
function vnSet(el,txt){ if(el&&el.dataset.v!==txt){el.dataset.v=txt;el.textContent=txt;} }
function vnShow(el,on){ if(el&&el.hidden===!!on)el.hidden=!on; }
function vnFill(root,i){
  if(!root)return;
  for(const r of villageNeeds(i)){
    const row=root.querySelector('.vn-row[data-res="'+r.k+'"]'); if(!row)continue;
    const done=r.left<=0, need=Math.max(1,r.need);
    const pct=x=>Math.max(0,Math.min(100,Math.round(x/need*100)))+"%";
    if(row.classList.contains("done")!==done)row.classList.toggle("done",done);
    vnSet(row.querySelector(".vn-n"),r.got+"/"+r.need);
    /* the bar: delivered, and striped beside it what you already hold */
    const g=row.querySelector(".vn-got"), hv=row.querySelector(".vn-have");
    const have=done?0:Math.min(r.bank+r.bag,r.left);
    if(g&&g.style.width!==pct(r.got))g.style.width=pct(r.got);
    if(hv&&hv.style.width!==pct(have))hv.style.width=pct(have);
    const miss=row.querySelector(".vn-miss");
    vnShow(miss,!done); if(!done)vnSet(miss,r.left+" more");
    const bank=row.querySelector(".vn-bank"), bag=GOODS[r.k]?null:row.querySelector(".vn-bag");
    vnShow(bank,!done&&r.bank>0); if(bank&&!done&&r.bank>0)vnSet(bank.querySelector(".t"),r.bank+" in the bank");
    vnShow(bag,!done&&r.bag>0);   if(bag&&!done&&r.bag>0)vnSet(bag.querySelector(".t"),r.bag+" in bags");
  }
}
function vnBankBtn(b){ if(b)vnSet(b.querySelector(".t"),"Send "+villageBankHas()+" from the bank"); }
function villageCode(){
  $("projects").classList.remove("open");
  $("editor").classList.add("open");
  if(typeof setTab==="function")setTab("blocks");
  if(typeof renderProgram==="function"){renderProgram();renderPy();}
  /* the first building is on the strip over the program, step by step
     (firststeps.js fsSite) */
  if(villageState().n)toast("Add 🚶 Walk To 🏗️ then ⤵️ Drop at the end of your program.");
}

/* ---------------- the page ----------------
   One page of the Projects sheet (hub.js), like Account: it owns no band
   of the catalogue and draws its own rows. Every label is an element of
   its own — Hebrew matches whole text nodes.
   The strip of six across the top is a row of buttons: tap one and the
   card under it shows that building — what it will need, what it gives —
   so "what comes next, and next after that" has an answer too. */
let vilSel=null, vilSelN=-1;
/* the building the page shows: the one picked on the strip, otherwise what
   is on the site: the one being built, or past the sixth the harbour */
function villageSel(){
  const v=villageState();
  if(vilSel!=null&&vilSel>=0&&vilAt(vilSel))return vilSel;
  return vilAt(v.n)?v.n:-1;
}
function villageRows(){
  const el=$("projList"); if(!el)return;
  vilSel=null;                          // a page opened afresh starts at the building being built
  el.appendChild(villageSec());
}
function villageSec(){
  const v=villageState();
  if(vilSelN!==v.n){vilSel=null;vilSelN=v.n;}   // a building went up: back to the one on the site
  const sel=v.open?villageSel():-1;
  const sec=document.createElement("div");sec.className="vil-sec";
  sec.dataset.shape=villageShape();
  let h=v.open?'<div class="vil-strip" role="group" aria-label="Robot Village">':'<div class="vil-strip" aria-hidden="true">';
  VILLAGE.forEach((s,i)=>{
    if(!v.open){h+='<span class="vil-dot">'+s.em+'</span>';return;}
    const c=i<v.n?" done":i===v.n?" now":"";
    h+='<button type="button" class="vil-dot'+c+(i===sel?" sel":"")+'" data-i="'+i+'" aria-label="'+s.name+
       '" aria-pressed="'+(i===sel?"true":"false")+'">'+s.em+'</button>';
  });
  /* ⚓ the harbour is not one of the six: it joins the strip once they stand */
  const har=v.open&&v.n>=VILLAGE.length&&vilAt(v.n);
  if(har)h+='<button type="button" class="vil-dot now'+(sel===v.n?" sel":"")+'" data-i="'+v.n+'" aria-label="Harbour" aria-pressed="'+(sel===v.n)+'">⚓</button>';
  h+='</div>';
  if(har)h+='<div class="vil-crown"><span aria-hidden="true">🏆</span><b>Your village is complete!</b></div>';
  if(!v.open){
    const jn=typeof journeyProgress==="function"?journeyProgress():0;
    const jt=typeof JOURNEY!=="undefined"?JOURNEY.length:9;
    h+='<div class="ord-none vil-lock"><span class="vil-big">🏘️</span>'+
       '<div class="vil-t">The village opens after your journey.</div>'+
       '<small>Six buildings, built by your robot fleet. Finish the journey first — the bar in the world always shows its next step.</small>'+
       '<div class="vil-jn"><span>Journey</span><b>'+jn+'/'+jt+'</b></div>'+
       '<button type="button" class="ord-go ord-code" id="vilNext">▶ The next step</button></div>';
  }else if(sel<0){
    h+='<div class="ord-none vil-done"><span class="vil-big">🏆</span>'+
       '<div class="vil-t">Your village is complete!</div>'+
       '<small>Six buildings, built by your robot fleet. You are its founder.</small></div>';
  }else h+=villagePlan(sel);
  if(v.n){
    h+='<h4 class="qsec vil-sub">Built</h4><div class="vil-list">';
    for(let i=0;i<v.n;i++){
      const s=VILLAGE[i];
      h+='<div class="vil-built"><span class="vil-em">'+s.em+'</span>'+
         '<div class="vil-hd"><b>'+s.name+'</b><small>'+s.perk+'</small>'+
         (typeof powerGiftHTML==="function"?powerGiftHTML(s.id):"")+'</div></div>';
    }
    h+='</div>';
  }
  sec.innerHTML=h;
  if(sel>=0&&sel>=v.n)vnFill(sec,sel);
  vnBankBtn(sec.querySelector("#vilBank"));
  const on=(id,fn)=>{const b=sec.querySelector("#"+id); if(b)b.addEventListener("click",fn);};
  sec.querySelectorAll(".vil-dot[data-i]").forEach(b=>b.addEventListener("click",()=>{
    vilSel=+b.dataset.i;
    if(typeof sfx==="function")sfx("tap");
    villageLive(true);
  }));
  on("vilNext",()=>{
    const s=typeof journeyStep==="function"?journeyStep():null;
    if(s){ if(typeof hubClose==="function")hubClose(); try{s.go();}catch(_){} }
  });
  on("vilBank",()=>{ villageFromBank(); villageLive(true); });
  on("vilShop",()=>{ $("projects").classList.remove("open"); if(typeof openShop==="function")openShop(); });
  on("vilSite",()=>{ $("projects").classList.remove("open"); villageCardOpen(); });
  on("vilCode",villageCode);
  on("vilMake",()=>villageMake());
  on("vilIn",()=>{ if(typeof roomOpen==="function")roomOpen(VILLAGE[villageSel()].id); });
  on("vilIsles",()=>isleGo());
  sec.querySelectorAll(".isle-opt").forEach(b=>b.addEventListener("click",()=>{ isleChoose(b.dataset.act.slice(3)); villageLive(true); }));
  if(sel>=VILLAGE.length)islePaint(sec);
  return sec;
}
/* the card for building i: built, being built, or still to come */
function villagePlan(i){
  if(i>=VILLAGE.length)return islePlanHTML();
  const v=villageState(), s=VILLAGE[i], now=i===v.n, built=i<v.n;
  let h='<div class="ord-card vil-card'+(built?" built":now?" now":" later")+'">'+
     '<div class="ord-top"><span class="ord-shape">Stage '+(i+1)+' of '+VILLAGE.length+'</span>'+
     '<span class="spacer"></span></div>'+
     '<div class="vil-head"><span class="vil-em">'+s.em+'</span>'+
     '<div class="vil-hd"><b>'+s.name+'</b>'+
     (built?'<small class="vil-state ok">Already built</small>':now&&villageReady()?'<small class="vil-state now">'+(villageCanMake()?"Everything is here":"You can make it from 4 a.m.")+'</small>':
       now?'<small class="vil-state now">Being built now</small>':
       '<small class="vil-state">Comes later</small>')+'</div></div>';
  h+=built?vnGift(s):villageNeedsHTML(i);
  if(built)h+='<div class="vil-btns"><button type="button" class="ord-go vil-code" id="vilIn">🚪 Go in</button></div>';
  if(now&&villageReady()){
    if(villageCanMake())h+='<div class="vil-btns"><button type="button" class="ord-go" id="vilMake">🔨 '+(villageMade()?"Choose its place":"Make it")+'</button></div>';
    h+='<div class="ord-how">'+(villageCanMake()?villageMakeSay():"Everything is here. One building a day: you can make this one from 4 a.m.")+'</div>';
  }else if(now){
    h+='<div class="vil-btns">';
    if(villageBankHas())h+='<button type="button" class="ord-go" id="vilBank"><span aria-hidden="true">🏦</span> <span class="t"></span></button>';
    if(!villageFleetOk(s))h+='<button type="button" class="ord-go" id="vilShop">🛒 Buy a robot</button>';
    h+='<button type="button" class="ord-go vil-code" id="vilSite">🏗️ Show the site</button>';
    h+='<button type="button" class="ord-go vil-code" id="vilCode">🧩 Open the code editor</button></div>';
    h+='<div class="ord-how">Robots deliver: 🚶 Walk To 🏗️ site, then ⤵️ Drop. The site takes only what it still needs.</div>';
  }
  if(!built)h+='<div class="ord-tip">'+s.tip+'</div>';
  return h+'</div>';
}
/* what making it means, in a line: the same on the page and on the card */
function villageMakeSay(){
  return villageMade()?"All its parts are made. Now it needs a place.":"The robots brought it all. You make the building, part by part.";
}
/* What the page's layout depends on: the stage, the building picked, and
   which buttons are there. Numbers change in place — rewriting the page
   every second swapped its buttons out from under the finger (the lesson
   orders.js learned). */
function villageShape(){
  const v=villageState(), st=villageCur();
  if(!v.open)return "shut|"+(typeof journeyProgress==="function"?journeyProgress():0);
  if(!st)return "done|"+villageSel();
  return [v.n,villageSel(),villageFleetOk(st)?1:0,villageBankHas()?1:0,v.ready?1:0,villageCanMake()?1+villageState().mk:0,v.n>=VILLAGE.length?isleShape():""].join("|");
}
function villageLive(force){
  const p=$("projects");
  if(!p||!p.classList.contains("open")||p.dataset.page!=="village")return;
  const sec=document.querySelector("#projList .vil-sec"); if(!sec)return;
  if(force||sec.dataset.shape!==villageShape()){sec.replaceWith(villageSec());return;}
  const sel=villageSel();
  if(sel>=0&&sel>=villageCount())vnFill(sec,sel);
  vnBankBtn(sec.querySelector("#vilBank"));
}

/* ---------------- the build card, in the world ----------------
   Tap the 🏗️ site (or the journey card while it asks for a building) and
   this opens over the world, standing where the journey card stood: the
   building, its rows, what it gives, and the one thing to do about it
   now. It is about the thing behind it, so it is a card over the world,
   not a page: the world keeps running and stays in view, and the camera
   glides so the site sits above the card. It grows out of what was
   tapped and shrinks back into it (the object menu's motion, apple.css
   §7), and closes on ✕, Back, Escape, or a tap anywhere else.
   A building already standing is gone into instead (rooms.js).
   A place of work has its card here too: "job:field" stands where a building's
   number does, and jobs-ui.js says what is on it. */
let vcI=-1, vcKeep=null;
/* the card is a building's (its number), a place of work's ("job:field"),
   the player's own ("plan:own", "plan:3", plans-ui.js), the tower's ("deep:deep") or of
   something that came up from the Deep ("deep:pool", deep.js) */
const vcOf=(i,p)=>typeof i==="string"&&i.startsWith(p)?i.slice(p.length):"";
const vcJob=i=>vcOf(i,"job:"), vcPlan=i=>vcOf(i,"plan:"), vcDeep=i=>vcOf(i,"deep:");
const vcIs=i=>vcJob(i)?!!jobPlot(vcJob(i)):vcPlan(i)?planCardOk(vcPlan(i)):vcDeep(i)?deepCardOk(vcDeep(i)):!!vilAt(i);
function vcEl(){
  let el=$("vilCard"); if(el)return el;
  el=document.createElement("div"); el.id="vilCard";
  el.setAttribute("role","dialog"); el.setAttribute("aria-labelledby","vcName");
  el.addEventListener("click",vcClick);
  document.body.appendChild(el);
  return el;
}
function villageCardIsOpen(){ const el=$("vilCard"); return !!el&&el.classList.contains("open"); }
function vcHTML(i){
  if(vcJob(i))return jobCardHTML(vcJob(i));
  if(vcPlan(i))return planCardHTML(vcPlan(i));
  if(vcDeep(i))return deepCardHTML(vcDeep(i));
  if(i>=VILLAGE.length&&isleHarbour())return isleCardHTML();   // ⛵ the boat (isles.js)
  const v=villageState(), st=vilAt(i);
  let h='<div class="vc-head"><span class="vil-em" aria-hidden="true">'+st.em+'</span>'+
    '<div class="vil-hd"><b id="vcName">'+st.name+'</b>'+
    '<small>'+(i<VILLAGE.length?'Stage '+(i+1)+' of '+VILLAGE.length:'Being built now')+'</small></div>'+
    '<button type="button" class="vc-x" data-act="x" aria-label="Close">✕</button></div>';
  if(i===v.n&&villageReady()){
    const can=villageCanMake();
    h+='<div class="vc-night"><span class="vc-moon" aria-hidden="true">'+(can?"🔨":"🌙")+'</span>'+
      '<div class="vil-hd"><b>'+(can?"Everything is here!":"You can make it from 4 a.m.")+'</b><small>'+
      (can?villageMakeSay():"Everything is here. One building a day.")+'</small></div></div>'+
      fbCardHTML()+vnGift(st)+'<div class="vil-btns">'+
      (can?'<button type="button" class="vc-btn main" data-act="make">'+(villageMade()?"Choose its place":"Make it")+'</button>':"")+
      '<button type="button" class="vc-btn" data-act="page">🏘️ All buildings</button></div>';
    return h;
  }
  h+=(i===v.n?fbCardHTML():"")+villageNeedsHTML(i)+'<div class="vil-btns">';
  if(villageBankHas())h+='<button type="button" class="vc-btn main" data-act="bank"><span aria-hidden="true">🏦</span> <span class="t"></span></button>';
  if(!villageFleetOk(st))h+='<button type="button" class="vc-btn" data-act="shop">🛒 Buy a robot</button>';
  h+='<button type="button" class="vc-btn" data-act="code">🧩 Code</button>'+
     '<button type="button" class="vc-btn" data-act="page">🏘️ All buildings</button></div>';
  const s=villageStep();
  if(s&&s.hint)h+='<div class="vc-how">'+s.hint+'</div>';
  return h;
}
function vcShape(i){
  if(vcJob(i))return jobCardShape(vcJob(i));
  if(vcPlan(i))return planCardShape(vcPlan(i));
  if(vcDeep(i))return deepCardShape(vcDeep(i));
  const v=villageState(), st=vilAt(i);
  return [i,v.n,villageBankHas()?1:0,villageFleetOk(st)?1:0,villageStep()?villageStep().hint:"",v.ready?1:0,villageCanMake()?1+v.mk:0,i>=VILLAGE.length?isleShape():"",i===v.n?fbShape():""].join("|");
}
function vcRender(force){
  const el=vcEl(), i=vcI; if(i<0)return;
  const sh=vcShape(i);
  if(force||el.dataset.shape!==sh){el.dataset.shape=sh;el.innerHTML=vcHTML(i);if(i>=VILLAGE.length)islePaint(el);}
  if(vcJob(i))jobCardFill(el,vcJob(i));
  else if(vcDeep(i))deepCardFill(el);
  else if(i>=villageCount())vnFill(el,i);
  vnBankBtn(el.querySelector('[data-act="bank"]'));
}
function vcClick(e){
  const b=e.target.closest("[data-act]"); if(!b)return;
  const a=b.dataset.act;
  if(a==="x"){villageCardClose();return;}
  if(vcJob(vcI)){jobCardAct(vcJob(vcI),a);return;}
  if(vcPlan(vcI)){planCardAct(vcPlan(vcI),a);return;}
  if(vcDeep(vcI)){deepCardAct(vcDeep(vcI),b);return;}
  if(a==="bank"){villageFromBank();if(villageCardIsOpen())vcRender(true);return;}
  if(a.slice(0,3)==="to-"){isleChoose(a.slice(3));vcRender(true);return;}
  if(a==="make"){villageMake();return;}
  villageCardClose();
  if(a==="rest"||a==="restcode"){fbCard(a);return;}
  if(a==="isles"){isleGo();return;}
  if(a==="shop"&&typeof openShop==="function")openShop();
  else if(a==="code")villageCode();
  else if(a==="page")villageGo();
}
/* where building i stands on the map: the site for the one being built */
function vcKeyOf(i){
  if(vcJob(i)){const P=jobPlot(vcJob(i));return P?key(P.x,P.y-(P.S.d>>1)):-1;}
  const v=villageState();
  if(vcDeep(i)){const m=townFind(vcDeep(i));return m?m.k:-1;}
  if(i===v.n)return villageSiteKey();
  const id=VILLAGE[i]&&VILLAGE[i].id;
  const m=townFind(id);
  return m?m.k:-1;
}
/* the card's box at rest: measured with the scale and the transition off,
   for the same reason as objMenuOrigin (input.js) */
function vcRest(el){
  const pt=el.style.transform, pn=el.style.transition;
  el.style.transition="none"; el.style.transform="none";
  const r=el.getBoundingClientRect();
  el.style.transform=pt; el.style.transition=pn;
  return r;
}
/* Open the card for building i (the one being built when i is null), out
   of the point (sx,sy) that was tapped, or out of the journey card. */
function villageCardOpen(i,sx,sy){
  const v=villageState(); if(!v.open)return false;
  if(i==null||i<0)i=v.n;
  if(!vcIs(i)){villageGo();return false;}
  if(i<v.n)return typeof roomOpen==="function"&&roomOpen(VILLAGE[i].id,sx,sy);
  if(typeof closeObjMenu==="function")closeObjMenu();
  if(sx==="journey"){
    const j=document.querySelector("#journey .j-btn"), jr=j&&j.getBoundingClientRect();
    sx=jr&&jr.width?jr.left+jr.width/2:null; sy=jr&&jr.width?jr.top+jr.height/2:null;
  }
  const el=vcEl(), was=el.classList.contains("open");
  if(i!==vcI)planSure=false;
  if(i>=VILLAGE.length)islesState().v=isleLeg();
  vcI=i; vcRender(true);
  const r=vcRest(el);
  el.style.transformOrigin=(sx!=null&&sy!=null&&r.width)?
    Math.max(0,Math.min(r.width,sx-r.left))+"px "+Math.max(0,Math.min(r.height,sy-r.top))+"px":"50% 100%";
  if(!was){ el.classList.add("open"); newsLeave(); }
  vcAim(i,r);
  if(typeof sfx==="function")sfx("open");
  return true;
}
/* the camera glides so the building sits in the middle of the world that
   is still in view, above the card; closing hands it back to the robot */
function vcAim(i,r){
  if(vcPlan(i)){ if(vcKeep===null)vcKeep=follow; follow=false; planAim(vcPlan(i),r); return; }
  const k=vcKeyOf(i); if(k<0||typeof cam==="undefined")return;
  const tb=$("topbar"), top=tb?tb.getBoundingClientRect().bottom:80;
  const want=Math.max(top+40,(top+r.top)/2);
  if(vcKeep===null)vcKeep=follow;
  follow=false;
  camAim={x:(k%W+.5)*TILE,y:(((k/W)|0)+.5)*TILE-(typeof liftOf==="function"?liftOf(k%W,(k/W)|0):0)-(want-VH/2)/cam.scale};
}
function villageCardClose(){
  const el=$("vilCard");
  if(!el||!el.classList.contains("open"))return;
  el.classList.remove("open"); vcI=-1;
  /* still aimed means nobody moved the camera meanwhile: give it back */
  if(typeof camAim!=="undefined"&&camAim){camAim=null; if(vcKeep!==null)follow=vcKeep;}
  vcKeep=null;
  if(HELD.length)heldSoon();             // the news that waited behind it (fx.js newsCalm)
}
/* a tap on the world: one on the site or a building opens its card, any
   other closes it (input.js, before anything else the tap might do) */
function villageCardAway(tx,ty,wx,wy){
  if(!villageCardIsOpen()||planWhich(tx,ty)!==null)return;
  const o=inB(tx,ty)?objects.get(key(tx,ty)):null;
  if(!(o&&(o.type==="site"||o.type==="vill"||o.type==="boat"||o.type==="job")))villageCardClose();
}
/* anything that covers the world closes it */
function vcCovered(){
  if(typeof mgState!=="undefined"&&mgState)return true;
  if(typeof buildMode!=="undefined"&&buildMode)return true;
  if(document.querySelector(".sheet.open,#shopWrap.open,#agegate.open"))return true;
  const sp=$("splash"); return !!(sp&&!sp.classList.contains("hide"));
}
function villageCardLive(){
  if(!villageCardIsOpen())return;
  if(vcCovered()||!villageIsOpen()||!vcIs(vcI)){villageCardClose();return;}
  vcRender(false);
}
/* a press anywhere outside it that is not the world (the tab bar, the top
   of the screen) closes it at once — the world's own taps are handled by
   villageCardAway, so a drag across the map does not */
document.addEventListener("pointerdown",e=>{
  if(!villageCardIsOpen())return;
  const el=$("vilCard");
  if(el.contains(e.target)||e.target===$("game"))return;
  villageCardClose();
},true);
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&villageCardIsOpen()){villageCardClose();e.stopPropagation();}
});

/* ---------------- in the world ---------------- */
/* render.js hands each site and building here, in the objects pass: its
   record draws all of it, its fillers nothing. The site is the plot with the
   building faintly over it and the piles in front, and a bar under it fills
   as the robots deliver (town.js). */
function villageDraw(o,x,y,t,es,bare){
  if(o.p||townInHand(key(x,y)))return;
  if(o.type==="vill"){ if(CC_TOWN.has(o.id)){townDraw(o.id,x,y,t,bare);deepDraw(o.id,x,y,t);} return; }
  const st=villageCur(); if(!st)return;
  if(villageCount()>=VILLAGE.length){isleDraw(o,x,y,t,bare);return;}
  townSite(st,x,y,t,bare);
  if(villageReady()){ if(villageCanMake())townCall(x,y,t); }
  else townBar(x,y);
}
/* the bar under what is being filled: how much of it is there */
function villageBar(x,y){
  const pr=villageProg(villageCur()), f=pr[1]?pr[0]/pr[1]:0;
  const bw=TILE*.84, bx=(x+.5)*TILE-bw/2, by=(y+1)*TILE-4;
  ctx.fillStyle="rgba(20,14,45,.6)";rr(ctx,bx-1,by-1,bw+2,7,3.5);ctx.fill();
  ctx.fillStyle="#ffd66b";rr(ctx,bx,by,Math.max(4,bw*f),5,2.5);ctx.fill();
}
/* a tap on the site opens its card, out of the tap; on a building, its door */
function villageTap(o,sx,sy){
  if(deepTap(o,sx,sy))return;
  const i=o&&o.type==="vill"?VILLAGE.findIndex(s=>s.id===o.id):null;
  if(!villageCardOpen(i,sx,sy))villageGo();
}
/* the world's 🚶 Walk To targets: the site only once there is one, a place of
   work once it stands, a 🎁 while any is hidden */
function villageTargets(){
  const jobs=jobTargets(), site=villageIsOpen()&&!!villageCur();
  return TARGETS.filter(t=>t==="site"?site:t==="gift"?giftsLeft():!JOB_WORLD[t]||jobs.includes(t));
}
/* the hidden treasures: a place to send a robot to while there is one left */
function giftsLeft(){ for(const o of objects.values())if(o.type==="gift")return true; return false; }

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
    if(typeof saveSoon==="function")saveSoon();
    /* the goal of everything after this, so it is a card and not a line that
       passes: it came as a small toast under the card of the first order,
       and the bar at the bottom changed by itself */
    if(typeof fsCard==="function"&&window.CC_EXTRAS)fsCard("village:open",()=>{
      if(typeof confetti==="function")confetti();
      if(typeof sfx==="function")sfx("level");
      CC_EXTRAS.celebrate("🏘️","A NEW GOAL","The Robot Village",
        '<span>Six buildings, one after another. Your robots bring what each one needs, and every building opens a new part of the game.</span>',
        "Show me where",{onClose:why=>{ if(why==="cta"){ if(typeof navHome==="function")navHome(); villageCardOpen(); } }});
    });
    return;
  }
  if(vFor!==player){vFor=player;villageSync();}
  else if(villageCur()&&villageSiteKey()<0)villageSync();
  if(v.n>=VILLAGE.length)isleTick();
  villageCheck();
  villageLive(false);
  villageCardLive();
}
const _vUpdateHud=window.updateHud;
window.updateHud=function(){
  const r=_vUpdateHud.apply(this,arguments);
  try{villageTick();}catch(_){}
  return r;
};
