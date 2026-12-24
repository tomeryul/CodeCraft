"use strict";
/* =====================================================================
   💡 Hints — a ladder of three, for a child who is stuck on a level
   ---------------------------------------------------------------------
     1. The idea        one sentence: the level's own `idea` (chapters.js,
                        PROJECTS in challenges.js), or — for a level nobody
                        wrote one for, a community board — one worked out
                        from the shape of its solution.
     2. Where to look   the block in THEIR program that is out of place, or
                        the spot where one is missing.
     3. The next block  what goes there. One block of the solution.

   Rungs 2 and 3 come from the level's stored `sol`, never from text typed
   in for them. Two ways, and the first with something true to say wins:

   - By SHAPE. The player's program and the solution are lined up block by
     block — an edit distance over the two trees, the player's variables
     renamed to the solution's by order of first use — and the first
     difference is the answer: a block to change, swap, take out, move, or
     add. A difference is only offered if making it really gets the robot
     further (the board decides, not the diff), so a U-turn written ↩️↩️
     where the solution has ↪️↪️ is never called a mistake. When the
     player's blocks are all IN the solution, in order, the first missing
     one is simply the next block — that is how a program is built.
   - By WHAT HAPPENS. When the two are too different to line up (a row of
     Moves for a level solved with a loop, another route, another way to
     count), both are run on the input the player's program fails and
     compared step by step on what can be SEEN — where the robot is, what
     it holds, which blocks lie where, what it said. Turning and reading
     are invisible until they change the next thing seen, so two routes to
     the same square never disagree. The first step where they part is the
     place, and the solution's step there is the next block.

   Both runs are the board's own interpreter (mgTick) in its quiet mode,
   `mgState.sim` in challenges.js: nothing is drawn, recorded on the time
   machine, heard or told. There is no second way to run a program.

   Rung 3 is asked for, never streamed: it folds away again whenever the
   program changes. Once a visit has been shown half the solution that way,
   mgState.solShown is set — the stars (another file) cap that visit, since
   a copied answer is not "as short as ours". mgState.hintsSeen is the
   highest rung opened.

   Everything said is built out of whole sentences in their own text nodes
   beside block chips, because the Hebrew layer (i18n.js) matches whole
   text nodes. A chip is the editor's own block row (renderList), copied
   without its listeners and with its buttons turned into plain text — so
   it looks, reads and translates exactly like the block in the list.
   ===================================================================== */
