"use strict";
/* =====================================================================
   🧩 Build with code: an idea on the grass, a program, and one robot that
   builds it
   ---------------------------------------------------------------------
   What the player puts down by hand in 🔨 Build one piece at a time, a program
   lays here: a wall of forty is one loop, and what stands is one block of the
   next program, so a house is twelve blocks and a street of them is seven. It
   is there for whoever wants it, and asks for nothing.

   (In v296 and v297 the people of the town ordered drawings, 389 of them, one
   after another. The owner, once he had played it: "it feels like a plaster on
   the problem, we just added one more thing the player now has to do". So the
   orders went in v298, and The Deep came (deep.js). What was built for somebody
   stands where it stood, has the name it had and is a block as it was.)

   What holds all of it together:

   - THE NUMBER OF ROBOTS DOES NOT GROW. The one the player is with goes to
     the site for as long as the site is open and then back to its own work,
     which it goes on with from the step it was at. `siteBot` is that robot at
     the site: a program, a place and a pose of its own, everything else (its
     name, its colour, what it wears, its bag) read off the real one, which
     stands still meanwhile and is not drawn. R() (robot.js) answers with it.
   - NOTHING IS SPENT BEFORE THE PLAYER SAYS SO. While a program runs, its
     pieces are on the map as ordinary ones with `p:"plan"` on them: they are
     not saved, what stood there waits in `was`, and the next ▶ or the next
     change takes them off again. They are paid for, and stay, with "Keep it".
   - A site is never gathered on. The robot there walks over everything, its
     battery does not run down, and a piece goes on the tile UNDER it, as on a
     board.

   Everything of it is in player.plans. This file is the rules; plans-map.js
   draws it, plans-ui.js is the card, the strip and the pickers.
   ===================================================================== */

/* ---------------- what the town's people have ----------------
   What was built for somebody in v296 and v297 goes by its kind and by whose it
   is: in English; in Hebrew, and with its ה. A save names a kind by its key and a
   person by their place in the row, so neither list ever loses one. */
const PLAN_KIND={
  bed:["Flower bed","ערוגת פרחים","ערוגת הפרחים"], hedge:["Hedge","גדר חיה","הגדר החיה"],
  garden:["Garden","גינה","הגינה"], house:["House","בית","הבית"],
  houseg:["House with flowers","בית עם פרחים","הבית עם הפרחים"], path:["Path","שביל","השביל"],
  street:["Street","רחוב","הרחוב"], fort:["Fort","מבצר","המבצר"], well:["Well","באר","הבאר"],
  shop:["Shop","חנות","החנות"], fire:["Campfire","מדורה","המדורה"], tower:["Tower","מגדל","המגדל"],
  park:["Park","פארק","הפארק"], shops:["Row of shops","שורת חנויות","שורת החנויות"],
  square:["Square","כיכר","הכיכר"], castle:["Castle","טירה","הטירה"], market:["Market","שוק","השוק"],
  field:["Field","שדה","השדה"], yard:["Yard","חצר","החצר"], courtyard:["Courtyard","חצר פנימית","החצר הפנימית"],
  orchard:["Orchard","בוסתן","הבוסתן"], walk:["Promenade","טיילת","הטיילת"], farm:["Farm","חווה","החווה"],
  maze:["Maze","מבוך","המבוך"], feast:["Long table","שולחן ארוך","השולחן הארוך"],
  bigtree:["Giant tree","עץ ענק","העץ הענק"], avenue:["Avenue","שדרה","השדרה"],
  towers:["Row of towers","שורת מגדלים","שורת המגדלים"], bighouse:["Big house","בית גדול","הבית הגדול"],
  hood:["Neighbourhood","שכונה","השכונה"], dance:["Dance floor","רחבת ריקודים","רחבת הריקודים"],
  tallhouse:["Tall house","בית גבוה","הבית הגבוה"], carpet:["Big carpet","שטיח ענק","השטיח הענק"],
  villsq:["Village square","כיכר כפרית","הכיכר הכפרית"], row:["Row of houses","שורת בתים","שורת הבתים"],
  cottage:["Cottage","בקתה","הבקתה"], robot:["Robot face","פרצוף של רובוט","הפרצוף של הרובוט"],
  room:["Room","חדר","החדר"], grove:["Grove","חורשה","החורשה"]
};
const PLAN_FOLK=[["Noa","נועה"],["Tom","תום"],["Maya","מאיה"],["Omer","עומר"],["Shira","שירה"],["Idan","עידן"],["Yael","יעל"],["Ben","בן"],
  ["Tamar","תמר"],["Adam","אדם"],["Lia","ליה"],["Daniel","דניאל"],["Ella","אלה"],["Eitan","איתן"],["Romi","רומי"],["Guy","גיא"],
  ["Alma","עלמה"],["Leo","ליאו"],["Sara","שרה"],["Sami","סמי"],["Dana","דנה"],["Amir","אמיר"],["Nina","נינה"],["Max","מקס"]];
/* the pieces a program may build with: the ones Build mode has (build.js), and
   none of the souvenirs, which are one of a kind */
const PLAN_PIECES=DECOR.filter(d=>!d.gift).map(d=>d.id), isPiece=id=>PLAN_PIECES.includes(id);

/* ---------------- state ----------------
   id: the next building's number · hi: 2 once it was said who builds
   own    the idea on the grass: {x,y (where its robot starts),prog,nm}
   lib    what was built, each a block: {id,prog} with its name, `nm`, or `k` and
          `w` (a kind, and whose) for what somebody ordered
   built  where it stands: {x,y,l (its id in lib)}, the oldest first */
