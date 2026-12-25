"use strict";
/* =====================================================================
   🧩 Build with code: the card, the strip over the program, the pickers
   ---------------------------------------------------------------------
   plans.js has the rules and plans-map.js the map. What is said here is said in
   two languages in this file ([English, Hebrew], twL), like the places of work
   (jobs-ui.js); the pieces have the names Build mode gave them (i18n.js).

   The way through it, and there is one:
   - The bar in the world names who ordered what. A tap on it, on the drawing or
     on whoever ordered it opens a card: what it takes, in how few blocks they
     did it, what it pays.
   - "Write the program" opens the world's editor on the site, with the drawing
     in the strip of world over it. The strip over the program holds the drawing
     small, and says one thing at a time: which blocks are still missing (the
     first drawings only), how many pieces are in place while it is built, what
     went wrong first when it is not right.
   - It is right: the robot is glad, and one card says so and offers the next
     drawing. It is a block from here on, in the picker of every site. Ten stand at a
     time, and once one more is up the card shows which went into the album for it
     (planTurn, plans.js).
   - 💡 has three hints, each asked for: the way that was walked, on the grass;
     the part of it that comes again; the program itself, to read.
   - An idea of the player's own begins in 🔨 Build, or with "Build another" on
     the card of a building. What the program lays is on the grass while it is
     written, and stays when the player says so.
   ===================================================================== */
