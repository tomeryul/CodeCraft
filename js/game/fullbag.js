"use strict";
/* =====================================================================
   🎒 A full bag, and nobody there wants it
   ---------------------------------------------------------------------
   FOUND (2026-12-23) by a child played by a script, six minutes a day for
   thirty days. It stood at the Charging Station, 62 of 65, from the third
   day to the thirtieth, and almost everybody can get there at the building
   before it. The Sawmill wants wood and stone. Once the wood is in, a robot
   that brings wood stands at the site with a full bag. The child does the
   right thing and points it at the stone, and nothing comes: the bag is
   still full of wood, so no stone goes in, and the site will not take the
   wood. It walks between the rock and the site for good, the card says 0/20
   and NOTHING SAYS WHY.

   The way out is the one a programmer would write: after the site, the
   market. What the building has no use for is sold, and the robot never
   stops, at night either (nightRun). So
     - the robot says what is wrong, over its head, where it happens;
     - the bar, the build card, the strip over its program and the morning's
       report say the same thing, and each has the same button, Sell the rest;
     - the button writes 🚶 Walk To 🏪 and ⤵️ Drop after the ⤵️ Drop at the
       site, and the robot goes on from where it stands.
   It is the player's program: nothing is written without the tap, and one
   undo takes the two blocks out again.

   A program that empties the bag anywhere (the market, a chest, the 🏦) is
   told nothing: its robot is on its way there.
   ===================================================================== */
const FB_EMPTY={market:1,chest:1};         // where a ⤵️ Drop always empties the bag
const FB_SAY_MS=2600;
const fbNo=new WeakSet();                  // robots that left the site with a bag it did not want
/* what the robot says there. It is drawn on the map, where the Hebrew layer
   does not reach (i18n.js), so both languages are here */
const FB_SAY={wood:["No more wood needed!","לא צריך עוד עץ!"],stone:["No more stone needed!","לא צריך עוד אבן!"],
  iron:["No more iron needed!","לא צריך עוד ברזל!"],crystal:["No more crystals needed!","לא צריך עוד קריסטלים!"],
  water:["No more water needed!","לא צריך עוד מים!"]};
const FB_NAME={wood:"wood",stone:"stone",iron:"iron",crystal:"crystals",water:"water"};

/* ---------------- reading a program ---------------- */
const fbLists=r=>[r.program].concat(ROUTINE_IDS.map(id=>routineOf(r,id).body));
/* does it empty the bag anywhere? A place that comes out of a variable could
   be the market, so that program is left alone */
function fbEmpties(r){
  let to=null;
  for(const l of fbLists(r))for(const b of fsFlat(l)){
    if(b.t==="goNear")to=b.src?"market":b.opt;
    else if(b.t==="goHome")to=null;
    else if(b.t==="sellAll"||b.t==="bankAll"||(b.t==="drop"&&FB_EMPTY[to]))return true;
  }
  return false;
}
/* the last ⤵️ Drop after a walk to the site: {list, at}, or null */
function fbSpot(r){
  let hit=null;
  const look=list=>{
    let there=false;
    (list||[]).forEach((b,at)=>{
      if(b.t==="goNear"||b.t==="goHome")there=fsToSite(b);
      else if(there&&b.t==="drop")hit={list,at};
      look(b.body); look(b.els);
    });
  };
  fbLists(r).forEach(look);
  return hit;
}

/* ---------------- who is stuck ----------------
   Half a bag of what the site does not want is enough: with seven logs in a
   bag of eight, a robot sent for stone brings one at a time. */
function fbLoad(r){
  const left=villageLeft(villageCur()), out={};
  for(const k in r.inv)if(r.inv[k]>0&&!(left[k]>0))out[k]=r.inv[k];
  return out;
}
const fbHeavy=r=>Object.values(fbLoad(r)).reduce((a,n)=>a+n,0)*2>=r.cap;
const fbStuck=r=>!!r&&fbNo.has(r)&&villageIsOpen()&&!!villageCur()&&fbHeavy(r)&&!fbEmpties(r);
const fbAll=()=>robots.filter(r=>r.running&&fbStuck(r));
/* village.js, after a ⤵️ Drop at the site that left something in the bag */
function fbLeft(r){
  if((typeof nightBusy!=="undefined"&&nightBusy)||!villageCur()||!fbHeavy(r)||fbEmpties(r))return;
  fbNo.add(r);
  const load=fbLoad(r), most=Object.keys(load).sort((a,b)=>load[b]-load[a])[0], say=FB_SAY[most];
  if(say&&!r.say)atContact(r,()=>{ r.say={txt:say[lang==="he"?1:0],until:now+FB_SAY_MS}; });
}