(function(){

const ROOTS=["main"].concat(ROUTINE_IDS);
/* steps with nothing on the board to see: they count only through what
   they make the next visible step do */
const QUIET=Object.assign({turnL:1,turnR:1,wait:1},THINK);
const LOOPS={repeat:1,forever:1,whileLoop:1,countLoop:1,eachLoop:1};
const hasBody=b=>!!b&&Array.isArray(b.body);

/* ---------------- programs as lists ---------------- */
/* the player's own blocks, the very objects on screen — a trace of their
   run names blocks by uid, and "show me" has to find the real one. A
   ready-made function (gifts.js) is not theirs to change: left empty here,
   and brought again for the quiet run */
function fromRobot(r){
  const L={main:r.program,P:{}};
  for(const id of ROUTINE_IDS){const f=routineOf(r,id);L[id]=isGift(r,id)?[]:f.body;L.P[id]=f.params||[];}
  return L;
}
/* a level's stored solution, copied, with uids of its own */
function fromStored(s){
  const u=unpackProg(s), L={main:u.program,P:{}};
  for(const id of ROUTINE_IDS){
    let f=u.routines&&u.routines[id];
    if(Array.isArray(f))f={params:[],body:f};
    f=f||{};
    L[id]=Array.isArray(f.body)?f.body:[];L.P[id]=f.params||[];
  }
  for(const k of ROOTS)reUid(L[k]);
  return L;
}
const sizeOf=L=>ROOTS.reduce((n,k)=>n+countBlocks(L[k]),0);
function hasSol(s){
  if(!s)return false;
  if(Array.isArray(s))return s.length>0;
  return !!((s.main&&s.main.length)||ROUTINE_IDS.some(id=>{const f=s.routines&&s.routines[id];return f&&((f.body||f).length);}));
}
function findUid(L,u){
  if(u==null)return null;
  for(const k of ROOTS){const b=byUid(L[k],u);if(b)return {b,root:k};}
  return null;
}
function locate(L,blk){
  let hit=null;
  const walk=(l,owner,part,root)=>{
    for(let i=0;i<l.length&&!hit;i++){
      const b=l[i];
      if(b===blk){hit={l,i,owner,part,root};return;}
      if(hasBody(b))walk(b.body,b,"body",root);
      if(!hit&&Array.isArray(b.els))walk(b.els,b,"els",root);
    }
  };
  for(const k of ROOTS){if(!hit)walk(L[k],null,"root",k);}
  return hit;
}
function eachBlock(L,fn){
  const walk=l=>{for(const b of l){fn(b);if(hasBody(b))walk(b.body);if(Array.isArray(b.els))walk(b.els);}};
  for(const k of ROOTS)walk(L[k]);
}

/* ---------------- variables: the player's names, the solution's names ----------------
   Every place a block keeps a variable's name, as [object, key]. Read in
   the order the program uses them, so "the first variable the player set"
   lines up with "the first one the solution set", whatever each calls it. */
function slots(b){
  const s=[], v=x=>{if(x&&typeof x==="object"&&x.k==="var")s.push([x,"name"]);};
  const t=b.t;
  if(t==="setVar"){s.push([b,"name"]);v(b.val);}
  else if(t==="changeVar"){s.push([b,"name"]);v(b.n);}
  else if(t==="countLoop"){s.push([b,"name"]);v(b.to);}
  else if(t==="read"){s.push([b,"name"]);if(b.src==="len")s.push([b,"opt"]);}
  else if(t==="calc"){v(b.a);v(b.b);s.push([b,"name"]);}
  else if(t==="listNew")s.push([b,"list"]);
  else if(t==="listAdd"){s.push([b,"list"]);v(b.val);}
  else if(t==="listGet"){s.push([b,"list"]);v(b.at);s.push([b,"name"]);}
  else if(t==="listSet"){s.push([b,"list"]);v(b.at);v(b.val);}
  else if(t==="listPop"||t==="eachLoop")s.push([b,"list"],[b,"name"]);
  else if(t==="say"||t==="tryCode")v(b.val);
  else if(t==="repeat"&&b.src)s.push([b,"src"]);
  else if((t==="if"||t==="whileLoop")&&b.cond)condEach(b.cond,c=>{if(isCmp(c)){s.push([c,"var"]);v(c.val);}});
  else if(t==="call"){(b.args||[]).forEach(v);const o=b.outs||[];for(let i=0;i<o.length;i++)s.push([o,i]);}
  else if(t==="ret")(b.vals||[]).forEach(v);
  return s;
}
function varOrder(L){
  const out=[];
  eachBlock(L,b=>{for(const [o,k] of slots(b)){const n=o[k];if(typeof n==="string"&&n&&out.indexOf(n)<0)out.push(n);}});
  return out;
}
function renameMap(K,S){
  const kv=varOrder(K), sv=varOrder(S), m={}, back={};
  kv.forEach((n,i)=>{
    if(i<sv.length){m[n]=sv[i];back[sv[i]]=n;}
    else m[n]=sv.indexOf(n)>=0?"·"+n:n;   // a name of its own, never one of the solution's
  });
  return {m,back};
}
function renameIn(b,map){
  if(!map)return b;
  for(const [o,k] of slots(b)){const n=o[k];if(typeof n==="string"&&map[n]!=null)o[k]=map[n];}
  return b;
}
/* a block with nothing inside it, as a copy */
function bare(b){
  const c=JSON.parse(JSON.stringify(b));
  if(hasBody(c))c.body=[];
  if(c.t==="if")c.els=[];
  delete c.uid;
  return c;
}

/* ---------------- what makes two blocks the same block ----------------
   Only what changes what it does on a board. A 🔨 Build's material is the
   world's, a fresh 📖 Read carries the world's default resource: neither
   is a difference a child should be sent to fix. */
function sig(b,map){
  const c=renameIn(bare(b),map);
  const v=x=>x==null?"":typeof x==="object"?(x.k==="var"?"$"+x.name:x.k==="str"?"'"+x.s:"#"+(+x.n||0)):"#"+(+x||0);
  switch(c.t){
    case "repeat":return "repeat:"+(c.src?"$"+c.src:Math.max(1,c.n|0));
    case "if":case "whileLoop":
      return c.t+":"+(condJoin(c.cond)||"")+condParts(c.cond).map(q=>isCmp(q)?"$"+q.var+q.op+v(q.val):String(q)).sort().join("&");
    case "countLoop":return "count:"+c.name+":"+v(c.to);
    /* x + 1 into x is the same block of the program whichever of the two says it,
       and a + b is b + a */
    case "calc":{
      const A=v(c.a), B=v(c.b), me="$"+c.name;
      if(c.op==="+"&&(A===me||B===me))return "chg:"+c.name+"+"+(A===me?B:A);
      if(c.op==="-"&&A===me&&!(c.b&&c.b.k==="var"))return "chg:"+c.name+"+#"+(-(+(c.b&&c.b.n)||0)||0);
      return "calc:"+c.name+"="+(c.op==="+"||c.op==="*"?[A,B].sort().join(c.op):A+c.op+B);
    }
    case "listNew":return "new:"+c.list;
    case "listAdd":return "add:"+c.list+"<"+v(c.val);
    case "listGet":return "get:"+c.name+"="+c.list+"@"+v(c.at);
    case "listSet":return "put:"+c.list+"@"+v(c.at)+"="+v(c.val);
    case "listPop":return "pop:"+c.name+"="+c.list+(c.end==="first"?"<":">");
    case "eachLoop":return "each:"+c.name+"<"+c.list;
    case "setVar":return "set:"+c.name+"="+v(c.val);
    case "changeVar":return "chg:"+c.name+"+"+v(c.n==null?1:c.n);
    case "read":return "read:"+c.name+"<"+(c.src||"here")+(c.src==="len"?":"+c.opt:"");
    case "say":case "tryCode":return c.t+":"+v(c.val);
    case "goNear":case "faceNearest":return c.t+":"+(c.src?"$"+c.src:c.opt);
    case "call":return "call:"+(c.fn||"A")+"("+(c.args||[]).map(v).join(",")+")"+(c.outs||[]).join(",");
    case "ret":return "ret:"+(c.vals||[]).map(v).join(",");
    case "wait":return "wait:"+(c.n|0);
    default:return c.t;
  }
}

/* ---------------- the quiet run ----------------
   The board's own interpreter, on a copy of the level, with the program
   given. mgState / mgRobot are swapped for the length of the call and put
   back however it ends: nothing can see the swap, because nothing runs in
   between (no timer fires inside a synchronous call). */
function rec(st,b,was){
  const rb=st.robot, bk=[];
  for(const k of rb.bricks)bk.push(rb.brickNo[k]!=null?k+"="+rb.brickNo[k]:k);
  bk.sort();
  st.trace.push({u:mgRobot.curUid,t:b?b.t:"wait",x:rb.x,y:rb.y,z:rb.z||0,d:rb.dir,h:rb.held,
    bk:bk.join(","),k:rb.keys?rb.keys.size:0,say:mgRobot.say?String(mgRobot.say.txt):null,
    bump:!!(b&&MG_STEPS[b.t]&&b.t!=="goNear"&&was&&rb.x===was.x&&rb.y===was.y)});
}
function run(L,ci){
  const real=mgState, realRb=mgRobot, mute=muted;
  const proj=JSON.parse(JSON.stringify(real.proj));
  const rb=makeRobot(0,0,"hint");
  rb.program=L.main;rb.routines={};
  for(const id of ROUTINE_IDS)rb.routines[id]={params:(L.P&&L.P[id])||[],body:L[id]||[]};
  giftsPut(rb,proj);
  const st={proj,robot:null,steps:0,running:false,frames:null,timer:null,sim:true,trace:[],end:null,
    cases:mgCases(proj),ci,results:[],costs:[],failAt:-1,caseExpect:proj.expect,
    caseBase:real.caseBase?JSON.parse(JSON.stringify(real.caseBase)):null,
    stepping:true,fast:true,tickMs:0,hold:0,wait:0,walk:null,onRec:rec};
  mgState=st;mgRobot=rb;muted=true;
  try{
    mgApplyCase(st.cases[ci]||null);
    st.frames=[{blocks:rb.program,i:0,reps:1}];
    rb.vars={};rb.say=null;rb.curUid=null;st.running=true;rb.running=true;
    for(let g=0;st.running&&g<6000;g++)mgTick();
    if(st.running){st.running=false;st.end="long";}
    return {ok:!!mgCheck(st).ok,trace:st.trace,end:st.end};
  }catch(e){
    try{console.warn("hint:",e);}catch(_){}
    return {ok:false,trace:st.trace,end:"error"};
  }finally{mgState=real;mgRobot=realRb;muted=mute;}
}

/* ---------------- comparing two runs ---------------- */
function esig(a){
  const base=a.x+","+a.y+","+a.z+"|"+a.h+"|"+a.bk+"|"+a.k;
  if(MG_STEPS[a.t])return base+"|d"+a.d+(a.bump?"!":"");
  if(a.t==="say")return base+"|"+a.say;
  return base+"|"+a.t;
}
function entries(T){
  const out=[];
  for(let i=0;i<T.length;i++)if(!QUIET[T[i].t])out.push({i,s:esig(T[i])});
  return out;
}
/* where two runs part: e = how many visible steps they share, ka / sa the
   index in each trace of the first step after those that differs */
function diverge(K,S){
  const ek=entries(K.trace), es=entries(S.trace), n=Math.min(ek.length,es.length);
  let e=0;while(e<n&&ek[e].s===es[e].s)e++;
  let ka=e?ek[e-1].i+1:0, sa=e?es[e-1].i+1:0;
  const KT=K.trace, ST=S.trace;
  while(ka<KT.length&&sa<ST.length&&QUIET[KT[ka].t]&&KT[ka].t===ST[sa].t&&KT[ka].d===ST[sa].d){ka++;sa++;}
  let kind;
  if(e<n)kind="part";
  else if(ek.length<es.length)kind=ka<KT.length?"part":"short";
  else if(ek.length>es.length)kind="long";
  else kind="short";
  return {kind,e,ka,sa};
}

/* ---------------- lining two programs up ----------------
   A program is a row of tokens: each block, and the edges of what is
   inside it ({ … } and, for an If, the Else between). The cheapest way to
   turn one row into the other is the list of differences. A brace costs a
   hair more than a block, so "this block belongs inside the loop" wins
   over "the loop should end one block later" — the same fix, said the way
   a child can act on. */
function toks(list,map,root){
  const out=[];
  const walk=(l,owner,part)=>{
    for(let i=0;i<l.length;i++){
      const b=l[i];
      out.push({k:"b",s:sig(b,map),b,l,i,owner,part,root});
      if(hasBody(b)){
        out.push({k:"{",owner:b,root});
        walk(b.body,b,"body");
        if(b.t==="if"){out.push({k:"e",owner:b,root});walk(b.els||[],b,"els");}
        out.push({k:"}",owner:b,root});
      }
    }
  };
  walk(list,null,"root");
  return out;
}
function align(A,B){
  const n=A.length,m=B.length,W=m+1,INF=1e9;
  const D=new Float64Array((n+1)*W);
  const dc=t=>t.k==="b"?1:1.001;
  const sc=(a,b)=>a.k!==b.k?INF:(a.k==="b"&&a.s!==b.s?1:0);
  for(let i=1;i<=n;i++)D[i*W]=D[(i-1)*W]+dc(A[i-1]);
  for(let j=1;j<=m;j++)D[j]=D[j-1]+dc(B[j-1]);
  for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)
    D[i*W+j]=Math.min(D[(i-1)*W+j-1]+sc(A[i-1],B[j-1]),D[(i-1)*W+j]+dc(A[i-1]),D[i*W+j-1]+dc(B[j-1]));
  const ops=[], eq=(x,y)=>Math.abs(x-y)<1e-7;
  let i=n,j=m;
  while(i>0||j>0){
    const here=D[i*W+j];
    if(i>0&&j>0&&eq(here,D[(i-1)*W+j-1]+sc(A[i-1],B[j-1]))){ops.push({op:sc(A[i-1],B[j-1])?"s":"m",a:i-1,b:j-1});i--;j--;}
    else if(i>0&&eq(here,D[(i-1)*W+j]+dc(A[i-1]))){ops.push({op:"d",a:i-1});i--;}
    else{ops.push({op:"i",b:j-1,at:i});j--;}
  }
  ops.reverse();
  return {ops,cost:D[n*W+m]};
}
/* where an insertion before token `at` of the player's row lands */
function posAt(A,at,L,root){
  const last=l=>l.length?l[l.length-1]:null;
  const t=A[at];
  if(!t)return {after:last(L[root]),owner:null,part:"root",root};
  if(t.k==="b")return {after:t.i?t.l[t.i-1]:null,owner:t.owner,part:t.part,root};
  if(t.k==="{")return {after:null,owner:t.owner,part:"body",root};
  if(t.k==="e")return {after:last(t.owner.body),owner:t.owner,part:"body",root};
  const part=t.owner.t==="if"?"els":"body";
  return {after:last(t.owner[part]||[]),owner:t.owner,part,root};
}
/* the differences, as things a child could do */
function fixesOf(A,B,ops,L,root){
  const nm=ops.filter(o=>o.op!=="m"), used=new Set(), out=[];
  const insertsOnly=nm.every(o=>o.op==="i");
  const leafA=o=>A[o.a].k==="b"&&!hasBody(A[o.a].b), leafB=o=>B[o.b].k==="b"&&!hasBody(B[o.b].b);
  for(let x=0;x<nm.length;x++){
    const o=nm[x]; if(used.has(o))continue;
    if(o.op==="s"){
      const ka=A[o.a], sb=B[o.b], nx=nm[x+1];
      /* two neighbours the wrong way round */
      if(nx&&!used.has(nx)&&nx.op==="s"&&nx.a===o.a+1&&nx.b===o.b+1&&A[nx.a].k==="b"&&A[nx.a].l===ka.l
         &&A[nx.a].s===sb.s&&ka.s===B[nx.b].s){
        used.add(nx);out.push({kind:"swap",at:ka.b,second:A[nx.a].b,root});continue;
      }
      if(hasBody(ka.b)&&!hasBody(sb.b)){out.push({kind:"shape",root});continue;}
      out.push({kind:ka.b.t===sb.b.t?"change":"replace",at:ka.b,sol:sb.b,root});continue;
    }
    if(o.op==="d"){
      if(!leafA(o)){out.push({kind:"shape",root});continue;}
      const ka=A[o.a];
      const ins=nm.find(p=>!used.has(p)&&p.op==="i"&&leafB(p)&&B[p.b].s===ka.s);
      if(ins){used.add(ins);out.push({kind:"move",at:ka.b,pos:posAt(A,ins.at,L,root),root});continue;}
      out.push({kind:"remove",at:ka.b,root});continue;
    }
    /* an insertion; a brace comes with the container it belongs to */
    const sb=B[o.b];
    if(sb.k!=="b")continue;
    const del=leafB(o)&&nm.find(p=>!used.has(p)&&p.op==="d"&&leafA(p)&&A[p.a].s===sb.s);
    if(del){used.add(del);out.push({kind:"move",at:A[del.a].b,pos:posAt(A,o.at,L,root),root});continue;}
    out.push({kind:"add",sol:sb.b,pos:posAt(A,o.at,L,root),root});
  }
  return {list:out,insertsOnly};
}
/* make a fix on a copy of the program — to see whether it helps, and for
   the suites, which follow the ladder to the end */
function cloneL(L){
  const map=new Map();
  const c=l=>l.map(b=>{
    const n=Object.assign({},b);
    if(hasBody(b))n.body=c(b.body);
    if(Array.isArray(b.els))n.els=c(b.els);
    map.set(b,n);return n;
  });
  const C={P:L.P};
  for(const k of ROOTS)C[k]=c(L[k]);
  return {C,map};
}
function fresh(b,back){
  const n=renameIn(bare(b),back);
  n.uid=uid();
  return n;
}
function applyFix(L,fx){
  if(!fx||fx.kind==="shape")return null;
  const {C,map}=cloneL(L), M=b=>b&&map.get(b);
  const where=pos=>{
    const l=pos.owner?M(pos.owner)[pos.part==="els"?"els":"body"]:C[pos.root];
    if(!l)return null;
    const a=M(pos.after), i=a?l.indexOf(a)+1:0;
    return {l,i:i<0?l.length:i};
  };
  const loc=b=>locate(C,M(b));
  switch(fx.kind){
    case "change":case "replace":{
      const at=loc(fx.at); if(!at)return null;
      const old=at.l[at.i], n=fresh(fx.sol,fx.back);
      if(hasBody(n)&&hasBody(old)){n.body=old.body;if(n.t==="if")n.els=old.els||[];}
      at.l[at.i]=n;break;
    }
    case "remove":{const at=loc(fx.at);if(!at)return null;at.l.splice(at.i,1);break;}
    case "move":{
      const at=loc(fx.at);if(!at)return null;
      const b=at.l.splice(at.i,1)[0], w=where(fx.pos);if(!w)return null;
      w.l.splice(w.i,0,b);break;
    }
    case "swap":{
      const a=loc(fx.at), b=loc(fx.second);if(!a||!b)return null;
      const t=a.l[a.i];a.l[a.i]=b.l[b.i];b.l[b.i]=t;break;
    }
    case "add":{const w=where(fx.pos);if(!w)return null;w.l.splice(w.i,0,fresh(fx.sol,fx.back));break;}
    default:return null;
  }
  return C;
}
/* the first difference that is a step forward, or null when the two
   programs are too far apart for a difference to mean anything */
function shapeFixes(K,S,R){
  let all=[], cost=0, insertsOnly=true, solToks=0;
  for(const root of ROOTS){
    const A=toks(K[root],R.m,root), B=toks(S[root],null,root);
    solToks+=B.length;
    const al=align(A,B); cost+=al.cost;
    const f=fixesOf(A,B,al.ops,K,root);
    if(!f.insertsOnly)insertsOnly=false;
    all=all.concat(f.list);
  }
  all.forEach(f=>{f.back=R.back;});
  return {all,insertsOnly,near:cost<=Math.max(4,solToks*0.5)};
}
function byShape(K,S,R,ci,SR,d){
  const {all,insertsOnly,near}=shapeFixes(K,S,R);
  if(!all.length)return null;
  /* every block they have is in the solution, in its order: what is
     missing is the next thing to write */
  if(insertsOnly)return all[0];
  if(!near)return null;
  for(const f of all.slice(0,6)){
    const C=applyFix(K,f); if(!C)continue;
    const r=run(C,ci);
    if(r.ok||diverge(r,SR).e>d.e)return f;
  }
  return null;
}
function byRun(K,S,KR,SR,d){
  const at=(T,i,L)=>{const a=T.trace[i];return a?findUid(L,a.u):null;};
  if(d.kind==="long"){
    const a=at(KR,d.ka,K);
    return {kind:"long",at:a&&a.b,root:a?a.root:"main"};
  }
  if(d.kind==="part"){
    const a=at(KR,d.ka,K), nx=at(SR,d.sa,S), ka=KR.trace[d.ka], sa=SR.trace[d.sa];
    const said=ka&&sa&&ka.t==="say"&&sa.t==="say"&&/^-?\d+$/.test(ka.say||"")&&/^-?\d+$/.test(sa.say||"")
      ?{now:ka.say,want:sa.say}:null;
    return {kind:"part",at:a&&a.b,root:a?a.root:"main",next:nx&&nx.b,bump:!!(ka&&ka.bump),said};
  }
  /* it stops too soon: the last thing it did, and what comes next */
  const lastI=KR.trace.length-1, a=lastI>=0?at(KR,lastI,K):null, nx=at(SR,d.sa,S);
  const tail=K.main.length?K.main[K.main.length-1]:null;
  return {kind:"short",at:a?a.b:tail,root:a?a.root:"main",next:nx&&nx.b};
}
/* too many blocks to run: the longest row of one block said again and again */
function budget(K,S){
  let best=null;
  const scan=(l,root)=>{
    let i=0;
    while(i<l.length){
      const s=hasBody(l[i])?null:sig(l[i],null);
      let j=i+1;
      if(s)while(j<l.length&&!hasBody(l[j])&&sig(l[j],null)===s)j++;
      if(s&&j-i>=2&&(!best||j-i>best.blocks.length))best={blocks:l.slice(i,j),root};
      for(let x=i;x<j;x++){if(hasBody(l[x]))scan(l[x].body,root);if(Array.isArray(l[x].els))scan(l[x].els,root);}
      i=j;
    }
  };
  for(const k of ROOTS)scan(K[k],k);
  let loop=null;
  eachBlock(S,b=>{if(!loop&&LOOPS[b.t])loop=b;});
  if(!loop)eachBlock(S,b=>{if(!loop&&b.t==="call")loop=b;});
  return {kind:"budget",run:best,at:best?best.blocks[0]:null,root:best?best.root:"main",next:loop};
}

/* ---------------- the whole reading ---------------- */
function analyse(){
  const st=mgState; if(!st||!mgRobot||!st.proj||!hasSol(st.proj.sol))return null;
  const p=st.proj, K=fromRobot(mgRobot), S=fromStored(p.sol), R=renameMap(K,S);
  const n=progSize(mgRobot), max=p.maxBlocks|0, base={size:n,max,back:R.back,solSize:sizeOf(S)};
  if(!n)return Object.assign(base,{kind:"empty",next:S.main[0]||null,root:"main"});
  if(max&&n>max){
    /* one block too many in a program that is otherwise close: that block,
       not a lecture about loops */
    const sh=shapeFixes(K,S,R), rm=sh.near&&sh.all.find(f=>f.kind==="remove");
    return Object.assign(base,rm?Object.assign(rm,{over:true}):budget(K,S));
  }
  const cases=mgCases(p), runs=cases.map((_,i)=>run(K,i));
  let ci=runs.findIndex((r,i)=>!r.ok&&!(cases[i]&&cases[i].hidden)), secret=false;
  if(ci<0){ci=runs.findIndex(r=>!r.ok);secret=ci>=0;}
  if(ci<0)return Object.assign(base,{kind:"works"});
  const KR=runs[ci], SR=run(S,ci), d=diverge(KR,SR);
  const fx=byShape(K,S,R,ci,SR,d);
  return Object.assign(base,fx||byRun(K,S,KR,SR,d),{secret,ci});
}

/* ---------------- the idea ---------------- */
function autoIdea(S){
  let has={}, nested=false;
  eachBlock(S,b=>{has[b.t]=1;if(LOOPS[b.t]&&hasBody(b)&&b.body.some(c=>LOOPS[c.t]))nested=true;});
  if(has.call)return "Give a job you do many times a name: write it once in a 🔧 function, then call it.";
  if(has.whileLoop)return "Let a 🔄 While loop keep going until the job is done — then you never have to count.";
  if(has.forever&&has.if)return "Give the robot a rule to check at every step: ♾️ Forever, with a ❓ If inside.";
  if(nested)return "A loop inside a loop: one does a row, the other repeats the rows.";
  if(has.if)return "Let the robot decide: a ❓ If checks the board and only runs its blocks when the answer is yes.";
  if(has.repeat)return "When the same blocks come again and again, put them in a 🔁 Repeat.";
  if(has.pickUp)return "Blocks can be carried: ✊ Lift one, walk, and ⤵️ Drop it where it is needed.";
  return "Plan the route on the board first: count the squares, and turn at every corner.";
}
function ideaOf(p){return p.idea||autoIdea(fromStored(p.sol));}

/* ---------------- on screen ---------------- */
const $h=id=>document.getElementById(id);
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
const line=txt=>el("p","hn-tx",txt);
/* a block, drawn the way the list draws it, with nothing to press */
function chip(b,back){
  const wrap=el("div","hn-chip");
  if(!b)return wrap;
  const n=renameIn(bare(b),back);
  const host=document.createElement("div");
  try{renderList([n],host);}catch(_){}
  const row=host.firstElementChild;
  if(!row){wrap.textContent=((DEFS[b.t]||{}).ic||"")+" "+((DEFS[b.t]||{}).lbl||b.t);return wrap;}
  const c=row.cloneNode(true);          // a copy carries no listeners
  c.classList.remove("sel","new");
  c.removeAttribute("title");c.removeAttribute("data-uid");
  c.querySelectorAll("button").forEach(bt=>{const s=document.createElement("span");s.className=bt.className;s.innerHTML=bt.innerHTML;bt.replaceWith(s);});
  wrap.appendChild(c);
  return wrap;
}
/* where something goes, in words and a block */
function place(pos,back){
  const f=document.createDocumentFragment();
  if(pos.after){f.appendChild(line("right after:"));f.appendChild(chip(pos.after));}
  else if(pos.owner){
    f.appendChild(line(pos.part==="els"?"first under Else, inside:":"first inside:"));
    f.appendChild(chip(pos.owner));
  }else f.appendChild(line(pos.root==="main"?"at the very start of your program":"at the very start of this function"));
  return f;
}

const H={open:false,rung:0,sig:null,res:null,fails:0,next:0,mark:null,timer:0};
let btn=null, card=null;

function build(){
  if(card)return;
  const panel=$h("mgPanel"), read=$h("mgRead");
  if(!panel||!read)return;
  btn=el("button","hn-btn","💡");
  btn.type="button";btn.id="mgHintBtn";
  btn.setAttribute("aria-label","Get a hint");btn.title="Get a hint";
  btn.setAttribute("aria-expanded","false");btn.setAttribute("aria-controls","mgHint");
  /* feedback on the press; the card on the tap */
  btn.addEventListener("click",e=>{e.stopPropagation();H.open?close():open();});
  panel.appendChild(btn);

  card=el("div");card.id="mgHint";card.hidden=true;
  card.setAttribute("role","region");card.setAttribute("aria-label","Hint");
  const head=el("div","hn-head");
  head.appendChild(el("span","hn-badge"));
  const x=el("button","hn-x","✕");x.type="button";x.setAttribute("aria-label","Close the hint");
  x.addEventListener("click",close);
  head.appendChild(x);card.appendChild(head);
  [["💡 The idea"],["🔍 Where to look"],["🧩 The next block"]].forEach((t,i)=>{
    const r=el("div","hn-rung");r.dataset.r=String(i+1);r.hidden=true;
    r.appendChild(el("div","hn-sec",t[0]));
    r.appendChild(el("div","hn-body"));
    card.appendChild(r);
  });
  const show=el("button","hn-show","Show me in my blocks");show.type="button";show.hidden=true;
  show.addEventListener("click",showMe);
  card.querySelector('[data-r="2"]').appendChild(show);
  const more=el("button","hn-more");more.type="button";
  more.addEventListener("click",climb);
  card.appendChild(more);
  /* first under the board: the player just asked for it */
  read.insertBefore(card,read.firstChild);
}

function hintable(){
  const st=mgState,p=st&&st.proj;
  return !!(p&&!st.creator&&hasSol(p.sol));
}
function progSig(){try{return JSON.stringify(packProg(mgRobot));}catch(_){return "";}}

function open(){
  if(!hintable())return;
  build();
  H.open=true;H.rung=Math.max(1,H.rung);
  note();
  setTab("board");
  /* at half height the strip under the board is one line: the card needs
     the sheet's full height, so the tap presses the sheet's own size
     button, as the lesson card's does */
  const ed=$h("editor"), mx=$h("edMax");
  if(ed&&!ed.classList.contains("max")&&mx)mx.click();
  /* a level on one screen (academy.js): the card takes the program's place
     under the board, the way the lesson card does, until it is closed */
  if(ed&&ed.classList.contains("acad"))ed.classList.add("hn-pop");
  paint();
  card.hidden=false;
  btn.setAttribute("aria-expanded","true");
  btn.classList.remove("offer");
  const read=$h("mgRead"); if(read)read.scrollTop=0;
}
function close(){
  H.open=false;
  const ed=$h("editor"); if(ed)ed.classList.remove("hn-pop");
  if(card)card.hidden=true;
  if(btn)btn.setAttribute("aria-expanded","false");
  if(H.mark){H.mark=null;markSync();}
  if(typeof lvAway==="function")lvAway(true);     // the desk is back under the whole board (academy.js)
}
function climb(){
  if(H.rung>=3)return;
  H.rung++;
  note();
  paint();
}
/* what the stars and the suites read */
function note(){
  const st=mgState; if(!st)return;
  st.hintsSeen=Math.max(st.hintsSeen|0,H.rung);
}
function revealNext(res){
  const st=mgState; if(!st||!res)return;
  const key=H.sig+"|"+res.kind;
  if(H.lastNext===key)return;
  H.lastNext=key;H.next++;
  if(H.next>=Math.ceil((res.solSize||1)/2))st.solShown=true;
}

function paint(){
  if(!card)return;
  if(!H.res)H.res=analyse();
  const res=H.res, p=mgState&&mgState.proj;
  if(!res||!p)return;
  card.querySelector(".hn-badge").textContent="Hint "+H.rung+" of 3";
  const r1=card.querySelector('[data-r="1"]'), r2=card.querySelector('[data-r="2"]'), r3=card.querySelector('[data-r="3"]');
  const b1=r1.querySelector(".hn-body"), b2=r2.querySelector(".hn-body"), b3=r3.querySelector(".hn-body");
  r1.hidden=false;
  b1.textContent="";b1.appendChild(line(ideaOf(p)));
  r2.hidden=H.rung<2;r3.hidden=H.rung<3;
  b2.textContent="";b3.textContent="";
  const show=r2.querySelector(".hn-show");
  if(H.rung>=2)show.hidden=!rung2(res,b2);
  if(H.rung>=3){rung3(res,b3);revealNext(res);}
  const more=card.querySelector(".hn-more");
  more.hidden=H.rung>=3;
  more.textContent=H.rung===1?"🔍 Which block is out of place?":"🧩 What is the next block?";
}
/* rung 2: where. Returns whether there is a block to show. */
function rung2(res,box){
  const add=n=>box.appendChild(n);
  if(res.secret)add(line("It works on every board you can see — but not on the secret one."));
  switch(res.kind){
    case "empty":add(line("Your program is empty — so nothing is out of place yet."));return false;
    case "works":add(line("Nothing is out of place — this program works! Press ▶ Run."));return false;
    case "budget":
      add(line("Too many blocks: "+res.size+" of "+res.max+"."));
      if(res.run){
        add(line("These do the same thing, one after another:"));
        const row=el("div","hn-run");row.appendChild(chip(res.run.blocks[0]));
        row.appendChild(el("span","hn-times","×"+res.run.blocks.length));
        add(row);return true;
      }
      add(line("Look for blocks that do the same thing again and again."));return false;
    case "change":case "replace":case "remove":case "move":
      if(res.over)add(line("Too many blocks: "+res.size+" of "+res.max+"."));
      add(line("This block is out of place:"));add(chip(res.at));return true;
    case "swap":
      add(line("These two blocks are the wrong way round:"));add(chip(res.at));add(chip(res.second));return true;
    case "add":
      add(line("Something is missing here:"));add(place(res.pos));return true;
    case "part":
      add(line(res.bump?"Here the robot bumps into something:":"This is where your program and one that works go different ways:"));
      if(res.at)add(chip(res.at));
      if(res.said)add(line("Your robot says "+res.said.now+" here, but the answer is "+res.said.want+"."));
      return !!res.at;
    case "short":
      add(line("Everything up to here is right — then the program stops too soon:"));
      if(res.at)add(chip(res.at));
      return !!res.at;
    case "long":
      add(line("The level is already solved before this block:"));
      if(res.at)add(chip(res.at));
      return !!res.at;
  }
  return false;
}
/* rung 3: what */
function rung3(res,box){
  const add=n=>box.appendChild(n), back=res.back;
  const fallback=()=>add(line("Run it one step at a time with ⏭ and watch closely."));
  switch(res.kind){
    case "empty":add(line("Start with:"));add(chip(res.next,back));return;
    case "works":add(line("Nothing to add. Press ▶ Run!"));return;
    case "budget":if(res.next){add(line("A working program uses:"));add(chip(res.next,back));}else fallback();return;
    case "change":add(line("Change it to:"));add(chip(res.sol,back));return;
    case "replace":add(line("Swap it for:"));add(chip(res.sol,back));return;
    case "remove":add(line("Take it out."));return;
    case "move":add(line("Move it:"));add(place(res.pos));return;
    case "swap":add(line("Swap the two, so this one comes first:"));add(chip(res.second));return;
    case "add":add(line("Add this block there:"));add(chip(res.sol,back));return;
    case "part":if(res.next){add(line("At this point, a working program does:"));add(chip(res.next,back));}else fallback();return;
    case "short":if(res.next){add(line("Next, a working program does:"));add(chip(res.next,back));}else fallback();return;
    case "long":add(line("Take it out — and everything after it."));return;
  }
  fallback();
}

/* ---------------- pointing in the list ---------------- */
function marksFor(res){
  if(!res)return null;
  const m=(b,cls)=>b&&b.uid!=null?{uid:b.uid,cls}:null;
  let out=[];
  switch(res.kind){
    case "budget":out=res.run?res.run.blocks.map(b=>m(b,"hn-here")):[];break;
    case "swap":out=[m(res.at,"hn-here"),m(res.second,"hn-here")];break;
    case "add":{
      const pos=res.pos;
      if(pos.after)out=[m(pos.after,"hn-after")];
      else if(pos.owner)out=[m(pos.owner,"hn-in")];
      else{const L=fromRobot(mgRobot), l=L[pos.root]||[];out=[m(l[0],"hn-before")];}
      break;
    }
    default:out=[m(res.at,"hn-here")];
  }
  out=out.filter(Boolean);
  return out.length?out:null;
}
function showMe(){
  const res=H.res; if(!res||!mgState)return;
  H.mark=marksFor(res);
  if(res.root&&edTarget!==res.root){edTarget=res.root;selBlock=null;elseSel=null;}
  /* on one screen the blocks are under the card: it steps aside, and the
     mark stays on the block it was about */
  const ed=$h("editor");
  if(ed&&ed.classList.contains("hn-pop")){
    H.open=false;ed.classList.remove("hn-pop");
    if(card)card.hidden=true;
    if(btn)btn.setAttribute("aria-expanded","false");
  }
  setTab("blocks");
  renderProgram();
  if(typeof lvAway==="function")lvAway(true);     // and the program has the room (academy.js)
  /* into view in the list's own scroller, never the sheet's (tmReveal) */
  requestAnimationFrame(()=>{
    const wrap=$h("programWrap"), b=wrap&&wrap.querySelector(".hn-mark");
    if(!b)return;
    const w=wrap.getBoundingClientRect(), r=b.getBoundingClientRect();
    if(r.top<w.top||r.bottom>w.bottom)wrap.scrollTop+=Math.round(r.top-w.top-Math.max(0,(w.height-r.height)/2));
  });
}
/* after every render of the list: the marks go back on the rows */
function markSync(){
  const root=$h("programEl"); if(!root)return;
  root.querySelectorAll(".hn-mark").forEach(e=>e.classList.remove("hn-mark","hn-here","hn-after","hn-in","hn-before"));
  if(!H.mark||!mgState)return;
  for(const m of H.mark){
    const e=root.querySelector('.blk[data-uid="'+m.uid+'"]');
    if(e)e.classList.add("hn-mark",m.cls);
  }
}

/* ---------------- what the rest of the game calls ----------------
   Exported under names of their own (one global scope; see CLAUDE.md). */
function enter(){
  build();
  H.open=false;H.rung=0;H.res=null;H.fails=0;H.next=0;H.mark=null;H.lastNext=null;
  clearTimeout(H.timer);
  H.sig=mgState?progSig():null;
  if(card)card.hidden=true;
  const on=hintable();
  const panel=$h("mgPanel");
  if(panel&&panel.classList.contains("hint")!==on)panel.classList.toggle("hint",on);
  if(btn){btn.classList.remove("offer");btn.setAttribute("aria-expanded","false");}
}
function exit(){
  H.open=false;H.rung=0;H.res=null;H.mark=null;
  clearTimeout(H.timer);
  if(card)card.hidden=true;
  const panel=$h("mgPanel");
  if(panel&&panel.classList.contains("hint"))panel.classList.remove("hint");
}
/* the program changed: what was said about the old one is stale. Rung 3
   folds away (the next block is asked for, not streamed); the card, if it
   is open, says it again once the typing stops. */
function sync(){
  if(!mgState)return;
  const s=progSig();
  if(s===H.sig)return;
  H.sig=s;H.res=null;H.mark=null;
  if(H.rung===3)H.rung=2;
  clearTimeout(H.timer);
  if(H.open)H.timer=setTimeout(()=>{if(H.open&&mgState)paint();},180);
}
/* ▶ and ⏭: the board is what the player wants to watch now */
function runStart(){ if(H.open)close(); }
/* a run that failed: after the second, the 💡 says a hint is there */
function failed(){
  if(!hintable()||!btn)return;
  H.fails++;
  if(H.fails>=2&&!H.open)btn.classList.add("offer");
}
window.hintEnter=enter;
window.hintExit=exit;
window.hintSync=sync;
window.hintMarkSync=markSync;
window.hintRunStart=runStart;
window.hintFailed=failed;
/* for the suites: the reading itself, a fix made on a copy, and the
   ladder's state */
window.hintRead=analyse;
window.hintIdea=p=>p&&hasSol(p.sol)?ideaOf(p):null;
window.hintApply=(res)=>{
  if(!res||!mgRobot)return null;
  const C=applyFix(fromRobot(mgRobot),res);
  if(!C)return null;
  const out={main:C.main,routines:{}};
  for(const id of ROUTINE_IDS)out.routines[id]={params:C.P[id]||[],body:C[id]};
  return JSON.parse(JSON.stringify(out));
};
window.hintState=()=>({open:H.open,rung:H.rung,fails:H.fails,next:H.next,marks:H.mark?H.mark.length:0});

if(document.readyState!=="complete")document.addEventListener("DOMContentLoaded",build);
else build();
})();
