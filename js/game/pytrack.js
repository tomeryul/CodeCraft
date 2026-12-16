"use strict";
/* ---------------- 🐍 the Python track ----------------
   The 🐍 tab could already turn typed Python into blocks, but nothing ever
   asked a child to type. These eight lessons do: each is a board like an
   Academy lesson, with the 🧩 Blocks tab and the block chips taken away
   (#editor.pyl, css/pyedit.css), so the only way to the 🚩 is the
   keyboard. The editor, the parser, the interpreter and the level rules
   are the ones that already exist — a lesson that hands out `for` and
   `if` accepts exactly those, typed (pyCtx).

   The words a lesson says about code are written HERE, in both languages,
   the way PY_MSG in pyparse.js is: they have code in them, and the Hebrew
   dictionary in i18n.js matches whole text nodes and would either miss a
   sentence split round a <code> or translate the code inside it. Text
   between backticks is code. Names and briefs have no code in them and are
   in i18n.js like every other title.

   Every lesson carries `py`: the program a child would type. The suite
   (test/pytrack.js) types it into the editor and runs it on every input,
   so a lesson that cannot be solved by typing fails there, not on a child.

   Directions: 0=N 1=E 2=S 3=W. Progress is player.pyTrack (id → 1). */
const PY_ROW=ns=>ns.map((n,i)=>[i,1,n]);
const PY_TRACK_COINS=400;          // the whole track, once: the only coins it pays
const PY_TRACK=[
  {id:"py_hello",em:"👣",name:"Hello, Robot",diff:1,xp:15,maxBlocks:5,gw:4,gh:3,
   allowed:["move"],start:{x:0,y:1,dir:1},goal:[3,1],goalType:"reach",
   brief:"Type the code that walks the robot to the 🚩",
   intro:["No blocks in this track: you type the program yourself, in Python — a real language programmers use every day. Each line you type is one thing the robot does.",
          "במסלול הזה אין בלוקים: את התוכנית מקלידים בעצמך, בפייתון — שפה אמיתית שמתכנתים משתמשים בה כל יום. כל שורה שמקלידים היא דבר אחד שהרובוט עושה."],
   teach:[{code:"robot.move()",txt:["One step forward. `robot` is who does it, `move` is what it does, and the brackets `()` say: do it now.",
          "צעד אחד קדימה. `robot` זה מי שעושה, `move` זה מה הוא עושה, והסוגריים `()` אומרים: תעשה את זה עכשיו."]}],
   steps:[["Tap 🐍 Python.","תלחץ על 🐍 פייתון."],
          ["Type `robot.move()` on the empty line.","תקליד `robot.move()` בשורה הריקה."],
          ["Go to a new line and type it again: three lines, three steps.","תרד שורה ותקליד את זה שוב: שלוש שורות, שלושה צעדים."],
          ["Press ▶ Run.","תלחץ על ▶ הרצה."]],
   hint:["Type `robot.move()` here, one line for each step.","תקליד כאן `robot.move()`, שורה אחת לכל צעד."],
   py:"robot.move()\nrobot.move()\nrobot.move()"},

  {id:"py_turn",em:"🧭",name:"Left and Right",diff:1,xp:20,maxBlocks:8,gw:4,gh:3,
   allowed:["move","turnL","turnR"],start:{x:0,y:2,dir:1},tiles:[[2,1,"wall",0],[2,2,"wall",0]],
   goal:[3,0],goalType:"reach",
   brief:"Go round the wall to the 🚩",
   intro:["A wall is in the way. A turn is a line of its own: the robot turns on the spot and doesn't step.",
          "יש קיר בדרך. סיבוב הוא שורה בפני עצמה: הרובוט מסתובב במקום ולא זז."],
   teach:[{code:"robot.turn_left()",txt:["A quarter turn to the left, on the spot.","רבע סיבוב שמאלה, במקום."]},
          {code:"robot.turn_right()",txt:["The same, to the right.","אותו דבר, ימינה."]},
          {code:"turn_left",txt:["Python names are exact: small letters, and `_` where a space would be. `Turn Left` or `turnleft` won't work.",
           "שמות בפייתון צריכים להיות מדויקים: אותיות קטנות, ו-`_` איפה שהיה רווח. `Turn Left` או `turnleft` לא יעבדו."]}],
   steps:[["One step forward, then turn left.","צעד אחד קדימה, ואז סיבוב שמאלה."],
          ["Two steps up, then turn right.","שני צעדים למעלה, ואז סיבוב ימינה."],
          ["Two more steps reach the 🚩.","עוד שני צעדים מגיעים ל-🚩."],
          ["A line with a mistake gets a message under the code. Tap it to jump there.","שורה עם טעות מקבלת הודעה מתחת לקוד. תלחץ עליה כדי לקפוץ לשם."]],
   hint:["One line for each step or turn: `robot.move()`, `robot.turn_left()`, `robot.turn_right()`.",
         "שורה אחת לכל צעד או סיבוב: `robot.move()`, `robot.turn_left()`, `robot.turn_right()`."],
   py:"robot.move()\nrobot.turn_left()\nrobot.move()\nrobot.move()\nrobot.turn_right()\nrobot.move()\nrobot.move()"},

  {id:"py_for",em:"🔁",name:"Loop It",diff:2,xp:25,maxBlocks:3,gw:6,gh:3,
   allowed:["move","turnL","turnR","chop","repeat"],start:{x:0,y:1,dir:1},
   trees:[[1,1],[2,1],[3,1],[4,1],[5,1]],goalType:"chop",
   brief:"Chop all five 🌳 with only 3 lines",
   intro:["Five trees and room for 3 lines. Typing the same two lines five times is exactly what a loop saves you: write them once, and say how many times.",
          "חמישה עצים ומקום ל-3 שורות. להקליד את אותן שתי שורות חמש פעמים זה בדיוק מה שלולאה חוסכת: כותבים אותן פעם אחת, ואומרים כמה פעמים."],
   teach:[{code:"robot.chop()",txt:["Cuts down the 🌳 in front of the robot.","כורת את ה-🌳 שמול הרובוט."]},
          {code:"for i in range(5):",txt:["Runs the lines under it 5 times. The `:` at the end says: the loop starts here.",
           "מריץ את השורות שמתחתיו 5 פעמים. ה-`:` בסוף אומר: כאן מתחילה הלולאה."]},
          {code:"for i in range(5):\n    robot.chop()\n    robot.move()",txt:["What is inside the loop is pushed in with 4 spaces. That is how Python knows what to repeat. After a `:` the editor pushes the next line in for you.",
           "מה שבתוך הלולאה מוזז פנימה ב-4 רווחים. ככה פייתון יודע מה לחזור. אחרי `:` העורך מזיז לך את השורה הבאה פנימה."]}],
   steps:[["Type `for i in range(5):` and go to a new line.","תקליד `for i in range(5):` ותרד שורה."],
          ["The new line starts pushed in. Type `robot.chop()`, and `robot.move()` under it.","השורה החדשה מתחילה מוזזת פנימה. תקליד `robot.chop()`, ומתחת `robot.move()`."],
          ["Press ▶ Run.","תלחץ על ▶ הרצה."]],
   hint:["Start with `for i in range(5):`","תתחיל ב-`for i in range(5):`"],
   py:"for i in range(5):\n    robot.chop()\n    robot.move()"},

  {id:"py_if",em:"❓",name:"Only on the Plan",diff:2,xp:30,maxBlocks:5,gw:7,gh:3,
   allowed:["move","turnL","turnR","build","repeat","if"],start:{x:0,y:1,dir:1},
   tiles:[],initial:[],cells:[[1,1],[3,1],[4,1]],
   cases:[{cells:[[1,1],[3,1],[4,1]]},{cells:[[0,1],[2,1],[5,1]]},
          {cells:[[2,1],[3,1]]},{cells:[[1,1],[4,1],[5,1]],hidden:true}],
   brief:"🔨 Build on the 🎯 tiles, and nowhere else",
   intro:["The 🎯 tiles are somewhere else on every row, so counting won't work. Let the robot ask about each tile it stands on, and build only when the answer is yes.",
          "משבצות ה-🎯 נמצאות במקום אחר בכל שורה, אז לספור לא יעבוד. תן לרובוט לשאול על כל משבצת שהוא עומד עליה, ולבנות רק כשהתשובה היא כן."],
   teach:[{code:"robot.build()",txt:["Lays a block on the tile the robot stands on.","מניח בלוק על המשבצת שהרובוט עומד עליה."]},
          {code:"robot.on_target()",txt:["A question: is the robot standing on a 🎯? The answer is `True` or `False`.",
           "שאלה: האם הרובוט עומד על 🎯? התשובה היא `True` או `False`."]},
          {code:"if robot.on_target():\n    robot.build()",txt:["Runs the lines pushed in under it only when the answer is `True`. A line that is not pushed in runs every time.",
           "מריץ את השורות שמוזזות פנימה מתחתיו רק כשהתשובה היא `True`. שורה שלא מוזזת פנימה רצה כל פעם."]},
          {code:"else:",txt:["When you need it: lined up with the `if`, it says what to do when the answer is `False`.",
           "כשצריך: מיושר עם ה-`if`, הוא אומר מה לעשות כשהתשובה היא `False`."]}],
   steps:[["Walk the row: `for i in range(6):`","ללכת לאורך השורה: `for i in range(6):`"],
          ["Inside the loop ask `if robot.on_target():`, and under it, one step further in, `robot.build()`.",
           "בתוך הלולאה תשאל `if robot.on_target():`, ומתחת, עוד צעד פנימה, `robot.build()`."],
          ["Back at the loop's depth, `robot.move()`, so the robot steps on every time.",
           "בחזרה בעומק של הלולאה, `robot.move()`, כדי שהרובוט יתקדם כל פעם."],
          ["A block off the plan fails the row, so the `if` really matters.","בלוק מחוץ לתוכנית מכשיל את השורה, אז ה-`if` באמת חשוב."]],
   hint:["Start with `for i in range(6):`","תתחיל ב-`for i in range(6):`"],
   py:"for i in range(6):\n    if robot.on_target():\n        robot.build()\n    robot.move()"},

  {id:"py_while",em:"🔄",name:"Keep Going",diff:2,xp:35,maxBlocks:3,gw:8,gh:3,
   allowed:["move","turnL","turnR","repeat","whileLoop","if"],start:{x:0,y:1,dir:1},
   tiles:[[5,1,"wall",0]],goal:[4,1],goalType:"reach",
   cases:[{tiles:[[5,1,"wall",0]],goal:[4,1]},{tiles:[[3,1,"wall",0]],goal:[2,1]},
          {tiles:[[7,1,"wall",0]],goal:[6,1]},{tiles:[],goal:[7,1],hidden:true}],
   brief:"Walk to the 🚩 — the wall is somewhere else every time",
   intro:["Four corridors, four lengths, one program. A `for` loop needs a number, and here there isn't one. A `while` loop needs a question instead, and keeps going as long as the answer is `True`.",
          "ארבעה מסדרונות, ארבעה אורכים, תוכנית אחת. לולאת `for` צריכה מספר, וכאן אין. לולאת `while` צריכה במקום זה שאלה, וממשיכה כל עוד התשובה היא `True`."],
   teach:[{code:"robot.is_blocked()",txt:["A question: is the way ahead blocked, by a wall or by the edge?","שאלה: האם הדרך קדימה חסומה, בקיר או בקצה?"]},
          {code:"not",txt:["Turns the answer round: `not True` is `False`.","הופך את התשובה: `not True` זה `False`."]},
          {code:"while not robot.is_blocked():\n    robot.move()",txt:["Asks the question before every turn of the loop, and stops the moment the way is blocked.",
           "שואל את השאלה לפני כל סיבוב של הלולאה, ועוצר ברגע שהדרך חסומה."]}],
   steps:[["Type `while not robot.is_blocked():` and go to a new line.","תקליד `while not robot.is_blocked():` ותרד שורה."],
          ["Inside it, `robot.move()`.","בתוכה, `robot.move()`."],
          ["Run it and watch the same two lines walk every corridor.","תריץ ותראה איך אותן שתי שורות עוברות כל מסדרון."]],
   hint:["Start with `while not robot.is_blocked():`","תתחיל ב-`while not robot.is_blocked():`"],
   py:"while not robot.is_blocked():\n    robot.move()"},

  {id:"py_vars",em:"🔢",name:"Count the Blocks",diff:3,xp:45,maxBlocks:7,gw:8,gh:3,
   allowed:["move","turnL","turnR","repeat","whileLoop","if","setVar","changeVar","say"],start:{x:0,y:1,dir:1},
   tiles:[],cells:[],initial:[[1,1],[3,1],[4,1],[6,1]],goalType:"answer",expect:4,
   question:"How many 🧱 blocks are in the row?",
   cases:[{initial:[[1,1],[3,1],[4,1],[6,1]],expect:4},{initial:[[2,1],[7,1]],expect:2},
          {initial:[[1,1],[2,1],[3,1],[4,1],[5,1]],expect:5},{initial:[[5,1]],expect:1,hidden:true}],
   brief:"Count the 🧱 blocks, then say how many",
   intro:["The robot has to work the number out itself, on every row. A variable is how a program remembers: a box with a name, holding a number.",
          "הרובוט צריך לחשב את המספר בעצמו, בכל שורה. משתנה זה הדרך של תוכנית לזכור: קופסה עם שם, שמחזיקה מספר."],
   teach:[{code:"count = 0",txt:["Makes a box called `count` and puts 0 in it. One `=` means: put this in the box.",
           "יוצר קופסה בשם `count` ושם בה 0. `=` אחד אומר: תשים את זה בקופסה."]},
          {code:"count = count + 1",txt:["Takes what is in the box, adds 1 and puts it back. The short way to write it: `count += 1`.",
           "לוקח את מה שבקופסה, מוסיף 1 ומחזיר. הדרך הקצרה לכתוב את זה: `count += 1`."]},
          {code:"robot.on_block()",txt:["A question: is there a 🧱 block under the robot?","שאלה: האם יש 🧱 בלוק מתחת לרובוט?"]},
          {code:"robot.say(count)",txt:["The robot says what is in the box. That is the answer the level checks.",
           "הרובוט אומר מה יש בקופסה. זאת התשובה שהשלב בודק."]}],
   steps:[["Start the box at 0: `count = 0`","להתחיל את הקופסה מ-0: `count = 0`"],
          ["Walk the 7 tiles with `for i in range(7):`. Inside, move first, then ask `if robot.on_block():`",
           "ללכת 7 משבצות עם `for i in range(7):`. בפנים, קודם לזוז, ואז לשאול `if robot.on_block():`"],
          ["When the answer is `True`: `count = count + 1`","כשהתשובה היא `True`: `count = count + 1`"],
          ["After the loop, back at the left edge: `robot.say(count)`","אחרי הלולאה, שוב בקצה השמאלי: `robot.say(count)`"]],
   hint:["Start with `count = 0`","תתחיל ב-`count = 0`"],
   py:"count = 0\nfor i in range(7):\n    robot.move()\n    if robot.on_block():\n        count = count + 1\nrobot.say(count)"},

  {id:"py_def",em:"🔧",name:"Your Own Command",diff:3,xp:55,maxBlocks:13,gw:12,gh:3,
   allowed:["move","turnL","turnR","build","repeat","if","call"],start:{x:0,y:1,dir:1},
   tiles:[],initial:[],cells:[[0,1],[2,1],[5,1],[7,1],[9,1],[11,1]],
   brief:"Build three pairs: write the job once",
   intro:["Three pairs of 🎯, with different gaps between them, so one loop can't do it. Teach the robot the job once, give it a name, and call the name three times.",
          "שלושה זוגות של 🎯, עם רווחים שונים ביניהם, אז לולאה אחת לא תסתדר. תלמד את הרובוט את העבודה פעם אחת, תן לה שם, ותקרא לשם שלוש פעמים."],
   teach:[{code:"def routine_a():\n    robot.build()\n    robot.move()\n    robot.move()\n    robot.build()",
           txt:["`def` makes a command of your own. The lines pushed in under it are what it does. Writing it doesn't run it yet.",
                "`def` יוצר פקודה משלך. השורות שמוזזות פנימה מתחתיו הן מה שהיא עושה. לכתוב אותה עוד לא מריץ אותה."]},
          {code:"routine_a()",txt:["Runs your command, every line inside it, wherever you write this.","מריץ את הפקודה שלך, כל שורה שבתוכה, בכל מקום שכותבים את זה."]},
          {code:"routine_b",txt:["Here a function is called `routine_a` or `routine_b`: the same two jobs as 🔧 A and 🔧 B in the blocks.",
           "כאן לפונקציה קוראים `routine_a` או `routine_b`: אותן שתי עבודות כמו 🔧 A ו-🔧 B בבלוקים."]}],
   steps:[["At the top, `def routine_a():`, and under it, pushed in, the job: build, move, move, build.",
           "למעלה, `def routine_a():`, ומתחת, מוזז פנימה, העבודה: לבנות, לזוז, לזוז, לבנות."],
          ["Below it, back at the left edge, call `routine_a()`.","מתחת, שוב בקצה השמאלי, לקרוא ל-`routine_a()`."],
          ["Walk 3 steps to the next pair and call it again, then 2 steps and the last call.",
           "ללכת 3 צעדים לזוג הבא ולקרוא לה שוב, ואז 2 צעדים והקריאה האחרונה."],
          ["Written out in full it's 17 steps. You have room for 13.","בלי פונקציה זה 17 צעדים. יש לך מקום ל-13."]],
   hint:["Start with `def routine_a():`","תתחיל ב-`def routine_a():`"],
   py:"def routine_a():\n    robot.build()\n    robot.move()\n    robot.move()\n    robot.build()\n\n"+
      "routine_a()\nfor i in range(3):\n    robot.move()\nroutine_a()\nfor i in range(2):\n    robot.move()\nroutine_a()"},

  {id:"py_algo",em:"🏆",name:"The Biggest Number",diff:3,xp:70,maxBlocks:9,gw:6,gh:2,
   allowed:["move","turnL","turnR","repeat","whileLoop","if","setVar","changeVar","read","say"],start:{x:0,y:1,dir:1},
   tiles:[],cells:[],initial:[],goalType:"answer",question:"What is the biggest number in the row?",
   cases:[{initial:PY_ROW([4,9,2]),expect:9},{initial:PY_ROW([8,1,3]),expect:8},
          {initial:PY_ROW([2,5,7,6]),expect:7},{initial:PY_ROW([3,3,1,5,2]),expect:5,hidden:true}],
   brief:"Say the biggest number in the row",
   intro:["The last lesson puts it all together: a variable, a `while` loop, an `if` and a comparison. One program for every row, including one you never see.",
          "השיעור האחרון מחבר הכול: משתנה, לולאת `while`, `if` והשוואה. תוכנית אחת לכל שורה, כולל אחת שלא תראה."],
   teach:[{code:"x = robot.read()",txt:["Reads the number on the block under the robot into a box.","קורא את המספר שעל הבלוק מתחת לרובוט לתוך קופסה."]},
          {code:"if x > best:",txt:["Compares two numbers. `>` is bigger than, `<` smaller than, and `==` is equal (two equals signs).",
           "משווה בין שני מספרים. `>` זה גדול מ-, `<` קטן מ-, ו-`==` זה שווה (שני סימני שווה)."]},
          {code:"best = x",txt:["Puts what is in one box into another.","שם את מה שיש בקופסה אחת בקופסה אחרת."]}],
   steps:[["Read the first number into `best`: `best = robot.read()`","לקרוא את המספר הראשון לתוך `best`: `best = robot.read()`"],
          ["`while robot.on_block():` read the number into `x`, and if it is bigger than `best`, keep it: `best = x`",
           "`while robot.on_block():` לקרוא את המספר לתוך `x`, ואם הוא גדול מ-`best`, לשמור אותו: `best = x`"],
          ["Still inside the loop: `robot.move()`","עדיין בתוך הלולאה: `robot.move()`"],
          ["After the loop: `robot.say(best)`","אחרי הלולאה: `robot.say(best)`"]],
   hint:["Start with `best = robot.read()`","תתחיל ב-`best = robot.read()`"],
   py:"best = robot.read()\nwhile robot.on_block():\n    x = robot.read()\n    if x > best:\n        best = x\n    robot.move()\nrobot.say(best)"},
];
for(const t of PY_TRACK){ t.pyl=true; if(!t.cells)t.cells=[]; }   // the engine expects a (possibly empty) blueprint

