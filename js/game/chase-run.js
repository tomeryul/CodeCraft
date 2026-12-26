"use strict";
/* =====================================================================
   Run, Rocky!: the way down
   ---------------------------------------------------------------------
   Rocky runs through the cave, does at every gate what the player's code says, and
   Rolly rolls after him. This is all of it that happens; nothing here draws, plays
   a sound or knows a button. What the screen does about it is asked for by name
   (`ui`, filled in by chase-scene.js and chase-ui.js), so the suite can run a whole
   way down in a moment, with a player of its own and no screen at all.

   His life is one long generator (`life`): every `yield` is a beat, a move or an
   action or a wait, and tickRun spends the time on them. So what happens next is
   written in the order it happens in.

   Two things move by a clock: Rocky, by how quick the level is and how deep he is,
   and Rolly, who is quicker the further behind he is and slower the nearer he
   gets, so that it is close and still not over (`speed`).
   ===================================================================== */
window.CC_CHASE=(function(){
const G=CC_GATES, X=CHASE_TXT, LAYER=G.LAYER;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);}, clone=T=>JSON.parse(JSON.stringify(T));
const he=()=>lang==="he";
const w=chaseT;

/* ---------------- what the screen does about it ----------------
     pop burst puff confetti bits   something is seen: a word, sparks, dust
     talk hush tell                 what Rocky says, and the line over the keys
     snd tone face                  a sound, the note of a verb, where he looks
     focus strip lit                the code that is being written, and its light
     hud gem                        the numbers on top, a gem on its way there
     rule used panel coach          the rule he took, the keys or a card
     joined choose secret end       a card, and what is picked on it comes back
     far                            how many gates ahead can be written */
const ui={far:()=>2};
for(const k of ["pop","burst","puff","confetti","bits","talk","hush","tell","snd","tone","face","focus","strip","lit","hud","gem","rule","used","panel","coach","joined","choose","secret","end"])ui[k]=()=>{};

/* ---------------- who has it in the hand ----------------
   R is the way down that is on now, P the record (chase.js). The files that draw it
   keep both in a name of their own, and are told when they change. */
let R=null, P=null;
const held=[];
function bind(f){held.push(f);f(R,P);}
function hold(r){R=r;P=chaseState();for(const f of held)f(R,P);}
/* how strong a friend is when it came along, and 0 when it did not */
const has=i=>!!P.fr[i], pw=i=>P.team.includes(i)&&P.fr[i]||0;

/* ---------------- the cave ----------------
   Floors one under the other. On the first of two the way goes with the reading
   and things stand on it, on the second it comes back. `u` counts columns the way
   the player reads: in Hebrew 0 is on the right. */
