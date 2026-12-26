"use strict";
/* =====================================================================
   🧩 Build with code: the card, the strip over the program, the pickers
   ---------------------------------------------------------------------
   plans.js has the rules and plans-map.js the map. What is said here is said in
   two languages in this file ([English, Hebrew], twL), like the places of work
   (jobs-ui.js); the pieces have the names Build mode gave them (i18n.js).

   The way through it, and there is one:
   - It begins in 🔨 Build, or with "Build another" on the card of a building that
     stands. The player says where, and the world's editor opens on the site.
   - What the program lays is on the grass, see-through, while it is written. The
     strip over the program holds it small and says one thing: how many pieces it
     is, how many are in place while it is built, or what has no room.
   - ▶ builds it, and "Keep it" asks for a name and pays. One card says that it
     stands, and that it is one block from here on, in the picker of every site.
   ===================================================================== */
const PLAN_UI={
  close:["Close","לסגור"],
  goon:["Go on with the program","להמשיך בתוכנית"], write:["Write the program","לכתוב את התוכנית"], move:["Move it","להעביר מקום"],
  own:["Your own building","בנייה משלך"], ownLine:["What you write shows on the grass at once.","מה שכותבים מופיע מיד על הדשא."],
  ownN:["{0} pieces. Run it to build them.","{0} חלקים. מריצים כדי לבנות."], ownN1:["One piece. Run it to build it.","חלק אחד. מריצים כדי לבנות."], ownWait:["It is not built yet.","היא עוד לא נבנתה."],
  drop:["Let it go","לוותר עליה"], start:["Build with code","לבנות עם קוד"],
  where:["Where should it start?","איפה להתחיל?"], moving:["Where should it stand?","איפה להעמיד את זה?"],
  built:["Built by a program of {0} blocks.","נבנה בתוכנית של {0} בלוקים."], again:["Build another","לבנות עוד אחד כזה"],
  down:["Take it down","לפרק"], leave:["Leave it","להשאיר"],
  downLine:["Its materials go back to the bank. Its block stays yours.","החומרים חוזרים לבנק. הבלוק נשאר שלך."],
  back:["The materials are back in the bank.","החומרים חזרו לבנק."],
  /* the strip */
  count:["{0} of {1} in place","{0} מתוך {1} במקום"],
  keep:["Keep it","להשאיר"], costs:["It takes","זה לוקח"], andCoins:["and {0} coins","ועוד {0} מטבעות"],
  poor:["{0} coins are missing for its materials.","חסרים {0} מטבעות לחומרים."],
  look:["See it up close","לראות מקרוב"], name:["What is it called?","איך קוראים לזה?"], mine:["My building","הבניין שלי"],
  builder:["{0} is building now. Its own work waits for it.","עכשיו {0} בונה. העבודה הרגילה מחכה בינתיים."],
  /* what is wrong */
  empty:["There are no blocks yet. Tap ＋ to add one.","עוד אין בלוקים. לוחצים על ＋ כדי להוסיף."],
  endless:["This program never ends. A building needs an end.","התוכנית הזאת לא נגמרת אף פעם. לבנייה צריך סוף."],
  far:["The robot walks too far away.","הרובוט מתרחק יותר מדי."],
  none:["Nothing was built. A Build block is missing.","שום דבר לא נבנה. חסר בלוק של בנייה."],
  room:["There is no room for it here.","אין לזה מקום כאן."],
  lost:["{0} pieces have no room and stay out.","ל-{0} חלקים אין מקום, והם לא ייכנסו."], lost1:["One piece has no room and stays out.","לחלק אחד אין מקום, והוא לא ייכנס."],
  /* the card that says it stands */
  ownKick:["It stands","זה עומד"], ownWon:["You built: {0}","בנית: {0}"],
  block:["It is one block now, for your next building.","זה בלוק אחד עכשיו, לבנייה הבאה."], fine:["Great!","יופי!"],
  /* the picker */
  mineCat:["What you built","מה שבנית"], all:["All {0}","כל ה-{0}"], noRoom:["There are too many different buildings in this program.","יש בתוכנית הזאת יותר מדי בניינים שונים."],
  readMe:["What you built. It is one block here.","מה שבנית. כאן זה בלוק אחד."], change:["Change it","לשנות"],
  noUse:["These blocks have no use here.","לבלוקים האלה אין שימוש כאן."],
  noFn:["This robot has no room for another function.","אין לרובוט הזה מקום לעוד פונקציה."],
  fresh:["Tap ＋ and add the first block.","לוחצים על ＋ ומוסיפים את הבלוק הראשון."]
};
const planT=(k,...a)=>a.reduce((s,v,i)=>s.replace("{"+i+"}",v),twL(PLAN_UI[k]));
const PLAN_RES={wood:["wood","עץ"],stone:["stone","אבן"],iron:["iron","ברזל"],crystal:["crystal","קריסטל"],water:["water","מים"]};
/* materials as the game draws them: how many of each */
const planMat=b=>Object.keys(RES_EM).filter(k=>b[k]).map(k=>'<span class="pl-m"><span aria-hidden="true">'+RES_EM[k]+'</span> <span>'+hudNum(b[k])+
  '</span><span class="vh"> '+twL(PLAN_RES[k])+'</span></span>').join("");
