"use strict";
/* ---------------- drag & drop blocks ---------------- */
let dragCtx=null, dragSuppress=false;
// iOS decides whether a touch can scroll at touchstart and ignores touch-action
// changes made mid-gesture — so a class added when the drag begins can't stop the
// list from scrolling and cancelling the drag. Cancel scrolling imperatively:
// while a drag is active, preventDefault every touchmove. Must be non-passive.
document.addEventListener("touchmove",e=>{ if(dragCtx)e.preventDefault(); },{passive:false});
function attachDrag(row,b){
  row.addEventListener("pointerdown",e=>{
    if(e.target.closest(".pbtn"))return;
    if(e.pointerType==="mouse"&&e.button!==0)return;
    const pid=e.pointerId, sx=e.clientX, sy=e.clientY;
    let hold=setTimeout(()=>{hold=null;beginDrag(b,row,sx,sy,pid);},240);
    const mv=ev=>{
      if(ev.pointerId!==pid)return;
      if(hold){ if(Math.hypot(ev.clientX-sx,ev.clientY-sy)>10){clearTimeout(hold);hold=null;done();} return; }
      if(dragCtx){ev.preventDefault();dragMove(ev.clientX,ev.clientY);}
    };
    const up=ev=>{ if(ev.pointerId!==pid)return; if(hold){clearTimeout(hold);hold=null;} if(dragCtx){dragEnd(ev.clientX,ev.clientY);dragSuppress=true;} done(); };
    // pointercancel (iOS interrupting the gesture) must NOT commit a move — that
    // was dropping blocks at the bottom of the program. Abort cleanly instead.
    const cancel=ev=>{ if(ev.pointerId!==pid)return; if(hold){clearTimeout(hold);hold=null;} if(dragCtx)dragAbort(); done(); };
    function done(){document.removeEventListener("pointermove",mv);document.removeEventListener("pointerup",up);document.removeEventListener("pointercancel",cancel);}
    document.addEventListener("pointermove",mv,{passive:false});
    document.addEventListener("pointerup",up);
    document.addEventListener("pointercancel",cancel);
  });
}
/* Where the drag happens: 🧩 Blocks' program, or a rule open in 📜 Rules
   (rules.js), whose blocks are the same rows in another list. The rule's
   own blocks are all it can drop among — the rest of the program is one
   line a rule there. */
