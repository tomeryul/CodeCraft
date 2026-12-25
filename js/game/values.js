"use strict";
/* =====================================================================
   The choices on a memory block
   ---------------------------------------------------------------------
   🧮 Work Out has two values, a sum and a box; a list block has a list, a
   place and a value. Each of them with its own − 5 ＋ and 📦 would be a row
   three phones wide, so here a value is ONE chip that says what it is ("5",
   "📦 x") and opens in the picker every other choice opens in
   (world-editor.js): the number to set, and the boxes to take it from.

   Also here: the joined question ("a and b"), what 📖 Read looks at, and a
   function's name, what it takes in and where its answers go, which were the
   last things the phone's own dialog asked for.
   ===================================================================== */

/* ---- a value: {k:"num"|"str"|"var"} in one of a block's places ---- */
function valGet(b,f,i){
  const v=f==="cond"?condAt(b,i).val:b[f];
  return v&&typeof v==="object"?v:{k:"num",n:Number(v)||0};
}
function valSet(b,f,i,v){ if(f==="cond")condAt(b,i).val=v; else b[f]=v; }
function valChip(b,f,i){
  const v=valGet(b,f,i);
  return '<button class="pbtn val" data-p="val" data-f="'+f+'" data-i="'+(i||0)+'">'+
    (v.k==="var"?"📦 <span>"+esc(v.name)+"</span>":v.k==="str"?'"'+esc(String(v.s).slice(0,10))+'"':String(v.n))+"</button>";
}
const boxChip=b=>'<button class="pbtn" data-p="vname">'+esc(b.name)+"</button>";
const listChip=n=>'<button class="pbtn" data-p="lname">📋 <span>'+esc(n||"nums")+"</span></button>";
const word=t=>'<span class="pw">'+t+"</span>";
/* A sum and a comparison read from left to right in Hebrew too, in a row that
   goes the other way: "x − 2" is not "2 − x". So they are one piece. */
const mathBox=(s,one)=>'<span class="mx'+(one?" one":"")+'">'+s+"</span>";

/* the chips of the blocks this file is about */
function memChips(b){
  switch(b.t){
    case "calc":return mathBox(boxChip(b)+word("=")+valChip(b,"a")+
      '<button class="pbtn op" data-p="calcop">'+(CALC_LBL[b.op]||b.op)+"</button>"+valChip(b,"b"));
    case "listNew":return listChip(b.list);
    case "listAdd":return valChip(b,"val")+word("to")+listChip(b.list);
    case "listGet":return boxChip(b)+word("=")+listChip(b.list)+word("at")+valChip(b,"at");
    case "listSet":return valChip(b,"val")+word("in")+listChip(b.list)+word("at")+valChip(b,"at");
    case "listPop":return boxChip(b)+word("=")+'<button class="pbtn" data-p="lend">'+(b.end==="first"?"the first":"the last")+"</button>"+
      word("of")+listChip(b.list);
    case "eachLoop":return boxChip(b)+word("in")+listChip(b.list);
  }
  return "";
}
/* the questions of an ❓ If that joins two or three */
function condChips(b){
  const j=condJoin(b.cond);
  let s="";
  condParts(b.cond).forEach((c,i)=>{
    if(i)s+='<button class="pbtn join" data-p="cjoin">'+j+"</button>";
    if(isCmp(c))s+=mathBox('<button class="pbtn" data-p="cvar" data-i="'+i+'">📦 <span>'+esc(c.var)+"</span></button>"+
      '<button class="pbtn op" data-p="cop" data-i="'+i+'">'+opLbl(c.op)+"</button>"+valChip(b,"cond",i),true);
    else s+=(condNeg(c)?'<button class="pbtn neg on" data-p="cneg" data-i="'+i+'">is not</button>':"")+
      '<button class="pbtn" data-p="cond" data-i="'+i+'">'+condLbl(c)+"</button>";
  });
  return s;
}
/* ＋ one more question, where joining them has been learned */
function condMore(b){
  if(!featOn("andor",b)||condParts(b.cond).length>=COND_MAX)return "";
  return '<button class="pbtn more" data-p="cadd" aria-label="Ask one more question"><span aria-hidden="true">＋</span><span>'+
    (condJoin(b.cond)||"and")+"</span></button>";
}