/* the small picture of a building: of what the record on the robot leaves
   (planGift), or of one of the list */
function planIcon(f){
  const L=typeof f.id==="number"?f:planLib(+String(f.gift||"").slice(2).replace(/\D.*$/,""));
  return L?'<img class="pl-pic" src="'+planPicOf(L,72)+'" alt="">':'<span aria-hidden="true">🧱</span>';
}

/* ---------------- what is wrong, in one sentence ---------------- */
function planWhyText(G){
  if(!G)return "";
  if(G.lost)return G.lost===1?planT("lost1"):planT("lost",G.lost);
  return G.why?planT(G.why):"";
}
/* a run is over (planOver): the strip says it, and the robot itself where there
   is no strip, with the sheet away or on the Python tab */
function planTell(r){
  if(!$("editor").classList.contains("open")||$("pyTab").offsetParent){
    const t=planWhyText(planGot); if(t)r.say={txt:t,until:now+6000};
  }
  planMarked=0;
  fsSync();
}
/* the number on the strip while it is being built, in place */
function planCount(){
  const e=$("plHit"), t=String(planLaid.size); if(e&&e.textContent!==t)e.textContent=t;
}

/* ---------------- the strip over the program (firststeps.js fsSync) ----------------
   What the program lays, small, and one line. `sig` is all of it, so that it is
   drawn again only when it says something else. */