function dragHost(row){
  const card=row&&row.closest&&row.closest("#rulesEl .rl-body");
  return card?{wrap:$("rulesEl"),list:card,rule:true}:{wrap:$("programWrap"),list:$("programEl"),rule:false};
}
function isDescUid(uid){return !!byUid(dragCtx.b.body||[],uid)||!!byUid(dragCtx.b.els||[],uid);}
function beginDrag(b,row,x,y,pid){
  /* Where the finger landed ON the block, kept so the block stays under
     that same point for the whole drag. It used to be centred under the
     finger on the first move — grab a block by its right edge and it
     jumped left before it moved anywhere, which is the one thing that
     breaks the feeling of holding the thing you touched.

     Not clamped: the clone is the same width as the row it came from, so
     holding the grab point puts it exactly where the original was. A
     clamp here would re-introduce the jump it exists to remove. */
  const r=row.getBoundingClientRect();
  const gx=Math.max(0,Math.min(r.width, x-r.left));
  const gy=Math.max(0,Math.min(r.height,y-r.top));
  dragCtx={b,uid:b.uid,w:row.offsetWidth,h:row.offsetHeight,row,pid,gx,gy,host:dragHost(row)};
  // NOTE: do NOT setPointerCapture here — on iOS capturing a pointer inside a
  // scroll container fires an immediate pointercancel, which kills the drag on
  // the first move. Document-level listeners already receive every move.
  row.classList.add("drag-src");
  const clone=row.cloneNode(true);
  clone.className="blk c-"+DEFS[b.t].cat+" drag-clone";
  clone.style.width=row.offsetWidth+"px";
  /* the world's program reads right to left in Hebrew (world-editor.css);
     the clone leaves that list for <body>, so it takes its direction along */
  clone.style.direction=getComputedStyle(row).direction;
  document.body.appendChild(clone);
  dragCtx.clone=clone;
  dragCtx.host.wrap.classList.add("dragging");
  if(typeof ccFeel==="function")ccFeel("snap");   // it came loose in your fingers
  sfx("pick");
  dragMove(x,y);
}
function dragMove(x,y){
  const c=dragCtx.clone;
  /* 1:1 with the finger, from the point it grabbed */
  c.style.left=(x-dragCtx.gx)+"px";
  c.style.top=(y-dragCtx.gy)+"px";
  // auto-scroll the program list when dragging near its top/bottom edge so long
  // programs stay fully reachable (otherwise you can't reach far-away targets)
  const wrap=dragCtx.host.wrap, wr=wrap.getBoundingClientRect(), EDGE=44;
  if(y<wr.top+EDGE)wrap.scrollTop-=9;
  else if(y>wr.bottom-EDGE)wrap.scrollTop+=9;
  dragCtx.target=computeDrop(x,y);
  paintDrop(dragCtx.target);
}
function computeDrop(x,y){
  const H=dragCtx.host;
  const rows=[...H.list.querySelectorAll(".blk[data-uid]")]
    .filter(el=>+el.dataset.uid!==dragCtx.uid && !isDescUid(+el.dataset.uid));
  let hit=null;
  for(const el of rows){const r=el.getBoundingClientRect();if(y>=r.top&&y<=r.bottom){hit={el,r};break;}}
  if(!hit){
    if(rows.length){const fr=rows[0].getBoundingClientRect();if(y<fr.top)return {mode:"before",uid:+rows[0].dataset.uid,el:rows[0]};}
    if(!H.rule)return {mode:"root-end"};
    /* past a rule's last block: after the last of its own (not one inside a loop of it) */
    const top=rows.filter(el=>el.parentNode===H.list.firstElementChild);
    const last=top[top.length-1];
    return last?{mode:"after",uid:+last.dataset.uid,el:last}:null;
  }
  const blk=byUid(curList(),+hit.el.dataset.uid), isC=!!blk.body, rel=(y-hit.r.top)/hit.r.height;
  if(isC){ if(rel<0.28)return {mode:"before",uid:blk.uid,el:hit.el}; if(rel>0.72)return {mode:"after",uid:blk.uid,el:hit.el}; return {mode:"into",uid:blk.uid,el:hit.el}; }
  return {mode:rel<0.5?"before":"after",uid:blk.uid,el:hit.el};
}
function paintDrop(t){
  const H=dragCtx.host;
  H.list.querySelectorAll(".blk.dz-into").forEach(el=>el.classList.remove("dz-into"));
  let line=$("dropline");
  if(!line){line=document.createElement("div");line.id="dropline";}
  if(line.parentNode!==H.wrap)H.wrap.appendChild(line);
  const wr=H.wrap.getBoundingClientRect(), sc=H.wrap.scrollTop;
  if(!t){line.style.display="none";return;}
  if(t.mode==="root-end"){
    const pe=$("programEl").getBoundingClientRect();
    line.style.display="block";line.style.left="6px";line.style.width="calc(100% - 12px)";
    line.style.top=(sc+(pe.bottom-wr.top))+"px";return;
  }
  if(t.mode==="into"){t.el.classList.add("dz-into");line.style.display="none";return;}
  const r=t.el.getBoundingClientRect();
  line.style.display="block";
  line.style.top=(sc+((t.mode==="before"?r.top:r.bottom)-wr.top))+"px";
  line.style.left=(r.left-wr.left)+"px";line.style.width=r.width+"px";
}
function dragEnd(x,y){
  const t=dragCtx.target||computeDrop(x,y), ctx=dragCtx;
  if(ctx.clone)ctx.clone.remove();
  const line=$("dropline");if(line)line.style.display="none";
  ctx.host.list.querySelectorAll(".blk.dz-into").forEach(el=>el.classList.remove("dz-into"));
  ctx.host.wrap.classList.remove("dragging");
  dragCtx=null;
  if(t){moveBlock(ctx.uid,t.mode,t.uid);CC_SOUND.blockSound(byUid(curList(),ctx.uid));
    if(typeof ccFeel==="function")ccFeel("snap");}  // and it landed
  else renderProgram();
}
// aborted drag (OS cancel): tear down without moving anything
function dragAbort(){
  const ctx=dragCtx; dragCtx=null;
  if(ctx&&ctx.clone)ctx.clone.remove();
  if(ctx&&ctx.row)ctx.row.classList.remove("drag-src");
  const line=$("dropline");if(line)line.style.display="none";
  const H=ctx&&ctx.host?ctx.host:dragHost(null);
  H.list.querySelectorAll(".blk.dz-into").forEach(el=>el.classList.remove("dz-into"));
  H.wrap.classList.remove("dragging");
  renderProgram();
}

