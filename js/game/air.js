"use strict";
/* ---------------- light and air ----------------
   What makes the map a place and not a board: the light of the hour, the
   lamps that come on in it, clouds with their shadows on the ground, wind
   on the water, smoke from a chimney, a butterfly over a flower, gulls
   going by. A picture, never a rule — nothing here is an object, nothing
   can be tapped, and no program can see any of it.

   Three things keep it from costing a phone anything it would notice:

   - whatever is soft (a cloud, a glow, the light over the screen) is drawn
     ONCE into a small canvas and then only copied. A blur or a gradient
     made fresh every frame is what a phone cannot do;
   - whatever moves is worked out from the clock and a tile's hash. There
     is no list to keep, so nothing can pile up;
   - and with "reduce motion" on, all that flies or drifts by itself is
     left out. The light stays: it moves too slowly to be motion. */
(function(){
const T=TILE;
const calm=()=>window.CC_LAND&&CC_LAND.calm?CC_LAND.calm():false;
function pic(w,h,k,fn){
  const c=document.createElement("canvas");
  c.lw=w;c.lh=h;c.width=Math.ceil(w*k);c.height=Math.ceil(h*k);
  const g=c.getContext("2d");g.scale(k,k);fn(g);return c;
}
const keep=(fn,c)=>()=>c||(c=fn());

/* ---------------- the hour ----------------
   A day is three minutes: a long clear day, a golden few seconds, an
   evening in which the lamps are lit, and a morning. `night` and `gold`
   are 0..1. The evening is dim, never dark: a child is still working. */
const DAY=180000;
const step=(a,b,v)=>{v=(v-a)/(b-a);return v<=0?0:v>=1?1:v*v*(3-2*v);};
function hour(ms){
  const p=(ms%DAY)/DAY;
  const night=step(.6,.72,p)*(1-step(.9,.985,p));
  const gold=step(.5,.61,p)*(1-step(.64,.74,p))+step(.88,.93,p)*(1-step(.95,1,p))*.7;
  return {night,gold};
}

/* ---------------- the water ----------------
   A fold of light that comes and goes on one tile in four — by the tile's
   own hash, never every other tile: that drew a lattice across the sea —
   and once in a while a glint. */
const wave=keep(()=>pic(36,10,3,g=>{
  const s=g.createLinearGradient(2,0,34,0);
  s.addColorStop(0,"rgba(235,250,255,0)");s.addColorStop(.3,"rgba(235,250,255,.95)");
  s.addColorStop(.7,"rgba(235,250,255,.95)");s.addColorStop(1,"rgba(235,250,255,0)");
  g.strokeStyle=s;g.lineWidth=2.6;g.lineCap="round";
  g.beginPath();g.moveTo(3,5.6);g.quadraticCurveTo(10,1.4,18,5);g.quadraticCurveTo(26,8.6,33,4.6);g.stroke();
}));
const glint=keep(()=>pic(14,14,3,g=>{
  g.fillStyle="#fff";g.beginPath();
  for(let i=0;i<8;i++){const k=i*.7854,q=i&1?1.1:6.4;i?g.lineTo(7+Math.cos(k)*q,7+Math.sin(k)*q):g.moveTo(7+q,7);}
  g.closePath();g.fill();
}));
function water(ctx,x0,y0,x1,y1,t){
  const w=wave(), s=glint(), still=calm();
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    if(x>=0&&y>=0&&x<W&&y<H&&terrain[key(x,y)]!==T_WATER)continue;
    const h=tileHash(x*3+11,y*5+7);
    if(h<.26){
      const p=still?.4:.5+.5*Math.sin(t/900+h*24.2);
      ctx.globalAlpha=.06+.4*p*p;
      const drift=still?0:Math.sin(t/1700+h*34)*5;
      ctx.drawImage(w,x*T+6+drift,y*T+8+h*110,w.lw,w.lh);
    }else if(h>.88&&!still){
      const p=(t/2600+h*17)%1;
      if(p<.16){const a=Math.sin(p/.16*Math.PI);ctx.globalAlpha=.9*a;
        ctx.drawImage(s,x*T+10+h*20,y*T+12+(h*97%1)*22,s.lw*(.5+.5*a),s.lh*(.5+.5*a));}
    }
  }
  ctx.globalAlpha=1;
}

/* ---------------- clouds ----------------
   They are ABOVE the map: looking down from high up you see them, white
   and lit from the north-west; come down to the robots and you are under
   them, and only their shade crosses the grass. So a cloud never stands
   between a child and what they are counting. */
const PUFFS=[
  [[0,8,34],[-38,14,24],[36,14,26],[-14,-10,26],[20,-8,24],[64,20,16],[-66,22,14]],
  [[0,6,28],[30,10,22],[-30,12,20],[6,-10,20],[52,18,13]],
  [[0,10,30],[-42,12,26],[42,14,22],[-20,-8,28],[14,-12,22],[-74,20,16],[70,22,14],[-52,-2,18]]
];
const cloudPic=PUFFS.map(P=>keep(()=>pic(220,110,1.5,g=>{
  g.translate(110,58);
  const body=()=>{g.beginPath();for(const [x,y,r] of P){g.moveTo(x+r,y);g.arc(x,y,r,0,7);}};
  g.save();body();g.clip();
  g.fillStyle="#cfdcf2";g.fillRect(-110,-58,220,110);
  g.fillStyle="#eef4fd";g.beginPath();for(const [x,y,r] of P){g.moveTo(x-r*.1+r*.95,y-r*.2);g.arc(x-r*.1,y-r*.2,r*.95,0,7);}g.fill();
  g.fillStyle="#fff";g.beginPath();for(const [x,y,r] of P){g.moveTo(x-r*.2+r*.76,y-r*.32);g.arc(x-r*.2,y-r*.32,r*.76,0,7);}g.fill();
  g.restore();
})));
/* the shade: the same shape at an eighth of its size, so it is soft when drawn large */
const cloudShade=PUFFS.map(P=>keep(()=>pic(260,140,.12,g=>{
  g.translate(130,64);g.fillStyle="#16264a";
  g.beginPath();for(const [x,y,r] of P){g.moveTo(x*1.1+r,y);g.arc(x*1.1,y,r,0,7);}g.fill();
})));
function cloudMove(clouds,dt){
  if(calm())return;
  for(const c of clouds){c.x+=c.v*dt;if(c.x>W*T+400)c.x=-400;}
}
const offView=(x,y,rx,ry,v)=>x+rx<v[0]||x-rx>v[2]||y+ry<v[1]||y-ry>v[3];
function cloudShades(ctx,clouds,v,night){
  clouds.forEach((c,i)=>{
    const s=cloudShade[i%3](), k=1.5*c.s;
    if(offView(c.x+70,c.y+150,s.lw*k/2,s.lh*k/2,v))return;
    ctx.globalAlpha=.17*(1-night*.7);
    ctx.drawImage(s,c.x+70-s.lw*k/2,c.y+150-s.lh*k/2,s.lw*k,s.lh*k);
  });
  ctx.globalAlpha=1;
}
function cloudTops(ctx,clouds,v,scale,night){
  const a=.9*(1-step(.5,.85,scale));
  if(a<=.02)return;
  clouds.forEach((c,i)=>{
    const s=cloudPic[i%3](), k=1.5*c.s;
    if(offView(c.x,c.y,s.lw*k/2,s.lh*k/2,v))return;
    ctx.globalAlpha=a*(1-night*.45);
    ctx.drawImage(s,c.x-s.lw*k/2,c.y-s.lh*k/2,s.lw*k,s.lh*k);
  });
  ctx.globalAlpha=1;
}

/* ---------------- the living things ----------------
   Handed in by render.js as it draws the map: what in view has a
   butterfly, smoke or a lamp. Emptied every frame. */
const seen={flowers:[],smoke:[],lamps:[]};
const WING=["#ff8ad0","#ffd24a","#8fd3ff","#ffffff","#c79bff"];
function butterflies(ctx,t,night){
  if(calm()||night>.6)return;
  ctx.globalAlpha=1-night/.6;
  for(const [x,y,L] of seen.flowers){
    const h=tileHash(x*7+1,y*3+5);if(h>.5)continue;
    const a=t/1300+h*40, bx=(x+.5)*T+Math.sin(a)*20+Math.sin(a*2.3)*7, by=(y+.3)*T-L+Math.cos(a*1.4)*11-6;
    const f=.35+.65*Math.abs(Math.sin(t/85+h*20)), turn=Math.cos(a)>0?.35:-.35;
    ctx.fillStyle="rgba(20,40,10,.16)";ctx.beginPath();ctx.ellipse(bx+6,by+20,3.4*f+1,1.5,0,0,7);ctx.fill();
    ctx.save();ctx.translate(bx,by);ctx.rotate(turn);
    ctx.fillStyle=WING[Math.floor(h*2*WING.length)%WING.length];
    ctx.beginPath();
    ctx.ellipse(-2.7*f,-1.4,3.3*f,3.1,-.5,0,7);ctx.ellipse(2.7*f,-1.4,3.3*f,3.1,.5,0,7);
    ctx.ellipse(-2*f,2,2.2*f,2.1,.4,0,7);ctx.ellipse(2*f,2,2.2*f,2.1,-.4,0,7);ctx.fill();
    ctx.fillStyle="#3a2a4c";ctx.beginPath();ctx.ellipse(0,.2,.8,3.2,0,0,7);ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha=1;
}
const puff=keep(()=>pic(24,24,2,g=>{
  const s=g.createRadialGradient(10,9,1,12,12,11.5);
  s.addColorStop(0,"rgba(255,255,255,.95)");s.addColorStop(.6,"rgba(240,243,250,.6)");s.addColorStop(1,"rgba(230,235,246,0)");
  g.fillStyle=s;g.fillRect(0,0,24,24);
}));
function smoke(ctx,t){
  if(calm())return;
  const s=puff();
  for(const [x,y] of seen.smoke)for(let i=0;i<4;i++){
    const p=(t/3400+i/4+x*.013)%1, r=(6+p*17);
    ctx.globalAlpha=.75*Math.min(1,p*6)*(1-p);
    ctx.drawImage(s,x+p*p*18+Math.sin(p*6+i)*2-r/2,y-2-p*36-r/2,r,r);
  }
  ctx.globalAlpha=1;
}
/* three gulls, once in a while, right across what is in view — over the
   SEA. Over the meadow they crossed the robots and the houses, and their
   shade read as scratches on the ground: `lane` is the line across the view
   with the most water under it, and with no sea in view there are no gulls. */
let flock=null, flockAt=9000;
function lane(v){
  let best=null, most=.45;
  for(let i=1;i<8;i++){
    const y=v[1]+(v[3]-v[1])*i/8, ty=Math.floor(y/T);let n=0,m=0;
    for(let x=Math.floor(v[0]/T);x<=v[2]/T;x++){m++;if(x<0||ty<0||x>=W||ty>=H||terrain[key(x,ty)]===T_WATER)n++;}
    if(m&&n/m>most){most=n/m;best=y;}
  }
  return best;
}
function gulls(ctx,v,t,dt,night){
  if(calm())return;
  if(!flock){
    if(t<flockAt||night>.4)return;
    const r=Math.random(), y=lane(v);
    if(y===null){flockAt=t+6000;return;}
    flock={x:v[0]-60,y:y-30,dy:(r-.5)*10,n:r<.5?3:2,v:95+r*30};
  }
  flock.x+=flock.v*dt;flock.y+=flock.dy*dt;
  if(flock.x>v[2]+120){flock=null;flockAt=t+22000+Math.random()*26000;return;}
  for(let i=0;i<flock.n;i++){
    const x=flock.x-i*27, y=flock.y+(i===1?17:i===2?-15:0), f=Math.sin(t/150+i*1.3)*(Math.sin(t/1300+i)>-.2?1:.15);
    wings(ctx,x+34,y+62,f,"rgba(16,28,60,.1)",1);
    wings(ctx,x,y,f,"#ffffff",1.1);
    ctx.fillStyle="#ffb13d";ctx.beginPath();ctx.arc(x+8.4,y,1.3,0,7);ctx.fill();
  }
}
function wings(ctx,x,y,f,c,k){
  ctx.fillStyle=c;
  ctx.beginPath();ctx.ellipse(x,y,8*k,2.5*k,0,0,7);ctx.fill();
  const u=6+5*f;
  ctx.beginPath();
  ctx.moveTo(x+3*k,y-1);ctx.quadraticCurveTo(x+1*k,y-u*k,x-7*k,y-(u+6)*k);ctx.quadraticCurveTo(x-4*k,y-u*.4*k,x-3*k,y-1);
  ctx.moveTo(x+3*k,y+1);ctx.quadraticCurveTo(x+1*k,y+u*k,x-7*k,y+(u+6)*k);ctx.quadraticCurveTo(x-4*k,y+u*.4*k,x-3*k,y+1);
  ctx.fill();
}

/* ---------------- the light ----------------
   The sun itself is #sunlight (css/art.css), a still layer over the canvas:
   warm in the north-west, where every shade on the map says it is, a little
   cooler far from it, and NOTHING in the middle, where the work is. As a
   picture stretched over the canvas it cost a third of every frame; as a
   layer it is laid down once, and only its strength follows the hour. */
let sunWas=-1;
function sunSet(v){
  v=Math.round(v*20)/20;if(v===sunWas)return;sunWas=v;
  const el=document.getElementById("sunlight");if(el)el.style.opacity=v;
}
const mix=(a,b,k)=>a.map((v,i)=>Math.round(v+(b[i]-v)*k));
/* the hour over the whole screen: the colours multiplied, so white goes
   gold and then blue while black stays black */
function light(ctx,w,h,hr){
  const n=hr.night, d=Math.min(1,hr.gold);
  if(n>.01||d>.01){
    const q=mix(mix([255,255,255],[255,222,170],d*.8),[176,186,246],n);
    ctx.globalCompositeOperation="multiply";
    ctx.fillStyle="rgb("+q+")";ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation="source-over";
    /* and the blue of the air itself, or a green field only goes grey */
    if(n>.01){ctx.fillStyle="rgba(44,60,190,"+(n*.13).toFixed(3)+")";ctx.fillRect(0,0,w,h);}
  }
  sunSet(1-n*.75);
}
/* a lamp, a window, a crystal: light added, in the colour of the thing */
const glows=new Map();
function glow(c){
  let g=glows.get(c);
  if(!g){
    g=pic(64,64,1,q=>{
      const s=q.createRadialGradient(32,32,1,32,32,32);
      s.addColorStop(0,"rgba("+c+",.95)");s.addColorStop(.22,"rgba("+c+",.5)");s.addColorStop(.55,"rgba("+c+",.16)");s.addColorStop(1,"rgba("+c+",0)");
      q.fillStyle=s;q.fillRect(0,0,64,64);
    });
    glows.set(c,g);
  }
  return g;
}
const WARM="255,196,96";
function lamps(ctx,t,night,v){
  if(night<=.02)return;
  ctx.globalCompositeOperation="lighter";
  for(const [x,y,r,a,c] of seen.lamps){
    const g=glow(c||WARM), f=calm()?1:.94+.06*Math.sin(t/260+x*.7);
    ctx.globalAlpha=Math.min(1,night*a*f);
    ctx.drawImage(g,x-r,y-r,r*2,r*2);
  }
  /* fireflies: each keeps to its own tile of the grass, so they stay where
     they are when the map is dragged */
  if(!calm()){
    const g=glow("214,255,120");
    const x0=Math.floor(v[0]/T/3), x1=Math.ceil(v[2]/T/3), y0=Math.floor(v[1]/T/3), y1=Math.ceil(v[3]/T/3);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const h=tileHash(x*7+3,y*13+1), k=tileHash(x*11+5,y*3+9);if(h>.6)continue;
      const tx=x*3+Math.floor(k*3), ty=y*3+Math.floor(h*5);
      if(tx<0||ty<0||tx>=W||ty>=H||terrain[key(tx,ty)]!==T_GRASS)continue;
      const b=Math.max(0,Math.sin(t/620+h*30));
      if(b<.05)continue;
      const fx=(tx+.5)*T+Math.sin(t/900+k*9)*18, fy=(ty+.4)*T-CC_LAND.lift(tx,ty)+Math.cos(t/1150+h*9)*12;
      ctx.globalAlpha=night*b*.9;
      ctx.drawImage(g,fx-9,fy-9,18,18);
    }
  }
  ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
}
window.CC_AIR={on:true,hour,water,cloudMove,cloudShades,cloudTops,butterflies,smoke,gulls,light,lamps,seen,
  clear(){seen.flowers.length=seen.smoke.length=seen.lamps.length=0;}};
})();
