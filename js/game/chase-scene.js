"use strict";
/* =====================================================================
   Run, Rocky!: every frame of the way down
   ---------------------------------------------------------------------
   The cave seen from above and a little from the front, a zigzag of floors with
   something in the way on every other one. It is as dark as a cave: what is seen is
   what a light falls on, Rocky's lamp and its beam, two lanterns that come on at the
   gate it is time to write, what glows by itself, and a rest of light where he has
   been (`lights`). The dark is one small canvas with holes in it, laid over the
   whole picture, so it costs the same however much is lit.

   The rock is painted in slices and kept (`slice`); the next one is painted ahead of
   him, one a frame. Everything that moves is drawn anew. What happens is
   chase-run.js's: here it is only looked at, and what it asks for by name (`ui`: a
   word that floats up, sparks, dust) is done.

   `S` is the picture while the screen is up, and nothing when it is not.
   ===================================================================== */
window.CC_CHASESCENE=(function(){
const D=CC_CHASE, C=CC_CHASECODE, V=CC_THINGS, A=CC_DEEPART, G=CC_GATES;
const {w,he,ox,has,pw,smooth,openAt,secOf,spot,laneOf,at,me,LAYER}=D, {stamp,text,tick,FONT}=C, W=A.W, M=A.M, TAU=Math.PI*2;
let R=null, P=null, S=null;
D.bind((r,p)=>{R=r;P=p;});
const back=t=>{t=clamp(t,0,1);const c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);}, out3=t=>{t=clamp(t,0,1);return 1-Math.pow(1-t,3);};
const side=()=>he()?-1:1;                                    // which way the reading goes on the screen
const px=u=>(ox(u)+M+.5)*S.T, py=y=>(y+.5)*S.T;              // the middle of a tile

/* ---------------- the picture itself ---------------- */
const SHADE=4;                                               // the dark is painted this much smaller
/* soft discs of light, made once: a pool, and a beam */
function disc(n,f){const c=document.createElement("canvas");c.width=c.height=n;const g=c.getContext("2d"),d=g.createImageData(n,n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)d.data[(y*n+x)*4+3]=clamp(f((x+.5)/n*2-1,(y+.5)/n*2-1),0,1)*255;g.putImageData(d,0,0);return c;}
let POOL=null, BEAM=null;
const GLOWS=new Map();
function glow(rgb){let c=GLOWS.get(rgb);if(c)return c;c=document.createElement("canvas");c.width=c.height=96;const g=c.getContext("2d"),r=g.createRadialGradient(48,48,0,48,48,48);r.addColorStop(0,"rgba("+rgb+",.9)");r.addColorStop(.35,"rgba("+rgb+",.35)");r.addColorStop(1,"rgba("+rgb+",0)");g.fillStyle=r;g.fillRect(0,0,96,96);GLOWS.set(rgb,c);return c;}
function open(cv,still){
  if(!POOL){POOL=disc(128,(x,y)=>smooth(1.12-Math.hypot(x,y)*1.12));BEAM=disc(160,(x,y)=>{const r=Math.hypot(x,y),a=Math.abs(Math.atan2(x,y));return smooth((1-r)*1.7)*smooth((.72-a)*2.6);});}
  const dark=document.createElement("canvas");
  S={cv,g:cv.getContext("2d"),dark,dg:dark.getContext("2d"),still,VW:390,VH:800,T:39,D:2,cam:0,clock:0,ph:200,top:60,slices:new Map(),bot:new CC_RIG.Bot(CHASE_LOOKS[0].c,2)};
  return S;
}
function close(){if(!S)return;fresh();S.cv.width=S.dark.width=0;S=null;}        // an iPhone counts every canvas until it is collected
function size(VW,VH){
  S.VW=VW;S.VH=VH;S.T=VW/(W+2*M);
  S.D=Math.min(2,window.devicePixelRatio||1,1150/VW);        // two dots to one and never more: the third is not seen on a phone, and it is almost half of what a frame costs
  S.cv.width=Math.round(VW*S.D);S.cv.height=Math.round(VH*S.D);S.dark.width=Math.ceil(VW/SHADE);S.dark.height=Math.ceil(VH/SHADE);
  fresh();
}
function fresh(){if(!S)return;for(const c of S.slices.values())c.width=0;S.slices.clear();C.fresh();V.fresh();}
const PIECE=6;                                               // rows in a slice of the rock
function slice(q,i){
  const id=q.s+"_"+i;let c=S.slices.get(id);if(c)return c;
  const y0=q.y0+i*PIECE,n=Math.min(PIECE,q.y1-y0);
  c=V.paint(openAt,y0,n,A.look(q.s),S.T,S.D,q.s*17+i+1);c.y0=y0;c.n=n;S.slices.set(id,c);
  if(S.slices.size>14){let far=null,d=-1;for(const [k,v] of S.slices){const m=Math.abs(v.y0+v.n/2-S.cam/S.T-9);if(m>d){d=m;far=k;}}S.slices.get(far).width=0;S.slices.delete(far);}
  return c;
}
/* the next stretch, painted before he comes to it */
function ahead(){const y=Math.ceil((S.cam+S.VH)/S.T)+4;for(const q of R.secs)for(let i=0;i*PIECE<q.y1-q.y0;i++){const a=q.y0+i*PIECE;if(a<=y&&a+PIECE>y-20&&!S.slices.has(q.s+"_"+i)){slice(q,i);return;}}}
/* Where the picture wants to stand: Rocky a third of the way down the cave that is
   left over the keys (`ph` is theirs), and the gate that is being written under him */
function aim(){
  const {T,VH}=S, low=VH-S.ph, it=R.cur, f=R.focus;
  if(R.over)return (me.y+.3)*T-lerp(S.top,low,.46);
  if(it&&it.t==="room"&&!it.first&&me.y<it.y+3)return (it.y+.55)*T-lerp(S.top,low,.42);
  let y=(me.y+.5)*T-lerp(S.top,low,.4);
  if(f&&f.t==="gate"){const b=(f.y+(f.kind==="pick"?2:f.tiles.length>7?4:0)+1.3)*T-low;y=Math.max(y,Math.min(b,(me.y-1.25)*T-S.top));}
  return y;
}
const snap=()=>{S.cam=aim();};
function frame(dt){
  const {T,D:dpr,VW,VH,still,g}=S;
  S.cam+=(aim()-S.cam)*(1-Math.pow(.9945,dt));
  let sh=0,sv=0;if(R.shake>0){R.shake=Math.max(0,R.shake-dt*.02);if(!still){sh=(Math.random()-.5)*R.shake;sv=(Math.random()-.5)*R.shake;}}
  g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=A.look(R.sec0).wall[0];g.fillRect(0,0,VW,VH);
  g.save();g.translate(sh,sv-S.cam);
  const y0=Math.floor(S.cam/T)-1,y1=Math.ceil((S.cam+VH-S.ph)/T)+1;
  if(y0<0){g.fillStyle=A.look(R.sec0).wall[0];g.fillRect(0,y0*T-T,VW,-y0*T+T+1);wayIn(g);}
  for(const q of R.secs)for(let i=0;i*PIECE<q.y1-q.y0;i++){const a=q.y0+i*PIECE,b=Math.min(q.y1,a+PIECE);if(b<y0||a>y1)continue;g.drawImage(slice(q,i),0,a*T,VW,(b-a)*T+.7);}
  const seen=R.plan.filter(o=>o.y-1<y1&&(o.end||o.y+5)+1>y0);
  lamps(dt,seen);
  for(const o of seen)o.t==="room"?drawRoom(g,o):drawGate(g,o);
  drawRolly(g,dt);
  for(const o of seen)if(o.t==="room")drawFriend(g,o);
  drawTeam(g);drawRocky(g,dt);
  specks(g,dt);motes(g);
  g.restore();
  lights(g,seen);
  g.save();g.translate(sh,sv-S.cam);
  worms(g,Math.max(0,y0),y1);
  for(const o of seen)o.t==="gate"?board(g,o):dancing(g,o);
  floats(g,dt);
  g.restore();
}

/* ---------------- a station ---------------- */
/* over the first room: the way in, with the daylight of the town */
function wayIn(g){
  const {T,VW}=S,X=px(4),L=A.look(R.sec0),h=A.h2;
  g.fillStyle=L.wall[1];g.globalAlpha=.4;for(let i=0;i<18;i++){g.beginPath();g.ellipse(h(i,3,1)*VW,-h(i,4,1)*9*T,T*(.4+h(i,5,1)),T*(.25+h(i,6,1)*.5),0,0,7);g.fill();}g.globalAlpha=1;
  g.fillStyle="#120b14";g.fillRect(X-T*1.05,-14*T,T*2.1,14*T);
  const q=g.createLinearGradient(0,-10*T,0,.4*T);q.addColorStop(0,"rgba(255,240,196,.75)");q.addColorStop(1,"rgba(255,226,160,.12)");g.fillStyle=q;g.beginPath();g.moveTo(X-T*.8,-14*T);g.lineTo(X+T*.8,-14*T);g.lineTo(X+T*1.05,.2*T);g.lineTo(X-T*1.05,.2*T);g.fill();
  for(let y=-13;y<0;y+=2){g.fillStyle="#4d2f1a";g.fillRect(X-T*1.05,y*T,T*2.1,T*.2);g.fillStyle="rgba(255,214,160,.3)";g.fillRect(X-T*1.05,y*T,T*2.1,T*.05);}
  g.fillStyle="#7a4a26";for(const d of [-1,1])g.fillRect(X+d*T*1.05-(d>0?T*.18:0),-14*T,T*.18,14*T);
}
/* a brass plate with words on it */
function plate(g,x,y,t,s,hot){
  g.font="700 "+Math.round(s)+FONT;g.direction=he()?"rtl":"ltr";const a=g.measureText(t).width/2+s*.55,H=s*1.5;
  g.fillStyle="rgba(20,8,24,.5)";V.rr(g,x-a,y-H/2+s*.12,a*2,H,s*.35);g.fill();
  const q=g.createLinearGradient(0,y-H/2,0,y+H/2);q.addColorStop(0,hot?"#ffe08a":"#e8d9c0");q.addColorStop(1,hot?"#e89d2e":"#b99b72");g.fillStyle=q;V.rr(g,x-a,y-H/2,a*2,H,s*.35);g.fill();
  g.fillStyle="#4d2a10";g.textAlign="center";g.textBaseline="middle";g.fillText(t,x,y+s*.07);
}
function lantern(g,u,y,s,on){const im=A.IMG[on?"lit":"dark"];if(im&&im.complete)g.drawImage(im,px(u)-s/2,y,s,s);}
function drawRoom(g,o){
  const {T}=S,Y=o.y*T;
  if(!o.first||o.s){g.fillStyle="#7b4f2b";g.fillRect(px(.55)-(he()?T*6.9:0),Y+T*2.45,T*6.9,T*.12);}      // boards along the back
  for(const u of [1.3,6.7])lantern(g,u,Y-T*.867,T*.85,1);
  if(!(o.d&&o.show&&!o.met)){                                // how deep it is, and what a gem is worth from here on
    if(!o.s)plate(g,px(4),Y-T*.33,w("town")+" ↑",T*.42,1);
    else{
      const d=side()*T,x=px(4)+d*1.08;plate(g,px(4)-d*1.02,Y-T*.33,w("m",o.d0),T*.42,1);
      g.fillStyle="rgba(20,8,24,.6)";V.rr(g,x-T*.76,Y-T*.62,T*1.52,T*.62,T*.18);g.fill();g.strokeStyle="rgba(143,233,255,.75)";g.lineWidth=T*.045;g.stroke();
      stamp(g,"💎",x+T*.36,Y-T*.31,T*.5);text(g,"×"+(o.s+1),x-T*.24,Y-T*.29,Math.round(T*.42),"#fff");
    }
  }
  /* the hatch over the way in: it falls behind him, and Rolly is on its other side */
  const e=!o.first&&o.shut?out3((R.t-o.shut)/200):0;if(!e)return;
  const X=px(0);g.save();g.beginPath();g.rect(X-T*.6,Y-T*1.02,T*1.2,T*1.02);g.clip();g.translate(0,-T*(1-e));
  for(let i=0;i<4;i++){g.fillStyle=i%2?"#a87342":"#c08a54";V.rr(g,X-T*.52+i*T*.26,Y-T*.98,T*.25,T*.95,T*.05);g.fill();}
  g.fillStyle="#5c6684";for(const d of [.2,.66]){V.rr(g,X-T*.54,Y-T*(1-d),T*1.08,T*.12,T*.04);g.fill();}g.restore();
}
/* a step of a dance: how far from its place, and which way it looks */
const move=(k,e)=>k==="mL"||k==="mR"?{x:(k==="mL"?-1:1)*Math.sin(e*Math.PI)*.42,y:Math.abs(Math.sin(e*TAU))*.06,f:k==="mL"?1:-1}:k==="mJ"?{x:0,y:Math.sin(e*Math.PI)*.55}:k==="mS"?{x:0,y:Math.sin(e*Math.PI)*.12,f:Math.cos(e*TAU)<0?-1:1}:{x:0,y:0};
const STEP=380;                                              // how long one takes
/* who lives at this station. Known already, it is not here: it lives in the town, or it came along */
function drawFriend(g,o){
  const i=chaseFriendAt(o.s),{T}=S;if(i<0||o.first||!o.d&&has(i)||o.off&&P.team.includes(i))return;
  const sh=o.show||{},k=sh.on>=0?o.d.tiles[sh.on].k:null,m=move(k,clamp((R.t-(sh.st&&sh.st>=sh.t-5?sh.st:sh.t||0))/STEP,0,1)), u=o.met?lerp(5.3,4.3,smooth((R.t-o.met)/500)):5.3;
  A.creature(g,CHASE_FRIENDS[i].l,px(u)+m.x*T,(o.y+1.78)*T-m.y*T-(o.met?Math.abs(Math.sin((R.t-o.met)/170))*T*.22:0),T*1.5,S.clock,-side()*(m.f||1));
}
/* the steps it asks for, over its head */
function dancing(g,o){
  if(!o.d||o.met||!o.show)return;
  const {T}=S,n=o.d.tiles.length,s=Math.min(T*.72,T*8/n),a=n*s+T*.3,X=S.VW/2,Y=(o.y-.98)*T,on=o.show.on,q=px(5.3);
  g.fillStyle="#fff";V.rr(g,X-a/2,Y-T*.52,a,T*1.04,T*.34);g.fill();g.beginPath();g.moveTo(q-T*.2,Y+T*.45);g.lineTo(q+T*.2,Y+T*.45);g.lineTo(q,Y+T*.8);g.fill();
  o.d.tiles.forEach((t,i)=>{const x=X+side()*(-a/2+T*.15+(i+.5)*s),z=s*.82*(on===i?1.16:1);g.globalAlpha=on>=0&&on!==i?.5:1;g.fillStyle=V.HUE[t.k];V.rr(g,x-z/2,Y-z/2,z,z,z*.28);g.fill();V.verb(g,t.k,x,Y,z*.68);g.globalAlpha=1;});
}

/* ---------------- a gate ----------------
   What stands in the way and what is left of it; what the friends that came along
   have to say about it; the lanterns; and its gems, once it is behind him. */
const written=o=>o===R.focus&&!o.code&&o.kind!=="pick"&&o.T0;
/* a number on a thing: how many times it takes, or what it says about what is inside */
function tag(g,t,x,y,s,bg,ink){g.font="700 "+s+FONT;const a=Math.max(s*1.02,g.measureText(t).width+s*.42),h=s*1.12;g.fillStyle="rgba(14,6,26,.6)";V.rr(g,x-a/2,y-h/2+s*.1,a,h,s*.3);g.fill();g.fillStyle=bg;V.rr(g,x-a/2,y-h/2,a,h,s*.3);g.fill();text(g,t,x,y+s*.05,s,ink);}
function drawThing(g,o,q,p,L){
  const {T,clock,still}=S,t=R.t,s=spot(o,p,L),X=px(s.u),Y=py(s.y),e=q.ok?clamp((t-q.ok)/240,0,1):0;
  const kind=q.h&&!q.ok&&!q.no?q.v!=null?"crate":"box":q.k;                      // shut, until something is done about it
  if(q.ok)V.solved(g,q.k,X,Y,T,p+o.y);
  if(!q.ok||e<1||q.k==="pit"){
    let k=1,dx=0;if(q.re&&t-q.re<260)k=t<q.re?0:back((t-q.re)/260);
    if(q.no&&t-q.no<400)dx=Math.sin((t-q.no)/28)*T*.05*(1-(t-q.no)/400);
    if(q.ok&&q.k!=="pit"){g.globalAlpha=1-e;k=q.k==="rock"||q.k==="ice"?1-.35*e:1+.12*e;}
    const sy=kind==="fire"&&!still?1+.05*Math.sin(clock/90+p*2):1,z=T*1.7;
    g.drawImage(V.thing(kind,T,S.D),X-z*.5*k+dx,Y+T*.4-z*.794*k*sy,z*k,z*k*sy);g.globalAlpha=1;
  }
  if(q.s){const m=A.IMG[q.s],z=T*.62;if(m&&m.complete)g.drawImage(m,X-z/2,Y+T*.6-z,z,z);}
  if(q.v!=null)tag(g,String(q.v),X,Y+(kind==="crate"?-T*.08:T*.3),T*(kind==="crate"?.54:.42),"#bff7e2","#0d3b33");
  if(q.n&&!q.ok){const k=q.hitT&&t-q.hitT<200?1+.35*(1-(t-q.hitT)/200):1;tag(g,"×"+(q.n-(q.hits||0)),X,Y+T*.27,T*.42*k,"#fff0cc","#3a2210");}
  if(R.own===q.k&&!q.ok&&kind!=="box"&&kind!=="crate"&&!o.done)tick(g,X+T*.29,Y-T*.4,T*.2);      // his own rule takes care of it
}
function drawGate(g,o){
  const {T,clock}=S, two=o.kind==="pick";
  gateLamps(g,o);if(o.kind==="num")drawLock(g,o);
  for(const L of two?[0,1]:[0]){
    (two?laneOf(o,L):o.tiles).forEach((q,p)=>drawThing(g,o,q,p,L));
    if(two){const X=px(.48),Y=(o.y+2*L+.62)*T;g.fillStyle="#5a3a22";g.fillRect(X-T*.04,Y-T*.2,T*.08,T*.42);plate(g,X,Y-T*.3,String(L+1),T*.36,o.lane===L||o.not!==L);}
  }
  if(written(o)&&pw(0))beetle(g,o);
  if(written(o)&&o.kind!=="ask"&&CHASE_POWER.owl[pw(5)]>(o.i%2?1:0))owl(g,o);
  /* how deep, every ten metres; and a flag where he was before */
  const m=Math.floor(o.d1/10)*10;if(m>o.d0&&m<=o.d1&&m%LAYER)plate(g,px(4),(o.end-.33)*T,w("m",m),T*.27);
  if(R.best>5&&R.best>o.d0&&R.best<=o.d1)stamp(g,"🚩",px(3),(o.end-.15)*T,T*1.05);
  for(const q of o.gem){
    if(q.got||R.t<q.t)continue;const k=back((R.t-q.t)/300),X=px(q.u),Y=py(q.y)-T*.02+(S.still?0:Math.sin(clock/300+q.u)*T*.05);
    if(q.hot)shine(g,"255,214,110",X,Y,T*.8,.6);
    g.fillStyle="rgba(10,4,20,.35)";g.beginPath();g.ellipse(X,Y+T*.33,T*.2,T*.06,0,0,7);g.fill();stamp(g,"💎",X,Y,T*.66*k);
  }
}
const shine=(g,c,x,y,r,a)=>{g.globalAlpha=a;g.globalCompositeOperation="screen";g.drawImage(glow(c),x-r,y-r,r*2,r*2);g.globalCompositeOperation="source-over";g.globalAlpha=1;};
/* the beetle lights up how far the code gets, while it is written */
function beetle(g,o){
  const {T,clock,still}=S,sig=G.key(o.T0);
  if(o.lk!==sig){o.lk=sig;const q=D.ready(o)?G.run(o.T0,o.tiles,R.own):{at:0,bad:null};o.lights=q.at||0;o.stop=q.bad&&q.bad.why==="wrong"?q.bad.at:-1;o.lt=R.t;}
  for(let p=0;p<Math.min(CHASE_POWER.see[pw(0)],o.tiles.length);p++){
    const ok=p<o.lights,no=p===o.stop;if(!ok&&!no||o.tiles[p].h&&no)continue;
    const q=spot(o,p),X=px(q.u),Y=py(q.y),a=clamp((R.t-o.lt-p*30)/140,0,1)*(still?.9:.85+.15*Math.sin(clock/240+p));
    g.globalAlpha=a;V.rr(g,X-T*.47,Y-T*.43,T*.94,T*.9,T*.2);g.fillStyle=ok?"rgba(236,255,120,.3)":"rgba(255,70,96,.34)";g.fill();g.strokeStyle=ok?"#f0ff8a":"#ff6f84";g.lineWidth=T*.085;g.stroke();g.globalAlpha=1;
    if(ok)shine(g,"220,255,90",X,Y,T*.95,a*.6);
  }
}
/* the owl: this part comes again and again, and how many times */
function owl(g,o){
  const {T}=S;if(o.ag===undefined)o.ag=D.again(o.tiles);const a=o.ag;if(!a||a.p>=8)return;
  for(let c=0;c<a.c;c++){
    const q0=spot(o,a.s+c*a.p),q1=spot(o,a.s+(c+1)*a.p-1);if(q0.y!==q1.y)continue;
    const x0=px(q0.u)-side()*T*.42,x1=px(q1.u)+side()*T*.42,Y=(q0.y+1.08)*T;
    g.strokeStyle=c?"rgba(255,226,122,.45)":"#ffe27a";g.lineWidth=T*(c?.06:.09);g.lineCap="round";g.lineJoin="round";g.beginPath();g.moveTo(x0,Y-T*.14);g.lineTo(x0,Y);g.lineTo(x1,Y);g.lineTo(x1,Y-T*.14);g.stroke();
    if(!c&&a.c>1&&CHASE_POWER.owl[pw(5)]>2){const x=(x0+x1)/2,y=Y+T*.27;g.font="700 "+Math.round(T*.36)+FONT;g.textAlign="center";g.textBaseline="middle";g.direction="ltr";g.lineWidth=T*.12;g.strokeStyle="rgba(24,10,40,.9)";g.strokeText("×"+a.c,x,y);g.fillStyle="#ffe27a";g.fillText("×"+a.c,x,y);}
  }
}
/* The code over its gate, on the wall: an empty place while it is time to write it,
   the chips once they flew there, the one that runs lit */
function boardAt(o){
  const {T}=S,room=T*7.1,T0=o.code||o.T0||o.given||[];let s=T*.66,b=C.boxes(T0,s);
  if(b.w>room){s*=room/b.w;b=C.boxes(T0,s);}
  const c=S.VW/2;return {s,b,c,y:(o.y-.5)*T,left:x=>he()?c+b.w/2-x:c-b.w/2+x};
}
const fading=o=>o.done?1-clamp((R.t-o.done-500)/400,0,1):1, past=o=>o.done&&R.t-o.done>900&&o!==R.cur;
const rim=(o,bad)=>bad?"#ff5d73":o.done||o.res==="ok"?"#7fe28f":o===R.cur?"rgba(255,255,255,.65)":"rgba(255,214,107,.7)";
function board(g,o){
  if(past(o))return;if(o.kind==="num")return lockBoard(g,o);
  const {T}=S;
  if(!o.code&&o.kind!=="pick"){
    if(R.focus!==o)return;
    const Y=(o.y-.5)*T,e=S.still?.5:.5+.5*Math.sin(S.clock/260),q=T*3.4;
    g.strokeStyle="rgba(255,214,107,"+(.55+.4*e)+")";g.lineWidth=T*.055;g.setLineDash([T*.18,T*.14]);g.lineDashOffset=S.still?0:-S.clock/60;V.rr(g,S.VW/2-q/2,Y-T*.32,q,T*.66,T*.22);g.fillStyle="rgba(24,14,44,.5)";g.fill();g.stroke();g.setLineDash([]);
    stamp(g,"✏️",S.VW/2,Y,T*.44);return;
  }
  if(o.fly)return;
  const a=boardAt(o),{s,b}=a,pad=s*.2,L=o.lit;g.globalAlpha=fading(o);
  g.fillStyle="rgba(24,14,44,.82)";V.rr(g,a.c-b.w/2-pad,a.y-s*.62,b.w+pad*2,s*1.24,s*.36);g.fill();g.strokeStyle=rim(o,L&&L.bad);g.lineWidth=s*.06;g.stroke();
  for(const q of b.out){
    const x0=a.left(q.x),x1=a.left(q.x+q.w),l=Math.min(x0,x1),wd=Math.abs(x1-x0);
    if(q.loop){g.fillStyle=q.d?"#e09a35":"#c07c22";V.rr(g,l-s*.03,a.y-s*(.54-q.d*.07),wd+s*.06,s*(1.08-q.d*.14),s*.3);g.fill();C.chip(g,q.c,a.left(q.x+s*.48),a.y,s*.86,0,0,L&&L.L.find(k=>k.x===q.c));}
    else C.chip(g,q.c,(x0+x1)/2,a.y,s,L&&L.x===q.c?(q.c.t==="q"?L.q||1:1):0,L&&L.bad);
  }
  g.globalAlpha=1;
}

/* ---------------- a door with a code on it ---------------- */
const SLOT=1.32;                                             // how far from its middle the player's number hangs
const slotOf=o=>[px(4-SLOT),(o.y+.47)*S.T];
const IRON=["#9aa3bd","#626b8c","#343a56"], GOLD=["#f3c04f","#b67a17","#7b4c0c"];
function drawLock(g,o){
  const {T}=S,L=A.look(o.s),x=px(4),top=(o.y-.1)*T,foot=(o.y+.93)*T,hw=T*2.05,h=foot-top,up=o.open?out3((R.t-o.open)/480):0,hue=o.big?GOLD:IRON;
  shadow(g,x,foot-T*.02,hw*(1-up*.7));
  if(up<1){
    g.save();g.beginPath();g.rect(x-hw-T*.4,top-T*.02,hw*2+T*.8,h+T*.3);g.clip();
    const no=o.shook?R.t-o.shook:999;g.translate(x+(no<420&&!S.still?Math.sin(no/24)*T*.045*(1-no/420):0),top-up*h*1.02);
    g.fillStyle=hue[2];V.rr(g,-hw,0,hw*2,h,T*.16);g.fill();
    const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,A.mixc(L.face[0],"#ffffff",.16));q.addColorStop(1,A.mixc(L.face[1],"#000000",.12));g.fillStyle=q;V.rr(g,-hw+T*.07,T*.05,hw*2-T*.14,h-T*.12,T*.13);g.fill();
    g.strokeStyle="rgba(20,8,24,.28)";g.lineWidth=T*.03;for(const u of [-1.02,1.02]){g.beginPath();g.moveTo(u*T,T*.08);g.lineTo(u*T,h-T*.1);g.stroke();}
    for(const d of [-1,1]){                                  // iron at both sides, and its rivets
      const X=d*(hw-T*.23);g.fillStyle=hue[1];V.rr(g,X-T*.11,T*.03,T*.22,h-T*.07,T*.05);g.fill();g.fillStyle=hue[0];g.fillRect(X-T*.11,T*.06,T*.05,h-T*.13);
      for(const v of [.2,.5,.8]){g.fillStyle=hue[2];g.beginPath();g.arc(X,h*v,T*.055,0,7);g.fill();g.fillStyle="rgba(255,255,255,.6)";g.beginPath();g.arc(X-T*.015,h*v-T*.02,T*.022,0,7);g.fill();}
    }
    lockFace(g,o,h);g.restore();
  }
  /* the frame it goes up into */
  g.fillStyle=hue[2];V.rr(g,x-hw-T*.12,top-T*.1,hw*2+T*.24,T*.17,T*.07);g.fill();g.fillStyle=hue[0];V.rr(g,x-hw-T*.12,top-T*.1,hw*2+T*.24,T*.07,T*.035);g.fill();
  for(const d of [-1,1]){g.fillStyle=hue[2];V.rr(g,x+d*hw-T*.08,top-T*.03,T*.16,h+T*.04,T*.05);g.fill();g.fillStyle=hue[1];g.fillRect(x+d*hw-T*.08,top,T*.05,h-T*.03);}
  if(o.big&&up<1&&!(o.Q.gap&&(o.show||o.res)))stamp(g,"⭐",x+side()*T*1.3,top+h*.5-up*h*1.02,T*.5);
}
/* what it shows: the number so far, on one side what it has to come to, on the other
   the number the player put in */
