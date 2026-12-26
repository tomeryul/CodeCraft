"use strict";
/* =====================================================================
   The Deep, painted
   ---------------------------------------------------------------------
   Everything still is painted once for each stretch of 25 rows (`paint`): the
   rock, the face it shows along the top of every chamber, the floor, the
   station, the signs. What moves, and the light, is drawn every frame by
   deep-ui.js. Seen from above and a little from the front, as the world is
   (terrain.js), with the same sun: a rock face is lit along its top edge and
   dark at its foot.

   The first eight layers have a look and a name each, made by hand. Below them
   `look` makes one from the layer's number, the same for every player, and
   never the same twice in the first three hundred.

   `creature` is who comes up from each layer below the fifth to live in the
   town (deep.js), and `find` a picture of whatever a layer gave.
   ===================================================================== */
window.CC_DEEPART=(function(){
const {W,SEG,LAYER}=CC_DEEP;
const M=.5, F=.66;                                   // wall seen on each side, and how tall a rock face is, in tiles
const TAU=6.2832;

/* ---------------- a layer's look ----------------
   wall top (dark, light), its face from the top down, the floor's two tones,
   the rim that catches light, what floats in the air, and what is in the rock */
const LOOK=[
  {name:["The Roots","השורשים"],           wall:["#2b1a1c","#3b2624"],face:["#a5734f","#4a2b25"],floor:["#9a7051","#916849"],rim:"#d9a673",glow:"255,236,190",deco:"roots"},
  {name:["Lantern Cave","מערת הפנסים"],    wall:["#171a35","#242a4e"],face:["#7480b8","#2b3160"],floor:["#7a88b8","#717fae"],rim:"#b4c2f4",glow:"255,224,160",deco:"stone"},
  {name:["The Buried City","העיר הקבורה"], wall:["#1c2a2b","#294040"],face:["#8fae8c","#365650"],floor:["#a3ba94","#99b18a"],rim:"#dcecb8",glow:"180,255,226",deco:"brick"},
  {name:["The Quiet Ice","הקרח השקט"],     wall:["#0f2643","#19406a"],face:["#8fd0ee","#2a628f"],floor:["#a5d8ee","#99cfe8"],rim:"#effcff",glow:"226,246,255",deco:"ice"},
  {name:["The Glowing Garden","הגן הזוהר"],wall:["#22133a","#371f58"],face:["#b06ad0","#4c2772"],floor:["#a678c4","#9b6cb9"],rim:"#efc0ff",glow:"240,190,255",deco:"shards"},
  {name:["The Warm Heart","הלב החם"],      wall:["#2d1013","#4b1c1b"],face:["#d0603a","#66221c"],floor:["#b06a50","#a66147"],rim:"#ffb673",glow:"255,170,110",deco:"stone"},
  {name:["The Dust Shore","חוף האבק"],     wall:["#2a2418","#403724"],face:["#c9ad6e","#5e4c2a"],floor:["#cdb680","#c3ab74"],rim:"#fff0b8",glow:"255,240,190",deco:"shells"},
  {name:["The Upside-Down Forest","היער ההפוך"],wall:["#12281c","#1d422c"],face:["#64a868","#235238"],floor:["#7fb87a","#75ae70"],rim:"#d2f7a8",glow:"206,255,190",deco:"roots"}
];
/* the names below them: a place, and what kind of one (in Hebrew a he or a she).
   Never what it looks like: its colours are drawn apart from its name */
const PLACE=[["Lake","האגם",0],["Cave","המערה",1],["Library","הספרייה",1],["Valley","העמק",0],["Workshop","הסדנה",1],["Palace","הארמון",0],["Harbour","הנמל",0],
  ["Stage","הבמה",1],["Maze","המבוך",0],["Kitchen","המטבח",0],["Orchard","הפרדס",0],["Museum","המוזיאון",0],["Shore","החוף",0],["Greenhouse","החממה",1],["Hall","האולם",0],["Nest","הקן",0],["Village","הכפר",0]];
const KIND=[["Whispering","הלוחש","הלוחשת"],["Winding","המתפתל","המתפתלת"],["Sleepy","המנומנם","המנומנמת"],["Floating","המרחף","המרחפת"],["Buzzing","המזמזם","המזמזמת"],
  ["Forgotten","הנשכח","הנשכחת"],["Singing","המזמר","המזמרת"],["Echoing","המהדהד","המהדהדת"],["Giant","הענק","הענקית"],["Ticking","המתקתק","המתקתקת"],["Secret","הסודי","הסודית"],
  ["Sparkling","הנוצץ","הנוצצת"],["Shy","הביישן","הביישנית"],["Round","העגול","העגולה"],["Dancing","הרוקד","הרוקדת"],["Ancient","העתיק","העתיקה"],["Tiny","הזעיר","הזעירה"],
  ["Lost","האבוד","האבודה"],["Crooked","העקום","העקומה"]];
const h2=(x,y,s)=>{let h=Math.imul(x*374761393+y*668265263+(s||0)*1442695041,1274126177);h=Math.imul(h^(h>>>13),1103515245);return ((h^(h>>>16))>>>0)/4294967296;};
const hsl=(h,s,l)=>{const a=s*Math.min(l,1-l), f=n=>{const k=(n+(h%360+360)%360/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,"0");};return "#"+f(0)+f(8)+f(4);};
const rgb=h=>{const n=parseInt(h.slice(1),16);return [n>>16&255,n>>8&255,n&255];};
const mixc=(a,b,t)=>{const A=rgb(a),B=rgb(b);return "rgb("+A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(",")+")";};
/* the same share of colour is a neon in green, and in red it hides Rocky */
const near=(h,a,w)=>Math.max(0,1-Math.abs(((h-a)%360+540)%360-180)/w);
const soft=(h,s)=>s*(1-.42*near(h,120,75)-.25*near(h,60,45)-.36*near(h,0,45)-.22*near(h,310,45));
const DECO=["shells","gears","shards","brick","stars","roots","ice","stone"];
const looks=new Map();
function look(l){
  if(l<LOOK.length)return LOOK[l];
  let q=looks.get(l); if(q)return q;
  const i=l-LOOK.length, h=i*137.508+212, [s,v]=[[.36,.62],[.26,.72],[.46,.52],[.2,.66],[.4,.57]][i%5], p=PLACE[i%PLACE.length], k=KIND[(i*7+Math.floor(i/PLACE.length)*3)%KIND.length];
  q={name:["The "+k[0]+" "+p[0],p[1]+" "+k[1+p[2]]],hue:h%360,wall:[hsl(h+10,soft(h,.44),.12),hsl(h+6,soft(h,.4),.2)],face:[hsl(h-6,soft(h,s+.12),.57),hsl(h+8,soft(h,.42),.25)],
    floor:[hsl(h-12,soft(h-12,s),v),hsl(h-12,soft(h-12,s),v-.035)],rim:hsl(h-26,.86,.84),glow:rgb(hsl(h-30,.9,.86)).join(","),deco:DECO[(i*3+Math.floor(i/8))%DECO.length]};
  looks.set(l,q);
  return q;
}
const layerName=l=>twL(look(l).name);
/* a layer in a list: a little of its floor, in its own rock */
const dot=l=>{const L=look(l);return '<i class="dp-dot" aria-hidden="true" style="--a:'+L.floor[0]+';--b:'+L.face[1]+';--c:'+L.rim+'"></i>';};

/* ---------------- the signs ----------------
   Small pictures, one source for the cave and for the page */
const N='xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"';
const cap=(a,b,c,k)=>`<radialGradient id="${k}" cx=".36" cy=".26" r=".85"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
const shroom=(a,b,c,dot,k)=>`<svg ${N}><defs>${cap(a,b,c,k)}<linearGradient id="${k}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff6e2"/><stop offset="1" stop-color="#cdb491"/></linearGradient></defs>
<path d="M33 45 Q32 38 33.4 33 H38 Q39.4 39 38.6 45 Z" fill="url(#${k}s)"/><path d="M26.6 34.6 Q27.4 25.6 35.6 25.4 Q43.8 25.6 44.8 34.6 Q40 36.8 35.6 36.8 Q31 36.8 26.6 34.6 Z" fill="url(#${k})"/>
<path d="M14.6 46 Q13.4 35 15.6 27 H22.6 Q24.6 36 23.6 46 Z" fill="url(#${k}s)"/><path d="M1.6 28.6 Q3 7.6 19 7 Q35 7.6 36.6 28.6 Q28 32.6 19 32.6 Q10 32.6 1.6 28.6 Z" fill="url(#${k})"/>
<g fill="${dot}"><ellipse cx="12" cy="17" rx="3.4" ry="2.8"/><ellipse cx="22.4" cy="13.4" rx="2.6" ry="2.1"/><ellipse cx="26.8" cy="22.6" rx="3" ry="2.4"/><ellipse cx="15.6" cy="25.8" rx="2" ry="1.5"/><ellipse cx="34" cy="30.4" rx="1.7" ry="1.3"/><ellipse cx="39.6" cy="32.6" rx="1.4" ry="1"/></g></svg>`;
const lamp=on=>`<svg ${N}><defs><radialGradient id="lg" cx=".5" cy=".6" r=".65">${on?'<stop offset="0" stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffd35e"/><stop offset="1" stop-color="#ff9a2e"/>':'<stop offset="0" stop-color="#59608a"/><stop offset="1" stop-color="#2c3154"/>'}</radialGradient></defs>
<path d="M17 10 Q24 0 31 10" fill="none" stroke="#8d94ab" stroke-width="2.4" stroke-linecap="round"/><path d="M13.4 16.4 L19 9.4 H29 L34.6 16.4 Z" fill="#6e7590"/><path d="M13.4 16.4 L19 9.4 H23 L20 16.4 Z" fill="#a9b0c8"/>
<rect x="14" y="16" width="20" height="23" rx="4" fill="url(#lg)"/>${on?'<path d="M24 21 Q30 28.4 27.6 33.2 Q26.4 35.8 24 35.8 Q21.6 35.8 20.4 33.2 Q18.4 28.6 24 21 Z" fill="#fff8d2"/>':'<path d="M23 35.6 V31.4 M25 35.6 V32.2" stroke="#1d2140" stroke-width="1.6" stroke-linecap="round"/>'}
<path d="M17.4 16.4 V39 M30.6 16.4 V39" stroke="#6e7590" stroke-width="2"/><rect x="11.6" y="38" width="24.8" height="5.4" rx="2.4" fill="#6e7590"/><rect x="12.6" y="38.4" width="12" height="1.8" rx=".9" fill="#a9b0c8"/></svg>`;
const arrow=r=>`<svg ${N}><defs><linearGradient id="aw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0b877"/><stop offset="1" stop-color="#a5672c"/></linearGradient></defs>
<rect x="21.4" y="30" width="5.2" height="16" rx="1.6" fill="#7a4c26"/><g ${r?"":'transform="matrix(-1 0 0 1 48 0)"'}><path d="M4.6 10.6 H31 L44.6 21.6 L31 32.6 H4.6 Q3 32.6 3 31 V12.2 Q3 10.6 4.6 10.6 Z" fill="url(#aw)"/><path d="M4.6 10.6 H31 L34 13 H5.4 V31 Q3 32.6 3 31 V12.2 Q3 10.6 4.6 10.6 Z" fill="#ffd9a4" opacity=".55"/>
<path d="M10.4 21.6 H29 M23 15.4 L30 21.6 L23 27.8" fill="none" stroke="#4d2a10" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
const plate=`<svg ${N}><defs><linearGradient id="pl" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#eef3e2"/><stop offset="1" stop-color="#92a58d"/></linearGradient></defs><path d="M8 7 H40 Q44 7 44 11 V34 Q44 41 37 42 Q24 45 11 42 Q4 41 4 34 V11 Q4 7 8 7 Z" fill="#4d6257"/><path d="M8 5 H40 Q43.4 5 43.4 9 V31.4 Q43.4 38.4 36.6 39.4 Q24 42 11.4 39.4 Q4.6 38.4 4.6 31.4 V9 Q4.6 5 8 5 Z" fill="url(#pl)"/><path d="M9 9 H39 V31 Q39 34.6 35 35.4 Q24 37.6 13 35.4 Q9 34.6 9 31 Z" fill="#24403c"/></svg>`;
const wallIc=`<svg ${N}><rect x="4" y="7" width="40" height="34" rx="5" fill="#4a2f2c"/><g fill="#a5734f"><rect x="6.6" y="9.6" width="16" height="8.6" rx="2.4"/><rect x="24.8" y="9.6" width="16.6" height="8.6" rx="2.4"/><rect x="6.6" y="20.2" width="9" height="8.6" rx="2.4"/><rect x="17.8" y="20.2" width="13.6" height="8.6" rx="2.4"/><rect x="33.6" y="20.2" width="7.8" height="8.6" rx="2.4"/><rect x="6.6" y="30.8" width="16" height="7.8" rx="2.4"/><rect x="24.8" y="30.8" width="16.6" height="7.8" rx="2.4"/></g></svg>`;
const door=`<svg ${N}><rect x="3" y="12" width="42" height="24" rx="5" fill="#4a2f2c"/><rect x="17" y="8" width="14" height="32" rx="4" fill="#f2c794"/><path d="M24 15 V31 M18.8 26.4 L24 32 L29.2 26.4" fill="none" stroke="#5b3516" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const side=r=>`<svg ${N}><g ${r?"":'transform="matrix(-1 0 0 1 48 0)"'}><path d="M6 24 H33 M22 12 L34.6 24 L22 36" fill="none" stroke="#fff" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M43 9 V39" stroke="#ffd66b" stroke-width="5" stroke-linecap="round" stroke-dasharray="7 9"/></g></svg>`;
const swap=`<svg ${N}><path d="M7 17 H37 M28 8 L38.4 17 L28 26" fill="none" stroke="#fff" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M41 33 H11 M20 24 L9.6 33 L20 42" fill="none" stroke="#ffd66b" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const same=`<svg ${N}><path d="M7 17 H37 M28 8 L38.4 17 L28 26" fill="none" stroke="#fff" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 35 H37 M28 26 L38.4 35 L28 44" fill="none" stroke="#ffd66b" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const SVG={same,blue:shroom("#d3f4ff","#4cc0ff","#1f74cf","#eafaff","m"),red:shroom("#ffd0cc","#ff5f62","#bf2545","#fff1ea","m"),
  lit:lamp(true),dark:lamp(false),arrR:arrow(true),arrL:arrow(false),num:plate,wall:wallIc,passed:door,goR:side(true),goL:side(false),swap};
const src=k=>"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(SVG[k]);
/* as pictures for the canvas, from the first time the cave is opened */
const IMG={};
function images(then){
  let left=0;
  for(const k in SVG)if(!IMG[k]){const i=IMG[k]=new Image();left++;i.onload=i.onerror=()=>{if(!--left&&then)then();};i.src=src(k);}
  return !left;
}
const game=(ch,s)=>CC_SPRITES.canvas(ch,s)||CC_ICONS.canvas(ch,s);

/* ---------------- the shape of the open ground ----------------
   The edges between open cells and rock, linked into loops, their corners
   rounded, every point moved a hair so that no wall is ruled with a ruler. */
function shape(is,ya,yb,T,wob){
  const E=new Map(), add=(a,b,c,d)=>{const k=a+","+b;if(!E.has(k))E.set(k,[]);E.get(k).push([c,d]);};
  for(let y=ya;y<=yb;y++)for(let x=-1;x<=W;x++)if(is(x,y)){
    if(!is(x,y-1)||y===ya)add(x,y,x+1,y);
    if(!is(x+1,y))add(x+1,y,x+1,y+1);
    if(!is(x,y+1)||y===yb)add(x+1,y+1,x,y+1);
    if(!is(x-1,y))add(x,y+1,x,y);
  }
  const P=new Path2D(), q=(x,y)=>[(x+M+(h2(x,y,1)-.5)*wob)*T,(y+(h2(x,y,2)-.5)*wob)*T];
  while(E.size){
    const k0=E.keys().next().value;let [x,y]=k0.split(",").map(Number), px=null; const loop=[];
    for(;;){
      const k=x+","+y, L=E.get(k);if(!L)break;
      let i=0;
      if(L.length>1&&px){const d=[x-px[0],y-px[1]];i=L.findIndex(n=>n[0]-x===-d[1]&&n[1]-y===d[0]);if(i<0)i=0;}
      const n=L.splice(i,1)[0];if(!L.length)E.delete(k);
      loop.push([x,y]);px=[x,y];[x,y]=n;
    }
    if(loop.length<3)continue;
    const V=loop.map(p=>q(p[0],p[1])), m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const s=m(V[V.length-1],V[0]);P.moveTo(s[0],s[1]);
    for(let i=0;i<V.length;i++){const e=m(V[i],V[(i+1)%V.length]);P.quadraticCurveTo(V[i][0],V[i][1],e[0],e[1]);}
    P.closePath();
  }
  return P;
}
const moved=(P,dx,dy)=>{const Q=new Path2D();Q.addPath(P,new DOMMatrix([1,0,0,1,dx,dy]));return Q;};
/* the rock faces, from their lit top edge down to the dark at their foot */
function faces(g,S,L,T){
  const n=14;
  for(let i=0;i<n;i++){const t=i/(n-1);g.fillStyle=i===0?L.rim:mixc(L.face[0],L.face[1],Math.pow(t,.8));g.fill(moved(S,0,-F*T*(1-(i===0?0:.05+t*.93))));}
}

/* ---------------- what is stuck in the rock ---------------- */
const STUCK={
  stone(){},
  roots(g,r,w,h,T,L,k){
    for(let i=0;i<16;i++){let x=r()*w,y=r()*h;g.strokeStyle=k<2?"#7d5a3c":L.face[0];g.globalAlpha=k<2?.55:.4;g.lineCap="round";
      for(let q=0,wd=T*.12;q<6;q++){const nx=x+(r()-.5)*T*.9,ny=y+T*(.25+r()*.35);g.lineWidth=wd;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(r()-.5)*T*.5,(y+ny)/2,nx,ny);g.stroke();x=nx;y=ny;wd*=.76;}}
  },
  brick(g,r,w,h,T,L){
    g.strokeStyle=L.wall[1];g.lineWidth=T*.05;g.globalAlpha=.8;
    for(let y=0;y<h;y+=T*.42){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();for(let x=(Math.round(y/T/.42)%2)*T*.45;x<w;x+=T*.9){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+T*.42);g.stroke();}}
  },
  ice(g,r,w,h,T,L){
    for(let i=0;i<26;i++){const x=r()*w,y=r()*h,s=T*(.2+r()*.5);g.globalAlpha=.2+.25*r();g.fillStyle=L.face[0];g.beginPath();g.moveTo(x,y-s);g.lineTo(x+s*.28,y);g.lineTo(x,y+s*.3);g.lineTo(x-s*.28,y);g.fill();}
  },
  /* clusters of crystal, each shard with a lit side */
  shards(g,r,w,h,T,L){
    for(let i=0;i<13;i++){const x=r()*w,y=r()*h;g.globalAlpha=.3+.25*r();
      for(let q=0;q<3;q++){const a=-.7+q*.7+(r()-.5)*.4, s=T*(.3+r()*.4), d=T*.09;g.save();g.translate(x,y);g.rotate(a);
        g.fillStyle=L.face[0];g.beginPath();g.moveTo(-d,0);g.lineTo(-d,-s*.7);g.lineTo(0,-s);g.lineTo(0,0);g.fill();g.fillStyle=L.face[1];g.beginPath();g.moveTo(d,0);g.lineTo(d,-s*.7);g.lineTo(0,-s);g.lineTo(0,0);g.fill();g.restore();}}
  },
  /* shells of long ago, curled up in it */
  shells(g,r,w,h,T,L){
    g.strokeStyle=L.face[0];g.lineCap="round";
    for(let i=0;i<14;i++){const x=r()*w,y=r()*h,s=T*(.16+r()*.22),o=r()*TAU;g.globalAlpha=.3+.2*r();g.lineWidth=s*.24;g.beginPath();
      for(let a=0;a<=TAU*2.1;a+=.3){const q=s*(.12+a/(TAU*2.1)*.95);g[a?"lineTo":"moveTo"](x+Math.cos(a+o)*q,y+Math.sin(a+o)*q);}g.stroke();}
  },
  gears(g,r,w,h,T,L){
    for(let i=0;i<9;i++){const x=r()*w,y=r()*h,s=T*(.24+r()*.36),n=8,o=r()*TAU;g.globalAlpha=.26+.2*r();g.fillStyle=L.face[0];g.beginPath();
      for(let q=0;q<n*4;q++){const a=o+q/(n*4)*TAU, d=s*(q%4<2?1:.76);g[q?"lineTo":"moveTo"](x+Math.cos(a)*d,y+Math.sin(a)*d);}g.closePath();g.moveTo(x+s*.34,y);g.arc(x,y,s*.34,0,TAU,true);g.fill();}
  },
  /* points of light, and lines from one to the next */
  stars(g,r,w,h,T,L){
    for(let i=0;i<7;i++){let x=r()*w,y=r()*h;const P=[[x,y]];for(let q=0;q<4;q++){x+=(r()-.5)*T*1.8;y+=(r()-.5)*T*1.3;P.push([x,y]);}
      g.globalAlpha=.22;g.strokeStyle=L.rim;g.lineWidth=T*.025;g.beginPath();P.forEach((p,j)=>g[j?"lineTo":"moveTo"](p[0],p[1]));g.stroke();
      g.globalAlpha=.6;g.fillStyle=L.rim;for(const p of P){const s=T*(.04+r()*.05);g.beginPath();g.moveTo(p[0],p[1]-s*2);g.lineTo(p[0]+s*.5,p[1]-s*.5);g.lineTo(p[0]+s*2,p[1]);g.lineTo(p[0]+s*.5,p[1]+s*.5);g.lineTo(p[0],p[1]+s*2);g.lineTo(p[0]-s*.5,p[1]+s*.5);g.lineTo(p[0]-s*2,p[1]);g.lineTo(p[0]-s*.5,p[1]-s*.5);g.fill();}}
  }
};

