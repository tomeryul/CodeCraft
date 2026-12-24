"use strict";
/* ---------------- unlocks ---------------- */
/* 🔁 Loops come with the first sale and ❓ If once a robot has gone round a
   loop: each is handed over at the step of the journey that asks for it, by
   a card that says what it is for (firststeps.js). They came the other way
   round: ❓ If at the first sale, one log in, while the step on screen asked
   for a 🔁 loop that was still locked until five logs. The second number of
   each is the way in for a player who went about it another way. */
function checkUnlocks(){
  if(!unlocks.loops&&(totals.earned>=1||totals.collected>=10)){
    unlocks.loops=true; renderPalette();
    if(totals.earned<1){bigToast("🔁 LOOPS UNLOCKED! Repeat & Forever blocks are yours!");confetti();sfx("level");}
  }
  const looped=typeof journeyState==="function"&&!!journeyState().claimed.loop;
  if(!unlocks.logic&&(looped||totals.collected>=25||robots.length>=2)){
    unlocks.logic=true; renderPalette();
    if(typeof fsLogic==="function")fsLogic();
  }
  /* 🚿 Water comes with the Field, which is the only place for it (jobs.js) */
  if(!unlocks.water&&jobOpen("field")){ unlocks.water=true; renderPalette(); }
  /* 🗺️ the rest come from the Island Path (island.js), one at a time: a stop
     walked teaches the robots in the world, with a card of its own */
  if(typeof islTaught!=="function")return;
  for(const {ab} of ISL_TEACH){
    if(unlocks[ab]||!islTaught(ab))continue;
    unlocks[ab]=true; renderPalette();
    if(typeof islLearned==="function")islLearned(ab);
    if(typeof saveSoon==="function")saveSoon();
  }
}

/* ---------------- shop ---------------- */
/* Every robot bought used to appear on the tile under home, whatever was
   there: on a rock, in a building, on top of the last robot bought. The
   nearest tile a robot could walk onto and nobody stands on, the old spot
   first. */
function robotSpot(){
  const hx=homePos.x, hy=homePos.y;
  const free=(x,y)=>canWalk(x,y)&&!robots.some(r=>r.x===x&&r.y===y);
  if(free(hx,hy+1))return {x:hx,y:hy+1};
  for(let d=1;d<12;d++)
    for(let dy=-d;dy<=d;dy++)for(let dx=-d;dx<=d;dx++){
      if(Math.max(Math.abs(dx),Math.abs(dy))!==d)continue;
      if(free(hx+dx,hy+dy))return {x:hx+dx,y:hy+dy};
    }
  return {x:hx,y:hy+1};
}
function openShop(){renderShop();$("shopWrap").classList.add("open");}
/* The family, one row each: what each one is good and bad at is the
   canvas's own line "in the game", and the picture is the robot itself —
   drawn by the rig, in the colour the next robot will get. */
const KIND_LINE={
  robo:"The first of all. Does a bit of everything.",
  timber:"The lumberjack. Chops trees twice as fast.",
  rocky:"The miner. Mines twice as fast, but its tracks are slow.",
  tipi:"The water man. Floats on water, so it has routes no one else has.",
  sabli:"The porter. A double bag and fewer trips home, but heavy and slow.",
  zoom:"The flying scout. The fastest, and flies over everything — but its bag is small."
};
function shopKindPic(em,kind){
  if(!window.CC_RIG)return;
  em.textContent="";
  const cv=document.createElement("canvas");em.appendChild(cv);
  /* standing in its own country, a size at which you see who it is */
  if(window.CC_SCENE){em.classList.add("em-bot");
    CC_SCENE.portrait(cv,kind,ROBOT_COLORS[robots.length%ROBOT_COLORS.length],66,66);return;}
  const g=styleFit(cv,42,42);if(!g)return;
  g.save();g.beginPath();g.rect(0,0,42,42);g.clip();
  CC_RIG.drawStill(g,21,39,.36,.35,ROBOT_COLORS[robots.length%ROBOT_COLORS.length],CC_RIG.pose("idle",0,0,{fs:0}),{t:0,kind,noShadow:true});
  g.restore();
}
/* What the next one costs. The first four robots are at the price on the row,
   since the journey and the village are built on them; from the fifth on each
   costs two fifths more than the one before it, and so does each bag of the
   same robot after its first, by half. MEASURED (v284): at flat prices a
   player had twenty thousand coins on the sixth day and nothing to want, and
   the fleet had no size at which it was a fleet. */
