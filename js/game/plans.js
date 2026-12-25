"use strict";
/* =====================================================================
   🧩 Build with code: a drawing on the grass, a program, and one robot
   that builds it
   ---------------------------------------------------------------------
   The owner (2026-12-25), after everything the open world had been given:
   "once I have written the code for a place it works, and will work for ever.
   I have ten robots that supply everything, and nothing left to do." And then:
   "I don't want to end up looking after a hundred robots."

   Both are one thing. A program that GATHERS goes round for ever, so one is
   enough. A program that BUILDS is over when the building stands: there is
   always a next one, and nothing to look after when it is done. So the people
   of the town order drawings (plan-maker.js, which never runs out of them), the
   player writes a program, one robot builds by it, and what was built stays in
   the town and becomes one block of the next program.

   What holds all of it together:

   - THE NUMBER OF ROBOTS DOES NOT GROW. The one the player is with goes to
     the site for as long as the site is open and then back to its own work,
     which it goes on with from the step it was at. `siteBot` is that robot at
     the site: a program, a place and a pose of its own, everything else (its
     name, its colour, what it wears, its bag) read off the real one, which
     stands still meanwhile and is not drawn. R() (robot.js) answers with it.
   - NOTHING IS SPENT BEFORE IT IS RIGHT. While a program runs, its pieces are
     on the map as ordinary ones with `p:"plan"` on them: they are not saved,
     what stood there waits in `was`, and the next ▶ or the next change takes
     them off again. They are paid for, and stay, once the drawing is all there.
   - A MISTAKE COSTS NOTHING and is said once: the first thing that went wrong,
     the tile it is on and the block that did it.
   - THE MAP NEVER FILLS UP. Ten orders stand at a time (PLAN_TOWN): once one more
     is ready, the one that has stood the longest goes into the album (album.js),
     and can be put up again from there. What the player puts up is not counted
     and never goes by itself.
   - A site is never gathered on. The robot there walks over everything, its
     battery does not run down, and a piece goes on the tile UNDER it, as on a
     board (plan-maker.js says why nothing it can ask gives the drawing away).

   Everything of it is in player.plans. This file is the rules; plans-map.js
   draws it, plans-ui.js is the card, the strip and the pickers.
   ===================================================================== */

/* ---------------- what is ordered, and by whom ----------------
   A kind of drawing (`k` in plan-maker.js): in English with its article and
   without; in Hebrew, and with its ה; is it a she in Hebrew. */
const PLAN_KIND={
  bed:["a flower bed","Flower bed","ערוגת פרחים","ערוגת הפרחים",1], hedge:["a hedge","Hedge","גדר חיה","הגדר החיה",1],
  garden:["a garden","Garden","גינה","הגינה",1], house:["a house","House","בית","הבית",0],
  houseg:["a house with flowers","House with flowers","בית עם פרחים","הבית עם הפרחים",0], path:["a path","Path","שביל","השביל",0],
  street:["a street","Street","רחוב","הרחוב",0], fort:["a fort","Fort","מבצר","המבצר",0], well:["a well","Well","באר","הבאר",1],
  shop:["a shop","Shop","חנות","החנות",1], fire:["a campfire","Campfire","מדורה","המדורה",1], tower:["a tower","Tower","מגדל","המגדל",0],
  park:["a park","Park","פארק","הפארק",0], shops:["a row of shops","Row of shops","שורת חנויות","שורת החנויות",1],
  square:["a square","Square","כיכר","הכיכר",1], castle:["a castle","Castle","טירה","הטירה",1], market:["a market","Market","שוק","השוק",0],
  field:["a field","Field","שדה","השדה",0], yard:["a yard","Yard","חצר","החצר",1], courtyard:["a courtyard","Courtyard","חצר פנימית","החצר הפנימית",1],
  orchard:["an orchard","Orchard","בוסתן","הבוסתן",0], walk:["a promenade","Promenade","טיילת","הטיילת",1], farm:["a farm","Farm","חווה","החווה",1],
  maze:["a maze","Maze","מבוך","המבוך",0], feast:["a long table","Long table","שולחן ארוך","השולחן הארוך",0],
  bigtree:["a giant tree","Giant tree","עץ ענק","העץ הענק",0], avenue:["an avenue","Avenue","שדרה","השדרה",1],
  towers:["a row of towers","Row of towers","שורת מגדלים","שורת המגדלים",1], bighouse:["a big house","Big house","בית גדול","הבית הגדול",0],
  hood:["a neighbourhood","Neighbourhood","שכונה","השכונה",1], dance:["a dance floor","Dance floor","רחבת ריקודים","רחבת הריקודים",1],
  tallhouse:["a tall house","Tall house","בית גבוה","הבית הגבוה",0], carpet:["a big carpet","Big carpet","שטיח ענק","השטיח הענק",0],
  villsq:["a village square","Village square","כיכר כפרית","הכיכר הכפרית",1], row:["a row of houses","Row of houses","שורת בתים","שורת הבתים",1],
  cottage:["a cottage","Cottage","בקתה","הבקתה",1], robot:["a robot face","Robot face","פרצוף של רובוט","הפרצוף של הרובוט",0],
  room:["a room","Room","חדר","החדר",0], grove:["a grove","Grove","חורשה","החורשה",1]
};
const PLAN_FOLK=[["Noa","נועה",1],["Tom","תום",0],["Maya","מאיה",1],["Omer","עומר",0],["Shira","שירה",1],["Idan","עידן",0],["Yael","יעל",1],["Ben","בן",0],
  ["Tamar","תמר",1],["Adam","אדם",0],["Lia","ליה",1],["Daniel","דניאל",0],["Ella","אלה",1],["Eitan","איתן",0],["Romi","רומי",1],["Guy","גיא",0],
  ["Alma","עלמה",1],["Leo","ליאו",0],["Sara","שרה",1],["Sami","סמי",0],["Dana","דנה",1],["Amir","אמיר",0],["Nina","נינה",1],["Max","מקס",0]];