/* ---------------- one stretch, painted ----------------
   T a tile in points, D the screen's own pixels to one of them, `built` how
   many stations stand below the first (deep.js) */
function paint(C,k,T,D,built){
  const w=(W+2*M)*T, h=SEG*T, y0=k*SEG, c=document.createElement("canvas"), g=c.getContext("2d");
  c.width=Math.round(w*D);c.height=Math.round(h*D);c.k=k;c.up=[k<=built,k+1<=built].join();
  g.scale(D,D);
  const Y=y0*T, L=look(Math.floor(y0/LAYER)), r=CC_DEEP.rng(k*977+13);
  g.fillStyle=L.wall[0];g.fillRect(0,0,w,h+4);
  // the rock itself: broad stains, then what is stuck in it
  for(let i=0;i<34;i++){g.globalAlpha=.25+.3*r();g.fillStyle=r()<.6?L.wall[1]:mixc(L.wall[0],"#000000",.35);
    g.beginPath();g.ellipse(r()*w,r()*h,T*(.4+r()*1.5),T*(.25+r()*.7),r()*3,0,7);g.fill();}
  g.globalAlpha=.35;g.fillStyle=L.face[0];
  for(let i=0;i<70;i++){const x=r()*w,y=r()*h,s=T*(.03+r()*.05);g.beginPath();g.ellipse(x,y,s*1.4,s,r()*3,0,7);g.fill();}
  STUCK[L.deco](g,r,w,h,T,L,k);
  g.globalAlpha=1;
  const open=(x,y)=>y>=0?C.cell(x,y)!=="#":false;
  const S=moved(shape(open,Math.max(0,y0-3),y0+SEG+2,T,.15),0,-Y);
  faces(g,S,L,T);
  // cracks down the faces: painted before the floor, which covers what falls on it
  g.save();g.clip(moved(S,0,-F*T*.93));g.strokeStyle="rgba(20,10,20,.28)";g.lineWidth=T*.035;g.lineCap="round";
  for(let y=0;y<SEG+1;y++)for(let x=0;x<W;x++){if(!open(x,y+y0)||open(x,y+y0-1))continue;
    for(let q=0;q<2;q++){if(h2(x*3+q,y+y0,5)<.45)continue;const X=(x+M+.15+h2(x,y+y0,6+q)*.7)*T,Q=y*T;g.beginPath();g.moveTo(X,Q-F*T*.86);g.lineTo(X+(h2(x,y,8+q)-.5)*T*.14,Q-F*T*(.35+h2(x,y,9)*.2));g.stroke();}}
  g.restore();
  // the floor: a tile is still a tile, so it can be counted
  g.fillStyle=L.floor[0];g.fill(S);
  g.save();g.clip(S);
  for(let y=-1;y<=SEG;y++)for(let x=0;x<W;x++){if((x+y+y0)&1)continue;g.fillStyle=L.floor[1];g.fillRect((x+M)*T,y*T,T,T);}
  for(let y=-1;y<=SEG;y++)for(let x=0;x<W;x++){
    if(!open(x,y+y0))continue;const q=h2(x,y+y0,11);
    if(q<.3){const X=(x+M+.2+h2(x,y+y0,12)*.6)*T,Q=(y+.2+h2(x,y+y0,13)*.6)*T,s=T*(.05+q*.12);
      g.fillStyle="rgba(20,10,20,.18)";g.beginPath();g.ellipse(X+s*.5,Q+s*.5,s*1.5,s,0,0,7);g.fill();g.fillStyle=mixc(L.floor[0],"#ffffff",.22);g.beginPath();g.ellipse(X,Q,s*1.4,s,0,0,7);g.fill();}
    else if(q>.93){g.strokeStyle="rgba(20,10,20,.16)";g.lineWidth=T*.04;g.lineCap="round";const X=(x+M+.3)*T,Q=(y+.4)*T;g.beginPath();g.moveTo(X,Q);g.lineTo(X+T*.2,Q+T*.12);g.lineTo(X+T*.42,Q+T*.02);g.stroke();}
  }
  if(k<=built)boards(g,C,k,T); else pegs(g,C,k,T);
  g.restore();
  // the shade the rock throws on the floor
  g.save();g.clip(S);
  const out=new Path2D();out.rect(-T*3,-T*3,w+T*6,h+T*6);out.addPath(S);
  g.shadowColor="rgba(10,4,20,.75)";g.shadowBlur=T*.55*D;g.shadowOffsetX=T*.08*D;g.shadowOffsetY=T*.2*D;g.fillStyle="#000";g.fill(out,"evenodd");
  g.restore();
  g.strokeStyle=L.rim;g.globalAlpha=.16;g.lineWidth=T*.05;g.stroke(S);g.globalAlpha=1;
  // water
  const wet=(x,y)=>y>=0&&C.cell(x,y)==="~";
  let any=false;for(let y=0;y<SEG&&!any;y++)for(let x=0;x<W;x++)if(wet(x,y+y0))any=true;
  if(any){const Wp=moved(shape(wet,y0-1,y0+SEG,T,.1),0,-Y);
    g.save();g.clip(S);g.fillStyle="#0d5f86";g.fill(Wp);g.fillStyle="#2aa7cf";g.fill(moved(Wp,0,T*.12));
    g.save();g.clip(Wp);g.shadowColor="rgba(2,20,50,.7)";g.shadowBlur=T*.4*D;g.shadowOffsetY=T*.18*D;const o2=new Path2D();o2.rect(-T*3,-T*3,w+T*6,h+T*6);o2.addPath(Wp);g.fillStyle="#000";g.fill(o2,"evenodd");g.restore();
    g.strokeStyle="rgba(210,250,255,.6)";g.lineWidth=T*.05;g.stroke(Wp);g.restore();}
  for(const q of [k,k+1])over(g,C,q,T,(q-k)*SEG*T,q<=built);
  return c;
}

