"use strict";
/* =====================================================================
   🖼️ The album: a photo of everything that was built with code
   ---------------------------------------------------------------------
   The owner (2026-12-25): "if they ask for more and more buildings the map will
   fill up, with no room left". Of three ways he picked "only the last ten": a new
   one takes the place of the oldest, and the old ones are kept as pictures. The rule
   is in plans.js (planTurn); this is where they are kept.

   - Every order and every idea has its page from the day it was built
     (player.plans.album), so nothing is lost when a building makes room.
   - Two parts, the newest first in both: what stands in the town now, and what is
     only here.
   - A tap turns a photo over. On its back: in how many blocks, when, and the one
     thing there is to do. What stands is shown where it stands. What does not goes
     back up, for nothing, where the player says, and stays until they take it away.
   - A photo is painted when it comes into view and let go when it is far out of it:
     there may be two thousand of them, and Safari has room for few.

   What is said here is in this file in both languages, like the drawings'
   (plans-ui.js).
   ===================================================================== */
const ALB_TXT={
  town:["In the town now","עומדים עכשיו בעיר"], only:["Only in the album","רק באלבום"],
  why:["Older ones make room for new ones. Any can go back.","הוותיקים מפנים מקום לחדשים. אפשר להחזיר כל אחד מהם."],
  who:["for {0}","בשביל {0}"], mine:["your own idea","רעיון שלך"],
  blocks:["{0} blocks","{0} בלוקים"], block1:["One block","בלוק אחד"],
  show:["Show me","להראות לי"], put:["Put it back","להחזיר לעיר"], up:["It stands in the town again.","הבניין שוב עומד בעיר."],
  photo:["Photo: {0}","תמונה: {0}"]
};
const albT=(k,...a)=>a.reduce((s,v,i)=>s.replace("{"+i+"}",v),twL(ALB_TXT[k]));

/* ---------------- a photo ----------------
   The building on the grass, the way the map draws it, with whoever ordered it
   beside it; of an idea of the player's, their own robot. Trees and flowers come from
   the page's own number, so a photo is the same every time it is looked at. `near`: a
   small one, of the building alone. */
const albDice=n=>(x,y)=>{let h=Math.imul(n*131+x*7919+y*104729+77,0x9e3779b1)>>>0;h=Math.imul(h^(h>>>15),0x85ebca6b)>>>0;return ((h^(h>>>13))>>>0)/4294967296;};
function albPaint(c,A,w,h,near){
  const D=Math.min(2,window.devicePixelRatio||1), cells=planCells(A).cells, b=planBox(cells), T=TILE, R=albDice(A.id);
  c.width=Math.round(w*D);c.height=Math.round(h*D);
  /* all of it in view, with room at its side for who stands there, and a small one no
     nearer than a tree is still a tree */
  const wide=near?Math.max(b[2]-b[0]+1.9,(b[3]-b[1]+2.1)*w/h,3.4):Math.max(b[2]-b[0]+4.8,(b[3]-b[1]+3)*w/h,6.6), high=wide*h/w, k=c.width/(wide*T);
  const X0=(b[0]+b[2]+1)/2-wide/2+(near?0:.45), Y0=(b[1]+b[3]+1)/2-high/2-(near?.2:.35), g=c.getContext("2d");
  g.setTransform(k,0,0,k,-X0*T*k,-Y0*T*k);g.imageSmoothingQuality="high";
  const x1=Math.ceil(X0+wide), y1=Math.ceil(Y0+high);
  for(let y=Math.floor(Y0);y<=y1;y++)for(let x=Math.floor(X0);x<=x1;x++){
    g.save();g.translate(x*T,y*T);CC_LAND.turf(g,x+300,y+300,R);g.restore();
  }
  /* what grows round it, never within a tile of it nor on whoever stands beside it,
     and no tree that the top edge leaves only the foot of */
  const px=b[2]+1.62, py=Math.min(b[3]+.6,Y0+high-.75), grow=[];
  for(let y=Math.ceil(Y0+.1);y<=y1;y++)for(let x=Math.floor(X0);x<=x1;x++){
    if((x>=b[0]-1&&x<=b[2]+1&&y>=b[1]-1&&y<=b[3]+1)||Math.hypot(x+.5-px,y+.5-py)<1.9)continue;
    const r=R(x+50,y+90); if(r<.2)grow.push([x,y,r<.05?"treeB":r<.09?"pine":r<.15?"treeA":"flower"]);
  }
  const pic=(n,x,y,s)=>{const t=window.CC_SPRITES&&CC_SPRITES.tall(n,s*T);if(!t)return;
    g.fillStyle="rgba(16,34,20,.26)";g.beginPath();g.ellipse((x+.62)*T,(y+.86)*T,s*T*.36,s*T*.11,0,0,7);g.fill();
    g.drawImage(t,(x+.5)*T-t.lw/2,(y+.86)*T-t.lh*(t.lh/t.lw>1.1?60/64:.9),t.lw,t.lh);};
  const plant=q=>pic(q[2],q[0],q[1],q[2]==="flower"?.8:1.2);
  grow.filter(q=>q[1]<=b[3]).forEach(plant);
  const p=planPaint(cells,40,40,Math.min(2,k*1.2)); g.drawImage(p,p.ox,p.oy,p.lw,p.lh); planFree(p);
  if(!near)albWho(g,A,px*T,py*T,R(7,7));
  grow.filter(q=>q[1]>b[3]).forEach(plant);
  /* the light of the day: warm from where the sun is, and a little darker across */
  g.setTransform(1,0,0,1,0,0);
  const s=g.createLinearGradient(0,0,c.width,c.height); s.addColorStop(0,"rgba(255,240,186,.34)");s.addColorStop(.45,"rgba(255,240,186,0)");s.addColorStop(1,"rgba(24,30,92,.24)");
  g.fillStyle=s;g.fillRect(0,0,c.width,c.height);
}
/* who is in it: (x,y) is where their feet are */
function albWho(g,A,x,y,r){
  g.fillStyle="rgba(20,40,10,.28)";g.beginPath();g.ellipse(x,y,TILE*.3,TILE*.1,0,0,7);g.fill();
  if(A.w>=0){const c=planFolkPic(A.w,r<.5?-1:3);g.drawImage(c,x-c.lw*.56,y-c.lh*1.12+8,c.lw*1.12,c.lh*1.12);return;}
  const me=(typeof styleRobot==="function"&&styleRobot())||robots[0]||{}, P=CC_RIG.pose("wave",.45,500,{fs:0}); P.expr="happy";
  CC_RIG.drawStill(g,x,y-CC_RIG.FOOT*TILE*.2,TILE*CC_RIG.UNIT*.92,.3,safeColor(me.color),P,{t:0,kind:me.kind||"robo",glow:false,noShadow:true,wear:{hat:me.hat,outfit:me.outfit,shoes:me.shoes}});
}
/* how many there are, and the last few of them, for the menu (hub.js, scene-art.js) */
function albumMany(){ return planState().album.length; }
function albumLast(n){
  const L=planState().album.slice(-n);
  return L.length?L:[0,3,8].slice(0,n).map((i,w)=>({id:i+1,k:CC_PLANS.LIST[i].k,w,i}));
}
/* the same as a picture for a card, a small one */
function albShot(A,w,h){
  const c=document.createElement("canvas"); albPaint(c,A,w,h,true); const u=c.toDataURL("image/jpeg",.9); planFree(c); return u;
}