const PLAN_KEEP={lib:120,built:120};
/* where the blocks that are buildings live on the site's robot: apart from the
   functions of its own (ROUTINE_IDS), so that one never takes the other's place */
const PLAN_SLOTS="GHIJKLMNOPQRSTUVWXYZ".split("");
/* what makes a function record a building of the player's (gifts.js reads
   `gift`): whose it is and what it is called stand in the record itself, so a
   program is whole without the list it came from */
const planMark=f=>isTable(f)&&typeof f.gift==="string"&&/^b:\d{1,9}[A-F]?$/.test(f.gift)?
  Object.assign({gift:f.gift},planTag(f)):null;
function planTag(f){
  const o={k:Object.prototype.hasOwnProperty.call(PLAN_KIND,f.k)?f.k:"",w:Number.isInteger(f.w)&&f.w>=0&&f.w<PLAN_FOLK.length?f.w:-1};
  if(!o.k)o.nm=(typeof f.nm==="string"?f.nm.replace(/[\u0000-\u001f<>]/g,"").trim().slice(0,PLAN_NAME):"");
  return o;
}
const PLAN_NAME=16;
/* a program as it is kept: no uids, and only what this game can run */
function planProg(p){
  if(p==null)return null;
  const q=saveProgram(p), bare=l=>{
    const c=JSON.parse(JSON.stringify(l,(k,v)=>k==="uid"?undefined:v));
    planWalk(c,b=>{if(b.t==="build"&&!isPiece(b.opt))b.opt="flower";});          // as its block says (planChipHTML)
    return c;
  };
  if(Array.isArray(q))return bare(q);
  const R2={}, used=planUsed(q.main,q.routines);
  for(const id in q.routines){
    const f=q.routines[id], own=ROUTINE_IDS.includes(id), mark=PLAN_SLOTS.includes(id)&&used.has(id)?planMark(f):null;
    if(!own&&!mark)continue;
    if(own&&!f.body.length&&!f.params.length&&!f.name)continue;
    R2[id]=Object.assign({params:own?f.params.filter(n=>typeof n==="string"):[],body:bare(f.body)},fnNameShape(f.name)?{name:f.name}:null,mark);
  }
  return Object.keys(R2).length?{main:bare(q.main),routines:R2}:bare(q.main);
}
function plansClean(v){
  const t=isTable(v)?v:{};
  const num=(a,lo,hi,no)=>{const n=Math.floor(+a);return n>=lo&&n<=hi?n:no;};
  const at=q=>{const x=num(q.x,1,W-2,-1), y=num(q.y,1,H-2,-1);return x<0||y<0?{x:-1,y:-1}:{x,y};};
  const part=(q,fn)=>{if(!isTable(q))return null;try{return fn(q);}catch(e){CC_ERR.note(e);return null;}};
  const o={id:num(t.id,1,9e8,1),hi:num(t.hi,0,2,0)};
  o.own=part(t.own,q=>{const p=at(q);return p.x<0?null:Object.assign(p,{prog:planProg(q.prog)},planTag({nm:q.nm}));});
  /* a drawing somebody had ordered is gone, but not a program that was begun for
     it: what that one lays goes on as an idea of the player's */
  if(!o.own)o.own=part(t.order,q=>{const p=at(q), g=p.x<0?null:planProg(q.prog);return g&&planDry(g).cells.length?Object.assign(p,{prog:g},planTag({})):null;});
  o.lib=(Array.isArray(t.lib)?t.lib:[]).map(q=>part(q,q=>{
    const id=num(q.id,1,9e8,0), prog=planProg(q.prog);
    return id&&prog&&(prog.main||prog).length?Object.assign({id},planTag(q),{prog}):null;
  })).filter((L,i,a)=>L&&a.findIndex(M=>M&&M.id===L.id)===i);
  o.built=(Array.isArray(t.built)?t.built:[]).map(q=>part(q,q=>{const p=at(q);return p.x<0||!o.lib.some(L=>L.id===q.l)?null:Object.assign(p,{l:q.l});})).filter(Boolean).slice(-PLAN_KEEP.built);
  for(const L of o.lib)o.id=Math.max(o.id,L.id+1);
  return o;
}
/* the record with everything on the map moved d tiles each way (save.js) */
function plansShift(v,d){
  if(!isTable(v))return v;
  const go=q=>isTable(q)&&Number.isInteger(q.x)&&Number.isInteger(q.y)?Object.assign({},q,{x:q.x+d,y:q.y+d}):q;
  /* one with no place yet had none wherever the corner was */
  const o=Object.assign({},v,{own:go(v.own)});
  if(isTable(v.order)&&v.order.x!==-1)o.order=go(v.order);
  if(Array.isArray(v.built))o.built=v.built.map(go);
  return o;
}
let plansFor=null;
function planState(){
  if(player.plans&&plansFor===player.plans)return plansFor;
  return plansFor=player.plans=plansClean(player.plans);
}
/* the Charging Station opens it: by then a player has two robots, a loop and a
   question, and has put down a thing or two by hand */
const PLAN_VILL="charger";
const planOpen=()=>villageIsOpen()&&villageHas(PLAN_VILL);
const planSite=()=>planState().own;
const planLib=id=>planState().lib.find(L=>L.id===id)||null;

