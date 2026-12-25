"use strict";
/* ---------------- robots ---------------- */
/* The family: Robo and the five from the "משפחת הרובוטים החדשה" canvas.
   What each costs and what it is good and bad at is the canvas's own line
   "in the game", and the rig draws each (robot-rig.js, KIND):
     pace   how fast its clock runs — Rocky's tracks and Sabli's load are
            slow, Zoom is the fastest (loop.js, robotStepMs)
     bag    what it carries to start with (the shop still makes it bigger)
     chop / mine  a swing of the axe / the pick takes this much of a work
            action's time: the same program, the same three swings, sooner
     water  it floats, so water is ground to it (canWalk)
     fly    it is always in the air: nothing but the edge of the map stops it
   A program means the same thing on every one of them; only the time it
   takes and where it can go are theirs. */
const ROBOT_KINDS={
  robo:  {name:"Robo",  price:100, pace:1,    bag:8},
  timber:{name:"Timber",price:150, pace:1,    bag:8,  chop:.5},
  rocky: {name:"Rocky", price:200, pace:.8,   bag:8,  mine:.5},
  tipi:  {name:"Tipi",  price:250, pace:1,    bag:8,  water:true},
  sabli: {name:"Sabli", price:250, pace:.8,   bag:16},
  zoom:  {name:"Zoom",  price:400, pace:1.35, bag:4,  fly:true}
};
const kindOf=r=>ROBOT_KINDS[r&&r.kind]||ROBOT_KINDS.robo;
/* how many ticks this robot's action takes: a work action's own, made
   shorter by the kind that is good at it */
function workTicks(r,type){
  const K=kindOf(r), n=WORK_ACTS[type]||1;
  return type==="chop"&&K.chop?n*K.chop:type==="mine"&&K.mine?n*K.mine:n;
}
function makeRobot(x,y,name,kind){
  kind=ROBOT_KINDS[kind]?kind:"robo";
  return {id:uid(),x,y,rx:x,ry:y,dir:1,kind,name:name||(ROBOT_KINDS[kind].name+"-"+(robots.length+1)),
    color:ROBOT_COLORS[robots.length%ROBOT_COLORS.length],
    inv:{wood:0,stone:0,iron:0,crystal:0,water:0},cap:ROBOT_KINDS[kind].bag,speed:1,energy:100,
    vars:{},hat:null,outfit:null,shoes:null,say:null,pop:0,tired:false,
    program:[],routines:{A:[],B:[]}, // 🔧 named routines the program can Call
    frames:null,running:false,wait:0,path:null,blocked:false,curUid:null,nextAct:0};
}
const bagCount=r=>r.inv.wood+r.inv.stone+r.inv.iron+r.inv.crystal+(r.inv.water||0);
/* Something the robot lives through — a wall it walked into, a bag that
   will not close, a sale — becomes r.anim, which render.js plays as one of
   the rig's clips (RIG_OF there). It replaces the action's own tell, since
   it is what that action came to. A `keep` moment (a cheer, a wave at the
   player) is not cut short by the next action; the work carries on under it. */
function robotMoment(r,type,o){
  if(r.sim)return;                          // tried out in the head only (planDry, plans.js)
  const t=typeof performance!=="undefined"?performance.now():Date.now();
  if(r.anim&&r.anim.keep&&t<r.anim.until)return;
  r.anim=Object.assign({type,t0:t},o||{});
  if(MOMENT_VOICE[type])sfxIf(r,MOMENT_VOICE[type]);
}
/* and what it says about it, in its own voice (sound.js) */
const MOMENT_VOICE={stuff:"full",slump:"tired",done:"ta",oops:"aww",startle:"bip"};
// a moment that is not cut short by the next action: `ms` long
function robotKeep(r,type,ms){
  const t=typeof performance!=="undefined"?performance.now():Date.now();
  robotMoment(r,type,{keep:true,until:t+ms});
}
/* tapped by the player: a robot with nothing to do turns, waves and says
   hello, each kind at its own pitch. One at work just answers and carries
   on — the ring says it is chosen */