const ox=u=>he()?8-u:u;
let uid=0;
function newRun(lv,sec,seed){
  const q={lv,L:G.LEVELS[lv],sec0:sec,sec,seed:seed||((Date.now()*7+Math.floor(Math.random()*1e9))|0),mem:{},plan:[],rows:new Map(),secs:[],y:0,gi:0,
    at:0,t:0,flow:0,gems:0,gates:0,firsts:0,saves:0,slow:1,rule:null,own:null,best:chaseState().top[lv],depth:sec*LAYER,trail:[],pos:0,last:[],
    ball:{d:0,a:0,state:"sleep",v:0},door:null,openAfter:0,parts:[],pops:[],shake:0,over:0};
  q.r=G.rng(q.seed);
  return q;
}
const row=(q,y,m)=>q.rows.set(y,m), ALL=511;
/* fifty metres more of it: a station's room, and the gates after it */
function grow(){
  const q=R,s=q.sec++,N=q.L.n,y0=q.y;
  let y=y0;
  row(q,y,ALL);row(q,y+1,ALL);row(q,y+2,ALL);row(q,y+3,1<<8);row(q,y+4,ALL);row(q,y+5,1);
  q.plan.push({t:"room",s,y,first:!q.plan.length,d0:s*LAYER,d1:s*LAYER});
  y+=6;
  /* one door on the way, and the station's own at the end of it */
  const door=N>6?3+Math.floor(q.r()*3):N>4?1+Math.floor(q.r()*3):q.r()<.6?1:-1;
  for(let j=0;j<N;j++){
    const d=LAYER*(s+j/N), g=G.gate(q.r,q.lv,d,q.gi++,q.mem,j===N-1?"big":j===door?"num":0);
    g.t="gate";g.y=y;g.s=s;g.j=j;g.d0=d;g.d1=LAYER*(s+(j+1)/N);g.sel=-1;g.tries=0;g.gem=[];
    row(q,y,ALL);
    if(g.kind==="pick"){row(q,y+1,1|1<<8);row(q,y+2,ALL);row(q,y+3,1<<8);row(q,y+4,ALL);row(q,y+5,1);g.end=y+4;y+=6;}
    else{const legs=g.tiles.length>7?2:1;for(let l=0;l<legs;l++){row(q,y,ALL);row(q,y+1,1<<8);row(q,y+2,ALL);row(q,y+3,1);y+=4;}g.end=y-2;}
    g.T0=g.kind==="fix"?clone(g.given):g.kind==="pick"||g.kind==="num"?null:q.lv<=1?[{t:"r",n:0,fix:1}]:[];
    for(const x of g.T0||[])x.id=++uid;
    q.plan.push(g);
  }
  q.y=y;q.secs.push({s,y0,y1:y});
}
const openAt=(x,y)=>{if(x<0||x>8)return false;const m=R.rows.get(y);return m!=null&&!!(m>>(he()?8-x:x)&1);};
const secOf=y=>{for(let i=R.secs.length-1;i>=0;i--)if(y>=R.secs[i].y0)return R.secs[i];return R.secs[0];};
/* where thing p of a gate stands */
const spot=(g,p,lane)=>g.kind==="pick"?{u:1+p,y:g.y+2*(lane||0)}:{u:1+p%7,y:g.y+4*Math.floor(p/7)};
/* a gate with two ways: what stands in the one he took, and in the one named */
const tilesOf=g=>g.kind==="pick"&&g.lane!=null&&g.lane!==g.right?g.other:g.tiles;
const laneOf=(g,L)=>L===g.right?g.tiles:g.other;
/* how many blocks still go in */
const slotsLeft=g=>{const more=CHASE_POWER.room[pw(8)];return R.lv<=1&&g.kind!=="ask"?4+more-(G.size(g.T0)-(g.T0[0]&&g.T0[0].fix?1:0)):g.slots+more-G.size(g.T0);};
/* the part that comes again: where it begins, how long it is, how many times */
function again(T){
  const k=T.map(o=>o.k+(o.n||"")),n=k.length;let best=null;
  for(let s=0;s<n;s++)for(let p=1;p<=(n-s)/2;p++){let c=1;while(s+(c+1)*p<=n&&k.slice(s+c*p,s+(c+1)*p).every((v,i)=>v===k[s+i]))c++;if(c>1&&(!best||c*p>best.c*best.p))best={s,p,c};}
  return best;
}
/* there is something in it to run */
const ready=g=>!!g&&!!g.T0&&g.T0.some(x=>x.t==="a"||x.t==="q"||x.t==="m");
/* what the bat remembers of a gate's code: the chips, without the loop that was there already */
const word=T=>clone(T.filter(x=>!x.fix));
/* where in the draft the chip stands that chip x of the code that ran came from */
const indexOf=(T,x)=>x&&x.id!=null?T.findIndex(q=>q.id===x.id):-1;
/* how deep he is, to the metre, between two gates as well */
function depthNow(){const c=R.cur;if(!c||c.t!=="gate")return R.depth;const n=c.kind==="pick"?22:20*(c.tiles.length>7?2:1);return lerp(c.d0,c.d1,clamp((R.pos-c.p0)/n,0,1));}

/* ---------------- the code that is written now ----------------
   A dance, or the first gate that has no code yet, as far as he can see. In a
   station there is only what happens there: the way on is written when he goes on.
   (Its first gate stood on the keys for the second he took to walk in, and then they
   were the dance's, under the finger.) */
function refocus(){
  if(!R)return;
  let f=null,n=0;const max=ui.far(), here=R.plan[R.at];
  if(!R.dance&&!(here&&here.t==="room"&&!here.first&&!here.done))for(let i=R.at;i<R.plan.length;i++){const o=R.plan[i];if(o.t==="room"){if(i>R.at)break;continue;}if(o.done)continue;if(!o.code){f=o;break;}if(++n>max)break;}
  const fresh=f!==R.focus;
  if(fresh){R.focus=f;if(f)f.seen=R.t;}
  ui.focus(f,fresh);
}