/* ---- a chip was tapped ---- true when it was one of these */
function memTap(b,p,el){
  const i=+(el&&el.dataset&&el.dataset.i)||0;
  if(p==="val"){ wedValAt={f:el.dataset.f,i}; wedPickOpen("val",b,false); return true; }
  if(p==="calcop"){ wedPickOpen("op",b,false); return true; }
  if(p==="piece"){ wedPickOpen("piece",b,false); return true; }
  if(p==="rsrc"){ wedPickOpen("src",b,false); return true; }
  if(p==="pres"){ wedPickOpen("res",b,false); return true; }
  if(p==="rtgt"){ wedPickOpen("tgt",b,false); return true; }
  if(p==="fn"){ wedPickOpen("fn",b,false); return true; }
  if(p==="out"){ wedPickOpen("outs",b,false); return true; }
  if(p==="lend"||p==="cjoin"||p==="cadd"){
    pushUndo();
    if(p==="lend")b.end=b.end==="first"?"last":"first";
    else if(p==="cjoin"){ const j=condJoin(b.cond); if(j)b.cond={[j==="and"?"or":"and"]:b.cond[j]}; }
    else{
      const parts=condParts(b.cond);
      b.cond={[condJoin(b.cond)||"and"]:parts.concat([condNew(b)])};
      programChanged(); wedPart=parts.length;
      wedPickOpen("cond",b,true);
      return true;
    }
    if(typeof sfx==="function")sfx("tap");
    programChanged();
    return true;
  }
  /* past the last comparison there is a question again; of a joined one, the
     picker asks which */
  if(p==="cop"&&condJoin(b.cond)){
    const c=condAt(b,i), L=opsHere(b);
    pushUndo(); c.op=L[(L.indexOf(c.op)+1)%L.length]; programChanged();
    return true;
  }
  return false;
}
/* what the question that was just added asks to begin with: one of a box when
   there is a box, or something else than the ones beside it */
function condNew(b){
  if(edSite())return planAsk0();
  const had=new Set(); condEach(b.cond,c=>had.add(isCmp(c)?"cmp":condBase(c)));
  const L=typeof mgState!=="undefined"&&mgState?mgCondList():CONDS;
  const v=wedNames("box")[0];
  if(v&&had.has("cmp"))return {var:v,op:"<",val:{k:"num",n:10}};
  return L.find(c=>!had.has(c))||L[0];
}
/* one question out of a joined one; the last one left stands by itself */
function condDrop(b,i){
  const j=condJoin(b.cond); if(!j)return;
  b.cond=condMake(j,b.cond[j].filter((_,n)=>n!==i));
}