const ROBOT_FLAT=4, ROBOT_CLIMB=1.4, BAG_CLIMB=1.5, round10=n=>Math.round(n/10)*10;
const robotPrice=k=>round10(ROBOT_KINDS[k].price*Math.pow(ROBOT_CLIMB,Math.max(0,robots.length-ROBOT_FLAT+1)));
function bagPrice(r){
  const n=Math.round((r.cap-kindOf(r).bag-(typeof villageBag==="function"?villageBag():0))/4);
  return round10(60*Math.pow(BAG_CLIMB,Math.max(0,n)));
}
const stashWorth=()=>Object.keys(stash).reduce((s,k)=>s+stash[k]*RES[k].price,0);
/* The robots go on earning behind the open shop, and its prices were asked
   once, as it opened: a player with 111 coins watched them pass 500 with every
   button but the first still grey. Asked again on each beat of the world
   (updateHud), on the same buttons: a row built again under a finger loses
   its tap. */
let shopRows=[];
function shopSync(){
  if($("shopWrap").classList.contains("open"))for(const x of shopRows)if(x.b.disabled===x.can())x.b.disabled=!x.can();
}
function renderShop(){
  const r=R(), el=$("shopItems"), bagP=bagPrice(r), stashSum=stashWorth();
  const items=Object.keys(ROBOT_KINDS).map(k=>{const K=ROBOT_KINDS[k], P=robotPrice(k);return{kind:k,em:"🤖",b:K.name+" — "+hudNum(P)+" 🪙",s:KIND_LINE[k],
     can:()=>coins>=P,fn(){coins-=P;const p=robotSpot(),nr=makeRobot(p.x,p.y,null,k);if(typeof villageBag==="function")nr.cap+=villageBag();robots.push(nr);selRobot=robots.length-1;checkUnlocks();
       /* it has no program: it says so itself, over the world (firststeps.js) */
       if(typeof fsWelcome==="function")fsWelcome(nr);else toast("🤖 "+nr.name+" joined your team!");}};}).concat([
    {em:"🎒",b:"Bigger Bag +4 — "+hudNum(bagP)+" 🪙",s:esc(r.name)+" carries "+r.cap+" now. Fewer trips home!",
     can:()=>coins>=bagP,fn(){coins-=bagP;r.cap+=4;toast("🎒 "+r.name+" bag upgraded to "+r.cap+"!");}},
    {em:"🚀",b:"Speed Boost — 80 🪙",s:esc(r.name)+" runs code 25% faster. (x"+r.speed.toFixed(2)+" now, max x2)",
     can:()=>coins>=80&&r.speed<2,fn(){coins-=80;r.speed=Math.min(2,r.speed*1.25);toast("🚀 "+r.name+" is faster!");}},
    {em:"🏦",b:"Sell the Bank — +"+stashSum+" 🪙",go:"Sell",s:"Bank: "+RES.wood.em+stash.wood+" "+RES.stone.em+stash.stone+" "+RES.iron.em+stash.iron+" "+RES.crystal.em+stash.crystal+(stash.water?" "+RES.water.em+stash.water:"")+" — or keep it and let robots 🔨 Build from it!",
     can:()=>stashWorth()>0,fn(){const n=stashWorth();   // with what the robots put in since the shop opened
       coins+=n;totals.earned+=n;stash={wood:0,stone:0,iron:0,crystal:0,water:0};toast("💰 Bank sold for "+n+" 🪙");sfxCoins(null,n);checkUnlocks();}},
  ]);
  el.innerHTML="";shopRows=[];
  /* said once the prices have moved: a row that asked for 100 yesterday */
  if(robots.length>=ROBOT_FLAT){
    const n=document.createElement("div");n.className="shop-note";n.textContent="Each new robot costs a bit more than the last one.";
    el.appendChild(n);
  }
  for(const it of items){
    const d=document.createElement("div");d.className="shopitem";
    d.innerHTML='<div class="em">'+it.em+'</div><div class="tx"><b>'+it.b+'</b><small>'+it.s+'</small></div>';
    if(it.kind)shopKindPic(d.querySelector(".em"),it.kind);
    /* the bank row sells: a "Get" on it read as buying the bank */
    const btn=document.createElement("button");btn.textContent=it.go||"Get";btn.disabled=!it.can();shopRows.push({b:btn,can:it.can});
    /* a price you can pay: v5-ui.js gives it the commit's gold. Said here,
       not read back off the label — in Hebrew the label is "קנה", and every
       buy button in the Hebrew shop came out grey */
    btn.dataset.buy="1";
    btn.addEventListener("click",()=>{if(!it.go)sfx("save");it.fn();updateHud();updateChips();renderShop();saveSoon();});
    d.appendChild(btn);el.appendChild(d);
  }
  /* Style is its own sheet now. Three slots of sixteen pieces never fitted
     the 130px of tiny buttons this row used to hold, and a swatch you cannot
     see the art on is not a choice. The row keeps its place in the shop —
     it is still where a player looks for it — and opens the sheet. */
  const ownedN=HATS.filter(h=>h.lvl<=player.level).length+
    OUTFITS.filter(o=>o.lvl<=player.level).length+
    SHOES.filter(o=>o.lvl<=player.level).length;
  const total=HATS.length+OUTFITS.length+SHOES.length;
  const st=document.createElement("div");st.className="shopitem";
  st.innerHTML='<div class="em">🎩</div><div class="tx"><b>Style</b><small>'+
    (ownedN?"Hats, outfits and shoes — "+ownedN+" of "+total+" unlocked.":
            "Hats, outfits and shoes unlock as you level up ⭐ (first at level 2).")+
    '</small></div>';
  const sb=document.createElement("button");sb.textContent="Open";
  sb.addEventListener("click",()=>{$("shopWrap").classList.remove("open");styleOpen();});
  st.appendChild(sb);el.appendChild(st);
  /* Sound, Music, your name, hiding players and New World moved to
     Settings; Export and Import to the Account & save page. None of them
     cost coins, and none of them belonged under "buy a robot". */
}
$("importFile").addEventListener("change",e=>{
  const f=e.target.files[0];if(!f)return;
  const rd=new FileReader();
  rd.onload=()=>{ if(!worldImport(rd.result))toast("⚠️ That file isn't a CodeCraft world."); };   // worlds.js
  rd.readAsText(f);
  e.target.value="";
});
$("shopBtn").addEventListener("click",openShop);
$("shopClose").addEventListener("click",()=>$("shopWrap").classList.remove("open"));
$("shopWrap").addEventListener("click",e=>{if(e.target.id==="shopWrap")$("shopWrap").classList.remove("open");});

