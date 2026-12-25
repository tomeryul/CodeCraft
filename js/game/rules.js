"use strict";
/* =====================================================================
   📜 Rules — the same program, said as short rules, and written there
   ---------------------------------------------------------------------
   A world robot's program, said as a few lines of "when … → do …", the
   way a child would explain it:

        ♾️ Again and again
        Always            →  🚶 tree   🪓 Chop
        When bag full 🎒  →  🚶 market  💰 Sell All

   Each rule is one line, so a whole program fits the half sheet with the
   world still in view above it (it was a third of it in 🧩 Blocks). A tap
   OPENS the rule where it stands: its blocks, the real ones, with the same
   ＋ seams, pickers, drag and undo as 🧩 Blocks — renderList draws them —
   and the other rules stay one line each. The question an If asks is a
   chip on the open rule's head; 🗑 takes the rule out and leaves the rest
   of the chain; "＋ New rule" adds an "Otherwise, when …" at the end.

   There is still one program, one interpreter and one save format. Rules
   are only a way of drawing that program: nothing here keeps a copy of it,
   and a rule is found again after every change by the uids of its blocks.

   How a program becomes rules:
     - its top-level loops are the sections (♾️ again and again, 🔁 n
       times, 🔄 while …); the blocks before the first loop are "First",
       the ones after are "Then" — and after a ♾️ that never ends, the
       section says those blocks never run;
     - inside a section, a row of plain blocks is one "Always" rule, and
       an ❓ If is a "When" rule. Its Else is "Otherwise", or "Otherwise,
       when" if the Else holds nothing but another If — the elif chain;
     - an If whose only content is another If (with no Else on either)
       is one rule with both questions: "When A and B";
     - the same block twice in a row is one chip with ×2;
     - a loop inside a section that holds rules of its own (an If, or a
       loop that does, or more than two chips' worth of blocks) is a
       section inside the section: its pill, and its rules a step in,
       on a rail in the loop's colour (rlSub). Before v249 it was one
       group chip holding the lot, and a ×y loop round an If and its
       Else filled the screen as one box;
     - any other loop or If INSIDE a rule's actions is a group chip, with
       its own blocks inside it, so nothing is ever left out.
   Every rule also says where its blocks live (`ed`): a whole list — an
   If's body, the last If's Else — or, for "Always", a run of one list
   from its first block to its last. The rule that holds the block
   running now is marked, live, from updateExecHighlight in loop.js.
   ===================================================================== */
const RL_LOOP={forever:1,repeat:1,whileLoop:1,countLoop:1,eachLoop:1};
/* every block uid at any depth */
function rlUids(list,out){
  out=out||[];
  for(const b of list||[]){ out.push(b.uid); rlUids(b.body,out); rlUids(b.els,out); }
  return out;
}
/* the sections of one program (or routine body) */
function rulesSections(prog){
  const segs=[]; let run=[];
  for(const b of prog||[]){
    if(RL_LOOP[b.t]){ if(run.length){segs.push({run});run=[];} segs.push({loop:b}); }
    else run.push(b);
  }
  if(run.length)segs.push({run});
  const out=[];
  let endless=false;
  segs.forEach((g,i)=>{
    if(g.loop){
      out.push({k:g.loop.t,b:g.loop,rules:rulesOf(g.loop.body||[],{owner:g.loop.uid,which:"body"}),uid:g.loop.uid,dead:endless});
      if(g.loop.t==="forever")endless=true;
    }else{
      const k=segs.length===1?"once":(i===0?"first":"then");
      out.push({k,rules:rulesOf(g.run,{owner:null,which:null}),dead:endless});
    }
  });
  return out;
}
/* the rules of one list of blocks. `own` names that list — the block it
   belongs to and which of its lists, or null for the program itself — so
   an open rule can draw and change its blocks where they are */
