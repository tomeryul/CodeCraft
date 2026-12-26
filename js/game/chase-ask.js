"use strict";
/* =====================================================================
   Run, Rocky!: the code on a door
   ---------------------------------------------------------------------
   Some doors open to a number and not to a verb. Their code stands on them,
   written already, and the number is what comes out of it: how many times it
   does a thing, what is in the box at the end, what a machine makes of the next
   number. Or it is known what comes out, and one number of the code is missing.
   The owner asked for these (26.12): "programming questions, with numbers or all
   kinds of things, so that it is really a mission to succeed".

   No page here either. Of every question it is checked before it is asked that
   one answer is right and no other, and every wrong answer people come to has a
   line of its own that says where they went (`bad`, the words are CHASE_TXT.why).

   A code is a list of
   {t:"set",v} the box holds v · {t:"op",o,v} the box + − × ÷ v ("#" is the number of
   the list he is at) · {t:"put"} that number goes in the box · {t:"r",n,b} again n
   times · {t:"wh",c,b} as long as · {t:"if",c,b,e} · {t:"each",L,b} the numbers of a
   list, one after the other · {t:"a",k} one of Rocky's own.
   A question is about the box or, with `want`, how many times he does that one thing.
   {pairs,x} is the machine: what it made of two numbers, and a third goes in.
   With `goal` it is asked the other way round: what comes out is known, and one
   number of the code is missing (the block it is missing from has `hole`).
   ===================================================================== */
