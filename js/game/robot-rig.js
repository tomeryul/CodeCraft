/* The robot, drawn — one rig for every place the game shows a robot: the
   world, the challenge boards, the 3D board's billboard, the Style preview
   and the wear maker. design/robot-character.html is the character sheet
   it came from and design/robot-options.html the style that was chosen
   ("soft"): the map has no outlines, so neither does the robot; its limbs
   are the team colour, darkened, as the old robot's were; the shadow is
   the map's own soft one.

   It is a painter in rig units. The robot is about 109 units tall with its
   antenna, the ground is y=0 and up is negative; a caller hands it a ground
   point and a scale.

   Pseudo-3D, not 3D. The body turns on a yaw angle (0 faces us, PI/2 faces
   right), the head on its own yaw so it can get there first, and every part
   is placed on the round surface it belongs to and drawn in depth order.
   The face is stylised on purpose: in profile the screen stays on the head
   instead of sliding off its edge, so the eyes never disappear.

   A pose is a flat object of numbers (P0). An animation is a function of
   time that writes one; two poses blend by mixing the numbers. Bot holds the
   only state — the yaw springs, the head's lag, the antenna spring, the
   blink and the expression swap — so a caller that wants a still picture
   uses drawStill(), which has none. Everything is inside this closure; the
   one name it adds to the page is CC_RIG. */
(function(){
'use strict';
const TAU=Math.PI*2, PI=Math.PI, HP=Math.PI/2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const seg=(t,a,b)=>clamp((t-a)/(b-a),0,1);
const sm=(a,b,t)=>{t=seg(t,a,b);return t*t*(3-2*t);};
const wrapA=a=>{a=(a+PI)%TAU;if(a<0)a+=TAU;return a-PI;};
const hn=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);};
const vn=x=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return lerp(hn(i),hn(i+1),u)*2-1;};
const E={io:t=>.5-.5*Math.cos(PI*t),o2:t=>1-(1-t)*(1-t),o3:t=>1-Math.pow(1-t,3),i2:t=>t*t,i3:t=>t*t*t,
  back:t=>{const c1=1.7,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2);}};
/* keyframes: [[t,v],[t,v,ease],...] — an ease belongs to the segment that
   ENDS at its key */
function K(t,k){
  if(t<=k[0][0])return k[0][1];
  for(let i=1;i<k.length;i++){if(t<=k[i][0]){const a=k[i-1],b=k[i],u=(t-a[0])/((b[0]-a[0])||1);return a[1]+(b[1]-a[1])*(b[2]||E.io)(u);}}
  return k[k.length-1][1];
}

/* ---------------------------------------------------------------- colour */
function hexRgb(h){h=String(h).replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16)||0;return[n>>16&255,n>>8&255,n&255];}
function shade(h,a){const c=hexRgb(h),t=a<0?0:255,p=Math.abs(a);return'rgb('+c.map(v=>Math.round(v+(t-v)*p)).join(',')+')';}
const PALC={};
/* The sprites of this world are flat and two-toned, and the second tone is
   not the first with black in it: going down it turns a little toward blue
   (yellow to orange, green to teal), going up a little away from it. That
   is how the icon's robot is shaded — a lemon face over an orange band —
   and tone() gets those two from the one team colour. dh is degrees of
   hue (+ toward blue, - away), dl is lightness, ks scales saturation. */
function hsl3(c){const [r,g,b]=hexRgb(c).map(v=>v/255), mx=Math.max(r,g,b), mn=Math.min(r,g,b), l=(mx+mn)/2;let h=0,s=0;
  if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=(mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4)*60;}
  return[h,s,l];}
function tone(c,dh,dl,ks){
  let [h,s,l]=hsl3(c);
  const d=((250-h+540)%360)-180;               // the shorter way round to blue
  h=(h+(dh>0?Math.sign(d)*Math.min(Math.abs(d),dh):Math.sign(d||1)*dh)+360)%360;
  s=clamp(s*(ks==null?1:ks),0,1);l=clamp(l+(dl||0),0,1);
  const C=(1-Math.abs(2*l-1))*s, X=C*(1-Math.abs((h/60)%2-1)), m=l-C/2;
  const q=h<60?[C,X,0]:h<120?[X,C,0]:h<180?[0,C,X]:h<240?[0,X,C]:h<300?[X,0,C]:[C,0,X];
  return'rgb('+q.map(v=>Math.round((v+m)*255)).join(',')+')';
}
/* the yellow team is the canvas's Robo, exactly */
const ROBO={face:'#ffc530',shade:'#ec961a',hi:'#ffe590'};
function PAL(c){
  if(PALC[c])return PALC[c];
  if(String(c).toLowerCase()==='#ffb830')return PALC[c]={base:c,face:ROBO.face,shade:ROBO.shade,hi:ROBO.hi,lo:ROBO.shade,
    dk:tone(c,9,-.13,.9),limb:tone(c,12,-.19,.78),boot:tone(c,14,-.25,.78)};
  if(Object.keys(PALC).length>64)for(const k in PALC)delete PALC[k];
  /* face: the lit top of the head; lo: its band and the body under it;
     limb and boot: the arms, legs and feet, the darkest tone; hi: the one
     light on the head */
  /* face: the shell, the team colour itself; shade: its far side, its
     underside and the rim round the screen; hi: the one light on top;
     earIn: the middle of an ear */
  return PALC[c]={base:c,face:c,shade:tone(c,5,-.11),hi:tone(c,-8,.17),lo:tone(c,5,-.11),dk:tone(c,9,-.13,.9),
    limb:tone(c,12,-.19,.78),boot:tone(c,14,-.25,.78)};
}
/* the parts every robot shares, whatever its team colour: the dark of its
   ears, wrists, legs and antenna, the screen, the hands */
const NAVY='#35325e', SOLE='#6e6c9c', SCREEN='#171a44', SCREEN_HI='#262a5e', EAR_IN='#ffe590',
  MITT='#f3f4fc', MITT_LO='#c3c7e2', EYE='#a8f8ff', EYE_GLOW='rgba(70,215,255,.3)', EYE_GLINT='#f2feff';
/* the canvas draws Robo with a head 116 wide; this rig's head is 64 */
const CS=64/116, C=v=>v*CS;
/* the game's directions: 0 up (back to us), 1 right, 2 down (facing us), 3 left */
const DIRYAW=[PI,HP,0,-HP];
const KZ=.5; // ground depth to screen y: the camera looks down a little
/* the body plan, feet at 0. There is no body: the head is the robot — a
   shell in the team colour holding the original robot's screen face — on
   two short dark legs, with two white hands floating beside it and the
   light on an antenna. The clips move the legs and the hands exactly as
   they moved the feet and the hands of the limbs that used to join them.
   (It is also the square the hats, outfits and shoes were first drawn on
   — see WEAR_S.) */
const ANK=-5, HIP=-9, SH_Y=-33.5, H_BOT=-5.5, H_H=50.8, H_TOP=H_BOT-H_H;
const ARM1=7.5, ARM2=7.5, ANT=13;
/* the clips were keyed on a body with legs; these bring their squats,
   strides, steps and leans down to a head on two short legs */
const KC=.5, KS=.55, KF=.7, KL=.6;
function rr(g,x,y,w,h,r){r=Math.max(0,Math.min(r,Math.abs(w)/2,Math.abs(h)/2));g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);g.lineTo(x+r,y+h);g.quadraticCurveTo(x,y+h,x,y+h-r);g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath();}
function limb(g,pts,w,col,hi){
  g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(pts[0].x,pts[0].y);
  for(let i=1;i<pts.length;i++)g.lineTo(pts[i].x,pts[i].y);
  g.strokeStyle=col;g.lineWidth=w;g.stroke();
  if(hi){g.save();g.translate(-.7,-.9);g.strokeStyle=hi;g.lineWidth=w*.3;g.globalAlpha*=.55;g.stroke();g.restore();}
}
function feat(a){a=wrapA(a);const c=Math.cos(a),A=Math.abs(a);const u=A<=HP?Math.sin(a):Math.sign(a)*(1+(A-HP)/HP*.9);return{u,c,vis:sm(-.62,-.12,c)};}

/* ---------------------------------------------------------------- faces */
const EXP={
  neutral:{e:'cap',w:8.5,h:12,m:'smile',mw:8},
  happy:{e:'arc',w:10,h:9,m:'open',mw:9,blush:1},
  focus:{e:'cap',w:9,h:11,lid:.36,tilt:.5,m:'flat',mw:6},
  determined:{e:'cap',w:9,h:11,lid:.3,tilt:.45,m:'smile',mw:8},
  grit:{e:'chev',w:8,h:9,m:'grit',mw:11},
  surprised:{e:'round',w:11,h:11,m:'o',mw:4.5},
  think:{e:'cap',w:8.5,h:12,lidR:.45,m:'side',mw:6},
  wait:{e:'cap',w:8.5,h:12,lid:.3,m:'bar',mw:15},
  talk:{e:'cap',w:8.5,h:12,m:'eq',mw:11},
  dizzy:{e:'spiral',w:10,h:10,m:'wave',mw:10},
  error:{e:'x',w:9,h:9,m:'zig',mw:10,tint:'red'},
  tired:{e:'cap',w:8.5,h:11,lid:.5,tilt:-.2,m:'flat',mw:5,dim:.8},
  yawn:{e:'line',w:9,h:6,m:'yawn',mw:7,dim:.8},
  sleep:{e:'line',w:9,h:6,m:'small',mw:5,dim:.55},
  sad:{e:'cap',w:8.5,h:11,lid:.3,tilt:-.6,m:'frown',mw:8},
  love:{e:'heart',w:11,h:10,m:'open',mw:9,blush:1,col:'#ff95c8',glow:'rgba(255,110,190,.9)'},
  coin:{e:'coin',w:10,h:10,m:'open',mw:9,col:'#ffd34a',glow:'rgba(255,200,60,.9)'},
  scan:{e:'cap',w:10,h:5,m:'flat',mw:6},
  wink:{e:['cap','arc'],w:8.5,h:12,m:'smile',mw:9,blush:1}
};

/* ---------------------------------------------------------------- pose */
const NUMK=['x','fwd','lift','sx','sy','roll','lean','crouch','bob','yawAdd','headYaw','headTilt','headNod','headY',
  'lP','lR','lE','lX','lW','lG','rP','rR','rE','rX','rW','rG','fLz','fLy','fLp','fRz','fRy','fRp',
  'ant','lookX','lookY','blink','screen','energy','packScale','packFill','glow','vis','bucketTilt','bucketFill','talk','prog','scan',
  'carryS','carryY','glitch','gp','packB'];
function P0(){return{x:0,fwd:0,lift:0,sx:1,sy:1,roll:0,lean:0,crouch:0,bob:0,yawAdd:0,headYaw:0,headTilt:0,headNod:0,headY:0,
  lP:.06,lR:.13,lE:.28,lX:-.06,lW:-.4,lG:0,rP:.06,rR:.13,rE:.28,rX:-.06,rW:-.4,rG:0,
  fLz:0,fLy:0,fLp:0,fRz:0,fRy:0,fRp:0,ant:0,lookX:0,lookY:0,blink:0,screen:1,energy:.8,packScale:1,packFill:.35,glow:0,vis:1,
  bucketTilt:0,bucketFill:0,talk:0,prog:0,scan:-1,carryS:1,carryY:0,glitch:0,gp:0,packB:0,
  expr:'neutral',bulb:'idle',tool:null,carry:null,carryHand:'both',charge:false,packFull:false,point:false,moving:false};}
function mixPose(A,B,w){
  const R=Object.assign({},w<.5?A:B);
  for(const k of NUMK){const a=A[k];let b=B[k];if(k==='yawAdd'||k==='headYaw')b=a+wrapA(b-a);R[k]=a+(b-a)*w;}
  return R;
}
function breathe(P,ms,k,per){k=k==null?1:k;per=per||2600;const b=Math.sin(ms/per*TAU);P.bob+=-.9*b*k;P.sy*=1+.012*b*k;P.sx*=1-.008*b*k;P.lR+=.025*b*k;P.rR+=.025*b*k;return b;}

/* ---------------------------------------------------------------- the robot */
/* a shop hat: where on the top it sits (left of the antenna), how far it
   slides back when the head is side on, and its slant (outward) */
const HAT_X=-16, HAT_BACK=14, HAT_TILT=-.22, HAT_REST={a:0,l:0,v:0};
/* ---------------------------------------------------------------- the family
   The canvas "משפחת הרובוטים החדשה" draws six robots at ONE scale (its
   family line-up), so every number below is the canvas's own, times CS,
   exactly as Robo's are. They share Robo's face, mitts and every clip; what
   tells them apart is the shell, what sits on it, where the light is, and
   what they stand on — "the hat, the tool and the way it moves".
     w,d      half the shell's width face on, and seen from the side
     top,bot  the shell's top and bottom; r its corners; round a shape that
              is not a box (Tipi's drop, Zoom's ball); lit how far the lit
              face is moved inside it
     scr      the screen: centre, size, corners, rim. face: the eyes' size
              against Robo's, their height and the mouth's from the screen's
              middle, and how far apart they are
     leg      the stub or boot each foot is; feet anything else they stand on
     arm      where the mitts float, against Robo's; rest the tool held at rest
     light    the light's size; tall how tall it stands, to the top of the
              light's halo (name tags, the tap); sack where a full bag rides
     wear     the slots it takes: a type is known by its own headgear and its
              feet, so a beanie takes no top hat and a track no shoe */
const KIND={
  robo:{w:58,d:49,top:-102,bot:-10,r:32,lit:[-7,-8],
    scr:{x:-4,y:-56,w:84,h:54,r:21,rim:4,rr:25},face:{ew:1,eh:1,ey:-6,my:14,sp:.226},
    leg:{x:18,w:22,h:14,r:6,col:NAVY,sole:SOLE},arm:{x:1,y:0},light:1,tall:80,sack:-102,
    shadow:[48,9],wear:{hat:1,outfit:1,shoes:1}},
  timber:{w:55,d:46,top:-96,bot:-10,r:30,lit:[-7,-8],
    scr:{x:-3,y:-35,w:80,h:40,r:17,rim:4,rr:21},face:{ew:.875,eh:.75,ey:-5,my:13,sp:.226},
    leg:{x:18.5,w:25,h:16,r:7,col:'#8A5324',sole:'#5B3516'},arm:{x:.96,y:3},rest:'axe',light:1.05,tall:80,sack:-118,
    shadow:[46,9],wear:{outfit:1,shoes:1}},
  rocky:{w:61,d:50,top:-94,bot:-18,r:18,lit:[-7,-9],
    scr:{x:-4,y:-53,w:90,h:36,r:15,rim:4,rr:19},face:{ew:1.125,eh:.5,ey:-4,my:11,sp:.233},
    feet:'tracks',arm:{x:1.04,y:-7},rest:'pick',light:1.05,tall:80,sack:-132,
    shadow:[56,9],wear:{outfit:1}},
  tipi:{w:48,d:48,top:-138,bot:-2,round:'drop',lit:[-7,-7],
    scr:{x:-2,y:-54,w:60,h:60,round:1},face:{ew:.875,eh:.75,ey:-5,my:14.5,sp:.2},
    feet:'ring',arm:{x:.83,y:-13},light:.95,tall:86,sack:-120,
    shadow:null,wear:{}},
  sabli:{w:66,d:30,top:-84,bot:-16,r:15,lit:[-7,-8],
    scr:{x:-4,y:-41,w:80,h:32,r:14,rim:4,rr:18},face:{ew:.875,eh:.58,ey:-4,my:10.5,sp:.225},
    feet:'wheels',arm:{x:1.12,y:-13},light:.95,tall:74,sack:-112,
    shadow:[64,10],wear:{outfit:1}},
  zoom:{w:40,d:40,top:-120,bot:-40,round:'ball',lit:[-6,-7],hover:16,
    scr:{x:-3,y:-86.5,w:60,h:35,r:17,goggles:1},face:{ew:.75,eh:.625,ey:-4.5,my:8.5,sp:.2},
    feet:'hover',arm:{x:.7,y:-30},light:.84,tall:94,sack:-140,
    shadow:[26,5],wear:{}}
};
const kindOf=k=>KIND[k]||KIND.robo;
/* the shell's outline, grown by d and moved by (dx,dy): a box with round
   corners, or the canvas's own drop and ball */