function updateSelUI(){
  const bar=$("selActions");
  if(selBlock||elseSel){
    bar.classList.add("show");
    const auto=!!selBlock&&!elseSel&&selAuto===selBlock.uid;
    bar.classList.toggle("auto",auto);
    /* a loop that took the blocks by itself says where it is going by its
       gold frame; the one line under it is the way out */
    $("insNote").textContent = auto ? "Tap "+DEFS[selBlock.t].lbl+" again when it has all its blocks." :
      elseSel ? "new blocks → inside Else" :
      (selBlock.body ? "new blocks → inside "+DEFS[selBlock.t].lbl : "new blocks → after selection");
  }else{bar.classList.remove("show");bar.classList.remove("auto");}
  if(!selBlock||selAuto!==selBlock.uid)selAuto=null;
  updatePasteBtn();
  if(typeof lvSelPlace==="function")lvSelPlace();   // in a level the bar floats over its block (academy.js)
}

/* ---- copy / paste blocks ---- */
let blkClip=null;
function updatePasteBtn(){const b=$("pasteBlk");if(b)b.disabled=!blkClip;}
$("copyBlk").addEventListener("click",()=>{
  if(!selBlock)return;
  blkClip=JSON.parse(JSON.stringify(selBlock));   // deep copy incl. any nested blocks
  updatePasteBtn();
  sfx("copy");
  toast("📋 Copied "+(DEFS[selBlock.t]?DEFS[selBlock.t].lbl:"block"));
});
$("pasteBlk").addEventListener("click",()=>{
  if(!blkClip)return;
  const r=R();
  pushUndo();
  const copy=JSON.parse(JSON.stringify(blkClip));
  reUid([copy]);
  // paste where a new block would go: inside the selected container, else after it
  if(elseSel){elseSel.els.push(copy);}
  else if(selBlock&&selBlock.body){selBlock.body.push(copy);}
  else if(selBlock){const f=findList(curList(),selBlock);if(f)f.list.splice(f.i+1,0,copy);else curList().push(copy);}
  else curList().push(copy);
  selBlock=copy;elseSel=null;
  programChanged();
  sfx("snap");
});
updatePasteBtn();
$("delBlk").addEventListener("click",()=>{
  if(!selBlock)return;
  pushUndo();
  const f=findList(curList(),selBlock);
  if(f)f.list.splice(f.i,1);
  selBlock=null;programChanged();
});
$("dupBlk").addEventListener("click",()=>{
  if(!selBlock)return;
  const f=findList(curList(),selBlock);
  if(!f)return;
  pushUndo();
  const copy=JSON.parse(JSON.stringify(selBlock));
  reUid([copy]);
  f.list.splice(f.i+1,0,copy);
  programChanged();
});
function moveSel(dir){
  if(!selBlock)return;
  const f=findList(curList(),selBlock);
  if(!f)return;
  const j=f.i+dir;
  if(j<0||j>=f.list.length)return;
  pushUndo();
  f.list.splice(f.i,1);f.list.splice(j,0,selBlock);
  programChanged();
}
$("mvUp").addEventListener("click",()=>moveSel(-1));
$("mvDn").addEventListener("click",()=>moveSel(1));

