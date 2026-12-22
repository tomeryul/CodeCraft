"use strict";
/* ---------------- ⭐ three stars a level ----------------
   Every level of the Puzzle Chapters (chapters.js) is worth up to three
   stars, and all three are about the size of the program that solved it,
   because that is the part of a solution that is the player's own design:
     ★      solved it, within the level's block budget
     ★★     in fewer blocks: at most halfway from the game's own
            solution up to the budget
     ★★★    as short as the game's own solution (`sol`)
   `sol` is still never loaded to play (chapters.js says why); it is only
   counted. Where the budget already IS the size of `sol` — the Bug Hunt,
   most Errands — any solve is all three: the budget asks for the best.

   The size is the one the budget counts (progSize: main plus routines, a
   gifted routine included, because `sol` includes it too), taken from the
   run that won (`mgState.runSize`, set by mgRun and mgStep) and never
   from a program typed afterwards. A win nobody ran — the smoke suite
   calls packStageSolved by hand — earns nothing. If the hint ladder has
   shown enough of `sol` to copy it (`mgState.solShown`, hints.js), that
   visit's win is worth one star: the other two are for finding it.

   The best per level is kept in player.stars["pack_<pack>_<i>"], the same
   id the level's own program is kept under, so it rides the local save
   and the cloud save with the rest of `player`. Each star pays STAR_COINS
   once, the first time it is earned. That, and the empty stars on every
   level's dot, is the reason to go back to a level already solved. */
const STAR_COINS=10;
const STAR_KEY=/^pack_[a-z0-9]+_\d{1,2}$/;
function starSize(sol){
  if(!sol)return 0;
  if(Array.isArray(sol))return countBlocks(sol);
  const bodyOf=v=>Array.isArray(v)?v:((v&&v.body)||[]);
  let n=countBlocks(sol.main||[]);
  for(const id of ROUTINE_IDS)n+=countBlocks(bodyOf(sol.routines&&sol.routines[id]));
  return n;
}
// the most blocks each star allows: [★, ★★, ★★★]
function starTiers(stage){
  const max=stage.maxBlocks|0, t3=Math.min(starSize(stage.sol),max);
  return [max,Math.max(t3,Math.floor((t3+max)/2)),t3];
}
// what a solve of `n` blocks is worth. Over the budget (⏭ Step never
// checks it) is still a solve: one star.
function starsFor(stage,n){
  const t=starTiers(stage);
  return n>t[0]?1:1+(n<=t[1]?1:0)+(n<=t[2]?1:0);
}
function starsGet(id){
  const v=player&&player.stars&&player.stars[id];
  return v>0?Math.min(3,v|0):0;
}
// a save can come from a file somebody else wrote: keep only what this
// file would have written
function starsClean(s){
  const out={};
  if(s&&typeof s==="object"&&!Array.isArray(s))
    for(const k of Object.keys(s)){const v=s[k]|0; if(STAR_KEY.test(k)&&v>=1&&v<=3)out[k]=v;}
  return out;
}
// the built-in chapter level a pack run is on, or null — a community pack
// or one of the player's own has no `sol` to measure against
function starsLevel(c){
  if(!c||c.community||typeof puzzlePack!=="function")return null;
  const p=puzzlePack(c.packId), s=p&&p.stages[c.i];
  return s&&s.sol?{pack:p,stage:s,i:c.i,id:"pack_"+p.id+"_"+c.i}:null;
}
// [earned, possible] for one chapter, or for all of them
function starsOf(p){
  let got=0; p.stages.forEach((s,i)=>{got+=starsGet("pack_"+p.id+"_"+i);});
  return [got,p.stages.length*3];
}
function starsTotal(){
  let got=0,all=0;
  for(const p of PUZZLE_PACKS){const t=starsOf(p);got+=t[0];all+=t[1];}
  return [got,all];
}
/* What the run that just won `stage` is worth, asked once a run (a chapter's
   level below, the Daily Puzzle in daily.js); null when nobody ran it */