/* ---------------- names ---------------- */
/* what a building is called, on a block and on its card. The player's own have the
   name they gave them. What was built for somebody is its kind while it is the
   only one of it, whose it is once there are more, and which of theirs once the
   same one had asked twice. */
function planLabel(f){
  if(!f.k)return f.nm||twL(["My building","הבניין שלי"]);
  const K=PLAN_KIND[f.k], id=f.id||+String(f.gift||"").slice(2);
  const more=f.w>=0&&planState().lib.some(L=>L.k===f.k&&L.id!==id);
  if(!more)return twL([K[0],K[1]]);
  const n=planState().lib.filter(L=>L.k===f.k&&L.w===f.w&&L.id<id).length;
  return twL([PLAN_FOLK[f.w][0]+"'s "+K[0].toLowerCase(),K[2]+" של "+PLAN_FOLK[f.w][1]])+(n?" "+(n+1):"");
}
/* and in Python, where a name is one word of ten letters at the most, and robot
   and market are taken: garden, and garden_12 once there are more */
const PLAN_PY={bed:"flowerbed",houseg:"flowerhome",fire:"campfire",market:"stalls",walk:"promenade",feast:"longtable",villsq:"plaza",row:"houses",robot:"face"};
function planPyBase(L){
  const w=L.k?PLAN_PY[L.k]||L.k:String(L.nm||"").trim().toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^[_\d]+/,"").slice(0,10).replace(/_+$/,"");
  return !w||PY_KEPT.has(w)||PY_BUILT.has(w)||/^routine_/.test(w)?"mine":w;
}
const planPyId=L=>{const n="_"+L.id%1000; return planPyBase(L).slice(0,10-n.length)+n;};
const planPyName=L=>planState().lib.some(M=>M.id!==L.id&&planPyBase(M)===planPyBase(L))?planPyId(L):planPyBase(L);
/* the same, on a robot that may have a function by that name already */
function planPyFree(r,L){
  const had=new Set(ROUTINE_IDS.concat(planSlots(r)).map(id=>routineOf(r,id).name));
  return [planPyName(L),planPyId(L),"b_"+L.id%1000].find(n=>!had.has(n))||"b"+L.id%1e6;
}

/* ---------------- what it costs ---------------- */
/* the pieces of a building, added up */
function planBill(cells){
  const b={};
  for(const c of cells){const d=DECOR_BY[c[2]]; if(d)for(const k in d.cost)b[k]=(b[k]||0)+d.cost[k];}
  return b;
}
const planWorth=b=>Object.keys(b).reduce((s,k)=>s+b[k]*RES[k].price,0);
/* what of it is not in the bank, and what that costs at the market's plain price */
function planShort(b){
  const m={}; for(const k in b){const n=b[k]-(stash[k]||0); if(n>0)m[k]=n;}
  return m;
}
/* the bank gives what it has and the rest is bought; how many coins that took */
function planPay(b){
  const c=planWorth(planShort(b));
  for(const k in b)stash[k]=Math.max(0,(stash[k]||0)-b[k]);
  return c;
}

/* ---------------- a place on the grass ----------------
   What is built stands on one level, on grass or sand, a tile away from the doors,
   and what is joined (a fence, a wall) does not touch another's. Where a tree is in
   the way the tree goes, and grows back when what was built is taken down. */
const PLAN_SOFT={tree:1,flower:1,item:1};
/* the tiles an idea is drawn on, for a building that is moved */
function planOther(id){
  const at=new Set(), S=planState().own; if(id==="own"||!S)return at;
  for(const [i,j] of planDry(S.prog).cells)if(inB(S.x+i,S.y+j))at.add(key(S.x+i,S.y+j));
  at.add(key(S.x,S.y));
  return at;
}
/* the box of a building's own tiles, from its start */
function planBox(cells){
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const [x,y] of cells){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  return [x0,y0,x1,y1];
}
/* can everybody still get everywhere, with the building standing at (x,y)? What
   it closes in itself (a fort's court, a house's floor) is its own affair. */
function planClear2Walk(cells,x,y,C){
  const solid=cells.filter(c=>DECOR_BY[c[2]]&&DECOR_BY[c[2]].solid).map(c=>[x+c[0],y+c[1]]);
  const A=townWalk(C,solid), b=planBox(cells);
  let cut=0;
  for(let k=0;k<W*H;k++)if(C.free.seen[k]&&!A.seen[k]){
    const i=k%W-x, j=((k/W)|0)-y;
    if((i<b[0]||i>b[2]||j<b[1]||j>b[3])&&++cut>TOWN_CUT)return false;
  }
  return true;
}
/* why it cannot stand with its start at (x,y), as a word of TOWN_WHY (town.js);
   "" when it can. For the hand that moves it; `own` is where it stands now. */