/* =====================================================================
   The Style sheet
   ---------------------------------------------------------------------
   Three slots — hat, outfit, shoes — each a horizontally scrolling row of
   52px swatches, over a live preview of the robot you are dressing.

   The swatches are painted with the same code that paints the robot: hats
   through sprite(), outfits and shoes through CC_WEAR. Nothing here draws a
   piece a second way, which is the whole point of the file — a picker that
   lies about what you are choosing is worse than no picker.
   ===================================================================== */
let styleSel=0, styleMode="idle", styleRaf=0;

function styleRobot(){ return robots[styleSel]||robots[selRobot]||robots[0]; }
function styleOpen(){
  styleSel=Math.max(0,Math.min(robots.length-1,selRobot));
  renderStyle();
  $("style").classList.add("open");
  if(typeof sfx==="function")sfx("open");
  stylePlay();
}
function styleClose(){ $("style").classList.remove("open"); }

function styleFit(c,w,h){
  const d=Math.min(2,window.devicePixelRatio||1);
  if(c.width!==Math.round(w*d)){c.width=Math.round(w*d);c.height=Math.round(h*d);}
  const g=c.getContext("2d");
  g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);return g;
}

/* one rAF loop for the preview. It stops itself when the sheet is no longer
   open, so Back and Exit in the shared header need to know nothing about it. */
function stylePlay(){
  if(styleRaf)return;
  const step=(ts)=>{
    styleRaf=0;
    const el=$("style"), cv=$("stylePrev");
    if(!el||!el.classList.contains("open")||!cv)return;
    const r=styleRobot();
    if(r){
      /* fit to the canvas's own CSS width so the robot is never squeezed on a
         narrow sheet */
      const w=Math.max(200,Math.round(cv.clientWidth||330));
      /* 186 tall, with the pose chips in the bottom 40: the robot stands
         above them rather than behind them, its feet at 130, and a size at
         which the light on the antenna still clears the top */
      const g=styleFit(cv,w,186);
      /* a soft light behind it: a top hat and a cap are dark, and the sheet is too */
      if(g){const L=g.createRadialGradient(w/2,74,4,w/2,74,86);
        L.addColorStop(0,"rgba(170,150,255,.3)");L.addColorStop(1,"rgba(170,150,255,0)");
        g.fillStyle=L;g.fillRect(0,0,w,186);}
      if(g)drawBoardRobot(g,w/2,89,62,"E",safeColor(r.color),false,ts||0,
        {hat:r.hat,outfit:r.outfit,shoes:r.shoes},styleMode,r.kind);
    }
    styleRaf=requestAnimationFrame(step);
  };
  styleRaf=requestAnimationFrame(step);
}