function rulesOf(list,own){
  own=own||{owner:null,which:null};
  const out=[]; let acts=[];
  const flush=()=>{
    if(!acts.length)return;
    out.push({when:{k:"always"},did:rlItems(acts),uids:rlUids(acts),at:acts[0].uid,
      ed:{k:"run",owner:own.owner,which:own.which,first:acts[0].uid,last:acts[acts.length-1].uid}});
    acts=[];
  };
  for(const b of list){
    if(b.t==="if"){ flush(); rlChain(b,"if",out,null); }
    else if(rlSub(b)){
      flush();
      out.push({sub:true,k:b.t,b,uid:b.uid,rules:rulesOf(b.body||[],{owner:b.uid,which:"body"})});
    }
    else acts.push(b);
  }
  flush();
  return out;
}
/* a loop that reads better as a section of its own than as one chip: it
   asks a question, holds a loop that does, or does more than two things.
   "🔁 ×3 🪓" stays a chip. */
function rlSub(b){
  if(!RL_LOOP[b.t])return false;
  const body=b.body||[];
  return body.some(x=>x.t==="if"||rlSub(x))||rlItems(body).length>2;
}
/* every rule of a list of rules, the ones inside its inner sections too */
function rlFlat(rules,out){
  out=out||[];
  for(const x of rules)if(x.sub)rlFlat(x.rules,out); else out.push(x);
  return out;
}
/* `par` is the If whose Else holds this one (an "Otherwise, when") */
function rlChain(b,k,out,par){
  /* "When A and B": an If with no Else whose whole body is one more If
     with no Else asks both questions before doing anything */
  const conds=[b.cond], uids=[b.uid], ifs=[b.uid];
  let body=b.body||[], cur=b;
  /* (an "or" stays by itself: "A or B and C" could be read two ways) */
  while(!(cur.els&&cur.els.length)&&body.length===1&&body[0].t==="if"&&!(body[0].els&&body[0].els.length)
        &&condJoin(cur.cond)!=="or"&&condJoin(body[0].cond)!=="or"){
    cur=body[0]; conds.push(cur.cond); uids.push(cur.uid); ifs.push(cur.uid); body=cur.body||[];
  }
  out.push({when:{k,conds},did:rlItems(body),uids:uids.concat(rlUids(body)),at:b.uid,ifs,
    ed:{k:"list",owner:cur.uid,which:"body"},head:b.uid,par:par?par.uid:null});
  const els=b.els||[];
  if(els.length===1&&els[0].t==="if")rlChain(els[0],"elif",out,b);
  else if(els.length)out.push({when:{k:"else"},did:rlItems(els),uids:rlUids(els),at:els[0].uid,
    ed:{k:"list",owner:b.uid,which:"els"},head:b.uid});
}
/* what a rule does, as chips; the same block twice in a row is one chip ×2 */
function rlSig(b){ const c=Object.assign({},b); delete c.uid; return JSON.stringify(c); }
function rlItems(list){
  const out=[];
  for(const b of list||[]){
    if(b.body){
      out.push({k:"grp",b,items:rlItems(b.body),els:b.t==="if"?rlItems(b.els||[]):null});
      continue;
    }
    const sig=rlSig(b), last=out[out.length-1];
    if(last&&last.k==="act"&&last.sig===sig){ last.n++; continue; }
    out.push({k:"act",b,sig,n:1});
  }
  return out;
}

/* ---------------- drawing ---------------- */
/* Every word a chip shows is a text node of its own, so the Hebrew layer
   can match it whole (CLAUDE.md: "Hebrew matches WHOLE text nodes"). A
   player's own names (variables, functions) and numbers are in .mono,
   which it never touches. */