const PLAN_UI={
  close:["Close","לסגור"],
  order:["{0} ordered {1}","{0} הזמינה {1}","{0} הזמין {1}"],
  wait:["The drawing waits on the grass. How will you build it?","הציור מחכה על הדשא. איך תבנו אותו?"],
  goon:["Your program is waiting for you.","התוכנית שלך מחכה."],
  full:["There is no room on the grass for this one.","אין לציור הזה מקום על הדשא."],
  pieces:["pieces","חלקים"], par:["blocks in {0}'s program","בלוקים בתוכנית של {0}"], coins:["coins","מטבעות"],
  bank:["The bank has it all.","הכול נמצא בבנק."],
  buy:["{0} of the coins go on what the bank is missing.","{0} מהמטבעות הולכים על מה שחסר בבנק."],
  write:["Write the program","לכתוב את התוכנית"], more:["Go on with the program","להמשיך בתוכנית"],
  other:["Another drawing","ציור אחר"], move:["Move it","להעביר מקום"],
  own:["Your own building","בנייה משלך"], ownLine:["What you write shows on the grass at once.","מה שכותבים מופיע מיד על הדשא."],
  ownN:["{0} pieces. Run it to build them.","{0} חלקים. מריצים כדי לבנות."], ownN1:["One piece. Run it to build it.","חלק אחד. מריצים כדי לבנות."], ownWait:["It is not built yet.","היא עוד לא נבנתה."],
  drop:["Let it go","לוותר עליה"], start:["Build with code","לבנות עם קוד"],
  where:["Where should it start?","איפה להתחיל?"], moving:["Where should it stand?","איפה להעמיד את זה?"],
  built:["Built by a program of {0} blocks.","נבנה בתוכנית של {0} בלוקים."], again:["Build another","לבנות עוד אחד כזה"],
  down:["To the album","לאלבום"], gone:["{0} is in your album now.","{0} עכשיו באלבום."],
  /* the strip */
  count:["{0} of {1} in place","{0} מתוך {1} במקום"], idle:["{0} pieces. {1} did it in {2} blocks.","{0} חלקים. אצל {1} זה {2} בלוקים."],
  right:["All {0} pieces are in place!","כל {0} החלקים במקום!"], run:["Everything is in. Run it and watch.","הכול בפנים. להריץ ולהסתכל."],
  keep:["Keep it","להשאיר"], costs:["It takes","זה לוקח"], andCoins:["and {0} coins","ועוד {0} מטבעות"],
  poor:["{0} coins are missing for its materials.","חסרים {0} מטבעות לחומרים."],
  hint:["Hint","רמז"], look:["See the drawing up close","לראות את הציור מקרוב"], name:["What is it called?","איך קוראים לזה?"], mine:["My building","הבניין שלי"],
  builder:["{0} is building now. Its own work waits for it.","עכשיו {0} בונה. העבודה הרגילה מחכה בינתיים."],
  /* what went wrong first */
  empty:["There are no blocks yet. Tap ＋ to add one.","עוד אין בלוקים. לוחצים על ＋ כדי להוסיף."],
  endless:["This program never ends. A building needs an end.","התוכנית הזאת לא נגמרת אף פעם. לבנייה צריך סוף."],
  far:["The robot walks too far away.","הרובוט מתרחק יותר מדי."],
  none:["Nothing was built. A Build block is missing.","שום דבר לא נבנה. חסר בלוק של בנייה."],
  out:["Nothing should stand here. It is outside the drawing.","כאן לא צריך להיות כלום. זה מחוץ לציור."],
  room:["There is no room for it here.","אין לזה מקום כאן."],
  wrong:["Here it should be: {0}. It is: {1}.","כאן צריך: {0}. עכשיו יש: {1}."],
  short:["{0} pieces are still missing.","עוד חסרים {0} חלקים."], short1:["One piece is still missing.","עוד חסר חלק אחד."],
  lost:["{0} pieces have no room and stay out.","ל-{0} חלקים אין מקום, והם לא ייכנסו."], lost1:["One piece has no room and stays out.","לחלק אחד אין מקום, והוא לא ייכנס."],
  /* the hints */
  walk:["This is the way the robot of {0} went.","זאת הדרך שהרובוט של {0} הלך."],
  part:["These {0} pieces come {1} times. One loop can do that.","{0} החלקים האלה חוזרים {1} פעמים. לולאה אחת יכולה לעשות את זה."],
  part1:["This piece comes {0} times. One loop can do that.","החלק הזה חוזר {0} פעמים. לולאה אחת יכולה לעשות את זה."],
  read:["And this is the whole program, to read.","וזאת כל התוכנית, לקריאה."],
  next:["One more hint","עוד רמז"], last:["Show me the program","להראות לי את התוכנית"],
  /* the cards */
  wonKick:["{0} says thank you","{0} אומרת תודה","{0} אומר תודה"], won:["{0} has {1}!","{0} קיבלה {1}!","{0} קיבל {1}!"],
  ownKick:["It stands","זה עומד"], ownWon:["You built: {0}","בנית: {0}"],
  short3:["As short as {0}'s program: {1} coins more!","קצר כמו התוכנית של {0}: עוד {1} מטבעות!"],
  block:["It is one block now, for your next building.","זה בלוק אחד עכשיו, לבנייה הבאה."],
  went:["{0} made room. It is in your album now.","{0} פינתה מקום. היא באלבום עכשיו.","{0} פינה מקום. הוא באלבום עכשיו."],
  wentN:["{0} older ones made room. They are in your album now.","{0} ותיקים פינו מקום. הם באלבום עכשיו."],
  ten:["Ten stand in the town now. When the next one is up, the oldest moves into your album.","עשרה עומדים עכשיו בעיר. כשהבא יעמוד, הוותיק ביותר יעבור לאלבום שלך."],
  go:["Next drawing","לציור הבא"], home:["Back to the world","חזרה לעולם"], fine:["Great!","יופי!"],
  newKick:["NEW IN YOUR TOWN","חדש בעיר שלך"], newTitle:["Build with code","לבנות עם קוד"],
  newLine:["People draw what they would like. You write the program and one robot builds it. Each building turns into a block, and has its picture in your album.",
    "תושבים מציירים מה שהם רוצים. כותבים תוכנית, ורובוט אחד בונה. כל בניין הופך לבלוק, ומקבל תמונה באלבום."], show:["Show me","להראות לי"],
  /* the picker */
  mineCat:["What you built","מה שבנית"], all:["All {0}","כל ה-{0}"], noRoom:["There are too many different buildings in this program.","יש בתוכנית הזאת יותר מדי בניינים שונים."],
  readMe:["What you built. It is one block here.","מה שבנית. כאן זה בלוק אחד."], change:["Change it","לשנות"],
  noUse:["These blocks have no use here.","לבלוקים האלה אין שימוש כאן."],
  noFn:["This robot has no room for another function.","אין לרובוט הזה מקום לעוד פונקציה."],
  fresh:["Tap ＋ and add the first block.","לוחצים על ＋ ומוסיפים את הבלוק הראשון."]
};
const planT=(k,...a)=>a.reduce((s,v,i)=>s.replace("{"+i+"}",v),twL(PLAN_UI[k]));
/* the same with a he or a she in it: whose turn it is says which */
const planTw=(k,w,...a)=>{const T=PLAN_UI[k];return [planWho(w),...a].reduce((s,v,i)=>s.replace("{"+i+"}",v),twL([T[0],PLAN_FOLK[w][2]?T[1]:T[2]]));};
const planTitle=o=>planTw("order",o.w,planA(o.k));
/* a building in a sentence: whose it is, or the name the player gave it */
const planThe=f=>f.k?planHis(f):planLabel(f);
/* what a piece is called, as Build mode says it */
const planPiece=id=>{const n=DECOR_BY[id]?DECOR_BY[id].name:"";return lang==="he"?heIn("#buildBar",n):n;};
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

/* ---------------- what went wrong, in one sentence ---------------- */
function planWhyText(G){
  if(!G)return "";
  if(G.cut)return G.of?planT("count",G.hit,G.of):"";
  if(G.lost)return G.lost===1?planT("lost1"):planT("lost",G.lost);
  if(G.why==="wrong")return planT("wrong",planPiece(G.want),planPiece(G.L.id));
  if(G.why==="short")return G.of-G.hit===1?planT("short1"):planT("short",G.of-G.hit);
  return G.why?planT(G.why):"";
}
/* a run is over (planOver): the strip says it, and the robot itself where there
   is no strip, with the sheet away or on the Python tab */