function planWhy(cells,x,y,C,own){
  if(x<1||y<1||x>W-2||y>H-2)return "edge";
  for(const [i,j] of cells)if(x+i<1||y+j<1||x+i>W-2||y+j>H-2)return "edge";
  let lift=null;
  const mine=new Set(cells.map(c=>key(x+c[0],y+c[1])));
  for(const [i,j] of cells){
    const k=key(x+i,y+j), o=objects.get(k);
    if(terrain[k]===T_WATER)return "water";
    if(o&&!PLAN_SOFT[o.type]&&!(own&&own.has(k)))return ["home","market","chest"].includes(o.type)?"close":"taken";
    if(C.off&&C.off.has(k))return "taken";
    const l=liftOf(x+i,y+j); if(lift===null)lift=l; else if(l!==lift)return "step";
  }
  for(const [i,j] of cells)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const a=x+i+dx, b=y+j+dy, k=key(a,b); if(!inB(a,b)||mine.has(k)||(own&&own.has(k)))continue;
    const o=objects.get(k);
    if(o&&(o.type==="home"||o.type==="market"||o.type==="chest"))return "close";
    if(o&&o.type==="decor"&&CC_DECOR.GROUP[o.deco]&&cells.some(c=>CC_DECOR.GROUP[c[2]]===CC_DECOR.GROUP[o.deco]))return "taken";
  }
  return planClear2Walk(cells,x,y,C)?"":"shut";
}

let planStamp=0;                   // up when what is on the grass is another thing now

/* ---------------- a program, tried out in the head ----------------
   The world's own interpreter on a robot that is nowhere: what it would leave,
   how many steps it takes, and whether it is ever over. */
const PLAN_STEPS=6000, PLAN_FAR=60;
function planDry(prog){
  const r={sim:1,site:"dry",name:"",kind:"robo",x:0,y:0,dir:1,program:[],routines:{},vars:{},inv:{wood:0,stone:0,iron:0,crystal:0,water:0},cap:0,energy:100,
    running:true,wait:0,path:null,laid:new Map(),walk:[[0,0]]};
  applyProg(r,prog||[]);
  r.frames=[{blocks:r.program,i:0,reps:1}];
  let n=0;
  while(r.running&&!r.far&&n<PLAN_STEPS){tickRobot(r);n++;}
  return {cells:[...r.laid.values()],walk:r.walk,n,why:r.far?"far":r.deep||r.running?"endless":""};
}
/* what a building of the list looks like, worked out once */
const planSeen=new Map();
function planCells(L){
  const c=planSeen.get(L.id);
  if(c&&c.of===L.prog)return c;
  const D=planDry(L.prog); D.of=L.prog;
  if(planSeen.size>200)planSeen.clear();
  planSeen.set(L.id,D);
  return D;
}

/* ---------------- the robot at the site ---------------- */
/* is the program on the screen a site's? */
const edSite=()=>!mgState&&!!siteBot&&R()===siteBot;
const planWalk=(l,f)=>{for(const b of l||[]){f(b);planWalk(b.body,f);planWalk(b.els,f);}};
/* what a new block starts with there (newBlock, blocks.js): the piece the program
   laid last, a counter that is not taken, a question about the counter */
function planPiece0(){
  const used=[]; planWalk(R().program,b=>{if(b.t==="build")used.push(b.opt);});
  for(const id of ROUTINE_IDS)planWalk(routineOf(R(),id).body,b=>{if(b.t==="build")used.push(b.opt);});
  return used.length?used[used.length-1]:"flower";
}
function planCounts(){ const n=[]; planWalk(curList(),b=>{if(b.t==="countLoop"&&!n.includes(b.name))n.push(b.name);}); return n; }
function planLetter(){ const n=planCounts(); return ["i","j","k","m","n"].find(x=>!n.includes(x))||"i"; }
function planAsk0(){ const n=planCounts(); return {var:n[n.length-1]||"i",op:"=",val:{k:"num",n:1}}; }
/* a program is put on its robot: the buildings in it that are blocks come too */
function planKeepSlots(r,from){
  for(const s of PLAN_SLOTS)if(from&&from[s]&&planMark(from[s])){r.routines[s]=from[s];reUid(routineOf(r,s).body);}
}
/* the pieces of this run, by tile, in the order they were laid: {x,y,id,uid (the
   block that laid it),ok (there was room)} */
let planLaid=new Map();
let planRan=false;                 // a run is on
let planGot=null;                  // how the last one came out (planOver)
let planDance=0;                   // it stands: until when the robot is glad about it
function planBot(of){
  const S=planSite(), r={id:uid(),site:"own",of,x:S.x,y:S.y,rx:S.x,ry:S.y,dir:1,energy:100,vars:{},say:null,pop:0,tired:false,
    program:[],routines:{},frames:null,running:false,wait:0,path:null,blocked:false,curUid:null,nextAct:0,step:PLAN_PACE[1]};
  for(const k of ["name","kind","color","hat","outfit","shoes","inv","cap","speed"])
    Object.defineProperty(r,k,{enumerable:true,get:()=>(robots[of]||robots[0])[k],set:v=>{(robots[of]||robots[0])[k]=v;}});
  if(S.prog)applyProg(r,S.prog);
  return r;
}
/* its program as it is kept with the site */
function planPack(r){
  return planProg({main:r.program,routines:r.routines});
}
/* the crew as it stands on the map: the one that builds is at its site */
const planCrew=()=>siteBot?robots.map((r,i)=>i===siteBot.of?siteBot:r):robots;
/* The robot the player is with goes to the site. Its everyday work waits, at the
   step it was at. */
