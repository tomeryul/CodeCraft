"use strict";
/* =====================================================================
   Hebrew
   ---------------------------------------------------------------------
   The game builds most of its UI by regenerating innerHTML on every
   render, across thirty files. Threading a t() call through all of them
   would touch every one and still miss the next new string. js/ui-icons.js
   already solved the same shape of problem for emoji — watch text nodes,
   swap what you recognise — so this follows that pattern: one dictionary
   of whole strings, one MutationObserver, no changes to the callers.

   Whole-string matches only. A partial or word-level match would maul a
   player's challenge name, a robot's name, a number or a line of Python.

   The font needs nothing: styles.css already declares the Fredoka Hebrew
   subset with unicode-range U+0590-05FF, and sw.js already caches it, so
   Hebrew renders in the same face as the rest of the game.
   ===================================================================== */
(function(){
if(window.__i18n)return; window.__i18n=1;

/* Zones never translated: real code, the player's own text, and the
   canvas. A dictionary hit inside a Python listing would be a bug. */
const SKIP=new Set(["SCRIPT","STYLE","CANVAS","TEXTAREA","INPUT","PRE","CODE"]);
/* Only the Python listing itself. An earlier version also skipped #palette
   and #programWrap to protect user text, but those hold the block names —
   the most important words in the game to translate — and it left the
   palette in English. What protects a player's own variable or challenge
   name is that matching is whole-string: nothing in the dictionary is a
   name anyone would choose.
   It was the whole #pyTab while that tab was a listing and one sentence;
   now it is an editor with a hint, a message and a row of keys, and those
   are read like any other part of the game. The code in it is in <pre>,
   <textarea> and <code>, which SKIP above already leaves alone. */
const SKIP_IN="#pyCode,.mono,#wkBody,#townCard,.jb";

const HE={
/* QA: the object menu's titles, whole (see "{s} — what to do?" in HE_T) */
"📦 Chest — what to do?":"📦 תיבה — מה לעשות?",
"🌉 Bridge — what to do?":"🌉 גשר — מה לעשות?",
/* ---- splash ---- */
"CodeCraft — Program Your World":"CodeCraft — תכנת את העולם שלך",
"A living open world where":"עולם פתוח וחי שבו",
"everything runs on your code":"הכול רץ על הקוד שלך",
"Program robots. Automate everything. Build your empire.":
  "תכנת רובוטים. תהפוך הכול לאוטומטי. תבנה אימפריה.",
"▶ Play":"▶ שחק",
"🌍 Open world":"🌍 עולם פתוח","🧩 Block coding":"🧩 תכנות בבלוקים",
"🐍 Real Python":"🐍 פייתון אמיתי","⚙️ Automation":"⚙️ אוטומציה","🦉 AI mentor":"🦉 מנטור AI",

/* ---- world + editor chrome ---- */
"🧩 Code":"🧩 קוד","🔨 Build":"🔨 בנייה",
"🗺️ Board":"🗺️ לוח","🧩 Blocks":"🧩 בלוקים","🐍 Python":"🐍 פייתון",
"Board":"לוח","Blocks":"בלוקים","Python":"פייתון",
"RESET":"איפוס","STEP":"צעד","SPEED":"מהירות",
"Run":"הרצה","Stop":"עצירה","The world":"העולם","Your code":"הקוד שלך",
"＋ robot":"＋ רובוט",

/* ---- the menu ---- */
"Everything in the game":"כל מה שיש במשחק",
"Your world keeps running.":"העולם שלך ממשיך לרוץ בינתיים.",
"Next up":"הבא בתור",
"Play":"לשחק","Create":"ליצור","Your world":"העולם שלך",
/* the tab bar's pages (tabbar.js, hub.js) */
"Main navigation":"ניווט ראשי","Everything to play":"כל מה שאפשר לשחק",
"Lessons, puzzles and levels to beat.":"שיעורים, חידות ושלבים לפתור.",
"Make levels for other players.":"תבנה שלבים לשחקנים אחרים.",
"Your robot, your world, your save.":"הרובוט שלך, העולם שלך, השמירה שלך.",
"Academy":"אקדמיה","lessons":"שיעורים",
"Puzzle Chapters":"פרקי חידות","Build Projects":"פרויקטי בנייה",
"Tower Mode":"מצב מגדל","Community":"קהילה",
"New challenge":"אתגר חדש","New tower level":"שלב מגדל חדש",
"My Challenges":"האתגרים שלי","yours":"שלך",
"My Functions":"הפונקציות שלי","reusable":"לשימוש חוזר",
"How to design":"איך לעצב","guide":"מדריך",
"Shop":"חנות","robots & upgrades":"רובוטים ושדרוגים",
"Style":"סטייל","dress your robots":"להלביש את הרובוטים",
"Open":"לפתוח",
"Settings":"הגדרות","sound & world":"צליל ועולם",
"Market Orders":"הזמנות מהשוק","on a clock":"על השעון",
"Quests":"משימות","progress":"התקדמות",
"Account & save":"חשבון ושמירה","sign in · export":"התחברות · ייצוא",

/* ---- destination pages ---- */
"Harder coding challenges — finished builds appear in your world!":
  "אתגרי תכנות קשים יותר — מה שתסיים לבנות מופיע בעולם שלך!",
"Design a great challenge":"לעצב אתגר טוב",
"Six rules and five starters.":"שישה כללים וחמישה לוחות פתיחה.",
"Ask anything about your code.":"שאל כל דבר על הקוד שלך.",
"Sound, language and your name.":"צליל, שפה והשם שלך.",
"Save once, use it everywhere.":"שמור פעם אחת, השתמש בכל מקום.",
"New pieces unlock as you level up.":"כל רמה פותחת חלקים חדשים.",
"Dress your robots. New pieces unlock as you level up.":
  "תלביש את הרובוטים שלך. פריטים חדשים נפתחים כשאתה עולה רמה.",
/* the Style sheet: slot labels, the two preview poses, and the pieces */
"Hat":"כובע","Outfit":"תלבושת","Shoes":"נעליים","None":"אין",
/* ---- make a piece ---- */
"Make a piece":"להכין אביזר",
"Paint your own. It shows up in Style with the rest.":
  "תצייר משלך. זה מופיע בסטייל יחד עם כל השאר.",
"Paint it, or build it out of boxes and read the HTML it means.":
  "תצייר אותו, או תבנה אותו מקופסאות ותקרא את ה-HTML שהוא אומר.",
/* build mode: boxes, and the code they mean */
"Paint":"ציור","Build":"בנייה",
"Box":"ריבוע","Tile":"אריח","Pill":"גלולה","Dot":"עיגול",
"Front":"קדימה","Add a box":"להוסיף קופסה",
"Add a box first!":"קודם תוסיף קופסה!",
"That is as many boxes as one piece can hold.":
  "זה מספר הקופסאות המקסימלי לאביזר אחד.",
"Add a box to start. Drag it to move it, drag its corner to resize it.":
  "תוסיף קופסה כדי להתחיל. תגרור אותה כדי להזיז, ותגרור את הפינה כדי לשנות גודל.",
"This is your piece written in HTML and CSS — the language every web page is made of. Your boxes and this code always match.":
  "זה האביזר שלך כתוב ב-HTML וב-CSS — השפה שכל אתר באינטרנט עשוי ממנה. הקופסאות שלך והקוד הזה תמיד תואמים.",
"This is your piece written in HTML and CSS — the language every web page is made of. Tap any value to change it exactly.":
  "זה האביזר שלך כתוב ב-HTML וב-CSS — השפה שכל אתר באינטרנט עשוי ממנה. תלחץ על כל ערך כדי לשנות אותו בדיוק.",
"Copy code":"להעתיק את הקוד",
"Copied! Paste it into an HTML file to see it in a browser.":
  "הועתק! תדביק את זה בקובץ HTML כדי לראות את זה בדפדפן.",
"Could not copy — select the code and copy it by hand.":
  "לא הצלחתי להעתיק — תסמן את הקוד ותעתיק ידנית.",
"Class name":"שם ה-class",
/* the box model and the layout */
"Inside":"בתוך","Measured from":"נמדד מ",
"One <div> wears this class.":"<div> אחד לובש את ה-class הזה.",
"It holds nothing yet.":"היא לא מחזיקה כלום עדיין.",
"It holds one box.":"היא מחזיקה קופסה אחת.",
"its top-left":"הפינה השמאלית העליונה","its centre":"המרכז שלה",
"left and top name its middle — that is translate(-50%, -50%) in the code.":
  "left ו-top מציינים את המרכז שלה — זה translate(-50%, -50%) בקוד.",
"left and top name its top-left corner, the way a browser measures by default.":
  "left ו-top מציינים את הפינה השמאלית העליונה שלה, כמו שדפדפן מודד כברירת מחדל.",
/* the three tabs, and what the Layout tab groups its rows under. Every
   property name below is missing on purpose: `display`, `padding` and the
   rest are identifiers and stay as written, and an entry that maps a word
   to itself is the shape that froze the game once already. */
"Boxes":"קופסאות","Code":"קוד","Layout":"פריסה",
"More":"עוד","Less":"פחות",
/* the level designer */
"Setup":"הגדרות","Save":"לשמור","Brick":"לבנה","Ground":"קרקע","Pit":"בור","Start":"התחלה","Erase":"למחוק",
/* the Cyber Lab's designer: its tools, its one setting, and what it says
   when a board is not yet a level */
"Flag":"דגל","Wall":"קיר","Key":"מפתח",
/* the fourth tab: everything about DESIGNING the level, out of the way of
   the board it acts on */
"Design":"עיצוב",
/* the rest of the flat designer's tools, and what each of them does —
   eleven glyphs in a row was eleven things to guess */
"Target":"מטרה","Block":"קובייה","Door":"דלת","Portal":"שער","Plate":"לחצן",
"Gate":"מחסום","One-way":"כיוון אחד",
"The tiles the robot has to fill with blocks. Give one a number below and only that exact block will do.":
  "המשבצות שהרובוט צריך למלא בקוביות. תן לאחת מספר למטה ורק הקובייה הזאת בדיוק תתאים.",
"Where the robot begins, facing right.":"מאיפה הרובוט מתחיל, פונה ימינה.",
"Nothing walks through it. Walls are what make a board a maze instead of an open field.":
  "שום דבר לא עובר דרכו. קירות זה מה שהופך לוח למבוך במקום שדה פתוח.",
"Two portals of the same colour are a pair: step on one and the robot comes out of the other.":
  "שני שערים באותו צבע הם זוג: תדרוך על אחד והרובוט יוצא מהשני.",
"The robot may not step OFF this tile against the arrow. Turn the arrow below.":
  "הרובוט לא יכול לרדת מהמשבצת הזאת נגד כיוון החץ. תסובב את החץ למטה.",
/* the Tower designer's five */
"How high a tower of bricks has to stand here when the player is done. Tap to add one level, hold to clear the tile.":
  "כמה גבוה מגדל הלבנים צריך לעמוד כאן כשהשחקן מסיים. לחיצה מוסיפה קומה, החזקה מנקה את המשבצת.",
"Raises the land itself. The robot starts standing on the ground, so it only has to build what is ABOVE it.":
  "מרים את הקרקע עצמה. הרובוט מתחיל לעמוד על הקרקע, אז הוא צריך לבנות רק את מה שמעליה.",
"Where the robot begins. Tap the same tile again to turn it round.":
  "מאיפה הרובוט מתחיל. לחיצה נוספת על אותה משבצת מסובבת אותו.",
"Clears everything on the tile — brick, ground and pit.":
  "מנקה הכול מהמשבצת — לבנה, קרקע ובור.",
/* its guide: the sheet, its sections, and every line in it. Each one is
   its own element with nothing inside it, so each matches whole-string —
   which is why this mode is translated and the flat guide is not. */
"Design a Cyber level":"לעצב שלב סייבר",
"What every piece does, then four boards to start from.":
  "מה כל חלק עושה, ואז ארבעה לוחות להתחיל מהם.",
"Guide":"מדריך",
"🧩 The pieces, and what each one does":"🧩 החלקים, ומה כל אחד עושה",
"📝 The two kinds of note":"📝 שני סוגי הפתקים",
"⛔ What Strikes does":"⛔ מה הזדמנויות עושה",
"🪜 Build one from nothing, in six taps":"🪜 לבנות אחד מאפס, בשש לחיצות",
"🔀 The hard version: several codes, one program":"🔀 הגרסה הקשה: כמה קודים, תוכנית אחת",
"Tap one and it lands on your canvas, already working. Solve it, then change the numbers and the walls until it is yours.":
  "תלחץ על אחד והוא נוחת על הלוח שלך, כבר עובד. תפתור אותו, ואז תשנה את המספרים ואת הקירות עד שהוא שלך.",
/* the tools, as the guide and the strip both say them */
"Where the robot has to get to. Every level needs exactly one — tap the flag again to take it away.":
  "לאן שהרובוט צריך להגיע. כל שלב צריך בדיוק אחד — תלחץ על הדגל שוב כדי להוריד אותו.",
"Where the robot begins, facing right. Put it on the far side of the keypad from the flag.":
  "מאיפה הרובוט מתחיל, פונה ימינה. תשים אותו בצד של מקלדת הקוד שהוא לא צד הדגל.",
"Nothing walks through it. The usual shape: a wall across the board with ONE gap, and the keypad in the gap.":
  "שום דבר לא עובר דרכו. הצורה הרגילה: קיר לרוחב הלוח עם פתח אחד, ומקלדת הקוד בפתח.",
"Clears whatever is on the tile you tap.":"מנקה כל מה שיש על המשבצת שתלחץ עליה.",
/* the two notes */
"Plain note":"פתק רגיל",
"Anybody could have written it. It might be the code. It might be a lie.":
  "כל אחד יכול היה לכתוב אותו. אולי זה הקוד. אולי זה שקר.",
"It carries a wax seal, and the seal says who wrote it.":
  "יש עליו חותם שעווה, והחותם אומר מי כתב אותו.",
"Use one note":"תשתמש בפתק אחד",
"Your level is about reading a secret somebody wrote down.":
  "השלב שלך עוסק בקריאת סוד שמישהו רשם.",
"Use two, one of them sealed":"תשתמש בשניים, אחד מהם חתום",
"Your level is about not believing the wrong one.":
  "השלב שלך עוסק בלא להאמין לזה הלא-נכון.",
/* strikes */
"1, 2 or 3":"1, 2 או 3",
"A wrong code costs nothing. The player can guess forever, so keep the code under 20 or your level is a wall.":
  "קוד שגוי לא עולה כלום. השחקן יכול לנחש לנצח, אז תשאיר את הקוד מתחת ל-20 או שהשלב שלך הוא קיר.",
"That one setting decides what your level is about. With Strikes off a loop can guess its way in, so the level is about looping. With Strikes on guessing is dead, so the level is about finding out — and the code had better be written somewhere.":
  "ההגדרה האחת הזאת קובעת במה השלב שלך עוסק. עם הזדמנויות כבוי, לולאה יכולה לנחש את דרכה פנימה, אז השלב עוסק בלולאות. עם הזדמנויות דלוק, ניחוש מת, אז השלב עוסק במציאה — וכדאי מאוד שהקוד יהיה כתוב איפשהו.",
"The game checks this for you: a keypad that jams, with its code on no note, is refused before you can save it.":
  "המשחק בודק את זה בשבילך: מקלדת קוד שנתקעת, שהקוד שלה לא על אף פתק, נדחית עוד לפני שתוכל לשמור.",
/* six taps */
"Tap the left end of the middle row.":"תלחץ על הקצה השמאלי של השורה האמצעית.",
"Tap every tile of one column except the middle one.":
  "תלחץ על כל משבצת בעמודה אחת חוץ מהאמצעית.",
"Tap a tile in front of the keypad and give it the same number.":
  "תלחץ על משבצת לפני מקלדת הקוד ותיתן לה את אותו מספר.",
"Tap the far side of the wall.":"תלחץ על הצד הרחוק של הקיר.",
"Write the program yourself and press ▶.":"תכתוב את התוכנית בעצמך ותלחץ ▶.",
/* inputs */
"This is the trick the three hardest built-in levels are made of, and it is two taps.":
  "זה הטריק ששלושת השלבים המובנים הקשים ביותר עשויים ממנו, והוא שתי לחיצות.",
"One program, every board":"תוכנית אחת, כל הלוחות",
"A program that types 58 into the keypad passes the first board and fails the rest. Only a program that reads the note gets through all of them.":
  "תוכנית שמקלידה 58 למקלדת עוברת את הלוח הראשון ונכשלת בכל השאר. רק תוכנית שקוראת את הפתק עוברת את כולם.",
/* the four starter boards */
"The simplest lock":"המנעול הפשוט ביותר","guessing":"ניחוש",
"Write it on a note":"תכתוב את זה על פתק",
"A code and a key":"קוד ומפתח","two factors":"שני גורמים",
"One note is lying":"פתק אחד משקר",
"Strikes":"הזדמנויות","off":"כבוי","Code — tap to type":"קוד — לחץ כדי להקליד",
"Number for this tile (0–9999):":"מספר למשבצת הזאת (0–9999):",
"🔐 Cyber design — a keypad, something that says what its code is, and a 🚩 flag past it.":
  "🔐 עיצוב סייבר — מקלדת קוד, משהו שאומר מה הקוד שלה, ו-🚩 דגל מעבר לה.",
"✅ Solved — 💾 Save it, or 🌍 Publish it for everyone.":
  "✅ נפתר — 💾 תשמור, או 🌍 תפרסם לכולם.",
"✅ Solved — 💾 Save it, or 📤 Send it to a friend.":
  "✅ נפתר — 💾 תשמור, או 📤 תשלח לחבר.",
"No 🚩 flag yet — tap the Flag tool and put one where the robot has to get to.":
  "עדיין אין 🚩 דגל — תבחר בכלי הדגל ותשים אחד במקום שהרובוט צריך להגיע אליו.",
"The 🚩 flag is under the robot — it would win before it moved.":
  "ה-🚩 דגל נמצא מתחת לרובוט — הוא היה מנצח לפני שזז.",
"No 🔢 keypad on the board — this is a walking puzzle, not a Cyber level.":
  "אין 🔢 מקלדת קוד על הלוח — זאת חידת הליכה, לא שלב סייבר.",
"A 🗝️ Keypad + Key needs a 🔑 key somewhere on the board, or it never opens.":
  "🗝️ מקלדת קוד + מפתח צריכה 🔑 מפתח איפשהו על הלוח, אחרת היא לא נפתחת לעולם.",
"⛔ Strikes only matters when there is a keypad to jam.":
  "⛔ הזדמנויות משנה רק כשיש מקלדת קוד שיכולה להיתקע.",
"Every note is sealed, so 🔏 sealed note ahead can never tell two apart — add a plain 📝 note to make it a choice.":
  "כל הפתקים חתומים, אז 🔏 פתק חתום לפנים לא יכול להבדיל בין שניים — תוסיף 📝 פתק רגיל כדי שתהיה בחירה.",
"Your own keypad — set the code, prove it, publish it":
  "מקלדת הקוד שלך — תקבע את הקוד, תוכיח אותה, תפרסם אותה",
"Build a lock of your own and put it in front of everybody.":
  "תבנה מנעול משלך ותשים אותו מול כולם.",
"Your Cyber level is live for everyone who plays it!":"שלב הסייבר שלך באוויר לכל מי שמשחק!",
"Players everywhere can now try to crack your keypad!":"שחקנים בכל מקום יכולים עכשיו לנסות לפצח את מקלדת הקוד שלך!",
"🧩 Block budget":"🧩 תקציב בלוקים","↔️ Width":"↔️ רוחב","↕️ Height":"↕️ גובה",
"Nothing on the board yet.":"עדיין אין כלום על הלוח.",
"Nothing on the board yet — go to the 🗺️ Board tab and tap tiles.":
  "עדיין אין כלום על הלוח — תעבור ללשונית 🗺️ לוח ותלחץ על משבצות.",
"Now write it in 🧩 Blocks and press ▶ — a level counts as a level once you have solved it yourself.":
  "עכשיו תכתוב את זה ב-🧩 בלוקים ותלחץ ▶ — שלב נחשב שלב רק אחרי שפתרת אותו בעצמך.",
"✅ Solved — 💾 Save it, ➕ Add another level, or 🌍 Publish it.":
  "✅ נפתר — 💾 תשמור, ➕ תוסיף עוד שלב, או 🌍 תפרסם.",
"✅ Solved — 💾 Save it, ➕ Add another level, or 📤 Send it to a friend.":
  "✅ נפתר — 💾 תשמור, ➕ תוסיף עוד שלב, או 📤 תשלח לחבר.",
"Tap blocks below to write your program.":"לחץ על בלוקים למטה כדי לכתוב את התוכנית שלך.",
"Then press ▶ to run it on the board.":"אחר כך לחץ ▶ כדי להריץ אותה על הלוח.",
"· back to front, tap twice to open one":"· מאחור לפנים, לחץ פעמיים כדי לפתוח אחת",
"· this component's, back to front":"· של הקונפוננטה הזאת, מאחור לפנים",
"Shape":"צורה","· border-radius, shared by the class":"· border-radius, משותף ל-class",
"No colour — just a div":"בלי צבע — רק div",
/* the Layout tab's cards: a question each, and what it means */
"Where":"איפה","Inside what, and where in it":"בתוך מה, ואיפה בתוכו",
"Size":"גודל","How wide and how tall":"כמה רחב וכמה גבוה",
"The corners, and the turn":"הפינות, והסיבוב",
"Space around":"רווח מסביב","Padding, border and margin — the box model":"padding, border ו-margin — מודל הקופסה",
"Boxes inside":"קופסאות בפנים","How it arranges what it holds":"איך היא מסדרת את מה שהיא מחזיקה",
"The box every other box is inside":"הקופסה שכל שאר הקופסאות בתוכה",
"Nothing inside yet. Open another box, set its Inside to this one, and arrange them here.":
  "עדיין אין כלום בפנים. פתח קופסה אחרת, קבע לה Inside לתוך זו, וסדר אותן כאן.",
"Which box this one lives inside. Everything inside a box moves with it, and measures its width and height against it.":
  "בתוך איזו קופסה זו נמצאת. כל מה שבתוך קופסה זז איתה, ומודד את הרוחב והגובה שלו לפיה.",
"Colour":"צבע","· shared by the class":"· משותף ל-class",
"worn, live · pick a pose":"לבוש, חי · בחר תנוחה",
"This one was painted. The boxes you build here take its place when you save.":
  "את זה ציירת. הקופסאות שתבנה כאן יחליפו אותו כשתשמור.",
"Done with this value":"סיימתי עם הערך הזה",
"This box":"הקופסה הזאת","The piece":"האביזר",
"one component":"קונפוננטה אחת","whole piece":"כל האביזר",
"Add a box in Boxes first — a rule is always about something.":
  "קודם תוסיף קופסה בקופסאות — כלל תמיד מדבר על משהו.",
"Choose a box in Boxes, and its rule appears here.":
  "תבחר קופסה בקופסאות, והכלל שלה יופיע כאן.",
"The box it lives in lays it out, so left and top are not used — justify-content, align-items and its own margin are what move it.":
  "הקופסה שהיא נמצאת בתוכה מסדרת אותה, אז left ו-top לא בשימוש — justify-content, align-items וה-margin שלה הם שמזיזים אותה.",
"Everything inside a box moves with it, and measures its width and height against it.":
  "כל מה שבתוך קופסה זז איתה, ומודד את הרוחב והגובה שלו לפיה.",
"Pick a tool under the board and tap tiles to design a level.":
  "בחר כלי מתחת ללוח ולחץ על משבצות כדי לעצב שלב.",
"Write a program":"לכתוב תוכנית",
"Add a block, and its Python appears here — line for line.":"תוסיף בלוק, והפייתון שלו יופיע כאן — שורה מול שורה.",
"Publish yours":"לפרסם משלך",
"Learn how a web page is built":"ללמוד איך בונים דף אינטרנט",
"Stop the lesson":"לעצור את השיעור",
"🎩 You built a hat out of HTML and CSS!":"🎩 בנית כובע מ-HTML ומ-CSS!",
/* margin, padding and border are NOT listed: a CSS property name is an
   identifier and stays as written, and an entry that maps a word to itself
   is the shape that froze the game once already — the observer sees a write
   that changes nothing, queues a record for it, and never stops. */
"The layout places this box — change justify-content or its margin.":
  "הפריסה ממקמת את הקופסה הזאת — תשנה את justify-content או את ה-margin שלה.",
/* the component screen */
"Component":"קונפוננטה",
"One class, on its own — the robot still shows the rest.":
  "class אחד, לבד — והרובוט עדיין מראה את כל השאר.",
"Tap any value like this one to change it":"תלחץ על כל ערך כמו זה כדי לשנות אותו",
"Done":"סיימתי",
"One class, and every box that wears it. Change the rule and they all change; the code above is the whole component.":
  "class אחד, וכל קופסה שלובשת אותו. תשנה את הכלל וכולן משתנות; הקוד למעלה הוא כל הקונפוננטה.",
"This is your piece written in HTML and CSS — the language every web page is made of. Tap a class name to open that component on its own.":
  "זה האביזר שלך כתוב ב-HTML וב-CSS — השפה שכל אתר באינטרנט עשוי ממנה. תלחץ על שם של class כדי לפתוח את הקונפוננטה הזאת לבד.",
/* the CSS property names the editing strip echoes. They are the words in
   the stylesheet, so they stay as they are written there — a property is
   an identifier, not a sentence. */
/* the palette's colour names — they are also the words that end up in the
   class names, so a child sees the swatch they tapped in the stylesheet */
"Gold":"זהב","Sand":"חול","Amber":"ענבר","Coral":"אלמוג","Cherry":"דובדבן",
"Blush":"ורוד","Sky":"שמיים","Ocean":"אוקיינוס","Leaf":"עלה","Pine":"אורן",
"Violet":"סגול","Snow":"שלג","Cloud":"ענן","Stone":"אבן","Cocoa":"קקאו","Ink":"דיו",
"Name it":"לתת שם","Clear":"לנקות","Save":"לשמור","Delete":"למחוק",
"Piece name":"שם האביזר",
"Smooth":"חלק","Blocky":"מרובע",
"My piece":"האביזר שלי","Eraser":"מחק",
"Paint something first!":"קודם תצייר משהו!",
"Make your own hat":"להכין כובע משלך",
"Make your own outfit":"להכין תלבושת משלך",
"Make your own shoes":"להכין נעליים משלך",
"Hard Hat":"קסדה","Top Hat":"מגבעת","Graduate":"בוגר","Ranger":"פרש",
"Crown":"כתר","Party":"מסיבה",
"Hi-Vis Vest":"אפוד זוהר","Builder Apron":"סינר בנאי","Stripes":"פסים",
"Hoodie":"קפוצ׳ון","Lab Coat":"חלוק מעבדה","Cape":"גלימה",
"Work Boots":"מגפי עבודה","Sneakers":"נעלי ספורט","Wellies":"מגפי גשם",
"Rocket Boots":"מגפי רקטה",
"Quests & Progress":"משימות והתקדמות",
"Finish goals, claim rewards, level up!":"תסיים מטרות, תאסוף פרסים, תעלה רמה!",
"Byte — your AI mentor":"Byte — המנטור שלך",
"Ask me anything about coding or your robots!":"תשאל אותי כל דבר על תכנות או על הרובוטים שלך!",
"Ask Byte something…":"תשאל את Byte משהו…",
"🛒 Robo-Mart":"🛒 רובו-מרט",
"Sell resources near the market 🏪, then power up your automation empire!":
  "תמכור חומרים ליד השוק 🏪, ואז תשדרג את אימפריית האוטומציה שלך!",
"Upgrade your robots.":"שדרג את הרובוטים שלך.",
"Done":"סיום",

/* ---- shop ---- */
"Get":"לקנות","Sell":"למכור",
"New Robot":"רובוט חדש","Bigger Bag":"תיק גדול יותר",
"Speed Boost":"האצה","Sell the Bank":"למכור את הבנק",
"More robots = more automation! It spawns at your home base.":
  "עוד רובוטים = עוד אוטומציה! הוא מופיע בבסיס הבית שלך.",

/* ---- settings ---- */
"Sound, your name, and what happens to your world.":
  "צליל, השם שלך, ומה קורה לעולם שלך.",
"Sound":"צליל","Tools, coins and your robot's own voice.":"כלים, מטבעות והקול של הרובוט.",
"Music":"מוזיקה",
"A tune for the world, one for levels, birds and waves.":"מנגינה לעולם, מנגינה לשלבים, ציפורים וגלים.",
"Language":"שפה",
/* "English · עברית" needs no entry: it is already in both languages, and a
   string the dictionary does not know is left exactly as it is. As an entry
   that translated to itself it was the trigger for the freeze above. */
"Turn on":"להפעיל","Turn off":"לכבות","Change":"שנה","None":"אין",
"New World":"עולם חדש",
"Erase everything and generate a fresh world.":"למחוק הכול ולייצר עולם חדש.",
"Reset":"לאפס",
"What other players see on challenges you publish.":
  "מה שחקנים אחרים רואים על אתגרים שאתה מפרסם.",
"Their challenges are hidden from you.":"האתגרים שלהם מוסתרים ממך.",
"You haven't hidden anyone.":"לא הסתרת אף אחד.",
"Show all":"להציג הכול",
"Export a copy":"ייצוא עותק","Import a save":"ייבוא שמירה",
"💾 Your save":"💾 השמירה שלך",

/* ---- account, privacy, age gate ---- */
"When were you born?":"מתי נולדת?",
"We turn this into a yes-or-no straight away and keep only that — the date itself is never saved.":
  "אנחנו הופכים את זה לכן-או-לא מיד ושומרים רק את זה — התאריך עצמו לא נשמר בכלל.",
"Continue":"להמשיך","Privacy policy":"מדיניות פרטיות",
"Delete your account":"מחיקת החשבון שלך",
"This cannot be undone. Nobody can get any of it back for you — not even us.":
  "אין דרך לבטל את זה. אף אחד לא יוכל להחזיר לך שום דבר — גם לא אנחנו.",
"Keep my account":"להשאיר את החשבון","Delete everything":"למחוק הכול",
"Sign in":"התחברות",
"Report a challenge":"לדווח על אתגר",
"Tell us what's wrong. Three reports takes a challenge down for everyone, and it disappears for you straight away.":
  "תספר לנו מה לא בסדר. שלושה דיווחים מורידים אתגר לכולם, ואצלך הוא נעלם מיד.",

/* ---- creator ---- */
"Design guide & starter boards":"מדריך עיצוב ולוחות התחלה",
"Rename challenge":"לשנות את שם האתגר",
"Split into inputs — this board becomes input 1":"פצל לקלטים — הלוח הזה הופך לקלט 1",
"Starter routines: off":"שגרות פתיחה: כבוי",
"⭐ Easy":"⭐ קל",
/* a level's difficulty, three bars on its row (challenges.js ccDiff), read aloud */
"Difficulty: easy":"קושי: קל","Difficulty: medium":"קושי: בינוני","Difficulty: hard":"קושי: קשה",
"always":"תמיד",

/* ---- the Design tab: its six sections, and what each one is for ---- */
"Kind of level":"סוג השלב","A flat 2D board":"לוח שטוח דו-ממדי",
"Tap a kind to switch to it. Switching clears the board you built.":
  "תלחץ על סוג כדי לעבור אליו. מעבר מוחק את הלוח שבנית.",
"The board":"הלוח",
"How big it is, and how many blocks the player is allowed to use.":
  "כמה הוא גדול, וכמה בלוקים מותר לשחקן להשתמש.",
"Blocks the player gets":"הבלוקים שהשחקן מקבל",
"Tap one to give it to them or take it away. Dimmed means they will not have it.":
  "תלחץ על אחד כדי לתת אותו או לקחת אותו. מעומעם אומר שלא יהיה לו.",
"What the player reads":"מה שהשחקן קורא",
"The level's name, and the line they see when it opens.":
  "השם של השלב, והשורה שהוא רואה כשהוא נפתח.",
"Make it harder":"להקשות",
"Optional. Each of these asks the player for something more.":
  "לא חובה. כל אחד מאלה דורש מהשחקן עוד משהו.",
"When it is ready":"כשהוא מוכן",
"Save keeps it for you. Publish puts it in front of everybody.":
  "שמירה שומרת אותו אצלך. פרסום מציג אותו לכולם.",

/* ---- what each block does, written for whoever is HANDING it out ----
   Four of the twenty carry an emoji inside the sentence and live in
   HE_RAW instead; see the note there. "Move" is not here either — the
   academy already teaches that sentence, so the block reuses it. */
"Does nothing, for a moment. Give it out when something on the board needs time to change — a jammed keypad cooling down.":
  "לא עושה כלום, לרגע. תן אותו כשמשהו על הלוח צריך זמן כדי להשתנות — מקלדת תקועה שמתקררת.",
"Turns on the spot, to the left. It does not move — turning costs a block and changes only which way the robot looks.":
  "מסתובב במקום, שמאלה. הוא לא זז — סיבוב עולה בלוק ומשנה רק לאן הרובוט מסתכל.",
"The same, to the right. Without one of these a robot can only ever walk in a straight line.":
  "אותו דבר, ימינה. בלי אחד מאלה רובוט יכול ללכת רק בקו ישר.",
"Drops a brick on the tile the robot is STANDING on. To lay a row the robot builds, then moves on, then builds again — which is what a loop is for.":
  "מניח לבנה על המשבצת שהרובוט עומד עליה. כדי להניח שורה הרובוט בונה, ואז זז, ואז בונה שוב — וזה בדיוק מה שלולאה נועדה לה.",
"Lifts the brick the robot is standing on and carries it. Give it out with ⤵️ Drop on any level that asks for things to be put in order.":
  "מרים את הלבנה שהרובוט עומד עליה ונושא אותה. תן אותו יחד עם ⤵️ הנח בכל שלב שמבקש לסדר דברים.",
"Ends a routine and hands a number back to whoever called it. This is what turns “do these steps” into “work this out for me”.":
  "מסיים שגרה ומחזיר מספר למי שקרא לה. זה מה שהופך “תעשה את הצעדים האלה” ל“תחשב לי את זה”.",
"Does the blocks inside it a set number of times. This is how a short program does a long job — keep it out and your level can only be walked step by step.":
  "מבצע את הבלוקים שבתוכו מספר פעמים קבוע. ככה תוכנית קצרה עושה עבודה ארוכה — בלעדיו אפשר לעבור את השלב שלך רק צעד־צעד.",
"Asks a question before every turn and keeps going while the answer is yes. Give it out when the player cannot know the number in advance.":
  "שואל שאלה לפני כל סיבוב וממשיך כל עוד התשובה כן. תן אותו כשהשחקן לא יכול לדעת את המספר מראש.",
"Asks a question right now and only runs the blocks inside when the answer is yes. This is what lets the robot LOOK at your board instead of following a memorised route.":
  "שואל שאלה עכשיו ומריץ את הבלוקים שבפנים רק אם התשובה כן. זה מה שנותן לרובוט להסתכל על הלוח שלך במקום ללכת לפי מסלול שנלמד בעל פה.",
"Puts a number in a named box, so the program can remember something. A counter starts life here.":
  "שם מספר בקופסה עם שם, כדי שהתוכנית תוכל לזכור משהו. מונה מתחיל את חייו כאן.",
"Adds to a box — plus one each time round a loop, or plus the key that unscrambles a note.":
  "מוסיף לקופסה — פלוס אחד בכל סיבוב של לולאה, או פלוס המפתח שמפענח פתק.",
"A loop that counts as it goes: 1, 2, 3… and the blocks inside can use the number it is on. Trying every code from 1 to 10 is one of these.":
  "לולאה שסופרת תוך כדי: 1, 2, 3… והבלוקים שבפנים יכולים להשתמש במספר שהיא נמצאת בו. לנסות כל קוד מ-1 עד 10 זו אחת כזאת.",
"The robot says a number out loud. On a level that asks a question, this is how the answer is given.":
  "הרובוט אומר מספר בקול. בשלב ששואל שאלה, ככה נותנים את התשובה.",
"Runs a job the player wrote once and named. The blocks inside are counted once however many times it is called — that is what makes it worth doing.":
  "מריץ עבודה שהשחקן כתב פעם אחת ונתן לה שם. הבלוקים שבפנים נספרים פעם אחת לא משנה כמה פעמים קוראים לה — זה מה שהופך את זה למשתלם.",
"Steps UP onto a brick exactly one level high. Any higher and the robot cannot reach — which is why a tall tower needs a stair, not a wall.":
  "עולה על לבנה בגובה של קומה אחת בדיוק. גבוה מזה והרובוט לא מגיע — ולכן מגדל גבוה צריך מדרגות, לא קיר.",
"Steps DOWN exactly one level. Give it out on a board the robot starts high up on.":
  "יורד קומה אחת בדיוק. תן אותו בלוח שהרובוט מתחיל בו גבוה.",
"Picks a brick back UP off the tile in front, so a robot that built the wrong thing can undo it.":
  "מרים לבנה בחזרה מהמשבצת שלפניו, כדי שרובוט שבנה את הדבר הלא נכון יוכל לבטל.",
"➕ Add level":"➕ להוסיף שלב","🌍 Publish":"🌍 לפרסם",
"🚚 Move":"🚚 להזיז","🗑 Delete":"🗑 למחוק",

/* ---- blocks ---- */
"Move":"קדימה","Turn Left":"פנה שמאלה","Turn Right":"פנה ימינה",
"Collect":"אסוף","Chop":"כרות","Mine":"כרה","Scoop":"שאב","Drop":"הנח",
"Water it":"השקה","Lift":"הרם","Build":"בנה","Rest":"נוח","Wait":"חכה",
"Repeat":"חזור","Forever":"לתמיד","While":"כל עוד","If":"אם",
"Face Nearest":"פנה לקרוב","Walk To":"לך אל","Go Home":"חזור הביתה",
"Sell All":"מכור הכול","Bank All":"הפקד הכול",
"Set":"קבע","Count":"מנה","Read":"קרא","Say":"אמור",
"Call":"קרא לפונקציה","Give Back":"החזר","Call It":"תן שם",
"Tell Team":"ספר לצוות","Go To Call":"חזור לקורא","Give Bag":"תן תיק",
"BASICS":"בסיס","LOOPS":"לולאות","LOGIC":"לוגיקה",
"MEMORY":"זיכרון","SMART":"חכם","FUNCTIONS":"פונקציות",

/* ---- the journey, which the menu shows as "Next up" ---- */
"Finish the Starter Academy":"לסיים את אקדמיית הפתיחה",
"Six short lessons, and you know the blocks.":"שישה שיעורים קצרים, והבלוקים אצלך.",
"Send your robot for wood":"לשלוח את הרובוט להביא עץ",
"🚶 Walk To 🌳, then 🪓 Chop":"🚶 לך אל 🌳, ואז 🪓 כרות",
"Sell what you gathered":"למכור את מה שאספת",
"Add 🚶 Walk To 🏪, then ⤵️ Drop":"הוסף 🚶 לך אל 🏪, ואז ⤵️ הנח",
"Do it again — with a loop":"לעשות את זה שוב — עם לולאה",
"Put your blocks inside ♾️ Forever":"שים את הבלוקים בתוך ♾️ לתמיד",
"Bring a whole bag":"להביא תיק מלא",
"❓ If the 🎒 bag is full, only then sell":"❓ אם ה-🎒 תיק מלא, רק אז מוכרים",
"Hire a second robot":"לגייס רובוט שני",
"100 🪙 in the shop. Two work at once.":"100 🪙 בחנות. שניים עובדים יחד.",
"Fill an order at the market":"למלא הזמנה בשוק",
"Sell the market what it asks for.":"מוכרים לשוק את מה שהוא מבקש.",
"Finish a Build Project":"לסיים פרויקט בנייה",
"A blueprint to fill in. What you build appears in your world.":
  "תוכנית בנייה למלא. מה שתבנה מופיע בעולם שלך.",
"Build upwards in Tower Mode":"לבנות למעלה במצב מגדל",
"The board gets a third dimension. You can only reach one brick above your feet.":
  "הלוח מקבל מימד שלישי. אתה מגיע רק לגובה לבנה אחת מעל הרגליים שלך.",
"Design a challenge of your own":"לעצב אתגר משלך",
"Draw a board, prove it can be solved, then share it with everyone.":
  "צייר לוח, הוכח שאפשר לפתור אותו, ואז שתף אותו עם כולם.",
"Starter Academy":"אקדמיית הפתיחה",
"Levels by other players.":"שלבים של שחקנים אחרים.",
"A lesson for every block.":"שיעור קצר לכל בלוק.",
"One new trick a chapter.":"טריק חדש אחד בכל פרק.",
"Each joins your world.":"מה שתסיים — בעולם שלך.",
"The board, with height.":"אותו לוח, עם גובה.",
"Levels you designed.":"שלבים שעיצבת.",
"Your world on any device.":"העולם שלך, בכל מכשיר.",
"Tower Mode — 3D":"מצב מגדל — 3D",

/* ---- Cyber Lab ----
        The level names and the lessons on the celebration card carry no
        emoji at all, so they live here rather than in HE_RAW. */
"Cyber Lab":"מעבדת סייבר",
"Locks, codes, lying notes.":"מנעולים, קודים ושקרים.",
"Locks to open, notes that lie — and why a long password is a strong one.":
  "מנעולים לפתוח, פתקים שמשקרים — ולמה סיסמה ארוכה היא סיסמה חזקה.",
"security":"אבטחה","Cyber":"סייבר","codes tried":"קודים שנוסו",
"Try Code":"נסה קוד",
"Ten Codes":"עשרה קודים","One More Digit":"עוד ספרה אחת",
"On a Sticky Note":"על פתק דביק","With a Key":"עם מפתח",
"Never Trust a Note":"לא סומכים על פתק",
"Three Strikes":"שלוש הזדמנויות","Two Kinds of Proof":"שני סוגי הוכחה",
"The Open Window":"החלון שנשאר פתוח","Never the Same Twice":"אף פעם לא אותו הדבר",
"The Lookalike":"הכפיל","Who Went Through":"מי עבר כאן",
"I · Secrets":"א׳ · סודות",
"What a secret is, and what breaks one.":"מה זה סוד, ומה שובר אותו.",
"II · Locks that fight back":"ב׳ · מנעולים שנלחמים בחזרה",
"What a lock worth the name does about all that.":"מה מנעול ששווה את שמו עושה עם כל זה.",
"III · Never trust what you are told":"ג׳ · אף פעם אל תאמין למה שאומרים לך",
"The program's own side of it — and the hard ones.":"הצד של התוכנית עצמה — ואלה הקשים.",
"keypad jammed":"מקלדת הקוד נתקעה","sealed note ahead":"פתק חתום לפנים",
"Keypad":"מקלדת קוד","Keypad + Key":"מקלדת קוד + מפתח",
"Note":"פתק","Sealed note":"פתק חתום",
"LOCK OPENED!":"המנעול נפתח!","Got it! 🎉":"הבנתי! 🎉",
"A one-digit code has ten possibilities, and a loop went through all ten before you could blink. A real computer does it millions of times faster. That is the whole reason a short secret is not a secret.":
  "לקוד בן ספרה אחת יש עשר אפשרויות, ולולאה עברה על כל העשר לפני שהספקת למצמץ. מחשב אמיתי עושה את זה מיליון פעמים יותר מהר. זאת כל הסיבה שסוד קצר הוא לא סוד.",
"One more digit turned ten guesses into a hundred. Every digit you add multiplies the work by ten, so eight digits is a hundred million. That is why a long password is a strong one — not because it is clever, because it is long.":
  "ספרה אחת נוספת הפכה עשרה ניחושים למאה. כל ספרה שאתה מוסיף מכפילה את העבודה בעשר, אז שמונה ספרות זה כבר מאה מיליון. בגלל זה סיסמה ארוכה היא סיסמה חזקה — לא כי היא חכמה, אלא כי היא ארוכה.",
"Nobody guessed this code: it was written down next to the door it opens. Programs do exactly this — a password typed into the code itself, or left in a file that ships with the app. A secret anybody can read is not a secret, however long it is.":
  "אף אחד לא ניחש את הקוד הזה: הוא היה כתוב ליד הדלת שהוא פותח. תוכניות עושות בדיוק את זה — סיסמה שנכתבה בתוך הקוד עצמו, או נשארה בקובץ שנשלח יחד עם האפליקציה. סוד שכל אחד יכול לקרוא הוא לא סוד, לא משנה כמה הוא ארוך.",
"The note by itself was useless — it needed the key (+3) before it meant anything. That is encryption: a message anybody may see, that only the key turns back into the secret. Real keys are far bigger than 3, but the shape is exactly this.":
  "הפתק לבדו לא היה שווה כלום — הוא היה צריך את המפתח (+3) כדי להגיד משהו. זאת הצפנה: הודעה שכל אחד יכול לראות, שרק המפתח הופך אותה בחזרה לסוד. מפתחות אמיתיים גדולים הרבה יותר מ-3, אבל הצורה היא בדיוק זאת.",
"The note by the door said 5, and the door did not open. Anything handed to a program can be wrong — by mistake, or as a lie, from somebody who wants in. That is the rule underneath most of security: check what you are given before you act on it. A program that believes whatever it is handed is a program somebody else is driving.":
  "הפתק ליד הדלת אמר 5, והדלת לא נפתחה. כל דבר שמוסרים לתוכנית יכול להיות שגוי — בטעות, או כשקר, ממישהו שרוצה להיכנס. זה הכלל שמתחת לרוב האבטחה: תבדוק מה נתנו לך לפני שאתה פועל לפיו. תוכנית שמאמינה לכל מה שמוסרים לה היא תוכנית שמישהו אחר נוהג בה.",
"Nothing about the code got harder — the lock just stopped being polite. Three guesses and it makes you wait, so a million guesses would take years instead of a second. That is why a real login locks you out, and it is the cheapest defence there is.":
  "שום דבר בקוד לא נעשה קשה יותר — המנעול פשוט הפסיק להיות נחמד. שלושה ניחושים והוא מכריח אותך לחכות, אז מיליון ניחושים ייקחו שנים במקום שנייה. בגלל זה התחברות אמיתית נועלת אותך בחוץ, וזאת ההגנה הכי זולה שיש.",
"Two proofs, and they are different KINDS of proof: a code is something you know, a key is something you have. Steal one and you still have nothing. That is what the second step on your parents' phone is doing — and it is why it is worth the extra three seconds.":
  "שתי הוכחות, והן מסוגים שונים: קוד זה משהו שאתה יודע, מפתח זה משהו שיש לך. תגנוב אחד ועדיין אין לך כלום. זה מה שהשלב השני בטלפון של ההורים שלך עושה — ובגלל זה הוא שווה את שלוש השניות הנוספות.",
"The code was perfect and it did not matter, because nobody left the wall finished. Real break-ins look like this far more often than they look like guessing: the forgotten window, the account nobody switched off, the page that was never meant to be public. A lock is only as good as the wall it is in.":
  "הקוד היה מושלם וזה לא עזר, כי אף אחד לא סיים לבנות את הקיר. פריצות אמיתיות נראות ככה הרבה יותר מאשר כמו ניחושים: החלון ששכחו, החשבון שאף אחד לא סגר, הדף שלא היה אמור להיות פומבי. מנעול שווה בדיוק כמו הקיר שהוא נמצא בו.",
"Your program never knew the code and opened every door anyway — because it asked instead of remembering. That is a one-time code: the six digits your parents' phone shows for thirty seconds and then throws away. A secret that is different every time cannot be stolen once and used forever.":
  "התוכנית שלך אף פעם לא ידעה את הקוד ובכל זאת פתחה כל דלת — כי היא שאלה במקום לזכור. זה קוד חד-פעמי: שש הספרות שהטלפון של ההורים שלך מראה לשלושים שניות ואז זורק. סוד שהוא אחר בכל פעם אי אפשר לגנוב פעם אחת ולהשתמש בו לנצח.",
"The forgery copied the number almost perfectly — 53 for 58 — because that is the easy part. What it could not copy was the seal: WHO the note came from. This is phishing, and it is how most people actually get caught: a message that looks right, from an address that is one letter wrong. Read the sender, not the message.":
  "הזיוף העתיק את המספר כמעט מושלם — 53 במקום 58 — כי זה החלק הקל. מה שהוא לא הצליח להעתיק זה החותם: מי כתב את הפתק. זה פישינג, וככה רוב האנשים באמת נתפסים: הודעה שנראית נכון, מכתובת ששגויה באות אחת. תקרא את השולח, לא את ההודעה.",
"Nobody told you where to look — you found it because one line did not match the rest. That is what reading a log is, and it is most of how break-ins are actually caught: not a siren, just an entry at a strange hour from a place nobody has ever logged in from. In real logs the odd one is not always the biggest, but looking for the one that does not fit always is the job.":
  "אף אחד לא אמר לך איפה לחפש — מצאת את זה כי שורה אחת לא התאימה לשאר. זה מה שקריאת יומן היא, וככה רוב הפריצות באמת נתפסות: לא צופר, פשוט רישום בשעה מוזרה ממקום שאף אחד מעולם לא התחבר ממנו. ביומנים אמיתיים החריג הוא לא תמיד הגדול ביותר, אבל לחפש את זה שלא מתאים — זאת תמיד העבודה.",

/* ---- palette headings (CSS uppercases them, the DOM text is title case) ---- */
"Basics":"בסיס","Loops":"לולאות","Logic":"לוגיקה","Smart":"חכם",
"Memory":"זיכרון","Functions":"פונקציות","Teamwork":"עבודת צוות",

/* ---- the editor's empty state, which the <b> around the robot's name
        splits into separate text nodes ---- */
"Tap blocks below to program":"לחץ על בלוקים למטה כדי לתכנת את",
"Try:":"נסה:",
"new blocks go in here":"בלוקים חדשים נכנסים לכאן",
"when the answer is no":"כשהתשובה לא",
"Main":"ראשי",

/* ---- the world's block editor (world-editor.js) ---- */
"Tap ＋ Add a block to start.":"לחץ על ＋ כדי להוסיף את הבלוק הראשון.",
"Add a block":"הוספת בלוק","Add inside":"להוסיף בפנים","Add a block here":"להוסיף בלוק כאן",
"Where to?":"לאן ללכת?","Which piece?":"איזה חלק?","A hint":"רמז","What is it called?":"איך קוראים לזה?","Which question?":"על מה לשאול?","Compare numbers":"השוואת מספרים",
"Get another robot":"עוד רובוט",
"Add a block to Else":"להוסיף בלוק ל״אחרת״","Run the blocks when":"מתי הבלוקים רצים",
"Run every robot":"להפעיל את כל הרובוטים","Stop every robot":"לעצור את כל הרובוטים",

/* ---- 👣 the step on the strip over the program (firststeps.js) ---- */
"Your blocks inside":"הבלוקים שלך בפנים","The selling inside":"המכירה בפנים",
"Now watch your robot.":"עכשיו תסתכל על הרובוט.",
"Walk first. Then the robot is next to it.":"קודם הולכים, ואז הרובוט עומד ליד.",
"🪓 Chop is for trees. Send it to a 🌳.":"🪓 כרות מתאים לעצים. תשלח אותו אל 🌳.",
"⛏️ Mine is for rocks. A 🌳 needs 🪓 Chop.":"⛏️ כרה מתאים לסלעים. ל-🌳 צריך 🪓 כרות.",
"🪣 Scoop is for water. A 🌳 needs 🪓 Chop.":"🪣 שאב מתאים למים. ל-🌳 צריך 🪓 כרות.",
"The first log is in the bag!":"בול העץ הראשון כבר בתיק!",
"Your first coins!":"המטבעות הראשונים שלך!",
"Look: it goes again, all by itself.":"תראה: הוא יוצא שוב, לגמרי לבד.",
"A whole bag in one trip!":"תיק שלם בסיבוב אחד!",
/* an empty loop or If takes in the blocks next to it (world-editor.js) */
"Put the block above inside":"להכניס את הבלוק שמעל",
"Put the block below inside":"להכניס את הבלוק שמתחת",
/* the cards of the first hour */
"YOUR FIRST SALE!":"המכירה הראשונה שלך!",
"Now teach your robot to do it again and again, all by itself. These blocks are yours:":
  "עכשיו תלמד את הרובוט לעשות את זה שוב ושוב, לגמרי לבד. הבלוקים האלה כבר שלך:",
"Show me":"לראות איך","Show me where":"לראות איפה",
"Your robots can ask!":"הרובוטים שלך יכולים לשאול!",
"One log a trip is a lot of walking. Ask first: is the bag full? Only then go and sell.":
  "בול עץ אחד בכל סיבוב זה המון הליכה. קודם שואלים: התיק מלא? רק אז הולכים למכור.",
"New on your team":"חדש בצוות שלך",
"Hello! I have no program yet. What should I do?":"שלום! עוד אין לי תוכנית. מה לעשות?",
"The same as":"לעבוד כמו","Something new":"לכתוב תוכנית חדשה",

/* ---- 📜 the program as rules (rules.js); the short words are in SCOPED ---- */
"Once, from the top":"פעם אחת, מלמעלה למטה","Again and again":"שוב ושוב",
"Every round, from the top rule down.":"בכל סיבוב, מהחוק העליון ולמטה.",
"Delete this rule":"למחוק את החוק","Close this rule":"לסגור את החוק",
"These never run: the ♾️ loop above never ends.":"אלה אף פעם לא רצים: לולאת ה-♾️ שלמעלה לא נגמרת.",
"Nothing inside yet.":"עדיין אין כלום בפנים.",
"No program yet.":"עדיין אין תוכנית.",
"Start with a rule, or write it in 🧩 Blocks.":"אפשר להתחיל בחוק, או לכתוב ב-🧩 בלוקים.",

/* ---- block conditions and pickers (shown inside If / While blocks) ---- */
"tree ahead":"עץ לפנים","rock ahead":"סלע לפנים","iron ahead":"ברזל לפנים",
"water ahead":"מים לפנים","wall ahead":"קיר לפנים","pit ahead":"בור לפנים",
"key ahead":"מפתח לפנים","locked door ahead":"דלת נעולה לפנים",
"closed gate ahead":"שער סגור לפנים","number ahead":"מספר לפנים",
"block under me":"בלוק מתחתיי","number under me":"מספר מתחתיי",
"carrying a block":"נושא בלוק","number I'm holding":"המספר שאני מחזיק",
"bag full":"התיק מלא","bag empty":"התיק ריק","tired":"עייף","blocked":"חסום",
/* at the town's places of work (jobs.js) */
"dry here":"יבש כאן","red plank":"קרש אדום","blue plank":"קרש כחול","yellow plank":"קרש צהוב","green plank":"קרש ירוק","purple plank":"קרש סגול",
"on a plate":"על לחצן","on a target":"על יעד",
"my row":"השורה שלי","my column":"העמודה שלי",
"another robot called it":"רובוט אחר קרא לזה",
"go to the nearest X":"לך אל ה-X הקרוב ביותר",
"not equal":"לא שווה",
"Variable name:":"שם משתנה:",
/* ---- the Python editor (js/game/pyedit.js). What it says about a line
   that is wrong is NOT here: those sentences have code in them, and are
   written in both languages in pyparse.js — see PY_MSG there. ---- */
"Type your program here — or tap a block below to add its line.":
  "תכתוב כאן את התוכנית שלך — או תלחץ על בלוק למטה כדי להוסיף את השורה שלו.",
"This program has a block that can't be typed yet. Change it in the Blocks tab.":
  "בתוכנית הזאת יש בלוק שעדיין אי אפשר להקליד. תשנה אותו בלשונית הבלוקים.",
"Python code":"קוד פייתון",
"Pull the line out":"להוציא את השורה החוצה","Push the line in":"להזיז את השורה פנימה",
"New function":"פונקציה חדשה",
"Undo typing":"לבטל הקלדה","Redo typing":"להחזיר הקלדה",
"Challenge name:":"שם האתגר:",

/* ---- quests ---- */
"Walk 150 steps":"ללכת 150 צעדים",
"Run a program with a loop":"להריץ תוכנית עם לולאה",
"Run 2 robots at the same time":"להריץ 2 רובוטים בו-זמנית",
"Complete a Build Project":"לסיים פרויקט בנייה",
"Find a treasure chest":"למצוא תיבת אוצר",
"Make a robot say something":"לגרום לרובוט להגיד משהו",
"Claim reward":"לקבל פרס","Quest complete:":"משימה הושלמה:",
"LEVEL":"רמה","Day":"יום",
"level up to unlock a perk":"עלה רמה כדי לפתוח הטבה",
"Skills — level up by doing":"כישורים — עולים רמה בעשייה",

/* ---- shop + unlocks ---- */
"Tap a hat to wear it!":"לחץ על כובע כדי לחבוש אותו!",
"Hats unlock as you level up (first at level 2)":
  "כובעים נפתחים ככל שעולים רמה (הראשון ברמה 2)",
"That file isn't a CodeCraft world.":"הקובץ הזה הוא לא עולם של CodeCraft.",

/* ---- settings, account, boot ---- */
"Your name:":"השם שלך:","Hidden players:":"שחקנים מוסתרים:",
"Start again from the beginning. The world you have now is kept on Account & save.":
  "להתחיל הכול מחדש. העולם שיש לך עכשיו יישמר בעמוד חשבון ושמירה.",
"Start a new world? The one you have now is kept on Account & save.":
  "להתחיל עולם חדש? העולם שיש לך עכשיו יישמר בעמוד חשבון ושמירה.",
/* ---- 🌍 a world is never lost (worlds.js): the kept ones, and what is said when
   one does not open. "robots" and "OK" are in SCOPED ---- */
"Kept worlds":"עולמות שמורים",
"How you left it that day.":"ככה השארת אותו באותו יום.",
"From before you started a new world.":"מלפני שהתחלת עולם חדש.",
"From before you brought in a file.":"מלפני שהבאת עולם מקובץ.",
"It was here when you signed in.":"הוא היה כאן כשהתחברת לחשבון.",
"It was played on another device.":"שיחקו בו במכשיר אחר.",
"From before you went back to another one.":"מלפני שחזרת לעולם אחר.",
"It did not open whole. An update may open it.":"הוא לא נפתח כולו. אולי עדכון של המשחק יפתח אותו.",
"It did not open before. Now it does.":"קודם הוא לא נפתח. עכשיו כן.",
"Go back to this world?":"לחזור לעולם הזה?",
"The one you have now will be kept here too.":"גם העולם שיש לך עכשיו יישמר כאן.",
"Go back to it":"לחזור אליו","Stay here":"להישאר כאן","Go on":"להמשיך",
"This world does not open yet":"העולם הזה עוד לא נפתח",
"It is kept on this device. An update may open it, and then you can go back to it.":
  "הוא שמור במכשיר הזה. אולי עדכון של המשחק יפתח אותו, ואז אפשר יהיה לחזור אליו.",
"Your world did not open":"העולם שלך לא נפתח",
"It is not lost: it is kept on this device. Play in a new one for now. An update may open it, and then you can go back.":
  "הוא לא אבד: הוא שמור במכשיר הזה. בינתיים אפשר לשחק בעולם חדש. אולי עדכון של המשחק יפתח אותו, ואז אפשר יהיה לחזור.",
"Play in a new world":"לשחק בעולם חדש",
"This is your world from the last time you played":"זה העולם שלך מהפעם הקודמת ששיחקת",
"What you did after that did not open. It is kept on this device.":"מה שעשית אחר כך לא נפתח. הוא שמור במכשיר הזה.",
"Part of your world did not open":"חלק מהעולם שלך לא נפתח",
"The rest is here, and the whole of it is kept on this device.":"כל השאר כאן, והעולם השלם שמור במכשיר הזה.",
"The world in your account did not open":"העולם שבחשבון שלך לא נפתח",
"It is not lost: it is still there, and kept on this device too. An update may open it. You can go on here for now.":
  "הוא לא אבד: הוא עדיין שם, והוא שמור גם במכשיר הזה. אולי עדכון של המשחק יפתח אותו. בינתיים אפשר להמשיך כאן.",
"Your old world opens again!":"העולם הישן שלך נפתח שוב!",
"You can go back to it. The one you have now will be kept too.":"אפשר לחזור אליו. גם העולם שיש לך עכשיו יישמר.",
"Your world is not being saved":"העולם שלך לא נשמר",
"This device is full, or does not let the game save. Ask a grown-up to help.":
  "המכשיר מלא, או שהוא לא נותן למשחק לשמור. כדאי לבקש עזרה ממבוגר.",
"There is no room on this device for two worlds.":"אין במכשיר הזה מקום לשני עולמות.",
"This browser can clear a world that was not opened for a week. An account or a copy keeps it safe.":
  "הדפדפן הזה עלול למחוק עולם שלא נפתח שבוע. חשבון או עותק שומרים עליו.",
"This browser can clear a world that was not opened for a week. A copy keeps it safe.":
  "הדפדפן הזה עלול למחוק עולם שלא נפתח שבוע. עותק שומר עליו.",
"Your world from your other device is ready!":"העולם שלך מהמכשיר השני מוכן!",
"Signed in · playing on this device for now.":"מחובר · בינתיים משחקים במכשיר הזה.",
"Delete account":"מחיקת חשבון","log out":"התנתקות",
"Signed in · your world is saved online.":"מחובר · העולם שלך נשמר ברשת.",
"Your account and its online save, for good.":"החשבון שלך והשמירה שלו ברשת, לתמיד.",
"You're not signed in.":"אתה לא מחובר.",
"Your session expired — log in again first.":"הסשן פג — התחבר שוב.",
"Tap again to delete forever":"לחץ שוב כדי למחוק לצמיתות",
"Still fine to change your mind.":"עדיין אפשר להתחרט.",
"Deleting your account…":"מוחק את החשבון שלך…",
"Your account is gone. Starting fresh…":"החשבון שלך נמחק. מתחילים מחדש…",
"Password (6+)":"סיסמה (6+)","Email":"אימייל","Market prices":"מחירי השוק",
"Enter your email and a 6+ character password":"הזן אימייל וסיסמה של 6 תווים ומעלה",
"Creating your account…":"יוצר את החשבון שלך…","Logging in…":"מתחבר…",
"Loading your world…":"טוען את העולם שלך…",
"Play offline":"שחק במצב לא מקוון",
"Couldn't reach the cloud — playing on this device.":
  "לא הצלחתי להתחבר לענן — משחקים על המכשיר הזה.",
"Check your email to confirm your address, then log in!":
  "בדוק את המייל שלך כדי לאשר את הכתובת, ואז התחבר!",
"Following":"עוקב אחרי","Shrink editor":"הקטן עורך",
"Online mode isn't connected yet.":"מצב מקוון עדיין לא מחובר.",

/* ---- challenges: complete strings (fragments joined with a name or a
        number cannot match whole-string and are left for now) ---- */
"CHALLENGE SOLVED!":"האתגר נפתר!","CHAPTER COMPLETE!":"הפרק הושלם!",
"PROJECT COMPLETE!":"הפרויקט הושלם!",
"Community challenge by":"אתגר קהילה מאת",
"Create your own":"ליצור משלך",
"A flat board, a 3D tower or a Cyber lock — you pick inside.":"לוח שטוח, מגדל בתלת-ממד או מנעול סייבר — בוחרים בפנים.",
"Continue my challenge":"תמשיך את האתגר שלי",
"Your unfinished board is still here. Pick it up where you left it.":
  "הלוח שלא סיימת עדיין כאן. תמשיך מאיפה שהפסקת.","Delete Level":"למחוק שלב","Delete level":"למחוק שלב",
"Delete this input":"למחוק את הקלט הזה","Edit level":"לערוך שלב",
"Edit this challenge":"לערוך את האתגר הזה",
"Hide everything by this player":"להסתיר הכול מהשחקן הזה",
"Hide this input from the player":"להסתיר את הקלט הזה מהשחקן",
"Put this input on the board":"שים את הקלט הזה על הלוח",
"Leave edit mode and start a new level":"לצאת ממצב עריכה ולהתחיל שלב חדש",
"Log out":"להתנתק","My Challenge":"האתגר שלי",
"Fill the blueprint":"מלא את התוכנית","Fill the whole blueprint":"מלא את כל התוכנית",
"Sort Any Row":"מיין כל שורה",
"Sort the numbered blocks into order":"מיין את הבלוקים הממוספרים לפי הסדר",
"Design a blueprint, prove it solvable, then share it with other players.":
  "עצב תוכנית, הוכח שאפשר לפתור אותה, ואז שתף אותה עם שחקנים אחרים.",
"Players everywhere can now try to solve your challenge!":
  "שחקנים בכל מקום יכולים עכשיו לנסות לפתור את האתגר שלך!",
"Your changes are live for everyone who plays it!":
  "השינויים שלך חיים לכל מי שמשחק בו!",
"You solved your own challenge!":"פתרת את האתגר של עצמך!",
"Amazing!":"מדהים!","Awesome!":"אדיר!","Nice!":"יפה!","Sweet!":"מתוק!",
"Medium":"בינוני","Hard":"קשה","Colour":"צבע","Function":"פונקציה",
"Enter email and a 6+ char password":"הזן אימייל וסיסמה של 6 תווים ומעלה",
/* signing in with a username, no email (challenges.js). "Username" and
   "Password" alone are in SCOPED, under #authBox */
"No email needed, so a forgotten password can't be reset. Write it down somewhere safe.":
  "אין צורך במייל, ולכן אי אפשר לשחזר סיסמה שנשכחה. כתוב אותה במקום בטוח.",
"Enter your username and a password of 6 or more characters.":"הזן שם משתמש וסיסמה של 6 תווים או יותר.",
"A username is 3 to 16 English letters, numbers or _.":"שם משתמש הוא 3 עד 16 אותיות באנגלית, ספרות או _.",
"Pick a password of 6 or more characters.":"בחר סיסמה של 6 תווים או יותר.",
"Wrong username or password.":"שם משתמש או סיסמה לא נכונים.",
"That username is taken. Try another one.":"שם המשתמש הזה תפוס. נסה שם אחר.",
"Pick a longer password: 6 or more characters.":"בחר סיסמה ארוכה יותר: 6 תווים או יותר.",
"Too many tries. Wait a minute and try again.":"יותר מדי ניסיונות. חכה דקה ונסה שוב.",
"Couldn't reach the server. Check the internet and try again.":"אין חיבור לשרת. בדוק את האינטרנט ונסה שוב.",
"Something went wrong. Try again in a little while.":"משהו השתבש. נסה שוב עוד מעט.",
"Sign-up isn't open right now. Try again later.":"ההרשמה סגורה כרגע. נסה שוב מאוחר יותר.",
"Creating account…":"יוצר חשבון…","Welcome back!":"ברוך שובך!",
"Account created!":"החשבון נוצר!","Solved your challenge!":"פתרת את האתגר שלך!",
"Check your email to confirm, then log in!":"אשר את המייל שלך ואז התחבר!",
"Update level":"לעדכן שלב","Update":"לעדכן",
"Input removed.":"הקלט הוסר.","Level removed.":"השלב הוסר.",
"empty hands":"ידיים ריקות","the secret test":"המבחן הסודי",
"bank the board":"לשמור את הלוח",
"is now a secret test.":"הוא עכשיו מבחן סודי.",
"is visible again.":"גלוי שוב.",

/* ---- attributes ---- */
"Back":"אחורה","Back to the list":"חזרה לרשימה","Back to the menu":"חזרה לתפריט",
"Exit to the world":"יציאה לעולם","Close":"לסגור",
/* names VoiceOver reads for controls that show only a symbol */
"Send":"לשלוח","Birth month":"חודש לידה","Birth year":"שנת לידה",
"Fewer blocks":"פחות בלוקים","More blocks":"יותר בלוקים",
"Narrower":"צר יותר","Wider":"רחב יותר","Shorter":"נמוך יותר","Taller":"גבוה יותר",
"Shrink or expand":"הקטן או הגדל","Expand / shrink editor":"הגדל / הקטן עורך",
"Expand editor":"הגדל עורך","Menu":"תפריט",
"Menu — everything in the game":"תפריט — כל מה שיש במשחק",
"Find my robot":"מצא את הרובוט שלי","AI Mentor":"מנטור AI",
"Undo":"לבטל","Redo":"לבצע שוב","Copy":"להעתיק","Paste here":"להדביק כאן",
"Playback speed":"מהירות הרצה","Run one action at a time":"להריץ פעולה אחת בכל פעם",
"Reset the board":"לאפס את הלוח","Difficulty":"דרגת קושי",
/* the time machine under the board (js/game/timemachine.js): its controls.
   What it says went wrong on a step is two or three words, so those are in
   SCOPED, under #mgTime. */
"Time machine":"מכונת הזמן","Drag to go back in time":"גרור כדי לחזור אחורה בזמן",
"One step back":"צעד אחד אחורה","One step forward":"צעד אחד קדימה",
"Go to what went wrong":"לקפוץ למה שהשתבש",
"Level setup":"הגדרות שלב","Save to My Challenges":"לשמור באתגרים שלי",
"Prove the level, then bank it and start the next":"הוכח את השלב, שמור אותו, והתחל את הבא",
"Hand players a ready-made routine":"לתת לשחקנים שגרה מוכנה",
"Clears the board and starts a new input on it":"מנקה את הלוח ומתחיל עליו קלט חדש",
/* ---- academy ---- */
"ACADEMY COMPLETE!":"האקדמיה הושלמה!",
"EVERY LESSON DONE!":"כל השיעורים הושלמו!",
"First Steps":"צעדים ראשונים",
"Keep Count":"לספור",
"Loop the Forest":"לולאה ביער",
"Name the Job":"לתת שם לעבודה",
"One Program, Any Row":"תוכנית אחת, כל שורה",
"Repeat vs While":"חזור מול כל עוד",
"Smart Chopper":"כורת חכם",
"Timber!":"עץ נופל!",
"Treasure Hunt":"ציד אוצרות",
"Until It's Done":"עד שזה נגמר",
"Change by":"שנה ב",
"Set variable":"קבע משתנה",
"The block budget":"תקציב הבלוקים",
"The same, the other way.":"אותו דבר, לכיוון השני.",
"The world is yours!":"העולם שלך!",
"Try the lazy way first":"קודם תנסה בדרך העצלה",
"Why it's cheaper":"למה זה זול יותר",
"You can write real programs now":"אתה יכול לכתוב תוכניות אמיתיות עכשיו",
"Let's play! 🎉":"בוא נשחק! 🎉",
"Onwards! 🚀":"קדימה! 🚀",
"5 trees, 3 blocks. That is the whole idea of a loop.":
  "5 עצים, 3 בלוקים. זה כל הרעיון של לולאה.",
"A loop that asks a question before EVERY turn, and keeps looping while the answer stays yes.":
  "לולאה ששואלת שאלה לפני כל סיבוב, וממשיכה כל עוד התשובה היא כן.",
"A set of steps that works for every case, not just the one in front of you. This is the real thing programmers write.":
  "סדרת צעדים שעובדת לכל מקרה, לא רק לזה שלפניך. זה מה שמתכנתים באמת כותבים.",
"Adds to the box. Add 1 each time you find a block.":
  "מוסיף לקופסה. הוסף 1 בכל פעם שאתה מוצא בלוק.",
"Asks a question RIGHT NOW, and only runs the blocks inside when the answer is yes.":
  "שואל שאלה עכשיו, ומריץ את הבלוקים שבפנים רק אם התשובה היא כן.",
"Count the trees if you like — then don't. You won't need the number.":
  "תספור את העצים אם בא לך — ואז אל. לא תצטרך את המספר.",
"Look at the row of inputs at the top — your program runs once for each.":
  "תסתכל על שורת הקלטים למעלה — התוכנית שלך רצה פעם אחת לכל אחד.",
"Loops, conditions, variables, functions and algorithms — that is genuinely what programming is. Go and build something nobody has built yet.":
  "לולאות, תנאים, משתנים, פונקציות ואלגוריתמים — זה באמת מה שתכנות הוא. לך תבנה משהו שאף אחד עוד לא בנה.",
"Makes a named box to remember a number. Start your counter at 0.":
  "יוצר קופסה עם שם שזוכרת מספר. תתחיל את המונה מ-0.",
"Nothing about your program mentions 4, or 3, or 1 — that's what makes it an algorithm.":
  "שום דבר בתוכנית שלך לא מזכיר 4, או 3, או 1 — זה מה שהופך אותה לאלגוריתם.",
"One step forward, in whatever direction the robot is already facing.":
  "צעד אחד קדימה, לכיוון שאליו הרובוט כבר פונה.",
"Run it. The same 3 blocks would clear 5 trees or 500.":
  "תריץ. אותם 3 בלוקים היו מפנים 5 עצים או 500.",
"Runs the blocks INSIDE it again and again, a set number of times.":
  "מריץ את הבלוקים שבתוכו שוב ושוב, מספר פעמים קבוע.",
"Runs the job. Calling A three times costs 3 blocks — writing it out three times costs a lot more.":
  "מריץ את העבודה. לקרוא ל-A שלוש פעמים עולה 3 בלוקים — לכתוב אותה שלוש פעמים עולה הרבה יותר.",
"Runs your blocks from top to bottom, one at a time. Watch the robot follow them.":
  "מריץ את הבלוקים שלך מלמעלה למטה, אחד אחרי השני. תראה את הרובוט הולך אחריהם.",
"Tells us the answer. The level checks what the robot says.":
  "אומר לנו את התשובה. השלב בודק מה הרובוט אומר.",
"The same counting job — but now on FOUR different rows, and your one program has to get all four right. Guessing the number works for one row and fails the rest.":
  "אותה עבודת ספירה — אבל עכשיו על ארבע שורות שונות, והתוכנית האחת שלך צריכה לפתור את כולן. לנחש את המספר עובד לשורה אחת ונכשל בשאר.",
"This is exactly how your robots gather wood, stone and crystal out in the world.":
  "זה בדיוק איך שהרובוטים שלך אוספים עץ, אבן וגביש בעולם.",
"Turns the robot on the spot. It does NOT move — turning costs a step but changes nothing else.":
  "מסובב את הרובוט במקום. הוא לא זז — סיבוב עולה צעד אבל לא משנה שום דבר אחר.",
"Writing the job out three times needs 17 blocks. You only have 13.":
  "לכתוב את העבודה שלוש פעמים דורש 17 בלוקים. יש לך רק 13.",
"You do NOT need to stand on the tree — chopping reaches the tile ahead.":
  "אתה לא צריך לעמוד על העץ — הכריתה מגיעה למשבצת שלפניך.",
"Every lesson done. Replay any of them any time.":"כל השיעורים הושלמו. אפשר לחזור על כל אחד מתי שרוצים.",
"Add enough of them to cross the gap to the 🚩 flag.":
  "תוסיף מספיק מהם כדי לחצות את הפער אל 🚩 הדגל.",
"Move across until the robot is under the 🚩 flag.":"תעבור עד שהרובוט נמצא מתחת ל-🚩 הדגל.",
"Press ▶ and watch. Too few or too many and it won't land on the flag.":
  "תלחץ ▶ ותסתכל. מעט מדי או הרבה מדי והוא לא ינחת על הדגל.",
"Press ▶. It has to pass all four rows to win.":
  "תלחץ ▶. הוא צריך לעבור את כל ארבע השורות כדי לנצח.",
"Add ✋ Collect to pick it up.":"תוסיף ✋ אסוף כדי להרים אותו.",
"Add 🪓 Chop.":"תוסיף 🪓 כרות.",
"Add ⬆️ Move blocks to finish the trip.":"תוסיף בלוקים של ⬆️ קדימה כדי לסיים את הדרך.",
/* ---- challenges ---- */
"Big House":"בית גדול",
"Race Car":"מכונית מרוץ",
"Theme Park":"פארק שעשועים",
"Sort the Blocks":"מיין את הבלוקים",
"PUBLISHED!":"פורסם!",
"SOLVED!":"נפתר!",
"SOLVED AGAIN!":"נפתר שוב!",
"It already stands next to your home base — this run was practice.":"הוא כבר עומד ליד הבית שלך — הפעם זה היה אימון.",
"UPDATED!":"עודכן!",
"Log in":"להתחבר",
"Sign up":"הרשמה",
"Report this challenge":"דווח על האתגר הזה",
"How to design a great challenge":"איך לעצב אתגר מעולה",
"— paint the whole blueprint":"— צבע את כל התוכנית",
"— sort the numbered blocks into order":"— סדר את הבלוקים הממוספרים לפי הסדר",
"publish challenges &amp; sync progress":"לפרסם אתגרים ולסנכרן התקדמות",
"Build the car body: fill the whole 5×2 plate. Paint one row, make a U-turn, paint the row back. Budget: 12 blocks.":
  "בנה את גוף המכונית: מלא את כל הלוח 5×2. צבע שורה אחת, עשה פניית פרסה, וצבע את השורה חזרה. תקציב: 12 בלוקים.",
"Fence the whole Theme Park: paint the 6×5 outline. The sides have DIFFERENT lengths — two loops inside one loop. Budget: 9 blocks. This is expert work!":
  "גדר את כל פארק השעשועים: צבע את המסגרת 6×5. לצלעות יש אורכים שונים — שתי לולאות בתוך לולאה אחת. תקציב: 9 בלוקים. זו עבודה של מומחים!",
"Lay the walls of the Big House: paint every tile of the 4×4 outline. Your robot drops a brick on the tile it's STANDING on. Budget: 8 blocks — you'll need a loop inside a loop!":
  "הנח את קירות הבית הגדול: צבע כל משבצת במסגרת 4×4. הרובוט שלך מניח לבנה על המשבצת שהוא עומד עליה. תקציב: 8 בלוקים — תצטרך לולאה בתוך לולאה!",
"Six rules that make a level worth solving, what turns a puzzle into a real algorithm question, and five ready boards you can build on.":
  "שישה כללים שהופכים שלב לכזה ששווה לפתור, מה הופך חידה לשאלת אלגוריתם אמיתית, וחמישה לוחות מוכנים לבנות עליהם.",
/* ---- 🧮 sums, 📋 lists, 🛑, joined questions (memory.js, values.js, blocks.js);
   the short words of a row — to, in, at, of — are in SCOPED ---- */
"Stop Loop":"עצור לולאה","Work Out":"חשב","New List":"רשימה חדשה","Add to List":"הוסף לרשימה",
"Look in List":"הצץ ברשימה","Put in List":"כתוב ברשימה","Take from List":"הוצא מהרשימה","For Each":"עבור כל",
"And / Or":"וגם / או",
"Which value?":"איזה ערך?","Which sum?":"איזה חישוב?","Read what?":"מה לקרוא?","Of what?":"של מה?",
"Which function?":"איזו פונקציה?","This function":"הפונקציה הזאת","Where do its answers go?":"לאן הולכות התשובות שלה?",
"take away":"פחות","share out":"חלקי","what is left over":"מה נשאר","or a box":"או קופסה",
"Its name":"השם שלה","What it takes in":"מה היא מקבלת",
"Tap a box to catch what it gives back, in order.":"תבחר קופסה לכל תשובה שהיא מחזירה, לפי הסדר.",
"One less":"אחד פחות","One more":"אחד יותר","From a variable":"לפי משתנה","A plain number":"מספר קבוע","Plain words":"מילים","A place on the map":"מקום על המפה","Ask one more question":"לשאול עוד שאלה","New function":"פונקציה חדשה",
"Its name and what it takes in":"השם שלה ומה היא מקבלת","Take this question out":"להוציא את השאלה הזאת",
"Left over":"שארית","Open square bracket":"סוגר מרובע פותח","Close square bracket":"סוגר מרובע סוגר",
"steps to":"כמה צעדים עד","steps to the nearest":"כמה צעדים עד הקרוב","how many in":"כמה יש ב","in my bag":"כמה יש בתיק","in the bank":"כמה יש בבנק","how many in the list":"כמה יש ברשימה",
"needs a loop":"חסרה לולאה","Lists":"רשימות","Numbers":"מספרים","Which list?":"איזו רשימה?",
"Leaves the loop it stands in, at once, and goes on with what comes after. Give it out when the player should stop as soon as something is found.":
  "יוצא מיד מהלולאה שהוא נמצא בה וממשיך למה שבא אחריה. תן אותו כשהשחקן צריך לעצור ברגע שמצא משהו.",
"Does a sum with two numbers or boxes and keeps the answer: + − × ÷, and % for what is left over. Give it out when adding one at a time is not the point.":
  "מחשב עם שני מספרים או קופסאות ושומר את התשובה: + − × ÷, ו-% בשביל השארית. תן אותו כשלהוסיף אחד בכל פעם זה לא העיקר.",
"Starts an empty list. A list is one box that holds many numbers in a row, so nobody has to count the bricks first.":
  "מתחיל רשימה ריקה. רשימה היא קופסה אחת שמחזיקה הרבה מספרים בשורה, אז לא צריך לספור את הלבנים מראש.",
"Puts a number at the end of a list. Walk the row, read a brick, add it: now the robot remembers the whole row.":
  "שם מספר בסוף הרשימה. הולכים לאורך השורה, קוראים לבנה, מוסיפים: עכשיו הרובוט זוכר את כל השורה.",
"Copies one number out of a list by its place. The first place is 0, as in real Python.":
  "מעתיק מספר אחד מהרשימה לפי המקום שלו. המקום הראשון הוא 0, כמו בפייתון אמיתי.",
"Writes a new number over one place in a list. Two of these swap two numbers without lifting a brick.":
  "כותב מספר חדש במקום אחד ברשימה. שניים כאלה מחליפים בין שני מספרים בלי להרים אף לבנה.",
"Takes the first or the last number out of a list and hands it over. The last one back is how a robot retraces its steps.":
  "מוציא מהרשימה את המספר הראשון או האחרון ונותן אותו. לקחת כל פעם את האחרון זו הדרך של רובוט לחזור על עקבותיו.",
"Goes over a list, one number at a time, and does the blocks inside with each. The player never needs to know how long it is.":
  "עובר על הרשימה, מספר אחד בכל פעם, ועושה את הבלוקים שבפנים עם כל אחד. השחקן לא צריך לדעת כמה היא ארוכה.",
"Lets the player join two questions with “and” or “or”, and use ≥ and ≤. Give it out when one question is not enough.":
  "נותן לשחקן לחבר שתי שאלות עם ”וגם“ או ”או“, ולהשתמש ב-≥ וב-≤. תן אותו כששאלה אחת לא מספיקה.",
/* what opens each of them in the world (memory.js LOCK_NEED, island.js ISL_ABIL) */
"Build the ⛺ Builders' Camp to unlock 🚿 Water!":"תבנה את ⛺ מחנה הבונים כדי לפתוח את 🚿 השקה!",
"Build the 🏛️ Town Hall to unlock 📖 Read!":"תבנה את 🏛️ בניין העירייה כדי לפתוח את 📖 קרא!",
"Go on along 🧠 Algorithms on the 🏝️ Island Path to unlock 📦 Set!":
  "תמשיך ב-🧠 אלגוריתמים בשביל האי 🏝️ כדי לפתוח את 📦 קבע!",
"Play 🧮 Numbers on the 🏝️ Island Path to unlock 🧮 Work Out!":
  "תשחק ב-🧮 מספרים בשביל האי 🏝️ כדי לפתוח את 🧮 חשב!",
"Play 🧮 Numbers on the 🏝️ Island Path to join two questions!":
  "תשחק ב-🧮 מספרים בשביל האי 🏝️ כדי לחבר שתי שאלות!",
"Play 🧮 Numbers on the 🏝️ Island Path to unlock 🛑 Stop Loop!":
  "תשחק ב-🧮 מספרים בשביל האי 🏝️ כדי לפתוח את 🛑 עצור לולאה!",
"Play 📋 Lists on the 🏝️ Island Path to unlock 📋 lists!":
  "תשחק ב-📋 רשימות בשביל האי 🏝️ כדי לפתוח 📋 רשימות!",
"You solved":"פתרת את","You built":"בנית את",
"Your robots can find things out: how far the nearest tree is, how much is in the bag or the bank, and what the market pays.":
  "הרובוטים שלך יכולים לברר דברים: כמה רחוק העץ הקרוב, כמה יש בתיק או בבנק, וכמה השוק משלם.",
"Your robots can remember and count: put a number in a box, change it, and use it anywhere.":
  "הרובוטים שלך יכולים לזכור ולספור: לשים מספר בקופסה, לשנות אותו ולהשתמש בו בכל מקום.",
"Write a job once, give it a name, and call it as often as you need.":
  "כותבים עבודה פעם אחת, נותנים לה שם, וקוראים לה כמה פעמים שצריך.",
"Your robots can do sums: add, take away, times, share out, and what is left over.":
  "הרובוטים שלך יכולים לחשב: חיבור, חיסור, כפל, חילוק, וגם מה נשאר.",
"Two questions in one: tap ＋ and beside a question. And comparing can say ≥ and ≤.":
  "שתי שאלות באחת: תלחץ על ＋ וגם ליד שאלה. ובהשוואה אפשר להשתמש גם ב-≥ וב-≤.",
"Found it? A robot can leave a loop in the middle and go on with the next block.":
  "מצאת? רובוט יכול לצאת מלולאה באמצע ולהמשיך לבלוק הבא.",
"One box that holds many things, in order: add to it, look in it, go over all of it.":
  "קופסה אחת שמחזיקה הרבה דברים לפי הסדר: מוסיפים לה, מציצים בה, עוברים על כולה.",
/* 🔧 functions with names (values.js, funclib.js) */
"That name is taken. Pick another one.":"השם הזה תפוס. תבחר שם אחר.",
"This function is empty — write something in it first.":"הפונקציה הזאת ריקה, קודם תכתוב בה משהו.",
"This robot has no room for another function.":"לרובוט הזה אין מקום לעוד פונקציה.",
"Nothing saved yet. Write a 🔧 function, then save it here — it will be waiting in every world and every minigame.":
  "עוד לא שמרת כלום. תכתוב 🔧 פונקציה ותשמור אותה כאן, והיא תחכה לך בכל עולם ובכל מיני-משחק.",
/* ---- the last two chapters of the Island Path (chapters.js) ---- */
"Times, share out, what is left over: with a few sums your robot can answer questions people have asked for two thousand years.":
  "כפול, חלקי, מה נשאר: עם כמה חישובים הרובוט שלך יכול לענות על שאלות שאנשים שואלים כבר אלפיים שנה.",
"Rows of Trees":"שורות של עצים","Every Third One":"כל שלישי","Just Right":"בדיוק במידה","Fizz Buzz":"פיז באז",
"Stop at the Zero":"לעצור באפס","Is It Prime?":"האם הוא ראשוני?","Take It Apart":"לפרק מספר","The Longest Piece":"החתיכה הארוכה ביותר",
"How many trees are there in all?":"כמה עצים יש בסך הכול?",
"The first block says how many rows of trees there are, the next one how many trees in a row. 🧮 Work Out does the sum and puts it in a box.":
  "הבלוק הראשון אומר כמה שורות של עצים יש, והבא אחריו כמה עצים בכל שורה. 🧮 חשב עושה את החישוב ושם אותו בקופסה.",
"Three rows of four trees are 3 × 4. Read both numbers into boxes, and let 🧮 do the times.":
  "שלוש שורות של ארבעה עצים הן 3 × 4. תקרא את שני המספרים לתוך קופסאות, ותן ל-🧮 לכפול.",
"How many of the numbers can be shared among 3?":"כמה מהמספרים מתחלקים ב-3?",
"Share 7 among 3 and 1 is left over. Share 6 and nothing is. The % in 🧮 Work Out gives you what is LEFT OVER.":
  "כשמחלקים 7 ל-3 נשאר 1. כשמחלקים 6 לא נשאר כלום. הסימן % ב-🧮 חשב נותן לך את מה שנשאר.",
"A number can be shared among 3 when nothing is left over: work out number % 3 and ask if it is 0.":
  "מספר מתחלק ב-3 כשלא נשאר כלום: תחשב את המספר % 3 ותשאל אם יצא 0.",
"How many numbers are from 3 to 6?":"כמה מספרים הם בין 3 ל-6, כולל?",
"Not too small AND not too big. Tap ＋ and on the ❓ If to ask two things in one question. 3 and 6 count too, so you need ≥ and ≤.":
  "לא קטן מדי וגם לא גדול מדי. תלחץ על ＋ וגם בבלוק ❓ אם כדי לשאול שני דברים בשאלה אחת. גם 3 ו-6 נחשבים, אז צריך ≥ ו-≤.",
"A number is just right when it is ≥ 3 and also ≤ 6. Both have to be true, so join them with “and”.":
  "מספר הוא בדיוק במידה כשהוא ≥ 3 וגם ≤ 6. שני הדברים צריכים להיות נכונים, אז תחבר אותם עם ”וגם“.",
"How many numbers can be shared among 3 or among 5?":"כמה מספרים מתחלקים ב-3 או ב-5?",
"A famous one! 15 can be shared both ways, and it still counts only ONCE. Tap the word “and” between two questions to turn it into “or”.":
  "חידה מפורסמת! 15 מתחלק גם ב-3 וגם ב-5, ועדיין סופרים אותו רק פעם אחת. תלחץ על המילה ”וגם“ שבין שתי שאלות כדי להפוך אותה ל”או“.",
"Work out what is left over from 3 and what is left over from 5, each in its own box. One question asks if this one or that one is 0.":
  "תחשב מה נשאר בחילוק ב-3 ומה נשאר בחילוק ב-5, כל אחד בקופסה משלו. שאלה אחת שואלת אם זה או זה הוא 0.",
"What do the numbers before the 0 add up to?":"כמה יחד כל המספרים שלפני ה-0?",
"♾️ Forever never ends by itself. 🛑 Stop Loop gets the robot out of it, and the program goes on with the block after the loop.":
  "♾️ לתמיד אף פעם לא נגמר לבד. 🛑 עצור לולאה מוציא את הרובוט ממנו, והתוכנית ממשיכה לבלוק שאחרי הלולאה.",
"Inside the loop, read a number first. If it is 0, stop the loop. If not, add it and move on.":
  "בתוך הלולאה, קודם תקרא מספר. אם הוא 0, תעצור את הלולאה. אם לא, תוסיף אותו ותתקדם.",
"Is the number prime? Say 1 for yes and 0 for no.":"האם המספר ראשוני? אמור 1 אם כן ו-0 אם לא.",
"A prime can't be shared out evenly, except among 1 and itself. Try 2, then 3, then 4 … and the moment one of them fits, you know: 🛑 no need to go on.":
  "מספר ראשוני לא מתחלק בלי שארית, חוץ מב-1 ובעצמו. תנסה 2, אחר כך 3, אחר כך 4 … וברגע שאחד מהם מתאים, כבר יודעים: 🛑 אין טעם להמשיך.",
"Begin by saying yes: put 1 in a box. Then try every number from 2 up. If nothing is left over, the answer turns to 0 and the loop can stop.":
  "תתחיל מ”כן“: תשים 1 בקופסה. אחר כך תנסה כל מספר מ-2 ומעלה. אם לא נשאר כלום, התשובה הופכת ל-0 והלולאה יכולה להיעצר.",
"What do the digits of the number add up to?":"מה סכום הספרות של המספר?",
"47 is 4 and 7, so the answer is 11. How do you get at a digit? Share 47 among 10: you get 4, and 7 is left over.":
  "47 הוא 4 ו-7, אז התשובה היא 11. איך מגיעים לספרה? מחלקים 47 ב-10: יוצא 4, ונשאר 7.",
"n % 10 is the last digit: add it. n ÷ 10 is the number without it. Go round while there is still a number.":
  "הספרה האחרונה היא n % 10: תוסיף אותה. המספר בלעדיה הוא n ÷ 10. תמשיך כל עוד נשאר מספר.",
"How long is the longest piece that fits both ropes exactly?":"מה אורך החתיכה הארוכה ביותר שמתאימה בדיוק לשני החבלים?",
"Two ropes, cut into equal pieces with nothing wasted, as long as they can be. Ropes of 12 and 18 make pieces of 6. Euclid wrote this program 2,300 years ago!":
  "שני חבלים שחותכים לחתיכות שוות, ארוכות ככל האפשר, בלי שיישאר כלום. מחבלים של 12 ו-18 יוצאות חתיכות של 6. אוקלידס כתב את התוכנית הזאת לפני 2,300 שנה!",
"Measure the long rope with the short one and look at what is left over. Now do the same with the short rope and the leftover, until nothing is left.":
  "תמדוד את החבל הארוך בעזרת הקצר ותראה מה נשאר. עכשיו אותו דבר עם החבל הקצר ומה שנשאר, עד שלא נשאר כלום.",
"One box that holds a whole row. Remember it, turn it round, search it, and put it in order without lifting a single block.":
  "קופסה אחת שמחזיקה שורה שלמה. לזכור אותה, להפוך אותה, לחפש בה, ולסדר אותה בלי להרים אף בלוק.",
"Remember the Row":"לזכור את השורה","Look It Up":"לחפש ברשימה","Bigger Than the Last":"גדולים מהאחרון","Above Average":"מעל הממוצע",
"Turn It Round":"להפוך את הסדר","Seen It Before":"כבר ראיתי אותו","The Same Both Ways":"אותו דבר משני הצדדים","Sort It in Your Head":"למיין בראש",
"What are all the numbers, in order?":"מהם כל המספרים, לפי הסדר?",
"A box holds one number. A 📋 list holds as many as you like, in order. Make a new list, walk the row, add every number to it, and 💬 Say the whole list.":
  "קופסה מחזיקה מספר אחד. 📋 רשימה מחזיקה כמה שרוצים, לפי הסדר. תפתח רשימה חדשה, תעבור על השורה, תוסיף לה כל מספר, ו-💬 אמור את כל הרשימה.",
"The 📋 New List goes before the loop, so it starts empty once. Inside the loop: read, add, move.":
  "📋 רשימה חדשה באה לפני הלולאה, כדי שהיא תתחיל ריקה רק פעם אחת. בתוך הלולאה: לקרוא, להוסיף, להתקדם.",
"The first block says a place. Which number is there?":"הבלוק הראשון אומר מקום. איזה מספר נמצא שם?",
"Places in a list are counted from 0, so the first number is at place 0. If the row is 2 5 8 9, the first block says 2, and at place 2 stands the 8.":
  "את המקומות ברשימה סופרים מ-0, אז המספר הראשון נמצא במקום 0. אם השורה היא 2 5 8 9, הבלוק הראשון אומר 2, ובמקום 2 עומד ה-8.",
"Put the whole row in a list first. The number at place 0 is itself a place: look there next.":
  "קודם תשים את כל השורה ברשימה. המספר שבמקום 0 הוא בעצמו מקום: תציץ שם.",
"How many numbers are bigger than the last one?":"כמה מספרים גדולים מהאחרון?",
"You only find out which one is last at the end of the row, and then it is too late to look again. Unless you kept them! 🔂 For Each goes over a list, one number at a time.":
  "רק בסוף השורה מגלים מי האחרון, ואז כבר מאוחר מדי להסתכל שוב. אלא אם שמרת אותם! 🔂 עבור כל עובר על רשימה, מספר אחד בכל פעם.",
"After the walk, the box you read into still holds the last number. Now go over the list and count the ones that are bigger.":
  "בסוף ההליכה, הקופסה שאליה קראת עדיין מחזיקה את המספר האחרון. עכשיו תעבור על הרשימה ותספור את הגדולים ממנו.",
"How many numbers are bigger than the average?":"כמה מספרים גדולים מהממוצע?",
"The average is everything added up, shared among how many there are. The robot already puts the row in a list. 📖 Read can tell you how many are in it.":
  "ממוצע הוא כל המספרים יחד, חלקי כמה שיש. הרובוט כבר שם את השורה ברשימה. 📖 קרא יכול להגיד לך כמה יש בה.",
"Go over the list twice. The first time add everything up, then share it among how many there are. The second time count what is bigger.":
  "תעבור על הרשימה פעמיים. בפעם הראשונה תחבר הכול, ואז תחלק בכמה שיש. בפעם השנייה תספור את מי שגדול יותר.",
"What is the row from the last number to the first?":"מהי השורה מהמספר האחרון עד הראשון?",
"Think of a pile of plates: the last one you put on is the first one you take off. 📤 Take from List takes a number out and hands it to you.":
  "תחשוב על ערימת צלחות: האחרונה ששמת היא הראשונה שתוריד. 📤 הוצא מהרשימה מוציא מספר ונותן לך אותו.",
"Make a second list. Take the last number out of the first one and add it to the second, as many times as there are numbers.":
  "תפתח רשימה שנייה. תוציא את המספר האחרון מהראשונה ותוסיף אותו לשנייה, כמה פעמים שיש מספרים.",
"How many blocks show a number that already came before?":"כמה בלוקים מראים מספר שכבר היה קודם?",
"At every block, look back at all the numbers you kept so far. In 7 7 7 the answer is 2. Found it? 🛑 Stop looking, or you will count it twice.":
  "בכל בלוק תסתכל אחורה על כל המספרים ששמרת עד עכשיו. ב-7 7 7 התשובה היא 2. מצאת? 🛑 תפסיק לחפש, אחרת תספור אותו פעמיים.",
"First look for the new number in the list, and only then add it. When it is found, count one and stop the loop you are in.":
  "קודם תחפש את המספר החדש ברשימה, ורק אחר כך תוסיף אותו. כשהוא נמצא, תספור אחד ותעצור את הלולאה שאתה בה.",
"Does the row read the same from both ends? Say 1 for yes and 0 for no.":"האם השורה נקראת אותו דבר משני הצדדים? אמור 1 אם כן ו-0 אם לא.",
"3 7 3 does, and so does 4 6 6 4. Take one number from each end of the list and compare them. Then the next two, for as long as there are two.":
  "השורה 3 7 3 כן, וגם 4 6 6 4. תוציא מספר אחד מכל קצה של הרשימה ותשווה ביניהם. אחר כך את השניים הבאים, כל עוד יש שניים.",
"Start with yes. While the list has more than one number, take the first and the last. If they are different, the answer is no.":
  "תתחיל מ”כן“. כל עוד יש ברשימה יותר ממספר אחד, תוציא את הראשון ואת האחרון. אם הם שונים, התשובה היא לא.",
"What is the row in order, smallest first?":"מהי השורה לפי הסדר, מהקטן לגדול?",
"You sorted blocks by carrying them. In a list nobody has to walk: look at two neighbours, and if they are the wrong way round, put each in the other's place.":
  "מיינת בלוקים כשסחבת אותם. ברשימה אף אחד לא צריך ללכת: תסתכל על שני שכנים, ואם הם בסדר הפוך, תשים כל אחד במקום של השני.",
"🔢 Count j from 1 to the last place and compare place j with the one before it. One pass moves the biggest to the end, so do the whole pass once for every number.":
  "🔢 מנה את j מ-1 עד המקום האחרון ותשווה את מקום j לזה שלפניו. מעבר אחד מזיז את הגדול ביותר לסוף, אז תעשה את כל המעבר פעם אחת לכל מספר.",
/* ---- puzzle chapters ---- */
"Add Up the Row":"לחבר את השורה",
"Bridge It":"לגשר",
"Bridge, Then Build":"לגשר, ואז לבנות",
"Carry It Further":"לסחוב רחוק יותר",
"Count the Big Ones":"לספור את הגדולים",
"Escape Any Maze":"לצאת מכל מבוך",
"Feel Your Way":"למשש את הדרך",
"Find the Biggest":"למצוא את הגדול ביותר",
"First Wall":"הקיר הראשון",
"Leave It Behind":"להשאיר מאחור",
"Locked Machine":"מכונה נעולה",
"Locked Vault":"כספת נעולה",
"Errands":"שליחויות","Fetch the Key":"להביא את המפתח","Nearest First":"הקרוב קודם",
/* 🐞 the Bug Hunt chapter */
"Bug Hunt":"ציד באגים",
"Every program here is already written — and every one has a bug. Run it, slide back in time to the step where it goes wrong, and fix it.":
  "כל תוכנית כאן כבר כתובה — ובכל אחת יש באג. תריץ אותה, תחזור אחורה בזמן לצעד שבו היא משתבשת, ותתקן אותה.",
"Wrong Turn":"פנייה שגויה","One Step Short":"חסר צעד אחד","Something's Missing":"משהו חסר",
"Wrong Order":"סדר הפוך","Outside the Loop":"מחוץ ללולאה","The Wrong Branch":"הענף הלא נכון",
"Two Bugs":"שני באגים",
"This program should take the robot round the wall to the 🚩 — but ONE turn goes the wrong way. Find the step where the robot gets stuck and fix that turn.":
  "התוכנית הזאת אמורה להוביל את הרובוט מסביב לקיר אל ה-🚩 — אבל פנייה אחת הולכת לכיוון הלא נכון. תמצא את הצעד שבו הרובוט נתקע ותתקן את הפנייה הזאת.",
"The robot turns one tile too early and walks into the wall. Every block here is the right block — the bug is a NUMBER.":
  "הרובוט פונה משבצת אחת מוקדם מדי ונתקע בקיר. כל הבלוקים כאן נכונים — הבאג הוא מספר.",
"The 🚧 gate only opens while its 🔘 plate is pressed, so the robot should leave the 🟧 block on the plate. It tries to — but one step is MISSING from the program.":
  "ה-🚧 שער נפתח רק כל עוד ה-🔘 לחצן שלו לחוץ, אז הרובוט צריך להשאיר את ה-🟧 בלוק על הלחצן. הוא מנסה — אבל צעד אחד חסר בתוכנית.",
"Every block in this program is the right one — but two of them are in the wrong ORDER. Watch what the robot tries to do at the 🕳️ hole.":
  "כל בלוק בתוכנית הזאת נכון — אבל שניים מהם בסדר הלא נכון. תסתכל מה הרובוט מנסה לעשות ליד ה-🕳️ חור.",
"The dodge is right and so is the 🔁 Repeat — but one block is on the wrong side of the loop, so it runs once instead of every time.":
  "ההתחמקות נכונה וגם ה-🔁 חזור — אבל בלוק אחד נמצא בצד הלא נכון של הלולאה, אז הוא רץ פעם אחת במקום בכל פעם.",
"The robot should 🔨 Build on every 🎯 target and nowhere else — but it builds in all the wrong places. Check what the ❓ If does when the answer is yes, and when it is no.":
  "הרובוט צריך 🔨 לבנות על כל 🎯 יעד ובשום מקום אחר — אבל הוא בונה בדיוק במקומות הלא נכונים. תבדוק מה ה-❓ אם עושה כשהתשובה היא כן, וכשהיא לא.",
"This one has TWO bugs, and the second hides behind the first. Fix one, run it again, and see what the robot does next — real programmers work exactly like this.":
  "בתוכנית הזאת יש שני באגים, והשני מתחבא מאחורי הראשון. תתקן אחד, תריץ שוב, ותראה מה הרובוט עושה אחר כך — ככה בדיוק עובדים מתכנתים אמיתיים.",
"🐞 Press ▶ to see the bug happen. Then drag the time bar back to the step where it goes wrong.":
  "🐞 תלחץ ▶ כדי לראות את הבאג קורה. אחר כך תגרור את פס הזמן אחורה לצעד שבו זה משתבש.",
"🐞 Start over from the buggy program":"🐞 להתחיל מחדש מהתוכנית עם הבאג",
"🐞 The buggy program is back.":"🐞 התוכנית עם הבאג חזרה.",
"Delivery":"משלוח","Hold the Gate":"להחזיק את השער",
/* 🧰 the Toolbox chapter: ready-made functions (gifts.js). Their names are in
   SCOPED, under .gf-n: "Wall" or "Swap" anywhere else could be a level's name */
"The Toolbox":"ארגז הכלים",
"Somebody already wrote the functions. You write the main program that uses them.":
  "מישהו כבר כתב את הפונקציות. אתה כותב את התוכנית הראשית שמשתמשת בהן.",
"Hop, Ready-Made":"דילוג מוכן מראש","Walls Anywhere":"קירות בכל מקום","The Castle":"הטירה","Swap Two":"להחליף שניים",
"One Walk":"מעבר אחד","Sort the Row":"למיין את השורה","Biggest and Smallest":"הגדול והקטן",
"Every Number Home":"כל מספר הביתה","Flip to Sort":"למיין בהיפוכים",
"This time a function is ready for you: 🦘 Hop Over goes round one wall, all by itself. You only write the main program.":
  "הפעם מחכה לך פונקציה מוכנה: 🦘 דלג מעל עוקפת קיר אחד, לגמרי לבד. אתה כותב רק את התוכנית הראשית.",
"Walk up to the wall, then let the function do the hard part. After it, the robot stands right behind the wall.":
  "תגיע עד הקיר, ואז תן לפונקציה לעשות את החלק הקשה. אחריה הרובוט עומד בדיוק מאחורי הקיר.",
"The walls stand somewhere else every time. One main program has to get to the 🚩 on every board.":
  "בכל פעם הקירות עומדים במקום אחר. תוכנית ראשית אחת צריכה להגיע אל ה-🚩 בכל הלוחות.",
"Don't count steps. At every step ask one question: is there a wall in front of me? Then hop. If not, move.":
  "אל תספור צעדים. בכל צעד תשאל שאלה אחת: יש קיר לפניי? אם כן, לדלג. אם לא, להתקדם.",
"Two functions, one castle. Each of them builds its part and leaves the robot where the next part begins.":
  "שתי פונקציות, טירה אחת. כל אחת בונה את החלק שלה ומשאירה את הרובוט במקום שבו מתחיל החלק הבא.",
"Read the plan from left to right and say its parts out loud. The same two come again.":
  "תקרא את התוכנית משמאל לימין ותגיד את החלקים שלה בקול. אותם שניים חוזרים שוב.",
"Put the two numbers in order, the smaller one first. 🔀 Swap trades them, but sometimes they are in order already.":
  "תסדר את שני המספרים, הקטן קודם. 🔀 החלף מחליפה ביניהם, אבל לפעמים הם כבר מסודרים.",
"Swap only when it is needed. When is it needed? When the first number is bigger than the next one.":
  "תחליף רק כשצריך. מתי צריך? כשהמספר הראשון גדול מהבא אחריו.",
"A longer row. In these rows one walk is enough: look at every two neighbours and 🔀 Swap those that stand the wrong way round.":
  "שורה ארוכה יותר. בשורות האלה מספיק מעבר אחד: תסתכל על כל שני שכנים, ו-🔀 החלף את אלה שעומדים הפוך.",
"You already know what to do with two neighbours. Do it, take one step, and do it again.":
  "אתה כבר יודע מה עושים עם שני שכנים. תעשה את זה, תתקדם צעד אחד, ותעשה את זה שוב.",
"Now any row at all, and one walk is not enough. 🏁 Back to Start brings the robot back, ready to walk the row again.":
  "עכשיו כל שורה שהיא, ומעבר אחד לא מספיק. 🏁 חזור להתחלה מחזירה את הרובוט, מוכן לעבור על השורה שוב.",
"One walk takes the biggest number to the end. Go back and walk again, as many times as the longest row may need.":
  "מעבר אחד מביא את המספר הגדול ביותר לסוף. תחזור ותעבור שוב, כמה פעמים שהשורה הכי ארוכה עלולה להצטרך.",
"What do the biggest and the smallest number add up to?":"כמה הם המספר הגדול ביותר והקטן ביותר יחד?",
"These functions hand something back: the number they found goes into a 📦 variable. Use the two of them and 💬 Say the answer.":
  "הפונקציות האלה מחזירות משהו: המספר שמצאו נכנס למשתנה 📦. תשתמש בשתיהן ו-💬 אמור את התשובה.",
"First let both functions run. Then change one variable by the other, and say it.":
  "קודם תן לשתי הפונקציות לרוץ. אחר כך תשנה משתנה אחד בערך של השני, ותגיד אותו.",
"🚚 Deliver has an input: tell it n, and it carries the block under the robot to place n on the top row. Bring every number home.":
  "ל-🚚 העבר יש קלט: אומרים לה n, והיא מעבירה את הבלוק שמתחת לרובוט למקום n בשורה העליונה. תביא כל מספר הביתה.",
"The number on the block is the place it belongs to. 📖 Read it into a variable and hand that variable to the function.":
  "המספר שעל הבלוק הוא המקום שהוא שייך אליו. 📖 קרא אותו לתוך משתנה, ותן את המשתנה הזה לפונקציה.",
"No swap here. ↔️ Flip turns the first n blocks around, and 🔍 Find the Biggest tells you which of them is the biggest.":
  "כאן אין החלפה. ↔️ הפוך הופכת את n הבלוקים הראשונים, ו-🔍 מצא את הגדול אומרת מי מהם הגדול ביותר.",
"Flip the biggest to the front, then flip it to the end. Now it is home, and the rest of the row is one shorter.":
  "תהפוך כדי להביא את הגדול להתחלה, ואז תהפוך שוב כדי לשלוח אותו לסוף. עכשיו הוא במקום, ושאר השורה קצרה באחד.",
/* what is inside one, over its blocks */
"Walks round the wall in front and stops right behind it.":"עוקפת את הקיר שלפני הרובוט ועוצרת בדיוק מאחוריו.",
"Builds a tower three blocks tall, comes down and takes one step on.":"בונה מגדל בגובה שלושה בלוקים, יורדת ומתקדמת צעד אחד.",
"Builds a low wall two blocks long and steps off its end.":"בונה קיר נמוך באורך שני בלוקים ויוצאת מהקצה שלו.",
"Trades the number under the robot with the next one. The robot ends where it began.":
  "מחליפה בין המספר שמתחת לרובוט לבין הבא אחריו. הרובוט מסיים איפה שהתחיל.",
"Walks back to the start of the row and turns round, ready to go again.":"חוזרת לתחילת השורה ומסתובבת, מוכנה לצאת שוב.",
"Walks the row, comes back and hands you its biggest number.":"עוברת על השורה, חוזרת ונותנת לך את המספר הגדול ביותר.",
"Walks the row, comes back and hands you its smallest number.":"עוברת על השורה, חוזרת ונותנת לך את המספר הקטן ביותר.",
"Carries the block under the robot to place n on the top row, and comes back.":
  "מעבירה את הבלוק שמתחת לרובוט למקום n בשורה העליונה, וחוזרת.",
"Turns the first n blocks around: 3 1 2 becomes 2 1 3.":"הופכת את n הבלוקים הראשונים: \u20663 1 2\u2069 נהיה \u20662 1 3\u2069.",
"Looks at the first n blocks and tells you the place of the biggest.":"מסתכלת על n הבלוקים הראשונים ואומרת לך את המקום של הגדול ביותר.",
"bigger than the next one":"גדול מהבא",
/* what the robot says of them after a miss */
"I never used the ready-made function!":"לא השתמשתי בכלל בפונקציה המוכנה!",
"I never used the ready-made functions!":"לא השתמשתי בכלל בפונקציות המוכנות!",
"They do the hard part for you.":"הן עושות בשבילך את החלק הקשה.",
"It does the hard part for you.":"היא עושה בשבילך את החלק הקשה.",
"I used only one of the two functions!":"השתמשתי רק באחת משתי הפונקציות!",
"This level needs them both.":"בשלב הזה צריך את שתיהן.",
"Stop counting steps. Name WHERE to go and the robot finds its own way — then think about what to fetch, and in which order.":
  "די לספור צעדים. תגיד לאן ללכת והרובוט ימצא לבד את הדרך — ואז תחשוב מה להביא, ובאיזה סדר.",
"Mind the Gap":"להיזהר מהפער",
"One Job, Many Times":"עבודה אחת, הרבה פעמים",
"One Key, One Door":"מפתח אחד, דלת אחת",
"One Way Only":"כיוון אחד בלבד",
"Portal Vault":"כספת שערים",
"The Full Machine":"המכונה המלאה",
"The Key Is Elsewhere":"המפתח נמצא במקום אחר",
"The Long Corridor":"המסדרון הארוך",
"The Machine":"המכונה",
"Two Colours":"שני צבעים",
"Two Holes":"שני חורים",
"Where Is It?":"איפה זה?",
"How many numbers are bigger than 4?":"כמה מספרים גדולים מ-4?",
"What do all the numbers add up to?":"כמה כל המספרים יחד?",
"What is the biggest number in the row?":"מה המספר הגדול ביותר בשורה?",
"Which position holds the 7? (the first block is position 0)":
  "באיזו עמדה נמצא ה-7? (הבלוק הראשון הוא עמדה 0)",
"Doors stay shut until the robot is carrying a key of the same colour.":
  "דלתות נשארות סגורות עד שהרובוט נושא מפתח באותו צבע.",
"Gates open while their plates are held down — by the robot, or by a block it leaves behind.":
  "שערים נפתחים כל עוד הלחצנים שלהם לחוצים — על ידי הרובוט, או על ידי בלוק שהוא השאיר.",
"Keep a running total: start at 0, and for every block you stand on, ➕ Change the total BY the number you just read.":
  "תחזיק סכום רץ: תתחיל מ-0, ולכל בלוק שאתה עומד עליו, ➕ שנה את הסכום במספר שקראת עכשיו.",
"Now the real thing: write ONE program that is right for every row we give it — including one you never see.":
  "עכשיו הדבר האמיתי: תכתוב תוכנית אחת שנכונה לכל שורה שניתן לך — כולל אחת שלא תראה בכלל.",
"Pits can't be crossed — unless the robot drops a block into one first.":
  "אי אפשר לחצות בורות — אלא אם הרובוט מפיל לתוכם בלוק קודם.",
"Same walk, but this time only count the blocks that pass a test. Counting IF something is true is one of the most useful things a program does.":
  "אותה הליכה, אבל הפעם תספור רק את הבלוקים שעוברים מבחן. לספור אם משהו נכון זה אחד הדברים הכי שימושיים שתוכנית עושה.",
"The block is nowhere near the hole. Pick it up and CARRY it — the robot keeps holding it while it walks.":
  "הבלוק לא נמצא בכלל ליד החור. תרים אותו ותסחב אותו — הרובוט ממשיך להחזיק בו בזמן שהוא הולך.",
"Two doors, two colours. Collect BOTH keys before you set off — the robot keeps every key it finds.":
  "שתי דלתות, שני צבעים. תאסוף את שני המפתחות לפני שאתה יוצא — הרובוט שומר כל מפתח שהוא מוצא.",
"Walk the row, remember the biggest number you've seen, and 💬 Say it at the end. The rows are different every time — so no guessing.":
  "תעבור את השורה, תזכור את המספר הגדול ביותר שראית, ו-💬 אמור אותו בסוף. השורות שונות בכל פעם — אז אין ניחושים.",
"Walls block the way. Teach your robot to find a way around them.":
  "קירות חוסמים את הדרך. תלמד את הרובוט שלך למצוא דרך לעקוף אותם.",
"A wall sits between you and the 🚩. Step around it: up, across, and back down.":
  "קיר עומד בינך לבין 🚩. תעקוף אותו: למעלה, לרוחב, וחזרה למטה.",
"Cross the hole, then lay the last two tiles of the plan with 🔨 Build. The bridge block doesn't count against you.":
  "תחצה את החור, ואז תניח את שתי המשבצות האחרונות בתוכנית עם 🔨 בנה. בלוק הגשר לא נספר לחובתך.",
"Two walls, and the SAME dodge works for both. Find the pattern, then 🔁 Repeat it twice.":
  "שני קירות, ואותה התחמקות עובדת לשניהם. תמצא את התבנית, ואז 🔁 חזור עליה פעמיים.",
/* ---- creator guide ---- */
"Bridge the Gap":"לגשר על הפער",
"Line Them Up":"לסדר אותם בשורה",
"Only Where It Counts":"רק איפה שזה נחשב",
"The Detour":"העיקוף",
"The Long Row":"השורה הארוכה",
"Breaks?":"נשבר?",
"Still solves it?":"עדיין פותר אותו?",
"So run the":"אז תריץ את",
"same program, unchanged":"אותה תוכנית, בלי שינוי",
"shuffle test":"מבחן הערבוב",
"that exact number":"בדיוק את המספר הזה",
"The built-in 🧠":"הפרק המובנה 🧠",
"One idea per level":"רעיון אחד לכל שלב",
"Say it in one sentence":"תגיד את זה במשפט אחד",
"Build a ladder, not a wall":"תבנה סולם, לא קיר",
"Make the robot look, not remember":"תגרום לרובוט להסתכל, לא לזכור",
"Prove it, then try to break it":"תוכיח את זה, ואז תנסה לשבור אותו",
"A great level makes the robot":"שלב מעולה גורם לרובוט",
"The block budget is your difficulty dial":"תקציב הבלוקים הוא חוגת הקושי שלך",
"Lay out your numbered blocks and add them as input 1.":
  "סדר את הבלוקים הממוספרים שלך והוסף אותם כקלט 1.",
"Move the blocks, add them again as input 2. Up to eight.":
  "תזיז את הבלוקים, ותוסיף אותם שוב כקלט 2. עד שמונה.",
"Tap one and it lands on your canvas. Solve it, then change it until it is yours.":
  "לחץ על אחד והוא נוחת על הקנבס שלך. תפתור אותו, ואז תשנה אותו עד שהוא שלך.",
"You wrote an algorithm. That is a question worth publishing.":
  "כתבת אלגוריתם. זו שאלה ששווה לפרסם.",
"and build the whole board around it. Two new ideas at once and nobody finishes.":
  "ותבנה את כל הלוח סביבו. שני רעיונות חדשים בבת אחת ואף אחד לא מסיים.",
"chapter is made entirely of questions that pass this test — play it when you want ideas.":
  "בנוי כולו משאלות שעוברות את המבחן הזה — תשחק בו כשאתה מחפש רעיונות.",
"input, and you only prove the level — and only unlock 💾 Save — if all of them pass.":
  "קלט, ואתה מוכיח את השלב — ופותח 💾 שמור — רק אם כולם עוברים.",
"is directions you memorised. An":"אלה הוראות ששיננת. ואילו",
"program and press ▶. It runs against":"תוכנית ותלחץ ▶. היא רצה מול",
"still works after the board changes — that is the whole difference.":
  "עדיין עובד אחרי שהלוח משתנה — זה כל ההבדל.",
"A wall sits between the robot and its target. The only way is around — the smallest level that makes ↪️ Turn matter.":
  "קיר עומד בין הרובוט ליעד שלו. הדרך היחידה היא לעקוף — השלב הקטן ביותר שבו ↪️ פנה באמת חשוב.",
"Eight targets in a straight line, and a budget of 4 blocks. You cannot paste your way out — the player has to find the loop.":
  "שמונה יעדים בקו ישר, ותקציב של 4 בלוקים. אי אפשר להעתיק את הדרך החוצה — השחקן חייב למצוא את הלולאה.",
"Two pits block the corridor. The robot has to make a brick, carry it, and drop it into the hole to walk across its own bridge.":
  "שני בורות חוסמים את המסדרון. הרובוט צריך ליצור לבנה, לסחוב אותה, ולהפיל אותה לחור כדי לעבור על הגשר שהוא בנה.",
"Your player will just memorise the answer. Give the robot a way to look at the board instead of a route to follow: 📖 Read, ❓ If, 🔄 While.":
  "השחקן שלך פשוט ישנן את התשובה. תן לרובוט דרך להסתכל על הלוח במקום מסלול ללכת אחריו: 📖 קרא, ❓ אם, 🔄 כל עוד.",
"\"fetch the key, then open the door\"":"„להביא את המפתח, ואז לפתוח את הדלת”",
"\"fill every tile in the row\"":"„למלא כל משבצת בשורה”",
/* ---- mentor ---- */
"Explain loops":"תסביר לולאות",
"Give me an idea":"תן לי רעיון",
"How can I make this faster?":"איך אפשר לעשות את זה מהר יותר?",
"How do I earn coins?":"איך מרוויחים מטבעות?",
"Tell me about python":"ספר לי על פייתון",
"Why isn't my robot moving?":"למה הרובוט שלי לא זז?",
"what should":"מה כדאי",
/* ---- tower editor ---- */
"Always available":"תמיד זמין",
"Design a level":"עצב שלב",
"Erase everything on the tile":"למחוק הכול מהמשבצת",
"Level hint for the player":"רמז לשחקן",
"Pit — a hole to jump across":"בור — חור שצריך לקפוץ מעליו",
"Ground — raise the terrain the robot starts on":"קרקע — הגבה את השטח שהרובוט מתחיל עליו",
"Start — tap the same tile again to turn":"התחלה — לחץ שוב על אותה משבצת כדי לפנות",
"Tap to allow it":"לחץ כדי לאפשר",
"Tap to take it away":"לחץ כדי להסיר",
"Blueprint — tap to add a level, hold to clear":"תוכנית — לחץ להוספת קומה, החזק כדי לנקות",
"Players everywhere can now climb your tower!":
  "שחקנים בכל מקום יכולים עכשיו לטפס על המגדל שלך!",
"Switch between a flat 2D challenge and a 3D Tower level":
  "החלף בין אתגר שטוח דו-ממדי לשלב מגדל תלת-ממדי",
"The robot starts inside a 🕳️ pit.":"הרובוט מתחיל בתוך 🕳️ בור.",
"The robot starts off the board — place it with 🤖.":"הרובוט מתחיל מחוץ ללוח — הנח אותו עם 🤖.",
"What should the player read when the level opens?":"מה השחקן צריך לקרוא כשהשלב נפתח?",
"Your Tower level is live for everyone who plays it!":"שלב המגדל שלך באוויר לכל מי שמשחק!",
"Your own tower — plan it, prove it, publish it":
  "המגדל שלך — תכנן אותו, תוכיח אותו, תפרסם אותו",
"Back to the flat 2D board?\n\nYour 3D blueprint is cleared.":
  "לחזור ללוח השטוח הדו-ממדי?\n\nהתוכנית התלת-ממדית שלך תימחק.",
"Switch to 🧊 3D Tower mode?\n\nThe flat board and the program you've written are cleared — you design with heights instead.":
  "לעבור למצב 🧊 מגדל תלת-ממדי?\n\nהלוח השטוח והתוכנית שכתבת יימחקו — במקום זה מעצבים עם גבהים.",
/* ---- world, moderation, tower 3D, orders, shop ---- */
"Copied from someone else":"מועתק ממישהו אחר",
"Impossible or broken":"בלתי אפשרי או שבור",
"Rude or mean words":"מילים גסות או פוגעניות",
"Scary or not for kids":"מפחיד או לא לילדים",
"Something else":"משהו אחר",
"Give it a name first.":"קודם תן לזה שם.",
"Show challenges from everyone again?":"להציג שוב אתגרים מכולם?",
"That name isn't allowed — pick something else.":"השם הזה לא מותר — תבחר משהו אחר.",
"Names can't contain links, contact details or long numbers.":
  "שמות לא יכולים להכיל קישורים, פרטי קשר או מספרים ארוכים.",
"Pick a name to sign your challenges with.\n\nOther players will see this — don't use your real name, your school or anything private.":
  "בחר שם לחתום בו על האתגרים שלך.\n\nשחקנים אחרים יראו אותו — אל תשתמש בשם האמיתי שלך, בבית הספר שלך או בכל דבר פרטי.",
"Climb Up":"טפס למעלה",
"Jump Gap":"קפוץ מעל פער",
"Step Down":"רד מדרגה",
"Take Brick":"קח לבנה",
"Down and Over":"למטה ומעבר",
"The Corner":"הפינה",
"The Long Ramp":"הרמפה הארוכה",
"can climb up 🪜":"יכול לטפס למעלה 🪜",
"can jump across 🦘":"יכול לקפוץ מעבר 🦘",
"gap ahead 🕳️":"פער לפנים 🕳️",
"step down ahead ⬇️":"מדרגה למטה לפנים ⬇️",
"tile ahead needs a brick 🧱":"המשבצת שלפנים צריכה לבנה 🧱",
"Builds with height — stack, climb, and rebuild the blueprint in 3D.":
  "בונה עם גובה — לערום, לטפס, ולבנות מחדש את התוכנית בתלת-ממד.",
"ORDER FILLED!":"ההזמנה מולאה!","YOUR FIRST ORDER!":"ההזמנה הראשונה שלך!",
"The market pays extra for what it asks for. The next orders have a clock on them.":
  "השוק משלם יותר על מה שהוא מבקש. בהזמנות הבאות יהיה גם שעון.",
"Delivered before the clock ran out — that is what a fast program buys you.":
  "נמסר לפני שנגמר הזמן — זה מה שתוכנית מהירה נותנת לך.",
"A new order goes up every few seconds — keep gathering in the meantime.":
  "הזמנה חדשה עולה כל כמה שניות — תמשיך לאסוף בינתיים.",
"Deliver by selling at the 🏪 market — whatever you sell counts towards the order automatically.":
  "מוסרים בעזרת מכירה ב-🏪 שוק — כל מה שתמכור נספר להזמנה אוטומטית.",
"asks for a little of two or three different things, and they sit in different places. The quick answer is":
  "מבקשת קצת משניים או שלושה דברים שונים, והם נמצאים במקומות שונים. התשובה המהירה היא",
"asks for one resource in volume — far more than a bag holds, so most of the work is the walking. The quick answer is a":
  "מבקשת חומר אחד בכמות — הרבה יותר ממה שתיק מכיל, אז רוב העבודה היא ההליכה. התשובה המהירה היא",
"Load into 🔧 B":"טען אל 🔧 B",
"· takes nothing":"· לא מקבל כלום",
"Bigger Bag +4 — 60 🪙":"תיק גדול יותר +4 — 60 🪙",
"New Robot — 100 🪙":"רובוט חדש — 100 🪙",
/* the family in the shop: names as the canvas spells them, and each one's line */
"Robo — 100 🪙":"רובו — 100 🪙","Timber — 150 🪙":"טימבר — 150 🪙","Rocky — 200 🪙":"רוקי — 200 🪙",
"Tipi — 250 🪙":"טיפי — 250 🪙","Sabli — 250 🪙":"סבלי — 250 🪙","Zoom — 400 🪙":"זום — 400 🪙",
"The first of all. Does a bit of everything.":"הראשון של כולם. יודע לעשות הכל קצת.",
"The lumberjack. Chops trees twice as fast.":"חוטב העצים. כורת עצים פי שניים מהר.",
"The miner. Mines twice as fast, but its tracks are slow.":"הכורה. כורה פי שניים מהר, אבל הזחלים שלו איטיים.",
"The water man. Floats on water, so it has routes no one else has.":"איש המים. צף על המים, אז יש לו מסלולים שאין לאחרים.",
"The porter. A double bag and fewer trips home, but heavy and slow.":"הסבל. תיק כפול ופחות נסיעות הביתה, אבל כבד ואיטי.",
"The flying scout. The fastest, and flies over everything — but its bag is small.":"הסייר המעופף. הכי מהיר ועף מעל הכל, אבל התיק שלו קטן.",
/* Style, for a slot a robot's kind does not take */
"Only Robo wears a hat.":"רק רובו חובש כובע.",
"This robot doesn't wear clothes.":"הרובוט הזה לא לובש בגדים.",
"This robot has no feet for shoes.":"לרובוט הזה אין רגליים לנעליים.",
"Speed Boost — 80 🪙":"האצה — 80 🪙",
/* ---- account, build, editor, journey, tutorial, skills ---- */
"DAILY GIFT":"מתנה יומית",
"NEW POWER":"כוח חדש",
"Let’s try it! 🚀":"בוא ננסה! 🚀",
"Deleting…":"מוחק…",
"Every challenge you published — they come off the community list for everyone":
  "כל אתגר שפרסמת — הם יורדים מרשימת הקהילה של כולם",
"The progress saved on this device":"ההתקדמות ששמורה במכשיר הזה",
"Your username and password. You won't be able to log in again":
  "שם המשתמש והסיסמה שלך. לא תוכל להתחבר שוב",
"Your saved game in the cloud — coins, levels, robots and every program you wrote":
  "המשחק השמור שלך בענן — מטבעות, רמות, רובוטים וכל תוכנית שכתבת",
"delete account":"מחיקת חשבון",
"Blue Roof":"גג כחול",
"Green Roof":"גג ירוק",
"Purple Roof":"גג סגול",
"Market Stall":"דוכן שוק",
"new blocks → after selection":"בלוקים חדשים ← אחרי הבחירה",
"new blocks → inside Else":"בלוקים חדשים ← בתוך אחרת",
"Hold & drag to move":"החזק וגרור כדי להזיז",
"Text:":"טקסט:",
"This function is empty.":"הפונקציה הזאת ריקה.",
"Put the steps you repeat in here, then 🔧 Call it from your main program.":
  "שים כאן את הצעדים שאתה חוזר עליהם, ואז 🔧 קרא לזה מהתוכנית הראשית שלך.",
"Robot team":"צוות רובוטים",
"Steps walked":"צעדים שהלכת",
"Coding challenges: Big House, Car, Theme Park…":"אתגרי תכנות: בית גדול, מכונית, פארק שעשועים…",
"Load a world back from a file. The world you have now is kept here.":
  "לטעון עולם מקובץ. העולם שיש לך עכשיו יישמר כאן.",
"Saves your whole world to a file on this device. Keep it anywhere.":
  "שומר את כל העולם שלך לקובץ במכשיר הזה. תשמור אותו איפה שתרצה.",
"button and watch your robot!":"ותראה את הרובוט שלך!",
"it!":"אותו!",
"or a":"או",
/* ---- walkthrough leftovers ---- */
"My saved functions":"הפונקציות השמורות שלי",
"Refresh":"רענן",
"Tap":"לחץ על",
"to write your program, then press":"כדי לכתוב את התוכנית שלך, ואז תלחץ",
"to run it here.":"כדי להריץ אותה כאן.",
"Labyrinth":"מבוך",
"Algorithms":"אלגוריתמים",
"publish challenges & sync progress":"לפרסם אתגרים ולסנכרן התקדמות",
"Six quick lessons take you from your first Move to loops & conditions — then four more teach variables, functions and algorithms.":
  "שישה שיעורים קצרים לוקחים אותך מהצעד הראשון ללולאות ותנאים — ואז עוד ארבעה מלמדים משתנים, פונקציות ואלגוריתמים.",
/* ---- academy names ---- */
"Turn & Go":"לפנות וללכת",
"Function (A)":"פונקציה (A)",
"Algorithm":"אלגוריתם",
"blank":"ריק",
/* ---- audit leftovers ---- */
"Hide":"להסתיר",
"Zigzag":"זיגזג",
/* ---- version row ---- */
"Tap Update to fetch the newest version of the game.":
  "לחץ על עדכן כדי להוריד את הגרסה החדשה ביותר של המשחק.",
/* in the app (settings.js): no Update button, the store brings it */
"New versions of the app come from the App Store.":"גרסאות חדשות של האפליקציה מגיעות מחנות האפליקציות.",
"New versions of the app come from Google Play.":"גרסאות חדשות של האפליקציה מגיעות מחנות האפליקציות.",
/* ---- resource nouns ---- */
"wood":"עץ",
"stone":"אבן",
"iron":"ברזל",
"crystal":"גביש",
"water":"מים",
"Wood":"עץ",
"Stone":"אבן",
"Iron":"ברזל",
"Crystal":"גביש",
"Water":"מים",
/* ---- focus mode ---- */
"Blocks only — hide everything else":"בלוקים בלבד — להסתיר את כל השאר",
"Show everything again":"להציג הכול שוב",
"Blocks only":"בלוקים בלבד",
/* ---- 🏘️ the Robot Village (village.js). The six buildings' names are
   short words a challenge could be called, so they are in SCOPED. ---- */
"Album":"אלבום","Everything you built with code.":"כל מה שבנית עם קוד.","what you built":"מה שבנית","Robot Village":"כפר הרובוטים",
"Six buildings. Your robots build them.":"שישה מבנים. הרובוטים שלך בונים אותם.",
"the big goal":"המטרה הגדולה",
"Me ▸ Robot Village":"אני ▸ כפר הרובוטים",
"The builders move in. The village starts here!":"הבונים עוברים לגור כאן. מכאן הכפר מתחיל!",
"Trees grow back twice as fast.":"עצים צומחים מחדש מהר פי שניים.",
"Robots recharge their 🔋 battery twice as fast.":"הרובוטים מטעינים את ה-🔋 סוללה מהר פי שניים.",
"Every robot's bag holds 2 more.":"התיק של כל רובוט מחזיק עוד 2.",
"A free robot rolls off the line: Sabli the porter.":"רובוט במתנה יוצא מפס הייצור: סבלי הסבל.",
"The village is finished — and you are its founder!":"הכפר גמור — ואתה המייסד שלו!",
"Build the Builders' Camp":"לבנות את מחנה הבונים",
"Build the Sawmill":"לבנות את המנסרה",
"Build the Charging Station":"לבנות את תחנת הטעינה",
"Build the Forge":"לבנות את הנפחייה",
"Build the Robot Factory":"לבנות את מפעל הרובוטים",
"Build the Town Hall":"לבנות את בניין העירייה",
"Bring 30 🪵 to the 🏗️ site: 🚶 Walk To 🏗️, then ⤵️ Drop.":"תביא 30 🪵 לאתר 🏗️: 🚶 לך אל 🏗️, ואז ⤵️ הנח.",
"It needs wood and stone. Give each to a different robot.":"צריך עץ ואבן. תן כל אחד מהם לרובוט אחר.",
"Stone, iron and water. 🪣 Scoop water at the shore.":"אבן, ברזל ומים. 🪣 תשאב מים על החוף.",
"A big one: it needs a fleet of 3 robots.":"מבנה גדול: צריך בשבילו צי של 3 רובוטים.",
"💎 Crystals are rare: send a scout to find them.":"גבישים נדירים: תשלח סייר שימצא אותם.",
"The last and biggest. Every robot, every loop.":"האחרון והגדול מכולם. כל רובוט, כל לולאה.",
"One robot can build this one. Gather wood until the bag is full, then 🚶 Walk To 🏗️ and ⤵️ Drop — and put it all inside ♾️ Forever so it never stops.":
  "רובוט אחד יכול לבנות את זה. תאסוף עץ עד שהתיק מלא, ואז 🚶 לך אל 🏗️ ו-⤵️ הנח — ותשים את הכול בתוך ♾️ לתמיד כדי שזה אף פעם לא ייעצר.",
"Two things at once: one robot gathers wood and another gathers stone, each running its own loop. That is a fleet working in parallel.":
  "שני דברים בבת אחת: רובוט אחד אוסף עץ ורובוט אחר אוסף אבן, כל אחד בלולאה משלו. ככה צי עובד במקביל.",
"Water is gathered with 🚶 Walk To 💧 and then 🪣 Scoop. Tipi floats on water, so its trips are the shortest.":
  "אוספים מים עם 🚶 לך אל 💧 ואז 🪣 שאב. טיפי צף על המים, אז הדרכים שלו הכי קצרות.",
"Give a third robot the same loop. 🚶 Walk To already sends each robot to a different tree or rock, so the fleet spreads out on its own.":
  "תן לרובוט שלישי את אותה לולאה. 🚶 לך אל כבר שולח כל רובוט לעץ או לסלע אחר, אז הצי מתפזר לבד.",
"Crystals hide among the rocks and come back slowly. Let one robot hunt for 💎 while the others keep bringing stone and iron.":
  "גבישים מתחבאים בין הסלעים וחוזרים לאט. תן לרובוט אחד לחפש 💎 בזמן שהאחרים ממשיכים להביא אבן וברזל.",
"Everything you have learned, at once: a fleet of four, each on its own loop. What you put in the 🏦 Bank can go straight to the site too.":
  "כל מה שלמדת, בבת אחת: צי של ארבעה, כל אחד בלולאה משלו. גם מה ששמת ב-🏦 בנק יכול ללכת ישר לאתר.",
"The village opens after your journey.":"הכפר נפתח אחרי המסע שלך.",
"Six buildings, built by your robot fleet. Finish the journey first — the bar in the world always shows its next step.":
  "שישה מבנים שצי הרובוטים שלך בונה. קודם תסיים את המסע — הפס בעולם תמיד מראה את הצעד הבא שלו.",
"The next step":"הצעד הבא",
"Your village is complete!":"הכפר שלך גמור!",
"Six buildings, built by your robot fleet. You are its founder.":"שישה מבנים שצי הרובוטים שלך בנה. אתה המייסד שלו.",
"Use the bank":"להשתמש בבנק",
"Buy a robot":"לקנות רובוט",
"Robots deliver: 🚶 Walk To 🏗️ site, then ⤵️ Drop. The site takes only what it still needs.":
  "הרובוטים מוסרים כך: 🚶 לך אל 🏗️ אתר, ואז ⤵️ הנח. האתר לוקח רק מה שעוד חסר לו.",
"Add 🚶 Walk To 🏗️ then ⤵️ Drop at the end of your program.":"תוסיף 🚶 לך אל 🏗️ ואז ⤵️ הנח בסוף התוכנית שלך.",
"A NEW GOAL":"מטרה חדשה","The Robot Village":"כפר הרובוטים",
"Six buildings, one after another. Your robots bring what each one needs, and every building opens a new part of the game.":
  "שישה מבנים, אחד אחרי השני. הרובוטים שלך מביאים לכל מבנה את מה שחסר לו, וכל מבנה פותח חלק חדש במשחק.",
"BUILT!":"נבנה!","VILLAGE COMPLETE!":"הכפר הושלם!","Hooray!":"הידד!",
/* the build card in the world and the page's rows (village.js): what a
   building needs, what it gives, and where it is in the order */
"What it needs":"מה צריך","What it gives":"מה זה נותן",
"Already built":"כבר נבנה","Comes later":"בהמשך","Being built now":"בבנייה עכשיו",
"Show the site":"להראות את אתר הבנייה","All buildings":"כל המבנים",
/* ---- 🏘️ modes that a village building opens (power.js). Short words —
   Opens, Today, the buildings' names — are in SCOPED, under the elements
   they live in. ---- */
"Opens with a building":"נפתח עם מבנה",
"The village starts after your journey. The bar in the world shows its next step.":
  "הכפר מתחיל אחרי המסע שלך. הפס בעולם מראה את הצעד הבא.",
"Your robots are building it now. This is what it still needs:":"הרובוטים שלך בונים אותו עכשיו. זה מה שעוד חסר לו:",
"Show the build site":"להראות את אתר הבנייה",
"It comes after these buildings:":"הוא מגיע אחרי המבנים האלה:",
"See the village":"לראות את הכפר",
"Make your own levels":"תבנה שלבים משלך",
"It opens when your robots build:":"זה נפתח כשהרובוטים שלך בונים:",
"How to get there":"איך מגיעים לשם",
/* the step on the world's bar once a building opened a mode (power.js PW_TRY) */
"Try a Build Project":"תנסה פרויקט בנייה",
"What you build joins your world.":"מה שתבנה מצטרף לעולם שלך.",
"Design your first level":"תעצב את השלב הראשון שלך",
"Draw a board, solve it, share it.":"לצייר לוח, לפתור אותו, לשתף אותו.",
"Open the Cyber Lab":"לפתוח את מעבדת הסייבר",
"Locks, codes and notes that lie.":"מנעולים, קודים ופתקים שמשקרים.",
"The board gets a third dimension.":"ללוח יש עכשיו מימד שלישי.",
"Type real Python":"תכתוב פייתון אמיתי",
"No blocks, just code.":"בלי בלוקים, רק קוד.",
"Play levels by other players":"לשחק בשלבים של שחקנים אחרים",
"Try one, or publish yours.":"לנסות אחד, או לפרסם משלך.",
/* ---- 🌙 the night shift (night.js) and the morning report ---- */
"Good morning!":"בוקר טוב!",
"Today":"היום",
"Today's stops and the night shift.":"התחנות של היום ומשמרת הלילה.",
"The night shift":"משמרת הלילה","Night shift":"משמרת לילה",
"Built overnight:":"נבנה בלילה:","has everything":"קיבל את הכול",
"🌙 You can make it from 4 a.m.":"🌙 אפשר להכין מ-4 לפנות בוקר.",
"Stopped at":"עצר בשעה","Done at":"סיים בשעה","Coins":"מטבעות","✅ All night":"✅ כל הלילה",
"Fix the program":"לתקן את התוכנית","Give it a new job":"לתת לו עבודה חדשה",
/* 🎒 a bag the build site has no use for (fullbag.js) */
"Sell the rest":"למכור את השאר","From now on it sells the rest.":"מעכשיו הוא מוכר את השאר.",
"The build site has everything it needs. It can sell the rest.":"באתר הבנייה כבר יש הכול. הוא יכול למכור את השאר.",
"The boat is full. It can sell the rest.":"הסירה מלאה. הוא יכול למכור את השאר.",
"The build site needs no more wood.":"אתר הבנייה לא צריך עוד עץ.","The build site needs no more stone.":"אתר הבנייה לא צריך עוד אבן.",
"The build site needs no more iron.":"אתר הבנייה לא צריך עוד ברזל.","The build site needs no more crystals.":"אתר הבנייה לא צריך עוד קריסטלים.",
"The build site needs no more water.":"אתר הבנייה לא צריך עוד מים.","The build site needs no more of it.":"אתר הבנייה לא צריך עוד מזה.",
"The boat needs no more wood.":"הסירה לא צריכה עוד עץ.","The boat needs no more stone.":"הסירה לא צריכה עוד אבן.",
"The boat needs no more iron.":"הסירה לא צריכה עוד ברזל.","The boat needs no more crystals.":"הסירה לא צריכה עוד קריסטלים.",
"The boat needs no more water.":"הסירה לא צריכה עוד מים.","The boat needs no more of it.":"הסירה לא צריכה עוד מזה.",
"Collect it all":"לאסוף הכול","Last night's report":"הדוח של אתמול בלילה",
"Nothing to carry":"אין מה לסחוב","kept in its bag":"נשאר בתיק",
"→ the Field":"→ השדה","→ the Sorting Yard":"→ חצר המיון","→ the Post":"→ הדואר",
"from the Field":"מגיע מהשדה","from the Sorting Yard":"מגיע מחצר המיון",
"→ build site":"→ אתר הבנייה","→ market":"→ שוק","→ bank":"→ בנק",
"Its program came to an end. ♾️ Forever keeps it going all night.":
  "התוכנית שלו נגמרה. ♾️ לתמיד משאיר אותו בעבודה כל הלילה.",
"The build site already had all of what it brought, so its bag stayed full.":
  "באתר הבנייה כבר היה כל מה שהוא הביא, אז התיק שלו נשאר מלא.",
"The build site has everything it needs. Its job is done: give it a new one.":
  "לאתר הבנייה יש את כל מה שהוא צריך. העבודה שלו נגמרה: תן לו עבודה חדשה.",
"Its bag was full, and its program never emptied it.":"התיק שלו התמלא, והתוכנית שלו אף פעם לא רוקנה אותו.",
"It watered beds that were still wet, so nothing grew. Ask if a bed is dry first.":"הוא השקה גם ערוגות רטובות, אז כלום לא גדל. כדאי לשאול קודם אם הערוגה יבשה.",
"Its 🔋 battery ran out.":"נגמרה לו ה-🔋 סוללה.",
"It kept trying the same thing, and nothing happened.":"הוא ניסה שוב ושוב את אותו הדבר, ושום דבר לא קרה.",
"Robots with no program running rested all night. Press ▶ before you go, and they work too.":
  "רובוטים שהתוכנית שלהם לא רצה נחו כל הלילה. תלחץ ▶ לפני שאתה הולך, וגם הם יעבדו.",
"When the game is closed, every robot that is running its program keeps working, up to this many hours. Each new building adds more.":
  "כשהמשחק סגור, כל רובוט שהתוכנית שלו רצה ממשיך לעבוד, עד כמה שעות כאלה. כל מבנה חדש מוסיף עוד.",
"1 robot will work tonight":"רובוט אחד יעבוד הלילה",
"No robot is running. Press ▶ before you go.":"אף רובוט לא רץ. תלחץ ▶ לפני שאתה הולך.",
"Island Path":"שביל האי",
/* a site that has everything: the player makes the building (village.js).
   One a day, and the next from the first 4 a.m. after the last one went up:
   these words name the hour, so they change with VIL_DAWN. */
"EVERYTHING IS HERE!":"הכול כאן!",
"Your robots brought it all. Now you make the building: in every part one word of the code is missing.":
  "הרובוטים הביאו הכול. עכשיו מכינים את המבנה: בכל חלק חסרה מילה אחת בקוד.",
"Let's make it":"קדימה, להכין",
"Make it":"להכין","Choose its place":"לבחור מקום","Go in":"להיכנס","🚪 Go in":"🚪 להיכנס",
"Everything is here":"הכול כאן","Everything is here!":"הכול כאן!",
"The robots brought it all. You make the building, part by part.":"הרובוטים הביאו הכול. את המבנה מכינים כאן, חלק אחרי חלק.",
"All its parts are made. Now it needs a place.":"כל החלקים מוכנים. עכשיו בוחרים מקום.",
"Everything is here. Now you make it, part by part.":"הכול כאן. עכשיו מכינים את המבנה, חלק אחרי חלק.",
"It is ready. Choose where it stands.":"הכול מוכן. נשאר לבחור מקום.",
"You can make it from 4 a.m.":"אפשר להכין מ-4 לפנות בוקר",
"Everything is here. You can make it from 4 a.m.":"הכול כאן. אפשר להכין מ-4 לפנות בוקר.",
"Everything is here. One building a day.":"הכול כאן. מבנה אחד ביום.",
"Everything is here. One building a day: you can make this one from 4 a.m.":"הכול כאן. מבנה אחד ביום: את זה אפשר להכין מ-4 לפנות בוקר.",
"🌍 The land grew! And by your house there is open ground now, with room to build.":"🌍 העולם גדל! וליד הבית יש עכשיו שטח פתוח, עם מקום לבנות.",
"🌙 Everything is here! From 4 a.m. you can make it: one building a day.":"🌙 הכול כאן! מ-4 לפנות בוקר אפשר להכין את המבנה: מבנה אחד ביום.",
"Make the Builders' Camp":"להכין את מחנה הבונים","Make the Sawmill":"להכין את המנסרה",
"Make the Charging Station":"להכין את תחנת הטעינה","Make the Forge":"להכין את הנפחייה",
"Make the Robot Factory":"להכין את מפעל הרובוטים","Make the Town Hall":"להכין את בניין העירייה",
/* ---- today's three stops and the week (today.js) ---- */
"A new level, or a new star on an old one.":"שלב חדש, או כוכב חדש בשלב ישן.",
"Done for today. More stops still count.":"סיימת להיום. עוד תחנות עדיין נחשבות.",
"The path":"השביל","This week":"השבוע",
"The weekly chest":"התיבה השבועית","Chest opened":"התיבה נפתחה","Claim":"לקבל",
"The weekly chest is open. A new week starts on Sunday.":"התיבה השבועית פתוחה. שבוע חדש מתחיל ביום ראשון.",
"The weekly chest is ready!":"התיבה השבועית מוכנה!",
"Today's 3 stops: done!":"3 התחנות של היום: בוצע!",
"You moved 3 stops along the island.":"התקדמת 3 תחנות על האי.",
"Open the weekly chest":"לפתוח את התיבה השבועית",
"See you tomorrow":"נתראה מחר","Keep going":"להמשיך",
"The path and the night shift start once you finish the Academy's six basic lessons.":
  "השביל ומשמרת הלילה מתחילים אחרי שתסיים את שישה שיעורי הבסיס של האקדמיה.",
/* ---- 🏝️ the Island Path (island.js). "Region" and "stops" are SCOPED ---- */
"The Island Path":"שביל האי",
"One stop at a time. Three a day.":"תחנה אחת בכל פעם. שלוש ביום.",
"3 a day":"3 ביום",
"The path starts after the Academy's six basic lessons.":"השביל מתחיל אחרי שישה שיעורי הבסיס של האקדמיה.",
"More of the island is on its way.":"עוד חלקים של האי בדרך.",
"Teaches your robots:":"מלמד את הרובוטים שלך:","Your robots learned:":"הרובוטים שלך למדו:",
"Next stop ›":"התחנה הבאה ›",
"Opens when your robots build":"נפתח כשהרובוטים שלך בונים",
"First finish":"קודם תסיים את","Finish the Academy first.":"קודם תסיים את האקדמיה.",
"To the village":"לכפר",
"Every building your robots finish opens the next part of the island. Buildings go up overnight.":
  "כל מבנה שהרובוטים שלך מסיימים פותח את החלק הבא של האי. מבנים נבנים בלילה.",
"🎓 The path starts after the Academy.":"🎓 השביל מתחיל אחרי האקדמיה.",
"🏝️ One stop at a time: solve the glowing stop first.":"🏝️ תחנה אחת בכל פעם: קודם תפתור את התחנה שזוהרת.",
"YOUR ROBOTS LEARNED":"הרובוטים שלך למדו",
"Try it in the world":"לנסות בעולם",
"You finished":"סיימת את",
"Your robots can share the work: one finds the spot, and the whole fleet goes there.":
  "הרובוטים שלך יכולים להתחלק בעבודה: אחד מוצא את המקום, וכל הצי הולך לשם.",
"Go Home, Sell All and Bank All: one block for a whole errand.":
  "הביתה, מכור הכול ושמור הכול בבנק: בלוק אחד לסידור שלם.",
"Smart blocks":"בלוקים חכמים",
/* a palette category waits for its region (blocks.js) */
"Finish 🔘 The Machine on the 🏝️ Island Path to unlock 🤝 teamwork blocks!":
  "תסיים את 🔘 המכונה בשביל האי 🏝️ כדי לפתוח בלוקים של 🤝 עבודת צוות!",
"Finish 🚶 Errands on the 🏝️ Island Path to unlock 🧭 smart blocks!":
  "תסיים את 🚶 שליחויות בשביל האי 🏝️ כדי לפתוח 🧭 בלוקים חכמים!",
"Finish 🧠 Algorithms on the 🏝️ Island Path to unlock 🔧 functions!":
  "תסיים את 🧠 אלגוריתמים בשביל האי 🏝️ כדי לפתוח 🔧 פונקציות!",
/* ---- 💡 the hint ladder (hints.js), and every level's idea (chapters.js, PROJECTS) ---- */
"Your program is empty — so nothing is out of place yet.":
  "התוכנית שלך ריקה — אז עוד אין שום דבר לא במקום.",
"Nothing is out of place — this program works! Press ▶ Run.":
  "שום דבר לא במקום הלא נכון — התוכנית הזאת עובדת! לחץ על ▶ הרצה.",
"These do the same thing, one after another:":
  "הבלוקים האלה עושים את אותו דבר, אחד אחרי השני:",
"Look for blocks that do the same thing again and again.":
  "תחפש בלוקים שעושים את אותו דבר שוב ושוב.",
"This block is out of place:":
  "הבלוק הזה לא במקום:",
"These two blocks are the wrong way round:":
  "שני הבלוקים האלה בסדר הפוך:",
"Something is missing here:":
  "משהו חסר כאן:",
"Here the robot bumps into something:":
  "כאן הרובוט נתקע במשהו:",
"This is where your program and one that works go different ways:":
  "כאן התוכנית שלך ותוכנית שעובדת הולכות לכיוונים שונים:",
"Everything up to here is right — then the program stops too soon:":
  "עד כאן הכול נכון — ואז התוכנית נגמרת מוקדם מדי:",
"The level is already solved before this block:":
  "השלב כבר פתור לפני הבלוק הזה:",
"It works on every board you can see — but not on the secret one.":
  "זה עובד על כל לוח שאתה רואה — אבל לא על הלוח הסודי.",
"Start with:":
  "תתחיל עם:",
"Nothing to add. Press ▶ Run!":
  "אין מה להוסיף. לחץ על ▶ הרצה!",
"A working program uses:":
  "תוכנית שעובדת משתמשת ב:",
"Change it to:":
  "תשנה אותו ל:",
"Swap it for:":
  "תחליף אותו ב:",
"Take it out.":
  "תוציא אותו.",
"Move it:":
  "תזיז אותו:",
"Swap the two, so this one comes first:":
  "תחליף ביניהם, כך שהבלוק הזה יבוא קודם:",
"Add this block there:":
  "תוסיף שם את הבלוק הזה:",
"At this point, a working program does:":
  "בנקודה הזאת, תוכנית שעובדת עושה:",
"Next, a working program does:":
  "אחר כך, תוכנית שעובדת עושה:",
"Take it out — and everything after it.":
  "תוציא אותו — ואת כל מה שאחריו.",
"Run it one step at a time with ⏭ and watch closely.":
  "תריץ צעד אחרי צעד עם ⏭ ותסתכל טוב.",
"right after:":
  "מיד אחרי:",
"first inside:":
  "ראשון בתוך:",
"first under Else, inside:":
  "ראשון מתחת לאחרת, בתוך:",
"at the very start of your program":
  "ממש בהתחלה של התוכנית שלך",
"at the very start of this function":
  "ממש בהתחלה של הפונקציה הזאת",
"💡 The idea":
  "💡 הרעיון",
"🔍 Where to look":
  "🔍 איפה לחפש",
"🧩 The next block":
  "🧩 הבלוק הבא",
"Show me in my blocks":
  "תראה לי בבלוקים שלי",
"🔍 Which block is out of place?":
  "🔍 איזה בלוק לא במקום?",
"🧩 What is the next block?":
  "🧩 מה הבלוק הבא?",
"Get a hint":
  "לקבל רמז",
"Close the hint":
  "לסגור את הרמז",
"Give a job you do many times a name: write it once in a 🔧 function, then call it.":
  "תן שם לעבודה שעושים הרבה פעמים: תכתוב אותה פעם אחת בפונקציה 🔧, ואז תקרא לה.",
"Let a 🔄 While loop keep going until the job is done — then you never have to count.":
  "תן ללולאת 🔄 כל עוד להמשיך עד שהעבודה נגמרת — ואז אף פעם לא צריך לספור.",
"Give the robot a rule to check at every step: ♾️ Forever, with a ❓ If inside.":
  "תן לרובוט כלל לבדוק בכל צעד: ♾️ לתמיד, ובתוכו ❓ אם.",
"A loop inside a loop: one does a row, the other repeats the rows.":
  "לולאה בתוך לולאה: אחת עושה שורה, והשנייה חוזרת על השורות.",
"Let the robot decide: a ❓ If checks the board and only runs its blocks when the answer is yes.":
  "תן לרובוט להחליט: ❓ אם בודק את הלוח ומריץ את הבלוקים שלו רק כשהתשובה היא כן.",
"When the same blocks come again and again, put them in a 🔁 Repeat.":
  "כשאותם בלוקים חוזרים שוב ושוב, תשים אותם בתוך 🔁 חזור.",
"Blocks can be carried: ✊ Lift one, walk, and ⤵️ Drop it where it is needed.":
  "אפשר לסחוב בלוקים: ✊ הרם אחד, תלך, ו⤵️ הנח אותו איפה שצריך.",
"Plan the route on the board first: count the squares, and turn at every corner.":
  "קודם תתכנן את המסלול על הלוח: תספור את המשבצות, ותפנה בכל פינה.",
"Turning doesn't move the robot. Count the squares up, across and down, and put a turn at every corner.":
  "פנייה לא מזיזה את הרובוט. תספור את המשבצות למעלה, לרוחב ולמטה, ותשים פנייה בכל פינה.",
"When the same block comes again and again in a row, one 🔁 Repeat can do them all. Then you only have to count how many.":
  "כשאותו בלוק חוזר שוב ושוב ברצף, 🔁 חזור אחד יכול לעשות את כולם. ואז רק צריך לספור כמה.",
"Write the dodge for ONE wall. The second wall needs exactly the same blocks.":
  "תכתוב את העקיפה של קיר אחד. הקיר השני צריך בדיוק את אותם בלוקים.",
"Don't plan the route. Give the robot a rule it checks at every step: blocked? Turn. Not blocked? Move.":
  "אל תתכנן את המסלול. תן לרובוט כלל שהוא בודק בכל צעד: חסום? פונים. לא חסום? זזים.",
"A hole stops you until something fills it. The block can — drop it while you face the hole.":
  "בור עוצר אותך עד שמשהו ממלא אותו. הבלוק יכול — תניח אותו כשאתה מול הבור.",
"Solve the first hole. The second hole is the same job — so the same blocks, again.":
  "תפתור את הבור הראשון. הבור השני הוא אותה עבודה — אז אותם בלוקים, שוב.",
"Lift the block where it lies. The robot keeps holding it while it walks — drop it when the hole is right in front.":
  "תרים את הבלוק איפה שהוא נמצא. הרובוט ממשיך להחזיק אותו כשהוא הולך — תניח אותו כשהבור ממש לפניך.",
"Two jobs, one after the other: first fill the hole, then walk onto the targets and build on each one.":
  "שתי עבודות, אחת אחרי השנייה: קודם ממלאים את הבור, ואז עולים על המטרות ובונים על כל אחת.",
"Walking over a key picks it up — no block needed. With the key, the door is just another square.":
  "כשעוברים על מפתח הוא נאסף לבד — לא צריך בלוק. עם המפתח, הדלת היא סתם עוד משבצת.",
"The order matters: first a trip to the key, then back to the path and through the door.":
  "הסדר חשוב: קודם יוצאים לקחת את המפתח, ואז חוזרים לשביל ועוברים בדלת.",
"Each door needs the key of its own colour. Collect both keys before you reach the first door.":
  "כל דלת צריכה את המפתח בצבע שלה. תאסוף את שני המפתחות לפני שאתה מגיע לדלת הראשונה.",
"Step onto a portal and you come out of its twin — then keep moving the same way.":
  "כשעולים על פורטל יוצאים מהתאום שלו — ואז ממשיכים לזוז באותו כיוון.",
"The gate stays open only while something is on the plate. Let the block stay there, not the robot.":
  "השער נשאר פתוח רק כל עוד משהו נמצא על הלוחית. שהבלוק יישאר שם, לא הרובוט.",
"From the arrow tile you can only leave the way it points — turn to face that way before you move.":
  "ממשבצת החץ אפשר לצאת רק לכיוון שהוא מצביע — תפנה לכיוון הזה לפני שאתה זז.",
"Pick the block up at the very start and carry it: the key opens the door, and the block holds the gate.":
  "תרים את הבלוק כבר בהתחלה ותסחוב אותו: המפתח פותח את הדלת, והבלוק מחזיק את השער.",
"One job at a time, in the order you meet them: the hole, the gap, the key, the door.":
  "עבודה אחת בכל פעם, לפי הסדר שבו אתה פוגש אותן: הבור, המעבר, המפתח, הדלת.",
"🚶 Walk To finds its own way round the walls. The flag is locked — so what does the robot need first?":
  "🚶 לך אל מוצא לבד את הדרך מסביב לקירות. הדגל נעול — אז מה הרובוט צריך קודם?",
"🚶 Walk To always picks the NEAREST key it can reach. Once the first door is open, the nearest key is a different one.":
  "🚶 לך אל תמיד בוחר את המפתח הכי קרוב שאפשר להגיע אליו. אחרי שהדלת הראשונה נפתחת, המפתח הכי קרוב הוא כבר מפתח אחר.",
"Write ONE delivery — to a block, lift it, to a target, drop it. Then let a 🔁 Repeat do it three times.":
  "תכתוב משלוח אחד — אל בלוק, להרים, אל מטרה, להניח. ואז תן ל-🔁 חזור לעשות אותו שלוש פעמים.",
"The gate is open only while its plate is pressed. Something has to stay on the plate when you walk away — and it can't be the robot.":
  "השער פתוח רק כשהלוחית שלו לחוצה. משהו צריך להישאר על הלוחית כשאתה הולך — וזה לא יכול להיות הרובוט.",
"Run it and watch where the robot first goes the wrong way. The turn just before that is the bug.":
  "תריץ ותראה איפה הרובוט פונה לראשונה לכיוון הלא נכון. הפנייה שממש לפני זה היא הבאג.",
"Count the squares along the wall on the board, then count what the loop does. They are not the same number.":
  "תספור את המשבצות לאורך הקיר על הלוח, ואז תספור מה הלולאה עושה. זה לא אותו מספר.",
"Read the program one block at a time. The robot tries to drop a block — but when did it ever lift one?":
  "תקרא את התוכנית בלוק אחרי בלוק. הרובוט מנסה להניח בלוק — אבל מתי הוא בכלל הרים אחד?",
"Watch the robot at the hole. To fill it, the robot has to drop the block while it is still facing the hole.":
  "תסתכל על הרובוט ליד הבור. כדי למלא אותו, הרובוט צריך להניח את הבלוק כשהוא עוד מול הבור.",
"Everything inside a 🔁 Repeat happens every time; a block after it happens once. Which step is needed every time?":
  "כל מה שבתוך 🔁 חזור קורה בכל פעם; בלוק שאחריו קורה רק פעם אחת. איזה צעד צריך לקרות בכל פעם?",
"❓ If has two parts: the blocks for yes, and the ones under Else for no. The build is in the wrong part.":
  "ל-❓ אם יש שני חלקים: הבלוקים של כן, והבלוקים שמתחת לאחרת של לא. הבנייה נמצאת בחלק הלא נכון.",
"Fix the first thing that goes wrong, then run it again. The second bug only shows itself after that.":
  "תתקן את הדבר הראשון שמשתבש, ואז תריץ שוב. הבאג השני מופיע רק אחרי זה.",
"Keep the biggest number so far in a 📦 variable. At every block, if the new number is bigger, it becomes the biggest.":
  "תשמור את המספר הכי גדול עד עכשיו במשתנה 📦. בכל בלוק, אם המספר החדש גדול יותר, הוא נהיה הכי גדול.",
"A total starts at 0 and grows: every time you read a number, add it to the total.":
  "סכום מתחיל ב-0 וגדל: בכל פעם שקוראים מספר, מוסיפים אותו לסכום.",
"A count starts at 0. Add 1 only when the number passes the test — that is a ❓ If inside the loop.":
  "ספירה מתחילה ב-0. מוסיפים 1 רק כשהמספר עובר את הבדיקה — זה ❓ אם בתוך הלולאה.",
"You want WHERE the 7 is, not the 7. When you find it, 📖 Read the robot's own column into a variable.":
  "צריך את המקום של ה-7, לא את ה-7. כשמוצאים אותו, 📖 קוראים למשתנה את העמודה שהרובוט עומד בה.",
"One rule for every maze, checked at every step, forever: blocked? Turn. Clear? Move.":
  "כלל אחד לכל מבוך, שבודקים בכל צעד, לתמיד: חסום? פונים. פנוי? זזים.",
"A job you do many times gets a name: write it once in a 🔧 function, then call it as often as you need.":
  "עבודה שעושים הרבה פעמים מקבלת שם: כותבים אותה פעם אחת בפונקציה 🔧, ואז קוראים לה כמה פעמים שצריך.",
"Walk the row comparing each block with the next, and swap when they're the wrong way round. Walk it enough times and the row is sorted.":
  "תעבור על השורה ותשווה כל בלוק לבלוק שאחריו, ותחליף כשהם הפוכים. כשעוברים מספיק פעמים, השורה מסודרת.",
"A wall is a row of bricks, and the house is four walls the same length — a loop inside a loop.":
  "קיר הוא שורה של לבנים, והבית הוא ארבעה קירות באותו אורך — לולאה בתוך לולאה.",
"Two rows: one going, one coming back. The U-turn in between is two turns, a step down and a step back.":
  "שתי שורות: אחת הלוך ואחת חזור. הסיבוב באמצע הוא שתי פניות, צעד למטה וצעד אחורה.",
"The fence has two long sides and two short ones. One loop for a long side, one for a short side — and a loop round both.":
  "לגדר יש שתי צלעות ארוכות ושתיים קצרות. לולאה אחת לצלע ארוכה, אחת לצלע קצרה — ולולאה מסביב לשתיהן.",
/* ---- 📤 send a level to a friend (share.js) ---- */
"Send to a friend":"לשלוח לחבר",
"Send it to a friend with a link or a QR code":"שלח אותו לחבר בקישור או בקוד לסריקה",
"Save keeps it for you. Send it to a friend, or publish it for everybody.":
  "שמירה שומרת אותו בשבילך. אפשר לשלוח אותו לחבר, או לפרסם אותו לכולם.",
"Save keeps it for you. Send it to a friend with a link or a code.":
  "שמירה שומרת אותו בשבילך. אפשר לשלוח אותו לחבר בקישור או בקוד לסריקה.",
"A code to scan for this level":"קוד לסריקה של השלב הזה",
"Your friend points their camera at the code, or opens the link.":
  "החבר מכוון את המצלמה אל הקוד, או פותח את הקישור.",
"Share the link":"לשתף את הקישור","Copy the link":"להעתיק את הקישור",
"🤖 Can you solve the level I made in CodeCraft?":"🤖 תצליח לפתור את השלב שבניתי ב-CodeCraft?",
"Copied! Paste it to your friend.":"הועתק! תדביק אותו לחבר שלך.",
"Could not copy the link.":"לא הצלחתי להעתיק את הקישור.",
"Only the level goes in the link: not your name, not your account.":
  "בקישור יש רק את השלב: לא את השם שלך ולא את החשבון שלך.",
"⚠️ This level could not be turned into a link.":"⚠️ לא הצלחתי להפוך את השלב הזה לקישור.",
"📏 This level is too big for a link. Try fewer inputs or fewer levels.":
  "📏 השלב הזה גדול מדי בשביל קישור. תנסה פחות קלטים או פחות שלבים.",
/* …and one arriving */
"A level from a friend":"שלב מחבר","From a friend":"נשלח מחבר",
"A friend made this level for you. Can you solve it?":"חבר הכין לך את השלב הזה. תצליח לפתור אותו?",
"A friend made these levels for you. Can you solve them?":"חבר הכין לך את השלבים האלה. תצליח לפתור אותם?",
"Play it":"לשחק בו","Later":"אחר כך",
"📨 It's waiting in My Challenges.":"📨 הוא מחכה לך באתגרים שלי.",
"📨 This link needs a newer browser to open.":"📨 כדי לפתוח את הקישור הזה צריך דפדפן חדש יותר.",
"📨 That link didn't hold a level we can open.":"📨 בקישור הזה אין שלב שאפשר לפתוח.",
"A friend's level":"שלב של חבר","A level a friend made for you.":"שלב שחבר הכין בשבילך.",
"Rebuild the blueprint in 3D.":"בנה מחדש את התוכנית בתלת-ממד.",
"You solved a level a friend made! 🎉":"פתרת שלב שחבר הכין! 🎉",
"From friends":"שלבים מחברים","Levels a friend sent you with a link.":"שלבים שחברים שלחו לך בקישור.",
"Remove":"להסיר",
/* two labels My Challenges always had and no screen a test opened showed:
   the draft's ＋ and a saved level's ✏️ (the second is scoped below) */
"Start a new board instead (throws this draft away)":"להתחיל לוח חדש במקום (הטיוטה הזאת תימחק)",
/* ---- 🧩 the Daily Puzzle (daily.js); its date is written by the language itself ---- */
"Daily Puzzle":"חידת היום","a new one every day":"חידה חדשה בכל יום",
"The same one for everybody.":"אותה חידה לכולם.",
"Take me to the 🚩. Which steps come back again and again?":"תביא אותי אל ה-🚩. אילו צעדים חוזרים שוב ושוב?",
"Collect every 💎. Which steps come back again and again?":"תאסוף את כל ה-💎. אילו צעדים חוזרים שוב ושוב?",
"Chop every 🌳. Which steps come back again and again?":"תכרות את כל ה-🌳. אילו צעדים חוזרים שוב ושוב?",
"Build on every marked tile, and nowhere else.":"תבנה על כל המשבצות המסומנות, ורק עליהן.",
"Build on the marked tiles only. There is no pattern in them, so I have to look before I build.":
  "תבנה רק על המשבצות המסומנות. אין בהן סדר קבוע, אז אני חייב לבדוק לפני שאני בונה.",
"Take me to the 🚩. Don't count my steps: the walls can tell me when to turn.":
  "תביא אותי אל ה-🚩. אל תספור לי צעדים: הקירות יכולים להגיד לי מתי לפנות.",
"Collect every 💎. Don't count my steps: the walls can tell me when to turn.":
  "תאסוף את כל ה-💎. אל תספור לי צעדים: הקירות יכולים להגיד לי מתי לפנות.",
"This program should take me to the 🚩, but one thing in it is wrong. Find it and fix it.":
  "התוכנית הזאת אמורה להביא אותי אל ה-🚩, אבל דבר אחד בה לא נכון. תמצא אותו ותתקן.",
"This program should collect every 💎, but one thing in it is wrong. Find it and fix it.":
  "התוכנית הזאת אמורה לאסוף את כל ה-💎, אבל דבר אחד בה לא נכון. תמצא אותו ותתקן.",
"This program should build on every marked tile, but one thing in it is wrong. Find it and fix it.":
  "התוכנית הזאת אמורה לבנות על כל המשבצות המסומנות, אבל דבר אחד בה לא נכון. תמצא אותו ותתקן.",
"Walk the same round for every side, and at every step ask: am I on a target? Build only when the answer is yes.":
  "כל צלע היא אותו מסלול. בכל צעד תשאל: אני על יעד? תבנה רק כשהתשובה היא כן.",
"At every step ask: is the way blocked? If it is, turn. If not, move.":
  "בכל צעד תשאל: הדרך חסומה? אם כן, תפנה. אם לא, תתקדם.",
"At every step ask: is the way blocked? If it is, turn. If not, move. Then collect, whatever is there.":
  "בכל צעד תשאל: הדרך חסומה? אם כן, תפנה. אם לא, תתקדם. ואז תאסוף את מה שיש שם.",
"Run it and watch for the first step that surprises you. The mistake is right before it.":
  "תריץ ותחפש את הצעד הראשון שמפתיע אותך. הטעות נמצאת ממש לפניו.",
"Your friend gets the same puzzle, not your answer.":"החבר מקבל את אותה חידה, בלי הפתרון שלך.",
"Only the date and your number of blocks go in the link.":"בקישור יש רק את התאריך ואת מספר הבלוקים שלך.",
"A code to scan for this puzzle":"קוד לסריקה של החידה הזאת",
"A puzzle from a friend":"חידה מחבר",
"A friend sent you this puzzle. Can you solve it?":"חבר שלח לך את החידה הזאת. תצליח לפתור אותה?",
"🧩 It's waiting on the Play tab.":"🧩 היא מחכה לך בלשונית „לשחק”.",
/* ---- ⛵ the harbour, the boat and the islands it finds (isles.js). One-word
   names — Harbour, Voyage, Windmill — are in SCOPED ---- */
"The Harbour":"הנמל",
"Your village is complete, and past the shore there is a whole sea. Build a harbour, fill the boat, and see which islands are out there.":
  "הכפר שלך גמור, ומעבר לחוף יש ים שלם. תבנה נמל, תמלא את הסירה, ותגלה אילו איים מחכים שם.",
"Build the Harbour":"לבנות את הנמל",
"It stands on the shore: 🚶 Walk To 🏗️ and ⤵️ Drop, like every building.":"הוא עומד על החוף: 🚶 לך אל 🏗️ ו-⤵️ הנח, כמו בכל מבנה.",
"The programs that built the village can build this too: 🏗️ is where the harbour goes now.":
  "התוכניות שבנו את הכפר יכולות לבנות גם אותו: 🏗️ הוא עכשיו המקום של הנמל.",
"Your robots have a boat now. Fill it, and it finds new islands!":"לרובוטים שלך יש עכשיו סירה. ממלאים אותה, והיא מוצאת איים חדשים!",
"The Boat":"הסירה","Load the boat":"להעמיס את הסירה","Show the boat":"להראות את הסירה","My islands":"האיים שלי",
"🚶 Walk To 🏗️ and ⤵️ Drop: the crane puts it on board.":"🚶 לך אל 🏗️ ו-⤵️ הנח: המנוף מעמיס את זה על הסירה.",
"After that ⤵️ Drop, add 🚶 Walk To 🏪 and one more ⤵️ Drop: what the boat doesn't need gets sold, and the robot never stops.":
  "אחרי ה-⤵️ הנח הזה, תוסיף 🚶 לך אל 🏪 ועוד ⤵️ הנח: מה שהסירה לא צריכה נמכר, והרובוט אף פעם לא עוצר.",
"Where to now?":"לאן עכשיו?","Where to first?":"לאן קודם?",
"⛵ The boat is full! It sails at 4 a.m. Come back in the morning to see which island it found.":
  "⛵ הסירה מלאה! היא מפליגה ב-4 לפנות בוקר. תחזור בבוקר לראות איזה אי היא מצאה.",
"⛵ The boat is full! It sails as soon as one of your islands is finished.":"⛵ הסירה מלאה! היא תפליג ברגע שתסיים אחד מהאיים שלך.",
"The boat is full":"הסירה מלאה","It sails as soon as one of your islands is finished.":"היא תפליג ברגע שתסיים אחד מהאיים שלך.",
"Sails at 4 a.m.":"מפליגה ב-4 לפנות בוקר","The boat sails at 4 a.m.":"הסירה מפליגה ב-4 לפנות בוקר",
"The boat is full. Come back in the morning to see which island it found.":"הסירה מלאה. תחזור בבוקר לראות איזה אי היא מצאה.",
"Come back in the morning to see which island it found.":"תחזור בבוקר לראות איזה אי היא מצאה.",
"The boat found:":"הסירה מצאה:","NEW ISLAND!":"אי חדש!","Take me there":"להפליג לשם",
"Six new stops, and a souvenir at the end of the road.":"שש תחנות חדשות, ומזכרת בסוף הדרך.",
"ISLAND COMPLETE!":"האי הושלם!","Your souvenir":"המזכרת שלך","Put it in my world":"לשים אותה בעולם שלי",
"🎁 It stands in your world now!":"🎁 עכשיו היא עומדת בעולם שלך!",
"🎁 Back on the shelf. Put it up again any time.":"🎁 היא חזרה למדף. אפשר לשים אותה שוב מתי שרוצים.",
"The next stop on the Island Path.":"התחנה הבאה בשביל האי.",
"Your islands":"האיים שלך","The Big Island":"האי הגדול",
"When your village is complete, the robots build a harbour. Then a boat finds new islands.":
  "כשהכפר שלך יהיה גמור, הרובוטים יבנו נמל. אחר כך סירה תמצא איים חדשים.",
"Your robots are building a harbour. Then a boat finds new islands.":"הרובוטים שלך בונים נמל. אחר כך סירה תמצא איים חדשים.",
"The boat in your harbour finds new islands.":"הסירה בנמל שלך מוצאת איים חדשים.",
"→ the boat":"→ הסירה",
"The boat already had all of what it brought, so its bag stayed full.":"בסירה כבר היה כל מה שהוא הביא, אז התיק שלו נשאר מלא.",
"The boat is full. Its job is done: give it a new one.":"הסירה מלאה. העבודה שלו נגמרה: תן לו עבודה חדשה.",
"Each new robot costs a bit more than the last one.":"כל רובוט חדש עולה קצת יותר מהקודם.",
/* the nine lands */
"Crystal Island":"אי הקריסטלים","Crystals to collect, one loop after another.":"קריסטלים לאסוף, לולאה אחרי לולאה.",
"Key Island":"אי המפתחות","Locked doors, and keys you have to go and find.":"דלתות נעולות, ומפתחות שצריך ללכת למצוא.",
"Windy Island":"אי הרוח","One-way tiles: here the wind decides.":"משבצות חד־כיווניות: כאן הרוח מחליטה.",
"Forest Island":"אי היער","Trees in rows, in stairs and in circles.":"עצים בשורות, במדרגות ובמעגלים.",
"Portal Island":"אי השערים","Walls with no way through, and portals that know one.":"קירות שאין בהם מעבר, ושערים שמכירים אחד.",
"Bridge Island":"אי הגשרים","Holes in the ground, and the blocks that fill them.":"בורות באדמה, והקוביות שממלאות אותם.",
"Foggy Island":"אי הערפל","You can't count your steps here. Ask, and then decide.":"כאן אי אפשר לספור צעדים. שואלים, ואז מחליטים.",
"Builders' Island":"אי הבנאים","Patterns to build, one tile after another.":"תבניות לבנות, משבצת אחרי משבצת.",
"Rocky Island":"אי הסלעים","Winding roads, and a loop hiding in every one.":"דרכים מתפתלות, ובכל אחת מסתתרת לולאה.",
/* what the robot says there, and the 💡 */
"The 🚪 is locked. Take me over the 🔑 first, and then to the 🚩.":"ה-🚪 נעולה. קודם תעביר אותי על ה-🔑, ואז אל ה-🚩.",
"Two locked doors! Each 🚪 opens with the 🔑 of its own colour. Take me to the 🚩.":
  "שתי דלתות נעולות! כל 🚪 נפתחת עם ה-🔑 בצבע שלה. תביא אותי אל ה-🚩.",
"There is no way through this wall. Lead me into the 🌀: I come out of the other one, still facing the same way.":
  "אין מעבר בקיר הזה. תוביל אותי לתוך ה-🌀: אני יוצא מהשני, ועדיין מסתכל לאותו כיוון.",
"Two pairs of 🌀! I go into one and come out of the other one of the same colour. Take me to the 🚩.":
  "שני זוגות של 🌀! אני נכנס לאחד ויוצא מהשני באותו צבע. תביא אותי אל ה-🚩.",
"It is windy here: I can leave an ➡️ arrow tile only the way it points. Take me to the 🚩.":
  "יש כאן רוח: ממשבצת של חץ ➡️ אני יכול לצאת רק לכיוון שהוא מראה. תביא אותי אל ה-🚩.",
"I can't walk over a 🕳️. But a block I carry there and drop in fills it. Take me to the 🚩.":
  "אני לא יכול ללכת על 🕳️. אבל קובייה שאני סוחב לשם ומניח בפנים ממלאת אותו. תביא אותי אל ה-🚩.",
"This program should chop every 🌳, but one thing in it is wrong. Find it and fix it.":
  "התוכנית הזאת אמורה לכרות את כל ה-🌳, אבל דבר אחד בה לא נכון. תמצא אותו ותתקן.",
"Go over the way with your finger: to the 🔑, then through the 🚪. Which steps come back again and again?":
  "תעבור על הדרך עם האצבע: אל ה-🔑, ואז דרך ה-🚪. אילו צעדים חוזרים שוב ושוב?",
"Read the steps before the 🌀 and the steps after it as one long row. Which of them come back again and again?":
  "תקרא את הצעדים שלפני ה-🌀 ואת הצעדים שאחריו כמו שורה אחת ארוכה. אילו מהם חוזרים שוב ושוב?",
"An arrow that points away from where you want to go is as good as a wall. Look for the way where every arrow agrees with you.":
  "חץ שמראה לכיוון אחר הוא בשבילך כמו קיר. תחפש את הדרך שבה כל החיצים מסכימים איתך.",
"Every hole is the same job: pick up, face the hole, drop, walk over. Write it for one hole, then repeat it.":
  "כל בור הוא אותה עבודה: להרים, לפנות אל הבור, להניח, לעבור מעליו. תכתוב את זה לבור אחד, ואז תחזור על זה.",
/* the names of their stops */
"The Glitter Trail":"שביל הנצנצים","Crystal Stairs":"מדרגות קריסטל","Pick and Go":"אוספים והולכים","The Treasure Walk":"מסלול האוצר",
"The Miner's Round":"הסיבוב של הכורה","Shiny Steps":"צעדים נוצצים","The Deep Cave":"המערה העמוקה","Sparkle by Sparkle":"נצנוץ אחרי נצנוץ",
"The Old Gate":"השער הישן","A Key in the Grass":"מפתח בדשא","The Locked Garden":"הגן הנעול","Who Locked This?":"מי נעל פה?",
"The Rusty Lock":"המנעול החלוד","The Quiet Room":"החדר השקט","The Long Way to the Key":"הדרך הארוכה למפתח","The Magic Word":"מילת הקסם",
"The North Wind":"רוח צפונית","A Strong Breeze":"משב חזק","The Windy Pass":"מעבר הרוח","Blown Off Course":"הרוח לקחה אותי",
"The Whirlwind":"מערבולת הרוח","Tailwind":"רוח גבית","Follow the Arrows":"לפי החיצים","The Weather Vane":"שבשבת הרוח",
"The Lumber Trail":"שביל החוטבים","Into the Woods":"אל תוך היער","Between the Pines":"בין האורנים","The Old Forest":"היער העתיק",
"The Woodcutter's Round":"הסיבוב של חוטב העצים","Look Out Below!":"זהירות למטה!","The Shady Path":"השביל המוצל","Tree by Tree":"עץ אחרי עץ",
"Through the Wall":"דרך הקיר","Here and There":"פה ושם","The Other Side":"הצד השני","One Step, Far Away":"צעד אחד, רחוק מאוד",
"In and Out":"נכנסים ויוצאים","The Swirl":"המערבולת","A Hole in the Air":"חור באוויר","The Shortcut":"קיצור הדרך",
"Stepping Stones":"אבני דריכה","Over the River":"מעל הנהר","The Broken Bridge":"הגשר השבור","Dry Feet":"רגליים יבשות",
"The Deep Ditch":"התעלה העמוקה","One Block at a Time":"קובייה אחרי קובייה","The Careful Crossing":"מעבר זהיר","The Bridge Builder":"בונה הגשרים",
"Brick by Brick":"לבנה אחרי לבנה","The Brick Stairs":"מדרגות הלבנים","The Mason's Round":"הסיבוב של הבנאי","A Pattern in the Grass":"תבנית בדשא",
"The Little Wall":"החומה הקטנה","The Endless Row":"השורה בלי סוף","Lay and Step":"מניחים וצועדים","The Brick Carpet":"שטיח הלבנים",
"The Stone Stairs":"מדרגות האבן","The Winding Road":"הדרך המתפתלת","Round the Rocks":"מסביב לסלעים","The Goat Path":"שביל העיזים",
"The Long Ridge":"הרכס הארוך","The Quarry Road":"הדרך למחצבה","The Lookout":"נקודת התצפית","Zig and Zag":"זיג וזג",
"Feel the Wall":"למשש את הקיר","The Misty Maze":"המבוך בערפל","Follow the Wall":"לאורך הקיר","The Hidden Way":"הדרך הנסתרת",
"Look Before You Build":"קודם בודקים, אחר כך בונים","A Question at Every Step":"שאלה בכל צעד","Here? Or Here?":"פה? או פה?","The Patchy Field":"השדה המנומר",
"Lights in the Fog":"אורות בערפל","What Glitters There?":"מה נוצץ שם?","The Foggy Round":"סיבוב בערפל","The Lost Crystals":"הקריסטלים האבודים",
"One Thing Wrong":"דבר אחד לא בסדר","The Sneaky Bug":"הבאג הערמומי","So Near!":"ממש קרוב!","So Close!":"כל כך קרוב!",
"Not Quite Right":"לא בדיוק","The Stubborn Bug":"הבאג העקשן","Something's Off":"משהו פה מוזר","A Tiny Mistake":"טעות קטנטנה",
/* ---- ⭐ three stars a level (stars.js); the ones with a number are in HE_T ---- */
"As short as it gets!":"הכי קצר שאפשר!",
"All 3 stars!":"כל 3 הכוכבים!",
"Solve it for all 3 stars":"תפתור ותקבל את כל 3 הכוכבים",
"Solve it without the answer hints for more stars.":"תפתור בלי שהרמזים יראו לך את התשובה, ותקבל עוד כוכבים.",
};

/* ui-icons.js also rewrites text nodes: it lifts each emoji into its own
   <span>, so by the time this observer sees "🧩 Code" the text node may
   already read " Code". Both observers watch the same tree and whichever
   registered first wins, which showed up exactly as you would expect from
   a race — Build translated and Code did not, because the dictionary
   happened to hold a bare "Build" and not a bare "Code".

   So matching ignores emoji entirely. The key is the wordy part; any
   leading or trailing emoji and spacing are kept from the node itself and
   put back around the Hebrew, whether ui-icons has run yet or not. */
const STRIP=/[\p{Extended_Pictographic}\uFE0F\u200D\u20E3]/gu;
/* The em-dash counts as decoration too. A lesson row is built as
   "<b>Move</b> — One step forward…", so the sentence reaches us as a text
   node that begins "— One step forward…" and missed a dictionary keyed on
   the sentence alone. Leading and trailing separators are stripped for the
   lookup and put back around the Hebrew, exactly like the emoji. */
const MARK="\\s\\u2013\\u2014\\u00b7:\\u2022\\u25cb\\u2713\\u2717";   // dashes, bullets, and the \u25CB \u2713 \u2717 a test row is prefixed with
const DEC="["+MARK+"\\p{Extended_Pictographic}\\uFE0F\\u200D\\u20E3]*";
const EDGE=new RegExp("^"+DEC+"|"+DEC+"$","gu");
/* Stripping both ends at once is what EDGE is for, and it does that job.
   Reading the two ends BACK off a string is a different job and EDGE is the
   wrong tool for it: with /g the alternation always ends on a zero-length
   match at the end of the string, so the last entry is "" and every
   trailing emoji was silently dropped from the Hebrew — "Let’s try it! 🚀"
   came out with no rocket, and a label followed by a <b> lost the space
   between the words and the number. One anchored match per end, no /g. */
const LEAD=new RegExp("^"+DEC,"u"), TAIL=new RegExp(DEC+"$","u");
const ends=s=>{const l=(s.match(LEAD)||[""])[0];
  /* a string that is nothing BUT decoration would otherwise be counted at
     both ends and come back doubled */
  return [l,(s.slice(l.length).match(TAIL)||[""])[0]];};
const norm=s=>s.replace(STRIP,"").replace(/\s+/g," ").replace(EDGE,"").trim();

/* Readouts carrying a live number cannot match as whole strings; their
   skeleton can. Digits become {n}, are looked up, and go back in order.
   Still whole-string, so a robot named "Level 3" is untouched — nothing
   in this table says that. */
const NUM=/\d+(?:[.,]\d+)?/g;
const HE_N={
  /* 🌙 the night shift (night.js, power.js) and today's stops (today.js) */
  "While you were away: {n} h {n} min":"בזמן שלא היית: {n} שעות ו-{n} דקות",
  "While you were away: {n} h":"בזמן שלא היית: {n} שעות",
  "While you were away: {n} min":"בזמן שלא היית: {n} דקות",
  "{n} h":"{n} שעות","{n} hours":"{n} שעות",
  "{n} robots will work tonight":"{n} רובוטים יעבדו הלילה",
  "{n} of {n}":"{n} מתוך {n}",
  "{n} of {n} days":"{n} מתוך {n} ימים",
  "{n} of {n} days. {n} days open the weekly chest. A missed day costs nothing.":
    "{n} מתוך {n} ימים. {n} ימים פותחים את התיבה השבועית. יום שמפספסים לא עולה כלום.",
  /* ⚡ energy (power.js): what a building does for it, and the meter's rate */
  "Holds {n}":"עד {n}",
  "One every {n} min":"אחת כל {n} דקות",
  "/min {n}":"{n} לדקה",
  "Free ×{n}":"חינם ×{n}",
  /* 🧩 a friend's Daily Puzzle (daily.js) */
  "A friend solved it in {n} blocks. Can you?":"חבר פתר אותה ב-{n} בלוקים. תצליח גם אתה?",
  /* a pack's size, on its row in My Challenges and on a friend's card */
  "{n} levels":"{n} שלבים","{n} level":"{n} שלב",
  "Lesson {n} of {n}":"שיעור {n} מתוך {n}",
  "Bonus lesson {n} of {n}":"שיעור בונוס {n} מתוך {n}",
  "Almost! {n} more steps to the 🚩.":"כמעט! עוד {n} צעדים עד ה-🚩.",
  "{n} more steps, then turn me to the 🚩.":"עוד {n} צעדים, ואז תסובב אותי אל ה-🚩.",
  "{n} 🌳 left!":"נשארו {n} 🌳!",
  "{n} still stands before {n}.":"{n} עדיין עומד לפני {n}.","{n} is not home yet.":"{n} עוד לא בבית.",
  "Walk me {n} more steps first.":"קודם תזיז אותי עוד {n} צעדים.",
  "That's {n} blocks. I can only take {n}!":"זה {n} בלוקים. אני יכול לקבל רק {n}!",
  "{n} blocks did the work of {n}!":"{n} בלוקים עשו עבודה של {n}!",
  "Lesson {n}":"שיעור {n}",
  "basics {n}/{n}":"יסודות {n}/{n}",
  "A ({n} blocks)":"A ({n} בלוקים)",
  "B ({n} blocks)":"B ({n} בלוקים)",
  "Level {n} of {n}":"שלב {n} מתוך {n}",
  "{n}/{n} done":"{n}/{n} הושלמו",
  "{n}/{n} open":"{n}/{n} פתוחים",
  "Bigger Bag +{n} — {n}":"תיק גדול יותר +{n} — {n}",
  "New Robot — {n}":"רובוט חדש — {n}",
  "Robo — {n}":"רובו — {n}","Timber — {n}":"טימבר — {n}","Rocky — {n}":"רוקי — {n}",
  "Tipi — {n}":"טיפי — {n}","Sabli — {n}":"סבלי — {n}","Zoom — {n}":"זום — {n}",
  "Speed Boost — {n}":"האצה — {n}",
  "Sell the Bank — +{n}":"למכור את הבנק — +{n}",
  /* 🏘️ the Robot Village */
  "Stage {n} of {n}":"שלב {n} מתוך {n}",
  "Everything is here — it just needs {n} robots.":"הכול כבר כאן — חסרים רק {n} רובוטים.",
  "{n} from the bank went to the build site.":"{n} מהבנק הלכו לאתר הבנייה.",
  "{n} bags stay full":"{n} תיקים נשארים מלאים",
  "{n} robots sell the rest from now on.":"{n} רובוטים מוכרים מעכשיו את השאר.",
  /* a row of what a building needs: still missing, and where more of it is */
  "{n} more":"עוד {n}","{n} in the bank":"{n} בבנק","{n} in bags":"{n} בתיקים",
  "Send {n} from the bank":"לשלוח {n} מהבנק",
  "Hats, outfits and shoes — {n} of {n} unlocked.":"כובעים, תלבושות ונעליים — {n} מתוך {n} נפתחו.",
  "Unlocks at level {n}":"נפתח ברמה {n}",
  "Colour {n}":"צבע {n}",
  "{n} <div>s wear this class — one rule paints them all.":
    "{n} <div> לובשים את ה-class הזה — כלל אחד צובע את כולם.",
  "It holds {n} boxes.":"היא מחזיקה {n} קופסאות.",
  /* an empty loop or If takes in the blocks next to it (world-editor.js) */
  "Put the {n} blocks above inside":"להכניס את {n} הבלוקים שמעל",
  "Put the {n} blocks below inside":"להכניס את {n} הבלוקים שמתחת",
  "{n} blocks is the whole budget — a 🔁 Repeat is how a short program does a long job.":
    "{n} בלוקים זה כל התקציב — 🔁 חזור זה איך שתוכנית קצרה עושה עבודה ארוכה.",
  "You already have {n} of these. Delete one to make another.":
    "כבר יש לך {n} כאלה. תמחק אחד כדי להכין עוד.",
  "Hint {n} of {n}":"רמז {n} מתוך {n}",
  /* a 🔁 Repeat section in the 📜 Rules tab */
  "{n} times":"{n} פעמים",
  "Too many blocks: {n} of {n}.":"יותר מדי בלוקים: {n} מתוך {n}.",
};

/* Ignoring emoji means two different English strings can normalise to the
   same key: the splash button "▶ Play" and the menu heading "Play" both
   became "Play", and the button ended up reading the heading's wording.
   A scoped entry wins over the global one for that element. */
const SCOPED=[
  /* design-audit stage 6: words that are whole text nodes only inside these —
     "one", "check" or "Building" elsewhere could be anyone's name */
  ["#guideBody",     {"one idea":"רעיון אחד","one thing":"דבר אחד","one program":"תוכנית אחת","every input":"כל קלט",
                      "check":"לבדוק","A path":"מסלול","An algorithm":"אלגוריתם","Write":"תכתוב","secret":"סודי"}],
  ["#orders",        {"pipeline":"פס ייצור","parallel":"במקביל"}],
  /* 🏷️ a function's inputs, in the row over the program */
  ["#routineTabs",   {"inputs":"קלטים"}],
  /* 🧰 ready-made functions, on their block, their tab and the time machine (gifts.js) */
  [".gf-n,#mgTime,#pySnips,#pySg",{"Hop Over":"דלג מעל","Tower":"בנה מגדל","Wall":"בנה קיר","Swap":"החלף","Back to Start":"חזור להתחלה",
                      "Biggest":"הגדול ביותר","Smallest":"הקטן ביותר","Deliver":"העבר","Flip":"הפוך","Find the Biggest":"מצא את הגדול"}],
  [".gf-note",       {"Ready-made":"מוכנה מראש"}],
  /* ➕ Change x by 3: "by" is also who made a thing, "מאת", in the table */
  ["#programEl,#rulesEl", {"by":"ב־"}],
  /* the head of a level's desk: "4 / 11 blocks", the number its own node */
  ["#lvCount",       {"blocks":"בלוקים"}],
  /* the way back to a level's blocks while its run is watched (academy.js) */
  ["#lvBlocks",      {"Add":"להוסיף","a block":"בלוק"}],
  /* 🌍 a kept world's row and card (worlds.js) */
  [".kw-row,.kw-card",{"robots":"רובוטים","robot":"רובוט","OK":"הבנתי"}],
  /* the row that says where the next block goes (editor.js edSlot) */
  [".slot",          {"Done":"סיימתי"}],
  /* 🚚 Move here relocates a piece; the global "Move" is the block, קדימה */
  ["#objMenu",       {"Move":"להזיז"}],
  [".sk-nm",         {"Woodcutting":"כריתת עצים","Mining":"כרייה","Agility":"זריזות","Building":"בנייה","Trading":"מסחר"}],
  ["#statsBox",      {"Collected":"נאספו","Earned":"הרווחת"}],
  ["#settingsList",  {"Change":"לשנות"}],
  ["#shareCard",     {"Play":"לשחק"}],
  ["#playBtn",       {"Play":"לשחק","Play offline":"לשחק במצב לא מקוון"}],
  /* the sign-in fields' names (placeholder and VoiceOver label) */
  ["#authBox",       {"Username":"שם משתמש","Password":"סיסמה"}],
  ["#actionBar",     {"Reset":"איפוס","Step":"צעד","All":"כולם","ALL":"כולם"}],
  /* the designer's Difficulty row: the word after its three bars */
  ["#mgDiff",        {"Easy":"קל","Medium":"בינוני","Hard":"קשה"}],
  /* what the time machine saw go wrong on a step: short enough to be a
     challenge's name anywhere else */
  ["#mgTime",        {"Blocked":"הדרך חסומה","Nothing happened":"לא קרה כלום","Off the plan":"מחוץ לתוכנית"}],
  [".hub-sec",       {"Play":"לשחק"}],
  /* the four tabs, and the Me page's header and card: one-word labels that
     anywhere else could be a robot's or a challenge's name */
  ["#tabbar",        {"World":"עולם","Play":"לשחק","Create":"ליצור","Me":"אני"}],
  ["#hub .m-head",   {"Me":"אני"}],
  [".me-card,.me-stats",{"Level":"רמה","Coins":"מטבעות","Robots":"רובוטים","Solved":"נפתרו"}],
  /* Scoped to a block on purpose: "is" is two letters and could be a word in
     anyone's challenge name or robot name. Inside a block it is the is/is-not
     switch and nothing else. */
  /* the row under an ❓ If where its "otherwise" blocks go. One word that
     anywhere else could be a name, and no screen a test opened had an If
     on it until the Bug Hunt handed one out */
  [".elserow",       {"Else":"אחרת"}],
  /* a saved level's ✏️ on its row: "Edit" could be anyone's level name */
  [".pcard .pside",  {"Edit":"עריכה"}],
  /* the world editor: the ＋ picker's places, a face's "running" (read
     aloud only) and the ＋ robot chip; ▶▶ ALL is with #actionBar above */
  ["#wedPick",       {"tree":"עץ","rock":"סלע","home":"בית","market":"שוק","chest":"תיבה","site":"אתר בנייה",
                      "next bed":"הערוגה הבאה","belt":"מסוע","mailbox":"תיבת דואר","gift":"אוצר",
                      "red crate":"ארגז אדום","blue crate":"ארגז כחול","yellow crate":"ארגז צהוב","green crate":"ארגז ירוק","purple crate":"ארגז סגול",
                      "From a variable":"לפי משתנה","When yes":"כשהתשובה כן","When no":"כשהתשובה לא",
                      /* a name, picked in the game (v275) */
                      "Which variable?":"איזה משתנה?","What should it say?":"מה הוא יגיד?",
                      "New name":"שם חדש","Words to say":"מילים להגיד","Use":"להשתמש",
                      "Name":"שם","Number":"מספר","add":"ועוד","times":"כפול"}],
  /* an If's empty Else in the world: the one word on its slim row */
  [".welse",         {"Else":"אחרת"}],
  ["#robotChips",    {"running":"רץ עכשיו","robot":"רובוט"}],
  ["#editor #tabs",  {"Rules":"חוקים"}],
  /* 📜 Rules: the words a rule is made of. Each is a whole text node there
     and, anywhere else, could be anyone's level or robot name */
  ["#rulesEl",       {"Always":"תמיד","When":"כאשר","Otherwise, when":"אחרת, כאשר","Otherwise":"אחרת","New rule":"חוק חדש",
                      "and":"וגם","or":"או","in":"בתוך","not":"לא","nothing":"כלום","First":"בהתחלה","Then":"ואז",
                      "tree":"עץ","rock":"סלע","home":"בית","market":"שוק","chest":"תיבה","site":"אתר בנייה",
                      "next bed":"הערוגה הבאה","belt":"מסוע","mailbox":"תיבת דואר","gift":"אוצר",
                      "red crate":"ארגז אדום","blue crate":"ארגז כחול","yellow crate":"ארגז צהוב","green crate":"ארגז ירוק","purple crate":"ארגז סגול"}],
  [".blk",           {"is":"כן","is not":"לא",
                      /* Walk To / Face Nearest targets the global table lacked */
                      "tree":"עץ","rock":"סלע","home":"בית","market":"שוק","chest":"תיבה",
                      "site":"אתר בנייה","next bed":"הערוגה הבאה","belt":"מסוע","mailbox":"תיבת דואר","gift":"אוצר",
                      "red crate":"ארגז אדום","blue crate":"ארגז כחול","yellow crate":"ארגז צהוב","green crate":"ארגז ירוק","purple crate":"ארגז סגול",
                      /* a list block's row, and what joins two questions (values.js) */
                      "Add":"הוסף","Look":"הצץ","Put":"כתוב","Take":"הוצא",
                      "to":"אל","in":"בתוך","at":"במקום","of":"מתוך","and":"וגם","or":"או",
                      "the first":"הראשון","the last":"האחרון"}],
  /* 🏘️ the Robot Village's page and its celebration card: the buildings'
     names and three one-word labels, which anywhere else could be a
     challenge's or a robot's name */
  /* ⚡ energy (power.js, today.js): the button, the sheet's meter and
     today's section, a building's lines, a shut tile on the menu and the
     two cards. One-word labels and the buildings' names, which anywhere
     else could be someone's level or robot. */
  [".pw-gift,#questList .pw-meter,#pwBtn,#questList .td-sec,.hub-tile,#hubBody .pw-gate,#pwDlg",
                     {"Opens":"פותח","Energy":"אנרגיה","Full":"מלאה","Today":"היום","opens with":"נפתח עם",
                      "Builders' Camp":"מחנה הבונים","Sawmill":"מנסרה","Charging Station":"תחנת טעינה",
                      "Forge":"נפחייה","Robot Factory":"מפעל רובוטים","Town Hall":"בניין העירייה"}],
  /* 🏝️ the Island Path's region pill and today's boxes: one-word labels */
  [".isl-sec,#questList .td-sec",{"Region":"אזור","Island":"אי","stops":"תחנות"}],
  /* ⛵ the boat (isles.js) */
  [".isle-strip",   {"Full":"מלאה"}],
  [".isle-voy",     {"Voyage":"הפלגה"}],
  [".isle-won,#buildBar,#room .rm-pill",
                     {"Crystal Tree":"עץ הקריסטלים","Treasure Chest":"תיבת אוצר","Windmill":"טחנת רוח","Treehouse":"בית עץ",
                      "Portal Ring":"טבעת השער","Stone Arch":"קשת אבן","Lighthouse":"מגדלור","Little Castle":"טירה קטנה",
                      "Stone Robot":"רובוט אבן","Souvenirs":"מזכרות","Free":"חינם"}],
  [".vil-sec,.isl-from,#vilCard,#ccCele .cc-title,#questList .nt-rep,.isl-sec",
                     {"Builders' Camp":"מחנה הבונים","Sawmill":"מנסרה","Charging Station":"תחנת טעינה",
                      "Forge":"נפחייה","Robot Factory":"מפעל רובוטים","Town Hall":"בניין העירייה",
                      "Harbour":"הנמל",
                      /* what the town makes: on the boat's list, and in a night's report (jobs.js) */
                      "Vegetables":"ירקות","Planks":"קרשים","Letters":"מכתבים",
                      "Journey":"המסע","robots":"רובוטים","Robots":"רובוטים","Built":"נבנו"}],
  /* The three preview poses. "Chop" is already a block label — the
     imperative "כרות" a child taps to make the robot swing — and a row of
     poses wants a noun beside standing and walking, so these three are read
     inside their own row and nowhere else. */
  [".mk-poses,#styleBody .st-modes",
                     {"Idle":"עמידה","Walk":"הליכה","Chop":"חציבה"}],
  /* The age gate's months. A closed <select> shows only its first option, so
     no screen test ever saw these — but the picker wheel a phone opens shows
     all twelve. Scoped because "May" is a name too. */
  ["#ageMonth",      {"January":"ינואר","February":"פברואר","March":"מרץ","April":"אפריל",
                      "May":"מאי","June":"יוני","July":"יולי","August":"אוגוסט",
                      "September":"ספטמבר","October":"אוקטובר","November":"נובמבר","December":"דצמבר",
                      "Month":"חודש"}],
  ["#ageYear",       {"Year":"שנה"}],
  /* Build mode's pieces and shelves. None was on any screen a test opened,
     and "Tree", "Sign" or "Well" outside this bar could be anything. */
  /* the names of the keys over the keyboard in the Python tab, for a
     screen reader. "Dot" is a shape in the wear maker and "Note" could be
     anyone's challenge. */
  ["#pyKeys",        {"Dot":"נקודה","Brackets":"סוגריים","Colon":"נקודתיים","Quotes":"מירכאות",
                      "Equals":"שווה","Underscore":"קו תחתון","Note":"הערה"}],
  /* the code keyboard's keys (pyedit.js, v268): a letter or a digit says
     itself; these are the ones that show a symbol */
  ["#pyKb",          {"Code keyboard":"מקלדת קוד","Open bracket":"פתיחת סוגריים","Close bracket":"סגירת סוגריים",
                      "Colon":"נקודתיים","Equals":"שווה","Quote":"מירכאות","Dot":"נקודה","Underscore":"קו תחתון",
                      "Note":"הערה","Plus":"פלוס","Minus":"מינוס","Times":"כפול","Divided by":"חלקי",
                      "Less than":"קטן מ","More than":"גדול מ","Comma":"פסיק","Not":"לא","Brackets":"סוגריים",
                      "Capital letter":"אות גדולה","Delete":"למחוק","Hide the keyboard":"להסתיר את המקלדת",
                      "More symbols":"עוד סימנים","Phone keyboard":"המקלדת של הטלפון","Move left":"להזיז שמאלה",
                      "Move right":"להזיז ימינה","Space":"רווח","New line":"שורה חדשה",
                      /* the suggestions over the keys (v274): a line's own block names it;
                         these are the ones that are a word, not a block */
                      "Suggestions":"הצעות","Robot":"רובוט","Team":"צוות","Market":"שוק","Else":"אחרת"}],
  ["#buildBar,.pl-nm",{"Build":"בנייה","Nature":"טבע","Decor":"קישוט",
                      "Wall":"קיר","Roof":"גג","Blue Roof":"גג כחול","Green Roof":"גג ירוק","Purple Roof":"גג סגול",
                      "Door":"דלת","Window":"חלון","Storefront":"חזית חנות","Awning":"סוכך","Sign":"שלט",
                      "Well":"באר","Market Stall":"דוכן שוק","Floor":"רצפה","Path":"שביל","Rug":"שטיח",
                      "Tree":"עץ","Flower":"פרח","Hedge":"גדר חיה","Planter":"עציץ","Fountain":"מזרקה",
                      "Fence":"גדר","Lamp":"פנס","Bench":"ספסל","Table":"שולחן","Crate":"ארגז",
                      "Barrel":"חבית","Gem":"אבן חן","Mailbox":"תיבת דואר","Statue":"פסל","Campfire":"מדורה"}],
  /* the hint card's name for VoiceOver; a bare "Hint" elsewhere could be anything */
  ["#mgHint",       {"Hint":"רמז"}]
];

/* Entries whose emoji sit INSIDE the sentence, not at its edges. The
   reconstruction below puts the node's leading and trailing emoji back
   around the Hebrew, which is right for "🧩 Code" and would silently drop
   the ⛓️ from "Collect 5 ⛓️ iron". These are used verbatim instead, and
   ui-icons.js turns whatever emoji they carry into icons either way. */
const HE_RAW={
  "🐍 You typed it — and its block is in 🧩 Blocks now. They are one program.":
    "🐍 הקלדת את זה — והבלוק שלו כבר נמצא ב-🧩 בלוקים. זו אותה תוכנית.",
  /* design-audit stage 6 */
  "Try: 🚶 Walk To 🌳 → 🪓 Chop → 🚶 Walk To 🏪 → ⤵️ Drop.":
    "נסה: 🚶 לך אל 🌳 ← 🪓 כרות ← 🚶 לך אל 🏪 ← ⤵️ הנח.",
  "and press ▶. It runs against":"ותלחץ ▶. היא רצה מול",
  ", and you only prove the level — and only unlock 💾 Save — if all of them pass.":
    ", ואתה מוכיח את השלב — ופותח 💾 שמור — רק אם כולם עוברים.",
  "teaches turning":"מלמד לפנות",
  "teaches 🔁 Repeat":"מלמד 🔁 חזור",
  "teaches ❓ If":"מלמד ❓ אם",
  "teaches ✊ Lift & ⤵️ Drop":"מלמד ✊ הרם ו-⤵️ הנח",
  "teaches 📖 Read & comparing":"מלמד 📖 קרא והשוואה",
  /* the Errands chapter: flags, keys and blocks named mid-sentence */
  "🚶 Walk To takes a place, not a number of steps — the robot finds its own way round the walls. The 🚩 is locked away: walk to the 🔑 first, then to the flag.":
  "🚶 לך אל מקבל מקום, לא מספר צעדים — הרובוט מוצא לבד את הדרך מסביב לקירות. ה-🚩 נעול: תלך קודם אל ה-🔑, ורק אז אל הדגל.",
  "Walk To always goes to the NEAREST one it can reach. The second 🔑 is behind the first door — so one block, used twice, fetches them in the right order.":
  "לך אל תמיד הולך אל הקרוב ביותר שאפשר להגיע אליו. ה-🔑 השני נמצא מאחורי הדלת הראשונה — אז בלוק אחד, פעמיים, מביא אותם בסדר הנכון.",
  "Three 🟧 blocks on one side, three 🎯 targets on the other. Walk to a block, ✊ Lift it, walk to a target, ⤵️ Drop it — and let a 🔁 loop do it three times.":
  "שלושה 🟧 בלוקים בצד אחד, שלושה 🎯 יעדים בצד השני. תלך אל בלוק, ✊ תרים אותו, תלך אל יעד, ⤵️ תניח אותו — ותן ל-🔁 לולאה לעשות את זה שלוש פעמים.",
  "The 🚧 gate is open only while its 🔘 plate is pressed. Stand on it and it opens — until you walk away. Fetch the 🟧 block and leave IT on the plate.":
  "ה-🚧 שער פתוח רק כל עוד ה-🔘 לחצן שלו לחוץ. תעמוד עליו והוא נפתח — עד שתלך משם. תביא את ה-🟧 בלוק ותשאיר אותו על הלחצן.",
  /* the emoji sit inside these sentences, so they are used as written */
  "Puts the carried brick down. Into a 🕳️ pit straight ahead if there is one — that is the only way to bridge a gap — otherwise on the tile underneath.":
    "מניח את הלבנה שהוא נושא. לתוך 🕳️ בור שנמצא ישר לפניו אם יש אחד — זו הדרך היחידה לגשר על פער — אחרת על המשבצת שמתחתיו.",
  "Drops a brick on the tile IN FRONT — never higher than the robot's own shoulder, which is what makes a tall tower a staircase problem rather than a wall.":
    "מניח לבנה על המשבצת שלפניו — אף פעם לא גבוה מהכתף של הרובוט עצמו, וזה מה שהופך מגדל גבוה לבעיה של מדרגות ולא של קיר.",
  "Punches a number into the 🔢 keypad in front. Right number and it opens for good; wrong one and it counts against the player.":
    "מקיש מספר במקלדת 🔢 שלפניו. מספר נכון והיא נפתחת לתמיד; מספר שגוי ונרשם לשחקן ניסיון כושל.",
  "Never stops. The level ends when the goal is met, so this is for “keep doing it until it is done” — pair it with ❓ If.":
    "אף פעם לא נעצר. השלב נגמר כשהמטרה מושגת, אז זה בשביל “תמשיך עד שזה נגמר” — תשלב אותו עם ❓ אם.",
  "Copies a number OFF the board into a box — the number on a brick, or the one written on a 📝 note. Without it the player has to already know the answer.":
    "מעתיק מספר מהלוח אל קופסה — המספר שעל לבנה, או זה שכתוב על 📝 פתק. בלעדיו השחקן חייב כבר לדעת את התשובה.",
  "Clears one low tile and lands level on the far side. This is the only way across a 🕳️ pit the robot cannot fill.":
    "מדלג מעל משבצת נמוכה אחת ונוחת באותו גובה בצד השני. זו הדרך היחידה לחצות 🕳️ בור שהרובוט לא יכול למלא.",
  "Hats, outfits and shoes unlock as you level up ⭐ (first at level 2).":
    "כובעים, תלבושות ונעליים נפתחים כשאתה עולה רמה ⭐ (הראשון ברמה 2).",
  "Collect 10 🪵 wood":"לאסוף 10 🪵 עץ",
  "Collect 8 🪨 stone":"לאסוף 8 🪨 אבן",
  "Collect 5 ⛓️ iron":"לאסוף 5 ⛓️ ברזל",
  "Collect 2 💎 crystals":"לאסוף 2 💎 גבישים",
  "Build 2 🌉 bridges":"לבנות 2 🌉 גשרים",
  "Plant 3 🌱 saplings":"לשתול 3 🌱 שתילים",
  "Earn 80 🪙 at the market":"להרוויח 80 🪙 בשוק",
  "Complete a 🏗️ Build Project":"לסיים 🏗️ פרויקט בנייה",
  "Find a 🎁 treasure chest":"למצוא 🎁 תיבת אוצר",
  "Make a robot 💬 say something":"לגרום לרובוט 💬 להגיד משהו",
  "Run a program with a 🔁 loop":"להריץ תוכנית עם 🔁 לולאה",
  "🌉 bridge (2🪨)":"🌉 גשר (2🪨)",
  "🌱 sapling (1🪵)":"🌱 שתיל (1🪵)",
  "📦 chest (5🪵)":"📦 תיבה (5🪵)",
  "💰 market price of":"💰 מחיר השוק של",
  "📋 what the order wants":"📋 מה ההזמנה רוצה",
  "📋 how many it still needs":"📋 כמה עוד חסר לה",
  "Run your program in a 🔁 loop to unlock ❓ If!":
    "תריץ את התוכנית בתוך 🔁 לולאה כדי לפתוח את ❓ אם!",
  "Sell something at the market 🏪 to unlock 🔁 loops!":
    "תמכור משהו בשוק 🏪 כדי לפתוח 🔁 לולאות!",
  "Buy a 2nd robot 🤖 to unlock 🤝 teamwork blocks!":
    "קנה רובוט שני 🤖 כדי לפתוח 🤝 בלוקים של עבודת צוות!",
  "🔁 LOOPS UNLOCKED! Repeat & Forever blocks are yours!":
    "🔁 לולאות נפתחו! הבלוקים חזור ולתמיד שלך!",
  "❓ LOGIC UNLOCKED! Your robots can now make decisions with If!":
    "❓ לוגיקה נפתחה! הרובוטים שלך יכולים עכשיו להחליט עם אם!",
  "🧭 SMART BLOCKS UNLOCKED! Face Nearest, Go Home & Sell All!":
    "🧭 בלוקים חכמים נפתחו! פנה לקרוב, חזור הביתה ומכור הכול!",
  "🧠 MEMORY UNLOCKED! Variables, counting loops & Say!":
    "🧠 זיכרון נפתח! משתנים, לולאות ספירה ואמור!",
  "💡 Tip: in full-screen mode, double-tap a block to delete it!":
    "💡 טיפ: במסך מלא, לחיצה כפולה על בלוק מוחקת אותו!",
  "🖌️ Paint the target tiles first (where blocks must end up)!":
    "🖌️ קודם צבע את משבצות היעד (איפה שהבלוקים צריכים לסיים)!",
  "🔐 Log in first: Me ▸ Account & save.":
    "🔐 קודם התחבר: אני ▸ חשבון ושמירה.",
  "👋 Hi! I'm Byte, your coding mentor. Let's run through a few quick lessons at the Academy — then the whole open world is yours! 🦉":
    "👋 היי! אני Byte, המנטור שלך לתכנות. בוא נעבור כמה שיעורים קצרים באקדמיה — ואז כל העולם הפתוח שלך! 🦉",

/* ---- academy ---- */
"A job you write once and give a name. Tap the 🔧 A tab to write inside it.":
  "עבודה שכותבים פעם אחת ונותנים לה שם. לחץ על הלשונית 🔧 A כדי לכתוב בתוכה.",
"A whole forest — and you get 4 blocks. 🔄 While 🌳 tree ahead → 🪓 Chop, ⬆️ Move. It keeps going until the trees run out, so you never have to count them.":
  "יער שלם — ויש לך 4 בלוקים. 🔄 כל עוד 🌳 עץ לפנים ← 🪓 כרות, ⬆️ קדימה. זה ממשיך עד שהעצים נגמרים, אז אף פעם לא צריך לספור אותם.",
"Add a 🔁 Repeat block and set its number to 5.":"תוסיף בלוק 🔁 חזור ותקבע את המספר שלו ל-5.",
"Add a 🔄 While block and set its question to “🌳 tree ahead”.":
  "תוסיף בלוק 🔄 כל עוד ותקבע את השאלה שלו ל„🌳 עץ לפנים”.",
"Add ↪️ Turn Right so it faces the flag.":"תוסיף ↪️ פנה ימינה כדי שיפנה אל הדגל.",
"Add ⬆️ Move blocks to walk to the next pair, then 🔧 Call A again — three times in all.":
  "תוסיף בלוקים של ⬆️ קדימה כדי ללכת לזוג הבא, ואז 🔧 קרא ל-A שוב — שלוש פעמים בסך הכול.",
"After the loop, 💬 Say count.":"אחרי הלולאה, 💬 אמור את count.",
"Cuts down the 🌳 tree the robot is facing. If there is no tree there it just does nothing.":
  "כורת את 🌳 העץ שהרובוט פונה אליו. אם אין שם עץ, פשוט לא קורה כלום.",
"Drag ⬆️ Move and 🪓 Chop INSIDE the loop — blocks inside are indented.":
  "תגרור את ⬆️ קדימה ואת 🪓 כרות לתוך הלולאה — הבלוקים שבפנים מוזחים פנימה.",
"Five trees, but only 4 blocks! Put ⬆️ Move and 🪓 Chop INSIDE a 🔁 Repeat so one small loop does the work of many.":
  "חמישה עצים, אבל רק 4 בלוקים! שים את ⬆️ קדימה ואת 🪓 כרות בתוך 🔁 חזור, כך שלולאה קטנה אחת עושה את העבודה של הרבה.",
"Go back to 🧩 Main and add 🔧 Call, set to A.":"תחזור אל 🧩 ראשי ותוסיף 🔧 קרא, מכוון ל-A.",
"How many 🧱 blocks are in the row?":"כמה 🧱 בלוקים יש בשורה?",
"Inside A, write the little job: 🧱 Build, ⬆️ Move, ⬆️ Move, 🧱 Build.":
  "בתוך A, תכתוב את העבודה הקטנה: 🧱 בנה, ⬆️ קדימה, ⬆️ קדימה, 🧱 בנה.",
"Inside it put 🪓 Chop then ⬆️ Move.":"בתוכו שים 🪓 כרות ואז ⬆️ קדימה.",
"Inside it, add ❓ If and set the question to “🌳 tree ahead”.":
  "בתוכו, תוסיף ❓ אם ותקבע את השאלה ל„🌳 עץ לפנים”.",
"Picks up the 💎 gem the robot is on, or the one right in front of it.":
  "מרים את 💎 האבן שהרובוט עומד עליה, או את זו שממש לפניו.",
"Put a 🔁 Repeat around everything and set its number to 6, so the robot walks the whole row.":
  "שים 🔁 חזור סביב הכול ותקבע את המספר שלו ל-6, כדי שהרובוט יעבור את כל השורה.",
"Put 🪓 Chop INSIDE the If, and ⬆️ Move after it — so it only chops when there is something to chop.":
  "שים 🪓 כרות בתוך ❓ אם, ואת ⬆️ קדימה אחריו — כך שהוא כורת רק כשיש מה לכרות.",
"Reach the 💎 gem and use ✋ Collect to pick it up — the same way you gather crystals and resources.":
  "תגיע אל 💎 האבן ותשתמש ב-✋ אסוף כדי להרים אותה — בדיוק כמו שאוספים גבישים וחומרים.",
"Robots do exactly what your code says. Add ⬆️ Move blocks until the robot reaches the 🚩 flag, then press ▶ to run.":
  "רובוטים עושים בדיוק מה שהקוד שלך אומר. תוסיף בלוקים של ⬆️ קדימה עד שהרובוט מגיע אל 🚩 הדגל, ואז תלחץ ▶ להרצה.",
"Six quick lessons take you from your first Move to loops &amp; conditions — then four more teach variables, functions and algorithms.":
  "שישה שיעורים קצרים לוקחים אותך מהצעד הראשון ללולאות ותנאים — ואז עוד ארבעה מלמדים משתנים, פונקציות ואלגוריתמים.",
"Tap the 🔧 A tab at the top of the Blocks screen.":"לחץ על הלשונית 🔧 A בראש מסך הבלוקים.",
"Tap ⬆️ Move at the bottom to add it to your program.":
  "לחץ על ⬆️ קדימה למטה כדי להוסיף אותו לתוכנית שלך.",
"The flag is around a corner! Use ↪️ Turn Right to change the way the robot faces, then ⬆️ Move toward the 🚩.":
  "הדגל מעבר לפינה! תשתמש ב-↪️ פנה ימינה כדי לשנות את הכיוון שאליו הרובוט פונה, ואז ⬆️ קדימה אל 🚩.",
"The 🧩 counter shows blocks used / allowed. A loop is how you do a lot of work with few blocks.":
  "המונה 🧩 מראה בלוקים בשימוש / מותרים. לולאה היא איך שעושים הרבה עבודה עם מעט בלוקים.",
"Three pairs of 🧱 blocks, spaced unevenly — so one 🔁 Repeat can't do it. Teach the robot the little job ONCE inside 🔧 A, then call it three times.":
  "שלושה זוגות של 🧱 בלוקים, במרווחים לא שווים — אז 🔁 חזור אחד לא יספיק. תלמד את הרובוט את העבודה הקטנה פעם אחת בתוך 🔧 A, ואז תקרא לה שלוש פעמים.",
"Trees and flowers in one row, and 🪓 Chop cuts both! 🔁 Repeat: ❓ If 🌳 tree ahead → 🪓 Chop, then ⬆️ Move. The robot looks before it chops.":
  "עצים ופרחים באותה שורה, ו-🪓 כרות חותך את שניהם! 🔁 חזור: ❓ אם 🌳 עץ לפנים ← 🪓 כרות, ואז ⬆️ קדימה. הרובוט מסתכל לפני שהוא כורת.",
"Walk the row and count the 🧱 blocks, then 💬 Say the answer. The robot has to work it out — you can't just look and type the number.":
  "תעבור את השורה ותספור את 🧱 הבלוקים, ואז 💬 אמור את התשובה. הרובוט צריך להבין את זה — אי אפשר פשוט להסתכל ולהקליד את המספר.",
"Walk up to the 🌳 tree and use 🪓 Chop to clear it — exactly how your robots gather wood out in the world.":
  "תגיע עד 🌳 העץ ותשתמש ב-🪓 כרות כדי לפנות אותו — בדיוק איך שהרובוטים שלך אוספים עץ בעולם.",
"Write the counting program from the last lesson: count = 0, walk the row, add 1 for each 🧱, then 💬 Say count.":
  "תכתוב את תוכנית הספירה מהשיעור הקודם: count = 0, תעבור את השורה, תוסיף 1 לכל 🧱, ואז 💬 אמור את count.",
"You've graduated. The last four lessons are the ones that turn moving a robot into programming: 🔄 While, 🔢 Variables, 🔧 Functions and 🧠 Algorithms.":
  "סיימת. ארבעת השיעורים האחרונים הם אלה שהופכים הזזת רובוט לתכנות: 🔄 כל עוד, 🔢 משתנים, 🔧 פונקציות ו-🧠 אלגוריתמים.",
"You've learned moving, turning, chopping, collecting, loops and conditions. Four harder lessons are waiting whenever you want them — 🔄 While, 🔢 Variables, 🔧 Functions and 🧠 Algorithms are how you build things that think.":
  "למדת לזוז, לפנות, לכרות, לאסוף, לולאות ותנאים. ארבעה שיעורים קשים יותר מחכים מתי שתרצה — 🔄 כל עוד, 🔢 משתנים, 🔧 פונקציות ו-🧠 אלגוריתמים הם איך שבונים דברים שחושבים.",
"❓ How do I do this?":"❓ איך עושים את זה?",
"How do I do this?":"איך עושים את זה?",
"⬆️ Move toward the 💎 gem.":"⬆️ קדימה לכיוון 💎 האבן.",
"⬆️ Move until the robot is standing right next to the 🌳 tree.":
  "⬆️ קדימה עד שהרובוט עומד ממש ליד 🌳 העץ.",
"🎓 Academy complete — the world is yours! Four advanced lessons are waiting.":
  "🎓 האקדמיה הושלמה — העולם שלך! ארבעה שיעורים מתקדמים מחכים.",
"🎓 Academy — learn the basics":"🎓 אקדמיה — ללמוד את היסודות",
"👣 What to do":"👣 מה לעשות",
"💬 Say 4 passes the first row and fails the other three. That failure IS the lesson.":
  "💬 אמור 4 עובר בשורה הראשונה ונכשל בשלוש האחרות. הכישלון הזה הוא השיעור.",
"🔁 Repeat 8 times: ❓ If 🧱 block here → ➕ Change count by 1, then ⬆️ Move.":
  "🔁 חזור 8 פעמים: ❓ אם 🧱 בלוק כאן ← ➕ שנה את count ב-1, ואז ⬆️ קדימה.",
"🔁 Repeat needs a number: “do this 5 times”. 🔄 While needs a question: “keep going until there are none left”.":
  "🔁 חזור צריך מספר: „תעשה את זה 5 פעמים”. 🔄 כל עוד צריך שאלה: „תמשיך עד שלא נשאר אף אחד”.",
"🔢 Set a variable — call it count — to 0.":"🔢 קבע משתנה — תקרא לו count — ל-0.",
"🧠 Every lesson done — you can write real programs now!":
  "🧠 כל השיעורים הושלמו — אתה יכול לכתוב תוכניות אמיתיות עכשיו!",
"🧩 What these blocks do":"🧩 מה הבלוקים האלה עושים",
/* ---- challenges ---- */
"The numbered blocks are jumbled! The top row is free space. Use ✊ Lift and ⤵️ Drop to arrange them 1·2·3 across the bottom row — your very first sorting algorithm!":
  "הבלוקים הממוספרים מבולגנים! השורה העליונה היא מקום פנוי. השתמש ב-✊ הרם וב-⤵️ הנח כדי לסדר אותם 1·2·3 לאורך השורה התחתונה — אלגוריתם המיון הראשון שלך!",
"No challenges yet — be the first to publish one! ✏️":"עוד אין אתגרים — תהיה הראשון לפרסם! ✏️",
"or ➕ Add level":"או ➕ הוסף שלב",
"or ➕ Update level":"או ➕ עדכן שלב",
"— ➕ updates it":"— ➕ מעדכן אותו",
"⏱ How much work each row took:":"⏱ כמה עבודה לקחה כל שורה:",
"⏳ Loading challenges…":"⏳ טוען אתגרים…",
"One moment…":"רגע…",
"▶ First prove it's solvable — write a program and run it, then 💾 Save opens up!":
  "▶ קודם תוכיח שאפשר לפתור — תכתוב תוכנית ותריץ אותה, ואז 💾 שמור ייפתח!",
"▶ First prove this level is solvable — write a program and run it, then it can be added!":
  "▶ קודם תוכיח שאפשר לפתור את השלב — תכתוב תוכנית ותריץ אותה, ואז אפשר יהיה להוסיף אותו!",
"♾️ Your program ran too long — something is looping forever!":
  "♾️ התוכנית שלך רצה יותר מדי זמן — משהו רץ בלולאה אינסופית!",
"⚠️ This level is missing its expected answer.":"⚠️ לשלב הזה חסרה התשובה הצפויה.",
"✏️ Editing level":"✏️ עריכת שלב",
"✏️ Editing your published challenge — your saved solution is loaded. Add ➕ levels or tweak it, prove ▶, then 🌍 Publish to update.":
  "✏️ אתה עורך את האתגר שפרסמת — הפתרון השמור שלך נטען. הוסף ➕ שלבים או שנה אותו, תוכיח ▶, ואז 🌍 פרסם כדי לעדכן.",
"✏️ Pick a name to publish under first.":"✏️ קודם בחר שם לפרסם תחתיו.",
"🌳 Trees still standing — make sure the robot chops every one!":
  "🌳 עדיין נשארו עצים — תוודא שהרובוט כורת את כולם!",
"🎁 Starter routines off — players begin from a blank program.":
  "🎁 שגרות פתיחה כבויות — שחקנים מתחילים מתוכנית ריקה.",
"🎈 Publishing opens up when you're older.":"🎈 פרסום נפתח כשתהיה מבוגר יותר.",
"🌙 Your robots worked while you were away!":"🌙 הרובוטים שלך עבדו בזמן שלא היית כאן!",
"🎈 Community opens up when you're older.":"🎈 הקהילה נפתחת כשתהיה מבוגר יותר.",
"🎬 Add at least one level first!":"🎬 קודם תוסיף לפחות שלב אחד!",
"💎 Gems left behind — collect them all!":"💎 נשארו אבנים — תאסוף את כולן!",
"💬 Say your answer at the end — the robot has to tell us!":
  "💬 אמור את התשובה שלך בסוף — הרובוט צריך להגיד לנו אותה!",
"💾 Saved to “My Challenges”!":"💾 נשמר ל„האתגרים שלי”!",
"🔌 Not connected yet.":"🔌 עוד לא מחובר.",
"🔌 Online accounts & shared challenges are coming online soon — everything else works offline!":
  "🔌 חשבונות מקוונים ואתגרים משותפים יעלו לאוויר בקרוב — כל השאר עובד גם בלי חיבור!",
"🔢 Eight inputs is the maximum.":"🔢 שמונה קלטים זה המקסימום.",
"🔢 Match every \"→n\" target — each numbered tile needs that exact block!":
  "🔢 התאם כל יעד „→n” — כל משבצת ממוספרת צריכה בדיוק את הבלוק הזה!",
"🔢 Block number":"🔢 מספר הבלוק","🧭 Direction":"🧭 כיוון",
"🔢 Not sorted yet — get every numbered block onto its target cell in order!":
  "🔢 עוד לא ממוין — תביא כל בלוק ממוספר למשבצת היעד שלו לפי הסדר!",
"🔧 Write a function first — that is what players will be given.":
  "🔧 קודם תכתוב פונקציה — זה מה שהשחקנים יקבלו.",
"🖌️ Design a level and solve it first, then Save it!":
  "🖌️ קודם תעצב שלב ותפתור אותו, ואז תשמור!",
"🖌️ Design this level first — paint tiles or 🔢 place blocks.":
  "🖌️ קודם תעצב את השלב — צבע משבצות או 🔢 הנח בלוקים.",
"🖌️ Draw a board first — the first ➕ turns it into input 1 and hands you a blank one for input 2.":
  "🖌️ קודם צייר לוח — ה-➕ הראשון הופך אותו לקלט 1 ונותן לך לוח ריק לקלט 2.",
"🖌️ Nothing to build yet — paint some target tiles first!":
  "🖌️ אין עדיין מה לבנות — קודם צבע כמה משבצות יעד!",
"🖌️ Paint target tiles or 🔢 place some blocks first!":
  "🖌️ קודם צבע משבצות יעד או 🔢 הנח כמה בלוקים!",
"🚧 A brick landed outside the plan — check your path!":
  "🚧 לבנה נחתה מחוץ לתוכנית — תבדוק את המסלול שלך!",
"🚩 Not on the flag yet — guide the robot onto it, then run again!":
  "🚩 עוד לא על הדגל — תוביל את הרובוט אליו, ואז תריץ שוב!",
"🤖 The robot starts here — move it first!":"🤖 הרובוט מתחיל כאן — קודם תזיז אותו!",
"🧩 Add some blocks first!":"🧩 קודם תוסיף כמה בלוקים!",
"🧱 Almost! Fill every target tile, then run again!":"🧱 כמעט! מלא כל משבצת יעד, ואז תריץ שוב!",
"🧱 There's terrain here — 🧹 erase it first.":"🧱 יש כאן שטח — 🧹 קודם תמחק אותו.",
/* ---- puzzle chapters ---- */
"A door AND a gate. Take the block with you from the very start — you'll need it on the plate later.":
  "גם דלת וגם שער. קח איתך את הבלוק כבר מההתחלה — תצטרך אותו על הלחצן אחר כך.",
"A hole in the ground! ✊ Lift the block, face the hole and ⤵️ Drop it IN — now you can walk over it.":
  "חור באדמה! ✊ הרם את הבלוק, תפנה אל החור ו-⤵️ הנח אותו פנימה — עכשיו אפשר לעבור מעליו.",
"A long wall — but only 6 blocks. Put ⬆️ Move inside a 🔁 Repeat and let the loop do the walking.":
  "קיר ארוך — אבל רק 6 בלוקים. שים את ⬆️ קדימה בתוך 🔁 חזור ותן ללולאה ללכת במקומך.",
"A wall with no way round it — but two 🌀 portals of the same colour are a pair. Step on one, come out the other.":
  "קיר שאי אפשר לעקוף — אבל שני 🌀 שערים באותו צבע הם זוג. תדרוך על אחד, תצא מהשני.",
"A ➡️ one-way tile only lets you leave the way it points. Step on it, then turn to face that way.":
  "משבצת ➡️ חד-כיוונית נותנת לצאת רק לכיוון שאליו היא מצביעה. תדרוך עליה, ואז תפנה לכיוון הזה.",
"Carry EVERY block up to the row above. Moving one block is nine steps — so don't write them over and over. Put them in 🔧 routine A (lift · turn left · move · drop · turn right · move · turn right · move · turn left) and your main program becomes: 🔄 While a block is under me → 🔧 Call A.":
  "תסחב כל בלוק לשורה שמעל. להזיז בלוק אחד זה תשעה צעדים — אז אל תכתוב אותם שוב ושוב. שים אותם ב-🔧 שגרה A (הרם · פנה שמאלה · זוז · הנח · פנה ימינה · זוז · פנה ימינה · זוז · פנה שמאלה) והתוכנית הראשית שלך הופכת ל: 🔄 כל עוד יש בלוק מתחתיי ← 🔧 קרא ל-A.",
"Everything at once: bridge the hole, squeeze through the gap, grab the key, open the door. You've learned all of it.":
  "הכול בבת אחת: לגשר על החור, להידחק דרך הפער, לחטוף את המפתח, לפתוח את הדלת. למדת את כל זה.",
"Four different mazes, one program, only 6 blocks. Don't count steps — teach the robot to feel the wall and follow it round.":
  "ארבעה מבוכים שונים, תוכנית אחת, רק 6 בלוקים. אל תספור צעדים — תלמד את הרובוט למשש את הקיר וללכת סביבו.",
"Only 5 blocks! Don't count steps — let the robot FEEL: ♾️ Forever ❓ If 🚧 blocked → ↪️ Turn, else ⬆️ Move.":
  "רק 5 בלוקים! אל תספור צעדים — תן לרובוט להרגיש: ♾️ לתמיד ❓ אם 🚧 חסום ← ↪️ פנה, אחרת ⬆️ קדימה.",
"Search the row for the 7 and 💬 Say WHERE it was, not what it was. 📖 Read can tell the robot its own column.":
  "תחפש את ה-7 בשורה ו-💬 אמור איפה הוא היה, לא מה הוא היה. 📖 קרא יכול להגיד לרובוט באיזו עמודה הוא נמצא.",
"The real thing: put ANY row in order, smallest first. 🔧 Routine A already holds a Swap — it trades the block under you with the one in front. Your job is the algorithm: walk the row comparing each block with the next, swap when they're the wrong way round, walk back to the start, and do that enough times.":
  "הדבר האמיתי: תסדר כל שורה, מהקטן לגדול. ב-🔧 שגרה A כבר יש החלפה — היא מחליפה בין הבלוק שמתחתיך לזה שלפניך. העבודה שלך היא האלגוריתם: תעבור את השורה ותשווה כל בלוק לזה שאחריו, תחליף כשהם בסדר הפוך, תחזור להתחלה, ותעשה את זה מספיק פעמים.",
"The 🚧 gate opens while its 🔘 plate is pressed — but you can't stand on the plate AND walk through. Leave a block on it instead.":
  "🚧 השער נפתח כל עוד 🔘 הלחצן שלו לחוץ — אבל אי אפשר גם לעמוד על הלחצן וגם לעבור. תשאיר עליו בלוק במקום.",
"The 🚪 is straight ahead but the 🔑 isn't. Go and fetch it FIRST, then come back.":
  "🚪 הדלת ממש לפניך אבל 🔑 המפתח לא. קודם לך להביא אותו, ואז תחזור.",
"Two holes, two blocks — and the same four steps each time. One 🔁 Repeat does it all.":
  "שני חורים, שני בלוקים — ואותם ארבעה צעדים בכל פעם. 🔁 חזור אחד עושה הכול.",
"Walk over the 🔑 to pick it up, and the 🚪 of the same colour opens for you. Just 4 blocks.":
  "תעבור מעל 🔑 המפתח כדי להרים אותו, ו-🚪 הדלת באותו צבע תיפתח לך. רק 4 בלוקים.",
"🧩 Puzzle Chapters — learn every trick":"🧩 פרקי חידות — ללמוד כל טריק",
/* ---- creator guide ---- */
": solve your level, then move the 🔢 blocks around (or move the robot's start) and press ▶ again with the":
  ": תפתור את השלב שלך, ואז תזיז את 🔢 הבלוקים (או תזיז את נקודת ההתחלה של הרובוט) ותלחץ ▶ שוב עם",
"A 🧱 wall in the way teaches turning. A long row of targets teaches 🔁 Repeat. Gaps in the row teach ❓ If. Numbered 🔢 blocks teach comparing. Pick":
  "🧱 קיר בדרך מלמד לפנות. שורה ארוכה של יעדים מלמדת 🔁 חזור. פערים בשורה מלמדים ❓ אם. 🔢 בלוקים ממוספרים מלמדים להשוות. תבחר",
"And if your question needs a building block that is not the point of the puzzle — a swap, a step, a turn-around — write it in routine 🔧 A and switch on":
  "ואם השאלה שלך צריכה אבן בניין שהיא לא הנקודה של החידה — החלפה, צעד, סיבוב לאחור — תכתוב אותה בשגרה 🔧 A ותדליק",
"Before you paint anything, finish this: \"the robot has to ___\". Like":
  "לפני שאתה צובע משהו, תשלים את זה: „הרובוט צריך ___”. למשל",
"Same row — but now the targets have gaps. Building everywhere fails, so the robot must ask ❓ If 🎯 on a target before it drops a brick.":
  "אותה שורה — אבל עכשיו יש פערים בין היעדים. לבנות בכל מקום נכשל, אז הרובוט חייב לשאול ❓ אם 🎯 על יעד לפני שהוא מניח לבנה.",
"Then tap 👁 on your last input to make it":"ואז לחץ על 👁 בקלט האחרון שלך כדי להפוך אותו ל",
"Three numbered blocks in the wrong order, and a free row above to use as scratch space. This is the one that can become a real algorithm question — run the shuffle test on it.":
  "שלושה בלוקים ממוספרים בסדר הלא נכון, ושורה פנויה מעל לשימוש כשטח עבודה. זה השלב שיכול להפוך לשאלת אלגוריתם אמיתית — תריץ עליו את מבחן הערבוב.",
"Use ➕ Add level. Level 1 shows the trick with two blocks. Level 2 makes them use it twice. Level 4 makes it the only way through. Four small levels beat one giant one — and your player actually finishes them.":
  "השתמש ב-➕ הוסף שלב. שלב 1 מראה את הטריק עם שני בלוקים. שלב 2 מכריח להשתמש בו פעמיים. שלב 4 הופך אותו לדרך היחידה. ארבעה שלבים קטנים עדיפים על אחד ענק — והשחקן שלך באמת מסיים אותם.",
"You do not have to shuffle by hand. Open the 🛠️ Design tab and use":
  "אתה לא צריך לערבב ביד. פתח את לשונית 🛠️ העיצוב והשתמש ב",
"something it could not know in advance: ❓ If 🧱 wall ahead, ❓ If 🎯 on a target, 📖 Read the number under me. A level with nothing to check can only be walked from memory.":
  "משהו שהוא לא יכול לדעת מראש: ❓ אם 🧱 קיר לפנים, ❓ אם 🎯 על יעד, 📖 קרא את המספר מתחתיי. שלב שאין בו מה לבדוק אפשר רק ללכת בו מהזיכרון.",
"thing (move a block, move the start) and run the same program again. What happens next is rule number seven…":
  "דבר (תזיז בלוק, תזיז את ההתחלה) ותריץ את אותה תוכנית שוב. מה שקורה אחר כך הוא כלל מספר שבע…",
"▶ until it is solved — the game will not let you 💾 Save a level you have not solved yourself. Then change":
  "▶ עד שהוא נפתר — המשחק לא ייתן לך 💾 לשמור שלב שלא פתרת בעצמך. ואז תשנה",
"🍳 Start from a board":"🍳 להתחיל מלוח",
"🎁 Starter routines":"🎁 שגרות פתיחה",
"📏 Six rules for a level people finish":"📏 שישה כללים לשלב שאנשים מסיימים",
"🔢 Make the game run the shuffle test for you":"🔢 תן למשחק להריץ את מבחן הערבוב בשבילך",
"🧠 When is it an algorithm question?":"🧠 מתי זו שאלת אלגוריתם?",
"🧩 is the strongest tool in the creator. Solve your own level first, count the blocks you used, then set the budget to":
  "🧩 הוא הכלי החזק ביותר ביוצר. קודם תפתור את השלב שלך, תספור את הבלוקים שהשתמשת בהם, ואז תקבע את התקציב ל",
/* ---- mentor ---- */
"Hey there, world-builder! 👋 I'm Byte. Ask me about loops, selling, building… or tap 💡 Give me an idea and I'll suggest a project!":
  "היי, בונה עולמות! 👋 אני Byte. תשאל אותי על לולאות, מכירה, בנייה… או תלחץ על 💡 תן לי רעיון ואציע לך פרויקט!",
"🚀 Make it faster":"🚀 שיהיה מהר יותר",
"🐍 Show me Python":"🐍 תראה לי פייתון",
"💡 Give me an idea":"💡 תן לי רעיון",
"💰 How do I earn coins?":"💰 איך מרוויחים מטבעות?",
"🔁 Explain loops":"🔁 תסביר לולאות",
"🤔 Why isn't my robot moving?":"🤔 למה הרובוט שלי לא זז?",
"♾️ The dream: a program you never have to touch again. Coins roll in while you just watch your world work!":
  "♾️ החלום: תוכנית שלא צריך לגעת בה שוב לעולם. המטבעות נכנסים בזמן שאתה רק מסתכל על העולם שלך עובד!",
"🌉 Bridge builder: collect 10 stone, walk to a river, and use Build → bridge to cross into new lands!":
  "🌉 בונה גשרים: תאסוף 10 אבן, תלך לנהר, ותשתמש בבנה ← גשר כדי לעבור לארצות חדשות!",
"🌱 Tree planter: Repeat 5 → Build sapling → Move. Plant a forest, then harvest it later — renewable resources!":
  "🌱 שותל עצים: חזור 5 ← בנה שתיל ← קדימה. תשתול יער, ותקצור אותו אחר כך — חומרים מתחדשים!",
"🌲 Wood farm: Forever → Face Nearest tree → If tree ahead: Collect, else Move. Watch it harvest forever!":
  "🌲 חוות עץ: לתמיד ← פנה לעץ הקרוב ← אם עץ לפנים: אסוף, אחרת קדימה. תראה אותו קוצר בלי סוף!",
"🎒 A robot's bag is full! Sell at the market 🏪 or Drop into a chest 📦.":
  "🎒 התיק של רובוט מלא! תמכור בשוק 🏪 או תפיל לתוך תיבה 📦.",
"🏭 Full factory: harvester bot fills its bag → Go Home → face the chest → Drop → back to work. Sell the chest storage in the shop!":
  "🏭 מפעל שלם: רובוט קוצר ממלא את התיק ← חזור הביתה ← תפנה לתיבה ← הפל ← בחזרה לעבודה. תמכור את מלאי התיבה בחנות!",
"💎 Crystal hunter: crystals hide in rocky mountains and sell for 15 🪙 each. Program an expedition!":
  "💎 צייד גבישים: גבישים מסתתרים בהרים סלעיים ונמכרים ב-15 🪙 כל אחד. תתכנת משלחת!",
"💰 Sell All only works within 2 tiles of the market 🏪.":
  "💰 מכור הכול עובד רק במרחק 2 משבצות מהשוק 🏪.",
"🚚 Delivery bot: one robot drops wood in a line, a second robot collects it and carries it to the market. A supply chain!":
  "🚚 רובוט משלוחים: רובוט אחד מפיל עץ בשורה, רובוט שני אוסף אותו ומעביר לשוק. שרשרת אספקה!",
"🤖 Robot fleet: buy more robots and give each one a different job — miner, lumberjack, courier, seller.":
  "🤖 צי רובוטים: תקנה עוד רובוטים ותן לכל אחד עבודה אחרת — כורה, חוטב, שליח, מוכר.",
"🧮 Counter bot: Set c = 0 → Forever → Collect → Change c by 1 → Say c. Watch it count its harvest out loud!":
  "🧮 רובוט מונה: קבע c = 0 ← לתמיד ← אסוף ← שנה את c ב-1 ← אמור c. תראה אותו סופר את היבול בקול!",
"🗺️ Treasure hunter: 🎁 chests hide far from home. Program a robot with Face Nearest + If blocked → Turn, and go exploring!":
  "🗺️ צייד אוצרות: 🎁 תיבות מסתתרות רחוק מהבית. תתכנת רובוט עם פנה לקרוב + אם חסום ← פנה, וצא לחקור!",
"😴 Your robot is worn out! Add a Rest 😴 block (put it in the loop so it rests as it works).":
  "😴 הרובוט שלך מותש! תוסיף בלוק מנוחה 😴 (שים אותו בלולאה כדי שינוח תוך כדי עבודה).",
"🤔 Interesting question! I know a lot about: loops 🔁, if-logic ❓, collecting ✋, building 🔨, selling 💰, robots 🤖, Python 🐍 and speed 🚀. Try asking about one of those — or say \"give me an idea\"!":
  "🤔 שאלה מעניינת! אני יודע הרבה על: לולאות 🔁, לוגיקת אם ❓, איסוף ✋, בנייה 🔨, מכירה 💰, רובוטים 🤖, פייתון 🐍 ומהירות 🚀. תנסה לשאול על אחד מאלה — או תגיד „תן לי רעיון”!",
"Loops repeat actions so YOU don't have to! 🔁\n\n• Repeat 5 → runs its inside blocks 5 times\n• Forever ♾️ → runs them until you press Stop — perfect for automation!\n\nIn Python it looks like:\nfor i in range(5):\n    robot.move()\n\nTap a loop block, then tap other blocks — they go INSIDE it.":
  "לולאות חוזרות על פעולות כדי שאתה לא תצטרך! 🔁\n\n• חזור 5 ← מריץ את הבלוקים שבפנים 5 פעמים\n• לתמיד ♾️ ← מריץ אותם עד שתלחץ עצור — מושלם לאוטומציה!\n\nבפייתון זה נראה כך:\nfor i in range(5):\n    robot.move()\n\nלחץ על בלוק לולאה, ואז על בלוקים אחרים — הם נכנסים לתוכו.",
"🏅 Skills level up slowly as your robots WORK (tap 🏝️ at the top → Skills):\n• 🪓 Woodcutting — chance of bonus wood per chop\n• ⛏️ Mining — chance of bonus ore\n• 🏃 Agility — all robots run a bit faster\n• 🔨 Building — chance the materials are free\n• 💰 Trading — better prices at the market\n\nEvery level is earned with real practice — just like real skills!":
  "🏅 מיומנויות עולות ברמה לאט תוך כדי שהרובוטים שלך עובדים (לחץ על 🏝️ למעלה ← מיומנויות):\n• 🪓 חטיבת עצים — סיכוי לעץ בונוס בכל כריתה\n• ⛏️ כרייה — סיכוי לעפרה בונוס\n• 🏃 זריזות — כל הרובוטים רצים קצת מהר יותר\n• 🔨 בנייה — סיכוי שהחומרים בחינם\n• 💰 מסחר — מחירים טובים יותר בשוק\n\nכל רמה מושגת בתרגול אמיתי — בדיוק כמו מיומנויות אמיתיות!",
"🚀 Ways to go faster:\n1️⃣ Buy Speed Boost in the shop\n2️⃣ Write smarter code — 🧭 Face Nearest beats wandering randomly\n3️⃣ Bigger bag = fewer trips\n4️⃣ MORE ROBOTS working in parallel — that's real optimization thinking!":
  "🚀 דרכים להיות מהיר יותר:\n1️⃣ תקנה האצה בחנות\n2️⃣ תכתוב קוד חכם יותר — 🧭 פנה לקרוב עדיף על שיטוט אקראי\n3️⃣ תיק גדול יותר = פחות נסיעות\n4️⃣ יותר רובוטים עובדים במקביל — זו חשיבת אופטימיזציה אמיתית!",
"✋ Collect grabs whatever is directly in FRONT of your robot: full-grown trees 🌳 → wood, rocks 🪨 → stone, ⛓️ iron, 💎 crystal.\n\nFace the thing first (turn blocks), and make sure your bag isn't full — check 🎒 at the top!":
  "✋ אסוף לוקח כל מה שנמצא ממש לפני הרובוט שלך: עצים בוגרים 🌳 ← עץ, סלעים 🪨 ← אבן, ⛓️ ברזל, 💎 גביש.\n\nקודם תפנה אל הדבר (בלוקי פנייה), ותוודא שהתיק לא מלא — תבדוק 🎒 למעלה!",
"❓ If blocks let robots make decisions!\n\nExample: If tree ahead → Collect. Otherwise the robot skips it.\n\nCombine with Forever for smart bots:\n♾️ Forever\n  ❓ If tree ahead → ✋ Collect\n  ⬆️ Move\n\nThat robot harvests every tree it walks past!":
  "❓ בלוקי אם נותנים לרובוטים להחליט!\n\nדוגמה: אם עץ לפנים ← אסוף. אחרת הרובוט מדלג עליו.\n\nתשלב עם לתמיד לרובוטים חכמים:\n♾️ לתמיד\n  ❓ אם עץ לפנים ← ✋ אסוף\n  ⬆️ קדימה\n\nהרובוט הזה קוצר כל עץ שהוא עובר לידו!",
"🖼️ The people of your town order drawings, and you write the program that builds them. Ten of them stand in the town at a time. When one more is up, the oldest moves into your album: Me ▸ Album.\n\nTap a photo there to turn it over. Any of them can go back to the town, for free, and stays as long as you like.":"🖼️ תושבי העיר מזמינים ציורים, ואתה כותב את התוכנית שבונה אותם. עשרה מהם עומדים בעיר בכל פעם. כשעומד עוד אחד, הוותיק ביותר עובר לאלבום שלך: אני ▸ אלבום.\n\nתלחץ שם על תמונה כדי להפוך אותה. כל אחד מהם יכול לחזור לעיר, בחינם, ולהישאר כמה שתרצה.",
"🏘️ The town works! Each place needs a different program:\n• 🥕 The Field — walk bed by bed, and 🚿 Water it only ❓ If it is dry\n• 🟫 The Sorting Yard — take a plank off the 🚃 belt, and ❓ If its colour is red, blue or yellow, go to that crate\n• 📮 The Post — 📖 Read the number on the letter, and 🚶 Walk To the house with that number\n\nTap a place to see how much it does in a minute.":"🏘️ העיר עובדת! כל מקום צריך תוכנית אחרת:\n• 🥕 השדה: ללכת מערוגה לערוגה, ו-🚿 להשקות רק ❓ אם יבש\n• 🟫 חצר המיון: לקחת קרש מה-🚃 מסוע, ו-❓ אם הצבע שלו אדום, כחול או צהוב, ללכת לארגז הזה\n• 📮 הדואר: 📖 לקרוא את המספר שעל המכתב, ו-🚶 ללכת לבית עם המספר הזה\n\nתלחץ על מקום כדי לראות כמה הוא עושה בדקה.",
"⭐ Ways to grow:\n• 🏝️ Today — three stops a day on the Island Path; 5 days in a week open the weekly chest\n• ⭐ Level up — every action gives XP; levels give coins and 🎩 hats for your robots (🛒 → Style)\n• 🏅 Skills — the more you chop/mine/build/sell, the better you get at it!\n• 🎁 Daily gift — a present every day you play\n• 🎁 Ten treasures are hidden FAR from home… 🚶 Walk To 🎁 sends a robot to the nearest one!":
  "⭐ דרכים להתקדם:\n• 🏝️ היום — שלוש תחנות ביום בשביל האי; 5 ימים בשבוע פותחים את התיבה השבועית\n• ⭐ עלייה ברמה — כל פעולה נותנת נקודות ניסיון; רמות נותנות מטבעות ו-🎩 כובעים לרובוטים שלך (🛒 ← סטייל)\n• 🏅 מיומנויות — ככל שתכרות/תכרה/תבנה/תמכור יותר, ככה תשתפר!\n• 🎁 מתנה יומית — מתנה בכל יום שאתה משחק\n• 🎁 עשרה אוצרות מוסתרים רחוק מהבית… 🚶 ללכת אל 🎁 שולח רובוט לאוצר הכי קרוב!",
"🌊 At a river you can 🪣 Scoop water 💧 (face the water first!). To cross, collect 2 stone and 🔨 Build → bridge. Chain bridges to reach islands full of treasure.":
  "🌊 בנהר אפשר 🪣 לדלות מים 💧 (קודם תפנה אל המים!). כדי לעבור, תאסוף 2 אבן ו-🔨 בנה ← גשר. תשרשר גשרים כדי להגיע לאיים מלאי אוצרות.",
"🏦 The Bank is your shared storage — it never gets sold unless YOU sell it (🛒 shop).\n\n• 🏦 Bank All block stores a robot's whole bag\n• Dropping into a chest 📦 also banks it\n• Any robot can 🔨 Build using bank materials when its own bag runs short — so stockpile wood, then send a builder to raise saplings, bridges and chests from the reserve!":
  "🏦 הבנק הוא האחסון המשותף שלך — הוא לא נמכר לעולם אלא אם אתה מוכר אותו (🛒 חנות).\n\n• בלוק 🏦 הפקד הכול מאחסן את כל התיק של רובוט\n• הפלה לתוך תיבה 📦 גם מפקידה\n• כל רובוט יכול 🔨 לבנות מחומרי הבנק כשהתיק שלו מתרוקן — אז תצבור עץ, ואז תשלח בנאי להקים שתילים, גשרים ותיבות מהמאגר!",
"💰 Earning coins:\n1️⃣ Collect resources (wood 2🪙, stone 3🪙, iron 6🪙, crystal 15🪙)\n2️⃣ Walk your robot next to the market 🏪 (near your home)\n3️⃣ Face it and use ⤵️ Drop — or the 💰 Sell All smart block\n\nSpend coins in the 🛒 shop on robots and upgrades!":
  "💰 להרוויח מטבעות:\n1️⃣ תאסוף חומרים (עץ 2🪙, אבן 3🪙, ברזל 6🪙, גביש 15🪙)\n2️⃣ תוביל את הרובוט שלך ליד השוק 🏪 (קרוב לבית שלך)\n3️⃣ תפנה אליו ותשתמש ב-⤵️ הנח — או בבלוק החכם 💰 מכור הכול\n\nתוציא מטבעות ב-🛒 חנות על רובוטים ושדרוגים!",
"🏘️ The Robot Village is the big goal after your journey: six buildings — a Builders' Camp, a Sawmill, a Charging Station, a Forge, a Robot Factory and a Town Hall.\n\nOne 🏗️ build site stands in your world at a time. Send robots there with 🚶 Walk To 🏗️ and ⤵️ Drop — the site takes what it still needs. Every building gives your fleet a new power. Tap 🏘️ Robot Village in the Me tab to see the plan!":
  "🏘️ כפר הרובוטים הוא המטרה הגדולה אחרי המסע: שישה מבנים — מחנה הבונים, מנסרה, תחנת טעינה, נפחייה, מפעל רובוטים ובניין העירייה.\n\nבכל פעם עומד בעולם שלך אתר בנייה 🏗️ אחד. תשלח לשם רובוטים עם 🚶 לך אל 🏗️ ו-⤵️ הנח — האתר לוקח את מה שעוד חסר לו. כל מבנה נותן לצי שלך כוח חדש. תלחץ על 🏘️ כפר הרובוטים בלשונית אני כדי לראות את התוכנית!",
"🌙 The night shift: when the game is closed, every robot that is running its program keeps working, for up to 6 hours. Each new building adds more hours.\n\nWhen you come back, the morning report says what each robot brought, and which one stopped and why, with a button to fix its program.\n\nA build site that has everything is built at night: one new building a day. Every building opens the next part of the 🏝️ Island Path.":
  "🌙 משמרת הלילה: כשהמשחק סגור, כל רובוט שהתוכנית שלו רצה ממשיך לעבוד, עד 6 שעות. כל מבנה חדש מוסיף עוד שעות.\n\nכשאתה חוזר, דוח הבוקר מספר מה כל רובוט הביא, ומי עצר ולמה, עם כפתור לתקן את התוכנית שלו.\n\nאתר בנייה שיש בו הכול נבנה בלילה: מבנה חדש אחד ביום. כל מבנה פותח את החלק הבא של 🏝️ שביל האי.",
"🔓 You unlock powers by PLAYING:\n• 🔁 Loops — sell something at the market\n• ❓ If — run your program in a loop\n• 🤝 Teamwork, 🧭 Smart blocks, 🧠 Memory, 🔧 Functions and 📋 Lists — on the 🏝️ Island Path, each after the level that teaches it\n• 🏘️ New parts of the game — each building in your Robot Village opens one":
  "🔓 אתה פותח כוחות על ידי משחק:\n• 🔁 לולאות — תמכור משהו בשוק\n• ❓ אם — תריץ את התוכנית שלך בתוך לולאה\n• 🤝 עבודת צוות, 🧭 בלוקים חכמים, 🧠 זיכרון, 🔧 פונקציות ו-📋 רשימות — בשביל האי 🏝️, כל אחד אחרי השלב שמלמד אותו\n• 🏘️ חלקים חדשים במשחק — כל מבנה בכפר הרובוטים שלך פותח אחד",
"🔨 Build creates things on the tile ahead:\n• 🌱 Sapling (1 wood) — grows into a tree. Renewable farming!\n• 🌉 Bridge (2 stone) — cross water into new lands!\n• 📦 Chest (5 wood) — Drop while facing a chest to store items, then sell storage in the shop.":
  "🔨 בנה יוצר דברים על המשבצת שלפנים:\n• 🌱 שתיל (1 עץ) — גדל לעץ. חקלאות מתחדשת!\n• 🌉 גשר (2 אבן) — לעבור מים לארצות חדשות!\n• 📦 תיבה (5 עץ) — הפל כשאתה פונה לתיבה כדי לאחסן פריטים, ואז תמכור את האחסון בחנות.",
"😴 Working drains a robot\'s 🔋 battery, and 🔋 shows up top when it runs low. When a robot runs out it gets too tired to chop, mine or build!\n\nAdd a 😴 Rest block to recover — the smart trick is to put Rest INSIDE your loop, or use ❓ If tired → Rest, so your robot paces itself and never conks out. 🔋":
  "😴 עבודה מרוקנת את ה-🔋 סוללה של הרובוט, ו-🔋 מופיעה למעלה כשהיא נחלשת. כשלרובוט נגמרת הסוללה הוא עייף מדי לכרות, לחצוב או לבנות!\n\nתוסיף בלוק 😴 מנוחה כדי להתאושש — הטריק החכם הוא לשים מנוחה בתוך הלולאה, או להשתמש ב-❓ אם עייף ← נוח, כך שהרובוט שלך מווסת את עצמו ולא נופל. 🔋",
"🤖 Buy extra robots in the 🛒 shop (100 🪙). Each robot has its OWN program and runs at the same time.\n\nPro move: give each robot one job — one harvests, one hauls, one sells. That's called division of labor, and it's how real factories (and real software!) work.":
  "🤖 תקנה רובוטים נוספים ב-🛒 חנות (100 🪙). לכל רובוט יש תוכנית משלו והם רצים בו זמנית.\n\nמהלך של מקצוענים: תן לכל רובוט עבודה אחת — אחד קוצר, אחד מוביל, אחד מוכר. זה נקרא חלוקת עבודה, וככה מפעלים אמיתיים (ותוכנה אמיתית!) עובדים.",
/* ---- Byte's answers that had no Hebrew: once Byte could understand a
   question typed in Hebrew, these five answered it in English ---- */
"In the world you don't count steps — you name a destination. Add 🚶 Walk To and pick what to walk to (🌳 tree, 🪨 rock, 🏪 market…). Your robot finds its own way around whatever is in between, and arrives FACING it, so a ✋ Collect or 🪓 Chop right after just works.\n\nIf it's not moving, check:\n1️⃣ Did you press ▶ Run?\n2️⃣ Is there any of that thing left on the map?\n3️⃣ Does the program have blocks in it?":
  "בעולם לא סופרים צעדים — אומרים לאן ללכת. תוסיף 🚶 לך אל ותבחר אל מה (🌳 עץ, 🪨 סלע, 🏪 שוק…). הרובוט מוצא לבד את הדרך מסביב לכל מה שבאמצע, ומגיע כשהוא כבר מסתכל על זה — אז ✋ אסוף או 🪓 כרות מיד אחרי פשוט עובדים.\n\nאם הוא לא זז, תבדוק:\n1️⃣ לחצת ▶ הרצה?\n2️⃣ נשאר מהדבר הזה משהו על המפה?\n3️⃣ יש בתוכנית בלוקים?",
"🐍 Tap the Python tab in the editor! Every block you place is shown as real Python code — the same language used at NASA, Google and in AI.\n\nAnd you can type it: write robot.move() there and its block appears. Make a mistake and the line tells you how to fix it.":
  "🐍 תלחץ על הלשונית פייתון בעורך! כל בלוק שאתה מניח מופיע כקוד פייתון אמיתי — אותה שפה שמשתמשים בה בנאס״א, בגוגל ובבינה מלאכותית.\n\nואפשר גם להקליד: תכתוב שם robot.move() והבלוק שלו יופיע. אם תטעה, השורה תגיד לך איך לתקן.",
"Great question! In this world they are the real thing:\n• 🔧 A function is a job you write once and give a name. Then one 🔧 Call does all of it\n• 📦 A box is a variable\n• 📋 A list is an array: many numbers in order, counted from 0\n\nYou meet each of them on the 🏝️ Island Path. Switch to the 🐍 Python tab to see the real syntax. When you're ready, try Python on a computer — you already know the ideas!":
  "שאלה מצוינת! בעולם הזה הם הדבר האמיתי:\n• 🔧 פונקציה היא עבודה שכותבים פעם אחת ונותנים לה שם. ואז בלוק אחד, 🔧 קרא לפונקציה, עושה את כולה\n• 📦 קופסה היא משתנה\n• 📋 רשימה היא מערך: הרבה מספרים לפי הסדר, וסופרים אותם מ-0\n\nתפגוש כל אחד מהם בשביל האי 🏝️. תעבור ללשונית 🐍 פייתון כדי לראות איך זה נכתב באמת. כשתרגיש מוכן, תנסה פייתון במחשב — את הרעיונות אתה כבר מכיר!",
"🏗️ Build Projects (on the Play tab, once your robots build the ⛺ Builders\' Camp) are coding challenges a few levels above normal play!\n\nYou get a blueprint and a tiny block budget — the only way to fit is smart loops (even loops inside loops!). Finished builds appear near home (tap one to 🚚 Move or 🗑 Delete it).\n\n✏️ Make your OWN: paint a blueprint, set the map size 📐 and budget, use ANY blocks (loops, variables, conditions!), solve it, and 🌍 Publish it for other players to try!":
  "🏗️ פרויקטי בנייה (בלשונית לשחק, אחרי שהרובוטים בונים את ⛺ מחנה הבונים) הם אתגרי קוד כמה רמות מעל המשחק הרגיל!\n\nמקבלים תוכנית בנייה ותקציב בלוקים קטנטן — הדרך היחידה להיכנס בו היא לולאות חכמות (אפילו לולאות בתוך לולאות!). מבנים שגמרת מופיעים ליד הבית (לחץ על אחד כדי 🚚 להזיז או 🗑 למחוק אותו).\n\n✏️ תכין משלך: תצייר תוכנית בנייה, תקבע את גודל המפה 📐 ואת התקציב, תשתמש בכל בלוק (לולאות, משתנים, תנאים!), תפתור, ו-🌍 תפרסם לשחקנים אחרים!",
"🧭 Smart blocks (finish Errands on the 🏝️ Island Path to get them):\n• Face Nearest — auto-aims at the closest tree/rock/iron/crystal\n• Go Home — pathfinds back to base, walking around obstacles\n• Sell All — sells your bag when near the market\n• 🏦 Bank All — stores your whole bag in the Bank\n\nThe ultimate combo: Forever → Face Nearest tree → If tree ahead: Collect, else Move → If bag full: Go Home + Sell All.":
  "🧭 בלוקים חכמים (מסיימים את שליחויות ב-🏝️ שביל האי כדי לקבל אותם):\n• פנה לקרוב — מכוון לבד אל העץ, הסלע, הברזל או הגביש הכי קרוב\n• חזור הביתה — מוצא את הדרך חזרה לבסיס ועוקף מכשולים\n• מכור הכול — מוכר את התיק כשאתה ליד השוק\n• 🏦 הפקד הכול — שומר את כל התיק בבנק\n\nהשילוב המנצח: לתמיד ← פנה לעץ הקרוב ← אם עץ לפנים: אסוף, אחרת קדימה ← אם התיק מלא: חזור הביתה + מכור הכול.",
"🧠 Memory blocks open one at a time on the 🏝️ Island Path, each after the level that uses it:\n• 📖 Read — how far the nearest tree is, or how much is in the bag\n• 📦 Set x = 5 and ➕ Change x by 1 — a box that remembers a number\n• 🧮 Work Out — add, take away, times, share out\n• 📋 Lists — one box for a whole row of numbers\n• 💬 Say — your robot shows it in a speech bubble\n\nTry: Set c = 0 → Forever → Collect → Change c by 1 → Say c. A robot that counts its harvest!":
  "🧠 בלוקי הזיכרון נפתחים אחד אחד בשביל האי 🏝️, כל אחד אחרי השלב שמשתמש בו:\n• 📖 קרא — כמה רחוק העץ הקרוב, או כמה יש בתיק\n• 📦 קבע x = 5 ו-➕ שנה x ב-1 — קופסה שזוכרת מספר\n• 🧮 חשב — ועוד, פחות, כפול, חלקי\n• 📋 רשימות — קופסה אחת לשורה שלמה של מספרים\n• 💬 אמור — הרובוט מראה את זה בבועת דיבור\n\nתנסה: קבע c = 0 ← לתמיד ← אסוף ← שנה c ב-1 ← אמור c. רובוט שסופר את היבול שלו!",
"🪓 Different jobs, different tools!\n• 🪓 Chop — trees (into wood)\n• ⛏️ Mine — rocks, iron & crystal\n• 🪣 Scoop — water from a river\n• ✋ Collect — does the right thing to whatever is in front (and picks up dropped items)\n\nBig things take a few swings, and your robot keeps at it until the job is done: one 🪓 Chop brings down one tree.":
  "🪓 עבודות שונות, כלים שונים!\n• 🪓 כרות — עצים (לעץ)\n• ⛏️ כרה — סלעים, ברזל וגביש\n• 🪣 דלה — מים מנהר\n• ✋ אסוף — עושה את הדבר הנכון לכל מה שלפנים (וגם מרים פריטים שהופלו)\n\nדברים גדולים דורשים כמה מכות, והרובוט ממשיך עד שהוא גומר: 🪓 כרות אחד מפיל עץ אחד.",
/* ---- tower editor ---- */
"The blueprint is empty — tap tiles with 🧱 to plan bricks.":
  "התוכנית ריקה — לחץ על משבצות עם 🧱 כדי לתכנן לבנים.",
"The build goes higher than 1 but 🪜 Climb Up isn't an allowed block — turn it on below.":
  "הבנייה מגיעה גבוה מ-1 אבל 🪜 טפס למעלה אינו בלוק מאושר — הדלק אותו למטה.",
"There are 🕳️ pits but 🦘 Jump Gap isn't an allowed block — turn it on below.":
  "יש 🕳️ בורות אבל 🦘 קפוץ מעל פער אינו בלוק מאושר — הדלק אותו למטה.",
"▶ First prove it: write a program and run it, then 💾 Save opens up.":
  "▶ קודם תוכיח: תכתוב תוכנית ותריץ אותה, ואז 💾 שמור ייפתח.",
"🔑 Log in first to publish.":"🔑 קודם התחבר כדי לפרסם.",
"🕳️ A brick needs ground under it — fill the pit first.":
  "🕳️ לבנה צריכה קרקע מתחתיה — קודם תמלא את הבור.",
"🕳️ Not into a pit — pick solid ground.":"🕳️ לא לתוך בור — תבחר קרקע מוצקה.",
"🗺️ Plan view":"🗺️ תצוגת תוכנית",
"Plan":"תוכנית",
"The basics":"הבסיס","Going further":"להתקדם","next":"הבא",
"Next":"הבא","Not now":"לא עכשיו","Next lesson ▶":"לשיעור הבא ▶","Next level ▶":"לשלב הבא ▶",
"target":"יעד","block":"בלוק","flag":"דגל","key":"מפתח","door":"דלת","plate":"לחצן",
"It can walk to":"הוא יכול ללכת אל",
"🚶 Walk To needs somewhere to go — leave at least one.":"🚶 לך אל צריך לאן ללכת — תשאיר לפחות אחד.",
"Walks to the nearest thing you name — a target, a block, a key — and finds its own way round walls on the way. That makes a level about WHAT to fetch and in which order, not about the route, so hand it out only where that is the point.":
  "הולך אל הדבר הקרוב ביותר שבחרת — יעד, בלוק, מפתח — ומוצא לבד את הדרך מסביב לקירות. זה הופך שלב לשאלה של מה להביא ובאיזה סדר, ולא של המסלול, אז תן אותו רק כשזו המטרה.","Rotate left":"סובב שמאלה","Rotate right":"סובב ימינה",
"brick":"לבנה","ground":"קרקע","pit":"בור","planned":"מתוכנן","built":"נבנה","stray":"מיותר",
"🤖 That's the robot's start — put it somewhere else first.":
  "🤖 זו נקודת ההתחלה של הרובוט — קודם תעביר אותה למקום אחר.",
"🧊 3D view":"🧊 תצוגה תלת-ממדית",
"🧊 Tower design — tap a tile to raise it, hold to clear it.":
  "🧊 עיצוב מגדל — לחץ על משבצת כדי להגביה אותה, החזק כדי לנקות.",
/* ---- the designers' tools: what each one does ---- */
"A block already on the board when the level starts. Number it below so a program can 📖 Read and compare them.":
  "קובייה שכבר על הלוח כשהשלב מתחיל. תן לה מספר למטה כדי שתוכנית תוכל 📖 לקרוא ולהשוות ביניהן.",
"The robot cannot stand on it. It CAN ⤵️ Drop a block it is carrying into the gap ahead and walk across its own bridge.":
  "הרובוט לא יכול לעמוד עליו. הוא כן יכול ⤵️ להניח קובייה שהוא נושא לתוך הפער שלפניו וללכת על הגשר שבנה לעצמו.",
"The robot picks it up just by walking over it, and keeps it. It opens every 🚪 door of the same colour — set the colour below.":
  "הרובוט מרים אותו פשוט בכך שהוא עובר עליו, ושומר אותו. הוא פותח כל 🚪 דלת באותו צבע — תקבע את הצבע למטה.",
"Shut until the robot is carrying a 🔑 key of the same colour. Once it is open it stays open.":
  "סגורה עד שהרובוט נושא 🔑 מפתח באותו צבע. ברגע שהיא נפתחת היא נשארת פתוחה.",
"A button in the floor, held down while the robot stands on it — or while a ⤵️ block is left on it.":
  "כפתור ברצפה, לחוץ כל עוד הרובוט עומד עליו — או כל עוד ⤵️ קובייה מונחת עליו.",
"Open only while EVERY 🔘 plate of the same colour is held down. A robot cannot be in two places at once — that is the puzzle.":
  "פתוח רק כל עוד כל 🔘 לחצן באותו צבע לחוץ. רובוט לא יכול להיות בשני מקומות בו-זמנית — זאת החידה.",
"A hole in the ground. The robot has to 🦘 Jump across it, and a brick needs ground under it — not a pit.":
  "חור בקרקע. הרובוט צריך 🦘 לקפוץ מעליו, ולבנה צריכה קרקע מתחתיה — לא בור.",
/* ---- Cyber Lab: its designer ---- */
"A door whose key is a NUMBER. Set its code below — tap the number to type one. It opens when the robot punches that exact code in with 🔢 Try Code, and then it stays open.":
  "דלת שהמפתח שלה הוא מספר. תקבע את הקוד שלה למטה — תלחץ על המספר כדי להקליד אותו. היא נפתחת כשהרובוט מקליד בדיוק את הקוד הזה עם 🔢 נסה קוד, ואז היא נשארת פתוחה.",
"The same door, but it wants a 🔑 key as well. The right code ALONE will not open it — something you know and something you carry.":
  "אותה דלת, אבל היא רוצה גם 🔑 מפתח. הקוד הנכון לבדו לא יפתח אותה — משהו שאתה יודע ומשהו שאתה נושא.",
"The robot picks it up just by walking over it, and keeps it. One key opens every 🗝️ keypad on the board.":
  "הרובוט מרים אותו פשוט בכך שהוא עובר עליו, ושומר אותו. מפתח אחד פותח כל 🗝️ מקלדת קוד על הלוח.",
"A number lying on the floor. The robot reads it with 🧠 Read “number ahead”. Put the keypad's code on it and your level is about reading — put a DIFFERENT number on it and your level is about a note that lies.":
  "מספר שמונח על הרצפה. הרובוט קורא אותו עם 🧠 קרא „המספר שלפנים”. תשים עליו את הקוד של מקלדת הקוד והשלב שלך עוסק בקריאה — תשים עליו מספר אחר והשלב שלך עוסק בפתק שמשקר.",
"The same note with a wax seal, which says WHO wrote it. A forgery copies the number perfectly and cannot copy the seal — ❓ If 🔏 sealed note ahead is how the robot tells two notes apart.":
  "אותו פתק עם חותם שעווה, שאומר מי כתב אותו. זיוף מעתיק את המספר מושלם ולא יכול להעתיק את החותם — ❓ אם 🔏 פתק חתום לפנים זה איך שהרובוט מבדיל בין שני פתקים.",
"Both notes are just a number lying on the floor, and the robot reads either one the same way: 🧠 Read “number ahead”.":
  "שני הפתקים הם פשוט מספר שמונח על הרצפה, והרובוט קורא כל אחד מהם באותו אופן: 🧠 קרא „המספר שלפנים”.",
"The numbers are not what tells them apart, and that is the whole point: a forgery copies a number perfectly. What it cannot copy is the seal. So ❓ If 🔏 sealed note ahead is the only honest way to choose between two notes — which is exactly what “check the sender, not the message” means.":
  "המספרים הם לא מה שמבדיל ביניהם, וזאת כל הנקודה: זיוף מעתיק מספר מושלם. מה שהוא לא יכול להעתיק זה החותם. אז ❓ אם 🔏 פתק חתום לפנים היא הדרך הישרה היחידה לבחור בין שני פתקים — וזה בדיוק מה ש„תבדוק את השולח, לא את ההודעה” אומר.",
"After that many wrong codes the keypad jams, and every code after it is refused until the robot ⏱ Waits.":
  "אחרי כל כך הרבה קודים שגויים מקלדת הקוד נתקעת, וכל קוד אחריהם נדחה עד שהרובוט ⏱ מחכה.",
"That is a finished level. 💾 Save only opens once you have solved it yourself, which is the one rule here: nobody publishes a lock they cannot open.":
  "זה שלב גמור. 💾 שמור נפתח רק אחרי שפתרת אותו בעצמך, וזה הכלל האחד כאן: אף אחד לא מפרסם מנעול שהוא לא יכול לפתוח.",
"🤖 Start":"🤖 התחלה","🧱 Wall":"🧱 קיר","🔢 Keypad":"🔢 מקלדת קוד",
"📝 Note":"📝 פתק","🚩 Flag":"🚩 דגל","🧩 Blocks":"🧩 בלוקים",
"⚙️ Split into inputs":"⚙️ פיצול לקלטים",
"👁 Make the last one 🙈 secret":"👁 תהפוך את האחרון ל-🙈 סודי",
"Tap the gap you left, then tap the number under the tools and type its code.":
  "תלחץ על הפתח שהשארת, ואז תלחץ על המספר מתחת לכלים ותקליד את הקוד שלה.",
"Your board becomes input 1. Add another, and give that board a different code on its keypad and on its note. Up to eight.":
  "הלוח שלך הופך לקלט 1. תוסיף עוד אחד, ותיתן ללוח הזה קוד אחר על מקלדת הקוד ועל הפתק שלו. עד שמונה.",
"The player never sees that board at all, so they cannot study it. That is a one-time code, built by you.":
  "השחקן לא רואה את הלוח הזה בכלל, אז הוא לא יכול ללמוד אותו. זה קוד חד-פעמי, שאתה בנית.",
/* the four starter boards' blurbs */
"One keypad, a one-digit code, and no clue anywhere. The player writes a 🔢 Count loop that tries 1, 2, 3… until it opens. Start here — it is the level the whole section is built on.":
  "מקלדת קוד אחת, קוד בן ספרה אחת, ואפס רמזים. השחקן כותב לולאת 🔢 ספירה שמנסה 1, 2, 3… עד שהיא נפתחת. תתחיל מכאן — זה השלב שכל הסקשן בנוי עליו.",
"The code is far too big to guess, and somebody wrote it on a 📝 note lying in the corridor. The player reads the note into a box and tries that. Change the number on BOTH tiles to make it yours.":
  "הקוד גדול מכדי לנחש, ומישהו כתב אותו על 📝 פתק שמונח במסדרון. השחקן קורא את הפתק לתוך קופסה ומנסה אותה. תשנה את המספר בשתי המשבצות כדי שיהיה שלך.",
"A 🗝️ Keypad + Key: the right code is not enough on its own. The 🔑 key is behind the robot, so the player has to go back for it. Two kinds of proof, on one door.":
  "🗝️ מקלדת קוד + מפתח: הקוד הנכון לא מספיק לבד. ה-🔑 מפתח נמצא מאחורי הרובוט, אז השחקן צריך לחזור לקחת אותו. שני סוגי הוכחה, על דלת אחת.",
"Two notes with numbers that look almost the same, and only the 🔏 SEALED one is real. ⛔ Strikes is set to 1, so trying the forgery ends the run — the player has to check the seal before they act.":
  "שני פתקים עם מספרים שנראים כמעט אותו דבר, ורק ה-🔏 חתום אמיתי. ⛔ הזדמנויות מוגדר ל-1, אז ניסיון הזיוף מסיים את ההרצה — השחקן חייב לבדוק את החותם לפני שהוא פועל.",
"🔐 A ONE-digit code stands between you and the 🚩 flag. You do not know it — so try all ten.":
  "🔐 קוד בן ספרה אחת עומד בינך לבין ה-🚩 דגל. אתה לא יודע אותו — אז תנסה את כל העשרה.",
"🔐 Too big to guess — but somebody left a 📝 note on the floor. 🧠 Read it, then 🔢 Try Code it.":
  "🔐 גדול מכדי לנחש — אבל מישהו השאיר 📝 פתק על הרצפה. 🧠 תקרא אותו, ואז 🔢 נסה קוד איתו.",
"🔐 This keypad has a keyhole too. The 📝 note has the code; the 🔑 key is behind you.":
  "🔐 למקלדת הקוד הזאת יש גם חור מנעול. ב-📝 פתק יש את הקוד; ה-🔑 מפתח נמצא מאחוריך.",
"🔐 Two notes, and only the 🔏 sealed one is real. One wrong code and this keypad jams.":
  "🔐 שני פתקים, ורק ה-🔏 חתום אמיתי. קוד שגוי אחד והמקלדת הזאת נתקעת.",
"Switch to 🔐 Cyber Lab mode?\n\nThe flat board and the program you've written are cleared — you design with keypads and notes instead.":
  "לעבור למצב 🔐 מעבדת סייבר?\n\nהלוח השטוח והתוכנית שכתבת נמחקים — במקומם מעצבים עם מקלדות קוד ופתקים.",
"Back to the flat 2D board?\n\nYour Cyber board is cleared.":
  "לחזור ללוח הדו-ממדי השטוח?\n\nלוח הסייבר שלך נמחק.",
"🔐 Open the keypad and reach the 🚩 flag — a Cyber level somebody built.":
  "🔐 תפתח את מקלדת הקוד ותגיע ל-🚩 דגל — שלב סייבר שמישהו בנה.",
/* ---- Cyber Lab ---- */
"🔐 A keypad with a ONE-digit code stands between you and the 🚩 flag. You do not know the code — so try every one of them. 🔁 Count to 10, 🔢 Try Code the counter each time, then walk through.":
  "🔐 מקלדת קוד עם קוד בן ספרה אחת עומדת בינך לבין ה-🚩 דגל. אתה לא יודע את הקוד — אז תנסה את כולם. 🔁 תספור עד 10, 🔢 נסה קוד עם המונה בכל פעם, ואז תעבור.",
"🔐 The same keypad — but the code has TWO digits now. The same idea needs a bigger loop. Watch 🔢 codes tried under the board as it runs.":
  "🔐 אותה מקלדת קוד — אבל עכשיו לקוד יש שתי ספרות. אותו רעיון צריך לולאה גדולה יותר. תסתכל על 🔢 קודים שנוסו מתחת ללוח בזמן שזה רץ.",
"🔐 This code is far too big to guess. But somebody left a 📝 note on the floor in front of the door. 🧠 Read the “number ahead” into a box, then 🔢 Try Code that box.":
  "🔐 הקוד הזה גדול מדי מכדי לנחש אותו. אבל מישהו השאיר 📝 פתק על הרצפה לפני הדלת. 🧠 קרא את „המספר שלפנים” לתוך קופסה, ואז 🔢 נסה קוד עם הקופסה הזאת.",
"🔐 The 📝 note is scrambled this time: the real code is the number on it PLUS 3. Three is the key. 🧠 Read the note, ➕ Change it by 3, then 🔢 Try Code it.":
  "🔐 הפעם ה-📝 פתק מבולבל: הקוד האמיתי הוא המספר שכתוב עליו ועוד 3. שלוש זה המפתח. 🧠 קרא את הפתק, ➕ שנה אותו ב-3, ואז 🔢 נסה קוד איתו.",
"🔐 TWO 📝 notes, and only one of them is telling the truth. The one lying on the floor right by the door says 5. The other is up along the top of the room. Try the wrong one and the door simply does not care — and after three wrong codes it stops listening altogether.":
  "🔐 שני 📝 פתקים, ורק אחד מהם אומר את האמת. זה שמונח על הרצפה ממש ליד הדלת אומר 5. השני נמצא למעלה לאורך החלק העליון של החדר. תנסה את הלא-נכון, והדלת פשוט לא תתרגש — ואחרי שלושה קודים שגויים היא מפסיקה להקשיב בכלל.",
"🔐 One digit again — but this keypad COUNTS. Three wrong codes and it jams: every code after that is refused until you ⏱ Wait for it to cool down. Put ❓ If ⛔ jammed → ⏱ Wait at the top of your loop.":
  "🔐 שוב ספרה אחת — אבל מקלדת הקוד הזאת סופרת. שלושה קודים שגויים והיא נתקעת: כל קוד אחרי זה נדחה עד ש-⏱ תחכה שהיא תתקרר. שים ❓ אם ⛔ נתקעה ← ⏱ חכה בראש הלולאה.",
"🔐 This keypad has a keyhole beside it: the right code is not enough on its own. The 📝 note ahead has the code, and the 🔑 key is behind you. It jams after three wrong codes, like the last one — so read the note, go back for the key, then come and 🔢 Try Code.":
  "🔐 למקלדת הקוד הזאת יש חור מנעול לידה: הקוד הנכון לא מספיק לבד. ב-📝 פתק שלפניך יש את הקוד, וה-🔑 מפתח נמצא מאחוריך. היא נתקעת אחרי שלושה קודים שגויים, כמו הקודמת — אז תקרא את הפתק, תחזור לקחת את המפתח, ואז תבוא ו-🔢 נסה קוד.",
"🔐 A FOUR-digit code — ten thousand possibilities, and ten blocks to do it in. Do not even start. Walk the whole wall first and look at it properly: something about this room is not like the others.":
  "🔐 קוד בן ארבע ספרות — עשרת אלפים אפשרויות, ועשרה בלוקים לעשות את זה. אל תתחיל בכלל. תלך לאורך כל הקיר קודם ותסתכל עליו טוב: משהו בחדר הזה לא כמו באחרים.",
"🔐 FOUR different doors, one program, and the code is different behind every one of them — including a 🙈 secret door you never get to look at. These keypads jam on the FIRST wrong code, so guessing is over. Writing the number into your program will pass the first door and fail the rest — 🧠 Read it, every single time.":
  "🔐 ארבע דלתות שונות, תוכנית אחת, והקוד שונה מאחורי כל אחת מהן — כולל 🙈 דלת סודית שאתה אף פעם לא רואה. מקלדות הקוד האלה נתקעות על הקוד השגוי הראשון, אז נגמרו הניחושים. אם תכתוב את המספר בתוך התוכנית היא תעבור את הדלת הראשונה ותיכשל בכל השאר — 🧠 תקרא אותו, בכל פעם מחדש.",
"🔐 Two notes on the floor, and their numbers look almost the same. Only one is real: the 🔏 SEALED one. The other is a forgery, and this keypad jams on the first wrong code. Walk past both — ❓ If 🔏 sealed note ahead → 🧠 Read it — then try what you read.":
  "🔐 שני פתקים על הרצפה, והמספרים שלהם נראים כמעט אותו דבר. רק אחד אמיתי: ה-🔏 חתום. השני זיוף, ומקלדת הקוד הזאת נתקעת על הקוד השגוי הראשון. תעבור ליד שניהם — ❓ אם 🔏 פתק חתום לפנים ← 🧠 תקרא אותו — ואז תנסה את מה שקראת.",
"🔐 The door keeps a 📝 log: every code it was shown today, in order. Almost all of them are the same ordinary number — and one is not. The odd one out is who got in, and it is the code — and the keypad jams on a wrong one, so you have to actually find it. 🧠 Read the first into a box, then walk the log keeping anything BIGGER.":
  "🔐 הדלת מנהלת 📝 יומן: כל קוד שהוצג לה היום, לפי הסדר. כמעט כולם אותו מספר רגיל — ואחד לא. החריג הוא מי שנכנס, והוא הקוד — ומקלדת הקוד נתקעת על קוד שגוי, אז באמת צריך למצוא אותו. 🧠 תקרא את הראשון לתוך קופסה, ואז תלך לאורך היומן ותשמור כל מה שגדול יותר.",
/* ---- world, moderation, tower 3D, orders, shop ---- */
"⛓️ Iron ore — mine it, worth 6🪙!":"⛓️ עפרת ברזל — תכרה אותה, שווה 6🪙!",
"🌉 Bridges go on water.":"🌉 גשרים נבנים על מים.",
"🌊 Water — face it and 🪣 Scoop for water 💧, or 🔨 Build a bridge (2🪨) to cross!":
  "🌊 מים — תפנה אליהם ו-🪣 דלה מים 💧, או 🔨 בנה גשר (2🪨) כדי לעבור!",
"🌱 A young tree… it's still growing!":"🌱 עץ צעיר… הוא עוד גדל!",
"🌳 Tree — chop it for wood!":"🌳 עץ — תכרות אותו לעץ!",
"🌼 Just a pretty flower":"🌼 סתם פרח יפה",
"🎁 Treasure! Send a robot to collect it!":"🎁 אוצר! תשלח רובוט לאסוף אותו!",
"🏠 Home base":"🏠 בסיס הבית",
"🏪 Market — sell resources here!":"🏪 שוק — כאן מוכרים חומרים!",
"💎 Crystal — mine it, worth 15🪙!":"💎 גביש — תכרה אותו, שווה 15🪙!",
"📦 Dropped items — a robot can collect these!":"📦 פריטים שהופלו — רובוט יכול לאסוף אותם!",
"🔨 Your creation — tap 🔨 Build to move or remove it.":
  "🔨 היצירה שלך — לחץ על 🔨 בנה כדי להזיז או להסיר אותה.",
"🗑 Removed.":"🗑 הוסר.",
"🚚 Moved!":"🚚 הוזז!",
"🚚 Tap an empty spot to move it there.":"🚚 לחץ על מקום ריק כדי להעביר לשם.",
"🚫 Pick an empty spot on land.":"🚫 תבחר מקום ריק על היבשה.",
"🪨 Rock — mine it for stone!":"🪨 סלע — תכרה אותו לאבן!",
"✏️ Letters and numbers only, please.":"✏️ אותיות ומספרים בלבד, בבקשה.",
"👍 Everyone's challenges are back.":"👍 האתגרים של כולם חזרו.",
"🔐 Sign in first so a report can be checked.":"🔐 קודם התחבר כדי שאפשר יהיה לבדוק דיווח.",
"🚩 Thanks — that's reported and hidden from you. Three reports takes it down for everyone.":
  "🚩 תודה — זה דווח והוסתר ממך. שלושה דיווחים מורידים את זה לכולם.",
"A hole splits the board. 🦘 Jump clears one low tile and lands you level on the far side. Cross it, then build the two-step marker on the other bank.":
  "חור מפצל את הלוח. 🦘 קפיצה מדלגת על משבצת נמוכה אחת ומנחיתה אותך באותו גובה בצד השני. תחצה אותו, ואז תבנה את סימן שתי המדרגות בגדה השנייה.",
"Climb the stair, then turn and keep going. Up on the top step the tile ahead is three below you — a walkway at height costs three bricks per tile before you can step onto it.":
  "תטפס במדרגות, ואז תפנה ותמשיך. על המדרגה העליונה המשבצת שלפניך נמצאת שלוש מתחתיך — שביל בגובה עולה שלוש לבנים למשבצת לפני שאפשר לדרוך עליו.",
"Height is new. 🧱 Build drops a brick on the tile IN FRONT of you — but never higher than your own shoulder. 🪜 Climb steps up onto a brick exactly one level high. Build the three-step stair.":
  "גובה זה דבר חדש. 🧱 בנה מניח לבנה על המשבצת שלפניך — אבל אף פעם לא גבוה מהכתף שלך. 🪜 טפס עולה על לבנה בגובה של בדיוק רמה אחת. תבנה את מדרגות שלושת השלבים.",
"Three steps up, then a walkway. The stair grows by one brick each time — a 🔢 Count loop can build a step whose height is the loop's own number.":
  "שלוש מדרגות למעלה, ואז שביל. המדרגה גדלה בלבנה אחת בכל פעם — לולאת 🔢 ספירה יכולה לבנות מדרגה שהגובה שלה הוא המספר של הלולאה עצמה.",
"You start on a cliff. ⬇️ Descend steps DOWN exactly one level — walk yourself to the ground, then build the matching stair back up on the far side. A 🔄 While loop can descend until the ground is flat.":
  "אתה מתחיל על צוק. ⬇️ רד יורד בדיוק רמה אחת — תוריד את עצמך לקרקע, ואז תבנה את המדרגות המתאימות חזרה למעלה בצד השני. לולאת 🔄 כל עוד יכולה לרדת עד שהקרקע שטוחה.",
"🌙 Nightfall — everything costs more energy, but 💎 crystal is precious. Watch for 😴 tired!":
  "🌙 יורד לילה — הכול עולה יותר אנרגיה, אבל 💎 גביש יקר. תשים לב ל-😴 עייפות!",
"🌙 Nightfall":"🌙 לילה",
"💎 Rich seam — on 📻":"💎 עורק עשיר — ב-📻","💎 Rich seam":"💎 עורק עשיר",
"📋 The order expired — a new one will come up.":"📋 ההזמנה פגה — תעלה אחת חדשה.",
"💾 Save one of this robot's functions":"💾 שמור אחת מהפונקציות של הרובוט הזה",
"📚 My functions":"📚 הפונקציות שלי",
": leave the gatherers at the seam and give one robot the job of hauling. 📦 Give Bag hands a full bag to a robot standing next to you.":
  ": תשאיר את האוספים בעורק ותן לרובוט אחד את עבודת ההובלה. 📦 תן תיק מעביר תיק מלא לרובוט שעומד לידך.",
": one robot per resource, each running the whole loop on its own. No hand-offs, no waiting.":
  ": רובוט אחד לכל חומר, כל אחד מריץ את כל הלולאה בעצמו. בלי העברות, בלי המתנה.",
"⇉ A spread order":"⇉ הזמנה מפוזרת",
"⛓ A bulk order":"⛓ הזמנת כמות",
"📭 The board is empty right now.":"📭 הלוח ריק כרגע.",
"📭 No orders yet.":"📭 עדיין אין הזמנות.",
/* ---- design-audit stage 6: what the Hebrew pass found still in English ---- */
"The order at the market":"ההזמנה של השוק",
"Your first order":"ההזמנה הראשונה שלך","No clock on this one":"הפעם בלי שעון",
"Yours":"שלך",
"graduated":"סיימת את היסודות",
"next:":"הבא:",
"Bulk":"בכמות גדולה","Spread":"מפוזרת","⇉ Spread":"⇉ מפוזרת",   /* ⇉ is an arrow, not an emoji: it is not trimmed off the edge */
"Switch between a flat 2D challenge and a Cyber Lab level":"החלף בין אתגר שטוח דו-ממדי לשלב של מעבדת הסייבר",
", or":", או",
". If it takes you two sentences, you have two levels — and that is good news, see rule 5.":
  ". אם צריך לזה שני משפטים, יש לך שני שלבים — וזה דווקא טוב, ראה כלל 5.",
". A generous budget lets the player paste \"move, build\" twenty times. A tight one forces them to find the pattern — which was the whole point.":
  ". תקציב נדיב נותן לשחקן להדביק „קדימה, בנה” עשרים פעמים. תקציב צמוד מכריח אותו למצוא את הדפוס — וזו בדיוק הנקודה.",
"(move a block, move the start) and run the same program again. What happens next is rule number seven…":
  "(תזיז בלוק, תזיז את ההתחלה) ותריץ את אותה תוכנית שוב. מה שקורה אחר כך הוא כלל מספר שבע…",
"is directions you memorised.":"הוא הוראות ששיננת.",
". A hidden input is never shown to the player, so they cannot study it while writing. Guessing stops working; only a real algorithm gets through.":
  ". קלט מוסתר אף פעם לא מוצג לשחקן, אז אי אפשר ללמוד אותו בזמן הכתיבה. ניחושים מפסיקים לעבוד; רק אלגוריתם אמיתי עובר.",
". Players open the challenge with your routine already written, so they spend their thinking on the algorithm instead of rebuilding your tools.":
  ". השחקנים פותחים את האתגר כשהשגרה שלך כבר כתובה, אז הם משקיעים את המחשבה באלגוריתם במקום לבנות מחדש את הכלים שלך.",
"Orders filled":"הזמנות שמולאו",
"Best time":"הזמן הטוב ביותר",
"The market opens once you finish the six basic lessons at the Academy.":"השוק נפתח אחרי שמסיימים את שישת שיעורי הבסיס באקדמיה.",
"The first order goes up once you have a second robot. Until then, gather and sell.":"ההזמנה הראשונה עולה כשיש לך רובוט שני. עד אז, תאסוף ותמכור.",
"🎓 Go to the Academy":"🎓 לאקדמיה",
"📡 Can't reach the internet right now.":"📡 אין חיבור לאינטרנט כרגע.",
"⚠️ The levels didn't load.":"⚠️ השלבים לא נטענו.",
"Tap ↻ to try again.":"לחץ על ↻ כדי לנסות שוב.",
"🧩 Open the code editor":"🧩 לפתוח את עורך הקוד",
"🤝 TEAMWORK UNLOCKED! 🚶 Walk To already keeps your robots off each other's trees — now use 📡 Tell Team and 📻 Go To Call to send one scout ahead for the whole fleet.":
  "🤝 עבודת צוות נפתחה! 🚶 לך אל כבר שומר שהרובוטים שלך לא ידרכו זה על העצים של זה — עכשיו השתמש ב-📡 ספר לצוות וב-📻 לך לקריאה כדי לשלוח סייר אחד קדימה בשביל כל הצי.",
/* ---- account, build, editor, journey, tutorial, skills ---- */
"🎈 Everything in the game is yours to play, right here on this device. Accounts and publishing challenges open up when you're older.":
  "🎈 כל מה שיש במשחק פתוח לך לשחק, ממש כאן במכשיר הזה. חשבונות ופרסום אתגרים נפתחים כשתהיה מבוגר יותר.",
"☁️ Sign in to save your world to your account":"☁️ התחבר כדי לשמור את העולם שלך לחשבון",
"☁️ Signed in as":"☁️ מחובר בתור",
"↩️ Removed — resources refunded to the bank":"↩️ הוסר — החומרים הוחזרו לבנק",
"↩️ Removed. It came from your album, for free.":"↩️ הוסר. הוא הגיע מהאלבום, בחינם.",
"🌊 Can't build on water.":"🌊 אי אפשר לבנות על מים.",
"🔨 Build mode — tap a tile to place, tap a piece to remove it.":
  "🔨 מצב בנייה — לחץ על משבצת כדי להניח, לחץ על חלק כדי להסיר אותו.",
"🚫 That tile is taken — pick an empty spot.":"🚫 המשבצת הזו תפוסה — תבחר מקום ריק.",
"🤖 A robot is standing there.":"🤖 רובוט עומד שם.",
"🧪 First prove this level is solvable — build a program and press ▶! (or ➕ Add it)":
  "🧪 קודם תוכיח שאפשר לפתור את השלב — תבנה תוכנית ותלחץ ▶! (או ➕ תוסיף אותו)",
"👋 Your robot only moves when you program it!":"👋 הרובוט שלך זז רק כשאתה מתכנת אותו!",
"Tap 🧩 Code to write its program.":"לחץ על 🧩 קוד כדי לכתוב לו תוכנית.",
/* the lesson nudge (tutorial.js) */
"Tap 🧩 Blocks":"לחץ על 🧩 בלוקים",
/* the basic lessons' goals (academy.js) */
/* ---- a lesson's robot, in its bubble over the board (academy.js) ---- */
"Hi! I'm Robo. Get me to the 🚩!":"היי! אני רובו. תביא אותי ל-🚩!",
"I only do what my blocks say. Tap ⬆️ Move once for every step.":"אני עושה רק מה שהבלוקים שלי אומרים. תלחץ על ⬆️ קדימה פעם אחת לכל צעד.",
"The 🚩 is round the corner!":"ה-🚩 מעבר לפינה!",
"⬆️ Move me along, ↪️ turn me, then ⬆️ Move again.":"⬆️ תזיז אותי קדימה, ↪️ תסובב אותי, ואז שוב ⬆️ קדימה.",
"Chop down the 🌳!":"תכרות את ה-🌳!",
"Walk me up next to it, then 🪓 Chop.":"תביא אותי עד לידו, ואז 🪓 כרות.",
"Grab the 💎!":"תאסוף את ה-💎!",
"Walk me onto it, then ✋ Collect.":"תביא אותי אליו, ואז ✋ אסוף.",
"5 trees, but only 4 blocks!":"5 עצים, ורק 4 בלוקים!",
"Put ⬆️ Move and 🪓 Chop inside a 🔁 Repeat.":"תשים ⬆️ קדימה ו-🪓 כרות בתוך 🔁 חזור.",
"Chop the 🌳, but not the 🌼!":"תכרות את ה-🌳, אבל לא את ה-🌼!",
"Put ❓ If inside a 🔁 Repeat, and 🪓 Chop inside the ❓ If.":"תשים ❓ אם בתוך 🔁 חזור, ו-🪓 כרות בתוך ה-❓ אם.",
"Clear the whole forest!":"תפנה את כל היער!",
"🔄 While there is a 🌳 ahead: 🪓 Chop, then ⬆️ Move.":"🔄 כל עוד יש 🌳 מלפנים: 🪓 כרות, ואז ⬆️ קדימה.",
"How many 🧱 are in the row?":"כמה 🧱 יש בשורה?",
"Count them in a 🔢 variable, then 💬 Say it.":"תספור אותם ב-🔢 משתנה, ואז 💬 תגיד את המספר.",
"Build three pairs of 🧱!":"תבנה שלושה זוגות של 🧱!",
"Write the job once in 🔧 A, then call it three times.":"תכתוב את העבודה פעם אחת ב-🔧 A, ואז תקרא לה שלוש פעמים.",
"Count the 🧱 on every row!":"תספור את ה-🧱 בכל שורה!",
"One program has to get all four rows right.":"תוכנית אחת צריכה להצליח בכל ארבע השורות.",
"Almost! 1 more step to the 🚩.":"כמעט! עוד צעד אחד עד ה-🚩.",
/* what the robot says when a run misses (academy.js acadWhy): what happened,
   then what to do about it */
"I walked past the 🚩!":"עברתי את ה-🚩!",
"The 🚩 is behind me!":"ה-🚩 מאחוריי!",
"Turn me the other way.":"תסובב אותי לצד השני.",
"The 🚩 is on my right.":"ה-🚩 מימין לי.",
"↪️ Turn me right first!":"↪️ קודם תסובב אותי ימינה!",
"The 🚩 is on my left.":"ה-🚩 משמאל לי.",
"↩️ Turn me left first!":"↩️ קודם תסובב אותי שמאלה!",
"1 more step, then turn me to the 🚩.":"עוד צעד אחד, ואז תסובב אותי אל ה-🚩.",
"My 🔁 Repeat is empty!":"ה-🔁 חזור שלי ריק!",
"My ❓ If is empty!":"ה-❓ אם שלי ריק!",
"One of my loops is empty!":"אחת הלולאות שלי ריקה!",
"Tap it, then tap the blocks that go inside.":"תלחץ על הבלוק, ואז על מה שנכנס בתוכו.",
"Oh no, that was a 🌼!":"אוי, זה היה 🌼!",
"❓ If can look first: is there a 🌳 ahead?":"❓ אם בודק קודם: יש 🌳 לפניי?",
"Put 🪓 Chop inside the ❓ If.":"תשים 🪓 כרות בתוך ה-❓ אם.",
"My ❓ has to ask about the 🌳. Tap its question.":"ה-❓ שלי צריך לשאול על ה-🌳. תלחץ על השאלה שלו.",
"Only 🪓 Chop when the answer is yes.":"🪓 כרות רק כשהתשובה היא כן.",
"My loop walks, but it never chops!":"הלולאה שלי הולכת, אבל לא כורתת!",
"Put 🪓 Chop inside it too.":"תשים בה גם 🪓 כרות.",
"My loop chops, but it never walks!":"הלולאה שלי כורתת, אבל לא הולכת!",
"Put ⬆️ Move inside it too.":"תשים בה גם ⬆️ קדימה.",
"My question is not about the 🌳!":"השאלה שלי היא לא על ה-🌳!",
"Tap it and pick the 🌳.":"תלחץ עליה ותבחר את ה-🌳.",
"No 🌳 ahead, so I stood still!":"לא היה 🌳 לפניי, אז נשארתי במקום!",
"My question is the wrong way round!":"השאלה שלי הפוכה!",
"Tap it and pick “When yes”.":"תלחץ עליה ותבחר „כשהתשובה כן”.",
"No 🌳 ahead, so my loop stopped!":"לא היה 🌳 לפניי, אז הלולאה נעצרה!",
"🪓 Chop first, then ⬆️ Move.":"קודם 🪓 כרות, ואז ⬆️ קדימה.",
"⬆️ Move goes after the ❓ If, not inside it.":"⬆️ קדימה בא אחרי ה-❓ אם, לא בתוכו.",
"1 🌳 left!":"נשאר עוד 🌳 אחד!",
"Make the number on my 🔁 Repeat bigger.":"תגדיל את המספר ב-🔁 חזור שלי.",
"Walk me 1 more step first.":"קודם תזיז אותי עוד צעד אחד.",
"I 🪓 chopped too soon!":"🪓 כרתתי מוקדם מדי!",
"I ✋ reached too soon!":"✋ ניסיתי לאסוף מוקדם מדי!",
"First walk me up to the 🌳, then 🪓 Chop.":"קודם תביא אותי עד ה-🌳, ואז 🪓 כרות.",
"First walk me up to the 💎, then ✋ Collect.":"קודם תביא אותי עד ה-💎, ואז ✋ אסוף.",
"I'm next to the 🌳!":"אני ממש ליד ה-🌳!",
"Now 🪓 Chop it.":"עכשיו 🪓 כרות.",
"The 💎 is right here!":"ה-💎 ממש כאן!",
"Now ✋ Collect it.":"עכשיו ✋ אסוף.",
"The 🌳 is still too far.":"ה-🌳 עוד רחוק מדי.",
"I can't reach the 💎 yet.":"אני עוד לא מגיע ל-💎.",
"Let a 🔁 Repeat do it again and again.":"תן ל-🔁 חזור לעשות את זה שוב ושוב.",
"🌼 That was a flower — only chop the trees!":"🌼 זה היה פרח — לכרות רק את העצים!",
/* ▶ that cannot run (acadCant) */
"No blocks yet, so I don't know what to do!":"עוד אין בלוקים, אז אני לא יודע מה לעשות!",
"Take some out and press ▶ again.":"תוציא כמה ותלחץ שוב על ▶.",
"I go round and round and never stop!":"אני מסתובב ומסתובב ולא עוצר!",
"One of my loops never ends.":"אחת הלולאות שלי לא נגמרת אף פעם.",
/* the win card's title: what the child can do now (ACAD_WON) */
"You wrote your first program!":"כתבת את התוכנית הראשונה שלך!",
"You can steer a robot!":"הצלחת לנווט רובוט!",
"You can chop wood!":"למדת לכרות עצים!",
"You can pick things up!":"למדת לאסוף דברים!",
"A few blocks can do a lot of work!":"כמה בלוקים יכולים לעשות המון עבודה!",
"It stops by itself: no counting!":"הוא עוצר לבד, בלי לספור!",
"Your robot can remember a number!":"הרובוט שלך יודע לזכור מספר!",
"Written once, used three times!":"נכתב פעם אחת, עבד שלוש פעמים!",
"I'm not on the 🚩 yet.":"אני עוד לא על ה-🚩.",
"Change your blocks and press ▶ again.":"תשנה את הבלוקים ותלחץ שוב על ▶.",
"There is still a 🌳 to chop.":"נשאר עוד 🌳 לכרות.",
"The 💎 is still here. ✋ Collect it!":"ה-💎 עדיין כאן. ✋ תאסוף אותו!",
"I did it! 🎉":"הצלחתי! 🎉",
"Get the robot to the 🚩":"תביא את הרובוט ל-🚩",
"The 🚩 is round the corner: ↪️ turn, then ⬆️ go":"ה-🚩 מעבר לפינה: ↪️ פנה, ואז ⬆️ קדימה",
"Walk to the 🌳 and 🪓 chop it":"תגיע ל-🌳 ו-🪓 תכרות אותו",
"Reach the 💎 and ✋ collect it":"תגיע ל-💎 ו-✋ תאסוף אותו",
"5 trees, 4 blocks: use 🔁 Repeat":"5 עצים, 4 בלוקים: תשתמש ב-🔁 חזור",
"🪓 Chop the 🌳, leave the 🌼: use ❓ If":"🪓 תכרות את ה-🌳, לא את ה-🌼: תשתמש ב-❓ אם",
"👇 Tap a block below to add it.":"👇 לחץ על בלוק למטה כדי להוסיף אותו.",
"➕ More blocks":"➕ עוד בלוקים",
"Four harder lessons wait in the Academy, whenever you want them.":"ארבעה שיעורים קשים יותר מחכים באקדמיה, מתי שתרצה.",
"Program robots. Build your world.":"תכנת רובוטים. בנה את העולם שלך.",
/* a phone held sideways (early.js says it first, in the same words) */
"Turn your phone":"תסובב את הטלפון","Your robot is lying on its side.":"הרובוט שלך שוכב על הצד.",
"Tap this block":"לחץ על הבלוק הזה",
"Put this inside":"תכניס את זה פנימה",
"Tap it to fill it":"לחץ עליו כדי למלא אותו",
"Ready? Press ▶ Run":"מוכן? לחץ על ▶ הרצה",
/* ---- 🐍 the Python track (pytrack.js). What a lesson says ABOUT code is
   written in pytrack.js in both languages, like PY_MSG; only the words with
   no code in them are here. ---- */
"Tap 🐍 Python":"לחץ על 🐍 פייתון",
"Hello, Robot":"שלום, רובוט","Left and Right":"שמאלה וימינה","Loop It":"בלולאה",
"Only on the Plan":"רק לפי התוכנית","Keep Going":"להמשיך ללכת","Count the Blocks":"לספור בלוקים",
"Your Own Command":"פקודה משלך","The Biggest Number":"המספר הגדול ביותר",
"Type the code that walks the robot to the 🚩":"תקליד את הקוד שמביא את הרובוט ל-🚩",
"Go round the wall to the 🚩":"תעקוף את הקיר עד ה-🚩",
"Chop all five 🌳 with only 3 lines":"תכרות את כל חמשת ה-🌳 עם 3 שורות בלבד",
"🔨 Build on the 🎯 tiles, and nowhere else":"🔨 תבנה על משבצות ה-🎯, ולא בשום מקום אחר",
"Walk to the 🚩 — the wall is somewhere else every time":"תגיע ל-🚩 — הקיר נמצא כל פעם במקום אחר",
"Count the 🧱 blocks, then say how many":"תספור את ה-🧱 בלוקים, ואז תגיד כמה",
"Build three pairs: write the job once":"תבנה שלושה זוגות: תכתוב את העבודה פעם אחת",
"Say the biggest number in the row":"תגיד את המספר הגדול ביותר בשורה",
"🐍 What this code does":"🐍 מה הקוד הזה עושה",
"No blocks. Type real code.":"בלי בלוקים. מקלידים קוד אמיתי.",
"real code":"קוד אמיתי",
"🐍 Python — type real code":"🐍 פייתון — מקלידים קוד אמיתי",
"Python Track":"מסלול פייתון",
"💡 easier after the Academy":"💡 קל יותר אחרי האקדמיה",
"Every lesson typed, not dragged. Replay any of them any time.":
  "כל שיעור הוקלד, לא נגרר. אפשר לשחק שוב כל אחד מהם מתי שרוצים.",
"Eight lessons with no blocks at all: you type real Python, the language programmers use, and the robot runs it.":
  "שמונה שיעורים בלי בלוקים בכלל: מקלידים פייתון אמיתי, השפה שמתכנתים משתמשים בה, והרובוט מריץ אותה.",
"🐍 Type your program first!":"🐍 קודם תקליד את התוכנית שלך!",
"PYTHON TRACK COMPLETE!":"מסלול הפייתון הושלם!",
"You write real Python now":"אתה כותב פייתון אמיתי עכשיו",
"Every lesson in the track is done. Replay any of them any time.":
  "כל השיעורים במסלול הושלמו. אפשר לשחק שוב כל אחד מהם מתי שרוצים.",
/* ---- academy ---- */
"The blocks inside 🔧 A are counted ONCE, however many times you call it. That's the whole point of a function.":
  "הבלוקים שבתוך 🔧 A נספרים פעם אחת, כמה פעמים שלא תקרא לה. זו כל הנקודה של פונקציה.",
};

/* Sentences the game builds by concatenation — "Level 3 complete!",
   "Robot 2 sold 4 wood" — never arrive as a fixed string, so a whole-string
   table cannot hold them. Each entry here is a pattern: {n} stands for a
   run of digits, {s} for a short run of anything else (a name, a resource).
   Both sides are still whole-string anchored, so a pattern only fires when
   the ENTIRE node matches it; {1} {2} in the Hebrew pick captures by
   position, for the places where Hebrew wants them in a different order. */
const HE_T={
  "{s}'s bag stays full":"התיק של {1} נשאר מלא",
  "{s} sells the rest from now on.":"{1} מוכר מעכשיו את השאר.",
/* 🏝️ the Island Path (island.js): a shut region names the one before it */
"🏝️ First finish {s}.":"🏝️ קודם תסיים את {1}.",
/* ⛵ the bar's next stop, on an island the boat found; one more of a souvenir */
"The next stop on {s}.":"התחנה הבאה ב{1}.",
"😕 Need {n} 🪙 for one more.":"😕 צריך {1} 🪙 לעוד אחת.",
"📜 Task done: {s} — tap ⚡ to claim!":"📜 משימה הושלמה: {1} — לחץ על ⚡ כדי לקבל!",
"Tap blocks below to program {s}!":"לחץ על בלוקים למטה כדי לתכנת את {1}!",
/* ---- academy ---- */
"{s} — Lesson {n}":"{1} — שיעור {2}",
/* ---- the creator's draft ---- */
"Continue “{s}”":"תמשיך את “{1}”",
"↩️ Picked up where you left off — “{s}”.":"↩️ המשכנו מאיפה שהפסקת — “{1}”.",
"{s}/{s} done":"{1}/{2} הושלמו",
"· basics {s}/{s}":"· יסודות {1}/{2}",
"· next: {s} {s}":"· הבא: {1} {2}",
"✅ {s} done!  Next: {s} {s}":"✅ {1} הושלם!  הבא: {2} {3}",
/* ---- challenges ---- */
"+{s} 🪙 +{s} ⭐ — it now stands proudly next to your home base!":
  "+{1} 🪙 +{2} ⭐ — עכשיו זה עומד בגאווה ליד בסיס הבית שלך!",
"Community challenge by {s}{s} within {s} blocks!":"אתגר קהילתי מאת {1}{2} בתוך {3} בלוקים!",
"Delete Level {n}?":"למחוק את שלב {1}?",
"Delete “{s}”?":"למחוק את „{1}”?",
"Remove “{s}”?":"להסיר את „{1}”?",
"New blank input (this makes it {s})":"קלט ריק חדש (זה הופך אותו ל-{1})",
"Starter routines: ON ({s} blocks)":"שגרות פתיחה: פועלות ({1} בלוקים)",
"by {s}":"מאת {1}",
"input {n}":"קלט {1}",
"{n} blocks":"{1} בלוקים",
"{n} levels · {s} — your multi-level minigame!":"{1} שלבים · {2} — המשחקון רב-השלבים שלך!",
"{s} built!":"{1} נבנה!",
"{s} is live!":"{1} באוויר!",
"{s} is yours!":"{1} שלך!",
"It sits inside {s}.":"היא נמצאת בתוך {1}.",
"Open {s} on its own":"לפתוח את {1} לבד",
"Open {s}":"לפתוח את {1}",
"{s} is updated!":"{1} עודכן!",
"{s} steps":"{1} צעדים",
"{s} — Level {n}/{n}":"{1} — שלב {2}/{3}",
"{s}You beat a challenge made by another player!":"{1}ניצחת אתגר שנוצר על ידי שחקן אחר!",
"{s}You cleared all {s} levels! 🎉":"{1}סיימת את כל {2} השלבים! 🎉",
"{s}— your custom challenge!":"{1}— האתגר המותאם שלך!",
"· 💡 easier after {s}":"· 💡 קל יותר אחרי {1}",
/* ---- ⭐ three stars a level (stars.js) ---- */
"{n} of {n} stars":"{1} מתוך {2} כוכבים",
"You used {n} blocks. Can you do it in {n}?":"השתמשת ב-{1} בלוקים. תצליח ב-{2}?",
"Your best is still {n} stars.":"השיא שלך נשאר {1} כוכבים.",
"+{n} 🪙 for new stars":"+{1} 🪙 על כוכבים חדשים",
"Chapter stars: {n}/{n}":"כוכבי הפרק: {1}/{2}",
"3 stars: {n} blocks or fewer":"3 כוכבים: {1} בלוקים או פחות",
"Next star: {n} blocks or fewer":"הכוכב הבא: {1} בלוקים או פחות",
"⚠️ Could not load: {s}":"⚠️ לא ניתן לטעון: {1}",
"⚠️ Publish failed: {s}":"⚠️ הפרסום נכשל: {1}",
"✅ Level {n} complete! Next: Level {s}/{s}":"✅ שלב {1} הושלם! הבא: שלב {2}/{3}",
"✅ Level {n} updated!":"✅ שלב {1} עודכן!",
"✅ Solvable! Now 💾 Save{s}{s}.":"✅ אפשר לפתור! עכשיו 💾 שמור{1}{2}.",
"✊ holding {s}":"✊ מחזיק {1}",
"✏️ Editing Level {n} — your solution is loaded; tweak it, run ▶ to prove it, then ➕ Update level.":
  "✏️ אתה עורך את שלב {1} — הפתרון שלך נטען; שנה אותו, הרץ ▶ כדי להוכיח, ואז ➕ עדכן שלב.",
"✏️ Editing “{s}” — change it, prove it ▶, then 💾 Save to update.":
  "✏️ אתה עורך את „{1}” — שנה אותו, תוכיח ▶, ואז 💾 שמור כדי לעדכן.",
"✏️ Input {n} is on the board — everything you change now belongs to it.":
  "✏️ קלט {1} נמצא על הלוח — כל מה שתשנה עכשיו שייך לו.",
"✏️ Input {s} is still blank — draw it before starting another.":
  "✏️ קלט {1} עדיין ריק — צייר אותו לפני שתתחיל אחד נוסף.",
"✏️ You are drawing input {s} of {s}":"✏️ אתה מצייר קלט {1} מתוך {2}",
"✖ Left level {s} as it was — designing a new level now.":
  "✖ שלב {1} נשאר כמו שהיה — עכשיו מעצבים שלב חדש.",
"❌ You answered {s}, but that's not right for this row. Check your algorithm!":
  "❌ ענית {1}, אבל זו לא התשובה הנכונה לשורה הזו. תבדוק את האלגוריתם שלך!",
"➕ Input {n} — blank board. Draw its blueprint and place its blocks; everything you do now belongs to this input.":
  "➕ קלט {1} — לוח ריק. צייר את התוכנית שלו והנח את הבלוקים; כל מה שתעשה עכשיו שייך לקלט הזה.",
"🌍 Updated “{s}”!":"🌍 „{1}” עודכן!",
"🎁 Players will open this challenge with your routines ({n} blocks) already written.":
  "🎁 שחקנים יפתחו את האתגר הזה כשהשגרות שלך ({1} בלוקים) כבר כתובות.",
"🎉 {s} built! +{s} 🪙":"🎉 {1} נבנה! +{2} 🪙",
"🎬 Level {n} banked — design the next, then 💾 Save the pack!":
  "🎬 שלב {1} נשמר — תעצב את הבא, ואז 💾 שמור את החבילה!",
"🎬 Saved “{s}” — {n} levels!":"🎬 „{1}” נשמר — {2} שלבים!",
"🎬 {n} lv":"🎬 {1} שלבים",
"🎬 {s} complete — all {s} levels cleared!":"🎬 {1} הושלם — כל {2} השלבים נוצחו!",
"👁 Input {n} is visible again.":"👁 קלט {1} גלוי שוב.",
"🔁 Function {s} called itself too many times — it never stops!":
  "🔁 הפונקציה {1} קראה לעצמה יותר מדי פעמים — היא לא נעצרת!",
"🙈 Input {n} is now a secret test.":"🙈 קלט {1} הוא עכשיו מבחן סודי.",
"🚧 The robot can't start on {s} — pick an open tile!":
  "🚧 הרובוט לא יכול להתחיל על {1} — בחר משבצת פנויה!",
"🚫 Too long ({n}/{s}) — let a loop do the repeating! 🔁":
  "🚫 ארוך מדי ({1}/{2}) — תן ללולאה לעשות את החזרות! 🔁",
"{s}You typed every lesson yourself. Try the 🐍 tab out in the world too!":
  "{1}הקלדת כל שיעור בעצמך. תנסה גם את לשונית ה-🐍 בעולם!",
"🚫 Too many blocks ({n}/{s}) — squeeze more into loops! 🔁":
  "🚫 יותר מדי בלוקים ({1}/{2}) — תדחוס עוד לתוך לולאות! 🔁",
"🧪 Passed {s}/{s} — failed on {s}. One program has to solve them all!":
  "🧪 עברת {1}/{2} — נכשלת ב-{3}. תוכנית אחת צריכה לפתור את כולם!",
"🧪 Passed {s}/{s} — failed on {s}.":"🧪 עברת {1}/{2} — נכשלת ב-{3}.",
"🧱 Almost! {s} tiles still missing — tweak your loops and run again!":
  "🧱 כמעט! עוד {1} משבצות חסרות — שנה את הלולאות ותריץ שוב!",
/* ---- puzzle chapters ---- */
"{s} — Level {n}":"{1} — שלב {2}",
/* ---- creator guide ---- */
"Replace the board you're working on with “{s}”?":"להחליף את הלוח שאתה עובד עליו ב„{1}”?",
"teaches {s}":"מלמד {1}",
"{s}  ✏️ It's yours now: change anything, then press ▶ to prove it.":
  "{1}  ✏️ עכשיו הוא שלך: תשנה מה שתרצה, ואז תלחץ ▶ כדי להוכיח.",
"🛠️ “{s}” is on the board — solve it first, then make it yours!":
  "🛠️ „{1}” על הלוח — קודם תפתור אותו, ואז תהפוך אותו לשלך!",
/* ---- mentor ---- */
"🔍 I checked {s} — its program is EMPTY! Open 🧩 Code and add some blocks first.":
  "🔍 בדקתי את {1} — התוכנית שלו ריקה! פתח 🧩 קוד ותוסיף כמה בלוקים קודם.",
"🔍 {s} has a program but isn't running. Press the green ▶ button!":
  "🔍 ל-{1} יש תוכנית אבל הוא לא רץ. תלחץ על הכפתור הירוק ▶!",
"🔍 {s} is blocked! Something is in the way (or its bag is full / nothing to collect). Try a ❓ If blocked → Turn Right block so it steers around obstacles by itself.":
  "🔍 {1} חסום! משהו בדרך (או שהתיק מלא / אין מה לאסוף). תנסה בלוק ❓ אם חסום ← פנה ימינה כדי שיעקוף מכשולים בעצמו.",
"🔍 {s} looks fine — it's at ({s}, {s}) and running. Tap 🎯 to jump the camera to it! Maybe it finished its program? Use ♾️ Forever to keep it going.":
  "🔍 {1} נראה בסדר — הוא ב-({2}, {3}) ורץ. לחץ על 🎯 כדי לקפוץ אליו עם המצלמה! אולי הוא סיים את התוכנית שלו? השתמש ב-♾️ לתמיד כדי שימשיך.",
/* ---- tower editor ---- */
"Rebuild the blueprint in 3D — {s} bricks, peak ⛰ {s}, within {s} blocks.":
  "בנה מחדש את התוכנית בתלת-ממד — {1} לבנים, שיא ⛰ {2}, בתוך {3} בלוקים.",
"The brick at {s},{s} hangs over a 🕳️ pit — bricks need ground under them.":
  "הלבנה ב-{1},{2} תלויה מעל 🕳️ בור — לבנים צריכות קרקע מתחתיהן.",
"The brick at {s},{s} isn't above its own ⛰️ ground — raise the brick or lower the ground.":
  "הלבנה ב-{1},{2} לא נמצאת מעל ⛰️ הקרקע שלה — הגבה את הלבנה או הנמך את הקרקע.",
"The robot can't build the brick at {s},{s} — it has to stand on a neighbouring tile {s} high. Plan a step beside it.":
  "הרובוט לא יכול לבנות את הלבנה ב-{1},{2} — הוא צריך לעמוד על משבצת שכנה בגובה {3}. תכנן מדרגה לידה.",
"{s} bricks from {s} blocks is very tight — the player will need nested loops.":
  "{1} לבנים מתוך {2} בלוקים זה צפוף מאוד — השחקן יצטרך לולאות מקוננות.",
"✅ Buildable — {s} bricks, peak ⛰ {s}. Write a program, press ▶ to prove it, then 💾 Save.":
  "✅ ניתן לבנייה — {1} לבנים, שיא ⛰ {2}. תכתוב תוכנית, תלחץ ▶ כדי להוכיח, ואז 💾 שמור.",
"✏️ Editing “{s}” — your solution is loaded. Change it, prove it ▶, then 💾 Save.":
  "✏️ אתה עורך את „{1}” — הפתרון שלך נטען. שנה אותו, תוכיח ▶, ואז 💾 שמור.",
"💾 Saved “{s}” to My Challenges!":"💾 „{1}” נשמר לאתגרים שלי!",
"🧊 Published “{s}”!":"🧊 „{1}” פורסם!",
/* ---- Cyber Lab ---- */
"🔒 Finish “{s}” first.":"🔒 קודם תסיים את „{1}”.",
"The keypad at {n},{n} has code {n}, it jams on wrong codes, and no 📝 note says what it is — nobody can open it.":
  "למקלדת הקוד ב-{1},{2} יש קוד {3}, היא נתקעת על קודים שגויים, ואין 📝 פתק שאומר מה הוא — אף אחד לא יכול לפתוח אותה.",
"The keypad at {n},{n} has code {n} and no 📝 note says so. Guessing that far takes more steps than a run has — write it on a note.":
  "למקלדת הקוד ב-{1},{2} יש קוד {3} ואין 📝 פתק שאומר את זה. לנחש עד לשם דורש יותר צעדים ממה שיש בהרצה — תכתוב אותו על פתק.",
"Code {n} at {n},{n} is only findable by guessing — that is {n} tries. Fine for a brute-force lesson, slow for anything else.":
  "קוד {1} ב-{2},{3} ניתן למציאה רק בניחוש — זה {4} ניסיונות. בסדר לשיעור על כוח גס, איטי לכל דבר אחר.",
"🛠️ “{s}” is on the board — solve it first, then make it yours!":
  "🛠️ „{1}” על הלוח — קודם תפתור אותו, ואז תהפוך אותו לשלך!",
"Replace the board you're working on with “{s}”?":
  "להחליף את הלוח שאתה עובד עליו ב„{1}”?",
"The flag can't sit inside {s} — nobody could stand on it.":
  "הדגל לא יכול לשבת בתוך {1} — אף אחד לא היה יכול לעמוד עליו.",
/* ---- world, moderation, tower 3D, orders, shop ---- */
"{s} — what to do?":"{1} — מה לעשות?",
/* the object menu's own names: the template above keeps what fills {s} as
   it came, which is right for a robot's name and wrong for "Chest" */
"{s} build — what to do?":"מבנה {1} — מה לעשות?",
"🤖 Selected {s}":"🤖 נבחר {1}",
"Hide everything by “{s}”?\n\nYou won't see their challenges any more. You can undo this in ⚙️ Settings.":
  "להסתיר את כל מה שנוצר על ידי „{1}”?\n\nלא תראה יותר את האתגרים שלהם. אפשר לבטל את זה ב-⚙️ הגדרות.",
"⚠️ Could not send the report: {s}":"⚠️ לא ניתן לשלוח את הדיווח: {1}",
"✅ You'll sign your challenges as “{n}”.":"✅ תחתום על האתגרים שלך בשם „{1}”.",
"🚫 Hidden everything by “{s}”.":"🚫 הוסתר כל מה שנוצר על ידי „{1}”.",
"🚧 {s} brick{s} outside the plan — the red ones. ⛏️ Take Brick removes the top one.":
  "🚧 {1} לבנים{2} מחוץ לתוכנית — האדומות. ⛏️ קח לבנה מסירה את העליונה.",
"🧱 {s} brick{s} still missing from the blueprint — the ghost outlines show where.":
  "🧱 עוד {1} לבנים{2} חסרות בתוכנית — קווי הרפאים מראים איפה.",
"{s} is most wanted right now — it sells for a premium.":
  "{1} הכי מבוקש כרגע — הוא נמכר במחיר מועדף.",
"💎 A rich {s} seam surfaced near home! Send a robot before it sinks.":
  "💎 עורק {1} עשיר צץ ליד הבית! תשלח רובוט לפני שהוא נעלם.",
"💎 A rich {s} seam surfaced — it is on the 📻 team channel for {n}s!":
  "💎 עורק {1} עשיר התגלה — הוא בערוץ הצוות 📻 למשך {2} שניות!",
"📈 The market now wants {s} most — worth {s} 🪙 each!":
  "📈 השוק רוצה עכשיו הכי הרבה {1} — שווה {2} 🪙 ליחידה!",
"📋 New order! {s} → {s} 🪙":"📋 הזמנה חדשה! {1} ← {2} 🪙",
"📋 Order filled! +{s} 🪙":"📋 ההזמנה מולאה! +{1} 🪙",
"📣 {s} RUSH":"📣 בהלת {1}",
"📣 {s} RUSH! Prices spiked to {s} 🪙 for a minute — send everyone!":
  "📣 בהלת {1}! המחירים זינקו ל-{2} 🪙 לדקה — תשלח את כולם!",
", takes {s}":", מקבל {1}",
/* the save row of a function that takes something. The whole button
   first: the general pattern below would swallow "Save 🔧" into its slot */
"Save 🔧 {s} ({n} blocks, takes {s})":"לשמור 🔧 {1} ({2} בלוקים, מקבל {3})",
"{s} ({n} blocks, takes {s})":"{1} ({2} בלוקים, מקבל {3})",
"· takes {s}":"· מקבל {1}",
/* {s}, not {n}: what goes in the quotes is a function's signature,
   "walk(n)", and a number slot never matched one */
"Delete “{s}” from your library?":"למחוק את „{1}” מהספרייה שלך?",
/* ---- dialogs: confirm() and prompt() reach the dictionary through
   trDialog, so these were finally worth writing ---- */
"Start a new board?\n\n“{s}” is not saved — it will be gone.":
  "להתחיל לוח חדש?\n\n„{1}” לא נשמר — הוא ייעלם.",
"Save function {s} as:":"לשמור את הפונקציה {1} בשם:",
"Save 🔧 {s} ({n} blocks{n})":"לשמור 🔧 {1} ({2} בלוקים{3})",
"📚 Saved {s} — use it in any world or minigame.":
  "📚 {1} נשמר — אפשר להשתמש בו בכל עולם ובכל משחקון.",
"📚 Your library is full ({s}). Delete one first.":"📚 הספרייה שלך מלאה ({1}). תמחק אחת קודם.",
"🔧 {s} loaded into {s}.":"🔧 {1} נטען אל {2}.",
"🪙 {s} on delivery":"🪙 {1} במסירה",
"Sell the Bank — +{s} 🪙":"מכירת הבנק — +{1} 🪙",
"{s} carries {s} now. Fewer trips home!":"{1} נושא עכשיו {2}. פחות נסיעות הביתה!",
/* no brackets: "(x1.00" between Hebrew and a Latin x is three bidi
   neutrals in a row, and the bracket landed on the wrong side of the number */
"{s} runs code 25% faster. (x{n} now, max x2)":
  "{1} מריץ קוד מהר ב-25%. עכשיו פי {2}, מקסימום פי 2.",
"🚀 {s} is faster!":"🚀 {1} מהיר יותר!",
"🎒 {s} bag upgraded to {s}!":"🎒 התיק של {1} שודרג ל-{2}!",
"💰 Bank sold for {s} 🪙":"💰 הבנק נמכר ב-{1} 🪙",
"🤖 {s} joined your team!":"🤖 {1} הצטרף לצוות שלך!",
/* ---- account, build, editor, journey, tutorial, skills ---- */
"🎁 Day {s} of your adventure — welcome back!":"🎁 יום {1} של ההרפתקה שלך — ברוך שובך!",
"🎓 Carry on from lesson {s} — welcome back!":"🎓 ממשיכים משיעור {1} — ברוך שובך!",
"Your world on {s}":"העולם שלך מ־{1}",
"🎁 Day {s} of your adventure! Daily gift: +{s} 🪙":
  "🎁 יום {1} של ההרפתקה שלך! מתנה יומית: +{2} 🪙",
/* the same two said on a card: maybeCelebrate (extras.js) cuts the message in
   two, a title and a line under it, and each is a text of its own */
"Day {s} of your adventure!":"יום {1} של ההרפתקה שלך!",
"Daily gift: +{s} 🪙":"מתנה יומית: +{1} 🪙",
"LOOPS UNLOCKED!":"לולאות נפתחו!",
"Repeat & Forever blocks are yours!":"הבלוקים חזור ולתמיד שלך!",
"new blocks → inside {s}":"בלוקים חדשים ← בתוך {1}",
"📋 Copied {s}":"📋 הועתק {1}",
"🪙/min {s}":"🪙 לדקה {1}",
"tap {s} then add blocks inside":"לחץ על {1} ואז תוסיף בלוקים בפנים",
"⏹ {s} stopped — program changed":"⏹ {1} נעצר — התוכנית השתנתה",
"Lv {s}":"רמה {1}",
"⭐ LEVEL {s}! +{s} 🪙":"⭐ רמה {1}! +{2} 🪙",
"📜 Quest complete: {s} — tap 📜 to claim!":"📜 משימה הושלמה: {1} — לחץ על 📜 כדי לקבל!",
"💾 World exported!":"💾 העולם יוצא לקובץ!",
"How many blocks may the player use? (3-{s})":"בכמה בלוקים השחקן רשאי להשתמש? (3-{1})",
"🎯 Following {s}":"🎯 עוקב אחרי {1}",
"🧩 {s} has no program yet! Open the Code editor.":"🧩 ל-{1} אין עדיין תוכנית! פתח את עורך הקוד.",
"😕 Need {s} — send robots to gather & bank more!":"😕 חסר {1} — תשלח רובוטים לאסוף ולהפקיד עוד!",
"→  Next: {s} {s}":"←  הבא: {1} {2}",
"🌍 While you were away: {s}{s}{s}!":"🌍 בזמן שלא היית: {1}{2}{3}!",
"Hidden players: {s}":"שחקנים מוסתרים: {1}",
"Your name: {s}":"השם שלך: {1}",
"+{n}% robot speed":"+{1}% מהירות רובוט",
"+{s}% bonus ore":"+{1}% עפרה בונוס",
"+{s}% bonus wood":"+{1}% עץ בונוס",
"+{s}% sale prices":"+{1}% מחירי מכירה",
"{s}% free builds":"{1}% בניות בחינם",
"{s} — Lesson {n}{n}":"{1} — שיעור {2}{3}",
"Bank: {s}{s} {s}{s} {s}{s} {s}{s}{s} — or keep it and let robots 🔨 Build from it!":
  "בנק: {1}{2} {3}{4} {5}{6} {7}{8}{9} — או תשאיר אותו ותן לרובוטים 🔨 לבנות ממנו!",
/* ---- level-up readouts ---- */
"🏅 Skills up: {s}":"🏅 הכישורים עלו: {1}",
"⭐ LEVEL {n}! +{n} 🪙 — new hat {s} unlocked! (🛒 → Style)":"⭐ רמה {1}! +{2} 🪙 — כובע חדש {3} נפתח! (🛒 ← סטייל)",
"Lv {s}{s}":"רמה {1}{2}",
/* ---- walkthrough leftovers ---- */
"easier after {s}":"קל יותר אחרי {1}",
"{s} — Lesson {n} (advanced)":"{1} — שיעור {2} (מתקדם)",
/* ---- audit leftovers ---- */
"start {n},{n}":"התחלה {1},{2}",
/* ---- version row ---- */
"Version {s}":"גרסה {1}",
/* ---- 💡 hints: what the robot said can be any value, minus sign and all ---- */
"Your robot says {s} here, but the answer is {s}.":"הרובוט שלך אומר כאן {1}, אבל התשובה היא {2}.",
};

/* ---- pattern index ----
   One regex per entry would mean hundreds of regex runs per text node.
   Each pattern is filed under its longest literal word instead, so a node
   only tries the handful of patterns that share a word with it. */
const TIDX=new Map();
function compile(pat,val){
  const parts=pat.split(/(\{[ns]\})/);
  let rx="",kinds=[],anchorWord="";
  for(let i=0;i<parts.length;i++){
    const part=parts[i];
    if(part==="{n}"){ rx+="(\\d+(?:[.,]\\d+)?)"; kinds.push("n"); continue; }
    if(part==="{s}"){ rx+="(.{0,60}?)"; kinds.push("s"); continue; }
    /* A space next to a placeholder is optional. "📣 {s} RUSH!" is filled
       with an emoji, and the emoji-free form of the pattern therefore has a
       space with nothing on the other side of it — which the emoji-free
       form of the live string does not, because trimming took it. Without
       this the whole pattern misses by one character. */
    let lit=part,pre="",post="";
    if(i>0&&/^\s+/.test(lit)){ lit=lit.replace(/^\s+/,""); pre="\\s*"; }
    if(i<parts.length-1&&/\s+$/.test(lit)){ lit=lit.replace(/\s+$/,""); post="\\s*"; }
    rx+=pre+lit.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+post;
    for(const w of lit.match(/[A-Za-z][A-Za-z'-]+/g)||[])
      if(w.length>anchorWord.length)anchorWord=w;
  }
  if(!anchorWord)return;
  const e={re:new RegExp("^"+rx+"$"),val:val,kinds:kinds};
  const key=anchorWord.toLowerCase();
  if(!TIDX.has(key))TIDX.set(key,[]);
  TIDX.get(key).push(e);
}
/* A captured value is usually a name and passes through untouched, but not
   always: "the market now wants ⛓️ iron most" captures the resource, and a
   Hebrew sentence with an English noun dropped into the middle of it reads
   worse than no translation at all. Each capture gets a whole-string lookup
   of its own — never the patterns, so this cannot recurse — and anything
   the dictionary does not know is left exactly as it arrived. */
function trWord(c){
  const core=norm(c);
  if(!core)return c;
  const raw=IDX_RAW[core];
  if(raw)return raw;
  const hit=IDX[core];
  if(!hit)return c;
  const e=ends(c);
  return e[0]+hit+e[1];
}
function fill(val,caps){
  caps=caps.map(c=>c==null?c:trWord(c));
  let i=0;
  return val.replace(/\{(\d+)\}/g,(_,d)=>caps[+d-1]!==undefined?caps[+d-1]:"")
            .replace(/\{[ns]\}/g,()=>caps[i++]!==undefined?caps[i-1]:"");
}
function trTemplate(core){
  const words=core.match(/[A-Za-z][A-Za-z'-]+/g);
  if(!words)return null;
  const tried=new Set();
  for(const w of words){
    const list=TIDX.get(w.toLowerCase());
    if(!list)continue;
    for(const e of list){
      if(tried.has(e))continue; tried.add(e);
      const mm=core.match(e.re);
      if(mm)return fill(e.val,mm.slice(1));
    }
  }
  return null;
}

/* one index, built once, keyed on the emoji-free form. The VALUE keeps
   the emoji in its middle: only the two ends are decoration, put back from
   the live node. Stripping all of them turned "Open 🧩 Code and build: 🚶
   Walk To 🌳 → 🪓 Chop. Then press ▶." into "…then press ." — 41 sentences,
   the journey's first instructions among them, lost the icons they were
   pointing at. */
const body=s=>s.replace(/\s+/g," ").replace(EDGE,"").trim();
const IDX={}, IDX_N={}, IDX_RAW={};
for(const k in HE) IDX[norm(k)]=body(HE[k]);
/* a word as it is said under `sel` ("" for anywhere), for who writes a sentence
   of their own round it (plans-ui.js) */
window.heIn=(sel,s)=>{
  const c=norm(s);
  if(sel)for(const [q,map] of SCOPED)if(q.split(",").includes(sel)&&map[c])return map[c];
  return IDX[c]||s;
};
for(const k in HE_RAW) IDX_RAW[norm(k)]=HE_RAW[k];
for(const k in HE_N) IDX_N[norm(k).replace(NUM,"{n}")]=HE_N[k];
/* Every pattern is filed twice: once as written, emoji and all, and once
   emoji-free. The first is what matches a sentence that reached us intact,
   and it keeps an emoji that landed INSIDE a captured value — the 💎 in
   "📣 💎 RUSH!" is the resource, not decoration, and normalising it away
   put an empty string into the Hebrew. The second is the fallback for a
   sentence that lost its emoji on the way here. */
const collapse=s=>String(s).replace(/\s+/g," ").trim();
for(const k in HE_T){
  const raw=collapse(k), bare=norm(k);
  compile(raw,HE_T[k]);
  if(bare!==raw)compile(bare,HE_T[k]);
}

/* A Hebrew line that opens with a Latin word — a robot's name, a class
   name — takes its direction from that word under unicode-bidi:plaintext,
   and its full stop ends up on the wrong side. A right-to-left mark in
   front says which language the sentence is in; it is zero-width, so
   nothing else moves. Only when the line actually holds Hebrew. */
/* "first strong letter is Latin": punctuation and brackets are neutral, so
   a line that opens with <div> is decided by the d, not the < */
const HEB_RX=/[\u0590-\u05FF]/, STRONG_LATIN=/^[^A-Za-z\u0590-\u05FF]*[A-Za-z0-9]/;
function rtlLead(s){
  if(typeof s!=="string"||s.charCodeAt(0)===0x200F)return s;
  return (HEB_RX.test(s)&&STRONG_LATIN.test(s))?"\u200F"+s:s;
}

/* ---------- the swap ---------- */
/* HE_RAW and pattern values are used as written, emoji and all, but the
   SPACES at the node's two ends belong to the sentence around it. "<b>A
   path</b> is directions you memorised" reaches us as " is directions…",
   and dropping that space glued the Hebrew to the bold word: "מסלולהוא",
   "עםאותה תוכנית", nine of them in the design guide alone. */
const HAS_EM=/\p{Extended_Pictographic}/u;
function keepWs(s,out){
  const a=/^\s/.test(out)?"":s.match(/^\s*/)[0], z=/\s$/.test(out)?"":s.match(/\s*$/)[0];
  return a+out+z;
}
function tr(s,el){
  const core=norm(s);
  if(!core)return null;
  if(el&&el.closest)for(const [sel,map] of SCOPED)
    if(map[core]&&el.closest(sel)){
      const e=ends(s);
      return e[0]+map[core]+e[1];
    }
  const edges=ends(s);
  const lead=edges[0], tail=edges[1];
  const raw=IDX_RAW[core];
  /* A raw value is used as written, its emoji included — when the text it
     replaces has them. Where the live text has none, its emoji are drawn
     beside it already, and the raw value's end emoji were a second copy:
     the designer's Flag tile read "🚩 דגל" under its own 🚩. Middle ones
     stay; they are the sentence's. What body() took off the ends besides the
     emoji is put back from the text itself: "parallel: one robot per
     resource" had lost its colon and read as one word. */
  if(raw)return HAS_EM.test(s)?keepWs(s,raw):lead+body(raw)+tail;
  const hit=IDX[core];
  if(hit)return lead+hit+tail;
  const nums=core.match(NUM);
  if(nums){
    const tmpl=IDX_N[core.replace(NUM,"{n}")];
    if(tmpl){
      let i=0;
      return lead+body(tmpl).replace(/\{n\}/g,()=>nums[i++])+tail;
    }
  }
  /* A pattern value carries its own emoji, like HE_RAW, so it is used as
     written rather than wrapped in the node's own leading/trailing ones. */
  const whole=collapse(s);
  const pat=trTemplate(whole)||(whole===core?null:trTemplate(core));
  if(pat!==null&&pat!==undefined)return keepWs(s,pat);
  return null;
}
/* ui-icons.js lifts every emoji out of the text into its own span, so
   "Collect 5 ⛓️ iron" reaches us as three nodes and no single one of them
   matches the dictionary. Whichever observer ran first, the sentence is
   still recoverable: each span remembers the character it replaced.

   Only the unbroken RUN of text nodes and lifted emoji is put back
   together, never the whole element — a lesson row is
   "<b>Chop</b> — Cuts down the <emoji> tree…", and flattening it to reach
   the sentence would take the bold name with it. The run is looked up as
   one string and, on a hit, collapses to a single text node; ui-icons sees
   that change and lifts its emoji again. */
function runs(el){
  let run=[],hit=false;
  const flush=()=>{
    const r=run; run=[];
    if(r.length<2)return;
    let str="";
    for(const k of r)str+=(k.nodeType===3)?k.nodeValue:k.getAttribute("data-e");
    if(!str.trim()||str.length>400)return;
    const out=tr(str,el);
    if(out===null||out===str)return;
    const p=r[0].parentNode; if(!p)return;
    p.replaceChild(document.createTextNode(out),r[0]);
    for(let i=1;i<r.length;i++)if(r[i].parentNode)r[i].parentNode.removeChild(r[i]);
    hit=true;
  };
  for(const k of [...el.childNodes]){
    if(k.nodeType===3){run.push(k);continue;}
    if(k.nodeType===1&&k.classList&&k.classList.contains("ui-emoji")&&
       k.getAttribute("data-e")!==null){run.push(k);continue;}
    flush();
  }
  flush();
  return hit;
}
function walk(node){
  if(node.nodeType===3){
    const p=node.parentNode;
    if(!p||SKIP.has(p.nodeName)||p.closest&&p.closest(SKIP_IN))return;
    const out=tr(node.nodeValue,p);
    /* Only when it actually differs. Assigning nodeValue the value it
       already holds still queues a characterData record, which calls this
       observer, which assigns it again — a microtask loop that never
       yields, so the page freezes. Any entry that translates to itself was
       enough to trigger it; the Language row's "English · עברית" did. */
    if(out!==null&&out!==node.nodeValue)node.nodeValue=rtlLead(out);
    return;
  }
  if(node.nodeType!==1)return;
  if(node.closest&&node.closest(SKIP_IN))return;
  /* Attributes first: a placeholder on an <input> is player-facing even
     though the element's contents are the player's own text and are never
     touched. Skipping the element wholesale left "Ask Byte something…" in
     English. */
  for(const a of ["title","aria-label","placeholder"]){
    const v=node.getAttribute&&node.getAttribute(a);
    if(v){const out=tr(v,node); if(out!==null&&out!==v)node.setAttribute(a,out);}
  }
  if(SKIP.has(node.nodeName))return;
  runs(node);
  for(let c=node.firstChild;c;c=c.nextSibling)walk(c);
}

let mo=null;
function seen(ms){
  for(const m of ms){
    /* a label set AFTER the element arrived — the size button's title
       flips between "Expand" and "Shrink", the market chip gets its
       aria-label when it is first drawn — was never seen: only new nodes
       and changed text were. VoiceOver read it in English (design-audit
       stage 6). Setting the Hebrew value queues one more record, which
       translates to nothing and stops. */
    if(m.type==="attributes"){
      const v=m.target.getAttribute(m.attributeName);
      if(v&&!(m.target.closest&&m.target.closest(SKIP_IN))){
        const out=tr(v,m.target); if(out!==null&&out!==v)m.target.setAttribute(m.attributeName,out);
      }
      continue;
    }
    if(m.type==="characterData")walk(m.target);
    else for(const n of m.addedNodes)walk(n);
    /* The reassembly in runs() only ever ran on an element that arrived
       whole. In the game the common shape is the opposite: an element that
       is already on the page has its textContent replaced, ui-icons.js
       lifts the emoji out of it, and what reaches this observer is a
       handful of loose text nodes and spans — no element to reassemble.
       Offer the parent as well, so a sentence split around its emoji is
       still recognised. */
    const t=m.target;
    if(t&&t.nodeType===1&&!SKIP.has(t.nodeName)&&!(t.closest&&t.closest(SKIP_IN)))
      runs(t);
  }
}
function on(){
  /* lang, and a class — but deliberately NOT dir="rtl". Flipping the page
     moved every button to the other side, which is a bigger change than the
     player asked for when they picked a language: controls they had learned
     the position of swapped over, and every rule written with left/right had
     to be mirrored to match. Hebrew words, same layout. What RTL was doing
     for the text itself is done instead by unicode-bidi:plaintext in the
     stylesheet, per paragraph, without moving anything. */
  document.documentElement.setAttribute("lang","he");
  document.documentElement.classList.add("he");
  walk(document.body);
  if(mo)return;
  mo=new MutationObserver(seen);
  mo.observe(document.body,{childList:true,subtree:true,characterData:true,
    attributes:true,attributeFilter:["title","aria-label","placeholder"]});
}
/* Off is a reload: the English strings were replaced in place, and putting
   them all back by reverse lookup would be guesswork the moment one of them
   is a word that appears in both directions. */
function off(){
  document.documentElement.setAttribute("lang","en");
  document.documentElement.classList.remove("he");
  document.documentElement.removeAttribute("dir");   // older builds set it
  if(mo){mo.disconnect();mo=null;}
}
function i18nApply(){ (typeof lang!=="undefined"&&lang==="he")?on():off(); }

/* confirm(), prompt() and alert() draw outside the page, where the
   observer never looks. Their Hebrew was written — "Delete “{s}”?", the
   warning about the name you sign challenges with — and every one of them
   still came up in English. The message goes through the same dictionary
   on its way out: the exact entry first, because a dialog's own line
   breaks are in it, then the sentence, then line by line. A prompt's
   default value is the player's text and is left alone. */
function trDialog(m){
  if(typeof m!=="string"||!document.documentElement.classList.contains("he"))return m;
  const exact=HE[m]||HE_RAW[m]; if(exact)return rtlLead(exact);
  const whole=tr(m,null); if(whole!==null)return rtlLead(whole);
  if(m.indexOf("\n")<0)return m;
  return m.split("\n").map(l=>{ if(!l.trim())return l;
    const o=tr(l,null); return o!==null?rtlLead(o):l; }).join("\n");
}
const nConfirm=window.confirm.bind(window), nPrompt=window.prompt.bind(window),
      nAlert=window.alert.bind(window);
window.confirm=m=>nConfirm(trDialog(m));
window.prompt=(m,d)=>d===undefined?nPrompt(trDialog(m)):nPrompt(trDialog(m),d);
window.alert=m=>nAlert(trDialog(m));

window.i18nApply=i18nApply;
window.i18nOn=on; window.i18nOff=off;
/* What has been written so far, in Hebrew now and not when this task ends: for
   who measures the words it has just written (wordsNow, academy.js) */
window.i18nNow=()=>{ if(mo)seen(mo.takeRecords()); };
/* for words that leave the page through an API rather than the DOM — the
   text navigator.share hands the system's share sheet (share.js) */
window.ccTr=trDialog;
/* selfMapped() is a guard, not a feature: an entry whose translation is the
   string it translates makes walk() write a node the value it already has,
   which queues a mutation, which calls walk() again. One such entry froze
   the game. The write is guarded now; this reports them anyway, because an
   entry that changes nothing is a mistake in its own right. */
window.CC_I18N={size:Object.keys(HE).length, has:s=>!!HE[String(s).trim()],
  selfMapped:()=>{
    const out=[];
    for(const t of [HE,HE_RAW,HE_T])
      for(const k in t) if(t[k]===k)out.push(k);
    return out;
  }};
})();