function shellPath(g,K,hw,top,H,rad,d,dx,dy){
  if(K.round==='ball'){g.beginPath();g.arc(dx,top+H/2+dy,hw+d,0,TAU);return;}
  if(K.round==='drop'){
    const s=(hw+d)/C(48), cy=C(-60), Q=(x,y)=>[dx+C(x)*s,dy+cy+(C(y)-cy)*s];
    g.beginPath();g.moveTo(...Q(-8,-138));g.bezierCurveTo(...Q(2,-112),...Q(48,-92),...Q(48,-50));
    const c=Q(0,-50);g.arc(c[0],c[1],C(48)*s,0,PI,false);
    g.bezierCurveTo(...Q(-48,-88),...Q(-20,-108),...Q(-8,-138));g.closePath();return;}
  rr(g,-hw-d+dx,top-d+dy,hw*2+d*2,H+d*2,rad+d);
}
const WEAR_S=34.56; // the body square the hats, outfits and capes were drawn on (TILE*.72 at TILE 48)
class Bot{
  constructor(color,dir){
    dir=dir==null?2:dir;
    this.color=color;this.dir=dir;this.yaw=DIRYAW[dir];this.hyaw=this.yaw;this.yv=0;this.hv=0;this.lock=false;
    this.hp=0;this.hpv=0;this.hlag=0;
    this.tip=null;this.tipv={x:0,y:0};this.base=null;this.ant={x:0,y:-ANT};
    this.blinkIn=900+Math.random()*2600;this.blinkT=-1;this.dbl=false;this.bv=0;
    this.expr='neutral';this.exprNext=null;this.swapT=-1;this.swapK=1;this.anchors={};
    this.last=null;this.key=null;this.from=null;this.bt=1;
  }
  face(d,snap){this.dir=d&3;if(snap){this.yaw=this.hyaw=DIRYAW[this.dir];this.yv=this.hv=0;}}
  setYaw(a){this.lock=true;this.yaw=this.hyaw=a;}
  /* a new kind of pose fades in over 150ms from wherever the robot is */
  blend(P,key,dt){
    if(key!==this.key){if(this.last){this.from=this.last;this.bt=0;}this.key=key;}
    if(this.from&&this.bt<1){this.bt=Math.min(1,this.bt+dt/150);P=mixPose(this.from,P,E.io(this.bt));if(this.bt>=1)this.from=null;}
    this.last=P;return P;
  }
  update(dt,P){
    const steps=dt>20?2:1, h=Math.min(dt,60)/1000/steps;
    for(let s=0;s<steps;s++){
      if(!this.lock){
        const tb=this.yaw+wrapA(DIRYAW[this.dir]-this.yaw), th=this.hyaw+wrapA(DIRYAW[this.dir]-this.hyaw);
        this.yv+=(150*(tb-this.yaw)-16*this.yv)*h;this.yaw+=this.yv*h;   // the body: a little overshoot
        this.hv+=(380*(th-this.hyaw)-29*this.hv)*h;this.hyaw+=this.hv*h; // the head gets there first
      }
      const by=P.bob+P.crouch*KC-P.lift;
      this.hpv+=(320*(by-this.hp)-24*this.hpv)*h;this.hp+=this.hpv*h;
      this.hlag=clamp(this.hp-by,-4,4)*.85;
    }
    /* the antenna tip is a damped spring chasing its base, so it trails
       every step, hop and turn */
    const ah=this.hyaw+P.yawAdd+P.headYaw;
    const bx=P.x-Math.sin(ah)*3, byy=H_TOP+P.bob+P.crouch*KC-P.lift+this.hlag+P.headY;
    const rest=this.restOf(P);
    if(!this.base){this.base={x:bx,y:byy};this.tip={x:bx+rest.x,y:byy+rest.y};}
    const hs=Math.max(1e-3,Math.min(dt,60)/1000);
    const bvx=(bx-this.base.x)/hs, bvy=(byy-this.base.y)/hs;
    this.base={x:bx,y:byy};
    if(dt>0){const sub=4, hh=hs/sub;
      for(let s=0;s<sub;s++){
        const tx=bx+rest.x, ty=byy+rest.y;
        this.tipv.x+=(-240*(this.tip.x-tx)-8*(this.tipv.x-bvx))*hh;
        this.tipv.y+=(-240*(this.tip.y-ty)-8*(this.tipv.y-bvy))*hh;
        this.tip.x+=this.tipv.x*hh;this.tip.y+=this.tipv.y*hh;
      }}
    let ox=this.tip.x-bx, oy=this.tip.y-byy;
    const dx=ox-rest.x, dy=oy-rest.y, dl=Math.hypot(dx,dy);
    if(dl>7){ox=rest.x+dx/dl*7;oy=rest.y+dy/dl*7;this.tip.x=bx+ox;this.tip.y=byy+oy;}
    this.ant={x:ox,y:oy};
    /* The hat has a spring of its own on the same push, heavier and slower
       than the antenna's, so the two never move as one: it tips against the
       way the head moves, lifts a little when the head drops, and settles. */
    if(!this.hatQ){this.hatQ={x:bx,y:byy};this.hatQv={x:0,y:0};}
    if(dt>0){const sub=4, hh=hs/sub;
      for(let s=0;s<sub;s++){
        this.hatQv.x+=(-130*(this.hatQ.x-bx)-6*(this.hatQv.x-bvx))*hh;
        this.hatQv.y+=(-190*(this.hatQ.y-byy)-7*(this.hatQv.y-bvy))*hh;
        this.hatQ.x+=this.hatQv.x*hh;this.hatQ.y+=this.hatQv.y*hh;
      }}
    let qx=this.hatQ.x-bx, qy=this.hatQ.y-byy;const ql=Math.hypot(qx,qy);
    if(ql>4){qx*=4/ql;qy*=4/ql;this.hatQ.x=bx+qx;this.hatQ.y=byy+qy;}
    /* lifting, it also rocks a little outward: walking, the hat hops and sways */
    this.hatS={a:clamp(qx*.07-qy*.05,-.3,.3),l:clamp(-qy*.85,-1,2.4),v:clamp((this.hatQv.x-bvx)*.004,-1,1)};
    // blinking, with the odd double blink
    this.blinkIn-=dt;
    if(this.blinkIn<0&&this.blinkT<0){this.blinkT=0;this.blinkIn=2300+Math.random()*2700;this.dbl=Math.random()<.2;}
    if(this.blinkT>=0){this.blinkT+=dt;const D=this.dbl?300:150;if(this.blinkT>D){this.blinkT=-1;this.bv=0;}else this.bv=Math.sin(PI*(this.blinkT%150)/150);}
    // an expression change hides behind a quick squint
    const want=P.expr||'neutral', cur=this.exprNext||this.expr;
    if(want!==cur){this.exprNext=want;this.swapT=0;}
    if(this.swapT>=0){this.swapT+=dt;if(this.swapT>55&&this.exprNext){this.expr=this.exprNext;this.exprNext=null;}
      if(this.swapT>120){this.swapT=-1;this.swapK=1;}else this.swapK=1-.85*Math.sin(PI*this.swapT/120);}
  }
  restOf(P){const a=P.ant+P.headTilt+P.roll;return{x:Math.sin(a)*ANT,y:-Math.cos(a)*ANT+(P.ant?Math.abs(Math.sin(P.ant))*2:0)};}
  /* o: {t, wear:{hat,outfit,shoes}, small, glow, noShadow, look:{h,top}: Rocky's
     helmet in the Deep}. X,Y is the ground
     point and s the size of one rig unit, both in the caller's space. */
  draw(g,P,X,Y,s,o){
    o=o||{};
    const m0=g.getTransform(), dev=Math.hypot(m0.a,m0.b)*s, inv=m0.inverse();
    const small=o.small!=null?o.small:dev<1.25, t=o.t||0;
    const a=this.yaw+P.yawAdd, ah=this.hyaw+P.yawAdd+P.headYaw, ca=Math.cos(a), sa=Math.sin(a);
    const anc=this.anchors, pal=PAL(this.color);
    /* anchors come back in the caller's own space, whatever the rig did to
       the transform on the way */
    const AP=(x,y)=>{const m=g.getTransform();const px=m.a*x+m.c*y+m.e, py=m.b*x+m.d*y+m.f;return{x:inv.a*px+inv.c*py+inv.e,y:inv.b*px+inv.d*py+inv.f};};
    /* which of the family this is, and only what that one can wear */
    const Kd=kindOf(o.kind), w0=o.wear||{}, KW=Kd.wear;
    this.ctx={pal,small,t,AP,glow:false,s,dev,kind:Kd,look:o.look||null,
      wear:{hat:KW.hat?w0.hat:null,outfit:KW.outfit?w0.outfit:null,shoes:KW.shoes?w0.shoes:null}};
    g.save();g.translate(X,Y);g.scale(s,s);
    const lf=Math.max(0,P.lift)+(Kd.hover?C(Kd.hover):0), sh=1-clamp(lf/100,0,.6);
    // the map's own soft shadow — or Tipi's own puddle, which it floats in
    if(!o.noShadow&&P.vis>0){
      if(Kd.feet==='ring')this.puddle(g,P);
      else{const S=Kd.shadow;g.fillStyle='rgba(20,40,20,'+(.2*sh*Math.min(1,P.vis*1.5)).toFixed(3)+')';g.beginPath();g.ellipse(0,C(3),Math.max(1,C(S[0])*sh*Math.min(1.3,P.sx)),Math.max(1,C(S[1])*sh),0,0,TAU);g.fill();}}
    if(P.vis<=.001){anc.valid=false;g.restore();return;}
    g.rotate(P.roll);g.scale(Math.max(.01,P.sx),Math.max(.01,P.sy));g.translate(0,-P.lift);
    anc.ground=AP(0,0);
    const gm=g.getTransform();
    const bodyY=P.bob+P.crouch*KC;
    const W=this.ctx.wear, CW=window.CC_WEAR, cape=W.outfit&&CW&&CW.backs&&CW.backs[W.outfit];
    /* in a pair of shoes the shoes are the feet, and the head stands on them;
       Zoom is always in the air, and Tipi rides its ring on the swell */
    let up=W.shoes&&CW&&CW.shoes&&CW.shoes[W.shoes]?CW.shoeUp:0;
    if(Kd.hover)up+=C(Kd.hover)+Math.sin(t/260)*1.1;
    if(Kd.feet==='ring')up+=Math.sin(t/520)*.6;
    const upper=()=>{g.translate(0,bodyY-up);g.translate(0,HIP);g.rotate(P.lean*KL*sa);g.scale(1,1-.1*Math.abs(P.lean*KL*ca));g.translate(0,-HIP);};
    // a cape seen from the front hangs behind everything, legs included
    if(cape&&ca>.2){g.save();upper();this.cape(g,a,P);g.restore();}
    if(!Kd.feet){
      const lx=C(Kd.leg.x), legs=[-1,1].map(sd=>({sd,x:sd*lx*ca,d:-sd*lx*sa}));
      legs.sort((p,q)=>p.d-q.d);
      for(const L of legs)this.leg(g,L,P,a,bodyY);
    }else if(Kd.feet==='tracks')this.tracks(g,P,a);
    g.save();upper();
    const swap=sa>.15; // facing right, the near arm is the left one: it does the work
    const arms=[-1,1].map(sd=>this.armPts(sd,a,P,(sd>0)!==swap));
    const parts=[{d:.2,i:2,f:()=>this.head(g,ah,P)}];   // the head is all there is: no torso, no pack
    /* in front of the head: Tipi's ring floats with it, Sabli's wheels stay on the ground */
    if(Kd.feet==='ring')parts.push({d:.21,i:2,f:()=>this.ring(g,ah,P)});
    if(Kd.feet==='wheels')parts.push({d:.21,i:2,f:()=>{g.save();g.setTransform(gm);this.wheels(g,a,P);g.restore();}});
    if(cape&&ca<=.2)parts.push({d:-ca*30-2,i:1,f:()=>this.cape(g,a,P)});
    for(const A of arms)parts.push({d:A.d,i:3,f:()=>this.arm(g,A,P)});
    if(P.carry&&P.carryHand==='both')parts.push({d:Math.max(arms[0].d,arms[1].d)+1,i:4,f:()=>{
      const x=(arms[0].H.x+arms[1].H.x)/2+sa*15, y=Math.max((arms[0].H.y+arms[1].H.y)/2+3,H_BOT-5.5)+P.carryY;
      drawItem(g,P.carry,x,y,P.carryS*.85,t);anc.carry=AP(x,y);}});
    parts.sort((p,q)=>p.d-q.d||p.i-q.i);
    for(const p of parts)p.f();
    /* what used to be on a body is on the head: things are tossed in over its
       top, and its middle stands in for a chest */
    anc.chest=AP(0,H_BOT-12);anc.battery=AP(0,H_BOT-9);anc.packTop=AP(-sa*18,H_TOP+4);anc.packC=AP(-sa*18,H_TOP+H_H/2);
    g.restore();g.restore();anc.valid=true;
  }
  cape(g,a,P){
    const K=this.ctx.kind, ca=Math.cos(a), sa=Math.sin(a), hw=Math.hypot(C(K.w)*ca,C(K.d)*sa);
    CC_WEAR.back(g,this.ctx.wear.outfit,{hw,top:C(K.top),H:C(K.bot-K.top),bot:C(K.bot),ca,sa,gp:P.gp||0,sway:(P.roll+P.lean*sa)*57.3,t:this.ctx.t});
  }
  /* No legs: a boot stands under the head, and a step is the boot itself
     lifting and reaching. The clips still write a stride (fLz), a lift
     (fLy) and a pitch (fLp) for each foot; here they move the boot. It is
     drawn before the head, so the head's own edge hides the top of it and
     a lifted foot tucks up behind. */
  /* No legs: two short dark stubs stand under the head, each on a sole of
     lighter lavender, and a step is the stub itself lifting and reaching.
     The clips still write a stride (fLz), a lift (fLy) and a pitch (fLp)
     for each foot; here they move the stub. Drawn before the head, so the
     head hides its top and a lifted foot tucks up behind. */
  /* No legs: two short dark stubs, 22 by 14 with corners of 6, each on a
     lavender sole, stand under the head, and a step is the stub itself
     lifting and reaching. The clips still write a stride (fLz), a lift
     (fLy) and a pitch (fLp) for each foot; here they move the stub. Drawn
     before the head, so the head hides its top and a lifted foot tucks up
     behind. */
  leg(g,L,P,a,bodyY){
    const {pal,AP,t}=this.ctx, sd=L.sd, isL=sd<0, ca=Math.cos(a), sa=Math.sin(a);
    const fz=(isL?P.fLz:P.fRz)*KS, fy=(isL?P.fLy:P.fRy)*KF, fp=isL?P.fLp:P.fRp;
    const A={x:L.x+fz*sa,y:ANK-fy+L.d*.22+(fz*ca)*KZ};
    const fs=Math.abs(sa)>.15?Math.sign(sa):0;
    const shoe=this.ctx.wear.shoes, CW=window.CC_WEAR;
    const Lg=this.ctx.kind.leg, w=C(Lg.w)*(.72+.28*Math.abs(ca))+C(6)*Math.abs(sa), h=C(Lg.h);
    if(shoe&&CW&&CW.shoes&&CW.shoes[shoe]){
      /* a shoe IS the foot: on the ground where the stub stood, as wide,
         riding the same pitch, its toe forward when seen from the side */
      g.save();g.translate(A.x,A.y+5+C(1));g.rotate(-fp*fs*.6);
      CW.shoe(g,shoe,{w,side:fs,moving:!!P.moving,t});
      this.anchors[isL?'footL':'footR']=AP(0,0);
      g.restore();
    }else if(shoe&&CW){
      /* a painted one keeps the box it was painted in, at the ankle */
      g.save();g.translate(A.x+2*sa,A.y-3);g.rotate(-fp*fs);g.scale(1.1,1.1);
      CW.shoe(g,shoe);
      this.anchors[isL?'footL':'footR']=AP(0,8);
      g.restore();
    }else{
      g.save();g.translate(A.x,A.y+5+C(1));g.rotate(-fp*fs*.6);
      rr(g,-w/2,-h,w,h,C(Lg.r));g.fillStyle=Lg.col;g.fill();
      rr(g,-w/2,-C(5),w,C(5),C(2.5));g.fillStyle=Lg.sole;g.fill();
      this.anchors[isL?'footL':'footR']=AP(0,0);
      g.restore();
    }
    const hip=AP(L.x,HIP+bodyY), an=AP(A.x,A.y);
    this.anchors[isL?'hipL':'hipR']=hip;this.anchors[isL?'kneeL':'kneeR']=an;this.anchors[isL?'ankleL':'ankleR']=an;
  }
  armPts(sd,a,P,work){
    const isL=!work, ca=Math.cos(a), sa=Math.sin(a);
    const p=isL?P.lP:P.rP, r=isL?P.lR:P.rR, e=isL?P.lE:P.rE, x2=isL?P.lX:P.rX, w=isL?P.lW:P.rW, gr=isL?P.lG:P.rG;
    const KA=this.ctx.kind.arm, ax=41*KA.x, Sd=-sd*ax*sa, S={x:sd*ax*ca-sa*22,y:SH_Y+C(KA.y)+10*Math.abs(sa)+Sd*.08};   // turned to the side, the hands drop under the screen and fall back behind it   // seen from the side a hand starts behind the eyes: a tool at rest is over the back of the head, not the face
    const u=[sd*Math.sin(r)*ARM1,Math.cos(r)*Math.cos(p)*ARM1,Math.cos(r)*Math.sin(p)*ARM1];
    const r2=r+x2, q=p+e;
    const f=[sd*Math.sin(r2)*ARM2,Math.cos(r2)*Math.cos(q)*ARM2,Math.cos(r2)*Math.sin(q)*ARM2];
    const R=v=>({x:v[0]*ca+v[2]*sa,z:-v[0]*sa+v[2]*ca,y:v[1]});
    const U=R(u), F=R(f);
    const El={x:S.x+U.x,y:S.y+U.y+U.z*.3}, H={x:El.x+F.x,y:El.y+F.y+F.z*.3};
    const qT=q+HP+w;
    const T=R([0,Math.cos(qT),Math.sin(qT)]), B=R([0,Math.cos(qT+HP),Math.sin(qT+HP)]);
    return{sd,isL,S,El,H,hz:Sd+U.z+F.z,d:Sd+(U.z+F.z)*.6+.5,T:{x:T.x,y:T.y+T.z*.3},B:{x:B.x,y:B.y+B.z*.3},F:{x:F.x,y:F.y+F.z*.3},gr,fs:Math.abs(sa)>.15?Math.sign(sa):0};
  }
  /* No arms: a hand is a white mitt on its own, where the end of the arm
     would be. The pose still says where that is (armPts), so a hand swings
     with a walk, lifts an axe over the head and brings it down. */
  /* No arms: a hand is a white mitt with a short dark wrist toward the
     head, floating where the end of the arm would be. The pose still says
     where that is (armPts), so a hand swings with a walk, lifts an axe
     over the head and brings it down. */
  /* No arms: a hand is a white mitt, 19 square with corners of 7 and a thin
     lavender edge under it, with a short dark wrist on the side toward the
     head, floating where the end of the arm would be. The pose still says
     where that is (armPts), so a hand swings with a walk, lifts an axe
     over the head and brings it down. */
  arm(g,A,P){
    const {AP,t}=this.ctx;
    const tool=A.isL?null:P.tool;
    if(tool)drawTool(g,tool,A,P,this);
    if(!A.isL&&P.carry&&P.carryHand==='r')drawItem(g,P.carry,A.H.x+A.F.x*.25,A.H.y+A.F.y*.25+2,P.carryS*.9,t);
    /* Timber's axe and Rocky's pick are in the hand at rest too: it is how
       they are told apart at a glance */
    const KR=this.ctx.kind.rest;
    if(KR&&!A.isL&&!tool&&!P.carry&&!P.point)this.restTool(g,A,KR);
    const k=(A.gr>.5?.92:1)*(1+clamp(A.hz,-20,20)*.006), s=C(19)*k, inw=-Math.sign(A.H.x||A.sd);
    if(!A.isL&&P.point){const fl=Math.hypot(A.F.x,A.F.y)||1;limb(g,[{x:A.H.x,y:A.H.y},{x:A.H.x+A.F.x/fl*9,y:A.H.y+A.F.y/fl*9}],3.4,MITT);}
    rr(g,A.H.x+inw*s/2-C(3.5)*k,A.H.y-C(6)*k+C(1)*k,C(7)*k,C(12)*k,C(3)*k);g.fillStyle=NAVY;g.fill();
    rr(g,A.H.x-s/2,A.H.y-s/2+C(1)*k,s,s,C(7)*k);g.fillStyle=MITT_LO;g.fill();
    rr(g,A.H.x-s/2,A.H.y-s/2,s,s-C(2)*k,C(7)*k);g.fillStyle=MITT;g.fill();
    this.anchors[A.isL?'handL':'handR']=AP(A.H.x,A.H.y);
    this.anchors[A.isL?'shL':'shR']=AP(A.S.x,A.S.y);this.anchors[A.isL?'elL':'elR']=AP(A.El.x,A.El.y);
  }
  head(g,ah,P){
    if(this.ctx.kind&&this.ctx.kind!==KIND.robo)return this.headKind(g,ah,P,this.ctx.kind);
    const {pal,AP}=this.ctx, ca=Math.cos(ah), sa=Math.sin(ah);
    /* Every number here is the canvas's own (Robo.dc.html), in its units,
       times CS: the head 116 wide and 92 tall, corners of 32 */
    const hw=Math.hypot(32*ca,27*sa)+2*Math.abs(Math.sin(2*ah)), top=H_TOP, H=H_H, rad=Math.min(C(32),hw*.56);
    g.save();
    g.translate(0,this.hlag+P.headY);
    g.translate(0,H_BOT-1);g.rotate(P.headTilt);g.translate(0,-(H_BOT-1));
    /* the ears: a dark disc on the head's edge, half behind it, its light
       middle pushed outward; the one turned toward us sits on the back
       half of the side, behind the screen */
    const ears=[-1,1].map(sd=>{const ph=ah+sd*HP, c=Math.cos(ph);
      return{sd,c,x:Math.sin(ph)*hw*(1-.0*Math.max(0,c))-sa*hw*.46*Math.max(0,c)};});
    const ear=e=>{const ey=top+H*.52+P.headNod*1.5, out=e.c>.15?0:Math.sign(e.x)*C(3);
      g.beginPath();g.arc(e.x,ey,C(11),0,TAU);g.fillStyle=NAVY;g.fill();
      g.beginPath();g.arc(e.x+out,ey,C(6),0,TAU);g.fillStyle=EAR_IN;g.fill();
      if(e.c>.15)this.anchors.ear=AP(e.x,ey);};
    ears.filter(e=>e.c<=.15).forEach(ear);
    /* What the robot wears on its head (cosmetics.js): an outfit in
       layers — on the shell, under the screen; then over the screen's
       edges and hanging below — and a hat sat on the top edge, the
       antenna coming out of its crown. G is the head, as the pieces see it. */
    const W=this.ctx.wear, CW=window.CC_WEAR;
    const fit=W.outfit&&CW&&CW.outfits&&CW.outfits[W.outfit]?CW.outfits[W.outfit]:null;
    /* A shop hat is worn at a slant on the top edge to the LEFT of the
       antenna (the side a preview turns toward us), never on it: the antenna keeps its place and its sway, the
       hat rides its own spring (hatS). It turns with the head; it always
       sits ON the top edge, and when its side of the head turns away the
       antenna is drawn over it instead of behind it. */
    const hat=W.hat&&CW&&CW.hats&&CW.hats[W.hat]?W.hat:null;
    /* turned to the side it also slides toward the back of the head, so it
       is beside the antenna there too and not behind it */
    const sn=Math.sin(ah), hxx=HAT_X*Math.cos(ah)-HAT_BACK*sn*sn*sn, hfront=-Math.sign(HAT_X)*sn;
    const hatDraw=()=>{const S=this.hatS||HAT_REST, ov=Math.abs(hxx)-(hw-rad), drop=ov>0?rad-Math.sqrt(Math.max(0,rad*rad-ov*ov)):0;
      const tilt=HAT_TILT*Math.cos(ah)+S.a;
      g.save();g.translate(hxx,top+1.4+drop+P.headNod*1.2);g.rotate(tilt);g.translate(0,-S.l);
      CW.hatArt(g,hat,{t:this.ctx.t,a:tilt,v:S.v});g.restore();};
    const f=feat(ah), fb=feat(ah+PI);fb.vis=sm(.15,.55,fb.c);
    const sc=this.scr(f,hw,P);
    const G=fit?{hw,top,H,bot:top+H,rad,lx:-C(7),ly:-C(8),sx:sc.sx,sy:sc.sy,sw:sc.sw,sh:sc.sh,k:sc.sw/C(84),
      fvis:f.vis,bvis:fb.vis,bu:fb.u*hw*.4,ca,sa,pal,t:this.ctx.t,gp:P.gp||0,sway:(P.roll+P.lean*sa)*57.3}:null;
    /* The shell: drawn whole in the darker tone, then again in the team
       colour moved up and left inside it, so the darker tone shows along
       its right side and underneath with the corners' own curve */
    const shell=()=>rr(g,-hw,top,hw*2,H,rad);
    shell();g.fillStyle=pal.shade;g.fill();
    g.save();shell();g.clip();
    rr(g,-hw-C(7),top-C(8),hw*2,H,rad);g.fillStyle=pal.face;g.fill();
    if(fit)CW.fit(g,W.outfit,'shell',G);
    /* a painted outfit: the body square it was painted on, laid over the shell */
    else if(W.outfit&&CW){g.save();g.translate(0,top+H/2);g.scale(2*hw/WEAR_S,H/WEAR_S);CW.outfit(g,W.outfit);g.restore();}
    if(fb.vis>.01&&!(fit&&fit.covers)){ // the back of the head: two vents and the </> mark
      g.save();g.globalAlpha*=fb.vis;const bx=fb.u*hw*.4, k=.6+.4*Math.max(0,fb.c), my=top+H*.58;
      g.strokeStyle=pal.shade;g.lineWidth=2.6;g.lineCap='round';g.lineJoin='round';
      for(let i=0;i<2;i++){g.beginPath();g.moveTo(bx-10*k,top+11+i*5);g.lineTo(bx+10*k,top+11+i*5);g.stroke();}
      g.lineWidth=3.2;g.beginPath();g.moveTo(bx-8*k,my-5.5);g.lineTo(bx-14*k,my);g.lineTo(bx-8*k,my+5.5);g.moveTo(bx+8*k,my-5.5);g.lineTo(bx+14*k,my);g.lineTo(bx+8*k,my+5.5);
      g.moveTo(bx+2.4*k,my-6.5);g.lineTo(bx-2.4*k,my+6.5);g.stroke();g.restore();
    }
    g.restore();
    /* a hat on the far side of the top is under the antenna */
    if(hat&&hfront<-.12)hatDraw();
    /* the stalk rises from under the head's dark cap, which hides its foot */
    this.stalk(g,ah,P);
    // the antenna's dark cap on the top edge, and the one light on the shell
    const capx=-Math.sin(ah)*3-C(4)*Math.max(0,ca);
    g.beginPath();g.ellipse(capx,top,C(13)*(.55+.45*Math.abs(ca)),C(5),0,0,TAU);g.fillStyle=NAVY;g.fill();
    const kx=hw/C(58);
    g.save();g.globalAlpha*=.9;rr(g,-hw+C(18)*kx,top+C(9),C(24)*kx,C(6),C(3));g.fillStyle=(fit&&fit.hi)||pal.hi;g.fill();g.restore();
    if(f.vis>.01)this.screen(g,f,hw,P);
    ears.filter(e=>e.c>.15).forEach(ear);
    if(fit)CW.fit(g,W.outfit,'front',G);
    /* A full bag rides on the head, behind the light: there is no back to
       hang a pack on. The clips swell it (packScale) and bounce it (packB). */
    if(P.packFull){const sc=P.packScale*(1+(P.packB||0)*.07);
      drawItem(g,'sack',-12*ca-13*sa,top-6.5*sc+1,sc*.95,this.ctx.t);}
    this.anchors.headC=AP(0,top+H/2);this.anchors.hat=AP(0,top);
    this.bulb(g,ah,P);
    if(hat){if(hfront>=-.12)hatDraw();}
    /* a painted hat: the body square it was painted on, its top edge on
       the top of this head, as wide as the head is — over the antenna */
    else if(W.hat&&CW){
      const k=64/WEAR_S;
      g.save();g.translate(0,top+WEAR_S/2*k);g.scale(k,k);
      if(!CW.hat(g,W.hat)&&typeof sprite==='function'){const hp=sprite(W.hat,24);g.drawImage(hp,-hp.lw/2,-WEAR_S/2-4.75-hp.lw/2,hp.lw,hp.lw);}
      g.restore();
    }
    g.restore();
  }
  /* where the screen is: dark glass 84 by 54, narrower as it turns away */
  scr(f,hw,P){
    const S=(this.ctx.kind||KIND.robo).scr, c=Math.max(0,f.c);
    return{sw:C(S.w)*(.6+.4*c), sh:C(S.h), sx:f.u*hw*.4+C(S.x)*c, sy:C(S.y)+P.headNod*3};
  }
  /* The screen: dark glass 84 by 54 with corners of 21, in a rim of the
     shell's darker tone, a sheen across its left half, and the original
     robot's face on it (drawFace, every expression). */
  screen(g,f,hw,P){
    const {AP,pal}=this.ctx, S=(this.ctx.kind||KIND.robo).scr;
    const {sw,sh,sx,sy}=this.scr(f,hw,P);
    const glass=()=>{if(S.round){g.beginPath();g.ellipse(sx,sy,sw/2,sh/2,0,0,TAU);}else rr(g,sx-sw/2,sy-sh/2,sw,sh,C(S.r));};
    g.save();g.globalAlpha*=f.vis;
    /* the rim: the shell's darker tone; Tipi's porthole is pale blue, and
       Zoom looks out through brown goggles */
    if(S.round){g.beginPath();g.ellipse(sx,sy,sw/2+C(5),sh/2+C(5),0,0,TAU);g.fillStyle='#B0DEFF';g.fill();}
    else if(S.goggles){const kk=sw/C(S.w);
      rr(g,sx-sw/2-C(5)*kk,sy-sh/2-C(4),sw+C(12)*kk,sh+C(11),C(23));g.fillStyle='#6E3F18';g.fill();
      rr(g,sx-sw/2-C(5.6)*kk,sy-sh/2-C(4.8),sw+C(11)*kk,sh+C(9.5),C(22));g.fillStyle='#8A5324';g.fill();}
    else{g.save();g.globalAlpha*=.75;rr(g,sx-sw/2-C(S.rim),sy-sh/2-C(S.rim),sw+C(2*S.rim),sh+C(2*S.rim),C(S.rr));g.fillStyle=pal.shade;g.fill();g.restore();}
    glass();g.fillStyle=SCREEN;g.fill();
    g.save();glass();g.clip();
    g.fillStyle=SCREEN_HI;g.beginPath();g.moveTo(sx-sw/2,sy-sh/2);g.lineTo(sx-sw/2+sw*.5,sy-sh/2);g.lineTo(sx-sw/2+sw*.2,sy+sh/2);g.lineTo(sx-sw/2,sy+sh/2);g.closePath();g.fill();
    drawFace(g,this,P,sx,sy,sw,sh,f);
    g.restore();
    if(S.goggles){g.beginPath();g.moveTo(sx-C(5),sy+C(18));g.lineTo(sx,sy+C(12));g.lineTo(sx+C(5),sy+C(18));g.closePath();g.fillStyle='#8A5324';g.fill();}
    g.restore();
    this.anchors.screen=AP(sx,sy);
  }
  /* the antenna's stalk, a dark line from under the cap up to the light;
     its top is the spring that trails every step and turn */
  stalk(g,ah,P){
    const bx=-Math.sin(ah)*3, by=H_TOP+C(2)+P.headNod*1.2, o=this.ant, tx=bx+o.x, ty=H_TOP+P.headNod*1.2+o.y;
    g.lineCap='round';g.beginPath();g.moveTo(bx,by);g.quadraticCurveTo(bx,by-C(10),tx,ty+C(7));g.strokeStyle=NAVY;g.lineWidth=C(5.5);g.stroke();
  }
  /* the light: a pale halo, the bulb, its lit side and one glint. Mint is
     a robot with nothing to say; the program's state recolours it */
  bulb(g,ah,P){
    const bx=-Math.sin(ah)*3, by=H_TOP+P.headNod*1.2, o=this.ant;
    this.light(g,bx+o.x,by+o.y,P,1);
  }
  /* the light itself, wherever a robot keeps it, k times Robo's */
  light(g,tx,ty,P,k){
    const {t,AP}=this.ctx;
    const st=P.bulb||'idle', idle=st==='idle';
    const col=idle?'#4fcfa6':bulbCol(st,t), lit=idle?'#86f2cc':colA(col,.55);
    g.beginPath();g.arc(tx,ty,C(19)*k,0,TAU);g.fillStyle=idle?'rgba(134,242,204,.26)':colA(col,.26);g.fill();
    g.beginPath();g.arc(tx,ty,C(9.5)*k,0,TAU);g.fillStyle=col;g.fill();
    g.beginPath();g.arc(tx-C(.8)*k,ty-C(1.1)*k,C(8.2)*k,0,TAU);g.fillStyle=idle?lit:'rgba(255,255,255,.28)';g.fill();
    g.beginPath();g.arc(tx-C(3)*k,ty-C(3.4)*k,C(3.2)*k,0,TAU);g.fillStyle='#e2fff4';g.fill();
    this.anchors.bulb=AP(tx,ty);
  }
  /* ------------------------------------------------ the rest of the family
     Each from its own page of the canvas, at the line-up's one scale. The
     shell turns the way Robo's does (a box narrows to its depth; a drop or a
     ball is the same from every side) and the screen, the face, the mitts
     and the clips are Robo's. */
  headKind(g,ah,P,K){
    const {pal,AP,t}=this.ctx, ca=Math.cos(ah), sa=Math.sin(ah), round=K.round;
    const hw=round?C(K.w):Math.hypot(C(K.w)*ca,C(K.d)*sa)+2*Math.abs(Math.sin(2*ah));
    const kx=hw/C(K.w), top=C(K.top), bot=C(K.bot), H=bot-top, rad=round?0:Math.min(C(K.r),hw*.56), nod=P.headNod*1.2;
    g.save();
    g.translate(0,this.hlag+P.headY);
    g.translate(0,bot-1);g.rotate(P.headTilt);g.translate(0,-(bot-1));
    const f=feat(ah), fb=feat(ah+PI);fb.vis=sm(.15,.55,fb.c);
    const sc=this.scr(f,hw,P);
    const path=(d,dx,dy)=>shellPath(g,K,hw,top,H,rad,d||0,dx||0,dy||0);
    const W=this.ctx.wear, CW=window.CC_WEAR;
    const fit=W.outfit&&CW&&CW.outfits&&CW.outfits[W.outfit]?CW.outfits[W.outfit]:null;
    const G=fit?{hw,top,H,bot,rad,lx:C(K.lit[0]),ly:C(K.lit[1]),sx:sc.sx,sy:sc.sy,sw:sc.sw,sh:sc.sh,k:sc.sw/C(K.scr.w),
      fvis:f.vis,bvis:fb.vis,bu:fb.u*hw*.4,ca,sa,pal,t,gp:P.gp||0,sway:(P.roll+P.lean*sa)*57.3}:null;
    /* Rocky's ears: Robo's dark discs with a lilac middle, half behind */
    const ears=K===KIND.rocky?[-1,1].map(sd=>{const ph=ah+sd*HP, c=Math.cos(ph);
      return{c,x:Math.sin(ph)*hw-sa*hw*.46*Math.max(0,c)};}):[];
    const ear=e=>{const ey=C(-52)+P.headNod*1.5, out=e.c>.15?0:Math.sign(e.x)*C(3);
      g.beginPath();g.arc(e.x,ey,C(11),0,TAU);g.fillStyle=NAVY;g.fill();
      g.beginPath();g.arc(e.x+out,ey,C(6),0,TAU);g.fillStyle='#D4C1FF';g.fill();};
    ears.filter(e=>e.c<=.15).forEach(ear);
    this.kindBehind(g,K,ah,P,hw,kx,nod);
    /* the shell, in two tones, and what is painted on it */
    path();g.fillStyle=pal.shade;g.fill();
    g.save();path();g.clip();
    path(0,C(K.lit[0]),C(K.lit[1]));g.fillStyle=pal.face;g.fill();
    if(fit)CW.fit(g,W.outfit,'shell',G);
    else if(W.outfit&&CW){g.save();g.translate(0,top+H/2);g.scale(2*hw/WEAR_S,H/WEAR_S);CW.outfit(g,W.outfit);g.restore();}
    this.kindOn(g,K,f,hw,top,H,sc,pal);
    g.restore();
    this.kindOver(g,K,f,ah,hw,kx,nod);
    if(f.vis>.01)this.screen(g,f,hw,P);
    ears.filter(e=>e.c>.15).forEach(ear);
    if(fit)CW.fit(g,W.outfit,'front',G);
    if(P.packFull){const s2=P.packScale*(1+(P.packB||0)*.07);
      drawItem(g,'sack',-12*ca-13*sa,C(K.sack)-6.5*s2+1,s2*.95,t);}
    this.anchors.headC=AP(0,top+H/2);this.anchors.hat=AP(0,top);
    this.kindLight(g,K,f,ah,P,hw,kx,nod);
    g.restore();
  }
  /* behind the shell: Sabli's handle, Tipi's snorkel, Zoom's fins, the
     foot of its rotor and the jet it hovers on */
  kindBehind(g,K,ah,P,hw,kx,nod){
    const ca=Math.cos(ah), o=this.ant;
    g.lineCap='round';g.lineJoin='round';
    if(K===KIND.sabli){
      const X=x=>C(x)*kx, Y=y=>C(y)+nod;
      g.beginPath();g.moveTo(X(-26),Y(-78));g.lineTo(X(-26),Y(-100));g.quadraticCurveTo(X(-26),Y(-110),X(-16),Y(-110));
      g.lineTo(X(16),Y(-110));g.quadraticCurveTo(X(26),Y(-110),X(26),Y(-100));g.lineTo(X(26),Y(-78));
      g.strokeStyle=NAVY;g.lineWidth=C(9);g.stroke();
    }else if(K===KIND.tipi){
      const wx=o.x*.4, wy=(o.y+ANT)*.4;
      for(const [col,w,d] of [['#E77A12',8,0],['#FF9B33',5,-1.5]]){
        g.beginPath();g.moveTo(C(26+d)*ca,C(-92+d*.6)+nod);g.quadraticCurveTo(C(46+d)*ca,C(-96)+nod,C(46+d)*ca+wx*.5,C(-116)+nod+wy*.5);
        g.lineTo(C(46+d)*ca+wx,C(-128)+nod+wy);g.strokeStyle=col;g.lineWidth=C(w);g.stroke();}
    }else if(K===KIND.zoom){
      for(const sd of [-1,1]){g.beginPath();g.moveTo(C(36)*sd,C(-62)+nod);g.lineTo(C(56)*sd,C(-56)+nod);
        g.quadraticCurveTo(C(58)*sd,C(-66)+nod,C(52)*sd,C(-74)+nod);g.lineTo(C(38)*sd,C(-78)+nod);g.closePath();
        g.fillStyle=this.ctx.pal.shade;g.fill();}
      g.save();g.globalAlpha*=.55;g.beginPath();g.ellipse(0,C(-30),C(9),C(3.5),0,0,TAU);g.fillStyle='#86F2CC';g.fill();g.restore();
      rr(g,C(-11),C(-44),C(22),C(12),C(5));g.fillStyle=NAVY;g.fill();
      g.beginPath();g.moveTo(0,C(-116)+nod);g.lineTo(0,C(-131)+nod);g.strokeStyle='#6E6C9C';g.lineWidth=C(5);g.stroke();
    }
  }
  /* on the shell, inside its outline */
  kindOn(g,K,f,hw,top,H,sc,pal){
    const k=sc.sw/C(K.scr.w), at=x=>sc.sx+(C(x)-C(K.scr.x))*k;  // a point on the face, turning with it
    if(K===KIND.rocky){
      g.save();g.globalAlpha*=f.vis;g.fillStyle=pal.shade;
      for(const x of [-50,40]){g.beginPath();g.arc(at(x),C(-30),C(3),0,TAU);g.fill();}
      g.restore();
    }else if(K===KIND.sabli){
      g.fillStyle=pal.shade;g.fillRect(-hw-2,C(-63.5),hw*2+4,C(3.5));
      rr(g,-hw-C(4),C(-88),C(21),C(21),C(6));g.fillStyle='#C3C7E2';g.fill();
      rr(g,-hw-C(4),C(-34),C(21),C(22),C(6));g.fill();
      rr(g,hw-C(24),C(-88),C(28),C(21),C(6));g.fillStyle='#6E6C9C';g.fill();
      rr(g,hw-C(24),C(-34),C(28),C(22),C(6));g.fill();
      g.save();g.globalAlpha*=f.vis;const lx=at(-4);
      rr(g,lx-C(7)*k,C(-70),C(14)*k,C(16),C(4));g.fillStyle=NAVY;g.fill();
      rr(g,lx-C(4)*k,C(-67),C(8)*k,C(6),C(2));g.fillStyle='#C3C7E2';g.fill();
      g.restore();
    }else if(K===KIND.zoom){
      g.fillStyle='#8A5324';g.fillRect(-hw-4,C(-93),hw*2+8,C(13));
      g.fillStyle='#A8672F';g.fillRect(-hw-4,C(-93),hw*2,C(10));
    }else if(K===KIND.tipi){
      g.beginPath();g.moveTo(C(-20),C(-100));g.quadraticCurveTo(C(-30),C(-90),C(-31),C(-76));g.quadraticCurveTo(C(-22),C(-84),C(-20),C(-100));
      g.globalAlpha*=.9;g.fillStyle='#B0DEFF';g.fill();g.globalAlpha/=.9;
    }
  }
  /* over the shell: Timber's checked beanie, its ear flaps and its turned-up
     cuff; Rocky's miner's helmet with its brim */
  kindOver(g,K,f,ah,hw,kx,nod){
    const X=x=>C(x)*kx, Y=y=>C(y)+nod, fx=f.u*hw*.4;
    if(K===KIND.timber){
      const cap=()=>{g.beginPath();g.moveTo(X(-56),Y(-62));g.lineTo(X(-56),Y(-84));g.quadraticCurveTo(X(-56),Y(-120),X(-22),Y(-120));
        g.lineTo(X(22),Y(-120));g.quadraticCurveTo(X(56),Y(-120),X(56),Y(-84));g.lineTo(X(56),Y(-62));g.closePath();};
      cap();g.fillStyle='#D63C4A';g.fill();
      g.save();cap();g.clip();g.fillStyle='rgba(58,22,64,.34)';
      const ph=((fx%C(26))+C(26))%C(26);
      for(let x=-C(66)+ph;x<C(66);x+=C(26))g.fillRect(x*kx,Y(-124),C(11)*kx,C(66));
      g.fillRect(X(-60),Y(-110),X(120),C(10));g.fillRect(X(-60),Y(-88),X(120),C(10));
      g.restore();
      /* the flaps hang over the ears, the near one in front */
      for(const sd of [-1,1]){const ph2=ah+sd*HP, c=Math.cos(ph2);if(c<-.35)continue;
        const x=Math.sin(ph2)*(hw+C(4)), lt=x<0;
        rr(g,x-C(9),Y(-70),C(18),C(30),C(8));g.fillStyle=lt?'#D63C4A':'#B42E3E';g.fill();
        rr(g,x-C(9),Y(-50),C(18),C(10),C(5));g.fillStyle=lt?'#F0DDB4':'#DCC494';g.fill();}
      rr(g,X(-63),Y(-76),X(126),C(17),C(8.5));g.fillStyle='#DCC494';g.fill();
      rr(g,X(-63),Y(-77),X(126),C(13),C(6.5));g.fillStyle='#FFF3D8';g.fill();
    }else if(K===KIND.rocky){
      const dome=(dx,dy)=>{g.beginPath();g.moveTo(X(-54)+dx,Y(-86)+dy);g.quadraticCurveTo(X(-54)+dx,Y(-134)+dy,dx,Y(-134)+dy);
        g.quadraticCurveTo(X(54)+dx,Y(-134)+dy,X(54)+dx,Y(-86)+dy);g.closePath();};
      /* what he wears in the Deep (chase-things.js): the helmet's three tones, and
         something that stands behind its dome, or on it */
      const lk=this.ctx.look, H=lk?lk.h:['#E77A12','#FF9B33','#FFBD68'], top=on=>{if(lk&&lk.top)lk.top(g,on,X,Y,fx,ah);};
      top(0);dome(0,0);g.fillStyle=H[0];g.fill();
      g.save();dome(0,0);g.clip();dome(C(-8),C(-4));g.fillStyle=H[1];g.fill();
      rr(g,fx*.5-C(8),Y(-138),C(14),C(40),C(7));g.fillStyle=H[2];g.fill();g.restore();
      top(1);
      rr(g,X(-68),Y(-93),X(136),C(14),C(7));g.fillStyle=H[0];g.fill();
      rr(g,X(-68),Y(-94),X(136),C(10),C(5));g.fillStyle=H[1];g.fill();
    }
  }
  /* and the light, wherever this one keeps it: the bobble on Timber's
     beanie, Rocky's helmet lamp, the tip of Tipi's snorkel, the top of
     Sabli's handle, the hub of Zoom's rotor */
  kindLight(g,K,f,ah,P,hw,kx,nod){
    const o=this.ant, t=this.ctx.t, ca=Math.cos(ah);
    if(K===KIND.timber)this.light(g,o.x*.3,C(-123)+nod+(o.y+ANT)*.3,P,K.light);
    else if(K===KIND.rocky){if(f.vis>.05){g.save();g.globalAlpha*=f.vis;const lx=f.u*hw*.4+C(-1)*Math.max(0,f.c);
      g.beginPath();g.arc(lx,C(-108)+nod,C(15),0,TAU);g.fillStyle=NAVY;g.fill();
      this.light(g,lx,C(-108)+nod,P,K.light);g.restore();}}
    else if(K===KIND.tipi)this.light(g,C(46)*ca+o.x*.4,C(-134)+nod+(o.y+ANT)*.4,P,K.light);
    else if(K===KIND.sabli)this.light(g,0,C(-112)+nod,P,K.light);
    else if(K===KIND.zoom){
      const y=C(-133)+nod, sp=t/45, cs=Math.cos(sp), ac=Math.abs(cs);
      g.save();g.globalAlpha*=.42;g.beginPath();g.ellipse(0,y,C(50),C(7),0,0,TAU);g.fillStyle='#FFFFFF';g.fill();g.restore();
      g.beginPath();g.ellipse(-C(25)*cs,y,C(23)*ac+C(2),C(5.5),0,0,TAU);g.fillStyle='#F3F4FC';g.fill();
      g.beginPath();g.ellipse(C(25)*cs,y,C(23)*ac+C(2),C(5.5),0,0,TAU);g.fillStyle='#C3C7E2';g.fill();
      for(const sd of [-1,1]){const w=C(10)*ac+C(2);rr(g,sd*C(43)*cs-w/2,y-C(4.5),w,C(9),C(4)*Math.min(1,ac+.2));g.fillStyle=sd<0?'#FF6A4D':'#D94E36';g.fill();}
      this.light(g,0,C(-134)+nod,P,K.light);
    }
  }
  /* Timber's axe and Rocky's pick, held upright in the working hand */
  restTool(g,A,kind){
    const m=A.H.x<0?-1:1;
    g.save();g.translate(A.H.x,A.H.y);g.scale(m*CS,CS);g.lineCap='round';g.lineJoin='round';
    if(kind==='axe'){
      g.strokeStyle='#A8672F';g.lineWidth=6.5;g.beginPath();g.moveTo(-5,20);g.lineTo(10,-50);g.stroke();
      g.beginPath();g.moveTo(4,-55.5);g.lineTo(26,-62.5);g.quadraticCurveTo(36,-44.5,28,-26.5);g.lineTo(8,-36.5);g.closePath();g.fillStyle='#C3C7E2';g.fill();
      g.beginPath();g.moveTo(4,-55.5);g.lineTo(26,-62.5);g.quadraticCurveTo(32,-51.5,31,-43.5);g.lineTo(6,-45.5);g.closePath();g.fillStyle='#F3F4FC';g.fill();
      g.save();g.translate(9,-45.5);g.rotate(12*PI/180);rr(g,-7,-6,11,9,3);g.fillStyle='#FF6274';g.fill();g.restore();
    }else{
      g.strokeStyle='#A8672F';g.lineWidth=6.5;g.beginPath();g.moveTo(-5,20.5);g.lineTo(12,-51.5);g.stroke();
      g.strokeStyle='#C3C7E2';g.lineWidth=8;g.beginPath();g.moveTo(-14,-45.5);g.quadraticCurveTo(10,-67.5,38,-53.5);g.stroke();
      g.strokeStyle='#F3F4FC';g.lineWidth=4;g.beginPath();g.moveTo(-14,-47.5);g.quadraticCurveTo(10,-69.5,38,-55.5);g.stroke();
      g.save();g.translate(12,-51.5);g.rotate(14*PI/180);rr(g,-6,-12,12,11,3);g.fillStyle='#FF6274';g.fill();g.restore();
    }
    g.restore();
  }
  /* Tipi's own puddle and the ripple round it, in place of a shadow */
  puddle(g,P){
    const k=1+Math.sin(this.ctx.t/700)*.04;
    g.beginPath();g.ellipse(0,C(2),C(62)*k,C(11)*k,0,0,TAU);g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=C(3.5);g.stroke();
    g.beginPath();g.ellipse(0,C(2),C(40),C(6.5),0,0,TAU);g.fillStyle='#3C93D4';g.fill();
  }
  /* Tipi's life ring: white with three red bands, turning as it turns */
  ring(g,ah,P){
    const x=C(-60), y=C(-26), w=C(120), h=C(26), sp=C(40), off=((ah*C(30))%sp+sp)%sp;
    g.save();rr(g,x,y,w,h,C(13));g.clip();
    rr(g,x,y,w,h,C(13));g.fillStyle='#DADDF0';g.fill();
    rr(g,x,y-C(1),w,C(22),C(11));g.fillStyle='#FFFFFF';g.fill();
    for(let i=-1;i<4;i++){const bx=C(-49)+i*sp+off-sp;
      g.fillStyle='#FF6A4D';g.fillRect(bx,C(-30),C(18),C(34));g.fillStyle='#D94E36';g.fillRect(bx,C(-9),C(18),C(12));}
    g.restore();
  }
  /* Sabli's two big wheels; a spoke on each turns while it rolls */
  wheels(g,a,P){
    const ca=Math.cos(a), rot=P.moving?this.ctx.t/140:0;
    for(const x0 of [-42,40]){const x=C(x0)*(.35+.65*Math.abs(ca)), y=C(-15);
      g.beginPath();g.arc(x,y,C(18),0,TAU);g.fillStyle='#2A2750';g.fill();
      g.beginPath();g.arc(x,y,C(9),0,TAU);g.fillStyle='#6E6C9C';g.fill();
      g.strokeStyle='#2A2750';g.lineWidth=C(2.6);g.lineCap='round';
      g.beginPath();g.moveTo(x+Math.cos(rot)*C(5),y+Math.sin(rot)*C(5));g.lineTo(x+Math.cos(rot)*C(8.6),y+Math.sin(rot)*C(8.6));g.stroke();
      g.beginPath();g.arc(x,y,C(4),0,TAU);g.fillStyle='#F3F4FC';g.fill();}
  }
  /* Rocky's tracks, the tread running along the top while it drives */
  tracks(g,P,a){
    const ca=Math.cos(a), w=C(108)*(.8+.2*Math.abs(ca)), x=-w/2, y=C(-24), h=C(25), ph=P.moving?(this.ctx.t/90)%C(9):0;
    rr(g,x,y,w,h,h/2);g.fillStyle='#2A2750';g.fill();
    g.save();rr(g,x,y,w,h,h/2);g.clip();g.fillStyle='rgba(110,108,156,.55)';
    for(let i=-1;i<w/C(9)+1;i++){g.fillRect(x+i*C(9)+ph,y,C(3),C(2.4));g.fillRect(x+i*C(9)-ph,y+h-C(2.4),C(3),C(2.4));}
    g.restore();
    for(let i=0;i<4;i++){const cx=(C(-39)+i*C(26))*(w/C(108)), cy=C(-11.5);
      g.beginPath();g.arc(cx,cy,C(7),0,TAU);g.fillStyle='#6E6C9C';g.fill();
      g.beginPath();g.arc(cx,cy,C(2.6),0,TAU);g.fillStyle='#2A2750';g.fill();}
  }
}

