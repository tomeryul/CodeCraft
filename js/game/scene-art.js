"use strict";
/* ---------------- the painted scenes ----------------
   A picture for every door of the menu, and the title screen. Each is a
   little stage put together from what the game already draws — the robots
   of the rig, the trees, houses and stones of js/sprites.js — under one
   sun from the north-west, so a menu looks like the world it leads to.

   A scene is painted ONCE into its canvas and then left alone: nothing in
   here runs per frame. The sprites are SVG and may still be loading when a
   scene is first asked for, so it is painted again when they arrive
   (CC_SPRITES.ready).

   A tile's scene is painted on a stage 170 by 100, and the tile's window
   shows the top 68 of it: what matters stands on the line GROUND, and
   below it is only more ground. */
(function(){
const W0=170, H0=100, GROUND=58;
const TAU=6.2832;
function lin(g,x0,y0,x1,y1,...c){const s=g.createLinearGradient(x0,y0,x1,y1);c.forEach((v,i)=>s.addColorStop(i/(c.length-1),v));return s;}
function rad(g,x,y,r,...c){const s=g.createRadialGradient(x,y,0,x,y,r);c.forEach((v,i)=>s.addColorStop(i/(c.length-1),v));return s;}
function box(g,x,y,w,h,r,f){g.fillStyle=f;g.beginPath();if(typeof rr==="function")rr(g,x,y,w,h,Math.min(r,w/2,h/2));else g.rect(x,y,w,h);g.fill();}
function dot(g,x,y,r,f){g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();}
function oval(g,x,y,a,b,f,rot){g.fillStyle=f;g.beginPath();g.ellipse(x,y,a,b,rot||0,0,TAU);g.fill();}
/* the sky, and the glow of a sun in it */
function sky(g,c,sun){
  g.fillStyle=lin(g,0,0,0,H0*.8,...c);g.fillRect(0,0,W0,H0);
  if(sun){g.fillStyle=rad(g,sun[0],sun[1],sun[2],sun[3],"rgba(255,255,255,0)");g.fillRect(0,0,W0,H0);}
}
function stars(g,n,a){
  for(let i=0;i<n;i++){const x=(i*67.3+11)%W0,y=(i*29.7+5)%46;dot(g,x,y,.5+(i%3)*.28,"rgba(255,255,255,"+(a*(.5+(i%4)*.16)).toFixed(2)+")");}
}
function cloud(g,x,y,k,f){
  g.fillStyle=f||"rgba(255,255,255,.9)";g.beginPath();
  for(const [a,b,r] of [[0,0,7],[-9,2.4,5],[9,2,5.6],[-3.6,-4,5.6],[15,3.6,3.4]]){g.moveTo(x+(a+r)*k,y+b*k);g.arc(x+a*k,y+b*k,r*k,0,TAU);}
  g.fill();
}
/* a hill across the stage: its line is two sines, from its own numbers */
function hill(g,y,a,p,top,low,w,h){
  w=w||W0;h=h||H0;
  g.fillStyle=lin(g,0,y-a,0,Math.min(h,y+(h-y)*.9+1),top,low);
  g.beginPath();g.moveTo(-2,h+2);
  for(let x=-2;x<=w+4;x+=w/40)g.lineTo(x,y+Math.sin(x/w*4.2+p)*a+Math.sin(x/w*9+p*2.3)*a*.3);
  g.lineTo(w+4,h+2);g.closePath();g.fill();
}
/* a sprite by name, standing with its feet at (x,y), w wide */
function spr(g,n,x,y,w,shade){
  if(!window.CC_SPRITES)return;
  const c=CC_SPRITES.tall(n,w);if(!c)return;
  const k=c.lh/c.lw>1.1?60/64:.9;
  if(shade!==0)oval(g,x+w*.12,y+.4,w*.36,w*.08,"rgba(16,20,50,"+(shade||.24)+")");
  g.drawImage(c,x-c.lw/2,y-c.lh*k,c.lw,c.lh);
}
const KC={robo:"#ffb830",timber:"#54d66a",rocky:"#ff9d6b",tipi:"#5ab8ff",sabli:"#b184ff",zoom:"#ff5d73"};
/* a robot, k rig units to a stage unit; o: {kind,color,yaw,clip,at,wear} */
function bot(g,x,y,k,o){
  if(!window.CC_RIG)return;
  o=o||{};
  const kind=o.kind||"robo", P=CC_RIG.pose(o.clip||"idle",o.at==null?.3:o.at,o.ms||400,{fs:0});
  if(o.expr)P.expr=o.expr;
  try{CC_RIG.drawStill(g,x,y,k,o.yaw==null?.4:o.yaw,o.color||KC[kind],P,{t:0,kind,glow:false,noShadow:!!o.air,wear:o.wear||{}});}catch(_){}
}
/* a cube seen from a corner; (x,y) is the middle of its foot */
function cube(g,x,y,s,top,left,right){
  const a=s*.5,b=s*.27,h=s*.56;
  g.fillStyle=left;g.beginPath();g.moveTo(x-a,y-b);g.lineTo(x,y);g.lineTo(x,y-h);g.lineTo(x-a,y-b-h);g.closePath();g.fill();
  g.fillStyle=right;g.beginPath();g.moveTo(x+a,y-b);g.lineTo(x,y);g.lineTo(x,y-h);g.lineTo(x+a,y-b-h);g.closePath();g.fill();
  g.fillStyle=top;g.beginPath();g.moveTo(x-a,y-b-h);g.lineTo(x,y-h);g.lineTo(x+a,y-b-h);g.lineTo(x,y-2*b-h);g.closePath();g.fill();
}
const WOOD=["#f3cf93","#c98a48","#a76a30"], BLUEC=["#9fdcff","#4fa6ea","#2f7cc4"], GOLDC=["#ffe28a","#f0ac2e","#c9821a"], REDC=["#ffb3c0","#ff6d87","#d6405f"], GRN=["#a8ea7a","#62b845","#458f30"];
/* a block of the program, as it looks in the editor */
function chip(g,x,y,w,c,glyph){
  box(g,x,y+1.4,w,10,3.4,"rgba(10,6,34,.35)");
  box(g,x,y,w,10,3.4,c);
  box(g,x,y,w,3,1.5,"rgba(255,255,255,.22)");
  g.strokeStyle="#fff";g.lineWidth=1.5;g.lineCap="round";g.lineJoin="round";g.beginPath();
  const cx=x+6.4,cy=y+5;
  if(glyph==="up"){g.moveTo(cx,cy+2.6);g.lineTo(cx,cy-2.4);g.moveTo(cx-2.2,cy-.4);g.lineTo(cx,cy-2.6);g.lineTo(cx+2.2,cy-.4);}
  else if(glyph==="right"){g.moveTo(cx-2.4,cy);g.lineTo(cx+2.4,cy);g.moveTo(cx+.4,cy-2.2);g.lineTo(cx+2.6,cy);g.lineTo(cx+.4,cy+2.2);}
  else{g.arc(cx,cy,2.5,.6,5.4);g.moveTo(cx+2.9,cy-2.8);g.lineTo(cx+2.2,cy-.8);g.lineTo(cx+.2,cy-1.4);}
  g.stroke();
  box(g,x+12.6,y+3.8,w-17,2.4,1.2,"rgba(255,255,255,.72)");
}
function gear(g,x,y,r,n,f,hole){
  g.fillStyle=f;g.beginPath();
  for(let i=0;i<n*4;i++){const a=i/(n*4)*TAU,q=(i%4<2)?r:r*.78;i?g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q):g.moveTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}
  g.closePath();g.fill();
  dot(g,x,y,r*.56,"rgba(255,255,255,.2)");dot(g,x,y,r*.32,hole);
}
/* the edge of the grass near the eye, for the scenes on a field */
function field(g,y,top,low){
  hill(g,y,2.2,1.2,top||"#7fd14e",low||"#3f8a34");
  g.strokeStyle="rgba(226,255,160,.6)";g.lineWidth=1;g.lineCap="round";
  for(let i=0;i<9;i++){const x=(i*41+9)%W0,yy=y+7+(i*13%16);g.beginPath();g.moveTo(x,yy);g.lineTo(x-1.4,yy-3.4);g.moveTo(x+1.4,yy);g.lineTo(x+2.4,yy-3);g.stroke();}
}

const SCENES={
  academy(g){
    sky(g,["#4fb4f2","#a9e2ff","#fff0c4"],[24,6,60,"rgba(255,250,210,.9)"]);
    cloud(g,136,14,1);cloud(g,58,10,.7,"rgba(255,255,255,.75)");
    hill(g,46,4,.4,"#8fd873","#5bae4e");
    field(g,GROUND-4);
    spr(g,"treeA",160,GROUND+1,30);
    /* the blackboard, with a program on it */
    box(g,78,16,56,38,4,"#9a6536");box(g,80.4,18.4,51.2,33.2,2.6,lin(g,0,18,0,52,"#2c5a52","#1d423f"));
    g.strokeStyle="#7a4c26";g.lineWidth=2.6;g.lineCap="round";g.beginPath();g.moveTo(86,54);g.lineTo(82,63);g.moveTo(126,54);g.lineTo(130,63);g.stroke();
    chip(g,85,22,30,"#4a7ff0","up");chip(g,91,33,34,"#e88a1c","loop");
    g.strokeStyle="rgba(255,255,255,.55)";g.lineWidth=1.2;g.setLineDash([2.4,2.4]);g.beginPath();g.moveTo(88,48);g.lineTo(120,48);g.stroke();g.setLineDash([]);
    bot(g,46,GROUND+6,.5,{clip:"wave",at:.42,yaw:.45,wear:{hat:"🎓"}});
  },
  /* today's own board (daily.js), afloat in the morning */
  daily(g){
    sky(g,["#58b7f4","#b9e6ff","#ffeec2"],[28,8,62,"rgba(255,250,214,.95)"]);
    cloud(g,20,48,1.1,"rgba(255,255,255,.85)");cloud(g,150,54,1.3,"rgba(255,255,255,.85)");cloud(g,140,11,.7,"rgba(255,255,255,.8)");
    const lv=typeof dayNow==="function"&&dayNow()&&dayLevel(dayNow());
    if(lv)dayBoard(g,lv,16,4,138,59);
  },
  python(g){
    sky(g,["#0d2f3b","#125a55","#1d8062"],[138,10,70,"rgba(90,255,190,.25)"]);
    stars(g,16,.5);
    hill(g,64,3,2,"#17695a","#0c3a3a");
    /* the listing */
    box(g,62,9,86,49,6,"rgba(4,16,24,.5)");box(g,60,7,86,49,6,lin(g,0,7,0,56,"#16303f","#0d1f2c"));
    dot(g,67,13.4,1.7,"#ff6d87");dot(g,72.6,13.4,1.7,"#ffd257");dot(g,78.2,13.4,1.7,"#5fdc84");
    const L=[[0,[["#ff9d6b",12],["#5ab8ff",16],["#ffd66b",8]]],[1,[["#b184ff",16],["#5ab8ff",20]]],[1,[["#ff9d6b",9],["#b184ff",16],["#8ff0a0",14]]],[2,[["#b184ff",16],["#5ab8ff",13]]]];
    L.forEach(([ind,ps],i)=>{let x=67+ind*8;for(const [c,w] of ps){box(g,x,20+i*8.4,w,3.6,1.8,c);x+=w+3;}});
    box(g,121,45,1.8,6.4,.9,"#fff");
    /* the snake */
    const body=(w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap="round";g.lineJoin="round";g.beginPath();g.moveTo(14,66);g.bezierCurveTo(30,74,48,66,37,56);g.bezierCurveTo(28,48,18,46,25,36);g.bezierCurveTo(30,29,40,30,43,26);g.stroke();};
    g.save();g.translate(1.6,2);body(10,"rgba(0,20,20,.35)");g.restore();
    body(10,"#3fae52");g.save();g.translate(-1.1,-1.3);body(5.4,"#7fe07a");g.restore();
    g.fillStyle="#ffd257";for(const [x,y] of [[24,68.6],[36.6,65],[33,52.4],[23.6,42.6],[31.6,32]])dot(g,x,y,1.7,"#ffd257");
    oval(g,46,22,8.4,6.8,"#4cc05e",-.2);oval(g,44.6,20,5.6,3.6,"#8ae986",-.3);
    dot(g,48.6,19.6,2.6,"#fff");dot(g,49.4,19.8,1.35,"#14213a");dot(g,43.4,18.6,2.2,"#fff");dot(g,44.1,18.8,1.15,"#14213a");
    g.strokeStyle="#ff6d87";g.lineWidth=1.3;g.beginPath();g.moveTo(54,24);g.lineTo(58.6,25);g.moveTo(58.6,25);g.lineTo(61,23.6);g.moveTo(58.6,25);g.lineTo(60.8,27);g.stroke();
  },
  puzzles(g){
    sky(g,["#57c1f5","#b7ecff","#ffe9bd"],[30,8,60,"rgba(255,250,214,.95)"]);
    cloud(g,120,12,1.05);cloud(g,70,17,.6,"rgba(255,255,255,.7)");
    g.fillStyle=lin(g,0,34,0,H0,"#5cd3e6","#2f93d6","#1f5fae");g.fillRect(0,34,W0,H0);
    g.strokeStyle="rgba(255,255,255,.5)";g.lineWidth=1.2;g.lineCap="round";
    for(const [x,y,w] of [[8,40,12],[146,42,14],[20,52,9],[152,58,10],[4,62,12]]){g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+w/2,y-2,x+w,y);g.stroke();}
    oval(g,86,58,66,18,"rgba(255,255,255,.35)");oval(g,86,57,63,16.4,"#f3dfa8");oval(g,86,54.4,55,13.4,"#5aa636");oval(g,86,52.6,55,13.2,"#82d052");
    g.strokeStyle="#c9a055";g.lineWidth=6.4;g.lineCap="round";const way=()=>{g.beginPath();g.moveTo(46,60);g.bezierCurveTo(70,62,56,48,82,50);g.bezierCurveTo(106,52,96,43,116,45);g.stroke();};
    way();g.strokeStyle="#f6e3a6";g.lineWidth=4.6;way();
    for(const [x,y,c] of [[52,59.6,"#37c85c"],[73,51,"#37c85c"],[97,49.4,"#ffd257"]]){oval(g,x,y+.9,4.6,2.8,"rgba(60,40,10,.35)");oval(g,x,y,4.6,2.8,"#fff");oval(g,x,y,3.4,2,c);}
    spr(g,"palm",130,54,30);spr(g,"pine",68,46.6,17);spr(g,"treeA",50,50,19);
    if(typeof mgFlag==="function")mgFlag(g,119,36,25,0);
    bot(g,95,50,.23,{clip:"idle",yaw:.4});
  },
  /* the cave under the town (deep-ui.js): Rocky's lamp, and what shines by itself */
  deep(g){
    g.fillStyle=lin(g,0,0,0,H0,"#33203a","#1d1230","#0d081c");g.fillRect(0,0,W0,H0);
    for(let i=0;i<20;i++)oval(g,(i*53+9)%W0,(i*31+4)%72,8+(i%4)*4,4+(i%3)*2,i&1?"rgba(255,225,200,.05)":"rgba(0,0,0,.16)",i);
    /* the chamber: its wall, and the ground in it */
    const room=d=>{g.beginPath();g.moveTo(6,72);g.bezierCurveTo(2,40-d,16,14-d,44,12-d);g.bezierCurveTo(74,8-d,92,15-d,118,10-d);g.bezierCurveTo(150,8-d,170,32-d,164,72);g.closePath();};
    room(2.4);g.fillStyle="#c08a5c";g.fill();room(0);g.fillStyle=lin(g,0,10,0,56,"#7a4c33","#4b2c2e");g.fill();
    g.save();room(0);g.clip();
    hill(g,50,1.8,.7,"#b07e52","#4d2f2c");
    for(const [x,y,r] of [[26,60,2.6],[58,57,1.8],[112,62,2.4],[150,57,2],[96,55,1.4]])oval(g,x,y,r*1.5,r,"rgba(60,34,30,.4)");
    /* where nobody has been yet */
    g.fillStyle=rad(g,154,46,34,"rgba(10,6,24,.95)","rgba(10,6,24,0)");g.fillRect(110,0,60,H0);
    g.fillStyle=rad(g,78,30,62,"rgba(255,222,150,.5)","rgba(255,222,150,0)");g.fillRect(0,0,W0,H0);
    g.fillStyle=lin(g,82,0,150,0,"rgba(255,240,190,.55)","rgba(255,240,190,0)");g.beginPath();g.moveTo(80,30);g.lineTo(152,16);g.lineTo(152,68);g.lineTo(80,37);g.closePath();g.fill();
    g.restore();
    /* two props and a beam: somebody was here before */
    for(const x of [16,46]){box(g,x+1.4,18,5,46,1.4,"rgba(20,8,20,.4)");box(g,x,17,5,46,1.4,"#8a5a33");box(g,x,17,1.6,46,.8,"#c9935c");}
    box(g,10,13,48,6,1.8,"#7a4a28");box(g,10,13,48,2,1,"#d9a56c");
    /* what shines by itself */
    for(const [x,y,w] of [[129,60,21],[146,57,15],[118,63,12]]){g.fillStyle=rad(g,x,y-w*.5,w*1.2,"rgba(130,220,255,.55)","rgba(130,220,255,0)");g.fillRect(x-w*1.3,y-w*1.8,w*2.6,w*2.6);spr(g,"crystal",x,y,w,.3);}
    const cap=(x,y,k)=>{box(g,x-1.7*k,y-6*k,3.4*k,6*k,1.4*k,"#f3e3c6");g.fillStyle=rad(g,x-2*k,y-8.6*k,8*k,"#c9f0ff","#49b4f5","#1f6fc4");g.beginPath();g.ellipse(x,y-5.6*k,6*k,5.4*k,0,Math.PI,TAU);g.closePath();g.fill();dot(g,x-2*k,y-8.4*k,.95*k,"#eafaff");dot(g,x+2*k,y-7.4*k,.8*k,"#eafaff");};
    cap(33,62,1.15);cap(41,64.4,.75);
    bot(g,78,GROUND+7,.55,{kind:"rocky",color:"#ff6b6b",yaw:.55,clip:"walk",at:.3});
  },
  /* the other way down it (chase-scene.js): Rolly right behind him, and code on the wall for what comes next */
  chase(g){
    g.fillStyle=lin(g,0,0,0,H0,"#2a1b40","#160e29","#080512");g.fillRect(0,0,W0,H0);
    for(let i=0;i<18;i++)oval(g,(i*47+13)%W0,(i*29+6)%84,8+(i%4)*4,4+(i%3)*2,i&1?"rgba(255,225,200,.045)":"rgba(0,0,0,.2)",i);
    const way=d=>{g.beginPath();g.moveTo(-4,15-d);g.bezierCurveTo(34,8-d,62,14-d,92,10-d);g.bezierCurveTo(120,7-d,150,14-d,W0+4,10-d);g.lineTo(W0+4,76);g.lineTo(-4,76);g.closePath();};
    way(2.2);g.fillStyle="#c08a5c";g.fill();way(0);g.fillStyle=lin(g,0,10,0,58,"#6d4431","#40272a");g.fill();
    g.save();way(0);g.clip();
    hill(g,53,1.2,.7,"#b07e52","#45292a");
    for(const [x,y,r] of [[20,63,2.4],[70,60,1.7],[118,64,2.3],[146,60,1.8]])oval(g,x,y,r*1.5,r,"rgba(60,34,30,.45)");
    g.fillStyle=rad(g,104,34,74,"rgba(255,222,150,.62)","rgba(255,214,140,.16)","rgba(255,222,150,0)");g.fillRect(0,0,W0,H0);
    g.fillStyle=lin(g,108,0,W0,0,"rgba(255,240,190,.5)","rgba(255,240,190,0)");g.beginPath();g.moveTo(106,33);g.lineTo(W0,20);g.lineTo(W0,66);g.lineTo(106,40);g.closePath();g.fill();
    g.fillStyle=lin(g,0,0,52,0,"rgba(10,6,24,.9)","rgba(10,6,24,0)");g.fillRect(0,0,52,H0);
    g.restore();
    /* two squares of code in a loop */
    box(g,117.5,17.5,42,15,5,"rgba(10,5,24,.45)");box(g,116,15.5,42,15,5,"#ffd66b");box(g,117.2,16.7,39.6,12.6,4,"#c07c22");
    g.strokeStyle="#fff";g.lineWidth=1.5;g.lineCap="round";g.beginPath();g.arc(124,23,3,.5,5.2);g.moveTo(127.4,18.9);g.lineTo(126.8,21.4);g.lineTo(124.2,21);g.stroke();
    for(const [x,c,d] of [[131,"#a8b4e0","#6b76a8"],[143.6,"#2f9fe6","#1c669c"]]){box(g,x,18.2,10.4,9.8,3,d);box(g,x,18.2,10.4,8.6,3,c);}
    oval(g,41,63,20,3.6,"rgba(10,4,14,.45)");
    g.strokeStyle="rgba(255,226,170,.5)";g.lineWidth=1.8;for(const [x,y,n] of [[4,27,11],[1,38,15],[5,49,10]]){g.beginPath();g.moveTo(x,y);g.lineTo(x+n,y);g.stroke();}
    if(window.CC_THINGS)CC_THINGS.rolly(g,41,41,20.5,.16);
    for(const [x,y,r] of [[78,61,2.8],[73,59,2],[83,62.6,1.6]])dot(g,x,y,r,"rgba(255,232,196,.5)");
    bot(g,103,GROUND+7,.55,{kind:"rocky",color:"#ff6b6b",yaw:.9,clip:"walk",at:.32});
  },
  builds(g){
    sky(g,["#ff9a62","#ffc987","#fff0c8"],[136,14,64,"rgba(255,255,226,.9)"]);
    cloud(g,30,14,.9,"rgba(255,255,255,.7)");
    hill(g,48,3.4,3,"#e6a45e","#b87440");field(g,GROUND-3,"#8fce55","#4b8a36");
    /* a house going up, brick by brick */
    const B=(x,y,c)=>{box(g,x,y,12.4,7.2,1.6,c);box(g,x+.6,y+.5,11.2,1.7,.8,"rgba(255,255,255,.35)");};
    const C=["#ff8a5c","#f37749","#ff9b6d"];
    for(let r=0;r<4;r++)for(let i=0;i<5-(r===3?2:0);i++){if(r<2&&i===2)continue;B(84+i*13+(r&1?-3:0),52-r*8,C[(i+r)%3]);}
    g.strokeStyle="#ffe9a8";g.lineWidth=1.3;g.setLineDash([3,2.4]);g.beginPath();g.rect(110,19.4,38,16);g.stroke();
    g.beginPath();g.moveTo(80,19);g.lineTo(115,2);g.lineTo(150,19);g.stroke();g.setLineDash([]);
    bot(g,54,GROUND+5,.47,{kind:"robo",clip:"build",at:.4,yaw:.8,wear:{hat:"⛑️"}});
    spr(g,"log",24,GROUND+8,20);
  },
  cyber(g){
    sky(g,["#140f3c","#2a1d72","#4a2fa6"],[86,34,62,"rgba(120,240,255,.4)"]);
    g.strokeStyle="rgba(120,230,255,.2)";g.lineWidth=.8;g.beginPath();
    for(let i=-6;i<=6;i++){g.moveTo(85+i*9,50);g.lineTo(85+i*34,H0);}
    for(let i=0;i<6;i++){const y=50+i*i*1.7+i*3;g.moveTo(0,y);g.lineTo(W0,y);}g.stroke();
    g.font="600 7px Fredoka,sans-serif";g.textAlign="center";
    for(let i=0;i<15;i++){g.fillStyle="rgba(130,255,220,"+(.14+(i%4)*.1).toFixed(2)+")";g.fillText((i*7)%3?"1":"0",9+((i*47)%154),12+((i*23)%40));}
    /* the lock */
    oval(g,86,61,24,4.4,"rgba(8,4,34,.5)");
    g.strokeStyle="#8d97b4";g.lineWidth=7;g.lineCap="butt";g.beginPath();g.moveTo(74,32);g.lineTo(74,23);g.arc(86,23,12,Math.PI,0);g.lineTo(98,32);g.stroke();
    g.strokeStyle="#dfe6f5";g.lineWidth=2.4;g.beginPath();g.moveTo(72.6,32);g.lineTo(72.6,23);g.arc(86,23,13.2,Math.PI,5.1);g.stroke();
    box(g,65,29,42,31,7,lin(g,65,29,107,60,"#ffe08a","#f7b52f","#d98c18"));box(g,67,30.6,38,3.4,1.7,"rgba(255,255,255,.55)");
    box(g,72,37,28,18,3.4,"#2b1c5e");
    for(let r=0;r<2;r++)for(let i=0;i<3;i++)box(g,75+i*8,40+r*7,6,5,1.4,(r*3+i)%4===1?"#7dffd8":"#6f61c4");
    bot(g,136,GROUND+6,.44,{kind:"zoom",clip:"idle",yaw:-.7});
    bot(g,34,GROUND+6,.44,{kind:"robo",clip:"idle",yaw:.7,color:"#54d6c0"});
  },
  tower(g){
    sky(g,["#6a8bf2","#a9c6ff","#ffe3ea"],[20,10,60,"rgba(255,255,255,.7)"]);
    cloud(g,28,20,.95);cloud(g,150,30,.8,"rgba(255,255,255,.8)");cloud(g,140,9,.6,"rgba(255,255,255,.7)");
    hill(g,60,2.6,.8,"#86d25a","#3f8a3a");
    /* a stair of blocks, three high to one, and two robots who climbed it */
    oval(g,92,65,46,6,"rgba(20,40,20,.25)");
    const s=19, at=(i,j,k)=>[74+(i-j)*s*.5,54+(i+j)*s*.27-k*s*.56], cs=[GOLDC,BLUEC,REDC,WOOD];
    for(let i=0;i<3;i++)for(let j=0;j<2;j++)for(let k=0;k<3-i;k++){const p=at(i,j,k);cube(g,p[0],p[1],s,...cs[(i+j+k)%4]);}
    const p=at(0,0,3);bot(g,p[0],p[1]-s*.24,.29,{clip:"idle",yaw:.4,expr:"happy"});
    if(typeof mgFlag==="function"){const q=at(2,0,1);mgFlag(g,q[0]+3,q[1]-15,21,0);}
    bot(g,134,GROUND+7,.38,{kind:"zoom",yaw:-.5});
  },
  community(g){
    sky(g,["#2a1c66","#5a3fb8","#b56ad8"],[86,30,70,"rgba(255,200,255,.4)"]);
    stars(g,26,.9);
    hill(g,62,3,1.7,"#6d49c8","#33226f");
    g.strokeStyle="rgba(255,255,255,.35)";g.lineWidth=1.2;g.setLineDash([2.4,3]);g.beginPath();g.ellipse(86,34,42,13,-.2,0,TAU);g.stroke();g.setLineDash([]);
    spr(g,"globe",86,60,46,.3);
    bot(g,38,GROUND+7,.4,{kind:"timber",clip:"wave",at:.4,yaw:.5});
    bot(g,133,GROUND+7,.4,{kind:"tipi",clip:"wave",at:.55,yaw:-.5});
    dot(g,46.4,25,2.2,"#ffd257");dot(g,126,42,2.2,"#7dffd8");dot(g,104,18,2,"#ff9ac0");
  },
  /* ---- Create ---- */
  newlevel(g){
    sky(g,["#7a5ae6","#a98cff","#ffd6ec"],[30,8,60,"rgba(255,255,255,.5)"]);
    /* a board on a desk, a third of it still to be drawn */
    const X=(i,j)=>[86+(i-j)*13.6,16+(i+j)*7.4];
    g.fillStyle="rgba(34,16,84,.3)";g.beginPath();{const a=X(0,0),b=X(4,0),c=X(4,3),d=X(0,3);g.moveTo(a[0],a[1]+9);g.lineTo(b[0]+3,b[1]+9);g.lineTo(c[0]+2,c[1]+11);g.lineTo(d[0],d[1]+9);}g.fill();
    {const b=X(4,0),c=X(4,3),d=X(0,3);g.fillStyle="#9a693a";g.beginPath();g.moveTo(d[0],d[1]);g.lineTo(c[0],c[1]);g.lineTo(c[0],c[1]+5);g.lineTo(d[0],d[1]+5);g.fill();g.fillStyle="#b27d48";g.beginPath();g.moveTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.lineTo(c[0],c[1]+5);g.lineTo(b[0],b[1]+5);g.fill();}
    for(let j=0;j<3;j++)for(let i=0;i<4;i++){const p=[X(i,j),X(i+1,j),X(i+1,j+1),X(i,j+1)];const done=i<3||j>1;
      g.beginPath();p.forEach((q,n)=>n?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();
      g.fillStyle=done?((i+j)&1?"#8bd75a":"#76c247"):"#f0e8ff";g.fill();
      if(!done){g.strokeStyle="#a98cff";g.lineWidth=.9;g.setLineDash([2,1.6]);g.stroke();g.setLineDash([]);}}
    {const p=X(1,1);cube(g,p[0],p[1]+10,14,"#d3d8e6","#8d95aa","#6d748c");}
    {const p=X(0,2);bot(g,p[0],p[1]+9.4,.22,{yaw:.5});}
    if(typeof mgFlag==="function"){const p=X(2,1);mgFlag(g,p[0]+2,p[1]+1,22,0);}
    g.save();g.translate(140,26);g.rotate(.18);spr(g,"pencil",0,20,40,0);g.restore();
  },
  newtower(g){
    sky(g,["#1c4aa8","#2f6fd6","#5aa2f0"]);
    g.strokeStyle="rgba(255,255,255,.17)";g.lineWidth=.7;g.beginPath();for(let x=5;x<W0;x+=10){g.moveTo(x,0);g.lineTo(x,H0);}for(let y=4;y<H0;y+=10){g.moveTo(0,y);g.lineTo(W0,y);}g.stroke();
    const s=19;g.globalAlpha=.95;
    cube(g,70,62,s,...WOOD);cube(g,79.5,67.2,s,...WOOD);cube(g,70,51.4,s,...GOLDC);
    g.globalAlpha=1;
    g.strokeStyle="#fff";g.lineWidth=1.2;g.setLineDash([2.8,2.2]);
    const wire=(x,y)=>{const a=s*.5,b=s*.27,h=s*.56;g.beginPath();g.moveTo(x-a,y-b);g.lineTo(x,y);g.lineTo(x+a,y-b);g.lineTo(x+a,y-b-h);g.lineTo(x,y-2*b-h);g.lineTo(x-a,y-b-h);g.closePath();g.moveTo(x-a,y-b-h);g.lineTo(x,y-h);g.lineTo(x+a,y-b-h);g.moveTo(x,y);g.lineTo(x,y-h);g.stroke();};
    wire(70,40.8);wire(79.5,56.6);wire(89,62);
    g.setLineDash([]);
    g.save();g.translate(128,20);g.rotate(.12);spr(g,"pencil",0,26,40,0);g.restore();
    g.fillStyle="#ffd257";g.beginPath();g.moveTo(16,58);g.lineTo(44,58);g.lineTo(16,28);g.closePath();g.fill();g.fillStyle="#2f6fd6";g.beginPath();g.moveTo(21,53);g.lineTo(33,53);g.lineTo(21,40);g.closePath();g.fill();
  },
  mine(g){
    sky(g,["#3a2f8c","#6a55c8","#c58adf"],[86,20,70,"rgba(255,220,255,.35)"]);
    /* three of your levels, pinned up */
    const card=(x,y,r,f)=>{g.save();g.translate(x,y);g.rotate(r);box(g,-18,-15,37,34,4,"rgba(20,8,60,.35)");box(g,-19,-17,38,34,4,"#fff");g.save();g.beginPath();g.rect(-16.4,-14.4,32.8,24);g.clip();f();g.restore();box(g,-14,12.2,18,2.2,1.1,"#b9aee6");g.restore();};
    const turf=()=>{for(let j=0;j<3;j++)for(let i=0;i<5;i++){g.fillStyle=(i+j)&1?"#7fcb4c":"#71ba45";g.fillRect(-17+i*7,-15+j*8.4,7.2,8.6);}};
    card(40,33,-.14,()=>{turf();spr(g,"treeA",-6,4,12,.2);spr(g,"stone",7,7,11,.2);});
    card(130,33,.13,()=>{g.fillStyle="#bfe2ff";g.fillRect(-18,-16,36,28);cube(g,-4,8,11,...WOOD);cube(g,6,9,11,...GOLDC);cube(g,-4,1.8,11,...REDC);});
    card(85,30,0,()=>{turf();bot(g,-7,5,.17,{yaw:.4});if(typeof mgFlag==="function")mgFlag(g,9,-1,17,0);});
    for(const x of [40,85,130])dot(g,x,x===85?14.6:18,2.2,"#ff6d87");
  },
  functions(g){
    sky(g,["#0f3d6b","#1b6f96","#5fc3b8"],[140,8,70,"rgba(190,255,240,.3)"]);
    hill(g,64,2,1,"#1a5a78","#0c2f4c");
    /* a shelf of routines, and one of them taken out and open */
    box(g,16,55,138,4,2,"#7a4c26");box(g,16,55,138,1.4,.7,"#c98a48");
    const bk=(x,w,h,c,l)=>{box(g,x,55-h,w,h,1.8,c);box(g,x+1.2,55-h+4,w-2.4,2,1,"rgba(255,255,255,.55)");box(g,x,55-h,1.6,h,.8,"rgba(255,255,255,.28)");g.fillStyle="#fff";g.font="700 7px Fredoka,sans-serif";g.textAlign="center";if(l)g.fillText(l,x+w/2,55-h+15.6);};
    bk(24,13,34,"#ff6d87","A");bk(38,12,38,"#f0ac2e","B");bk(51,13,31,"#4a7ff0","C");
    box(g,78,15,66,38,5,"rgba(4,20,40,.35)");box(g,76,12,66,38,5,"#173a5c");
    chip(g,81,16,40,"#8a5cf0","loop");chip(g,88,27,34,"#4a7ff0","up");chip(g,88,38,40,"#4a7ff0","right");
    box(g,82.6,26,2.4,22,1.2,"#8a5cf0");
  },
  guide(g){
    sky(g,["#ff8fb0","#ffb98f","#fff0c0"],[86,26,64,"rgba(255,255,226,.95)"]);
    hill(g,63,2.4,2,"#e86f8f","#93345f");
    /* an open book with an idea over it */
    oval(g,86,62,40,5,"rgba(90,20,60,.3)");
    const page=(k)=>{g.beginPath();g.moveTo(86,34);g.quadraticCurveTo(86+k*18,25,86+k*40,32);g.lineTo(86+k*40,56);g.quadraticCurveTo(86+k*18,50,86,59);g.closePath();};
    g.save();g.translate(0,2.6);g.fillStyle="#4a6be0";page(1);g.fill();page(-1);g.fill();g.restore();
    g.fillStyle=lin(g,46,0,86,0,"#fff","#e3dcf6");page(-1);g.fill();g.fillStyle=lin(g,86,0,126,0,"#ddd4f2","#fff");page(1);g.fill();
    g.strokeStyle="#b9aee6";g.lineWidth=1.6;g.lineCap="round";for(let i=0;i<3;i++){g.beginPath();g.moveTo(52,37+i*5);g.quadraticCurveTo(66,33+i*5,79,38+i*5);g.stroke();}
    for(let j=0;j<2;j++)for(let i=0;i<3;i++){g.fillStyle=(i+j)&1?"#7fcb4c":"#67b03e";g.fillRect(95+i*8,36+j*8-i*.6,8,8);}
    g.fillStyle=rad(g,86,17,22,"rgba(255,246,170,.95)","rgba(255,246,170,0)");g.fillRect(60,0,52,42);
    dot(g,86,15,8.4,"#ffd84f");dot(g,83.4,12,3.2,"rgba(255,255,255,.75)");box(g,82.4,22,7.2,5,1.6,"#8d97b4");
  },
  /* ---- Me ---- */
  village(g){
    sky(g,["#ff8f7a","#ffbe85","#fff0c4"],[24,16,64,"rgba(255,255,220,.95)"]);
    cloud(g,122,12,.95,"rgba(255,255,255,.75)");
    hill(g,46,4,.2,"#c58a5a","#8a5a48");field(g,GROUND-5,"#8dcf55","#437f34");
    spr(g,"pine",10,54,20);spr(g,"pine",160,55,22);
    spr(g,"vsawmill",38,57,33);spr(g,"vhall",86,57,46);spr(g,"vforge",130,58,32);
    spr(g,"vcamp",62,64,20);spr(g,"treeP",110,63,16);
  },
  shop(g){
    sky(g,["#48b9d8","#9be6e0","#fff1c9"],[30,8,60,"rgba(255,255,226,.8)"]);
    hill(g,50,3,1,"#7fcf74","#4b9a50");field(g,GROUND-3);
    spr(g,"market",86,61,56);
    bot(g,36,GROUND+7,.4,{kind:"rocky",yaw:.5});bot(g,136,GROUND+7,.4,{kind:"sabli",yaw:-.5});
    spr(g,"coin",58,20,11,0);spr(g,"coin",118,16,9,0);spr(g,"coin",22,15,8,0);
  },
  style(g){
    sky(g,["#3a1560","#7a2a92","#d24e9a"],[86,56,60,"rgba(255,220,250,.55)"]);
    /* the stage: two lights and a curtain either side */
    g.fillStyle="rgba(255,240,200,.2)";g.beginPath();g.moveTo(40,0);g.lineTo(52,0);g.lineTo(110,62);g.lineTo(58,62);g.fill();g.beginPath();g.moveTo(130,0);g.lineTo(118,0);g.lineTo(62,62);g.lineTo(114,62);g.fill();
    for(const s of [1,-1]){const x=s>0?0:W0;for(let i=0;i<3;i++){g.fillStyle=i&1?"#c02a62":"#e23f78";g.beginPath();g.moveTo(x+s*i*8,0);g.lineTo(x+s*(i+1)*8,0);g.quadraticCurveTo(x+s*((i+1)*8-3),34,x+s*((i+1)*7-1),68);g.lineTo(x+s*i*7,68);g.closePath();g.fill();}}
    oval(g,86,63,54,8,"#5a1f78");oval(g,86,61,54,7.6,"#a24bc0");oval(g,86,60.4,46,5.6,"#c97ae0");
    bot(g,52,GROUND+4,.42,{color:"#5ab8ff",yaw:.4,wear:{hat:"🎩"}});bot(g,120,GROUND+4,.42,{color:"#54d66a",yaw:-.4,wear:{hat:"🥳"}});
    bot(g,86,GROUND+7,.52,{clip:"wave",at:.42,yaw:.15,wear:{hat:"👑"}});
  },
  settings(g){
    sky(g,["#2c3568","#4c5aa0","#8a9ae0"],[40,10,70,"rgba(220,230,255,.35)"]);
    gear(g,60,33,25,10,"#c3cbe6","#46538f");gear(g,97,48,17,8,"#ffc94f","#46538f");gear(g,96,17,11,7,"#7fdcc8","#46538f");
    /* two sliders and a note of music */
    for(const [y,k,c] of [[24,.7,"#5fdc84"],[37,.35,"#ff9ac0"]]){box(g,122,y,38,4.4,2.2,"rgba(20,24,60,.5)");box(g,122,y,38*k,4.4,2.2,c);dot(g,122+38*k,y+2.2,4.6,"#fff");}
    g.fillStyle="#fff";g.strokeStyle="#fff";g.lineWidth=1.8;g.beginPath();g.moveTo(22,36);g.lineTo(22,20);g.lineTo(32,17.4);g.lineTo(32,33);g.stroke();oval(g,19.4,36.4,3.4,2.6,"#fff",-.3);oval(g,29.4,33.4,3.4,2.6,"#fff",-.3);
  },
  account(g){
    sky(g,["#4f8df0","#9cc8ff","#eaf6ff"],[30,8,60,"rgba(255,255,255,.7)"]);
    cloud(g,24,20,.8,"rgba(255,255,255,.65)");cloud(g,150,16,.7,"rgba(255,255,255,.65)");
    cloud(g,85,66,3.4,"#cfe0fb");cloud(g,84,63.4,3.3,"#ffffff");
    bot(g,80,51,.5,{clip:"wave",at:.42,yaw:.3});
    /* up it goes */
    for(const [x,y] of [[34,28],[134,30]]){g.strokeStyle="#4a7ff0";g.lineWidth=3;g.lineCap="round";g.lineJoin="round";g.beginPath();g.moveTo(x,y+8);g.lineTo(x,y-4);g.moveTo(x-5,y+1);g.lineTo(x,y-4.6);g.lineTo(x+5,y+1);g.stroke();}
  }
};

/* paint scene `n` into canvas `cv`, filling it (w by h, in css px) */
function paint(cv,n,w,h){
  const f=SCENES[n];if(!cv||!f)return false;
  const d=Math.min(2.5,window.devicePixelRatio||1);
  cv.width=Math.round(w*d);cv.height=Math.round(h*d);
  const go=()=>{
    const g=cv.getContext("2d"), k=Math.max(w/W0,h/H0);
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);
    /* filled like a cover: the top always shows, what is over is cut evenly from the sides */
    g.setTransform(d*k,0,0,d*k,d*(w-W0*k)/2,0);
    g.save();f(g);g.restore();
  };
  go();
  if(window.CC_SPRITES&&CC_SPRITES.ready)CC_SPRITES.ready(go);   // and again, if a picture was still loading
  return true;
}