function planLine(){
  const r=siteBot, S=planSite();
  const o={k:"idle",t:"",S,near:planGives>0&&!r.running&&!planDance}, D=S?planNow(r):null;
  if(planDance||!D)o.k="ok";
  else if(r.running)o.k="run";
  else if(planGot&&planGot.hit)Object.assign(o,{k:"keep",B:planOwnBill(),t:planWhyText(planGot)});
  else if(planGot)Object.assign(o,{k:"bad",t:planWhyText(planGot)});
  else if(D.why)Object.assign(o,{k:"bad",t:planT(D.why)});
  else o.t=!D.cells.length?planT("ownLine"):D.cells.length>1?planT("ownN",D.cells.length):planT("ownN1");
  o.sig=["plan",r.of,o.near,o.k,o.t,!D?"":D.cells.length<200?D.cells.join(";"):D.cells.length,o.B?planMat(o.B.bill)+o.B.coins+o.B.ok:"",lang].join("|");
  return o;
}
/* its picture: what the program lays, or what was kept */
function planLinePic(r,S){
  const c=S?planNow(r).cells:planCells(planWon.L).cells;
  return planThumb(c.length&&c.length<900?c:[[0,0,"flower"]],96);
}
function planLineDraw(g,L){
  const r=siteBot, head=fsEl("div","fs-t pl-t"), im=fsEl("img","pl-th"), tx=fsEl("span","pl-tx");
  im.alt=""; if(L.S||planWon)im.src=planLinePic(r,L.S);
  /* where a high building steps back for the program (planRoomy), a tap on its
     picture brings it near for whoever counts its tiles, and another sends it back */
  if(L.near){
    const b=fsEl("button","pl-see"); b.type="button"; b.setAttribute("aria-label",planT("look")); b.appendChild(im);
    b.insertAdjacentHTML("beforeend",'<i aria-hidden="true">🔍</i>');
    b.addEventListener("click",()=>{ if(typeof sfx==="function")sfx("tap"); wedWatch(!$("editor").classList.contains("watch")); });
    head.appendChild(b);
  }else head.appendChild(im);
  tx.appendChild(fsEl("b",null,planWon?planLabel(planWon.L):planT("own")));
  const sub=fsEl("small","fs-sub"+(L.k==="bad"?" bad":""));
  if(L.k==="run"){
    const [a,b]=planT("count","\u0001",planNow(r).cells.length).split("\u0001");
    sub.append(a); const n=fsEl("span",null,"0"); n.id="plHit"; sub.appendChild(n); sub.append(b);
  }else sub.textContent=L.t;
  if(L.k!=="run")sub.setAttribute("role","status");
  if(sub.textContent)tx.appendChild(sub);
  head.appendChild(tx);
  if(L.k==="keep"){
    const b=fsEl("button","fs-b fs-run pl-keep",planT("keep")); b.type="button"; b.disabled=!L.B.ok;
    b.addEventListener("click",()=>{ if(typeof sfx==="function")sfx("tap"); wedPickOpen("planname",null,false); });
    const c=fsEl("small","fs-sub pl-cost");
    c.innerHTML=L.B.ok?'<span>'+planT("costs")+'</span> '+planMat(L.B.bill)+(L.B.coins?' <span>'+planT("andCoins",hudNum(L.B.coins))+'</span>':"")
      :'<span class="bad">'+planT("poor",hudNum(L.B.coins-coins))+'</span>';
    tx.appendChild(c); head.appendChild(b);
  }
  g.appendChild(head);
}
/* the block that laid what has no room, lit in the program and brought into sight
   once; of a piece inside a building or a function, the block that calls it */
let planMarked=0;
function planRowOf(uid){
  const row=u=>document.querySelector('#programEl .blk[data-uid="'+u+'"]'), e=uid==null?null:row(uid); if(e||uid==null)return e;
  const r=siteBot, inside=(l,seen)=>(l||[]).some(b=>b.uid===uid||inside(b.body,seen)||inside(b.els,seen)||
    (b.t==="call"&&!seen.has(b.fn||"A")&&(seen.add(b.fn||"A"),inside(routineOf(r,b.fn||"A").body,seen))));
  let at=null; planWalk(curList(),b=>{if(!at&&b.t==="call"&&inside([b],new Set()))at=b;});
  return at?row(at.uid):null;
}
function planLight(){
  const L=siteBot&&!siteBot.running&&!planDance&&planGot&&planGot.L, e=L?planRowOf(L.uid):null;
  document.querySelectorAll("#programEl .blk.pl-bad").forEach(x=>{if(x!==e)x.classList.remove("pl-bad");});
  if(!e)return;
  e.classList.add("pl-bad");
  if(planMarked!==planGot){planMarked=planGot;wedReveal(e);}
}
/* fsSync asks for all of it here when the program on the screen is a site's */
function planStripSync(g){
  const L=planLine();
  if(L.sig!==fsSig){fsSig=L.sig;g.hidden=false;g.innerHTML="";g.classList.remove("done");g.classList.add("plan","jb");g.setAttribute("translate","no");planLineDraw(g,L);planCount();}
  planLight();
  fsPoint(null);
}
function planStripOff(g){ if(g.classList.contains("plan")){g.classList.remove("plan","jb");g.removeAttribute("translate");} }