function planEnter(){
  if(!planSite()||mgState||nightBusy||!robots.length)return false;
  if(siteBot){selRobot=siteBot.of;return true;}
  selRobot=clamp(selRobot,0,robots.length-1);
  const real=robots[selRobot];
  if(!worldCovered)burst(real.x,real.y,"dust");
  siteBot=planBot(selRobot);
  planGot=null; planRan=false; planDance=0; planLaid=new Map(); planStamp++;
  edTarget="main"; selBlock=null; elseSel=null; selHole=null; follow=true;
  robotKeep(siteBot,"hello",1300);
  updateChips();updateFab();updateHud();updateUndoBtns();
  return true;
}
/* …and back to its own work, with everything that was not paid for taken away */
function planLeave(){
  const r=siteBot; if(!r)return;
  planClear();
  document.body.classList.remove("at-site");
  siteBot=null; planRan=false; planGot=null; planDance=0; planStamp++;
  const real=robots[r.of];
  if(real){real.nextAct=simTime;if(real.path&&!canWalk(real.x,real.y,real))townAside(real,real.y);}
  if(mgState||nightBusy)return;
  updateChips();updateFab();updateHud();
  if($("editor").classList.contains("open")){
    edTarget="main";selBlock=null;elseSel=null;selHole=null;
    renderPalette();renderProgram();renderPy();updateUndoBtns();
  }
}
/* another world was opened: nothing of this one is put back into it */
function planDrop(){ document.body.classList.remove("at-site"); siteBot=null; planRan=false; planGot=null; planDance=0; planLaid=new Map(); planSeen.clear(); planStamp++; }

/* take the pieces of the last run off the grass, and what stood there is back */
function planClear(){
  for(const k of planLaid.keys()){
    const o=objects.get(k);
    if(o&&o.p==="plan"){if(o.was)objects.set(k,o.was);else objects.delete(k);}
  }
  if(planLaid.size)planStamp++;
  planLaid=new Map(); planGot=null;
}
/* the program was changed: what it built is no longer what it says */
function planEdited(r){
  const S=planSite(); if(!S)return;
  if(r.running){r.running=false;r.frames=null;r.curUid=null;updateChips();updateFab();}
  planRan=false; planClear(); planHome(r);
  S.prog=planPack(r); r.dry=null;
}
/* back to the tile it starts from, looking right, quicker than it works */
function planHome(r){
  const S=planSite(); if(!S)return;
  if(r.x!==S.x||r.y!==S.y){r.x=S.x;r.y=S.y;r.step=PLAN_PACE[0];}
  r.dir=1;
}
/* what the program on the robot would leave, asked again only when it changed */
function planNow(r){ return r.dry||(r.dry=planDry(planPack(r))); }

/* ▶ (startRobot): the pieces of the last run go, and it begins at the start */
const PLAN_PACE=[40,260], PLAN_LONG=12000;
function planRun(r){
  if(planDance||r.running)return;
  const S=planSite(); if(!S)return;
  planRan=false; planClear();
  const D=r.program.length?planNow(r):null, why=!D?"empty":D.why;
  if(why){planGot={why};planTell(r);return;}
  /* a long one goes quicker, so that waiting for it is never the work */
  const far=Math.hypot(r.rx-S.x,r.ry-S.y);
  r.x=S.x;r.y=S.y;r.dir=1;r.vars={};r.wait=0;r.path=null;r.again=false;r.fell=null;r.say=null;r.curUid=null;
  r.step=clamp(PLAN_LONG/Math.max(1,D.n),PLAN_PACE[0],PLAN_PACE[1]);
  r.nextAct=simTime+Math.min(600,far*PLAN_PACE[0])+120;
  if(far>.5){r.rx=S.x;r.ry=S.y;}
  r.frames=[{blocks:r.program,i:0,reps:1}];r.running=true;
  planRan=true; planAt=0;
  sfx("run");updateChips();updateFab();
  fsSync();
}
/* one step of the world for it (worldStep, loop.js) */
function planTick(){
  const r=siteBot; if(!r)return;
  if(mgState||!robots[r.of]){planLeave();return;}
  if(planDance){                                    // it stands: the robot is glad, and then it is said (plans-ui.js)
    if(planDance>0&&performance.now()>=planDance){planDance=-1;planDone();}      // and stays till its card was read
    return;
  }
  if(!planSite()){planLeave();return;}
  const at=planAt; let g=0;
  while(r.running&&simTime>=r.nextAct&&g++<40){r.nextAct+=r.step;tickRobot(r);}
  if(planRan&&!r.running){planRan=false;planOver(r,g>0);}
  else if(planAt!==at)planCount();
  /* nobody is writing here any more */
  if(!r.running&&!planDance&&!$("editor").classList.contains("open")&&!planCardOn())planLeave();
}
/* What a block does at a site. Everything the head does is memory.js's, as
   anywhere; there is nothing here to gather, to sell or to walk to. */
