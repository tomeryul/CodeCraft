"use strict";
/* =====================================================================
   CodeCraft — sound
   ---------------------------------------------------------------------
   Everything the game says out loud, except the tune (music.js), and the
   instruments the tune is played on.

   Until v279 there was one sound: a triangle wave at some pitch for some
   milliseconds. An axe, a coin, a refusal and a level-up were the same
   beep at different heights, so none of them said anything. Now a sound is
   a NAME for what happened — sfx("chop"), sfx("coin"), sfx("no") — and the
   table below says what that is made of.

   There is still no audio file. A sound is a recipe: ringing wood, a puff
   of noise, a pitch that slides, a small robot's voice. It is worked out
   once, the first time it is needed, into a short buffer, and after that
   playing it costs a phone next to nothing.

   The palette, so the next sound belongs with the rest:
     - wood, tin and small bells, played by hand. No synth, no buzz.
     - ONE key. Everything with a pitch is on C D E G A, the five notes
       that fit under both themes, so a tap is never a wrong note.
     - up is yes, down is no, two low knocks is "not that".
     - what repeats is quiet, what is rare is loud (LOUD, below).
     - what is heard a hundred times a session has several takes, and
       never plays the same one twice in a row.
   ===================================================================== */
let actx=null;     // the game's one AudioContext; music.js plays in it too

window.CC_SOUND=(function(){
const SR=44100, TAU=Math.PI*2;
let FS=SR;                         // what is being made now; a soft pad is made at half of it
/* a sine from a table: a voice asks for a dozen of them a sample, and
   Math.sin was most of the time a sound took to make */
const TN=8192, WAVE=new Float32Array(TN), TK=TN/TAU;
for(let i=0;i<TN;i++)WAVE[i]=Math.sin(TAU*i/TN);
const sin=p=>WAVE[(p*TK)&(TN-1)];
const hz=m=>440*Math.pow(2,(m-69)/12);
const dB=v=>Math.pow(10,v/20);
/* noise that is the same every time it is made */
function seeded(s){
  return ()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);
    t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};
}

/* ---------------- what a sound is made of ----------------
   Each of these ADDS itself to a buffer, `at` seconds in. */
/* one ringing partial: a struck thing is a handful of these */
function ring(b,at,f,a,t60){
  if(f>FS*.45||a===0)return;
  const w=TAU*f/FS, r=Math.pow(.001,1/(t60*FS)), c=2*r*Math.cos(w), r2=r*r;
  const i0=Math.round(at*FS), n=Math.min(b.length,i0+Math.ceil(t60*1.25*FS));
  let y1=0,y2=-a*Math.sin(w)/r;
  for(let i=i0;i<n;i++){b[i]+=y1;const y=c*y1-r2*y2;y2=y1;y1=y;}
}
/* a puff of noise through a filter whose pitch may slide from f to f2 */
function hiss(b,at,dur,a,kind,f,f2,q,att,seed){
  const rnd=seeded(seed||7), i0=Math.round(at*FS), n=Math.min(b.length-i0,Math.round(dur*FS));
  const A=Math.max(1,Math.round((att||.001)*FS)), fall=Math.pow(.001,1/Math.max(1,n-A)), k=1/(q||.7);
  // what of the filter is kept: low, band or high (x - k*band - low)
  const L=kind==="lp"?1:kind==="bp"?0:-1, B=kind==="lp"?0:kind==="bp"?k:-k, X=kind==="hp"?1:0;
  let z1=0,z2=0,g=0,e=a,h1=0,h2=0,h3=0;
  for(let i=0;i<n;i++){
    if(i%32===0){
      g=Math.tan(Math.PI*Math.min(.45,(f*Math.pow((f2||f)/f,i/n))/FS));
      h1=1/(1+g*(g+k));h2=g*h1;h3=g*h2;
    }
    const x=rnd()*2-1, v3=x-z2, v1=h1*z1+h2*v3, v2=z2+h2*z1+h3*v3;
    z1=2*v1-z1;z2=2*v2-z2;
    if(i>A)e*=fall;
    b[i0+i]+=(X*x+B*v1+L*v2)*(i<A?a*i/A:e);
  }
}
/* a tone that slides: a pop, a thud, a boing */
function glide(b,at,dur,f,f2,a,harm,att){
  const i0=Math.round(at*FS), n=Math.min(b.length-i0,Math.round(dur*FS));
  const A=Math.max(1,Math.round((att||.002)*FS)), fall=Math.pow(.001,1/Math.max(1,n-A)), H=harm||[1];
  const m=Math.round(n*.6), slide=Math.pow(f2/f,1/m);
  let p=0,e=1,w=TAU*f/FS;
  for(let i=0;i<n;i++){
    p+=w;if(i<m)w*=slide;
    if(i>A)e*=fall;
    let v=0;for(let h=0;h<H.length;h++)if(H[h])v+=H[h]*sin(p*(h+1));
    b[i0+i]+=v*a*(i<A?i/A:e);
  }
}
/* the robot's voice: a hum shaped by a mouth. `f` is the pitch, start to
   end; `m` the mouth, from one vowel to another */
const MOUTH={oo:[320,870],oh:[470,840],ah:[760,1180],eh:[560,1850],ee:[300,2350]};
function speak(b,at,dur,f,f2,m,m2,a){
  const i0=Math.round(at*FS), n=Math.min(b.length-i0,Math.round(dur*FS));
  const M=MOUTH[m], N=MOUTH[m2||m], amp=new Float32Array(16);
  let p=0,top=1;
  for(let i=0;i<n;i++){
    const u=i/n, s=u*u*(3-2*u), F=f*Math.pow(f2/f,s);
    if(i%64===0){
      const a1=M[0]+(N[0]-M[0])*s, a2=M[1]+(N[1]-M[1])*s;
      top=Math.min(15,Math.floor(5200/F));
      for(let k=1;k<=top;k++){
        const x=k*F, d1=(x-a1)/170, d2=(x-a2)/260;
        amp[k]=(1/(1+d1*d1)+.6/(1+d2*d2)+.05)/Math.sqrt(k);
      }
    }
    p+=TAU*F/FS;
    let v=0;for(let k=1;k<=top;k++)v+=amp[k]*sin(p*k);
    b[i0+i]+=v*a*Math.min(1,u*14)*Math.min(1,(1-u)*5);
  }
}

/* ---------------- the instruments ----------------
   One note each. A struck bar rings at its own set of partials, and that
   set is what the ear calls "wood" or "tin" or "bell". */
