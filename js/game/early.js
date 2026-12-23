"use strict";
/* =====================================================================
   The first screen, before the game is there
   ---------------------------------------------------------------------
   On a slow line the first screen stands for seconds before the scripts that
   make it a game have all come. Two things were wrong in those seconds:

     - ▶ Play was green and a tap on it was a tap on nothing. The tap is
       kept now: the button says it was heard, and is pressed again once
       every script has run. The language switch does its work at once.
     - it was in English on a phone set to Hebrew, and turned over when the
       dictionary came, seconds later.

   A phone held sideways is asked to be turned from the first moment too (#turn):
   the page is where that card is, and here is who knows that it is up.

   And for somebody who comes back, the place of what is said under ▶ Play is
   kept from the start (.back, .in: css/art.css), so that the button is not
   pushed up under the finger when it arrives.

   Like oops.js before it, it leans on nothing but the page: it runs while
   the rest is still on its way. So the few words of that screen are here in
   both languages, and so are the two names in storage; test/web-start.js holds
   them all to what the game itself says.
   ===================================================================== */
(function(){
const root=document.documentElement, $=s=>document.querySelector(s), play=$("#playBtn");
const WORDS=[["#playBtn","▶ Play","▶ לשחק"],
  ["#splash .tag","Program robots. Build your world.","תכנת רובוטים. בנה את העולם שלך."],
  ["#splash .sp-priv a","Privacy policy","מדיניות פרטיות"],
  ["#turn b","Turn your phone","תסובב את הטלפון"],
  ["#turn span","Your robot is lying on its side.","הרובוט שלך שוכב על הצד."]];
const WAIT=["Starting…","כבר מתחילים…"], KEY="codecraft_lang";
try{
  if(localStorage.getItem("codecraft_save_v1"))$("#splash").classList.add("back");
  if(localStorage.getItem("codecraft_auth_v1"))$("#splash").classList.add("in");
}catch(_){}
/* the language it will be: what was picked, or the device's own (langDevice, save.js) */
function hebrew(){
  try{
    const v=localStorage.getItem(KEY);
    for(const l of v?[v]:navigator.languages||[navigator.language]){
      const p=String(l||"").toLowerCase().slice(0,2);
      if(p==="he"||p==="iw")return 1;
      if(p==="en")return 0;
    }
  }catch(_){}
  return 0;
}
let he=hebrew(), pick=null, tapped=false, ready=false;
function speak(){
  root.lang=he?"he":"en"; root.classList.toggle("he",!!he);       // as i18n.js will (on)
  for(const w of WORDS){ const e=$(w[0]); if(e)e.textContent=w[1+he]; }
  for(const b of document.querySelectorAll("#langPick button"))b.setAttribute("aria-pressed",String((b.dataset.l==="he")===!!he));
  if(tapped)play.textContent=WAIT[he];
}
speak();

/* Is the card up that asks to turn the phone (css/art.css, "held sideways")?
   Nothing is fitted to that shape, drawn or said while it is: what was on the
   screen has to be there, as it was, when the phone stands up again. The first
   listener there is for a page that changed its size, because the others ask.
   Asked of the page's own size, in the numbers of that rule, and never of the
   card: Safari may run this before its stylesheets are in, when every element
   shows, and a card that "was up" then left an upright phone with an empty sea
   for a world until it was turned (v287 to v289) */
const finger=matchMedia("(pointer:coarse)"), side=()=>{ const w=innerWidth, h=innerHeight;
  window.sideways=!!$("#turn")&&finger.matches&&h<=450&&w>=520&&w<=1040&&w*10>=h*17; };
addEventListener("resize",side); side();

addEventListener("click",e=>{
  const b=!ready&&e.target.closest&&e.target.closest("#playBtn,#langPick button"); if(!b)return;
  if(b===play){ tapped=true; b.classList.add("wait"); b.setAttribute("aria-busy","true"); b.textContent=WAIT[he]; return; }
  pick=b; he=b.dataset.l==="he"?1:0;
  try{localStorage.setItem(KEY,b.dataset.l);}catch(_){}            // the scripts that come find it picked
  speak();
},true);
/* every script has run, and after this event so has all they left for it */
document.addEventListener("DOMContentLoaded",()=>setTimeout(()=>{
  ready=true;
  if(tapped){ play.classList.remove("wait"); play.removeAttribute("aria-busy"); }
  if(!window.CC_ERR||!CC_ERR.booted)return;                        // a game that broke says so itself (oops.js)
  if(pick)pick.click();
  if(tapped)play.click();
},0));
})();