/* ---------------- what is said about them ---------------- */
const fbTitle=l=>l.length===1?l[0].name+"'s bag stays full":l.length+" bags stay full";
function fbWhy(l){
  const s=new Set(), st=villageCur(); for(const r of l)for(const k in fbLoad(r))s.add(k);
  return (st&&st.id==="boat"?"The boat":"The build site")+" needs no more "+(s.size===1&&FB_NAME[[...s][0]]||"of it")+".";
}
/* the two blocks, as blocks */
function fbBlocks(){
  const one=(t,to)=>'<span class="fb-b"><span aria-hidden="true">'+DEFS[t].ic+'</span><span>'+DEFS[t].lbl+'</span>'+
    (to?'<span aria-hidden="true">'+TGT_EM[to]+'</span>':'')+'</span>';
  return '<span class="fb-bl">'+one("goNear","market")+one("drop")+'</span>';
}

/* ---------------- the two blocks go in ---------------- */
function fbFix(l){
  const done=[];
  for(const r of l){
    const s=fbSpot(r); if(!s||fbEmpties(r))continue;
    pushUndo(r);
    const go=newBlock("goNear"); go.opt="market";
    /* into the list as it stands: a robot at the site walks on from here,
       and nothing it is in the middle of is thrown away */
    s.list.splice(s.at+1,0,go,newBlock("drop"));
    fbNo.delete(r); done.push(r);
  }
  if(!done.length)return done;
  if(typeof ccFeel==="function")ccFeel("commit");
  if(typeof sfx==="function")sfx("snap");
  renderProgram();renderPy();updateUndoBtns();updateHud();saveSoon();
  return done;
}
function fbToast(done){
  if(done.length)toast(done.length===1?"🏪 "+done[0].name+" sells the rest from now on.":"🏪 "+done.length+" robots sell the rest from now on.");
}
/* the robot in view, so its walk to the market is seen */
function fbWatch(r){
  selRobot=robots.indexOf(r); follow=true;
  updateChips();renderProgram();renderPy();updateUndoBtns();
}

/* ---------------- the bar in the world ----------------
   After the journey's own steps, before the building's: a robot that brings
   nothing comes before what it was to bring. */
function fbStep(){
  const l=fbAll(); if(!l.length)return null;
  return {id:"fullbag",em:"🎒",title:fbTitle(l),hint:fbWhy(l),go:()=>villageCardOpen(null,"journey")};
}
const _fbNext=window.journeyNext;
window.journeyNext=function(){
  const s=_fbNext.apply(this,arguments);
  if(s&&s.id!=="village"&&s.id.slice(0,4)!=="try-")return s;
  /* a site that has everything is the good news, and the bar says that (and
     is the way to making the building): what is left in a bag is on its card */
  if(villageReady())return s;
  return fbStep()||s;
};

/* ---------------- the build card (village.js, isles.js) ----------------
   First on it: this is why nothing comes. A program with no ⤵️ Drop after a
   walk to the site has nowhere to put the two blocks, so there the button
   opens the program. */
const fbShape=()=>fbAll().map(r=>r.name+(fbSpot(r)?1:0)+Object.keys(fbLoad(r))).join();
function fbCardHTML(){
  const l=fbAll(); if(!l.length)return "";
  const can=l.some(fbSpot);
  return '<div class="fb-row"><span class="fb-em" aria-hidden="true">🎒</span>'+
    '<div class="vil-hd"><b>'+esc(fbTitle(l))+'</b><small>'+fbWhy(l)+'</small></div>'+
    '<div class="fb-do">'+(can?fbBlocks():'')+
    '<button type="button" class="fb-go" data-act="'+(can?"rest":"restcode")+'">'+(can?"🏪 Sell the rest":"🧩 Open the code editor")+'</button></div></div>';
}
function fbCard(a){
  const l=fbAll(); if(!l.length)return;
  if(a==="restcode"){ fbWatch(l[0]); villageCode(); return; }
  const done=fbFix(l);
  if(done.length)fbWatch(done[0]);
  fbToast(done);
}

/* ---------------- the strip over its program (firststeps.js fsSync) ----------------
   A child whose robot does nothing opens its code: the answer is there. */
function fbHere(){ const r=R(); return wedOn()&&edTarget==="main"&&fbStuck(r)&&fbSpot(r)?r:null; }
function fbStrip(g,r){
  g.appendChild(fsHead("🎒",fbWhy([r])));
  const row=fsEl("div","fs-r"); row.innerHTML=fbBlocks();
  row.appendChild(fsEl("i","fs-a"));
  const b=fsEl("button","fs-b fs-run"); b.type="button"; b.appendChild(fsEl("span","wl","🏪 Sell the rest"));
  b.addEventListener("click",()=>{ fbToast(fbFix([r])); fsSync(); });
  row.appendChild(b); g.appendChild(row);
}

/* ---------------- the morning's report (night.js) ----------------
   The robot of a row that stopped at a site with nothing left to give it,
   if the button can put that right. */
function fbNight(b){
  if(b.stop.why!=="site"&&b.stop.why!=="full")return null;
  const r=robots[b.idx]&&robots[b.idx].name===b.name?robots[b.idx]:robots.find(q=>q.name===b.name);
  return r&&!fbEmpties(r)&&fbSpot(r)?r:null;
}
