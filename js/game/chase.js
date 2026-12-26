"use strict";
/* =====================================================================
   Run, Rocky!: the other way down the cave, and code that is written on the way
   ---------------------------------------------------------------------
   The Deep (deep.js) is one robot and one program of "when, do", and nobody is in a
   hurry there. The owner played it: "really nice", and two things were missing, a
   reason to go deeper, and that a rule was written once and never touched again.
   "The player should have to write this code live, while the robot goes down,
   simple code, something to deal with every few seconds." He played a demo of that
   and had it put BESIDE the quiet way, not in its place. So the tower has two
   buttons (deep.js deepCardHTML), and this is what is behind the second.

   Rocky runs, and every few seconds something is in his way that no code knows
   yet. The player writes it while he is still on the way there. Behind him rolls
   Rolly, who only wants to play tag. Every fifty metres is a station, somebody new
   to meet and take along, and a place that looks like none before it.

   chase-gates.js   the gates, and the little programs that get through them
   chase-ask.js     the doors that ask what a code comes to
   chase-words.js   every word of it, in both languages
   chase.js         what the world keeps of it (here)
   chase-run.js     the way down: Rocky, Rolly, and what happens between them
   chase-things.js  what stands in the way, Rolly, and what Rocky wears
   chase-code.js    how code looks on a wall
   chase-scene.js   every frame of it
   chase-keys.js    the code that is written, and its keys
   chase-ui.js      the screen, its cards, and who lives where
   The rock and the creatures are the Deep's own (deep-art.js).

   The rules of the house, and why, are in CLAUDE.md, "Run, Rocky!": there is a
   clock, because he asked for one, and it is only ever inside a run. Nothing is
   lost, nobody is told off for staying away, and it is never sold.
   ===================================================================== */
const CHASE_LAYER=CC_GATES.LAYER;
/* its words: one of CHASE_TXT by name, or a pair of its own */
const chaseT=(k,...a)=>a.reduce((s,v,i)=>s.split("{"+i+"}").join(v),twL(typeof k==="string"?CHASE_TXT[k]:k));

/* ---------------- what there is to go down for ----------------
   Gems are the cave's own and buy nothing outside it. */
const CHASE_FRIENDS=CHASE_TXT.friends;                   // who waits at 50, 100, 150 … metres
const CHASE_COST=[0,150,500];                            // a friend made stronger: from its first level, from its second
const CHASE_GEMLV=[1,1,2,3];                             // what a gem is worth on each of the four levels
/* what each friend does, at none and at its three levels: slow Rolly down, gems
   worth more, be caught and go on, keep the last codes, light up what a code does,
   show what comes again (every other gate, every gate, and how many times), run
   faster, wake Rolly later, more places in a code. Every level gives something, and
   its line in chase-words.js (`p`) says what: gems are paid for it */
const CHASE_POWER={slow:[0,.08,.14,.2],gems:[1,2,3,4],saves:[0,1,2,3],bats:[0,1,2,3],see:[0,3,5,99],owl:[0,1,2,3],run:[0,.15,.25,.35],late:[0,1,2,3],room:[0,1,2,3]};
/* what Rocky can wear down there: his shell, the three tones of his helmet, what
   stands on it (chase-things.js), what he leaves behind him, and how many gems */
const CHASE_LOOKS=[
  {n:["Rocky","רוקי"],c:DEEP_RED,h:["#E77A12","#FF9B33","#FFBD68"],p:0},
  {n:["Ice","קרח"],c:"#6fd0ff",h:["#3b7fc4","#8adcff","#e6faff"],top:"ice",dust:["#ffffff","#bdf0ff","#7fd6ff"],p:100},
  {n:["Forest","יער"],c:"#86d95f",h:["#2f7736","#55b05a","#a9e38c"],top:"leaf",dust:["#8fdc6a","#4fae52","#d9f7a8"],p:250},
  {n:["Lava","לבה"],c:"#6b4a78",h:["#a8200c","#ff5a24","#ffc04a"],top:"fire",dust:["#ffd34d","#ff8a2b","#ff5a24"],p:500},
  {n:["Night","לילה"],c:"#6a72e8",h:["#26256b","#4b4fc0","#9aa2ff"],top:"moon",dust:["#fff3b0","#ffffff","#a9b0ff"],p:900},
  {n:["Rolly","רולי"],c:"#ffdca0",h:["#a84d16","#f0913a","#ffc65c"],top:"ears",dust:["#ffb9a3","#ffc65c","#fff6e0"],p:1500},
  {n:["Gold","זהב"],c:"#ffc93a",h:["#b87708","#ffd34d","#fff6c4"],top:"crown",dust:["#fff6c4","#ffd34d","#ffffff"],p:2400},
  {n:["Rainbow","קשת"],c:"#f7f1ff",h:["#b9a4f0","#f3ecff","#ffffff"],top:"bow",dust:["#ff6f9f","#ffb830","#ffe66b","#7fe28f","#7fc7ff","#c79bff"],p:4000}
];
/* …as the robot's painter takes it (robot-rig.js, `look`) */
for(const l of CHASE_LOOKS)l.rig={h:l.h,top:l.top?(g,on,X,Y,fx,ah)=>CC_THINGS.top(g,l.top,on,X,Y,fx,ah):null};
const CHASE_SECRET=10;                                   // the station where Rolly says what he wanted all along

