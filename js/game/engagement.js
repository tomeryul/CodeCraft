"use strict";
/* ---------------- XP, the Today sheet, the daily gift ---------------- */
function hasLoop(list){return list.some(b=>b.t==="repeat"||b.t==="forever"||b.t==="countLoop"||b.t==="eachLoop"||(b.body&&hasLoop(b.body))||(b.els&&hasLoop(b.els)));}
function xpNeed(l){return Math.round(50*Math.pow(l,1.4));}
function addXP(n){
  player.xp+=n;
  while(player.xp>=xpNeed(player.level)){
    player.xp-=xpNeed(player.level);
    player.level++;
    const bonus=player.level*10;coins+=bonus;
    const hat=HATS.find(h=>h.lvl===player.level);
    /* paid now; the fanfare waits for the world (a level-up earned inside
       a level lands after that level's own card, not on top of it) */
    const msg="⭐ LEVEL "+player.level+"! +"+bonus+" 🪙"+(hat?" — new hat "+hat.em+" unlocked! (🛒 → Style)":"");
    whenCalm("level:"+player.level,()=>{confetti();sfx("level");bigToast(msg);
      if(typeof robotsCheer==="function")robotsCheer();},Infinity,false,3000);
  }
  updateHud();
}
/* The Today sheet (#quests, the id it was born with): last night's report and
   the night shift (power.js), then today's stops and the week (today.js).
   The skills and the totals stood under them until v300: five grey rows and
   four numbers that say nothing about today. They are on the Me tab (hub.js),
   where the rest of what a player has become is. */
function renderQuests(){
  const el=$("questList");
  el.innerHTML="";
  powerCard(el);
  todayRender(el);
}
function dailyGift(){
  const today=new Date().toDateString();
  if(player.lastGift===today)return;
  player.lastGift=today;player.days++;
  const c=20+player.days*5;
  coins+=c;addXP(10);coinFlash();updateHud();saveSoon();
  /* paid now, announced at a calm moment in the world — never over the
     first lesson or the menu (game-app-design §3, §7) */
  const msg="🎁 Day "+player.days+" of your adventure! Daily gift: +"+c+" 🪙";
  whenCalm("daily-gift",()=>{confetti();bigToast(msg);},Infinity,true);
}