function starsRun(stage){
  const st=mgState;
  if(!st||st.runSize==null)return null;
  // blocks added while it ran count too; blocks taken away do not
  const n=Math.max(st.runSize,mgRobot?progSize(mgRobot):0);
  st.runSize=null;                       // one run, one award
  let got=starsFor(stage,n);
  const capped=!!st.solShown&&got>1;
  if(capped)got=1;
  return {got,n,capped,tiers:starTiers(stage)};
}
/* The run on a chapter level just won: what it is worth, kept if it beats
   the best, and paid for the stars that are new. Called by packStageSolved
   before its card is written. */
function starsAward(){
  const st=mgState, L=st&&starsLevel(st.packCtx), run=L&&starsRun(L.stage);
  if(!run)return null;
  const {got,n,capped,tiers}=run;
  const was=starsGet(L.id), best=Math.max(was,got), fresh=best-was;
  if(fresh){
    player.stars=player.stars||{};
    player.stars[L.id]=best;
    coins+=fresh*STAR_COINS;
    if(typeof todayStop==="function")todayStop(L.id);   // 🗺️ a stop for today (today.js)
    if(typeof coinFlash==="function")coinFlash();
    if(typeof updateHud==="function")updateHud();
    saveNow();
  }
  starsLine();
  return {got,was,best,fresh,pay:fresh*STAR_COINS,n,capped,tiers,
    chapter:starsOf(L.pack),last:L.i===L.pack.stages.length-1};
}
// three stars, `k` of them lit. Each piece is its own element: the Hebrew
// layer matches whole text nodes, and the label is read, not the shapes.
function starsRow(k,cls){
  let h='<span class="'+cls+'" role="img" aria-label="'+k+' of 3 stars">';
  for(let i=0;i<3;i++)h+='<i class="star'+(i<k?" on":"")+'"></i>';
  return h+"</span>";
}
// the top of a solved chapter level's card (mgWinCard's description)
function starsCard(a){
  if(!a)return "";
  const line=t=>'<span class="star-why">'+t+"</span>";
  let h=starsRow(a.got,"star-win");
  if(a.capped)h+=line("Solve it without the answer hints for more stars.");
  else if(a.got<3)h+=line("You used "+a.n+" blocks. Can you do it in "+a.tiers[a.got]+"?");
  else h+=line("As short as it gets!");
  if(a.best>a.got)h+=line("Your best is still "+a.best+" stars.");
  if(a.pay)h+='<span class="star-pay">+'+a.pay+" 🪙 for new stars</span>";
  if(a.last)h+=line("Chapter stars: "+a.chapter[0]+"/"+a.chapter[1]);
  return '<span class="star-card">'+h+"</span>";
}
/* Over the board of a chapter level: the best so far, and what the next
   star asks for — so the goal is known before the first run, not only on
   the card after it. One line that never changes height (mgFitBoard
   measures it once, and the board must not resize under a win). */
function starsLine(){
  const el=$("mgStars"); if(!el)return;
  const st=typeof mgState!=="undefined"?mgState:null;
  /* a chapter's level, or the Daily Puzzle, whose best is kept by its date */
  const day=st&&!st.creator&&st.proj.day&&typeof dayGet==="function"?st.proj:null;
  const L=day?{stage:day}:st&&!st.creator&&starsLevel(st.packCtx);
  el.classList.toggle("on",!!L);
  if(!L){ if(el.firstChild)el.textContent=""; el.dataset.sig=""; return; }
  const b=day?(dayGet(day.day)||{s:0}).s:starsGet(L.id), t=starTiers(L.stage);
  const say=b>=3?"All 3 stars!"
    : b===0?(t[2]>=t[0]?"Solve it for all 3 stars":"3 stars: "+t[2]+" blocks or fewer")
    : "Next star: "+t[b]+" blocks or fewer";
  const sig=b+"|"+say;
  if(el.dataset.sig===sig)return;
  el.dataset.sig=sig;
  el.innerHTML=starsRow(b,"star-row")+'<span class="star-next"></span>';
  el.lastChild.textContent=say;
}