/* Mint is the icon's light, and a robot's when it has nothing to say. Running
   a program it breathes between that and a paler mint — no glow, a flat light
   that changes — so "is it working?" can be read off the map. */
function bulbCol(st,t){switch(st){
  case'run':{const k=.5+.5*Math.sin(t/190);return'rgb('+Math.round(103+k*105)+','+Math.round(231+k*22)+','+Math.round(177+k*58)+')';}
  case'think':return'#5ab8ff';case'error':return(Math.floor(t/170)%2)?'#ff5d73':'#c23a55';
  case'sleep':return'#a79fd6';case'off':return'#8d86b8';case'party':return'hsl('+Math.round((t/4)%360)+',92%,66%)';default:return'#67e7b1';}}
function colA(c,a){if(c[0]==='#'){const r=hexRgb(c);return'rgba('+r.join(',')+','+a.toFixed(3)+')';}if(c.indexOf('hsl(')===0)return c.replace('hsl(','hsla(').replace(')',','+a.toFixed(3)+')');return c;}
function shadeAny(c,a){return c[0]==='#'?shade(c,a):c;}

/* The face: the original robot's, unchanged — two eye shapes and a mouth
   per expression (EXP), light blue on the dark screen. */
function drawFace(g,bot,P,sx,sy,sw,sh,f){
  const {t,small}=bot.ctx;
  const ex=EXP[bot.expr]||EXP.neutral;
  const bright=clamp(P.screen,0,1)*(ex.dim||1);
  if(bright<=.02)return;
  let col=ex.col||EYE, glow=ex.glow||'rgba(70,215,255,.85)';
  if(ex.tint==='red'){col='#ff8796';glow='rgba(255,80,110,.9)';}
  g.save();g.globalAlpha*=bright;
  if(ex.tint==='red'){g.fillStyle='rgba(255,50,90,.2)';g.fillRect(sx-sw/2,sy-sh/2,sw,sh);}
  const KD=bot.ctx.kind||KIND.robo, KF=KD.face;
  const k=sw/40*(84/KD.scr.w)*KF.ew, lx=P.lookX*sw*.12+f.u*sw*.05, ly=P.lookY*sh*.13, sp=sw*KF.sp*(1-Math.abs(f.u)*.1), ey=sy+C(KF.ey)+ly;
  const isCap=ex.e==='cap'||Array.isArray(ex.e);
  const open=(1-clamp(Math.max(P.blink,isCap?bot.bv:0),0,1))*bot.swapK;
  const useGlow=bot.ctx.glow;
  for(const sd of [-1,1]){
    const mode=Array.isArray(ex.e)?ex.e[sd<0?0:1]:ex.e;
    const per=1-sd*f.u*.1;
    drawEye(g,mode,sx+lx+sd*sp,ey,ex.w*k*per*.9,ex.h*per*1.1*KF.eh,ex,sd,col,glow,mode==='cap'?open:Math.max(.3,bot.swapK),t,useGlow);
  }
  g.shadowBlur=0;
  if(ex.blush&&!small){g.fillStyle='rgba(255,130,190,.42)';for(const sd of [-1,1]){g.beginPath();g.ellipse(sx+lx+sd*sp*1.12,ey+6.6,3.2*k,1.9,0,0,TAU);g.fill();}}
  if(useGlow){g.shadowColor=glow;g.shadowBlur=5*(bot.ctx.dev||1)/2;}
  drawMouth(g,ex,sx+lx*.7,sy+C(KF.my)+ly*.6,P,t,col,k);
  g.shadowBlur=0;
  if(P.scan>=0){const y=sy-sh/2+P.scan*sh;g.fillStyle='rgba(190,250,255,.95)';g.fillRect(sx-sw/2,y-.8,sw,1.6);}
  if(P.glitch>0){for(let i=0;i<3;i++){const n=hn(Math.floor(t/45)*3+i);g.fillStyle=i%2?'rgba(255,60,110,'+(.4*P.glitch)+')':'rgba(80,230,255,'+(.35*P.glitch)+')';
    g.fillRect(sx-sw/2+(n-.5)*6,sy-sh/2+n*sh,sw,1.5+n*3);}}
  g.restore();
}
function drawEye(g,mode,x,y,w,h,ex,sd,col,glow,open,t,useGlow){
  g.fillStyle=col;g.strokeStyle=col;g.lineCap='round';g.lineJoin='round';
  if(useGlow){g.shadowColor=glow;g.shadowBlur=7;}
  /* the plain eye sits in a darker ring and carries one glint, as on the
     character sheet; every other expression is drawn as it always was */
  if(mode==='cap'&&!ex.col&&ex.tint!=='red'&&h*open>=3.2){
    const hh=Math.max(1.6,h*open), rw=w+C(7), rh=hh+C(7);
    g.save();g.shadowBlur=0;rr(g,x-rw/2,y-rh/2,rw,rh,Math.min(rw,rh)/2);g.fillStyle=EYE_GLOW;g.fill();g.restore();
  }
  switch(mode){
    case'cap':{
      const hh=Math.max(1.6,h*open);
      if(hh<3.2){g.lineWidth=2.3;g.beginPath();g.moveTo(x-w/2+1,y+.5);g.lineTo(x+w/2-1,y+.5);g.stroke();break;}
      const own=sd<0?ex.lidL:ex.lidR, lid=own!=null?own:(ex.lid||0), tilt=ex.tilt||0;
      g.save();
      if(lid>0||tilt){const top=y-hh/2, inner=sd<0?1:-1;
        const yIn=top+hh*(lid+tilt*.5), yOut=top+hh*(lid-tilt*.5), xi=x+inner*(w/2+2), xo=x-inner*(w/2+2);
        g.beginPath();g.moveTo(xi,yIn);g.lineTo(xo,yOut);g.lineTo(xo,y+hh);g.lineTo(xi,y+hh);g.closePath();g.clip();}
      rr(g,x-w/2,y-hh/2,w,hh,Math.min(w,hh)/2);g.fill();
      if(!ex.col&&ex.tint!=='red'&&hh>5){g.shadowBlur=0;g.fillStyle=EYE_GLINT;rr(g,x-w/2+w*.15,y-hh/2+hh*.11,w*.32,hh*.24,w*.16);g.fill();}
      g.restore();break;}
    case'arc':g.lineWidth=3;g.beginPath();g.moveTo(x-w/2,y+h*.22);g.quadraticCurveTo(x,y-h*.62,x+w/2,y+h*.22);g.stroke();break;
    case'round':{const r=w/2*Math.max(.2,open);g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.shadowBlur=0;g.fillStyle='rgba(16,18,48,.85)';g.beginPath();g.arc(x,y+.4,r*.42,0,TAU);g.fill();
      g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.arc(x-r*.35,y-r*.35,r*.2,0,TAU);g.fill();break;}
    case'line':g.lineWidth=2.6;g.beginPath();g.moveTo(x-w/2,y-1);g.quadraticCurveTo(x,y+h*.6,x+w/2,y-1);g.stroke();break;
    case'chev':{g.lineWidth=2.8;const i=sd<0?1:-1;g.beginPath();g.moveTo(x-i*w/2,y-h/2);g.lineTo(x+i*w/2,y);g.lineTo(x-i*w/2,y+h/2);g.stroke();break;}
    case'x':g.lineWidth=2.7;g.beginPath();g.moveTo(x-w/2,y-h/2);g.lineTo(x+w/2,y+h/2);g.moveTo(x+w/2,y-h/2);g.lineTo(x-w/2,y+h/2);g.stroke();break;
    case'spiral':{g.lineWidth=1.7;g.shadowBlur=Math.min(g.shadowBlur,3);g.beginPath();const rot=t*.012*sd;for(let i=0;i<=24;i++){const a=i*.46+rot, r=i/24*w/2;const px=x+Math.cos(a)*r, py=y+Math.sin(a)*r;i?g.lineTo(px,py):g.moveTo(px,py);}g.stroke();break;}
    case'heart':{const k=w/11*(1+.1*Math.sin(t/110));g.beginPath();g.moveTo(x,y+4.6*k);g.bezierCurveTo(x-7.2*k,y-.4*k,x-4.6*k,y-6.4*k,x,y-2.8*k);g.bezierCurveTo(x+4.6*k,y-6.4*k,x+7.2*k,y-.4*k,x,y+4.6*k);g.fill();break;}
    case'coin':{const sp=Math.abs(Math.cos(t/160+sd));g.beginPath();g.ellipse(x,y,Math.max(1,w/2*sp),w/2,0,0,TAU);g.fill();g.shadowBlur=0;
      g.strokeStyle='#b37a10';g.lineWidth=1.2;g.beginPath();g.ellipse(x,y,Math.max(.5,w/2*sp*.62),w/2*.62,0,0,TAU);g.stroke();break;}
    default:g.beginPath();g.arc(x,y,2.2,0,TAU);g.fill();
  }
  g.shadowBlur=0;
}
function drawMouth(g,ex,x,y,P,t,col,k){
  const w=(ex.mw||8)*k;g.lineWidth=2.1;g.strokeStyle=col;g.fillStyle=col;g.lineCap='round';g.lineJoin='round';
  switch(ex.m){
    case'smile':g.beginPath();g.moveTo(x-w/2,y);g.quadraticCurveTo(x,y+w*.45,x+w/2,y);g.stroke();break;
    case'open':g.beginPath();g.moveTo(x-w/2,y-.6);g.quadraticCurveTo(x,y+w*.9,x+w/2,y-.6);g.closePath();g.fill();break;
    case'flat':g.beginPath();g.moveTo(x-w/2,y+.5);g.lineTo(x+w/2,y+.5);g.stroke();break;
    case'small':g.beginPath();g.moveTo(x-2,y);g.quadraticCurveTo(x,y+1.6,x+2,y);g.stroke();break;
    case'o':{const r=w/2*(1+P.talk*.35);g.beginPath();g.arc(x,y+1,r,0,TAU);g.stroke();break;}
    case'wave':g.beginPath();for(let i=0;i<=12;i++){const px=x-w/2+i/12*w, py=y+Math.sin(i*1.25+t*.012)*1.3;i?g.lineTo(px,py):g.moveTo(px,py);}g.stroke();break;
    case'zig':g.beginPath();for(let i=0;i<=4;i++){const px=x-w/2+i/4*w, py=y+(i%2?-1.6:1.6);i?g.lineTo(px,py):g.moveTo(px,py);}g.stroke();break;
    case'frown':g.beginPath();g.moveTo(x-w/2,y+2.2);g.quadraticCurveTo(x,y-2.8,x+w/2,y+2.2);g.stroke();break;
    case'side':g.beginPath();g.moveTo(x-w/2,y+1.4);g.quadraticCurveTo(x-w*.1,y-1.4,x+w/2,y-.4);g.stroke();break;
    case'eq':{const n=5, bw=1.7*k, gap=(w-bw*n)/(n-1);for(let i=0;i<n;i++){const hh=1.4+P.talk*5.6*Math.abs(vn(t*.014+i*2.3));rr(g,x-w/2+i*(bw+gap),y+.5-hh/2,bw,hh,bw/2);g.fill();}break;}
    case'bar':{g.lineWidth=1.2;rr(g,x-w/2,y-2,w,4.4,2.2);g.stroke();const p=clamp(P.prog,0,1);if(p>.02){rr(g,x-w/2+1.1,y-.9,(w-2.2)*p,2.2,1.1);g.fill();}break;}
    case'grit':{rr(g,x-w/2,y-2.4,w,4.8,1.8);g.fill();g.shadowBlur=0;g.strokeStyle='rgba(16,18,48,.8)';g.lineWidth=.9;g.beginPath();
      for(let i=1;i<4;i++){g.moveTo(x-w/2+i*w/4,y-2.4);g.lineTo(x-w/2+i*w/4,y+2.4);}g.moveTo(x-w/2,y);g.lineTo(x+w/2,y);g.stroke();break;}
    case'yawn':{g.beginPath();g.ellipse(x,y+1.4,w*.32,1.8+P.talk*3.4,0,0,TAU);g.fill();break;}
  }
}