function robotHello(r){
  if(!r)return;
  sfx(r.running?"bip":"hello",{kind:r.kind});
  if(!r.running)robotKeep(r,"hello",1600);
}
/* a level up: the ones standing about jump for joy, the ones at work throw
   their arms up and keep walking */
function robotsCheer(){
  for(const r of robots)robotKeep(r,r.running?"cheer":"celebrate",r.running?1600:2000);
}
const MAX_ENERGY=100;
// materials: robot bag first, then the shared 🏦 Bank (stash). Returns amount taken from the bank.
function haveMat(r,res,n){return (r.inv[res]||0)+(stash[res]||0)>=n;}
function drawMat(r,res,n){
  const fi=Math.min(r.inv[res]||0,n);r.inv[res]=(r.inv[res]||0)-fi;
  const fb=n-fi;if(fb>0)stash[res]=(stash[res]||0)-fb;return fb;
}
function bankTotal(){return Object.keys(RES).reduce((s,k2)=>s+(stash[k2]||0),0);}
function useEnergy(r,cost){
  // 🌙 Nightfall makes every action hungrier, so a program that never checks
  // 😴 tired grinds to a halt until dawn
  const night=(typeof energyMul==="function")?energyMul():1;
  const c=Math.max(1,Math.round(cost*night*(1-skills.agility.lvl*0.03))); // agility eases fatigue
  if((r.energy||0)<c){r.blocked=true;r.tired=true;mentorFlag("tired");robotMoment(r,"slump");return false;}
  r.energy-=c;r.tired=false;return true;
}
/* ---------------- the moment the tool lands ----------------
   What an action DOES is settled on its tick: the bag, the node's hits,
   the coins. The rules never wait for a picture. What it LOOKS like waits
   for the tool: the chips, the "+1", the sound and the node going happen
   at the clip's contact (its hit, grab, splash or place in robot-rig.js),
   not as the swing begins. They used to come first, and the axe landed
   on a tree that was already gone. */
const CONTACT={hit:1,grab:1,splash:1,place:1,coins:1};
const fxDue=[];
// ms from now until r's clip makes contact, 0 if it has none (or no clip)
function contactIn(r){
  const A=r.anim;
  if(!A||A.keep||typeof RIG_OF==="undefined"||!window.CC_RIG)return 0;
  const c=CC_RIG.anim[RIG_OF[A.type]], ev=c&&c.ev&&c.ev.find(e=>CONTACT[e[1]]);
  if(!ev||typeof animMs!=="function")return 0;
  const ms=animMs(A.type,robotStepMs(r),r,A)*ev[0]-(performance.now()-A.t0);
  return ms>8?ms:0;
}
/* run fn when r's tool lands: at once inside a night (nothing is drawn,
   and every sound and pop is muted there) or when no clip is playing */
function atContact(r,fn){
  const ms=(typeof nightBusy!=="undefined"&&nightBusy)?0:contactIn(r);
  if(!ms){fn();return 0;}
  fxDue.push({at:performance.now()+ms,fn});
  return ms;
}
/* loop.js, every frame. One that is a second late (a hidden tab) is
   dropped: a pop from a minute ago is not news */
function fxFlush(){
  if(!fxDue.length&&!nodeGhosts.size&&!nodeHidden.size)return;
  const t=performance.now();
  for(let i=0;i<fxDue.length;){
    const f=fxDue[i];
    if(t<f.at){i++;continue;}
    fxDue.splice(i,1);
    if(t-f.at<1000)try{f.fn();}catch(_){}
  }
  for(const [k,g] of nodeGhosts)if(t>g.until+GHOST_FADE)nodeGhosts.delete(k);
  for(const [k,v] of nodeHidden)if(t>=v)nodeHidden.delete(k);
}
/* A node, gift or item taken by this action is off the map at once, but
   it is still DRAWN until the tool reaches it, and then fades (render.js).
   Something put down is the other way round: on the map at once, drawn
   from the moment the hands let go. */