/* the pieces a program may build with: the ones Build mode has (build.js), and
   none of the souvenirs, which are one of a kind */
const PLAN_PIECES=DECOR.filter(d=>!d.gift).map(d=>d.id), isPiece=id=>PLAN_PIECES.includes(id);

/* ---------------- state ----------------
   n: how many orders were built · who: whose turn it is to order · id: the next
   building's number · hi: the news of it was told (1), and who builds (2)
   order  the one that waits: {i,s,p,k (plan-maker.js), w (who), x,y (where its
          robot starts), prog (what was written for it so far), hi (its card was
          seen), hint (how many hints were opened)}
   own    an idea of the player's: {x,y,prog,nm}
   done   places in CC_PLANS.LIST that were built · skip: that were passed over
   more   the made-up ones, as numbers · forms: the last programs, as numbers
   lib    what was built, each a block: {id,k,w,nm,prog}
   album  all that was ever built, to look at and to put up again, the oldest first:
          {id (as in lib),k,w,nm, n (blocks of its program), d (the day, 20261225), and
          what it looks like: i (its place in CC_PLANS.LIST), s,p (one that was made
          up), or c (an idea of the player's: its tiles, planSpell)}
   built  where it stands: {x,y,l (its id in both), m (the player put it up again)},
          the oldest first */
const PLAN_KEEP={lib:120,built:400,more:400,forms:40,album:2000};
/* how many orders stand at a time */
const PLAN_TOWN=10;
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
  const t=isTable(v)?v:{}, nL=CC_PLANS.LIST.length;
  const num=(a,lo,hi,no)=>{const n=Math.floor(+a);return n>=lo&&n<=hi?n:no;};
  const nums=(l,ok,most)=>(Array.isArray(l)?[...new Set(l)]:[]).filter(n=>Number.isInteger(n)&&ok(n)).slice(-most);
  const at=q=>{const x=num(q.x,1,W-2,-1), y=num(q.y,1,H-2,-1);return x<0||y<0?{x:-1,y:-1}:{x,y};};
  const part=(q,fn)=>{if(!isTable(q))return null;try{return fn(q);}catch(e){CC_ERR.note(e);return null;}};
  const o={n:num(t.n,0,1e7,0),who:num(t.who,0,1e7,0),id:num(t.id,1,9e8,1),hi:num(t.hi,0,2,0),
    done:nums(t.done,n=>n>=0&&n<nL,nL),skip:nums(t.skip,n=>n>=0&&n<nL,nL),
    more:nums(t.more,n=>n>=0,PLAN_KEEP.more),forms:nums(t.forms,n=>n>=0,PLAN_KEEP.forms)};
  o.order=part(t.order,q=>{
    if(typeof q.s!=="string"||typeof q.p!=="string"||q.s.length>400||!Object.prototype.hasOwnProperty.call(PLAN_KIND,q.k))return null;
    CC_PLANS.draw(q);                      // one this version cannot read is given up for the next
    return Object.assign({i:num(q.i,0,nL-1,-1),s:q.s,p:q.p,k:q.k,w:num(q.w,0,PLAN_FOLK.length-1,0),hint:num(q.hint,0,3,0),hi:q.hi?1:0},at(q),{prog:planProg(q.prog)});
  });
  o.own=part(t.own,q=>{const p=at(q);return p.x<0?null:Object.assign(p,{prog:planProg(q.prog)},planTag({nm:q.nm}));});
  o.lib=(Array.isArray(t.lib)?t.lib:[]).map(q=>part(q,q=>{
    const id=num(q.id,1,9e8,0), prog=planProg(q.prog);
    return id&&prog&&(prog.main||prog).length?Object.assign({id},planTag(q),{prog}):null;
  })).filter((L,i,a)=>L&&a.findIndex(M=>M&&M.id===L.id)===i);
  o.album=(Array.isArray(t.album)?t.album:[]).map(q=>part(q,planPageClean)).filter((A,i,a)=>A&&a.findIndex(B=>B&&B.id===A.id)===i).slice(-PLAN_KEEP.album);
  for(const L of o.lib.concat(o.album))o.id=Math.max(o.id,L.id+1);
  part({},()=>planPages(o));
  /* what stands is one of those, and its look can be read */
  o.built=(Array.isArray(t.built)?t.built:[]).map(q=>part(q,q=>{
    const p=at(q), A=p.x<0?null:o.album.find(A=>A.id===q.l)||o.lib.find(L=>L.id===q.l);
    return A&&planCells(A).cells.length?Object.assign(p,{l:q.l},q.m?{m:1}:null):null;
  })).filter(Boolean).slice(-PLAN_KEEP.built);
  return o;
}
/* ---- a page of the album ---- */
function planPageClean(q){
  const num=(a,hi)=>{const n=Math.floor(+a);return n>=0&&n<=hi?n:0;}, id=num(q.id,9e8), o=Object.assign({id},planTag(q),{n:num(q.n,999),d:num(q.d,99991231)});
  if(!id)return null;
  if(Number.isInteger(q.i)&&CC_PLANS.LIST[q.i]){o.i=q.i;o.k=CC_PLANS.LIST[q.i].k;delete o.nm;return o;}
  if(o.k&&typeof q.s==="string"&&typeof q.p==="string"&&/^[-+*%=<>!|&(){}\w]{1,400}$/.test(q.s)&&/^\w{1,6}$/.test(q.p)){
    CC_PLANS.read(q.s);                    // one that cannot be read has no page (part)
    return Object.assign(o,{s:q.s,p:q.p});
  }
  return typeof q.c==="string"&&PLAN_SPELL.test(q.c)?Object.assign(o,{c:q.c}):null;
}
/* tiles as a line of letters, one a piece (PC, plan-maker.js), row by row from the
   start's own row and column: "-2,0:3w2.d/5x". For an idea of the player's, which
   has no drawing to be made from again */
