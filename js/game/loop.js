"use strict";
/* ---------------- simulation loop ---------------- */
// one tick of this robot, in ms: its speed upgrade, the agility perk, a full bag and its kind's pace
function robotStepMs(r){
  if(r.step)return r.step;                    // at a building site: as quick as its program is long (plans.js)
  const heavy=r.cap>0&&typeof bagCount==="function"&&bagCount(r)>=r.cap;
  return ROBOT_STEP_MS*(heavy?HEAVY_SLOW:1)/(r.speed||1)/(1+(typeof skills!=="undefined"?skills.agility.lvl*.015:0))/(kindOf(r).pace||1);
}
let last=0, slowAcc=0, started=false, simTime=0;
/* One step of the world: every robot's ticks, then once a second the slow
   things (batteries, trees, what comes back). The night shift (night.js)
   runs the same step, quietly — no market, no HUD — so a program means the
   same thing at night as it does on screen. */
function worldStep(dt,quiet){
  simTime+=dt;now=simTime;lastDtSec=dt/1000;
  for(const r of robots){
    if(siteBot&&robots[siteBot.of]===r)continue;   // it is building: its own work waits at the step it was at
    if(!r.nextAct)r.nextAct=simTime;
    const step=robotStepMs(r);
    while(simTime>=r.nextAct){
      r.nextAct+=step;
      const a0=r.anim;tickRobot(r);
      // a swing takes longer than a step (WORK_TICKS)
      if(r.anim!==a0&&r.anim&&WORK_ACTS[r.anim.type])r.nextAct+=step*(workTicks(r,r.anim.type)-1);
    }
  }
  if(siteBot&&!quiet)planTick();
  // slow world tick (1s): growth, respawns, animals hud
  slowAcc+=dt;
  if(slowAcc>=1000){
    slowAcc=0;
    // robots slowly catch their breath even without resting (kids never get permanently stuck)
    // 🔋 the village's Charging Station doubles it (village.js)
    const charge=typeof villageCharge==="function"?villageCharge():3;
    for(const r2 of robots){r2.energy=Math.min(MAX_ENERGY,(r2.energy==null?MAX_ENERGY:r2.energy)+charge);if(r2.energy>15)r2.tired=false;}
    const grow=20000*(typeof villageTreeMul==="function"?villageTreeMul():1);
    for(const [k2,o] of objects){
      if(o.type==="tree"&&o.stage<2&&o.growAt!==undefined&&now>=o.growAt){
        o.stage++;o.growAt=now+grow;if(o.stage>=2)delete o.growAt;
      }
      // what was put down on the grass is gone after a while (ITEM_LIFE_MS)
      else if(o.type==="item"){
        if(o.until===undefined)o.until=now+ITEM_LIFE_MS;
        else if(now>=o.until)objects.delete(k2);
      }
    }
    for(let i=respawnQ.length-1;i>=0;i--){
      const e=respawnQ[i];
      if(now>=e.at){
        const k2=key(e.x,e.y), here=objects.get(k2);
        /* something dropped on its tile is only lying there: wait for it
           to go, rather than give the tree up for good */
        if(here&&here.type==="item"){e.at=now+3000;continue;}
        respawnQ.splice(i,1);
        if(!here){
          if(e.type==="tree")objects.set(k2,{type:"tree",stage:0,growAt:now+grow});
          else objects.set(k2,{type:e.type});
        }
      }
    }
    if(quiet)return;
    if(typeof marketTick==="function"){marketTick();renderMarket();}
    updateHud();updateExecHighlight();
  }
}
function loop(t){
  requestAnimationFrame(loop);
  if(!started){last=t;return;}
  // simTime advances by clamped dt, so a suspended tab can never cause a tick flood
  const dt=Math.min(100,t-last);last=t;
  /* 🌙 while the night shift is being counted (night.js), the world is its */
  if(!(typeof nightBusy!=="undefined"&&nightBusy))worldStep(dt,false);
  fxFlush();   // what an action looks like, when its tool lands (robot.js)
  // animals hop
  for(const a of animals){
    if(now>=a.next){
      a.next=now+800+Math.random()*2200;
      const d=(Math.random()*4)|0, nx=a.x+DX[d], ny=a.y+DY[d];
      if(inB(nx,ny)&&terrain[key(nx,ny)]===T_GRASS&&!objects.has(key(nx,ny)))
        {a.x=nx;a.y=ny;}
    }
  }
  /* the world is not drawn while something opaque covers all of it —
     a sheet at full height, a win card. The simulation above still runs. */
  if(--coverChk<=0){coverChk=6;worldCovered=worldHidden();}
  if(sideways)return;   // the card that asks to turn the phone covers it all (early.js)
  if(!worldCovered)draw(t);
  if(mgState&&typeof mgDraw==="function")mgDraw(); // keep the mini-game board live & animated
}
/* Looked at ten times a second, not on every frame, and never trusted
   while a sheet is moving: a sheet being dragged or springing shows the
   world again from its first pixel, so it is drawn again at once. A press
   where a drag can start — a sheet's header, the edge a Back swipe comes
   from — may be the start of that, so it draws for a moment regardless.
   Not a press anywhere: a tap on a menu tile used to buy half a second of
   world drawn under an opaque page, in the frames of its own transition. */