/* ---------------------------------------------------------------- tools and things
   no outlines here either; a faint edge only where steel meets steel */
const EDGE='rgba(28,22,56,.28)';
function drawTool(g,tool,A,P,bot){
  const H=A.H, tl=Math.hypot(A.T.x,A.T.y)||1, hx=A.T.x/tl, hy=A.T.y/tl, fo=Math.min(1,tl);
  let nx=-hy, ny=hx;const bd=A.B.x*nx+A.B.y*ny;if(bd<0){nx=-nx;ny=-ny;}
  const bw=clamp(Math.abs(bd),.4,1);
  const L=tool==='hammer'?15:21, tip={x:H.x+hx*L*fo,y:H.y+hy*L*fo};
  const Q=(a,n)=>({x:tip.x+hx*a*fo+nx*n*bw,y:tip.y+hy*a*fo+ny*n*bw});
  const AP=bot.ctx.AP;
  g.lineJoin='round';
  if(tool==='bucket'){
    g.save();g.translate(H.x,H.y);g.rotate(P.bucketTilt*(A.fs||.6));
    g.strokeStyle='#6f87a3';g.lineWidth=1.6;g.beginPath();g.moveTo(-6.5,4);g.quadraticCurveTo(0,-4,6.5,4);g.stroke();
    g.beginPath();g.moveTo(-7.2,4);g.lineTo(7.2,4);g.lineTo(5.6,17);g.lineTo(-5.6,17);g.closePath();g.fillStyle='#9dbbdc';g.fill();
    g.fillStyle='rgba(255,255,255,.4)';g.fillRect(-6.2,7.8,12.4,1.6);
    g.beginPath();g.ellipse(0,4,7.2,2.2,0,0,TAU);g.fillStyle=P.bucketFill>.5?'#4fc3ff':'#6d84a3';g.fill();
    bot.anchors.tool=AP(0,4);
    g.restore();return;
  }
  /* a watering can: the spout is what waters, so it is where the tool is */
  if(tool==='can'){
    const sd=(A.fs||.6)<0?-1:1;
    g.save();g.translate(H.x,H.y);g.scale(sd,1);g.rotate(P.bucketTilt);
    g.strokeStyle='#5f86c9';g.lineWidth=2;g.beginPath();g.arc(0,2,5.6,Math.PI,TAU);g.stroke();
    g.strokeStyle='#6f9be0';g.lineWidth=3;g.lineCap='round';g.beginPath();g.moveTo(5,14);g.lineTo(14,5.4);g.stroke();
    g.strokeStyle='#dfe9fb';g.lineWidth=2.4;g.beginPath();g.moveTo(11.8,3.2);g.lineTo(16.4,7.6);g.stroke();
    rr(g,-7.4,3.6,14.8,13.6,3);g.fillStyle='#7ba7ea';g.fill();
    g.fillStyle='rgba(255,255,255,.42)';rr(g,-5.8,5.4,11.6,2.2,1.1);g.fill();
    g.fillStyle='rgba(30,50,110,.2)';rr(g,-7.4,13,14.8,4.2,2);g.fill();
    const e=AP(16,8);bot.anchors.tool=e;
    g.restore();return;
  }
  limb(g,[{x:H.x-hx*5*fo,y:H.y-hy*5*fo},tip],3.6,'#a46a35');
  const poly=(pts,fill)=>{g.beginPath();g.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)g.lineTo(pts[i].x,pts[i].y);g.closePath();g.fillStyle=fill;g.fill();};
  if(tool==='axe'){
    const p1=Q(-9,1.2),p2=Q(-10.5,10),c=Q(-4.5,16.5),p3=Q(2,10),p4=Q(.5,1.2);
    g.beginPath();g.moveTo(p1.x,p1.y);g.lineTo(p2.x,p2.y);g.quadraticCurveTo(c.x,c.y,p3.x,p3.y);g.lineTo(p4.x,p4.y);g.closePath();
    g.fillStyle='#dfe4ef';g.fill();g.strokeStyle=EDGE;g.lineWidth=1.2;g.stroke();
    const e1=Q(-9.6,9.6),ec=Q(-4.4,14.6),e2=Q(1.2,9.6);g.strokeStyle='#ffffff';g.lineWidth=1.3;g.beginPath();g.moveTo(e1.x,e1.y);g.quadraticCurveTo(ec.x,ec.y,e2.x,e2.y);g.stroke();
    poly([Q(-7,-1),Q(-7,-4.6),Q(-1,-4.6),Q(-1,-1)],'#e5505e');
    const e=Q(-4.5,14);bot.anchors.tool=AP(e.x,e.y);
  }else if(tool==='pick'){
    const a=Q(-2,-13),c1=Q(6,0),b=Q(-2,13),c2=Q(1.5,0);
    g.beginPath();g.moveTo(a.x,a.y);g.quadraticCurveTo(c1.x,c1.y,b.x,b.y);g.quadraticCurveTo(c2.x,c2.y,a.x,a.y);g.closePath();
    g.fillStyle='#cfd6e6';g.fill();g.strokeStyle=EDGE;g.lineWidth=1.2;g.stroke();
    poly([Q(-1.5,-2.2),Q(-1.5,2.2),Q(2.6,2.2),Q(2.6,-2.2)],'#e5505e');
    bot.anchors.tool=AP(b.x,b.y);
  }else if(tool==='hammer'){
    poly([Q(-3.4,-7),Q(3.4,-7),Q(3.4,8),Q(-3.4,8)],'#6b7396');
    const f1=Q(-3.4,5),f2=Q(3.4,5);g.strokeStyle='#d8dde9';g.lineWidth=2.2;g.beginPath();g.moveTo(f1.x,f1.y);g.lineTo(f2.x,f2.y);g.stroke();
    const e=Q(0,8);bot.anchors.tool=AP(e.x,e.y);
  }
}
function drawItem(g,kind,x,y,sc,t){
  if(!kind||sc<=.01)return;
  g.save();g.translate(x,y);g.scale(sc,sc);g.lineJoin='round';
  switch(kind){
    case'gem':{g.beginPath();g.moveTo(0,-6.5);g.lineTo(5.5,-1.5);g.lineTo(0,6.5);g.lineTo(-5.5,-1.5);g.closePath();g.fillStyle='#7cf1ff';g.fill();
      g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.moveTo(0,-6.5);g.lineTo(5.5,-1.5);g.lineTo(0,-1.5);g.lineTo(-5.5,-1.5);g.closePath();g.fill();break;}
    case'log':{rr(g,-10,-4.5,20,9,4.5);g.fillStyle='#b8783e';g.fill();g.beginPath();g.ellipse(8,0,3.2,4.5,0,0,TAU);g.fillStyle='#ecc08b';g.fill();break;}
    case'brick':{rr(g,-13,-9,26,18,3.2);g.fillStyle='#ee7b4e';g.fill();g.fillStyle='rgba(255,255,255,.28)';rr(g,-11,-7.4,22,3,1.5);g.fill();break;}
    case'crate':{rr(g,-11,-11,22,21,2.5);g.fillStyle='#cf8f4f';g.fill();g.strokeStyle='rgba(90,50,20,.6)';g.lineWidth=1.6;
      g.beginPath();g.moveTo(-8,-8);g.lineTo(8,7);g.moveTo(-11,-3.5);g.lineTo(11,-3.5);g.moveTo(-11,3);g.lineTo(11,3);g.stroke();break;}
    case'sack':{g.beginPath();g.moveTo(-3,-8);g.quadraticCurveTo(-11,-2,-9,6);g.quadraticCurveTo(0,11,9,6);g.quadraticCurveTo(11,-2,3,-8);g.closePath();
      g.fillStyle='#d8b27a';g.fill();g.fillStyle='#a87b45';rr(g,-4,-10,8,3.4,1.5);g.fill();break;}
    case'coin':{const sp=Math.abs(Math.cos((t||0)/90));g.beginPath();g.ellipse(0,0,Math.max(1,6*sp),6,0,0,TAU);g.fillStyle='#ffd34a';g.fill();break;}
    default:if(window.CC_JOBS)CC_JOBS.item(g,kind);   // a plank or a letter (jobs-art.js)
  }
  g.restore();
}