/* ---------------- the title screen ----------------
   Evening over the island: the sun going down behind the hills, the
   village with its windows lit, the family on the hilltop. `foot` is where
   the hero stands (its feet, from the top), so the hill is drawn under it
   wherever the layout put it. Below the hilltop the ground falls into the
   game's own purple, which is what the button and the small print are
   read on. */
function title(cv,w,h,foot){
  const d=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.round(w*d);cv.height=Math.round(h*d);
  const go=()=>{
    const g=cv.getContext("2d");
    g.setTransform(d,0,0,d,0,0);
    const y0=foot-4, u=Math.min(1.35,Math.max(.72,w/390)), cx=w/2;
    /* the sky */
    g.fillStyle=lin(g,0,0,0,y0+20,"#2a1a6a","#4b2c9c","#8a48b8","#e0709c","#ffb27a","#ffdf9c");g.fillRect(0,0,w,h);
    for(let i=0;i<70;i++){const x=(i*137.5)%w,y=((i*61.8)%100)/100*y0*.5,r=.5+(i%5)*.22;dot(g,x,y,r,"rgba(255,255,255,"+(.75*(1-y/(y0*.52))).toFixed(2)+")");}
    const sx=cx-w*.24, sy=y0-74*u;
    g.fillStyle=rad(g,sx,sy,w*.75,"rgba(255,240,180,.95)","rgba(255,190,130,.34)","rgba(255,150,130,0)");g.fillRect(0,0,w,y0+60);
    dot(g,sx,sy,27*u,"#fff6cf");
    /* bars of evening cloud */
    for(const [x,y,l,a] of [[.1,.5,120,.3],[.62,.44,150,.24],[.78,.6,110,.34],[.3,.67,90,.3]]){
      const yy=y0*y;g.fillStyle="rgba(255,205,196,"+a+")";g.beginPath();g.ellipse(w*x,yy,l*u,5*u,0,0,TAU);g.ellipse(w*x+l*.3*u,yy-5*u,l*.5*u,5*u,0,0,TAU);g.fill();}
    /* the far range, then two rolls of hills, each nearer and warmer */
    g.fillStyle=lin(g,0,y0-120*u,0,y0,"#8a55b4","#c06a9c");g.beginPath();g.moveTo(0,y0+30);
    for(let i=0;i<=9;i++)g.lineTo(w*i/9,y0-(40+((i*53)%47))*u-(i%2?26*u:0));
    g.lineTo(w,y0+30);g.fill();
    hill(g,y0-36*u,13*u,.6,"#a2609c","#6a3f8c",w,h);
    hill(g,y0-14*u,10*u,2.6,"#5f8f5c","#3b5a6a",w,h);
    /* the village on the near roll, small with distance, its windows lit */
    const V=(n,x,y,s)=>{spr(g,n,x,y,s*u,.2);g.save();g.globalCompositeOperation="lighter";g.fillStyle=rad(g,x,y-s*.24*u,s*.5*u,"rgba(255,190,90,.55)","rgba(255,170,80,0)");g.fillRect(x-s*u,y-s*1.2*u,s*2*u,s*1.6*u);g.restore();};
    spr(g,"pine",w*.05,y0-10*u,40*u,.2);spr(g,"pine",w*.93,y0-14*u,44*u,.2);
    V("vhall",cx+92*u,y0-8*u,54);V("vsawmill",cx-104*u,y0-8*u,42);V("home",cx+142*u,y0-2*u,36);V("vcamp",cx-150*u,y0-2*u,30);
    /* the evening on all that: a warm haze along the ground */
    g.fillStyle=lin(g,0,y0-70*u,0,y0+16,"rgba(255,170,130,0)","rgba(255,160,130,.34)");g.fillRect(0,y0-70*u,w,90*u);
    /* the hilltop they stand on */
    const top=x=>y0+4+Math.pow((x-cx)/(w*.62),2)*46*u;
    g.beginPath();g.moveTo(-2,h+2);for(let x=-2;x<=w+4;x+=w/50)g.lineTo(x,top(x));g.lineTo(w+4,h+2);g.closePath();
    g.fillStyle=lin(g,0,y0,0,Math.min(h,y0+250*u),"#9be05a","#5aa845","#2f6a55","#2c2468","#241b56");g.fill();
    g.save();g.clip();
    g.fillStyle=rad(g,cx-w*.2,y0,w*.7,"rgba(255,240,150,.5)","rgba(255,240,150,0)");g.fillRect(0,y0-10,w,w*.7+12);
    g.restore();
    /* blades along its edge, and flowers in the light */
    g.lineCap="round";
    for(let i=0;i<w/5;i++){const x=i*5+((i*37)%5), y=top(x)+2+((i*29)%26)*u, k=(.7+((i*13)%7)/10)*u;
      g.strokeStyle=i%3?"rgba(52,120,48,.55)":"rgba(226,255,150,.8)";g.lineWidth=1.5*u;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+k,y-4*k,x+((i%5)-2)*k,y-8*k);g.stroke();}
    for(let i=0;i<13;i++){const x=(i*83.7+20)%w, y=top(x)+14*u+((i*47)%46)*u, c=["#fff","#ffe066","#ff9ec4","#c9b4ff"][i%4], r=(1.6+(i%3)*.4)*u;
      g.fillStyle=c;for(let k=0;k<5;k++)dot(g,x+Math.cos(k*1.2566)*r*1.1,y+Math.sin(k*1.2566)*r*1.1,r*.8,c);dot(g,x,y,r*.7,"#ffc93c");}
    spr(g,"treeA",w*.02,top(0)+16*u,104*u,.24);spr(g,"treeP",w*.985,top(w)+14*u,98*u,.24);
    /* the rest of the family, a step behind the hero */
    bot(g,cx-98*u,top(cx-98*u)+3*u,.72*u,{kind:"timber",yaw:.5});
    bot(g,cx+100*u,top(cx+100*u)+3*u,.72*u,{kind:"tipi",yaw:-.5});
    bot(g,cx-150*u,top(cx-150*u)+22*u,.66*u,{kind:"rocky",yaw:.6});
    bot(g,cx+154*u,top(cx+154*u)+22*u,.66*u,{kind:"sabli",yaw:-.6});
    bot(g,cx+104*u,y0-132*u,.6*u,{kind:"zoom",yaw:-.35,air:true});
    /* and the corners a little darker, so the eye goes to the middle */
    g.fillStyle=rad(g,cx,h*.45,Math.max(w,h)*.72,"rgba(20,8,60,0)","rgba(20,8,60,0)","rgba(20,8,60,.42)");g.fillRect(0,0,w,h);
  };
  go();
  if(window.CC_SPRITES&&CC_SPRITES.ready)CC_SPRITES.ready(go);
}
/* ---------------- a region of the Island Path ----------------
   Each chapter has land of its own: a meadow with old walls, a canyon, a
   pine wood, a works yard, a town, a blossom grove, a builders' yard, a
   crystal height. The
   canvas lies under the road (island.js) and reaches BLEED past the map on
   every side, for the beach and the surf. `pts` is the road, in px, and
   nothing is put where it would touch the road or a stop. */