/* ---- swatch art: the pieces, drawn by the code that draws them in game ---- */
function stylePaintSwatch(c,kind,id,color){
  const g=styleFit(c,46,46); if(!g)return;
  const col=safeColor(color);
  g.save();
  /* a piece the player painted is the same grid the robot wears, fitted to
     the swatch — no second way of drawing it, so what you pick is what you
     get */
  if(window.CC_WEAR&&CC_WEAR.isCustom(id)){
    const p=wearFind(id);
    if(p)CC_WEAR.swatch(g,kind,p,46);
    g.restore();return;
  }
  if(kind==="hat"){
    /* the hat the robot wears, by the painter that puts it on the head */
    if(window.CC_WEAR&&CC_WEAR.hats&&CC_WEAR.hats[id]){g.translate(23,35);g.scale(1.45,1.45);CC_WEAR.hatArt(g,id,{t:0,a:0,v:0});}
    else{const hp=sprite(id,30);g.drawImage(hp,23-hp.lw/2,25-hp.lw/2,hp.lw,hp.lw);}
  }else if(kind==="outfit"){
    /* the outfit on the head it is made for, by the rig that wears it: face
       on, or from behind for a cape — so the swatch is what you will see */
    if(window.CC_RIG){
      const back=!!(window.CC_WEAR&&CC_WEAR.backs&&CC_WEAR.backs[id]), k=.6;
      g.beginPath();g.rect(0,0,46,46);g.clip();
      CC_RIG.drawStill(g,23,24+31*k,k,back?2.75:.3,col,CC_RIG.pose("idle",0,0,{fs:0}),{t:0,wear:{outfit:id},noShadow:true});
    }
  }else{
    /* a shoe is a foot now: the whole shoe, the part the head hides too */
    g.translate(23,36);g.scale(2.1,2.1);
    if(window.CC_WEAR)CC_WEAR.shoe(g,id,{w:12,side:1,moving:false,t:0});
  }
  g.restore();
}

