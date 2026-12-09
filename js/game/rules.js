"use strict";
/* =====================================================================
   📜 Rules — the same program, said as short rules
   ---------------------------------------------------------------------
   A third way to look at a world robot's program, beside 🧩 Blocks and
   🐍 Python: once it is written, the 📜 Rules tab says it as a few lines
   of "when … → do …", the way a child would explain it:

        ♾️ Again and again
        1  Always            →  🚶 tree   🪓 Chop
        2  When bag full 🎒  →  🚶 market  💰 Sell All

   It READS the program; it never runs anything and never writes it. There
   is one program, one interpreter and one save format, as with Python —
   a tap on a rule opens 🧩 Blocks on that rule's blocks, and that is where
   it is changed. So nothing a child does here can lose or bend their code.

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
     - a loop or an If INSIDE a rule's actions is a group chip, with its
       own blocks inside it, so nothing is ever left out.
   The rule that holds the block running now is marked, live, from
   updateExecHighlight in loop.js.
   ===================================================================== */
const RL_LOOP={forever:1,repeat:1,whileLoop:1,countLoop:1};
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
      out.push({k:g.loop.t,b:g.loop,rules:rulesOf(g.loop.body||[]),uid:g.loop.uid,dead:endless});
      if(g.loop.t==="forever")endless=true;
    }else{
      const k=segs.length===1?"once":(i===0?"first":"then");
      out.push({k,rules:rulesOf(g.run),dead:endless});
    }
  });
  return out;
}
/* the rules of one list of blocks */
function rulesOf(list){
  const out=[]; let acts=[];
  const flush=()=>{
    if(!acts.length)return;
    out.push({when:{k:"always"},did:rlItems(acts),uids:rlUids(acts),at:acts[0].uid});
    acts=[];
  };
  for(const b of list){
    if(b.t==="if"){ flush(); rlChain(b,"if",out); }
    else acts.push(b);
  }
  flush();
  return out;
}
function rlChain(b,k,out){
  /* "When A and B": an If with no Else whose whole body is one more If
     with no Else asks both questions before doing anything */
  const conds=[b.cond], uids=[b.uid];
  let body=b.body||[], cur=b;
  while(!(cur.els&&cur.els.length)&&body.length===1&&body[0].t==="if"&&!(body[0].els&&body[0].els.length)){
    cur=body[0]; conds.push(cur.cond); uids.push(cur.uid); body=cur.body||[];
  }
  out.push({when:{k,conds},did:rlItems(body),uids:uids.concat(rlUids(body)),at:b.uid});
  const els=b.els||[];
  if(els.length===1&&els[0].t==="if")rlChain(els[0],"elif",out);
  else if(els.length)out.push({when:{k:"else"},did:rlItems(els),uids:rlUids(els),at:els[0].uid});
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
function rlVal(v){
  if(!v)return rlCode(0);
  if(v.k==="var")return rlEm("📦")+rlCode(v.name);
  if(v.k==="str")return rlCode('"'+String(v.s).slice(0,14)+'"');
  return rlCode(v.n);
}
function rlCond(c){
  if(c&&typeof c==="object"){
    const rv=c.val, right=(rv&&typeof rv==="object"&&rv.k==="var")?rv.name:condNum(c);
    return '<span class="rl-c">'+rlCode(c.var+" "+opLbl(c.op)+" "+right)+'</span>';
  }
  const neg=condNeg(c);
  return '<span class="rl-c">'+(neg?'<span class="rl-not">not</span>':'')+rlT(condLbl(c))+'</span>';
}
function rlConds(cs){
  return cs.map(rlCond).join('<span class="rl-and">and</span>');
}
function rlActInner(b){
  const d=DEFS[b.t]||{ic:"❓",lbl:b.t};
  if(b.t==="goNear"||b.t==="faceNearest"){
    if(b.src)return rlEm(d.ic)+rlEm("📦")+rlCode(b.src);
    return rlEm(d.ic)+rlEm(TGT_EM[b.opt]||"❓")+rlT(b.opt);
  }
  if(b.t==="setVar")return rlEm(d.ic)+rlCode(b.name+" =")+rlVal(b.val);
  if(b.t==="changeVar"){
    const by=(b.n&&typeof b.n==="object")?rlVal(b.n):rlCode((numOf(b.n)<0?"":"+")+numOf(b.n));
    return rlEm(d.ic)+rlCode(b.name)+by;
  }
  if(b.t==="read")return rlEm(d.ic)+rlCode(b.name+" =")+rlT(READ_LBL[b.src]||b.src);
  if(b.t==="say"||b.t==="tryCode")return rlEm(d.ic)+rlVal(b.val);
  if(b.t==="call")return rlEm(d.ic)+rlCode(b.fn||"A");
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
    else if(b.t==="countLoop")head+=rlCode(b.name+" 1→"+b.to);
    else if(b.t==="whileLoop"||b.t==="if")head+=rlT(d.lbl)+rlCond(b.cond);
    let h='<span class="rl-grp c-'+(d.cat||"loops")+'"><span class="rl-gh">'+head+'</span><span class="rl-gb">'+
      (it.items.length?rlChips(it.items):rlT("nothing"))+'</span>';
    if(it.els&&it.els.length)h+='<span class="rl-gh rl-ge">'+rlT("Otherwise")+'</span><span class="rl-gb">'+rlChips(it.els)+'</span>';
    return h+'</span>';
  }).join("");
}
function rlWhen(w){
  if(w.k==="always")return '<span class="rl-when k-always">'+rlT("Always")+'</span>';
  if(w.k==="else")return '<span class="rl-when k-else">'+rlT("Otherwise")+'</span>';
  return '<span class="rl-when k-'+w.k+'">'+rlT(w.k==="elif"?"Otherwise, when":"When")+rlConds(w.conds)+'</span>';
}
const RL_HEAD={once:["▶️","Once, from the top"],first:["▶️","First"],then:["⏭","Then"],
  forever:["♾️","Again and again"],repeat:["🔁",null],whileLoop:["🔄","While"],countLoop:["🔢","Count"]};