/* ---------------- one beat after the other ---------------- */
const me={u:4,y:1,clip:null,ct:0,cd:1,gp:0,wb:0,hop:0,face:null,ft:0,spin:0};
/* what he plays when he does it, and what is heard: of the doing, and of the thing giving way */
const CLIP={rock:"mine",water:"build",root:"chop",door:"collect",ice:"water",fire:"water",pit:null};
const NOISE={rock:"mine",water:"build",root:"chop",door:"key",ice:"splash",fire:"splash",pit:"hop"};
const GONE={rock:"crumble",root:"leaf",ice:"gone",fire:"gone"};
const play=(id,ms)=>{me.clip=id;me.ct=0;me.cd=ms;};
const mood=(f,ms)=>{me.face=f;me.ft=ms;};
const dirOf=(du,dy)=>Math.abs(du)>.01?((du>0)===he()?3:1):dy>0?2:0;
/* one move: from where he is to (u,y), n tiles of the way */
const go=(u,y,ms,o)=>Object.assign({mv:1,u,y,ms,n:Math.max(1,Math.round(Math.abs(u-me.u)+Math.abs(y-me.y)))},o);
function begin(b){
  b.e=0;b.u0=me.u;b.y0=me.y;b.p0=R.pos;
  if(b.mv){
    ui.face(dirOf(b.u-b.u0,b.y-b.y0));me.clip=null;
    R.trail.length=Math.round(R.pos)+1;
    for(let i=1;i<=b.n;i++)R.trail.push([lerp(b.u0,b.u,i/b.n),lerp(b.y0,b.y,i/b.n)]);
  }
  if(b.back!=null){b.d0=R.ball.d;b.sh=R.pos-b.back;}
  if(b.on)b.on();
}
function apply(b){
  const e=b.ms?b.e/b.ms:1;
  if(b.mv){const k=b.ease?b.ease(e):e;me.u=lerp(b.u0,b.u,k);me.y=lerp(b.y0,b.y,k);R.pos=b.p0+b.n*e;me.hop=b.hop?Math.sin(e*Math.PI)*b.hop:0;}
  if(b.back!=null){const q=lerp(b.p0,b.back,smooth(e)), t=at(q);me.u=t[0];me.y=t[1];me.hop=Math.abs(Math.sin(e*Math.PI*3))*.25;if(R.ball.state==="roll")R.ball.d=Math.max(b.floor||0,b.d0-b.sh*smooth(e));}
  if(b.hit&&!b.did&&e>=(b.at==null?.55:b.at)){b.did=1;b.hit();}
}
function finish(b){me.hop=0;if(b.mv){me.u=b.u;me.y=b.y;R.pos=b.p0+b.n;}if(b.back!=null){R.pos=b.back;R.trail.length=Math.round(b.back)+1;}if(b.hit&&!b.did)b.hit();if(b.off)b.off();}
/* a place along his way */
function at(d){const T=R.trail,n=T.length-1;if(d<=0)return T[0];if(d>=n)return T[n];const i=Math.floor(d),a=T[i],b=T[i+1],t=d-i;return [lerp(a[0],b[0],t),lerp(a[1],b[1],t)];}
/* the deeper, the quicker, and a row of good gates adds to it. A way down that
   starts deep starts a little kinder */
const deep=()=>R.depth-R.sec0*LAYER*.55;
const pace=()=>Math.min(R.L.top,1+deep()/R.L.up);
const rush=()=>!!R.rule&&R.rule.k==="near"&&R.ball.state==="roll"&&R.door==null&&R.pos-R.ball.d<10;      // a rule of his: when Rolly is near, run
const tempo=()=>pace()*(1+Math.min(.2,R.flow*.04))*(rush()?1.35:1);
function tick(dt){
  if(!R)return;
  if(R.wait){R.wait=Math.max(0,R.wait-dt);return;}           // it stands still: for good, or for a moment before it goes on
  R.t+=dt;
  let left=dt,n=0;
  while(left>0&&n++<60&&R.life){
    let b=R.beat;
    if(!b){const q=R.life.next();if(q.done){R.life=null;break;}b=R.beat=q.value;begin(b);}
    if(b.until){if(b.until()){R.beat=null;if(b.off)b.off();continue;}b.w=(b.w||0)+left;if(b.idle)b.idle(b.w,left);break;}
    const sp=b.mv||b.fast?tempo():b.back!=null?pace():1, need=(b.ms-b.e)/sp;
    if(left<need){b.e+=left*sp;left=0;}else{left-=need;b.e=b.ms;}
    apply(b);
    if(b.e>=b.ms){R.beat=null;finish(b);}
  }
  roll(dt);
}