/* ---------------- the record: player.chase ----------------
     v     1
     lv    how hard, 0 to 3, and `top` how deep it went on each, in metres
     gems  what he has of them
     fr    the friends he met, by their number, and how strong each is, 1 to 3
     team  the ones that come along, two at the most
     from  the station a way down begins at, 0 is the top
     seen  what he was told once
     runs  how many times he went down; secret  he knows what Rolly wanted
     look  what Rocky wears, `looks` everything he has
     i     1 he has seen the tower's two ways, 2 he has been inside
     c     how many of the friends have come up to live in the town */
const chaseKnown=()=>{const q=player.chase;return !isTable(q)||q.v==null||q.v===1;};
const CHASE_FAR=100000;
function chaseClean(q){
  const o=isTable(q)?q:{}, list=a=>Array.isArray(a)?a:[], num=(v,hi)=>{v=Math.floor(+v);return v>=0?Math.min(v,hi):0;};
  o.v=1;
  o.lv=[0,1,2,3].includes(o.lv)?o.lv:1;
  const top=list(o.top); o.top=[0,1,2,3].map(i=>num(top[i],CHASE_FAR));
  o.gems=num(o.gems,1e7);
  const fr={}; if(isTable(o.fr))for(let i=0;i<CHASE_FRIENDS.length;i++)if(num(o.fr[i],3))fr[i]=num(o.fr[i],3);
  o.fr=fr;
  o.team=list(o.team).filter((i,k,a)=>Number.isInteger(i)&&fr[i]&&a.indexOf(i)===k).slice(0,2);
  o.from=Number.isInteger(o.from)&&fr[o.from-1]?o.from:0;
  const seen={}; if(isTable(o.seen))for(const k of Object.keys(o.seen).slice(0,60))if(/^[a-z][a-z0-9_]{0,15}$/.test(k)&&o.seen[k])seen[k]=1;
  o.seen=seen;
  o.runs=num(o.runs,1e9); o.secret=o.secret?1:0;
  o.looks=[0].concat(list(o.looks).filter((i,k,a)=>i>0&&CHASE_LOOKS[i]&&a.indexOf(i)===k));
  o.look=o.looks.includes(o.look)?o.look:0;
  o.i=num(o.i,2); o.c=num(o.c,Object.keys(fr).length);
  return o;
}
/* A record this version cannot read (a later one made it) is left as it is, and
   the run is not offered: what is here then belongs to nobody. */
let chaseFor=null;
function chaseState(){
  const d=player.chase;
  if(d&&d===chaseFor)return d;
  if(!chaseKnown())return chaseClean(null);
  return chaseFor=player.chase=chaseClean(d);
}
/* it opens with the tower */
const chaseIsOpen=()=>chaseKnown()&&deepIsOpen();

/* ---------------- how far it went ---------------- */
const chaseMost=()=>Math.max(...chaseState().top);
const chaseMet=()=>Object.keys(chaseState().fr).map(Number).sort((a,b)=>a-b);
/* who is at station s: a friend's number, or -1 */
const chaseFriendAt=s=>s>=1&&s<=CHASE_FRIENDS.length?s-1:-1;
/* the next one to meet from `m` metres on: its station, which friend, how far, and
   how much of the last stretch is behind him. s 0 when he knows all of them */
function chaseNext(m){
  const d=chaseState();
  for(let s=1;s<=CHASE_SECRET;s++){const i=chaseFriendAt(s);if(s*CHASE_LAYER>m&&(i<0?!d.secret:!d.fr[i]))return {s,i,left:Math.ceil(s*CHASE_LAYER-m),q:clamp((m-(s-1)*CHASE_LAYER)/CHASE_LAYER,0,1)};}
  return {s:0,i:-1,left:0,q:1};
}
/* …in words: how it went (chase-ui.js), and the bar in the world */
function chaseNextSay(m){
  const n=chaseNext(m);
  return !n.s?"":n.i<0?chaseT("meetS",n.left):chaseT("meet",n.left,chaseT(CHASE_FRIENDS[n.i].n));
}
/* Kept as it happens: a phone that runs out of battery on the way loses nothing. */
function chaseReach(lv,m){const d=chaseState();m=Math.min(CHASE_FAR,Math.floor(m));if(m>d.top[lv])d.top[lv]=m;}
/* a station: one of the day's three stops (today.js), and a little XP the first
   time he is there on this level */
const CHASE_XP=15;
function chaseStation(lv,m){
  const first=m>chaseState().top[lv];
  chaseReach(lv,m);
  if(typeof todayStop==="function")todayStop("chase");
  if(first&&typeof addXP==="function")addXP(CHASE_XP);
  if(typeof saveSoon==="function")saveSoon();
  return first;
}

/* ---------------- what the town has of it ----------------
   The friends come up to live there, one line when they do, and walk its streets
   with whoever came up from the quiet way (deep.js deepFolkWho). */
const chaseWaits=()=>chaseIsOpen()&&chaseMet().length>chaseState().c;
/* they have come: who it was, the last one met */
function chaseCame(){
  const met=chaseMet(), f=CHASE_FRIENDS[met[met.length-1]];
  chaseState().c=met.length;
  return chaseT(f.f?"cameF":"came",chaseT(f.n));
}
/* those who have, the last one first, each by the creature it is (deep-art.js) */
const chaseFolk=()=>chaseIsOpen()?chaseMet().slice(0,chaseState().c).reverse().map(i=>CHASE_FRIENDS[i].l):[];
/* what Rocky wears, beside the tower too */
const chaseLook=()=>CHASE_LOOKS[chaseIsOpen()?chaseState().look:0];