/* ---------------- the pickers ---------------- */
let wedValAt=null, wedPart=0;
Object.assign(WED_TITLE,{val:"Which value?",op:"Which sum?",src:"Read what?",res:"Of what?",fn:"Which function?",func:"This function",outs:"Where do its answers go?"});
Object.assign(WED_IC,{val:"🔢",op:"🧮",src:"📖",res:"🎒",fn:"🔧",func:"🔧",outs:"📦"});
const WED_FILL={
  val(b){
    const grid=$("wedGrid"), at=wedValAt||{f:"val",i:0}, v=valGet(b,at.f,at.i);
    const row=document.createElement("form"); row.className="wnum";
    row.innerHTML='<button type="button" class="wn-b" data-d="-1" aria-label="One less">−</button>'+
      '<input id="wedNumIn" type="text" inputmode="numeric" autocomplete="off" enterkeyhint="done" maxlength="6" aria-label="Number">'+
      '<button type="button" class="wn-b" data-d="1" aria-label="One more">＋</button>';
    const inp=row.querySelector("input");
    inp.value=v.k==="num"?String(v.n):"";
    inp.placeholder="0";
    const num=()=>Math.max(-9999,Math.min(9999,parseInt(inp.value,10)||0));
    /* the block says the new number at once and the picker stays, so it can go
       on being stepped: one visit is one undo */
    let undo=!wedFresh;
    const put=n=>{
      const b2=byUid(curList(),wedFor); if(!b2)return;
      if(undo){pushUndo();undo=false;}
      valSet(b2,at.f,at.i,{k:"num",n});
      grid.querySelectorAll(".wname.on").forEach(x=>{x.classList.remove("on");x.setAttribute("aria-pressed","false");});
      programChanged();
    };
    row.querySelectorAll(".wn-b").forEach(o=>o.addEventListener("click",()=>{ inp.value=String(Math.max(-9999,Math.min(9999,num()+(+o.dataset.d)))); sfx("tap"); put(num()); }));
    inp.addEventListener("input",()=>{ if(/^-?\d+$/.test(inp.value.trim()))put(num()); });
    row.addEventListener("submit",e=>{ e.preventDefault(); wedPickClose(); });
    grid.appendChild(row);
    const names=wedNames("box"); if(!names.length)return;
    const h=document.createElement("div"); h.className="wh"; h.textContent="or a box"; grid.appendChild(h);
    grid.appendChild(wedNameRow(names,names,n=>v.k==="var"&&v.name===n,n=>wedDo(b2=>valSet(b2,at.f,at.i,{k:"var",name:n}))));
  },
  op(b){
    const T={"+":"add","-":"take away","*":"times","/":"share out","%":"what is left over"};
    wedTiles(CALC_OPS.map(o=>({v:o,txt:CALC_LBL[o],t:T[o],on:b.op===o})),v=>wedDo(b2=>{b2.op=v;}));
  },
  src(b){
    /* a block goes on with what it is of ("steps to 🌳 tree"); a tile stands alone */
    const T={dist:"steps to the nearest",len:"how many in the list"};
    wedTiles(readSources(b).map(s=>{const l=wedSplitEm(READ_LBL[s]), h=/^(\S+)\s+(.*)$/.exec(READ_LBL[s]);
      return {v:s,em:l.em||(h&&h[1])||"",t:T[s]||(l.em?l.t:h[2]),on:b.src===s};}),v=>wedDo(b2=>{b2.src=v;b2.opt=readOpt(v,b2);}));
  },
  res(b){ wedTiles(MKT_RES.map(r=>({v:r,em:RES[r].em,t:r,on:b.opt===r})),v=>wedDo(b2=>{b2.opt=v;})); },
  fn(b){
    const r=R();
    wedTiles(fnShown(r).map(id=>({v:id,em:"🔧",t:fnName(r,id),mono:1,on:(b.fn||"A")===id})),v=>wedDo(b2=>{ if(b2.fn!==v){b2.fn=v;b2.args=[];} }));
  },
  outs(b){
    wedMany(()=>callOuts(byUid(curList(),wedFor)||b),L=>{const b2=byUid(curList(),wedFor);if(b2){b2.outs=L;delete b2.out;}},"box",
      "Tap a box to catch what it gives back, in order.");
  },
  func(){
    const grid=$("wedGrid"), id=edTarget, f=routineOf(R(),id);
    const h=t=>{const d=document.createElement("div");d.className="wh";d.textContent=t;grid.appendChild(d);};
    h("Its name");
    grid.appendChild(wedField("Name",f.name||"",v=>{
      const n=wedNameClean(v);
      if(n&&!fnNameOk(R(),id,n)){ toast("🔧 That name is taken. Pick another one."); sfx("no"); return false; }
      pushUndo(); if(n)f.name=n; else delete f.name;
      sfx("save"); wedPickClose(); programChanged();
    }));
    h("What it takes in");
    wedMany(()=>routineOf(R(),id).params,L=>{routineOf(R(),id).params=L;},"box","");
  }
};
/* a choice that ends the visit: one undo, the block changed, the picker away */
function wedDo(fn){
  const b=wedFor!=null?byUid(curList(),wedFor):null, fresh=wedFresh;
  wedPickClose();
  if(!b)return;
  if(!fresh)pushUndo();
  fn(b);
  if(typeof ccFeel==="function")ccFeel("snap");
  programChanged();
}
function wedTiles(opts,pick){
  const grid=$("wedGrid");
  for(const o of opts){
    const t=document.createElement("button");
    t.type="button"; t.className="wtile"+(o.on?" on":"")+(o.cls?" "+o.cls:""); t.dataset.v=o.v;
    t.setAttribute("aria-pressed",o.on?"true":"false");
    t.innerHTML='<span class="wt-em'+(o.txt?" wt-op":"")+'" aria-hidden="true">'+(o.txt||o.em)+'</span><span class="wt-l'+(o.mono?' mono" translate="no':"")+'">'+esc(o.t)+"</span>";
    t.addEventListener("click",()=>pick(o.v));
    grid.appendChild(t);
  }
}
/* names as pills: the ones in use, and free ones dashed */
function wedNameRow(names,used,on,pick){
  const row=document.createElement("div"); row.className="wnames";
  for(const v of names){
    const o=document.createElement("button"), is=on(v);
    o.type="button"; o.className="wname mono"+(is?" on":"")+(used.indexOf(v)<0?" free":"");
    o.setAttribute("translate","no"); o.setAttribute("aria-pressed",is?"true":"false");
    o.textContent=v; o.addEventListener("click",()=>pick(v,o));
    row.appendChild(o);
  }
  return row;
}
function wedField(lbl,val,use){
  const f=document.createElement("form"); f.className="wfield code";
  f.innerHTML='<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" maxlength="10"><button type="submit" class="wuse">Use</button>';
  const inp=f.firstChild; inp.placeholder=lbl; inp.setAttribute("aria-label",lbl); inp.dir="auto"; inp.value=val;
  f.addEventListener("submit",e=>{ e.preventDefault(); if(use(inp.value,inp)===false)inp.focus(); });
  return f;
}
/* Up to four names in the order they were picked: a function's inputs, the
   boxes its answers go to. A tap puts one in or takes it out, at once. */