function renderPalette(){
  const pal=$("palette");pal.innerHTML="";
  /* In the world the palette is not under the program: it is the ＋'s
     picker (world-editor.js), so the program has the sheet. On a board it
     is where it always was, at the bottom of the Blocks tab. */
  const home=(!mgState&&$("wedPickBody"))||$("blocksTab");
  if(home&&pal.parentNode!==home)home.appendChild(pal);
  if(mgState){
    // challenge mode: render exactly the project's allowed blocks (incl. challenge-
    // only ones like Lift/Drop that aren't in the normal CATS), grouped by category
    const allow=mgState.proj.allowed||CHALLENGE_BLOCKS;
    const catName={};for(const c of CATS)catName[c.id]=c.name;
    const groups={},order=[];
    for(const t of allow){ if(!DEFS[t])continue; const c=DEFS[t].cat; if(!groups[c]){groups[c]=[];order.push(c);} groups[c].push(t); }
    for(const c of order){
      const div=document.createElement("div");div.className="pcat";
      let html='<h4>'+(catName[c]||c)+'</h4><div class="row">';
      for(const t of groups[c]){const d=DEFS[t];html+='<button class="pblk c-'+d.cat+'" data-t="'+t+'">'+d.ic+' '+d.lbl+'</button>';}
      div.innerHTML=html+'</div>';pal.appendChild(div);
    }
    pal.querySelectorAll(".pblk").forEach(btn=>btn.addEventListener("click",()=>addBlock(btn.dataset.t)));
    return;
  }
  /* The world's palette shows what the first tasks need and keeps the rest
     one tap away. A new player met nine Basics and six locked categories,
     each a row of greyed blocks with a sentence under it — a wall to read
     before the first program. Now: the four blocks the journey starts with
     (🚶 Walk To, ✋ Collect, 🪓 Chop, ⤵️ Drop) and ➕ More blocks, which opens
     the others and stays open (player.palMore) — open from the start for a
     program that already uses one of them; and of the locked categories only
     the NEXT, as its name and the one thing that unlocks it. */
  const prog=R()?[R().program].concat(ROUTINE_IDS.map(id=>routineOf(R(),id).body)):[];
  const more=!!player.palMore||prog.some(l=>palUses(l,t=>DEFS[t]&&DEFS[t].cat==="basic"&&PAL_FIRST.indexOf(t)<0));
  let lockShown=false;
  for(const cat of CATS){
    const locked=cat.lock&&!unlocks[cat.lock];
    if(locked&&lockShown)continue;      // one locked line: the next one
    if(locked)lockShown=true;
    const div=document.createElement("div");
    div.className="pcat"+(locked?" locked":"");
    let html='<h4>'+cat.name+(locked?" 🔒":"")+'</h4>';
    if(locked){ div.innerHTML=html+'<div class="lockmsg">'+cat.need+'</div>'; pal.appendChild(div); continue; }
    const types=(cat.id==="basic"&&!more)?cat.types.filter(t=>PAL_FIRST.indexOf(t)>=0):cat.types;
    html+='<div class="row">';
    for(const t of types){
      const d=DEFS[t];
      html+='<button class="pblk c-'+d.cat+'" data-t="'+t+'">'+d.ic+' '+d.lbl+'</button>';
    }
    if(cat.id==="basic"&&!more)html+='<button class="pblk pmore" type="button" id="palMore">➕ More blocks</button>';
    html+='</div>';
    div.innerHTML=html;
    pal.appendChild(div);
  }
  pal.querySelectorAll(".pblk[data-t]").forEach(btn=>btn.addEventListener("click",()=>addBlock(btn.dataset.t)));
  const mb=$("palMore");
  if(mb)mb.addEventListener("click",()=>{player.palMore=true;if(typeof saveSoon==="function")saveSoon();renderPalette();});
}
/* the Basics a new player starts with: the blocks of the journey's first tasks */
const PAL_FIRST=["goNear","collect","chop","drop"];
/* does a list of blocks use any block t for which want(t) is true, at any depth */
function palUses(list,want){
  for(const b of list||[]){
    if(want(b.t))return true;
    if(palUses(b.body,want)||palUses(b.els,want))return true;
  }
  return false;
}
function updateChips(){
  const wrap=$("robotChips");wrap.innerHTML="";
  if(mgState){
    const c=document.createElement("button");
    c.className="rchip sel";
    const nb=progSize(mgRobot), over=nb>mgState.proj.maxBlocks;
    c.innerHTML="🏗️ "+esc(mgState.proj.name)+' <span class="rbudget" style="color:'+(over?"#ff5d73":"#ffd66b")+'">🧩'+nb+"/"+mgState.proj.maxBlocks+"</span>"+(mgState.running?' <span class="live">●RUN</span>':'');
    wrap.appendChild(c);
    return;
  }
  /* the world's row is the fleet's faces (world-editor.js) */
  if(typeof wedChips==="function"){ wedChips(wrap); return; }
  robots.forEach((r,i)=>{
    const c=document.createElement("button");
    c.className="rchip"+(i===selRobot?" sel":"");
    /* r.name and r.color come out of the save file, and an imported save is
       someone else's data: unescaped, a crafted name landed an <img onerror>
       here and a crafted colour broke out of the style attribute. */
    c.innerHTML='<span class="dot" style="background:'+safeColor(r.color)+'"></span>'+
      esc(r.name)+(r.running?' <span class="live">●RUN</span>':'');
    c.addEventListener("click",()=>{selRobot=i;selBlock=null;elseSel=null;renderProgram();renderPy();updateChips();updateHud();updateFab();updateUndoBtns();follow=true;
      if(typeof robotHello==="function")robotHello(robots[i]);});
    wrap.appendChild(c);
  });
  const add=document.createElement("button");
  add.className="rchip";add.textContent="＋ robot";
  add.addEventListener("click",openShop);
  wrap.appendChild(add);
}