function planTell(r){
  if((!$("editor").classList.contains("open")||$("pyTab").offsetParent)&&planGot&&!planGot.ok){
    const t=planWhyText(planGot); if(t)r.say={txt:t,until:now+6000};
  }
  planMarked=0;
  fsSync();
}
function planSaid(){ planHintOn=0; fsSync(); }                    // ▶ was pressed
/* the number on the strip while it is being built, in place */
function planCount(){
  const e=$("plHit"); if(!e||!siteBot)return;
  const S=planSite(siteBot.site); if(!S)return;
  const n=siteBot.site==="own"?planLaid.size:planLook(S).hit, t=String(n);
  if(e.textContent!==t)e.textContent=t;
}

/* ---------------- the strip over the program (firststeps.js fsSync) ----------------
   The drawing small, whose it is, and one line. With the first drawings the
   blocks that are still missing stand under it, in the order they run. */
const PLAN_TEACH=3;
/* which blocks the drawing's own program is made of, and which are in already.
   Any turn is a turn, and any loop a loop. */
function planNeeds(S,r){
  const has=f=>fsAny(r.program,f)||ROUTINE_IDS.some(id=>fsAny(routineOf(r,id).body,f)), out=[], seen=new Set();
  const p=CC_PLANS.prog(S), fn=p.routines||{};
  const turn=b=>b.t==="turnL"||b.t==="turnR";
  planWalk(p.main||p,b=>{
    const part=b.t==="call"&&fn[b.fn], at=b.t==="build"?"b:"+b.opt:turn(b)?"turn":WED_LOOPS[b.t]?"loop":part?"p:"+part.name:b.t;
    if(seen.has(at)||["setVar","changeVar","calc"].includes(b.t))return; seen.add(at);
    out.push(b.t==="build"?{t:"build",opt:b.opt,ok:has(x=>x.t==="build"&&x.opt===b.opt)}:
      turn(b)?{t:b.t,ok:has(turn)}:WED_LOOPS[b.t]?{t:b.t,ok:has(fsLoop)}:
      part?{t:"call",part:planPart(part.name),ok:has(x=>x.t==="call"&&planIs(r,x,part.name))}:{t:b.t,ok:has(x=>x.t===b.t)});
  });
  return out;
}
/* the newest building of the list that is the known drawing `n` ("house") */
const planPart=n=>{const L=planState().lib;for(let i=L.length-1;i>=0;i--)if(L[i].k===CC_PLANS.LIST[CC_PLANS.KNOWN[n]].k&&planSame(L[i],n))return L[i];return null;};
const planSame=(L,n)=>{const a=c=>c.map(q=>q.join()).sort().join("|");return a(planCells(L).cells)===a(CC_PLANS.draw(CC_PLANS.LIST[CC_PLANS.KNOWN[n]]).cells);};
const planIs=(r,b,n)=>{const f=routineOf(r,b.fn||"A"), L=f.gift&&planLib(+f.gift.slice(2).replace(/\D.*$/,""));return !!L&&planSame(L,n);};
/* what the strip has to say now. `sig` is all of it, so that it is drawn again
   only when it says something else */