const pyHe=()=>typeof lang!=="undefined"&&lang==="he";
/* one of a pair, in the player's language */
function pyTr(pair){ return Array.isArray(pair)?(pyHe()&&pair[1]?pair[1]:pair[0]):String(pair||""); }
/* a sentence with `code` in it, into `el`: the words as text, the code as
   <code>, so the code is left alone by the Hebrew layer and read LTR */
function pyRich(el,pair){
  const s=pyTr(pair).split("`");
  s.forEach((part,i)=>{
    if(!part)return;
    if(i%2){const c=document.createElement("code");c.textContent=part;el.appendChild(c);}
    else el.appendChild(document.createTextNode(part));
  });
  return el;
}
function pyTrackIndex(id){ return PY_TRACK.findIndex(t=>t.id===id); }
function pyTrackDone(){ const d=player.pyTrack||{}; return PY_TRACK.filter(t=>d[t.id]).length; }
function pyTrackAll(){ return pyTrackDone()>=PY_TRACK.length; }

/* ---- in a lesson ---- */
function pyTrackEnter(i){
  if(i<0||i>=PY_TRACK.length)return;
  mgEnter(JSON.parse(JSON.stringify(PY_TRACK[i])));
  pyTrackMode(true);
  if(typeof nudgeSoon==="function")nudgeSoon();
}
/* Python only: no Blocks tab, no block chips, and the empty editor says
   what THIS lesson's first line is. mgEnter takes it off for every other
   level, and mgExit on the way out. */