const rlT=t=>'<span>'+esc(t)+'</span>';
const rlEm=e=>'<span class="rl-em" aria-hidden="true">'+e+'</span>';
const rlCode=t=>'<span class="mono">'+esc(String(t))+'</span>';
const rlSay=v=>!v?"0":v.k==="var"?v.name:v.k==="str"?'"'+String(v.s).slice(0,14)+'"':String(v.n);
function rlVal(v){
  if(!v)return rlCode(0);
  if(v.k==="var")return rlEm("📦")+rlCode(v.name);
  if(v.k==="str")return rlCode('"'+String(v.s).slice(0,14)+'"');
  return rlCode(v.n);
}
function rlCond(c){
  if(condJoin(c))return rlConds(condParts(c),condJoin(c));
  if(c&&typeof c==="object"){
    const rv=c.val, right=(rv&&typeof rv==="object"&&rv.k==="var")?rv.name:condNum(c);
    return '<span class="rl-c">'+rlCode(c.var+" "+opLbl(c.op)+" "+right)+'</span>';
  }
  const neg=condNeg(c);
  return '<span class="rl-c">'+(neg?'<span class="rl-not">not</span>':'')+rlT(condLbl(c))+'</span>';
}
const rlJoin=w=>'<span class="rl-and">'+w+'</span>';
function rlConds(cs,w){ return cs.map(rlCond).join(rlJoin(w)); }
/* how far a 🔢 Count goes, and what an 📋 For Each goes over */
const rlTo=b=>rlCode(b.name+" 1→"+(b.to&&typeof b.to==="object"?(b.to.k==="var"?b.to.name:b.to.n):b.to|0));
const rlEach=b=>rlCode(b.name)+rlT("in")+rlEm("📋")+rlCode(b.list);
function rlActInner(b){
  const d=DEFS[b.t]||{ic:"❓",lbl:b.t};
  if(b.t==="goNear"||b.t==="faceNearest"){
    if(b.src)return rlEm(d.ic)+rlEm("📦")+rlCode(b.src);
    return rlEm(d.ic)+rlEm(TGT_EM[b.opt]||"❓")+rlT(b.opt);
  }
  if(b.t==="setVar")return rlEm(d.ic)+rlCode(b.name+" = "+rlSay(b.val));
  if(b.t==="changeVar"){
    const by=(b.n&&typeof b.n==="object")?rlVal(b.n):rlCode((numOf(b.n)<0?"":"+")+numOf(b.n));
    return rlEm(d.ic)+rlCode(b.name)+by;
  }
  if(b.t==="read")return rlEm(d.ic)+rlCode(b.name+" =")+rlT(READ_LBL[b.src]||b.src)+
    (b.src==="dist"?rlEm(TGT_EM[b.opt]||"❓"):b.src==="len"?rlCode(b.opt):PY_READ_OF[b.src]?rlEm((RES[b.opt]||RES.wood).em):"");
  if(b.t==="calc")return rlEm(d.ic)+rlCode(b.name+" = "+rlSay(b.a)+" "+(CALC_LBL[b.op]||b.op)+" "+rlSay(b.b));
  if(LIST_BLOCKS.indexOf(b.t)>=0){
    const at=v=>"["+(v&&v.k==="var"?v.name:(v&&v.n)||0)+"]";
    return rlEm(d.ic)+
      (b.t==="listGet"?rlCode(b.name+" = "+b.list+at(b.at)):
       b.t==="listSet"?rlCode(b.list+at(b.at)+" = "+rlSay(b.val)):
       b.t==="listAdd"?rlCode(b.list+" + "+rlSay(b.val)):
       b.t==="listPop"?rlCode(b.name+" = "+b.list+(b.end==="first"?"[0]":"[-1]")):rlCode(b.list+" = []"));
  }
  if(b.t==="say"||b.t==="tryCode")return rlEm(d.ic)+rlVal(b.val);
  if(b.t==="call"){ const G=giftOf(routineOf(R(),b.fn||"A")); return G?giftName(G):rlEm(d.ic)+rlCode(fnName(R(),b.fn||"A")); }
  if(b.t==="build"&&isPiece(b.opt))return rlEm(d.ic)+planPieceHTML(b.opt);
  if(b.t==="build")return rlEm(d.ic)+rlT(d.lbl)+rlEm((BUILD_LBL[b.opt]||"").split(" ")[0]||"");
  if(b.t==="broadcast"||b.t==="goTo")return rlEm(d.ic)+rlT(d.lbl)+rlEm(RADIO_EM[b.opt]||"📻");
  return rlEm(d.ic)+rlT(d.lbl);
}
function rlChips(items){
  return items.map(it=>{
    const cat=(DEFS[it.b.t]||{}).cat||"basic";
    if(it.k==="act")
      return '<span class="rl-chip c-'+cat+'">'+rlActInner(it.b)+(it.n>1?'<span class="rl-n">×'+it.n+'</span>':'')+'</span>';
    /* a loop or an If inside a rule: its header, then its own chips */
    const b=it.b, d=DEFS[b.t]||{ic:"❓",lbl:b.t};
    let head=rlEm(d.ic);
    if(b.t==="repeat")head+=b.src?rlCode("×"+b.src):rlCode("×"+b.n);
    else if(b.t==="forever")head+=rlT(d.lbl);
    else if(b.t==="countLoop")head+=rlTo(b);
    else if(b.t==="eachLoop")head+=rlEach(b);
    else if(b.t==="whileLoop"||b.t==="if")head+=rlT(d.lbl)+rlCond(b.cond);
    let h='<span class="rl-grp c-'+(d.cat||"loops")+'"><span class="rl-gh">'+head+'</span><span class="rl-gb">'+
      (it.items.length?rlChips(it.items):rlT("nothing"))+'</span>';
    if(it.els&&it.els.length)h+='<span class="rl-gh rl-ge">'+rlT("Otherwise")+'</span><span class="rl-gb">'+rlChips(it.els)+'</span>';
    return h+'</span>';
  }).join("");
}
/* WHEN. On an open rule each question is a chip that opens the questions
   as pictures (world-editor.js wedChoose), the way an If's chip does in
   🧩 Blocks — the block that asks it is data-if */