let worldCovered=false, coverChk=0;
function worldHidden(){
  if(document.getElementById("ccCele")||document.querySelector("#room.full,#deep.full,#chase.full"))return true;
  const hud=$("stats"), top=(hud?hud.getBoundingClientRect().bottom:0)+1, bot=innerHeight-1;
  for(const s of document.querySelectorAll(".sheet.open")){
    if(s.classList.contains("sheet-drag")||s.classList.contains("sheet-anim"))continue;
    const r=s.getBoundingClientRect();
    if(r.top<=top&&r.bottom>=bot&&getComputedStyle(s).opacity==="1")return true;
  }
  return false;
}
addEventListener("pointerdown",e=>{
  const t=e.target, head=t&&t.closest&&t.closest(".m-head,.v5-head,.ed-head");
  if(head||e.clientX<28){worldCovered=false;coverChk=30;}
},true);
function updateExecHighlight(){
  const ed=$("editor").classList;
  if(!ed.contains("open"))return;
  const r=R();
  /* r.peek: the time machine is standing on an earlier step of a board run */
  const row=u=>document.querySelector('#programEl .blk[data-uid="'+u+'"]');
  let on=(r.running||r.peek)&&r.curUid?row(r.curUid):null;
  if(!on&&r.site&&r.running)on=row(siteUid(r,u=>!!row(u)));
  $("programEl").querySelectorAll(".blk.exec").forEach(el=>{if(el!==on)el.classList.remove("exec");});
  if(on&&!on.classList.contains("exec")){
    on.classList.add("exec");
    /* watched through a short list, the block that runs is the one in it. Not the
       one a run ended on, lit again by every tap that draws the program: the list
       went back to it from under the finger */
    if(r.running&&(ed.contains("desk")||ed.contains("watch")))wedReveal(on);
  }
  if(typeof rulesExec==="function")rulesExec(r);   // the rule that is running now (rules.js)
  /* a level's stand on the board's edge (mgVarsUI), and cost its program no row */
  if(ed.contains("desk"))return;
  /* rebuilt only when a value changed: this runs three times a second */
  const vw=$("varWatch"), ks=Object.keys(r.vars||{});
  const sig=ks.map(k2=>k2+"="+boxText(r.vars[k2])).join("\n");
  if(vw.dataset.sig===sig)return;
  vw.dataset.sig=sig;
  if(ks.length){
    vw.style.display="flex";vw.innerHTML="";
    for(const k2 of ks){
      const s=document.createElement("span");
      s.textContent="📦 "+k2+" = "+boxText(r.vars[k2]);
      vw.appendChild(s);
    }
  }else vw.style.display="none";
}
setInterval(updateExecHighlight,350);
requestAnimationFrame(loop);