const PLAN_SPELL=/^-?\d{1,3},-?\d{1,3}:[\w./]{1,16000}$/;
const planPC=(()=>{const m={};for(const c in CC_PLANS.PC)m[CC_PLANS.PC[c]]=c;return m;})();
function planSpell(cells){
  const b=planBox(cells), at=new Map(cells.map(c=>[c[0]+","+c[1],planPC[c[2]]||"F"])), rows=[];
  for(let y=b[1];y<=b[3];y++){
    let r="", was="", n=0; const out=()=>{if(n)r+=(n>1?n:"")+was;};
    for(let x=b[0];x<=b[2];x++){const c=at.get(x+","+y)||".";if(c===was)n++;else{out();was=c;n=1;}}
    if(was!==".")out();
    rows.push(r);
  }
  return b[0]+","+b[1]+":"+rows.join("/");
}
function planUnspell(s){
  const cut=s.indexOf(":"), [x0,y0]=s.slice(0,cut).split(",").map(Number), out=[];
  s.slice(cut+1).split("/").forEach((r,j)=>{
    let x=x0; for(const [,n,c] of r.matchAll(/(\d*)(\D)/g))for(let i=Math.min(+n||1,200);i--;x++)if(CC_PLANS.PC[c]&&out.length<PLAN_STEPS)out.push([x,y0+j,CC_PLANS.PC[c]]);
  });
  return out;
}
/* What was built before there was an album (v296), or was played on in a version
   that knows of none, has its page as well: from the blocks that are still in the
   list, and the listed drawings that are not, from their numbers */
function planPages(P){
  const seen=new Set(P.album.map(A=>A.id)), had=new Set(P.album.map(A=>A.i)), bare=!P.album.length;
  if(!bare&&P.lib.every(L=>seen.has(L.id)))return;
  const left=P.done.filter(i=>!had.has(i)), same=c=>c.map(q=>q.join()).sort().join("|"), add=[];
  for(const L of P.lib){
    if(seen.has(L.id))continue;
    const A=Object.assign({id:L.id},planTag(L),{n:planCountOf(L),d:0}), cells=planDry(L.prog).cells, at=same(cells);
    const j=L.k?left.findIndex(i=>CC_PLANS.LIST[i].k===L.k&&same(CC_PLANS.draw(CC_PLANS.LIST[i]).cells)===at):-1;
    if(j>=0)A.i=left.splice(j,1)[0]; else if(cells.length)A.c=planSpell(cells); else continue;
    add.push(A);
  }
  P.album=(bare?left:[]).map(i=>({id:P.id++,k:CC_PLANS.LIST[i].k,w:-1,n:0,d:0,i})).concat(P.album,add);
}
/* the record with everything on the map moved d tiles each way (save.js) */
function plansShift(v,d){
  if(!isTable(v))return v;
  const go=q=>isTable(q)&&Number.isInteger(q.x)&&Number.isInteger(q.y)?Object.assign({},q,{x:q.x+d,y:q.y+d}):q;
  /* one with no place yet has none wherever the corner is */
  const o=Object.assign({},v,{order:isTable(v.order)&&v.order.x===-1&&v.order.y===-1?v.order:go(v.order),own:go(v.own)});
  if(Array.isArray(v.built))o.built=v.built.map(go);
  return o;
}
let plansFor=null;
function planState(){
  if(player.plans&&plansFor===player.plans)return plansFor;
  return plansFor=player.plans=plansClean(player.plans);
}
/* the Charging Station opens it: by then a player has two robots, a loop and a
   question, and the first of the village's orders are behind them */
const PLAN_VILL="charger";
const planOpen=()=>villageIsOpen()&&villageHas(PLAN_VILL);
const planSite=id=>id==="order"?planState().order:id==="own"?planState().own:null;
const planLib=id=>planState().lib.find(L=>L.id===id)||null;
/* a building by its number: its page in the album, which says what it looks like */
const planPage=id=>planState().album.find(A=>A.id===id)||planLib(id);

/* ---------------- names ---------------- */
const planWho=w=>PLAN_FOLK[w]?twL(PLAN_FOLK[w]):"";
/* "a garden" */
const planA=k=>twL([PLAN_KIND[k][0],PLAN_KIND[k][2]]);
/* what a building is called, on a block and on its card: its kind while it is
   the only one of it, whose it is once there are more, and which of theirs once
   the same one has asked twice. The player's own ideas have the name they gave
   them. */
function planLabel(f){
  if(!f.k)return f.nm||twL(["My building","הבניין שלי"]);
  const K=PLAN_KIND[f.k], id=f.id||+String(f.gift||"").slice(2);
  const more=f.w>=0&&planState().album.some(L=>L.k===f.k&&L.id!==id);
  if(!more)return twL([K[1],K[2]]);
  const n=planState().album.filter(L=>L.k===f.k&&L.w===f.w&&L.id<id).length;
  return planHis(f)+(n?" "+(n+1):"");
}
/* "Noa's garden" */
const planHis=f=>{const K=PLAN_KIND[f.k];return PLAN_FOLK[f.w]?twL([PLAN_FOLK[f.w][0]+"'s "+K[1].toLowerCase(),K[3]+" של "+PLAN_FOLK[f.w][1]]):twL([K[1],K[2]]);};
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
/* the pieces of a drawing, added up */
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
/* what an order pays: for the thinking first, and half as much again as its
   materials are worth, so an empty bank never makes one a loss. As short a
   program as the one it was drawn with pays a third more. */