/* ================================================================ animations
   pose(P,t,ms,c): t runs 0..1 through the clip, ms is the time in it, and c
   is {fs: +1 facing right, -1 left, 0 toward or away from us; turn: the
   sign of a turn's yaw change; say: the line being said}. ev are the
   moments a host may want to answer — a hit, a step, a splash — as
   [t, kind]; what each one looks like is the host's business. */
const A={};
const def=o=>{A[o.id]=o;return o;};
def({id:'idle',dur:3400,loop:true,
  pose(P,t,ms){breathe(P,ms);
    const N=[0,.7,.7,0,-.6,-.6,0,.35], NY=[0,0,-.25,0,0,.25,0,-.3], per=1700, i=Math.floor(ms/per), u=(ms%per)/per;
    const a=N[(i+N.length-1)%N.length], b=N[i%N.length], ay=NY[(i+NY.length-1)%NY.length], by=NY[i%NY.length];
    const e=E.o3(seg(u,0,.07)), hz=E.io(seg(u,.04,.32));
    P.lookX=lerp(a,b,e);P.lookY=lerp(ay,by,e);P.headYaw=lerp(a,b,hz)*.3;P.headTilt=lerp(a,b,hz)*.035;}});
function walkPose(P,t,c,o){
  const w=t*TAU, s=Math.sin(w), co=Math.cos(w);
  P.fLz=-o.amp*co;P.fLy=Math.max(0,s)*o.lift;P.fRz=o.amp*co;P.fRy=Math.max(0,-s)*o.lift;
  P.fLp=-.26*co;P.fRp=.26*co; // toe up as a heel lands in front, heel up pushing off behind
  P.bob=o.bob[0]-o.bob[1]*Math.abs(s);P.lean=o.lean;P.roll=o.roll*s*(c.fs?.4:1);
  P.lP=o.arm*co;P.rP=-o.arm*co;P.lE=o.elb+.3*Math.max(0,co);P.rE=o.elb+.3*Math.max(0,-co);
  P.headTilt=.03*s;P.ant=-.3*(c.fs||0);P.bulb='run';P.gp=t;P.moving=true;
}
def({id:'walk',dur:620,loop:true,ev:[[0,'step'],[.5,'step']],
  pose(P,t,ms,c){walkPose(P,t,c,{amp:7,lift:5,bob:[1.1,2.4],lean:.1,roll:.03,arm:.5,elb:.4});}});