function lockFace(g,o,h){
  const {T,clock,still}=S,Q=o.Q,s=o.show,mid=h*.49,wd=T*1.62,H=T*.74,ok=o.res==="ok",no=o.res==="no",mine=o===R.focus&&!o.code,d=side();
  const plaque=(x,y,a,b,r,c)=>{g.fillStyle=c;V.rr(g,x-a/2,y-b/2,a,b,r);g.fill();};
  plaque(0,mid,wd+T*.1,H+T*.1,T*.17,"#0d0720");plaque(0,mid,wd,H,T*.13,ok?"#0f5a34":no?"#4a1026":"#1a0f38");
  g.strokeStyle=ok?"#7fffae":no?"#ff6f84":mine?"rgba(143,255,216,"+(still?.8:.55+.35*Math.sin(clock/260))+")":"rgba(143,255,216,.4)";g.lineWidth=T*.05;g.stroke();
  let cx=0;if(!Q.pairs){cx=T*.3;Q.want?V.verb(g,Q.want,-T*.44,mid,T*.54):stamp(g,"📦",-T*.44,mid-T*.01,T*.6);}      // what it counts
  const goal=Q.gap&&!s&&!no&&!ok;let t=goal?String(Q.goal):"?",z=.62;
  if(s&&s.v!=null)t=String(s.v);
  else if(!s&&mine&&pw(0)&&o.lamp>.5&&!Q.pairs&&!goal){const n=Math.min(CHASE_POWER.see[pw(0)]-1,Q.S.length-2,3);if(n>0){t=Q.S.slice(0,n).map(q=>q.v).join(",")+"…";z=n>2?.3:n>1?.38:.5;}}      // the beetle shows how it begins
  if(o.spin&&R.t<o.spin&&!still)t=String(Math.floor(R.t/45*7)%10)+(Math.floor(R.t/45)%3?"":"7");                     // new numbers, after a wrong one
  if(s&&t.length>2)z=t.length>3?.36:.46;
  text(g,t,cx,mid+T*.035,Math.round(T*z),t==="?"||goal?"#ffe27a":ok?"#c9ffd9":no?"#ffd0d6":"#8fffd8");
  if(Q.gap&&(s||ok||no)){const x=d*T*SLOT;plaque(x,mid+T*.01,T*.68,T*.62,T*.14,"#7b4c0c");plaque(x,mid-T*.01,T*.62,T*.56,T*.12,ok?"#aef7c1":"#ffd66b");text(g,String(Q.goal),x,mid+T*.02,Math.round(T*.4),"#3a2210");}
  const X=-d*T*SLOT,a=o.code&&!o.fly?String(o.code.v):null,fall=no?clamp((R.t-o.resT-500)/420,0,1):0;
  plaque(X,mid,T*.62,T*.58,T*.13,"rgba(20,8,30,.45)");g.strokeStyle="rgba(255,226,122,.65)";g.lineWidth=T*.045;g.setLineDash([T*.1,T*.08]);g.stroke();g.setLineDash([]);
  if(a!=null&&fall<1){g.save();g.translate(X,mid+fall*fall*T*1.1);g.rotate(fall*.6*d);g.globalAlpha=1-fall;plaque(0,0,T*.62,T*.58,T*.13,ok?"#aef7c1":no?"#ff9aa8":"#f1e4c8");text(g,a,0,T*.03,Math.round(T*.42),"#3a2210");g.restore();}
}
/* its code, on the rock over it */
function lockBoard(g,o){
  const {T}=S;if(!(R.focus===o&&!o.code)&&!o.code||(o.lamp||0)<.12)return;
  const Q=o.Q,s=C.fit(Q,T*7.4,T*(Q.code&&Q.code.some(x=>x.t==="each")?1:.64)),b=C.layout(Q,s),hh=C.tall(Q,s)+s*.22,Y=b.tall?(o.y-.16)*T-hh/2:(o.y-.6)*T,pad=s*.2;
  g.globalAlpha=fading(o)*Math.min(1,o.lamp*1.4);g.fillStyle="rgba(24,14,44,.86)";V.rr(g,S.VW/2-b.w/2-pad,Y-hh/2,b.w+pad*2,hh,s*.36);g.fill();g.strokeStyle=rim(o,o.res==="no");g.lineWidth=s*.06;g.stroke();
  C.question(g,Q,S.VW/2,Y,s,o.show&&o.show.L?o.show:null);g.globalAlpha=1;
}