function planReward(o,size){
  const D=CC_PLANS.draw(o), base=20+6*D.size+1.5*planWorth(planBill(D.cells));
  const short=size>0&&size<=D.size;
  return {coins:Math.round(base/5)*5,extra:short?Math.round(base/15)*5:0,xp:10+2*D.size};
}

/* ---------------- a place on the grass ----------------
   A drawing stands on one level, on grass before sand, with a tile of air all
   round it (a fence or a wall joins the next one it touches), off the streets and
   away from the doors. Where a tree is in the way the tree goes, and grows back
   when what was built is taken down: open grass first, and the wood behind the
   house (world.js) last. Until the village is whole the middle of the green is
   left for its buildings. */
const PLAN_SOFT={tree:1,flower:1,item:1};
const PLAN_CORE={side:6,up:6,down:8};
/* the tiles of what else is drawn on the grass: the order's for an idea of the
   player's (`id`), the idea's for an order, both for a building that stands */
function planOther(id){
  const at=new Set(), P=planState();
  for(const k of ["order","own"]){
    const S=P[k]; if(k===id||!S||S.x<0)continue;
    for(const [i,j] of (k==="order"?CC_PLANS.draw(S):planDry(S.prog)).cells)if(inB(S.x+i,S.y+j))at.add(key(S.x+i,S.y+j));
    at.add(key(S.x,S.y));
  }
  return at;
}
/* every tile a drawing may lie on, as sums over the map, so that a whole box of
   them is one question */
function planGround(own,id){
  const ok=new Uint8Array(W*H), cost=new Uint8Array(W*H), road=planOther(id), v=villageState();
  for(const l of townPaths())for(const [x,y] of l)road.add(key(x,y));
  const core=v.n<VILLAGE.length;
  for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){
    const k=key(x,y), o=objects.get(k);
    if((terrain[k]!==T_GRASS&&terrain[k]!==T_SAND)||road.has(k)||(o&&!PLAN_SOFT[o.type]&&!(own&&own.has(k))))continue;
    if(core&&Math.abs(x-homePos.x)<=PLAN_CORE.side&&y>=homePos.y-PLAN_CORE.up&&y<=homePos.y+PLAN_CORE.down)continue;
    ok[k]=1; cost[k]=(o&&o.type==="tree"?2:0)+(terrain[k]===T_SAND?4:0)+(inWood(x,y)?3:0);       // in quarters of a tile's way
  }
  return {ok,cost};
}
/* how far, over the map, the lift of a tile and that it is free add up */
function planSums(G,lift){
  const w=W+1, S=new Int32Array(w*(H+1)), T=new Int32Array(w*(H+1));
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const k=key(x,y), i=(y+1)*w+x+1;
    S[i]=S[i-1]+S[i-w]-S[i-w-1]+(G.ok[k]&&liftOf(x,y)===lift?1:0);
    T[i]=T[i-1]+T[i-w]-T[i-w-1]+G.cost[k];
  }
  const sum=(A,x0,y0,x1,y1)=>A[(y1+1)*w+x1+1]-A[y0*w+x1+1]-A[(y1+1)*w+x0]+A[y0*w+x0];
  return {free:(...b)=>sum(S,...b),cost:(...b)=>sum(T,...b)};
}
/* the box of a drawing's own tiles, from its start */
function planBox(cells){
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const [x,y] of cells){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  return [x0,y0,x1,y1];
}
/* can everybody still get everywhere, with the drawing standing at (x,y)? What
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
/* the land as a drawing sees it, worked out once for as many as are asked about */
function planLand(own,id){
  const G=planGround(own,id), S={}; let C=null;
  return {sums:l=>S[l]||(S[l]=planSums(G,l)),ctx:()=>C||(C=townCtx(own))};
}
/* the tile its robot starts on, for a drawing of these cells that walks `walk`:
   as near to the front of the house as there is room. null when there is none. */
function planFind(cells,walk,own,id,land){
  const N=land||planLand(own,id), b=planBox(cells), w=planBox(walk), out=[];
  const hx=homePos.x, hy=homePos.y+5;
  for(const air of [1,0]){
    for(const lift of [liftOf(homePos.x,homePos.y),...new Set(CC_LAND.TIERS)].filter((l,i,a)=>a.indexOf(l)===i)){
      const S=N.sums(lift), area=(b[2]-b[0]+1+2*air)*(b[3]-b[1]+1+2*air);
      for(let y=2-w[1];y<H-2-w[3];y++)for(let x=2-w[0];x<W-2-w[2];x++){
        const x0=x+b[0]-air, y0=y+b[1]-air, x1=x+b[2]+air, y1=y+b[3]+air;
        if(x0<0||y0<0||x1>=W||y1>=H||S.free(x0,y0,x1,y1)!==area)continue;
        const cx=(x0+x1)/2-hx, cy=(y0+y1)/2-hy;
        out.push({x,y,c:Math.hypot(cx,cy)+S.cost(x0,y0,x1,y1)/4});
      }
    }
    if(!out.length)continue;
    out.sort((p,q)=>p.c-q.c);
    const C=N.ctx();
    for(const p of out.slice(0,160))if(planClear2Walk(cells,p.x,p.y,C))return {x:p.x,y:p.y};
    out.length=0;
  }
  return null;
}
/* why it cannot stand with its start at (x,y), as a word of TOWN_WHY (town.js);
   "" when it can. For the hand that moves it. */