function planLine(){
  const r=siteBot, S=planSite(r.site), P=planState();
  const o={k:"idle",t:"",need:[],S,tip:r.site==="order"&&!r.running&&!planDance,near:planGives>0&&!r.running&&!planDance};
  if(planDance)Object.assign(o,{k:"ok",t:planGot&&planGot.ok?planT("right",planGot.of):""});
  else if(r.running)o.k="run";
  else if(planGot&&(planGot.why||planGot.cut||(planGot.lost&&!planGot.hit)))Object.assign(o,{k:planGot.cut?"idle":"bad",t:planWhyText(planGot)});
  else if(r.site==="own"){
    if(planGot&&planGot.own)Object.assign(o,{k:"keep",B:planOwnBill(),t:planWhyText(planGot)});
    else{const D=planNow(r);o.t=D.why?planT(D.why):D.cells.length?planT(D.cells.length>1?"ownN":"ownN1",D.cells.length):planT("ownLine");if(D.why)o.k="bad";}
  }else{
    const need=P.n<PLAN_TEACH&&edTarget==="main"?planNeeds(S,r).filter(x=>!x.ok&&(x.t!=="call"||x.part)):[];
    if(need.length)Object.assign(o,{k:"need",need});
    else{const D=CC_PLANS.draw(S);o.t=P.n<1&&r.program.length?planT("run"):planT("idle",D.cells.length,planWho(S.w),D.size);}
  }
  o.sig=["plan",r.of,r.site,o.near,S?S.x+","+S.y+(S.s||""):"",o.k,o.t,o.need.map(x=>x.t+(x.opt||"")).join(),o.B?planMat(o.B.bill)+o.B.coins+o.B.ok:"",lang].join("|");
  return o;
}
/* its picture: the drawing's, or what the program of an idea lays */
function planLinePic(r,S){
  if(r.site==="order"&&S)return planPicOrder(S,96);
  const c=S?planNow(r).cells:planCells(planWon.L).cells;
  return planThumb(c.length&&c.length<900?c:[[0,0,"flower"]],96);
}
function planLineDraw(g,L){
  const r=siteBot, S=L.S||(planWon&&planWon.k?{w:planWon.w,k:planWon.k}:null);
  const head=fsEl("div","fs-t pl-t"), im=fsEl("img","pl-th"), tx=fsEl("span","pl-tx");
  im.alt=""; im.src=L.S||planWon?planLinePic(r,L.S):"";
  /* where a high drawing steps back for the program (planRoomy), a tap on its
     picture brings it near for whoever counts its tiles, and another sends it back */
  if(L.near){
    const b=fsEl("button","pl-see"); b.type="button"; b.setAttribute("aria-label",planT("look")); b.appendChild(im);
    b.insertAdjacentHTML("beforeend",'<i aria-hidden="true">🔍</i>');
    b.addEventListener("click",()=>{ if(typeof sfx==="function")sfx("tap"); wedWatch(!$("editor").classList.contains("watch")); });
    head.appendChild(b);
  }else head.appendChild(im);
  tx.appendChild(fsEl("b",null,S&&S.k?planTitle(S):r.site==="own"&&planWon?planLabel(planWon.L):planT("own")));
  const sub=fsEl("small","fs-sub"+(L.k==="bad"?" bad":L.k==="ok"?" good":""));
  if(L.k==="run"){
    const [a,b]=planT("count","\u0001",r.site==="own"?planNow(r).cells.length:CC_PLANS.draw(L.S).cells.length).split("\u0001");
    sub.append(a); const n=fsEl("span",null,"0"); n.id="plHit"; sub.appendChild(n); sub.append(b);
  }else sub.textContent=L.k==="keep"&&!L.t?"":L.t;
  if(L.k!=="run")sub.setAttribute("role","status");
  if(sub.textContent)tx.appendChild(sub);
  head.appendChild(tx);
  if(L.tip){
    const b=fsEl("button","pl-tip"); b.type="button"; b.setAttribute("aria-label",planT("hint")); b.innerHTML='<span aria-hidden="true">💡</span>';
    b.addEventListener("click",planHint); head.appendChild(b);
  }
  if(L.k==="keep"){
    const b=fsEl("button","fs-b fs-run pl-keep",planT("keep")); b.type="button"; b.disabled=!L.B.ok;
    b.addEventListener("click",()=>{ if(typeof sfx==="function")sfx("tap"); wedPickOpen("planname",null,false); });
    const c=fsEl("small","fs-sub pl-cost");
    c.innerHTML=L.B.ok?'<span>'+planT("costs")+'</span> '+planMat(L.B.bill)+(L.B.coins?' <span>'+planT("andCoins",hudNum(L.B.coins))+'</span>':"")
      :'<span class="bad">'+planT("poor",hudNum(L.B.coins-coins))+'</span>';
    tx.appendChild(c); head.appendChild(b);
  }
  g.appendChild(head);
  if(!L.need.length)return;
  const row=fsEl("div","fs-r");
  L.need.slice(0,innerWidth<520?3:5).forEach((it,i)=>{
    if(i)row.appendChild(fsEl("i","fs-a"));
    row.appendChild(planChip(it));
  });
  g.appendChild(row);
}
/* one block that is missing. A tap opens the picker where it goes: inside the
   last loop there is, or at the end */
function planChip(it){
  const b=fsChip(it.part?{t:"call"}:{t:it.t},()=>{
    const l=[]; planWalk(curList(),x=>{if(fsLoop(x))l.push(x);});
    const in_=l[l.length-1], at=in_&&!WED_LOOPS[it.t]?{o:in_.uid,w:"body",i:in_.body.length}:{o:null,w:null,i:curList().length};
    wedPickAt(at.o,at.w,at.i,document.querySelector('#programEl [data-at="'+wedAt(at.o,at.w,at.i)+'"]'));
  });
  const wl=b.querySelector(".wl");
  if(it.part){b.querySelector(".ic").innerHTML=planIcon(it.part);wl.textContent=planLabel(it.part);}
  else{
    wl.textContent=lang==="he"?heIn("",DEFS[it.t].lbl):DEFS[it.t].lbl;
    if(it.opt)wl.insertAdjacentHTML("afterend",'<img class="pl-ch" src="'+CC_DECOR.icon(it.opt)+'" alt="'+planPiece(it.opt)+'">');
  }
  return b;
}
/* the block that did what is wrong, lit in the program and brought into sight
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
  const L=siteBot&&!siteBot.running&&!planDance&&planGot&&!planGot.cut&&planGot.L, e=L?planRowOf(L.uid):null;
  document.querySelectorAll("#programEl .blk.pl-bad").forEach(x=>{if(x!==e)x.classList.remove("pl-bad");});
  if(!e)return;
  e.classList.add("pl-bad");
  if(planMarked!==planGot){planMarked=planGot;wedReveal(e);}
}
/* fsSync asks for all of it here: true when the program on the screen is a site's */
function planStripSync(g){
  const L=planLine();
  if(L.sig!==fsSig){fsSig=L.sig;g.hidden=false;g.innerHTML="";g.classList.remove("done");g.classList.add("plan","jb");g.setAttribute("translate","no");planLineDraw(g,L);planCount();}
  planLight();
  /* the very first one, once its blocks are in: ▶ */
  fsPoint(L.k==="idle"&&planState().n<1&&siteBot.site==="order"&&siteBot.program.length&&!planGot&&edTarget==="main"&&!wedPickIsOpen()?$("runBtn"):null);
}
function planStripOff(g){ if(g.classList.contains("plan")){g.classList.remove("plan","jb");g.removeAttribute("translate");} }