const BLEED=12;
const LAND={
  maze   :{g:["#86d455","#79c84b"],edge:"#4f9a34",put:[["treeA",42],["wall",30],["treeA",36],["treeB",40],["flower",20],["stone",24]]},
  gap    :{g:["#e2b272","#d9a563"],edge:"#a8713c",put:[["pit",36],["stone",30],["peak",50],["palm",42],["stone",22],["pit",28]]},
  keys   :{g:["#5fb06a","#54a45f"],edge:"#2f7447",put:[["pine",42],["pine",34],["chest",28],["pine",46],["stone",22],["pine",36]]},
  machine:{g:["#8fb7b4","#84acaa"],edge:"#547c80",put:[["vcharger",36],["iron",30],["vfactory",48],["iron",24],["pine",34],["numblocks",28]]},
  errands:{g:["#a5d95c","#9acf51"],edge:"#5f9c34",put:[["home",42],["treeB",38],["flower",20],["market",40],["treeA",38],["log",24]]},
  bugs   :{g:["#a9d27a","#9dc86e"],edge:"#659a48",put:[["treeP",42],["flower",22],["treeP",36],["bunny",22],["treeP",46],["flower",18]]},
  toolbox:{g:["#ecc196","#e3b588"],edge:"#ab7348",put:[["vsawmill",42],["log",24],["brick",24],["vsite",38],["treeA",36],["brick",28]]},
  algo   :{g:["#b9b4ec","#aca6e2"],edge:"#7a72bd",put:[["crystal",34],["peak",56],["pine",38],["crystal",26],["peak",44],["crystal",30]]},
  numbers:{g:["#e9d583","#dfca74"],edge:"#a8923f",put:[["numblocks",32],["treeB",38],["flower",20],["numblocks",28],["stone",22],["treeA",38]]},
  lists  :{g:["#8fd0e0","#84c6d7"],edge:"#3f8aa0",put:[["chest",30],["palm",42],["log",24],["chest",26],["stone",22],["palm",38]]},
  /* the islands the boat finds (isles.js): the ground, and what grows there.
     A name with a : is a tile of the boards, drawn by puzzle-tiles.js */
  "isle-gem"   :{g:["#8fd0c4","#84c5ba"],edge:"#3f8a84",put:[["crystal",36],["stone",26],["crystal",26],["pine",36],["crystal",40],["stone",20]]},
  "isle-keys"  :{g:["#7cc46a","#71b960"],edge:"#3f8242",put:[["door:1",30],["pine",38],["key:1",26],["treeA",38],["door:2",30],["key:2",26],["stone",22]]},
  "isle-wind"  :{g:["#b5e08a","#aad67e"],edge:"#6fa64a",put:[["arrow:1",30],["palm",42],["arrow:0",30],["treeP",38],["arrow:3",30],["flower",20],["palm",36]]},
  "isle-forest":{g:["#5fb458","#55a94f"],edge:"#2f7440",put:[["pine",46],["treeA",40],["log",24],["pine",38],["treeB",42],["pine",50],["squirrel",20]]},
  "isle-portal":{g:["#a99be6","#9d8fdc"],edge:"#6657b0",put:[["portal:3",32],["crystal",26],["peak",44],["portal:4",32],["treeP",36],["stone",22]]},
  "isle-bridge":{g:["#a4d86c","#99cd61"],edge:"#5c9a3a",put:[["pit",32],["treeB",38],["log",24],["pit",32],["duck",22],["pit",28],["treeA",36]]},
  "isle-fog"   :{g:["#a3bfb4","#98b4a9"],edge:"#5f8078",mist:1,put:[["pine",44],["stone",24],["pine",36],["stone",20],["pine",50]]},
  "isle-build" :{g:["#e8c684","#ddba76"],edge:"#a87b3e",put:[["brick",24],["vsite",40],["brick",30],["log",24],["brick",20],["palm",38]]},
  "isle-stone" :{g:["#c3bfae","#b8b4a2"],edge:"#837d68",put:[["peak",54],["stone",28],["iron",26],["peak",42],["stone",22],["pine",34]]}
};
/* a tile of the boards (a door, a key, a portal, an arrow), alone, its foot at (x,y) */
function tileOn(g,name,x,y,s){
  if(!window.CC_TILES)return;
  const [t,a]=name.split(":");
  g.save();g.translate(x-s/2,y-s);
  CC_TILES.draw(g,{tiles:new Map([["0_0",{t,a:+a}]]),bricks:new Set(),keys:new Set(),x:-9,y:-9},s);
  g.restore();
}
/* what a land's list names, whichever painter draws it */
function prop(g,n,x,y,s,shade){
  const [t,a]=n.split(":");
  if(ODD[t])ODD[t](g,x,y,s,a);
  else if(a)tileOn(g,n,x,y,s);
  else if(n==="brick")cube(g,x,y,s,...WOOD);
  else spr(g,n,x,y,s,shade);
}
function region(cv,id,w,h,pts){
  const L=LAND[id]||LAND.maze, d=Math.min(2,window.devicePixelRatio||1), CW=w+BLEED*2, CH=h+BLEED*2;
  cv.width=Math.round(CW*d);cv.height=Math.round(CH*d);
  const seedN=id.length*13+id.charCodeAt(0), rnd=i=>{const v=Math.sin((i+1)*127.1+seedN*311.7)*43758.5453;return v-Math.floor(v);};
  /* the coast: a rounded box whose line wanders, `k` px further out */
  const coast=(g,k)=>{
    const x0=BLEED-k,y0=BLEED-k,x1=BLEED+w+k,y1=BLEED+h+k,r=34+k,n=[];
    const side=(ax,ay,bx,by,nx,ny,s)=>{const len=Math.hypot(bx-ax,by-ay),m=Math.max(3,Math.round(len/38));for(let i=0;i<=m;i++){const u=i/m,q=(i===0||i===m)?0:(Math.sin(i*2.1+s+seedN)*3.2);n.push([ax+(bx-ax)*u+nx*q,ay+(by-ay)*u+ny*q]);}};
    side(x0+r,y0,x1-r,y0,0,1,0);side(x1,y0+r,x1,y1-r,1,0,1);side(x1-r,y1,x0+r,y1,0,1,2);side(x0,y1-r,x0,y0+r,1,0,3);
    g.beginPath();
    for(let i=0;i<=n.length;i++){const a=n[i%n.length],b=n[(i+1)%n.length],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;i?g.quadraticCurveTo(a[0],a[1],mx,my):g.moveTo(mx,my);}
    g.closePath();
  };
  const near=(x,y)=>{let m=1e9;for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[Math.min(i+1,pts.length-1)];for(let u=0;u<=1;u+=.2){const e=u*u*(3-2*u);m=Math.min(m,Math.hypot((p[0]+(q[0]-p[0])*e-x)*.9,p[1]+(q[1]-p[1])*u-y));}}return m;};
  const go=()=>{
    const g=cv.getContext("2d");g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,CW,CH);
    g.lineJoin="round";
    g.fillStyle="rgba(255,255,255,.3)";coast(g,10);g.fill();
    g.save();g.translate(0,3);g.fillStyle="#cda866";coast(g,6);g.fill();g.restore();
    g.fillStyle="#f3dfa8";coast(g,6);g.fill();
    g.save();g.translate(0,4);g.fillStyle=L.edge;coast(g,-3);g.fill();g.restore();
    coast(g,-3);g.fillStyle=L.g[0];g.fill();
    g.save();g.clip();
    /* the same checker the world stands on */
    const T=34;g.fillStyle=L.g[1];
    for(let y=0;y*T<CH;y++)for(let x=0;x*T<CW;x++)if((x+y)&1)g.fillRect(x*T,y*T,T,T);
    g.fillStyle=rad(g,w*.2,0,w*1.1,"rgba(255,250,200,.35)","rgba(255,250,200,0)");g.fillRect(0,0,CW,CH);
    g.lineCap="round";
    for(let i=0;i<Math.round(CH/9);i++){const x=rnd(i)*CW,y=rnd(i+400)*CH;g.strokeStyle=i%2?"rgba(20,60,20,.16)":"rgba(255,255,220,.4)";g.lineWidth=1.4;g.beginPath();g.moveTo(x,y);g.lineTo(x-1.6,y-4.4);g.moveTo(x+1.6,y);g.lineTo(x+2.8,y-3.8);g.stroke();}
    g.restore();
    /* what stands on it, from the back forward */
    const S=[];
    for(let i=0,tries=0;S.length<Math.round(h/42)&&tries<240;tries++){
      const [n,sz]=L.put[S.length%L.put.length], x=BLEED+16+rnd(tries+9)*(w-32), y=BLEED+34+rnd(tries+777)*(h-46);
      if(near(x-BLEED,y-BLEED-sz*.35)<sz*.5+30)continue;
      if(S.some(q=>Math.hypot(q[1]-x,(q[2]-y)*1.2)<(q[3]+sz)*.52))continue;
      S.push([n,x,y,sz]);
    }
    S.sort((a,b)=>a[2]-b[2]);
    for(const [n,x,y,sz] of S){
      if(n==="wall"){for(let i=-1;i<2;i++){box(g,x+i*sz*.4-sz*.2,y-sz*.5,sz*.42,sz*.5,2,"#7b8298");box(g,x+i*sz*.4-sz*.2,y-sz*.62,sz*.42,sz*.32,2.5,i?"#c9cedb":"#d6dae5");}}
      else prop(g,n,x,y,sz,n==="pit"?0:.2);
    }
    if(L.mist){
      for(let i=0;i<Math.round(CH/60);i++){const x=rnd(i+50)*CW,y=rnd(i+70)*CH;oval(g,x,y,54,9,"rgba(240,248,250,.34)");oval(g,x+30,y+7,38,7,"rgba(240,248,250,.28)");}
    }
  };
  go();
  if(window.CC_SPRITES&&CC_SPRITES.ready)CC_SPRITES.ready(go);
}
/* ---------------- an island seen from the boat ----------------
   For the strip over the path, the harbour's card and the card that says one
   was found (isles.js): the sea, a shore, and what the island is about. A
   unit is a hundredth of the picture's width; (0,0) is the middle of the
   land; the canvas is as big as the stylesheet made it. */