function rlWhen(w,open,ifs){
  if(w.k==="always")return '<span class="rl-when k-always">'+rlT("Always")+'</span>';
  if(w.k==="else")return '<span class="rl-when k-else">'+rlT("Otherwise")+'</span>';
  const cs=w.conds.map((c,i)=>condParts(c).map((q,n)=>{
    const h=rlCond(q);
    if(!open||!ifs)return h;
    return '<button type="button" class="rl-cb" data-if="'+ifs[i]+'" data-i="'+n+'">'+h+'</button>';
  }).join(rlJoin(condJoin(c)))).join(rlJoin("and"));
  return '<span class="rl-when k-'+w.k+'">'+rlT(w.k==="elif"?"Otherwise, when":"When")+cs+'</span>';
}
const RL_HEAD={once:["▶️","Once, from the top"],first:["▶️","First"],then:["⏭","Then"],
  forever:["♾️","Again and again"],repeat:["🔁",null],whileLoop:["🔄","While"],countLoop:["🔢","Count"],eachLoop:["🔂","For Each"]};
function rlPill(s){
  const h=RL_HEAD[s.k]||["▶️",""];
  let t=rlEm(h[0]);
  if(s.k==="repeat")t+=s.b.src?rlCode("×"+s.b.src):rlT(s.b.n+" times");
  else if(s.k==="whileLoop")t+=rlT(h[1])+rlCond(s.b.cond);
  else if(s.k==="countLoop")t+=rlT(h[1])+rlTo(s.b);
  else if(s.k==="eachLoop")t+=rlT(h[1])+rlEach(s.b);
  else t+=rlT(h[1]);
  return t;
}
function rlHead(s){
  const t=rlPill(s);
  let sub="";
  if(s.dead)sub='<div class="rl-dead">'+rlT("These never run: the ♾️ loop above never ends.")+'</div>';
  else if(s.k==="forever"||s.k==="repeat"||s.k==="whileLoop"||s.k==="countLoop"||s.k==="eachLoop")
    sub='<div class="rl-sub">'+rlT("Every round, from the top rule down.")+'</div>';
  return '<div class="rl-sec k-'+s.k+(s.dead?" dead":"")+'"'+(s.uid!=null?' data-uid="'+s.uid+'"':'')+'><div class="rl-st">'+t+'</div>'+sub+'</div>';
}
/* One rule. Shut, it is one button: WHEN → what it does, and a chevron.
   Open, its head is WHEN with its questions as chips, 🗑 and the chevron,
   and its blocks are drawn under it by rulesRender (rlBody). */