function pyTrackMode(on){
  const ed=$("editor"); if(!ed)return;
  ed.classList.toggle("pyl",!!on);
  const h=document.querySelector("#pyHint .ph-les");
  if(h){ h.textContent=""; if(on&&mgState&&mgState.proj.hint)pyRich(h,mgState.proj.hint); }
}
/* the lesson card's body (renderLessonCard in academy.js builds the frame) */
function pyLessonBody(proj,el){
  const add=(cls,tag)=>{const d=document.createElement(tag||"div");if(cls)d.className=cls;el.appendChild(d);return d;};
  if(proj.intro)pyRich(add("ls-intro"),proj.intro);
  if((proj.teach||[]).length){
    add("ls-sec").textContent="🐍 What this code does";
    for(const t of proj.teach){
      const row=add("ls-block ls-py");
      const pre=document.createElement("pre");pre.className="ls-code";
      if(window.CC_EXTRAS)pre.innerHTML=CC_EXTRAS.hl(t.code); else pre.textContent=t.code;
      row.appendChild(pre);
      const tx=document.createElement("span");tx.className="ls-tx";
      row.appendChild(pyRich(tx,t.txt));
    }
  }
  if((proj.steps||[]).length){
    add("ls-sec").textContent="👣 What to do";
    const ol=add("ls-steps","ol");
    proj.steps.forEach((s,n)=>{
      const li=document.createElement("li");
      const k=document.createElement("span");k.className="ls-n";k.textContent=String(n+1);
      li.appendChild(k); li.appendChild(pyRich(document.createElement("span"),s));
      ol.appendChild(li);
    });
  }
}
// called from mgSuccess when a Python lesson is solved
function pyTrackSolved(proj){
  player.pyTrack=player.pyTrack||{};
  const first=!player.pyTrack[proj.id], wasAll=pyTrackAll();
  player.pyTrack[proj.id]=1;
  /* what they typed is theirs to come back to, even when "Next lesson"
     opens the next board without leaving this one first */
  if(mgRobot){player.projPrograms[proj.id]=packProg(mgRobot);if(typeof pyStash==="function")pyStash(proj.id,mgRobot);}
  if(first&&proj.xp)addXP(proj.xp);
  confetti();sfx(760,.08);sfx(1040,.09,.09);
  /* after the last lesson, the first one still to do — if there is one */
  const i=pyTrackIndex(proj.id), st=mgState;
  const nx=i+1<PY_TRACK.length?i+1:PY_TRACK.findIndex(t=>!player.pyTrack[t.id]), next=PY_TRACK[nx];
  /* the whole track, the first time: the one reward that is coins */
  if(!wasAll&&pyTrackAll()){
    coins+=PY_TRACK_COINS;coinFlash();updateHud();saveNow();
    mgWinCard("🐍","PYTHON TRACK COMPLETE!","You write real Python now",
      "+"+PY_TRACK_COINS+" 🪙 — You typed every lesson yourself. Try the 🐍 tab out in the world too!",
      "Awesome! 🎉",{onClose:mgLeaveAfter(st)});
    return;
  }
  saveNow();
  if(next){
    mgWinCard("✅","Lesson "+(i+1)+" of "+PY_TRACK.length,esc(proj.name),
      '<span>Next</span> <b>'+esc(next.em+" "+next.name)+'</b>',"Next lesson ▶",
      {alt:"Not now",onClose:why=>{ if(why!=="cta"||mgState!==st)return;
        /* ⚡ a lesson not yet opened is a new level (power.js) */
        if(typeof powerTicket==="function")powerTicket(next.id,()=>pyTrackEnter(nx)); else pyTrackEnter(nx); }});
  }else{
    mgWinCard("🐍","SOLVED!",esc(proj.name),"Every lesson in the track is done. Replay any of them any time.",
      "Nice! 🎉",{onClose:mgLeaveAfter(st)});
  }
}
/* ---- the page (Play ▸ 🐍 Python) ----
   The same shape as the Academy's: one card that carries on where you
   left off, and under it every lesson as a row of its own. */