/* ---------------- a station ---------------- */
const endsOf=(C,k)=>{const s=C.seg(k).rows[0];return [s.indexOf("."),s.lastIndexOf(".")];};
/* boards on its floor */
function boards(g,C,k,T){
  const [a,b]=endsOf(C,k);
  g.fillStyle="#7b4f2b";g.fillRect((a+M-.2)*T,-T*.2,(b-a+1.4)*T,T*2);
  for(let i=0;i<6;i++){g.fillStyle=i%2?"#a87342":"#b67f4b";g.fillRect((a+M-.2)*T,(i*.33-.02)*T,(b-a+1.4)*T,T*.29);
    g.fillStyle="rgba(255,226,170,.25)";g.fillRect((a+M-.2)*T,(i*.33-.02)*T,(b-a+1.4)*T,T*.05);
    for(let x=a;x<=b+1;x++)if(h2(x,i+k*7,31)<.4){g.fillStyle="rgba(60,30,10,.45)";g.fillRect((x+M+(i%2)*.4)*T,(i*.33-.02)*T,T*.04,T*.29);}}
}
/* one the town has not built yet: pegs and a string where it will stand, and
   the first boards leaning in a corner */
function pegs(g,C,k,T){
  const [a,b]=endsOf(C,k), x0=(a+M+.25)*T, x1=(b+M+.75)*T, y0=T*.3, y1=T*1.62;
  g.strokeStyle="rgba(255,244,214,.75)";g.lineWidth=T*.045;g.setLineDash([T*.2,T*.14]);rr(g,x0,y0,x1-x0,y1-y0,T*.16);g.stroke();g.setLineDash([]);
  for(const [x,y] of [[x0,y0],[x1,y0],[x0,y1],[x1,y1]]){g.lineCap="round";g.strokeStyle="#7a4a22";g.lineWidth=T*.12;g.beginPath();g.moveTo(x,y+T*.08);g.lineTo(x,y-T*.2);g.stroke();g.strokeStyle="#d6a262";g.lineWidth=T*.04;g.beginPath();g.moveTo(x-T*.02,y+T*.05);g.lineTo(x-T*.02,y-T*.2);g.stroke();}
  for(let i=0;i<3;i++){g.fillStyle=i%2?"#a87342":"#c08a54";rr(g,x0+T*.35+i*T*.08,y0+T*(.42+i*.2),T*1.5,T*.17,T*.04);g.fill();g.fillStyle="rgba(255,230,180,.35)";g.fillRect(x0+T*.4+i*T*.08,y0+T*(.43+i*.2),T*1.4,T*.035);}
}
/* what tells the depth: a plate let into the floor, its lift beside it */
function over(g,C,k,T,y,up){g.save();g.translate(0,y);signs(g,C,k,T);if(up)liftArt(g,C,k,T);plateArt(g,C,k,T,up);g.restore();}
const metres=n=>n+(lang==="he"?" מ׳":" m");
/* how deep this station is, at the end the lift is not */
function plateArt(g,C,k,T,up){
  if(!k)return;
  const [a,b]=endsOf(C,k), l=liftAt(C,k)===a, t=metres(k*SEG), h=T*.54, w=T*(1.32+Math.max(0,t.length-5)*.17), X=l?(b+M+1)*T-w/2-T*.16:(a+M)*T+w/2+T*.16, Y=T*1.27;
  g.save();g.fillStyle="rgba(40,18,4,.45)";rr(g,X-w/2+T*.02,Y+T*.05,w,h,T*.12);g.fill();
  const q=g.createLinearGradient(0,Y,0,Y+h);q.addColorStop(0,up?"#ffe08a":"#b9b2c9");q.addColorStop(1,up?"#e89d2e":"#857d99");g.fillStyle=q;rr(g,X-w/2,Y,w,h,T*.12);g.fill();
  g.fillStyle=up?"#7a4a1c":"#4b445e";for(const d of [-1,1]){g.beginPath();g.arc(X+d*(w/2-T*.1),Y+h/2,T*.032,0,7);g.fill();}
  g.fillStyle=up?"#4d2a10":"#2f2a40";g.font='700 '+Math.round(T*.35)+'px "Fredoka",sans-serif';g.textAlign="center";g.textBaseline="middle";g.direction=lang==="he"?"rtl":"ltr";g.fillText(t,X,Y+h*.54);g.restore();
}
/* the column its lift stands in: the end further from the way in */
const liftAt=(C,k)=>{const [a,b]=endsOf(C,k), c=C.seg(k).gaps[0].from;return c-a>b-c?a:b;};
function liftArt(g,C,k,T){
  const x=liftAt(C,k), X=(x+M+.5)*T, w=T*.92, top=-T*.62;
  g.save();
  g.strokeStyle="#2a1a14";g.lineWidth=T*.07;g.beginPath();g.moveTo(X,top-T*(k?1.2:.5));g.lineTo(X,top);g.stroke();
  g.fillStyle="rgba(10,4,20,.4)";g.beginPath();g.ellipse(X+T*.06,T*.86,w*.6,T*.14,0,0,7);g.fill();
  g.fillStyle="#3c2417";rr(g,X-w/2,top,w,T*1.46,T*.12);g.fill();
  const q=g.createLinearGradient(0,top,0,T*.8);q.addColorStop(0,"#ffdf9a");q.addColorStop(1,"#d98b3d");g.fillStyle=q;rr(g,X-w/2+T*.1,top+T*.14,w-T*.2,T*1.18,T*.07);g.fill();
  g.strokeStyle="#6d4527";g.lineWidth=T*.07;for(const d of [-.22,0,.22]){g.beginPath();g.moveTo(X+d*T,top+T*.12);g.lineTo(X+d*T,T*.72);g.stroke();}
  g.fillStyle="#8c5a33";rr(g,X-w/2-T*.05,top-T*.08,w+T*.1,T*.2,T*.07);g.fill();g.fillStyle="#d7a06a";rr(g,X-w/2-T*.05,top-T*.08,w+T*.1,T*.07,T*.035);g.fill();
  g.fillStyle="#8c5a33";rr(g,X-w/2-T*.03,T*.68,w+T*.06,T*.17,T*.05);g.fill();
  g.restore();
}