function rlRule(r,tgt,open){
  const at=' data-at="'+r.at+'" data-uids="'+r.uids.join(",")+'" data-tgt="'+tgt+'"';
  if(open)
    return '<div class="rl open"'+at+'><div class="rl-top">'+rlWhen(r.when,true,r.ifs)+
      '<span class="rl-sp"></span>'+
      '<button type="button" class="rl-del" aria-label="Delete this rule">🗑</button>'+
      '<button type="button" class="rl-x" aria-expanded="true" aria-label="Close this rule"><span class="rl-chev" aria-hidden="true"></span></button>'+
      '</div></div>';
  /* the arrow and what it does go together: when they do not fit beside
     WHEN they go under it as one piece (world-editor.css) */
  return '<div class="rl"'+at+'><button type="button" class="rl-head" aria-expanded="false">'+
    rlWhen(r.when,false)+
    '<span class="rl-then"><span class="rl-arr" aria-hidden="true">→</span>'+
    '<span class="rl-do">'+(r.did.length?rlChips(r.did):rlT("nothing"))+'</span></span>'+
    '<span class="rl-chev" aria-hidden="true"></span></button></div>';
}
function rlRules(rules,tgt){
  if(!rules.length)return '<div class="rl-none">'+rlT("Nothing inside yet.")+'</div>';
  const P=rulesPick;
  return rules.map(r=>r.sub?rlIn(r,tgt):rlRule(r,tgt,!!P&&P.tgt===tgt&&P.r.at===r.at)).join("");
}
/* a section inside a section: the loop's pill, and its rules a step in on
   a rail in the loop's colour — the way a loop's blocks hang in 🧩 Blocks */
function rlIn(s,tgt){
  return '<div class="rl-in k-'+s.k+'" data-uid="'+s.uid+'">'+
    '<div class="rl-sec k-'+s.k+'"><div class="rl-st">'+rlPill(s)+'</div></div>'+
    '<div class="rl-ib">'+rlRules(s.rules,tgt)+'</div></div>';
}

/* ---------------- which rule is open ----------------
   Found again after every change by its blocks, never kept as an object:
   an undo replaces every array in the program. The rule that holds the
   block just added wins (a ＋ inside it, or a new If that split a row of
   blocks), then the one that starts with the same block, then the one
   that shares most of its blocks. */
let rulesOpenK=null;     // {tgt, at, uids:Set}
let rulesPick=null;      // the open rule as drawn: {r, tgt}
function rlAll(r){
  const out=[];
  const add=(list,tgt)=>rulesSections(list).forEach(s=>rlFlat(s.rules).forEach(x=>out.push({r:x,tgt})));
  add(r.program,"main");
  for(const id of ROUTINE_IDS){ const f=routineOf(r,id); if(f.body.length)add(f.body,id); }
  return out;
}
function rlFind(r){
  const K=rulesOpenK; if(!K||!r)return null;
  const all=rlAll(r).filter(x=>x.tgt===K.tgt);
  const has=(x,u)=>u!=null&&x.r.uids.indexOf(u)>=0;
  if(typeof lastAdded!=="undefined"&&lastAdded!=null){ const x=all.find(x=>has(x,lastAdded)); if(x)return x; }
  let x=all.find(x=>x.r.at===K.at); if(x)return x;
  let best=null, n=0;
  for(const y of all){ const m=y.r.uids.filter(u=>K.uids.has(u)).length; if(m>n){n=m;best=y;} }
  return best;
}

/* the whole tab for the robot being edited */
function rulesHTML(r){
  if(!r||!(r.program&&r.program.length))
    return '<div class="rl-empty"><div class="rl-ei" aria-hidden="true">📜</div>'+
      '<div>'+rlT("No program yet.")+'</div>'+
      '<div class="rl-es">'+rlT("Start with a rule, or write it in 🧩 Blocks.")+'</div>'+
      '<div class="rl-ebtns"><button type="button" class="rl-add" id="rulesFirst"><span class="rl-ap" aria-hidden="true">＋</span>'+rlT("New rule")+'</button>'+
      '<button type="button" class="rl-go" id="rulesToBlocks">'+rlT("🧩 Blocks")+'</button></div></div>';
  let h='';
  const secs=rulesSections(r.program);
  secs.forEach((s,i)=>{
    h+='<div class="rl-part">'+rlHead(s)+rlRules(s.rules,"main");
    /* a new rule goes at the end of the last section that runs */
    if(i===rlAddSec(secs))h+='<button type="button" class="rl-add"><span class="rl-ap" aria-hidden="true">＋</span>'+rlT("New rule")+'</button>';
    h+='</div>';
  });
  for(const id of ROUTINE_IDS){
    const f=routineOf(r,id);
    if(!f.body.length)continue;
    h+='<div class="rl-part rl-fn" data-fn="'+id+'"><div class="rl-sec"><div class="rl-st">'+rlEm("🔧")+rlCode(fnLabel(r,id))+'</div></div>';
    const fs=rulesSections(f.body);
    for(const s of fs){
      if(fs.length>1)h+=rlHead(s);
      h+=rlRules(s.rules,id);
    }
    h+='</div>';
  }
  return h;
}
function rlAddSec(secs){
  for(let i=secs.length-1;i>=0;i--)if(!secs[i].dead)return i;
  return secs.length-1;
}

