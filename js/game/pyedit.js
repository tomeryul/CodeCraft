"use strict";
/* ---------------- the Python editor ----------------
   The 🐍 tab used to print the program. Now it is where you can write it:
   type a line and its block appears in the Blocks tab; change a block and
   its line changes here. pyparse.js does the reading; this file is the
   page around it.

   The blocks stay the program. What is typed is read into blocks the
   moment it makes sense, and until it does the blocks keep the last
   version that did — so a half-typed line never breaks a running robot,
   and Run never runs something the player cannot see.

   What the text is, for each robot, is `r.py`:
     text   what the editor shows
     base   the blocks (pyCanon) this text was last in step with
     gen    true while the text is the game's own listing, untouched
   While the blocks still come to `base`, the text is the player's and is
   left alone — their spacing, their notes, a line they are half way
   through. The moment the blocks change some other way (a block dragged,
   an undo), the text is written out fresh.

   Three things a phone needs that a desk does not, all handled here:
   a keyboard that covers the bottom of the screen (kbSync), the keys it
   buries two layers down (#pyKeys), and not having to type at all — the
   palette is in this tab too, each chip writing its own line (#pySnips). */
(function(){
const ta=$("pyEdit"), pre=$("pyCode"), gut=$("pyGut"), pane=$("pyPane"), marks=$("pyMarks"),
      sayEl=$("pySay"), keysEl=$("pyKeys"), snipsEl=$("pySnips"), tab=$("pyTab"), ed=$("editor");
if(!ta||!pre)return;
const LH=parseFloat(getComputedStyle(tab).getPropertyValue("--py-lh"))||26;
const PAD=parseFloat(getComputedStyle(tab).getPropertyValue("--py-pad"))||10;
const SOFT={bodyNone:1};       // not a mistake yet: a loop still waiting for its first line
const S={owner:null,err:null,shown:false,ro:false,parse:null,map:null,run:0,busy:false,
  tCheck:0,tShow:0,prev:"",hist:[],hi:-1,lastSnap:0,gutN:0,saySig:"",snipSig:"",kb:0,hadFocus:false};
marks.innerHTML='<i class="bad"></i><i class="run"></i><i class="new"></i>';
const mBad=marks.children[0], mRun=marks.children[1], mNew=marks.children[2];
const he=()=>typeof lang!=="undefined"&&lang==="he";
const visible=()=>ed.classList.contains("open")&&tab.style.display!=="none";

/* ---- colours ---- */
const ESC=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const RX=/(#.*$)|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?|[“”„][^“”„"]*[“”„"]?|[‘’][^‘’']*[‘’']?)|\b(for|in|if|elif|else|while|def|return|not|and|or|pass|break|True|False|None|from|import)\b|\b(robot|team|market|toolbox)\b|\b(range|print|routine_[a-f]|[A-Za-z_]\w*(?=\())|\b(\d+(?:\.\d+)?)\b|\.([A-Za-z_]\w*)(?=\s*\()/g;
function segs(line){
  const out=[]; let last=0, m; RX.lastIndex=0;
  while((m=RX.exec(line))){
    if(!m[0].length){RX.lastIndex++;continue;}
    if(m.index>last)out.push([line.slice(last,m.index),""]);
    if(m[7]!==undefined){out.push([".",""]);out.push([m[7],"f"]);}
    else out.push([m[0],m[1]!==undefined?"c":m[2]!==undefined?"s":m[3]!==undefined?"k":
      m[4]!==undefined?"o":m[5]!==undefined?"f":"n"]);
    last=m.index+m[0].length;
  }
  if(last<line.length)out.push([line.slice(last),""]);
  return out;
}
/* one line as markup; `q` is the stretch of it a message is about */
function lineHtml(line,q){
  let pos=0, html="";
  const piece=(t,c,on)=>{
    const cls=(c||"")+(on?(c?" ":"")+"q"+(q.soft?" soft":""):"");
    return cls?'<span class="'+cls+'">'+ESC(t)+'</span>':ESC(t);
  };
  for(const [t,c] of segs(line)){
    const s=pos, e=pos+t.length; pos=e;
    if(!q||e<=q.a||s>=q.b){html+=piece(t,c,false);continue;}
    const a=Math.max(s,q.a), b=Math.min(e,q.b);
    if(a>s)html+=piece(t.slice(0,a-s),c,false);
    html+=piece(t.slice(a-s,b-s),c,true);
    if(b<e)html+=piece(t.slice(b-s),c,false);
  }
  return html;
}
function shownErr(){return (S.shown&&S.err&&!S.ro)?S.err:null;}
function paint(){
  const text=ta.value, lines=text.split("\n"), e=shownErr();
  /* the trailing newline is what gives a last, empty line its height — a
     <pre> does not draw one for a newline that ends it, a <textarea> does */
  pre.innerHTML=lines.map((l,i)=>lineHtml(l,(e&&e.line===i+1&&e.col>=0&&e.len>0)
    ?{a:e.col,b:e.col+e.len,soft:!!SOFT[e.key]}:null)).join("\n")+"\n";
  if(S.gutN!==lines.length){
    S.gutN=lines.length;
    let g="";
    for(let i=1;i<=lines.length;i++)g+="<div>"+i+"</div>";
    gut.innerHTML=g;
  }
  const bad=e&&!SOFT[e.key]?e.line:0;
  gut.querySelectorAll(".bad").forEach(x=>x.classList.remove("bad"));
  if(bad&&gut.children[bad-1])gut.children[bad-1].classList.add("bad");
  mark(mBad,bad);
  runMark();
  /* nothing but notes: say what goes here, on the line after the last of them */
  const empty=!/^[ \t]*[^#\s]/m.test(text.replace(/^from (toolbox|town) import .*$/m,""));   // the line the listing opens with (python.js)
  tab.classList.toggle("empty",empty);
  if(empty)$("pyHint").style.top=(PAD+text.replace(/\s+$/,"").split("\n").length*(text.trim()?LH:0))+"px";
  tab.classList.toggle("ro",S.ro);
  tab.classList.toggle("bad",!!e&&!SOFT[e.key]);
  tab.classList.toggle("wait",!S.ro&&((!!S.err&&!(e&&!SOFT[e.key]))||!!S.tCheck));
  const tb=document.querySelector('#tabs button[data-tab="python"]');
  if(tb)tb.classList.toggle("warn",!!S.err&&!S.ro&&!SOFT[S.err.key]);
  say();
}
function mark(el,ln){
  if(ln){el.style.top=((ln-1)*LH)+"px";el.style.display="block";}
  else el.style.display="none";
}
/* bring a line into the window onto the code */
function reveal(ln){
  const top=(ln-1)*LH, cover=(sayEl.classList.contains("on")&&!sayEl.classList.contains("top"))?sayEl.offsetHeight+10:0;
  if(top<pane.scrollTop)pane.scrollTop=top;
  else if(top+LH+2*PAD+cover>pane.scrollTop+pane.clientHeight)pane.scrollTop=top+LH+2*PAD+cover-pane.clientHeight;
}
function caretLine(){return ta.value.slice(0,ta.selectionStart).split("\n").length;}
/* Sideways, the code stays hard against the left unless the caret is past
   the right edge. A browser scrolls a wide field a little whenever it is
   tapped, and one character of sideways scroll hides the first character
   of every line — which, in Python, is where the indentation is. */
let CW=0;
function revealX(){
  if(!CW){
    try{const g=document.createElement("canvas").getContext("2d");g.font=getComputedStyle(pre).font;CW=g.measureText("0000000000").width/10;}catch(_){}
    if(!CW)CW=10;
  }
  const v=ta.value, a=ta.selectionStart, x=4+(a-(v.lastIndexOf("\n",a-1)+1))*CW;
  const w=pane.clientWidth-gut.offsetWidth-14;
  if(x<w)pane.scrollLeft=0;
  else if(x-pane.scrollLeft>w)pane.scrollLeft=x-w+2*CW;
  else if(x<pane.scrollLeft+CW)pane.scrollLeft=Math.max(0,x-2*CW);
}

/* ---- what is wrong, and how to fix it ---- */
function say(){
  const e=shownErr();
  const sig=S.ro?"ro"+(he()?1:0):e?JSON.stringify([e.key,e.args,e.line,e.dict||"",he()]):"";
  if(sig!==S.saySig){
    S.saySig=sig;
    sayEl.textContent="";
    if(!sig){sayEl.className="";return;}
    const btn=document.createElement("button");btn.type="button";
    if(S.ro){
      btn.textContent="This program has a block that can't be typed yet. Change it in the Blocks tab.";
    }else{
      const ln=document.createElement("span");ln.className="ln";
      ln.textContent=(he()?"שורה ":"Line ")+e.line;
      btn.appendChild(ln);
      for(const p of pyErrParts(e)){
        if(p.c!==undefined){const c=document.createElement("code");c.textContent=p.c;btn.appendChild(c);}
        /* a sentence the Hebrew layer already knows goes in an element of
           its own, whole, so that layer can find it */
        else if(p.d!==undefined){const d=document.createElement("span");d.textContent=p.d;btn.appendChild(d);}
        else btn.appendChild(document.createTextNode(p.t));
      }
      btn.addEventListener("click",()=>goTo(e));
    }
    sayEl.appendChild(btn);
    sayEl.className="on"+((S.ro||SOFT[e.key])?" soft":"");
  }
  if(!e)return;
  /* at whichever edge leaves the line it is about in view */
  const y=(e.line-1)*LH+PAD-pane.scrollTop, h=sayEl.offsetHeight;
  sayEl.classList.toggle("top",y+LH>pane.clientHeight-h-12&&y>h+12);
}
function goTo(e){
  const lines=ta.value.split("\n");
  let at=0;
  for(let i=0;i<e.line-1&&i<lines.length;i++)at+=lines[i].length+1;
  const a=at+(e.col>=0?Math.min(e.col,(lines[e.line-1]||"").length):0);
  ta.setSelectionRange(a,Math.min(at+(lines[e.line-1]||"").length,a+Math.max(0,e.len)));
  reveal(e.line);
}

/* ---- the listing for whichever robot is being looked at ---- */
function pyShow(){
  const r=R(); if(!r)return;
  const canon=pyCanon(r);
  /* text that came back out of a save: still this program? */
  if(r.py&&r.py.base===null){
    const p=pyParse(r.py.text);
    r.py.base=(p.ok&&pyCanonOf(p)===canon)?canon:undefined;
  }
  if(!r.py||r.py.base!==canon)r.py={text:pyDoc(r),base:canon,gen:true};
  if(ta.value!==r.py.text||S.owner!==r){
    const same=S.owner===r;
    ta.value=r.py.text; S.owner=r; S.prev=r.py.text;
    S.hist=[]; S.hi=-1; snap(true);
    clearTimeout(S.tCheck); clearTimeout(S.tShow); S.tCheck=S.tShow=0;
    S.err=null; S.shown=false; S.parse=null; S.ro=false;
    if(!same)pane.scrollTop=pane.scrollLeft=0;
  }
  S.map=null;
  snips();
  if(visible()&&!S.busy)check(true); else paint();
}
window.pyShow=pyShow;

/* Read what is in the editor. If it is a program, and not the one the
   blocks hold, the blocks become it. */
function check(now){
  clearTimeout(S.tCheck); S.tCheck=0;
  const r=R();
  if(!r||!r.py||S.owner!==r||S.busy){paint();return;}
  S.busy=true;
  try{
    const canon=pyCanon(r), p=pyParse(ta.value);
    S.parse=p; S.map=null;
    const mine=p.ok?pyCanonOf(p):null;
    /* The game's own listing, unable to be read back as the program it was
       written from: something in there has no Python yet. Typing over it
       would lose that block, so this one is read-only. */
    /* (A 🛑 left outside a loop is no such thing: the text has it, and the
       sentence about it is the one that helps.) */
    S.ro=!!r.py.gen&&mine!==canon&&!(p.err&&p.err.key==="brkAlone");
    ta.readOnly=S.ro;
    if(S.ro){S.err=null;S.shown=false;}
    else if(p.ok){
      S.err=null; S.shown=false; clearTimeout(S.tShow); S.tShow=0;
      if(mine!==canon)commit(r,p);
      else r.py.base=canon;
    }else{
      S.err=p.err;
      if(now||S.shown||SOFT[p.err.key]){S.shown=true;clearTimeout(S.tShow);S.tShow=0;}
      else if(!S.tShow)S.tShow=setTimeout(()=>{S.tShow=0;if(S.err){S.shown=true;paint();}},800);
    }
  }finally{S.busy=false;}
  paint();
}
function commit(r,p){
  const typed=!!S.typing;
  pushUndo();
  r.program=p.program;
  const was=r.routines;
  r.routines={};
  for(const id of ROUTINE_IDS){
    const f=p.routines[id];
    r.routines[id]=f.gift?f:Object.assign({params:f.params.slice(),body:f.body},f.name?{name:f.name}:null);
  }
  if(r.site)planTyped(r,was);                      // the buildings it calls by name (plans.js)
  r.py.base=pyCanon(r); r.py.gen=false;
  selBlock=null; elseSel=null;
  programChanged();
  /* once, ever: say out loud that the two tabs are one program — not in
     a 🐍 Python lesson, which has no Blocks tab to point at */
  if(typed&&!player.pyTyped&&progSize(r)>0&&!ed.classList.contains("pyl")){
    player.pyTyped=true;
    toast("🐍 You typed it — and its block is in 🧩 Blocks now. They are one program.");
  }
}

/* ---- typing ---- */
function snap(force){
  const st={v:ta.value,a:ta.selectionStart,b:ta.selectionEnd}, t=performance.now();
  const top=S.hist[S.hi];
  if(top&&top.v===st.v){top.a=st.a;top.b=st.b;return;}
  /* a run of keystrokes is one step back, not forty */
  if(!force&&top&&S.hi===S.hist.length-1&&S.hi>0&&t-S.lastSnap<600)S.hist[S.hi]=st;
  else{S.hist.length=S.hi+1;S.hist.push(st);if(S.hist.length>200)S.hist.shift();S.hi=S.hist.length-1;}
  S.lastSnap=force?0:t;
}
function unredo(d){
  const i=S.hi+d;
  if(i<0||i>=S.hist.length)return;
  S.hi=i;
  const st=S.hist[i];
  ta.value=st.v; ta.setSelectionRange(st.a,st.b);
  changed(false,true);
}
/* the text is different: note it, colour it, and read it once the typing pauses */
function changed(now,noSnap){
  const r=R(); if(!r||!r.py||S.owner!==r)return;
  r.py.text=ta.value; r.py.gen=false; S.prev=ta.value;
  if(!noSnap)snap(!!now);
  if(now)check(true);
  else{
    clearTimeout(S.tCheck);
    S.tCheck=setTimeout(()=>{S.typing=true;try{check(false);}finally{S.typing=false;}},220);
    paint();
  }
  histKeys();
  if(typeof sgSoon==="function")sgSoon();
}
ta.addEventListener("input",e=>{
  if(S.ro)return;
  let v=ta.value, a=ta.selectionStart;
  /* a phone curls quotes and hardens spaces by itself; Python wants neither */
  const fixed=v.replace(/[“”„]/g,'"').replace(/[‘’]/g,"'").replace(/ /g," ");
  if(fixed!==v){v=fixed;ta.value=v;ta.setSelectionRange(a,a);}
  const it=e&&e.inputType;
  const brk=it==="insertLineBreak"||it==="insertParagraph"||
    (v.length===S.prev.length+1&&v[a-1]==="\n"&&v.slice(0,a-1)+v.slice(a)===S.prev);
  if(brk&&v[a-1]==="\n"){
    /* Enter keeps the line's depth, and goes one deeper after a colon */
    const ls=v.lastIndexOf("\n",a-2)+1, was=v.slice(ls,a-1);
    let ind=/^ */.exec(was)[0];
    if(/:\s*(#.*)?$/.test(was)&&!/^\s*#/.test(was))ind+="    ";
    if(ind)ta.setRangeText(ind,a,a,"end");
  }else if(v[a-1]===":"&&v.length===S.prev.length+1){
    /* `else:` typed inside the if's own lines steps back out to stand under it */
    const ls=v.lastIndexOf("\n",a-1)+1, line=v.slice(ls,a), m=/^( +)(else|elif\b.*):$/.exec(line);
    if(m){
      const above=v.slice(0,ls).split("\n");
      for(let i=above.length-2;i>=0;i--){
        const l=above[i]; if(!l.trim()||/^\s*#/.test(l))continue;
        const d=/^ */.exec(l)[0].length;
        if(d>=m[1].length)continue;
        if(/^\s*(if|elif)\b/.test(l)){ta.setRangeText(l.slice(0,d),ls,ls+m[1].length,"end");
          const c=a-(m[1].length-d);ta.setSelectionRange(c,c);}
        break;
      }
    }
  }
  changed(false);
  reveal(caretLine()); revealX();
});
/* the caret was moved by a tap or an arrow key */
ta.addEventListener("click",revealX);
ta.addEventListener("keyup",e=>{if(/^(Arrow|Home|End|Page)/.test(e.key))revealX();});
ta.addEventListener("beforeinput",e=>{
  if(e.inputType==="historyUndo"){e.preventDefault();unredo(-1);}
  else if(e.inputType==="historyRedo"){e.preventDefault();unredo(1);}
});
ta.addEventListener("keydown",e=>{
  if(S.ro)return;
  const mod=e.metaKey||e.ctrlKey;
  if(e.key==="Tab"){e.preventDefault();shift(e.shiftKey?-1:1);}
  else if(mod&&(e.key==="z"||e.key==="Z")){e.preventDefault();unredo(e.shiftKey?1:-1);}
  else if(mod&&e.key==="y"){e.preventDefault();unredo(1);}
  else if(e.key==="Escape")ta.blur();
  else if(e.key==="Backspace"&&!mod&&!e.altKey&&ta.selectionStart===ta.selectionEnd){
    /* in the spaces at the front of a line, Backspace goes back a whole step */
    const v=ta.value, a=ta.selectionStart, ls=v.lastIndexOf("\n",a-1)+1, lead=v.slice(ls,a);
    if(lead.length&&/^ +$/.test(lead)){
      e.preventDefault();
      const n=lead.length%4||4;
      ta.setRangeText("",a-n,a,"end");
      changed(false);
    }
  }
});
/* push the caret's line (or every selected line) in a step, or pull it out */
function shift(dir){
  const v=ta.value, a=ta.selectionStart, b=ta.selectionEnd;
  const ls=v.lastIndexOf("\n",a-1)+1;
  let le=v.indexOf("\n",Math.max(a,b-(b>a&&v[b-1]==="\n"?1:0))); if(le<0)le=v.length;
  const lines=v.slice(ls,le).split("\n");
  let da=0, db=0;
  const out=lines.map((l,i)=>{
    let d;
    if(dir>0){d=4;l="    "+l;}
    else{d=-Math.min(4,/^ */.exec(l)[0].length);l=l.slice(-d);}
    if(i===0)da=d; db+=d;
    return l;
  });
  ta.setRangeText(out.join("\n"),ls,le,"preserve");
  ta.setSelectionRange(Math.max(ls,a+da),Math.max(ls,b+db));
  changed(true);
}
/* put text where the caret is; `back` leaves the caret that far inside it */
function put(str,back){
  ta.setRangeText(str,ta.selectionStart,ta.selectionEnd,"end");
  if(back){const c=ta.selectionStart-back;ta.setSelectionRange(c,c);}
  changed(false);
}

/* ---- the keys a phone hides ---- */
const SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">';
const IC={
  inn:SVG+'<path d="M4 5v14M9 12h11M15 7l5 5-5 5"/></svg>',
  out:SVG+'<path d="M20 5v14M15 12H4M9 7l-5 5 5 5"/></svg>',
  undo:SVG+'<path d="M8 5L3.5 9.5 8 14"/><path d="M3.5 9.5H14a6 6 0 0 1 0 12h-3"/></svg>',
  redo:SVG+'<path d="M16 5l4.5 4.5L16 14"/><path d="M20.5 9.5H10a6 6 0 0 0 0 12h3"/></svg>'};
const KEYS=[[".","Dot","."],["()","Brackets","( )"],[":","Colon",":"],['""',"Quotes",'" "'],
  ["=","Equals","="],["_","Underscore","_"],["#","Note","#"],
  ["undo","Undo typing",IC.undo],["redo","Redo typing",IC.redo]];
keysEl.innerHTML=KEYS.map(k=>'<button type="button" data-k="'+ESC(k[0]).replace(/"/g,"&quot;")+
  '" aria-label="'+k[1]+'">'+k[2]+'</button>').join("");
function histKeys(){
  /* the row over the phone's keyboard, and the code keyboard's own pair */
  document.querySelectorAll('#pyKeys [data-k="undo"],#pyKb [data-k="undo"]').forEach(u=>{u.disabled=S.hi<=0;});
  document.querySelectorAll('#pyKeys [data-k="redo"],#pyKb [data-k="redo"]').forEach(r=>{r.disabled=S.hi>=S.hist.length-1;});
}
/* A tap on one of these must not take the caret out of the code: the press
   is stopped from moving focus, and the tap does the work. (Not on the
   press — both rows scroll sideways, and a scroll begins with a press.) */
function bar(el,act){
  el.addEventListener("pointerdown",e=>{
    if(!e.target.closest("button"))return;
    S.hadFocus=document.activeElement===ta;
    e.preventDefault();
  });
  el.addEventListener("click",e=>{
    const b=e.target.closest("button"); if(!b||b.disabled||S.ro)return;
    act(b);
    if(S.hadFocus&&document.activeElement!==ta)ta.focus({preventScroll:true});
  });
}
bar(keysEl,b=>{
  const k=b.dataset.k;
  if(k==="undo")unredo(-1);
  else if(k==="redo")unredo(1);
  else if(k==="()"||k==='""')put(k,1);
  else put(k,0);
});

/* ---- the palette, as lines of code ---- */
/* what a chip says — the Python word for its block, short enough for a chip */
function chipWord(t){
  if(PY_ACT[t])return PY_ACT[t].length>16?PY_ACT[t].slice(0,8)+"…()":PY_ACT[t]+"()";
  return {rest:"rest(2)",wait:"wait(1)",build:"build()",tryCode:"try_code(1)",faceNearest:"face_nearest()",
    goNear:"walk_to()",broadcast:"tell()",goTo:"go_to()",say:"say()",repeat:"for range(3)",
    countLoop:"for range(1, 6)",forever:"while True",whileLoop:"while","if":"if",setVar:"x = 5",
    changeVar:"x = x + 1",read:"x = read()",call:"routine_a()",ret:"return",brk:"break",calc:"x = x * 2",
    listNew:"nums = []",listAdd:"append()",listGet:"nums[0]",listSet:"nums[0] = x",listPop:"pop()",eachLoop:"for x in nums"}[t]||t;
}
/* the line a chip writes: the block's own Python, as a new block would have it */
function chipLine(t,fn){
  if(fn&&edSite())return fn+"()";                 // a building of the town, by its name (plans.js)
  if(fn)return toPy([giftCall(fn)],"");          // a ready-made function, by its name (gifts.js)
  const X=pyCtx(), b=newBlock(t);
  if(typeof b.cond==="string"&&!X.conds.has(condBase(b.cond))&&X.conds.size)b.cond=[...X.conds][0];
  if(t==="call"){const d=defsIn(ta.value);b.fn=ROUTINE_IDS.find(id=>d[id])||"A";}
  return toPy([b],"").split("\n")[0];
}
function defsIn(text){
  const d={};
  const r=R();
  text.replace(/^def\s+([A-Za-z_]\w*)/gm,(m,x)=>{
    const own=/^routine_([a-f])$/i.exec(x), id=own?own[1].toUpperCase():ROUTINE_IDS.find(k=>r&&fnName(r,k)===x);
    if(id)d[id]=1;
  });
  return d;
}
function snipTypes(){
  if(edSite())return planTypes();
  if(pyOnBoard()){
    /* a board's own blocks, in the order its palette groups them */
    const allow=(mgState.proj.allowed||CHALLENGE_BLOCKS).filter(t=>DEFS[t]), by={}, order=[];
    for(const t of allow){const c=DEFS[t].cat;if(!by[c]){by[c]=[];order.push(c);}by[c].push(t);}
    return [].concat.apply([],order.map(c=>by[c]));
  }
  const out=[];
  for(const c of CATS)out.push(...catTypes(c));
  return out;
}
function snips(){
  /* at a building site what was built has its chips after the steps, and a function
     of the player's own keeps its place among the rest */
  const site=edSite(), ready=site?planShown().map(L=>planPyName(L)):giftIds(R()), names=site?ready:ready.map(id=>fnPy(R(),id));
  const types=snipTypes(), sig=types.join(",")+"|"+names.join(",")+"|"+(he()?1:0);
  if(sig===S.snipSig)return;
  S.snipSig=sig;
  let h='<button type="button" class="pysk" data-s="out" aria-label="Pull the line out">'+IC.out+'</button>'+
        '<button type="button" class="pysk" data-s="in" aria-label="Push the line in">'+IC.inn+'</button>';
  for(const t of types){
    const d=DEFS[t];
    if(site&&t==="repeat")planShown().forEach((L,i)=>{
      h+='<button type="button" class="pblk c-funcs jb" translate="no" data-s="call" data-fn="'+names[i]+'" aria-label="'+ESC(planLabel(L))+'">'+planIcon(L)+'<code>'+ESC(names[i])+'()</code></button>';});
    if(t==="call"&&ready.length&&!site){
      ready.forEach((id,i)=>{const G=giftOf(routineOf(R(),id));
        h+='<button type="button" class="pblk c-funcs" data-s="call" data-fn="'+id+'" aria-label="'+ESC(G.lbl)+'">'+
          G.em+'<code>'+ESC(names[i])+'()</code></button>';});
      continue;
    }
    /* the block's name is what a screen reader says; the code is what is shown */
    h+='<button type="button" class="pblk c-'+d.cat+'" data-s="'+t+'" aria-label="'+ESC(d.lbl)+'">'+
      d.ic+'<code>'+ESC(chipWord(t))+'</code></button>';
    if(t==="call")h+='<button type="button" class="pblk c-funcs" data-s="def" aria-label="New function">'+
      d.ic+'<code>def</code></button>';
  }
  snipsEl.innerHTML=h;
}
bar(snipsEl,b=>{
  const s=b.dataset.s;
  if(s==="in")shift(1);
  else if(s==="out")shift(-1);
  else if(s==="def")addDef();
  else addLine(chipLine(s,b.dataset.fn));
  if(typeof sfx==="function")sfx("snap");
});
/* A chip's line goes after the line the caret is on — one step deeper if
   that line opens a loop — or onto the caret's line if it is empty. */
function addLine(code){
  const v=ta.value, pos=ta.selectionStart;
  const ls=v.lastIndexOf("\n",pos-1)+1; let le=v.indexOf("\n",pos); if(le<0)le=v.length;
  const line=v.slice(ls,le), ind=/^ */.exec(line)[0];
  let at;
  if(!line.trim()){ta.setRangeText(ind+code,ls,le,"end");at=ls;}
  else{
    const deeper=/:\s*(#.*)?$/.test(line)&&!/^\s*#/.test(line);
    ta.setRangeText("\n"+ind+(deeper?"    ":"")+code,le,le,"end");at=le+1;
  }
  landed(at);
}
/* a new function goes above the main program, under the notes at the top */
function addDef(){
  const d=defsIn(ta.value), free=ROUTINE_IDS.find(k=>!d[k]);
  if(!free)return;
  const id=free.toLowerCase();
  const lines=ta.value.split("\n");
  let i=0, at=0;
  while(i<lines.length&&/^\s*(#.*)?$/.test(lines[i])&&lines[i].trim()){at+=lines[i].length+1;i++;}
  at=Math.min(at,ta.value.length);
  const head="def routine_"+id+"():";
  ta.setRangeText((at>ta.value.length-1&&ta.value.length&&!/\n$/.test(ta.value)?"\n":"")+head+"\n\n",at,at,"end");
  const s=ta.value.indexOf(head,Math.max(0,at-1));
  ta.setSelectionRange(s+head.length,s+head.length);
  landed(s);
}
function landed(at){
  const ln=ta.value.slice(0,at).split("\n").length;
  changed(true);
  reveal(ln); revealX();
  /* show where it went: the same job the new block's pop does in Blocks */
  mNew.style.top=((ln-1)*LH)+"px";
  mNew.classList.remove("go"); void mNew.offsetWidth; mNew.classList.add("go");
}

/* ---- the line the robot is on ---- */
function runMark(){
  mark(mRun,S.run);
  const was=gut.querySelector(".run");
  if(was)was.classList.remove("run");
  if(S.run&&gut.children[S.run-1])gut.children[S.run-1].classList.add("run");
}
setInterval(()=>{
  if(!visible())return;
  const r=R(); let ln=0;
  if(r&&S.owner===r&&r.curUid!=null&&(r.running||(typeof mgState!=="undefined"&&mgState&&mgState.running))){
    /* worked out once for a text, and `false` when the text and the
       blocks do not match — there is no line to point at then */
    if(S.map===null)S.map=(S.parse&&S.parse.ok&&r.py&&r.py.base===pyCanon(r))?pyLineMap(S.parse,r):false;
    ln=(S.map&&(S.map.get(r.curUid)||(r.site&&S.map.get(siteUid(r,u=>S.map.has(u))))))||0;
  }
  if(ln===S.run)return;
  S.run=ln; runMark();
  if(ln&&document.activeElement!==ta)reveal(ln);
},150);

/* ---- the keyboard ----
   A phone keyboard covers the bottom of the screen without making the page
   any shorter, so a sheet pinned to the bottom ends up underneath it.
   visualViewport is the part of the page still in sight: what is missing
   from the bottom of it is the keyboard. */
function kbSet(kb,vh){
  kb=kb>120?Math.round(kb):0;       // a toolbar sliding away is not a keyboard
  if(kb===S.kb)return;
  S.kb=kb;
  ed.style.setProperty("--kb",kb+"px");
  ed.style.setProperty("--kbv",Math.round(vh)+"px");
  ed.classList.toggle("kb",kb>0);
  if(kb&&(scrollX||scrollY))scrollTo(0,0);
  requestAnimationFrame(()=>{reveal(caretLine());say();});
}
function kbSync(){
  if(S.fake)return;                 // a test is holding a keyboard up by hand
  const vv=window.visualViewport;
  if(!vv||document.activeElement!==ta){kbSet(0,innerHeight);return;}
  kbSet(innerHeight-vv.height-vv.offsetTop,vv.height);
}
if(window.visualViewport){
  visualViewport.addEventListener("resize",kbSync);
  visualViewport.addEventListener("scroll",kbSync);
}
/* the sheet stands on the keyboard now, so the page itself must not also
   scroll to "reveal" the field — that pushes the code off the top */
addEventListener("scroll",()=>{if(S.kb&&document.activeElement===ta&&(scrollX||scrollY))scrollTo(0,0);},{passive:true});

/* ---- the code keyboard ----
   On a phone the listing is typed on keys of the game's own (#pyKb), not
   the phone's. The phone's keyboard pushed the whole sheet up to stand on
   it, a strip of the world showed through between the two, the tab bar went
   and the code was squeezed — "it really makes the screen jump" (tomer,
   v268). The field says inputmode="none", so focusing it brings up nothing;
   this keyboard rises from the bottom of the sheet instead, in the place
   the tab bar was, and ▶ and the chips ride up on it. Nothing else moves.

   Six rows, the ones code wants: the symbols a phone buries two layers
   down (a second set behind +−), the digits, three rows of letters, and
   a row of space, the caret and Enter. ( and " close themselves and are
   stepped over, Enter keeps the line's depth, ⌫ in the indent goes back a
   whole step — the rules the phone's keyboard got from the input handler.
   The globe key still hands over to the phone's own keyboard, for a word in Hebrew
   inside a say(""): the old way, kbSync, is all still there for it. */
const OWN=!!(window.matchMedia&&matchMedia("(hover: none) and (pointer: coarse)").matches);
const kbEl=$("pyKb");
const SYMS=[["(",")",":","=",'"',".","_",","],["+","-","*","/","%","<",">","!","[","]"]];
const SYM_NAME={"(":"Open bracket",")":"Close bracket",":":"Colon","=":"Equals",'"':"Quote",".":"Dot",
  "_":"Underscore","%":"Left over","[":"Open square bracket","]":"Close square bracket","+":"Plus","-":"Minus","*":"Times","/":"Divided by","<":"Less than",
  ">":"More than",",":"Comma","!":"Not"};
const KIC={
  shift:SVG+'<path d="M12 4l7.5 8H15v7H9v-7H4.5z"/></svg>',
  bs:SVG+'<path d="M9 5h11v14H9l-6-7z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/></svg>',
  left:SVG+'<path d="M15 5l-7 7 7 7"/></svg>',
  right:SVG+'<path d="M9 5l7 7-7 7"/></svg>',
  nl:SVG+'<path d="M19 5v6a3 3 0 0 1-3 3H5"/><path d="M9 9.5L4.5 14 9 18.5"/></svg>',
  hide:SVG+'<rect x="3" y="4" width="18" height="11" rx="2"/><path d="M7 8h.01M11 8h.01M15 8h.01M8 11.5h8M9 18l3 2.5 3-2.5"/></svg>',
  sys:SVG+'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c-3 3.2-3 13.8 0 17M12 3.5c3 3.2 3 13.8 0 17"/></svg>'};
S.ckb=false; S.sym=0; S.caps=false; S.sys=false; S.hw=false; S.kbAnim=[];
/* the strip of suggestions over the keys ("what comes next", below) */
const SG={el:null,sig:"",list:[],cSig:"",base:[],full:[],t:0};
const kKey=(k,cls,label,html)=>'<button type="button" class="k'+(cls?" "+cls:"")+'" data-k="'+ESC(k).replace(/"/g,"&quot;")+'"'+
  (label?' aria-label="'+label+'"':"")+'>'+(html===undefined?ESC(k):html)+'</button>';
function symRow(){
  /* the first set shares its row with undo and redo; the second needs all of it */
  return SYMS[S.sym].map(c=>kKey(c,"sym",SYM_NAME[c])).join("")+(S.sym?"":
    kKey("undo","fn","Undo typing",IC.undo)+kKey("redo","fn","Redo typing",IC.redo));
}
function kbBuild(){
  if(!kbEl)return;
  const row=(s,cls)=>'<div class="kr'+(cls?" "+cls:"")+'">'+s+'</div>';
  const chars=s=>[...s].map(c=>kKey(c,"ch",null,'<span>'+c+'</span>')).join("");
  kbEl.innerHTML=
    /* the line's own two moves (out a step, in a step) stand still at its
       start, since the chips that had them step aside; the suggestions
       scroll beside them */
    row(kKey("out","fn ind","Pull the line out",IC.out)+kKey("in","fn ind","Push the line in",IC.inn)+
      '<div class="sg-list" id="pySg" role="toolbar" aria-label="Suggestions" translate="no"></div>',"kr-sg")+
    row(symRow(),"kr-sym")+
    row(chars("1234567890"))+
    row(chars("qwertyuiop"))+
    row(chars("asdfghjkl"),"kr-mid")+
    row(kKey("shift","fn w15","Capital letter",KIC.shift)+chars("zxcvbnm")+kKey("bs","fn w15","Delete",KIC.bs))+
    row(kKey("hide","fn","Hide the keyboard",KIC.hide)+kKey("sym","fn w125 t","More symbols","+−")+
      kKey("sys","fn","Phone keyboard",KIC.sys)+kKey("left","fn","Move left",KIC.left)+
      kKey("sp","sp","Space","")+kKey("right","fn","Move right",KIC.right)+kKey("nl","fn w175","New line",KIC.nl));
  histKeys();
}
kbBuild();
SG.el=$("pySg");
/* the symbols row flips between its two sets, and the key that flips it
   says which set it brings */
function symFlip(){
  S.sym=1-S.sym;
  const r=kbEl.querySelector(".kr-sym"); if(r)r.innerHTML=symRow();
  const t=kbEl.querySelector('[data-k="sym"]');
  if(t){t.textContent=S.sym?"(:=":"+−";t.setAttribute("aria-label",S.sym?"Brackets":"More symbols");}
  histKeys();
}
/* one capital, as a phone does it: the next letter, then back */
function capsSet(on){
  S.caps=on;
  kbEl.classList.toggle("caps",on);
  const b=kbEl.querySelector('[data-k="shift"]'); if(b)b.classList.toggle("on",on);
  kbEl.querySelectorAll(".k.ch span").forEach(s=>{const c=s.parentNode.dataset.k;s.textContent=on?c.toUpperCase():c;});
}
const lineEnd=(v,a)=>{const e=v.indexOf("\n",a);return e<0?v.length:e;};
function typeCh(c){
  const v=ta.value, a=ta.selectionStart, b=ta.selectionEnd, next=v[b]||"", prev=v[a-1]||"";
  /* a closer that is already there is stepped over, the way it was opened */
  if(a===b&&(c===")"||c==="]"||c==='"')&&next===c){ta.setSelectionRange(a+1,a+1);revealX();return;}
  /* ( [ and " come as a pair, caret inside, when nothing follows them */
  const open=a===b&&/^[\s)\]:,]?$/.test(next)&&(c==="("||c==="["||(c==='"'&&!/\w/.test(prev)&&
    ((v.slice(v.lastIndexOf("\n",a-1)+1,a).match(/"/g)||[]).length%2===0)));
  ta.setRangeText(open?c+({"(":")","[":"]"}[c]||'"'):c,a,b,"end");
  if(open)ta.setSelectionRange(a+1,a+1);
  ta.dispatchEvent(new InputEvent("input",{inputType:"insertText",data:c}));
}
function newLine(){
  let a=ta.selectionStart, b=ta.selectionEnd;
  const v=ta.value;
  /* Enter with only closers after the caret — move(|) — finishes the line
     rather than breaking the call in two */
  if(a===b){const e=lineEnd(v,a);if(e>a&&/^[)\]"']*:?\s*$/.test(v.slice(a,e)))a=b=e;}
  ta.setRangeText("\n",a,b,"end");
  ta.dispatchEvent(new InputEvent("input",{inputType:"insertLineBreak"}));
}
function backKey(){
  const v=ta.value, a=ta.selectionStart, b=ta.selectionEnd;
  let from=a, to=b;
  if(a===b){
    if(!a)return;
    const lead=v.slice(v.lastIndexOf("\n",a-1)+1,a);
    from=a-1;
    if(lead.length&&/^ +$/.test(lead))from=a-(lead.length%4||4);   // the indent goes back a step
    else if((v[a-1]==="("&&v[a]===")")||(v[a-1]==="["&&v[a]==="]")||(v[a-1]==='"'&&v[a]==='"'))to=a+1;   // an empty pair goes together
  }
  ta.setRangeText("",from,to,"end");
  changed(false); reveal(caretLine()); revealX();
}
function caretBy(d){
  const a=ta.selectionStart, b=ta.selectionEnd;
  const p=a!==b?(d<0?a:b):Math.max(0,Math.min(ta.value.length,a+d));
  ta.setSelectionRange(p,p); reveal(caretLine()); revealX(); sgSoon();
}
const REPEAT={bs:1,left:1,right:1};
/* every key is felt as it goes down, the way a phone's own keyboard ticks
   under the finger (v269, the owner asked for it) — and every step of a
   held ⌫ ‹ › too, since each one takes a letter or moves the caret one */
function kbFeel(){ if(typeof ccFeel==="function")ccFeel("key"); }
function kbPress(k){
  if(S.ro&&k!=="hide")return;
  if(document.activeElement!==ta)ta.focus({preventScroll:true});
  if(k==="undo")unredo(-1);
  else if(k==="redo")unredo(1);
  else if(k==="bs")backKey();
  else if(k==="left")caretBy(-1);
  else if(k==="right")caretBy(1);
  else if(k==="nl")newLine();
  else if(k==="sp")typeCh(" ");
  else if(k==="shift")capsSet(!S.caps);
  else if(k==="sym")symFlip();
  else if(k==="in")shift(1);
  else if(k==="out")shift(-1);
  else if(k==="hide")ta.blur();
  else if(k==="sys"){}   // on the tap, below: the phone shows its keyboard only for a tap
  else{
    typeCh(S.caps&&/^[a-z]$/.test(k)?k.toUpperCase():k);
    if(S.caps)capsSet(false);
  }
}
/* Every point of the keys is a key. A phone's keyboard has no gaps: a
   finger between two keys presses the nearer one. Here the gaps — between
   the keys, between the rows, the half keys at the ends of the middle row
   and the margins, a third of it all — were the keyboard's own background,
   so a press there was a press on nothing: it took the focus out of the
   code, the keys went away, and the next tap landed on whatever had been
   under them (v270, the owner: "sometimes while typing it just
   disappears"). Chromium nudges a touch onto the nearest button by itself,
   so only an exact press (a mouse, in test/python.js) showed it; an
   iPhone's touches land where the finger is. */
function kbKeyAt(t,x,y){
  const own=t&&t.closest&&t.closest(".k");
  if(own)return own;
  let best=null,bd=1e9;
  kbEl.querySelectorAll(".k").forEach(b=>{
    const r=b.getBoundingClientRect();
    const dx=Math.max(r.left-x,0,x-r.right), dy=Math.max(r.top-y,0,y-r.bottom), d=dx*dx+dy*dy;
    if(d<bd){bd=d;best=b;}
  });
  return bd<=16*16?best:null;
}
/* And whatever puts the keys away, the finger that was typing does not land
   on what comes back from under them: for the slide and a moment after, a
   press where the keys stood is let go (▶ and the chips ride down into that
   place, the tab bar is under it). */
const SHIELD_MS=250;
function kbEat(e){
  const sh=S.shield; if(!sh)return;
  const now=performance.now(), click=e.type==="click";
  if(now>(click?S.eat||0:sh.until))return;     // a click only after a press let go
  const p=e.touches&&e.touches[0]||e.changedTouches&&e.changedTouches[0]||e;
  if(!(p.clientX>=sh.l&&p.clientX<=sh.r&&p.clientY>=sh.t&&p.clientY<=sh.b))return;
  if(!click)S.eat=now+700;
  if(e.cancelable)e.preventDefault();
  e.stopPropagation(); e.stopImmediatePropagation();
}
if(kbEl){
  ["pointerdown","mousedown","click"].forEach(t=>window.addEventListener(t,kbEat,true));
  window.addEventListener("touchstart",kbEat,{capture:true,passive:false});
  /* the key is pressed on the press — the finger is still on it, so it
     lights and says itself above the finger — and no press anywhere on the
     keys takes the caret out of the code */
  kbEl.addEventListener("mousedown",e=>e.preventDefault());
  kbEl.addEventListener("pointerdown",e=>{
    e.preventDefault();
    if(kbEl.classList.contains("going"))return;   // on its way down: let it go
    if(e.target.closest("#pySg"))return;          // a suggestion is taken on the tap, below: the strip scrolls
    const b=kbKeyAt(e.target,e.clientX,e.clientY); if(!b||b.disabled)return;
    try{b.setPointerCapture(e.pointerId);}catch(_){}
    b.classList.add("down");
    const k=b.dataset.k;
    kbFeel();
    kbPress(k);
    clearTimeout(S.rpt);
    if(REPEAT[k]){const go=()=>{kbFeel();kbPress(k);S.rpt=setTimeout(go,70);};S.rpt=setTimeout(go,420);}
  });
  const lift=e=>{
    clearTimeout(S.rpt);
    const b=e.target.closest&&e.target.closest(".k");
    if(b)b.classList.remove("down"); else kbEl.querySelectorAll(".k.down").forEach(x=>x.classList.remove("down"));
  };
  kbEl.addEventListener("pointerup",lift);
  kbEl.addEventListener("pointercancel",lift);
  kbEl.addEventListener("lostpointercapture",lift);
  /* no double-tap zoom, no text selection, no callout on a held key. Not
     on the globe key: a phone shows its keyboard only for a tap, and a
     stopped touch is never one */
  kbEl.addEventListener("touchstart",e=>{if(!e.target.closest('.k[data-k="sys"],#pySg'))e.preventDefault();},{passive:false});
  /* a suggestion, on the tap (a drag scrolls the strip) */
  kbEl.addEventListener("click",e=>{
    const b=e.target.closest("#pySg .sg"); if(!b)return;
    sgTake(SG.list[+b.dataset.i]);
  });
  kbEl.addEventListener("contextmenu",e=>e.preventDefault());
  /* the globe key: the phone's keyboard, for this time in the field */
  kbEl.addEventListener("click",e=>{
    const b=e.target.closest('.k[data-k="sys"]'); if(!b||S.ro)return;
    S.sys=true; S.swap=true;
    ckbShow(false);
    ta.setAttribute("inputmode","text");
    ta.blur(); ta.focus();
    S.swap=false;
  });
  /* a keyboard with keys of its own (an iPad's) types, and this one goes */
  ta.addEventListener("keydown",e=>{
    if(S.ckb&&e.isTrusted&&e.key&&e.key.length===1&&!e.metaKey&&!e.ctrlKey){S.hw=true;ckbShow(false);}
  },true);
  if(OWN)ta.setAttribute("inputmode","none");
}
const kbUse=()=>OWN&&!!kbEl&&!S.sys&&!S.hw&&!S.ro;
/* A tap in the empty room under the code is a tap on a new line. The caret
   lands at the end of the last line, so the next word was typed onto the
   end of it — robot.turn_left()for i in range(3): — which is never what a
   finger on the blank part of the editor meant. As Enter would: the depth
   kept, a step deeper after a colon. */
/* Where the finger was is read as it lifts, against the field as it was
   then: the first tap brings the keys up, and in a level the whole listing
   moves up with them before the caret is placed. */
ta.addEventListener("pointerup",e=>{
  S.tapY=e.clientY-ta.getBoundingClientRect().top-PAD; S.tapT=performance.now();
});
function tapBelow(){
  if(!kbUse()||!S.tapT||performance.now()-S.tapT>800)return;
  S.tapT=0;
  const v=ta.value, a=ta.selectionStart;
  if(a!==ta.selectionEnd||a!==v.length||!v.slice(v.lastIndexOf("\n")+1).trim())return;
  if(S.tapY<v.split("\n").length*LH+4)return;
  ta.setRangeText("\n",a,a,"end");
  ta.dispatchEvent(new InputEvent("input",{inputType:"insertLineBreak"}));
}
ta.addEventListener("click",()=>{tapBelow();sgSoon();});
ta.addEventListener("keyup",()=>sgSoon());
/* Up or down. The sheet's rows change at once — the code ends above the
   keys, the tab bar is under them — and the eye is shown the way there:
   the keys rise from the sheet's foot, and the rows that ride on them (▶,
   the chips) rise from where they were. Down is the same, backwards. */
/* ---- what comes next (v274) ----
   The owner: "autocomplete on the keyboard, so the player understands how
   to go on — and make it pretty". A strip of suggestions stands on top of
   the keys, where a phone keeps its own (QuickType). It reads the line the
   caret is on and offers what that line can become, in the code's own
   colours, the part already typed dimmed and the block's colour down each
   one's edge; on an empty line, or after a finished one, it offers what can
   come next. Only what this robot, this level or this lesson accepts
   (snipTypes and pyCtx, the same lists as the chips), so a suggestion is
   never a mistake. A tap writes the line through the same `landed` as a
   chip, and a line that opens a loop opens its body under it.

   With the keys up the chips (#pySnips) step aside: on an empty line the
   strip offers the same lines, and only the ones that fit where the caret
   is. A 🐍 lesson is solved by typing, so there an empty line offers the
   first WORD of each line — robot. / for / if — and the rest comes as the
   word is typed. */
const lineOf=b=>toPy([b],"").split("\n")[0];
function sgCands(){
  const types=snipTypes(), X=pyCtx(), d=defsIn(ta.value), ready=X.ready, site=X.site;
  const sig=types.join(",")+"|"+[...X.conds].join(",")+"|"+[...X.go].join(",")+"|"+[...X.face].join(",")+"|"+
    Object.keys(d).map(id=>id+fnPy(R(),id)).concat(ready.map(g=>g.id+pyReadyName(g)),site?planPieces():[]).join(",");
  if(sig===SG.cSig)return SG;
  const base=[], full=[], seen=new Set();
  const one=(t,code,to,G)=>{
    if(!code||seen.has(code))return;
    seen.add(code);
    const D=DEFS[t]||DEFS.call;
    to.push({code,t,cat:D.cat,ic:G?G.em:D.ic,lbl:G?G.lbl:D.lbl});
  };
  for(const t of types){
    if(!DEFS[t])continue;
    if(site&&t==="build"){one(t,chipLine(t),base);for(const p of planPieces())one(t,'robot.build("'+pyPiece(p)+'")',site&&planPieces()!==PLAN_PIECES?base:full);continue;}
    if(site&&t==="repeat")for(const g of ready)one("call",pyReadyName(g)+"()",base,giftOf(g.f));
    if(t==="call"&&ready.length&&!site){for(const g of ready)one(t,chipLine(t,g.id),base,giftOf(g.f));continue;}
    one(t,chipLine(t),base);
    if(t==="if"||t==="whileLoop")for(const c of X.conds){const b=newBlock(t);b.cond=c;one(t,lineOf(b),full);}
    else if(t==="goNear"||t==="faceNearest")for(const g of (t==="goNear"?X.go:X.face)){const b=newBlock(t);b.opt=g;b.src=null;one(t,lineOf(b),full);}
    else if(t==="call"){
      for(const id of ROUTINE_IDS)if(d[id]){const b=newBlock(t);b.fn=id;one(t,lineOf(b),full);}
      const nx=ROUTINE_IDS.find(id=>!d[id]); if(nx)one(t,"def routine_"+nx.toLowerCase()+"():",full);
    }
  }
  SG.base=base; SG.full=base.concat(full); SG.cSig=sig;
  return SG;
}
/* Damerau-Levenshtein, small: is `a` a slip of `b`? */
function sgSlip(a,b){
  const m=a.length, n=b.length, D=[];
  for(let i=0;i<=m;i++){D[i]=[i];}
  for(let j=0;j<=n;j++)D[0][j]=j;
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++){
    D[i][j]=Math.min(D[i-1][j]+1,D[i][j-1]+1,D[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
    if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])D[i][j]=Math.min(D[i][j],D[i-2][j-2]+1);
  }
  return D[m][n];
}
/* what is still open on a line: ( " and a block's colon */
function sgClose(p){
  let st="", q=false;
  for(const c of p){
    if(c==='"'){q=!q;continue;}
    if(q)continue;
    if(c==="("||c==="[")st=(c==="("?")":"]")+st;
    else if((c===")"||c==="]")&&st)st=st.slice(1);
  }
  let out=(q?'"':"")+st;
  if(/^(for|if|elif|while|def)\b/.test(p)&&!/:\s*$/.test(p))out+=":";
  return out;
}
/* the `else:` an if above is still waiting for, at that if's depth: the
   caret is in the if's body, or on the first line after it */
function sgElse(v,ls,cur){
  const above=v.slice(0,ls).split("\n");
  let deeper=false, sib=false;
  for(let i=above.length-2;i>=0;i--){
    const l=above[i]; if(!l.trim()||/^\s*#/.test(l))continue;
    const d=/^ */.exec(l)[0].length, opener=/^\s*(if|elif)\b.*:\s*(#.*)?$/.test(l);
    if(d>cur){deeper=true;continue;}
    if(d===cur){
      if(opener&&deeper&&!sib)return l.slice(0,d);
      if(/^\s*else\s*:/.test(l))return null;
      sib=true; deeper=false; continue;
    }
    /* the block the caret is in: an if, and already holding a line */
    return opener&&(sib||deeper)?l.slice(0,d):null;
  }
  return null;
}
function sgFind(){
  const v=ta.value, a=ta.selectionStart;
  if(a!==ta.selectionEnd||S.ro)return {mode:"",list:[]};
  const ls=v.lastIndexOf("\n",a-1)+1, le=lineEnd(v,a), line=v.slice(ls,le);
  const ind=/^ */.exec(line)[0], col=a-ls;
  if(!/^[)\]"'\s:]*$/.test(v.slice(a,le)))return {mode:"",list:[]};       // in the middle of a line
  const p=col<=ind.length?"":line.slice(ind.length,col), P=p.toLowerCase();
  const C=sgCands(), lesson=ed.classList.contains("pyl");
  const words=list=>{
    const out=[], had=new Set();
    for(const s of list){
      const m=/^(robot\.|team\.|market\.|for |if |while |def )/.exec(s.code); if(!m||had.has(m[1]))continue;
      had.add(m[1]);
      out.push(Object.assign({},s,{code:m[1],word:1,lbl:{"robot.":"Robot","team.":"Team","market.":"Market"}[m[1]]||s.lbl}));
    }
    return out;
  };
  const els=sgElse(v,ls,ind.length);
  const elseS=els!=null&&DEFS["if"]?[{code:"else:",t:"if",cat:DEFS["if"].cat,ic:DEFS["if"].ic,lbl:"Else",ind:els}]:[];
  /* nothing typed on this line yet: what can start it */
  if(!p.trim()){
    if(line.trim())return {mode:"",list:[]};
    return {mode:"start",list:elseS.concat(lesson?words(C.base):C.base)};
  }
  if(/^#/.test(p))return {mode:"",list:[]};
  const L=[], had=new Set(), put=(s,q)=>{if(had.has(s.code)||s.code.toLowerCase()===P)return;had.add(s.code);L.push(Object.assign({},s,{q}));};
  const all=elseS.concat(C.full);
  /* 1. what this line already begins */
  for(const s of all)if(s.code.toLowerCase().startsWith(P))put(s,{a:0,b:p.length});
  if(!/[.( "]/.test(p)){
    /* 2. a method typed without its robot. in front */
    for(const s of all){const m=/^(robot|team|market)\./.exec(s.code);
      if(m&&s.code.slice(m[0].length).toLowerCase().startsWith(P))put(s,{a:m[0].length,b:m[0].length+p.length});}
    /* 3. a word from the middle of one (left → turn_left) */
    if(p.length>=3)for(const s of all){const i=s.code.toLowerCase().indexOf(P);if(i>0)put(s,{a:i,b:i+p.length});}
  }
  if(!/[( "]/.test(p)){
    /* 4. a slip of the finger (mvoe, robto.mo) */
    const who=/^(robot|team|market)\./.exec(P), Q=who?P.slice(who[0].length):P, k=Q.length>=6?2:1;
    if(!L.length&&Q.length>=3)for(const s of all){
      const c=s.code.toLowerCase(), m=/^(robot|team|market)\./.exec(c), meth=m?c.slice(m[0].length):c;
      /* robot.mvoe and mvoe: the method; robto.mo: the whole */
      if(who?(m&&m[0]===who[0]&&sgSlip(Q,meth.slice(0,Q.length))<=k)
            :(sgSlip(P,c.slice(0,P.length))<=k||(m&&sgSlip(P,meth.slice(0,P.length))<=k)))put(s,null);
    }
  }
  /* 5. a line of their own, finished: what is still open, closed */
  const close=sgClose(p);
  if(!L.length&&close){
    /* in the colour of the block it is (robot.say( → Say, for → Repeat) */
    const head=p.split("(")[0], w0=p.split(/[ .(]/)[0];
    const like=all.find(s=>s.code.startsWith(head+"("))||all.find(s=>s.code.split(/[ .(]/)[0]===w0)||{t:"",cat:"",ic:"",lbl:""};
    put({code:p+close,t:like.t,cat:like.cat,ic:like.ic,lbl:like.lbl,close:1},{a:0,b:p.length});
  }
  if(L.length)return {mode:"line",list:L.slice(0,12)};
  /* a finished line: what can come after it */
  if(/[)\]:]\s*$|^\w+\s*=\s*\S/.test(p)||/^(pass|break|return|from)\b/.test(p))
    return {mode:"next",list:(lesson?words(C.base):C.base)};
  return {mode:"",list:[]};
}
/* a line of code, coloured as the editor colours it, its typed part dim */
function sgHtml(code,q){
  let pos=0, h="";
  for(const [t,c] of segs(code)){
    const s=pos, e=pos+t.length; pos=e;
    const cut=[s,e];
    if(q){ if(q.a>s&&q.a<e)cut.splice(1,0,q.a); if(q.b>s&&q.b<e)cut.splice(cut.length-1,0,q.b); }
    for(let i=0;i<cut.length-1;i++){
      const x=cut[i], y=cut[i+1], dim=q&&x>=q.a&&y<=q.b;
      h+='<span class="y'+(c||"p")+(dim?" d":"")+'">'+ESC(code.slice(x,y))+'</span>';
    }
  }
  return h;
}
/* The likeliest line is also written in the code itself, faint, after the
   caret — where the eyes already are — and the pill under it writes it.
   Only at the end of a line (a bracket that closed itself may follow the
   caret), and only for a line that begins with exactly what was typed, so
   it never stands over a letter. Its type is the code's
   own (the one rule in pyedit.css), so it carries on the line to the pixel. */
const ghost=document.createElement("code");
ghost.id="pyGhost"; ghost.setAttribute("aria-hidden","true"); ghost.setAttribute("translate","no");
$("pyField").appendChild(ghost);
function ghostSet(s){
  let rest="", v=ta.value, a=ta.selectionStart;
  if(s&&S.ckb&&a===ta.selectionEnd){
    const ls=v.lastIndexOf("\n",a-1)+1, le=lineEnd(v,a), ind=/^ */.exec(v.slice(ls,le))[0].length;
    const p=v.slice(ls+ind,a), after=v.slice(a,le);
    /* what is already after the caret (a bracket that closed itself) is
       part of it: the rest goes on after that */
    if(p&&s.code.startsWith(p)&&s.code.slice(p.length).startsWith(after))rest=s.code.slice(p.length+after.length);
    if(rest){ghost.style.top=(PAD+(caretLine()-1)*LH)+"px";ghost.style.left="calc(4px + "+(le-ls)+"ch)";}
  }
  if(ghost.textContent!==rest)ghost.textContent=rest;
  ghost.classList.toggle("on",!!rest);
}
function sgSync(){
  SG.t=0;
  if(!SG.el||!S.ckb){ghostSet(null);return;}
  const f=sgFind(), list=f.list;
  const sig=f.mode+"|"+list.map(s=>s.code+(s.q?s.q.a+"-"+s.q.b:"")).join("|")+"|"+(he()?1:0);
  ghostSet(f.mode==="line"&&list[0]&&list[0].q&&list[0].q.a===0?list[0]:null);
  if(sig===SG.sig)return;
  SG.sig=sig; SG.list=list; SG.mode=f.mode;
  let h=f.mode==="next"&&list.length?'<span class="sg-nl" aria-hidden="true">'+KIC.nl+'</span>':"";
  list.forEach((s,i)=>{
    h+='<button type="button" class="sg'+(i===0?" best":"")+(s.word?" word":"")+'" data-i="'+i+'"'+(s.t?' data-s="'+s.t+'"':"")+
      (s.cat?' style="--cat:var(--c-'+s.cat+')"':"")+(s.lbl?' aria-label="'+ESC(s.lbl)+'"':"")+'>'+
      (s.ic?'<span class="ic">'+s.ic+'</span>':"")+'<code>'+sgHtml(s.code,f.mode==="line"?s.q:null)+'</code></button>';
  });
  SG.el.innerHTML=h;
  SG.el.scrollLeft=0;
  SG.el.classList.toggle("more",SG.el.scrollWidth>SG.el.clientWidth+2);
}
function sgSoon(){ if(!SG.t&&S.ckb)SG.t=requestAnimationFrame(sgSync); }
/* a suggestion taken: the line becomes it, or — after a finished line —
   it goes on a new line under it, one step deeper after a colon */
function sgTake(s){
  if(!s||S.ro)return;
  if(document.activeElement!==ta)ta.focus({preventScroll:true});
  const v=ta.value, a=ta.selectionStart, ls=v.lastIndexOf("\n",a-1)+1, le=lineEnd(v,a), line=v.slice(ls,le);
  let ind=/^ */.exec(line)[0], at=ls;
  if(SG.mode==="next"&&line.trim()){
    if(/:\s*(#.*)?$/.test(line)&&!/^\s*#/.test(line))ind+="    ";
    ta.setRangeText("\n"+ind+s.code,le,le,"end"); at=le+1;
  }else{
    if(s.ind!=null)ind=s.ind;
    ta.setRangeText(ind+s.code,ls,le,"end");
  }
  const end=at+ind.length+s.code.length;
  ta.setSelectionRange(end,end);
  kbFeel();
  if(s.word){changed(false);reveal(caretLine());revealX();}
  else{
    /* a block that holds others opens its first line, unless it has one */
    if(/:$/.test(s.code)){
      const nx=ta.value.slice(end+1,lineEnd(ta.value,end+1));
      if(end>=ta.value.length||/^ */.exec(nx)[0].length<=ind.length||!nx.trim())
        ta.setRangeText("\n"+ind+"    ",end,end,"end");
    }
    landed(at);
  }
  SG.sig=""; sgSoon();
}
function ckbShow(on){
  if(!kbEl||on===S.ckb)return;
  S.ckb=on;
  S.kbAnim.forEach(a=>a.cancel()); S.kbAnim=[];
  /* In a level the board steps aside for the keys (css/academy.css), so the
     whole listing rises into its place; anywhere else the listing stays
     and only what is under it rides up. */
  const desk=ed.classList.contains("acad")&&ed.classList.contains("lv-py");
  const ride=(desk?[tab,$("actionBar")]:[$("actionBar"),snipsEl]).filter(x=>x&&x.offsetParent);
  const y0=ride.map(x=>x.getBoundingClientRect().top);
  const flip=window.ccSizeFlip&&!ed.classList.contains("max")?ccSizeFlip:(f=>f());
  if(!on){
    kbEl.classList.add("going");
    const r=kbEl.getBoundingClientRect(), css0=getComputedStyle(document.documentElement);
    S.shield={l:r.left,r:r.right,t:r.top,b:r.bottom,
      until:performance.now()+(parseFloat(css0.getPropertyValue("--dur-move"))||.28)*1000+SHIELD_MS};
  }else S.shield=null;
  flip(()=>{
    ed.classList.toggle("ckb",on);
    if(on)ed.style.setProperty("--ckb-h",kbEl.offsetHeight+"px");
    if(window.mgFitReset&&!ed.classList.contains("max")){mgFitReset();if(typeof mgDraw==="function")mgDraw();}
  });
  if(!on){capsSet(false);ghostSet(null);} else {SG.sig="";sgSync();}
  const done=()=>{if(!S.ckb)kbEl.classList.remove("going");};
  if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches){done();afterKb();return;}
  const css=getComputedStyle(document.documentElement);
  const o={duration:(parseFloat(css.getPropertyValue("--dur-move"))||.28)*1000,
    easing:css.getPropertyValue("--ease-settle").trim()||"ease-out"};
  const T=v=>"translateY("+v+")";
  const a=kbEl.animate(on?[{transform:T("100%")},{transform:"none"}]:[{transform:"none"},{transform:T("100%")}],o);
  S.kbAnim.push(a);
  a.finished.then(()=>{done();afterKb();},()=>{});
  ride.forEach((x,i)=>{
    if(!x.offsetParent)return;
    const d=y0[i]-x.getBoundingClientRect().top;
    if(Math.abs(d)>1)S.kbAnim.push(x.animate([{transform:T(Math.round(d)+"px")},{transform:"none"}],o));
  });
  /* the chips stepped aside for the strip; they come back in place, softly */
  if(!on&&snipsEl&&snipsEl.offsetParent)S.kbAnim.push(snipsEl.animate([{opacity:0},{opacity:1}],o));
  requestAnimationFrame(()=>{reveal(caretLine());say();});
}
function afterKb(){ if(S.ckb){reveal(caretLine());revealX();} say(); }
ta.addEventListener("focus",()=>{ed.classList.add("typing");histKeys();
  if(kbUse()){ckbShow(true);setTimeout(tapBelow,60);} else{kbSync();setTimeout(kbSync,350);}
  revealX();requestAnimationFrame(revealX);});
ta.addEventListener("blur",()=>{
  if(S.swap)return;                 // the globe key, handing over to the phone's keyboard
  ed.classList.remove("typing");
  ckbShow(false);
  if(S.sys&&OWN){S.sys=false;ta.setAttribute("inputmode","none");}
  kbSync();
  /* stopped typing: read it now, and say what is wrong if anything is */
  if(S.owner===R()&&(S.tCheck||(S.err&&!S.shown)))check(true);
});
/* leaving the tab, or the editor, puts the keyboard away */
document.querySelectorAll("#tabs button").forEach(b=>b.addEventListener("click",()=>{
  if(b.dataset.tab!=="python"&&document.activeElement===ta)ta.blur();}));
new MutationObserver(()=>{if(!ed.classList.contains("open")&&document.activeElement===ta)ta.blur();})
  .observe(ed,{attributes:true,attributeFilter:["class"]});
/* the message sits at whichever edge is clear of its line, and which edge
   that is changes when the code scrolls or the sheet changes size */
pane.addEventListener("scroll",()=>{if(shownErr())say();},{passive:true});
try{new ResizeObserver(()=>{if(shownErr())say();}).observe(pane);}catch(_){}

/* ---- Run ----
   Asked by ▶, ⏭ and the world's own ▶ before they start anything. With the
   code (or the board it runs on) in front of the player, a mistake in what
   they typed is answered — not skipped past to run the older blocks, which
   would look exactly like "my change did nothing". On the Blocks tab the
   blocks are what is on screen, and they run. */
window.pyHold=function(){
  const r=R();
  if(!r||!r.py||!ed.classList.contains("open")||$("blocksTab").style.display!=="none")return false;
  /* a lesson or a level is one screen of blocks (academy.js), unless its 🐍
     has swapped them for this listing */
  if(ed.classList.contains("acad")&&!ed.classList.contains("lv-py"))return false;
  if(S.owner!==r||r.py.base!==pyCanon(r))return false;
  if(S.tCheck)check(true);                       // a line typed a moment ago still counts
  const p=pyParse(ta.value);
  if(p.ok)return false;
  if(typeof setTab==="function")setTab("python");
  S.err=p.err; S.shown=true;
  paint(); goTo(p.err);
  if(typeof sfx==="function")sfx("no");
  if(typeof ccFeel==="function")ccFeel("error");
  return true;
};

/* ---- what was typed is kept ----
   A listing written by the game can always be written again, so only text
   the player has touched is worth saving: their spacing and their notes.
   It comes back as `base:null` — "check me" — and pyShow keeps it only if
   it still reads as the very program the blocks hold. */
window.pyKept=function(r){
  return (r&&r.py&&!r.py.gen&&typeof r.py.text==="string"&&r.py.text.length<=6000)?r.py.text:undefined;
};
window.pyRestore=function(r,text){
  if(r&&typeof text==="string"&&text.length<=6000)r.py={text,base:null,gen:false};
};
/* a level's text lives beside its program, under the same id */
window.pyStash=function(id,r){
  if(!player.projPy)player.projPy={};
  const t=pyKept(r);
  if(t===undefined)delete player.projPy[id]; else player.projPy[id]=t;
};
window.pyUnstash=function(id,r){
  if(player.projPy&&typeof player.projPy[id]==="string")pyRestore(r,player.projPy[id]);
};

/* for test/python.js, and nothing else */
window.CC_PY={state:S,check,kb(k,vh){S.fake=k>0;kbSet(k,vh);},snips:()=>{S.snipSig="";snips();},
  type(text){ta.value=text;ta.setSelectionRange(text.length,text.length);changed(true);},
  /* what the strip over the keys offers now (test/python.js) */
  sg(){SG.sig="";sgSync();return {mode:S.ckb?SG.mode:"",list:S.ckb?SG.list.map(s=>s.code):[]};}};
})();