const INST={
  /* a thumb piano: the tune, and the notes of a running program */
  kal:{sec:1.5,make(b,f){
    ring(b,0,f,1,1.25);ring(b,0,f*2.002,.12,.5);ring(b,0,f*5.4,.13,.11);ring(b,0,f*8.7,.05,.05);
    ring(b,0,Math.min(620,f*.5+190),.1,.05);hiss(b,0,.012,.3,"lp",1800,900,.7,.001,3);}},
  /* wooden bars and a soft mallet */
  mar:{sec:.9,make(b,f){
    const l=Math.pow(262/f,.55);
    ring(b,0,f,1,.75*l);ring(b,0,f*3.98,.26,.17*l);ring(b,0,f*9.7,.08,.05);
    hiss(b,0,.014,.5,"lp",1300,500,.7,.001,5);}},
  /* little metal bars: rewards only */
  glk:{sec:1.7,make(b,f){
    ring(b,0,f,1,1.6);ring(b,0,f*2.756,.3,.7);ring(b,0,f*5.404,.12,.28);ring(b,0,f*8.93,.04,.1);
    hiss(b,0,.006,.18,"hp",4000,4000,.7,.0005,9);}},
  /* a music box, for the night */
  box:{sec:1.6,make(b,f){
    ring(b,0,f,1,1.3);ring(b,0,f*2.01,.32,.7);ring(b,0,f*3.03,.14,.35);ring(b,0,f*6.2,.1,.12);
    hiss(b,0,.005,.2,"hp",5000,5000,.7,.0005,11);}},
  /* a clay flute: it breathes, and shakes a little once it has settled */
  oca:{sec:1.5,hold:true,make(b,f){
    const n=b.length;let p=0;
    for(let i=0;i<n;i++){
      const t=i/FS, vib=1+.0042*sin(TAU*5.1*t)*Math.min(1,Math.max(0,(t-.22)/.3))-(t<.1?.012*(1-t*10):0);
      p+=TAU*f*vib/FS;
      b[i]+=(sin(p)+.09*sin(2*p)+.12*sin(3*p)+.02*sin(5*p))*Math.min(1,t/.05)*(1-.18*Math.min(1,t/1.2));
    }
    hiss(b,0,.12,.25,"bp",f*2,f*2,2,.02,13);hiss(b,.02,1.4,.05,"bp",f*2,f*2,3,.1,17);}},
  /* a round plucked bass. Its fundamental is below what a phone's speaker
     can move, so most of what is heard there is its second and third */
  bas:{sec:1.2,make(b,f){
    ring(b,0,f,1,1.2);ring(b,0,f*2,.75,.85);ring(b,0,f*3,.42,.55);ring(b,0,f*4,.2,.32);ring(b,0,f*5,.09,.2);
    hiss(b,0,.016,.35,"lp",900,300,.7,.001,19);}},
  /* a held chord note: three voices a hair apart, so it moves by itself */
  pad:{sec:3.1,hold:true,half:true,make(b,f){
    for(const d of [1,1.0021,.9981])for(let k=1;k<=4;k++)
      ring(b,0,f*d*k,1/Math.pow(k,1.7),k<2?90:30);
    const n=b.length;for(let i=0;i<n;i++)b[i]*=Math.min(1,i/(SR*.4));}},
  kick:{sec:.3,flat:true,make(b){glide(b,0,.24,128,46,1,[1,.28,.1]);hiss(b,0,.012,.35,"lp",2400,700,.7,.0005,21);}},
  brsh:{sec:.22,flat:true,make(b){hiss(b,0,.19,.8,"bp",2300,1700,.6,.006,23);ring(b,0,188,.35,.09);ring(b,0,331,.2,.06);}},
  shk:{sec:.1,flat:true,make(b){hiss(b,0,.075,1,"bp",6800,7600,.9,.014,25);}},
  tik:{sec:.09,flat:true,make(b){ring(b,0,1047,1,.05);ring(b,0,2700,.4,.022);hiss(b,0,.004,.3,"hp",3000,3000,.7,.0005,27);}}
};

/* ---------------- how loud ----------------
   In dB, measured the way a phone plays it: nothing under 300Hz, the
   loudest twentieth of a second. A recipe is written for its colour and
   this sets its level, so a new sound is as loud as the others of its kind
   without anybody listening for it. A little score (`play`) is the sum of
   its notes, so there it is the notes' own numbers that have to be kept
   down: test/sound.js says when they are not. */
const LOUD={faint:-41,quiet:-35,tap:-32,work:-28,say:-28,gain:-25,win:-22};
function level(b,fs){
  fs=fs||SR;
  const w=Math.tan(Math.PI*300/fs), k=Math.SQRT2, n=1/(1+k*w+w*w), a1=2*(w*w-1)*n, a2=(1-k*w+w*w)*n;
  const win=Math.round(fs*.05);
  let x1=0,x2=0,y1=0,y2=0,s=0,best=0,c=0;
  for(let i=0;i<b.length;i++){
    const x=b[i], y=(x-2*x1+x2)*n-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;
    s+=y*y;if(++c===win){if(s>best)best=s;s=0;c=0;}
  }
  if(s>best)best=s;
  return best>0?10*Math.log10(best/win):-120;
}
function finish(b,want,fs){
  const g=dB(want-level(b,fs)), n=b.length, out=Math.min(n,Math.round((fs||SR)*.012));
  let peak=0;
  for(let i=0;i<n;i++){b[i]*=g*(i>=n-out?(n-i)/out:1);const v=Math.abs(b[i]);if(v>peak)peak=v;}
  if(peak>.7){const k=.7/peak;for(let i=0;i<n;i++)b[i]*=k;}
  return b;
}

/* ---------------- the table ----------------
   `make(b,v)`   a recipe; v is the take, 0..takes-1
   `play`        or a little score: [instrument, note, when, how loud 0..1]
   `loud`        its level, from LOUD
   `takes`       how many different ones there are of it
   `vary`        how far the pitch may wander from one to the next, in %
   `gap`         ms before the same one may sound again
   `wet`         in the room, not in the hand
   `duck`        the tune steps back this many seconds for it */