/* the open rule's blocks: the editor's own rows (editor.js renderList),
   with its ＋ seams, its pickers and its drag. "Always" is a run of one
   list, so only that run is drawn, and its last ＋ adds to the end of it. */
function rlBody(card,x){
  const ed=x.r.ed, L=wedListOf(ed.owner,ed.which); if(!L)return;
  const body=document.createElement("div"); body.className="rl-body";
  const nest=document.createElement("div"); nest.className="nest k-"+x.r.when.k;
  if(ed.k==="run"){
    const from=L.findIndex(b=>b.uid===ed.first), to=L.findIndex(b=>b.uid===ed.last)+1;
    if(from<0||to<=from)return;
    renderList(L,nest,ed.owner,ed.which,{from,to});
  }else renderList(L,nest,ed.owner,ed.which);
  body.appendChild(nest); card.appendChild(body);
}

let rulesSig="", rulesFresh=false;
function rulesShown(){ const t=$("rulesTab"); return !!(t&&t.style.display!=="none"&&$("editor").classList.contains("open")); }
/* a rule is open on screen: the map may ring where its 🚶 Walk To goes */
function rulesEditing(){ return rulesShown()&&!!rulesOpenK; }
function rulesRender(force){
  const el=$("rulesEl"); if(!el)return;
  if(typeof mgState!=="undefined"&&mgState)return;      // the world's only
  rulesBarHome();
  const r=R();
  if(rulesOpenK&&rulesOpenK.tgt!==edTarget)rulesOpenK=null;   // another routine was picked in 🧩 Blocks
  rulesPick=rlFind(r);
  if(!rulesPick)rulesOpenK=null;
  else rulesOpenK={tgt:rulesPick.tgt,at:rulesPick.r.at,uids:new Set(rulesPick.r.uids)};
  /* a block chosen in 🧩 Blocks is not "this block" here unless it is in
     the open rule; the bar under it would act on something out of sight */
  if(rulesShown()&&(selBlock||elseSel)){
    const u=(selBlock||elseSel).uid;
    if(!rulesPick||rulesPick.r.uids.indexOf(u)<0){ selBlock=null; elseSel=null; updateSelUI(); }
  }
  const sig=r?JSON.stringify([selRobot,edTarget,r.program,r.routines,rulesOpenK&&[rulesOpenK.tgt,rulesOpenK.at],
    selBlock&&selBlock.uid,elseSel&&elseSel.uid,typeof lastAdded!=="undefined"?lastAdded:0]):"";
  if(!force&&sig===rulesSig&&el.childNodes.length)return;   // unchanged: nothing to rebuild
  rulesSig=sig;
  el.innerHTML=rulesHTML(r);
  const go=$("rulesToBlocks"); if(go)go.addEventListener("click",()=>setTab("blocks"));
  el.querySelectorAll(".rl-add").forEach(b=>b.addEventListener("click",rulesAdd));
  el.querySelectorAll(".rl-head").forEach(b=>b.addEventListener("click",()=>rulesOpenRule(b.closest(".rl"))));
  const card=el.querySelector(".rl.open");
  if(card&&rulesPick){
    rlBody(card,rulesPick);
    if(rulesFresh){ card.classList.add("fresh"); rulesFresh=false; }
    card.querySelector(".rl-x").addEventListener("click",rulesClose);
    card.querySelector(".rl-del").addEventListener("click",()=>rulesDelete(rulesPick.r));
    card.querySelectorAll(".rl-cb").forEach(b=>b.addEventListener("click",e=>{
      e.stopPropagation();
      const blk=byUid(curList(),+b.dataset.if); if(!blk)return;
      if(isCmp(condAt(blk,+b.dataset.i))){ rulesToBlocks(blk.uid); return; }   // x > 3: its parts are in 🧩 Blocks
      if(typeof wedChoose==="function")wedChoose(blk,"cond",b);
    }));
  }
  if(r)rulesExec(r,true);
}
/* the program changed, or another robot was picked: redraw if on screen */
function rulesSync(){ if(rulesShown())rulesRender(); }

