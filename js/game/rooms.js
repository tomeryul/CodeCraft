"use strict";
/* =====================================================================
   Inside the buildings
   ---------------------------------------------------------------------
   A tap on a building of the village goes in. Each has one room, and what the
   building gave the player is IN it: the Forge has the bags it made bigger
   and the model of the Tower, the Town Hall the stars and the souvenirs of
   the islands. A sign over a thing says what it is; a sign with an arrow is
   a way in to that part of the game.

   A room is one painted picture on a stage of 440 by 956, its back wall
   between X0 and X1 and its floor from YB down, in the same light and from
   the same sprites as everything else (sprites.js, scene-art.js, robot-rig.js).
   It is painted once. What lives in it (the player's own robots, the fire,
   the blade) is a second canvas over the first, drawn while the room is open
   and only then; under reduced motion it is painted once too.

   It covers the screen, so the world under it is not drawn (loop.js), and it
   opens as a circle out of the building that was tapped and closes back into
   it. ✕, Back and Escape leave.
   ===================================================================== */
(function(){
const TAU=6.2832, W=440, H=956, X0=46, X1=394, YT=150, YB=470;
const lin=(g,x0,y0,x1,y1,...c)=>{const s=g.createLinearGradient(x0,y0,x1,y1);c.forEach((v,i)=>s.addColorStop(i/(c.length-1),v));return s;};
const rad=(g,x,y,r,...c)=>{const s=g.createRadialGradient(x,y,0,x,y,r);c.forEach((v,i)=>s.addColorStop(i/(c.length-1),v));return s;};
const poly=(g,p,f)=>{g.fillStyle=f;g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fill();};
const box=(g,x,y,w,h,r,f)=>{g.fillStyle=f;rr(g,x,y,w,h,Math.min(r,w/2,h/2));g.fill();};
const ring=(g,x,y,w,h,r,c,lw)=>{g.strokeStyle=c;g.lineWidth=lw;rr(g,x,y,w,h,r);g.stroke();};
const oval=(g,x,y,a,b,f)=>{g.fillStyle=f;g.beginPath();g.ellipse(x,y,a,b,0,0,TAU);g.fill();};
const path=(g,d,f,s,w)=>{const p=new Path2D(d);if(f){g.fillStyle=f;g.fill(p);}if(s){g.strokeStyle=s;g.lineWidth=w||2;g.lineCap="round";g.lineJoin="round";g.stroke(p);}};
const line=(g,a,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap="round";g.lineJoin="round";g.beginPath();a.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.stroke();};
const shade=(g,x,y,a,b,o)=>{o=o||.5;g.save();g.translate(x,y);g.scale(1,b/a);oval(g,0,0,a,a,rad(g,0,0,a,"rgba(8,4,20,"+o+")","rgba(8,4,20,"+o*.6+")","rgba(8,4,20,0)"));g.restore();};
const glow=(g,x,y,r,c,o)=>{g.save();g.globalCompositeOperation="screen";oval(g,x,y,r,r,rad(g,x,y,r,"rgba("+c+","+o+")","rgba("+c+","+o*.35+")","rgba("+c+",0)"));g.restore();};
const spr=(g,n,x,y,w)=>{const c=CC_SPRITES.tall(n,w), k=c.lh/c.lw>1.1?60/64:.9;g.drawImage(c,x-c.lw/2,y-c.lh*k,c.lw,c.lh);};
const text=(g,s,x,y,px,c)=>{g.font="700 "+px+"px Fredoka, sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillStyle=c;g.fillText(s,x,y);};
function star(g,x,y,r,f){
  let d="";
  for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;d+=(i?"L":"M")+(x+Math.cos(a)*q)+" "+(y+Math.sin(a)*q);}
  path(g,d+"Z",f);
}
function cube(g,x,y,s,c){
  const a=s*.5,b=s*.27,h=s*.56;
  poly(g,[[x-a,y-b],[x,y],[x,y-h],[x-a,y-b-h]],c[1]);poly(g,[[x+a,y-b],[x,y],[x,y-h],[x+a,y-b-h]],c[2]);poly(g,[[x-a,y-b-h],[x,y-h],[x+a,y-b-h],[x,y-2*b-h]],c[0]);
}
const BLU=["#9fdcff","#4fa6ea","#2f7cc4"], GLD=["#ffe28a","#f0ac2e","#c9821a"], RED=["#ffb3c0","#ff6d87","#d6405f"];

/* ---------------- the shell of a room ----------------
   A back wall, two sides, a ceiling and a floor of slabs in perspective */
const floorX=(u,y)=>{const a=X0+(X1-X0)*u, b=-150+(W+300)*u;return a+(b-a)*(y-YB)/(H-YB);};
function shell(g,o){
  g.fillStyle=o.dark;g.fillRect(-900,-200,2240,1400);
  poly(g,[[X0,YB],[X1,YB],[W+150,H],[-150,H]],lin(g,0,YB,0,H,...o.floor));
  g.save();g.beginPath();g.moveTo(X0,YB);g.lineTo(X1,YB);g.lineTo(W+150,H);g.lineTo(-150,H);g.closePath();g.clip();
  g.strokeStyle=o.joint;g.lineWidth=2;
  const rows=[0,.055,.125,.21,.315,.445,.6,.79,1];
  for(let i=0;i<rows.length-1;i++){
    const y=YB+(H-YB)*rows[i], y2=YB+(H-YB)*rows[i+1];
    g.beginPath();g.moveTo(-200,y2);g.lineTo(W+200,y2);g.stroke();
    for(let j=0;j<=8;j++){
      const u=(j+(i%2?.5:0))/8, v=u+1/8;
      g.beginPath();g.moveTo(floorX(u,y),y);g.lineTo(floorX(u,y2),y2);g.stroke();
      if((i*5+j*3)%7===0)poly(g,[[floorX(u,y),y],[floorX(v,y),y],[floorX(v,y2),y2],[floorX(u,y2),y2]],o.slab);
    }
  }
  g.restore();
  poly(g,[[X0,YT],[X0,YB],[X0-1372,YB+3402],[X0-1372,YT-1442]],lin(g,X0,0,-60,0,...o.sideL));
  poly(g,[[X1,YT],[X1,YB],[X1+1372,YB+3402],[X1+1372,YT-1442]],lin(g,X1,0,W+60,0,...o.sideR));
  box(g,X0,YT,X1-X0,YB-YT,0,lin(g,X0,YT,X1,YB,...o.wall));
  poly(g,[[X0,YT],[X1,YT],[W+150,-60],[-150,-60]],lin(g,0,YT,0,0,...o.ceil));
  box(g,X0,YB-10,X1-X0,10,0,o.skirt);
}
function beams(g,c1,c2){
  for(const u of [.18,.5,.82]){const a=X0+(X1-X0)*u,b=-150+(W+300)*u;poly(g,[[a-7,YT],[a+7,YT],[b+16,-60],[b-16,-60]],lin(g,a-8,0,a+10,0,c1,c2));}
  box(g,X0-4,YT-9,X1-X0+8,16,3,lin(g,0,YT-9,0,YT+8,c1,c2));
}
function rows(g,h,c){ g.strokeStyle=c;g.lineWidth=2;for(let y=YT+h;y<YB-8;y+=h){g.beginPath();g.moveTo(X0,y);g.lineTo(X1,y);g.stroke();} }
/* a runner on the floor, from the back wall to the door we came in by */
function mat(g){
  poly(g,[[136,812],[304,812],[330,866],[110,866]],lin(g,0,812,0,866,"#c2475e","#8c2a44"));
  line(g,[[143,818],[297,818],[318,860],[122,860],[143,818]],"#ffcb4d",3);
}
/* a block of wood for something to stand on */
function block(g,x,y,w){
  shade(g,x,y+4,w*.72,14,.5);
  path(g,"M"+(x-w/2)+" "+(y-34)+"H"+(x+w/2)+"L"+(x+w*.43)+" "+(y+2)+"Q"+x+" "+(y+12)+" "+(x-w*.43)+" "+(y+2)+"Z",lin(g,x-w/2,0,x+w/2,0,"#c98a4a","#7a4a22"));
  oval(g,x,y-34,w*.52,w*.13,"#e3ae6c");oval(g,x,y-35,w*.43,w*.095,"#f6d3a0");
}
/* a screen on a desk */
function desk(g,x,y,face){
  shade(g,x,y+3,60,14,.5);
  box(g,x-40,y-40,8,42,2,"#5b6078");box(g,x+32,y-40,8,42,2,"#4a4f66");
  box(g,x-48,y-48,96,11,4,lin(g,0,y-48,0,y-37,"#c98a4a","#8a5528"));
  box(g,x-7,y-58,14,12,2,"#3d4056");
  box(g,x-37,y-112,74,56,7,lin(g,x-37,y-112,x+37,y-56,"#4a4668","#2b2844"));
  box(g,x-32,y-107,64,46,4,lin(g,0,y-107,0,y-61,"#17324a","#0f2236"));
  face(x,y-84);
}
const FIRE="M0 0C-34 -8 -46 -42 -24 -74C-24 -56 -14 -50 -8 -48C-10 -84 8 -106 26 -122C22 -92 34 -76 44 -62C50 -68 50 -78 48 -88C74 -54 64 -12 34 0Z";
function windowTo(g,x,y,w,h,scene){
  box(g,x-7,y-7,w+14,h+14,9,"#7a4a22");
  g.save();rr(g,x,y,w,h,5);g.clip();scene();g.restore();
  box(g,x+w/2-2.5,y,5,h,0,"#7a4a22");box(g,x,y+h/2-2.5,w,5,0,"#7a4a22");box(g,x-12,y+h+5,w+24,8,3,lin(g,0,y+h+5,0,y+h+13,"#c98a4a","#8a5528"));
}
function meadow(g,x,y,w,h,trees){
  box(g,x,y,w,h,0,lin(g,0,y,0,y+h,"#5cbcf4","#c9eeff"));
  path(g,"M"+x+" "+(y+h*.72)+"Q"+(x+w*.4)+" "+(y+h*.54)+" "+(x+w)+" "+(y+h*.7)+"V"+(y+h)+"H"+x+"Z",lin(g,0,y+h*.6,0,y+h,"#8fdc62","#4c9f43"));
  for(const [n,tx,ty,tw] of trees)spr(g,n,x+tx,y+ty,tw);
}

/* ---------------- the six ----------------
   paint: the picture. live: what moves over it. bots: where the player's
   robots stand, the first for the one they are with; `c` is what it does.
   pills: the signs, [x,y] is the point under one that says what it is about. */
const ROOMS={
camp:{sub:["The builders live here","כאן גרים הבונים"],
  bots:[{x:212,y:800,k:1.7,yaw:.2,hi:1},{x:213,y:600,k:1.24,yaw:.45,c:"buildb"},{x:132,y:552,k:1.12,yaw:.5}],
  paint(g){
    /* a tent from the inside: two walls of cloth that meet in a ridge */
    g.fillStyle="#3a1c10";g.fillRect(-900,-200,2240,1400);
    poly(g,[[X0,YB],[X1,YB],[W+900,H+240],[-900,H+240]],lin(g,0,YB,0,H,"#a8743f","#b98a55","#cda06a"));
    const L=u=>[[220-174*u,132+338*u],[220-1218*u,-1056+2366*u]], P=u=>[[220+174*u,132+338*u],[220+1218*u,-1056+2366*u]];
    const cloth=(S,a,b,f)=>{const p=S(a),q=S(b);poly(g,[p[0],q[0],q[1],p[1]],f);};
    cloth(L,0,1,lin(g,40,200,-60,200,"#ff9f55","#d96a2b"));cloth(P,0,1,lin(g,400,200,500,200,"#d8662a","#a8461c"));
    cloth(L,.3,.42,"rgba(255,236,190,.9)");cloth(P,.3,.42,"rgba(244,208,150,.8)");
    cloth(L,.7,.76,"rgba(255,236,190,.55)");cloth(P,.7,.76,"rgba(244,208,150,.45)");
    /* the back of the tent, open on the meadow */
    poly(g,[[220,132],[X1,YB],[X0,YB]],lin(g,X0,0,X1,0,"#f58a45","#c95a26"));
    g.save();g.beginPath();g.moveTo(220,214);g.lineTo(302,YB);g.lineTo(138,YB);g.closePath();g.clip();
    meadow(g,130,206,180,264,[["treeA",42,206,40],["pine",136,204,34],["treeB",104,212,30]]);g.restore();
    path(g,"M220 214L138 470H120Q178 340 220 214Z","#ffd9a4");path(g,"M220 214L302 470H320Q262 340 220 214Z","#e58a46");
    line(g,[[220,132],[220,-120]],"#6b4120",13);line(g,[[218,132],[217,-120]],"#c98a4a",5);
    line(g,[[220,136],[X0,YB]],"rgba(90,40,15,.35)",4);line(g,[[220,136],[X1,YB]],"rgba(90,40,15,.35)",4);
    g.save();g.globalCompositeOperation="screen";poly(g,[[144,YB],[296,YB],[352,720],[88,720]],lin(g,0,YB,0,720,"rgba(255,236,170,.42)","rgba(255,236,170,0)"));g.restore();
    /* the rug */
    const rug=(a,b,f)=>poly(g,[[118-a*.36,540+a],[322+a*.36,540+a],[322+b*.36,540+b],[118-b*.36,540+b]],f);
    rug(0,236,"#8c2a44");rug(8,228,"#c2475e");for(const y of [26,92,158])rug(y,y+20,"#ffe7b0");for(const y of [50,116,182])rug(y,y+8,"#5b8fd6");
    /* a bed, and the crates it came in */
    shade(g,352,520,54,12,.4);box(g,312,496,84,22,9,lin(g,312,0,396,0,"#6fb1f2","#2f73c0"));box(g,312,490,28,24,9,"#fff6e2");
    shade(g,86,530,46,12,.45);
    const crate=(x,y,s)=>{box(g,x,y,s,s,4,lin(g,x,y,x+s,y+s,"#e0a562","#a2683a"));ring(g,x+2,y+2,s-4,s-4,3,"rgba(100,58,22,.7)",3);line(g,[[x+5,y+5],[x+s-5,y+s-5]],"rgba(100,58,22,.55)",3);};
    crate(54,488,40);crate(94,496,32);crate(66,452,36);
    /* the plan of the village, on a table */
    shade(g,92,712,74,17,.5);box(g,40,654,9,56,2,"#7a4a22");box(g,136,654,9,56,2,"#6b4120");
    poly(g,[[46,622],[142,622],[160,656],[24,656]],lin(g,0,622,0,656,"#e3ae6c","#c98a4a"));box(g,24,654,136,9,3,"#8a5528");
    poly(g,[[56,626],[132,626],[146,651],[40,651]],"#2f6fc0");
    for(const [x,y] of [[66,634],[92,632],[118,634],[62,645],[93,644],[124,645]]){path(g,"M"+(x-7)+" "+(y+4)+"V"+(y-1)+"L"+x+" "+(y-6)+"L"+(x+7)+" "+(y-1)+"V"+(y+4)+"Z",null,"#dff0ff",1.6);}
    line(g,[[73,637],[86,635]],"rgba(223,240,255,.7)",1.4);line(g,[[99,635],[111,637]],"rgba(223,240,255,.7)",1.4);line(g,[[70,647],[116,647]],"rgba(223,240,255,.7)",1.4);
    /* bricks for a build project */
    block(g,366,700,84);
    for(const [x,y,c] of [[366,652,RED],[346,663,GLD],[386,663,BLU],[366,674,RED],[366,657,BLU],[346,646,RED],[366,640,GLD]])cube(g,x,y,30,c);
    mat(g);
  },
  live(g,t){
    /* the lantern on the ridge */
    const s=Math.sin(t/900)*.05;g.save();g.translate(220,60);g.rotate(s);
    line(g,[[0,0],[0,62]],"#5a4a3a",3);box(g,-13,66,26,32,8,lin(g,0,66,0,98,"#fff2b8","#ffb83c"));box(g,-16,60,32,8,3,"#5a4a3a");box(g,-14,96,28,6,3,"#5a4a3a");g.restore();
    glow(g,220,142,104,"255,196,96",.42+.05*Math.sin(t/260));
  },
  pills:()=>[{x:92,y:612,t:["Village plan","תוכנית הכפר"],go:()=>villageGo()},{x:366,y:612,t:["Build Projects","פרויקטי בנייה"],go:()=>hubPage("builds")}]
},
sawmill:{sub:["Planks are made here","כאן מנסרים קרשים"],
  bots:[{x:212,y:800,k:1.7,yaw:.2,hi:1},{x:118,y:612,k:1.28,yaw:.6,c:"chop"},{x:318,y:560,k:1.12,yaw:-.5}],
  paint(g){
    shell(g,{dark:"#2a1810",floor:["#a8743f","#b98350","#cf9c66"],joint:"rgba(90,50,18,.34)",slab:"rgba(255,232,190,.12)",sideL:["#a4693a","#6b4120"],sideR:["#96602f","#5e381a"],wall:["#dba266","#c0824a","#a56b38"],ceil:["#5e3a1e","#38210f"],skirt:"#7a4a22"});
    rows(g,34,"rgba(96,54,20,.42)");
    for(const [x,y] of [[96,166],[300,200],[180,234],[352,268],[80,302],[250,336],[130,370]])line(g,[[x,y],[x,y+34]],"rgba(96,54,20,.35)",2);
    beams(g,"#b97c42","#6b4120");
    windowTo(g,154,196,132,100,()=>meadow(g,154,196,132,100,[["pine",24,88,40],["pine",58,82,32],["treeA",96,90,42]]));
    /* seedlings: what is cut here grows back */
    box(g,58,342,82,9,3,lin(g,0,342,0,351,"#e3ae6c","#8a5528"));
    for(const [x,h] of [[76,16],[100,24],[124,19]]){box(g,x-9,328,18,15,3,"#d6724a");box(g,x-10.5,326,21,5,2,"#ef9368");
      line(g,[[x,326],[x,326-h]],"#6b9a3a",2.6);path(g,"M"+x+" "+(326-h*.55)+"q-11 -2 -10 -11q10 1 10 11ZM"+x+" "+(326-h*.8)+"q11 -2 10 -11q-10 1 -10 11Z","#7fd05a");}
    /* saws on the wall */
    for(const [x,y,r] of [[330,236,20],[368,262,14]]){path(g,"M"+(x-r)+" "+y+"a"+r+" "+r+" 0 1 0 "+2*r+" 0a"+r+" "+r+" 0 1 0 "+(-2*r)+" 0Z",lin(g,x-r,y-r,x+r,y+r,"#f3f5fc","#9aa3bb"));oval(g,x,y,r*.3,r*.3,"#7a4a22");}
    /* planks */
    shade(g,344,508,62,12,.45);
    for(let i=0;i<5;i++)box(g,296+(i%2?5:0),492-i*13,92,12,3,lin(g,0,492-i*13,0,504-i*13,"#f6d3a0","#d09a5c"));
    shade(g,84,514,54,12,.45);
    const log=(x,y,r)=>{oval(g,x,y,r,r,"#8a552a");oval(g,x,y,r*.84,r*.84,"#f2cd96");g.strokeStyle="#c98d4b";g.lineWidth=2;for(const q of [.55,.26]){g.beginPath();g.arc(x,y,r*q,0,TAU);g.stroke();}};
    log(62,496,17);log(97,496,17);log(79,466,17);
    /* the bench the blade stands in */
    shade(g,220,574,118,20,.5);
    for(const x of [132,292])box(g,x,512,16,58,3,lin(g,x,0,x+16,0,"#a2683a","#6b4120"));
    box(g,112,490,216,26,6,lin(g,0,490,0,516,"#e3ae6c","#a2683a"));box(g,112,490,216,6,3,"#f6d3a0");
    for(const [x,y,a,b] of [[190,596,26,6],[246,604,34,7],[222,588,40,7]])oval(g,x,y,a,b,"rgba(255,224,160,.55)");
    /* the drawing table: a level is drawn here before it is built */
    shade(g,366,716,60,14,.5);line(g,[[338,712],[352,650]],"#6b4120",8);line(g,[[396,712],[382,650]],"#6b4120",8);
    poly(g,[[326,626],[402,626],[412,680],[316,680]],lin(g,0,626,0,680,"#e3ae6c","#b97c42"));poly(g,[[333,631],[395,631],[403,674],[325,674]],"#fffaf0");
    for(let r=0;r<4;r++)for(let c=0;c<5;c++){const u=c/5,y=634+r*10,q=(r*3+c*5)%7;box(g,335+u*58-r*1.6,y,10,8,2,q===0?"#5aaef2":q===3?"#ffb3bd":(r+c)%2?"#bfe59a":"#a9d98a");}
    mat(g);
  },
  live(g,t){
    g.save();g.beginPath();g.rect(120,380,200,112);g.clip();g.translate(232,478);g.rotate(t/420);
    g.beginPath();for(let i=0;i<22;i++){const a=i/22*TAU;g.lineTo(Math.cos(a)*56,Math.sin(a)*56);g.lineTo(Math.cos(a+.18)*68,Math.sin(a+.18)*68);}g.closePath();g.fillStyle=lin(g,-60,-60,60,60,"#f3f5fc","#c3cadd","#8e97b0");g.fill();
    oval(g,0,0,42,42,"rgba(110,120,150,.2)");oval(g,0,0,16,16,"#6d7288");oval(g,0,0,6,6,"#eceef6");
    for(let i=0;i<3;i++){const a=i*TAU/3;oval(g,Math.cos(a)*29,Math.sin(a)*29,5,5,"rgba(90,98,125,.5)");}
    g.restore();
    /* the log on its way through, and the dust */
    const x=128+((t/60)%26);
    box(g,x-22,462,92,30,15,lin(g,0,462,0,492,"#a56b36","#6b4120"));oval(g,x+68,477,9,15,"#f2cd96");g.strokeStyle="#c98d4b";g.lineWidth=2;g.beginPath();g.ellipse(x+68,477,4.5,8,0,0,TAU);g.stroke();
    for(let i=0;i<7;i++){const f=((t/700)+i/7)%1;g.globalAlpha=(1-f)*.8;oval(g,250+f*46+i*2,486-Math.sin(f*3.1)*28+f*20,2.6,2.6,"#ffe3ad");}g.globalAlpha=1;
  },
  pills:()=>[{x:100,y:296,t:["Trees grow twice as fast","עצים גדלים מהר פי 2"]},{x:364,y:612,t:["Create a level","ליצור שלב"],go:()=>hubOpen("create")}]
},
charger:{sub:["Where robots rest","כאן רובוטים נחים"],
  bots:[{x:212,y:800,k:1.7,yaw:.2,hi:1},{x:104,y:634,k:1.3,yaw:.45,c:"doze"},{x:226,y:622,k:1.24,yaw:-.2,c:"doze"}],
  paint(g){
    shell(g,{dark:"#120d2c",floor:["#454078","#575294","#6f6ab0"],joint:"rgba(18,12,50,.4)",slab:"rgba(190,200,255,.08)",sideL:["#38306a","#221b48"],sideR:["#312a5e","#1d173f"],wall:["#5a5296","#463f7c","#352f64"],ceil:["#2a2352","#171233"],skirt:"#241e4a"});
    for(const x of [X0+58,X1-58])line(g,[[x,YT],[x,YB]],"rgba(20,14,54,.4)",3);
    rows(g,64,"rgba(20,14,54,.3)");
    box(g,X0-4,YT-9,X1-X0+8,14,3,lin(g,0,YT-9,0,YT+5,"#8d86c9","#4f4888"));
    for(const u of [.2,.8]){const a=X0+(X1-X0)*u,b=-150+(W+300)*u;poly(g,[[a-12,YT-9],[a+12,YT-9],[b+34,-60],[b-34,-60]],"rgba(150,240,255,.5)");}
    glow(g,220,330,230,"90,220,255",.34);
    /* the great battery */
    box(g,184,172,72,22,7,lin(g,184,0,256,0,"#dfe3f4","#8d92a8"));
    box(g,146,190,148,274,30,lin(g,146,0,294,0,"#4c4590","#2b2458"));box(g,160,204,120,246,20,"#120c30");
    for(const y of [246,300,354,408])line(g,[[146,y],[156,y]],"#8d86c9",4);
    shade(g,220,476,116,14,.5);
    /* its cables, down to the pads */
    path(g,"M150 430C112 440 98 470 96 560",null,"#1b1540",9);path(g,"M150 430C112 440 98 470 96 560",null,"#4fd8e8",2.5);
    path(g,"M292 430C322 446 312 540 262 618",null,"#1b1540",9);path(g,"M292 430C322 446 312 540 262 618",null,"#4fd8e8",2.5);
    for(const [x,y,s] of [[104,640,1],[226,628,.94]]){shade(g,x,y+4,58*s,17*s,.5);oval(g,x,y,52*s,16*s,"#2b2458");oval(g,x,y-4,52*s,16*s,lin(g,x-52,0,x+52,0,"#8d86c9","#5a5296"));oval(g,x,y-5,43*s,12.5*s,"#173450");}
    /* a wall of meters */
    box(g,58,220,54,86,8,"#241e4a");for(let i=0;i<4;i++){box(g,66,230+i*18,38,10,4,"#120c30");box(g,66,230+i*18,[34,26,38,20][i],10,4,["#7dffd8","#8ff0a0","#7dffd8","#ffd66b"][i]);}
    box(g,328,220,54,86,8,"#241e4a");oval(g,355,254,19,19,"#120c30");g.strokeStyle="#7dffd8";g.lineWidth=5;g.beginPath();g.arc(355,254,13,2.4,6.4);g.stroke();line(g,[[355,254],[364,246]],"#ffd66b",3);box(g,338,284,34,9,4,"#5a5296");
    /* the locked screen: the Cyber Lab's */
    desk(g,360,716,(x,y)=>{
      path(g,"M"+(x-8)+" "+(y-3)+"v-6a8 8 0 0 1 16 0v6",null,"#ffd66b",3.4);box(g,x-12,y-4,24,18,4,"#ffb830");oval(g,x,y+4,2.8,2.8,"#5b3a00");box(g,x-1.2,y+4,2.4,6,1,"#5b3a00");
    });
    mat(g);
  },
  live(g,t){
    /* the power in it breathes */
    const lv=.74+.05*Math.sin(t/900), y=444-234*lv;
    g.save();rr(g,166,210,108,234,15);g.clip();
    g.fillStyle=lin(g,0,y,0,444,"#a8ffb8","#4ddb7a","#1fa45a");g.beginPath();g.moveTo(166,y);for(let x=166;x<=274;x+=6)g.lineTo(x,y+Math.sin(x/15+t/420)*4);g.lineTo(274,450);g.lineTo(166,450);g.fill();
    for(let i=0;i<6;i++){const f=((t/2600)+i*.31)%1;g.globalAlpha=.55*(1-f);oval(g,182+(i*37)%80,440-f*(440-y),3+i%3,3+i%3,"#eafff0");}g.globalAlpha=1;
    box(g,172,212,12,226,6,"rgba(255,255,255,.18)");g.restore();
    path(g,"M232 262L190 344H216L204 402L254 312H226L242 262Z",lin(g,0,262,0,402,"#fff2a8","#ffb62e"));
    /* the pads */
    for(const [x,py,s,o] of [[104,635,1,0],[226,623,.94,.5]]){const f=((t/1700)+o)%1;g.strokeStyle="rgba(125,255,240,"+(.9*(1-f))+")";g.lineWidth=3;g.beginPath();g.ellipse(x,py,(16+30*f)*s,(5+8.5*f)*s,0,0,TAU);g.stroke();glow(g,x,py-6,50*s,"90,230,255",.3);}
  },
  pills:()=>[{x:220,y:204,t:["Charging is twice as fast","הטעינה מהירה פי 2"]},{x:360,y:594,t:["Cyber Lab","מעבדת סייבר"],go:()=>hubPage("cyber")}]
},
forge:{sub:["Your robots work here","הרובוטים שלך עובדים פה"],
  bots:[{x:206,y:800,k:1.7,yaw:.25,hi:1},{x:258,y:622,k:1.36,yaw:.75,c:"mine"},{x:338,y:716,k:1.46,yaw:-.5}],
  paint(g){
    shell(g,{dark:"#1a1420",floor:["#6d6478","#857a8e","#a497a8"],joint:"rgba(30,20,40,.38)",slab:"rgba(255,240,220,.07)",sideL:["#544c62","#3a3346"],sideR:["#4b4358","#332c3e"],wall:["#8d8499","#6f667d","#575066"],ceil:["#3d2c26","#241a1c"],skirt:"rgba(30,20,40,.4)"});
    g.save();g.beginPath();g.rect(X0,YT,X1-X0,YB-YT);g.clip();g.strokeStyle="rgba(40,30,55,.34)";g.lineWidth=2;
    for(let r=0;r<11;r++){const y=YT+r*30;g.beginPath();g.moveTo(X0,y);g.lineTo(X1,y);g.stroke();
      for(let c=0;c<8;c++){const x=X0+c*52+(r%2?26:0)-8;g.beginPath();g.moveTo(x,y);g.lineTo(x,y+30);g.stroke();if((r*7+c*5)%9===0)box(g,x+2,y+2,48,26,3,"rgba(255,240,225,.08)");}}
    g.restore();
    beams(g,"#9a6a3c","#5e3a1e");
    g.save();g.globalCompositeOperation="screen";g.fillStyle=rad(g,220,420,330,"rgba(255,140,50,.62)","rgba(255,110,40,.24)","rgba(255,100,30,0)");g.fillRect(-200,0,W+400,H);g.restore();
    /* the hood and the hearth */
    poly(g,[[176,150],[264,150],[312,262],[128,262]],lin(g,128,150,312,262,"#a9aec2","#787d94","#565b70"));
    for(const [a,b,y] of [[166,274,176],[154,286,204],[142,298,232]])line(g,[[a,y],[b,y]],"rgba(50,50,70,.4)",2);
    box(g,116,258,208,16,4,lin(g,0,258,0,274,"#dfe2ee","#8d92a8"));
    box(g,122,274,196,198,6,lin(g,122,274,318,470,"#c3c7d8","#8e93a9","#666b82"));
    for(const y of [306,338,370,402,434])line(g,[[124,y],[316,y]],"rgba(60,62,84,.45)",2);
    for(const [x,y] of [[150,274],[290,274],[138,306],[302,306],[150,338],[290,338],[138,370],[302,370],[150,402],[290,402],[138,434],[302,434]])line(g,[[x,y],[x,y+32]],"rgba(60,62,84,.45)",2);
    path(g,"M144 472V376A76 76 0 0 1 296 376V472Z",lin(g,0,300,0,470,"#7b8098","#565b70"));
    path(g,"M151 376A69 69 0 0 1 289 376",null,"rgba(235,238,250,.55)",4);
    path(g,"M158 472V378A62 62 0 0 1 282 378V472Z","#1d0c08");
    /* tools, a window at sunset, and the bags */
    box(g,58,250,54,8,3,lin(g,0,250,0,258,"#a56b36","#6b4120"));
    const hang=(x,h)=>box(g,x-2.5,258,5,h,2,lin(g,x-3,0,x+3,0,"#c98a4a","#7a4a22"));
    hang(68,58);box(g,58,312,20,13,3,lin(g,0,312,0,325,"#eef0f8","#8e97b0"));
    hang(85,46);path(g,"M74 314Q85 296 96 314Q85 306 74 314Z","#cdd4e4");
    hang(101,62);box(g,94,317,6,18,2,"#aab1c6");box(g,102,317,6,18,2,"#8e97b0");
    box(g,330,196,50,62,8,"#5e3a1e");box(g,335,201,40,52,5,lin(g,335,201,375,253,"#ffd9a0","#ff9f6b","#b86a9a"));box(g,353,201,4,52,0,"#5e3a1e");box(g,335,225,40,4,0,"#5e3a1e");
    box(g,322,334,68,9,3,lin(g,0,334,0,343,"#c98a4a","#7a4a22"));
    const bag=(x,y,s,c1,c2)=>{path(g,"M"+(x-11*s)+" "+y+"Q"+(x-15*s)+" "+(y-22*s)+" "+(x-5*s)+" "+(y-25*s)+"H"+(x+5*s)+"Q"+(x+15*s)+" "+(y-22*s)+" "+(x+11*s)+" "+y+"Z",lin(g,x-12*s,y-24*s,x+12*s,y,c1,c2));path(g,"M"+(x-6*s)+" "+(y-25*s)+"Q"+x+" "+(y-34*s)+" "+(x+6*s)+" "+(y-25*s),null,c2,3*s);box(g,x-7*s,y-13*s,14*s,10*s,3*s,"rgba(255,255,255,.28)");};
    bag(340,334,1,"#ff8fa0","#cf3452");bag(372,334,1,"#8fd0ff","#2c7fd6");
    /* the anvil on its block, a bar still hot on it */
    shade(g,326,612,64,15,.55);
    box(g,298,566,52,46,7,lin(g,298,0,350,0,"#b97c42","#6b4120"));for(const y of [578,598])box(g,297,y,54,5,2,"#5b6078");
    path(g,"M280 530H366Q364 548 342 551L345 562H354V572H294V562H303L306 551Q288 549 280 530Z",lin(g,280,530,366,572,"#aab0c8","#666b84","#3d4056"));box(g,284,527,80,7,3,"#dfe3f4");
    box(g,304,519,34,8,3,lin(g,304,0,338,0,"#fff2a8","#ff8a2e"));
    /* the Tower, as a model */
    block(g,96,638,84);
    for(const [x,y,c] of [[96,593,BLU],[81,601,GLD],[111,601,RED],[96,609,BLU],[96,576,GLD],[96,592,RED],[96,575,BLU],[96,558,GLD]])cube(g,x,y,30,c);
    mat(g);
  },
  live(g,t){
    g.save();g.clip(new Path2D("M158 472V378A62 62 0 0 1 282 378V472Z"));
    g.fillStyle=rad(g,220,456,120+4*Math.sin(t/170),"rgba(255,170,60,.95)","rgba(230,80,20,.5)","rgba(60,10,0,0)");g.fillRect(150,300,150,180);
    g.translate(210,466);g.save();g.scale(1.02+.02*Math.sin(t/130),1.02+.05*Math.sin(t/190));path(g,FIRE,lin(g,0,-120,0,0,"#ffe28a","#ff9a35","#ff5a22"));g.restore();
    g.translate(4,0);g.scale(.57+.02*Math.sin(t/110+1),.57+.06*Math.sin(t/150+2));path(g,FIRE,lin(g,0,-120,0,0,"#fffbe0","#ffe07a","#ffb84a"));g.restore();
    for(const [x,y,w] of [[168,458,38],[204,462,34],[238,458,36]])box(g,x,y,w,12,6,lin(g,0,y,0,y+12,"#7a4a22","#3a2010"));
    glow(g,220,410,150,"255,150,60",.16+.04*Math.sin(t/210));
    /* the blow lands, and it throws sparks (the clip of a swing is 900ms) */
    glow(g,321,522,44,"255,200,90",.6);
    const f=(t%1500)/1500, s=f>.36&&f<.62?(f-.36)/.26:-1;
    if(s>=0)for(const [a,r] of [[-2.6,42],[-2.1,54],[-1.5,46],[-1,56],[-.5,44],[-2.9,30],[-.2,34]]){const q=r*(.5+s*.7),x=321+Math.cos(a)*q,y=520+Math.sin(a)*q+s*s*14;g.globalAlpha=1-s;line(g,[[x,y],[x+Math.cos(a)*8,y+Math.sin(a)*8]],"#ffd76b",2.6);}
    g.globalAlpha=1;
  },
  pills:()=>[{x:356,y:300,t:["Every bag","התיק של כולם"],n:"+2"},{x:96,y:532,t:["Tower Mode","מצב מגדל"],go:()=>hubPage("tower")}]
},
factory:{sub:["Robots are born here","כאן נולדים רובוטים"],
  bots:[{x:212,y:800,k:1.7,yaw:.2,hi:1},{x:214,y:606,k:1.24,yaw:.5,c:"pickup"}],
  paint(g){
    shell(g,{dark:"#1d2338",floor:["#8f95ad","#a6abc2","#c3c7da"],joint:"rgba(40,44,74,.28)",slab:"rgba(255,255,255,.14)",sideL:["#c9b48f","#8f7a58"],sideR:["#bca681","#806b4a"],wall:["#fff2d8","#eed9b2","#d6bd90"],ceil:["#6f7690","#3c425a"],skirt:"#8d92a8"});
    for(const u of [.1,.4,.7]){const f=(q,y)=>{const a=X0+(X1-X0)*q,b=-150+(W+300)*q;return a+(b-a)*(YT-y)/(YT+60);};poly(g,[[f(u,140),140],[f(u+.2,140),140],[f(u+.2,-60),-60],[f(u,-60),-60]],lin(g,0,140,0,-60,"#bfe9ff","#6fc0f2"));}
    box(g,X0-4,YT-9,X1-X0+8,14,3,lin(g,0,YT-9,0,YT+5,"#c9cedf","#7a8099"));
    /* gears, and the pipe the parts come down */
    const gear=(x,y,r,c)=>{g.fillStyle=c;for(let i=0;i<9;i++){g.save();g.translate(x,y);g.rotate(i*TAU/9);box(g,-r*.2,-r*1.24,r*.4,r*.5,2,c);g.restore();}oval(g,x,y,r,r,c);oval(g,x,y,r*.42,r*.42,"rgba(90,70,40,.35)");};
    gear(92,212,22,"#c9a56b");gear(126,240,15,"#b28d55");
    box(g,300,YT,34,96,6,lin(g,300,0,334,0,"#dfe3f4","#8d92a8"));box(g,293,240,48,14,5,lin(g,293,0,341,0,"#eceef6","#7a8099"));
    /* the line itself: a belt between two gates */
    box(g,X0,264,X1-X0,120,0,"rgba(110,84,44,.12)");
    shade(g,220,470,190,12,.4);
    box(g,X0,392,X1-X0,34,6,lin(g,0,392,0,426,"#565b78","#33374f"));box(g,X0,388,X1-X0,9,4,"#8b91ae");
    for(let x=X0+18;x<X1;x+=38){oval(g,x,411,10,10,"#20243a");oval(g,x,411,6,6,"#9aa0bb");}
    for(const x of [80,220,350])box(g,x,426,14,42,2,"#4a4f6a");
    /* the terminal: Python */
    desk(g,88,716,(x,y)=>{const c=["#ff9d6b","#5ab8ff","#8ff0a0","#ffd66b"];[[0,18,0],[24,22,1],[0,8,1],[12,26,2],[8,16,3],[28,12,1],[8,30,2]].forEach((q,i)=>{const r=[0,0,1,1,2,2,3][i];box(g,x-27+q[0],y-16+r*10,q[1],4.5,2,c[q[2]]);});});
    /* the stand of the next robot */
    shade(g,352,706,66,17,.5);oval(g,352,702,56,18,"#4a4f6a");oval(g,352,696,56,18,lin(g,296,0,408,0,"#dfe3f4","#9aa0bb"));oval(g,352,695,45,13,"#33374f");
    glow(g,352,660,70,"125,220,255",.34);
    g.save();g.globalAlpha=.62;box(g,322,628,60,52,14,lin(g,322,628,382,680,"#8b91ae","#565b78"));box(g,330,640,44,28,8,"#20243a");line(g,[[352,628],[352,614]],"#8b91ae",4);oval(g,352,611,6,6,"#cfd6ff");g.restore();
    text(g,"?",352,655,26,"#ffd66b");
    mat(g);
  },
  live(g,t){
    /* fresh ones, one after the other, and the arm that sets their light */
    g.save();g.beginPath();g.rect(X0,200,X1-X0,200);g.clip();
    const K=["robo","timber","rocky","sabli"], C=["#ffb830","#54d66a","#ff9d6b","#b184ff"];
    for(let i=0;i<4;i++){const x=X0-60+((t/26+i*117)%468);bot(g,x,392,.92,{kind:K[i],color:C[i],yaw:.5,t:0});}
    g.restore();
    const a=Math.sin(t/760);
    line(g,[[220,YT],[220+a*10,206]],"#7a8099",11);line(g,[[220+a*10,206],[220+a*26,258]],"#9aa0bb",9);oval(g,220+a*10,206,9,9,"#565b78");
    path(g,"M"+(209+a*26)+" 258h22l4 12h-7l-4 -6h-8l-4 6h-7Z","#ffb830");
    /* the gates stand before what goes through them */
    for(const x of [X0-6,X1-34]){box(g,x,286,40,140,7,lin(g,x,0,x+40,0,"#5b6184","#383d58"));box(g,x+6,296,28,10,4,x<100?"#7dffd8":"#ffd66b");for(let y=318;y<416;y+=14)box(g,x+6,y,28,5,2,"rgba(255,255,255,.12)");}
  },
  pills:()=>[{x:88,y:594,t:["Python","פייתון"],go:()=>hubPage("python")},{x:352,y:596,t:["A new robot","רובוט חדש"],go:()=>openShop()}]
},
hall:{sub:["Everything you earned","כל מה שהשגת"],
  bots:[{x:146,y:760,k:1.56,yaw:.4,hi:1},{x:290,y:742,k:1.48,yaw:-.45},{x:220,y:604,k:1.25,yaw:-.3}],
  paint(g){
    shell(g,{dark:"#2a1f4a",floor:["#e9dcc8","#d9c4a4","#c2a57e"],joint:"rgba(120,84,48,.24)",slab:"rgba(255,255,255,.22)",sideL:["#d9c6a4","#b39c78"],sideR:["#cdb893","#a48c68"],wall:["#fff6e2","#f3e2c2","#e0c79c"],ceil:["#b98d5c","#7a5636"],skirt:"#c9a878"});
    beams(g,"#e3ae6c","#9c6230");
    for(const x of [58,322])ring(g,x,196,60,190,8,"rgba(170,128,76,.35)",2);
    box(g,X0,396,X1-X0,64,0,lin(g,0,396,0,460,"#c98a4a","#9c6230"));for(let i=0;i<8;i++)ring(g,X0+6+i*43.5,404,33,48,4,"rgba(90,52,20,.4)",2);
    box(g,X0,392,X1-X0,7,2,"#e9bd80");
    /* the great window, and the island in it */
    path(g,"M150 392V262A70 70 0 0 1 290 262V392Z","#fffaf0");
    g.save();g.clip(new Path2D("M158 386V263A62 62 0 0 1 282 263V386Z"));
    box(g,150,200,140,190,0,lin(g,0,200,0,386,"#5cbcf4","#bfeaff","#ffeec6"));
    oval(g,196,250,26,10,"rgba(255,255,255,.85)");oval(g,212,244,18,10,"rgba(255,255,255,.85)");box(g,150,328,140,60,0,lin(g,0,328,0,388,"#5cd3e6","#2f93d6"));
    path(g,"M150 356Q200 322 236 340Q270 330 300 350V400H150Z",lin(g,0,328,0,388,"#8fdc62","#4c9f43"));spr(g,"treeA",178,366,34);spr(g,"home",214,368,38);spr(g,"pine",264,366,30);spr(g,"treeB",246,376,28);g.restore();
    line(g,[[220,200],[220,388]],"#fffaf0",5);line(g,[[158,300],[282,300]],"#fffaf0",5);
    g.save();g.globalCompositeOperation="screen";poly(g,[[158,YB],[282,YB],[352,760],[108,760]],lin(g,0,YB,0,760,"rgba(255,240,190,.5)","rgba(255,240,190,0)"));g.restore();
    for(const x of [134,306]){path(g,"M"+(x-13)+" 172H"+(x+13)+"V252L"+x+" 240L"+(x-13)+" 252Z",lin(g,x-13,0,x+13,0,"#8a6cf0","#5a3fc0"));box(g,x-16,168,32,6,3,"#ffcb4d");star(g,x,230,8,"#ffdb70");}
    /* how many stars, and the map of everybody's levels */
    const s=typeof starsTotal==="function"?starsTotal():[0,1], lit=Math.min(12,Math.ceil(s[0]/Math.max(1,s[1])*12));
    box(g,56,234,64,92,7,"#7a4a22");box(g,61,239,54,82,4,lin(g,0,239,0,321,"#2c5a52","#1d423f"));
    for(let r=0;r<4;r++)for(let c=0;c<3;c++)star(g,73+c*15,254+r*17,6,r*3+c<lit?"#ffcb4d":"rgba(255,255,255,.2)");
    box(g,320,234,64,92,7,"#7a4a22");box(g,325,239,54,82,4,lin(g,0,239,0,321,"#8fdcf2","#3f9fd8"));
    for(const [x,y,a,b] of [[342,256,11,7],[363,274,10,8],[340,292,12,8],[364,308,8,5]]){oval(g,x,y+1.5,a+2,b+2,"#f0dba4");oval(g,x,y,a,b,"#6fc356");}
    path(g,"M342 256Q356 260 363 274Q356 288 340 292Q352 304 364 308",null,"#ff5d73",2.2);
    /* the carpet */
    poly(g,[[182,YB],[258,YB],[322,900],[118,900]],lin(g,0,YB,0,900,"#d6455c","#a92c46"));line(g,[[188,YB],[128,900]],"#ffcb4d",3);line(g,[[252,YB],[312,900]],"#ffcb4d",3);
    /* a stand for each island's souvenir, and one that waits */
    const won=gifts();
    STANDS.forEach(([x,y,k],i)=>{
      if(i>won.length)return;                       // one that is empty, no more: it is not a list of what is missing
      const n=won[i];
      shade(g,x,y+2,32*k,9*k,.4);
      path(g,"M"+(x-24*k)+" "+(y-34*k)+"H"+(x+24*k)+"L"+(x+20*k)+" "+y+"H"+(x-20*k)+"Z",lin(g,x-24*k,0,x+24*k,0,"#fffdf6","#cfc3dd"));
      box(g,x-28*k,y-41*k,56*k,9*k,3*k,"#fffdf6");box(g,x-24*k,y-4*k,48*k,7*k,3*k,"#e3daf0");
      if(n)spr(g,"g_"+n,x,y-39*k,58*k); else text(g,"?",x,y-62*k,30*k,"rgba(90,60,140,.4)");
    });
  },
  pills(){
    const s=typeof starsTotal==="function"?starsTotal():[0,0], won=gifts(), a=[{x:88,y:222,t:["stars","כוכבים"],n:s[0],go:()=>hubPage("puzzles")}];
    if(!(typeof ageNo==="function"&&ageNo()))a.push({x:352,y:222,t:["Community","קהילה"],go:()=>hubPage("community")});
    if(won.length){const L=ISLE_BY[won[0]];a.push({x:STANDS[0][0],y:STANDS[0][1]-98,name:L.gift});}
    return a;
  }
}
};
const STANDS=[[84,574,.92],[356,574,.92],[58,694,1.15],[382,694,1.15]];
/* the souvenirs this player has, the newest first: four at most stand here */
function gifts(){
  if(typeof ISLE_LANDS==="undefined"||typeof isleGiftMine!=="function")return [];
  return ISLE_LANDS.filter(L=>isleGiftMine(L.id)).map(L=>L.id).reverse().slice(0,STANDS.length);
}

/* ---------------- a robot in a room ---------------- */
function bot(g,x,y,k,o){
  const P=o.P||CC_RIG.pose("idle",0,o.t||0,{fs:0});
  shade(g,x,y+1,k*26,k*8,.5);
  CC_RIG.drawStill(g,x,y,k,o.yaw,o.color,P,{t:o.t||0,kind:o.kind||"robo",glow:false,wear:o.wear||{}});
}
/* who is in: the robot the player is with stands at the door, and the next
   ones of the fleet at the places the room has for them */
function crew(){
  const me=robots[selRobot]||robots[0], rest=robots.filter(r=>r!==me), seen=new Set();
  /* one of each kind before a second of any */
  const others=rest.filter(r=>!seen.has(r.kind)&&seen.add(r.kind)); for(const r of rest)if(!others.includes(r))others.push(r);
  return [me,...others].filter(Boolean);
}
const DUR={chop:900,mine:900,buildb:1100,pickup:900};
function drawBots(g,t,calm){
  const slots=ROOMS[R.id].bots;
  R.crew.slice(0,slots.length).map((r,i)=>[r,slots[i]]).sort((a,b)=>a[1].y-b[1].y).forEach(([r,s])=>{
    let P=null;
    if(s.hi&&!calm&&t<1700)P=CC_RIG.pose("wave",t/1700,t,{fs:0});
    else if(s.c==="doze"){P=CC_RIG.pose("idle",0,calm?0:t*.6,{fs:0});P.expr="sleep";}
    else if(s.c&&!calm){const d=DUR[s.c]||1000, f=(t%(d+600))/d; P=CC_RIG.pose(f<1?s.c:"idle",Math.min(1,f),t,{fs:0});}
    else P=CC_RIG.pose("idle",0,calm?0:t+s.x*13,{fs:0});
    bot(g,s.x,s.y,s.k,{P,t:calm?0:t,yaw:s.yaw,color:safeColor(r.color),kind:r.kind,wear:{hat:r.hat,outfit:r.outfit,shoes:r.shoes}});
  });
}

/* ---------------- opening and closing ---------------- */
let R=null;              // {id,el,back,fore,s,ox,oy,crew,t0,anim,shut}
const still=()=>{try{return matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(_){return false;}};
const TXT={move:["Move it","להזיז"],close:["Close","לסגור"]};
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};

/* the stage on this screen: as wide as a phone, whole on a wide window, and
   where the page is shorter than the room the ceiling is what goes */
function fit(){
  const w=innerWidth, h=innerHeight, s=Math.min(w/W,h/(w>620?800:560)), vh=h/s;
  R.s=s; R.ox=(w-W*s)/2; R.y0=vh>=H?H-vh:Math.min(H-vh,Math.max(40,892-vh)); if(R.y0>78)R.y0=78;
  const d=Math.min(2.5,window.devicePixelRatio||1);
  for(const c of [R.back,R.fore]){c.width=Math.round(w*d);c.height=Math.round(h*d);}
  R.d=d;
  paint(); signs();
}
function on(c){ const g=c.getContext("2d");g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);const k=R.s*R.d;g.setTransform(k,0,0,k,R.ox*R.d,-R.y0*k);return g; }
function paint(){ if(R)ROOMS[R.id].paint(on(R.back)); }
function signs(){
  const box=R.signs, list=ROOMS[R.id].pills(); box.textContent="";
  for(const p of list){
    const e=el(p.go?"button":"div","rm-pill"+(p.go?" go":"")); if(p.go)e.type="button";
    if(p.n!=null)e.append(el("b","rm-n",String(p.n)));
    e.append(el("span","rm-t",p.name||twL(p.t)));
    if(p.go){
      e.insertAdjacentHTML("beforeend",'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>');
      e.addEventListener("click",()=>{ if(!R||R.shut)return; if(typeof sfx==="function")sfx("tap"); const go=p.go; go(); roomClose(true); });
    }
    box.append(e);
  }
  wordsNow();
  [...box.children].forEach((e,i)=>{
    /* over its thing, but never off the screen: then only its tail moves */
    const p=list[i];
    const x=R.ox+p.x*R.s, y=(p.y-R.y0)*R.s, hw=e.offsetWidth/2, m=10, cx=Math.max(m+hw,Math.min(innerWidth-m-hw,x));
    e.style.left=cx+"px"; e.style.top=Math.max(R.top,y-e.offsetHeight-8)+"px"; e.style.setProperty("--tail",(x-cx)+"px");
  });
}
function tick(now){
  if(!R)return;
  const calm=still(), t=now-R.t0;
  if(!calm||!R.drawn){
    R.drawn=1;
    const g=on(R.fore), M=ROOMS[R.id];
    if(M.live)M.live(g,calm?600:t);
    drawBots(g,t,calm);
  }
  requestAnimationFrame(tick);
}
/* (sx,sy) is where on the screen the building was tapped */
window.roomOpen=function(id,sx,sy){
  if(!ROOMS[id]||!window.CC_RIG||(R&&!R.shut))return false;
  if(typeof mgState!=="undefined"&&mgState)return false;
  if(typeof townPlacing==="function"&&townPlacing())return false;
  if(R){ if(R.anim){R.anim.onfinish=null;R.anim.cancel();} gone(); }        // one still on its way out
  if(typeof villageCardClose==="function")villageCardClose();
  if(typeof closeObjMenu==="function")closeObjMenu();
  if(sx==null){ const m=townFind(id), covered=document.querySelector(".sheet.open,#shopWrap.open");
    sx=innerWidth/2; sy=innerHeight/2;
    if(m&&!covered){const q=[(townFx(m.x)-cam.x)*cam.scale+VW/2,(townFy(m.y)-liftOf(m.x,m.y)-50-cam.y)*cam.scale+VH/2];if(q[0]>0&&q[0]<VW&&q[1]>0&&q[1]<VH){sx=q[0];sy=q[1];}} }
  const e=el("div"); e.id="room"; e.setAttribute("role","dialog"); e.setAttribute("aria-modal","true"); e.setAttribute("aria-label",twL(TOWN_SAY[id].name)); e.dataset.room=id;
  const back=el("canvas"), fore=el("canvas"), signsEl=el("div","rm-signs"), head=el("div","rm-head");
  back.setAttribute("aria-hidden","true"); fore.setAttribute("aria-hidden","true");
  const tt=el("div","rm-tt"); tt.append(el("b","",twL(TOWN_SAY[id].name)),el("small","",twL(ROOMS[id].sub)));
  const mv=el("button","rm-mv",twL(TXT.move)); mv.type="button";
  const x=el("button","iconbtn x","✕"); x.type="button"; x.setAttribute("aria-label",twL(TXT.close));
  head.append(tt,mv,x); e.append(back,fore,signsEl,head); document.body.append(e);
  R={id,el:e,back,fore,signs:signsEl,crew:crew(),t0:performance.now(),sx,sy,from:document.activeElement};
  R.top=head.offsetTop+head.offsetHeight+6;
  fit();
  if(CC_SPRITES.ready)CC_SPRITES.ready(paint);
  mv.addEventListener("click",()=>{ if(!R||R.shut)return; const id=R.id; roomClose(true); navHome(); townPlace("move",id); });
  x.addEventListener("click",()=>roomClose());
  try{x.focus({preventScroll:true});}catch(_){}
  if(typeof sfx==="function")sfx("open");
  if(typeof ccFeel==="function")ccFeel("snap");
  requestAnimationFrame(tick);
  const far=Math.hypot(Math.max(sx,innerWidth-sx),Math.max(sy,innerHeight-sy))+4, at=" at "+sx+"px "+sy+"px)";
  if(typeof e.animate==="function"){
    const calm=still(), css=getComputedStyle(document.documentElement);
    R.anim=e.animate(calm?[{opacity:0},{opacity:1}]:[{clipPath:"circle(12px"+at},{clipPath:"circle("+far+"px"+at}],
      {duration:calm?160:420,easing:css.getPropertyValue("--ease-settle").trim()||"ease-out",fill:"both"});
    R.anim.onfinish=()=>{ if(!R)return; if(R.shut)gone(); else{R.anim.cancel();R.anim=null;e.classList.add("full");} };
    R.grow=calm?null:[far,at];
  }else e.classList.add("full");
  return true;
};
function gone(){
  const q=R; if(!q)return; R=null;
  q.el.remove();
  if(q.from&&q.from.isConnected&&q.from.focus)try{q.from.focus({preventScroll:true});}catch(_){}
  if(typeof heldSoon==="function"&&typeof HELD!=="undefined"&&HELD.length)heldSoon();
}
/* back into the building it came out of; `on` is on the way to somewhere
   else: that page is under it already, and it only fades off it */
window.roomClose=function(on){
  if(!R||R.shut)return false;
  R.shut=true; R.el.classList.remove("full"); R.el.style.pointerEvents="none";
  if(!on&&typeof sfx==="function")sfx("back");
  if(typeof R.el.animate!=="function"){gone();return true;}
  if(R.anim&&!on){ R.anim.reverse(); return true; }
  if(R.anim)R.anim.cancel();
  const css=getComputedStyle(document.documentElement), ease=css.getPropertyValue("--ease-settle").trim()||"ease-out";
  R.anim=on||!R.grow?R.el.animate([{opacity:1},{opacity:0}],{duration:160,easing:ease,fill:"both"})
    :R.el.animate([{clipPath:"circle("+R.grow[0]+"px"+R.grow[1]},{clipPath:"circle(12px"+R.grow[1]}],{duration:320,easing:ease,fill:"both"});
  R.anim.onfinish=gone;
  return true;
};
window.roomIs=()=>R&&!R.shut?R.id:null;
addEventListener("resize",()=>{ if(R&&!(typeof sideways!=="undefined"&&sideways)){R.drawn=0;fit();} });
document.addEventListener("keydown",e=>{ if(R&&!R.shut&&e.key==="Escape"&&!document.getElementById("ccCele")){e.preventDefault();e.stopImmediatePropagation();roomClose();} },true);
/* what the suite asks */
window.CC_ROOMS={ids:Object.keys(ROOMS)};
})();