/* ---------------- who runs ---------------- */
const shadow=(g,x,y,r)=>{g.fillStyle="rgba(10,4,20,.4)";g.beginPath();g.ellipse(x+S.T*.05,y,r,r*.26,0,0,7);g.fill();};
function drawRolly(g,dt){
  const {T,clock,still}=S,B=R.ball;if(!R.L.ball)return;
  if(B.state==="sleep"){
    const o=R.plan[0],x=px(6.9),y=(o.y+1.1)*T,r=T*1.12;shadow(g,x,y+r*.95,r*.95);V.rolly(g,x,y,r,0,{sit:1,mood:"sleep",t:clock});
    if(!still&&Math.floor(clock/1300)!==Math.floor((clock-dt)/1300)&&me.y<o.y+4)R.parts.push({txt:he()?"ח":"z",u:6.9-side()*.7,y:o.y+.3,vx:side()*6,vy:-22,t:0,l:1.6});return;
  }
  if(B.state==="hug"){const x=px(B.hu),y=(B.hy+.3)*T,r=T*1.12,e=back((clock-(B.ht||(B.ht=clock)))/380);shadow(g,x,y+T*.62,r);V.rolly(g,x,y-r*.42*e,r*e,0,{sit:1,hug:1,mood:"happy",t:clock});return;}
  const p=at(B.d),n=at(B.d+.4),down=Math.abs(n[1]-p[1])>.05,r=T*.86,x=px(p[0]),shut=R.door!=null&&B.d>=R.door-.06;
  if(p[1]*T<S.cam-T*2.4)return;
  let y=(p[1]+.95)*T-r;if(!still&&!shut)y-=Math.abs(Math.sin(B.d*1.9))*T*.07;
  shadow(g,x,(p[1]+.86)*T,r*.9);
  g.save();if(down&&!shut){g.translate(x,y);g.scale(.84,1.12);g.translate(-x,-y);}
  V.rolly(g,x,y,r,shut?0:B.a,shut?{sit:1,mood:Math.floor(clock/2400)%2?"":"happy",t:clock}:{t:clock});g.restore();
  if(!shut&&!still&&Math.random()<dt/70)R.parts.push({u:p[0]-(ox(1)-ox(0))*(B.dir||1)*.7,y:p[1]+.8,vx:(Math.random()-.5)*40,vy:-20-Math.random()*40,t:0,l:.5,s:T*(.04+Math.random()*.06),c:"#cdb99a"});
}
/* who came along: behind him, on the same way */
function drawTeam(g){
  const {T,clock}=S,o=R.cur;
  P.team.forEach((i,n)=>{
    const mine=o&&o.t==="room"&&o.i===i;if(mine&&!o.off)return;                    // still where it danced
    const d=R.pos-1.15-n*.95,p=d>0?at(d):[me.u-1.1-n*.95,me.y],q=at(Math.max(0,d+.5)),dx=ox(q[0])-ox(p[0]);
    let x=px(p[0]),y=(p[1]+.8)*T-(S.still?0:Math.abs(Math.sin(R.pos*2.4+n*1.3))*T*.1),s=.98;
    if(R.over&&R.ball.state==="hug"){x=px(me.u)+(n?1:-1)*T*1.35;y=(me.y+.86)*T-(S.still?0:Math.abs(Math.sin(clock/190+n))*T*.16);}
    if(mine){const k=smooth((R.t-o.off)/520);x=lerp(px(4.3),x,k);y=lerp((o.y+1.78)*T,y,k);s=lerp(1.5,.98,k);}
    A.creature(g,CHASE_FRIENDS[i].l,x,y,T*s,clock+n*300,R.over?(n?-1:1):Math.abs(dx)>.02?Math.sign(dx):S.bot.dir===3?-1:1);
  });
}
function drawRocky(g,dt){
  const {T,clock,still,bot}=S,b=R.beat,run=b&&b.mv,hot=R.flow>=3||D.rush(),look=CHASE_LOOKS[P.look]||CHASE_LOOKS[0];
  me.ct+=dt;if(me.ft>0&&(me.ft-=dt)<=0)me.face=null;
  me.wb+=((run?1:0)-me.wb)*Math.min(1,dt/80);if(run)me.gp=(me.gp+dt/(hot?320:430))%1;
  let dx=0,dy=0;
  if(me.dance){
    me.dance.t+=dt;const e=me.dance.t/STEP;
    if(e>=1){me.dance=null;me.spin=0;bot.face(2);}
    else{const m=move(me.dance.k,e);dx=m.x*T;dy=-m.y*T;if(me.dance.k==="mS")bot.face(Math.floor(e*4+2)%4);}
  }
  const x=px(me.u)+dx,y=(me.y+.5+CC_RIG.FOOT)*T+dy-me.hop*T,s=T*CC_RIG.UNIT*1.34,c={fs:bot.dir===1?1:bot.dir===3?-1:0,dir:bot.dir,turn:1};
  let Q=null,key="idle",bump=0;
  if(me.clip){
    const u=me.ct/me.cd;
    if(u>=1&&me.cd<1e5)me.clip=null;
    else{Q=CC_RIG.pose(me.clip,Math.min(1,u),me.ct,c);key=me.clip;if(key==="bump")bump=c.fs*CC_RIG.nudge(Math.min(1,u))*T;}
  }
  if(!Q){
    if(me.wb>.05){Q=CC_RIG.pose(hot?"run":"walk",0,me.gp*(hot?420:620),c);if(me.wb<.98)Q=CC_RIG.mix(CC_RIG.pose("idle",0,clock,c),Q,me.wb);key="walk";}
    else Q=CC_RIG.pose("idle",0,clock,c);
  }
  if(me.face)Q.expr=me.face;Q.bulb="run";
  g.fillStyle="rgba(10,4,20,.38)";g.beginPath();g.ellipse(x+T*.05,(me.y+.5+CC_RIG.FOOT)*T+T*.04,T*(.36-me.hop*.12),T*.1,0,0,7);g.fill();
  if(run&&!still){
    if(hot&&Math.random()<dt/26)R.parts.push({u:me.u-.3,y:me.y+.35+Math.random()*.4,vx:0,vy:-14,t:0,l:.45,s:T*.07,c:Math.random()<.5?"#ffd66b":"#ff9a3d"});
    if(look.dust&&Math.random()<dt/34)R.parts.push({u:me.u-.32+Math.random()*.2,y:me.y+.1+Math.random()*.55-me.hop,vx:(Math.random()-.5)*16,vy:-10-Math.random()*14,t:0,l:.55+Math.random()*.35,s:T*(.045+Math.random()*.05),c:look.dust[Math.floor(clock/70)%look.dust.length]});
  }
  bot.color=look.c;bot.update(dt,Q);bot.draw(g,bot.blend(Q,key,dt),x+bump,y,s,{t:clock,glow:false,kind:"rocky",wear:{},look:look.rig});
  if(me.face==="dizzy"&&!still)CC_RIG.stars(g,x,y-T*1.02,s,clock,1);
}