window.CC_ASK=(function(){
const holds=CC_GATES.holds;
/* what it comes to, and every step on the way: the number then, which block, which round */
function solve(Q){
  if(Q.pairs){const v=Q.x*Q.f[0]+Q.f[1];return {v,S:[{v,n:null,L:[]}]};}
  let box=null,num=null,cnt=0,guard=0;const S=[],on=[],val=v=>v==="#"?num:v;
  const say=n=>S.push({v:Q.want?cnt:box,n,num,L:on.map(o=>({n:o.n,i:o.i}))});
  const yes=c=>holds(c.v==="box"?{o:c.o,v:box}:c,c.of==="#"?num:box);
  const go=B=>{for(const x of B){if(++guard>400)return;
    if(x.t==="set"){box=x.v;say(x);}
    else if(x.t==="op"){const v=val(x.v);box=x.o==="+"?box+v:x.o==="-"?box-v:x.o==="*"?box*v:Math.floor(box/v);say(x);}
    else if(x.t==="put"){box=num;say(x);}
    else if(x.t==="a"){if(x.k===Q.want){cnt++;say(x);}}
    else if(x.t==="if")go(yes(x.c)?x.b:x.e||[]);
    else{const w={n:x,i:0};on.push(w);
      if(x.t==="r")for(;w.i<x.n;w.i++)go(x.b);
      else if(x.t==="wh")for(;yes(x.c)&&w.i<20;w.i++)go(x.b);
      else for(const v of x.L){num=v;say(x);go(x.b);w.i++;}
      num=null;on.pop();}
  }};
  go(Q.code);return {v:Q.want?cnt:box,S};
}
/* ---- small words to write them with ---- */
const set=v=>({t:"set",v}), op=(o,v)=>({t:"op",o,v}), rep=(n,...b)=>({t:"r",n,b}), a=k=>({t:"a",k}), iff=(c,b,e)=>({t:"if",c,b,e}), each=(L,...b)=>({t:"each",L,b}), wh=(c,...b)=>({t:"wh",c,b}), put=()=>({t:"put"});
const gt=v=>({o:">",v}), lt=v=>({o:"<",v}), even={o:"even"}, of=c=>Object.assign({of:"#"},c);
/* a list of n different numbers from a to b */
const list=(R,n,a0,b0)=>{const L=[];while(L.length<n){const v=R(a0,b0);if(!L.includes(v))L.push(v);}return L;};
/* ---- what is asked ----
   Each gives the code, how much there is to think (w), and the wrong answers people
   come to, with why: [number, reason, ...what goes into the words] */
const Z={
  /* how many times */
  c1(R,k){const n=R(3,6);return {want:k[0],code:[rep(n,a(k[0]))],w:.8,bad:[[n-1,"more"],[n+1,"more"],[1,"once",n]]};},
  c2(R,k){const n=R(2,5);return {want:k[0],code:[rep(n,a(k[0]),a(k[1]))],w:1.1,bad:[[2*n,"only"],[1,"once",n],[n+1,"more"]]};},
  c3(R,k){const n=R(2,4);return {want:k[0],code:[rep(n,a(k[0]),a(k[0]),a(k[1]))],w:1.6,bad:[[n,"two",n],[3*n,"only"],[2,"once",n]]};},
  c4(R,k){const n=R(2,5);return {want:k[0],code:[a(k[0]),rep(n,a(k[0]))],w:1.2,bad:[[n,"before"],[2,"once",n],[n+2,"more"]]};},
  c5(R,k){const n=R(2,4),m=R(2,4);return {want:k[0],code:[rep(n,a(k[0])),a(k[1]),rep(m,a(k[0]))],w:1.6,bad:[[n+m+1,"only"],[n,"both"],[n*m,"both"]]};},
  c6(R,k){const n=R(2,4);return {want:k[0],code:[rep(n,a(k[0]),a(k[1]),a(k[0])),a(k[0])],w:2.1,bad:[[2*n,"after"],[n+1,"two",n],[3,"once",n]]};},
  c7(R,k){const n=R(3,5);return {want:k[0],code:[rep(n,a(k[0]),a(k[1]),a(k[0]))],w:1.6,bad:[[n,"two",n],[3*n,"only"],[2,"once",n]]};},
  c8(R,k){const n=R(2,4),m=R(2,4);return {want:k[1],code:[rep(n,a(k[0]),rep(m,a(k[1])))],w:2,bad:[[m,"nest",n,m],[n+m,"nest",n,m],[n*(m+1),"only"]]};},
  c9(R,k){const n=R(2,4),m=R(2,3);return {want:k[0],code:[rep(n,rep(m,a(k[0])),a(k[0]))],w:2.4,bad:[[n*m,"and1",n],[n+m+1,"nest",n,m],[m+1,"once",n]]};},
  c10(R,k){const n=R(2,4),m=R(2,4);return {want:k[0],code:[rep(n,rep(m,a(k[0])),a(k[1]),a(k[0]))],w:2.7,bad:[[n*m,"and1",n],[n*(m+2),"only"],[m+1,"once",n]]};},
  /* the box */
  b1(R){const x=R(2,6),y=R(2,4);return {code:[set(x),op("+",y)],w:.9,bad:[[y,"was",x],[x,"then",y],[x+y+1,"near"]]};},
  b2(R){const x=R(3,7),y=R(2,5),z=R(1,3);return {code:[set(x),op("+",y),op("-",z)],w:1.4,bad:[[x+y,"minus",z],[x+y+z,"minus",z],[x+y-z+1,"near"]]};},
  b3(R){const x=R(2,6),n=R(2,5);return {code:[set(x),rep(n,op("+",1))],w:1.4,bad:[[x+1,"once",n],[n,"was",x],[x+n+1,"more"]]};},
  b4(R){const x=R(1,5),n=R(2,4),y=R(2,3);return {code:[set(x),rep(n,op("+",y))],w:2,bad:[[x+y,"once",n],[n*y,"was",x],[x+n*y+y,"more"],[x+n*y-y,"more"]]};},
  b5(R){const n=R(2,3),y=R(2,3),x=n*y+R(1,5);return {code:[set(x),rep(n,op("-",y))],w:2.2,bad:[[x-y,"once",n],[x-n*y+y,"more"],[n*y,"was",x]]};},
  b6(R){const x=R(1,6),n=R(3,5),y=R(2,5);return {code:[set(x),rep(n,op("+",y))],w:2.1,bad:[[x+y,"once",n],[n*y,"was",x],[x+n*y+y,"more"]]};},
  b7(R){const x=R(2,6),y=R(1,7);return {code:[set(x),op("*",2),op("+",y)],w:1.5,bad:[[x+2+y,"dbl"],[(x+y)*2,"order"],[2*x,"then",y]]};},
  b8(R){const x=R(1,3),n=R(2,3);return {code:[set(x),rep(n,op("*",2))],w:2.2,bad:[[x*2*n,"dbl"],[x*2,"once",n],[x+2*n,"dbl"]]};},
  b9(R){const x=R(1,4),n=R(2,4),y=R(3,5),z=R(1,3);return {code:[set(x),rep(n,op("+",y)),op("-",z)],w:2.5,bad:[[x+n*(y-z),"out"],[x+n*y,"minus",z],[x+y-z,"once",n]]};},
  b10(R){const x=R(2,3),n=R(2,3);return {code:[set(x),rep(n,op("*",2),op("-",1))],w:3,bad:[[x*Math.pow(2,n)-1,"both2"],[2*x-1,"once",n],[x*Math.pow(2,n)-n,"both2"]]};},
  b11(R){const x=R(1,3),n=x===1?R(3,4):3;return {code:[set(x),rep(n,op("*",2),op("+",1))],w:3.2,bad:[[x*Math.pow(2,n)+1,"both2"],[2*x+1,"once",n],[x*Math.pow(2,n)+n,"both2"]]};},
  b12(R){const n=R(2,3),m=R(2,3),y=R(2,3),z=R(1,3);return {code:[set(0),rep(n,rep(m,op("+",y)),op("-",z))],w:3.3,bad:[[n*m*y-z,"both2"],[m*y-z,"once",n],[n*m*y,"minusR",z]]};},
  /* a question on the way */
  i1(R){const v=R(4,6),x=R(1,9),p=R(2,4),q=R(1,3);return {code:[set(x),iff(gt(v),[op("-",Math.min(p,3))],[op("+",q)])],w:1.9,bad:[[x>v?x+q:x-Math.min(p,3),x>v?"yes":"no",x,v],[x>v?x-Math.min(p,3)+q:x+q+1,"one"],[x,"then2"]]};},
  i2(R){const v=R(5,8),x=R(2,7),p=R(2,4),q=R(3,5);const s=[x];for(let i=0;i<3;i++)s.push(s[i]>v?s[i]-p:s[i]+q);return {code:[set(x),rep(3,iff(gt(v),[op("-",p)],[op("+",q)]))],w:3.3,bad:[[x+3*q,"each2",v],[s[2],"more"],[s[1],"once",3]]};},
  i3(R){const x=R(2,6)*2+(R(0,1)),s=[x];for(let i=0;i<3;i++)s.push(s[i]%2?s[i]+3:s[i]/2);return {code:[set(x),rep(3,iff(even,[op("/",2)],[op("+",3)]))],w:3.5,bad:[[s[2],"more"],[s[1],"once",3],[Math.floor(x/8),"each2"]]};},
  /* as long as */
  w1(R){const y=R(3,6),v=R(y,y+2),x=v+y*R(1,2)+R(1,y);return {code:[set(x),wh(gt(v),op("-",y))],w:2.8,bad:[[x-y,"until",v],[x%y===0?y:x%y,"stop",v],[v,"stop",v]]};},
  w2(R){const x=R(1,3),v=R(9,24);return {code:[set(x),wh(lt(v),op("*",2))],w:2.6,bad:[[v,"stop2",v],[x*2,"until2",v],[Math.pow(2,Math.floor(Math.log2((v-1)/x)))*x,"until2",v]]};},
  /* a list */
  l1(R,k,lv){const L=list(R,lv===3?4:3,1,9);return {code:[set(0),each(L,op("+","#"))],w:lv===3?2.4:2,bad:[[L[L.length-1],"all"],[L.length,"sum"],[L.reduce((s,v)=>s+v,0)-L[0],"all"]]};},
  l2(R){const v=R(3,6),L=list(R,5,1,9);const n=L.filter(q=>q>v).length;return {code:[set(0),each(L,iff(of(gt(v)),[op("+",1)]))],w:2.5,bad:[[L.length-n,"big",v],[L.length,"big",v],[L.filter(q=>q>v).reduce((s,q)=>s+q,0),"cnt"]]};},
  l3(R){const L=list(R,4,2,19),m=Math.max(...L);return {code:[set(0),each(L,iff({of:"#",o:">",v:"box"},[put()]))],w:2.7,bad:[[L[3],"keep"],[L[0],"keep"],[Math.min(...L),"keep"]],top:m};},
  l4(R){const L=list(R,4,2,18);return {code:[set(20),each(L,iff({of:"#",o:"<",v:"box"},[put()]))],w:2.7,bad:[[L[3],"keep2"],[Math.max(...L),"keep2"],[L[0],"keep2"]]};},
  l5(R){const L=list(R,4,1,9),E=L.filter(v=>v%2===0),s=q=>q.reduce((x,v)=>x+v,0);return {code:[set(0),each(L,iff(of(even),[op("+","#")]))],w:3,bad:[[s(L),"evens"],[s(L)-s(E),"evens"],[E.length,"sum"]]};},
  l6(R){const v=R(4,6),L=list(R,4,1,9),B=L.filter(q=>q>v),n=L.length-B.length,s=B.reduce((x,q)=>x+q,0);return {code:[set(5),each(L,iff(of(gt(v)),[op("+","#")],[op("-",1)]))],w:3.8,bad:[[5+s,"small"],[s-n,"was",5],[5+B.length-n,"sum"]]};},
  /* the machine */
  f1(R){const c=R(2,5);return mach(R,[1,c],5,8,1.7);},
  f2(R){const m=R(2,3);return mach(R,[m,0],4,6,2);},
  f3(R){const m=R(2,3),c=[1,-1,2][R(0,2)];return mach(R,[m,c],4,7,2.9);},
  f4(R){const m=R(2,4),c=R(2,5)*(R(0,1)?1:-1);return mach(R,[m,m===2&&c===-4?-3:c],5,9,3.4);}
};
function mach(R,f,x0,x1,w){
  const F=v=>v*f[0]+f[1];let p=1;while(F(p)<1)p++;const q=p+(f[0]===1?R(2,3):1),x=Math.max(q+1,R(x0,x1));
  return {pairs:[[p,F(p)],[q,F(q)]],x,f,w,bad:[[F(q)+(x-q),"mach"],[x+(F(q)-q),"mach"],[F(x)+1,"near"],[F(x)-f[1]||F(x)+2,"mach"]]};
}
/* which are asked at what depth, on each level */
const ASK=[
  [["c1","c2","b1"],["c4","c3","b2","b3"],["b3","b4","c5","f1"],["b4","b5","c6","f2","f1"]],
  [["c1","c2","b1"],["c4","c3","b2","b3"],["b3","b4","c5","f1"],["b4","b5","c6","f2","f1"]],
  [["c7","b6","b7","c5"],["i1","b8","c8","f2","b6"],["b9","c9","f3","w1","l1"],["b10","l1","i1","w1","f3","c10"]],
  [["b10","c10","w1","f3","i1"],["b11","l2","i2","w2","l1"],["l3","b12","f4","i3","l5"],["l4","l6","i2","b12","l5","i3"]]
];
const MOST=[20,20,45,79];
/* the other way round: which number is missing, for the goal to come out? Only where one number does it */
const GAP={c1:1,c2:1,c3:1,c4:1,c5:1,c7:1,c8:1,c9:1,c10:1,b1:1,b2:1,b3:1,b4:1,b5:1,b6:1,b7:1,b8:1,b9:1,b10:1,b11:1,b12:1,l1:1}, SHARE=[.28,.28,.34,.36];
const HOLE={v:(n,v)=>{n.v=v;},n:(n,v)=>{n.n=v;},L:(n,v)=>{n.L[n.hole.i]=v;}};
/* his number goes into the hole: what comes out then */
function fill(Q,v){HOLE[Q.gap.hole.f](Q.gap,v);return solve(Q);}
function gap(Q,r){
  const A2=[];const go=B=>{for(const n of B){if(n.t==="set"&&n.v>0||n.t==="op"&&typeof n.v==="number")A2.push([n,"v",0,n.v]);if(n.t==="r")A2.push([n,"n",0,n.n]);if(n.t==="each")n.L.forEach((v,i)=>A2.push([n,"L",i,v]));if(n.b)go(n.b);}};go(Q.code);
  const goal=Q.ans;
  while(A2.length){
    const [n,f,i,v]=A2.splice(Math.floor(r()*A2.length),1)[0];if(v>9)continue;
    n.hole={f,i};Q.gap=n;let one=0,ok=1;
    for(let q=0;q<10;q++){const s=fill(Q,q);if(s.v===goal)one++;if(s.S.length>40||s.S.some(o=>Math.abs(o.v)>999))ok=0;}
    fill(Q,v);
    if(ok&&one===1){Q.goal=goal;Q.ans=v;Q.w=Q.w*1.2+.3;
      const O=[v],near=[v+1,v-1,v+2,v-2,v+3,v-3,v-4].filter(q=>q>=(f==="n"?1:0)&&q<=9);while(O.length<4){const q=near.splice(Math.floor(r()*Math.min(3,near.length)),1)[0];O.push(q);}
      for(let q=3;q>0;q--){const j=Math.floor(r()*(q+1));[O[q],O[j]]=[O[j],O[q]];}
      Q.opts=O;Q.bad=O.filter(q=>q!==v).map(q=>[q,"goal"]);return true;}
    delete n.hole;delete Q.gap;
  }
  return false;
}
/* one question: never the same kind twice in a row, and always four different answers to choose from */
function ask(r,lv,tier,K,mem){
  const R=(a0,b0)=>a0+Math.floor(r()*(b0-a0+1)), T=ASK[lv][tier];
  for(let q=0;q<200;q++){
    const id=T[Math.floor(r()*T.length)];if(q<60&&(mem.asks||[]).includes(id))continue;
    const k=K.slice(0,2);if(r()<.5)k.reverse();
    const Q=Z[id](R,k,lv);Q.id=id;const s=solve(Q);
    if(!Number.isInteger(s.v)||s.v<0||s.v>MOST[lv]||s.S.length>17||s.S.some(o=>o.v!=null&&(o.v<0||o.v>99||!Number.isInteger(o.v))))continue;
    if(!Q.want&&s.S.filter(o=>o.n&&o.n.t!=="each"&&o.n.t!=="set").length<1&&!Q.pairs)continue;      // something has to happen to it
    if(id==="l2"&&(s.v<1||s.v>4)||id==="l5"&&s.v===0||id==="l3"&&Q.code[1].L[3]===s.v||id==="l4"&&Q.code[1].L[3]===s.v)continue;
    Q.ans=s.v;Q.S=s.S;
    const seen=new Set([s.v]),B=[];for(const b of Q.bad){if(!Number.isInteger(b[0])||b[0]<0||b[0]>99||seen.has(b[0]))continue;seen.add(b[0]);B.push(b);}
    for(const d of [1,-1,2,-2,3])if(B.length<3){const v=s.v+d;if(v>=0&&!seen.has(v)){seen.add(v);B.push([v,"near"]);}}
    if(B.length<3)continue;
    Q.bad=B;const O=[s.v,...B.slice(0,3).map(b=>b[0])];for(let i=3;i>0;i--){const j=Math.floor(r()*(i+1));[O[i],O[j]]=[O[j],O[i]];}
    Q.opts=O;Q.typed=lv>=2;
    if(GAP[id]&&r()<SHARE[lv])gap(Q,r);
    mem.asks=[id].concat(mem.asks||[]).slice(0,Math.min(2,T.length-2));
    return Q;
  }
  throw new Error("no question for "+lv+"/"+tier);
}
/* why v is not it */
const why=(Q,v)=>{const b=Q.bad.find(o=>o[0]===v);return b?b.slice(1):["none"];};
const kind=Q=>Q.gap?"gap":Q.pairs?"fn":Q.want?"count":Q.code.some(x=>x.t==="each")?"list":"box";
return {ask,solve,fill,gap,why,kind,ASK,Z};
})();
