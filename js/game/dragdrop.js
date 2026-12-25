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
function beginDrag(b,row,x,y,pid){
  /* Where the finger landed ON the block, kept so the block stays under
     that same point for the whole drag. It used to be centred under the
     finger on the first move — grab a block by its right edge and it
     jumped left before it moved anywhere, which is the one thing that
     breaks the feeling of holding the thing you touched. */
  const r=row.getBoundingClientRect();
  const rtl=getComputedStyle(row).direction==="rtl";
  const gs=Math.max(0,Math.min(r.width, rtl?r.right-x:x-r.left));     // from the edge its words start at
  const gy=Math.max(0,Math.min(r.height,y-r.top));
  dragCtx={b,uid:b.uid,row,pid,gx:gs,gy,rtl,sx:x,sy:y,far:false,
    edge:rtl?-r.right:r.left,x,y,host:dragHost(row)};
  // NOTE: do NOT setPointerCapture here — on iOS capturing a pointer inside a
  // scroll container fires an immediate pointercancel, which kills the drag on
  // the first move. Document-level listeners already receive every move.
  row.classList.add("drag-src");
  const clone=row.cloneNode(true);
  clone.className="blk c-"+DEFS[b.t].cat+" drag-clone";
  /* as wide as its words, not as its row: a row wide it lay over the very line
     that says where it will land. The edge its words start at stays where it
     was, unless the finger had it by the empty end */
  clone.style.width="max-content";
  clone.style.maxWidth=row.offsetWidth+"px";
  /* the world's program reads right to left in Hebrew (world-editor.css);
     the clone leaves that list for <body>, so it takes its direction along */
  clone.style.direction=rtl?"rtl":"ltr";
  document.body.appendChild(clone);
  const cw=clone.offsetWidth, keep=Math.min(gs,cw-14);
  dragCtx.gx=rtl?cw-keep:keep;
  dragCtx.clone=clone;
  dragCtx.host.wrap.classList.add("dragging");
  if(typeof ccFeel==="function")ccFeel("snap");   // it came loose in your fingers
  sfx("pick");
  dragMove(x,y);
  dragCtx.raf=requestAnimationFrame(dragScroll);
}
function dragMove(x,y){
  const c=dragCtx.clone;
  dragCtx.x=x; dragCtx.y=y;
  if(Math.abs(y-dragCtx.sy)>12)dragCtx.far=true;
  /* 1:1 with the finger, from the point it grabbed */
  c.style.left=(x-dragCtx.gx)+"px";
  c.style.top=(y-dragCtx.gy)+"px";
  dragCtx.target=computeDrop(x,y);
  paintDrop(dragCtx.target);
}
/* Near the top or the bottom edge the list goes on by itself, a frame at a
   time, faster the nearer the edge: a long program stays reachable. It used to
   go one step a finger's move, so a finger held still at the edge waited for
   nothing, and on a half sheet the program is three rows tall. Not before the
   block has been carried somewhere: a row picked up at the edge stays put. */
function dragScroll(){
  if(!dragCtx)return;
  dragCtx.raf=requestAnimationFrame(dragScroll);
  if(!dragCtx.far)return;
  const wrap=dragCtx.host.wrap, wr=wrap.getBoundingClientRect(), EDGE=40, y=dragCtx.y, was=wrap.scrollTop;
  const up=wr.top+EDGE-y, dn=y-(wr.bottom-EDGE);
  if(up>0)wrap.scrollTop-=1+6*Math.min(1,up/EDGE);
  else if(dn>0)wrap.scrollTop+=1+6*Math.min(1,dn/EDGE);
  if(wrap.scrollTop!==was){ dragCtx.target=computeDrop(dragCtx.x,y); paintDrop(dragCtx.target); }
}
/* Every place a carried block could stand, read off the rows on screen: the
   `rows` themselves (a finger on one is asking about that one) and the `lines`
   between them, each with where it stands (y) and how far in (x, from the edge
   the words start at). What the block itself holds is not a place for it. */