/* ---------------- bits in the air ---------------- */
const BITS={rock:["#dfe5f2","#8f9bb8","#ffe27a"],water:["#e0b47e","#bfeaff"],root:["#8fdc6a","#4fae52","#94703f"],door:["#ffe58a","#fff"],ice:["#e9fbff","#9fdcf5"],fire:["#dff4ff","#8fc6ff","#c9c9d6"]};
const rnd=(a,b)=>a+Math.random()*(b-a), bits=(n,f)=>{if(S&&!S.still)for(let i=0;i<n;i++)R.parts.push(f(i));};
const burst=(u,y,cols,n)=>bits(n,i=>({u,y:y-.1,vx:rnd(-115,115),vy:rnd(-210,-60),gr:430,c:cols[i%cols.length],t:0,l:rnd(.4,.85),s:rnd(1.4,3.6)}));
Object.assign(D.ui,{
  far:()=>S&&S.VH-S.ph-S.top<S.T*12.5?1:2,                    // the second one ahead is ten rows down: written only where it is over the keys
  face:d=>{if(S)S.bot.face(d);},
  burst, bits:(u,y,k)=>burst(u-.35,y+.1,BITS[k]||["#fff"],9),
  puff:(u,y,n)=>bits(n,()=>({u:u+rnd(-.25,.25),y,vx:rnd(-25,25),vy:rnd(-32,-12),t:0,l:.4,s:S.T*.06,c:"rgba(240,226,200,.8)"})),
  confetti:y=>bits(46,i=>({u:rnd(0,8),y:y-.6,vx:rnd(-30,30),vy:rnd(-100,-20),gr:150,c:["#ffd66b","#7fe28f","#ff8fb0","#7fc7ff","#c79bff"][i%5],t:-Math.random()*.25,l:rnd(1.5,2.5),s:2.6,sq:1})),
  pop:(x,k)=>{if(!S)return;const was=R.pops.slice(-1);for(const p of was)p.t=Math.max(p.t,1050);R.pops=was.concat({x,k,u:me.u,y:me.y,t:0});}      // one at a time: the one before it goes
});
function specks(g,dt){
  const d=dt/1000,{T}=S,Z=R.parts;
  for(let i=Z.length-1;i>=0;i--){
    const p=Z[i];p.t+=d;if(p.t<0)continue;if(p.t>p.l){Z.splice(i,1);continue;}
    p.vy+=(p.gr||0)*d;p.x=(p.x||0)+p.vx*d;p.dy=(p.dy||0)+p.vy*d;const X=px(p.u)+p.x,Y=p.y*T+T*.5+p.dy;g.globalAlpha=Math.min(1,(1-p.t/p.l)*1.6);
    if(p.pop==="heart"){const s=T*.2*(1+.4*Math.min(1,p.t*3));g.fillStyle="#ff6f9f";g.beginPath();g.moveTo(X,Y+s*.9);g.bezierCurveTo(X-s*1.7,Y-s*.3,X-s*.7,Y-s*1.4,X,Y-s*.5);g.bezierCurveTo(X+s*.7,Y-s*1.4,X+s*1.7,Y-s*.3,X,Y+s*.9);g.fill();}
    else if(p.txt){g.font="700 "+Math.round(T*(.36+.16*p.t))+FONT;g.textAlign="center";g.fillStyle="#fff";g.fillText(p.txt,X,Y);}
    else if(p.sq){g.save();g.translate(X,Y);g.rotate(p.t*7+i);g.fillStyle=p.c;g.fillRect(-p.s,-p.s*.6,p.s*2,p.s*1.2);g.restore();}
    else{g.fillStyle=p.c;g.beginPath();g.arc(X,Y,p.s,0,7);g.fill();}
  }
  g.globalAlpha=1;
}
/* words that go up from him, never under the line on top */
function floats(g,dt){
  const {T}=S;
  for(let i=R.pops.length-1;i>=0;i--){
    const p=R.pops[i];p.t+=dt;if(p.t>1500){R.pops.splice(i,1);continue;}
    const f=Math.round(T*(p.k==="hot"?.62:.5)*back(p.t/260));if(f<4)continue;g.globalAlpha=p.t>1050?1-(p.t-1050)/450:1;g.font="700 "+f+FONT;g.textAlign="center";g.textBaseline="middle";g.direction=he()?"rtl":"ltr";g.lineJoin="round";
    const hw=g.measureText(p.x).width/2+8,X=clamp(px(p.u),hw,S.VW-hw),Y=Math.max((p.y-.75)*T-out3(p.t/900)*T*.75,S.cam+S.top+(R.rule?34:16)+f*.72);g.strokeStyle="rgba(24,10,40,.85)";g.lineWidth=f*.26;g.strokeText(p.x,X,Y);g.fillStyle=p.k==="hot"?"#ffb830":"#c9ffd4";g.fillText(p.x,X,Y);g.globalAlpha=1;
  }
}

