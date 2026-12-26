"use strict";
/* =====================================================================
   Run, Rocky!: the screen
   ---------------------------------------------------------------------
   Two places in one. HOME is the same cave to scroll down through, a room for every
   station: who lives there already, who is still only a pair of eyes in the dark,
   where the record stands, Rocky's wardrobe; and under it how hard, and the way
   down. A RUN is the cave (chase-scene.js) over the rows of keys (chase-keys.js),
   with one line on top that says how deep, how near Rolly is and who is next.

   What asks for an answer in a run lies where the keys were (`card`): a rule at a
   station, somebody who comes along, how it went. At home it is a sheet that a finger
   pulls down, like the game's others (`rise`, sheet-drag.js).

   Nobody is caught while they are not looking: ✕ and Back ask first, and a page that
   is hidden or a phone on its side finds Rocky waiting (`pause`).

   It covers the world the way the quiet way does (deep-ui.js): the world under it is
   not drawn (`#chase.full`), it opens as a circle out of the button that was tapped
   and closes into the tower. Everybody who asks for `#deep` asks for `#chase` too.
   Its words are in chase-words.js and the page is marked `jb`: the dictionary keeps
   out of it (i18n.js SKIP_IN).
   ===================================================================== */
window.CC_CHASEUI=(function(){
const D=CC_CHASE, C=CC_CHASECODE, V=CC_THINGS, K=CC_CHASEKEYS, Z=CC_CHASESCENE, X=CHASE_TXT;
const {w,he,me,has,LAYER}=D, {IC,VB,col,set,snd,feel}=K;
let R=null, P=null, U=null;                                  // the way down, the record, and the screen while it is open
D.bind((r,p)=>{R=r;P=p;});
const keep=()=>{if(typeof saveSoon==="function")saveSoon();};
const ease=()=>getComputedStyle(document.documentElement).getPropertyValue("--ease-settle").trim()||"ease-out";
/* a word is written when it is another one: some of these are asked for in every frame */
const put=(e,t)=>{if(e.__t!==t){e.__t=t;e.textContent=t;}};
const focus=e=>{if(e)try{e.focus({preventScroll:true});}catch(_){}};
const jolt=(e,by)=>{if(e&&e.animate&&!U.still)e.animate([{transform:"none"},{transform:"translateX(-"+by+"px)"},{transform:"translateX("+(by-1)+"px)"},{transform:"none"}],{duration:260,easing:ease()});};
const again=(e,cls)=>{e.classList.remove(cls);void e.offsetWidth;e.classList.add(cls);};
/* Fifty metres after fifty, for ever: a star is what stands at a station nobody lives at */
const faceOf=(i,s,z,shade)=>i>=0?(has(i)?V.whoURL(i,z):V.shadeURL(i,z,shade)):s===CHASE_SECRET?(P.secret?V.whoURL("rollySit",z):V.shadeURL("rollySit",z,shade)):null;

/* =====================================================================
   A run
   ===================================================================== */
/* ---------------- the line on top ----------------
   How much of the stretch to the next station is behind him, Rolly on the same
   line, and who waits at its end. */
function hud(){
  const H=U.hud,B=R.ball,d=D.depthNow(),s=Math.floor(R.depth/LAYER+1e-6),q=clamp((d-s*LAYER)/LAYER,0,1),dir=he()?-1:1;
  put(H.dep,w("m",hudNum(Math.floor(d))));H.dep.classList.toggle("off",d<R.sec0*LAYER+1);put(H.gem,hudNum(R.gems));      // where he sets out a sign says it
  H.fill.style.transform="scaleX("+q+")";H.me.style.transform="translateX("+dir*q*U.track+"px)";
  const on=R.L.ball&&B.state!=="sleep";H.ro.classList.toggle("on",!!on);
  if(on)H.ro.style.transform="translateX("+dir*(clamp(q-(R.pos-B.d)/20*((R.cur&&R.cur.t==="gate"?R.cur.d1-R.cur.d0:4)/LAYER),0,1)*U.track-11)+"px)";
  if(U.next!==s){U.next=s;const u=faceOf(chaseFriendAt(s+1),s+1,40,"#0f0a22");set(H.go,u?'<img alt="" src="'+u+'">':IC("⭐",24));}
  if(d>R.best&&R.best>5&&!R.rec){R.rec=1;D.ui.pop(w("rec"),"hot");snd("star");D.ui.confetti(me.y-1);}
}
/* a gem goes up to the others */
function gem(q){
  const S=Z.s;if(U.still||!U.fly.animate)return;
  const e=document.createElement("i");e.className="dp-em ch-up";e.textContent="💎";U.fly.appendChild(e);if(window.iconsNow)iconsNow();
  const x=Z.px(q.u)-11,y=q.y*S.T-S.cam+S.T*.3,a=U.app.getBoundingClientRect(),b=U.hud.gems.getBoundingClientRect(),tx=b.left-a.left+14,ty=b.top-a.top+11,at=(x,y,k)=>"translate("+x+"px,"+y+"px) scale("+k+")";
  e.animate([{transform:at(x,y,1.2)},{transform:at(lerp(x,tx,.4),lerp(y,ty,.4)-30,1.1),offset:.45},{transform:at(tx,ty,.8)}],{duration:430,easing:ease()}).onfinish=()=>{e.remove();if(U)again(U.hud.gems,"bump");};
}

/* ---------------- what he says ---------------- */
function talk(h,ms,big){
  const e=U.say;set(e,typeof h==="string"?h:K.whyOf(h.no,h.v));e.className="ch-say on"+(big?" big":"");
  U.talk=ms;U.sayW=e.offsetWidth;U.sayH=e.offsetHeight;
}
function hush(){U.say.classList.remove("on");U.talk=0;}
function sayAt(dt){
  if(!U.talk)return;U.talk-=dt;if(U.talk<=0)return hush();
  const S=Z.s,X0=Z.px(me.u),x=clamp(X0-U.sayW/2,8,S.VW-U.sayW-8),y=me.y*S.T-S.cam-S.T*(R.over?1.75:.72)-U.sayH-8;
  U.say.style.setProperty("--tail",clamp(X0-x,18,U.sayW-18)+"px");U.say.style.transform="translate("+x+"px,"+Math.max(S.top+4,y)+"px)";
}

/* ---------------- a card where the keys were ---------------- */
/* how much of the foot of the picture is covered: the camera keeps clear of it */
function measure(){
  const S=Z.s;if(!U||!S)return;
  S.ph=U.on&&U.play.classList.contains("off")?U.card.offsetHeight:U.panel.offsetHeight+(U.tell.classList.contains("on")?U.tell.offsetHeight+8:0);
}
/* the keys, or a card in their place */
function panel(m){U.play.classList.toggle("off",m!=="play");if(m==="play")card(null);measure();}
/* `on` is told which button was tapped, by its data-c */
function card(h,on){
  U.on=h?on:null;U.card.classList.toggle("on",!!h);
  if(h){set(U.card,h);U.card.scrollTop=0;panel("card");focus(U.card.querySelector(".dp-go,.ch-opt"));}
}
const GO=(c,t)=>'<button type="button" class="dp-go" data-c="'+c+'">'+t+'</button>', ALT=(c,t)=>'<button type="button" class="dp-alt" data-c="'+c+'">'+t+'</button>';
const WHO=(i,h,b,sub)=>'<div class="ch-who"><img alt="" src="'+V.whoURL(i,96)+'"><div><h2>'+h+'</h2><p><b>'+b+'</b></p><p>'+sub+'</p></div></div>';
const goOn=(it,c)=>{if(c==="up")return D.leave();card(null);it.ok=1;snd("tap");};
/* somebody comes along */
function joined(it){
  const f=CHASE_FRIENDS[it.i];feel("success");
  card(WHO(it.i,w(f.f?"joinsF":"joins",w(f.n)),w(f.p[0]),w(f.f?"livesF":"lives"))+GO("go",w("on"))+ALT("up",w("up")),c=>goOn(it,c));
}
/* five hundred metres down */
function secret(it,n){
  snd("star");feel("success");
  card(WHO("rollySit",w("secret"),w("secretIs"),w("secretGet",n))+GO("go",w("secretGo")),c=>goOn(it,c));
}
/* ---- a rule of his own: when … do …, by himself, until the next station ---- */
const ARROW='<svg class="ch-ar" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12H19M13 5.5 19.5 12 13 18.5"/></svg>';
const whenPic=(o,s)=>o.k==="gem"?IC("💎",s):'<img alt="" src="'+(o.k==="own"?V.thingURL(o.v,s):V.whoURL("rolly",s))+'">';
const doPic=o=>o.k==="own"?'<i class="ch-tv" style="'+col(o.v)+'">'+VB(o.v)+'</i>':'<i class="ch-tv" style="--c:var(--accent2)">'+(o.k==="gem"?"<b>×2</b>":IC(X.rule[o.k][2],20))+'</i>';
const whenOf=o=>o.k==="own"?w(X.rule.own[0],w(X.is[o.v])):w(X.rule[o.k][0]), doOf=o=>w(o.k==="own"?X.act[o.v]:X.rule[o.k][1]);
const ruleHTML=o=>'<span class="ch-wh">'+whenPic(o,40)+'<b>'+whenOf(o)+'</b></span>'+ARROW+'<span class="ch-do">'+doPic(o)+'<b>'+doOf(o)+'</b></span>';
/* the one he has, small under the line on top; it jumps when he keeps it (`used`) */
function rule(o){
  U.rule.classList.toggle("on",!!o);if(!o)return;
  set(U.rule,whenPic(o,30)+ARROW+doPic(o));U.rule.setAttribute("aria-label",whenOf(o)+", "+doOf(o));
}
function choose(it,O){
  card('<h2>'+w("st",it.d0)+'</h2><p class="ch-sub">'+w("choose")+'</p><div class="ch-opts">'+O.map((o,i)=>'<button type="button" class="ch-opt" data-c="'+i+'">'+ruleHTML(o)+'</button>').join("")+'</div>'+ALT("up",w("up")),
    c=>{if(c==="up")return D.leave();card(null);snd("gift");feel("snap");D.takeRule(it,O[+c]);});
}

/* ---------------- how it went ---------------- */
/* the next one to meet from `m` metres on, and how far that is */
function nextHTML(m){
  const n=chaseNext(m);if(!n.s)return "";
  return '<div class="ch-nx"><img alt="" src="'+V.shadeURL(n.i>=0?n.i:"rollySit",64,"#110b26")+'"><div><p>'+chaseNextSay(m)+'</p><div class="ch-pr"><i style="width:'+Math.max(3,n.q*100)+'%"></i></div></div></div>';
}
function end(k,d,rec){
  if(rec)setTimeout(()=>{if(U){snd("level");feel("success");}},200);
  drums(0);K.hint(null);hush();
  const num=(v,t)=>'<div><b>'+v+'</b><span>'+w(t)+'</span></div>';
  card('<h2>'+w(k==="over"?"over":"out")+'</h2>'+(rec?'<span class="ch-rec">'+w("rec")+'</span>':'<p class="ch-sub">'+w("best")+": "+w("m",hudNum(P.top[R.lv]))+'</p>')+'<div class="ch-num"><b>'+hudNum(d)+'</b><span>'+w("metres")+'</span></div>'
    +'<div class="ch-sts">'+num(IC("💎",20)+"+"+hudNum(R.gems),"got")+num(hudNum(R.gates),"gates")+num(hudNum(R.firsts),"first")+'</div>'+nextHTML(d)+GO("again",w("again"))+ALT("home",w("home")),
    c=>{snd("tap");c==="again"?start():home();});
}
/* ---------------- it waits ----------------
   Rolly too. Not needed where nothing has a clock: with a card up, in a dance, on
   the level without him. `ask`: the player wants out */
function pause(ask){
  if(!U||U.shut||!R||R.over||U.on||!ask&&(!R.L.ball||R.dance))return false;
  R.wait=Infinity;drums(0);if(ask)snd("back");
  card('<h2>'+w("wait")+'</h2>'+(R.L.ball?'<p class="ch-sub">'+w("waitToo")+'</p>':"")+GO("go",w("on"))+ALT("up",w("up")),
    c=>{if(c==="up")return D.leave();panel("play");R.wait=900;snd("tap");drums(1);focus(U.panel);});
  return true;
}

/* ---------------- a way down begins ---------------- */
const music=m=>{if(typeof musicMode==="function")musicMode(m);}, drums=on=>{if(window.CC_MUSIC)CC_MUSIC.running(on&&R&&R.L.ball);};
function start(seed){
  if(!U||U.shut)return;
  if(U.sheet)shut(true);
  K.clear();U.fly.textContent="";hush();
  D.start({seed});
  const S=Z.s,H=U.hud;S.bot.face(2,true);S.bot.color=chaseLook().c;
  U.el.dataset.s="run";U.next=-1;size();panel("play");D.refocus();measure();
  S.top=H.dep.getBoundingClientRect().bottom-U.app.getBoundingClientRect().top+4;S.cam=Z.aim()-S.T*1.6;
  H.me.src=V.rockyURL(chaseLook(),40);H.ro.src=V.whoURL("rolly",40);
  hud();K.nudge();focus(U.panel);
  snd("start");feel("commit");music("focus");drums(1);
}

/* what the way down asks the screen for (chase-run.js `ui`), while there is one */
const HOOKS={talk,hush,hud,gem,rule,panel,joined,choose,secret,end,tell:K.tell,snd,tone:K.tone,strip:K.strip,lit:K.lit,coach:K.nudge,
  used:()=>again(U.rule,"hit"),
  focus(f,fresh){if(fresh){f?K.hintFor(f):K.hint(null);put(U.live,K.sayGate(K.cur()));}K.strip();}};
for(const k in HOOKS)D.ui[k]=(...a)=>U?HOOKS[k](...a):undefined;

/* =====================================================================
   Home: the cave itself, and who lives in it
   ===================================================================== */
const LAST=CHASE_SECRET, bandY=s=>(1.6+s*Z.BAND)*Z.s.T;      // where the room of station s begins
function home(){
  D.drop();K.clear();U.fly.textContent="";hush();U.el.dataset.s="home";card(null);U.play.classList.add("off");
  music("world");drums(0);
  drawHome();focus(U.go);
}
function drawHome(){
  const S=Z.s,best=P.top[P.lv],next=chaseNext(best),sig=[S.T,S.D,lang,Object.keys(P.fr),P.secret,next.s].join();
  put(U.gems,hudNum(P.gems));
  if(U.art!==sig){
    U.art=sig;wipe();U.todo=Array.from({length:LAST+3},(_,i)=>i-1);
    while(U.todo.length&&bandY(U.todo[0])<U.lad.scrollTop+S.VH)paintBand();                 // what is seen now, and the rest one a frame
    U.alive=document.createElement("canvas");U.alive.className="ch-alive";U.alive.style.top=bandY(-.5)+"px";U.land.append(U.alive);Z.firstRoom(U.alive);
  }
  U.land.style.height=bandY(LAST+2)+U.dock.offsetHeight+20+"px";
  rooms(best,next);dock();
}
function paintBand(){const s=U.todo.shift(),c=Z.band(s,chaseNext(P.top[P.lv]).s);c.style.top=bandY(s)+"px";U.land.prepend(c);U.bands.push(c);}
function wipe(){for(const c of U.bands.concat(U.alive||[])){c.width=0;c.remove();}U.bands=[];U.alive=null;U.todo=[];}
/* a sign beside the shaft, a shelf for each who lives here or does not yet, and a flag at the record */
function rooms(best,next){
  const {T}=Z.s,x=u=>Math.round(Z.px(u))+"px",at=(l,t,k)=>'style="left:'+l+';top:'+Math.round(t)+'px'+(k||"")+'"', start=he()?.5*T:1.55*T;
  let h='<button type="button" class="ch-closet" data-a="looks" '+at(Math.round(Z.px(2)-T*1.5)+"px",bandY(0)+T*.1,";width:"+Math.round(T*3)+"px;height:"+Math.round(T*2.75)+"px")+'><b>'+w("looks")+(CHASE_LOOKS.some((l,i)=>!P.looks.includes(i)&&l.p<=P.gems)?'<i class="ch-dot"></i>':"")+'</b></button>';
  for(let s=1;s<=LAST;s++){
    const i=chaseFriendAt(s),f=CHASE_FRIENDS[i],got=i>=0&&has(i),nx=next.s===s,along=got&&P.team.includes(i),z=Math.round(T*1.7);
    h+='<span class="ch-mt" '+at(x(0),bandY(s)+T*.62)+'>'+w("m",s*LAYER)+'<small>×'+(s+1)+IC("💎",13)+'</small></span>'
      +'<button type="button" class="ch-stn'+(along?" on":"")+(got?"":" no")+(nx?" nxt":"")+'" data-s="'+s+'" '+at(Math.round(start+T*.05)+"px",bandY(s)+T*.78,";width:"+Math.round(T*7.85)+"px;height:"+Math.round(T*2.2)+"px")+'><img alt="" width="'+z+'" height="'+z+'" src="'+faceOf(i,s,72,nx?"#4a3f78":"#2c2350")+'"><span class="ch-lb"><b>'
      +(got?w(f.n)+(along?'<em>'+w(f.f?"withF":"with")+'</em>':""):nx?w("near",next.left,w(f?f.n:"secret")):w(f?"who":"secret"))+'</b><span>'+(f?w(f.p[got?P.fr[i]-1:0]):w("secretSub"))+'</span></span></button>';
  }
  if(best>0){                                                // not over the sign of the station that is next
    let y=best/LAYER;const k=Math.ceil(y-1e-6);if(k>=1&&k<=LAST&&y<k&&y>k-.78)y=k-.78;
    h+='<span class="ch-flag" role="img" aria-label="'+w("best")+": "+w("m",hudNum(best))+'" '+at(Math.round(Z.px(0)+(he()?-1:1)*T*.2)+"px",bandY(y)+T*1.75)+'>'+IC("🚩",30)+'</span>';
  }
  h+='<span class="ch-mt end" '+at("50%",bandY(LAST+1)+T*1.2)+'>'+w("endless")+'</span>';
  set(U.rooms,h);
}
/* how hard, and the way down */
function dock(){
  const g=CHASE_GEMLV[P.lv];
  set(U.lvs,X.lv.map((l,i)=>'<button type="button" data-v="'+i+'" aria-pressed="'+(i===P.lv)+'">'+w(l)+'</button>').join(""));
  set(U.lvd,w(X.lvs[P.lv])+(g>1?' <span class="ch-mx">'+IC("💎",16)+'×'+g+'</span>':""));
  set(U.go,'<span>'+w("go")+'</span>'+(P.from?'<small>'+w("goFrom",hudNum(P.from*LAYER))+'</small>':""));
}

/* ---------------- a sheet over it ---------------- */
function rise(id,title,h){
  const e=U.sheets[id],was=U.sheet;e.querySelector("h2").textContent=title;set(e.querySelector(".dp-b"),h);
  if(was===id)return;
  U.back=document.activeElement;U.sheet=id;U.shade.classList.add("on");e.querySelector(".dp-b").scrollTop=0;e.classList.add("open");snd("open");focus(e.querySelector(".x"));
}
function shut(quiet){
  if(!U.sheet)return;
  U.sheets[U.sheet].classList.remove("open");U.sheet=null;U.shade.classList.remove("on");
  if(!quiet){snd("back");if(U.back&&U.back.isConnected)focus(U.back);}
}
/* what a sheet has to say about a tap that cannot be */
function no(t){const e=U.sheets[U.sheet].querySelector(".ch-note");put(e,t);jolt(e,4);snd("no");feel("error");}
/* somebody who lives here: comes along, grows stronger, is where the way down begins */
function friend(s){
  const i=chaseFriendAt(s);
  if(i<0||!has(i)){jolt(U.rooms.querySelector('[data-s="'+s+'"]'),5);snd("locked");return;}
  const f=CHASE_FRIENDS[i],l=P.fr[i],on=P.team.includes(i),top=l>=3,from=P.from===s;U.who=s;
  rise("friend",w(f.n),'<div class="ch-who"><img alt="" src="'+V.whoURL(i,96)+'"><div><p><b>'+w(f.p[l-1])+'</b></p><p class="ch-note" role="status">'+w("stage",l)+'</p></div></div>'
    +(on?'<button type="button" class="dp-alt on" data-c="with" aria-pressed="true">'+w(f.f?"withF":"with")+' ✓</button>':GO("with",w("withNot")))
    +'<div class="ch-two"><button type="button" class="dp-alt" data-c="grow"'+(top?" disabled":"")+'>'+(top?w(f.f?"topF":"top"):w("grow")+'<span class="ch-price">'+hudNum(CHASE_COST[l])+IC("💎",16)+'</span>')+'</button><button type="button" class="dp-alt'+(from?" on":"")+'" data-c="from" aria-pressed="'+from+'">'+w(from?"starts":"start")+'</button></div>'
    +(top?"":'<p class="ch-nxt">'+w("stage",l+1)+": "+w(f.p[l])+'</p>'));
}
function friendTap(c){
  const s=U.who,i=chaseFriendAt(s),cost=CHASE_COST[P.fr[i]];
  if(c==="with"){
    if(P.team.includes(i))P.team=P.team.filter(v=>v!==i);
    else{if(P.team.length>=2)return no(w("two"));P.team.push(i);}
    snd("on");
  }else if(c==="grow"){
    if(P.gems<cost)return no(w("few",hudNum(cost-P.gems)));
    P.gems-=cost;P.fr[i]++;snd("level");feel("success");
  }else{P.from=P.from===s?0:s;snd("on");}
  changed(()=>friend(s));
}
/* what Rocky can wear, for the gems */
function looks(){
  rise("looks",w("looks"),'<p class="ch-note" role="status">'+w("looksSub")+'</p><div class="ch-lk">'+CHASE_LOOKS.map((q,i)=>{
    const got=P.looks.includes(i),on=P.look===i;
    return '<button type="button" data-c="'+i+'" class="'+(on?"on":got?"":P.gems>=q.p?"can":"far")+'" aria-pressed="'+on+'" aria-label="'+w(q.n)+(got?"":", "+w("gems",hudNum(q.p)))+'"><img alt="" src="'+V.rockyURL(q,64)+'"><b>'+w(q.n)+'</b><span>'+(on?w("wears"):got?"✓":hudNum(q.p)+IC("💎",15))+'</span></button>';
  }).join("")+'</div>');
}
function lookTap(c){
  const i=+c,q=CHASE_LOOKS[i];if(!q)return;
  if(P.looks.includes(i))snd("on");
  else{
    if(P.gems<q.p){jolt(U.sheets.looks.querySelector('[data-c="'+i+'"]'),4);return no(w("few",hudNum(q.p-P.gems)));}
    P.gems-=q.p;P.looks.push(i);snd("level");feel("success");
  }
  P.look=i;changed(looks);
}
/* something was bought or picked: the button that did it is another one now, and keeps the place */
function changed(draw){
  const e=document.activeElement,c=e&&e.dataset&&e.dataset.c;keep();drawHome();draw();
  if(c&&!e.isConnected)focus(U.sheets[U.sheet].querySelector('[data-c="'+c+'"]'));
}

/* =====================================================================
   One clock, fingers, opening and closing
   ===================================================================== */
function step(dt){
  const S=Z.s;S.clock+=dt;
  if(R){D.tick(dt);Z.frame(dt);K.flying(dt);sayAt(dt);hud();Z.ahead();return;}
  if(U.todo.length)paintBand();
  if(U.alive&&!S.still&&(U.odd=!U.odd)&&U.lad.scrollTop<S.T*5)Z.firstRoom(U.alive);
}
function frame(t){
  if(!U)return;U.raf=requestAnimationFrame(frame);
  const dt=Math.min(50,t-(U.last||t));U.last=t;
  if(dt>0&&!U.held&&!document.hidden&&!(typeof sideways!=="undefined"&&sideways))step(dt);
}
function size(){const r=U.app.getBoundingClientRect();Z.size(Math.round(r.width),Math.round(r.height));U.track=U.hud.way.clientWidth-30;}

const PAGE=()=>'<div class="ch-app"><canvas class="ch-cv" aria-hidden="true"></canvas>'
  +'<div class="ch-hud"><div class="ch-gem">'+IC("💎",20)+'<b>0</b></div><div class="ch-way"><i class="ch-tr"><i></i></i><img class="ch-ro" alt=""><img class="ch-me" alt=""><span class="ch-go"></span></div><b class="ch-dep"></b><button type="button" class="iconbtn x" data-a="back" aria-label="'+w("close")+'">✕</button></div>'
  +'<div class="ch-rule" role="img"></div><div class="ch-say" role="status"></div>'
  +'<div class="ch-play off"><div class="ch-tell" role="status"></div><div class="ch-panel" role="group" tabindex="-1" aria-label="'+w("code")+'"><div class="ch-strip"></div><div class="ch-loops"></div><div class="ch-keys"></div></div></div>'
  +'<div class="ch-fly" aria-hidden="true" inert></div>'
  +'<div class="ch-home"><div class="ch-lad"><div class="ch-land"><div class="ch-rooms"></div></div></div>'
    +'<header class="ch-top"><h1>'+w("title")+'</h1><span class="ch-gem">'+IC("💎",20)+'<b></b></span><button type="button" class="iconbtn x" data-a="back" aria-label="'+w("close")+'">✕</button></header>'
    +'<div class="ch-dock"><div class="ch-lvs" role="group" aria-label="'+w("level")+'"></div><p class="ch-lvd"></p><button type="button" class="dp-go" data-a="start"></button></div></div>'
  +'<div class="ch-card" role="dialog" aria-modal="true"></div><div class="dp-shade"></div>'
  +["friend","looks"].map(id=>'<div class="dp-sheet" data-id="'+id+'" role="dialog" aria-modal="true"><div class="m-head dp-h"><h2></h2><button type="button" class="iconbtn x" data-a="shut" aria-label="'+w("close")+'">✕</button></div><div class="dp-b"></div></div>').join("")
  +'<div class="dp-live" role="status"></div></div>';

/* (sx,sy) is where on the screen it was tapped for */
function show(sx,sy){
  if(!window.CC_RIG||U&&!U.shut||!chaseIsOpen()||deepIs())return false;
  if(typeof mgState!=="undefined"&&mgState||typeof townPlacing==="function"&&townPlacing())return false;
  if(U){if(U.anim){U.anim.onfinish=null;U.anim.cancel();}gone();}                            // one still on its way out
  if(typeof villageCardClose==="function")villageCardClose();
  if(typeof closeObjMenu==="function")closeObjMenu();
  const e=document.createElement("div"),from=document.activeElement;
  e.id="chase";e.className="jb";e.setAttribute("translate","no");e.setAttribute("role","dialog");e.setAttribute("aria-modal","true");e.setAttribute("aria-label",w("title"));e.dir=he()?"rtl":"ltr";e.dataset.s="home";
  e.innerHTML=PAGE();document.body.append(e);
  const q=c=>e.querySelector(c);
  U={el:e,app:q(".ch-app"),play:q(".ch-play"),panel:q(".ch-panel"),tell:q(".ch-tell"),rule:q(".ch-rule"),say:q(".ch-say"),fly:q(".ch-fly"),card:q(".ch-card"),shade:q(".dp-shade"),live:q(".dp-live"),
    hud:{way:q(".ch-way"),fill:q(".ch-tr i"),ro:q(".ch-ro"),me:q(".ch-me"),go:q(".ch-go"),dep:q(".ch-dep"),gems:q(".ch-hud .ch-gem"),gem:q(".ch-hud .ch-gem b")},
    lad:q(".ch-lad"),land:q(".ch-land"),rooms:q(".ch-rooms"),gems:q(".ch-top .ch-gem b"),dock:q(".ch-dock"),lvs:q(".ch-lvs"),lvd:q(".ch-lvd"),go:q(".ch-dock .dp-go"),
    sheets:{friend:q('[data-id="friend"]'),looks:q('[data-id="looks"]')},sheet:null,on:null,talk:0,next:-1,bands:[],todo:[],alive:null,art:"",last:0,from,still:folkStill()};
  V.load();for(const ch of ["💎","🚩","✏️","⭐","📦"])CC_DEEPART.game(ch,20);                 // what is stamped on a canvas has to be there first
  Z.open(q(".ch-cv"),U.still);K.mount(e,measure);
  e.addEventListener("click",tap);
  if(chaseState().i<2){chaseState().i=2;keep();}
  size();home();
  /* what was still on its way when it was painted */
  const mine=U, late=()=>{if(U!==mine||U.shut)return;Z.fresh();U.art="";if(R)K.strip();else drawHome();};
  CC_DEEPART.images(late);if(typeof CC_SPRITES!=="undefined")CC_SPRITES.ready(()=>setTimeout(late,60));
  if(document.fonts&&document.fonts.load&&!document.fonts.check('700 20px "Fredoka"'))document.fonts.load('700 20px "Fredoka"').then(late).catch(()=>{});
  if(typeof ccSheetDrag==="function")ccSheetDrag();
  snd("open");feel("snap");
  U.raf=requestAnimationFrame(frame);
  if(sx==null){sx=innerWidth/2;sy=innerHeight/2;}
  if(typeof e.animate!=="function"){e.classList.add("full");return true;}
  U.anim=e.animate(U.still?[{opacity:0},{opacity:1}]:deepCircle(sx,sy),{duration:U.still?160:420,easing:ease(),fill:"both"});
  U.anim.onfinish=()=>{if(!U)return;if(U.shut)gone();else{U.anim.cancel();U.anim=null;e.classList.add("full");}};
  U.at=[sx,sy];
  return true;
}
/* back up into the tower, if it is there to be seen, else into what was tapped; `on`: on the way to somewhere else, it only fades */
function hide(on){
  if(!U||U.shut)return false;
  const e=U.el;U.shut=true;e.classList.remove("full");e.style.pointerEvents="none";
  music("world");drums(0);if(!on)snd("back");
  if(typeof e.animate!=="function"){gone();return true;}
  if(U.anim&&!on){U.anim.reverse();return true;}
  if(U.anim){U.anim.onfinish=null;U.anim.cancel();}
  U.anim=e.animate(on||U.still?[{opacity:1},{opacity:0}]:deepCircle(...deepAt(U.at)).reverse(),{duration:on||U.still?160:320,easing:ease(),fill:"both"});
  U.anim.onfinish=gone;
  return true;
}
function gone(){
  const q=U;if(!q)return;
  cancelAnimationFrame(q.raf);wipe();K.clear();K.unmount();D.drop();Z.close();U=null;
  q.el.remove();
  if(typeof hubAgain==="function")hubAgain();                 // the menu it was opened from says how deep
  if(q.from&&q.from.isConnected)focus(q.from);
  if(typeof heldSoon==="function"&&typeof HELD!=="undefined"&&HELD.length)heldSoon();
}
/* one step back. In a run it waits first; from there, and from a card at a station,
   Rocky goes up with what he found; from there it is home, and from home the town */
function back(){
  if(!U||U.shut)return false;
  if(U.sheet){shut();return true;}
  if(!R)return hide();
  if(R.done)home();else if(!pause(true)){if(U.on)D.leave();}
  return true;
}
function tap(ev){
  const b=ev.target.closest("button");if(!U||U.shut)return;
  if(!b){if(ev.target===U.shade)shut();return;}
  const q=b.dataset;
  if(q.a==="back")back();
  else if(q.a==="shut")shut();
  else if(q.a==="start")start();
  else if(q.a==="looks")looks();
  else if(q.s!=null)friend(+q.s);
  else if(q.v!=null){P.lv=+q.v;keep();drawHome();focus(U.lvs.children[P.lv]);snd("tap");}
  else if(q.c!=null){if(U.card.contains(b)){if(U.on)U.on(q.c);}else if(U.sheet==="friend")friendTap(q.c);else if(U.sheet==="looks")lookTap(q.c);}
}
addEventListener("resize",()=>{
  if(!U||U.shut)return;
  if(typeof sideways!=="undefined"&&sideways){pause();return;}
  size();if(R)measure();else drawHome();
});
document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
document.addEventListener("keydown",e=>{
  if(!U||U.shut||document.getElementById("ccCele"))return;
  let done=false;
  if(e.key==="Escape")done=back()||true;
  else if(R&&!U.on&&!R.over&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    const on=document.activeElement&&document.activeElement.closest("#chase button");         // a button that was gone to with Tab is pressed by itself
    if(!(on&&(e.key==="Enter"||e.key===" ")))done=K.type(e.key);
  }
  if(done){e.preventDefault();e.stopImmediatePropagation();}
},true);

window.chaseShow=show; window.chaseHide=hide; window.chaseBack=back; window.chaseIs=()=>!!(U&&!U.shut);
/* what the suite asks, and plays with its own clock */
return {get s(){return U;},step,start,home,pause,friend,looks,card,measure,ruleHTML,hold(v){if(U)U.held=v!==false;}};
})();