const TAKE=[1,1.045,.957,1.022,.98,1.07];
const S={
  /* --- the hand on the screen --- */
  tap:{sec:.09,loud:"quiet",takes:3,make(b,v){const f=1047*TAKE[v];ring(b,0,f,1,.055);ring(b,0,f*2.62,.35,.02);hiss(b,0,.005,.4,"lp",3200,1500,.7,.0005,31+v);}},
  on:{loud:"tap",play:[["mar",79,0,.7],["mar",84,.06,1]]},
  off:{loud:"tap",play:[["mar",84,0,.8],["mar",79,.06,.8]]},
  open:{loud:"tap",play:[["kal",72,0,.7],["kal",79,.05,1]]},
  back:{loud:"tap",play:[["kal",79,0,.7],["kal",72,.05,.9]]},
  /* not that: two low knocks on the table, never a buzzer */
  no:{sec:.3,loud:"tap",gap:180,make(b){for(const [t,f,a] of [[0,233,1],[.1,208,.9]]){ring(b,t,f,a,.1);ring(b,t,f*2.3,a*.7,.07);ring(b,t,f*3.9,a*.25,.03);hiss(b,t,.012,a*.5,"lp",1400,500,.7,.001,41);}}},
  locked:{sec:.34,loud:"tap",gap:180,make(b){ring(b,0,1980,.35,.05);ring(b,0,3120,.2,.04);hiss(b,0,.01,.5,"bp",2600,2600,1.5,.0005,43);ring(b,.09,261,1,.12);ring(b,.09,640,.5,.07);hiss(b,.09,.02,.5,"lp",1200,400,.7,.001,44);}},
  gone:{sec:.26,loud:"tap",make(b){hiss(b,0,.2,.8,"bp",2600,420,.9,.012,47);glide(b,.02,.14,420,190,.5,[1,.3]);}},
  pick:{sec:.1,loud:"tap",takes:3,make(b,v){glide(b,0,.075,430*TAKE[v],830*TAKE[v],1,[1,.25]);hiss(b,0,.006,.5,"hp",2600,2600,.7,.0005,51+v);}},
  /* a block clicks home: a hard edge, then the hollow of the piece */
  snap:{sec:.16,loud:"work",takes:4,make(b,v){const k=TAKE[v];hiss(b,0,.006,1,"hp",2800,2800,.7,.0004,55+v);ring(b,.004,523*k,1,.07);ring(b,.004,1360*k,.6,.04);ring(b,.004,2450*k,.25,.02);hiss(b,.018,.008,.4,"bp",3400,3400,1,.0005,65+v);ring(b,.02,784*k,.4,.05);}},
  undo:{loud:"tap",play:[["mar",76,0,.7],["mar",72,.05,.8]]},
  copy:{loud:"tap",play:[["mar",79,0,.7],["mar",79,.07,.9]]},
  save:{loud:"gain",play:[["mar",72,0,.7],["mar",79,.07,.8],["glk",84,.14,.7]],wet:1},
  paint:{sec:.09,loud:"quiet",takes:4,gap:30,make(b,v){glide(b,0,.05,560*TAKE[v],420*TAKE[v],1,[1,.2]);hiss(b,0,.03,.5,"bp",1900,1200,1,.003,71+v);}},

  /* --- a program --- */
  run:{loud:"gain",gap:200,play:[["kal",67,0,.6],["kal",72,.055,.7],["kal",76,.11,.8],["kal",79,.165,1]]},
  bump:{sec:.3,loud:"work",takes:2,make(b,v){const k=TAKE[v];glide(b,0,.13,250*k,150*k,.9,[1,.4,.15]);ring(b,0,402*k,.8,.12);ring(b,0,731*k,.6,.1);ring(b,0,1290*k,.3,.06);hiss(b,0,.014,.6,"lp",2200,800,.7,.0008,81+v);}},
  miss:{sec:.2,loud:"tap",make(b){hiss(b,0,.15,.8,"bp",900,1900,1.1,.04,85);glide(b,.02,.1,300,240,.3,[1,.3]);}},
  brick:{sec:.24,loud:"work",takes:3,make(b,v){const k=TAKE[v];glide(b,0,.09,240*k,130*k,.8,[1,.4]);ring(b,0,618*k,.7,.06);ring(b,0,1180*k,.45,.05);ring(b,0,2030*k,.2,.03);hiss(b,0,.045,.6,"lp",2600,700,.7,.001,91+v);}},
  lift:{sec:.2,loud:"work",takes:2,make(b,v){hiss(b,0,.06,.4,"bp",1500,2600,1,.02,95+v);glide(b,.035,.09,360,700*TAKE[v],1,[1,.25]);}},
  fill:{sec:.45,loud:"work",make(b){glide(b,.05,.2,210,75,1,[1,.5,.25]);ring(b,.05,512,.5,.09);hiss(b,.05,.09,.8,"lp",1900,400,.7,.001,97);for(let i=0;i<4;i++)ring(b,.14+i*.055,900+i*170-(i%2)*300,.16,.04);}},
  hop:{sec:.26,loud:"work",make(b){glide(b,0,.2,300,690,1,[1,.35,.1],.008);}},
  dig:{sec:.3,loud:"work",takes:2,make(b,v){hiss(b,0,.12,1,"bp",800,1800,.9,.01,101+v);hiss(b,.12,.14,.6,"lp",1500,500,.7,.004,103+v);ring(b,.12,240,.4,.06);}},
  key:{loud:"gain",play:[["glk",88,0,.7],["glk",93,.07,.8],["glk",96,.14,1]],wet:1},
  portal:{sec:.5,loud:"gain",wet:1,make(b){for(let i=0;i<7;i++)ring(b,i*.045,hz([72,76,79,84,88,91,96][i]),.5+i*.05,.3);hiss(b,0,.36,.35,"bp",700,5200,1.6,.12,107);}},
  beep:{sec:.12,loud:"work",make(b){ring(b,0,1319,1,.08);ring(b,0,2637,.3,.05);hiss(b,0,.004,.3,"hp",3000,3000,.7,.0005,109);}},
  crack:{loud:"gain",play:[["tik",84,0,.8],["mar",79,.07,.7],["glk",88,.13,.8],["glk",91,.2,1]],wet:1},
  jam:{sec:.45,loud:"work",make(b){for(const t of [0,.13,.26]){ring(b,t,277,1,.1);ring(b,t,392,.8,.1);ring(b,t,1100,.2,.03);}}},

  /* --- the world --- */
  chop:{sec:.3,loud:"work",takes:4,vary:3,make(b,v){const k=TAKE[v];hiss(b,0,.016,1.3,"bp",2100*k,1300,.8,.0006,121+v);ring(b,0,236*k,.9,.11);ring(b,0,517*k,1,.09);ring(b,0,942*k,.6,.055);ring(b,0,1530*k,.35,.03);hiss(b,.02,.07,.22,"bp",3600,2400,1,.004,125+v);}},
  fell:{sec:1,loud:"work",make(b){const r=seeded(5);for(let i=0;i<9;i++){const t=.02+i*.032+r()*.02;hiss(b,t,.012,.4+r()*.5,"bp",1100+r()*1500,900,1,.0005,131+i);ring(b,t,420+r()*500,.35,.03);}
    hiss(b,.18,.5,.5,"bp",4600,2600,.7,.16,141);hiss(b,.3,.34,.4,"bp",2400,1700,.7,.1,142);glide(b,.5,.22,170,70,1,[1,.55,.3]);hiss(b,.5,.16,.8,"lp",1300,350,.7,.002,143);}},
  mine:{sec:.42,loud:"work",takes:4,vary:3,make(b,v){const k=TAKE[v];ring(b,0,2217*k,.35,.22);ring(b,0,3520*k,.24,.16);ring(b,0,5480*k,.12,.09);ring(b,0,412*k,.7,.06);ring(b,0,870*k,.6,.045);hiss(b,0,.03,1,"bp",1700,900,.8,.0006,151+v);
    const r=seeded(155+v);for(let i=0;i<3;i++)ring(b,.07+r()*.13,1300+r()*1500,.1,.02);}},
  crumble:{sec:.75,loud:"work",make(b){const r=seeded(9);hiss(b,0,.05,1,"bp",1500,700,.7,.0006,161);glide(b,0,.18,190,80,.8,[1,.5,.3]);
    for(let i=0;i<13;i++){const t=.05+Math.pow(r(),1.4)*.5, a=.5*(1-t);ring(b,t,520+r()*1500,a,.03+r()*.03);hiss(b,t,.014,a*.7,"bp",900+r()*1600,900,1,.0008,163+i);}}},
  gem:{sec:1,loud:"work",wet:1,takes:3,make(b,v){const f=hz([91,93,96][v]);ring(b,0,f,.8,.8);ring(b,0,f*2.76,.3,.35);ring(b,0,f*1.498,.35,.6);hiss(b,0,.012,.5,"bp",3200,2400,1,.0006,171+v);ring(b,0,560,.3,.05);}},
  splash:{sec:.6,loud:"work",takes:3,make(b,v){const r=seeded(181+v);hiss(b,0,.26,.7,"bp",900,2600,.8,.02,184+v);hiss(b,.05,.4,.3,"bp",3800,1800,.8,.05,188+v);
    for(let i=0;i<6;i++){const f=380+r()*420;glide(b,.05+r()*.34,.05+r()*.03,f,f*(1.7+r()*.6),.42,[1,.12]);}}},
  leaf:{sec:.4,loud:"work",make(b){hiss(b,0,.2,.6,"bp",3800,5200,.8,.05,191);hiss(b,.13,.2,.5,"bp",5000,3200,.8,.05,192);glide(b,.2,.09,330,560,.5,[1,.2]);}},
  /* into the bag: a cork, and a note one step higher each time, so a bag
     that is filling up can be heard filling up (o.n) */
  get:{sec:.14,loud:"work",make(b){glide(b,0,.085,380,980,1,[1,.18]);hiss(b,0,.005,.4,"hp",2400,2400,.7,.0005,201);},note:["kal",.7,.03]},
  drop:{sec:.24,loud:"tap",takes:2,make(b,v){glide(b,0,.1,250,140,1,[1,.45,.2]);ring(b,0,476*TAKE[v],.4,.05);hiss(b,0,.08,.4,"lp",1800,600,.7,.002,205+v);}},
  build:{sec:.62,loud:"work",make(b){for(const [t,a] of [[0,.7],[.2,1]]){ring(b,t,1180,.5*a,.05);ring(b,t,531,a,.09);ring(b,t,262,.7*a,.1);ring(b,t,2650,.2*a,.03);hiss(b,t,.012,a,"bp",2300,1500,.8,.0005,211);}hiss(b,.4,.12,.25,"lp",1600,500,.7,.02,213);}},
  bank:{sec:.5,loud:"work",make(b){glide(b,.0,.14,220,110,1,[1,.5,.2]);ring(b,0,452,.8,.12);ring(b,0,905,.3,.06);hiss(b,0,.03,.6,"lp",1800,500,.7,.001,221);
    for(const [t,f] of [[.12,2350],[.18,2790],[.25,2480]]){ring(b,t,f,.16,.12);ring(b,t,f*1.51,.1,.08);}}},
  flag:{loud:"tap",play:[["tik",84,0,.7],["mar",84,.05,.9]]},
  radio:{sec:.34,loud:"work",make(b){for(const [t,f] of [[0,988],[.1,1319],[.2,1319]]){speak(b,t,.075,f,f,"ee","ee",.5);ring(b,t,f,.5,.06);}}},
  give:{sec:.3,loud:"work",make(b){hiss(b,0,.16,.6,"bp",900,3000,1.2,.06,231);glide(b,.13,.09,420,860,1,[1,.2]);}},
  /* one coin on a counter; a sale is a handful of them (o.n) */
  coin:{sec:.42,loud:"gain",takes:4,gap:0,make(b,v){const f=[2093,2349,2217,2637][v];ring(b,0,f,1,.2);ring(b,0,f*1.503,.7,.26);ring(b,0,f*2.31,.3,.12);ring(b,0,f*3.2,.14,.06);hiss(b,0,.004,.4,"hp",5000,5000,.7,.0004,241+v);ring(b,.05,f*1.004,.35,.14);ring(b,.05,f*1.51,.25,.14);}},
  gift:{loud:"gain",wet:1,play:[["glk",84,0,.5],["glk",88,.06,.6],["glk",91,.12,.7],["glk",96,.18,1],["kal",72,0,.6],["kal",79,.18,.6]]},
  foot:{sec:.09,loud:"faint",takes:4,vary:6,gap:120,make(b,v){glide(b,0,.05,210*TAKE[v],120,1,[1,.5,.25]);hiss(b,0,.045,.5,"lp",1500,600,.7,.004,251+v);}},

  /* --- the robot's own voice --- */
  hello:{sec:.42,loud:"say",takes:3,voice:1,make(b,v){const k=[1,1.06,.94][v];speak(b,0,.12,370*k,500*k,"oh","ee",.6);speak(b,.16,.2,[560,500,620][v]*k,[640,700,500][v]*k,"ee",v===2?"oh":"ee",.6);}},
  bip:{sec:.12,loud:"tap",voice:1,takes:2,make(b,v){speak(b,0,.09,480*TAKE[v],600*TAKE[v],"oh","ee",.6);}},
  talk:{sec:.6,loud:"say",takes:4,voice:1,gap:300,make(b,v){const r=seeded(261+v), M=["ah","eh","ee","oh","oo"];let t=0;for(let i=0;i<4;i++){const f=400+r()*220,d=.07+r()*.05;speak(b,t,d,f,f*(.85+r()*.4),M[(r()*5)|0],M[(r()*5)|0],.6);t+=d+.02;}}},
  yay:{sec:.55,loud:"say",voice:1,make(b){speak(b,0,.1,440,620,"eh","ee",.6);speak(b,.13,.34,640,900,"ah","ee",.7);}},
  aww:{sec:.62,loud:"say",voice:1,make(b){speak(b,0,.15,523,494,"ah","oh",.6);speak(b,.19,.36,440,330,"oh","oo",.6);}},
  /* the bag will not shut */
  full:{sec:.34,loud:"say",voice:1,gap:900,make(b){speak(b,0,.09,340,320,"oh","oh",.7);speak(b,.14,.13,300,270,"oh","oo",.7);}},
  tired:{sec:.8,loud:"say",voice:1,gap:1500,make(b){speak(b,0,.72,440,150,"ah","oo",.6);}},
  nap:{sec:.9,loud:"quiet",voice:1,gap:1500,make(b){speak(b,0,.45,250,215,"oo","oh",.5);hiss(b,.42,.42,.1,"bp",1100,700,1.2,.18,271);}},
  ta:{sec:.4,loud:"say",voice:1,make(b){speak(b,0,.08,470,470,"ah","ah",.6);speak(b,.12,.22,620,640,"ah","eh",.65);}},

  /* --- it worked --- */
  good:{loud:"gain",wet:1,duck:.5,play:[["kal",79,0,.7],["glk",84,.09,1]]},
  star:{loud:"gain",wet:1,gap:0,play:[["glk",88,0,1],["kal",76,0,.5]]},
  /* a level solved: up the chord, and a last note that stays */
  win:{loud:"win",wet:1,duck:1.5,play:[["mar",72,0,.55],["mar",76,.09,.55],["mar",79,.18,.62],["kick",0,.29,.4],["mar",72,.29,.42],["mar",76,.29,.42],["mar",84,.29,.7],["glk",88,.29,.45],["glk",91,.41,.4],["glk",96,.53,.5]]},
  /* rarer, so longer: a new level, a new power, a new building */
  level:{loud:"win",wet:1,duck:2.2,play:[["mar",67,0,.5],["mar",72,.1,.5],["mar",76,.2,.55],["mar",79,.3,.6],["kick",0,.45,.35],["mar",77,.45,.42],["mar",81,.45,.5],["glk",84,.45,.42],["mar",79,.65,.42],["mar",83,.65,.5],["glk",86,.65,.42],
    ["kick",0,.85,.45],["mar",72,.85,.42],["mar",79,.85,.42],["mar",84,.85,.62],["glk",88,.85,.5],["glk",91,.97,.4],["glk",96,1.09,.45],["brsh",0,.85,.3]]},
  done:{loud:"win",wet:1,duck:1.2,play:[["mar",76,0,.7],["mar",79,.1,.8],["mar",84,.2,1],["glk",88,.2,.6],["glk",91,.32,.5]]},
  order:{loud:"gain",wet:1,duck:.8,play:[["glk",79,0,.8],["glk",84,.14,1]]},
  news:{loud:"tap",wet:1,duck:.6,play:[["kal",79,0,.7],["kal",81,.1,.7],["kal",84,.2,.9]]},
  dusk:{loud:"tap",wet:1,duck:1.2,play:[["box",84,0,.8],["box",79,.22,.7],["box",76,.44,.7],["box",72,.66,.9]]},
  dawn:{loud:"gain",wet:1,duck:1.2,play:[["box",72,0,.7],["box",76,.13,.7],["box",79,.26,.8],["box",84,.39,1],["glk",88,.55,.4]]},
  /* the first thing a player hears */
  start:{loud:"gain",wet:1,play:[["kal",72,0,.7],["kal",79,.11,.8],["kal",76,.22,.7],["kal",84,.36,1],["glk",91,.36,.35]]},
  /* did not work, try again: a sigh, not a slap. The two notes are the two
     the robot says over them ("aww") */
  lose:{loud:"tap",wet:1,duck:.9,play:[["mar",72,0,.8],["mar",69,.19,.9]]}
};