function planWhy(cells,walk,x,y,C,own){
  for(const [i,j] of walk)if(x+i<1||y+j<1||x+i>W-2||y+j>H-2)return "edge";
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

/* ---------------- the next order ---------------- */
/* may the player be asked for it yet? Its program takes blocks they have, and
   a drawing made of others comes after those were built */
function planMay(i){
  const o=CC_PLANS.LIST[i], done=planState().done;
  return CC_PLANS.locks(o).every(lockOpen)&&(o.s.match(/\{\w+\}/g)||[]).every(n=>done.includes(CC_PLANS.KNOWN[n.slice(1,-1)]));
}
const PLAN_TRIES=24, planFits=(q,own,land)=>{const D=CC_PLANS.draw(q);return !!planFind(D.cells,D.walk,own||null,"order",land);};
const planSizeOf=cells=>{const b=planBox(cells);return [b[2]-b[0]+1,b[3]-b[1]+1];}, planIn=(a,b)=>a[0]<=b[0]&&a[1]<=b[1];
/* The next drawing is one the grass has room for: the next in the row or the first
   after it (a wide one waits until there is a place for it, and a house goes
   before), what was passed over, the longest ago first, and then one that is made
   up. With ten of them standing there always is one, so nobody hears from their own
   town that it is full. `other`: they asked for another one than this, so what
   nobody has seen yet comes before what they passed over. */
function planNext(other){
  const P=planState(), L=CC_PLANS.LIST, land=planLand(null,"order"), no=[], may=i=>!P.done.includes(i)&&planMay(i);
  const room=q=>{
    const s=planSizeOf(CC_PLANS.draw(q).cells);
    if(no.length>=PLAN_TRIES||no.some(n=>planIn(n,s)))return false;     // a smaller one had none
    if(planFits(q,null,land))return true;
    no.push(s); return false;
  };
  const at=i=>Object.assign({i},L[i]);
  const row=()=>{for(let i=0;i<L.length;i++)if(!P.skip.includes(i)&&may(i)&&room(L[i]))return at(i);return null;};
  const past=()=>{const i=P.skip.find(i=>may(i)&&room(L[i]));if(i===undefined)return null;P.skip.splice(P.skip.indexOf(i),1);return at(i);};
  const made=()=>{
    const q=CC_PLANS.make((seed^Math.imul(P.who,0x9e3779b1))>>>0,h=>P.more.includes(h),h=>P.forms.includes(h),q=>CC_PLANS.locks(q).every(lockOpen)&&room(q));
    return q&&Object.assign({i:-1},q);
  };
  return row()||(other?made()||past():past()||made())||planTight(may);
}
/* the map is full, and not of orders: one that could stand where one of the others
   does, or else the smallest there is */
function planTight(may){
  const P=planState(), L=CC_PLANS.LIST, row=L.map((q,i)=>[i,planSizeOf(CC_PLANS.draw(q).cells)]).filter(([i])=>may(i));
  const at=P.built.map(b=>[b,planSizeOf(planCells(planPage(b.l)).cells)]); let n=0;
  for(const [i,s] of row)for(const [b] of at.filter(([,a])=>planIn(s,a)).slice(0,2))
    if(n++<PLAN_TRIES&&planFits(L[i],planTiles(b)))return Object.assign({i},L[i]);
  const small=(row.length?row:L.map((q,i)=>[i,planSizeOf(CC_PLANS.draw(q).cells)])).reduce((a,q)=>q[1][0]*q[1][1]<a[1][0]*a[1][1]?q:a)[0];
  return Object.assign({i:small},L[small]);
}
function planNew(other){
  const P=planState(), q=planNext(other), w=P.who++%PLAN_FOLK.length;
  P.order={i:q.i,s:q.s,p:q.p,k:q.k,w,x:-1,y:-1,prog:null,hi:0,hint:0};
  planPut();
  return P.order;
}
/* find it a place; false when the grass is full */
function planPut(){
  const o=planState().order, D=CC_PLANS.draw(o), p=planFind(D.cells,D.walk,null,"order");
  o.x=p?p.x:-1; o.y=p?p.y:-1; planStamp++;
  return !!p;
}
/* somebody else's drawing instead: this one goes to the end of the row */
function planSkip(){
  const P=planState(), o=P.order; if(!o)return;
  if(siteBot&&siteBot.site==="order")planLeave();
  if(o.i>=0)P.skip.push(o.i); else P.more.push(CC_PLANS.idOf(o));
  P.order=null; planNew(true); P.order.hi=1; saveSoon();
}
/* does it still have its place? A building was moved onto it, or something was
   put down there by hand: it goes and finds another */
function planHold(){
  const o=planState().order; if(!o||(siteBot&&siteBot.site==="order"))return;
  if(o.x>=0&&CC_PLANS.draw(o).cells.every(c=>{const q=objects.get(key(o.x+c[0],o.y+c[1]));return !q||PLAN_SOFT[q.type];}))return;
  if(o.x<0&&planTried===townStamp+"|"+planState().built.length)return;      // nothing has moved since it found no room
  planTried=townStamp+"|"+planState().built.length;
  planPut();
}
let planTried="", planStamp=0;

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
/* what a building looks like, worked out once: what its program leaves, or what its
   page of the album says */
const planSeen=new Map();
function planCells(L){
  if(!L.prog){
    if(L.look)return L.look;
    let c=[]; try{c=L.c?planUnspell(L.c):CC_PLANS.draw(L.i>=0?CC_PLANS.LIST[L.i]:L).cells;}catch(e){CC_ERR.note(e);}
    Object.defineProperty(L,"look",{value:{cells:c.length?c:[[0,0,"flower"]]},enumerable:false});
    return L.look;
  }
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
/* the pieces a site's program may lay: an order's own, and any for an idea */
function planPieces(){
  if(!siteBot||siteBot.site!=="order"||!planState().order)return PLAN_PIECES;
  const n=[]; for(const c of CC_PLANS.draw(planState().order).cells)if(!n.includes(c[2]))n.push(c[2]);
  return n;
}
const planWalk=(l,f)=>{for(const b of l||[]){f(b);planWalk(b.body,f);planWalk(b.els,f);}};
/* what a new block starts with there (newBlock, blocks.js): a piece the program
   has not laid yet, a counter that is not taken, a question about the counter */
function planPiece0(){
  const L=planPieces(), used=[]; planWalk(R().program,b=>{if(b.t==="build")used.push(b.opt);});
  for(const id of ROUTINE_IDS)planWalk(routineOf(R(),id).body,b=>{if(b.t==="build")used.push(b.opt);});
  if(siteBot.site==="own")return used.length?used[used.length-1]:"flower";
  return L.find(p=>!used.includes(p))||L[0];
}
function planCounts(){ const n=[]; planWalk(curList(),b=>{if(b.t==="countLoop"&&!n.includes(b.name))n.push(b.name);}); return n; }
function planLetter(){ const n=planCounts(); return ["i","j","k","m","n"].find(x=>!n.includes(x))||"i"; }
function planAsk0(){ const n=planCounts(); return {var:n[n.length-1]||"i",op:"=",val:{k:"num",n:1}}; }
/* a program is put on its robot: the buildings in it that are blocks come too */
function planKeepSlots(r,from){
  for(const s of PLAN_SLOTS)if(from&&from[s]&&planMark(from[s])){r.routines[s]=from[s];reUid(routineOf(r,s).body);}
}
/* the pieces of this run, by tile, in the order they were laid: {x,y,id,uid (the
   block that laid it),ok (there was room)} and, once it was looked over, good */
let planLaid=new Map();
let planRan=false;                 // a run is on
let planGot=null;                  // how the last one came out (planLook)
let planDance=0;                   // it is right: until when the robot is glad about it
function planBot(id,of){
  const S=planSite(id), r={id:uid(),site:id,of,x:S.x,y:S.y,rx:S.x,ry:S.y,dir:1,energy:100,vars:{},say:null,pop:0,tired:false,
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
function planEnter(id){
  const S=planSite(id);
  if(!S||S.x<0||mgState||nightBusy||!robots.length)return false;
  if(siteBot&&siteBot.site===id){selRobot=siteBot.of;return true;}
  planLeave();
  selRobot=clamp(selRobot,0,robots.length-1);
  const real=robots[selRobot];
  if(!worldCovered)burst(real.x,real.y,"dust");
  siteBot=planBot(id,selRobot);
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
function planDrop(){ document.body.classList.remove("at-site"); siteBot=null; planRan=false; planGot=null; planDance=0; planLaid=new Map(); planSeen.clear(); planTried=""; planStamp++; }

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
  const S=planSite(r.site); if(!S)return;
  if(r.running){r.running=false;r.frames=null;r.curUid=null;updateChips();updateFab();}
  planRan=false; planClear(); planHome(r);
  S.prog=planPack(r); r.dry=null;
}
/* back to the tile it starts from, looking right, quicker than it works */
function planHome(r){
  const S=planSite(r.site); if(!S)return;
  if(r.x!==S.x||r.y!==S.y){r.x=S.x;r.y=S.y;r.step=PLAN_PACE[0];}
  r.dir=1;
}
/* what the program on the robot would leave, asked again only when it changed */
function planNow(r){ return r.dry||(r.dry=planDry(planPack(r))); }

/* ▶ (startRobot): the pieces of the last run go, and it begins at the start */
const PLAN_PACE=[40,260], PLAN_LONG=12000, PLAN_SEEN=9000;
function planRun(r){
  if(planDance||r.running)return;
  const S=planSite(r.site); if(!S)return;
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
  planSaid();
}
/* one step of the world for it (worldStep, loop.js) */
function planTick(){
  const r=siteBot; if(!r)return;
  if(mgState||!robots[r.of]){planLeave();return;}
  if(planDance){                                    // it stands: the robot is glad, and then it is said (plans-ui.js)
    if(planDance>0&&performance.now()>=planDance){planDance=-1;planDone();}      // and stays till its card was read
    return;
  }
  if(!planSite(r.site)){planLeave();return;}
  const at=planAt; let g=0;
  while(r.running&&simTime>=r.nextAct&&g++<40){r.nextAct+=r.step;tickRobot(r);}
  if(planRan&&!r.running){planRan=false;planOver(r,g>0);}
  else if(planAt!==at)planCount();
  /* nobody is writing here any more. What went wrong with the sheet away is
     left on the grass for a while, to be seen */
  if(!r.running&&!planDance&&!$("editor").classList.contains("open")&&!planCardOn()&&performance.now()>planStayT)planLeave();
}
let planStayT=0;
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

/* ---------------- was it right? ----------------
   {ok} or the first thing in time that is wrong and stayed wrong. hit/of: how
   many tiles are as they are in the drawing. */
const planGoals=new Map();
function planGoal(o){
  const at=o.s+"~"+o.p; let G=planGoals.get(at);
  if(!G){if(planGoals.size>8)planGoals.clear();G=new Map(CC_PLANS.draw(o).cells.map(c=>[c[0]+","+c[1],c[2]]));planGoals.set(at,G);}
  return G;
}
function planLook(S){
  const G=planGoal(S); let hit=0, bad=null;
  for(const L of planLaid.values()){
    const want=G.get((L.x-S.x)+","+(L.y-S.y));
    L.good=L.ok&&want===L.id;
    if(L.good)hit++; else if(!bad)bad={why:!want?"out":!L.ok?"room":"wrong",L,want};
  }
  const o={hit,of:G.size};
  return Object.assign(o,!planLaid.size?{why:"none"}:bad||(hit<G.size?{why:"short"}:{ok:1}));
}
/* a run is over: `all` when the program came to its end, not when ■ stopped it */
function planOver(r,all){
  const S=planSite(r.site); if(!S)return;
  if(r.site==="own"){
    const L=[...planLaid.values()], bad=L.find(l=>!l.ok);
    planGot={own:1,hit:L.filter(l=>l.ok).length,of:L.length,why:!L.length?"none":""};
    if(bad){planGot.L=bad;planGot.lost=L.filter(l=>!l.ok).length;}
    if(planGot.hit&&all){robotKeep(r,"celebrate",1300);sfx("good");}
    planTell(r); return;
  }
  planGot=planLook(S);
  if(planGot.ok){planWin(r,S);return;}
  if(!all)planGot.cut=1;                                      // stopped half way: that is no mistake
  else{robotKeep(r,planGot.why==="short"?"shrug":"oops",1500);sfx("no");planStayT=performance.now()+PLAN_SEEN;}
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
/* The program becomes one block: its entry in the list, the newest last. What stands
   nowhere, is nobody's own idea and is no part of other drawings makes room, the
   oldest first. And it has its page in the album; `look` is what it looks like there,
   when that is a drawing and not just what the program leaves. */
function planShelf(e,prog,look){
  const P=planState(), L=Object.assign({id:P.id++},planTag(e),{prog});
  P.lib.push(L);
  P.album.push(Object.assign({id:L.id},planTag(e),{n:planCountOf(L),d:dayToday()},look||{c:planSpell(planDry(prog).cells)}));
  while(P.album.length>PLAN_KEEP.album)P.album.splice(Math.max(0,P.album.findIndex(A=>!P.built.some(b=>b.l===A.id))),1);
  const part=P.lib.length>PLAN_KEEP.lib?Object.keys(CC_PLANS.KNOWN).map(planPart):[];
  while(P.lib.length>PLAN_KEEP.lib){
    const i=P.lib.findIndex(M=>M!==L&&M.k&&!part.includes(M)&&!P.built.some(b=>b.l===M.id)), j=i<0?P.lib.findIndex(M=>M!==L&&!P.built.some(b=>b.l===M.id)):i;
    if(j<0)break;
    P.lib.splice(j,1);
  }
  return L;
}
function planStands(L,x,y,mine){
  const P=planState();
  P.built.push(Object.assign({x,y,l:L.id},mine?{m:1}:null));
  if(P.built.length>PLAN_KEEP.built)P.built.shift();     // its pieces stay, as any that were put there by hand
}
/* ---------------- ten at a time ----------------
   The owner (2026-12-25), the evening the orders came: "if they ask for more and
   more buildings the map will fill up, with no room left". Of three ways he picked
   "only the last ten": a new one takes the place of the oldest, and the old ones are
   kept as pictures in an album. So:

   - ORDERS are counted. An idea of the player's own, and what they took back out of
     the album, were put there by them: those stay until they say otherwise.
   - The oldest goes when the new one STANDS and never before, and the card that says
     so shows it (planCele, plans-ui.js).
   - Nothing is lost by it: its page has been in the album since the day it was built,
     its block stays, and it can be put up again as often as they like, for nothing.
     That is also why it gives nothing back when it goes. */
const planOrders=()=>planState().built.filter(b=>!b.m&&!!planPage(b.l).k);
function planTurn(){
  const out=[];
  for(let L=planOrders();L.length>PLAN_TOWN;L=planOrders()){out.push(planPage(L[0].l));planDown(L[0]);}
  return out;
}
/* how many blocks a program had that is kept */
function planCountOf(L){
  const p=L.prog, own=Array.isArray(p)?p:p.main; let n=countBlocks(own);
  if(!Array.isArray(p))for(const id in p.routines)if(!p.routines[id].gift)n+=countBlocks(p.routines[id].body);
  return n;
}
/* how long the player's program is: a building that is one block counts as one */
const planSize=r=>progSize(r);
/* An order is right. It is settled at once, whatever the player does next; what
   is said about it waits for the robot to be glad. */
function planWin(r,S){
  const P=planState(), D=CC_PLANS.draw(S), size=planSize(r), pay=planReward(S,size), bill=planBill(D.cells), had=Object.assign({},stash);
  const spent=planPay(bill), was=jobFolk();
  planStay(D.cells,S.x,S.y);
  const L=planShelf({k:S.k,w:S.w},planPack(r),S.i>=0?{i:S.i}:{s:S.s,p:S.p}); planStands(L,S.x,S.y);
  if(S.i>=0)P.done.push(S.i); else P.more.push(CC_PLANS.idOf(S));
  P.forms.push(CC_PLANS.formOf(S)); P.n++; P.order=null;
  if(P.forms.length>PLAN_KEEP.forms)P.forms.shift();
  if(P.more.length>PLAN_KEEP.more)P.more.shift();
  const got=pay.coins+pay.extra-spent;
  coins+=got; totals.earned+=got; if(typeof noteEarning==="function")noteEarning(got);
  addXP(pay.xp); qProg("build",S.k);
  const bank={}; for(const k in bill)bank[k]=Math.min(bill[k],had[k]||0);
  saveSoon(); updateHud();
  planDance=performance.now()+(planCalm()?500:1500);
  robotKeep(r,"celebrate",1700); sfx("done"); if(typeof ccFeel==="function")ccFeel("success");
  if(!planCalm())confetti();
  planGot={ok:1,hit:D.cells.length,of:D.cells.length};
  planWon={L,w:S.w,k:S.k,size,par:D.size,got,extra:pay.extra,bank,first:P.n===1,moved:jobFolk()>was};
  if(planViews.order&&planViews.order.S===S)planGlad=Object.assign({w:S.w,until:performance.now()+9000},planClientAt(planViews.order));
  planTell(r);
}
let planWon=null;
/* reduced motion, asked once */
let planQuiet=null;
function planCalm(){ if(planQuiet===null){try{planQuiet=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(_){planQuiet=false;}} return planQuiet; }

/* ---------------- an idea of the player's own ----------------
   No drawing to match: what the program lays is the building, and it stays when
   the player says so and has what it costs. */
function planOwn(x,y,prog,nm){
  const P=planState(); if(siteBot&&siteBot.site==="own")planLeave();
  P.own=Object.assign({x,y,prog:prog||null},planTag({nm:nm||""})); planStamp++; saveSoon();
  return P.own;
}
function planOwnStop(){ if(siteBot&&siteBot.site==="own")planLeave(); planState().own=null; planStamp++; saveSoon(); }
/* what of the run would stay: the pieces there was room for */
const planOwnCells=S=>[...planLaid.values()].filter(l=>l.ok).map(l=>[l.x-S.x,l.y-S.y,l.id]);
/* its price: {bill, coins (what the bank lacks, bought), ok} */
function planOwnBill(){
  const S=planState().own, bill=planBill(S?planOwnCells(S):[]), c=planWorth(planShort(bill));
  return {bill,coins:c,ok:coins>=c};
}
function planOwnKeep(nm){
  const r=siteBot, S=planState().own; if(!r||r.site!=="own"||!S||!planLaid.size)return null;
  const cells=planOwnCells(S), B=planOwnBill(); if(!cells.length||!B.ok)return null;
  coins-=planPay(B.bill);
  planStay(cells,S.x,S.y);
  const L=planShelf({k:"",w:-1,nm:nm||S.nm},planPack(r),{c:planSpell(cells)}); planStands(L,S.x,S.y);
  addXP(6+planSize(r)); qProg("build","own");
  planState().own=null; planGot=null;
  planWon={own:1,L,size:planSize(r),got:-B.coins,bank:B.bill};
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
    const L=planPage(B[i].l), cells=planCells(L).cells, c=cells.find(c=>B[i].x+c[0]===x&&B[i].y+c[1]===y); if(!c)continue;
    const o=objects.get(key(x,y)); if(o&&o.type==="decor"&&!o.p&&o.deco===c[2])return {b:B[i],L,cells};
  }
  return null;
}
/* the tiles a building stands on */
const planTiles=b=>new Set(planCells(planPage(b.l)).cells.map(c=>key(b.x+c[0],b.y+c[1])));
/* off the map, into the album: every piece of it that is still there goes, and what
   grew there grows there again */
function planDown(b){
  const P=planState(), i=P.built.indexOf(b); if(i<0)return false;
  P.built.splice(i,1);
  for(const [x,y,id] of planCells(planPage(b.l)).cells){
    const k=key(b.x+x,b.y+y), o=objects.get(k);
    if(o&&o.type==="decor"&&!o.p&&o.deco===id)objects.delete(k);
  }
  townStamp++; planStamp++; worldTidy(); saveSoon(); updateHud();
  return true;
}
/* pulled out by hand, piece by piece (build.js): with the last of them it stands
   nowhere any more */
function planBare(b){
  if(planCells(planPage(b.l)).cells.some(c=>{const o=objects.get(key(b.x+c[0],b.y+c[1]));return o&&o.type==="decor"&&!o.p&&o.deco===c[2];}))return;
  const L=planState().built, i=L.indexOf(b); if(i>=0)L.splice(i,1);
}
/* …and out of the album again, whole, where the player puts it */
function planUp(A,x,y){
  planStay(planCells(A).cells,x,y); planStands(A,x,y,1); worldTidy(); saveSoon(); updateHud();
}
/* a building that stands goes somewhere else, as it is */
function planCarry(b,x,y){
  const left=[];
  for(const [i,j,id] of planCells(planPage(b.l)).cells){
    const k=key(b.x+i,b.y+j), o=objects.get(k);
    if(o&&o.type==="decor"&&!o.p&&o.deco===id){left.push([i,j,id]);objects.delete(k);}
  }
  b.x=x;b.y=y; planStay(left,x,y); worldTidy(); saveSoon();
  return true;
}
/* The player filled the grass by hand: which building would have to go for this
   drawing, the one that has stood the longest first, and what they put up themselves
   last */
let planWayAt="", planWayB=null;
function planWay(o){
  const B=planState().built, D=CC_PLANS.draw(o), s=planSizeOf(D.cells), sig=o.s+o.p+"|"+townStamp+"|"+planStamp+"|"+B.length;
  if(planWayAt===sig&&(!planWayB||B.includes(planWayB)))return planWayB;
  planWayAt=sig; let n=0;
  const own=planOrders(), L=own.concat(B.filter(b=>!own.includes(b))), big=L.filter(b=>planIn(s,planSizeOf(planCells(planPage(b.l)).cells)));
  return planWayB=big.concat(L.filter(b=>!big.includes(b))).find(b=>n++<PLAN_TRIES*2&&planFits(o,planTiles(b)))||L[0]||null;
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
