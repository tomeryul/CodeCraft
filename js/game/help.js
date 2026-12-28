"use strict";
/* =====================================================================
   Help (v300)
   ---------------------------------------------------------------------
   Byte lived here: an "AI mentor" that was a list of keywords. It answered
   out of the game of a year ago, it took a child's sentence for a topic it
   half matched, and it called itself something it was not. What it was good
   for was two things, and they are the page now:

     - "Why isn't my robot moving?", asked of every robot at once, and
       answered by looking at the robots (helpState). A robot at work is
       only counted: the page names the ones that need the player, says what
       is wrong, and opens that robot's program.
     - The questions children ask, each with a short answer that is true of
       the game as it is. Closed until tapped, one open at a time.

   It is one tile on the Me tab and nothing in the world points at it.

   Its sentences are in this file in both languages, [en, he], the way the
   workshop's are (`twL`, town.js), and SKIP_IN in i18n.js keeps the
   dictionary out of them (.hp-t). The blocks in an answer are the blocks'
   own names, which the dictionary does translate. A new answer: check it
   against the game, both languages, and test/finish.js counts them.
   ===================================================================== */

/* ---------------- how a robot is doing ----------------
   What stops a robot can be read off it, all but one: a way that is blocked
   is only ever true for a moment. So the page looks again and again while it
   is open (HELP_LOOK), and only a robot whose every try failed for
   HELP_SURE looks in a row is said to be in trouble. */
const HELP_LOOK=600, HELP_SURE=6;
let helpT=0, helpBad=new Map(), helpAt=null;
function helpState(r){
  if(!r.program||!r.program.length)return "empty";
  if(!r.running)return "still";
  if(r.tired)return "tired";
  if(bagCount(r)>=r.cap&&!fbEmpties(r)&&(!villageCur()||fbStuck(r)||!fbSpot(r)))return "full";
  if((helpBad.get(r)||0)>=HELP_SURE)return "stuck";
  return "";
}
const HELP_BOT={
  empty:["It has no program yet.","אין לו עדיין תוכנית."],
  still:["It has a program, and nobody pressed ▶.","יש לו תוכנית, אבל אף אחד לא לחץ ▶."],
  tired:["Its battery is empty. Put 😴 Rest inside its loop.","הסוללה שלו נגמרה. כדאי לשים 😴 נוח בתוך הלולאה."],
  full:["Its bag is full and its program never empties it. Add 🚶 Walk To 🏪, then ⤵️ Drop.","התיק שלו מלא והתוכנית אף פעם לא מרוקנת אותו. כדאי להוסיף 🚶 לך אל 🏪 ואחריו ⤵️ הנח."],
  stuck:["What it tries does not work. Something is in its way, or there is nothing there to take.","מה שהוא מנסה לא מצליח. משהו חוסם אותו, או שאין שם מה לקחת."]
};

/* ---------------- the questions ----------------
   q, a: [en, he]; an answer is one to three short lines. `p`: a program to
   show under it, as blocks, "goNear:tree" for a Walk To. `show`: only once
   the player has met the thing. */