/* the notes a program walks up and down, and the bag fills by: C D E G A */
const TUNE=[72,76,79,81,79,76,74,72,69,72,74,76,79,84,81,79];
const FILL=[72,74,76,79,81,84,86,88,91,93,96];

/* ---------------- worked out once ---------------- */
const kept=new Map();
let spent=0;                                   // ms spent making, for the suite
function toBuffer(d,fs){
  const b=actx?actx.createBuffer(1,d.length,fs||SR):new AudioBuffer({length:d.length,sampleRate:fs||SR});
  b.getChannelData(0).set(d);return b;
}
function raw(name,v){                          // the samples themselves
  const D=S[name], b=new Float32Array(Math.ceil(D.sec*SR));
  D.make(b,v||0);return finish(b,LOUD[D.loud]);
}
function take(name,v){
  const k=name+":"+v;let b=kept.get(k);
  if(!b){const t=performance.now();b=toBuffer(raw(name,v));kept.set(k,b);spent+=performance.now()-t;}
  return b;
}
/* an instrument is made every third note and stretched to the ones between */
const NOTE_LOUD=-22;
function rawNote(i,root){
  const I=INST[i], fs=I.half?SR/2:SR, b=new Float32Array(Math.ceil(I.sec*fs));
  FS=fs;try{I.make(b,I.flat?0:hz(root));}finally{FS=SR;}
  return finish(b,NOTE_LOUD,fs);
}
function note(i,m){
  const root=INST[i].flat?0:Math.round(m/3)*3, k=i+"/"+root;let b=kept.get(k);
  if(!b){const t=performance.now();b=toBuffer(rawNote(i,root),INST[i].half?SR/2:SR);kept.set(k,b);spent+=performance.now()-t;}
  return {buf:b,rate:INST[i].flat?1:Math.pow(2,(m-root)/12)};
}