function dropPlaces(){
  const H=dragCtx.host, rows=[], lines=[];
  const edge=r=>dragCtx.rtl?-r.right:r.left;
  const walk=(box,top,own,which,head,foot)=>{
    let at=top, last=null, inn=null, lr=null;
    const put=l=>{ if(last)last.after=l; else if(head)head.first=l; lines.push(l); return l; };
    for(const el of box.children){
      const r=el.getBoundingClientRect(), u=+(el.dataset.uid||el.dataset.els||0);
      if(el.dataset.uid){
        const row={el,r,uid:u};
        row.before=put({mode:"before",uid:u,el,y:(at+r.top)/2,x:edge(r)});
        rows.push(row); last=inn=row; lr=r; at=r.bottom;
      }else if(el.dataset.els){
        inn={el,r,uid:u,els:true}; rows.push(inn); at=r.bottom;
      }else if(el.classList.contains("nest")){
        if(inn&&inn.uid!==dragCtx.uid)walk(el,at,inn.uid,inn.els?"els":"body",inn,r.bottom);
        at=Math.max(at,r.bottom);
      }
    }
    if(!last&&own!=null){
      const l=put({mode:"into",uid:own,which,el:head.el,y:(top+foot)/2,x:edge(head.r)});
      rows.push({r:box.getBoundingClientRect(),only:l});       // the empty inside of a loop
    }else if(foot!=null&&last)put({mode:"after",uid:last.uid,el:last.el,y:(at+Math.max(at,foot))/2,x:edge(lr)});
    else if(!H.rule)put({mode:"root-end",el:last&&last.el,y:at+5,x:lr?edge(lr):0});
    else if(last)put({mode:"after",uid:last.uid,el:last.el,y:at+5,x:edge(lr)});
  };
  const root=H.rule?H.list.firstElementChild:H.list;
  if(root)walk(root,root.getBoundingClientRect().top,null,null,null,null);
  return {rows,lines};
}
/* Where a block let go at (x,y) would land, for moveBlock (editor.js); null
   when that is where it already is.

   On a row the row says: the top half of a block is before it and the bottom
   half after it; a loop's top edge is before it, its middle is inside it, after
   what it holds, and its bottom edge is the first thing in it. An Else is the
   same, without a before. Anywhere else, the few pixels between two rows and
   the foot of a loop, it is the nearest line. That used to be "not on a row, so
   at the end of the program": the line jumped to the bottom at every gap the
   finger crossed, and a block let go in one went there. Lines that all but
   touch, the end of a loop and the place after it, are told apart by how far in
   the block is held: straight down keeps it as deep as it was. */
function computeDrop(x,y){
  const P=dropPlaces(), hit=P.rows.find(o=>y>=o.r.top&&y<=o.r.bottom&&!(o.els&&y<o.r.top+o.r.height*.28));
  let t=null;
  if(hit&&hit.uid===dragCtx.uid&&!hit.els)return null;
  if(hit&&hit.only)t=hit.only;
  else if(hit){
    const rel=(y-hit.r.top)/hit.r.height, b=byUid(curList(),hit.uid);
    if(hit.els||b.body){
      t=!hit.els&&rel<.28?hit.before:rel>.72&&hit.first?hit.first
        :{mode:"into",uid:hit.uid,which:hit.els?"els":"body",el:hit.el};
    }else t=rel<.5?hit.before:hit.after;
  }else{
    let near=null;
    for(const l of P.lines)if(!near||Math.abs(l.y-y)<Math.abs(near.y-y))near=l;
    if(!near)return null;
    const held=dragCtx.edge+(x-dragCtx.sx)*(dragCtx.rtl?-1:1);
    t=near;
    if(!(near===P.lines[P.lines.length-1]&&y>near.y+24))
      for(const l of P.lines)if(Math.abs(l.y-near.y)<=22&&Math.abs(l.x-held)<Math.abs(t.x-held))t=l;
  }
  return t&&!dropStays(t)?t:null;
}
/* the place it was picked up from is no move, and no step to undo */
function dropStays(t){
  const L=curList(), f=findList(L,dragCtx.b); if(!f)return true;
  if(t.uid===dragCtx.uid)return true;
  if(t.mode==="root-end")return f.list===L&&f.i===L.length-1;
  const b=byUid(L,t.uid); if(!b)return true;
  if(t.mode==="into")return f.list===(t.which==="els"?b.els:b.body)&&f.i===f.list.length-1;
  const g=findList(L,b);
  return g.list===f.list&&g.i===f.i+(t.mode==="before"?1:-1);
}
function paintDrop(t){
  const H=dragCtx.host;
  H.list.querySelectorAll(".dz-into").forEach(el=>el.classList.remove("dz-into"));
  let line=$("dropline");
  if(!line){line=document.createElement("div");line.id="dropline";}
  if(line.parentNode!==H.wrap)H.wrap.appendChild(line);
  const wr=H.wrap.getBoundingClientRect(), sc=H.wrap.scrollTop;
  if(!t){line.style.display="none";return;}
  if(t.mode==="into"){t.el.classList.add("dz-into");line.style.display="none";return;}
  const r=(t.el||H.list).getBoundingClientRect();
  line.classList.toggle("rtl",!!dragCtx.rtl);
  line.style.display="block";
  line.style.top=(sc+t.y-wr.top-2)+"px";
  line.style.left=(r.left-wr.left)+"px";line.style.width=r.width+"px";
}
function dragEnd(x,y){
  const t=computeDrop(x,y), ctx=dragCtx;
  dragClear(ctx);
  dragCtx=null;
  if(t&&moveBlock(ctx.uid,t.mode,t.uid,t.which)){
    CC_SOUND.blockSound(byUid(curList(),ctx.uid));
    if(typeof ccFeel==="function")ccFeel("snap");  // and it landed
  }else renderProgram();
}
/* the hand is empty again */
function dragClear(ctx){
  if(ctx.raf)cancelAnimationFrame(ctx.raf);
  if(ctx.clone)ctx.clone.remove();
  const line=$("dropline");if(line)line.style.display="none";
  ctx.host.list.querySelectorAll(".dz-into").forEach(el=>el.classList.remove("dz-into"));
  ctx.host.wrap.classList.remove("dragging");
}
// aborted drag (OS cancel): tear down without moving anything
function dragAbort(){
  const ctx=dragCtx; dragCtx=null;
  if(!ctx)return;
  if(ctx.row)ctx.row.classList.remove("drag-src");
  dragClear(ctx);
  renderProgram();
}

