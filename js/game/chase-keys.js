"use strict";
/* =====================================================================
   Run, Rocky!: the code that is being written, and its keys
   ---------------------------------------------------------------------
   Under the cave are three rows: the line with the code so far, the loops, and the
   verbs with ▶ at their end. There are about six seconds to a gate, so a key answers
   when it goes down and not when it comes up, every key is a finger wide, and a thing
   has the same key all the way down.

   What stands in the rows is asked for whole (`strip`), after everything that
   happened, from the gate that is being written (`cur`): its draft is `T0`, the chip
   that was tapped is `sel`, the one that was wrong is `red`. ▶ gives the gate its
   `code`, and the chips fly to the wall over it.

   A door asks for a number instead (chase-ask.js): one of four to pick, or the ten
   digits. Over the rows is one line that says a thing once, the first time it
   matters (`hintFor`).
   ===================================================================== */
window.CC_CHASEKEYS=(function(){
const D=CC_CHASE, C=CC_CHASECODE, V=CC_THINGS, G=CC_GATES, Z=CC_CHASESCENE, X=CHASE_TXT;
const {w,he,pw,ready,slotsLeft,indexOf,clone,laneOf}=D;
let R=null, P=null, E=null;                                  // the way down, the record, and the rows while the screen is up
D.bind((r,p)=>{R=r;P=p;});
const one=(q,e)=>e.querySelector(q), all=(q,e)=>[...e.querySelectorAll(q)];
const keep=()=>{if(typeof saveSoon==="function")saveSoon();};
const snd=(n,o)=>{if(typeof sfx==="function")sfx(n,o);}, feel=k=>{if(typeof ccFeel==="function")ccFeel(k);};
/* what is there already is left alone: the strip is asked for at every key */
const set=(e,h)=>{if(e.__h===h)return;e.__h=h;e.innerHTML=h;if(typeof wordsNow==="function")wordsNow();};

/* ---------------- a verb has a note of its own ----------------
   So a program is a tune, here as in a level (sound.js). The code of a door climbs
   the same five notes, a step for every step. */
const TONE={rock:72,water:76,root:79,door:84,ice:81,pit:74,fire:69,mL:72,mR:76,mJ:84,mS:79}, STAIR=[60,62,64,67,69,72,74,76,79,81,84,86,88];
const tone=(k,up)=>CC_SOUND.strike(k==="stair"?STAIR[Math.min(Math.round(up),STAIR.length-1)]:TONE[k]+(up||0));

/* ---------------- what a key looks like ---------------- */
const IC=(ch,s)=>'<i class="dp-em" aria-hidden="true" style="--s:'+(s||20)+'px">'+ch+'</i>';
const col=k=>"--c:"+V.HUE[k]+";--d:"+V.DARK[k];
const VB=k=>'<svg class="ch-v" viewBox="0 0 64 64" aria-hidden="true">'+V.PIC[k]+'</svg>';
/* a verb in the middle of a sentence */
const icon=k=>'<i class="ch-tv" style="'+col(k)+'">'+VB(k)+'</i>';
const SHROOM=k=>'<img alt="" src="'+CC_DEEPART.src(k)+'">';
const BAT=()=>'<img alt="" src="'+V.whoURL(1,48)+'">';
const SV={
  del:'<svg viewBox="0 0 26 26" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 5.5H21a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9.5L3 13Z"/><path d="M12.5 10l6 6M18.5 10l-6 6"/></svg>',
  run:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9.4 5.6 Q9.4 3 11.8 4.2 L27 14 Q29.4 16 27 18 L11.8 27.8 Q9.4 29 9.4 26.4 Z" fill="#0b3d1c"/></svg>',
  out:'<svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4"/><path d="M8.6 11H19M14.6 6.6 19 11l-4.4 4.4"/></svg>'};
const btn=(cls,data,label,h,css)=>'<button type="button" class="'+cls+'" '+data+(css?' style="'+css+'"':"")+(label?' aria-label="'+label+'"':"")+'>'+h+'</button>';
/* a question about the number on a thing, on a key and in the code */
const condHTML=c=>'<span class="ch-cd'+(c.o==="even"?" w":"")+'"><i class="ch-pl">#</i><b>'+(c.o==="even"?w("even"):(c.o===">"?"&gt;":"&lt;")+" "+c.v)+'</b></span>';
const condSay=c=>w("num")+" "+(c.o==="even"?w("even"):(c.o===">"?"&gt;":"&lt;")+" "+c.v);
const loopSay=n=>n==="#"?w("asMany"):n?w("times",n):w("end");

/* ---------------- the line with the code ---------------- */
/* what is being written: a dance, or the gate the run looks at (chase-run.js refocus) */
const cur=()=>R&&(R.dance||R.focus);
/* how big a chip can be, so that all of the code is on the line */
function zOf(T,free,del){
  const S=Z.s;let u=free*1.1;for(const x of T)u+=x.t==="a"||x.t==="m"?1.1:x.t==="q"?x.c?3+C.askW(x.c)*.8:2.75:x.t==="r"?1.05:.08;
  return Math.floor(Math.min(S.VH<700?40:44,(S.VW-20-(del?56:0)-20-T.filter(x=>x.t==="r").length*5)/Math.max(1,u)));
}
/* …and the words on one that size, in the game's six */
const zed=z=>'--z:'+z+'px;--zz:'+z+'px;--n:var(--fs-'+(z>=38?"xl":z>=31?"lg":z>=26?"md":"sm")+');--q:var(--fs-'+(z>=34?"lg":"md")+')';
/* the program as chips. `free` places are still empty; the first is where the next one goes */
function chipsHTML(T,o){
  let i=0,placed=!o.free;
  const slot=on=>'<i class="ch-slot'+(on?" at":"")+'"></i>', inner=(k,on)=>k?'<i class="ch-c" style="'+col(k)+'">'+VB(k)+'</i>':slot(on);
  const rest=()=>{placed=true;let h="";for(let q=0;q<o.free;q++)h+=slot(!q&&!(o.sel>=0));return h;};
  const chip=(x,id)=>{
    const on=id===o.sel, at='data-i="'+id+'"', cls=(on&&x.t!=="q"?" sel":"")+(id===o.red?" red":"")+(id===o.fresh?" new":"");
    if(x.t==="a")return btn("ch-c"+cls,at,w(X.act[x.k]),VB(x.k),col(x.k));
    if(x.t==="m")return btn("ch-c bat"+cls,at,w("mem"),BAT());
    const half=(mark,k,p)=>mark+inner(k,on&&o.part===p);
    return btn("ch-q"+cls,at,x.c?condSay(x.c):w("ask"),x.c?condHTML(x.c)+half('<i class="ch-yn y"></i>',x.a,"a")+half('<i class="ch-yn"></i>',x.b,"b"):half(SHROOM("blue"),x.a,"a")+half(SHROOM("red"),x.b,"b"));
  };
  const go=d=>{let h="";for(;;){
    if(i>=T.length)return {h:h+(placed?"":rest()),open:1};
    const x=T[i],id=i++;
    if(x.t==="e"){if(d)return {h,open:0};continue;}
    if(x.t!=="r"){h+=chip(x,id);continue;}
    const q=go(d+1);h+='<span class="ch-loop'+(q.open&&!x.fix&&!o.run?" open":"")+'" data-l="'+id+'">'+btn("ch-n"+(id===o.sel?" sel":""),'data-i="'+id+'"',loopSay(x.n),x.n?"×"+x.n:"∞")+q.h+'</span>';
  }};
  return go(0).h;
}
/* all three rows, for what is being written now */
function strip(){
  if(!E)return;
  const g=cur();E.panel.classList.toggle("idle",!g);E.panel.classList.toggle("typed",!!g&&g.kind==="num"&&g.lv>1);
  if(!g){const o=R&&R.plan[R.at];set(E.strip,'<div class="ch-st wait">'+(o&&o.t==="room"?"":w("ahead"))+'</div>');         // in a station nobody is ahead of anything
    set(E.loops,R&&R.lv>1?loops():"");keys(null);return;}
  if(g.kind==="num")return stripNum(g);
  if(g.kind==="pick"){set(E.strip,'<div class="ch-st mid" style="'+zed(zOf(g.given,0,0))+'">'+chipsHTML(g.given,{})+'</div>');set(E.loops,"");keys(g);return;}
  const free=Math.min(3,Math.max(0,slotsLeft(g)));E.z=zOf(g.T0,free,1);
  set(E.strip,'<div class="ch-st'+(g.kind==="fix"&&!g.tries&&g.sel<0?" fix":"")+'" style="'+zed(E.z)+'">'+chipsHTML(g.T0,{free:g.run?0:free,sel:g.sel,red:g.red,part:g.part,run:g.run,fresh:g.fresh})+'</div>'+btn("ch-del",'data-e="del"',w("del"),SV.del));
  g.fresh=-1;loopRow(g);keys(g);if(g.lit)lit(g);
}
/* the chip that runs, and how far each loop round it is */
function lit(g){
  if(!E)return;
  all(".ch-c.lit,.ch-loop.lit",E.strip).forEach(e=>e.classList.remove("lit"));if(!g.lit)return;
  const e=one('[data-i="'+indexOf(g.T0,g.lit.x)+'"]',E.strip);if(e)e.classList.add(g.lit.bad?"red":"lit");
  for(const l of g.lit.L||[]){const q=one('[data-l="'+indexOf(g.T0,l.x)+'"]',E.strip);if(!q)continue;q.classList.add("lit");if(l.x.n)one(".ch-n",q).textContent=(l.i+1)+"/"+(l.n||l.x.n);}
  E.strip.__h=null;                                          // what it says now is not what was written
}

/* ---------------- the loops ---------------- */
const depth=T=>{let d=0;for(const x of T){if(x.t==="r")d++;else if(x.t==="e"&&d)d--;}return d;};
/* where things have numbers on them there is one loop more: as many times as is written */
const sharp=g=>!!g&&g.t==="gate"&&g.tiles.some(o=>o.n)&&(g.lv===3||g.T.some(x=>x.n==="#"));
const loopKey=n=>btn("ch-l",'data-n="'+n+'"',loopSay(n),n==="#"?'<span class="ch-cd">×<i class="ch-pl">#</i></span>':n?"×"+n:"∞");
const loops=g=>(sharp(g)?[2,3,4,5,"#",0]:[2,3,4,5,0]).map(loopKey).join("");
const outKey=wide=>btn("ch-l"+(wide?" wide":""),'data-e="end"',w("out1"),SV.out+(wide?'<b>'+w("out1")+'</b>':""));
function loopRow(g){
  if(R.lv<=1&&g.kind!=="ask")return set(E.loops,"");
  const d=depth(g.T0), out=d?outKey():"";
  if(g.C)return set(E.loops,loopKey(0)+g.C.map((c,i)=>btn("ch-l ask",'data-e="ask" data-q="'+i+'"',condSay(c),condHTML(c))).join("")+out);
  if(g.kind==="ask")return set(E.loops,loopKey(0)+btn("ch-l ask",'data-e="ask"',"",SHROOM("blue")+SHROOM("red")+'<b>'+w("ask")+'</b>')+out);
  /* on the third level one loop is enough for a gate: once it is open, the way out of it has the row */
  if(d&&(R.lv===2&&!g.tiles.some(o=>o.n)||g.kind==="dance"&&d>1)&&!(g.sel>=0&&g.T0[g.sel].t==="r"))return set(E.loops,outKey(1)+bats(g,"ch-l"));
  set(E.loops,loops(g)+(d&&g.sel<0?out:bats(g,"ch-l")));
}
/* what the bat remembers: a key for each code that fits here */
const bats=(g,c)=>g.kind==="dance"||g.kind==="ask"?"":(R.kept||[]).slice(0,CHASE_POWER.bats[pw(1)]).filter(T=>T.length>1&&T.every(x=>x.t==="a"?g.K.includes(x.k):x.t!=="q"&&x.t!=="m")).slice(0,c==="ch-k"?1:2)
  .map(T=>btn(c+" bat",'data-b="'+R.kept.indexOf(T)+'"',w("mem"),BAT()+(c==="ch-k"?'<b>'+w("mem1")+'</b>':""))).join("");

/* ---------------- the verbs, and ▶ ---------------- */
let had=null, kept=[];                                       // the keys that were there last, so that a new one is seen to come
function keys(g){
  if(g&&g.kind==="pick"){
    set(E.keys,[0,1].map(L=>btn("ch-k two"+(g.not===L?" out":""),'data-p="'+L+'"',"",'<b>'+w("way",L+1)+'</b><span class="ch-row">'+laneOf(g,L).map(t=>'<i style="background:'+V.HUE[t.k]+'">'+VB(t.k)+'</i>').join("")+'</span>')).join(""));return;}
  const K=g?g.K:kept, was=had;if(g&&g.t==="gate")kept=K;if(K.length)had=K;
  set(E.keys,K.map(k=>btn("ch-k"+(was&&was!==K&&!was.includes(k)?" fresh":""),'data-k="'+k+'"',"",VB(k)+'<b>'+w(X.act[k])+'</b>'+(g&&g.t==="gate"&&R.own===k?'<i class="ch-ok"></i>':""),col(k))).join("")
    +(g&&R.lv<=1?bats(g,"ch-k"):"")+btn("ch-k run"+(ready(g)?"":" dim"),'data-e="run"',w("run"),SV.run));
}

/* ---------------- a press ---------------- */
function press(e){
  const b=e.target.closest("button");if(!b||!R)return;
  if(e.type==="click"&&e.detail!==0)return;                  // the finger was answered when it came down; a screen reader has only this
  const g=cur(), q=b.dataset;if(!g||R.over)return;
  feel("key");b.classList.add("dn");setTimeout(()=>b.classList.remove("dn"),110);
  if(g.kind==="num"){if(!g.code)pressNum(g,q);return;}
  if(q.p!=null)return choosePath(g,+q.p);
  if(g.code||g.kind==="pick")return;
  const T=g.T0, x=T[g.sel], isAsk=c=>c.t==="q";
  const put=c=>{c.id=D.newId();T.push(c);g.fresh=T.length-1;}, room=()=>{if(slotsLeft(g)>0)return true;nope(g.kind==="fix"&&!g.tries?"tapFirst":"full");return false;};
  if(q.k){                                                   // a verb: into the question that waits, in place of the chip that was tapped, or at the end
    if(x&&isAsk(x)){if(g.part==="b"){x.b=q.k;g.sel=-1;g.part=null;}else{x.a=q.k;g.part="b";}}
    else if(x&&x.t!=="r"){T[g.sel]={t:"a",k:q.k,id:D.newId()};g.sel=-1;}
    else{g.sel=-1;if(!room())return;put({t:"a",k:q.k});}
    g.red=-1;tone(q.k,-12);
  }else if(q.n!=null){
    const n=q.n==="#"?"#":+q.n;
    if(x&&x.t==="r"&&!x.fix){x.n=n;g.sel=-1;}else{g.sel=-1;if(!room())return;put({t:"r",n});}
    g.red=-1;snd("snap",{gain:.6});
  }else if(q.b!=null){g.sel=-1;if(!room())return;put({t:"m",c:clone(R.kept[+q.b])});g.red=-1;snd("copy");}
  else if(q.i!=null){
    const i=+q.i,c=T[i];if(!c||c.fix)return;
    if(isAsk(c)){g.sel=i;g.part="a";}else g.sel=g.sel===i?-1:i;
    snd("pick",{gain:.6});
  }
  else if(q.e==="end"){T.push({t:"e",id:D.newId()});snd("snap",{gain:.5});}
  else if(q.e==="ask"){
    const i=q.q==null?-1:T.findIndex(isAsk);
    if(i>=0){T[i].c=g.C[+q.q];g.red=-1;if(!T[i].a||!T[i].b){g.sel=i;g.part=T[i].a?"b":"a";}}            // another question in its place
    else{if(!room())return;put(Object.assign({t:"q",a:null,b:null},g.C?{c:g.C[+q.q]}:{}));g.sel=T.length-1;g.part="a";}
    snd("snap",{gain:.6});
  }
  else if(q.e==="del"){
    const i=g.sel>=0?g.sel:T.length-1;if(i<0||T[i].fix)return nope();
    if(T[i].t==="r"){let d=0;for(let j=i+1;j<T.length;j++){if(T[j].t==="r")d++;else if(T[j].t==="e"){if(!d){T.splice(j,1);break;}d--;}}}      // and where it ended
    T.splice(i,1);g.sel=-1;g.part=null;g.red=-1;snd("undo",{gain:.7});
  }else if(q.e==="run")return commit(g);
  strip();coachKeys(g);
}
/* no: the line shakes, and says why if there is a reason */
function nope(k){
  const s=one(".ch-st",E.strip);if(s){s.classList.remove("no");void s.offsetWidth;s.classList.add("no");}
  snd("no");feel("error");if(k)tell(w(k),1500);
}
function commit(g){
  if(!ready(g))return nope();
  const i=g.T0.findIndex(x=>x.t==="q"&&(!x.a||!x.b));if(i>=0){g.sel=i;g.part=g.T0[i].a?"b":"a";strip();return nope("open");}
  g.sel=-1;g.red=-1;g.code=clone(g.T0);g.wrong=null;snd("run",{gain:.55});feel("commit");
  if(g.kind==="dance")return strip();
  P.seen.run=1;fly(g);hint(null);D.refocus();
}
function choosePath(g,L){
  if(g.code)return;
  g.lane=L;g.code=clone(g.given);for(const x of g.code)x.id=D.newId();
  snd("run",{gain:.55});feel("commit");hint(null);D.refocus();
}

/* ---------------- a door with a code on it ---------------- */
function stripNum(g){
  const S=Z.s,Q=g.Q;if(Q.gap)Q.put=g.ans||null;
  const mark=Q.pairs?"":Q.want?VB(Q.want):IC("📦",24), beside=(mark?30:8)+22+(g.lv>=2?46:30), s=C.fit(Q,S.VW-20-14-beside-12,S.VH<700?40:44), p=C.url(Q,s);
  set(E.strip,'<div class="ch-st qs"><img class="ch-qp" alt="'+C.say(Q)+'" src="'+p.u+'" width="'+p.w+'" height="'+p.h+'"><span class="ch-qa'+(Q.gap?" goal":g.ans?" has":"")+'">'+mark+'<u>'+(Q.pairs?"":"=")+'</u><b>'+(Q.gap?Q.goal:g.ans||"?")+'</b></span></div>');
  if(g.lv<2){set(E.loops,"");set(E.keys,Q.opts.map(v=>btn("ch-k nk",'data-o="'+v+'"',"",'<b>'+v+'</b>')).join(""));return;}
  const row=L=>(he()?L.reverse():L).map(n=>btn("ch-l nk",'data-g="'+n+'"',"",'<b>'+n+'</b>')).join("");      // digits go from left to right, as on every phone
  set(E.loops,row([1,2,3,4,5])+btn("ch-l off",'data-e="del"',w("del"),SV.del));
  set(E.keys,row([6,7,8,9,0])+btn("ch-k run"+(g.ans?"":" dim"),'data-e="run"',w("run"),SV.run));
}
function pressNum(g,q){
  if(q.o!=null){g.ans=q.o;return answer(g,one('[data-o="'+q.o+'"]',E.keys));}
  if(q.g!=null){
    if(g.Q.gap)g.ans="";if((g.ans||"").length>=2)return nope();
    g.ans=(g.ans==="0"?"":g.ans||"")+q.g;tone("stair",+q.g);strip();return coachKeys(g);
  }
  if(!g.ans)return nope();
  if(q.e==="del"){g.ans=g.ans.slice(0,-1);snd("undo",{gain:.7});strip();}
  else if(q.e==="run")answer(g,one(g.Q.gap?".ch-qp":".ch-qa b",E.strip));
}
function answer(g,from){
  g.code={v:+g.ans};snd("run",{gain:.55});feel("commit");hint(null);
  if(!Z.s.still&&from){
    const a=E.app.getBoundingClientRect(),r=from.getBoundingClientRect(),q=document.createElement("b");q.className="ch-fnum";q.textContent=g.code.v;E.fly.appendChild(q);
    g.fly={t:0,num:q,x:r.left+r.width/2-a.left,y:r.top+r.height/2-a.top};
  }
  D.refocus();
}
/* what a wrong number is told: what came out, and what of the code was missed */
function whyOf(Q,v){
  if(Q.gap)return '<b>'+w("cameOut",CC_ASK.fill(Q,v).v)+'</b> '+w("needs",Q.goal);
  const [k,...a]=CC_ASK.why(Q,v);if(k==="only")a[0]=icon(Q.want);
  return '<b>'+w("cameOut",Q.ans)+'</b> '+w(X.why[k]||X.why.none,...a);
}

/* ---------------- from the keys to the wall ----------------
   Every chip flies to its own place on the board over the gate, a little after the
   one before it. Until they are there the board is not drawn (`g.fly`). */
function fly(g){
  if(Z.s.still)return;
  const a=E.app.getBoundingClientRect(), els=[];
  for(const e of all(".ch-st [data-i]",E.strip)){
    const r=e.getBoundingClientRect(), q=e.cloneNode(true);if(!r.width)continue;
    q.removeAttribute("data-i");q.classList.remove("sel","red","new");q.style.cssText+=";"+zed(E.z)+";--z:"+r.height+"px;width:"+r.width+"px;height:"+r.height+"px;margin:0";
    els.push({q,i:+e.dataset.i,x:r.left-a.left+r.width/2,y:r.top-a.top+r.height/2,h:r.height,w:r.width});E.fly.appendChild(q);
  }
  g.fly={t:0,els};
}
/* a point on its way, in an arc: how far (0 to 1), from, to, how high */
const arc=(e,x,y,tx,ty,up)=>{const k=Z.out3(e);return [lerp(x,tx,k),lerp(y,ty,k)-Math.sin(e*Math.PI)*up,k];};
function flying(dt){
  const S=Z.s;
  for(const g of R.plan){
    const f=g.fly;if(!f)continue;f.t+=dt;
    if(f.num){
      const [tx,ty]=Z.slotOf(g),[x,y,k]=arc(clamp(f.t/300,0,1),f.x,f.y,tx,ty-S.cam,34);
      f.num.style.transform="translate("+(x-24)+"px,"+(y-24)+"px) scale("+lerp(1.1,S.T*.6/48,k)+")";if(f.t>=300)land(g);continue;
    }
    const a=Z.boardAt(g);let on=0;
    f.els.forEach((o,n)=>{
      const e=clamp((f.t-n*22)/250,0,1),b=a.b.out.find(q=>q.c===g.code[o.i])||a.b.out[0];if(e<1)on=1;if(!b)return;
      const [x,y,k]=arc(e,o.x,o.y,a.left(b.loop?b.x+a.s*.48:b.x+b.w/2),a.y-S.cam,26),z=lerp(1,a.s/o.h,k);
      o.q.style.transform="translate("+(x-o.w*z/2)+"px,"+(y-o.h*z/2)+"px) scale("+z+")";
    });
    if(!on)land(g);
  }
}
function land(g,quiet){const f=g.fly;if(!f)return;g.fly=null;if(f.num)f.num.remove();else for(const o of f.els)o.q.remove();if(!quiet)snd("snap",{gain:.5});}

/* ---------------- the line over the keys ----------------
   What it says for a while (`tell`), and what it goes on saying (`hint`). */
let tellT=0;
function line(h,who){set(E.tell,(who==null?"":'<img alt="" src="'+V.whoURL(who,40)+'">')+"<span>"+h+"</span>");E.tell.classList.add("on");E.fit();}
function tell(h,ms,who){if(!E)return;clearTimeout(tellT);line(h,who);if(ms)tellT=setTimeout(()=>{if(E&&R)hint(R.hintNow);},ms);}
function hint(h){if(!E)return;if(R)R.hintNow=h;clearTimeout(tellT);if(h)line(h);else{E.tell.classList.remove("on");E.fit();}}
/* what a new player is told, each thing once, when it first stands in the way */
function hintFor(g){
  const s=P.seen, once=(k,h)=>{if(s[k])return false;s[k]=1;keep();hint(h);g.told=k;return true;}, or=(k,h)=>once(k,h)||hint(null);
  if(R.own&&g.tiles.some(t=>t.k===R.own&&!t.h)&&once("own",w("hintOwn",'<i class="ch-ok"></i>')))return;
  if(g.kind==="fix")return or("fix",w("hintFix"));
  if(g.kind==="pick")return or("pick",w("hintPick"));
  if(g.kind==="num"){
    const Q=g.Q,k=CC_ASK.kind(Q),what=Q.want?icon(Q.want):IC("📦",22);
    if(once("q_"+k,w("q_"+k,k==="gap"?'<b class="ch-gl">'+what+'<i>=</i>'+Q.goal+'</b>':what)))return;
    return g.big?or("big",w("hintBig")):hint(null);
  }
  if(g.C)return g.C.length>1?or("askn",w("hintAskN")):or("askn1",w("hintAskN1"));
  if(g.kind==="ask")return or("ask",w("hintAsk"));
  if(g.T.some(x=>x.n==="#")&&once("sharp",w("hintSharp")))return;
  const many=g.tiles.find(o=>o.n);if(many&&s.run&&once("nums",w("hintNums",many.n)))return;
  if(R.lv>1)return s.times?hint(null):or("times",w("hintTimes"));
  const k=g.tiles[0].k;
  if(!s.run){hint(w("hintKey",icon(k),"<b>"+w(X.act[k])+"</b>"));g.told="key";return;}
  if(!s.next&&R.at<R.plan.indexOf(g))return or("next",w("hintNext"));
  if(G.size(g.T)>2)return or("two",w("hintTwo"));
  hint(null);
}
/* …and what is said once a key was pressed */
function coachKeys(g){
  if(g.kind!=="num"&&g.told==="key"&&ready(g))hint(w("hintRun"));
  else if(g.kind!=="num"&&g.kind!=="dance"&&R.lv===2&&!P.seen.end&&depth(g.T0)&&g.T0[g.T0.length-1].t==="a"&&g.T.some(x=>x.t==="e")&&G.run(g.T0,g.tiles,R.own).S.length){P.seen.end=1;keep();hint(w("hintEnd"));}
  else if(g.told&&g.told!=="key"&&R.hintNow&&(g.kind==="num"||ready(g)))hint(null);
  nudge();
}
/* a ring round the next key, for the very first gate only */
function nudge(){
  if(!E)return;
  all(".nudge",E.panel).forEach(e=>e.classList.remove("nudge"));
  const g=cur();if(!g||P.seen.run||g.told!=="key")return;
  const e=one(ready(g)?'[data-e="run"]':'[data-k="'+g.tiles[0].k+'"]',E.keys);if(e)e.classList.add("nudge");
}
/* what stands there, for who listens to the game */
function sayGate(g){
  if(!g)return "";
  if(g.kind==="num")return C.say(g.Q);
  const row=T=>T.map(t=>(t.h?"?":w(X.is[t.k]))+(t.n?" ×"+t.n:"")+(t.v!=null?" "+t.v:"")+(t.s&&t.h?" ("+t.s+")":"")).join(", ");
  return g.kind==="pick"?[0,1].map(L=>w("way",L+1)+": "+row(laneOf(g,L))).join(". "):row(g.tiles);
}

/* the rows belong to a screen that opens and closes; `fit` is told whenever their height may have changed */
function mount(root,fit){
  const q=c=>root.querySelector(c);
  E={app:q(".ch-app"),panel:q(".ch-panel"),strip:q(".ch-strip"),loops:q(".ch-loops"),keys:q(".ch-keys"),tell:q(".ch-tell"),fly:q(".ch-fly"),fit};
  E.panel.addEventListener("pointerdown",e=>{if(e.target.closest("button")){e.preventDefault();press(e);}});
  E.panel.addEventListener("click",press);
}
/* a new way down: nothing in the air, and no keys to compare with */
function clear(){if(!E)return;clearTimeout(tellT);if(R)for(const g of R.plan)land(g,true);E.fly.textContent="";E.tell.classList.remove("on");had=null;kept=[];}
/* the keys of a real keyboard, on a tablet or a computer: a digit, Enter, ⌫ */
function type(n){
  const g=cur();if(!g||!E)return false;
  const e=/^\d$/.test(n)&&g.kind==="num"?one('[data-g="'+n+'"],[data-o="'+n+'"]',E.panel):/^[1-5]$/.test(n)?all(".ch-k:not(.run)",E.keys)[+n-1]:n==="0"?one('[data-n="0"]',E.loops):n==="Enter"||n===" "?one('[data-e="run"]',E.keys):n==="Backspace"?one('[data-e="del"]',E.panel):null;
  if(!e)return false;
  press({type:"key",target:e});return true;
}
return {IC,VB,icon,col,set,snd,feel,tone,chipsHTML,cur,strip,lit,flying,tell,hint,hintFor,nudge,whyOf,sayGate,mount,clear,type,press,unmount(){clearTimeout(tellT);E=null;},get e(){return E;}};
})();