/* ---------------- the room ----------------
   dry / wet → the speaker, and wet through a small room as well. The tune
   has its own pair, which steps back when something is said (`duck`).
   music.js asks for one of these too, on a context of its own, to write
   the tune down without a speaker. */
const halls=new Map();
function hallBuf(a){
  /* AT THE CONTEXT'S OWN RATE. Anything else that is played may be at any
     rate, but a convolver refuses a buffer that is not at its context's, and
     an iPhone runs at 48,000 where the machine the suites run on says 44,100:
     from v279 to v288 that one line threw on every iPhone, on every touch, and
     took the whole mixer with it. It is made once at SR, so it is the same room
     everywhere, and stretched to the rate that is asked for. */
  const fs=a.sampleRate, n=Math.round(SR*1.15), r=seeded(77);
  if(halls.has(fs))return halls.get(fs);
  const m=Math.round(fs*1.15), hall=a.createBuffer(2,m,fs), d=new Float32Array(n+1);
  for(let c=0;c<2;c++){
    let lp=0;d.fill(0);
    for(let i=0;i<n;i++){
      const t=i/SR, k=.55*Math.exp(-t*3.2)+.06;       // the tail gets darker as it goes
      lp+=((r()*2-1)-lp)*k;
      d[i]=t<.011?0:lp*Math.exp(-t*5.6)*Math.min(1,(t-.011)/.006);
    }
    for(const [t,g] of [[.013,.5],[.021,.38],[.034,.3],[.047,.2]])d[Math.round((t+c*.0023)*SR)]+=g;
    const h=hall.getChannelData(c);
    for(let i=0;i<m;i++){const x=Math.min(n-1,i*SR/fs),j=Math.floor(x);h[i]=d[j]+(d[j+1]-d[j])*(x-j);}
  }
  halls.set(fs,hall);
  return hall;
}
function room(a){
  const G=v=>{const g=a.createGain();g.gain.value=v;return g;};
  /* the last thing before the speaker: untouched up to .8, and rounded off
     above it, so ten things at once are full, never a crackle */
  const out=G(1), half=G(.5), soft=a.createWaveShaper(), cu=new Float32Array(2001);
  for(let i=0;i<=2000;i++){const x=(i-1000)/500,v=Math.abs(x);cu[i]=v<=.8?x:Math.sign(x)*(.8+.19*Math.tanh((v-.8)/.19));}
  soft.curve=cu;out.connect(half);half.connect(soft);soft.connect(a.destination);
  /* the echo is a nicety: without it the game sounds dry, never silent */
  const hallIn=G(1);
  try{const cv=a.createConvolver(), hallOut=G(.42);
    cv.buffer=hallBuf(a);hallIn.connect(cv);cv.connect(hallOut);hallOut.connect(out);
  }catch(e){CC_ERR.note(e);}
  const dry=G(1), wet=G(1);dry.connect(out);wet.connect(out);wet.connect(hallIn);
  /* the tune: `tune` is its volume, `step` how far back it stands, and its
     share of the room has the same two */
  const mDry=G(1), mWet=G(1), tune=G(0), tuneW=G(0), step=G(1), stepW=G(.8);
  mDry.connect(tune);mWet.connect(tune);tune.connect(step);step.connect(out);
  mWet.connect(tuneW);tuneW.connect(stepW);stepW.connect(hallIn);
  const air=G(1);air.connect(out);
  return {a,out,dry,wet,step,stepW,tune,tuneW,mDry,mWet,air};
}
let live=null;
const ear=()=>live||(live=room(actx));