def({id:'run',dur:420,loop:true,ev:[[0,'step'],[.5,'step']],
  pose(P,t,ms,c){walkPose(P,t,c,{amp:10,lift:8,bob:[1.6,3.6],lean:.26,roll:.04,arm:.95,elb:1.25});
    P.lift=3*Math.max(0,Math.abs(Math.sin(t*TAU))-.55);P.expr='determined';P.ant=-.55*(c.fs||0);}});
def({id:'turn',dur:560,
  pose(P,t,ms,c){
    P.crouch=K(t,[[0,0],[.15,3,E.o2],[.38,-1],[.6,1.5],[1,0,E.o3]]);
    P.lift=K(t,[[0,0],[.15,0],[.38,4.5,E.o2],[.58,0,E.i2],[1,0]]);
    P.sy=K(t,[[0,1],[.15,.93],[.36,1.06],[.6,.94],[.8,1.02],[1,1]]);P.sx=1+(1-P.sy)*.8;
    P.fLy=K(t,[[0,0],[.2,0],[.35,3],[.5,0]]);P.fRy=K(t,[[0,0],[.35,0],[.5,3],[.65,0]]);
    P.lR=P.rR=.13+.22*Math.sin(PI*t);
    P.lookX=(c.turn||1)*.7*K(t,[[0,0],[.1,1,E.o3],[.55,1],[.9,0]]);}});