/* ---------------- Rolly ---------------- */
const FLOOR=10;                                          // tiles of the way to one floor
function speed(gap){
  const T=R.L.ball/pace()*(1-Math.min(.6,deep()*R.L.bite)), v=2*FLOOR/T*1000;
  /* while there is something to work out he is curious too, and rolls slower */
  const f=R.focus,q=f&&!f.code?f.kind==="num"?R.L.ponder*(f.tries?.86:1)*(f.big?.7:1):f.C?.8:1:1;
  return v*(.72+.78*clamp((gap-5)/19,0,1))*(1-CHASE_POWER.slow[pw(2)])*R.slow*q;
}
function roll(dt){
  const B=R.ball;if(!R.L.ball||R.over)return;
  if(B.state==="back"){B.t-=dt;const v=14/900*dt;B.d=Math.max(0,B.d-v);B.a-=v*1.2;if(B.t<=0)B.state="roll";return;}
  if(B.state!=="roll")return;
  const gap=R.pos-B.d;let v=speed(gap),d=B.d+v*dt/1000;
  if(R.door!=null&&d>R.door){d=Math.max(B.d,R.door);if(!R.knock){R.knock=1;ui.snd("bump");R.shake=5;}}
  const a=at(B.d),b=at(d),sx=ox(b[0])-ox(a[0]);if(Math.abs(sx)>1e-4)B.dir=Math.sign(sx);
  B.v=lerp(B.v,(d-B.d)/dt*1000,.2);B.a+=(d-B.d)*1.18*(B.dir||1);B.d=d;
  const q=R.pos-B.d;
  if(R.door==null){
    if(q<6.5)R.near=1;
    if(R.near&&q>9.5&&!(R.beat&&R.beat.until)){R.near=0;ui.pop(w("phew"),"good");R.phew=(R.phew||0)+1;mood("wink",900);ui.snd("ta");}
  }
  if(q<=1.05&&!(R.beat&&R.beat.back!=null))caught();
}
function wake(){
  const B=R.ball;if(!R.L.ball||B.state!=="sleep")return;
  B.state="roll";B.d=0;R.shake=9;ui.snd("fell");ui.snd("yay",{up:-7,after:260});
  ui.tell(w("woke"),4200,"rolly");
}
function caught(){
  if(R.saves>0){
    R.saves--;const B=R.ball;B.state="back";B.t=900;R.shake=8;R.near=0;ui.snd("snap");ui.snd("gift");
    ui.burst(me.u,me.y,["#c8f6ff","#8fe9ff","#ffffff","#ffd66b"],26);
    ui.pop(P.team.includes(3)?w("saved",w(CHASE_FRIENDS[3].n)):w("saved0"),"good");ui.hud();return;
  }
  R.over=1;R.near=0;R.beat=null;R.life=hug();
}
/* caught: he is hugged, and everything he found is his */
function* hug(){
  R.ball.state="hug";R.ball.hu=me.u;R.ball.hy=me.y;R.shake=7;ui.snd("lose");
  mood("surprised",500);
  yield {ms:480};
  ui.snd("yay",{up:-6});mood("love",9e3);ui.talk(w("tag1"),2600,1);
  for(let i=0;i<9;i++)R.parts.push({pop:"heart",u:me.u+(Math.random()-.5)*1.8,y:me.y-.6-Math.random()*.5,vx:(Math.random()-.5)*16,vy:-26-Math.random()*26,t:-i*.13,l:1.5});
  yield {ms:1500};
  end("over");
  yield {until:()=>false};
}