/* ---------------- what stands beside an opening ----------------
   on the rock over the way in */
function signList(s){
  const out=[];if(!s)return out;
  if(s.lamp!=null)out.push({i:s.lamp?"lit":"dark"});
  if(s.arrow)out.push({i:s.arrow==="R"?"arrR":"arrL"});
  if(s.mush)out.push({i:s.mush});
  if(s.num!=null)out.push({i:"num",n:s.num});
  return out;
}
function signSpots(q){const L=signList(q.sign), x=q.land.x;return L.map((o,i)=>Object.assign({x:L.length===1?(x+1<=W-1&&x!==W-2?x+1:x-1):L.length===2?(i?x+1:x-1):[x-1,x+1,x+2>W-1?x-2:x+2,x-2<0?x+3:x-2][i],y:q.land.y},o));}
function signs(g,C,k,T){
  for(const q of C.seg(k).gaps)for(const o of signSpots(q)){
    const X=(o.x+M+.5)*T, Y=(o.y-k*SEG)*T, s=T*(o.i==="num"?.92:.98), im=IMG[o.i];
    g.save();if(o.i==="blue"||o.i==="red"){g.fillStyle="rgba(10,4,20,.35)";g.beginPath();g.ellipse(X,Y+T*.03,T*.42,T*.09,0,0,7);g.fill();}
    if(im&&im.complete&&im.naturalWidth)g.drawImage(im,X-s/2,Y-s*(o.i==="num"?.86:.93),s,s);
    if(o.i==="num"){g.font='700 '+Math.round(T*.46)+'px "Fredoka",sans-serif';g.textAlign="center";g.textBaseline="middle";g.fillStyle="#8fffd9";g.fillText(o.n,X,Y-s*.42);}
    g.restore();
  }
}
function rr(g,x,y,w,h,r){g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);}