const HELP_QA=[
  {em:"🪙",q:["How do I earn coins?","איך מרוויחים מטבעות?"],p:["goNear:tree","chop","goNear:market","drop"],
   a:[["Bring things to the market. This program does it:","מביאים דברים לשוק. התוכנית הזאת עושה את זה:"],
      ["Put it inside a loop, and the robot goes on without you. Iron and crystals are worth more than wood.","אם שמים אותה בתוך לולאה, הרובוט ממשיך לבד. ברזל וקריסטלים שווים יותר מעץ."]]},
  {em:"🎒",q:["The bag is full. What now?","התיק מלא. מה עושים?"],p:["goNear:market","drop"],
   a:[["A robot with a full bag picks up nothing more. Add these two at the end of its loop:","רובוט עם תיק מלא לא אוסף כלום. מוסיפים את שני אלה בסוף הלולאה שלו:"],
      ["A bigger bag is in the Shop.","תיק גדול יותר יש בחנות."]]},
  {em:"😴",q:["My robot is tired","הרובוט שלי עייף"],
   a:[["Work uses up its battery. A 😴 Rest block inside the loop fills it again.","עבודה מרוקנת את הסוללה. בלוק 😴 נוח בתוך הלולאה ממלא אותה."]]},
  {em:"🧩",q:["How do I get more blocks?","איך מקבלים עוד בלוקים?"],
   a:[["They open while you play. 🔁 Repeat comes with your first sale, and ❓ If once a loop has gone round.","הם נפתחים תוך כדי משחק. 🔁 חזור מגיע עם המכירה הראשונה, ו־❓ אם אחרי שלולאה הסתובבה."],
      ["The rest are on the Island Path, one at a time, each right after the level that uses it.","השאר מחכים בשביל האי, אחד בכל פעם, מיד אחרי השלב שמשתמש בו."]]},
  {em:"💡",q:["I'm stuck on a level","נתקעתי בשלב"],
   a:[["Tap 💡 in the level. First it gives an idea, then which block is out of place, then the next block.","לוחצים על 💡 בתוך השלב. קודם מקבלים רעיון, אחר כך איזה בלוק לא במקום, ואז את הבלוק הבא."],
      ["Drag the bar under the board to go back and see every step again. A try that fails costs nothing.","גוררים את הפס שמתחת ללוח כדי לחזור ולראות כל צעד. ניסיון שלא הצליח לא עולה כלום."]]},
  {em:"🏅",q:["What are the three stars for?","בשביל מה שלושת הכוכבים?"],
   a:[["One for solving the level. The other two are for a shorter program. You can go back to any level and try for them.","אחד על פתרון השלב. השניים האחרים על תוכנית קצרה יותר. אפשר לחזור לכל שלב ולנסות להשיג אותם."]]},
  {em:"🏘️",q:["What is the Robot Village?","מה זה כפר הרובוטים?"],
   a:[["Six buildings. Your robots bring what the building site needs, and then you make the building yourself, one a day.","שישה בניינים. הרובוטים מביאים את מה שאתר הבנייה צריך, ואז בונים את הבניין בעצמכם, אחד ביום."],
      ["Every building opens something new: a kind of level, a part of the Island Path, more hours at night.","כל בניין פותח משהו חדש: סוג של שלבים, חלק בשביל האי, עוד שעות בלילה."]]},
  {em:"🌙",q:["What happens when the game is closed?","מה קורה כשהמשחק סגור?"],
   a:[["Robots that were running go on working: 6 hours at first, up to 16 with the whole village.","רובוטים שרצו ממשיכים לעבוד: 6 שעות בהתחלה, ועד 16 כשכל הכפר עומד."],
      ["When you are back, Today says what each one brought and which one stopped.","כשחוזרים, הדף של היום מספר מה כל אחד הביא ומי נעצר."]]},
  {em:"⛏️",q:["What is The Deep?","מה זה המעמקים?"],show:()=>typeof deepIsOpen==="function"&&deepIsOpen(),
   a:[["A cave under the town, with two ways down. On the quiet way you teach Rocky rules and see how deep he gets by them.","מערה מתחת לעיר, עם שתי דרכים למטה. בירידה השקטה מלמדים את רוקי חוקים ורואים כמה עמוק הוא מגיע איתם."],
      ["In Run, Rocky! you write short code while he runs.","ברוץ, רוקי! כותבים קוד קצר בזמן שהוא רץ."]]},
  {em:"📤",q:["How do I send a level to a friend?","איך שולחים שלב לחבר?"],
   a:[["Make one on the Create tab and tap 📤. Your friend opens the link or scans the code. Nobody needs an account.","בונים שלב בלשונית „ליצור” ולוחצים 📤. החבר פותח את הקישור או סורק את הקוד. אף אחד לא צריך חשבון."]]},
  {em:"💾",q:["How do I keep my world?","איך שומרים על העולם שלי?"],go:["Account & save",()=>{ hubPage("account"); }],
   a:[["It saves itself on this device. To play it on another one too, make an account, from age 13. You can also keep a copy as a file, at any age.","הוא נשמר לבד במכשיר הזה. כדי לשחק בו גם במכשיר אחר פותחים חשבון, מגיל 13. אפשר גם לשמור עותק כקובץ, בכל גיל."]]},
  {em:"🔒",q:["For parents","להורים"],go:["Privacy policy",()=>{ helpPrivacy(); }],
   a:[["No ads, nothing to buy with real money, no chat and no tracking. Without an account nothing leaves the device.","אין פרסומות, אין מה לקנות בכסף אמיתי, אין צ'אט ואין מעקב. בלי חשבון שום דבר לא יוצא מהמכשיר."],
      ["Children under 13 do not publish levels and do not see levels made by strangers.","ילדים מתחת לגיל 13 לא מפרסמים שלבים ולא רואים שלבים של זרים."]]}
];
/* the same link the first screen has: in the app it is a page of the app
   (native.js takes a tap on a link, so a link is what is tapped) */
function helpPrivacy(){
  const a=document.createElement("a");a.href="./privacy.html";a.target="_blank";a.rel="noopener";
  document.body.appendChild(a);a.click();a.remove();
}