/* ---------------- playing ---------------- */
/* how many are sounding: counted by when each one ends, not by its `ended`
   event. One event an iPhone never sent would be a voice lost for good,
   and forty of them would be silence. */
let ends=[];
const voices=()=>{const t=actx?actx.currentTime:0;ends=ends.filter(e=>e>t);return ends.length;};
function fire(R,buf,t,g,to,o){
  const s=R.a.createBufferSource(), v=R.a.createGain();
  s.buffer=buf;if(o&&o.rate&&o.rate!==1)s.playbackRate.value=o.rate;
  v.gain.value=g;s.connect(v);
  /* a held instrument is as long as its note: let go of it, softly */
  if(o&&o.hold){v.gain.setValueAtTime(g,t+Math.max(.02,o.hold-.09));v.gain.linearRampToValueAtTime(.0001,t+o.hold+.12);}
  if(o&&o.pan&&R.a.createStereoPanner){const p=R.a.createStereoPanner();p.pan.value=o.pan;v.connect(p);p.connect(to);}
  else v.connect(to);
  s.start(t);if(o&&o.hold)s.stop(t+o.hold+.14);
  if(R===live){ends.push(t+(o&&o.hold?o.hold+.14:buf.duration/s.playbackRate.value));s.onended=()=>v.disconnect();}
  return s;
}
const last={}, lastTake={};
/* what the robot's pitch is: the same words from a small one and a big one */
const PITCH={robo:1,timber:.87,rocky:.76,tipi:1.15,sabli:.92,zoom:1.3};
function put(R,name,o,t){
  const D=S[name];o=o||{};
  const g=(o.gain==null?1:o.gain), to=D.wet?R.wet:R.dry, pan=o.pan||0;
  if(D.play){
    const L=dB(LOUD[D.loud]-NOTE_LOUD)*g, up=o.up||0;
    for(const [i,m,at,k] of D.play){const n=note(i,m+up);fire(R,n.buf,t+at,L*k,to,{rate:n.rate,pan});}
  }else{
    const n=D.takes||1;let v=n>1?(Math.random()*n)|0:0;
    if(n>1&&v===lastTake[name])v=(v+1)%n;
    lastTake[name]=v;
    let rate=D.voice?(PITCH[o.kind]||1):1;
    if(D.vary)rate*=1+(Math.random()*2-1)*D.vary/100;
    fire(R,take(name,v),t,g*(D.vary?.85+Math.random()*.3:1),to,{rate,pan});
    if(D.note&&o.n!=null){
      const N=note(D.note[0],FILL[Math.max(0,Math.min(FILL.length-1,o.n|0))]);
      fire(R,N.buf,t+D.note[2],dB(LOUD.tap-NOTE_LOUD)*D.note[1]*g,R.wet,{rate:N.rate,pan});
    }
  }
  if(D.duck)duck(R,t,D.duck);
}
function duck(R,t,secs){
  for(const [n,v] of [[R.step,1],[R.stepW,.8]]){
    const p=n.gain;p.cancelScheduledValues(t);p.setTargetAtTime(.3*v,t,.03);p.setTargetAtTime(v,t+secs,.35);
  }
}

/* ---------------- the context ----------------
   One, shared with the tune: Safari caps them, and a second one is how you
   get silence on an iPhone. It exists from the first touch, never before.

   An iPhone takes the sound away — a call, Siri, the lock button — and
   does not always give it back: the state says "interrupted", which nothing
   here ever looked for, or says "running" over a dead speaker (WebKit bugs
   243727 and 276687). So the context is put to sleep whenever the game is
   not in front and woken when it returns, and any touch wakes one that is
   not running. Asleep it costs no battery either. */
let touched=-1e9, deaf=false;
/* The context and its mixer, or null. A device that refuses the mixer gets a
   game without sound: everything asks for `actx` first, and what cannot be
   heard is no reason to stop playing. (The tune asks on every touch, so a
   fault here was the "got stuck" card within seconds.) */
function audio(){
  if(deaf)return null;
  try{
    if(!actx)actx=new (window.AudioContext||window.webkitAudioContext)();
    ear();
    return actx;
  }catch(e){
    if(actx){deaf=true;try{actx.close();}catch(_){}actx=null;}
    CC_ERR.note(e);return null;
  }
}
function wake(){
  if(!actx||actx.state==="running"||actx.state==="closed"||document.hidden)return;
  try{const p=actx.resume();if(p&&p.catch)p.catch(()=>{});}catch(_){}
}
function sleep(){
  if(actx&&actx.state==="running")try{const p=actx.suspend();if(p&&p.catch)p.catch(()=>{});}catch(_){}
}
/* back in front: asleep and awake again, even if it says it is running */
function back(){
  if(!actx||document.hidden||muted)return;
  let p=null;try{p=actx.state==="running"?actx.suspend():null;}catch(_){}
  if(p&&p.then)p.then(wake,wake);else wake();
}
function gesture(){touched=performance.now();if(!muted)wake();}
for(const e of ["pointerdown","pointerup","keydown"])document.addEventListener(e,gesture,{capture:true,passive:true});
document.addEventListener("visibilitychange",()=>{document.hidden?sleep():back();});