def({id:'collect',dur:800,ev:[[.3,'grab'],[.53,'toss']],
  pose(P,t){
    P.crouch=K(t,[[0,0],[.28,9],[.38,9],[.55,-1,E.o3],[.7,0]]);
    P.lean=K(t,[[0,0],[.28,.38],[.4,.3],[.55,-.06,E.o3],[.75,0]]);
    P.rP=K(t,[[0,.06],[.28,1.3],[.38,1.2],[.53,-2.3,E.o3],[.62,-2.05],[.86,.06]]);P.rE=K(t,[[0,.28],[.28,.2],[.4,.5],[.53,.9],[.86,.28]]);
    P.rG=t>.3&&t<.53?1:0;P.lP=K(t,[[0,.06],[.28,.7],[.55,.2],[.86,.06]]);
    P.headNod=K(t,[[0,0],[.25,.35],[.45,0]]);P.lookY=K(t,[[0,0],[.2,.8],[.4,.8],[.52,-.3],[.7,0]]);
    P.expr=t<.5?'focus':'happy';
    if(t>.3&&t<.53){P.carry='gem';P.carryHand='r';}}});
def({id:'chop',dur:950,ev:[[.47,'hit']],
  pose(P,t){
    P.tool='axe';
    P.rP=K(t,[[0,.35],[.36,3.35],[.47,1.15,E.i3],[.6,1.05,E.o2],[1,.35]]);P.rE=K(t,[[0,.7],[.36,.6],[.47,.15,E.i3],[.6,.25],[1,.7]]);
    P.rW=K(t,[[0,-.42],[.36,-2],[.47,-1.57,E.i3],[.6,-1.45],[1,-.42]]);P.rG=1;
    P.lP=K(t,[[0,.1],[.36,.75],[.47,-.45,E.i3],[.6,-.3],[1,.1]]);P.lE=K(t,[[0,.3],[.36,1],[.47,.3],[1,.3]]);
    P.lean=K(t,[[0,0],[.36,-.16],[.47,.2,E.i3],[.6,.17],[1,0]]);P.crouch=K(t,[[0,0],[.36,1.5],[.47,4,E.i3],[.62,3.5],[1,0]]);
    P.sy=K(t,[[0,1],[.36,1.05],[.47,.94,E.i3],[.56,1.01],[.66,.98],[1,1]]);P.sx=1+(1-P.sy)*.9;
    P.fRz=K(t,[[0,0],[.3,3],[.8,3],[1,0]]);P.fLz=K(t,[[0,0],[.3,-2],[.8,-2],[1,0]]);
    P.headNod=K(t,[[0,0],[.36,-.15],[.47,.2],[1,0]]);
    P.expr=t<.25?'neutral':(t>.46&&t<.6)?'grit':t<.75?'focus':'neutral';P.bulb='run';}});
def({id:'mine',dur:950,ev:[[.48,'hit']],
  pose(P,t){
    P.tool='pick';
    P.rP=K(t,[[0,.35],[.38,3.55],[.48,1.4,E.i3],[.62,1.3,E.o2],[1,.35]]);P.rE=K(t,[[0,.7],[.38,.5],[.48,.08,E.i3],[.62,.2],[1,.7]]);
    P.rW=K(t,[[0,-.42],[.38,-2.1],[.48,-1.6,E.i3],[.62,-1.5],[1,-.42]]);P.rG=1;
    P.lP=K(t,[[0,.1],[.38,.8],[.48,-.5,E.i3],[.62,-.3],[1,.1]]);P.lE=K(t,[[0,.3],[.38,1.1],[.48,.3],[1,.3]]);
    P.lean=K(t,[[0,0],[.38,-.2],[.48,.26,E.i3],[.62,.23],[1,0]]);P.crouch=K(t,[[0,0],[.38,1],[.48,6,E.i3],[.64,5],[1,0]]);
    P.sy=K(t,[[0,1],[.38,1.07],[.48,.92,E.i3],[.58,1.02],[.68,.98],[1,1]]);P.sx=1+(1-P.sy)*.9;
    P.fRz=K(t,[[0,0],[.3,3.5],[.8,3.5],[1,0]]);P.fLz=K(t,[[0,0],[.3,-2.5],[.8,-2.5],[1,0]]);
    P.headNod=K(t,[[0,0],[.38,-.2],[.48,.25],[1,0]]);
    P.expr=t<.25?'neutral':(t>.47&&t<.62)?'grit':t<.78?'focus':'neutral';P.bulb='run';}});
def({id:'scoop',dur:1100,ev:[[.33,'splash']],
  pose(P,t){
    P.tool='bucket';
    P.crouch=K(t,[[0,0],[.3,10],[.42,10],[.62,2,E.o3],[1,0]]);P.lean=K(t,[[0,0],[.3,.42],[.42,.4],[.62,.05],[1,0]]);
    P.rP=K(t,[[0,.3],[.3,1.25],[.42,1.2],[.62,.55,E.o3],[.8,.5],[1,.3]]);P.rE=K(t,[[0,.6],[.3,.2],[.42,.25],[.62,1.1],[1,.6]]);P.rG=1;
    P.bucketTilt=K(t,[[0,0],[.25,0],[.32,1.1],[.42,1.1],[.55,-.15,E.o2],[.66,.08],[.75,0]]);P.bucketFill=t>.4?1:0;
    P.lP=K(t,[[0,.06],[.3,.6],[.62,.1]]);P.lookY=K(t,[[0,0],[.2,.7],[.5,.7],[.65,0]]);
    P.expr=t<.3?'neutral':t<.6?'focus':'happy';}});
def({id:'water',dur:1000,ev:[[.34,'splash'],[.48,'splash'],[.62,'splash']],
  pose(P,t,ms){
    P.tool='can';
    P.crouch=K(t,[[0,0],[.28,3],[.7,3],[.9,0]]);P.lean=K(t,[[0,0],[.28,.2],[.7,.2],[.9,0]]);
    P.rP=K(t,[[0,.3],[.26,1.5,E.o2],[.72,1.45],[1,.3]]);P.rE=K(t,[[0,.6],[.26,.35],[.72,.35],[1,.6]]);P.rG=1;
    P.bucketTilt=K(t,[[0,0],[.2,0],[.32,.62],[.7,.62],[.84,-.06,E.o2],[1,0]])+(t>.32&&t<.7?.05*Math.sin(ms/60):0);
    P.lP=K(t,[[0,.06],[.28,.5],[.72,.4],[1,.06]]);P.lookY=K(t,[[0,0],[.2,.6],[.7,.6],[.85,0]]);
    P.expr=t<.25?'neutral':t<.7?'focus':'happy';}});
def({id:'build',dur:1050,ev:[[.25,'tap'],[.52,'hit']],
  pose(P,t){
    P.tool='hammer';
    P.rP=K(t,[[0,.3],[.18,2.3],[.25,.95,E.i3],[.32,.75,E.o2],[.45,2.6],[.52,1.05,E.i3],[.62,.9],[1,.3]]);
    P.rE=K(t,[[0,.7],[.18,.9],[.25,.45],[.45,.9],[.52,.4],[1,.7]]);
    P.rW=K(t,[[0,-.42],[.18,-1.27],[.25,-1.3,E.i3],[.45,-1.27],[.52,-1.35,E.i3],[1,-.42]]);P.rG=1;
    P.crouch=K(t,[[0,0],[.18,2],[.25,5],[.45,3],[.52,7],[.65,5],[1,0]]);P.lean=K(t,[[0,0],[.25,.3],[.45,.15],[.52,.36],[.65,.3],[1,0]]);
    P.lP=K(t,[[0,.06],[.25,.6],[.52,.7],[.8,.06]]);
    P.headNod=K(t,[[0,0],[.25,.2],[.45,.05],[.52,.25],[.7,.1],[.82,-.12],[.92,.05],[1,0]]);
    P.expr=t<.15?'neutral':t<.62?'focus':'happy';}});
def({id:'drop',dur:1000,ev:[[.66,'place']],
  pose(P,t){
    P.rP=K(t,[[0,.06],[.2,-2.6],[.26,-2.6],[.42,.9],[.62,1.35],[.72,1.3],[1,.06]]);P.rE=K(t,[[0,.28],[.2,1.6],[.26,1.6],[.42,1],[.62,.5],[1,.28]]);
    P.lP=K(t,[[0,.06],[.26,.2],[.42,.9],[.62,1.35],[.72,1.3],[1,.06]]);P.lE=K(t,[[0,.28],[.26,.4],[.42,1],[.62,.5],[1,.28]]);
    P.lR=P.rR=K(t,[[0,.13],[.3,-.08],[.7,-.08],[.9,.13]]);
    P.crouch=K(t,[[0,0],[.42,0],[.62,10],[.72,10],[.9,0]]);P.lean=K(t,[[0,0],[.42,.05],[.62,.35],[.72,.33],[.9,0]]);
    if(t>.26&&t<.66){P.carry='crate';P.carryHand='both';P.carryS=K(t,[[.26,.25],[.36,1,E.back]]);P.carryY=-2;}
    P.expr=t<.42?'neutral':t<.7?'focus':'happy';}});
def({id:'lift',dur:1200,ev:[[.25,'grab']],
  pose(P,t,ms){
    P.crouch=K(t,[[0,0],[.25,11],[.5,11],[.72,0,E.o3],[1,0]]);P.lean=K(t,[[0,0],[.25,.4],[.5,.32],[.72,-.06],[1,0]]);
    P.lP=P.rP=K(t,[[0,.06],[.25,1.3],[.5,1.25],[.72,.75,E.o3],[1,.75]]);P.lE=P.rE=K(t,[[0,.28],[.25,.25],[.5,.3],[.72,1.15],[1,1.15]]);
    P.lR=P.rR=K(t,[[0,.13],[.25,-.05],[1,-.05]]);P.lG=P.rG=t>.25?1:0;
    if(t>.3&&t<.5){P.x=.7*Math.sin(ms/28);P.sy=.96;P.sx=1.03;}
    if(t>.24){P.carry='brick';P.carryHand='both';P.carryY=K(t,[[.24,6],[.5,6],[.72,-2]]);}
    P.expr=t<.25?'focus':t<.55?'grit':'happy';}});
def({id:'carry',dur:760,loop:true,ev:[[0,'step'],[.5,'step']],
  pose(P,t,ms,c){walkPose(P,t,c,{amp:6,lift:4,bob:[1.5,3],lean:-.05,roll:.035,arm:0,elb:0});
    P.lP=P.rP=.75;P.lE=P.rE=1.15;P.lR=P.rR=-.05;P.lG=P.rG=1;P.carry='brick';P.carryHand='both';P.carryY=-2+1.2*Math.abs(Math.sin(t*TAU));P.expr='determined';}});
def({id:'sell',dur:1300,ev:[[.25,'coins']],
  pose(P,t){
    P.rP=K(t,[[0,.06],[.2,-2.4],[.28,-2.3],[.36,.06]]);P.rE=K(t,[[0,.28],[.2,1.4],[.36,.28]]);
    P.lift=K(t,[[0,0],[.3,0],[.42,10,E.o2],[.55,0,E.i2],[1,0]]);P.crouch=K(t,[[0,0],[.26,4],[.32,-1],[.55,3],[.65,0]]);
    P.sy=K(t,[[0,1],[.26,.92],[.34,1.08],[.55,.9],[.65,1.02],[.75,1]]);P.sx=1+(1-P.sy)*.8;
    P.lR=K(t,[[0,.13],[.3,.13],[.42,2.4,E.o3],[.72,2.3],[.88,.13]]);P.rR=K(t,[[0,.13],[.32,.13],[.44,2.4,E.o3],[.72,2.3],[.88,.13]]);
    P.lX=P.rX=K(t,[[0,-.06],[.42,.4],[.72,.4],[.88,-.06]]);P.lG=P.rG=t>.4&&t<.8?1:0;
    P.expr=t<.22?'neutral':t<.8?'coin':'happy';P.bulb=t>.3&&t<.85?'party':'idle';}});
def({id:'say',dur:2300,
  pose(P,t,ms){
    const on=t>.08&&t<.62?1:0;P.talk=on;
    P.lP=K(t,[[0,.06],[.1,.9,E.o3],[.62,.85],[.78,.06]])+.08*Math.sin(ms/120)*on;P.lR=K(t,[[0,.13],[.1,.55],[.62,.5],[.78,.13]]);P.lE=K(t,[[0,.28],[.1,1.3],[.62,1.25],[.78,.28]]);
    P.headNod=.07*Math.sin(ms/110)*on;P.headTilt=.06*sm(.05,.15,t)*(1-sm(.7,.9,t));
    P.expr=on?'talk':t>.62?'happy':'neutral';breathe(P,ms,.6);}});
def({id:'wave',dur:1600,
  pose(P,t,ms){
    const on=sm(.08,.2,t)*(1-sm(.82,.97,t));
    P.lift=K(t,[[0,0],[.06,0],[.14,4,E.o2],[.22,0,E.i2],[1,0]]);P.sy=K(t,[[0,1],[.06,.94],[.12,1.05],[.22,.95],[.3,1]]);P.sx=1+(1-P.sy)*.8;
    P.rR=lerp(.13,2.25,on);P.rX=lerp(-.06,.55+.45*Math.sin(ms/105),on);P.rE=lerp(.28,.1,on);
    P.headTilt=.08*on;P.roll=.025*on*Math.sin(ms/210);P.expr='happy';P.bulb='run';breathe(P,ms,.5);}});
def({id:'think',dur:2600,loop:true,
  pose(P,t,ms){
    breathe(P,ms,.7);P.rP=1.4;P.rR=-.3;P.rE=2;P.rX=-.2;P.rG=1;P.lP=.55;P.lR=-.25;P.lE=1.5;P.lX=-.4;
    P.headTilt=.1+.02*Math.sin(ms/700);P.lookX=.45;P.lookY=-.65;P.roll=.012*Math.sin(ms/1300);
    P.expr='think';P.bulb='think';}});
def({id:'wait',dur:1800,loop:true,
  pose(P,t,ms){
    breathe(P,ms,.6);P.fRp=.55*Math.max(0,Math.sin(t*TAU*3));P.fRz=2;
    P.lP=P.rP=-.5;P.lE=P.rE=.95;P.lR=P.rR=.05;
    P.prog=t;P.lookX=.5*Math.sin(t*TAU);P.headYaw=.12*Math.sin(t*TAU-.5);
    P.expr='wait';P.bulb='idle';P.glow=.3+.3*Math.sin(t*TAU*2);}});
def({id:'celebrate',dur:2000,ev:[[.2,'burst'],[.66,'land']],
  pose(P,t){
    P.crouch=K(t,[[0,0],[.12,10],[.2,-3,E.o3],[.62,-2],[.74,9,E.o2],[.84,0,E.o3],[1,0]]);
    P.lift=K(t,[[0,0],[.18,0],[.42,42,E.o2],[.66,0,E.i2],[1,0]]);
    P.sy=K(t,[[0,1],[.12,.88],[.2,1.18,E.o3],[.42,1.04],[.62,1.08],[.67,.8,E.o3],[.78,1.06],[.88,.98],[1,1]]);P.sx=1+(1-P.sy)*.9;
    P.yawAdd=K(t,[[0,0],[.2,0],[.6,TAU],[1,TAU]]);
    P.lR=P.rR=K(t,[[0,.13],[.12,-.05],[.24,2.5,E.o3],[.9,2.35],[1,.13]]);P.lX=P.rX=K(t,[[0,-.06],[.24,.35],[.9,.35],[1,-.06]]);
    P.lP=P.rP=K(t,[[0,.06],[.12,-.6],[.24,.06]]);P.lG=P.rG=t>.2&&t<.92?1:0;
    P.fLy=P.fRy=K(t,[[.2,0],[.3,6],[.55,6],[.64,0]]);
    P.expr=t<.2?'determined':t<.88?'love':'happy';P.bulb='party';P.glow=1;}});