/* ---------------- the dark, and what holds it back ---------------- */
const NIGHT=.955;
/* how much light a gate has: all of it while its code is written or runs, less when it is ready and waits, none before that and none after */
const wantLamp=o=>o.done?0:o===R.cur||o===R.focus&&!o.code?1:o.code?.7:0;
function lamps(dt,seen){for(const o of seen)if(o.t==="gate"){const k=wantLamp(o),v=o.lamp||0;if(!v&&k)o.lampT=S.clock;o.lamp=S.still?k:v+(k-v)*(1-Math.exp(-dt/(k>v?110:620)));}}
/* one that comes on flickers first */
const flick=o=>{const t=S.clock-(o.lampT||0);return S.still||t>420?1:t<60?.5:t<120?1:t<190?.25:t<260?.95:t<310?.6:1;};
const GATELAMP=[.12,7.88];
function gateLamps(g,o){const {T}=S,s=T*.78,y=(o.kind==="pick"?o.y+2:o.y)*T-s*1.06;for(const u of GATELAMP)lantern(g,u,y,s,(o.lamp||0)*flick(o)>.3);}
const TINT={water:["90,200,255",.2],ice:["190,240,255",.24],fire:["255,150,60",.5],door:["255,170,210",.1]};      // what glows by itself
function lights(g,seen){
  const {T,VW,VH,D:dpr,clock,cam,still,dark,dg,bot}=S,H=[],X=VW/2,Y=v=>v*T-cam;
  dg.setTransform(1,0,0,1,0,0);dg.globalCompositeOperation="source-over";dg.globalAlpha=1;dg.clearRect(0,0,dark.width,dark.height);dg.fillStyle="rgb(6,4,16)";dg.globalAlpha=NIGHT;dg.fillRect(0,0,dark.width,dark.height);
  dg.setTransform(1/SHADE,0,0,1/SHADE,0,0);dg.globalCompositeOperation="destination-out";
  const lit=(x,y,a,b,o)=>{if(o>.01){dg.globalAlpha=Math.min(1,o);dg.drawImage(POOL,x-a,y-b,a*2,b*2);}};
  for(const o of seen){
    if(o.t==="room"){                                        // a place to rest: warm, and lit from its two lanterns
      const been=o.done||o.first&&R.cur!==o,a=been?.6:o===R.cur?1:.5;
      for(const u of [1.3,6.7]){lit(px(u),Y(o.y+.7),T*3.9,T*2.7,a);H.push([px(u),Y(o.y-.4),T*2.1,"255,190,100",.5*a]);}
      lit(X,Y(o.y+1.4),T*4.4,T*2.2,a*.8);if(o.y<2&&cam<T*2){lit(X,Y(-1.4),T*2.6,T*3.2,1);lit(X,Y(.4),T*3,T*2.2,.9);}
      lit(X,Y(o.y+4.3),T*5.4,T*1.1,been?.4:.12);continue;
    }
    const two=o.kind==="pick",L=(o.lamp||0)*flick(o),y=two?o.y+1:o.y,b=two?2.7:1.75;
    if(L>.01){
      for(const u of GATELAMP){lit(px(u),Y(y+(two?.6:-.1)),T*4.5,T*b,L);H.push([px(u),Y((two?o.y+2:o.y)-.45),T*1.9,"255,190,100",.46*L]);}
      lit(X,Y(y+.12),T*4.6,T*(b-.15),L*.9);if(o.tiles.length>7&&!two)lit(X,Y(y+4.12),T*5.6,T*1.75,L*.95);
    }
    if(o.kind==="num"&&!o.open){lit(px(4),Y(o.y+.42),T*1.5,T*.8,.55);H.push([px(4),Y(o.y+.42),T*1.7,o.big?"255,214,120":"130,255,215",o.big?.34:.26]);}      // its number shines in the dark
    if(L>.2)o.tiles.forEach((q,p)=>{if(q.v!=null&&!q.ok){const s=spot(o,p);H.push([px(s.u),Y(s.y+.5),T*.7,"130,255,215",.2*L]);}});
    if(o.done)for(let q=o.y;q<=o.end;q+=2)lit(X,Y(q+.35),T*5.4,T*1.15,.4);           // where he has been
    for(const q of o.gem)if(!q.got&&R.t>q.t){lit(px(q.u),Y(q.y+.5),T*1.15,T,.85);H.push([px(q.u),Y(q.y+.5),T*.95,"140,215,255",.42]);}
    for(const l of two?[0,1]:[0])(two?laneOf(o,l):o.tiles).forEach((q,p)=>{
      const t=q.ok||q.h&&!q.no?null:TINT[q.k];if(!t)return;
      const s=spot(o,p,l),x=px(s.u),fire=q.k==="fire",k=fire&&!still?1+.08*Math.sin(clock/90+p*2):1;
      lit(x,Y(s.y+.35),T*(fire?1.5:.8)*k,T*(fire?1.35:.7)*k,fire?.8:.3);H.push([x,Y(s.y+.35),T*(fire?1.5:.85)*k,t[0],t[1]]);
    });
  }
  const B=R.ball;if(R.L.ball&&B.state!=="sleep"&&B.state!=="hug"){const p=at(B.d);lit(px(p[0]),Y(p[1]+.25),T*2.1,T*1.7,.9);H.push([px(p[0]),Y(p[1]+.2),T*2.3,"255,150,70",.34]);}
  /* his lamp: a pool of light, and a beam the way he looks */
  const x=px(me.u),y=Y(me.y+.45)-me.hop*T,fl=still?1:1+.02*Math.sin(clock/90)+.015*Math.sin(clock/37),q=T*5.6*fl;
  lit(x,y,T*2.8*fl,T*2.6*fl,1);dg.save();dg.translate(x,y-T*.25);dg.rotate(-(bot.yaw||0));dg.globalAlpha=1;dg.drawImage(BEAM,-q,-q,q*2,q*2);dg.restore();H.push([x,y,T*3,"255,214,150",.3]);
  if(R.over)lit(x,y,T*4.4,T*3.8,1);
  g.setTransform(dpr,0,0,dpr,0,0);g.imageSmoothingEnabled=true;g.drawImage(dark,0,0,VW,VH);
  g.globalCompositeOperation="screen";for(const [hx,hy,r,c,a] of H){if(hy+r<0||hy-r>VH)continue;g.globalAlpha=a*(still?1:.93+.07*Math.sin(clock/280+hx));g.drawImage(glow(c),hx-r,hy-r,r*2,r*2);}g.globalCompositeOperation="source-over";g.globalAlpha=1;
  /* Rolly is near: the top of the screen warms */
  if(B.state==="roll"&&R.door==null&&!R.over){const a=clamp((11-R.pos+B.d)/11,0,1)*.42*(still?1:.8+.2*Math.sin(clock/130));if(a>.02){const k=g.createLinearGradient(0,0,0,VH*.42);k.addColorStop(0,"rgba(255,110,50,"+a+")");k.addColorStop(1,"rgba(255,110,50,0)");g.fillStyle=k;g.fillRect(0,0,VW,VH*.42);}}
}
/* small lights that live in the rock, and now and then somebody who looks out of it.
   They shut their eyes when his light comes close */
