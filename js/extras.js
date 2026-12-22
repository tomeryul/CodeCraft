/* =====================================================================
   CodeCraft — v2 extras (drop-in)
   Adds: full-screen unlock / daily-gift celebration overlay, Python
   syntax highlighting, returning-player splash state, color helper for
   the canvas robot bevel. Load in its own script tag after the sprite
   pack and before the main game script. Requires codecraft-skin.css
   (the "v2 extras" CSS section) for the overlay/mascot styles.

   Hooks needed in the game code (already applied in index-redesigned.html):
   - bigToast(): first line -> if(window.CC_EXTRAS&&CC_EXTRAS.maybeCelebrate(t))return;
   - renderPy(): use CC_EXTRAS.hl(src) into innerHTML instead of textContent
   ===================================================================== */
(function(){
"use strict";
const CONF=["#ffb830","#54d66a","#5ab8ff","#ff5d73","#ffd66b","#b184ff"];

/* ---- full-screen celebration overlay (mock board 1g) ----
   `opts`, all optional (see .claude/skills/game-app-design §4):
     delay    ms to wait first, so the player sees what they did — the
              robot on the flag — before a card covers it. The words are
              taken NOW; only the showing waits.
     guard    () => bool, asked when the delay is up; false = the moment
              has passed (the player already left), show nothing
     alt      label of a second, quieter button ("Not now")
     onClose  (why) => …, why is "cta", "alt" or "away" (the backdrop)
   A card is a moment and a choice: whatever happens next is the
   player's pick, never a side effect of the card. */
function celebrate(icon,kicker,title,desc,cta,opts){
  opts=opts||{};
  if(opts.delay){
    const a=[icon,kicker,title,desc,cta,Object.assign({},opts,{delay:0})];
    clearTimeout(celebrate._t);
    celebrate._t=setTimeout(()=>{ if(!opts.guard||opts.guard())celebrate.apply(null,a); },opts.delay);
    return;
  }
  const old=document.getElementById("ccCele"); if(old)old.remove();
  let done=false;
  const o=document.createElement("div");o.id="ccCele";
  /* A win is the robot, its stars and Next. The badge says WHAT was given
     (a power, a gift, an order), so it is only on a card that gives
     something: on a level's it was the level's own icon over the robot's
     arm, and Bridge It's was a black hole in a gold ring. */
  const won=typeof mgState!=="undefined"&&!!mgState;
  o.innerHTML='<div class="cc-card"><div class="cc-halo"><i class="cc-rays" aria-hidden="true"></i>'+
    '<canvas class="cc-bot" aria-hidden="true"></canvas><div class="cc-ic"'+(won?' hidden':'')+'>'+icon+'</div></div>'+
    '<div class="cc-kick">'+kicker+'</div><div class="cc-title">'+title+'</div>'+
    '<div class="cc-desc">'+desc+'</div><button class="cc-cta">'+(cta||"Let\u2019s try it! 🚀")+'</button>'+
    (opts.alt?'<button class="cc-alt">'+opts.alt+'</button>':'')+'</div>';
  for(let i=0;i<14;i++){
    const s=document.createElement("i");s.className="cc-conf";
    s.style.left=(4+Math.random()*92)+"%";
    s.style.background=CONF[i%CONF.length];
    s.style.animationDuration=(1.7+Math.random()*.9)+"s";
    s.style.animationDelay=(Math.random()*1.4)+"s";
    if(i%3===0)s.style.borderRadius="50%";
    o.appendChild(s);
  }
  document.body.appendChild(o);
  party(o);
  /* each star rings as it fills (css/stars.css says when), one higher than the last */
  let calm=false;try{calm=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(_){}
  o.querySelectorAll(".star-win .star.on").forEach((s,i)=>setTimeout(()=>{
    if(!done&&o.isConnected&&typeof sfx==="function")sfx("star",{up:[0,3,8][i]});
  },calm?i*140:600+i*250));
  const close=why=>{
    if(done)return; done=true;
    o.classList.add("out");setTimeout(()=>o.remove(),320);
    if(opts.onClose)opts.onClose(why);
  };
  o.querySelector(".cc-cta").addEventListener("click",()=>close("cta"));
  const alt=o.querySelector(".cc-alt"); if(alt)alt.addEventListener("click",()=>close("alt"));
  o.addEventListener("click",e=>{if(e.target===o)close("away");});
}
/* The robot is who did it, so the robot is who celebrates: the player's
   own, dressed as they dressed it, on a small green hill in the light. It
   is drawn for as long as the card is up and not a frame longer; with
   "reduce motion" on it is one still picture. */
function party(o){
  const cv=o.querySelector(".cc-bot"), R=window.CC_RIG;
  if(!cv||!R)return;
  let r=null;try{r=robots[selRobot]||robots[0];}catch(_){}
  /* HEAD of room over the picture's box: a cheering robot leaps, and its
     antenna was cut off at the top of every win card */
  const W=220,H=176,HEAD=28,d=Math.min(2.5,window.devicePixelRatio||1);
  cv.width=W*d;cv.height=(H+HEAD)*d;
  const g=cv.getContext("2d"), t0=performance.now();
  let still=false;try{still=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(_){}
  const col=r&&typeof safeColor==="function"?safeColor(r.color):"#ffb830";
  const wear=r?{hat:r.hat,outfit:r.outfit,shoes:r.shoes}:{};
  const kind=(typeof mgState!=="undefined"&&mgState)?"robo":(r&&r.kind)||"robo";
  const draw=t=>{
    g.setTransform(d,0,0,d,0,HEAD*d);g.clearRect(0,-HEAD,W,H+HEAD);
    let s=g.createLinearGradient(0,134,0,H-1);s.addColorStop(0,"#8fdc55");s.addColorStop(.5,"#58a943");s.addColorStop(1,"rgba(60,130,60,0)");
    g.fillStyle=s;g.beginPath();g.ellipse(W/2,155,94,21,0,0,7);g.fill();
    g.fillStyle="rgba(230,255,170,.6)";g.beginPath();g.ellipse(W/2-18,140,44,4.4,-.06,0,7);g.fill();
    /* a cheer, then a breath, then again */
    const c=t%3400, P=still?R.pose("wave",.5,600,{fs:0}):c<2000?R.pose("celebrate",c/2000,t,{fs:0}):R.pose("idle",0,t,{fs:0});
    if(c>=2000||still)P.expr="happy";
    R.drawStill(g,W/2,148,1.28,.3,col,P,{t,kind,wear,glow:false});
  };
  const frame=now=>{
    if(!o.isConnected||o.classList.contains("out"))return;
    draw(now-t0);
    if(!still)requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
/* intercepts bigToast text; returns true if it showed an overlay instead */
function maybeCelebrate(t){
  if(typeof t!=="string")return false;
  let m=t.match(/^(\S+)\s+(.+?UNLOCKED!)\s*(.*)$/);
  if(m){celebrate(m[1],"NEW POWER",m[2],m[3]||"");return true;}
  m=t.match(/^🎁\s*(Day \d+[^!]*!)\s*(.*)$/);
  if(m){celebrate("🎁","DAILY GIFT",m[1],m[2]||"","Awesome! 🎉");return true;}
  return false;
}

/* ---- Python syntax highlighting (mock board 1d) ---- */
const ESC=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");
function hl(code){
  let out=ESC(code).replace(
    /(#[^\n]*)|("[^"\n]*")|\b(for|in|if|elif|else|while|def|return|not|and|or|True|False)\b|\brobot\b|\b(range|print|len)\b|\b(\d+)\b/g,
    (m,com,str,kw,fn,num)=>{
      if(com)return '<span style="color:#8a7fb8;font-style:italic">'+com+'</span>';
      if(str)return '<span style="color:#8ff0a0">'+str+'</span>';
      if(kw)return '<span style="color:#ff9d6b">'+kw+'</span>';
      if(m==="robot")return '<span style="color:#b184ff">robot</span>';
      if(fn)return '<span style="color:#5ab8ff">'+fn+'</span>';
      if(num)return '<span style="color:#ffd66b">'+num+'</span>';
      return m;
    });
  /* method names after a dot */
  out=out.replace(/\.([a-z_]\w*)\(/g,'.<span style="color:#5ab8ff">$1</span>(');
  return out;
}

/* ---- color helper for the canvas robot bevel ---- */
function lighten(hex,amt){
  const n=parseInt(hex.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255;
  const f=c=>Math.round(c+(255-c)*amt);
  return "rgb("+f(r)+","+f(g)+","+f(b)+")";
}

/* ---- returning-player splash state (mock board 1a) ---- */
document.addEventListener("DOMContentLoaded",()=>{
  try{
    const d=JSON.parse(localStorage.getItem("codecraft_save_v1"));
    const p=document.getElementById("playBtn");
    if(d&&p&&!document.getElementById("contBtn")){
      const days=((d.player&&d.player.days)||0)+1;
      const b=document.createElement("button");b.id="contBtn";
      b.textContent="🎁 Day "+days+" of your adventure — welcome back!";
      p.after(b);
      b.addEventListener("click",()=>p.click());
    }
  }catch(e){}
});

window.CC_EXTRAS={celebrate,maybeCelebrate,hl,lighten};
})();