/* Where the album is, without a word: the photo of a building that leaves the map goes
   into the tab it is behind. `r` is where on the screen it sets out from. */
function albFly(src,r){
  const tab=document.querySelector('#tabbar .tb[data-tab="me"]'), t=tab&&tab.getBoundingClientRect(), e=fsEl("img","alb-fly");
  if(!t||!t.width||planCalm()||!e.animate)return;
  const ease=getComputedStyle(document.documentElement).getPropertyValue("--ease-settle").trim()||"ease-out";
  const x=r.left+r.width/2, y=r.top+r.height/2, go="translate("+(t.left+t.width/2-x)+"px,"+(t.top+t.height*.4-y)+"px)";
  e.src=src; e.alt=""; e.style.left=x+"px"; e.style.top=y+"px"; document.body.appendChild(e);
  e.animate([{transform:"rotate(-4deg)",easing:ease},{transform:"translateY(-16px) rotate(3deg) scale(1.12)",offset:.3,easing:ease},{transform:go+" rotate(12deg) scale(.2)"}],{duration:780}).onfinish=()=>{
    e.remove(); const i=tab.querySelector(".tb-ic"); if(i)i.animate([{transform:"none"},{transform:"scale(1.3)"},{transform:"none"}],{duration:260,easing:ease});
  };
}