/* ---------------- the page ---------------- */
const hpEl=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
function helpSig(){ return robots.map(r=>r.name+":"+helpState(r)).join("|"); }
function helpRobots(box){
  box._sig=helpSig(); box.textContent="";
  let fine=0;
  robots.forEach((r,i)=>{
    const st=helpState(r); if(!st){fine++;return;}
    const row=hpEl("div","hp-bot");
    row.appendChild(wedFace(r));
    const tx=hpEl("div","hp-tx");
    tx.appendChild(hpEl("b","hp-nm",r.name)); tx.appendChild(hpEl("small","hp-t",twL(HELP_BOT[st])));
    row.appendChild(tx);
    const b=hpEl("button","hp-go","Its program"); b.type="button";
    b.addEventListener("click",()=>{ if(typeof sfx==="function")sfx("tap"); helpClose(); robotCode(i); });
    row.appendChild(b); box.appendChild(row);
  });
  if(fine){
    const ok=hpEl("div","hp-fine"); ok.appendChild(hpEl("i","hp-ok"));
    ok.appendChild(hpEl("span","hp-t",robots.length===1?twL(["Your robot is working. All is well.","הרובוט שלך עובד. הכול בסדר."])
      :fine===robots.length?twL(["All "+fine+" robots are working.","כל "+fine+" הרובוטים עובדים."])
      :fine===1?twL(["One robot is working.","רובוט אחד עובד."]):twL([fine+" robots are working.",fine+" רובוטים עובדים."])));
    box.appendChild(ok);
  }
}
function helpBlocks(list){
  const w=hpEl("span","fb-bl");
  for(const s of list){
    const [t,to]=s.split(":"), one=hpEl("span","fb-b");
    const ic=hpEl("span",null,DEFS[t].ic); ic.setAttribute("aria-hidden","true"); one.appendChild(ic);
    one.appendChild(hpEl("span",null,DEFS[t].lbl));
    if(to){const e=hpEl("span",null,TGT_EM[to]);e.setAttribute("aria-hidden","true");one.appendChild(e);}
    w.appendChild(one);
  }
  return w;
}
function helpAnswer(x){
  const d=hpEl("div","hp-a");
  x.a.forEach((line,i)=>{ d.appendChild(hpEl("p","hp-t",twL(line))); if(!i&&x.p)d.appendChild(helpBlocks(x.p)); });
  if(x.go){
    const b=hpEl("button","hp-go",x.go[0]); b.type="button";
    b.addEventListener("click",()=>{ if(typeof sfx==="function")sfx("tap"); if(x.go[0]!=="Privacy policy")helpClose(); x.go[1](); });
    d.appendChild(b);
  }
  return d;
}
function renderHelp(){
  const el=$("helpBody"); if(!el)return;
  el.textContent="";
  el.appendChild(hpEl("h4","qsec","Your robots"));
  const box=hpEl("div","hp-bots"); box.id="helpBots"; el.appendChild(box); helpRobots(box);
  el.appendChild(hpEl("h4","qsec","Questions"));
  const list=hpEl("div","hp-list");
  HELP_QA.forEach((x,i)=>{
    if(x.show&&!x.show())return;
    const it=hpEl("div","hp-q"), b=hpEl("button","hp-qb"); b.type="button";
    const ic=hpEl("span","hp-em",x.em); ic.setAttribute("aria-hidden","true");
    b.appendChild(ic); b.appendChild(hpEl("span","hp-t",twL(x.q))); b.appendChild(hpEl("i","hp-ch"));
    b.setAttribute("aria-expanded",helpAt===i?"true":"false");
    b.addEventListener("click",()=>{
      const was=it.classList.contains("on");
      list.querySelectorAll(".hp-q.on").forEach(o=>{o.classList.remove("on");o.querySelector(".hp-a").remove();o.firstChild.setAttribute("aria-expanded","false");});
      helpAt=was?null:i;
      if(!was){it.classList.add("on");b.setAttribute("aria-expanded","true");it.appendChild(helpAnswer(x));it.scrollIntoView({block:"nearest"});}
      if(typeof sfx==="function")sfx("tap");
    });
    it.appendChild(b);
    if(helpAt===i){it.classList.add("on");it.appendChild(helpAnswer(x));}
    list.appendChild(it);
  });
  el.appendChild(list);
}
function helpLook(){
  if(!$("help").classList.contains("open")){clearInterval(helpT);helpT=0;helpBad=new Map();return;}
  for(const r of robots)helpBad.set(r,r.running&&r.blocked?(helpBad.get(r)||0)+1:0);
  const box=$("helpBots"); if(box&&box._sig!==helpSig())helpRobots(box);
}
function openHelp(){
  helpAt=null; helpBad=new Map(); renderHelp();
  $("helpBody").scrollTop=0; $("help").classList.add("open");
  clearInterval(helpT); helpT=setInterval(helpLook,HELP_LOOK);
}
function helpClose(){ $("help").classList.remove("open"); }
$("helpClose").addEventListener("click",helpClose);

/* ---------------- said once, when it happens ----------------
   Three things a robot meets that a child cannot guess, each told the first
   time and never again. Another kind that is told once keeps its flag here. */
let toldOnce={};
function tellOnce(f){
  if(toldOnce[f])return;toldOnce[f]=true;
  if(f==="bagFull")worldNews("🎒 A robot's bag is full! Sell at the market 🏪 or Drop into a chest 📦.");
  if(f==="farFromMarket")worldNews("💰 Sell All only works within 2 tiles of the market 🏪.");
  if(f==="tired")worldNews("😴 Your robot is worn out! Add a Rest 😴 block (put it in the loop so it rests as it works).");
}