/* ---------------- his life, from the first room on ---------------- */
function* life(){
  R.trail=[[4,me.y]];
  for(;;){
    const it=R.plan[R.at];
    while(R.plan.length-R.at<7)grow();
    if(it.t==="room")yield* room(it);else yield* gate(it);
    R.at++;
  }
}
const STEP=()=>R.L.walk/(1+CHASE_POWER.run[pw(6)]);
function* walk(u,y,ms){while(Math.abs(me.u-u)>.01)yield go(me.u+Math.sign(u-me.u)*Math.min(1,Math.abs(u-me.u)),me.y,ms||STEP(),{off:()=>pick()});if(Math.abs(me.y-y)>.01)yield go(u,y,(ms||STEP())*Math.abs(y-me.y));}
const drop=y=>go(me.u,y,300,{ease:t=>t*t*(1.6-.6*t),off:()=>{ui.snd("foot");ui.puff(me.u,me.y+.3,4);}});
/* a floor on the way back: the gems lie there. One that is picked up is in the record at once */
function* plain(y){yield* walk(0,y);yield drop(y+2);}
function pick(){
  const g=R.last[0];if(!g)return;
  for(const q of g.gem)if(!q.got&&Math.abs(q.y-me.y)<.4&&Math.abs(q.u-me.u)<.6){q.got=1;R.gems+=q.v;P.gems+=q.v;ui.snd("gem",{gain:.7});ui.gem(q);ui.hud();}
}
/* what he does to one thing, then the step into its place */
function* act(g,s,tiles,fast){
  const p=s.p,q=spot(g,p,g.lane),k=tiles[p].k,of=s.of||1,last=!s.hit||s.hit>=of,ms=R.L.work*(s.own?.5:fast?.62:1)*(of>1?last?.8:.46:1);
  if(s.own)ui.used();
  if(p>0&&p%7===0&&g.kind!=="pick"&&(s.hit||1)===1){yield* walk(8,me.y);yield drop(me.y+2);yield* plain(me.y);}
  g.lit=s;
  if(!last){yield {ms,fast:1,on:()=>{ui.face(dirOf(1,0));play(CLIP[k],ms/tempo());},at:.5,hit:()=>{tiles[p].hits=s.hit;tiles[p].hitT=R.t;ui.tone(k,g.up);ui.snd(NOISE[k],{gain:.5});ui.bits(q.u,q.y,k);}};return;}
  if(k==="pit"){ui.tone(k,g.up);yield go(q.u+.3,q.y,ms*.82,{hop:.62,n:1,fast:1,on:()=>{ui.face(dirOf(1,0));ui.snd("hop");},hit:()=>{tiles[p].ok=R.t;},at:.5});yield {ms:ms*.18,fast:1};}
  else{
    yield {ms:ms*.62,fast:1,on:()=>{ui.face(dirOf(1,0));play(CLIP[k],ms*.62/tempo());},at:.5,hit:()=>{tiles[p].ok=R.t;ui.tone(k,g.up);ui.snd(NOISE[k],{gain:.62});if(GONE[k])ui.snd(GONE[k],{gain:.5});ui.bits(q.u,q.y,k);}};
    yield go(q.u,q.y,ms*.38,{fast:1});
  }
}
function* gate(g){
  R.cur=g;g.p0=Math.round(R.pos);
  let ready=!!g.code;
  ui.coach(g);
  if(g.kind==="num")yield* lock(g);
  else for(let n=0;;n++){
    if(!g.code){refocus();yield {until:()=>g.code,idle:t=>wait(t)};me.clip=null;ui.hush();}
    g.tries++;
    if(g.kind==="pick"&&g.lane===1){yield go(0,g.y+2,300);}
    const tiles=tilesOf(g), res=G.run(g.code,tiles,R.own);g.res=res;
    for(const s of res.S)yield* act(g,s,tiles,n>0&&s.p<(g.far||0));
    if(res.ok)break;
    yield* stuck(g,res.bad,tiles);
  }
  const first=g.tries===1, s=g.s+1;
  g.done=R.t;g.lit=null;R.gates++;if(first)R.firsts++;
  const up=first&&ready;R.flow=up?R.flow+1:first?R.flow:0;
  if(up&&R.flow>1){ui.pop(R.flow===3?w("fever"):w("flow",R.flow),R.flow>=3?"hot":"good");ui.snd(R.flow===3?"star":"good",{gain:.8});}else ui.snd("good",{gain:.6});
  if(g.T0&&g.code){R.kept=[word(g.code)].concat((R.kept||[]).filter(q=>G.key(q)!==G.key(word(g.code)))).slice(0,3);}
  /* gems, one for getting through, one for the first time, one for being ready */
  const n=1+(first?1:0)+(up?1:0)+(R.flow>=3?2:0)+(g.big?2:g.kind==="num"?1:0), v=Math.round(s*CHASE_GEMLV[R.lv]*CHASE_POWER.gems[pw(4)]*(R.rule&&R.rule.k==="gem"?2:1));
  for(let i=0;i<n;i++)g.gem.push({u:6.8-i*(n>4?5.6/(n-1):1.6),y:g.end,v,t:R.t+i*70,hot:R.flow>=3});
  R.last=[g];
  yield* walk(8,me.y);
  if(g.kind==="pick")yield go(8,g.end,300+(g.lane?0:150));else yield drop(me.y+2);
  if(R.ball.state==="sleep"&&R.gates>=2+CHASE_POWER.late[pw(7)]&&R.L.ball)wake();
  if(R.door!=null&&--R.openAfter<=0){R.door=null;R.knock=0;}
  R.depth=lerp(g.d0,g.d1,.8);
  yield* plain(me.y);
  R.depth=g.d1;chaseReach(R.lv,R.depth);ui.hud();
}
/* the code is not right: he says what is there, and goes back to where it begins */
function* stuck(g,b,tiles){
  R.flow=0;
  const p=b.at,q=spot(g,p,g.lane);
  if(p>0&&p%7===0&&g.kind!=="pick"){yield* walk(8,me.y);yield drop(me.y+2);yield* plain(me.y);}
  g.lit=b.x?{x:b.x,L:b.L||[],bad:1}:null;
  g.far=Math.max(g.far||0,p);
  const cap=s=>s[0].toUpperCase()+s.slice(1), say=b.left?w("left",b.left,w(X.is[b.has])):b.why==="wrong"?cap(w("wrong",w(X.is[b.has]),w(X.act[b.used]))):b.why==="short"?w("short",tiles.length-p):w("open");
  if(b.why==="wrong"&&CLIP[b.used])yield {ms:330,on:()=>{ui.face(dirOf(1,0));play(CLIP[b.used],420);}};
  yield {ms:760,on:()=>{ui.face(dirOf(1,0));play(b.why==="wrong"?"bump":"oops",700);ui.snd(b.why==="wrong"?"bump":"miss");ui.snd("no");mood("dizzy",900);ui.talk(say,2600);if(b.why==="wrong")R.shake=3;tiles[p].no=R.t;}};
  if(g.kind==="pick"){g.not=g.lane;}
  yield {ms:clamp(p*70,260,760),back:g.p0,on:()=>{me.clip=null;ui.snd("undo");},floor:R.door||0};
  tiles.forEach((o,i)=>{o.hits=0;if(o.ok){o.ok=0;o.re=R.t+i*28;}});
  g.wrong=b;g.code=null;
  if(g.T0){const i=indexOf(g.T0,b.x);g.sel=b.why==="wrong"&&i>=0&&g.T0[i].t==="a"?i:-1;g.red=i;}
  g.lane=null;g.lit=null;
}
/* waiting for code */
function wait(t){
  const near=R.pos-R.ball.d;
  if(R.ball.state==="roll"&&R.door==null&&near<9){if(me.clip!=="wait")play("wait",1e6);me.face="surprised";me.ft=200;}
  else if(t>1200&&me.clip!=="think")play("think",1e6);
}
/* A door with a code on it: his number goes in, the code runs, and it opens or it
   does not. `whyOf` is what the door says to a wrong one, as a list the screen
   turns into words. */