function siteAct(r,b){
  r.blocked=false;
  switch(b.t){
    case "move":{
      const x=r.x+DX[r.dir], y=r.y+DY[r.dir];
      if(r.sim?Math.abs(x)>PLAN_FAR||Math.abs(y)>PLAN_FAR:!inB(x,y)){r.blocked=true;if(r.sim)r.far=true;else robotMoment(r,"edge");return;}
      r.x=x;r.y=y;
      if(r.sim)r.walk.push([x,y]);
      return;}
    case "turnL":r.dir=(r.dir+3)%4;return;
    case "turnR":r.dir=(r.dir+1)%4;return;
    case "build":if(isPiece(b.opt))planLay(r,b);return;
    case "say":if(!r.sim)r.say={txt:valText(resolveVal(r,b.val)).slice(0,SAY_MAX),until:now+2600};return;
    case "read":r.vars[b.name]=b.src==="len"?(listIn(r,b.opt)||[]).length:0;return;
    default:memAct(r,b);
  }
}
let planAt=0, planRang=0;
function planLay(r,b){
  const k=r.sim?r.x+","+r.y:key(r.x,r.y);
  if(r.sim){r.laid.delete(k);r.laid.set(k,[r.x,r.y,b.opt]);return;}
  const o=objects.get(k), d=DECOR_BY[b.opt], t=performance.now(), L={x:r.x,y:r.y,id:b.opt,uid:b.uid,ok:true};
  if(o&&o.p==="plan"){o.deco=d.id;o.em=d.em;o.t0=t;}
  else if(terrain[k]===T_WATER||(o&&!PLAN_SOFT[o.type]))L.ok=false;             // no room for it here
  else{const q={type:"decor",deco:d.id,em:d.em,p:"plan",t0:t};if(o)q.was=o;objects.set(k,q);}
  planLaid.delete(k);planLaid.set(k,L); planAt++;
  if(r.step>=150)robotMoment(r,"build");
  /* a wall of forty is not forty knocks at once */
  if(t-planRang>90){planRang=t;sfxIf(r,!L.ok?"miss":d.cat==="nature"?"leaf":"brick",{at:.02});}
}

/* ---------------- a run is over ----------------
   What the program laid is the building. What had no room is said, with the first
   piece of it. `all` when the program came to its end, not
   when ■ stopped it. hit/of: how many pieces, and how many there was room for. */
function planOver(r,all){
  if(!planSite())return;
  const P=[...planLaid.values()], bad=P.find(l=>!l.ok);
  planGot={ran:1,hit:P.filter(l=>l.ok).length,of:P.length,why:!P.length?"none":""};
  if(bad){planGot.L=bad;planGot.lost=P.filter(l=>!l.ok).length;}
  if(planGot.hit&&all){robotKeep(r,"celebrate",1300);sfx("good");}
  planTell(r);
}

/* ---------------- it stands ---------------- */
/* the pieces on the grass stay: they are ordinary ones from here on (build.js) */
function planStay(cells,x,y){
  for(const [i,j,id] of cells){
    const k=key(x+i,y+j), o=objects.get(k);
    if(o&&o.type==="decor"&&o.p==="plan"){delete o.p;delete o.was;delete o.t0;}
    else if(!o||PLAN_SOFT[o.type])objects.set(k,{type:"decor",deco:id,em:DECOR_BY[id].em});
  }
  planLaid=new Map(); planStamp++;
  townStamp++;                              // the streets go round it (townPaths)
  planAside(cells,x,y);
}
/* nobody is left in a wall or shut up in a room */
function planAside(cells,x,y){
  const b=planBox(cells), A=townWalk({own:new Set()},null);
  const lost=r=>r.x>=x+b[0]&&r.x<=x+b[2]&&r.y>=y+b[1]&&r.y<=y+b[3]&&!A.seen[key(r.x,r.y)];
  for(const r of robots.concat(animals)){
    if(!lost(r))continue;
    let best=null;
    for(let j=y+b[1]-2;j<=y+b[3]+2;j++)for(let i=x+b[0]-2;i<=x+b[2]+2;i++){
      if(!inB(i,j)||!A.seen[key(i,j)]||robots.some(q=>q!==r&&q.x===i&&q.y===j))continue;
      const c=Math.abs(i-r.x)+Math.abs(j-r.y); if(!best||c<best.c)best={c,x:i,y:j};
    }
    if(best){r.x=best.x;r.y=best.y;r.path=null;}
  }
}
/* the program becomes one block: its entry in the list, the newest last. What was
   built for somebody and stands nowhere any more makes room first, then what else
   stands nowhere, the oldest first. */