const WORM=["170,235,255","160,200,255","170,255,214","190,236,255","240,170,255","255,190,120","255,226,150","190,255,150"];
const wormOf=s=>WORM[s%WORM.length];
const spark=(g,c,x,y,r,a)=>{g.globalCompositeOperation="screen";g.globalAlpha=a*.6;g.drawImage(glow(c),x-r*8,y-r*8,r*16,r*16);g.globalCompositeOperation="source-over";g.globalAlpha=a;g.fillStyle="rgb("+c+")";g.beginPath();g.arc(x,y,r,0,7);g.fill();g.globalAlpha=1;};
function worms(g,y0,y1){
  const {T,clock,still}=S,lx=me.u,ly=me.y,h2=A.h2;
  for(let y=y0;y<=y1;y++){
    const c=wormOf((secOf(y)||R.secs[0]).s);
    for(let x=-1;x<=W;x++){
      if(openAt(x,y)||openAt(x,y+1)&&h2(x,y,31)<.7)continue;const h=h2(x*7,y,33);if(h>=.2)continue;
      const t=still?.7:.45+.45*Math.sin(clock/(700+h*3000)+h*90);if(t>.05)spark(g,c,(x+M+.15+h2(x,y,34)*.7)*T,(y+.1+h2(x,y,35)*.8)*T,T*(.022+h2(x,y,36)*.03),t);
    }
    if(h2(1,y,41)<.1&&!openAt(4,y)&&!openAt(4,y-1)){
      const u=.2+Math.floor(h2(2,y,42)*8),X=px(u),Y=(y+.35)*T,b=still?1:(clock/1000+h2(3,y,43)*9)%5.2,o=clamp((Math.hypot(u-lx,y-ly)-3.4)/1.2,0,1)*(b<.16?Math.abs(b-.08)/.08:1);
      if(o>.04){const ex=clamp((lx-u)*.02,-.03,.03)*T*side(),ey=clamp((ly-y)*.02,-.03,.03)*T;for(const e of [-1,1]){g.fillStyle="#ffe9a0";g.beginPath();g.ellipse(X+e*T*.13,Y,T*.085,T*.1*o,0,0,7);g.fill();if(o>.4){g.fillStyle="#1a1030";g.beginPath();g.ellipse(X+e*T*.13+ex,Y+ey,T*.04,T*.055*o,0,0,7);g.fill();}}}
    }
  }
}
/* dust, where his lamp shines on it */
const MOTES=Array.from({length:16},(_,i)=>({a:i*2.4,r:.6+A.h2(i,1,1)*2.4,p:A.h2(i,2,1)*7}));
function motes(g){
  if(S.still)return;const {T,clock}=S;g.fillStyle="#fff1cf";
  for(const m of MOTES){const a=m.a+clock/9000;g.globalAlpha=.16+.16*Math.sin(clock/700+m.p*3);g.beginPath();g.arc(px(me.u)+Math.cos(a)*m.r*T,(me.y+.4)*T+Math.sin(a*1.3+m.p)*m.r*T*.8,T*.03,0,7);g.fill();}g.globalAlpha=1;
}