/* ---------------- over the first station: the town ----------------
   The earth, the grass, and the player's own town standing on it, with what
   came up so far (`o.found`: how many layers were reached). `o.town`: the
   buildings that stand, the newest first (village.js). */
const TOP=11;                                          // rows of it
function surface(C,T,D,o){
  const nx=W+2*M, w=nx*T, h=TOP*T, c=document.createElement("canvas"), g=c.getContext("2d"), L=LOOK[0], G=h-1.72*T, found=o.found||0, town=o.town||[];
  c.width=Math.round(w*D);c.height=Math.round(h*D);g.scale(D,D);
  const sky=g.createLinearGradient(0,0,0,G);sky.addColorStop(0,"#4aa3e6");sky.addColorStop(.62,"#a9dbf6");sky.addColorStop(1,"#ffe9bd");g.fillStyle=sky;g.fillRect(0,0,w,h);
  g.fillStyle="rgba(255,255,255,.75)";for(const [x,y,s] of [[1.6,3.9,1],[7.7,2.7,1.25],[4.9,5,.7]])for(const [a,b,q] of [[0,0,.5],[.5,.1,.38],[-.5,.12,.36],[.15,-.22,.36]]){g.beginPath();g.ellipse((x+a*s)*T,(y+b*s)*T,q*s*T,q*s*T*.72,0,0,7);g.fill();}
  // hills, then the ground
  g.fillStyle="#7cbf6b";g.beginPath();g.moveTo(0,G);g.quadraticCurveTo(w*.2,G-T*2,w*.5,G-T*.7);g.quadraticCurveTo(w*.8,G-T*2.1,w,G-T*.6);g.lineTo(w,h);g.lineTo(0,h);g.fill();
  const put=(ch,x,s,dy)=>{const q=game(ch,Math.round(s*T));if(q)g.drawImage(q,x*T-q.lw/2,G-q.lw*.87+(dy||0)*T,q.lw,q.lw);};
  const house=(id,x,s)=>{if(!window.CC_TOWN||!CC_TOWN.has(id))return;const q=CC_TOWN.pic(id), k=s*T/CC_TOWN.W;g.drawImage(q,x*T-CC_TOWN.MID*k,G+T*.05-CC_TOWN.FOOT*k,CC_TOWN.W*k,CC_TOWN.H*k);};
  if(town[1])house(town[1],1.02,2.2); else put("🌳",.7,1.5,-.1);
  if(found>3)put("🌳",9.9,1.3,-.1); else if(!town[0])put("🌳",9.5,1.7,-.08);
  if(town[0])house(town[0],8.98,2.3);
  put("🏠",2.76,1.6,0);put("🏪",7.42,1.45,0);
  if(found>3)house("dtree",9.72,2.1);
  if(found>1)for(const x of [.3,8.05])standIn(g,"dlamp",x*T,G+T*.05,T*1.05);
  g.fillStyle=L.wall[0];g.fillRect(0,G,w,h-G+4);
  const r=CC_DEEP.rng(5);for(let i=0;i<14;i++){g.globalAlpha=.3+.3*r();g.fillStyle=r()<.6?L.wall[1]:"#1b1013";g.beginPath();g.ellipse(r()*w,G+r()*(h-G),T*(.4+r()),T*(.2+r()*.4),r()*3,0,7);g.fill();}g.globalAlpha=1;
  // turf with roots under it
  g.fillStyle="#6b4128";g.beginPath();g.moveTo(0,G+T*.42);for(let x=0;x<=nx;x++)g.quadraticCurveTo((x+.25)*T,G+T*(.42+h2(x,1,3)*.22),(x+.5)*T,G+T*(.36+h2(x,2,3)*.16));g.lineTo(w,G);g.lineTo(0,G);g.fill();
  const gr=g.createLinearGradient(0,G-T*.25,0,G+T*.3);gr.addColorStop(0,"#8bd36a");gr.addColorStop(1,"#3f9145");g.fillStyle=gr;g.beginPath();g.moveTo(0,G-T*.14);g.lineTo(w,G-T*.14);g.lineTo(w,G+T*.1);for(let x=Math.ceil(nx*2);x>=0;x--)g.quadraticCurveTo((x*.5+.25)*T,G+T*(.24+h2(x,7,3)*.18),x*.5*T,G+T*.08);g.fill();
  if(found>0)spring(g,6.3*T,G+T*.02,T);
  shaft(g,(4+M+.5)*T,G,T);
  // the rock face over the first station
  faces(g,moved(shape((x,y)=>y>=0&&C.cell(x,y)!=="#",0,3,T,.15),0,h),L,T);
  over(g,C,0,T,h,true);
  c.rows=TOP;return c;
}
/* a drawing of the game's own (js/sprites.js), 48 by 64, its foot at (x,y) */
function standIn(g,n,x,y,w){const c=CC_SPRITES.tall&&CC_SPRITES.tall(n,w);if(c)g.drawImage(c,x-c.lw/2,y-c.lh*60/64,c.lw,c.lh);}
/* the tower over the shaft */
function shaft(g,X,G,T){
  g.save();g.lineCap="round";g.strokeStyle="#7a4c26";g.lineWidth=T*.17;for(const d of [-1,1]){g.beginPath();g.moveTo(X+d*T*.95,G);g.lineTo(X+d*T*.3,G-T*2.7);g.stroke();}
  g.strokeStyle="#b07a45";g.lineWidth=T*.11;g.beginPath();g.moveTo(X-T*.74,G-T*.9);g.lineTo(X+T*.52,G-T*1.8);g.moveTo(X+T*.74,G-T*.9);g.lineTo(X-T*.52,G-T*1.8);g.stroke();
  wheel(g,X,G-T*2.86,T*.44,0);
  g.strokeStyle="#2a1a14";g.lineWidth=T*.05;g.beginPath();g.moveTo(X,G-T*2.4);g.lineTo(X,G+T*.1);g.stroke();
  g.fillStyle="#160d12";g.beginPath();g.ellipse(X,G-T*.02,T*.78,T*.2,0,0,7);g.fill();g.restore();
}
/* its wheel, turned by `a`: the same one stands on the map's tower (deep.js) */
function wheel(g,x,y,r,a){
  g.save();g.translate(x,y);g.rotate(a);
  g.strokeStyle="#5a3a22";g.lineWidth=r*.2;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();
  g.strokeStyle="#c08a54";g.lineWidth=r*.07;g.beginPath();g.arc(0,0,r*1.04,0,TAU);g.stroke();
  g.strokeStyle="#5a3a22";g.lineWidth=r*.12;for(let i=0;i<4;i++){const q=i*Math.PI/4;g.beginPath();g.moveTo(-Math.cos(q)*r*.95,-Math.sin(q)*r*.95);g.lineTo(Math.cos(q)*r*.95,Math.sin(q)*r*.95);g.stroke();}
  g.fillStyle="#ffd66b";g.beginPath();g.arc(0,0,r*.25,0,TAU);g.fill();g.restore();
}
/* the hot spring, seen from the side */
function spring(g,x,y,T){
  g.save();g.fillStyle="rgba(20,40,20,.3)";g.beginPath();g.ellipse(x+T*.04,y+T*.06,T*.76,T*.2,0,0,7);g.fill();
  for(let i=0;i<13;i++){const a=i/13*TAU;g.fillStyle=i%2?"#b9a992":"#d5c8b2";g.beginPath();g.ellipse(x+Math.cos(a)*T*.66,y+Math.sin(a)*T*.15,T*.13,T*.085,0,0,7);g.fill();}
  const q=g.createLinearGradient(0,y-T*.14,0,y+T*.14);q.addColorStop(0,"#2f9fc4");q.addColorStop(1,"#7fe6f2");g.fillStyle=q;g.beginPath();g.ellipse(x,y,T*.58,T*.115,0,0,7);g.fill();
  g.strokeStyle="rgba(255,255,255,.75)";g.lineWidth=T*.025;for(const [a,b,c] of [[-.22,-.02,.16],[.16,.03,.2]]){g.beginPath();g.ellipse(x+a*T,y+b*T,c*T,T*.022,0,0,7);g.stroke();}
  g.restore();
}