function* lock(g){
  yield* walk(1.45,me.y);
  for(;;){
    if(!g.code){refocus();yield {until:()=>g.code&&!g.fly,idle:t=>wait(t)};me.clip=null;ui.hush();}
    else if(g.fly)yield {until:()=>!g.fly};
    g.tries++;const Q=g.Q,ok=g.code.v===Q.ans;if(Q.gap){Q.put=String(g.code.v);Q.S=CC_ASK.fill(Q,g.code.v).S;}
    const n=Q.S.length,per=clamp((ok?950:1900)/n,75,ok?230:340);
    yield {ms:240,on:()=>{ui.face(dirOf(1,0));play("collect",460);ui.snd("key",{gain:.6});}};
    for(let i=0;i<n;i++)yield {ms:per,on:()=>{g.show=Q.S[i];ui.tone("stair",i*Math.min(1,12/n));}};
    g.res=ok?"ok":"no";g.resT=R.t;
    if(ok){yield {ms:200,on:()=>ui.snd("open",{gain:.8})};g.open=R.t;yield {ms:330,on:()=>{ui.snd("lift",{gain:.7});R.shake=2.4;ui.puff(4,me.y+.4,5);}};return;}
    R.flow=0;
    yield {ms:1700,on:()=>{g.shook=R.t;play("oops",800);ui.snd("miss");ui.snd("no");mood("dizzy",1200);R.shake=3;ui.talk({no:Q,v:g.code.v},4200);}};
    // the lock has other numbers now
    g.Q=CC_ASK.ask(R.r,g.lv,g.tier,g.K,R.mem);g.res=null;g.show=null;g.code=null;g.ans="";g.spin=R.t+520;ui.snd("jam",{gain:.7});
  }
}

