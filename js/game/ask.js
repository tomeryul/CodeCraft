"use strict";
/* =====================================================================
   A question, and a line of words: the game's own (v300)
   ---------------------------------------------------------------------
   "Delete “Maze”?" was asked by confirm() and a level's name by prompt():
   the phone's own grey box, with the site's address over it, in the middle
   of a painted game. There were twenty of them, half in the designer. They
   are one card now, the shape of every other card (css/power.css).

   askYes({q, sub, yes, bad}, then)   one question. `then` runs on the yes and
     on nothing else: Cancel, Android's Back, Escape and a tap beside the
     card all leave everything as it was.
   askWords({q, sub, yes, value, max, num, long}, then)   a line to type.
     `then` is handed what was typed; `num` asks for a number, `long` gives it
     four rows.

   `yes` is the verb of what will happen ("Delete"), never "OK": a child reads
   the button and not the sentence. `bad:true` is for what cannot be had back:
   the button is red and Cancel is the one that is ready for Enter.

   Everything on it is a text node of its own, so the Hebrew layer translates
   it as it does any other page. Never confirm(), prompt() or alert() again:
   test/finish.js reads the source for them.
   ===================================================================== */
let askEl=null;
function askIsOpen(){ return !!askEl; }
function askClose(){
  const o=askEl; if(!o)return false;
  askEl=null;
  document.removeEventListener("keydown",askKey,true);
  o.classList.remove("on");
  if(o._back&&o._back.isConnected&&o._back.focus)try{o._back.focus({preventScroll:true});}catch(_){}
  setTimeout(()=>o.remove(),280);
  return true;
}
function askKey(e){ if(e.key==="Escape"&&askEl){e.preventDefault();e.stopPropagation();askClose();} }
function askCard(o,field,done){
  if(askEl){const was=askEl;askClose();was.remove();}
  const mk=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
  const veil=mk("div","ak-veil"+(field?" ak-type":"")); veil.id="askDlg";
  const c=mk("form","ak-card");
  c.setAttribute("role","dialog");c.setAttribute("aria-modal","true");c.setAttribute("aria-labelledby","askQ");
  const q=mk("div","ak-q",o.q); q.id="askQ"; c.appendChild(q);
  if(o.sub)c.appendChild(mk("p","ak-sub",o.sub));
  if(field){ field.setAttribute("aria-labelledby","askQ"); c.appendChild(field); }
  const row=mk("div","ak-btns");
  const no=mk("button","ak-no",o.no||"Cancel"); no.type="button";
  const go=mk("button","ak-go"+(o.bad?" bad":""),o.yes||"OK"); go.type="submit";
  no.addEventListener("click",()=>{ if(typeof sfx==="function")sfx("tap"); askClose(); });
  row.appendChild(no); row.appendChild(go); c.appendChild(row);
  c.addEventListener("submit",e=>{ e.preventDefault(); if(askEl!==veil)return; const v=field?field.value:true; askClose(); done(v); });
  /* the keys of the world and of a sheet are not for who is typing here */
  c.addEventListener("keydown",e=>{ if(e.key!=="Escape")e.stopPropagation(); });
  veil.appendChild(c);
  veil.addEventListener("click",e=>{ if(e.target===veil)askClose(); });
  veil._back=document.activeElement;
  document.body.appendChild(veil);
  askEl=veil;
  document.addEventListener("keydown",askKey,true);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{ if(askEl===veil)veil.classList.add("on"); }));
  const first=field||(o.bad?no:go);
  try{ first.focus({preventScroll:true}); if(field&&field.select)field.select(); }catch(_){}
  if(typeof sfx==="function")sfx("open");
}
function askYes(o,then){ askCard(o,null,()=>then()); }
function askWords(o,then){
  const f=document.createElement(o.long?"textarea":"input");
  if(o.long)f.rows=4; else f.type="text";
  f.className="ak-in"; f.autocomplete="off"; f.spellcheck=!!o.long;
  if(o.max)f.maxLength=o.max;
  if(o.num){ f.inputMode="numeric"; f.classList.add("ak-num"); }
  f.enterKeyHint="done";
  f.value=o.value==null?"":String(o.value);
  askCard(o,f,then);
}