/* ---------------- home: the same cave, and who lives in it ----------------
   One shaft down the side it is read from, a room of three rows for every station
   beside it, and the same dark: the way in is lit, and every station he has been to
   has its lantern on. A band is painted once; only the first room is alive. */
const BAND=3;
const hall=(x,y)=>{if(x<0||x>8)return false;const u=ox(x),s=Math.floor(y/BAND),r=((y%BAND)+BAND)%BAND;return y<0?u===0&&y>-4:u===0||s<=CHASE_SECRET&&r>0;};
function band(s,next){
  const {T,VW}=S,h=BAND*T,c=V.paint(hall,s*BAND,BAND,A.look(Math.max(0,s)),T,S.D,s+77),g=c.getContext("2d"),d=document.createElement("canvas"),q=d.getContext("2d"),H=[];
  d.width=Math.ceil(VW/3);d.height=Math.ceil(h/3);q.fillStyle="rgb(6,4,16)";q.globalAlpha=.94;q.fillRect(0,0,d.width,d.height);q.setTransform(d.width/VW,0,0,d.height/h,0,0);q.globalCompositeOperation="destination-out";
  const lit=(x,y,a,b,o)=>{q.globalAlpha=o;q.drawImage(POOL,x-a,y-b,a*2,b*2);};
  for(let j=s-1;j<=s+1;j++){                                 // a light does not stop where a band does
    const y=(j-s)*h,i=chaseFriendAt(j),met=j===CHASE_SECRET?P.secret:i>=0&&has(i);
    if(j===0){for(const [u,b] of [[2,2.6],[5.6,2.7]]){lit(px(u),y+T*1.55,T*4.6,T*b,1);H.push([px(u),y+T*.5,T*3.2,"255,200,110",.36]);}continue;}
    if(j<0||j>CHASE_SECRET)continue;
    lit(px(0),y+T*1.5,T*1.2,T*1.9,met?.75:.32);
    if(met){lit(px(1.7),y+T*1.75,T*3,T*1.75,1);lit(px(5),y+T*1.8,T*4,T*1.5,.5);H.push([px(1.7),y+T*1.1,T*2.2,"255,200,110",.42]);}
    else if(j===next){lit(px(1.7),y+T*1.8,T*2.5,T*1.4,.62);H.push([px(1.7),y+T*1.6,T*1.8,"150,130,255",.3]);}
    else lit(px(1.7),y+T*1.8,T*2,T*1.2,.3);
  }
  const k=c.width/VW;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.imageSmoothingEnabled=true;g.drawImage(d,0,0,c.width,c.height);g.setTransform(k,0,0,k,0,0);
  for(const [x,y,r,col,a] of H)shine(g,col,x,y,r,a);
  const col=wormOf(Math.max(0,s)),h2=A.h2;for(let i=0;i<9;i++){const y=T*.4+h2(i,s,52)*(h-T*.8);if(s===0&&y>T*.6)continue;spark(g,col,h2(i,s,51)*VW,y,T*(.022+h2(i,s,53)*.026),.85);}
  c.style.width=VW+"px";c.style.height=h+.7+"px";return c;
}
/* Rocky and Rolly in the first room. The picture is one and a half bands tall: they stand taller than it */
function firstRoom(c){
  const {T,D:dpr,VW,still}=S,g=c.getContext("2d"),t=still?0:S.clock,a=VW*dpr,b=BAND*T*dpr*1.5;
  if(c.width!==Math.round(a)){c.width=Math.round(a);c.height=Math.round(b);c.style.width=VW+"px";c.style.height=BAND*T*1.5+"px";}
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,VW,T*BAND*1.5);g.translate(0,1.5*T);
  const x=px(5.6),y=T*1.55,r=T*1.28,d=side();shadow(g,x,y+r*.94,r*.96);V.rolly(g,x,y,r,0,{sit:1,mood:"sleep",t});
  for(let i=0;i<3;i++){const q=(t/2600+i/3)%1;g.globalAlpha=Math.sin(q*Math.PI);text(g,he()?"ח":"z",x-d*T*(1+q*.8),y-r*.6-q*T*.9,Math.round(T*(.3+q*.3)),"#fff");}g.globalAlpha=1;
  const Q=CC_RIG.pose(Math.floor(t/3400)%3===1?"wave":"idle",(t/1700)%1,t,{fs:0,dir:2}),X=px(2),l=CHASE_LOOKS[P.look]||CHASE_LOOKS[0];Q.bulb="run";
  g.fillStyle="rgba(10,4,20,.38)";g.beginPath();g.ellipse(X,T*2.66,T*.42,T*.12,0,0,7);g.fill();CC_RIG.drawStill(g,X,T*2.62,T*CC_RIG.UNIT*1.5,CC_RIG.DIRYAW[2],l.c,Q,{t,glow:false,kind:"rocky",wear:{},look:l.rig});
}
return {open,close,size,fresh,frame,ahead,aim,snap,boardAt,slotOf,px,out3,band,firstRoom,BAND,get s(){return S;}};
})();