function wedMany(get,set,kind,line){
  const grid=$("wedGrid"), box=document.createElement("div"); box.className="wmany"; grid.appendChild(box);
  let undo=true;
  const put=L=>{ if(undo){pushUndo();undo=false;} set(L); programChanged(); draw(); };
  const draw=()=>{
    const L=get().slice(), used=wedNames(kind), free=WED_FREE.filter(v=>used.indexOf(v)<0).slice(0,used.length>4?1:3);
    box.innerHTML="";
    if(line){const d=document.createElement("div");d.className="wh";d.textContent=line;box.appendChild(d);}
    const row=wedNameRow(L.concat(used.concat(free).filter(v=>L.indexOf(v)<0)),used,v=>L.indexOf(v)>=0,v=>{
      const k=L.indexOf(v);
      if(k>=0)L.splice(k,1); else if(L.length<4)L.push(v); else{sfx("no");return;}
      sfx("tap"); put(L);
    });
    [...row.children].forEach((o,i)=>{ if(i<L.length&&L.length>1){const n=document.createElement("i");n.textContent=i+1;o.appendChild(n);} });
    box.appendChild(row);
    box.appendChild(wedField("New name","",v=>{
      const n=wedNameClean(v);
      if(!n||L.indexOf(n)>=0||L.length>=4)return false;
      L.push(n); put(L);
    }));
  };
  draw();
}

/* ---- what 📖 Read can look at, here ----
   A board has numbers on it; the world has distances, a bag, a bank and a
   market. A list is there to be counted once there are lists. */
const READ_WORLD=["held","dist","bag","bank","price","order","orderLeft","x","y"];
function readSources(b){
  const lv=typeof mgState!=="undefined"&&mgState;
  const L=lv?["here","ahead","held","x","y"]:READ_WORLD.slice();
  if(lv?(mgState.proj.allowed||[]).some(t=>LIST_BLOCKS.indexOf(t)>=0):lockOpen("lists"))L.push("len");
  if(b&&b.src&&L.indexOf(b.src)<0)L.unshift(b.src);     // what an older program reads stays on offer to it
  return L;
}
/* a reading that asks "of what" starts on something */
function readOpt(src,b){
  if(src==="dist")return TARGETS.indexOf(b.opt)>=0?b.opt:"tree";
  if(src==="len")return wedNames("list")[0]||"nums";
  return RES[b.opt]?b.opt:"wood";
}
function readChips(b){
  let s='<button class="pbtn" data-p="rsrc">'+(READ_LBL[b.src]||esc(String(b.src)))+"</button>";
  if(b.src==="price"||b.src==="bag"||b.src==="bank")s+='<button class="pbtn" data-p="pres">'+(RES[b.opt]||RES.wood).em+"</button>";
  if(b.src==="dist")s+='<button class="pbtn" data-p="rtgt">'+(TGT_EM[b.opt]||"❓")+" <span>"+esc(b.opt||"tree")+"</span></button>";
  if(b.src==="len")s+=listChip(b.opt);
  return s;
}
