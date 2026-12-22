"use strict";
/* =====================================================================
   📋 Market Orders — the board, as an actual screen
   ---------------------------------------------------------------------
   An order used to be one cramped line inside the price ticker: a couple
   of "🪨 12/40" fragments and a clock. You could not see what was being
   asked, how far along you were, what it paid, or what to DO about it —
   so the one system in the game with a deadline was invisible.

   This is that line given room. It is also the only place the game gets
   to say out loud why the two order SHAPES exist, at the moment the
   player is looking at one:

     ⇉ spread  small amounts of two or three different resources. They
               sit in different places, so the fast answer is one robot
               per resource, each running the whole loop. Parallel.
     ⛓ bulk    a lot of ONE resource, far more than a bag. The trip is
               the cost, so the fast answer is gatherers who stay at the
               seam and a hauler who runs the route. A pipeline.

   Same board, same clock, same 🪙/min — the difference is played.
   ===================================================================== */

function ordersOpen(){
  renderOrders();
  $("orders").classList.add("open");
  if(typeof sfx==="function")sfx("open");
}
function ordersClose(){$("orders").classList.remove("open");}

function ordBar(got,need){
  const pct=Math.max(0,Math.min(100,Math.round(got/Math.max(1,need)*100)));
  return '<i style="width:'+pct+'%"></i>';
}
function ordAdvice(o){
  if(o.shape==="bulk")
    return "<b>⛓ A bulk order</b> asks for one resource in volume — far more than a bag holds, so most of the work is the walking. The quick answer is a <b>pipeline</b>: leave the gatherers at the seam and give one robot the job of hauling. 📦 Give Bag hands a full bag to a robot standing next to you.";
  return "<b>⇉ A spread order</b> asks for a little of two or three different things, and they sit in different places. The quick answer is <b>parallel</b>: one robot per resource, each running the whole loop on its own. No hand-offs, no waiting.";
}
function renderOrders(){
  const el=$("ordBody"); if(!el)return;
  const m=(typeof marketReady==="function")?marketReady():null;
  const o=m&&m.order;
  const filled=player.orders|0, best=player.orderBest|0;
  let h="";
  if(!o&&typeof marketAwake==="function"&&!marketAwake()){
    /* a new game's market sleeps until graduation (economy.js); saying an
       order is seconds away would be a promise the game does not keep */
    h+='<div class="ord-none">📭 No orders yet.<small>The market opens once you finish the six basic lessons at the Academy.</small>'+
       '<button type="button" class="ord-go ord-code" id="ordToAcad">🎓 Go to the Academy</button></div>';
  }else if(!o&&typeof orderWaits==="function"&&orderWaits()){
    /* the first order waits for its step of the journey (economy.js) */
    h+='<div class="ord-none">📭 No orders yet.<small>The first order goes up once you have a second robot. Until then, gather and sell.</small>'+
       '<button type="button" class="ord-go ord-code" id="ordToCode">🧩 Open the code editor</button></div>';
  }else if(!o){
    h+='<div class="ord-none">📭 The board is empty right now.<small>A new order goes up every few seconds — keep gathering in the meantime.</small>'+
       '<button type="button" class="ord-go ord-code" id="ordToCode">🧩 Open the code editor</button></div>';
  }else{
    const late=(o.until-now)<45000;
    /* the first order (economy.js, `calm`) has no clock, and no lecture on
       pipelines: what it asks for, what it pays, how to bring it */
    h+='<div class="ord-card">'+
       '<div class="ord-top"><span class="ord-shape">'+(o.calm?"Your first order":o.shape==="bulk"?"⛓ Bulk":"⇉ Spread")+'</span>'+
       '<span class="spacer"></span>'+
       (o.calm?'<span class="ord-clk">No clock on this one</span>'
         :'<span class="ord-clk'+(late?" late":"")+'">⏱ <span class="ord-t">'+mktClock(o.until)+'</span></span>')+'</div>';
    for(const k in o.need){
      const got=o.got[k]||0, need=o.need[k], done=got>=need;
      h+='<div class="ord-row'+(done?" done":"")+'">'+
         '<span class="ord-res">'+RES[k].em+' '+k+'</span>'+
         '<span class="ord-bar">'+ordBar(got,need)+'</span>'+
         '<span class="ord-n">'+got+'/'+need+(done?" ✅":"")+'</span></div>';
    }
    h+='<div class="ord-pay">🪙 '+o.reward+' on delivery</div>';
    /* one sentence, no <b> in it: the bold word cut it into three pieces,
       and "Deliver by" alone was translated as a deadline */
    h+='<div class="ord-how">Deliver by selling at the 🏪 market — whatever you sell counts towards the order automatically.</div>';
    if(!o.calm)h+='<div class="ord-tip">'+ordAdvice(o)+'</div>';
    h+='<button class="ord-go" id="ordCode">🧩 Open the code editor</button>';
    h+='</div>';
  }
  /* the same strip as Quests: the number, and under it what it counts —
     it was a line of small text floating in the middle of the sheet */
  h+='<div class="ord-stats"><div><b>'+filled+'</b><span>Orders filled</span></div>'+
     (best?'<div><b>'+Math.floor(best/60)+":"+("0"+(best%60)).slice(-2)+'</b><span>Best time</span></div>':'')+
     '</div>';
  /* This runs every second while the sheet is open. Rewriting it every
     time replaced the buttons under the finger: a press that began on one
     button and ended on its replacement was no click at all — half of all
     600ms presses on "Open the code editor" did nothing. Rewrite when
     something other than the clock changed; tick the clock in place. */
  const t=o&&!o.calm?mktClock(o.until):"";
  const shape=t?h.split('"ord-t">'+t+"<").join('"ord-t"><'):h;
  if(el._shape===shape){
    const c=el.querySelector(".ord-t"); if(c&&c.textContent!==t)c.textContent=t;
    return;
  }
  el._shape=shape;
  el.innerHTML=h;
  /* an empty board points at the one thing that fills it */
  const ga=$("ordToAcad");
  if(ga)ga.addEventListener("click",()=>{ ordersClose(); if(typeof academyStart==="function")academyStart(); });
  const go0=$("ordToCode");
  if(go0)go0.addEventListener("click",()=>{ ordersClose(); $("editor").classList.add("open"); if(typeof setTab==="function")setTab("blocks"); });
  const go=$("ordCode");
  if(go)go.addEventListener("click",()=>{
    ordersClose();
    $("editor").classList.add("open");
    if(typeof setTab==="function")setTab("blocks");
    if(typeof renderProgram==="function"){renderProgram();renderPy();}
  });
}

$("ordClose").addEventListener("click",ordersClose);
/* the ticker is the only place an order is visible from the world, so its
   order chip is the way in — a screen nothing opens is a screen nobody finds */
/* .tk-ord is the clock chip in the top bar, .tk-order the order row inside
   the price panel — two ways into the same sheet. The chip is its own button
   now rather than a region of the market handle, so this no longer has to
   win a race with that handle's listener; the capture phase stays because
   the panel row still sits inside the market's own click target. */
$("ticker").addEventListener("click",e=>{
  if(e.target.closest(".tk-ord")||e.target.closest(".tk-order")){
    e.stopPropagation();ordersOpen();
  }
},true);

// keep the sheet honest while it is open — the clock is ticking behind it
const _ordUpdateHud=window.updateHud;
window.updateHud=function(){
  const r=_ordUpdateHud.apply(this,arguments);
  try{ if($("orders").classList.contains("open"))renderOrders(); }catch(_){}
  return r;
};