/* walked into something: a lean into it, a recoil, a dizzy second. The
   shove toward the wall is the host's, as a fraction of a tile: nudge(t) */
def({id:'bump',dur:700,
  pose(P,t,ms){
    P.lean=K(t,[[0,0],[.2,.24,E.i2],[.32,-.2,E.o3],[.55,.05],[.8,0]]);
    P.sy=K(t,[[0,1],[.2,1.03],[.3,.9,E.o3],[.45,1.04],[.62,.99],[.75,1]]);P.sx=1+(1-P.sy)*.9;
    P.crouch=K(t,[[0,0],[.3,2.5],[.55,0]]);
    P.lP=P.rP=K(t,[[0,.06],[.2,.75],[.32,-.25],[.6,.06]]);P.lE=P.rE=K(t,[[0,.28],[.2,.9],[.4,.4],[.7,.28]]);
    P.headNod=K(t,[[0,0],[.2,.14],[.32,-.22],[.55,.05],[.8,0]]);P.ant=K(t,[[0,0],[.3,.55],[.5,-.3],[.75,0]]);
    P.headTilt=.08*Math.sin(ms/70)*sm(.3,.4,t)*(1-sm(.7,.95,t));
    P.expr=t<.22?'determined':t<.88?'dizzy':'neutral';P.bulb='error';}});
/* the run did not solve it: a shrug and a little head shake, never a sulk */
def({id:'oops',dur:1600,
  pose(P,t,ms){
    breathe(P,ms,.6);
    const on=sm(.06,.2,t)*(1-sm(.78,.96,t));
    P.headYaw=.3*Math.sin(t*TAU*2.5)*sm(.12,.25,t)*(1-sm(.6,.75,t));
    P.lR=P.rR=lerp(.13,.62,on);P.lE=P.rE=lerp(.28,1.25,on);P.lX=P.rX=lerp(-.06,.45,on);P.lP=P.rP=lerp(.06,-.12,on);
    P.lift=K(t,[[0,0],[.08,0],[.16,2.5,E.o2],[.26,0,E.i2],[1,0]]);
    P.crouch=1.5*on;P.headNod=.1*on;P.headTilt=.07*on;
    P.expr=t<.12?'surprised':'sad';P.bulb='error';}});
/* a bag too full to close: the walk turns into a slog. Short, heavy steps,
   bent under the pack, both hands on the straps */
def({id:'heavy',dur:760,loop:true,ev:[[0,'step'],[.5,'step']],
  pose(P,t,ms,c){walkPose(P,t,c,{amp:5,lift:2.6,bob:[2.4,3.6],lean:.24,roll:.07,arm:0,elb:0});
    P.lP=P.rP=.42;P.lE=P.rE=2.05;P.lR=P.rR=.05;P.lX=P.rX=-.2;P.lG=P.rG=1;
    P.headNod=.12+.05*Math.abs(Math.sin(t*TAU));P.crouch=2.2;
    P.packScale=1.22+.04*Math.abs(Math.sin(t*TAU));P.packFull=true;P.packFill=1;
    P.expr=(Math.floor(ms/1900)%3===2)?'tired':'grit';}});
/* one step from the water: it tips over the edge, windmills, and just
   catches itself. The lean toward the water is the host's: teeter(t) */
def({id:'teeter',dur:1000,ev:[[.3,'splash'],[.55,'splash']],
  pose(P,t,ms){
    const w=sm(.15,.25,t)*(1-sm(.62,.75,t));
    P.lean=K(t,[[0,0],[.18,.42,E.o2],[.62,.36],[.78,-.14,E.o3],[.92,.03],[1,0]])+.07*Math.sin(ms/62)*w;
    P.crouch=K(t,[[0,0],[.18,3],[.62,2.5],[.78,0]]);
    P.fRy=K(t,[[0,0],[.15,0],[.25,5],[.62,4],[.75,0]]);P.fRz=K(t,[[0,0],[.25,-3],[.7,-3],[.8,0]]);
    P.lR=lerp(.13,1.5+1.05*Math.sin(ms/80),w);P.rR=lerp(.13,1.5+1.05*Math.sin(ms/80+PI),w);
    P.lE=P.rE=lerp(.28,.3,w);P.lX=P.rX=lerp(-.06,.3,w);
    P.headNod=K(t,[[0,0],[.18,.3],[.62,.25],[.78,-.12],[1,0]]);P.ant=K(t,[[0,0],[.2,.6],[.5,-.5],[.78,.35],[1,0]]);
    P.expr=t<.12?'neutral':t<.74?'surprised':t<.95?'grit':'happy';}});
/* a bag that will not take one more: shoved in, it pops back out, and a
   shrug. The thing that flies out is the host's, at 'pop' */
def({id:'stuff',dur:1100,ev:[[.52,'pop']],
  pose(P,t){
    P.rP=K(t,[[0,.06],[.18,-2.5],[.45,-2.6],[.52,-1.6,E.o3],[.62,.06]]);P.rE=K(t,[[0,.28],[.18,1.5],[.45,1.7],[.62,.28]]);
    P.lP=K(t,[[0,.06],[.25,-1.4],[.45,-1.5],[.55,.06]]);P.lE=K(t,[[0,.28],[.25,1.2],[.55,.28]]);
    P.packScale=K(t,[[0,1.1],[.3,1.1],[.46,.9],[.52,1.32,E.o3],[.7,1.16]]);P.packFull=true;P.packFill=1;
    P.lean=K(t,[[0,0],[.3,-.12],[.46,.16],[.56,-.08],[.7,0]]);
    P.lift=K(t,[[0,0],[.5,0],[.56,3,E.o2],[.64,0,E.i2],[1,0]]);
    const sh=sm(.66,.74,t)*(1-sm(.9,1,t));
    P.lR=lerp(P.lR,.62,sh);P.rR=lerp(P.rR,.62,sh);P.lE=lerp(P.lE,1.25,sh);P.rE=lerp(P.rE,1.25,sh);P.lX=P.rX=lerp(-.06,.45,sh);
    P.expr=t<.4?'grit':t<.66?'surprised':'sad';}});
/* nothing left in the battery for that: it tries, and sags */
def({id:'slump',dur:1000,
  pose(P,t,ms,c){
    const s=E.o3(seg(t,.1,.45));
    P.crouch=5*s;P.lean=.18*s;P.headNod=.4*s;P.energy=.05;P.screen=1-.2*s;
    P.lP=P.rP=lerp(.06,.02,s);P.lR=P.rR=lerp(.13,.04,s);P.lE=P.rE=lerp(.28,.08,s);
    P.ant=.75*s*(c.fs||1);P.sy=1-.04*s;P.sx=1+.03*s;
    P.expr=t<.12?'determined':'tired';P.bulb='sleep';}});
/* the program ran to its end: a little hop and a fist in the air */
def({id:'done',dur:900,
  pose(P,t,ms){
    P.lift=K(t,[[0,0],[.12,0],[.3,6,E.o2],[.48,0,E.i2],[1,0]]);
    P.sy=K(t,[[0,1],[.12,.92],[.24,1.06],[.48,.93],[.6,1.02],[.75,1]]);P.sx=1+(1-P.sy)*.8;
    P.rR=K(t,[[0,.13],[.2,2.3,E.o3],[.7,2.2],[.95,.13]]);P.rE=K(t,[[0,.28],[.2,1.5],[.7,1.4],[.95,.28]]);P.rG=t>.15&&t<.85?1:0;
    P.headTilt=.06*sm(.1,.3,t)*(1-sm(.7,.95,t));P.expr='happy';P.bulb='party';breathe(P,ms,.4);}});
/* a level up while it works: arms up, on the move, no leap */
def({id:'cheer',dur:1600,
  pose(P,t,ms){
    const on=sm(0,.12,t)*(1-sm(.82,1,t));
    P.lR=P.rR=lerp(.13,2.3+.18*Math.sin(ms/95),on);P.lE=P.rE=lerp(.28,.35,on);P.lX=P.rX=lerp(-.06,.3,on);P.lG=P.rG=on>.5?1:0;
    P.headTilt=-.06*on;P.expr=t<.6?'love':'happy';P.bulb='party';P.glow=on;}});
/* left alone long enough: a stretch and a yawn */
def({id:'yawn',dur:1800,
  pose(P,t,ms){
    const up=sm(.08,.35,t)*(1-sm(.62,.85,t));
    P.lR=P.rR=lerp(.13,2.4,up);P.lE=P.rE=lerp(.28,.15,up);P.lX=P.rX=lerp(-.06,.2,up);
    P.headTilt=-.12*up;P.lift=1.5*up;P.sy=1+.05*up;P.sx=1-.03*up;
    const y=sm(.28,.36,t)*(1-sm(.62,.7,t));P.talk=y;
    P.expr=y>.2?'yawn':t>.7?'tired':'neutral';breathe(P,ms,1.2,3000);}});
/* woken with a start */
def({id:'startle',dur:600,
  pose(P,t){
    P.lift=K(t,[[0,0],[.15,7,E.o2],[.4,0,E.i2],[1,0]]);
    P.sy=K(t,[[0,.85],[.15,1.1],[.4,.9],[.55,1.03],[.7,1]]);P.sx=1+(1-P.sy)*.8;
    P.lR=P.rR=K(t,[[0,.13],[.15,.9],[.5,.3],[.8,.13]]);P.ant=K(t,[[0,.6],[.2,-.6],[.45,.3],[.7,0]]);
    P.expr=t<.5?'surprised':'neutral';}});
def({id:'tired',dur:3000,loop:true,
  pose(P,t,ms,c){
    breathe(P,ms,1.5,3000);P.energy=.08;P.lean=.15;P.crouch=2.5;P.headNod=.28+.04*Math.sin(ms/1500*PI);
    P.lP=P.rP=.02;P.lR=P.rR=.04;P.lE=P.rE=.1;P.ant=.75*(c.fs||1);
    const y=sm(.55,.62,t)*(1-sm(.8,.86,t));P.talk=y;P.headTilt=-.15*y;P.headNod-=.3*y;P.lR=P.rR=.04+.5*y;
    P.expr=y>.2?'yawn':'tired';P.bulb='sleep';}});
def({id:'rest',dur:3600,loop:true,ev:[[.1,'z'],[.45,'z'],[.8,'z']],
  pose(P,t,ms,c){
    breathe(P,ms,1.6,3600);P.crouch=15;P.fLz=P.fRz=19;P.lP=P.rP=.25;P.lR=P.rR=.4;P.lE=P.rE=.1;
    P.headNod=.3;P.headTilt=.08+.03*Math.sin(ms/1800*PI);P.lean=-.06;P.ant=.55*(c.fs||1);
    P.expr='sleep';P.screen=.85;P.bulb='sleep';P.charge=true;}});

/* one pose, by name. Loops read ms; a one-shot reads t */
function pose(id,t,ms,c,into){
  const a=A[id]||A.idle, P=into||P0();
  a.pose(P,a.loop?((ms%a.dur)+a.dur)%a.dur/a.dur:clamp(t,0,1),ms||0,c||{fs:0});
  return P;
}
/* the moments of a clip crossed between two of its times */
function events(id,t0,t1){
  const a=A[id];if(!a||!a.ev||t1<=t0)return [];
  const out=[];
  for(const [tn,kind] of a.ev)if(t0<tn&&t1>=tn)out.push(kind);
  return out;
}

/* ---------------------------------------------------------------- the still robot
   A board or a preview is drawn from scratch every frame, and has to come
   out the same every time for the same inputs, so it gets a robot with no
   springs, no random blink and no memory. */
const still=new Bot('#ffb830',2);
function drawStill(g,X,Y,s,yaw,color,P,o){
  o=o||{};
  still.color=color;still.lock=true;still.yaw=still.hyaw=yaw;still.hlag=0;
  const r=still.restOf(P);still.ant={x:r.x,y:r.y};still.bv=0;still.swapK=1;still.expr=P.expr||'neutral';still.exprNext=null;
  still.anchors={};still.hatS=HAT_REST;
  still.draw(g,P,X,Y,s,o);
  return still.anchors;
}
/* the three poses a preview can strike, sampled from the same clips the
   world robot plays */
function boardPose(kind,t){
  if(kind==='work')return pose('chop',((t/A.chop.dur)%1+1)%1,t,{fs:1});
  if(kind==='walk')return pose('walk',0,t,{fs:1});
  return pose('idle',0,t,{fs:0});
}

/* Where a robot stands on a tile, and how big it is there — the same for
   every host that puts one on a grid (the world and a board; the Tower
   stands it on the projected centre of its cell, which is the same spot in
   3D). Its feet are FOOT of a tile below the tile's centre, where the
   trees and rocks stand on theirs: on the tile's bottom edge it read as
   standing on the line between two. UNIT is one rig unit, in tiles. */
const FOOT=.28, UNIT=1/82.5;
/* how tall it stands, in rig units, for whatever a host puts over or on it
   (a name, a carried block, the tap that picks it): just above the light,
   the same under a hat, and where its hands hold a thing up from */
const TALL=80, TALL_HAT=86, HOLD=22;
/* how tall a robot of this kind stands for a host — a hat only on Robo */
function tallOf(kind,hat){const K=kindOf(kind);return hat&&K.wear.hat?TALL_HAT:K.tall;}
/* how far a bump carries the robot toward what it hit, in tiles */
function nudge(t){return t<.2?.16*E.i2(t/.2):.16*(1-E.o3(clamp((t-.2)/.3,0,1)));}
/* how far a teeter leans it out over the water, in tiles */
function teeter(t){return K(t,[[0,0],[.18,.2,E.o2],[.62,.18],[.8,-.03,E.o3],[1,0]]);}
/* three little stars circling a dazed head. (x,y) is the top of the head
   and s one rig unit, both in the caller's space */
function stars(g,x,y,s,t,a){
  if(a<=.01)return;
  g.save();
  for(let i=0;i<3;i++){
    const ang=t/240+i*TAU/3, front=Math.sin(ang)>0;
    const px=x+Math.cos(ang)*15*s, py=y-3*s+Math.sin(ang)*4.5*s, r=(front?3.6:2.8)*s;
    g.globalAlpha=a*(front?1:.65);
    g.beginPath();
    for(let k=0;k<10;k++){const rr2=k%2?r*.45:r, q=k*PI/5-PI/2+t/300;
      g.lineTo(px+Math.cos(q)*rr2,py+Math.sin(q)*rr2);}
    g.closePath();g.fillStyle='#ffe27a';g.fill();
    g.beginPath();g.arc(px,py,r*.28,0,TAU);g.fillStyle='#fff8d6';g.fill();
  }
  g.restore();
}

const bots=new WeakMap();
window.CC_RIG={
  Bot, P0, mix:mixPose, anim:A, pose, events, drawItem, drawStill, boardPose, nudge, teeter, stars, FOOT, UNIT, TALL, TALL_HAT, HOLD, EXP, DIRYAW,
  KINDS:Object.keys(KIND), kindWear:k=>Object.assign({},kindOf(k).wear), tallOf,
  /* one Bot per game robot, held beside it rather than on it, so it never
     reaches a save */
  botFor(r){let b=bots.get(r);if(!b){b=new Bot(r.color||'#ffb830',r.dir==null?2:r.dir);bots.set(r,b);}return b;}
};
})();