/* ---------------- who came up ----------------
   From the fifth layer down each one sends somebody small up to the town. Ten
   kinds, in the colours of their layer; drawn about 48 units wide, feet at
   (0,0), looking right. `t` is a clock, 0 for a still picture. */
const FOLK=[["Crystal Snail","חילזון גבישים"],["Lantern Beetle","חיפושית פנס"],["Moss Turtle","צב אזוב"],["Cave Bat","עטלף מערות"],["Crystal Hedgehog","קיפוד גבישים"],
  ["Air Jellyfish","מדוזת אוויר"],["Walking Mushroom","פטרייה מהלכת"],["Flying Fish","דג מעופף"],["Stone Lizard","לטאת אבן"],["Glow Owl","ינשוף זוהר"]];
const FLIES={3:1,5:1,7:1,9:1};
const coats=new Map();
function coat(l){
  let c=coats.get(l); if(c)return c;
  const n=Math.floor((l-5)/FOLK.length), h=l<LOOK.length?[0,0,0,0,0,14,44,120][l]:look(l).hue+40+n*30;
  coats.set(l,c={a:hsl(h,.95,.86),b:hsl(h,.74,.62),c:hsl(h+14,.6,.38),d:hsl(h+170,.85,.72),e:hsl(h+176,.6,.5)});
  return c;
}
const ball=(g,x,y,a,b,c)=>{const q=g.createRadialGradient(x-a*.35,y-b*.45,a*.08,x,y,Math.max(a,b)*1.08);q.addColorStop(0,c.a);q.addColorStop(.5,c.b);q.addColorStop(1,c.c);g.fillStyle=q;g.beginPath();g.ellipse(x,y,a,b,0,0,TAU);g.fill();};
const eye=(g,x,y,r)=>{g.fillStyle="#fff";g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.fillStyle="#241b45";g.beginPath();g.arc(x+r*.22,y+r*.08,r*.62,0,TAU);g.fill();g.fillStyle="#fff";g.beginPath();g.arc(x+r*.02,y-r*.22,r*.22,0,TAU);g.fill();};
const stroke=(g,c,w,f)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap="round";g.lineJoin="round";g.beginPath();f();g.stroke();};
const shard=(g,x,y,w,h,a,c)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c.a;g.beginPath();g.moveTo(-w/2,0);g.lineTo(-w/2,-h*.6);g.lineTo(0,-h);g.lineTo(0,0);g.fill();g.fillStyle=c.c;g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,-h*.6);g.lineTo(0,-h);g.lineTo(0,0);g.fill();g.restore();};
const twin=c=>({a:"#ffffff",b:c.d,c:c.e});
const BODY=[
  /* snail */ (g,c,t)=>{const s=Math.sin(t/420)*1.2;g.fillStyle=c.d;g.beginPath();g.moveTo(-23,0);g.quadraticCurveTo(-14,-7,2,-7);g.quadraticCurveTo(13+s,-8,14+s,-17);g.quadraticCurveTo(22+s,-21,23+s,-12);g.quadraticCurveTo(23+s,0,12,0);g.fill();
    shard(g,-13,-25,6,13,-.6,twin(c));shard(g,-4,-29,7,16,-.05,twin(c));shard(g,5,-25,6,12,.55,twin(c));ball(g,-4,-16,14,13,c);
    stroke(g,"rgba(255,255,255,.6)",2,()=>{for(let a=0;a<9;a+=.35){const r=1+a*1.05;g[a?"lineTo":"moveTo"](-4+Math.cos(a)*r,-16+Math.sin(a)*r);}});
    stroke(g,c.e,2,()=>{g.moveTo(17+s,-19);g.lineTo(16+s,-26);g.moveTo(21+s,-18);g.lineTo(24+s,-25);});eye(g,16+s,-27,3);eye(g,24+s,-26,3);},
  /* beetle */ (g,c,t)=>{const s=Math.sin(t/110)*1.6;stroke(g,"#2c2444",2.4,()=>{for(const [x,q] of [[-10,1],[-1,-1],[8,1]]){g.moveTo(x,-6);g.lineTo(x-3+s*q,0);}});
    ball(g,-17,-12,9,8,{a:"#fffbe0",b:"#ffe27a",c:"#ffb13d"});ball(g,-3,-15,16,13,c);ball(g,14,-12,8,8,{a:"#8d84b8",b:"#4b4274",c:"#2c2444"});
    stroke(g,c.c,1.8,()=>{g.moveTo(-18,-19);g.quadraticCurveTo(-2,-17,10,-20);});g.fillStyle="rgba(255,255,255,.7)";for(const [x,y,r] of [[-9,-22,2.4],[0,-12,2.2],[4,-22,2]]){g.beginPath();g.arc(x,y,r,0,TAU);g.fill();}
    stroke(g,"#2c2444",1.8,()=>{g.moveTo(16,-19);g.quadraticCurveTo(18,-27,24,-27);});eye(g,17,-14,3.4);},
  /* turtle */ (g,c,t)=>{const s=Math.sin(t/260)*1.8;for(const [x,q] of [[-14,1],[10,-1]])ball(g,x+s*q,-3,5.5,4.5,twin(c));ball(g,20,-14,8,7.5,twin(c));eye(g,23,-16,2.8);
    g.save();g.beginPath();g.rect(-40,-60,80,53);g.clip();ball(g,-3,-9,20,20,c);g.restore();stroke(g,c.a,1.8,()=>{g.moveTo(-3,-28);g.lineTo(-10,-20);g.lineTo(-6,-10);g.lineTo(3,-10);g.lineTo(7,-20);g.closePath();g.moveTo(-10,-20);g.lineTo(-20,-17);g.moveTo(7,-20);g.lineTo(15,-17);});
    g.fillStyle="#6cc35a";for(const [x,y,r] of [[-12,-26,4],[-5,-30,5],[3,-28,4]]){g.beginPath();g.arc(x,y,r,0,TAU);g.fill();}g.fillStyle="#b6ef86";g.beginPath();g.arc(-6.5,-31.5,2,0,TAU);g.fill();},
  /* bat */ (g,c,t)=>{const f=Math.sin(t/95)*.8;for(const d of [-1,1]){g.save();g.translate(d*6,-26);g.rotate(d*f*.5);g.scale(d,1);g.fillStyle=c.c;g.beginPath();g.moveTo(0,-5);g.quadraticCurveTo(12,-18,26,-9);g.quadraticCurveTo(20,-6,20,2);g.quadraticCurveTo(14,-2,11,6);g.quadraticCurveTo(6,1,0,6);g.fill();g.restore();}
    g.fillStyle=c.b;for(const d of [-1,1]){g.beginPath();g.moveTo(d*2,-34);g.lineTo(d*9,-46);g.lineTo(d*11,-31);g.fill();}ball(g,0,-26,12,12,c);eye(g,-4,-28,3.6);eye(g,5,-28,3.6);g.fillStyle="#fff";g.beginPath();g.moveTo(-3,-20);g.lineTo(-1,-16);g.lineTo(1,-20);g.fill();},
  /* hedgehog */ (g,c,t)=>{const s=Math.sin(t/170)*1.4;stroke(g,c.e,4,()=>{g.moveTo(-8,-3);g.lineTo(-8+s,0);g.moveTo(8,-3);g.lineTo(8-s,0);});for(let i=0;i<8;i++){const a=-1.75+i*.33;shard(g,-4+Math.sin(a)*13,-12-Math.cos(a)*9,7,14,a,c);}
    ball(g,-2,-12,16,12,{a:c.a,b:c.b,c:c.c});ball(g,13,-10,10,9,twin(c));g.fillStyle="#241b45";g.beginPath();g.arc(23,-10,2.6,0,TAU);g.fill();eye(g,14,-13,3);},
  /* jellyfish */ (g,c,t)=>{const s=t/330;for(let i=0;i<5;i++)stroke(g,i%2?c.b:c.a,2.6,()=>{const x=-12+i*6;g.moveTo(x,-22);for(let y=0;y<=18;y+=3)g.lineTo(x+Math.sin(s+y*.28+i)*2.6,-22+y);});
    g.save();g.beginPath();g.rect(-40,-70,80,50);g.clip();ball(g,0,-22,18,20,c);g.restore();g.fillStyle=c.c;g.globalAlpha=.35;g.beginPath();g.ellipse(0,-20.5,18,3.4,0,0,TAU);g.fill();g.globalAlpha=1;eye(g,-5,-29,3.2);eye(g,6,-29,3.2);},
  /* mushroom */ (g,c,t)=>{const s=Math.sin(t/140)*2;ball(g,-6,-2+Math.min(0,s),5,3.4,{a:"#c98a4a",b:"#96602f",c:"#653c1c"});ball(g,6,-2+Math.min(0,-s),5,3.4,{a:"#c98a4a",b:"#96602f",c:"#653c1c"});
    ball(g,0,-13,9.5,12,{a:"#fffaf0",b:"#f3e2c4",c:"#cdb491"});g.save();g.beginPath();g.rect(-40,-70,80,50.5);g.clip();ball(g,0,-19,21,19,c);g.restore();g.fillStyle="rgba(255,255,255,.85)";for(const [x,y,r] of [[-10,-28,3.4],[2,-33,3],[11,-25,2.6]]){g.beginPath();g.ellipse(x,y,r,r*.8,0,0,TAU);g.fill();}eye(g,-3,-14,2.8);eye(g,5,-14,2.8);},
  /* fish */ (g,c,t)=>{const s=Math.sin(t/160)*.35;g.save();g.translate(-14,-24);g.rotate(s);g.fillStyle=c.c;g.beginPath();g.moveTo(2,0);g.lineTo(-13,-10);g.quadraticCurveTo(-9,0,-13,10);g.fill();g.restore();
    g.fillStyle=c.d;g.beginPath();g.moveTo(-6,-34);g.quadraticCurveTo(0,-46,9,-34);g.fill();ball(g,2,-24,18,12,c);g.save();g.translate(0,-22);g.rotate(s*1.6+.4);g.fillStyle=c.d;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-12,3,-13,12);g.quadraticCurveTo(-1,11,4,2);g.fill();g.restore();eye(g,12,-26,3.6);stroke(g,c.c,1.6,()=>{g.arc(17,-20,2.4,.6,2.4);});},
  /* lizard */ (g,c,t)=>{const s=Math.sin(t/150)*1.6;stroke(g,c.c,4,()=>{g.moveTo(-6,-6);g.lineTo(-9+s,0);g.moveTo(9,-6);g.lineTo(11-s,0);});stroke(g,c.b,6,()=>{g.moveTo(-10,-8);g.quadraticCurveTo(-22,-7,-23,-17);g.quadraticCurveTo(-22,-24,-16,-21);});
    ball(g,0,-10,15,7.5,c);ball(g,17,-14,9,7.5,c);for(let i=0;i<4;i++)shard(g,-9+i*6,-15.5,5,6,.1*(i-1.5),twin(c));eye(g,19,-16.5,3);},
  /* owl */ (g,c,t)=>{const f=Math.abs(Math.sin(t/240));for(const d of [-1,1]){g.save();g.translate(d*11,-28);g.rotate(d*(-.2-f*.7));g.fillStyle=c.c;g.beginPath();g.ellipse(d*3,9,5,13,0,0,TAU);g.fill();g.restore();}
    ball(g,0,-22,14,18,c);g.fillStyle=c.a;g.globalAlpha=.6;g.beginPath();g.ellipse(0,-15,8,9,0,0,TAU);g.fill();g.globalAlpha=1;shard(g,-7,-37,6,9,-.4,twin(c));shard(g,7,-37,6,9,.4,twin(c));eye(g,-5,-28,5);eye(g,6,-28,5);g.fillStyle="#ffb13d";g.beginPath();g.moveTo(-1.6,-24);g.lineTo(2.6,-24);g.lineTo(.5,-19);g.fill();}
];
const kindOf=l=>(l-5)%FOLK.length;
/* the one from layer l, `s` points wide, its feet (or its shade, when it
   flies) at (x,y); `dir` -1 looks left */