const log=[];                                  // the last few, for the suite
function said(n){log.push(n);if(log.length>60)log.shift();}
function play(name,o){
  if(muted||document.hidden)return;
  const D=S[name];if(!D){said("?"+name);return;}
  const t=performance.now(), gap=D.gap==null?45:D.gap;
  if(t-(last[name]||-1e9)<gap)return;
  if(!audio())return;
  /* asleep, a sound would wait and then all of them come at once. Only the
     touch that is waking it may leave one behind */
  if(actx.state!=="running"){wake();if(t-touched>700)return;}
  if(voices()>40)return;
  last[name]=t;
  said(name);
  try{put(ear(),name,o,actx.currentTime+.002+((o&&o.at)||0));}catch(_){}
}

/* ---------------- a program is a tune ----------------
   Every block of a level's program has a note of its own, by where it
   stands, and plays it as it runs. So a 🔁 Repeat is HEARD: the same few
   notes, again and again, and the four blocks a child copied out by hand
   are four different ones. music.js keeps the beat under it. */
const QUIET_ACT={turnL:.75,turnR:.75,goNear:.8};
for(const t in THINK)QUIET_ACT[t]=.6;
let order=null,orderOf=null,steps=0;
function noteOrder(r){
  const m=new Map();let n=0;
  const walk=L=>{for(const b of L||[]){if(b.body||b.els){walk(b.body);walk(b.els);}else m.set(b.uid,n++);}};
  walk(r.program);
  for(const k in r.routines||{})walk((r.routines[k]||{}).body||[]);
  return m;
}
function runNotes(r){order=noteOrder(r);orderOf=r;}
function runStart(r){runNotes(r);steps=0;}
/* the note a block has — the same one it is dropped into the program with */
function noteOf(r,uid,fresh){
  if(fresh||!order||orderOf!==r)runNotes(r);
  let i=order.get(uid);if(i==null&&!fresh){runNotes(r);i=order.get(uid);}
  return TUNE[(i||0)%TUNE.length];
}
function stepNote(r,uid,type,ms){
  if(muted||!actx||actx.state!=="running"||!type||type==="wait"||type==="say")return;
  steps++;
  /* a long run settles down: after forty steps it is half as loud */
  const g=dB(LOUD.tap-NOTE_LOUD)*(QUIET_ACT[type]||1)*(ms&&ms<120?.6:1)*Math.max(.5,1-steps/80);
  const m=noteOf(r,uid), n=note("kal",m);
  said("note:"+m);
  try{fire(ear(),n.buf,actx.currentTime+.002,g,ear().wet,{rate:n.rate});}catch(_){}
}
/* one note by itself, as loud as a tap: the verbs of the run down the cave have
   one each (chase-keys.js) */
function strike(m){
  if(muted||!actx||actx.state!=="running")return;
  const n=note("mar",m);said("note:"+m);
  try{fire(ear(),n.buf,actx.currentTime+.002,dB(LOUD.tap-NOTE_LOUD),ear().wet,{rate:n.rate});}catch(_){}
}
/* a block landing: its click, and under it the note it will have */
function blockSound(b){
  play("snap");
  if(muted||!mgState||!actx||!b||b.body)return;
  const n=note("kal",noteOf(mgRobot,b.uid,true));
  try{fire(ear(),n.buf,actx.currentTime+.03,dB(LOUD.tap-NOTE_LOUD)*.8,ear().wet,{rate:n.rate});}catch(_){}
}

/* ---------------- a robot out in the world ----------------
   Heard where it is seen: to the left if it stands on the left, softer far
   from the middle or under a page. In a level the world's robot is silent —
   it went on chopping behind the board, over the program being solved. */
function where(r){
  if((typeof mgState!=="undefined"&&mgState)||document.querySelector("#deep,#chase"))return null;
  let g=1,pan=0;
  if(typeof cam!=="undefined"&&r.rx!=null){
    const dx=((r.rx+.5)*TILE-cam.x)*cam.scale/(VW/2||1), dy=((r.ry+.5)*TILE-cam.y)*cam.scale/(VH/2||1);
    const d=Math.max(Math.abs(dx),Math.abs(dy));
    if(d>1.6)return null;
    pan=Math.max(-.6,Math.min(.6,dx*.6));g=d>1?.4:1;
    if(cam.scale<.7)g*=.6;
  }
  if(document.querySelector(".sheet.open:not(#editor),#shopWrap.open,#ccCele,#room"))g*=.35;
  return {gain:g,pan,kind:r.kind};
}

/* ---------------- the place itself ----------------
   Sea where there is sea in view, birds by day, crickets at night. It goes
   with the Music switch: what plays by itself is one switch, what answers
   you is the other. Quieter than anything else here, and only in the
   world: never in a level, half as loud under a page. */
const AIR={
  sea:{sec:7,make(b){
    const r=seeded(301), n=b.length;let lp=0,l2=0,hp=0;
    for(let i=0;i<n;i++){
      const u=i/n, swell=.35+.65*Math.pow(.5-.5*Math.cos(TAU*u*2),1.6);
      lp+=((r()*2-1)-lp)*(.05+.16*swell);l2+=(lp-l2)*.5;hp+=(l2-hp)*.03;
      b[i]=(l2-hp)*swell;
    }
    seam(b,.5);}},
  cricket:{sec:3,make(b){
    for(const [t0,f,a] of [[.1,4186,1],[.95,4186,.9],[1.7,4699,.5],[2.3,4186,.8]])
      for(let k=0;k<4;k++){const t=t0+k*.052,i0=Math.round(t*SR),n=Math.round(.034*SR);
        for(let i=0;i<n&&i0+i<b.length;i++)b[i0+i]+=a*Math.sin(TAU*f*i/SR)*Math.sin(Math.PI*i/n);}}}
};
/* the end of a loop laid over its beginning, so there is no seam */
function seam(b,secs){
  const n=b.length,x=Math.round(secs*SR);
  for(let i=0;i<x;i++){const u=i/x;b[i]=b[i]*Math.sqrt(u)+b[n-x+i]*Math.sqrt(1-u);}
  for(let i=n-x;i<n;i++)b[i]*=0;
}
/* four birds: what each sings, as [when, how long, from Hz, to Hz] */
const BIRDS=[
  [[0,.09,3300,2700],[.14,.09,3300,2700],[.28,.16,2700,3500]],
  [[0,.05,4200,4700],[.08,.05,4200,4700],[.16,.05,4200,4700],[.24,.05,4200,4700],[.32,.11,4700,3900]],
  [[0,.2,2350,2640],[.26,.32,2640,2090]],
  [[0,.07,3700,3000],[.12,.05,3000,3400],[.2,.13,3900,3100],[.42,.07,3700,3000]]
];
function rawAir(name){const A=AIR[name],b=new Float32Array(Math.round(A.sec*SR));A.make(b);
  const g=dB(-34-level(b));for(let i=0;i<b.length;i++)b[i]*=g;return b;}