const DAY=["#4fb4f2","#a9e2ff","#e9f8ff"];
const ISLES={
  home  :{sky:DAY,g:["#86d455","#4f9a34"],hill:[12,24,16],put:[["treeA",16,-14,17],["treeB",26,-10,15],["treeA",-27,-3,22],["home",-4,-1,27],["flower",-17,7,9],["treeA",31,4,16],["bunny",14,7,11]]},
  gem   :{sky:["#3f7fd0","#8fd0f0","#fff0d0"],g:["#8fd0c4","#3f8a84"],hill:[3,26,17],put:[["crystal",4,-13,31],["crystal",-23,0,25],["stone",-6,7,15],["crystal",24,4,24]]},
  keys  :{sky:DAY,g:["#7cc46a","#3f8242"],hill:[-8,24,13],put:[["pine",-20,-10,16],["pine",-9,-12,18],["wall:1",-14,2,18],["door:1",4,2,18],["wall:1",22,2,18],["pine",-32,4,20],["gkey",1,10,17]]},
  wind  :{sky:["#58b7f4","#c4ecff","#f4fcff"],g:["#b5e08a","#6fa64a"],hill:[-6,30,12],gust:1,put:[["palm",-20,-6,27],["chev",-4,6,15],["chev",9,6,15],["chev",22,6,15],["palm",31,-1,22]]},
  forest:{sky:DAY,g:["#5fb458","#2f7440"],hill:[4,28,16],put:[["pine",-6,-12,19],["pine",8,-15,24],["pine",20,-10,19],["pine",-29,-2,22],["pine",-15,0,27],["pine",27,2,23],["treeA",8,5,19],["log",-5,9,13]]},
  portal:{sky:["#4a3aa0","#9a7fe0","#ffd2ea"],g:["#a99be6","#6657b0"],hill:[0,22,14],put:[["peak",0,-8,22],["hole:#ff7d9c",-20,4,24],["hole:#54d6b0",20,4,24]]},
  bridge:{sky:DAY,g:["#a4d86c","#5c9a3a"],hill:[-20,16,11],cut:1,put:[["treeB",-28,-4,22],["treeA",28,-3,23],["flower",-15,7,9],["span",0,3,26]]},
  fog   :{sky:["#8fa6ba","#c3d2da","#e8eef0"],g:["#a3bfb4","#5f8078"],hill:[4,26,15],mist:1,put:[["pine",6,-13,26],["pine",-23,0,25],["pine",26,2,22],["stone",-6,7,13]]},
  build :{sky:["#58b7f4","#c9ecff","#ffeec2"],g:["#e8c684","#a87b3e"],put:[["brick",-16,1,16],["brick",0,1,16],["brick",16,1,16],["brick",-8,-7.8,16],["brick",8,-7.8,16],["brick",0,-16.6,16],["palm",-31,1,21],["log",27,8,14]]},
  stone :{sky:["#6fa8d8","#bfe0f0","#fff3dc"],g:["#c3bfae","#837d68"],put:[["peak",-13,-2,37],["peak",16,1,29],["stone",-29,6,16],["stone",3,8,14],["stone",30,6,13]]}
};
/* the few things an island shows that no sprite is */
const ODD={
  gkey(g,x,y,s){                                       // a golden key, lying in the grass
    oval(g,x+1,y,s*.5,s*.1,"rgba(16,20,50,.22)");
    g.save();g.translate(x,y-s*.24);g.rotate(-.18);g.strokeStyle="#b87414";g.lineCap="round";
    for(const [c,w,o] of [["#b87414",s*.17,.7],["#ffcb4d",s*.13,0]]){
      g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(-s*.28,o,s*.17,0,TAU);g.moveTo(-s*.1,o);g.lineTo(s*.46,o);
      g.moveTo(s*.28,o);g.lineTo(s*.28,o+s*.17);g.moveTo(s*.43,o);g.lineTo(s*.43,o+s*.13);g.stroke();}
    g.restore();
  },
  chev(g,x,y,s){                                       // a one-way tile, seen from the side
    g.save();g.translate(x,y-s*.12);g.scale(1,.52);
    box(g,-s*.42,-s*.42,s*.84,s*.84,s*.16,"rgba(255,255,255,.34)");
    g.strokeStyle="#f09a1c";g.lineWidth=s*.13;g.lineCap="round";g.lineJoin="round";
    for(const q of [-.18,.1]){g.beginPath();g.moveTo(s*q,-s*.22);g.lineTo(s*(q+.2),0);g.lineTo(s*q,s*.22);g.stroke();}
    g.restore();
  },
  hole(g,x,y,s,c){                                     // a portal in the ground, and its light
    g.save();g.globalAlpha=.42;g.fillStyle=lin(g,0,y-s*.95,0,y,"rgba(255,255,255,0)",c);
    g.beginPath();g.moveTo(x-s*.5,y-s*.95);g.lineTo(x+s*.5,y-s*.95);g.lineTo(x+s*.42,y);g.lineTo(x-s*.42,y);g.closePath();g.fill();g.restore();
    oval(g,x,y,s*.48,s*.22,c);oval(g,x,y,s*.39,s*.17,"#2a1d5c");
    g.save();g.translate(x,y);g.scale(1,.46);g.strokeStyle=c;g.lineWidth=s*.075;g.lineCap="round";g.beginPath();
    for(let i=0;i<=30;i++){const t=i/30,a=t*8-.7,r=s*(.31-.27*t);i?g.lineTo(Math.cos(a)*r,Math.sin(a)*r):g.moveTo(Math.cos(a)*r,Math.sin(a)*r);}
    g.stroke();g.restore();
    for(const [a,b] of [[-.26,.42],[.2,.6],[.02,.3]])dot(g,x+a*s,y-b*s,s*.035,"rgba(255,255,255,.9)");
  },
  span(g,x,y,s){                                       // a small arched bridge over the cut
    g.lineCap="round";
    g.strokeStyle="#6b4120";g.lineWidth=s*.17;g.beginPath();g.moveTo(x-s*.52,y+1);g.quadraticCurveTo(x,y-s*.3,x+s*.52,y+1);g.stroke();
    g.strokeStyle="#c98a4a";g.lineWidth=s*.12;g.beginPath();g.moveTo(x-s*.52,y);g.quadraticCurveTo(x,y-s*.33,x+s*.52,y);g.stroke();
    g.strokeStyle="#80491c";g.lineWidth=.6;for(let i=1;i<8;i++){const u=i/8,px=x-s*.52+s*1.04*u,py=y-(1-(2*u-1)*(2*u-1))*s*.165;g.beginPath();g.moveTo(px,py-s*.05);g.lineTo(px,py+s*.05);g.stroke();}
    g.strokeStyle="#a56b36";g.lineWidth=s*.05;g.beginPath();g.moveTo(x-s*.5,y-s*.22);g.quadraticCurveTo(x,y-s*.54,x+s*.5,y-s*.22);
    for(const u of [0,.25,.5,.75,1]){const px=x-s*.5+s*u,q=(1-(2*u-1)*(2*u-1));g.moveTo(px,y-q*s*.16);g.lineTo(px,y-s*.22-q*s*.16);}g.stroke();
  }
};
function isle(cv,id,w){
  const L=ISLES[id]||ISLES.home, h=cv.clientHeight||w, d=Math.min(3,window.devicePixelRatio||1), H=100*h/w;
  cv.width=Math.round(w*d);cv.height=Math.round(h*d);
  const k=Math.min(1,H/82), hz=H*.5, cy=H*.72, rx=43, ry=15*k;
  const go=()=>{
    const g=cv.getContext("2d");g.setTransform(d*w/100,0,0,d*w/100,0,0);g.clearRect(0,0,100,H);
    g.fillStyle=lin(g,0,0,0,hz,...L.sky);g.fillRect(0,0,100,hz+1);
    g.fillStyle=rad(g,18,4,60,"rgba(255,250,214,.8)","rgba(255,250,214,0)");g.fillRect(0,0,100,hz+1);
    cloud(g,80,H*.13,.8*k,"rgba(255,255,255,.75)");
    g.fillStyle=lin(g,0,hz,0,H,"#5cd3e6","#2f93d6","#1f5fae");g.fillRect(0,hz,100,H-hz);
    g.strokeStyle="rgba(255,255,255,.4)";g.lineWidth=.9;g.lineCap="round";
    for(let i=0;i<7;i++){const x=(i*37+6)%92,y=hz+3+(i*17%23)/23*(H-hz-5);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+3,y-1.3,x+6,y);g.stroke();}
    oval(g,50,cy+2,rx+5,ry+4.4,"rgba(255,255,255,.34)");
    oval(g,50,cy+3.2,rx+2,ry+2.4,"#cda866");oval(g,50,cy+1.4,rx+2,ry+2.4,"#f3dfa8");
    /* a hill behind: the land in front covers its foot, so it has no edge on the grass */
    if(L.hill){const [x,a,b]=L.hill;oval(g,50+x,cy-ry*.5,a,b*k,lin(g,30+x,cy-ry-b*k,60+x,cy,L.g[0],L.g[1]));}
    oval(g,50,cy+1.6,rx-3,ry-.6,L.g[1]);oval(g,50,cy-.8,rx-3,ry-.6,L.g[0]);
    g.save();g.beginPath();g.ellipse(50,cy-.8,rx-3,ry-.6,0,0,TAU);g.clip();
    g.fillStyle=rad(g,30,cy-ry,46,"rgba(255,250,200,.42)","rgba(255,250,200,0)");g.fillRect(0,0,100,H);
    if(L.cut){g.fillStyle="#5c8a3a";g.fillRect(41,0,18,H);g.fillStyle=lin(g,42,0,58,0,"#3fa6de","#5cd3e6");g.fillRect(42.6,0,14.8,H);}
    g.restore();
    for(const [n,x,y,s] of [...L.put].sort((a,b)=>a[2]-b[2]))prop(g,n,50+x,cy+y*k,s*k,.2);
    if(L.gust){g.strokeStyle="rgba(255,255,255,.85)";g.lineWidth=1.5;for(const [x,y,q] of [[24,.22,1],[46,.34,.8],[14,.42,.7]]){g.beginPath();g.moveTo(x,H*y);g.lineTo(x+20*q,H*y);g.arc(x+20*q,H*y-3.4*q,3.4*q,1.57,-2.4,true);g.stroke();}}
    if(w>150)spr(g,"boat",11,H*.99,19,0);
    if(L.mist){for(const [x,y,a,b] of [[24,-4,30,4],[70,1,34,4.6],[42,7,40,4]]){oval(g,x,cy+y*k,a,b*k,"rgba(244,250,252,.5)");}}
  };
  go();
  if(window.CC_SPRITES&&CC_SPRITES.ready)CC_SPRITES.ready(go);
}
/* a robot of the family on a patch of its own country, for the shop */
const HOME={robo:["#7cc7f5","#dff4ff","#7ccf4d"],timber:["#8fd6a0","#e8fbd8","#4f9f4b"],rocky:["#f7b27a","#ffe6c4","#9b9bb0"],
  tipi:["#5fc4ee","#c9f3ff","#3b9fdc"],sabli:["#b79bf0","#efe4ff","#b98c56"],zoom:["#6f9bf5","#dbe8ff","#ffffff"]};
