"use strict";
/* =====================================================================
   Run, Rocky!: the gates, and the code that gets Rocky through them
   ---------------------------------------------------------------------
   Rocky runs down a cave with no end, and every few seconds something stands
   in his way: rocks, water, a door with a code on it. The player writes the
   little program that gets him through while he is still on the way there.
   The owner asked for just that (26.12): "a simple code, live, while the robot
   goes down".

   This file makes the gates and runs the programs. No page here, no picture and
   no clock: a number goes in and the same gate comes out, so the suite plays
   sixty thousand of them (test/chase.js). chase-ask.js makes the doors' questions,
   chase-run.js is the way down itself.

   It is not the world's interpreter and never will be: seven verbs, loops and one
   question, small enough to be written with a thumb in six seconds. Nothing of a
   gate is ever saved, so this may change from one version to the next.
   ===================================================================== */
window.CC_GATES=(function(){
const KINDS=["rock","water","root","door","ice","pit","fire"];
/* what stands in the way, layer by layer (the names are deep-art.js's) */
const POOL=[["rock","water","root"],["water","rock","pit"],["door","rock","water"],["ice","water","rock"],["root","pit","rock"],["fire","rock","pit"],["pit","door","rock"],["root","ice","water"]];
const LAYER=50;
function rng(s){s=(s|0)||1;return ()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
/* how each level goes: gates to every fifty metres, a tile's work and walk (ms), how long the
   ball takes for one gate and the floor after it. All of it gets quicker on the
   way down: by one more of itself every `up` metres, up to `top` times */
const LEVELS=[
  {id:"calm",ponder:1,n:9,work:470,walk:175,ball:0,up:900,top:1.3,bite:0},
  {id:"easy",ponder:.5,n:8,work:450,walk:170,ball:7000,up:210,top:2.4,bite:.0014},
  {id:"mid", ponder:.42,n:6,work:410,walk:155,ball:6200,up:330,top:2.3,bite:.0012},
  {id:"pro", ponder:.44,n:4,work:340,walk:135,ball:4900,up:360,top:2.2,bite:.0013}
];
/* ---- the program: a row of chips ----
   {t:"a",k} do · {t:"r",n} again n times, 0 until the end, "#" as many as is written
   on what is in front of him · {t:"e"} out of it · {t:"q",a,b,c} a question, a when
   the answer is yes, else b: is it blue, or, with c, what c asks about the number
   on it · {t:"m",c:[chips]} a block the player made.
   A thing with a number n on it takes n times before it is out of the way */
const holds=(c,x)=>c.o===">"?x>c.v:c.o==="<"?x<c.v:c.o==="even"?x%2===0:x===c.v;
function parse(T){
  let i=0;const go=d=>{const L=[];while(i<T.length){const x=T[i];if(x.t==="e"){if(d){i++;return L;}i++;continue;}i++;if(x.t==="r")L.push({x,b:go(d+1)});else if(x.t==="m")L.push({x,m:parse(x.c)});else L.push({x});}return L;};
  return go(0);
}
/* what it does with a gate: every step, and how it ended. `own` is the thing a
   rule of his own takes care of: he does it by himself wherever he meets it, and
   the code goes on from the step it was at. A code that names it all the same is
   right as well */
function run(T,tiles,own){
  const S=[],n=tiles.length,on=[];let p=0,hit=0,bad=null;
  const alone=k=>{while(own&&p<n&&tiles[p].k===own&&own!==k){S.push({p,k:own,own:1,L:on.map(o=>({x:o.x,i:o.i,n:o.n}))});p++;hit=0;}};
  const act=(k,x,q)=>{alone(k);if(p>=n)return false;const L=on.map(o=>({x:o.x,i:o.i,n:o.n})),of=tiles[p].n||1;
    if(tiles[p].k===k){S.push({p,k,x:on.m||x,q,L,hit:++hit,of});if(hit>=of){p++;hit=0;}return true;}
    bad={at:p,why:"wrong",used:k,has:tiles[p].k,left:hit?of-hit:0,x:on.m||x,q,L};return false;};
  const first=B=>{for(const o of B){if(o.x.t==="a")return o.x.k;if(o.b){const k=first(o.b);if(k)return k;}}return null;};
  const go=L=>{for(const o of L){if(p>=n||bad)return;const x=o.x;
    if(x.t==="a")act(x.k,x);
    else if(x.t==="q"){alone();if(p>=n)return;const t=tiles[p],q=x.c?t.v!=null&&holds(x.c,t.v):t.s==="blue";const k=q?x.a:x.b;if(!k){bad={at:p,why:"open",x};return;}act(k,x,q?"a":"b");}
    else if(x.t==="m"){const w=on.m;on.m=w||x;go(o.m);on.m=w;}
    else{let m=x.n;if(m==="#"){alone(first(o.b));if(p>=n)return;m=(tiles[p].n||1)-hit;}const w={x,i:0,n:m};on.push(w);for(let i=0;(m===0||i<m)&&p<n&&!bad;i++){const was=p,wh=hit;w.i=i;go(o.b);if(p===was&&hit===wh)break;}on.pop();}
  }};
  go(parse(T));if(!bad)alone();
  if(!bad&&p<n)bad={at:p,why:"short",has:tiles[p].k,left:hit?tiles[p].n-hit:0,x:T[T.length-1]};
  return {ok:!bad,at:p,S,bad};
}
const size=T=>T.reduce((n,x)=>n+(x.t==="e"?0:1),0);
const taps=T=>T.reduce((n,x)=>n+(x.t==="q"?3:1),0)+1;
/* chips from a word: letters do, digits repeat, * until the end, # as many as is written, ) out */
function chips(w,K){return [...w].map(c=>c===")"?{t:"e"}:c==="*"?{t:"r",n:0}:c==="#"?{t:"r",n:"#"}:/\d/.test(c)?{t:"r",n:+c}:c==="?"?{t:"q",a:K[0],b:K[1]}:{t:"a",k:K[c.charCodeAt(0)-97]});}
const EASY=[["a"],["ab","ab","aab"],["aab","abb","abc","acb"],["abc","aabb","acb","abac"],["abac","aabc","abbc","abcb"]];
const MID=[
  ["4a)b","5a)b","a4b","b5a","*ab","3a)b"],
  ["3a)3b","4a)2b","2ab)c","3ab)c","c*ab","a4b)a","*aab"],
  ["2aab)c","3a)b3a","c*abb","2a)4b","a5c)b","2abb)c","b*ac"],
  ["2abc)a","3a)2b)2c","c2ab)3c","2ab)2c)b","a*bbc"]
];
const PRO=[
  ["33a)b","32a)b","34a)b","23a)3b","3a)3bc"],
  ["3ab)3cb","24a)2b","33a)bc","23a)b)4c","a33b)c"],
  ["23ab)c","32a)2b)c","3ac)23b)a","24a)bc","c33a)b"],
  ["33a)2b)","22ab)3c","23a)2b)3c","a23b)3c"]
];
/* the same with numbers on things */
const EASYN=[["aab","abb","aaab"],["aaab","abbb","aab"],["aabb","aaab","abbb"],["aabb","aabc","abbc"]];
const MIDN=[
  ["*3a)b","*2a)b","*4a)b","3a)4b","4a)b3a"],
  ["*a3b)","*3a)b","5a)b3a","2a)4b)c"],
  ["*#a)b","*2a)3b)","*a#b)","3a)b5c"],
  ["*#a)b","*#a)#b)","*3a)bc","*a#b)"]
];
const PRON=[
  ["*#a)b","*a#b)","*3a)2b)","*2a)b"],
  ["*#a)#b)","*#a)b","*3a)2b)","*#a)2b)"],
  ["*#a)#b)","*#a)bc","*a#b)c","3#a)b)c"],
  ["*#a)b#c)","*#a)#b)c","3#a)2b))#c)","*a#b)2c)"]
];
const pick=(r,a)=>a[Math.floor(r()*a.length)];
/* what a code with numbers would clear: runs of one kind stand as one thing with a
   number, and where the code says "as many as is written" every one has its own */
function lay(T,r,max){
  const out=[];let last=0;
  const put=(k,n)=>{const q=out[out.length-1];if(q&&q.k===k)q.n+=n;else out.push({k,n});};
  const go=L=>{for(const o of L){if(out.length>=max&&o.x.t!=="e")return;const x=o.x;
    if(x.t==="a")put(x.k,1);
    else{const solo=o.b.length===1&&o.b[0].x.t==="a";
      if(x.n==="#"){let n;do n=2+Math.floor(r()*3.4);while(n===last);last=n;put(o.b[0].x.k,Math.min(5,n));}
      else if(solo&&x.n)put(o.b[0].x.k,x.n);
      else for(let i=0;(x.n===0||i<x.n)&&out.length<max;i++)go(o.b);}}};
  go(parse(T));return out.slice(0,max).map(o=>o.n>1?{k:o.k,n:o.n}:{k:o.k});
}
/* a row whose number tells what is in it: the open ones teach which question it is, the closed ones ask */
function sorted(r,lv,tier,K){
  const k=[K[0],K[1]];if(r()<.5)k.reverse();
  const R=(a,b)=>a+Math.floor(r()*(b-a+1)), top=lv===3?12:9, open=lv===3?4:3;
  for(let q=0;q<400;q++){
    const c=lv===3&&tier>0&&r()<.4?{o:"even"}:{o:">",v:R(3,top-4)}, C=[c];
    if(lv===3){const Z=[{o:">",v:R(2,top-3)},{o:">",v:R(2,top-3)},{o:"even"}];for(const z of Z)if(C.length<3&&!C.some(y=>y.o===z.o&&(z.o==="even"||Math.abs(y.v-z.v)<2)))C.push(z);if(C.length<3)continue;}
    const N=[];while(N.length<7){const v=R(1,top);if(!N.includes(v))N.push(v);}
    const is=N.map(v=>holds(c,v)), a=is.slice(0,open), b=is.slice(open);
    if(!a.includes(true)||!a.includes(false)||!b.includes(true)||!b.includes(false))continue;
    // every other question has to be wrong about the open ones, whatever is put under it
    if(!C.slice(1).every(z=>{const y=N.slice(0,open).map(v=>holds(z,v));return y.some((v,i)=>y.some((u,j)=>u===v&&a[i]!==a[j]));}))continue;
    for(let i=C.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[C[i],C[j]]=[C[j],C[i]];}
    return {T:[{t:"r",n:0},{t:"q",c,a:k[0],b:k[1]}],tiles:N.map((v,i)=>({k:is[i]?k[0]:k[1],v,h:i>=open})),C,slots:3};
  }
  return null;
}
function kindsAt(depth,lv){
  const l=Math.floor(depth/LAYER);let P=POOL[l];
  if(!P){const r=rng(l*7919+3),K=KINDS.slice();P=[];while(P.length<3)P.push(K.splice(Math.floor(r()*K.length),1)[0]);}
  return P.slice(0,depth<(lv<=1?24:lv===2?16:0)?2:3);                 // two things to begin with, then a third
}
const key=T=>JSON.stringify(T.map(x=>[x.t,x.k,x.n,x.a,x.b,x.c&&x.t==="q"?x.c.o+(x.c.v||""):0]));
/* one gate. `mem` is what the run has had: the last pictures, the layer's own word.
   Never the same code twice in a row */
function gate(r,lv,depth,i,mem,want){
  let g;for(let q=0;q<8;q++){g=make(r,lv,depth,i,mem,want);if(g.kind=="ask"||size(g.T)<3||key(g.T)!==mem.code)break;}
  mem.code=key(g.T);return g;
}
function make(r,lv,depth,i,mem,want){
  const K=kindsAt(depth,lv), l=Math.floor(depth/LAYER), d=depth;
  let kind="write", T, tiles, slots, cap, C=null;
  /* a door with a code on it: what number comes out? */
  if(want){const big=want==="big",tier=Math.min(3,(d<50?0:d<100?1:d<170?2:3)+(big&&lv>1&&d>=50?1:0));return {i,depth,lv,kind:"num",big,tier,T:[],tiles:[],slots:0,K,l,Q:CC_ASK.ask(r,lv,tier,K,mem)};}
  const roll=r(), nums=r()<(lv<=1?d<12?0:.3:lv===2?.36:.34);
  if(lv<=1){
    const tier=d<12?0:d<28?1:d<50?(r()<.5?1:2):d<100?1+Math.floor(r()*3):2+Math.floor(r()*3);
    let w;for(let q=0;q<9;q++){w=pick(r,EASY[Math.min(tier,4)]);if(K.length<3&&/c/.test(w))w=pick(r,EASY[Math.min(tier,2)]);if(w!==mem.w||q>6)break;}
    if(tier>0&&mem.motif&&r()<.3)w=mem.motif;else if(tier>0)mem.motif=w;
    mem.w=w;
    const k=K.slice();if(r()<.5){const q=k[0];k[0]=k[1];k[1]=q;}
    let u=chips(w,k), L=w==="a"?4+Math.floor(r()*3):7;
    T=[{t:"r",n:0},...u];tiles=[];for(let q=0;q<L;q++)tiles.push({k:u[q%u.length].k});
    if(nums)for(let q=0;q<9;q++){                                // two or three of one kind stand as one, with its number on it
      const v=pick(r,EASYN[Math.min(3,Math.max(0,tier-1))]);if(K.length<3&&/c/.test(v)||v===mem.wn)continue;
      const T1=[{t:"r",n:0},...chips(v,k)],Z=lay(T1,r,new Set(v).size>2?6:q%2?5:6);if(Z.some(o=>o.n&&o.k==="pit")){k.reverse();continue;}
      T=T1;tiles=Z;mem.wn=v;break;}
    slots=4;
    if(d>=25&&roll<.2&&w.length>1)kind="fix";else if(d>=40&&roll<.36&&w.length>1)kind="pick";
  }else{
    const tab=lv===2?MID:PRO, tier=Math.min(3,d<50?0:d<100?(r()<.4?0:1):d<170?Math.floor(r()*3):1+Math.floor(r()*3));
    const ask=r();
    if(ask<(lv===3?.3:d<50?.1:.2)){const q=sorted(r,lv,tier,K);if(q){T=q.T;tiles=q.tiles;slots=q.slots;C=q.C;kind="ask";}}
    if(kind==="ask");
    else if(lv===3&&ask>.86){                                  // signs: which thing hides behind which colour
      const k=[K[0],K[1]];if(r()<.5)k.reverse();const L=d<100?7:r()<.5?7:11;
      T=[{t:"r",n:0},{t:"q",a:k[0],b:k[1]}];tiles=[];
      for(let q=0;q<L;q++){const s=q===0?"blue":q===1?"red":r()<.5?"blue":"red";tiles.push({k:s==="blue"?k[0]:k[1],s,h:q>1});}
      if(tiles.slice(2,6).every(o=>o.s===tiles[2].s))tiles[4].s=tiles[4].s==="blue"?"red":"blue",tiles[4].k=tiles[4].s==="blue"?k[0]:k[1];
      slots=3;kind="ask";
    }else{
      let w;for(let q=0;q<12;q++){w=pick(r,tab[tier]);if(K.length<3&&/c/.test(w))continue;if(w!==mem.w)break;}
      mem.w=w;const k=K.slice();for(let q=k.length-1;q>0;q--){const j=Math.floor(r()*(q+1));[k[q],k[j]]=[k[j],k[q]];}
      T=chips(w,k);
      const max=lv===2?7:14, out=[];const go=L=>{for(const o of L){if(out.length>=max)return;if(o.x.t==="a")out.push(o.x.k);else for(let i=0;(o.x.n===0||i<o.x.n)&&out.length<max;i++)go(o.b);}};go(parse(T));
      let L=out.length;if(/\*/.test(w))L=lv===2?7:Math.min(14,out.length);
      tiles=out.slice(0,L).map(k=>({k}));
      if(nums)for(let q=0;q<14;q++){
        const v=pick(r,(lv===2?MIDN:PRON)[tier]);if(K.length<3&&/c/.test(v)||v===mem.wn)continue;
        const T1=chips(v,k),Z=lay(T1,r,7);if(Z.some(o=>o.n&&(o.k==="pit"||o.n>5))||!run(T1,Z).ok||Z.reduce((n,o)=>n+(o.n||1),0)>19){k.push(k.shift());continue;}
        T=T1;tiles=Z;mem.wn=v;break;}
      slots=Math.min(size(T)+(r()<.5||lv===2?1:0),tiles.some(o=>o.n)?7:tiles.length-1);if(slots<size(T))slots=size(T);
      if(d>=16&&roll<.18)kind="fix";else if(d>=32&&roll<.3&&tiles.length<=7&&!tiles.some(o=>o.n))kind="pick";
    }
  }
  if(tiles.some(o=>o.n)&&kind==="pick")kind="write";
  const g={i,depth,lv,kind,T,tiles,slots,K,l};if(C)g.C=C;
  if(kind==="fix"||kind==="pick"){
    const M=mutate(r,T,tiles,K,lv);
    if(!M)g.kind="write";
    else if(kind==="fix"){g.given=M;}
    else{ // two ways, one code: the other way is what the changed code would have liked
      const other=[];const go=L=>{for(const o of L){if(other.length>=tiles.length)return;if(o.x.t==="a")other.push(o.x.k);else for(let i=0;(o.x.n===0||i<o.x.n)&&other.length<tiles.length;i++)go(o.b);}};go(parse(M));
      if(other.length<tiles.length)g.kind="write";
      else{g.other=other.map(k=>({k}));g.right=r()<.5?0:1;g.given=T;}
    }
  }
  return g;
}
/* one thing wrong with it: it starts well, and it does not get through */
function mutate(r,T,tiles,K,lv,own){
  for(let q=0;q<40;q++){
    const M=T.map(x=>Object.assign({},x)), i=Math.floor(r()*M.length), x=M[i];
    if(x.t==="a"){if(x.k===own)continue;const o=K.filter(k=>k!==x.k&&k!==own);if(!o.length)continue;x.k=pick(r,o);}
    else if(x.t==="r"&&x.n>0&&lv>=2){x.n=Math.max(2,Math.min(5,x.n+(r()<.5?-1:1)));}
    else continue;
    if(key(M)===key(T))continue;
    const R=run(M,tiles,own);if(!R.ok&&R.at>=1){M.bug=i;return M;}
  }
  return null;
}
/* he has a rule now: a mistake it would mend is no mistake, and two ways that
   both go are no question. Those gates get another one, or are simply written */
function retune(r,g,own){
  if(g.kind!=="fix"&&g.kind!=="pick")return;
  if(g.kind==="fix"?!run(g.given,g.tiles,own).ok:!run(g.given,g.other,own).ok)return;
  const M=mutate(r,g.T,g.tiles,g.K,g.lv,own);
  if(M&&g.kind==="fix"){g.given=M;return;}
  g.kind="write";g.given=g.other=null;
}
return {holds,lay,sorted,KINDS,POOL,LAYER,LEVELS,rng,parse,run,size,taps,chips,gate,kindsAt,mutate,retune,key};
})();