function rawBird(i){const b=new Float32Array(Math.round(SR*.7));
  for(const [t,d,f,f2] of BIRDS[i]){
    const i0=Math.round(t*SR),n=Math.round(d*SR);let p=0;
    for(let k=0;k<n&&i0+k<b.length;k++){const u=k/n;p+=TAU*(f+(f2-f)*u+90*Math.sin(TAU*28*k/SR))/SR;b[i0+k]+=Math.sin(p)*Math.pow(Math.sin(Math.PI*u),.7);}
  }
  return finish(b,-36);}
const loops={};let nextBird=0,airNow={sea:0,cricket:0};
function airLoop(name,want){
  let L=loops[name];const R=ear();
  if(want<=0&&!L)return;
  if(!L){
    let b=kept.get("air/"+name);
    if(!b){let d=rawAir(name);if(name==="sea")d=d.subarray(0,d.length-Math.round(.5*SR));b=toBuffer(d);kept.set("air/"+name,b);}
    const s=actx.createBufferSource(),g=actx.createGain();
    s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g);g.connect(R.air);s.start();
    L=loops[name]={s,g,zero:0};
  }
  L.g.gain.setTargetAtTime(want,actx.currentTime,want<.01?.35:1.1);
  if(want>0)L.zero=0;
  else if(++L.zero>4){try{L.s.stop();}catch(_){}L.g.disconnect();delete loops[name];}
}
/* how much of what is in view is water, 0..1 */
function seaShare(){
  if(typeof cam==="undefined"||typeof terrain==="undefined"||!terrain)return 0;
  let w=0,n=0;
  for(let j=0;j<7;j++)for(let i=0;i<5;i++){
    const x=Math.floor((cam.x+((i+.5)/5-.5)*VW/cam.scale)/TILE), y=Math.floor((cam.y+((j+.5)/7-.5)*VH/cam.scale)/TILE);
    n++;if(x<0||y<0||x>=W||y>=H||terrain[key(x,y)]===T_WATER)w++;
  }
  return w/n;
}
function airTick(){
  const on=!muted&&!musicOff&&!document.hidden&&actx&&actx.state==="running"&&
    typeof started!=="undefined"&&started&&!(typeof nightBusy!=="undefined"&&nightBusy);
  let sea=0,crk=0;
  if(on&&!mgState&&window.CC_AIR&&!document.querySelector("#deep,#chase")){
    const k=document.querySelector(".sheet.open,#shopWrap.open,#ccCele,#room")?.4:1, night=CC_AIR.hour(performance.now()).night;
    sea=Math.min(1,Math.max(0,seaShare()-.06)*2.2)*k;
    crk=night>.5?.5*k:0;
    const t=performance.now();
    if(!nextBird)nextBird=t+4000;
    if(t>nextBird){
      nextBird=t+7000+Math.random()*13000;
      if(night<.35){
        const i=(Math.random()*BIRDS.length)|0, key2="bird/"+i;let b=kept.get(key2);
        if(!b)kept.set(key2,b=toBuffer(rawBird(i)));
        fire(ear(),b,actx.currentTime+.01,k*(.4+Math.random()*.6),ear().wet,{pan:Math.random()*1.4-.7,rate:.94+Math.random()*.12});
      }
    }
  }
  airNow={sea,cricket:crk};
  if(actx&&actx.state==="running"){airLoop("sea",sea);airLoop("cricket",crk);}
}
setInterval(airTick,900);

/* ---------------- ready before it is needed ----------------
   Making a sound takes a phone a few ms, so the common ones are made in
   the quiet after the first touch, one at a time. */
const FIRST=["tap","open","back","snap","pick","run","no","bump","chop","mine","get","coin","win"];
function warm(){
  const q=[];
  for(const n of FIRST){const D=S[n];
    if(D.play)for(const [i,m] of D.play)q.push(()=>note(i,m));
    else for(let v=0;v<(D.takes||1);v++)q.push(()=>take(n,v));}
  const go=()=>{const f=q.shift();if(!f)return;if(!muted)try{f();}catch(_){}setTimeout(go,40);};
  setTimeout(go,900);
}
document.addEventListener("pointerdown",warm,{once:true,passive:true});

/* ---------------- written down, without a speaker ----------------
   For the suite and for the ear of whoever asks: the exact sound, mixed by
   the same room, as samples. */
function render(secs,fn){
  const OC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  const a=new OC(2,Math.ceil(SR*secs),SR), R=room(a);
  fn(R);
  return a.startRendering();
}
return {S,INST,LOUD,BIRDS,AIR,TUNE,FILL,SR,raw,rawNote,rawAir,rawBird,level,note,take,fire,put,room,ear,audio,wake,sleep,back,
  play,stepNote,strike,runStart,noteOf,noteOrder,blockSound,where,render,airTick,log,
  state:()=>({ctx:actx?actx.state:null,voices:voices(),made:kept.size,ms:+spent.toFixed(1),air:airNow,loops:Object.keys(loops),steps})};
})();

/* What the rest of the game calls. Both names are swapped for silence by
   the night shift (NIGHT_MUTE, night.js), so everything goes through them. */
function sfx(name,o){CC_SOUND.play(name,o);}
/* the robot the player is with, from where it stands; any other says
   nothing. `all` is for what is news whoever did it — a sale — and is
   softer from the others. */
function sfxIf(r,name,o){
  const mine=planCrew()[selRobot]===r;              // the robot at a site is the player's as well (plans.js)
  if(!mine&&!(o&&o.all))return;
  const w=CC_SOUND.where(r);if(!w)return;
  sfx(name,Object.assign(w,o||{},{gain:w.gain*(mine?1:.4)}));
}
/* a sale: a handful of coins, more of them for more money — at the robot
   that made it, or in the hand when there is none */
function sfxCoins(r,sum){
  const n=Math.max(2,Math.min(6,Math.round(Math.log2(Math.max(4,sum)))));
  for(let i=0;i<n;i++){
    const o={at:i*.062+(i%2)*.012};
    if(r)sfxIf(r,"coin",Object.assign(o,{all:true}));else sfx("coin",o);
  }
}