/* ---------------- a station ----------------
   The door falls behind him: Rolly cannot get in, and nothing here has a clock. */
function* room(it){
  R.cur=it;
  if(it.first){
    yield {ms:it.quick||900};
    yield* walk(8,it.y+1);yield go(8,it.y+4,430);yield* plain(it.y+4);
    return;
  }
  R.depth=it.d0;ui.hud();
  yield go(0,it.y+1,STEP());
  R.door=Math.round(R.pos)-3;R.openAfter=1;R.near=0;R.knock=0;ruleOf(null);
  it.shut=R.t;ui.snd("drop");ui.snd("done");
  chaseStation(R.lv,it.d0);
  refocus();
  yield* walk(3.2,it.y+1);
  ui.face(dirOf(1,0));play("wave",1300);ui.confetti(it.y);
  const i=chaseFriendAt(it.s);
  if(i>=0&&!has(i)){it.d=makeDance(it);it.i=i;yield* dance(it);if(Object.keys(P.fr).length>1){yield {ms:420};it.ok=0;ui.choose(it,rulesAt(it));yield {until:()=>it.ok};}}
  else{it.ok=0;yield {ms:500};if(it.s===CHASE_SECRET&&!P.secret){P.secret=1;gain(GIFT);ui.secret(it,GIFT);}else ui.choose(it,rulesAt(it));yield {until:()=>it.ok};}
  it.done=1;
  ui.hush();ui.panel("play");refocus();
  yield* walk(8,it.y+1);yield go(8,it.y+4,430);yield* plain(it.y+4);
}
const GIFT=250;
const gain=n=>{R.gems+=n;P.gems+=n;ui.hud();};
/* One rule out of three, and until the next station Rocky does it by himself: a
   thing he takes care of wherever he meets it, or something of the chase */