/* ---------------- open, shut, add, take out ---------------- */
function rulesOpenRule(card){
  if(!card)return;
  const tgt=card.dataset.tgt||"main", at=+card.dataset.at;
  if(typeof wedPickIsOpen==="function"&&wedPickIsOpen())wedPickClose();
  if(edTarget!==tgt){ edTarget=tgt; renderRoutineTabs(); }
  rulesOpenK={tgt,at,uids:new Set(card.dataset.uids.split(",").map(Number))};
  selBlock=null; elseSel=null; rulesFresh=true;
  if(typeof sfx==="function")sfx("tap");
  renderProgram(); updateSelUI();
  const open=$("rulesEl").querySelector(".rl.open");
  if(open&&open.scrollIntoView)open.scrollIntoView({block:"nearest"});
}
function rulesClose(){
  rulesOpenK=null; selBlock=null; elseSel=null;
  if(typeof wedPickIsOpen==="function"&&wedPickIsOpen())wedPickClose();
  if(typeof sfx==="function")sfx("back");
  renderProgram(); updateSelUI();
}
/* ＋ New rule: an "Otherwise, when …" at the end of the last section that
   runs — before its "Otherwise", if it has one, which still comes last.
   With no If there yet it is a "When …" after the blocks; with no program
   at all, the first rule of a ♾️ loop, since a rule is asked again and
   again. Its question is asked at once, as pictures, the way a new If
   from the palette asks it (world-editor.js wedAdded). */
function rulesAdd(){
  const r=R();
  if(edTarget!=="main"){ edTarget="main"; renderRoutineTabs(); }
  pushUndo();
  const nb=newBlock("if");
  if(!r.program.length){ const f=newBlock("forever"); f.body.push(nb); r.program.push(f); }
  else{
    const secs=rulesSections(r.program), s=secs[rlAddSec(secs)];
    const lb=s&&s.uid!=null?byUid(r.program,s.uid):null;
    const list=lb?(lb.body=lb.body||[]):r.program;
    const last=list[list.length-1];
    if(last&&last.t==="if"){
      let h=last;
      while(h.els&&h.els.length===1&&h.els[0].t==="if")h=h.els[0];
      if(h.els&&h.els.length)nb.els=h.els;
      h.els=[nb];
    }else list.push(nb);
  }
  lastAdded=nb.uid;
  rulesOpenK={tgt:"main",at:nb.uid,uids:new Set([nb.uid])};
  selBlock=null; elseSel=null; rulesFresh=true;
  if(typeof sfx==="function")sfx("snap");
  programChanged();
  if(!rulesShown())setTab("rules");
  if(typeof wedPickOpen==="function")wedPickOpen("cond",nb,true);
}
/* 🗑 takes the rule out and keeps the rest of its chain: the next
   "Otherwise, when" moves up into its place, and the blocks of a last
   "Otherwise" whose "When" went become an "Always". Undo brings it back. */
function rulesDelete(rule){
  const L=curList();
  if(typeof wedPickIsOpen==="function"&&wedPickIsOpen())wedPickClose();
  pushUndo();
  const k=rule.when.k;
  if(k==="always"){
    const list=wedListOf(rule.ed.owner,rule.ed.which);
    if(list){
      const from=list.findIndex(b=>b.uid===rule.ed.first), to=list.findIndex(b=>b.uid===rule.ed.last)+1;
      if(from>=0&&to>from)list.splice(from,to-from);
    }
  }else if(k==="else"){
    const h=byUid(L,rule.head); if(h)h.els=[];
  }else{
    const h=byUid(L,rule.head);
    if(h){
      const rest=h.els||[];
      const p=rule.par!=null?byUid(L,rule.par):null;
      if(p)p.els=rest;
      else{ const f=findList(L,h); if(f)f.list.splice(f.i,1,...rest); }
    }
  }
  rulesOpenK=null; selBlock=null; elseSel=null;
  if(typeof sfx==="function")sfx("gone");
  programChanged();
}
/* a comparison's numbers are stepped in 🧩 Blocks: go there, on its block */
function rulesToBlocks(uid){
  setTab("blocks");
  const b=byUid(curList(),uid);
  selBlock=b||null; elseSel=null;
  renderProgram();
  const row=document.querySelector('#programEl .blk[data-uid="'+uid+'"]');
  if(row){
    row.scrollIntoView({block:"nearest"});
    row.classList.remove("rl-flash"); void row.offsetWidth; row.classList.add("rl-flash");
  }
}
/* one bar of a block's actions (↑ ↓ ⧉ 📋 📌 🗑), two homes: under the
   program in 🧩 Blocks, under the rules here — the way the palette has
   two homes (renderPalette) */