/* ---------------- 💡 ----------------
   1: the way, drawn on the grass. 2: what comes again, lit on the grass. 3: the
   program, to read. Each is asked for, and what was opened stays open. */
let planHintOn=0;                               // which of the first two is on the grass (plans-map.js)
/* of the outermost loop: how often it goes round, and the pieces of one round */
function planRound(o){
  const p=CC_PLANS.prog(o), main=p.main||p, fn=p.routines||{};
  const i=main.findIndex(b=>(b.t==="repeat"&&!b.src&&b.n>1)||(b.t==="countLoop"&&b.to>1)); if(i<0)return null;
  const run=l=>planDry(planProg({main:l,routines:fn})).cells, b=main[i], one=Object.assign({},b,b.t==="repeat"?{n:1}:{to:1});
  const was=new Set(run(main.slice(0,i)).map(c=>c.join())), cells=run(main.slice(0,i).concat([one])).filter(c=>!was.has(c.join()));
  return cells.length?{n:b.t==="repeat"?b.n:b.to,cells}:null;
}
function planHint(){
  const o=planState().order; if(!o||!edSite())return;
  if(typeof sfx==="function")sfx("tap");
  if(!o.hint)o.hint=1;
  wedPickOpen("planhint",null,false); saveSoon();
}
Object.assign(WED_TITLE,{piece:"Which piece?",planhint:"A hint",planname:"What is it called?"});
Object.assign(WED_IC,{piece:"🔨",planhint:"💡",planname:"✏️"});
Object.assign(WED_FILL,{
  /* the pieces: the drawing's own, or all of them on the shelves of Build mode */
  piece(b){
    const L=planPieces(), grid=$("wedGrid"), all=L===PLAN_PIECES;
    const tiles=ids=>wedTiles(ids.map(id=>({v:id,em:decorIconHTML(DECOR_BY[id]).replace(/alt="[^"]*"/,'alt=""'),t:DECOR_BY[id].name,cls:"pl-nm",on:b.opt===id})),v=>wedDo(b2=>{b2.opt=v;}));
    if(!all){tiles(L);return;}
    for(const c of DECOR_CATS){
      const ids=L.filter(id=>DECOR_BY[id].cat===c.id); if(!ids.length)continue;
      const h=document.createElement("div"); h.className="wh pl-nm"; h.textContent=c.name; grid.appendChild(h); tiles(ids);
    }
  },
  planhint(){
    const grid=$("wedGrid"), o=planState().order; if(!o)return;
    const box=fsEl("div","pl-hint jb"); box.setAttribute("translate","no"); grid.appendChild(box);
    const D=planRound(o), line=t=>box.appendChild(fsEl("p",null,t)), who=planWho(o.w);
    planHintOn=Math.min(o.hint,D?2:1);
    line(planT("walk",who));
    if(o.hint>1&&D)line(D.cells.length>1?planT("part",D.cells.length,D.n):planT("part1",D.n));
    if(o.hint>2){ line(planT("read")); grid.appendChild(planHintList(CC_PLANS.prog(o))); }
    else{
      const b=fsEl("button","vc-btn pl-more",planT(o.hint<2&&D?"next":"last")); b.type="button";
      b.addEventListener("click",()=>{ o.hint=o.hint<2&&D?2:3; saveSoon(); if(typeof sfx==="function")sfx("tap"); wedPickOpen("planhint",null,false); });
      box.appendChild(b);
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
/* blocks to read: the editor's own rows, with nothing on them to press and no
   place between them for another */
function planReadList(blocks){
  const l=fsEl("div","gf-read pl-read"); renderList(blocks,l);
  l.querySelectorAll(".wgap,.wadd").forEach(e=>e.remove());
  l.querySelectorAll("button").forEach(b=>{b.disabled=true;});
  return l;
}
/* the program of a drawing. What is a building in it is drawn as one */
function planHintList(p){
  const r=R(), keep=r.routines, fn=p.routines||{}, put={};
  for(const id in fn){const L=planPart(fn[id].name);put[id]=Object.assign({},fn[id],L?Object.assign({gift:planGiftId(L)},planTag(L)):null);}
  try{ r.routines=Object.assign({},keep,put); return planReadList(JSON.parse(JSON.stringify(p.main||p))); }
  finally{ r.routines=keep; }
}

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
/* what the player built, as the picker and the chips over the Python keys show it:
   the parts of this drawing, then the newest */
function planShelfList(){
  const P=planState(), o=siteBot&&siteBot.site==="order"&&P.order;
  const parts=o?[...new Set((o.s.match(/\{\w+\}/g)||[]).map(n=>planPart(n.slice(1,-1))).filter(Boolean))]:[];
  return parts.concat(P.lib.slice().reverse().filter(q=>!parts.includes(q)));
}
const planShown=()=>planShelfList().slice(0,6);
function planPalette(pal){
  const T=planTypes(), P=planState(), name={}; for(const c of CATS)name[c.id]=c.name;
  const cat=(h,inner,cls)=>{const d=document.createElement("div");d.className="pcat"+(cls||"");d.innerHTML=h+'<div class="row">'+inner+'</div>';pal.appendChild(d);return d;};
  /* what the player built comes first in a program that is only made of that */
  const block=t=>'<button class="pblk c-'+DEFS[t].cat+'" data-t="'+t+'">'+DEFS[t].ic+' '+DEFS[t].lbl+'</button>';
  for(const [id,types] of PLAN_CATS){
    const l=T.filter(t=>(types||LIST_BLOCKS).includes(t)); if(!l.length)continue;
    cat('<h4>'+(name[id]||"")+'</h4>',l.map(block).join(""));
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
const planPalSig=()=>edSite()?[siteBot.site,siteBot.site==="order"&&planState().order?planState().order.s:"",planState().lib.length,lang].join("|"):"";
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
   "plan:order", "plan:own", or "plan:3": the fourth of what stands (village.js) */
const planCardOn=()=>villageCardIsOpen()&&!!vcPlan(vcI);
const planCardOk=k=>k==="order"?!!planState().order:k==="own"?!!planState().own:!!planState().built[+k];
const planStat=(v,l,em)=>'<div class="jb-n"><b>'+(em?'<span aria-hidden="true">'+em+'</span> ':"")+v+'</b><small>'+l+'</small></div>';
function planCardHTML(k){
  const P=planState();
  const head=(pic,t,s,cls)=>'<div class="vc-head jb" translate="no"><img class="pl-ic" src="'+pic+'" alt=""><div class="vil-hd"><b id="vcName">'+t+'</b><small'+(cls?' class="'+cls+'"':"")+'>'+s+'</small></div>'+
    '<button type="button" class="vc-x" data-act="x" aria-label="'+planT("close")+'">✕</button></div>';
  const btns=(l,main)=>'<div class="vil-btns jb" translate="no">'+l.map(([a,t])=>'<button type="button" class="vc-btn'+(a===(main||l[0][0])?" main":"")+'" data-act="'+a+'">'+t+'</button>').join("")+'</div>';
  if(k==="order"){
    const o=P.order, D=CC_PLANS.draw(o), bill=planBill(D.cells), buy=planWorth(planShort(bill)), full=o.x<0, old=full&&planWay(o);
    const bad=siteBot&&siteBot.site==="order"&&!siteBot.running&&planGot&&planGot.why&&!planGot.cut;
    let h=head(planPicOrder(o,132),planTitle(o),full?planT("full"):bad?planWhyText(planGot):planT(o.prog?"goon":"wait"),bad||full?"pl-bad":"");
    h+='<div class="jb-ns jb" translate="no">'+planStat(D.cells.length,planT("pieces"))+planStat(D.size,planT("par",planWho(o.w)))+planStat(hudNum(planReward(o,0).coins),planT("coins"),"🪙")+'</div>';
    h+='<div class="pl-mat jb" translate="no">'+planMat(bill)+'<small>'+(buy?planT("buy",hudNum(buy)):planT("bank"))+'</small></div>';
    return h+btns(full?(old?[["old",planT("down")+": "+esc(planThe(planPage(old.l)))]]:[]).concat([["other",planT("other")]])
      :[["code",planT(o.prog?"more":"write")],["other",planT("other")],["move",planT("move")]]);
  }
  if(k==="own"){
    const S=P.own, D=S.prog?planOwnDry(S):null;
    return head(planThumb(D&&D.cells.length&&D.cells.length<900?D.cells:[[0,0,"wall"],[1,0,"flower"]],132),planT("own"),planT(D?"ownWait":"ownLine"))+
      btns([["code",planT(D?"more":"write")],["move",planT("move")],["drop",planT("drop")]]);
  }
  const B=P.built[+k], L=planPage(B.l);
  return head(planPicOf(L,132),esc(planLabel(L)),L.n?planT("built",L.n):"")+
    btns((planLib(B.l)?[["again",planT("again")]]:[]).concat([["move",planT("move")],["down",planT("down")]]),"again");
}
function planCardShape(k){
  const P=planState(), o=P.order, B=P.built[+k];
  return ["plan",k,k==="order"?o.s+o.w+"|"+(o.x<0)+(o.prog?1:0)+(planGot?planWhyText(planGot):"")+(siteBot?siteBot.running:""):k==="own"?(P.own.prog?1:0):B.l,
    k==="order"?JSON.stringify(planShort(planBill(CC_PLANS.draw(o).cells))):"",lang].join("|");
}
function planCardAct(k,a){
  const P=planState();
  if(a==="other"){
    planSkip(); if(typeof sfx==="function")sfx("tap");
    villageCardOpen("plan:order"); return;
  }
  if(a==="old"){ planGone(planWay(P.order)); planPut(); villageCardOpen("plan:order"); return; }
  villageCardClose();
  if(a==="code")planCode(k);
  else if(a==="move")planPlace(k==="order"||k==="own"?k:+k,k==="order"?()=>villageCardOpen("plan:order"):null);
  else if(a==="drop")planOwnStop();
  else if(a==="down"){ planGone(P.built[+k]); follow=false; }        // the player sees it go
  else if(a==="again"){ const B=P.built[+k], L=planLib(B.l), b=planBox(planCells(L).cells); planOwnNew(L,{x:B.x+b[2]-b[0]+3,y:B.y}); }
}

/* off the map by hand: it is in the album, and can go back from there */
function planGone(b){
  const A=planPage(b.l), q=planBox(planCells(A).cells), x=b.x+(q[0]+q[2]+1)/2, y=b.y+(q[1]+q[3]+1)/2;
  albFly(albShot(A,96,72),{left:(x*TILE-cam.x)*cam.scale+VW/2,top:(y*TILE-liftOf(b.x,b.y)-cam.y)*cam.scale+VH/2,width:0,height:0});
  planDown(b);
  if(typeof sfx==="function")sfx("gone"); toast("🖼️ "+planT("gone",planThe(A)));
}

/* ---------------- to the site ----------------
   The robot in view goes there, and the world's editor opens on its program. */
function planCode(id){
  const S=planSite(id); if(!S||S.x<0)return false;
  if(id==="order")S.hi=1;
  if(document.querySelector(".sheet.open:not(#editor),#shopWrap.open"))navHome();
  if(!planEnter(id))return false;
  selBlock=null;elseSel=null;selHole=null;follow=true;planAll=false;planHintOn=0;
  $("editor").classList.add("open");
  setTab("blocks");
  renderPalette();renderProgram();renderPy();updateUndoBtns();
  fsSync();planRoomy();fsSync();                 // measured with the strip up, which says what came of it
  if(planState().hi<2){planState().hi=2;toast("🔨 "+planT("builder",R().name));}
  saveSoon();
  return true;
}
/* an idea of the player's own: where it starts, and then its program. With a
   building in it, when it began at one that stands */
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
  planPlace("own",()=>planCode("own"),planOwnStop);
}
/* the way to it from 🔨 Build: the same pieces, laid by a program */
const planBarHTML=()=>planOpen()?'<button type="button" class="bb-code jb" id="bbCode" translate="no"><span aria-hidden="true">🧩</span> <span>'+planT("start")+'</span><i class="bb-go" aria-hidden="true">›</i></button>':"";
function planBarGo(){ if(typeof sfx==="function")sfx("tap"); toggleBuild(false); planOwnNew(); }
/* where an idea starts until the player says where: beside the building it came
   from, or on open grass near the house with room for a small one */
function planOwnSpot(at){
  if(!at){
    const c=[]; for(let j=0;j<4;j++)for(let i=0;i<5;i++)c.push([i,j,"flower"]);
    at=planFind(c,[[0,0]],null,"own"); if(at)return at;
    at={x:homePos.x,y:homePos.y+8};
  }
  const x0=clamp(at.x,2,W-3), y0=clamp(at.y,2,H-3);
  for(let d=0;d<30;d++)for(let j=-d;j<=d;j++)for(let i=-d;i<=d;i++)
    if(Math.max(Math.abs(i),Math.abs(j))===d&&!planOwnWhy(x0+i,y0+j))return {x:x0+i,y:y0+j};
  return {x:homePos.x,y:homePos.y+4};
}

/* ---------------- it stands ----------------
   The sheet goes down, what was built is in full view for a moment, and one card
   says what came of it. */
function planDone(){
  const w=planWon; if(!w)return;
  if(edSite()||!siteBot)$("editor").classList.remove("open");
  setTimeout(()=>whenCalm("plan:won",()=>{ if(planWon!==w)return; planWon=null; planCele(w); },Infinity,true),planCalm()?150:800);
}
function planCele(w){
  if(!window.CC_EXTRAS){planLeave();return;}
  if(typeof sfx==="function")sfx("level");
  const room=w.own?"":planRoomHTML(planTurn());
  const pic='<img class="pl-win" src="'+planPicWide(planCells(w.L).cells,520,260)+'" alt="">', nm=esc(planLabel(w.L));
  const h='<span class="pl-wc jb" translate="no">'+pic+
    (w.own?"":'<span class="pl-rw"><span><span aria-hidden="true">🪙</span> '+(w.got<0?"−":"+")+hudNum(Math.abs(w.got))+'</span></span>')+
    (w.extra?'<span>'+planT("short3",planWho(w.w),w.extra)+'</span>':"")+
    (room||'<span class="pl-bl"><span class="pblk c-funcs gf">'+planIcon(w.L)+' <span class="gf-n">'+nm+'</span></span></span><span>'+planT("block")+'</span>')+'</span>';
  const say=(k,...a)=>'<span class="jb" translate="no">'+(w.own?planT(k,...a):planTw(k,w.w,...a))+'</span>';
  CC_EXTRAS.celebrate("🏗️",say(w.own?"ownKick":"wonKick"),w.own?say("ownWon",nm):say("won",planA(w.k)),h,
    '<span class="jb" translate="no">'+planT(w.own?"fine":"go")+'</span>',
    Object.assign({onClose:why=>{ const p=document.querySelector("#ccCele .pl-room.went img"); if(p)albFly(p.src,p.getBoundingClientRect()); planLeave(); if(!planState().order)planNew(); if(why==="cta"&&!w.own)planNextGo(); else updateHud(); }},w.own?null:{alt:'<span class="jb" translate="no">'+planT("home")+'</span>'}));
}
/* Ten at a time: which one went into the album for this one, or, once the tenth is
   up, that the oldest of them is next. It stands where the line about the block was,
   which ten cards have said by then. */
function planRoomHTML(out){
  if(out.length)villageCardClose();                     // the buildings have other numbers now
  const L=planOrders(), A=out[0]||(L.length===PLAN_TOWN?planPage(L[0].l):null); if(!A)return "";
  const t=!out.length?planT("ten"):out.length>1?planT("wentN",out.length):twL([PLAN_UI.went[0],PLAN_UI.went[PLAN_KIND[A.k][4]?1:2]]).replace("{0}",planThe(A));
  return '<span class="pl-room'+(out.length?" went":"")+'"><img src="'+albShot(A,96,72)+'" alt=""><span>'+t+'</span></span>';
}
function planNextGo(){
  planState().order.hi=1; saveSoon();
  setTimeout(()=>villageCardOpen("plan:order"),planCalm()?60:260);
}

/* ---------------- the bar in the world ----------------
   After the journey's own steps, a mode to try and a place of work that stands
   still. While the village is being built an order is named until it was looked
   at, and again once its program was begun; after that it is what there is to
   do, but for a question the boat is waiting with. */
function planStep(){
  const o=planState().order;
  return {id:"plan",em:"🏗️",pic:planPicOrder(o,96),title:planTitle(o),hint:planT(o.x<0?"full":o.prog?"goon":"wait"),
    go:()=>{o.hi=1;saveSoon();villageCardOpen("plan:order","journey");}};
}
const _planNext=window.journeyNext;
window.journeyNext=function(){
  const s=_planNext.apply(this,arguments);
  if((s&&s.id!=="village")||!planOpen())return s;
  const o=planState().order; if(!o||(villageReady()&&villageCanMake()))return s;
  return (villageCount()>=VILLAGE.length?!isleAsks():!o.hi||o.prog)?planStep():s;
};
/* what the Charging Station opens, on its cards (power.js) */
function planOpensHTML(vill){
  return vill!==PLAN_VILL?"":'<div class="pw-gl"><span class="pw-gk">Opens</span><span class="pw-gv jb" translate="no"><span aria-hidden="true">🧩</span> <span>'+planT("start")+'</span></span></div>';
}
/* one card for a town that had its Charging Station before there were drawings */
function planNews(){
  const P=planState(); if(P.hi||!P.order)return;
  P.hi=1; saveSoon();
  if(villageCount()<=VILLAGE.findIndex(v=>v.id===PLAN_VILL)+1)return;                 // its own card says it
  villageCele(true,"plans:new",()=>{                                                   // after the night's report, if there is one
    if(!window.CC_EXTRAS||!planState().order)return;
    if(typeof sfx==="function")sfx("level");
    const jb=t=>'<span class="jb" translate="no">'+t+'</span>';
    CC_EXTRAS.celebrate("🏗️",jb(planT("newKick")),jb(planT("newTitle")),jb(planT("newLine")),jb(planT("show")),
      {onClose:why=>{ if(why==="cta"){planState().order.hi=1;setTimeout(()=>villageCardOpen("plan:order"),300);} }});
  });
}
/* once a second (updateHud): is there an order, does it still have its place, is
   there something to say */
function planWatch(){
  if(!started||mgState||nightBusy||!planOpen())return;
  const P=planState();
  if(planWon&&!siteBot)planDone();
  if(siteBot&&planDance<0&&!planWon&&!$("ccCele"))planLeave();          // its card is gone, however it went
  if(!P.order){ if(!siteBot&&!planWon&&!$("ccCele"))planNew(); }
  else planHold();
  if(!siteBot)planNews();
}
const _planUpdateHud=window.updateHud;
window.updateHud=function(){
  const r=_planUpdateHud.apply(this,arguments);
  try{ planWatch(); }catch(e){ CC_ERR.note(e); }
  return r;
};
