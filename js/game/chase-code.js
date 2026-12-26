"use strict";
/* =====================================================================
   Run, Rocky!: how code looks on the walls of the cave
   ---------------------------------------------------------------------
   Two things are painted here, both out of chips like the ones on the player's own
   keys: the little program over a gate, and the code a door asks about. A program
   goes the way the player reads, in Hebrew from the right; a sum on a chip goes
   from left to right in both languages, because "x − 2" is not "2 − x".

   Sizes are in `s`, the side of one chip. Nothing here knows about the run: what is
   lit, where it stands and how big it is come from chase-scene.js, and chase-ui.js
   has the same code as a picture (`url`) and in words (`say`, for a screen reader).
   ===================================================================== */
window.CC_CHASECODE=(function(){
const V=CC_THINGS, A=CC_DEEPART, X=CHASE_TXT, w=CC_CHASE.w, he=()=>lang==="he";
const FONT="px Fredoka,sans-serif";
let ruler=null;
const wide=(t,z)=>{if(!ruler)ruler=document.createElement("canvas").getContext("2d");ruler.font="700 "+z+FONT;return ruler.measureText(t).width;};
/* one of the game's own pictures (it goes by its emoji), in the size it is shown at */
const stamps=new Map();
function stamp(g,ch,x,y,s){
  s=Math.max(4,Math.round(s));const k=ch+s;let c=stamps.get(k);if(!c&&(c=A.game(ch,s)))stamps.set(k,c);
  if(c)g.drawImage(c,x-c.lw/2,y-c.lw/2,c.lw,c.lw);
}
const text=(g,t,x,y,z,col,dir,al)=>{g.font="700 "+z+FONT;g.textAlign=al||"center";g.textBaseline="middle";g.direction=dir||"ltr";g.fillStyle=col;g.fillText(t,x,y);};
const box=(g,x,y,a,b,r,col)=>{g.fillStyle=col;V.rr(g,x,y,a,b,r);g.fill();};
/* yes and no */
const tick=(g,x,y,r)=>{g.fillStyle="rgba(10,30,20,.55)";g.beginPath();g.arc(x,y+r*.12,r*1.16,0,7);g.fill();g.fillStyle="#fff";g.beginPath();g.arc(x,y,r*1.12,0,7);g.fill();g.fillStyle="#23a94c";g.beginPath();g.arc(x,y,r*.92,0,7);g.fill();
  g.strokeStyle="#fff";g.lineWidth=r*.32;g.lineCap="round";g.lineJoin="round";g.beginPath();g.moveTo(x-r*.42,y+r*.02);g.lineTo(x-r*.1,y+r*.36);g.lineTo(x+r*.46,y-r*.34);g.stroke();};
const cross=(g,x,y,r)=>{g.fillStyle="#fff";g.beginPath();g.arc(x,y,r*1.12,0,7);g.fill();g.fillStyle="#e2435a";g.beginPath();g.arc(x,y,r*.92,0,7);g.fill();
  g.strokeStyle="#fff";g.lineWidth=r*.32;g.lineCap="round";g.beginPath();g.moveTo(x-r*.36,y-r*.36);g.lineTo(x+r*.36,y+r*.36);g.moveTo(x+r*.36,y-r*.36);g.lineTo(x-r*.36,y+r*.36);g.stroke();};
/* one verb: a chip in its colour, with a ring when it is the one that runs */
function verb(g,k,x,y,s,on,bad){
  box(g,x-s*.46,y-s*.44,s*.92,s*.94,s*.26,V.DARK[k]);box(g,x-s*.46,y-s*.47,s*.92,s*.88,s*.26,bad?"#ff4d63":V.HUE[k]);V.verb(g,k,x,y-s*.035,s*.68);
  if(on){g.strokeStyle=bad?"#ffd0d6":"#fff";g.lineWidth=s*.09;V.rr(g,x-s*.5,y-s*.52,s,s*1.04,s*.3);g.stroke();}
}

/* ---------------- what is written on a chip ----------------
   Pieces: {t} words, {p} a number on a plate, {i} the box, {q} the number that is
   missing. A chip is a list of groups: the groups follow each other as the player
   reads, and inside a group it is always left to right. */
const SIGN={"+":"+","-":"−","*":"×","/":"÷"};
const condOf=c=>c.o==="even"?(L=>he()?L.reverse():L)([c.of==="#"?{p:"#"}:{i:"📦"},{t:w("even")}]):[c.of==="#"?{p:"#"}:{i:"📦"},{t:c.o},c.v==="box"?{i:"📦"}:{t:String(c.v)}];
const headOf=n=>n.hole&&n.t!=="each"?[n.t==="set"?[{i:"📦"},{t:"="},{q:1}]:[{t:n.t==="r"?"×":SIGN[n.o]},{q:1}]]
  :n.t==="set"?[[{i:"📦"},{t:"= "+n.v}]]:n.t==="op"?[n.v==="#"?[{t:SIGN[n.o]},{p:"#"}]:[{t:SIGN[n.o]+n.v}]]:n.t==="put"?[[{i:"📦"},{t:"="},{p:"#"}]]
  :n.t==="r"?[[{t:"×"+n.n}]]:n.t==="wh"?[[{t:w("while")}],condOf(n.c)]:n.t==="if"?[[{t:w("if")}],condOf(n.c)]
  :n.t==="each"?[[{t:w("each")}],[{p:"#"}],[{t:w("in")}],...n.L.map((v,i)=>[n.hole&&n.hole.i===i?{q:1,at:i}:{p:v,at:i}])]:[];
const pieceW=(o,s)=>o.q?s*.72:o.t!=null?wide(o.t,s*.54):o.i?s*.62:Math.max(s*.6,wide(String(o.p),s*.5)+s*.22);
const groupW=(L,s)=>L.reduce((n,o,j)=>n+pieceW(o,s)+(j?s*.09:0),0);
const gapOf=(H,i,s)=>i?s*(H.length>4&&i>3?.09:.2):0;            // the numbers of a list stand close together
const headW=(H,s)=>H.reduce((x,L,i)=>x+gapOf(H,i,s)+groupW(L,s),0);
/* one group, from x on. While the code runs a # says which number it is (`num`), and
   the one of a list that it is at (`at`) is marked; `put` is what stands where one is missing */
function group(g,L,x,y,s,at,num,put){
  for(const o of L){
    const wd=pieceW(o,s), on=o.at!=null&&o.at===at;
    if(o.q){
      box(g,x,y-s*.38,wd,s*.76,s*.19,put?"#fff3cf":"#2a1c08");g.strokeStyle=on?"#8fffd8":"#ffd66b";g.lineWidth=s*.075;if(!put)g.setLineDash([s*.15,s*.1]);g.stroke();g.setLineDash([]);
      text(g,put||"?",x+wd/2,y+s*.03,s*.56,put?"#3a2210":"#ffe27a");
    }else if(o.t!=null)text(g,o.t,x,y+s*.03,s*.54,"#fff","ltr","left");
    else if(o.i)stamp(g,o.i,x+wd/2,y-s*.01,s*.66);
    else{box(g,x,y-s*.33,wd,s*.66,s*.17,on?"#fff":"#f1e4c8");if(on){g.strokeStyle="#8fffd8";g.lineWidth=s*.09;g.stroke();}text(g,String(o.p==="#"&&num!=null?num:o.p),x+wd/2,y+s*.03,s*.5,"#3a2210");}
    x+=wd+s*.09;
  }
}

/* ---------------- the code a door asks about ----------------
   Where each of its chips stands, from where the reading starts. A list is long, so
   what is done with every number of it stands on a second line (`tall`). It is asked
   for in every frame, so it is kept with the question. */
function layout(Q,s){
  const k=Math.round(s*100)+lang, c=Q.__b||(Q.__b=new Map());let b=c.get(k);if(!b)c.set(k,b=place(Q,s));return b;
}
function place(Q,s){
  const out=[], gap=s*.12;let tall=0;
  const go=(B,x,d,ln)=>{for(const n of B){
    const b={n,x,d,ln:ln||0};out.push(b);
    if(n.t==="a"){b.w=s;x+=s+gap;continue;}
    b.H=headOf(n);const h=headW(b.H,s);
    if(n.t==="each"){b.box=b.two=tall=1;b.h=h;b.w=Math.max(h+s*.5,go(n.b,x+s*.2,d+1,1)-gap-x+s*.2);}
    else if(n.b){
      b.box=1;b.h=h;let q=go(n.b,x+s*.26+h+s*.2,d+1,ln)-gap;
      if(n.e){b.ex=q+gap;b.eh=wide(w("else"),s*.5);q=go(n.e,b.ex+b.eh+s*.18,d+1,ln)-gap;}
      b.w=q-x+s*.12;
    }else b.w=Math.max(s,h+s*.42);
    x=b.x+b.w+gap;
  }return x;};
  if(Q.pairs){                                                  // a machine: what went in, and what came out
    let x=0;for(const p of [...Q.pairs,[Q.x,null]]){const last=p[1]==null, a={n:{t:"io"},x,d:0,p,last,w:s*.3+pieceW({p:p[0]},s)+s*.62+(last?0:pieceW({p:p[1]},s))};out.push(a);x+=a.w+gap*1.6;}
    return {out,w:x-gap*1.6,tall};
  }
  const all=go(Q.code,0,0)-gap;return {out,w:all,tall};
}
const ROW=1.1;                                                  // how far apart its two lines are
/* the whole of it, its middle at (cx,cy). `lit` is the step that runs now */
function question(g,Q,cx,cy0,s,lit){
  const B=layout(Q,s), rtl=he(), at=x=>rtl?cx+B.w/2-x:cx-B.w/2+x, num=lit?lit.num:null;let cy=cy0;
  const groups=(H,x,i0,n)=>H.forEach((L,i)=>{x+=gapOf(H,i,s);const wd=groupW(L,s);group(g,L,rtl?at(x)-wd:at(x),cy,s,i0,n,Q.put);x+=wd;});
  const piece=(p,x)=>{const a=pieceW({p},s);group(g,[{p}],rtl?at(x)-a:at(x),cy,s);return a;};
  for(const b of B.out){
    cy=cy0+(B.tall?(b.ln?.5:-.5)*s*ROW:0);
    const n=b.n,x0=at(b.x),x1=at(b.x+b.w),l=Math.min(x0,x1),on=lit&&lit.n===n,lp=lit&&lit.L.find(q=>q.n===n);
    if(n.t==="io"){
      box(g,l,cy-s*.47,b.w,s*.94,s*.26,"#43376f");if(on||b.last){g.strokeStyle=on?"#8fffd8":"rgba(255,214,107,.85)";g.lineWidth=s*.06;g.stroke();}
      let x=b.x+s*.15;x+=piece(b.p[0],x)+s*.1;
      const u=at(x),v=at(x+s*.42),d=Math.sign(v-u);g.strokeStyle="#ffd66b";g.lineWidth=s*.1;g.lineCap="round";g.lineJoin="round";g.beginPath();g.moveTo(u,cy);g.lineTo(v,cy);g.moveTo(v-d*s*.16,cy-s*.16);g.lineTo(v,cy);g.lineTo(v-d*s*.16,cy+s*.16);g.stroke();
      if(!b.last)piece(b.p[1],x+s*.52);
    }else if(n.t==="a")verb(g,n.k,(x0+x1)/2,cy,s,on);
    else if(b.box){                                             // a loop or a question: what is in it stands on it
      const h=s*(1.12-b.d*.09);box(g,l,cy-h/2,b.w,h+(b.two?s*ROW:0),s*.3,n.t==="if"?(b.d>1?"#7d3fa3":"#8d47b4"):b.d?"#d98f2e":"#b87420");
      if(lp){g.strokeStyle="#ffe27a";g.lineWidth=s*.07;g.stroke();}
      if(n.t==="r"&&lp){const t=(lp.i+1)+"/"+n.n;text(g,t,at(b.x+s*.23+b.h/2),cy+s*.03,Math.min(s*.54,s*.54*(b.h+s*.24)/wide(t,s*.54)),"#fff");}
      else groups(b.H,b.x+s*.2,lp&&n.t==="each"?lp.i:null,n.t==="each"?null:num);
      if(n.e)text(g,w("else"),at(b.ex-s*.02),cy+s*.03,s*.5,"#f2dcff",rtl?"rtl":"ltr",rtl?"right":"left");
    }else{
      box(g,l,cy-s*.44,b.w,s*.94,s*.26,"#0c6b64");box(g,l,cy-s*.47,b.w,s*.88,s*.26,"#19a79b");
      if(on){g.strokeStyle="#fff";g.lineWidth=s*.09;V.rr(g,l-s*.04,cy-s*.52,b.w+s*.08,s*1.04,s*.3);g.stroke();}
      groups(b.H,b.x+(b.w-headW(b.H,s))/2,null,num);
    }
  }
}
/* how big its chips can be in a place so wide, and how tall it is then */
const fit=(Q,room,most)=>{const b=layout(Q,100);return Math.min(b.tall?most*.56:most,100*room/b.w);};
const tall=(Q,s)=>s*(layout(Q,s).tall?1.12+ROW:1.12);
/* the same as a picture, for the line where the player's own code stands */
function url(Q,s){
  const W=Math.ceil(layout(Q,s).w+6),H=Math.ceil(tall(Q,s)+s*.1),D=3,c=document.createElement("canvas");c.width=W*D;c.height=H*D;const g=c.getContext("2d");g.scale(D,D);question(g,Q,W/2,H/2,s,null);
  return {u:c.toDataURL(),w:W,h:H};
}
/* and in words */
function say(Q){
  if(Q.pairs)return Q.pairs.map(p=>p[0]+": "+p[1]).join(", ")+", "+Q.x+": ?";
  const c=q=>(q.of==="#"?w("num"):w("box"))+" "+(q.o==="even"?w("even"):q.o+" "+(q.v==="box"?w("box"):q.v)), sum=n=>SIGN[n.o]+" "+(n.v==="#"?w("num"):n.v);
  const one=n=>{
    if(n.t==="a")return w(X.act[n.k]);
    if(n.t==="each")return w("each")+" "+w("num")+" "+n.L.map((v,i)=>n.hole&&n.hole.i===i?"?":v).join(" ")+": ("+go(n.b)+")";
    if(n.t==="set")return w("box")+" = "+(n.hole?"?":n.v);
    if(n.t==="put")return w("box")+" = "+w("num");
    if(n.t==="op")return n.hole?SIGN[n.o]+" ?":sum(n);
    if(n.t==="r")return w("times",n.hole?"?":n.n)+": ("+go(n.b)+")";
    return w(n.t==="wh"?"while":"if")+" "+c(n.c)+": ("+go(n.b)+")"+(n.e?", "+w("else")+": ("+go(n.e)+")":"");
  }, go=B=>B.map(one).join(", ");
  return go(Q.code);
}

/* ---------------- the player's own code, over its gate ----------------
   A question in it is about the number on the thing in front of Rocky. */
const askOf=c=>condOf({of:"#",o:c.o,v:c.v}), askW=c=>groupW(askOf(c),92)/100;
/* where every chip of a program stands: a loop is a box round what is in it */
function boxes(T,s){
  const out=[], gap=s*.1;let i=0;
  const go=(x,d)=>{while(i<T.length){
    const c=T[i++];if(c.t==="e"){if(d)return x;continue;}
    if(c.t==="r"){const b={c,x,d,loop:1};out.push(b);b.w=go(x+s*(c.n?1.02:.98),d+1)-x+s*.02;x+=b.w+gap;}
    else{const k=c.t==="q"?s*(c.c?2.75+askW(c.c):2.5):s;out.push({c,x,d,w:k});x+=k+gap;}
  }return x;};
  return {w:Math.max(0,go(0,0)-gap),out};
}
/* one of them, its middle at (x,y). `lit` it is the one that runs, "a" and "b" which
   half of a question; `it` how far its loop is */
function chip(g,c,x,y,s,lit,bad,it){
  const d=he()?-1:1;
  if(c.t==="a")return verb(g,c.k,x,y,s,lit,bad&&lit);
  if(c.t==="r"){g.font="700 "+Math.round(s*.6)+FONT;g.textAlign="center";g.textBaseline="middle";g.fillStyle="#fff";g.direction="ltr";g.fillText(c.n?(it?(it.i+1)+"/"+it.n:"×"+c.n):"∞",x,y+s*.05,s*.95);return;}
  if(c.t==="m"){                                                // the code before this one: the bat has it
    box(g,x-s*.46,y-s*.44,s*.92,s*.94,s*.26,"#6b3689");box(g,x-s*.46,y-s*.47,s*.92,s*.88,s*.26,bad&&lit?"#ff4d63":"#9c53c4");
    const f=V.who(1,Math.round(s*.86));g.drawImage(f,x-s*.43,y-s*.46,s*.86,s*.86);if(lit){g.strokeStyle="#fff";g.lineWidth=s*.09;V.rr(g,x-s*.5,y-s*.52,s,s*1.04,s*.3);g.stroke();}return;
  }
  if(c.c){                                                      // a question: what for yes, and what for no
    const H=askOf(c.c), cw=askW(c.c), all=2.75+cw, wd=groupW(H,s*.92);let u=x-d*s*(all/2-.12);box(g,x-s*all/2,y-s*.5,s*all,s*1.02,s*.28,"#7d3fa3");
    group(g,H,d<0?u-wd:u,y,s*.92);u+=d*(s*(cw+.12));
    [c.a,c.b].forEach((k,i)=>{(i?cross:tick)(g,u+d*s*.16,y,s*.17);if(k)verb(g,k,u+d*s*.8,y,s,lit===(i?"b":"a"),bad&&lit===(i?"b":"a"));u+=d*s*1.3;});return;
  }
  [["blue",c.a],["red",c.b]].forEach(([m,k],i)=>{               // …or about the mushroom on it
    const X2=x+d*(i?.62:-.62)*s,im=A.IMG[m],on=lit===(i?"b":"a");if(k)verb(g,k,X2+d*s*.12,y,s,on,bad&&on);if(im&&im.complete)g.drawImage(im,X2-d*s*.42-s*.27,y-s*.02,s*.54,s*.54);
  });
}
return {FONT,stamp,text,tick,cross,layout,question,fit,tall,url,say,boxes,chip,askW,fresh(){stamps.clear();}};
})();
