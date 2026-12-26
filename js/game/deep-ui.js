"use strict";
/* =====================================================================
   The Deep: the screen
   ---------------------------------------------------------------------
   One column with the cave in it, seen from above and a little from the front,
   lit only where the robot is and where it has been. Over its foot one of two
   things: the PROGRAM while the robot stands (what it knows, ▶ and "＋ Rule"),
   or one line with the rule that is working now while it goes down. Three
   sheets rise over that: a rule being taught, the JOURNAL of what stood beside
   every opening, and the way down so far.

   A run is worked out whole before its first step (deepDescend, deep.js) and
   then played, a beat at a time. What was played before goes by: past four
   stations the robot rides the lift to the one before the change, and the rest
   runs (durOf). New ground is walked.

   Nothing here decides anything: which rule fits, where it stops and why are
   deepgen.js's; what is kept is deep.js's.

   It covers the screen as a building's room does (rooms.js): the world under it
   is not drawn (`#deep.full`), it opens as a circle out of the tower and closes
   back into it. Everybody who asks for `#room` asks for `#deep` as well.

   Its words are here in both languages, [English, Hebrew], and the page is
   marked `jb`: the dictionary keeps out of it (i18n.js SKIP_IN).
   ===================================================================== */
(function(){
const {W,SEG,LAYER,B}=CC_DEEP, A=CC_DEEPART, M=A.M;
const SHELL=DEEP_RED;                                        // Rocky's own (deep.js)

/* ---------------- words ---------------- */
const T={
  name:["The Deep","המעמקים"], close:["Close","לסגור"],
  home:["Under the town there is a cave, and nobody has seen the end of it. One robot, one program. How deep will it get?","מתחת לעיר יש מערה שאף אחד לא ראה את הסוף שלה. רובוט אחד, תוכנית אחת. כמה עמוק היא תגיע?"],
  homeGo:["Go down","לרדת למטה"], go:["Go down","לרדת"], stop:["Stop","לעצור"], fast:["Fast","מהר"],
  hi:["Hi, I'm Rocky! All I know is how to walk down.","היי, אני רוקי! אני יודע רק ללכת למטה."], hiSub:["Tap ▶ and we'll see how far that gets us.","לוחצים על ▶ ונראה כמה רחוק זה מספיק."],
  ready:["I know something new. Let's see how far it gets us!","למדתי משהו חדש. נראה כמה רחוק זה מספיק!"],
  stopped:["I stopped here.","עצרתי כאן."], stoppedSub:["▶ starts again from the top.","▶ מתחיל שוב מלמעלה."],
  prog:["Rocky's program","התוכנית של רוקי"], loop:["Again and again","שוב ושוב"], laws:["The laws you found","החוקים שגילית"], allLaws:["All the laws","כל החוקים"],
  when:["When","כאשר"], and:["and","וגם"], other:["Otherwise","אחרת"], always:["Always","תמיד"],
  rule:["Rule","כלל"], book:["Journal","היומן"],
  teach:["Teach me","ללמד אותי"], change:["Change the rule","לשנות את הכלל"], open:["Open the journal","לפתוח את היומן"], back:["Back to the town","חזרה לעיר"], undo:["Put it back","להחזיר אותו"],
  rec:["New record: {0} m","שיא חדש: {0} מטר"], at:["{0} m","{0} מטר"],
  rock:["A rock! Nobody taught me what to do about a rock.","סלע! אף אחד לא לימד אותי מה עושים עם סלע."],
  water:["Water! I can't swim.","מים! אני לא יודע לשחות."],
  wall:["A wall. I can't see an opening from here. Which way do we go?","קיר. לא רואים מכאן פתח. לאן הולכים?"],
  side:["I walked all the way to the wall, and the opening was not there.","הלכתי עד הקיר, והפתח לא היה כאן."], sideSub:["Maybe it is better to look for it, and not only walk to one side.","אולי כדאי לחפש ולא רק ללכת לצד אחד."],
  wallIn:["There is a wall here.","יש כאן קיר."],
  loopy:["Wait, I have been here before. I'm walking in circles.","רגע, כבר הייתי כאן. אני הולך במעגלים."],
  noTake:["There is nothing here to take.","אין כאן מה לקחת."],
  mineW:["I tried to mine, but this is water.","ניסיתי לחצוב, אבל אלה מים."], mineH:["This wall is too hard. The pickaxe just jumped off it.","הקיר הזה קשה מדי. המכוש רק קפץ ממנו."], mineN:["There is nothing here to mine.","אין כאן מה לחצוב."],
  brR:["I tried to build a bridge, but this is a rock.","ניסיתי לבנות גשר, אבל זה סלע."], brH:["A bridge does not help against a wall.","גשר לא יעזור מול קיר."], brN:["There is no water here.","אין כאן מים."],
  bat:["The battery ran out.","נגמרה הסוללה."], wrong:["{0} times I looked for the opening on the wrong side.","{0} פעמים חיפשתי פתח בצד הלא נכון."], look:["I looked around too much.","חיפשתי יותר מדי."],
  crys:["I walked past crystals and didn't know what to do with them.","עברתי ליד גבישים ולא ידעתי מה עושים איתם."],
  batSub:["I wrote down what stood beside every opening. Maybe there is a law here?","רשמתי מה היה ליד כל פתח. אולי יש כאן חוק?"],
  stn:["The next station is not built yet. Your robots still have to bring {0} things.","התחנה הבאה עוד לא נבנתה. הרובוטים בעיר צריכים להביא עוד {0} דברים."], stn1:["The next station is not built yet. Your robots still have to bring one thing.","התחנה הבאה עוד לא נבנתה. הרובוטים בעיר צריכים להביא עוד דבר אחד."],
  stnSub:["Wood, stone, vegetables, anything they bring counts. It builds itself.","עץ, אבן, ירקות, כל מה שהם מביאים נחשב. היא נבנית לבד."],
  stnUp:["The station is built! We can go on.","התחנה נבנתה! אפשר להמשיך."],
  far:["I got so deep that I have to rest here.","הגעתי כל כך עמוק שאני צריך לנוח כאן."],
  forgot:["All right, I forgot that rule.","בסדר, שכחתי את הכלל הזה."],
  first:["First station, {0} m","תחנה ראשונה, {0} מטר"], firstSub:["The robots of the town built it out of what they bring. The battery fills up here.","הרובוטים מהעיר בנו אותה ממה שהם מביאים. כאן הסוללה מתמלאת."],
  newLaw:["There is a new law here.","כאן יש חוק חדש."], comesUp:["{0}: it is coming up to live in the town!","{0} עולה לגור בעיר!"],
  what:["What to do?","מה לעשות?"], newRule:["New rule","כלל חדש"], then:["then","אז"], thenMem:["then remember","אז לזכור"], del:["Delete the rule","למחוק את הכלל"], pick:["First choose when.","קודם בוחרים מתי."],
  num:["The number","המספר"], less:["Smaller number","מספר קטן יותר"], more:["Bigger number","מספר גדול יותר"],
  bookOf:["Journal: {0}","היומן: {0}"], bookAsk:["What stood beside every opening, and which side it was on. What is the law?","מה היה ליד כל פתח, ולאיזה צד הוא פנה. מה החוק?"],
  bookAll:["Your rules explain every opening we have seen!","הכללים שלך מסבירים את כל הפתחים שראינו!"], bookSome:["Your rules explain {0} of {1}.","הכללים שלך מסבירים {0} מתוך {1}."],
  before:["before","הקודם"], teachRule:["Teach a rule","ללמד כלל"], hint:["Hint","רמז"], hint2:["Another hint","עוד רמז"],
  one:["One rule that is true here:","כלל אחד שנכון כאן:"], teachIt:["Teach it","ללמד אותו"], enough:["These are all the rules it takes. The others get in the way.","אלה כל הכללים שצריך. האחרים מפריעים."],
  opening:["Opening {0}","פתח {0}"], right:["it was on the right","הוא היה מימין"], left:["it was on the left","הוא היה משמאל"], yes:["your rules say so too","גם הכללים שלך אומרים את זה"], no:["your rules say the other side","הכללים שלך אומרים את הצד השני"],
  map:["The way down","הדרך למטה"], stand:["{0} stations stand","{0} תחנות עומדות"], stand1:["One station stands","תחנה אחת עומדת"], next:["The next one, at {0} m","הבאה, ב־{0} מטר"], move:["Move the tower","להזיז את המגדל"],
  best:["Deepest: {0} m","הכי עמוק: {0} מטר"], charge:["Battery {0}%","סוללה {0}%"], solved:["explained","מוסבר"], bookBtn:["its journal","היומן שלה"], none:["Rocky has not been down yet.","רוקי עוד לא ירד."]
};
const w=(k,...a)=>a.reduce((s,v,i)=>s.split("{"+i+"}").join(v),twL(T[k]));
/* what a rule can ask, and what it can do: its words and its picture, "@" for
   one of the cave's own (deep-art.js) */
const WHEN={
  rock:["Rock ahead","סלע בדרך","🪨"], water:["Water ahead","מים בדרך","💧"], wall:["Wall below","קיר למטה","@wall"], crystal:["Crystal beside me","גביש לידי","💎"],
  passed:["I came through an opening","עברתי פתח","@passed"], blue:["Blue mushroom","פטרייה כחולה","@blue"], red:["Red mushroom","פטרייה אדומה","@red"],
  lit:["Lamp on","פנס דולק","@lit"], dark:["Lamp off","פנס כבוי","@dark"], arrR:["Arrow right","חץ ימינה","@arrR"], arrL:["Arrow left","חץ שמאלה","@arrL"],
  big:["Number over #","מספר גדול מ־#"], small:["Number up to #","מספר עד #"], even:["Even number","מספר זוגי"], odd:["Odd number","מספר אי־זוגי"],
  more:["Bigger than the last number","מספר גדול מהקודם"], less:["Not bigger than the last number","מספר לא גדול מהקודם"], sum:["This + the last number over #","המספר ועוד הקודם מעל #"], sumle:["This + the last number up to #","המספר ועוד הקודם עד #"],
  lastR:["Last opening was right","הפתח הקודם היה מימין","@passed"], lastL:["Last opening was left","הפתח הקודם היה משמאל","@passed"], third:["Every third opening","כל פתח שלישי"], nthird:["Not a third opening","לא פתח שלישי"]
};
const DO={
  mine:["Mine","חצוב","⛏️","basic"], bridge:["Build a bridge","בנה גשר","🌉","basic"], search:["Find the opening","חפש פתח","🔍","smart"], take:["Take it","קח אותו","✊","basic"],
  right:["Go right","לך ימינה","➡️","basic"], left:["Go left","לך שמאלה","⬅️","basic"], down:["Go down","לך למטה","⬇️","basic"],
  sideR:["Opening is on the right","הפתח מימין","@goR","vars"], sideL:["Opening is on the left","הפתח משמאל","@goL","vars"], flip:["Opening is on the other side","הפתח בצד השני","@swap","vars"], same:["Same side again","הפתח שוב באותו צד","@same","vars"]
};
const NUMS={big:5,small:5,sum:9,sumle:9};                   // the ones that hold a number, and the one they start with
/* a number is shown as a plate, as it hangs in the cave: over five, two and four … */
const UP='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 15L15 5M8 4.6h7.4V12"/></svg>', DN='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 5L15 15M8 15.4h7.4V8"/></svg>';
const PLATE={big:k=>">"+k,small:k=>"≤"+k,even:()=>"2 4",odd:()=>"1 3",more:()=>UP,less:()=>DN,sum:k=>"+"+k,sumle:k=>"+"+k,third:()=>"3",nthird:()=>"1 2"};
/* a hint for each of the first eight laws: where to look, never what is there */
const HINTS=[
  ["Look at the colour of the mushroom, and at the arrow under it.","מסתכלים על הצבע של הפטרייה, ועל החץ שמתחתיה."],
  ["When does the sign tell the truth? Look at the lamp beside it.","מתי השלט אומר את האמת? מסתכלים על הפנס שלידו."],
  ["Don't look at the number itself. Is it a big one or a small one?","לא מסתכלים על המספר עצמו. הוא גדול או קטן?"],
  ["There are no signs here at all. Look at the order of the arrows.","כאן אין סימנים בכלל. מסתכלים על הסדר של החיצים."],
  ["The lamp doesn't say which way. It says if to go on as in the last opening.","הפנס לא אומר לאן. הוא אומר אם להמשיך כמו בפתח הקודם."],
  ["Compare every number with the one before it.","משווים כל מספר למספר שהיה לפניו."],
  ["One sign is not enough here. When is it right? Look for two things together.","סימן אחד לא מספיק כאן. מתי זה ימינה? מחפשים שני דברים ביחד."],
  ["No signs. Count the openings: one, two, three.","אין סימנים. סופרים את הפתחים: אחת, שתיים, שלוש."]
];
const HINT={same:["Two things matter here: {0} and {1}. One of them says if to believe the other.","שני דברים קובעים כאן: {0} ו{1}. אחד מהם אומר אם להאמין לשני."],
  both:["Two things matter here, together: {0} and {1}.","שני דברים קובעים כאן, ביחד: {0} ו{1}."],
  one:["Only one thing matters here: {0}.","רק דבר אחד קובע כאן: {0}."],
  if:["First look at {0}. It says what to look at next.","קודם מסתכלים על {0}. זה אומר על מה להסתכל אחר כך."]};
const PART={blue:["the mushroom","הפטרייה"],lit:["the lamp","הפנס"],arrow:["the arrow","החץ"],even:["an even or odd number","מספר זוגי או אי־זוגי"],last:["the side of the last opening","הצד של הפתח הקודם"],
  more:["the number next to the last one","המספר לעומת הקודם"],third:["counting the openings","הספירה של הפתחים"],big:["a big or small number","מספר גדול או קטן"],sum:["the number together with the last one","המספר ביחד עם הקודם"]};
/* what the first four layers gave the town */
const FINDS={1:["We found a hot spring! The town has a pool now.","מצאנו מעיין חם! עכשיו יש בעיר בריכה."],2:["Crystals that glow by themselves! They are the street lamps of the town now.","גבישים שמאירים לבד! עכשיו הם פנסי הרחוב של העיר."],
  3:["An old, old robot! It woke up, and it lives in the town now.","רובוט עתיק! הוא התעורר, ועכשיו הוא גר בעיר."],4:["A seed under the ice! A tree you have never seen grew from it in the town.","זרע מתחת לקרח! בעיר צמח ממנו עץ שלא ראית."]};
const foundIn=l=>FINDS[l]?twL(FINDS[l]):l>=DEEP_FOLK0?w("comesUp",twL(A.FOLK[A.kindOf(l)])):w("newLaw");

/* ---------------- small pieces of page ---------------- */
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");
const pic=(k,s)=>k[0]==="@"?'<img class="dp-pic" alt="" style="--s:'+s+'px" src="'+A.src(k.slice(1))+'">':'<i class="dp-em" aria-hidden="true" style="--s:'+s+'px">'+k+'</i>';
const split=c=>c.split(":");
const plate=(t,s,c)=>'<i class="dp-nm'+(s<22?"":s<28?" m":" l")+(c||"")+'" aria-hidden="true" style="--s:'+s+'px">'+t+'</i>';
const askPic=(c,s)=>{const [n,k]=split(c);return PLATE[n]?plate(PLATE[n](k),s,/third/.test(n)?" cnt":""):pic(WHEN[n][2],s);};
const askText=c=>{const [n,k]=split(c);return twL(WHEN[n]).replace("#",k);};
const askChip=c=>'<span class="dp-ask">'+askPic(c,20)+'<b>'+askText(c)+'</b></span>';
const doChip=d=>'<span class="dp-do c-'+DO[d][3]+'">'+pic(DO[d][2],20)+'<b>'+twL(DO[d])+'</b></span>';
const arrow=()=>'<i class="dp-ar" aria-hidden="true">'+(lang==="he"?"←":"→")+'</i>';
const and=()=>'<em>'+w("and")+'</em>';
const idOf=r=>deepState().r.indexOf(r);
const ruleHTML=(r,fresh)=>'<button type="button" class="dp-rule'+(fresh?" new":"")+'" data-r="'+idOf(r)+'"><span class="dp-when"><span>'+w("when")+'</span>'+r.w.map(askChip).join(and())+'</span>'+arrow()+doChip(r.d)+'</button>';
const baseHTML=n=>'<div class="dp-rule base"><span class="dp-when k0"><span>'+w(n?"other":"always")+'</span></span>'+arrow()+doChip("down")+'</div>';
const dig=n=>typeof hudNum==="function"?hudNum(n):String(n);
const $$=(q,r)=>[...(r||S.el).querySelectorAll(q)];
const snd=n=>{try{if(typeof sfx==="function")sfx(n);}catch(_){}};
const feel=k=>{if(typeof ccFeel==="function")ccFeel(k);};
const set=(e,h)=>{e.innerHTML=h;if(typeof wordsNow==="function")wordsNow();};

let S=null;                                                  // the open screen, and everything on it

/* =====================================================================
   The cave on its canvas
   ===================================================================== */
const SP=6, REACH=3.1, DS=4;                                 // dots to a tile of what was lit; how far it reaches; the dark is a quarter the size
/* soft discs of light, made once */
function disc(n,f){
  const c=document.createElement("canvas");c.width=c.height=n;const g=c.getContext("2d"),d=g.createImageData(n,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)d.data[(y*n+x)*4+3]=Math.max(0,Math.min(1,f((x+.5)/n*2-1,(y+.5)/n*2-1)))*255;
  g.putImageData(d,0,0);return c;
}
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
let DISC=null, CONE=null;
const GLOWS=new Map();
function glow(rgb){
  let c=GLOWS.get(rgb);if(c)return c;
  c=document.createElement("canvas");c.width=c.height=96;const g=c.getContext("2d"),r=g.createRadialGradient(48,48,0,48,48,48);
  r.addColorStop(0,"rgba("+rgb+",.9)");r.addColorStop(.35,"rgba("+rgb+",.35)");r.addColorStop(1,"rgba("+rgb+",0)");g.fillStyle=r;g.fillRect(0,0,96,96);
  GLOWS.set(rgb,c);return c;
}
/* the size of it all on this screen */
function size(){
  const b=S.app.getBoundingClientRect();
  S.VW=b.width;S.VH=b.height;S.T=S.VW/(W+2*M);S.D=Math.min(2.5,window.devicePixelRatio||1,1150/S.VW);
  S.cv.width=Math.round(S.VW*S.D);S.cv.height=Math.round(S.VH*S.D);
  S.dark.width=Math.ceil(S.VW/DS);S.dark.height=Math.ceil(S.VH/DS);
  fresh();
}
/* everything painted is painted again: another size, or a picture that came in */
function fresh(){
  for(const c of S.chunks.values())c.width=0;
  S.chunks.clear();S.pics.clear();S.top=null;
}
/* the stretches in view, painted once and the furthest let go */
const upOf=k=>[k<=S.built,k+1<=S.built].join();
function chunk(k){
  if(k<0)return null;
  let c=S.chunks.get(k);
  if(c&&c.up===upOf(k))return c;
  if(c)c.width=0;
  c=A.paint(S.C,k,S.T,S.D,S.built);S.chunks.set(k,c);
  if(S.chunks.size>4){const far=[...S.chunks.keys()].sort((a,b)=>Math.abs(b-k)-Math.abs(a-k))[0];S.chunks.get(far).width=0;S.chunks.delete(far);}
  return c;
}
const spr=(ch,s)=>{const k=ch+s;let c=S.pics.get(k);if(!c)S.pics.set(k,c=A.game(ch,s));return c;};

/* ---- where a light has been ----
   The cave stays half lit there, on every way down after it: everything along
   the straight way through what the player has seen, and wherever this run went. */
function litOf(k){
  let q=S.lit.get(k);if(q)return q;
  const c=document.createElement("canvas");c.width=(W+2)*SP;c.height=SEG*SP;
  q={k,g:c.getContext("2d"),c,on:new Set()};S.lit.set(k,q);
  if(S.lit.size>60){const far=[...S.lit.keys()].sort((a,b)=>Math.abs(b-k)-Math.abs(a-k))[0];S.lit.delete(far);}
  const best=deepState().best;
  for(let j=Math.max(0,k-1);j<=k+1;j++)if(j*SEG<=best)for(const p of way(j))if(p[1]<=best)dab(q,p[0],p[1]);
  const r=S.run;
  if(r){                                                     // the frames only ever go down: from the first in reach
    let a=0,b=r.i;const y=k*SEG-3;while(a<b){const m=(a+b)>>1;if(r.F[m].y<y)a=m+1;else b=m;}
    for(let i=Math.max(a,r.i0);i<=r.i&&r.F[i].y<=(k+1)*SEG+3;i++)dab(q,r.F[i].x,r.F[i].y);
  }
  return q;
}
function dab(q,x,y){
  const id=y*16+x, R=REACH*SP;if(q.on.has(id))return;q.on.add(id);
  q.g.drawImage(DISC,(x+1.5)*SP-R,(y+.6-q.k*SEG)*SP-R,R*2,R*2);
}
/* the straight way through a stretch, tile by tile */
function way(k){
  const s=S.C.seg(k), out=[];let x=s.gaps[0].from,y=k*SEG;out.push([x,y]);
  for(const g of s.gaps){
    while(y<g.y-1)out.push([x,++y]);
    while(x!==g.x){x+=x<g.x?1:-1;out.push([x,y]);}
    while(y<g.y+g.t-1)out.push([x,++y]);
  }
  return out;
}
function stamp(x,y){for(let k=Math.max(0,Math.floor((y-3)/SEG));k<=Math.floor((y+3)/SEG);k++)dab(litOf(k),x,y);}
function wasSeen(x,y){
  for(let j=-2;j<=2;j++){const k=Math.floor((y+j)/SEG);if(k<0)continue;const on=litOf(k).on;for(let i=-2;i<=2;i++)if(on.has((y+j)*16+x+i))return true;}
  return false;
}

/* =====================================================================
   A run, played
   ===================================================================== */
const DUR={step:172,mine:470,bridge:470,take:300,turn:90,station:700,unbuilt:460,bump:460,stuck:320,empty:700};
const same=(a,b)=>a.x===b.x&&a.y===b.y&&a.h===b.h&&(a.act?a.act.t:"")===(b.act?b.act.t:"");
/* the first beat at row y or below it: they only ever go down */
function beatAt(F,y){let a=0,b=F.length;while(a<b){const m=(a+b)>>1;if(F[m].y<y)a=m+1;else b=m;}return a;}
/* how long beat i takes. New ground is walked. What goes as it went before
   runs, all of it in two seconds or so. In between, after a change and over
   ground already seen, it sets off slowly, gets quicker and slows down again
   before the end, so that a change made far up is not half a minute's wait. */
function durOf(i){
  const r=S.run, a=r.F[i].act, d=DUR[a?a.t:"step"]||200;
  if(i<r.known)return Math.min(d,r.quick);
  if(i>=r.old)return S.fast?d*.3:d;
  const near=Math.min(i-r.known,Math.min(r.old,r.F.length)-i), q=near<40?.55:.55*(40/near)*(40/near);
  return Math.max(Math.min(d,7),d*Math.min(q,S.fast?.3:1));
}
const quickAt=i=>durOf(i)<60;
/* what the robot changed on its way, and at which beat */
function modsOf(F){
  const m=new Map();
  F.forEach((f,i)=>{
    const a=f.act;if(!a)return;
    if(a.t==="mine"&&!a.miss)m.set((f.x+a.dx)+","+(f.y+a.dy),[i,"."]);
    else if(a.t==="bridge"&&!a.miss)m.set((f.x+a.dx)+","+(f.y+a.dy),[i,"="]);
    else if(a.t==="take")m.set(a.x+","+a.y,[i,"."]);
    else if(S.C.cell(f.x,f.y)==="*"&&!m.has(f.x+","+f.y))m.set(f.x+","+f.y,[i,"."]);
  });
  return m;
}
function runOf(res,was){
  const F=res.frames;
  return {F,d:res,i:0,i0:0,u:0,known:0,quick:20,was,old:beatAt(F,was),mods:modsOf(F),layer:0};
}
function go(){
  if(!S||S.state==="run"||S.shut)return;
  const d=deepState(), old=S.run, from=S.me.y, c=d.c;
  shut(true);hideSay();
  const r=runOf(deepDescend(),d.best), F=r.F;
  /* what is known: as far as it goes the way the last one went. A program from
     before the page was opened: as far as the first layer whose rules changed */
  if(old){const n=Math.min(old.F.length,F.length);while(r.known<n&&same(old.F[r.known],F[r.known]))r.known++;r.known=Math.max(0,r.known-3);}
  else if(c>0)r.known=Math.max(0,Math.min(F.length,beatAt(F,c*LAYER))-3);
  /* …and four stations of it or more are left to the lift */
  const at=Math.floor((F[r.known]||F[F.length-1]).y/SEG), k0=S.calm?at:at>3?at-2:0;
  r.i0=k0?beatAt(F,k0*SEG):0;r.i=Math.min(F.length-1,r.i0+1);
  r.quick=Math.max(7,Math.min(70,2400/Math.max(1,r.known-r.i0)));
  r.layer=deepLayerOf(F[r.i0].y);
  S.run=r;S.state="run";S.el.dataset.s="run";S.parts=[];S.begun=false;
  S.me.clip=null;S.lit.clear();S.list.scrollTop=0;
  if(k0&&!S.calm&&Math.abs(from-k0*SEG)>60)S.ride={a:from,b:k0*SEG,t:0,ms:1050};
  else if(S.calm&&k0)S.dim=1;
  S.me.x=F[r.i0].x;S.me.y=F[r.i0].y;S.bot.face(2,true);
  snd(S.ride?"lift":"run");feel("commit");
  if(!S.ride&&(S.calm||Math.abs(from-S.me.y)>60))S.cam=aim();
  layout();nowRule(null);
  try{$$(".dp-stop")[0].focus({preventScroll:true});}catch(_){}
}
function begin(i){                                            // a beat starts
  const r=S.run;let f=r.F[i];
  /* the station it comes to was built while it walked: the way goes on */
  if(r.d.done.why==="station"&&i===r.F.length-1&&deepBuilt()>=r.d.done.k){
    const more=deepDescend();deepState().n--;
    if(more.frames.length>r.F.length){r.F=more.frames;r.d=more;r.old=beatAt(r.F,r.was);r.mods=modsOf(r.F);S.built=deepBuilt();f=r.F[i];}
  }
  const a=f.act||{t:"step"}, dur=durOf(i), quick=dur<60, me=S.me;
  S.bot.face(f.h);me.clip=null;
  if(!quick){
    const id=a.t==="mine"?"mine":a.t==="bridge"?"build":a.t==="take"?"collect":a.t==="bump"||a.t==="unbuilt"?"bump":a.t==="station"?"cheer":null;
    if(id)clip(id,dur);
  }
  if(f.rule>=0||f.fired.length)nowRule(f,quick);
  if(f.sign&&f.fired.length&&!quick){pop("💡",r.F[i-1]);snd("ta");}
}
const clip=(id,ms)=>{S.me.clip=id;S.me.ct0=S.clock;S.me.cd=ms;S.me.pu=0;};
function finish(i){                                           // and is over
  const r=S.run, f=r.F[i], a=f.act||{t:"step"}, quick=quickAt(i);
  stamp(f.x,f.y);
  if(a.t==="step"&&!quick&&!S.fast)snd("foot");
  if(a.t==="take"&&!quick)snd("gem");
  if(a.t==="station"){
    if(!quick)snd("done");
    if(f.y===SEG&&r.was<SEG)title("<p class=\"dp-sm\">"+w("first",SEG)+"</p><p>"+w("firstSub")+"</p>");
  }
  if(deepReach(f.y))newLayer(deepLayerOf(f.y));
}
function ended(){
  const r=S.run, why=r.d.done.why;
  S.state="stop";S.el.dataset.s="stop";$$(".dp-layer")[0].classList.remove("on");
  deepStopped(r.d);
  if(why==="battery"){clip("slump",1500);snd("tired");}
  else if(why==="loop"){clip("oops",1500);snd("miss");}
  else snd(why==="water"?"splash":why==="station"||why==="far"?"no":"bump");
  feel(r.d.depth>r.was?"success":"error");
  layout();drawPanel();
  const me=S;setTimeout(()=>{if(S===me&&S.state==="stop"&&S.run===r&&!S.sheet)tell(true);},why==="battery"?700:350);
}
/* Stop: it stays where it is, and that is where this way down ended */
function halt(){
  if(!S||S.state!=="run")return;
  const r=S.run;S.ride=null;
  r.i=Math.max(r.i0,r.i-(r.u<.5?1:0));r.u=1;
  r.F=r.F.slice(0,r.i+1);r.cut=true;S.state="stop";S.el.dataset.s="stop";S.me.clip=null;$$(".dp-layer")[0].classList.remove("on");
  S.me.x=r.F[r.i].x;S.me.y=r.F[r.i].y;
  snd("off");if(typeof saveSoon==="function")saveSoon();
  layout();drawPanel();say(w("stopped"),w("stoppedSub"));
  try{$$(".dp-go")[0].focus({preventScroll:true});}catch(_){}
}

/* =====================================================================
   A frame
   ===================================================================== */
function frame(t){
  if(!S)return;
  S.raf=requestAnimationFrame(frame);
  if(S.held)return;
  const dt=Math.min(60,Math.max(0,t-(S.last||t)));S.last=t;
  if(typeof sideways!=="undefined"&&sideways)return;
  tick(dt);
}
function tick(dt){
  S.clock+=dt;
  if(S.ride){S.ride.t+=dt;if(S.ride.t>=S.ride.ms){S.ride=null;S.cam=aim();S.dim=.6;snd("foot");}}
  else if(S.state==="run"){
    const r=S.run;
    if(!S.begun){S.begun=true;begin(r.i);}
    let left=dt;
    for(let n=0;n<400&&left>0;n++){
      const d=durOf(r.i), need=(1-r.u)*d;
      if(left<need){r.u+=left/d;break;}
      left-=need;r.u=0;finish(r.i);
      if(r.i>=r.F.length-1){r.i=r.F.length-1;r.u=1;ended();break;}
      r.i++;begin(r.i);
    }
  }else idle();
  paintAll(dt);
}
/* while the player reads: the next stretches are looked for, a little a frame,
   and the ones the robot will come to are painted before it does */
function idle(){
  const best=Math.floor(deepState().best/SEG);
  if(!S.C.has(best+2)){S.C.look(best+2,4);return;}
  if(S.state==="stop"&&S.clock>S.next){
    S.next=S.clock+240;
    const k=Math.max(0,Math.floor(S.me.y/SEG));
    for(const j of [k,k+1])if(!S.chunks.has(j)){chunk(j);return;}
  }
}
/* what the camera wants: the robot in the middle of the cave that is left between
   what is over it and what is under it */
function aim(){
  const {T,VH}=S, lim=VH-S.panelH-S.sayH;
  if(S.state==="home")return -7.6*T;
  return (S.me.y+.5)*T-(S.state==="run"?lim*.42:Math.max(lim*.5,Math.min(lim-T*.9,T*2+S.hudH)));
}
function paintAll(dt){
  const {g,T,VW,VH,D,me}=S, r=S.run;
  if(S.ride){ride();hud();return;}
  let sp=0;
  if(r){
    const a=r.F[Math.max(r.i0,r.i-1)], b=r.F[r.i], u=S.state==="run"?r.u:1, ox=me.x, oy=me.y;
    me.x=a.x+(b.x-a.x)*u;me.y=a.y+(b.y-a.y)*u;
    if(b.act&&b.act.t==="unbuilt")me.y=a.y+(b.y-a.y);
    sp=Math.hypot(me.x-ox,me.y-oy);if(sp<4)me.gp=(me.gp+sp/1.15)%1;
  }
  me.wb+=((sp>.001?1:0)-me.wb)*Math.min(1,dt/90);
  const k=1-Math.pow(S.state==="run"&&quickAt(r.i)?.985:.994,dt);
  S.cam+=(aim()-S.cam)*Math.min(1,k*1.4);
  g.setTransform(D,0,0,D,0,0);g.fillStyle="#0a0714";g.fillRect(0,0,VW,VH);
  g.save();g.translate(0,-S.cam);
  const y0=Math.floor(S.cam/T)-1, y1=Math.ceil((S.cam+VH)/T)+1;
  for(let q=Math.floor(y0/SEG);q<=Math.floor(y1/SEG);q++){const c=chunk(q);if(c)g.drawImage(c,0,q*SEG*T,VW,SEG*T+.7);}
  if(S.cam<0)sky();
  things(y0,y1);
  trail();
  robot(dt);
  dust(dt);
  g.restore();
  lights(y0,y1);
  if(S.dim>0){g.globalAlpha=Math.min(1,S.dim);g.fillStyle="#0a0714";g.fillRect(0,0,VW,VH);g.globalAlpha=1;S.dim-=dt/320;}
  hud();
}

/* ---- over the first station: the player's own town, and their own robots
   bringing what the stations are built of ---- */
const CREW=[["log",.2,3.9,1.15,1.9],["brick",10.4,7.2,1.3,1.2],["crate",-.9,3.5,1.05,5.6]];     // what, from where, to where, how fast, when
function sky(){
  const {g,T,VW,D}=S, found=deepLayerOf(deepState().best), town=VILLAGE.slice(0,villageCount()).map(q=>q.id).reverse(), sig=found+town.join();
  if(!S.top||S.top.sig!==sig||S.top.late&&!CC_TOWN.late(town)){
    if(S.top)S.top.width=0;
    S.top=A.surface(S.C,T,D,{found,town});S.top.sig=sig;S.top.late=CC_TOWN.late(town);
  }
  g.drawImage(S.top,0,-A.TOP*T,VW,A.TOP*T+.7);
  const G=-1.72*T, s=T*CC_RIG.UNIT*1.12, t=S.calm?0:S.clock;
  if(found>0&&!S.calm){g.fillStyle="#fff";for(let i=0;i<4;i++){const q=(t/2600+i/4)%1;g.globalAlpha=Math.sin(q*Math.PI)*.34;g.beginPath();g.ellipse((6.36+(i%2?.2:-.18)+Math.sin(t/800+i*2)*.07)*T,G-(.1+q*.9)*T,T*(.13+q*.14),T*(.1+q*.1),0,0,7);g.fill();}g.globalAlpha=1;}
  if(found>2){const P=CC_RIG.pose(Math.floor(t/2600)%4===1?"wave":"idle",(t/2600)%1,t,{fs:0,dir:2});P.bulb="run";CC_RIG.drawStill(g,9*T,G+T*.02,s,CC_RIG.DIRYAW[2],A.OLD,P,{t,glow:false,kind:"robo",wear:{}});}
  robots.slice(0,3).forEach((r,i)=>{
    const [item,from,to,sp,ph]=CREW[i], L=Math.abs(to-from)/sp, q=S.calm?L*.6:(t/1000+ph)%(L*2+1.6);
    const go=q<L, back=q>L+.8&&q<L*2+.8, u=go?q/L:back?1-(q-L-.8)/L:q<L+.8?1:0, dir=(go?to-from:from-to)>0?1:-1, on=go||back;
    const P=CC_RIG.pose(on?"walk":"idle",0,t*(on?sp*.72:1)+ph*300,{fs:on?dir:0,dir:on?(dir>0?1:3):2});
    if(go||(!back&&q<L+.4))P.carry=item;
    P.bulb="run";CC_RIG.drawStill(g,(from+(to-from)*u)*T,G+T*.02,s,on?CC_RIG.DIRYAW[dir>0?1:3]:CC_RIG.DIRYAW[2],safeColor(r.color),P,{t,glow:false,kind:r.kind,wear:{hat:r.hat,outfit:r.outfit,shoes:r.shoes}});
  });
}
/* what a tile is by now: what this run did to it, once it did */
function modOf(x,y){const r=S.run, m=r&&r.mods.get(x+","+y);return m&&(r.i>m[0]||(r.i===m[0]&&(r.u>.5||S.state!=="run")))?m[1]:null;}
function shade(x,y,r){const {g,T}=S;g.fillStyle="rgba(10,4,20,.4)";g.beginPath();g.ellipse(x+T*.06,y,r,r*.36,0,0,7);g.fill();}
function things(y0,y1){
  const {g,T,C,clock}=S, t=S.calm?0:clock;
  for(let y=Math.max(0,y0);y<=y1;y++)for(let x=0;x<W;x++){
    const ch=C.cell(x,y);if(ch==="#"||ch===".")continue;
    const X=(x+M+.5)*T, Y=(y+.5)*T, m=modOf(x,y);
    if(ch==="~"){
      if(!m){const p=t/900+x*1.7+y;g.strokeStyle="rgba(214,250,255,.5)";g.lineWidth=T*.045;g.lineCap="round";
        for(let i=0;i<2;i++){const q=(p+i*.5)%1, h=(i?.16:-.12)*T;g.globalAlpha=Math.sin(q*Math.PI)*.7;g.beginPath();g.moveTo(X-T*.26+q*T*.22,Y+h);g.quadraticCurveTo(X-T*.06+q*T*.22,Y+h-T*.07,X+T*.14+q*T*.22,Y+h);g.stroke();}g.globalAlpha=1;}
      else{g.fillStyle="rgba(4,20,40,.45)";g.fillRect(X-T*.46,Y-T*.42,T*.96,T*.98);
        for(let i=0;i<4;i++){g.fillStyle=i%2?"#a87342":"#c08a54";A.rr(g,X-T*.46,Y-T*.5+i*T*.25,T*.92,T*.225,T*.05);g.fill();g.fillStyle="rgba(255,230,180,.35)";g.fillRect(X-T*.43,Y-T*.49+i*T*.25,T*.86,T*.04);}}
    }else if(ch==="o"){
      if(!m){const s=spr("🪨",Math.round(T*1.02));shade(X,Y+T*.24,T*.42);if(s)g.drawImage(s,X-s.lw/2,Y-s.lw/2-T*.08,s.lw,s.lw);}
      else{g.fillStyle="rgba(230,225,240,.55)";for(let i=0;i<4;i++){g.beginPath();g.ellipse(X+(A.h2(x,y,i)-.5)*T*.7,Y+(A.h2(x,y,i+5)-.3)*T*.5,T*.07,T*.05,0,0,7);g.fill();}}
    }else if(ch==="*"&&!m){const s=spr("💎",Math.round(T*.86)), b=Math.sin(t/420+x)*T*.03;shade(X,Y+T*.26,T*.3);if(s)g.drawImage(s,X-s.lw/2,Y-s.lw/2-T*.08+b,s.lw,s.lw);}
  }
}
/* where it has walked since the last station */
function trail(){
  const r=S.run, {g,T}=S;if(!r)return;
  let a=r.i;while(a>r.i0&&!(r.F[a].act&&r.F[a].act.t==="station"))a--;
  g.fillStyle="rgba(255,236,190,.5)";
  const n=new Map();
  for(let i=a;i<r.i;i++){
    const f=r.F[i], q=r.F[i+1];if(q&&q.x===f.x&&q.y===f.y)continue;
    const k=f.x+","+f.y, c=n.get(k)||0;n.set(k,c+1);
    const o=c?.16*T*(c%2?1:-1):0;g.beginPath();g.ellipse((f.x+M+.5)*T+o*.6,(f.y+.72)*T+o*.6,T*.06,T*.045,0,0,7);g.fill();
  }
}
function robot(dt){
  const {g,T,me,bot,clock}=S, r=S.run, run=S.state==="run";
  const x=(me.x+M+.5)*T, y=(me.y+.5+CC_RIG.FOOT)*T, s=T*CC_RIG.UNIT*1.34, c={fs:bot.dir===1?1:bot.dir===3?-1:0,dir:bot.dir,turn:1};
  let P,key,dx=0,dy=0;
  if(me.clip){
    const u=(clock-me.ct0)/me.cd;
    if(u>=1&&run)me.clip=null;
    else{
      P=CC_RIG.pose(me.clip,Math.min(1,u),clock-me.ct0,c);key=me.clip;
      if(me.clip==="bump"){const k=CC_RIG.nudge(Math.min(1,u))*T;dx=c.fs*k;dy=(bot.dir===2?1:bot.dir===0?-1:0)*k;}
      if(u>=1&&!run&&me.clip!=="slump")me.clip=null;
    }
  }
  if(!P){
    if(me.wb>.05){const q=run&&quickAt(r.i);P=CC_RIG.pose(q?"run":"walk",0,me.gp*(q?420:620),c);if(me.wb<.98)P=CC_RIG.mix(CC_RIG.pose("idle",0,clock,c),P,me.wb);key="walk";}
    else{P=CC_RIG.pose(!run&&r&&!r.cut&&r.d.done.why==="battery"?"tired":"idle",0,S.calm?0:clock,c);key="idle";}
    if(run)P.bulb="run";
  }
  P.energy=r?r.F[r.i].bat/B:1;
  bot.update(dt,P);bot.draw(g,bot.blend(P,key,dt),x+dx,y+dy,s,{t:clock,glow:false,kind:"rocky",wear:{}});
  /* the tool meets the stone */
  if(me.clip==="mine"||me.clip==="build"){
    const u=(clock-me.ct0)/me.cd;
    for(const e of CC_RIG.events(me.clip,me.pu||0,u))if(e==="hit"||e==="tap"||e==="place"){
      spark(x+c.fs*T*.6,y+(bot.dir===2?T*.7:0),me.clip==="mine"?["#ffe27a","#fff","#b9c0d6"]:["#e0b47e","#fff0cf"],7);snd(me.clip==="mine"?"mine":"build");}
    me.pu=u>=1?0:u;
  }
}
function spark(x,y,cols,n){if(S.calm)return;for(let i=0;i<n;i++)S.parts.push({x,y,vx:(Math.random()-.5)*170,vy:-50-Math.random()*110,c:cols[i%cols.length],t:0,l:.35+Math.random()*.35,s:1.3+Math.random()*1.7});}
function pop(ch,f){S.parts.push({pop:ch,x:(f.x+M+.5)*S.T,y:(f.y-.6)*S.T,vx:0,vy:-30,t:0,l:.9});}
function dust(dt){
  const {g,T,me,parts}=S, d=dt/1000;
  for(let i=parts.length-1;i>=0;i--){
    const p=parts[i];p.t+=d;if(p.t>p.l){parts.splice(i,1);continue;}
    if(!p.pop)p.vy+=420*d;p.x+=p.vx*d;p.y+=p.vy*d;g.globalAlpha=1-p.t/p.l;
    if(p.pop){const s=spr(p.pop,Math.round(T*.62));if(s)g.drawImage(s,p.x-s.lw/2,p.y-s.lw/2,s.lw,s.lw);}
    else{g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.s,0,7);g.fill();}
  }
  g.globalAlpha=1;
  if(S.calm)return;
  g.fillStyle="#fff1cf";
  for(const m of S.motes){const a=m.a+S.clock/9000;
    g.globalAlpha=.16+.16*Math.sin(S.clock/700+m.p*3);g.beginPath();g.arc((me.x+M+.5)*T+Math.cos(a)*m.r*T,(me.y+.4)*T+Math.sin(a*1.3+m.p)*m.r*T*.8,T*.03,0,7);g.fill();}
  g.globalAlpha=1;
}
/* the dark, with holes in it: what was lit before, what shines by itself once it
   was seen, and the lamp on the helmet. Then a little colour round each. */
function lights(y0,y1){
  const {g,dg,dark,T,VW,VH,D,me,cam,C}=S, r=S.run, cx=(me.x+M+.5)*T, cy=(me.y+.45)*T-cam, k=1/DS;
  dg.setTransform(1,0,0,1,0,0);dg.globalCompositeOperation="source-over";dg.globalAlpha=1;dg.clearRect(0,0,dark.width,dark.height);
  dg.fillStyle="rgb(6,4,16)";dg.globalAlpha=.982;dg.fillRect(0,0,dark.width,dark.height);
  dg.setTransform(k,0,0,k,0,0);dg.globalCompositeOperation="destination-out";
  dg.globalAlpha=S.state==="run"?.46:.62;
  const q0=Math.max(0,Math.floor(y0/SEG)), q1=Math.floor(y1/SEG);
  for(let q=q0;q<=q1;q++)dg.drawImage(litOf(q).c,(M-1)*T,q*SEG*T-cam,(W+2)*T,SEG*T);
  const lit=(x,y,r,a)=>{dg.globalAlpha=a;dg.drawImage(DISC,x-r,y-r,r*2,r*2);}, G=[];
  for(let q=q0;q<=q1;q++){
    const s=C.seg(q), lx=A.liftAt(C,q);
    if(q<=S.built&&(q===0||wasSeen(lx,q*SEG)||wasSeen(s.gaps[0].from,q*SEG))){lit((lx+M+.5)*T,(q*SEG+.5)*T-cam,T*3.4,.95);G.push([(lx+M+.5)*T,(q*SEG+.1)*T-cam,T*1.9,"255,190,100",.5]);}
    for(const p of s.gaps){
      if(!p.sign||!wasSeen(p.land.x,p.land.y))continue;
      for(const o of A.signSpots(p)){
        const X=(o.x+M+.5)*T, Y=(o.y-.38)*T-cam, col=o.i==="blue"?"90,190,255":o.i==="red"?"255,90,110":o.i==="lit"?"255,206,110":o.i==="num"?"130,255,215":null;
        lit(X,Y,T*(col?1.05:.75),col?.85:.6);if(col)G.push([X,Y,T*(o.i==="lit"?1.5:1),col,.42]);
      }
    }
  }
  for(let y=Math.max(0,y0);y<=y1;y++)for(let x=0;x<W;x++)if(C.cell(x,y)==="*"&&!modOf(x,y)&&wasSeen(x,y)){lit((x+M+.5)*T,(y+.4)*T-cam,T*1.1,.8);G.push([(x+M+.5)*T,(y+.4)*T-cam,T,"140,215,255",.4]);}
  if(cam<T){dg.globalAlpha=1;dg.fillRect(0,-20*T-cam,VW+9,18.4*T);lit(VW/2,-1.6*T-cam,T*6,.9);lit((4+M+.5)*T,-.4*T-cam,T*3.4,1);}
  const low=r&&r.F[r.i].bat<B*.15?.8:1, fl=(S.calm?1:1+.02*Math.sin(S.clock/90)+.015*Math.sin(S.clock/37))*low;
  lit(cx,cy,T*2.7*fl,1);
  dg.save();dg.translate(cx,cy-T*.25);dg.rotate(-(S.bot.yaw||0));dg.globalAlpha=1;const L=T*5.2*fl;dg.drawImage(CONE,-L,-L,L*2,L*2);dg.restore();
  g.setTransform(D,0,0,D,0,0);g.imageSmoothingEnabled=true;g.drawImage(dark,0,0,VW,VH);
  g.globalCompositeOperation="screen";
  for(const [x,y,r,c,a] of G){g.globalAlpha=a*(S.calm?1:.92+.08*Math.sin(S.clock/300+x));g.drawImage(glow(c),x-r,y-r,r*2,r*2);}
  g.globalAlpha=.3*low;g.drawImage(glow("255,214,150"),cx-T*3,cy-T*3,T*6,T*6);
  g.globalCompositeOperation="source-over";g.globalAlpha=1;
}
/* ---- the lift ----
   To the station before the change, when that is a long way: the shaft goes by,
   and Rocky stands in it. */
function rideAt(){const r=S.ride, u=Math.min(1,r.t/r.ms), e=u<.5?2*u*u:1-2*(1-u)*(1-u);return {u,e,y:r.a+(r.b-r.a)*e};}
function ride(){
  const {g,T,VW,VH,D}=S, {u,e,y}=rideAt(), L=A.look(Math.max(0,deepLayerOf(y))), dn=S.ride.b>=S.ride.a?1:-1, off=e*VH*5*dn, mid=VW/2, hw=T*2.1, cy=VH*.44;
  g.setTransform(D,0,0,D,0,0);
  g.fillStyle=L.wall[0];g.fillRect(0,0,VW,VH);
  /* the rock on both sides, blurred by the speed, and the shaft */
  const v=1+Math.sin(u*Math.PI)*5;
  g.fillStyle=L.wall[1];
  for(let i=0;i<26;i++){const h=T*(.3+A.h2(i,1,4)*.5)*v, p=((A.h2(i,2,4)*(VH+400)-off*(.8+A.h2(i,3,4)*.4))%(VH+400)+VH+400)%(VH+400)-200, x=A.h2(i,4,4)<.5?A.h2(i,5,4)*(mid-hw):mid+hw+A.h2(i,5,4)*(mid-hw);g.globalAlpha=.7;g.beginPath();g.ellipse(x,p,T*(.3+A.h2(i,6,4)*.6),h,0,0,7);g.fill();}
  g.globalAlpha=1;
  const q=g.createLinearGradient(mid-hw,0,mid+hw,0);q.addColorStop(0,"#120b14");q.addColorStop(.5,"#2c1f2c");q.addColorStop(1,"#120b14");g.fillStyle=q;g.fillRect(mid-hw,0,hw*2,VH);
  const step=T*3.2, o=((-off)%step+step)%step;
  for(let p=o-step*1.5;p<VH+step;p+=step){
    g.fillStyle="#4d2f1a";g.fillRect(mid-hw,p,hw*2,T*.26*Math.min(3,v));g.fillStyle="rgba(255,214,160,.28)";g.fillRect(mid-hw,p,hw*2,T*.05);
    const s=Math.round((p+off)/step)&1?1:-1, X=mid+s*hw*.86, Y=p+T*.9;
    g.globalCompositeOperation="screen";g.globalAlpha=.8;g.drawImage(glow("255,200,110"),X-T*1.5,Y-T*1.5*v*.5,T*3,T*3*v*.5);g.globalCompositeOperation="source-over";g.globalAlpha=1;
  }
  g.fillStyle="#7a4a26";for(const s of [-1,1])g.fillRect(mid+s*hw-(s>0?T*.24:0),0,T*.24,VH);
  /* the cabin */
  const sway=S.calm?0:Math.sin(S.clock/60)*.8*Math.sin(u*Math.PI), w2=T*1.25, top=cy-T*2.1;
  g.save();g.translate(sway,0);
  g.strokeStyle="#c9a06a";g.lineWidth=T*.07;for(const s of [-.3,.3]){g.beginPath();g.moveTo(mid+s*T,0);g.lineTo(mid+s*T,top);g.stroke();}
  g.globalCompositeOperation="screen";g.globalAlpha=.75;g.drawImage(glow("255,206,130"),mid-T*3.4,cy-T*3.8,T*6.8,T*6.8);g.globalCompositeOperation="source-over";g.globalAlpha=1;
  g.fillStyle="#3c2417";A.rr(g,mid-w2,top,w2*2,T*3,T*.22);g.fill();
  const b=g.createLinearGradient(0,top,0,cy+T*.8);b.addColorStop(0,"#ffe6ae");b.addColorStop(1,"#c98440");g.fillStyle=b;A.rr(g,mid-w2+T*.16,top+T*.3,w2*2-T*.32,T*2.4,T*.12);g.fill();
  const P=CC_RIG.pose("idle",0,S.calm?0:S.clock,{fs:0,dir:2});P.bulb="run";CC_RIG.drawStill(g,mid,cy+T*.72,T*CC_RIG.UNIT*1.7,CC_RIG.DIRYAW[2],SHELL,P,{t:S.clock,glow:false,kind:"rocky",wear:{}});
  g.fillStyle="#8c5a33";A.rr(g,mid-w2-T*.08,top-T*.1,w2*2+T*.16,T*.4,T*.12);g.fill();g.fillStyle="#d7a06a";A.rr(g,mid-w2-T*.08,top-T*.1,w2*2+T*.16,T*.12,T*.06);g.fill();
  g.fillStyle="#8c5a33";A.rr(g,mid-w2-T*.05,cy+T*.7,w2*2+T*.1,T*.34,T*.1);g.fill();
  g.strokeStyle="#6d4527";g.lineWidth=T*.09;for(const s of [-1,1]){g.beginPath();g.moveTo(mid+s*(w2-T*.12),top+T*.2);g.lineTo(mid+s*(w2-T*.12),cy+T*.8);g.stroke();}
  g.restore();
  const a=u<.14?1-u/.14:u>.9?(u-.9)/.1:0;if(a>0){g.globalAlpha=a;g.fillStyle="#0a0714";g.fillRect(0,0,VW,VH);g.globalAlpha=1;}
}

/* =====================================================================
   What is over the cave
   ===================================================================== */
function hud(){
  const r=S.run, y=S.ride?Math.round(rideAt().y):r?r.F[S.state==="run"?Math.max(r.i0,r.i-1):r.i].y:0, b=r&&!S.ride?Math.round(r.F[r.i].bat/B*100):100, best=deepState().best, sig=[y,best,b].join();
  if(sig===S.hudWas)return;S.hudWas=sig;
  const H=S.hud, l=deepLayerOf(y);
  H.depth.textContent=dig(y);H.best.textContent=dig(best);H.where.textContent=A.layerName(l);
  H.bat.style.setProperty("--b",b/100);H.bat.className="dp-bat"+(b<20?" low":b<45?" mid":"");
  /* read out when it is asked for, not at every step */
  if(S.state!=="run"){H.gauge.setAttribute("aria-label",w("charge",b)+". "+w("best",dig(best)));H.mid.setAttribute("aria-label",A.metres(y)+", "+A.layerName(l)+". "+w("map"));}
}
/* the rule at work, under a run: an opening's law stays till the next one. Where
   it goes too fast to read, the law of the layer it goes through */
const miniLaw=q=>q.map(r=>'<i>'+r.w.map(c=>askPic(c,20)).join("")+pic(DO[r.d][2],18)+'</i>').join("");
function nowRule(f,quick){
  const box=S.now;
  if(!f||quick){
    const l=f?deepLayerOf(f.y):deepLayerOf(S.run.F[S.run.i0].y), k="l"+l;if(box.dataset.k===k)return;box.dataset.k=k;
    set(box,'<div class="dp-lawrow">'+A.dot(l)+'<b>'+A.layerName(l)+'</b><span class="dp-mini">'+miniLaw(deepMem(l))+'</span></div>');return;
  }
  const L=S.run.P||(S.run.P=deepProgram()), mem=f.fired.map(i=>L[i]).filter(Boolean), hit=mem.length?mem[mem.length-1]:L[f.rule];if(!hit)return;
  const k=hit.r?String(idOf(hit.r)):"-";if(box.dataset.k===k)return;box.dataset.k=k;
  set(box,!hit.r?baseHTML(1).replace(" base",""):'<div class="dp-rule"><span class="dp-when"><span>'+w("when")+'</span>'+(hit.r.w.length<2?askChip(hit.r.w[0]):hit.r.w.map(c=>'<span class="dp-ask">'+askPic(c,24)+'</span>').join(and()))+'</span>'+arrow()+doChip(hit.r.d)+'</div>');
}
/* what it knows: what it does, and the laws of the last layers. The older ones
   work on and are on the way down (openMap) */
const SHOWN=3;
function drawPanel(fresh){
  const act=deepAct(), mem=deepMem(), L=[...new Set(mem.map(r=>r.l))].sort((a,b)=>b-a);
  let h='<div class="dp-sec"><span class="dp-pill loop">'+pic("♾️",16)+w("loop")+'</span></div>'+act.map(r=>ruleHTML(r,r===fresh)).join("")+baseHTML(act.length);
  if(L.length)h+='<div class="dp-sec"><span class="dp-pill law">'+pic("📖",16)+w("laws")+'</span></div>';
  L.slice(0,SHOWN).forEach((l,i)=>{
    const q=mem.filter(r=>r.l===l);
    h+='<button type="button" class="dp-lawrow" data-j="'+l+'" aria-label="'+esc(w("bookOf",A.layerName(l)))+'">'+A.dot(l)+'<b>'+A.layerName(l)+'</b><span class="dp-mini">'+(i?miniLaw(q):"")+'</span></button>'+(i?"":q.map(r=>ruleHTML(r,r===fresh)).join(""));
  });
  if(L.length>SHOWN)h+='<button type="button" class="dp-lawrow all" data-map="1"><b>'+w("allLaws")+'</b><span class="dp-n">'+L.length+'</span></button>';
  const box=S.list, top=box.scrollTop;set(box,h);box.scrollTop=top;
  const here=deepOpenings(deepLayerOf(deepState().best)).length, any=deepLayers().length;
  S.bookBtn.hidden=!any;S.bookN.textContent=here;S.bookN.hidden=!here;
  S.addBtn.hidden=!deepMet("rock");                            // a rule about what, before it met anything? ▶ is all there is to do
  goReady();
  if(fresh){const e=box.querySelector(".new");if(e)box.scrollTop=Math.max(0,e.offsetTop-box.offsetTop-box.clientHeight/2+e.offsetHeight/2);}
}
/* ▶ is lit when it would do something: a program that never ran, one that
   changed, or a station that stands now where there was none */
const isNew=()=>{const d=deepState();return !S.run||S.run.cut||d.q!==deepHash()||stationUp();};
const stationUp=()=>{const r=S.run;return !!(r&&!r.cut&&r.d.done.why==="station"&&deepBuilt()>=r.d.done.k);};
function goReady(){for(const b of $$(".dp-go"))b.classList.toggle("quiet",!isNew()&&b!==S.bookGo);}
function layout(){
  S.panelH=S.state==="home"?0:(S.state==="run"?S.bar:S.panel).offsetHeight;
  S.app.style.setProperty("--ph",S.panel.offsetHeight+"px");
  S.hudH=S.hud.box.offsetTop+S.hud.box.offsetHeight;
}
/* ---- what the robot says ---- */
function say(txt,sub,btn,fn,rec){
  const b=S.say;
  set(b,(rec?'<b class="dp-rec">'+rec+'</b>':"")+'<p>'+txt+'</p>'+(sub?'<small>'+sub+'</small>':"")+(btn?'<button type="button" class="dp-say-go">'+btn+'</button>':""));
  b.hidden=false;b.classList.remove("in");void b.offsetWidth;b.classList.add("in");
  if(btn)b.querySelector("button").addEventListener("click",()=>{snd("tap");fn();});
  S.sayH=b.offsetHeight+18;
  b.style.setProperty("--tail",Math.max(28,Math.min(S.VW-60,(S.me.x+M+.5)*S.T-16))+"px");
}
function hideSay(){S.say.hidden=true;S.sayH=0;S.told=null;}
/* why it stopped, and what a tap would do about it. `now`: it just did */
function tell(now){
  const r=S.run;
  if(!r||r.cut){say(w("ready"));return;}
  const d=r.d, e=d.done, R=d.R, l=deepLayerOf(d.depth), rec=now&&d.depth>r.was?w("rec",dig(d.depth)):"";
  const act=deepAct(), of=k=>act.find(q=>q.w.includes(k)), S1=(t,sub,btn,fn)=>say(w(t),sub&&w(sub),btn&&w(btn),fn,rec);
  if(e.why==="rock"||e.why==="water")return S1(e.why,"","teach",()=>teach([e.why]));
  if(e.why==="wall"){
    const q=of("wall"), by=act.find(r=>r.d===e.act);
    if(!q&&!by)return S1("wall","","teach",()=>teach(["wall"]));
    const c=by||q;return e.act==="right"||e.act==="left"?S1("side","sideSub","change",()=>teach(c.w.slice(),c)):S1(q?"wallIn":"wall","","change",()=>teach(c.w.slice(),c));
  }
  if(e.why==="loop"){
    const L=deepProgram(), q=[...r.F].reverse().map(f=>L[f.rule]&&L[f.rule].r).find(r=>r&&(r.d==="left"||r.d==="right"))||act[0];
    return S1("loopy","",q&&"change",()=>teach(q.w.slice(),q));
  }
  if(e.why==="useless"){
    const q=act.find(r=>r.d===e.act), t=e.act==="take"?"noTake":e.act==="mine"?(e.ch==="~"?"mineW":e.ch==="#"?"mineH":"mineN"):(e.ch==="o"?"brR":e.ch==="#"?"brH":"brN");
    return S1(t,"",q&&"change",()=>teach(q.w.slice(),q));
  }
  if(e.why==="station"){
    const n=deepShort(e.k);S.told={k:e.k,n};
    if(!n)return S1("stnUp");
    return say(n===1?w("stn1"):w("stn",dig(n)),w("stnSub"),w("back"),()=>hide(),rec);
  }
  if(e.why==="battery"){
    const wrong=R.log.filter(q=>q.wrong&&deepLayerOf(q.g.land.y)===l).length, miss=R.missed>R.crystals&&!of("crystal");
    if(miss&&(wrong<3||!deepOpenings(l).length))return say(w("bat")+" "+w("crys"),"",w("teach"),()=>teach(["crystal"]),rec);
    const at=deepOpenings(l).length?l:l-1;
    return say(w("bat")+" "+(wrong>1?w("wrong",wrong):w("look")),w("batSub"),w("open"),()=>openBook(at),rec);
  }
  S1("far");
}
/* the town goes on working while the robot waits for a station (deep.js, twice a
   second): how many are missing goes down, and then it can go on */
window.deepLive=function(){
  if(!S||S.shut)return;
  const b=deepBuilt();
  if(b!==S.built){S.built=b;goReady();if(S.sheet==="map")drawMap();}
  if(S.state==="stop"&&S.told&&!S.say.hidden){const n=deepShort(S.told.k);if(n!==S.told.n){const up=!n;tell(false);if(up){snd("build");feel("success");}}}
};
/* ---- a place nobody has seen ---- */
function title(h){const b=S.title;set(b,h);b.classList.remove("on");void b.offsetWidth;b.classList.add("on");}
function newLayer(l){
  title('<p class="dp-sm">'+w("at",dig(l*LAYER))+'</p><h2>'+A.layerName(l)+'</h2><p>'+foundIn(l)+'</p>');
  snd("level");feel("success");
}

/* =====================================================================
   The sheets
   ===================================================================== */
function shut(quiet){
  if(!S.sheet)return;
  const e=S.sheets[S.sheet];e.classList.remove("open");S.sheet=null;S.shade.classList.remove("on");
  if(!quiet){snd("back");tell(false);const f=S.back;if(f&&f.isConnected)try{f.focus({preventScroll:true});}catch(_){}}
}
function rise(id){
  const was=S.sheet;if(was&&was!==id)S.sheets[was].classList.remove("open");
  const e=S.sheets[id];if(!was)S.back=document.activeElement;
  S.sheet=id;S.shade.classList.add("on");hideSay();
  if(was!==id){e.querySelector(".dp-b").scrollTop=0;e.classList.add("open");snd("open");try{e.querySelector(".x").focus({preventScroll:true});}catch(_){}}
}

/* ---- teaching: when, then what ----
   `law`: the layer of a rule about its openings; none for one that does something */
let Q=null;
function teach(when,rule,law){
  if(law==null&&rule&&deepIsMem(rule))law=rule.l;
  Q={w:when||[],rule:rule||null,l:law==null?null:law,pick:!(when&&when.length)||law!=null};
  drawTeach();rise("teach");
}
/* what may be asked in a layer: its own signs, and the ways of asking that were
   needed by then, a new one with the layer that needs it */
function asks(l){
  const G=S.C.lawOf(l).signs, out=[], num=G.includes("num");
  if(G.includes("lamp"))out.push("lit","dark");
  if(G.includes("arrow"))out.push("arrR","arrL");
  if(G.includes("mush"))out.push("blue","red");
  if(num)out.push("big:"+NUMS.big,"small:"+NUMS.small,"even","odd");
  if(l>2)out.push("passed");
  if(l===3||l===4||l>7)out.push("lastR","lastL");
  if(l>4&&num)out.push("more","less");
  if(l>6)out.push("third","nthird");
  if(l>7&&num)out.push("sum:"+NUMS.sum,"sumle:"+NUMS.sumle);
  return out;
}
const nameOf=c=>split(c)[0], onOf=c=>Q.w.find(q=>nameOf(q)===nameOf(c));
function drawTeach(){
  const e=S.sheets.teach, box=e.querySelector(".dp-b"), mem=Q.l!=null, he=lang==="he";
  let list=mem?asks(Q.l):Object.keys(DEEP_MET).filter(deepMet);
  for(const c of Q.w)if(!list.some(q=>nameOf(q)===nameOf(c)))list.push(c);
  const acts=mem?(Q.l>2?["sideR","sideL","flip","same"]:["sideR","sideL","flip"]):DEEP_ACTS, wide=mem&&Q.l>2;
  let h="";
  if(Q.pick){
    h+='<h3 class="dp-h3">'+w("when")+'</h3><div class="dp-grid g3 ask">'+list.map(c=>{const on=onOf(c), v=on||c;return '<button type="button" data-w="'+v+'" class="'+(on?"on":"")+'" aria-pressed="'+!!on+'">'+askPic(v,34)+'<b>'+askText(v)+'</b></button>';}).join("")+'</div>';
    for(const c of Q.w.filter(c=>c.includes(":")))h+='<div class="dp-num"><span>'+askText(c)+'</span><button type="button" data-n="'+c+'" data-s="-1" aria-label="'+w("less")+'">−</button><b>'+split(c)[1]+'</b><button type="button" data-n="'+c+'" data-s="1" aria-label="'+w("more")+'">＋</button></div>';
  }else h+='<h3 class="dp-h3 as">'+w("when")+Q.w.map(askChip).join('<em>'+w("and")+'</em>')+'</h3>';
  h+='<h3 class="dp-h3">'+w(mem?"thenMem":"then")+'</h3><div class="dp-grid '+(wide?"g2":"g3")+' act">'+acts.map(d=>'<button type="button" data-d="'+d+'" class="c-'+DO[d][3]+(Q.rule&&Q.rule.d===d?" on":"")+'">'+pic(DO[d][2],34)+'<b>'+twL(DO[d])+'</b></button>').join("")+'</div>';
  if(Q.rule)h+='<button type="button" class="dp-del">'+pic("🗑",20)+w("del")+'</button>';
  const top=box.scrollTop;set(box,h);box.scrollTop=top;
  e.querySelector("h2").textContent=w(Q.rule?"change":mem||Q.pick?"newRule":"what");
}
function teachTap(ev){
  const b=ev.target.closest("button");if(!b)return;
  if(b.dataset.w){
    const c=b.dataset.w, i=Q.w.findIndex(q=>nameOf(q)===nameOf(c));snd("pick");
    if(i>=0)Q.w.splice(i,1);else{Q.w.push(c);if(Q.w.length>3)Q.w.shift();}
    drawTeach();focusOn("[data-w^=\""+nameOf(c)+"\"]");
  }else if(b.dataset.n){
    const [n,k]=split(b.dataset.n), v=Math.max(1,Math.min(n[0]==="s"&&n!=="small"?17:9,+k+ +b.dataset.s)), i=Q.w.indexOf(b.dataset.n), s=b.dataset.s;
    snd(v===+k?"no":"pick");if(i>=0)Q.w[i]=n+":"+v;drawTeach();focusOn(".dp-num [data-n=\""+n+":"+v+"\"][data-s=\""+s+"\"]");
  }else if(b.dataset.d){
    if(!Q.w.length){const g=S.sheets.teach.querySelector(".ask");snd("no");feel("error");if(g){g.classList.remove("shake");void g.offsetWidth;g.classList.add("shake");}S.live.textContent=w("pick");return;}
    put(Q.w.slice(),b.dataset.d,Q.rule,Q.l);
  }else if(b.classList.contains("dp-del"))drop(Q.rule);
}
function focusOn(q){const e=S.sheets.teach.querySelector(q);if(e)try{e.focus({preventScroll:true});}catch(_){}}
/* two rules that ask the same thing: the new one is what was meant */
function put(when,what,rule,l){
  const d=deepState(), mem=DEEP_MEM.includes(what), twin=q=>q!==rule&&(mem?q.l===l:!deepIsMem(q))&&q.w.length===when.length&&when.every(c=>q.w.includes(c));
  const was=deepHash();
  d.r=d.r.filter(q=>!twin(q));
  let r=rule;
  if(r){r.w=when;r.d=what;}else d.r.push(r=mem?{w:when,d:what,l}:{w:when,d:what});
  deepTouched(mem?l:null);snd("snap");feel("snap");
  shut(true);drawPanel(r);layout();
  if(mem)return openBook(l);
  if(deepHash()===was)return tell(false);
  const me=S;setTimeout(()=>{if(S===me&&S.state==="stop"&&!S.sheet)go();},S.calm?700:480);   // the rule lands, and down it goes
}
function drop(r){
  const d=deepState(), i=d.r.indexOf(r), l=deepIsMem(r)?r.l:null;if(i<0)return;
  d.r.splice(i,1);deepTouched(l);snd("off");shut(true);drawPanel();layout();
  if(l!=null)return openBook(l);
  say(w("forgot"),"",w("undo"),()=>{deepState().r.splice(i,0,r);deepTouched(l);snd("undo");drawPanel(r);layout();hideSay();tell(false);});
}

/* ---- the journal ----
   What stood beside every opening of a layer and which side it was on, and
   whether the rules taught so far would have said so */
function openBook(l){
  const L=deepLayers();if(!L.length)return;
  S.book=L.includes(l)?l:L[L.length-1];drawBook();rise("book");
}
const back=l=>{const p=S.C.lawOf(l).parts;return l===3||l===4||(l>7&&(p.includes("last")||p.includes("more")||p.some(q=>q.startsWith("sum"))));};
const signText=s=>A.signList(s).map(o=>o.i==="num"?String(o.n):twL(WHEN[o.i])).join(", ");
const signPics=(s,i)=>A.signList(s).map(o=>o.i==="num"?plate(o.n,30):pic("@"+o.i,30)).join("")||plate(i,30," z");
function drawBook(){
  const l=S.book, L=deepOpenings(l), v=deepSolved(l), e=S.sheets.book, tabs=deepLayers().reverse(), mine=deepMem(l);
  e.querySelector("h2").textContent=w("bookOf",A.layerName(l));
  let h="";
  if(tabs.length>1)h+='<div class="dp-tabs" role="tablist">'+tabs.slice(0,12).concat(tabs.indexOf(l)>11?[l]:[]).map(q=>'<button type="button" role="tab" data-l="'+q+'" aria-selected="'+(q===l)+'" class="'+(q===l?"on":"")+'">'+A.dot(q)+A.layerName(q)+'</button>').join("")+'</div>';
  h+='<p class="dp-lead">'+(!v.said?w("bookAsk"):v.all?w("bookAll"):w("bookSome",v.yes,v.n))+'</p><div class="dp-pairs" role="list">';
  if(back(l)&&l){const p=deepOpenings(l-1), q=p[p.length-1];if(q)h+='<div class="dp-pair prev" role="listitem"><span><em>'+w("before")+'</em></span>'+pic(q.g.dir==="R"?"➡️":"⬅️",24)+'</div>';}
  h+=L.map((q,i)=>'<div class="dp-pair '+v.v[i]+'" role="listitem" aria-label="'+esc([w("opening",i+1),signText(q.g.sign),w(q.g.dir==="R"?"right":"left"),v.v[i]==="none"?"":w(v.v[i])].filter(Boolean).join(", "))+'"><span>'+signPics(q.g.sign,i+1)+'</span>'+pic(q.g.dir==="R"?"➡️":"⬅️",24)+'<u aria-hidden="true"></u></div>').join("")+'</div>';
  h+=hintHTML(l,L,v)+'<div class="dp-mine">'+mine.map(r=>ruleHTML(r)).join("")+'</div>';
  const box=e.querySelector(".dp-b"), top=box.scrollTop, was=e.querySelector(".dp-tabs"), x=was?was.scrollLeft:0;set(box,h);box.scrollTop=top;const t=e.querySelector(".dp-tabs");if(t)t.scrollLeft=x;
  /* one of the two is the next thing to do */
  const on=v.all&&isNew();S.bookGo.classList.toggle("quiet",!on);S.bookAdd.classList.toggle("on",!v.all);
}
/* a hint is asked for, one step at a time: where to look, then one rule that is
   true, and another only when it is asked for again (deepTouched) */
function hintHTML(l,L,v){
  const n=deepState().h[l]||0;
  if(v.all||(L.length<6&&!n))return "";
  const ask=k=>'<button type="button" class="dp-hint" data-h="'+k+'">'+pic("💡",18)+w(k>1?"hint2":"hint")+'</button>';
  if(!n)return ask(1);
  let h='<p class="dp-told">'+pic("💡",18)+'<span>'+hintText(l)+'</span></p>';
  if(n<2)return h+ask(2);
  const r=missing(l);
  return h+(r?'<p class="dp-told">'+w("one")+'</p><div class="dp-one">'+ruleHTML({w:r.when,d:r.do}).replace("<button type=\"button\"","<div").replace("</button>","</div>")+'<button type="button" class="dp-teachit">'+w("teachIt")+'</button></div>':'<p class="dp-told">'+w("enough")+'</p>');
}
function hintText(l){
  if(HINTS[l])return twL(HINTS[l]);
  const L=S.C.lawOf(l), p=L.parts.map(q=>twL(PART[split(q)[0]])), h=L.kind==="same"?HINT.same:L.kind==="and"||L.kind==="or"?HINT.both:L.kind==="if"?HINT.if:HINT.one;
  return p.reduce((s,q,i)=>s.replace("{"+i+"}",q),twL(h));
}
/* a rule of this layer that is not in the program yet */
function missing(l){
  const has=deepMem(l);
  return CC_DEEP.rulesOf(S.C.lawOf(l)).find(r=>!has.some(q=>q.d===r.do&&q.w.length===r.when.length&&r.when.every(c=>q.w.includes(c))))||null;
}
function bookTap(ev){
  const b=ev.target.closest("button");if(!b)return;
  if(b.dataset.l!=null){S.book=+b.dataset.l;snd("tap");drawBook();const t=S.sheets.book.querySelector(".dp-tabs .on");if(t)try{t.focus({preventScroll:true});}catch(_){}}
  else if(b.dataset.h){deepState().h[S.book]=+b.dataset.h;snd("tap");if(typeof saveSoon==="function")saveSoon();drawBook();}
  else if(b.classList.contains("dp-teachit")){const r=missing(S.book);if(r){put(r.when.slice(),r.do,null,S.book);}}
  else if(b.dataset.r!=null)edit(+b.dataset.r);
}
function edit(i){const r=deepState().r[i];if(!r)return;snd("tap");teach(r.w.slice(),r);}

/* ---- the way down so far ---- */
function drawMap(){
  const d=deepState(), e=S.sheets.map, L=deepLayers().reverse(), b=deepBuilt(), k=b+1, a=deepNeed(k), z=deepNeed(b), have=deepHave();
  const n=Math.max(0,Math.min(a-z,have-z));
  let h='<div class="dp-stn"><div class="dp-r"><b>'+(b===1?w("stand1"):w("stand",dig(b)))+'</b></div><div class="dp-r"><span>'+w("next",dig(k*SEG))+'</span><span class="dp-n"><bdi>'+dig(n)+' / '+dig(a-z)+'</bdi></span></div><div class="dp-barx"><i style="width:'+Math.round(n/(a-z)*100)+'%"></i></div><p>'+w("stnSub")+'</p></div>';
  h+=L.length?L.map(l=>{
    const v=deepSolved(l), up=l>0;
    return '<button type="button" class="dp-lay" data-j="'+l+'" aria-label="'+esc(A.metres(dig(l*LAYER))+", "+A.layerName(l)+(v.all?", "+w("solved"):"")+". "+w("bookBtn"))+'">'+A.dot(l)+'<span class="dp-t"><b>'+A.layerName(l)+'</b><small>'+A.metres(dig(l*LAYER))+'</small></span>'+(up?'<span class="dp-find" data-l="'+l+'"></span>':"")+(v.all?'<i class="dp-tick" aria-hidden="true"></i>':'<i class="dp-tick no" aria-hidden="true"></i>')+'</button>';
  }).join(""):'<p class="dp-lead">'+w("none")+'</p>';
  const box=e.querySelector(".dp-b"), top=box.scrollTop;set(box,h);box.scrollTop=top;
  $$(".dp-find[data-l]",box).forEach(f=>f.appendChild(deepPic(+f.dataset.l,38)));
}
function openMap(){drawMap();rise("map");}

/* =====================================================================
   Opening and closing
   ===================================================================== */
const PAGE=()=>'<div class="dp-app"><canvas class="dp-cv" aria-hidden="true"></canvas>'+
  '<div class="dp-hud"><div class="dp-gauge" role="img"><span class="dp-bat"><i></i></span><span class="dp-best">'+pic("🏆",16)+'<b>0</b></span></div>'+
    '<button type="button" class="dp-mid"><strong><b class="dp-depth">0</b><small>'+(lang==="he"?"מטר":"m")+'</small></strong><span class="dp-where"></span></button>'+
    '<button type="button" class="iconbtn x dp-x" aria-label="'+w("close")+'">✕</button></div>'+
  '<div class="dp-layer" aria-live="polite"></div>'+
  '<div class="dp-panel"><div class="dp-ph"><h2>'+w("prog")+'</h2><button type="button" class="dp-book">'+pic("📖",18)+w("book")+'<u></u></button></div><div class="dp-list"></div>'+
    '<div class="dp-foot"><button type="button" class="dp-alt dp-add">'+pic("➕",18)+w("rule")+'</button><button type="button" class="dp-go">'+pic("▶",20)+w("go")+'</button></div></div>'+
  '<div class="dp-run"><div class="dp-now"></div><div class="dp-row"><button type="button" class="dp-stop">'+pic("⏹",20)+w("stop")+'</button><button type="button" class="dp-fast" aria-pressed="false">'+pic("⏭",20)+w("fast")+'</button></div></div>'+
  '<div class="dp-say" role="status" hidden></div><div class="dp-shade"></div>'+
  ["teach","book","map"].map(id=>'<div class="dp-sheet" data-id="'+id+'" role="dialog" aria-modal="true"><div class="m-head dp-h"><h2>'+(id==="map"?w("map"):"")+'</h2><button type="button" class="iconbtn x" aria-label="'+w("close")+'">✕</button></div><div class="dp-b"></div>'+
    (id==="book"?'<div class="dp-foot"><button type="button" class="dp-alt dp-badd">'+pic("➕",18)+w("teachRule")+'</button><button type="button" class="dp-go dp-bgo">'+pic("▶",20)+w("go")+'</button></div>':
     id==="map"?'<div class="dp-foot"><button type="button" class="dp-alt dp-move">'+w("move")+'</button></div>':"")+'</div>').join("")+
  '<div class="dp-home"><div class="dp-card"><h1>'+w("name")+'</h1><p>'+w("home")+'</p><button type="button" class="dp-go dp-start">'+pic("▶",22)+w("homeGo")+'</button></div></div>'+
  '<div class="dp-live" role="status"></div></div>';

/* (sx,sy) is where on the screen the tower was tapped; the menu's tile has none */
function show(sx,sy){
  if(!window.CC_RIG||(S&&!S.shut)||!deepIsOpen())return false;
  if(typeof mgState!=="undefined"&&mgState)return false;
  if(typeof townPlacing==="function"&&townPlacing())return false;
  if(S){if(S.anim){S.anim.onfinish=null;S.anim.cancel();}gone();}                  // one still on its way out
  if(typeof villageCardClose==="function")villageCardClose();
  if(typeof closeObjMenu==="function")closeObjMenu();
  if(!DISC){DISC=disc(128,(x,y)=>smooth(1.12-Math.hypot(x,y)*1.12));CONE=disc(160,(x,y)=>{const r=Math.hypot(x,y),a=Math.abs(Math.atan2(x,y));return smooth((1-r)*1.7)*smooth((.72-a)*2.6);});}
  const d=deepState(), e=document.createElement("div");
  e.id="deep";e.className="jb";e.setAttribute("translate","no");e.setAttribute("role","dialog");e.setAttribute("aria-modal","true");e.setAttribute("aria-label",w("name"));e.dir=lang==="he"?"rtl":"ltr";e.dataset.s="home";
  e.innerHTML=PAGE();document.body.append(e);
  const q=c=>e.querySelector(c);
  S={el:e,app:q(".dp-app"),cv:q(".dp-cv"),g:q(".dp-cv").getContext("2d"),dark:document.createElement("canvas"),C:deepCave(),built:deepBuilt(),
    chunks:new Map(),pics:new Map(),lit:new Map(),top:null,run:null,state:"home",fast:false,ride:null,dim:0,cam:0,clock:0,last:0,next:0,parts:[],hudWas:"",panelH:0,sayH:0,hudH:0,sheet:null,book:0,told:null,
    calm:folkStill(),bot:new CC_RIG.Bot(SHELL,2),me:{x:4,y:0,gp:0,wb:0,clip:null,ct0:0,cd:0,pu:0},motes:Array.from({length:16},(_,i)=>({a:i*2.4,r:.6+A.h2(i,1,1)*2.4,p:A.h2(i,2,1)*7})),
    hud:{box:q(".dp-hud"),gauge:q(".dp-gauge"),bat:q(".dp-bat"),best:q(".dp-best b"),mid:q(".dp-mid"),depth:q(".dp-depth"),where:q(".dp-where")},
    title:q(".dp-layer"),panel:q(".dp-panel"),bar:q(".dp-run"),list:q(".dp-list"),now:q(".dp-now"),say:q(".dp-say"),shade:q(".dp-shade"),live:q(".dp-live"),addBtn:q(".dp-add"),bookBtn:q(".dp-book"),bookN:q(".dp-book u"),bookGo:q(".dp-bgo"),bookAdd:q(".dp-badd"),
    sheets:{teach:q('[data-id="teach"]'),book:q('[data-id="book"]'),map:q('[data-id="map"]')},from:document.activeElement};
  S.dg=S.dark.getContext("2d");
  wire();size();
  /* a second visit goes straight to where the robot stands: where its program
     stopped, or at the top when that one is no more */
  const again=d.i?deepAgain():null;
  if(d.i){
    S.state=e.dataset.s="stop";
    if(again){S.run=runOf(again,d.best);S.run.i=S.run.F.length-1;S.run.u=1;const f=S.run.F[S.run.i];S.me.x=f.x;S.me.y=f.y;S.bot.face(f.h,true);if(again.done.why==="battery"){clip("slump",1);}}
  }
  drawPanel();layout();
  if(d.i){if(!d.n)hello();else tell(false);}
  S.cam=aim();
  /* what was still on its way when it was painted */
  const me=S, again2=()=>{if(S===me&&!S.shut)fresh();};
  A.images(again2);CC_SPRITES.ready(()=>setTimeout(again2,60));
  if(document.fonts&&document.fonts.load&&!document.fonts.check('700 20px "Fredoka"'))document.fonts.load('700 20px "Fredoka"').then(again2).catch(()=>{});
  if(typeof ccSheetDrag==="function")ccSheetDrag();
  try{q(".dp-x").focus({preventScroll:true});}catch(_){}
  snd("open");feel("snap");if(typeof musicMode==="function")musicMode("focus");
  S.raf=requestAnimationFrame(frame);
  if(sx==null){sx=innerWidth/2;sy=innerHeight/2;}
  const far=Math.hypot(Math.max(sx,innerWidth-sx),Math.max(sy,innerHeight-sy))+4, at=" at "+sx+"px "+sy+"px)";
  if(typeof e.animate==="function"){
    S.anim=e.animate(S.calm?[{opacity:0},{opacity:1}]:[{clipPath:"circle(12px"+at},{clipPath:"circle("+far+"px"+at}],{duration:S.calm?160:420,easing:ease(),fill:"both"});
    S.anim.onfinish=()=>{if(!S)return;if(S.shut)gone();else{S.anim.cancel();S.anim=null;e.classList.add("full");}};
    S.grow=S.calm?null:[far,at];
  }else e.classList.add("full");
  return true;
}
const ease=()=>getComputedStyle(document.documentElement).getPropertyValue("--ease-settle").trim()||"ease-out";
const hello=()=>say(w("hi"),w("hiSub"));
/* the first screen's ▶: the cave comes up, and the robot in it */
function start(){
  const d=deepState();d.i=1;if(typeof saveSoon==="function")saveSoon();
  S.state=S.el.dataset.s="stop";snd("run");feel("commit");drawPanel();layout();hello();
  try{$$(".dp-panel .dp-go")[0].focus({preventScroll:true});}catch(_){}
}
function wire(){
  const e=S.el, on=(c,f)=>$$(c,e).forEach(b=>b.addEventListener("click",ev=>{if(S&&!S.shut)f(ev);}));
  on(".dp-x",()=>hide());
  on(".dp-start",start);
  on(".dp-panel .dp-go,.dp-bgo",go);
  on(".dp-stop",halt);
  on(".dp-fast",()=>{S.fast=!S.fast;const b=$$(".dp-fast")[0];b.classList.toggle("on",S.fast);b.setAttribute("aria-pressed",S.fast);snd("tap");});
  on(".dp-add",()=>{snd("tap");teach([],null,null);});
  on(".dp-badd",()=>{snd("tap");teach([],null,S.book);});
  on(".dp-book",()=>openBook(deepLayerOf(deepState().best)));
  on(".dp-mid",()=>{if(S.state!=="run")openMap();});
  on(".dp-list",ev=>{const b=ev.target.closest("button");if(!b)return;if(b.dataset.r!=null)edit(+b.dataset.r);else if(b.dataset.map)openMap();else if(b.dataset.j!=null){snd("tap");openBook(+b.dataset.j);}});
  on('[data-id="teach"] .dp-b',teachTap);
  on('[data-id="book"] .dp-b',bookTap);
  on('[data-id="map"] .dp-b',ev=>{const b=ev.target.closest("[data-j]");if(b){snd("tap");openBook(+b.dataset.j);}});
  on(".dp-move",()=>{hide(true);if(typeof navHome==="function")navHome();townPlace("move","deep");});
  on(".dp-sheet .x",()=>shut());
  on(".dp-shade",()=>shut());
}
function gone(){
  const q=S;if(!q)return;S=null;
  cancelAnimationFrame(q.raf);
  for(const c of q.chunks.values())c.width=0;                 // an iPhone counts every canvas until it is collected
  if(q.top)q.top.width=0;q.cv.width=q.dark.width=0;
  q.el.remove();
  if(typeof hubAgain==="function")hubAgain();                 // the menu it was opened from says how deep
  if(q.from&&q.from.isConnected&&q.from.focus)try{q.from.focus({preventScroll:true});}catch(_){}
  if(typeof heldSoon==="function"&&typeof HELD!=="undefined"&&HELD.length)heldSoon();
}
/* back into the tower; `on`: on the way to somewhere else, it only fades */
function hide(on){
  if(!S||S.shut)return false;
  if(S.state==="run")halt();
  S.shut=true;S.el.classList.remove("full");S.el.style.pointerEvents="none";
  if(typeof musicMode==="function")musicMode("world");
  if(!on)snd("back");
  if(typeof S.el.animate!=="function"){gone();return true;}
  if(S.anim&&!on){S.anim.reverse();return true;}
  if(S.anim)S.anim.cancel();
  S.anim=on||!S.grow?S.el.animate([{opacity:1},{opacity:0}],{duration:160,easing:ease(),fill:"both"})
    :S.el.animate([{clipPath:"circle("+S.grow[0]+"px"+S.grow[1]},{clipPath:"circle(12px"+S.grow[1]}],{duration:320,easing:ease(),fill:"both"});
  S.anim.onfinish=gone;
  return true;
}
/* one step back: the sheet that is up, a robot on its way, or the door */
function step(){
  if(!S||S.shut)return false;
  if(S.sheet){shut();return true;}
  return hide();
}
window.deepShow=show; window.deepHide=hide; window.deepBack=step;
window.deepIs=()=>!!(S&&!S.shut);
addEventListener("resize",()=>{if(S&&!S.shut&&!(typeof sideways!=="undefined"&&sideways)){size();layout();if(!S.say.hidden)S.sayH=S.say.offsetHeight+18;S.cam=aim();}});
document.addEventListener("keydown",e=>{if(S&&!S.shut&&e.key==="Escape"&&!document.getElementById("ccCele")){e.preventDefault();e.stopImmediatePropagation();step();}},true);

/* what the suite asks, and plays with its own clock */
window.CC_DEEPUI={
  get s(){return S;}, go,tick,hold(v){if(S)S.held=v;}, teach,put,openBook,openMap,shut,durOf,missing,asks,
  finish(){for(let i=0;i<20000&&S&&S.state==="run";i++)tick(60);return S&&S.run?S.run.d.depth:0;},
  tell:()=>tell(false)
};
})();