function rlHead(s){
  const h=RL_HEAD[s.k]||["▶️",""];
  let t=rlEm(h[0]);
  if(s.k==="repeat")t+=s.b.src?rlCode("×"+s.b.src):rlT(s.b.n+" times");
  else if(s.k==="whileLoop")t+=rlT(h[1])+rlCond(s.b.cond);
  else if(s.k==="countLoop")t+=rlT(h[1])+rlCode(s.b.name+" 1→"+s.b.to);
  else t+=rlT(h[1]);
  let sub="";
  if(s.dead)sub='<div class="rl-dead">'+rlT("These never run: the ♾️ loop above never ends.")+'</div>';
  else if(s.k==="forever"||s.k==="repeat"||s.k==="whileLoop"||s.k==="countLoop")
    sub='<div class="rl-sub">'+rlT("Every round, from rule 1 down.")+'</div>';
  return '<div class="rl-sec'+(s.dead?" dead":"")+'"'+(s.uid!=null?' data-uid="'+s.uid+'"':'')+'><div class="rl-st">'+t+'</div>'+sub+'</div>';
}
function rlRules(rules,n0){
  if(!rules.length)return '<div class="rl-none">'+rlT("Nothing inside yet.")+'</div>';
  return rules.map((r,i)=>
    '<button type="button" class="rl" data-at="'+r.at+'" data-uids="'+r.uids.join(",")+'">'+
      '<span class="rl-num" aria-hidden="true">'+(n0+i+1)+'</span>'+
      rlWhen(r.when)+
      /* the arrow and what it does go together: when they do not fit
         beside WHEN they go under it as one piece (world-editor.css) */
      '<span class="rl-then"><span class="rl-arr" aria-hidden="true">→</span>'+
      '<span class="rl-do">'+(r.did.length?rlChips(r.did):rlT("nothing"))+'</span></span>'+
    '</button>').join("");
}
/* the whole tab for the robot being edited */
function rulesHTML(r){
  if(!r||!(r.program&&r.program.length))
    return '<div class="rl-empty"><div class="rl-ei" aria-hidden="true">📜</div>'+
      '<div>'+rlT("No program yet.")+'</div>'+
      '<div class="rl-es">'+rlT("Write one in 🧩 Blocks — here it turns into short rules.")+'</div>'+
      '<button type="button" class="rl-go" id="rulesToBlocks">'+rlT("🧩 Blocks")+'</button></div>';
  let h='<div class="rl-intro">'+rlT("Your program, as short rules. Tap one to see its blocks.")+'</div>';
  let n=0;
  for(const s of rulesSections(r.program)){
    h+='<div class="rl-part">'+rlHead(s)+rlRules(s.rules,n)+'</div>';
    n+=s.rules.length;
  }
  for(const id of ROUTINE_IDS){
    const f=routineOf(r,id);
    if(!f.body.length)continue;
    h+='<div class="rl-part rl-fn"><div class="rl-sec"><div class="rl-st">'+rlEm("🔧")+rlCode(fnLabel(r,id))+'</div></div>';
    let m=0;
    for(const s of rulesSections(f.body)){
      if(rulesSections(f.body).length>1)h+=rlHead(s);
      h+=rlRules(s.rules,m); m+=s.rules.length;
    }
    h+='</div>';
  }
  return h;
}
let rulesSig="";
function rulesShown(){ const t=$("rulesTab"); return !!(t&&t.style.display!=="none"&&$("editor").classList.contains("open")); }
function rulesRender(){
  const el=$("rulesEl"); if(!el)return;
  if(typeof mgState!=="undefined"&&mgState)return;      // the world's only
  const r=R();
  const sig=r?JSON.stringify([selRobot,r.program,r.routines]):"";
  if(sig===rulesSig&&el.childNodes.length)return;        // unchanged: nothing to rebuild
  rulesSig=sig;
  el.innerHTML=rulesHTML(r);
  const go=$("rulesToBlocks"); if(go)go.addEventListener("click",()=>setTab("blocks"));
  el.querySelectorAll(".rl").forEach(b=>b.addEventListener("click",()=>rulesOpen(+b.dataset.at||b.dataset.at)));
  if(r)rulesExec(r,true);
}
/* the program changed, or another robot was picked: redraw if on screen */
function rulesSync(){ if(rulesShown())rulesRender(); }
/* a rule was tapped: its blocks, in 🧩 Blocks, selected and in view */
function rulesOpen(uid){
  setTab("blocks");
  if(typeof edTarget!=="undefined"&&!byUid(curList(),uid)){
    for(const id of ["main"].concat(ROUTINE_IDS)){
      const L=id==="main"?R().program:routineOf(R(),id).body;
      if(byUid(L,uid)){ edTarget=id; break; }
    }
  }
  const b=byUid(curList(),uid);
  selBlock=b||null; elseSel=null;
  renderProgram();
  const row=document.querySelector('#programEl .blk[data-uid="'+uid+'"]');
  if(row){
    row.scrollIntoView({block:"nearest"});
    row.classList.remove("rl-flash"); void row.offsetWidth; row.classList.add("rl-flash");
  }
  if(typeof sfx==="function")sfx(560,.03);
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
