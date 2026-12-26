"use strict";
/* =====================================================================
   Run, Rocky!: a slice of the rock, what stands in the way, Rolly, and what Rocky
   wears down there
   ---------------------------------------------------------------------
   The rock itself, the looks of the layers and the creatures are deep-art.js's.
   Everything that does not move is painted once and kept: a slice of the cave, a
   thing in the size it is shown at. Rolly and the helmets are drawn every frame.
   No outlines and one sun, as everywhere (CLAUDE.md, "The look").
   ===================================================================== */
window.CC_THINGS=(function(){
const A=CC_DEEPART, W=A.W, M=A.M, F=A.F, TAU=6.2832, h2=A.h2;
/* the colour of each verb, on its key, in the code and on the wall; then its dark side */
const HUE={rock:"#a4b2d6",water:"#2f9fe0",root:"#4fae52",door:"#e8659c",ice:"#62c9ef",pit:"#8b67d6",fire:"#ff6d3f",mL:"#ff8fb0",mR:"#5fc6ff",mJ:"#8fdc6a",mS:"#ffc24a"};
const DARK={rock:"#6a779f",water:"#1b6aa3",root:"#2f7736",door:"#a93a6c",ice:"#2f8bb5",pit:"#5a3f9a",fire:"#b43c1b",mL:"#c25478",mR:"#2c88bd",mJ:"#559c37",mS:"#bd8413"};
/* ---- the verbs, drawn for the keys: bright, with a dark line round them, so
   that they are read on any colour and at any size ---- */
const LINE="#1d1236";
const PIC=(()=>{
  const o=(d,w)=>'<path d="'+d+'" fill="none" stroke="'+LINE+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>',
    l=(d,c,w)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>',
    f=(d,c)=>'<path d="'+d+'" fill="'+c+'" stroke="'+LINE+'" stroke-width="4" stroke-linejoin="round"/>',
    p=(d,c,a)=>'<path d="'+d+'" fill="'+c+'"'+(a?' opacity="'+a+'"':"")+'/>',
    arrow=r=>'<g transform="rotate('+r+' 32 32)">'+f("M32 8 L54 31 H41 V55 H23 V31 H10 Z","#fff")+'</g>';
  return {
    rock:o("M13 53 L42 21",12)+l("M13 53 L42 21","#c9863f",6)+l("M12.4 51.6 L40 21","#f0bd7c",2)+f("M17 9 C37 3 61 24 57 47 C53 35 47 27 41 22 C35 17 27 12 17 9 Z","#eef3ff")+p("M23 11 C38 9 52 21 55 35 C49 24 38 15 23 11 Z","#ffffff")+p("M57 45 C53 34 47 27 41 22 L44 20 C51 25 56 35 57 45 Z","#a9b8de"),
    water:f("M5 41 C5 41 18 26 32 26 C46 26 59 41 59 41 V52 C59 52 46 38 32 38 C18 38 5 52 5 52 Z","#d99a55")+o("M16 32 V45 M27 27.5 V38.5 M37 27.5 V38.5 M48 32 V45",2.6)+l("M7 40 C7 40 19 28 32 28 C45 28 57 40 57 40","#ffd9a0",2.4)+o("M9 38 V22 M55 38 V22",9)+l("M9 38 V22 M55 38 V22","#c9863f",4.6)+o("M9 23 C20 14 44 14 55 23",6.4)+l("M9 23 C20 14 44 14 55 23","#ffe6bd",2.8),
    root:o("M14 55 L39 17",12)+l("M14 55 L39 17","#c9863f",6)+l("M13.2 53.6 L37 17","#f0bd7c",2)+f("M27 15 L37 8 C46 5 57 13 60 29 C52 26 45 29 40 36 L32 29 Z","#eef3ff")+p("M37 11 C45 9 53 15 56 25 C50 22 44 16 37 11 Z","#ffffff")+p("M60 29 C52 26 45 29 40 36 L37.5 33.6 C43 25 50 23 58 25.6 Z","#a9b8de"),
    door:'<circle cx="22" cy="22" r="11.5" fill="none" stroke="'+LINE+'" stroke-width="13"/>'+o("M30 30 L54 54 M45 45 L53 37 M36.5 36.5 L43 30",13)+'<circle cx="22" cy="22" r="11.5" fill="none" stroke="#ffd34d" stroke-width="6.4"/>'+l("M30 30 L54 54 M45 45 L53 37 M36.5 36.5 L43 30","#ffd34d",6.4)+l("M13 19 A10 10 0 0 1 24 11.6","#fff6cf",2.6),
    ice:f("M33 4 C45 17 55 25 55 40 C55 52 45 60 32 60 C19 60 9 52 9 40 C9 31 15 26 20 18 C22 24 25 26 28 26 C25 17 27 10 33 4 Z","#ff8a2b")+p("M33 25 C41 33 46 37 46 45 C46 52 40 57 32 57 C24 57 18 52 18 45 C18 39 22 36 25 31 C27 35 29 36 31 36 C30 32 31 28 33 25 Z","#ffd34d")+p("M32 41 C36 45 38 47 38 51 C38 54.4 35.4 57 32 57 C28.6 57 26 54.4 26 51 C26 47 29.6 45 32 41 Z","#fff8dd"),
    pit:'<ellipse cx="33" cy="51" rx="22" ry="8.6" fill="'+LINE+'"/><ellipse cx="33" cy="52" rx="16" ry="5" fill="#000"/>'+o("M9 41 C11 11 45 5 51 27",13)+l("M9 41 C11 11 45 5 51 27","#fff",6.4)+f("M39 27 L62 23 L54.6 42 Z","#fff"),
    fire:o("M14 22 C14 4 50 4 50 22",9)+l("M14 22 C14 4 50 4 50 22","#dfe8ff",4)+f("M8 22 H56 L50 54 C49.4 57.6 46.4 60 43 60 H21 C17.6 60 14.6 57.6 14 54 Z","#4fb4ff")+p("M12 25 H22 L25 57 H21.4 C19 57 17.4 55.6 17 53.4 Z","#a8dcff")+f("M8 22 C8 17 56 17 56 22 C56 28 8 28 8 22 Z","#d6f3ff"),
    mL:arrow(-90),mR:arrow(90),mJ:arrow(0),
    mS:o("M50 38 A19 19 0 1 1 46 18",14)+l("M50 38 A19 19 0 1 1 46 18","#fff",7)+f("M36 22 L56 26 L54 5 Z","#fff")
  };
})();
/* as pictures for the canvas, from the first time the cave is opened */
const IMG={};
function load(){for(const k in PIC)if(!IMG[k]){const i=IMG[k]=new Image();i.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="192" height="192">'+PIC[k]+'</svg>');}}
/* on a canvas, its middle at (x,y) */
const verb=(g,k,x,y,s)=>{const i=IMG[k];if(i&&i.complete&&i.naturalWidth)g.drawImage(i,x-s/2,y-s/2,s,s);};

/* ---- a slice of the cave: `open(x,y)`, rows y0 to y0+n ---- */
function paint(open,y0,n,L,T,D,seed){
  const w=(W+2*M)*T,h=n*T,c=document.createElement("canvas"),g=c.getContext("2d");
  c.width=Math.round(w*D);c.height=Math.round(h*D);g.scale(D,D);
  const Y=y0*T,r=CC_GATES.rng(seed*977+13);
  g.fillStyle=L.wall[0];g.fillRect(0,0,w,h+4);
  for(let i=0;i<n*1.6;i++){g.globalAlpha=.25+.3*r();g.fillStyle=r()<.6?L.wall[1]:A.mixc(L.wall[0],"#000000",.35);g.beginPath();g.ellipse(r()*w,r()*h,T*(.4+r()*1.5),T*(.25+r()*.7),r()*3,0,7);g.fill();}
  g.globalAlpha=.3;g.fillStyle=L.face[0];
  for(let i=0;i<n*3;i++){const s=T*(.03+r()*.05);g.beginPath();g.ellipse(r()*w,r()*h,s*1.4,s,r()*3,0,7);g.fill();}
  g.save();A.STUCK[L.deco](g,r,w,h,T,L,seed);g.restore();g.globalAlpha=1;
  const S=A.moved(A.shape(open,y0-2,y0+n+2,T,.13),0,-Y);
  A.faces(g,S,L,T);
  g.save();g.clip(A.moved(S,0,-F*T*.93));g.strokeStyle="rgba(20,10,20,.28)";g.lineWidth=T*.035;g.lineCap="round";
  for(let y=0;y<=n;y++)for(let x=0;x<W;x++){if(!open(x,y+y0)||open(x,y+y0-1)||h2(x*3,y+y0,5)<.4)continue;const X=(x+M+.15+h2(x,y+y0,6)*.7)*T,Q=y*T;g.beginPath();g.moveTo(X,Q-F*T*.86);g.lineTo(X+(h2(x,y,8)-.5)*T*.14,Q-F*T*(.35+h2(x,y,9)*.2));g.stroke();}
  g.restore();
  g.fillStyle=L.floor[0];g.fill(S);
  g.save();g.clip(S);
  for(let y=-1;y<=n;y++)for(let x=0;x<W;x++){if((x+y+y0)&1)continue;g.fillStyle=L.floor[1];g.fillRect((x+M)*T,y*T,T,T);}
  for(let y=-1;y<=n;y++)for(let x=0;x<W;x++){if(!open(x,y+y0))continue;const q=h2(x,y+y0,11);if(q<.26){const X=(x+M+.2+h2(x,y+y0,12)*.6)*T,Q=(y+.2+h2(x,y+y0,13)*.6)*T,s=T*(.05+q*.12);g.fillStyle="rgba(20,10,20,.18)";g.beginPath();g.ellipse(X+s*.5,Q+s*.5,s*1.5,s,0,0,7);g.fill();g.fillStyle=A.mixc(L.floor[0],"#ffffff",.22);g.beginPath();g.ellipse(X,Q,s*1.4,s,0,0,7);g.fill();}}
  g.restore();
  g.save();g.clip(S);const out=new Path2D();out.rect(-T*3,-T*3,w+T*6,h+T*6);out.addPath(S);
  g.shadowColor="rgba(10,4,20,.75)";g.shadowBlur=T*.5*D;g.shadowOffsetX=T*.06*D;g.shadowOffsetY=T*.16*D;g.fillStyle="#000";g.fill(out,"evenodd");g.restore();
  g.strokeStyle=L.rim;g.globalAlpha=.16;g.lineWidth=T*.05;g.stroke(S);g.globalAlpha=1;
  return c;
}

/* ---- what stands in the way: a picture 1.5 tiles square, its tile in the middle ---- */
const pics=new Map();
const rr=(g,x,y,w,h,r)=>{g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);};
const lin=(g,x0,y0,x1,y1,...c)=>{const q=g.createLinearGradient(x0,y0,x1,y1);c.forEach((v,i)=>q.addColorStop(i/(c.length-1),v));return q;};
function thing(k,T,D){
  const id=k+T+"/"+D;let c=pics.get(id);if(c)return c;
  c=document.createElement("canvas");c.width=c.height=Math.round(T*1.7*D);c.lw=T*1.7;const g=c.getContext("2d");g.scale(D,D);g.translate(T*.85,T*.95);
  const s=v=>v*T;
  const shade=(a,b,y)=>{g.fillStyle="rgba(10,4,20,.38)";g.beginPath();g.ellipse(s(.05),s(y==null?.36:y),s(a),s(b),0,0,7);g.fill();};
  if(k==="rock"){shade(.44,.13);const q=A.game("🪨",Math.round(T*1.28));if(q){g.drawImage(q,-q.lw/2,-q.lw/2-s(.14),q.lw,q.lw);if(!q.width)c.late=1;}}
  else if(k==="water"){
    g.fillStyle="rgba(10,6,20,.5)";rr(g,s(-.47),s(-.4),s(.94),s(.86),s(.24));g.fill();
    g.fillStyle="#0d5f86";rr(g,s(-.45),s(-.38),s(.9),s(.82),s(.22));g.fill();
    g.fillStyle=lin(g,0,s(-.3),0,s(.44),"#1f8fc0","#49c6e6");rr(g,s(-.45),s(-.24),s(.9),s(.68),s(.2));g.fill();
    g.strokeStyle="rgba(214,250,255,.85)";g.lineWidth=s(.045);rr(g,s(-.45),s(-.38),s(.9),s(.82),s(.22));g.stroke();
    g.lineCap="round";g.strokeStyle="rgba(230,252,255,.75)";for(const [x,y,w] of [[-.2,-.02,.24],[.1,.18,.22]]){g.beginPath();g.moveTo(s(x-w/2),s(y));g.quadraticCurveTo(s(x),s(y-.09),s(x+w/2),s(y));g.stroke();}}
  else if(k==="root"){shade(.42,.12);g.lineCap="round";
    const v=(pts,w,a,b)=>{g.strokeStyle="rgba(20,10,10,.4)";g.lineWidth=s(w+.05);g.beginPath();g.moveTo(s(pts[0]),s(pts[1]));g.bezierCurveTo(...pts.slice(2).map(s));g.stroke();g.strokeStyle=lin(g,0,s(-.8),0,s(.4),a,b);g.lineWidth=s(w);g.stroke();};
    v([-.34,-.72,-.1,-.3,-.44,.05,-.26,.36],.15,"#7a5a35","#4a8a3c");v([.3,-.74,.02,-.4,.46,0,.24,.38],.16,"#87633a","#57a045");v([-.02,-.76,.26,-.4,-.24,-.02,.03,.4],.17,"#94703f","#66b24f");
    for(const [x,y,a] of [[-.36,-.18,-.6],[.4,-.28,.7],[.05,-.42,-.3],[-.2,.12,.5],[.32,.1,-.4],[.02,.02,.9]]){g.save();g.translate(s(x),s(y));g.rotate(a);g.fillStyle="#3d8f3f";g.beginPath();g.ellipse(0,0,s(.15),s(.085),0,0,7);g.fill();g.fillStyle="#8fdc6a";g.beginPath();g.ellipse(s(-.02),s(-.02),s(.1),s(.045),0,0,7);g.fill();g.restore();}}
  else if(k==="door"){shade(.46,.1,.4);g.fillStyle="#4a1433";rr(g,s(-.45),s(-.74),s(.9),s(1.14),s(.2));g.fill();g.fillStyle=lin(g,0,s(-.7),0,s(.4),"#ff9cc4","#c64a80");rr(g,s(-.38),s(-.66),s(.76),s(1.02),s(.15));g.fill();
    g.strokeStyle="rgba(96,16,58,.5)";g.lineWidth=s(.035);for(const x of [-.14,.12]){g.beginPath();g.moveTo(s(x),s(-.62));g.lineTo(s(x),s(.33));g.stroke();}
    g.fillStyle="#7a2350";for(const y of [-.48,.12])rr(g,s(-.38),s(y),s(.76),s(.12),s(.03)),g.fill();
    g.fillStyle=lin(g,0,s(-.3),0,s(.08),"#ffe58a","#e0a11f");rr(g,s(-.16),s(-.22),s(.32),s(.28),s(.06));g.fill();g.strokeStyle="#ffe58a";g.lineWidth=s(.06);g.beginPath();g.arc(0,s(-.22),s(.1),Math.PI,0);g.stroke();g.fillStyle="#6b4306";g.beginPath();g.arc(0,s(-.1),s(.045),0,7);g.fill();g.fillRect(s(-.02),s(-.1),s(.04),s(.1));}
  else if(k==="ice"){shade(.45,.12);g.fillStyle=lin(g,s(-.4),0,s(.4),0,"#5ab4e0","#2f86b8");rr(g,s(-.42),s(-.42),s(.84),s(.82),s(.12));g.fill();g.fillStyle=lin(g,0,s(-.74),0,s(-.3),"#f2fdff","#a9e4fa");rr(g,s(-.42),s(-.66),s(.84),s(.38),s(.12));g.fill();
    g.fillStyle="rgba(255,255,255,.6)";g.beginPath();g.moveTo(s(-.3),s(-.2));g.lineTo(s(-.14),s(-.2));g.lineTo(s(-.28),s(.24));g.lineTo(s(-.36),s(.24));g.fill();g.beginPath();g.moveTo(s(-.06),s(-.2));g.lineTo(s(0),s(-.2));g.lineTo(s(-.14),s(.24));g.lineTo(s(-.2),s(.24));g.fill();
    g.strokeStyle="rgba(255,255,255,.75)";g.lineWidth=s(.03);rr(g,s(-.42),s(-.66),s(.84),s(1.06),s(.12));g.stroke();}
  else if(k==="pit"){g.fillStyle="rgba(255,240,210,.25)";g.beginPath();g.ellipse(0,s(.08),s(.49),s(.4),0,0,7);g.fill();g.fillStyle="#2a1838";g.beginPath();g.ellipse(0,s(.05),s(.46),s(.37),0,0,7);g.fill();const q=g.createRadialGradient(0,s(.12),0,0,s(.05),s(.44));q.addColorStop(0,"#020105");q.addColorStop(.75,"#0a0512");q.addColorStop(1,"#3a2350");g.fillStyle=q;g.beginPath();g.ellipse(0,s(.08),s(.42),s(.33),0,0,7);g.fill();
    g.strokeStyle="rgba(30,14,40,.6)";g.lineWidth=s(.04);g.lineCap="round";for(const [a,l] of [[.3,.12],[2.7,.12],[3.6,.1],[5.6,.1]]){g.beginPath();g.moveTo(Math.cos(a)*s(.45),s(.05)+Math.sin(a)*s(.36));g.lineTo(Math.cos(a)*s(.45+l),s(.05)+Math.sin(a)*s(.36+l*.7));g.stroke();}}
  else if(k==="fire"){shade(.4,.12);g.fillStyle="#3a1d16";for(const [x,y] of [[-.26,.3],[0,.36],[.26,.3],[-.12,.24],[.14,.25]]){g.beginPath();g.ellipse(s(x),s(y),s(.17),s(.1),0,0,7);g.fill();}
    const fl=(x,h,w,a,b)=>{g.fillStyle=lin(g,0,s(.3-h),0,s(.32),a,b);g.beginPath();g.moveTo(s(x),s(.32-h));g.bezierCurveTo(s(x+w*.4),s(.3-h*.6),s(x+w),s(.1),s(x+w*.55),s(.32));g.quadraticCurveTo(s(x),s(.42),s(x-w*.55),s(.32));g.bezierCurveTo(s(x-w),s(.06),s(x-w*.2),s(.2-h*.6),s(x),s(.32-h));g.fill();};
    fl(-.2,.66,.3,"#ff8a3a","#e23d1a");fl(.21,.72,.3,"#ff8a3a","#e23d1a");fl(0,1,.38,"#ffb13d","#ff5a24");fl(.01,.62,.24,"#fff0a8","#ffb52e");}
  else if(k==="box"||k==="crate"){shade(.46,.12);g.fillStyle="#4b3d63";rr(g,s(-.43),s(-.4),s(.86),s(.8),s(.16));g.fill();g.fillStyle=lin(g,0,s(-.6),0,s(.3),"#a493c9","#6b5b93");rr(g,s(-.43),s(-.52),s(.86),s(.78),s(.18));g.fill();g.fillStyle="rgba(255,255,255,.18)";rr(g,s(-.37),s(-.48),s(.74),s(.14),s(.07));g.fill();
    if(k==="box"){g.fillStyle="#fff";g.font='700 '+Math.round(s(.52))+'px Fredoka,sans-serif';g.textAlign="center";g.textBaseline="middle";g.fillText("?",0,s(-.08));}}
  if(!c.late)pics.set(id,c);
  return c;
}
/* how it lies once it was dealt with */
function solved(g,k,X,Y,T,seed){
  if(k==="water"){g.fillStyle="rgba(4,20,40,.45)";g.fillRect(X-T*.46,Y-T*.36,T*.94,T*.84);for(let i=0;i<4;i++){g.fillStyle=i%2?"#a87342":"#c08a54";rr(g,X-T*.47+i*T*.235,Y-T*.44,T*.215,T*.9,T*.05);g.fill();g.fillStyle="rgba(255,230,180,.35)";g.fillRect(X-T*.45+i*T*.235,Y-T*.42,T*.04,T*.84);}}
  else if(k==="door"){for(const d of [-1,1]){g.fillStyle="#4a1433";rr(g,X+d*T*.44-T*.06,Y-T*.74,T*.12,T*1.12,T*.04);g.fill();g.fillStyle="#e8659c";rr(g,X+d*T*.44-T*.03,Y-T*.7,T*.05,T*1.04,T*.02);g.fill();}}
  else if(k==="ice"){g.fillStyle="rgba(150,220,250,.55)";g.beginPath();g.ellipse(X,Y+T*.2,T*.38,T*.17,0,0,7);g.fill();g.fillStyle="rgba(255,255,255,.5)";g.beginPath();g.ellipse(X-T*.1,Y+T*.15,T*.14,T*.04,0,0,7);g.fill();}
  else if(k==="fire"){g.fillStyle="#2b1a18";for(const [x,y] of [[-.22,.26],[.04,.32],[.26,.25]]){g.beginPath();g.ellipse(X+x*T,Y+y*T,T*.15,T*.08,0,0,7);g.fill();}}
  else if(k==="root"){g.strokeStyle="#7a5a35";g.lineCap="round";g.lineWidth=T*.13;for(const x of [-.3,.02,.28]){g.beginPath();g.moveTo(X+x*T,Y-T*.74);g.lineTo(X+x*T+T*.03,Y-T*.6);g.stroke();}g.fillStyle="#7fce5e";for(let i=0;i<4;i++){g.beginPath();g.ellipse(X+(h2(seed,i,1)-.5)*T*.7,Y+T*(.12+h2(seed,i,2)*.26),T*.09,T*.045,h2(seed,i,3)*3,0,7);g.fill();}}
  else if(k==="rock"){g.fillStyle="rgba(225,220,238,.6)";for(let i=0;i<5;i++){g.beginPath();g.ellipse(X+(h2(seed,i,4)-.5)*T*.7,Y+T*(.05+h2(seed,i,5)*.34),T*.075,T*.05,0,0,7);g.fill();}}
  else return false;
  return true;
}

/* ---- Rolly: as big as the tunnel, and all he wants is to play tag ----
   A round armadillo: a cream face in a shell of plates. (x,y) his middle, r how
   big, a how far he has rolled, o {t, sit, mood, hug} */
function rolly(g,x,y,r,a,o){
  o=o||{};const t=o.t||0,sit=!!o.sit,cx=r*.3,cy=r*.1,cr=r*.79;
  const eye=(ex,ey)=>{
    if(o.mood==="sleep"||o.mood==="happy"){g.strokeStyle="#3a1f12";g.lineWidth=r*.075;g.lineCap="round";g.beginPath();if(o.mood==="happy")g.arc(ex,ey+r*.07,r*.14,Math.PI*1.1,Math.PI*1.9);else g.arc(ex,ey-r*.04,r*.14,Math.PI*.12,Math.PI*.88);g.stroke();return;}
    g.fillStyle="#fff";g.beginPath();g.ellipse(ex,ey,r*.2,r*.245,0,0,TAU);g.fill();g.strokeStyle="rgba(90,43,26,.35)";g.lineWidth=r*.03;g.stroke();
    g.fillStyle="#2a1530";g.beginPath();g.ellipse(ex+r*.045,ey+r*.035,r*.125,r*.16,0,0,TAU);g.fill();g.fillStyle="#fff";g.beginPath();g.arc(ex+r*.0,ey-r*.045,r*.055,0,TAU);g.fill();g.beginPath();g.arc(ex+r*.09,ey+r*.1,r*.026,0,TAU);g.fill();};
  const ear=(X,Y,q)=>{g.save();g.translate(X,Y);g.rotate(q);g.fillStyle="#c4682a";g.beginPath();g.moveTo(-r*.17,r*.16);g.bezierCurveTo(-r*.24,-r*.22,-r*.08,-r*.42,0,-r*.42);g.bezierCurveTo(r*.08,-r*.42,r*.24,-r*.22,r*.17,r*.16);g.fill();g.fillStyle="#ffb9a3";g.beginPath();g.ellipse(0,-r*.08,r*.085,r*.2,0,0,TAU);g.fill();g.restore();};
  g.save();g.translate(x,y);
  if(sit){const br=Math.sin(t/420)*.02;g.scale(1.03+br,.97-br);
    g.fillStyle="#b5541a";for(const d of [-1,1]){g.beginPath();g.ellipse(d*r*.42,r*.93,r*.31,r*.16,0,0,TAU);g.fill();}g.fillStyle="#e79a54";for(const d of [-1,1]){g.beginPath();g.ellipse(d*r*.42,r*.9,r*.24,r*.1,0,0,TAU);g.fill();}}
  g.save();g.rotate(sit?0:a);
  if(sit){ear(-r*.46,-r*.86,-.42);ear(r*.5,-r*.84,.42);}else{ear(r*.02,-r*.97,-.12);ear(r*.62,-r*.76,.62);}
  // the shell: all of him, and the plates lie over his back
  const q=g.createRadialGradient(-r*.2,-r*.35,r*.1,0,0,r*1.05);q.addColorStop(0,"#ffc65c");q.addColorStop(.6,"#f0913a");q.addColorStop(1,"#c9631f");
  g.fillStyle=q;g.beginPath();g.arc(0,0,r,0,TAU);g.fill();
  g.save();g.beginPath();g.arc(0,0,r,0,TAU);g.clip();
  const X0=sit?0:cx,Y0=sit?r*.14:cy,R0=sit?r*.74:cr, from=sit?Math.PI*.92:Math.PI*.36, to=sit?Math.PI*2.08:Math.PI*1.7, n=sit?6:7;
  for(let i=0;i<=n;i++){const q=lerp0(from,to,i/n),c=Math.cos(q),s=Math.sin(q),nx=-s,ny=c,B=r*.16;
    g.beginPath();g.moveTo(X0+c*R0*.86,Y0+s*R0*.86);g.quadraticCurveTo(X0+c*r*1.05+nx*B,Y0+s*r*1.05+ny*B,X0+c*r*1.7,Y0+s*r*1.7);
    g.strokeStyle="rgba(122,48,10,.5)";g.lineWidth=r*.075;g.stroke();
    g.beginPath();g.moveTo(X0+c*R0*.86+nx*r*.06,Y0+s*R0*.86+ny*r*.06);g.quadraticCurveTo(X0+c*r*1.05+nx*(B+r*.06),Y0+s*r*1.05+ny*(B+r*.06),X0+c*r*1.7+nx*r*.06,Y0+s*r*1.7+ny*r*.06);
    g.strokeStyle="rgba(255,226,150,.55)";g.lineWidth=r*.035;g.stroke();}
  // the edge of the shell, and his face in it
  g.fillStyle="#a84d16";g.beginPath();g.arc(X0-(sit?0:r*.02),Y0+(sit?0:0),R0*1.05,0,TAU);g.fill();
  const f=g.createRadialGradient(X0-r*.1,Y0-r*.25,r*.1,X0,Y0,R0);f.addColorStop(0,"#fff6e0");f.addColorStop(.7,"#ffe7bd");f.addColorStop(1,"#f3c98c");
  g.fillStyle=f;g.beginPath();g.arc(X0+(sit?0:r*.03),Y0+r*.02,R0*.98,0,TAU);g.fill();
  g.restore();
  const F0=sit?0:r*.32,F1=sit?-r*.1:-r*.06,sp=sit?.29:.28;
  for(const d of [-1,1])eye(F0+d*r*sp,F1-r*.06);
  g.fillStyle="rgba(255,112,120,.5)";for(const d of [-1,1]){g.beginPath();g.ellipse(F0+d*r*.5,F1+r*.24,r*.13,r*.09,0,0,TAU);g.fill();}
  g.fillStyle="#5a2b1a";g.beginPath();g.ellipse(F0,F1+r*.17,r*.12,r*.085,0,0,TAU);g.fill();g.fillStyle="rgba(255,255,255,.55)";g.beginPath();g.ellipse(F0-r*.035,F1+r*.145,r*.035,r*.02,0,0,TAU);g.fill();
  if(o.mood==="sleep"){const e=.6+.4*Math.sin(t/420);g.fillStyle="#7c1f2c";g.beginPath();g.ellipse(F0,F1+r*.36,r*.055*(1+e*.6),r*.05*(1+e),0,0,TAU);g.fill();}
  else{g.fillStyle="#7c1f2c";g.beginPath();g.moveTo(F0-r*.29,F1+r*.29);g.quadraticCurveTo(F0,F1+r*.35,F0+r*.29,F1+r*.29);g.quadraticCurveTo(F0+r*.26,F1+r*.66,F0,F1+r*.66);g.quadraticCurveTo(F0-r*.26,F1+r*.66,F0-r*.29,F1+r*.29);g.fill();
    g.save();g.clip();g.fillStyle="#ff8d97";g.beginPath();g.ellipse(F0,F1+r*.64,r*.2,r*.12,0,0,TAU);g.fill();g.fillStyle="#fff";g.fillRect(F0-r*.11,F1+r*.28,r*.1,r*.13);g.fillRect(F0+r*.01,F1+r*.28,r*.1,r*.13);g.restore();}
  g.restore();
  // the light on him does not turn with him
  const s=g.createRadialGradient(-r*.38,-r*.5,r*.1,0,0,r*1.02);s.addColorStop(0,"rgba(255,250,226,.34)");s.addColorStop(.5,"rgba(255,246,214,0)");s.addColorStop(1,"rgba(70,16,30,.42)");g.fillStyle=s;g.beginPath();g.arc(0,0,r,0,TAU);g.fill();
  if(sit){for(const d of [-1,1]){g.save();g.translate(d*r*.8,r*.26);g.rotate(d*(o.hug?.55:-.35));g.fillStyle="#b5541a";g.beginPath();g.ellipse(0,0,r*.17,r*.33,0,0,TAU);g.fill();g.fillStyle="#f0a254";g.beginPath();g.ellipse(-r*.015,-r*.02,r*.135,r*.29,0,0,TAU);g.fill();g.restore();}}
  g.restore();
}
const lerp0=(a,b,t)=>a+(b-a)*t;

/* what stands on Rocky's helmet. `w` 0 is behind the dome, 1 over it; X and Y are
   the canvas's own numbers: the dome is 108 wide and its top is at -134 */
function top(g,k,w,X,Y,fx,ah){
  const P=(pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(X(x)+fx*.5,Y(y)):g.moveTo(X(x)+fx*.5,Y(y)));g.closePath();g.fill();};
  const sz=Math.abs(Y(-10)-Y(0))/10;
  if(k==="ice"&&!w){for(const [x,h,b,t] of [[-34,34,15,-8],[30,30,14,9],[-3,50,18,2]]){P([[x-b,-112],[x+t-b*.35,-126-h*.75],[x+t,-126-h],[x+t+b*.4,-126-h*.72],[x+b,-112]],"#8adcff");P([[x-b,-112],[x+t-b*.35,-126-h*.75],[x+t,-126-h],[x+t-1,-112]],"#e6faff");}}
  else if(k==="leaf"&&!w){g.strokeStyle="#2f7736";g.lineWidth=7*sz;g.lineCap="round";g.beginPath();g.moveTo(X(0)+fx*.5,Y(-128));g.quadraticCurveTo(X(-3)+fx*.5,Y(-150),X(2)+fx*.5,Y(-160));g.stroke();
    for(const [d,c] of [[-1,"#8fdc6a"],[1,"#5fc04f"]]){g.fillStyle=c;g.beginPath();g.moveTo(X(1)+fx*.5,Y(-158));g.bezierCurveTo(X(d*14)+fx*.5,Y(-194),X(d*46)+fx*.5,Y(-184),X(d*50)+fx*.5,Y(-168));g.bezierCurveTo(X(d*34)+fx*.5,Y(-150),X(d*12)+fx*.5,Y(-150),X(1)+fx*.5,Y(-158));g.fill();}}
  else if(k==="fire"&&!w){const f=(x,h,b,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(X(x)+fx*.5,Y(-126-h));g.bezierCurveTo(X(x+b*.5)+fx*.5,Y(-126-h*.5),X(x+b*1.1)+fx*.5,Y(-132),X(x+b*.7)+fx*.5,Y(-108));g.lineTo(X(x-b*.7)+fx*.5,Y(-108));g.bezierCurveTo(X(x-b*1.1)+fx*.5,Y(-130),X(x-b*.2)+fx*.5,Y(-126-h*.4),X(x)+fx*.5,Y(-126-h));g.fill();};
    f(-30,30,20,"#ff5a24");f(31,34,20,"#ff5a24");f(0,54,27,"#ff8a2b");f(1,32,16,"#ffd34d");}
  else if(k==="moon"&&!w){const x=X(4)+fx*.5,y=Y(-158),r=25*sz;g.fillStyle="#ffe27a";g.beginPath();g.arc(x,y,r,.35,Math.PI*2-.75);g.quadraticCurveTo(x+r*.02,y-r*.1,x+r*.94,y+r*.34);g.fill();
    for(const [a,b,q] of [[-42,-146,8],[40,-166,6]]){const u=X(a)+fx*.5,v=Y(b),s=q*sz;g.fillStyle="#fff";g.beginPath();for(let i=0;i<8;i++){const t=i*Math.PI/4,z=i%2?s*.36:s;g.lineTo(u+Math.sin(t)*z,v-Math.cos(t)*z);}g.fill();}}
  else if(k==="ears"&&!w){for(const d of [-1,1]){g.save();g.translate(X(d*33)+fx*.4,Y(-122));g.rotate(d*.34);g.scale(sz,sz);g.fillStyle="#c4682a";g.beginPath();g.moveTo(-17,14);g.bezierCurveTo(-26,-26,-10,-52,0,-54);g.bezierCurveTo(10,-52,26,-26,17,14);g.fill();g.fillStyle="#ffb9a3";g.beginPath();g.ellipse(0,-18,9,23,0,0,7);g.fill();g.restore();}}
  else if(k==="crown"&&w){P([[-34,-118],[-42,-160],[-19,-140],[0,-170],[19,-140],[42,-160],[34,-118]],"#c98a10");P([[-32,-121],[-39,-155],[-18,-136],[0,-164],[18,-136],[39,-155],[32,-121]],"#ffdf6b");
    for(const [x,y,c] of [[-42,-161,"#ff6f9f"],[0,-171,"#7fe2ff"],[42,-161,"#ff6f9f"]]){g.fillStyle=c;g.beginPath();g.arc(X(x)+fx*.5,Y(y),6*sz,0,7);g.fill();}}
  else if(k==="bow"){if(!w){["#ff6f9f","#ffb04d","#ffe66b","#7fe28f","#7fc7ff","#c79bff"].forEach((c,i)=>{g.strokeStyle=c;g.lineWidth=7.4*sz;g.beginPath();g.ellipse(X(0),Y(-100),Math.abs(X(76-i*6.6)-X(0)),(82-i*6.6)*sz,0,Math.PI,Math.PI*2);g.stroke();});}
    else{g.save();g.beginPath();g.moveTo(X(-54),Y(-86));g.quadraticCurveTo(X(-54),Y(-134),X(0),Y(-134));g.quadraticCurveTo(X(54),Y(-134),X(54),Y(-86));g.closePath();const q=g.createLinearGradient(X(-54),0,X(54),0);["#ffffff","#efe6ff","#d9ccff"].forEach((c,i)=>q.addColorStop(i/2,c));g.fillStyle=q;g.fill();g.restore();}}
}

/* ---------------- a picture by itself, for a key, a card or the way home ----------------
   Who is on it: a friend by its number, or Rolly rolling and Rolly sitting. In one
   colour it is a shape. They are made at three times their size and kept. */
const kept=new Map(), he=()=>lang==="he";
const sheet=(s,f)=>{const c=document.createElement("canvas");c.width=c.height=s*3;const g=c.getContext("2d");g.scale(3,3);f(g);return c;};
function who(i,s,shade){
  const id=i+"/"+s+"/"+(shade||"")+lang;let c=kept.get(id);if(c)return c;
  c=sheet(s,g=>{
    if(i==="rolly")rolly(g,s*.5,s*.5,s*.43,0,{});
    else if(i==="rollySit")rolly(g,s*.5,s*.56,s*.36,0,{sit:1,mood:"happy"});
    else{const l=CHASE_FRIENDS[i].l,fl=A.FLIES[A.kindOf(l)];A.creature(g,l,s*.5,s*(fl?.95:.85),s*(fl?.72:.79),0,he()?-1:1);}
    if(shade){g.globalCompositeOperation="source-in";g.setTransform(1,0,0,1,0,0);g.fillStyle=shade;g.fillRect(0,0,s*3,s*3);}
  });
  kept.set(id,c);return c;
}
const url=c=>c.url||(c.url=c.toDataURL());
const whoURL=(i,s,shade)=>url(who(i,s,shade));
/* somebody nobody has met: a shape in the dark, and eyes. Where the eyes are, on a
   picture 170 wide of one that looks to the left */
const EYES={0:[[37,103]],1:[[68,70],[96,70]],2:[[22,100]],3:[[49,102]],4:[[68,67],[100,67]],5:[[67,70],[99,70]],6:[[31,99]],7:[[53,75]],8:[[70,107],[92,107]],rollySit:[[67,84],[99,84]]};
function shadeURL(i,s,shade){
  const id="?"+i+"/"+s+"/"+shade+lang;let c=kept.get(id);if(c)return url(c);
  const a=who(i,s,shade);c=document.createElement("canvas");c.width=c.height=a.width;const g=c.getContext("2d"),k=s*3/170;g.drawImage(a,0,0);
  for(const [x,y] of EYES[i]){const X=(he()?x:170-x)*k,Y=y*k,r=9.5*k,d=he()?-1:1;g.fillStyle="#ffe58f";g.beginPath();g.arc(X,Y,r,0,7);g.fill();g.fillStyle="#1a1030";g.beginPath();g.ellipse(X+d*r*.22,Y+r*.08,r*.48,r*.6,0,0,7);g.fill();g.fillStyle="#fff";g.beginPath();g.arc(X-r*.02,Y-r*.26,r*.2,0,7);g.fill();}
  kept.set(id,c);return url(c);
}
/* one of the things in the way, cut close */
function thingURL(k,s){
  const id="t"+k+"/"+s;let c=kept.get(id);if(c)return url(c);
  const T=40,D=3,q=thing(k,T,D),z=T*1.3*D;c=document.createElement("canvas");c.width=c.height=s*3;c.getContext("2d").drawImage(q,(T*.85-T*.65)*D,(T*.95-T*.86)*D,z,z,0,0,s*3,s*3);
  kept.set(id,c);return url(c);
}
/* Rocky in one of his looks: his head for the line on top (40), all of him for the wardrobe (64) */
function rockyURL(l,z){
  const id="r"+CHASE_LOOKS.indexOf(l)+"/"+z;let c=kept.get(id);if(c)return url(c);
  c=sheet(z,g=>{g.scale(z/40,z/40);const Q=CC_RIG.pose("idle",0,0,{fs:0,dir:2});Q.bulb="run";CC_RIG.drawStill(g,20,z>40?37.4:36,z>40?.36:.42,CC_RIG.DIRYAW[2],l.c,Q,{t:0,glow:false,kind:"rocky",wear:{},look:l.rig});});
  kept.set(id,c);return url(c);
}
/* what was painted before the pictures it is made of had loaded is let go */
function fresh(){pics.clear();kept.clear();}
return {load,paint,thing,solved,rolly,top,HUE,DARK,PIC,verb,rr,who,whoURL,shadeURL,thingURL,rockyURL,fresh};
})();