/* ---------------- the page (hub.js) ---------------- */
const ALB_STEP=24;
let albEye=null, albWait=[], albT0=0, albOn=null, albShown=ALB_STEP, albKeep=false;
function albumRows(){
  const el=$("projList"); if(!el)return;
  if(!albKeep&&!$("projects").classList.contains("open"))albShown=ALB_STEP;      // opened, and not only drawn again
  if(albEye)albEye.disconnect();
  albWait=[];albOn=null;
  albEye=new IntersectionObserver(L=>{for(const e of L)albSee(e.target,e.isIntersecting);},{root:el,rootMargin:"260px 0px"});
  const P=planState(), up=new Set(P.built.map(b=>b.l)), L=P.album.slice().reverse(), sec=fsEl("div","alb-sec jb");
  sec.setAttribute("translate","no");
  const part=(k,l,why)=>{
    if(!l.length)return;
    sec.appendChild(fsEl("h4","qsec",albT(k))); if(why)sec.appendChild(fsEl("p","alb-why",albT(why)));
    const grid=fsEl("div","alb-grid"); sec.appendChild(grid); albFill(grid,l,k==="town"?l.length:albShown);
  };
  part("town",L.filter(A=>up.has(A.id))); part("only",L.filter(A=>!up.has(A.id)),"why");
  el.appendChild(sec);
}
/* the first n of them, and the rest when the page is nearly at its end */
function albFill(grid,l,n){
  let i=grid.children.length;
  for(;i<Math.min(n,l.length);i++)grid.appendChild(albPhoto(l[i]));
  if(i>=l.length)return;
  const end=fsEl("i","alb-end"); end.more=()=>{end.remove();albShown=i+ALB_STEP;albFill(grid,l,albShown);}; grid.appendChild(end); albEye.observe(end);
}
function albPhoto(A){
  const d=fsEl("div","alb-ph"), f=fsEl("button","alb-f"), c=fsEl("canvas","alb-pic"), r=albDice(A.id)(3,5), n=planThe(A);
  d.style.setProperty("--tilt",((r-.5)*2.6).toFixed(2)+"deg"); d.page=A; f.type="button"; f.setAttribute("aria-expanded","false"); f.setAttribute("aria-label",albT("photo",n));
  c.setAttribute("aria-hidden","true");
  f.append(c,fsEl("b",null,A.k?twL([PLAN_KIND[A.k][1],PLAN_KIND[A.k][2]]):n),fsEl("small",null,A.w>=0?albT("who",planWho(A.w)):A.k?"":albT("mine")));
  f.addEventListener("click",()=>albTurn(d,true));
  d.appendChild(f); albEye.observe(d);
  return d;
}
/* in view it is painted, one after another and not all in one breath */
function albSee(e,on){
  if(e.more){if(on)e.more();return;}
  const c=e.querySelector(".alb-pic"), i=albWait.indexOf(c);
  if(!on){if(i>=0)albWait.splice(i,1);if(c.done){planFree(c);c.done=0;}return;}
  if(i<0&&!c.done)albWait.push(c);
  if(!albT0&&albWait.length)albT0=requestAnimationFrame(albNext);
}
function albNext(){
  albT0=0; const t=performance.now();
  while(albWait.length&&performance.now()-t<7){
    const c=albWait.shift(), w=c.clientWidth; if(!c.isConnected||!w)continue;
    try{albPaint(c,c.closest(".alb-ph").page,w,w*.75);}catch(e){CC_ERR.note(e);}
    c.done=1;
  }
  if(albWait.length)albT0=requestAnimationFrame(albNext);
}
if(window.CC_SPRITES)CC_SPRITES.ready(()=>{for(const c of document.querySelectorAll(".alb-pic"))if(c.done){c.done=0;albWait.push(c);} if(albWait.length&&!albT0)albT0=requestAnimationFrame(albNext);});

/* ---- its back ---- */
function albTurn(d,on){
  if(on&&albOn&&albOn!==d)albTurn(albOn,false);
  const f=d.querySelector(".alb-f"); let b=d.querySelector(".alb-b");
  if(on){
    if(!b){b=albBack(d.page);d.appendChild(b);d.classList.add("live");void d.offsetWidth;}
    albOn=d;
  }else if(albOn===d)albOn=null;
  d.classList.toggle("on",on); f.setAttribute("aria-expanded",String(on)); f.inert=on; if(b)b.inert=!on;
  if(typeof sfx==="function"&&(on||!albOn))sfx(on?"open":"back");
  const at=on?b.querySelector("button"):f; if(document.activeElement&&d.contains(document.activeElement)||on)at.focus({preventScroll:true});
  clearTimeout(d.off); if(!on)d.off=setTimeout(()=>{d.classList.remove("live");if(b)b.remove();},460);
}
function albBack(A){
  const b=fsEl("div","alb-b"), i=planState().built.findIndex(q=>q.l===A.id), go=fsEl("button","vc-btn"+(i<0?" main":""),albT(i<0?"put":"show")); go.type="button";
  const line=t=>{if(t)b.appendChild(fsEl("small",null,t));};
  b.appendChild(fsEl("b",null,planThe(A))); line(A.n?A.n===1?albT("block1"):albT("blocks",A.n):""); line(albDay(A.d)); b.appendChild(go);
  b.addEventListener("click",e=>{ if(e.target===go){if(i<0)albPut(A);else albShow(A);}else albTurn(b.parentNode,false); });
  return b;
}
/* "December 25", with its year once that is not this one */
function albDay(d){
  if(!d)return "";
  const y=(d/10000)|0; return dayText(d)+(y!==new Date().getFullYear()?" "+y:"");
}
/* where it stands: the page goes, and its card is open over it */
function albShow(A){
  const i=planState().built.findIndex(q=>q.l===A.id); if(i<0)return;
  navHome(); villageCardOpen("plan:"+i);
}
/* back into the town, where the player puts it. Not now after all: the album is where
   it was left */
function albPut(A){
  const at=$("projList").scrollTop;
  if(typeof sfx==="function")sfx("tap");
  planPlace(A,()=>toast("🏗️ "+albT("up")),quiet=>{
    if(quiet)return;
    albKeep=true; try{hubPage("album",null,true);}finally{albKeep=false;}
    $("projList").scrollTop=at;
  });
}