function creature(g,l,x,y,s,t,dir){
  const k=kindOf(l), f=FLIES[k]?1:0, up=f&&t?Math.sin(t/480+l)*2.4:0;
  g.save();g.translate(x,y);g.scale(s/48,s/48);
  g.fillStyle="rgba(20,28,10,"+(f?.16:.26)+")";g.beginPath();g.ellipse(2,1,f?11:19,f?3:4.6,0,0,TAU);g.fill();
  g.translate(0,f?-8+up:0);if(dir<0)g.scale(-1,1);
  BODY[k](g,coat(l),t||0);g.restore();
}
/* what a layer gave the town, for a list or a card: a canvas `s` points wide */
const pics=new Map();
function find(l,s){
  const id=l+"_"+s;let c=pics.get(id);if(c)return c;
  c=document.createElement("canvas");const R=3;c.width=c.height=s*R;c.lw=s;const g=c.getContext("2d");g.scale(R,R);
  if(l===1||l===4){const V=CC_TOWN, q=V.pic(l===1?"pool":"dtree"), k=s/(l===1?156:150);if(!q.on){c.late=1;return c;}g.drawImage(q,s*.5-V.MID*k,s*(l===1?.9:.98)-V.FOOT*k,V.W*k,V.H*k);}      // as it stands in the town; still on its way: kept once it is here
  else if(l===3){const P=CC_RIG.pose("idle",0,0,{fs:0,dir:2});P.bulb="run";CC_RIG.drawStill(g,s*.5,s*.9,s/74,CC_RIG.DIRYAW[2],OLD,P,{t:0,glow:false,kind:"robo",wear:{}});}
  else if(l===2)standIn(g,"dlamp",s*.5,s*.97,s*.72);
  else if(l>4)creature(g,l,s*.5,s*.86,s*.92,0,1);
  pics.set(id,c);
  return c;
}
const OLD="#9fb0a0";                                  // the old robot's shell

return {M,F,W,TOP,LOOK,look,layerName,metres,dot,src,images,IMG,paint,surface,signList,signSpots,liftAt,game,h2,rr,wheel,creature,find,FOLK,FLIES,kindOf,OLD,
  shape,moved,faces,mixc,STUCK,                       // the rock itself, for the other way down it (chase-scene.js)
  fresh(){pics.clear();}};
})();