function renderStyle(){
  const body=$("styleBody"); if(!body)return;
  const r=styleRobot(); if(!r)return;
  body.innerHTML="";

  /* which robot — the same chip the editor uses, so it reads as the same idea */
  if(robots.length>1){
    const crew=document.createElement("div");crew.className="st-crew";
    robots.forEach((rb,i)=>{
      const b=document.createElement("button");
      b.className="rchip"+(i===styleSel?" sel":"");
      b.innerHTML='<span class="dot" style="background:'+safeColor(rb.color)+'"></span>'+esc(rb.name);
      b.addEventListener("click",()=>{styleSel=i;renderStyle();});
      crew.appendChild(b);
    });
    body.appendChild(crew);
    if(typeof edgeFade==="function")edgeFade(crew,"x");
  }

  /* live preview */
  const pv=document.createElement("div");pv.className="st-prev";
  const cv=document.createElement("canvas");cv.id="stylePrev";
  pv.appendChild(cv);body.appendChild(pv);
  /* inside the box, along its bottom edge — the same place the maker keeps
     them, so the two screens agree about where a pose is chosen */
  const modes=document.createElement("div");modes.className="st-modes";
  /* the three the world actually shows — a piece has to be judged on a
     moving robot, and the chop is the pose that catches a bad hat */
  [["idle","Idle"],["walk","Walk"],["work","Chop"]].forEach(([k,lab])=>{
    const b=document.createElement("button");
    b.className="st-mode"+(styleMode===k?" on":"");b.type="button";b.textContent=lab;
    b.addEventListener("click",()=>{styleMode=k;renderStyle();});
    modes.appendChild(b);
  });
  pv.appendChild(modes);

  /* three slots */
  /* a slot this robot's kind does not take says so in one line: Robo wears a
     hat, and the others are known by their own (robot-rig.js, KIND) */
  const can=window.CC_RIG&&CC_RIG.kindWear?CC_RIG.kindWear(r.kind):{hat:1,outfit:1,shoes:1};
  const SLOT_NOTE={hat:"Only Robo wears a hat.",outfit:"This robot doesn't wear clothes.",shoes:"This robot has no feet for shoes."};
  const slot=(kind,label,list,label4)=>{
    const cur=r[kind];
    const wrap=document.createElement("div");wrap.className="st-slot";
    if(!can[kind]){
      const lab=document.createElement("div");lab.className="st-lab";
      lab.innerHTML='<span class="st-name">'+esc(label)+'</span>';
      const note=document.createElement("p");note.className="st-note";note.textContent=SLOT_NOTE[kind];
      wrap.appendChild(lab);wrap.appendChild(note);body.appendChild(wrap);return;
    }
    const found=list.find(x=>(x.id||x.em)===cur)||wearFind(cur);
    const owned=list.filter(x=>x.lvl<=player.level).length;
    const lab=document.createElement("div");lab.className="st-lab";
    /* the slot's name is a section title like every other one; what is worn
       now reads beside it (design-audit stage 5) */
    lab.innerHTML='<span class="st-name">'+esc(label)+'</span> <i>'+esc(found?(found.name||found.id):"None")+'</i><b>'+owned+"/"+list.length+"</b>";
    wrap.appendChild(lab);
    const row=document.createElement("div");row.className="st-row";
    const sw=(val,locked,lvl,paint,mine,nm)=>{
      const b=document.createElement("button");b.type="button";
      b.className="st-sw"+(cur===val?" on":"")+(locked?" locked":"")+(mine?" mine":"");
      /* the label is the piece's own name, not a slot-plus-id string: a name
         is a sentence the dictionary can translate, "outfit vest" is not */
      b.setAttribute("aria-label",val===null?"None":String(nm||val));
      if(locked)b.title="Unlocks at level "+lvl;
      if(paint){const c=document.createElement("canvas");b.appendChild(c);paint(c);}
      else{const n=document.createElement("span");n.className="none";n.textContent="✕";b.appendChild(n);}
      if(locked){const t=document.createElement("span");t.className="lk";t.textContent="🔒"+lvl;b.appendChild(t);}
      b.addEventListener("click",()=>{
        if(locked){toast("🔒 Unlocks at level "+lvl+" ⭐");return;}
        /* a second tap on a piece you already wear opens it for repainting:
           the piece is the button, so it does not need a second one beside
           it on a row that is already scrolling */
        if(mine&&cur===val){makerOpen(kind,val);return;}
        if(r[kind]!==val&&val!==null&&typeof todayEv==="function")todayEv("dress");   // 📜 today.js
        r[kind]=val;saveSoon();renderStyle();
        if(typeof sfx==="function")sfx("snap");
      });
      row.appendChild(b);
    };
    sw(null,false,0,null);
    list.forEach(it=>{
      const val=it.id||it.em, locked=it.lvl>player.level;
      sw(val,locked,it.lvl,c=>stylePaintSwatch(c,kind==="hat"?"hat":kind,kind==="hat"?it.em:it.id,r.color),false,it.name);
    });
    /* the player's own pieces sit in the same row as the shop's, because
       they are the same thing: something the robot can wear. Tapping one
       wears it; the pencil on the selected one opens it for repainting. */
    wearOf(kind).forEach(p=>{
      sw(p.id,false,0,c=>stylePaintSwatch(c,kind,p.id,r.color),true,p.name);
    });
    const add=document.createElement("button");add.type="button";add.className="st-sw add";
    add.setAttribute("aria-label","Make your own "+label4);
    /* ⚡ a new piece takes two energy (power.js): the ＋ says so, the way a
       locked piece says its level */
    add.innerHTML='<span class="pl">＋</span>'+(typeof PW_WEAR!=="undefined"?'<span class="lk">⚡'+PW_WEAR+'</span>':'');
    add.addEventListener("click",()=>makerOpen(kind,null));
    row.appendChild(add);
    wrap.appendChild(row);body.appendChild(wrap);
    if(typeof edgeFade==="function")edgeFade(row,"x");
    /* The row is wider than the sheet, and the piece you are wearing — or
       have just made, which lands at the far end — is often the one past the
       right edge. A picker that hides your own choice is not a picker. */
    requestAnimationFrame(()=>{
      const on=row.querySelector(".st-sw.on");
      if(on&&row.scrollWidth>row.clientWidth)
        row.scrollLeft=Math.max(0,on.offsetLeft-row.clientWidth/2+on.offsetWidth/2);
    });
  };
  /* the labels are words, not emoji: the icon pack covers every emoji the app
     ships, and a slot label is not worth two new icons when the swatches
     underneath already say what the row is */
  slot("hat","Hat",HATS.map(h=>({lvl:h.lvl,id:h.em,em:h.em,name:HAT_NAMES[h.em]||"Hat"})),"hat");
  slot("outfit","Outfit",OUTFITS,"outfit");
  slot("shoes","Shoes",SHOES,"shoes");

  stylePlay();
}
const HAT_NAMES={"⛑️":"Hard Hat","🎩":"Top Hat","🎓":"Graduate","🤠":"Ranger","👑":"Crown","🥳":"Party"};
$("styleClose").addEventListener("click",styleClose);