function renderPyTrackSection(el){
  const done=pyTrackDone(), total=PY_TRACK.length, all=done>=total;
  const d=player.pyTrack||{}, nextI=PY_TRACK.findIndex(t=>!d[t.id]);
  const h=document.createElement("h4");h.className="qsec";
  h.textContent="🐍 Python — type real code";
  el.appendChild(h);
  const early=typeof academyComplete==="function"&&!academyComplete();
  const go=i=>{$("projects").classList.remove("open");pyTrackEnter(i);};
  const card=ccCard(el,{em:all?"🏆":"🐍",name:"Python Track",cls:"acad-card pyt-card",done:all,
    meta:'<i>'+done+'/'+total+' done</i>'+(all?"":' · <span>next:</span> <span>'+PY_TRACK[nextI].em+' '+esc(PY_TRACK[nextI].name)+'</span>')
      +(early?' · <span>💡 easier after the Academy</span>':""),
    desc:all
      ? "Every lesson typed, not dragged. Replay any of them any time."
      : "Eight lessons with no blocks at all: you type real Python, the language programmers use, and the robot runs it.",
    badge:all?"🔁":"▶",ticket:PY_TRACK[nextI<0?0:nextI].id,
    onTap:()=>go(nextI<0?0:nextI)});
  card.dataset.pytrack="card";
  PY_TRACK.forEach((t,i)=>{
    const isDone=!!d[t.id], isNext=i===nextI;
    const row=ccCard(el,{em:t.em,name:t.name,cls:"acad-lesson"+(isNext?" hot":""),done:isDone,
      meta:'<i>Lesson '+(i+1)+'</i>'+(isDone?' · <i>✓</i>':isNext?' · <i>next</i>':''),
      badge:isDone?"🔁":"▶",ticket:t.id,
      onTap:()=>go(i)});
    row.dataset.pylesson=String(i);
  });
}