function rulesBarHome(){
  const sa=$("selActions"), rt=$("rulesTab"), bt=$("blocksTab"); if(!sa||!rt||!bt)return;
  const here=rt.style.display!=="none"&&!(typeof mgState!=="undefined"&&mgState);
  /* and the row over the program (Main · A · B, the cost, ↺ ↻): the rules are
     edited here now, so undo has to be in reach here too */
  const row=document.querySelector("#editor .v5-edrow");
  if(here&&sa.parentNode!==rt)rt.appendChild(sa);
  else if(!here&&sa.parentNode!==bt){
    const pal=$("palette");
    bt.insertBefore(sa,pal&&pal.parentNode===bt?pal:null);
  }
  if(row){
    if(here&&row.parentNode!==rt)rt.insertBefore(row,$("rulesEl"));
    else if(!here&&row.parentNode!==bt)bt.insertBefore(row,bt.firstChild);
  }
}
/* Main · A · B over the rules: the editor.js tab has already picked the
   list; here it also shows where that list's rules are. A function with
   nothing in it has no rules to show, so it is written in 🧩 Blocks. */
function rulesRoutineTab(id){
  if(!rulesShown())return;
  const el=$("rulesEl"); if(!el)return;
  if(id==="main"){ el.scrollTo({top:0}); return; }
  const sec=el.querySelector('.rl-fn[data-fn="'+id+'"]');
  if(sec){ sec.scrollIntoView({block:"start"}); return; }
  setTab("blocks");
}
/* read on the way down (the tab's own handler redraws the row, so the
   button it was is gone by the time the click comes back up) and acted on
   on the way up, after that handler has picked the list */
let rlRtTap=null;
document.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest('#rulesTab #routineTabs .rtab[data-rt]');
  rlRtTap=b?b.dataset.rt:null;
},true);
document.addEventListener("click",()=>{
  if(rlRtTap==null)return;
  const id=rlRtTap; rlRtTap=null; rulesRoutineTab(id);
});
/* the world's editor opens on the rules once there is a program to say as
   rules; a player who went to 🧩 Blocks by hand is left there. A new player
   is still putting the first program together block by block (firststeps.js):
   for them it opens on 🧩 Blocks, where the step stands. It used to turn
   into this page the second time it was opened, with nobody having said
   what a rule is. */
let rulesPref=null;                       // "blocks" or "rules": the tab chosen by hand
function rulesDefaultTab(){
  if(typeof mgState!=="undefined"&&mgState)return;
  const on=document.querySelector("#tabs button.on"), cur=on&&on.dataset.tab;
  if(cur!=="blocks"&&cur!=="rules")return;
  const early=typeof fsEarly==="function"&&fsEarly();
  const want=(R().program&&R().program.length)&&!edSite()?(rulesPref||(early?"blocks":"rules")):"blocks";
  if(want!==cur)setTab(want);
}
/* the rule holding the block that is running now */
let rulesNowUid=null;
function rulesExec(r,force){
  if(!rulesShown())return;
  const uid=(r.running||r.peek)?r.curUid:null;
  if(uid===rulesNowUid&&!force)return;
  rulesNowUid=uid;
  const el=$("rulesEl");
  el.querySelectorAll(".rl.now").forEach(x=>{x.classList.remove("now");x.removeAttribute("aria-current");});
  if(uid==null)return;
  const s=String(uid);
  for(const x of el.querySelectorAll(".rl")){
    if((","+x.dataset.uids+",").indexOf(","+s+",")>=0){ x.classList.add("now"); x.setAttribute("aria-current","step"); break; }
  }
}