/* ---------------- what the picker asks there ---------------- */
Object.assign(WED_TITLE,{piece:"Which piece?",planname:"What is it called?"});
Object.assign(WED_IC,{piece:"🔨",planname:"✏️"});
Object.assign(WED_FILL,{
  /* the pieces, on the shelves of Build mode */
  piece(b){
    const grid=$("wedGrid");
    for(const c of DECOR_CATS){
      const ids=PLAN_PIECES.filter(id=>DECOR_BY[id].cat===c.id); if(!ids.length)continue;
      const h=document.createElement("div"); h.className="wh pl-nm"; h.textContent=c.name; grid.appendChild(h);
      wedTiles(ids.map(id=>({v:id,em:decorIconHTML(DECOR_BY[id]).replace(/alt="[^"]*"/,'alt=""'),t:DECOR_BY[id].name,cls:"pl-nm",on:b.opt===id})),v=>wedDo(b2=>{b2.opt=v;}));
    }
  },
  planname(){
    const f=fsEl("form","wfield"), P=planState();
    f.innerHTML='<input type="text" autocomplete="off" spellcheck="false" enterkeyhint="done"><button type="submit" class="wuse"></button>';
    const inp=f.firstChild; inp.maxLength=PLAN_NAME; inp.dir="auto"; inp.placeholder=planT("mine"); inp.setAttribute("aria-label",planT("name")); inp.value=(P.own&&P.own.nm)||"";
    f.setAttribute("translate","no"); f.classList.add("jb"); f.lastChild.textContent=planT("keep");
    f.addEventListener("submit",e=>{ e.preventDefault(); const nm=planTag({nm:inp.value}).nm; wedPickClose(); if(!planOwnKeep(nm)&&typeof sfx==="function")sfx("no"); fsSync(); });
    $("wedGrid").appendChild(f);
  }
});

/* ---------------- the blocks there are at a site ----------------
   What builds, what goes round, what counts, and what was built. Nothing that
   gathers: there is nothing here to gather. */
let planAll=false;
const PLAN_CATS=[["basic",["build","move","turnL","turnR"]],["loops",["repeat","countLoop","whileLoop","brk"]],["logic",["if"]],
  ["memory",["setVar","changeVar","calc"]],["funcs",["call","ret"]],["lists",null]];
function planTypes(){
  const out=[];
  for(const [cat,types] of PLAN_CATS){
    if(cat==="logic"&&!boxesOpen())continue;                       // there is nothing here to ask about but a box
    for(const t of types||LIST_BLOCKS)if(DEFS[t]&&(cat==="basic"||t==="repeat"||(typeOpen(t)&&(cat!=="loops"||boxesOpen()))))out.push(t);
  }
  return out;
}
/* could a block like this ever be of use here? (one that is only locked could) */
const planKnows=t=>PLAN_CATS.some(([,l])=>(l||LIST_BLOCKS).includes(t));
/* what the player built, the newest first, and as many as the picker and the chips
   over the Python keys show of it */
const planShelfList=()=>planState().lib.slice().reverse(), planShown=()=>planShelfList().slice(0,6);
function planPalette(pal){
  const T=planTypes(), P=planState(), name={}; for(const c of CATS)name[c.id]=c.name;
  const cat=(h,inner,cls)=>{const d=document.createElement("div");d.className="pcat"+(cls||"");d.innerHTML=h+'<div class="row">'+inner+'</div>';pal.appendChild(d);return d;};
  const block=t=>'<button class="pblk c-'+DEFS[t].cat+'" data-t="'+t+'">'+DEFS[t].ic+' '+DEFS[t].lbl+'</button>';
  for(const [id,types] of PLAN_CATS){
    const l=T.filter(t=>(types||LIST_BLOCKS).includes(t)); if(!l.length)continue;
    cat('<h4>'+(name[id]||"")+'</h4>',l.map(block).join(""));
    /* what the player built comes first in a program that is only made of that */
    if(id!=="basic"||!P.lib.length)continue;
    const L=planShelfList(), show=planAll?L:planShown();
    cat('<h4 class="jb" translate="no">'+planT("mineCat")+'</h4>',show.map(q=>'<button class="pblk c-funcs gf pl-b jb" translate="no" data-b="'+q.id+'">'+
      planIcon(q)+' <span class="gf-n">'+esc(planLabel(q))+'</span></button>').join("")+
      (show.length<L.length?'<button class="pblk pmore jb" translate="no" type="button" id="planAll">'+planT("all",L.length)+'</button>':""));
  }
  pal.querySelectorAll("[data-t]").forEach(b=>b.addEventListener("click",()=>addBlock(b.dataset.t)));
  pal.querySelectorAll("[data-b]").forEach(b=>b.addEventListener("click",()=>{ if(!planUse(planLib(+b.dataset.b)))toast(planT("noRoom")); }));
  const all=pal.querySelector("#planAll"); if(all)all.addEventListener("click",()=>{planAll=true;renderPalette();});
  pal.dataset.site=planPalSig();
}
/* what the palette was made for: it is made again when that is not so any more */
const planPalSig=()=>edSite()?["site",planState().lib.length,lang].join("|"):"";
/* a piece on a block: its picture and its name */
const planPieceHTML=id=>'<img class="pl-ch" src="'+CC_DECOR.icon(id)+'" alt=""><span class="pl-nm">'+DECOR_BY[id].name+'</span>';
function planChipHTML(b){
  return '<button class="pbtn pl-p" data-p="piece">'+planPieceHTML(isPiece(b.opt)?b.opt:"flower")+'</button>';
}
/* the tabs over a site's program: its main, the player's own functions once they
   have them, and a look into each building that is a block of it. `tab` draws one
   that is written in (renderRoutineTabs, editor.js) */
function planTabs(el,r,tab){
  const fn=lockOpen("funcs")||ROUTINE_IDS.some(id=>countBlocks(routineOf(r,id).body)>0);
  const ids=fn?fnShown(r):[], next=fn&&ROUTINE_IDS.find(id=>!ids.includes(id)), used=new Set([edTarget]);
  for(const l of [r.program,...ROUTINE_IDS.map(id=>routineOf(r,id).body)])planWalk(l,b=>{if(b.t==="call")used.add(b.fn||"A");});
  const built=giftIds(r).filter(id=>used.has(id));
  el.innerHTML=tab("main","🧩 Main",r.program)+ids.map(id=>tab(id,"🔧 "+esc(fnLabel(r,id)),routineOf(r,id).body)).join("")+
    built.map(id=>{const f=routineOf(r,id);return '<button class="rtab gf pl-tab jb'+(edTarget===id?" on":"")+'" translate="no" data-rt="'+id+'">'+
      giftName(giftOf(f))+' <span class="rn">'+countBlocks(f.body)+'</span></button>';}).join("")+
    (ids.includes(edTarget)?'<button class="rtab rp" data-func="1" aria-label="Its name and what it takes in">✏️</button>':"")+
    (next?'<button class="rtab rnew" data-new="'+next+'" aria-label="New function">＋</button>':"")+
    (fn?'<button class="rtab rlib" data-lib="1" title="My saved functions">📚</button>':"");
}
/* blocks to read: the editor's own rows, with nothing on them to press and no
   place between them for another */
function planReadList(blocks){
  const l=fsEl("div","gf-read pl-read"); renderList(blocks,l);
  l.querySelectorAll(".wgap,.wadd").forEach(e=>e.remove());
  l.querySelectorAll("button").forEach(b=>{b.disabled=true;});
  return l;
}
/* a look into a building that is one block (gifts.js giftRead) */
function planRead(id,f,root){
  const d=fsEl("div","gf-note jb pl-note"); d.setAttribute("translate","no");
  d.innerHTML='<span class="gf-l">'+planT("readMe")+'</span>';
  const b=fsEl("button","vc-btn",planT("change")); b.type="button";
  b.addEventListener("click",()=>{
    const to=planOpenUp(R(),id); if(!to){toast(planT("noFn"));if(typeof sfx==="function")sfx("no");return;}
    edTarget=to; if(typeof sfx==="function")sfx("snap"); programChanged();
  });
  d.appendChild(b);
  root.appendChild(d); root.appendChild(planReadList(f.body));
}

/* ---------------- the card ----------------
   "plan:own", the idea that waits on the grass, or "plan:3": the fourth of what
   stands (village.js) */
let planSure=false;                             // "Take it down" was pressed once
const planCardOn=()=>villageCardIsOpen()&&!!vcPlan(vcI);
const planCardOk=k=>k==="own"?!!planState().own:!!planState().built[+k];
function planCardHTML(k){
  const P=planState();
  const head=(pic,t,s)=>'<div class="vc-head jb" translate="no"><img class="pl-ic" src="'+pic+'" alt=""><div class="vil-hd"><b id="vcName">'+t+'</b><small>'+s+'</small></div>'+
    '<button type="button" class="vc-x" data-act="x" aria-label="'+planT("close")+'">✕</button></div>';
  const btns=l=>'<div class="vil-btns jb" translate="no">'+l.map(([a,t,cls],i)=>'<button type="button" class="vc-btn'+(cls?" "+cls:i?"":" main")+'" data-act="'+a+'">'+t+'</button>').join("")+'</div>';
  if(k==="own"){
    const S=P.own, D=S.prog?planOwnDry(S):null;
    return head(planThumb(D&&D.cells.length&&D.cells.length<900?D.cells:[[0,0,"wall"],[1,0,"flower"]],132),planT("own"),planT(D?"ownWait":"ownLine"))+
      btns([["code",planT(D?"goon":"write")],["move",planT("move")],["drop",planT("drop")]]);
  }
  const B=P.built[+k], L=planLib(B.l);
  return head(planPicOf(L,132),esc(planLabel(L)),planSure?planT("downLine"):planT("built",planCountOf(L)))+
    btns(planSure?[["down",planT("down"),"no"],["leave",planT("leave")]]:[["again",planT("again")],["move",planT("move")],["sure",planT("down")]]);
}
/* how many blocks its program had */
function planCountOf(L){
  const p=L.prog, own=Array.isArray(p)?p:p.main; let n=countBlocks(own);
  if(!Array.isArray(p))for(const id in p.routines)if(!p.routines[id].gift)n+=countBlocks(p.routines[id].body);
  return n;
}
function planCardShape(k){
  const P=planState(), B=P.built[+k];
  return ["plan",k,k==="own"?(P.own.prog?1:0):B.l+(planSure?"?":""),lang].join("|");
}
function planCardAct(k,a){
  const P=planState();
  if(a==="sure"||a==="leave"){planSure=a==="sure";vcRender(true);return;}
  villageCardClose();
  if(a==="code")planCode();
  else if(a==="move")planPlace(k==="own"?k:+k);
  else if(a==="drop")planOwnStop();
  else if(a==="down"){ planDown(P.built[+k]); if(typeof sfx==="function")sfx("gone"); toast(planT("back")); }
  else if(a==="again"){ const B=P.built[+k], L=planLib(B.l), b=planBox(planCells(L).cells); planOwnNew(L,{x:B.x+b[2]-b[0]+3,y:B.y}); }
}

/* ---------------- to the site ----------------
   The robot in view goes there, and the world's editor opens on its program. */
function planCode(){
  if(!planSite())return false;
  if(document.querySelector(".sheet.open:not(#editor),#shopWrap.open"))navHome();
  if(!planEnter())return false;
  selBlock=null;elseSel=null;selHole=null;follow=true;planAll=false;
  $("editor").classList.add("open");
  setTab("blocks");
  renderPalette();renderProgram();renderPy();updateUndoBtns();
  fsSync();planRoomy();fsSync();                 // measured with the strip up, which says what came of it
  if(planState().hi<2){planState().hi=2;toast("🔨 "+planT("builder",R().name));}
  saveSoon();
  return true;
}
/* where it starts, and then its program. With a building in it, when it began at
   one that stands */
function planOwnNew(L,near){
  const P=planState();
  if(P.own&&P.own.prog){villageCardOpen("plan:own");return;}
  let prog=null;
  if(L){
    const r={routines:{},program:[]}, s=planSlot(r,L);
    if(s)prog=planProg({main:[{t:"call",fn:s,args:[],outs:[]}],routines:r.routines});
  }
  const p=planOwnSpot(near);
  planOwn(p.x,p.y,prog);
  planPlace("own",planCode,planOwnStop);
}
/* the way to it from 🔨 Build: the same pieces, laid by a program */
const planBarHTML=()=>planOpen()?'<button type="button" class="bb-code jb" id="bbCode" translate="no"><span aria-hidden="true">🧩</span> <span>'+planT("start")+'</span><i class="bb-go" aria-hidden="true">›</i></button>':"";
function planBarGo(){ if(typeof sfx==="function")sfx("tap"); toggleBuild(false); planOwnNew(); }
/* where an idea starts until the player says where: beside the building it came
   from, or on the open grass nearest to the front of the house, with room for a
   small one and a tile of air round it. The streets are left alone, and until the
   village is whole so is the middle of the green, which is for its buildings. */
const PLAN_CORE={side:6,up:6,down:8};
function planOwnSpot(at){
  if(!at){
    const hx=homePos.x, hy=homePos.y+5, road=new Set(), core=villageState().n<VILLAGE.length; let best=null;
    for(const l of townPaths())for(const [x,y] of l)road.add(key(x,y));
    for(let y=3;y<H-6;y++)for(let x=3;x<W-7;x++){
      let c=Math.hypot(x+2-hx,y+1.5-hy); if(best&&c>=best.c)continue;
      const lift=liftOf(x,y);
      for(let j=-1;j<=4&&c<1e9;j++)for(let i=-1;i<=5;i++){
        const a=x+i, b=y+j, k=key(a,b), o=objects.get(k), sand=terrain[k]===T_SAND;
        if((terrain[k]!==T_GRASS&&!sand)||road.has(k)||(o&&!PLAN_SOFT[o.type])||liftOf(a,b)!==lift||
          (core&&Math.abs(a-hx)<=PLAN_CORE.side&&b>=homePos.y-PLAN_CORE.up&&b<=homePos.y+PLAN_CORE.down)){c=1e9;break;}
        c+=(o&&o.type==="tree"?.5:0)+(sand?1:0)+(inWood(a,b)?.75:0);
      }
      if(c<(best?best.c:1e9))best={x,y,c};
    }
    if(best)return {x:best.x,y:best.y};
    at={x:hx,y:hy+3};
  }
  const x0=clamp(at.x,2,W-3), y0=clamp(at.y,2,H-3);
  for(let d=0;d<30;d++)for(let j=-d;j<=d;j++)for(let i=-d;i<=d;i++)
    if(Math.max(Math.abs(i),Math.abs(j))===d&&!planOwnWhy(x0+i,y0+j))return {x:x0+i,y:y0+j};
  return {x:homePos.x,y:homePos.y+4};
}

/* ---------------- it stands ----------------
   The sheet goes down, what was built is in full view for a moment, and one card
   says that it is a block now. */
function planDone(){
  const w=planWon; if(!w)return;
  if(edSite()||!siteBot)$("editor").classList.remove("open");
  setTimeout(()=>whenCalm("plan:won",()=>{ if(planWon!==w)return; planWon=null; planCele(w); },Infinity,true),planCalm()?150:800);
}
function planCele(w){
  if(!window.CC_EXTRAS){planLeave();return;}
  if(typeof sfx==="function")sfx("level");
  const nm=esc(planLabel(w.L)), jb=t=>'<span class="jb" translate="no">'+t+'</span>';
  CC_EXTRAS.celebrate("🏗️",jb(planT("ownKick")),jb(planT("ownWon",nm)),
    '<span class="pl-wc jb" translate="no"><img class="pl-win" src="'+planPicWide(planCells(w.L).cells,520,260)+'" alt="">'+
    '<span class="pl-bl"><span class="pblk c-funcs gf">'+planIcon(w.L)+' <span class="gf-n">'+nm+'</span></span></span><span>'+planT("block")+'</span></span>',
    jb(planT("fine")),{onClose:()=>{planLeave();updateHud();}});
}
/* what the Charging Station opens, on its cards (power.js) */
function planOpensHTML(vill){
  return vill!==PLAN_VILL?"":'<div class="pw-gl"><span class="pw-gk">Opens</span><span class="pw-gv jb" translate="no"><span aria-hidden="true">🧩</span> <span>'+planT("start")+'</span></span></div>';
}
/* once a second: the card that was waiting for its moment, and a robot whose card
   is gone, however it went */
const _planUpdateHud=window.updateHud;
window.updateHud=function(){
  const r=_planUpdateHud.apply(this,arguments);
  try{
    if(started&&!mgState&&!nightBusy){
      if(planWon&&!siteBot)planDone();
      if(siteBot&&planDance<0&&!planWon&&!$("ccCele"))planLeave();
    }
  }catch(e){ CC_ERR.note(e); }
  return r;
};