function portrait(cv,kind,color,w,h){
  const d=Math.min(3,window.devicePixelRatio||1), H=HOME[kind]||HOME.robo;
  cv.width=Math.round(w*d);cv.height=Math.round(h*d);
  const go=()=>{
    const g=cv.getContext("2d");g.setTransform(d,0,0,d,0,0);
    g.fillStyle=lin(g,0,0,0,h,H[0],H[1]);g.fillRect(0,0,w,h);
    g.fillStyle=rad(g,w*.15,0,w*.8,"rgba(255,255,230,.7)","rgba(255,255,230,0)");g.fillRect(0,0,w,h);
    if(kind==="zoom"){cloud(g,w*.3,h*.86,1.5);cloud(g,w*.8,h*.94,1.3);}
    else{oval(g,w*.5,h*1.12,w*.86,h*.36,H[2]);oval(g,w*.4,h*1.1,w*.5,h*.28,"rgba(255,255,255,.2)");}
    if(kind==="timber")spr(g,"pine",w*.86,h*.86,w*.3,.2);
    if(kind==="rocky")spr(g,"stone",w*.87,h*.92,w*.28,.2);
    if(kind==="robo")spr(g,"treeA",w*.88,h*.86,w*.3,.2);
    bot(g,w*.48,h*(kind==="zoom"?.86:.9),w/118,{kind,color,yaw:.35});
  };
  go();
  if(window.CC_SPRITES&&CC_SPRITES.ready)CC_SPRITES.ready(go);
}
window.CC_SCENE={paint,title,region,isle,portrait,BLEED,has:n=>!!SCENES[n],list:()=>Object.keys(SCENES)};
})();
