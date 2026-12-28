"use strict";
/* ---------------- 📚 My Functions ----------------
   A function you wrote once should be yours forever. This is a personal library
   that lives in `player.funcLib`, so it rides the normal save — localStorage AND
   the cloud sync — and is available everywhere the editor is: the open world and
   every minigame alike. Save a robot's function into it under the name it has,
   put any entry on another robot later, and stop rewriting the same swap / the
   same trip to market. */

const FUNCLIB_MAX=24;

function funcLib(){
  if(!player.funcLib)player.funcLib=[];
  return player.funcLib;
}
function funcSig(f){return (f.name||"?")+"("+((f.params||[]).join(", "))+")";}

// bank the slot the editor is on (or the given one) into the library
function saveFuncToLib(id){
  const r=R(), f=routineOf(r,id);
  if(!f.body.length){toast("🔧 This function is empty — write something in it first.");sfx("no");return;}
  const lib=funcLib();
  /* under its own name (✏️ beside it, in the editor); one that has none is
     called after its letter */
  const name=f.name||"my_"+id.toLowerCase();
  if(lib.length>=FUNCLIB_MAX&&!lib.some(x=>x.name===name)){toast("📚 Your library is full ("+FUNCLIB_MAX+"). Delete one first.");return;}
  const entry={id:"f_"+Date.now(),name,
    params:JSON.parse(JSON.stringify(f.params||[])),
    body:planTake(r,f.body)};
  const at=lib.findIndex(x=>x.name===name);
  if(at>=0)lib[at]=entry; else lib.push(entry);
  saveNow();
  toast("📚 Saved "+funcSig(entry)+" — use it in any world or minigame.");
  sfx("save");
  renderFuncLib();
}
// copy a library entry onto the robot, with fresh uids so editing it here can
// never reach back and mutate the stored copy: in the place of the function that
// has its name, or in the first place that is empty
function loadFuncFromLib(entryId,slot){
  const e=funcLib().find(x=>x.id===entryId); if(!e)return;
  const r=R(), bare=id=>{const f=routineOf(r,id);return !f.body.length&&!f.params.length&&!f.name;};
  if(!slot)slot=ROUTINE_IDS.find(id=>routineOf(r,id).name===e.name)||ROUTINE_IDS.find(bare);
  if(!slot){toast("🔧 This robot has no room for another function.");sfx("no");return;}
  pushUndo();
  r.routines=r.routines||{};
  const body=planGive(r,JSON.parse(JSON.stringify(e.body||[])));
  if(!body.length){r.hist.pop();updateUndoBtns();toast(planT("noUse"));sfx("no");return;}
  r.routines[slot]={params:JSON.parse(JSON.stringify(e.params||[])),body};
  if(fnNameOk(r,slot,e.name))r.routines[slot].name=e.name;
  reUid(routineOf(r,slot).body);
  edTarget=slot;
  sfx("snap");
  toast("🔧 "+funcSig(e)+" is on this robot now.");
  closeFuncLib();
  programChanged();
}
function deleteFuncFromLib(entryId){
  const lib=funcLib(), i=lib.findIndex(x=>x.id===entryId);
  if(i<0)return;
  askYes({q:"Delete “"+funcSig(lib[i])+"” from your library?",yes:"Delete",bad:true},()=>{
    const at=lib.findIndex(x=>x.id===entryId); if(at<0)return;
    lib.splice(at,1);saveNow();sfx("gone");renderFuncLib();
  });
}

function renderFuncLib(){
  const el=$("funcLibBody"); if(!el)return;
  el.innerHTML="";
  const r=R();
  const sec=t=>{const h=document.createElement("h4");h.className="qsec";h.textContent=t;el.appendChild(h);};
  sec("💾 Save one of this robot's functions");
  const row=document.createElement("div");row.className="fl-save";
  for(const id of fnShown(r)){
    const f=routineOf(r,id);
    const b=document.createElement("button");
    b.className="rowbtn";
    b.innerHTML='💾 <span class="lb">Save 🔧 '+esc(fnName(r,id))+" ("+countBlocks(f.body)+" blocks"+
      ((f.params||[]).length?", takes "+esc(f.params.join(", ")):"")+")</span>";
    b.addEventListener("click",()=>saveFuncToLib(id));
    row.appendChild(b);
  }
  el.appendChild(row);
  sec("📚 My functions");
  const lib=funcLib();
  if(!lib.length){
    const n=document.createElement("div");n.className="authnote";
    n.textContent="Nothing saved yet. Write a 🔧 function, then save it here — it will be waiting in every world and every minigame.";
    el.appendChild(n);
    /* the empty shelf points at where a function gets written */
    const b=document.createElement("button");b.type="button";b.className="ord-go ord-code";
    b.textContent="🔧 Write a program";
    b.addEventListener("click",()=>{ document.querySelectorAll(".sheet.open").forEach(x=>x.classList.remove("open"));
      $("editor").classList.add("open"); if(typeof setTab==="function")setTab("blocks"); });
    el.appendChild(b);
    return;
  }
  for(const e of lib){
    const card=ccCard(el,{em:"🔧",name:esc(funcSig(e)),
      meta:'<i>'+countBlocks(e.body||[])+' blocks</i>'+((e.params||[]).length?" · takes "+esc(e.params.join(", ")):" · takes nothing"),
      onTap:()=>loadFuncFromLib(e.id)});
    ccSideBtn(card,"🗑","Delete",()=>deleteFuncFromLib(e.id));
  }
}
function openFuncLib(){renderFuncLib();$("funcLib").classList.add("open");}
function closeFuncLib(){$("funcLib").classList.remove("open");}