const nodeGhosts=new Map(), nodeHidden=new Map(), GHOST_FADE=180;
function nodeGhost(k,o,ms){ if(ms>0)nodeGhosts.set(k,{o,until:performance.now()+ms}); }
function nodeShowAt(k,ms){ if(ms>0)nodeHidden.set(k,performance.now()+ms); }
// hit a resource node ahead; harvest only when its HP reaches 0. One block keeps swinging until it does (tickRobot)
function hitNode(r,a,k,o){
  if(bagCount(r)>=r.cap){r.blocked=true;mentorFlag("bagFull");robotMoment(r,"stuff");return;}
  if(!useEnergy(r,5))return;
  if(o.hp===undefined)o.hp=NODE_HP[o.type]||1;
  o.hp--;
  r.again=o.hp>0;                       // still standing: the same block swings again (tickRobot)
  const tree=o.type==="tree";
  const hit=()=>{r.pop=1;burst(a.x,a.y,tree?"leaf":o.type==="crystal"?"sparkle":"stone");sfxIf(r,tree?"chop":o.type==="crystal"?"gem":"mine");};
  if(o.hp>0){atContact(r,hit);return;}      // the chips and the knock say it: no picture of the tool
  const got=NODE_YIELD[o.type];
  r.fell={k,n:(NODE_HP[o.type]||1)-1};
  objects.delete(k);
  // a seam's node is gone when it is mined — only the world's own nodes regrow
  if(!o.lode)respawnQ.push({at:now+NODE_RESPAWN[o.type]*(tree&&typeof villageTreeMul==="function"?villageTreeMul():1),x:a.x,y:a.y,type:o.type});
  r.inv[got]++;totals.collected++;
  addXP(o.type==="crystal"?4:2);qProg("collect",got);
  const sk=tree?"wood":"mine";
  skillXP(sk,o.type==="crystal"?6:o.type==="iron"?4:3);
  const lucky=bagCount(r)<r.cap&&Math.random()<skills[sk].lvl*.06;
  if(lucky){r.inv[got]++;totals.collected++;}
  nodeGhost(k,o,atContact(r,()=>{
    hit();addPop(a.x,a.y,(lucky?"✨ +2 ":"+1 ")+RES[got].em);
    /* the last swing: down it comes, and into the bag */
    if(o.type!=="crystal")sfxIf(r,tree?"fell":"crumble",{at:.05});
    sfxIf(r,"get",{n:bagCount(r)-1,at:tree?.62:.4});
  }));
  checkUnlocks();
}
function scoopWater(r,a,k){
  if(bagCount(r)>=r.cap){r.blocked=true;mentorFlag("bagFull");robotMoment(r,"stuff");return;}
  if(!inB(a.x,a.y)||terrain[k]!==T_WATER||(objects.get(k)&&objects.get(k).type==="bridge")){r.blocked=true;return;}
  if(!useEnergy(r,4))return;
  r.inv.water=(r.inv.water||0)+1;totals.collected++;
  atContact(r,()=>{r.pop=1;addPop(a.x,a.y,"+1 💧");burst(a.x,a.y,"sparkle");sfxIf(r,"splash");sfxIf(r,"get",{n:bagCount(r)-1,at:.3});});
  addXP(1);qProg("collect","water");skillXP("agility",1);checkUnlocks();
}
let mgRobot=null, mgState=null; // active build-project challenge; editor targets mgRobot while set
/* one of the crew while it builds by a program of its own (plans.js): the same
   robot to look at, at the site, with the site's program. `of` is its place in
   `robots`, where its everyday self waits. */
let siteBot=null;
const R=()=>mgRobot||(siteBot&&siteBot.of===selRobot?siteBot:robots[selRobot]);