function updateSelUI(){
  const bar=$("selActions"), lv=edLevel();
  const auto=!!selBlock&&!elseSel&&selAuto===selBlock.uid;
  /* the bar is for a block the child picked. In a level a loop that is taking
     blocks, and an Else, have the slot at the end of their blocks instead
     (editor.js edSlot): an Else has the bar only to paste into */
  const show=lv?(!!selBlock&&!auto)||(!!elseSel&&!!blkClip):!!(selBlock||elseSel);
  bar.classList.toggle("show",show);
  bar.classList.toggle("els",!!elseSel);
  if(show)$("insNote").textContent = elseSel ? "new blocks → inside Else" :
      (selBlock.body ? "new blocks → inside "+DEFS[selBlock.t].lbl : "new blocks → after selection");
  if(!selBlock||selAuto!==selBlock.uid)selAuto=null;
  updatePasteBtn();
  if(typeof lvSelPlace==="function")lvSelPlace();   // in a level the bar floats over its block (academy.js)
}

/* ---- copy / paste blocks ---- */
let blkClip=null;
function updatePasteBtn(){const b=$("pasteBlk");if(b)b.disabled=!blkClip;}
$("copyBlk").addEventListener("click",()=>{
  if(!selBlock)return;
  blkClip=planTake(R(),[selBlock])[0];             // deep copy incl. any nested blocks
  updatePasteBtn();
  if(typeof lvSelPlace==="function")lvSelPlace();   // one button wider, still on the screen
  sfx("copy");
  /* in a level the 📌 that appears beside it is the answer: the toast lay over
     what the robot was saying */
  if(!edLevel())toast("📋 Copied "+(DEFS[selBlock.t]?DEFS[selBlock.t].lbl:"block"));
});
$("pasteBlk").addEventListener("click",()=>{
  if(!blkClip)return;
  const r=R();
  pushUndo();
  const copy=planGive(r,[JSON.parse(JSON.stringify(blkClip))])[0];
  if(!copy){r.hist.pop();updateUndoBtns();toast(planT("noUse"));sfx("no");return;}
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
  if(selBlock)deleteBlock(selBlock);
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
/* an ❓ If's Else row is on screen, with blocks in it or not (editor.js
   renderList: lesson 6 has none until something is in it) */
const elseShown=b=>b.t==="if"&&!!b.els&&(b.els.length>0||!(edLevel()&&$("editor").classList.contains("acad-core")));
/* ↑ ↓ take the picked block one line up or down the program as it is READ:
   into the loop it meets, and out of the one it is in. At the end of a loop
   the button used to do nothing, so a ⬆️ Move that had landed inside the ❓ If
   could only be carried out by a long press and a drag. In an open 📜 rule a
   block stays in its rule, like a drag there (rules.js). */
function moveSel(dir){
  if(!selBlock)return;
  const L=curList(), f=findList(L,selBlock); if(!f)return;
  const thru=!(typeof rulesShown==="function"&&rulesShown());
  const sib=f.list[f.i+dir], o=ownerOf(L,selBlock);
  let to=null, at=0;
  if(sib&&!(thru&&sib.body)){to=f.list;at=f.i+dir;}
  else if(sib){ to=dir>0||!(sib.els&&sib.els.length)?sib.body:sib.els; at=dir>0?0:to.length; }
  else if(thru&&o){
    if(dir>0&&o.w==="body"&&elseShown(o.b))to=o.b.els;
    else if(dir<0&&o.w==="els"){to=o.b.body;at=to.length;}
    else{const g=findList(L,o.b);to=g.list;at=dir>0?g.i+1:g.i;}
  }
  if(!to)return;
  pushUndo();
  f.list.splice(f.i,1);to.splice(at,0,selBlock);
  selHole=null;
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
      for(const t of groups[c]){const d=DEFS[t];html+=t==="call"&&giftOn()?giftPalette(R()):'<button class="pblk c-'+d.cat+'" data-t="'+t+'">'+d.ic+' '+d.lbl+'</button>';}
      div.innerHTML=html+'</div>';pal.appendChild(div);
    }
    pal.querySelectorAll(".pblk").forEach(btn=>btn.addEventListener("click",()=>{
      addBlock(btn.dataset.t,btn.dataset.fn);
      if(typeof wedAsk==="function")wedAsk(btn.dataset.t);
    }));
    return;
  }
  pal.dataset.site="";
  if(edSite()){planPalette(pal);return;}                 // a drawing is built with other blocks (plans-ui.js)
  /* The world's palette shows what the first tasks need and keeps the rest
     one tap away. A new player met nine Basics and six locked categories,
     each a row of greyed blocks with a sentence under it — a wall to read
     before the first program. Now: the four blocks the journey starts with
     (🚶 Walk To, ✋ Collect, 🪓 Chop, ⤵️ Drop) and ➕ More blocks, which opens
     the others and stays open (player.palMore) — open from the start for a
     program that already uses one of them; and of the locked categories only
     the NEXT, as its name and the one thing that unlocks it. */
  const prog=R()?[R().program].concat(ROUTINE_IDS.map(id=>routineOf(R(),id).body)):[];
  const more=!!player.palMore||prog.some(l=>palUses(l,t=>DEFS[t]&&DEFS[t].cat==="basic"&&PAL_FIRST.indexOf(t)<0&&t!=="water"));
  /* one locked line, about the next thing to open: a whole row, or one block
     of a row that is already here (memory.js) */
  const nx=lockNext();
  for(const cat of CATS){
    const open=catTypes(cat), locked=!open.length;
    if(locked&&cat.types.every(t=>typeLock(cat,t)!==nx))continue;
    const div=document.createElement("div");
    div.className="pcat"+(locked?" locked":"");
    let html='<h4>'+cat.name+(locked?" 🔒":"")+'</h4>';
    if(locked){ div.innerHTML=html+'<div class="lockmsg">'+LOCK_NEED[nx]+'</div>'; pal.appendChild(div); continue; }
    const types=(cat.id==="basic"&&!more)?open.filter(t=>PAL_FIRST.indexOf(t)>=0||t==="water"):open;
    html+='<div class="row">';
    for(const t of types){
      const d=DEFS[t];
      html+='<button class="pblk c-'+d.cat+'" data-t="'+t+'">'+d.ic+' '+d.lbl+'</button>';
    }
    if(cat.id==="basic"&&!more)html+='<button class="pblk pmore" type="button" id="palMore">➕ More blocks</button>';
    html+='</div>';
    if(cat.types.some(t=>typeLock(cat,t)===nx)||(FEATS[nx]&&FEATS[nx].cat===cat.id))html+='<div class="lockmsg">'+LOCK_NEED[nx]+'</div>';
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
