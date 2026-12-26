"use strict";
/* =====================================================================
   Run, Rocky!: every word of it, in both languages
   ---------------------------------------------------------------------
   Always [English, Hebrew], and {0} is filled in. They are here and not in
   i18n.js because they have code in them, names of things that are pictures, and
   numbers that are counted: the dictionary would match half of a sentence and
   leave the other. The screen says translate="no", so it keeps out.

   `why` answers a wrong number on a door: the names in it are chase-ask.js's.
   `friends` are who waits at the stations, one every fifty metres. `l` is which of
   the cave's creatures it is (deep-art.js), `f` that it is a she.
   ===================================================================== */
const CHASE_TXT={
  title:["Run, Rocky!","רוץ, רוקי!"],
  go:["Down we go!","יורדים!"], goFrom:["Starting at {0} m","מתחילים מ־{0} מטר"], again:["Again!","שוב!"], home:["Home","הביתה"], on:["Go on down","ממשיכים לרדת"], up:["Up, with the gems","עולים עם היהלומים"],
  m:["{0} m","{0} מ׳"], metres:["m","מטר"], best:["Your record","השיא שלך"], town:["The town","העיר"],
  meet:["{0} m to go, and you meet {1}","עוד {0} מטר ופוגשים את {1}"], meetS:["{0} m to go to Rolly's secret","עוד {0} מטר לסוד של רולי"],
  near:["{0} m to go: {1}","עוד {0} מטר: {1}"], who:["Who is here?","מי גר כאן?"], secret:["Rolly's secret","הסוד של רולי"], secretIs:["All this time he only wanted to give Rocky back the ball he forgot upstairs!","כל הזמן הזה הוא רק רצה להחזיר לרוקי את הכדור ששכח למעלה!"], secretGo:["Friends. And on we go!","חברים. וממשיכים לרדת!"], secretGet:["{0} gems, and nobody has been deeper.","{0} יהלומים, ואף אחד לא היה עמוק יותר."], secretSub:["Nobody has been this deep.","אף אחד עוד לא היה כל כך עמוק."], endless:["And on it goes, with no end","וממשיכים הלאה, בלי סוף"],
  with:["Comes with me","בא איתי"], withF:["Comes with me","באה איתי"], withNot:["Take along","לקחת איתי"], start:["Start from here","להתחיל מכאן"], starts:["We start here","מתחילים כאן"], grow:["Make stronger","לחזק"], top:["As strong as can be","הכי חזק שיש"], topF:["As strong as can be","הכי חזקה שיש"], stage:["Level {0}","רמה {0}"], two:["Two friends can come. Take one off first.","שני חברים יכולים לבוא. קודם מורידים אחד."], few:["{0} more gems are needed","חסרים עוד {0} יהלומים"],
  wait:["Rocky is waiting","רוקי מחכה"], waitToo:["And so is Rolly.","וגם רולי."], came:["{0} lives in your town now!","{0} גר עכשיו בעיר שלך!"], cameF:["{0} lives in your town now!","{0} גרה עכשיו בעיר שלך!"],
  over:["Rolly got you!","רולי תפס אותך!"], out:["Back home","חזרנו הביתה"], rec:["New record!","שיא חדש!"], got:["Gems","יהלומים"], gates:["Gates","שערים"], first:["First try","בפעם הראשונה"],
  tag1:["Got you!","תפסתי!"], phew:["Phew!","פיו, כמעט!"], flow:["In a row: {0}","ברצף: {0}"], fever:["Super fast!","סופר מהיר!"],
  woke:["Rolly is awake! He wants to play tag.","רולי התעורר! הוא רוצה לשחק תופסת."], saved:["{0} saved you!","{0} הציל אותך!"], saved0:["Saved!","ניצלת!"],
  hintKey:["What is in the way? {0} Press {1}","מה עומד בדרך? {0} לוחצים {1}"], hintRun:["The code is ready. Press ▶","הקוד מוכן. לוחצים ▶"],
  hintNext:["Write the next gate now, before Rocky gets there!","כבר אפשר לכתוב את השער הבא, לפני שרוקי מגיע!"], hintTwo:["Two things, again and again. Write them once.","שני דברים, שוב ושוב. כותבים כל אחד פעם אחת."],
  hintFix:["Something here is wrong. Tap it, then tap the right one.","משהו כאן לא נכון. נוגעים בו, ואז במה שנכון."], hintPick:["The code is ready. Which way does it fit?","הקוד כבר מוכן. לאיזו דרך הוא מתאים?"], hintAsk:["Some are hidden. The mushroom's colour tells what is there.","חלק מוסתרים. הצבע של הפטרייה מגלה מה יש שם."],
  hintTimes:["How many times? Pick a loop, then what it does.","כמה פעמים? בוחרים לולאה, ואז מה עושים בה."], hintEnd:["Done with the loop? Come out of it.","סיימנו את הלולאה? יוצאים ממנה."],
  wrong:["{0} here! The code said {1}","כאן יש {0}! הקוד אמר {1}"], short:["The code ended, and there is more to go: {0}","הקוד נגמר, ונשארו עוד {0}"], open:["The question has no answer yet","לשאלה עוד אין תשובה"], full:["No room. Maybe a loop?","אין יותר מקום. אולי לולאה?"], tapFirst:["First tap what is wrong","קודם נוגעים במה שלא נכון"], ahead:["You are fast! Rocky is on his way.","איזו מהירות! רוקי כבר מגיע."],
  left:["{0} more here! It is {1}.","כאן צריך עוד {0}! זה {1}."],
  num:["number","מספר"], box:["the box","הקופסה"], if:["if","אם"], else:["else","אחרת"], while:["while","כל עוד"], each:["each","לכל"], in:["in","מתוך"], even:["even","זוגי"], asMany:["as many times as it says","כמה פעמים שכתוב"],
  hintNums:["It says ×{0}: this one takes {0} times.","כתוב עליו \u200e×{0}: צריך לעשות את זה {0} פעמים."], hintSharp:["Each one says another number. ×# is as many times as it says.","על כל אחד כתוב מספר אחר. \u200e×# זה כמה פעמים שכתוב עליו."],
  hintAskN:["The number tells what is inside. Which question fits the open ones?","המספר מגלה מה יש בפנים. איזו שאלה מתאימה לפתוחים?"], hintAskN1:["The number tells what is inside. What do we do when it is big, and what when it is not?","המספר מגלה מה יש בפנים. מה עושים כשהוא גדול, ומה כשלא?"],
  q_count:["The door asks: how many times does its code do {0}?","הדלת שואלת: כמה פעמים הקוד שלה עושה {0}?"], q_box:["The door asks: which number is in {0} at the end?","הדלת שואלת: איזה מספר יש ב־{0} בסוף?"], q_fn:["The door does the same to every number. What comes out now?","הדלת עושה אותו דבר לכל מספר. מה ייצא עכשיו?"], q_list:["The numbers go one by one. What is in {0} at the end?","עוברים על המספרים אחד אחד. מה יש ב־{0} בסוף?"], q_gap:["A number is missing in the code. Which one gives {0}?","חסר מספר בקוד. איזה מספר נותן {0}?"], needs:["We need {0}.","צריך {0}."], hintBig:["The station's door! Its code tells which number opens it.","הדלת של התחנה! הקוד שלה מגלה איזה מספר פותח אותה."],
  cameOut:["It is {0}.","יצא {0}."],
  why:{once:["The loop goes round {0} times, not once.","הלולאה חוזרת {0} פעמים, לא פעם אחת."],more:["Close! Count the rounds of the loop.","קרוב! סופרים כמה סיבובים יש ללולאה."],only:["Count only {0}.","סופרים רק {0}."],two:["It is there twice in every round.","בכל סיבוב זה קורה פעמיים."],before:["There is one more, before the loop.","יש עוד אחד, לפני הלולאה."],after:["There is one more, after the loop.","יש עוד אחד, אחרי הלולאה."],both:["There are two loops. Add them up.","יש כאן שתי לולאות. מחברים אותן."],nest:["A loop in a loop: {0} times {1}.","לולאה בתוך לולאה: {0} פעמים {1}."],and1:["Every round has one more, after the small loop.","בכל סיבוב יש עוד אחד, אחרי הלולאה הקטנה."],
    was:["There was already {0} in the box.","בקופסה כבר היה {0}."],then:["After that it says +{0}.","אחר כך כתוב \u200e+{0}."],minus:["At the end it takes {0} away.","בסוף מורידים {0}."],minusR:["Every round takes {0} away.","בכל סיבוב מורידים {0}."],small:["Every small number takes 1 away.","כל מספר קטן מוריד 1."],near:["So close!","ממש קרוב!"],dbl:["×2 is twice as much, not two more.","\u200e×2 זה פי שניים, לא עוד שניים."],order:["In order: first ×2, and only then the rest.","לפי הסדר: קודם \u200e×2, ורק אז השאר."],out:["What stands after the loop happens once.","מה שאחרי הלולאה קורה רק פעם אחת."],both2:["Both things happen in every round.","בכל סיבוב קורים שני הדברים."],
    yes:["{0} is more than {1}, so it does the first.","{0} גדול מ־{1}, אז עושים את הראשון."],no:["{0} is not more than {1}, so it does the second.","{0} לא גדול מ־{1}, אז עושים את השני."],one:["Only one of the two happens.","רק אחד מהשניים קורה."],then2:["Something happens to it on the way.","בדרך משהו משתנה בו."],each2:["The question is asked again in every round.","שואלים את השאלה מחדש בכל סיבוב."],until:["It goes on as long as it is more than {0}.","ממשיכים כל עוד זה גדול מ־{0}."],stop:["It stops once it is not more than {0}.","עוצרים ברגע שזה כבר לא גדול מ־{0}."],until2:["It goes on as long as it is less than {0}.","ממשיכים כל עוד זה קטן מ־{0}."],stop2:["It stops once it is not less than {0}.","עוצרים ברגע שזה כבר לא קטן מ־{0}."],
    all:["It adds up all of the numbers.","מחברים את כל המספרים."],sum:["It adds the numbers up, it does not count them.","מחברים את המספרים, לא סופרים אותם."],big:["Only the ones over {0} count.","סופרים רק את מי שגדול מ־{0}."],cnt:["It adds 1 each time, not the number.","כל פעם מוסיפים 1, לא את המספר."],keep:["The largest one so far stays in the box.","בקופסה נשאר הכי גדול עד עכשיו."],keep2:["The smallest one so far stays in the box.","בקופסה נשאר הכי קטן עד עכשיו."],evens:["Only the even ones are added.","מחברים רק את הזוגיים."],mach:["What does it do to a number? Try it on the first two.","מה היא עושה למספר? בודקים על שני הראשונים."],none:["And now with other numbers.","ועכשיו עם מספרים אחרים."]},
  way:["Way {0}","דרך {0}"], out1:["Out of the loop","יוצאים מהלולאה"], end:["to the end","עד הסוף"], times:["{0} times","{0} פעמים"], ask:["Blue?","כחול?"], mem:["Last code","הקוד הקודם"], mem1:["Last","הקודם"], del:["Delete","למחוק"], run:["Run","להריץ"], close:["Close","לסגור"], code:["The code","הקוד"], level:["How hard","רמת קושי"], gems:["{0} gems","{0} יהלומים"],
  st:["Station {0} m","תחנה, {0} מטר"], dance:["Dance with me, and I'll come with you!","רוקדים איתי, ואני באה איתכם!"], danceM:["Dance with me, and I'll come with you!","רוקדים איתי, ואני בא איתכם!"], danceNo:["Almost! Look again at how I dance.","כמעט! תסתכלו שוב איך רוקדים."],
  joins:["{0} is coming with us!","{0} מצטרף אלינו!"], joinsF:["{0} is coming with us!","{0} מצטרפת אלינו!"], lives:["From now on also lives in your town.","מעכשיו גם גר בעיר שלך."], livesF:["From now on also lives in your town.","מעכשיו גם גרה בעיר שלך."],
  choose:["One rule for the way. Until the next station Rocky does it by himself.","חוק אחד לדרך. עד התחנה הבאה רוקי עושה את זה לבד."],
  hintOwn:["Rocky does what has {0} by himself. Write only the rest.","מה שיש עליו {0} רוקי עושה לבד. כותבים רק את השאר."],
  looks:["Rocky's looks","הארון של רוקי"], looksSub:["For gems. This is how you see him, all the way down.","ביהלומים. ככה רואים אותו לאורך כל הדרך."], wears:["Wearing","לובש"],
  rule:{own:[["When he meets {0}","כשיש {0}"]], near:[["When Rolly is near","כשרולי קרוב"],["Run faster","רוץ מהר"],"🏃"], gem:[["When there is a gem","כשיש יהלום"],["Take two","קח שניים"],"💎"], save:[["When Rolly gets him","כשרולי תופס"],["Slip away, once","ברח, פעם אחת"],"⛑️"]},
  lv:[["Easygoing","בנחת"],["Beginners","מתחילים"],["Advanced","מתקדמים"],["Champions","אלופים"]],
  lvs:[["No Rolly. Think as long as you like.","בלי רולי. חושבים כמה זמן שרוצים."],["The loop is there. You say what goes in it.","הלולאה כבר מוכנה. כותבים מה יש בתוכה."],["You pick the loops and crack the doors.","בוחרים לולאות, ומפצחים דלתות."],["Loops in loops, ifs, and hard doors.","לולאה בתוך לולאה, תנאים ודלתות קשות."]],
  act:{rock:["Mine","חצוב"],water:["Bridge","גשר"],root:["Chop","חתוך"],door:["Open","פתח"],ice:["Melt","המס"],pit:["Jump","קפוץ"],fire:["Put out","כבה"],mL:["Left","שמאלה"],mR:["Right","ימינה"],mJ:["Hop","קפוץ"],mS:["Spin","הסתובב"]},
  is:{rock:["a rock","סלע"],water:["water","מים"],root:["roots","שורשים"],door:["a door","דלת"],ice:["ice","קרח"],pit:["a hole","בור"],fire:["fire","אש"],mL:["left","שמאלה"],mR:["right","ימינה"],mJ:["a hop","קפיצה"],mS:["a spin","סיבוב"]},
  /* who waits at each station, 50 metres apart: the creature's number in deep-art.js, its name, is it a she, and what it does at each of its three levels */
  friends:[
    {l:6,n:["Lantern Beetle","חיפושית הפנס"],f:1,p:[
      ["Lights up the first 3 steps of your code, while you write it.","מאירה את שלושת הצעדים הראשונים של הקוד, עוד בזמן שכותבים."],
      ["Lights up the first 5 steps of your code, while you write it.","מאירה את חמשת הצעדים הראשונים של הקוד, עוד בזמן שכותבים."],
      ["Lights up every step of your code, while you write it.","מאירה כל צעד של הקוד, עוד בזמן שכותבים."]]},
    {l:8,n:["Cave Bat","עטלף המערות"],f:0,p:[
      ["Remembers your last code. One key writes all of it.","זוכר את הקוד האחרון שלך. מקש אחד כותב את כולו."],
      ["Remembers your last 2 codes. One key writes a whole code.","זוכר את שני הקודים האחרונים שלך. מקש אחד כותב קוד שלם."],
      ["Remembers your last 3 codes. One key writes a whole code.","זוכר את שלושת הקודים האחרונים שלך. מקש אחד כותב קוד שלם."]]},
    {l:7,n:["Moss Turtle","צב האזוב"],f:0,p:[
      ["Slows Rolly down.","מאט את רולי."],
      ["Slows Rolly down more.","מאט את רולי עוד יותר."],
      ["Slows Rolly down a lot.","מאט את רולי הרבה."]]},
    {l:9,n:["Crystal Hedgehog","קיפוד הגבישים"],f:0,p:[
      ["Rolly got you? He saves you once, and you go on.","רולי תפס? הוא מציל אתכם פעם אחת, וממשיכים."],
      ["Rolly got you? He saves you twice, and you go on.","רולי תפס? הוא מציל אתכם פעמיים, וממשיכים."],
      ["Rolly got you? He saves you 3 times, and you go on.","רולי תפס? הוא מציל אתכם שלוש פעמים, וממשיכים."]]},
    {l:10,n:["Air Jellyfish","מדוזת האוויר"],f:1,p:[
      ["Every gem is worth double.","כל יהלום שווה כפול."],
      ["Every gem is worth 3 times as much.","כל יהלום שווה פי שלושה."],
      ["Every gem is worth 4 times as much.","כל יהלום שווה פי ארבעה."]]},
    {l:14,n:["Glow Owl","הינשוף הזוהר"],f:0,p:[
      ["Shows what comes again and again, at every other gate.","מראה מה חוזר על עצמו, בכל שער שני."],
      ["Shows what comes again and again, at every gate.","מראה מה חוזר על עצמו, בכל שער."],
      ["Shows what comes again and again, and how many times.","מראה מה חוזר על עצמו, וגם כמה פעמים."]]},
    {l:13,n:["Stone Lizard","לטאת האבן"],f:1,p:[
      ["You run faster on the way between gates.","רצים מהר יותר בין השערים."],
      ["You run even faster on the way between gates.","רצים עוד יותר מהר בין השערים."],
      ["You run a lot faster on the way between gates.","רצים הרבה יותר מהר בין השערים."]]},
    {l:12,n:["Flying Fish","הדג המעופף"],f:0,p:[
      ["Rolly wakes up one gate later.","רולי מתעורר שער אחד מאוחר יותר."],
      ["Rolly wakes up 2 gates later.","רולי מתעורר שני שערים מאוחר יותר."],
      ["Rolly wakes up 3 gates later.","רולי מתעורר שלושה שערים מאוחר יותר."]]},
    {l:11,n:["Walking Mushroom","הפטרייה המהלכת"],f:1,p:[
      ["One more place in every code.","עוד מקום אחד בכל קוד."],
      ["2 more places in every code.","עוד שני מקומות בכל קוד."],
      ["3 more places in every code.","עוד שלושה מקומות בכל קוד."]]}
  ]
};