function rulesAt(it){
  const r=R.r,K=G.kindsAt(it.d0+30,R.lv).slice();for(let q=K.length-1;q>0;q--){const j=Math.floor(r()*(q+1));[K[q],K[j]]=[K[j],K[q]];}
  const Z=R.L.ball?["near","gem","save"]:["gem"];
  return [{k:"own",v:K[0]},{k:"own",v:K[1]},{k:Z[Math.floor(r()*Z.length)]}];
}
function ruleOf(o){R.rule=o;R.own=o&&o.k==="own"?o.v:null;ui.rule(o);}
function takeRule(it,o){
  ruleOf(o);if(o.k==="save")R.saves++;
  // what he does by himself may have mended a bug: that gate gets another one, or is written
  if(R.own)for(let i=R.at+1;i<R.plan.length&&R.plan[i].t==="gate";i++){const g=R.plan[i];G.retune(R.r,g,R.own);if(g.kind==="write")g.T0=g.T0||(R.lv<=1?[{t:"r",n:0,fix:1,id:++uid}]:[]);if(g.kind==="fix"&&!g.tries){g.T0=clone(g.given);for(const x of g.T0)x.id=++uid;}}
  it.ok=1;
}
/* somebody lives here: they dance, and Rocky says it in code */
const MOVES=["mL","mR","mJ","mS"];
const DANCE=[["ab","aab","abb","abc"],["ab","aab","abb","abc"],["3ab)","4ab)","2aab)","3abc)","3ab)c"],["23a)b)","22a)2b)","3ab)3c)","24a)b)c"]];
function makeDance(it){
  const r=R.r,K=MOVES.slice();for(let q=3;q>0;q--){const j=Math.floor(r()*(q+1));[K[q],K[j]]=[K[j],K[q]];}
  const T=R.lv<=1?[{t:"r",n:0,fix:1},...G.chips(DANCE[R.lv][Math.min(3,it.s-1+Math.floor(r()*2))],K)]:G.chips(DANCE[R.lv][Math.floor(r()*DANCE[R.lv].length)],K);
  const out=[];const go=L=>{for(const o of L){if(out.length>=12)return;if(o.x.t==="a")out.push(o.x.k);else for(let i=0;(o.x.n===0||i<o.x.n)&&out.length<(o.x.n?12:6);i++)go(o.b);}};go(G.parse(T));
  const used=[...new Set(out)], k=MOVES.filter(m=>used.includes(m)||used.length<3&&m===K[used.length]);
  return {t:"dance",kind:"dance",T,tiles:out.map(q=>({k:q})),K:k,slots:G.size(T)+(R.lv===2?1:0),T0:R.lv<=1?[{t:"r",n:0,fix:1,id:++uid}]:[],sel:-1,s:it.s,tries:0};
}
function* dance(it){
  const d=it.d,f=CHASE_FRIENDS[it.i];
  it.show={t:R.t,on:-1};
  R.dance=d;ui.panel("play");refocus();
  ui.tell("<b>"+w(f.n)+":</b> "+w(f.f?"dance":"danceM"),0,it.i);
  for(;;){
    /* they show it again and again, until there is code */
    yield {until:()=>d.code,idle:t=>{const n=d.tiles.length,q=(t%(n*420+1700));const on=q<n*420?Math.floor(q/420):-1;if(on!==it.show.on){it.show.on=on;if(on>=0){it.show.t=R.t;ui.tone(d.tiles[on].k,12);}}}};
    it.show.on=-1;d.tries++;d.run=1;ui.strip();
    const res=G.run(d.code,d.tiles);
    for(const s of res.S){d.lit=s;yield {ms:400,on:()=>{ui.lit(d);step(it,s.k);it.show.on=s.p;it.show.t=R.t;ui.tone(s.k);ui.tone(s.k,12);}};}
    if(res.ok)break;
    d.lit={x:res.bad.x,L:[],bad:1};d.run=0;
    yield {ms:900,on:()=>{if(res.bad.used)step({show:it.show,solo:1},res.bad.used);ui.snd("miss");ui.snd("no");play("oops",900);mood("dizzy",800);ui.tell(w("danceNo"),0,it.i);}};
    d.red=indexOf(d.T0,res.bad.x);d.sel=res.bad.why==="wrong"&&d.red>=0&&d.T0[d.red].t==="a"?d.red:-1;d.code=null;d.lit=null;ui.strip();
  }
  d.lit=null;d.run=0;R.dance=null;
  yield {ms:300};
  P.fr[it.i]=1;if(P.team.length<2)P.team.push(it.i);
  if(it.i===3&&P.team.includes(3))R.saves+=1;
  if(typeof saveSoon==="function")saveSoon();
  it.met=R.t;play("celebrate",1800);mood("love",1800);ui.snd("level");ui.confetti(it.y);
  yield {ms:900};
  it.ok=0;ui.joined(it);
  yield {until:()=>it.ok,off:()=>{it.off=R.t;}};
}
/* a step of the dance, both together (or Rocky alone, when it was the wrong one) */
function step(it,k){
  me.dance={k,t:0};if(!it.solo)it.show.st=R.t;
  if(k==="mL"||k==="mR")ui.face(k==="mR"?1:3);else if(k==="mS")me.spin=1;
  mood("happy",500);
}

/* ---------------- it begins, and it is over ---------------- */
function start(o){
  o=o||{};
  hold(null);
  const r=newRun(o.lv==null?P.lv:o.lv,Math.min(o.from==null?P.from:o.from,CHASE_SECRET),o.seed);
  hold(r);grow();
  R.saves=P.team.includes(3)?CHASE_POWER.saves[pw(3)]:0;
  R.slow=[.82,.9,.95][P.runs]||1;                             // the first ways down are kinder
  Object.assign(me,{u:4,y:R.plan[0].y+1,clip:null,wb:0,hop:0,face:null,ft:0,spin:0,dance:null});
  ruleOf(null);
  R.life=life();R.cur=R.plan[0];
  return R;
}
/* caught ("over"), or up by himself ("up") */
function end(k){
  if(!R||R.done)return;
  const d=Math.floor(depthNow()), rec=d>R.best;
  R.over=1;R.done=1;P.runs++;chaseReach(R.lv,d);
  if(typeof saveSoon==="function")saveSoon();
  ui.end(k,d,rec);
}
/* out of it: he lets everything go and is up */
function leave(){ if(!R||R.done)return; R.wait=0;R.beat=null;R.life=null;end("up"); }

return {ui,bind,start,tick,end,leave,drop:()=>hold(null),me,LAYER,w,he,clone,smooth,has,pw,ox,openAt,secOf,spot,tilesOf,laneOf,slotsLeft,ready,again,indexOf,depthNow,refocus,at,rush,takeRule,newId:()=>++uid,
  grow,get r(){return R;}};
})();