function planShelf(e,prog){
  const P=planState(), L=Object.assign({id:P.id++},planTag(e),{prog});
  P.lib.push(L);
  while(P.lib.length>PLAN_KEEP.lib){
    const i=P.lib.findIndex(M=>M!==L&&M.k&&!P.built.some(b=>b.l===M.id)), j=i<0?P.lib.findIndex(M=>M!==L&&!P.built.some(b=>b.l===M.id)):i;
    if(j<0)break;
    P.lib.splice(j,1);
  }
  return L;
}
function planStands(L,x,y){
  const P=planState();
  P.built.push({x,y,l:L.id});
  if(P.built.length>PLAN_KEEP.built)P.built.shift();     // its pieces stay, as any that were put there by hand
}
let planWon=null;                  // {L}: what was kept this moment, until its card was read (plans-ui.js)
/* reduced motion, asked once */
let planQuiet=null;
function planCalm(){ if(planQuiet===null){try{planQuiet=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(_){planQuiet=false;}} return planQuiet; }

/* ---------------- the idea ----------------
   What the program lays is the building, and it stays when the player says so and
   has what it costs. */
function planOwn(x,y,prog,nm){
  const P=planState(); planLeave();
  P.own=Object.assign({x,y,prog:prog||null},planTag({nm:nm||""})); planStamp++; saveSoon();
  return P.own;
}
function planOwnStop(){ planLeave(); planState().own=null; planStamp++; saveSoon(); }
/* what of the run would stay: the pieces there was room for */
const planOwnCells=S=>[...planLaid.values()].filter(l=>l.ok).map(l=>[l.x-S.x,l.y-S.y,l.id]);
/* its price: {bill, coins (what the bank lacks, bought), ok} */
function planOwnBill(){
  const S=planState().own, bill=planBill(S?planOwnCells(S):[]), c=planWorth(planShort(bill));
  return {bill,coins:c,ok:coins>=c};
}
function planOwnKeep(nm){
  const r=siteBot, S=planState().own; if(!r||!S||!planLaid.size)return null;
  const cells=planOwnCells(S), B=planOwnBill(); if(!cells.length||!B.ok)return null;
  coins-=planPay(B.bill);
  planStay(cells,S.x,S.y);
  const L=planShelf({k:"",w:-1,nm:nm||S.nm},planPack(r)); planStands(L,S.x,S.y);
  addXP(6+progSize(r)); qProg("build","own");
  planState().own=null; planGot=null;
  planWon={L};
  planDance=performance.now()+(planCalm()?300:1100);
  robotKeep(r,"celebrate",1300); sfx("done"); if(typeof ccFeel==="function")ccFeel("success");
  saveSoon(); updateHud();
  return L;
}

/* ---------------- what stands ---------------- */
/* the building a tile belongs to, the newest first: {b,L,cells} */
function planBuiltAt(x,y){
  const B=planState().built;
  for(let i=B.length-1;i>=0;i--){
    const L=planLib(B[i].l); if(!L)continue;
    const cells=planCells(L).cells, c=cells.find(c=>B[i].x+c[0]===x&&B[i].y+c[1]===y); if(!c)continue;
    const o=objects.get(key(x,y)); if(o&&o.type==="decor"&&!o.p&&o.deco===c[2])return {b:B[i],L,cells};
  }
  return null;
}
/* down again: every piece of it that is still there gives its materials back to
   the bank, and what grew there grows there again */
function planDown(b){
  const P=planState(), L=planLib(b.l), i=P.built.indexOf(b); if(i<0)return false;
  P.built.splice(i,1);
  if(L)for(const [x,y,id] of planCells(L).cells){
    const k=key(b.x+x,b.y+y), o=objects.get(k);
    if(!o||o.type!=="decor"||o.p||o.deco!==id)continue;
    decorRefund(o); objects.delete(k);
  }
  townStamp++; planStamp++; worldTidy(); saveSoon(); updateHud();
  return true;
}
/* a building that stands goes somewhere else, as it is */
function planCarry(b,x,y){
  const L=planLib(b.l); if(!L)return false;
  const left=[];
  for(const [i,j,id] of planCells(L).cells){
    const k=key(b.x+i,b.y+j), o=objects.get(k);
    if(o&&o.type==="decor"&&!o.p&&o.deco===id){left.push([i,j,id]);objects.delete(k);}
  }
  b.x=x;b.y=y; planStay(left,x,y); worldTidy(); saveSoon();
  return true;
}

/* ---------------- a building as one block ----------------
   Placing it in a program puts what was written for it in one of PLAN_SLOTS, as a
   ready-made function (gifts.js), and what that one is made of in others. It is
   whole there: nothing that happens to the list later changes it. */
const planGiftId=L=>"b:"+L.id;
function planSlots(r){ return PLAN_SLOTS.filter(s=>r.routines[s]&&r.routines[s].gift); }
/* the functions a program calls, and what those call in turn */
function planUsed(main,fns){
  const used=new Set(), look=l=>{for(const b of l||[]){
    if(b.t==="call"&&!used.has(b.fn||"A")){used.add(b.fn||"A");look((fns[b.fn||"A"]||{}).body);}
    look(b.body);look(b.els);}};
  look(main); for(const id of ROUTINE_IDS)look((fns[id]||{}).body);
  return used;
}
/* the slots nothing calls any more are free again */
function planTidy(r){
  const used=planUsed(r.program,r.routines);
  for(const s of PLAN_SLOTS)if(r.routines[s]&&!used.has(s))delete r.routines[s];
}
/* its slot on robot `r`; null when there is no room for all it is made of */
function planSlot(r,L){
  const have=planSlots(r).find(s=>r.routines[s].gift===planGiftId(L)); if(have)return have;
  const free=PLAN_SLOTS.filter(s=>!r.routines[s]), put={}, src=Array.isArray(L.prog)?{main:L.prog,routines:{}}:L.prog;
  const copy=l=>JSON.parse(JSON.stringify(l));
  const at=(gift,rec)=>{
    const was=gift&&planSlots(r).concat(Object.values(put)).find(s=>(r.routines[s]||{}).gift===gift);
    if(was)return was;
    const s=free.shift(); if(!s)throw new Error("full");
    r.routines[s]=rec; reUid(rec.body); return s;
  };
  const before=Object.assign({},r.routines);
  try{
    const top=at(planGiftId(L),Object.assign({params:[],body:copy(src.main||[]),name:planPyFree(r,L),gift:planGiftId(L)},planTag(L)));
    /* what it calls: other buildings by their own mark, functions of its own under this one's */
    const ids=Object.keys(src.routines||{});
    for(const id of ids){
      const f=src.routines[id], g=f.gift||planGiftId(L)+id;
      put[id]=at(g,Object.assign({params:(f.params||[]).slice(),body:copy(f.body||[]),gift:g},fnNameShape(f.name)?{name:f.name}:null,f.gift?planTag(f):{k:"",w:-1,nm:f.name||id}));
    }
    const link=l=>{for(const b of l||[]){if(b.t==="call"&&put[b.fn||"A"])b.fn=put[b.fn||"A"];link(b.body);link(b.els);}};
    link(r.routines[top].body);
    for(const id of ids)if(!before[put[id]])link(r.routines[put[id]].body);
    return top;
  }catch(e){
    r.routines=before; if(!e||e.message!=="full")CC_ERR.note(e);
    return null;
  }
}
/* Blocks on their way from one robot to another, copied (dragdrop.js) or in the
   library of functions (funclib.js): a building in them is called by its own number,
   since the slot it has is this robot's… */
function planTake(r,l){
  const c=JSON.parse(JSON.stringify(l));
  planWalk(c,b=>{const g=b.t==="call"&&((r.routines||{})[b.fn||"A"]||{}).gift; if(g&&g.slice(0,2)==="b:")b.fn=g;});
  return c;
}
/* …and what arrives is what can be used there: at a site no block that gathers and
   no question about what a robot sees, and nowhere else a building or a wall */
function planGive(r,l){
  const L=l||[];
  for(let i=L.length-1;i>=0;i--){
    const b=L[i], built=b.t==="call"&&/^b:/.test(b.fn||"");
    if(built){
      const Q=r.site&&/^b:\d+$/.test(b.fn)?planLib(+b.fn.slice(2)):null, s=Q&&planSlot(r,Q);
      if(s)b.fn=s;else L.splice(i,1);
    }else if(r.site?!planKnows(b.t):!mgState&&b.t==="build"&&isPiece(b.opt))L.splice(i,1);
    else{
      if(r.site&&b.t==="build"&&!isPiece(b.opt))b.opt=planPiece0();
      if(r.site&&b.cond!==undefined&&!condParts(b.cond).every(isCmp))b.cond=planAsk0();
      planGive(r,b.body);planGive(r,b.els);
    }
  }
  return L;
}
/* one of them out of the picker, into the program: one step back takes it out */
function planUse(L){
  const r=R(); if(!edSite()||!L)return false;
  giftPeekOff();
  pushUndo(r); planTidy(r); const n=r.hist.length, s=planSlot(r,L);
  if(!s){r.hist.pop();updateUndoBtns();return false;}
  addBlock("call",s); r.hist.length=Math.min(r.hist.length,n);
  return true;
}
/* In Python what was built is called by its name (pyparse.js): the ones the program
   has, under the name they have in it, and the rest of the list, the newest first */
function planReady(r){
  const used=planUsed(r.program,r.routines), out=planSlots(r).filter(s=>/^b:\d+$/.test(r.routines[s].gift)||used.has(s)).map(id=>({id,f:routineOf(r,id)}));
  const names=new Set(out.map(g=>g.f.name).concat(ROUTINE_IDS.map(id=>routineOf(r,id).name))), have=new Set(out.map(g=>g.f.gift));
  for(const L of planState().lib.slice().reverse()){
    const n=planPyName(L), g=planGiftId(L); if(have.has(g)||names.has(n))continue;
    names.add(n); out.push({id:g,f:Object.assign({params:[],body:[],name:n,gift:g},planTag(L))});
  }
  return out;
}
/* a `def` of that name is the player's own: what was built by it steps back */
function planDefFirst(P,n){
  for(const k in P.defs)if(k.slice(0,2)==="b:"&&P.defs[k].name===n){delete P.defs[k];delete P.routines[k];}
}
/* a program that was typed is on its robot (pyedit.js): what it calls by name is
   put in its slot, and what it does not call any more is taken out */
function planTyped(r,was){
  let full=false;
  for(const s of PLAN_SLOTS)if(was[s]&&was[s].gift)r.routines[s]=was[s];
  for(const l of [r.program].concat(ROUTINE_IDS.map(id=>routineOf(r,id).body)))planWalk(l,b=>{
    if(b.t!=="call"||!/^b:\d+$/.test(b.fn||""))return;
    const L=planLib(+b.fn.slice(2)), s=L&&planSlot(r,L); if(s)b.fn=s; else full=true;
  });
  planTidy(r);
  if(full)toast(planT("noRoom"));
}
/* the block that is lit while the robot is inside a building that is one block:
   the one that called it. `has`: is this one on the screen? */
function siteUid(r,has){
  for(let j=(r.frames||[]).length-1;j>=0;j--){const f=r.frames[j], b=f.blocks[f.i]; if(b&&has(b.uid))return b.uid;}
  return null;
}
/* Its blocks become the player's own to change: a function among the others, in
   the place of the block. What else is made of it keeps the one it has. */
function planOpenUp(r,s){
  const f=r.routines[s], id=ROUTINE_IDS.find(i=>{const g=routineOf(r,i);return !g.body.length&&!g.params.length&&!g.name;});
  if(!f||!id)return null;
  pushUndo(r);
  const own={params:[],body:JSON.parse(JSON.stringify(f.body))}; reUid(own.body);
  r.routines[id]=own;
  const link=l=>{for(const b of l||[]){if(b.t==="call"&&b.fn===s)b.fn=id;link(b.body);link(b.els);}};
  link(r.program); for(const i of ROUTINE_IDS)if(i!==id)link(routineOf(r,i).body);
  planTidy(r);
  if(fnNameOk(r,id,f.name))own.name=f.name;          // unless something else here is made of it still
  return id;
}
/* a function record that is a building, the way gifts.js tells of one */
function planGift(f){
  if(!f||typeof f.gift!=="string"||f.gift.slice(0,2)!=="b:")return null;
  return {plan:+f.gift.slice(2).replace(/\D.*$/,""),em:"🔧",pic:planIcon(f),lbl:esc(planLabel(f)),name:f.name,params:f.params,line:""};
}
