"use strict";
/* =====================================================================
   The workshop: the player makes the building
   ---------------------------------------------------------------------
   The robots bring the wood and the stone; the building itself is made
   here, by whoever plays. It is a web page, like the clothes maker's: each
   part is a box, and a line of HTML or CSS says how it looks. But where the
   clothes maker is a blank page, here the page is written already and ONE
   value of it is missing. Three answers stand under it. A tap puts one in,
   and the part is drawn just as that value would draw it: a roof at 60% is
   too narrow for the walls. The robot says what went wrong, and the plan
   under it shows what was meant. The right one snaps in, and the robot says
   what the word does.

   So nobody can be stuck, nothing can be broken, and every player ends with
   the same building: what a part looks like when it is right is the very
   picture that stands on the map (town-art.js).

   WORKS[building] is its parts in the order they are made:
     p     the part of the picture (CC_TOWN.part)
     n     its name on the row of parts, [en,he]
     c     its class, where that is not p
     code  the lines, the missing value written as a box; "~" makes one faint
     o     the answers, in the order they stand
     ok    which one is right
     at    where the part turns, grows and shrinks from: [x,y] in the picture
     look  what each wrong one looks like: `alt` another picture, `t` a
           transform, `f` how solid, `top` over everything else
     ask   what the robot asks; no: what it says to each wrong one; won: what
           the right one taught
   Words in backticks are code. Every sentence is here in both languages, like
   the Python tab's: i18n.js would translate the code inside it.
   ===================================================================== */
const WORKS={
camp:{done:["The Builders' Camp is ready, just as on the plan! You finished this code yourself.","מחנה הבונים מוכן, ובדיוק לפי התוכנית! את הקוד הזה השלמת בעצמך."],parts:[
  {p:"tent",n:["Tent","אוהל"],code:'<div class="camp">\n  <div class="▢"></div>\n</div>',o:["tree","tent","rock"],ok:1,look:[{alt:"tree"},,{alt:"rock"}],
    ask:["Every box in HTML has a name, its class. Which name puts up a tent?","לכל קופסה ב-HTML יש שם. איזה שם יקים כאן אוהל?"],
    no:[["That name brought a tree. Robots do not sleep in a tree.","השם הזה הביא עץ. רובוטים לא ישנים על עץ."],,["A rock came. It is hard to get inside a rock.","הגיע סלע. קשה להיכנס לתוך סלע."]],
    won:["A tent! The name of a box says what it looks like.","אוהל! השם של הקופסה קובע איך היא נראית."]},
  {p:"tent2",c:"small-tent",n:["Tent 2","אוהל 2"],code:'~<div class="small-tent"></div>\n\n.small-tent {\n  width: 60%;\n  background: ▢;\n}',o:["orange","blue","green"],ok:0,look:[,{alt:"blue"},{alt:"green"}],
    ask:["A small tent beside the big one. Which colour makes them a pair?","אוהל קטן ליד הגדול. איזה צבע יעשה אותם זוג?"],
    no:[,["Blue is nice, but on the plan both tents are the same colour.","כחול זה יפה, אבל בתוכנית שני האוהלים באותו צבע."],["Green gets lost in the grass. The big tent is not green.","ירוק נבלע בתוך הדשא. האוהל הגדול לא ירוק."]],
    won:["Now they are a pair. `background` is the colour that fills a box.","עכשיו הם זוג. `background` הוא הצבע שממלא את הקופסה."]},
  {p:"flag",n:["Flag","דגל"],code:'~<div class="flag"></div>\n\n.flag {\n  position: absolute;\n  top: ▢;\n}',o:["50%","100%","0"],ok:2,look:[{t:"translateY(36%)",top:1},{t:"translateY(76%)",top:1}],
    ask:["The flag goes on the tip of the tent. How far down from the top is that?","הדגל שייך לקצה האוהל. כמה זה למטה מהקצה העליון?"],
    no:[["Half way down. The flag is stuck in the middle of the cloth.","זה חצי הדרך למטה. הדגל תקוע באמצע הבד."],["All the way down. Now the flag is on the ground.","זה עד הסוף למטה. עכשיו הדגל על הרצפה."]],
    won:["On the very top! `top: 0` means no way down at all.","בדיוק למעלה! `top: 0` אומר: אפס מרחק מלמעלה."]},
  {p:"crates",c:"crate",n:["Crates","ארגזים"],code:'~<div class="crate"></div>\n~<div class="crate"></div>\n.crate {\n  background: wood;\n  width: ▢;\n}',o:["5px","20px","60px"],ok:1,at:[17,149],look:[{t:"scale(.3)"},,{t:"scale(2.3)",top:1}],
    ask:["Crates for the tools. Which width fills the line on the plan?","ארגזים לכלים. איזה רוחב ממלא בדיוק את הקו בתוכנית?"],
    no:[["Tiny! Not even one hammer goes in.","זעיר! אפילו פטיש אחד לא נכנס."],,["Huge! It hides half the tent.","ענק! הוא מסתיר חצי אוהל."]],
    won:["A perfect fit. `px` are pixels, the tiny dots of a screen.","מתאים בול! `px` הם פיקסלים, הנקודות הקטנות של המסך."]},
  {p:"fire",n:["Fire","מדורה"],code:'~<div class="fire"></div>\n\n.fire {\n  position: absolute;\n  left: ▢;\n}',o:["0","45%","85%"],ok:2,look:[{t:"translateX(-76%)"},{t:"translateX(-43%)"}],
    ask:["Last, a fire to keep warm. Far from the tents! How far from the left?","ולסיום מדורה. רחוק מהאוהלים! באיזה מרחק מצד שמאל?"],
    no:[["Right on the crates, and they are made of wood!","ממש על הארגזים, והם מעץ!"],["In the doorway of the tent. Nobody can get in.","בדיוק בפתח של האוהל. אי אפשר להיכנס."]],
    won:["Warm and safe. `left` counts from the left, and `85%` is almost all the way.","חם ובטוח. `left` סופר מצד שמאל, ו-`85%` זה כמעט עד הסוף."]}
]},
sawmill:{done:["The Sawmill is ready, just as on the plan! You finished this code yourself.","המנסרה מוכנה, ובדיוק לפי התוכנית! את הקוד הזה השלמת בעצמך."],parts:[
  {p:"walls",n:["Walls","קירות"],code:'~<div class="walls"></div>\n\n.walls {\n  background: wood;\n  height: ▢;\n}',o:["30%","60%","100%"],ok:2,at:[74,150],look:[{t:"scaleY(.3)"},{t:"scaleY(.6)"}],
    ask:["The walls hold up the roof. How high do they go?","הקירות מחזיקים את הגג. עד איזה גובה הם מגיעים?"],
    no:[["Too low. A robot would bump its head.","נמוך מדי. רובוט יקבל מכה בראש."],["Still under the line on the plan. A little more.","עדיין מתחת לקו בתוכנית. עוד קצת."]],
    won:["Up to the line! `100%` is all the height there is.","עד הקו! `100%` הוא כל הגובה שיש."]},
  {p:"roof",n:["Roof","גג"],code:'~<div class="roof"></div>\n\n.roof {\n  background: planks;\n  transform: rotate(▢);\n}',o:["180deg","0deg","90deg"],ok:1,at:[74,43],look:[{t:"rotate(180deg)"},,{t:"rotate(90deg)"}],
    ask:["The roof is ready. How far do we turn it, so the rain runs off?","הגג מוכן. בכמה לסובב אותו, כדי שהגשם יחליק ממנו?"],
    no:[["Upside down! It fills up with rain like a bowl.","הפוך! הוא יתמלא בגשם כמו קערה."],,["It lies on its side. Half the sawmill has no roof.","הוא שוכב על הצד. חצי מנסרה בלי גג."]],
    won:["No turn at all. `0deg` leaves a box just as it is.","בלי לסובב בכלל. `0deg` משאיר את הקופסה כמו שהיא."]},
  {p:"door",n:["Door","דלת"],code:'~<div class="door"></div>\n\n.door {\n  position: absolute;\n  bottom: ▢;\n}',o:["0","20px","60px"],ok:0,look:[,{t:"translateY(-12.2%)"},{t:"translateY(-34%)"}],
    ask:["A door stands on the ground. How high over it is that?","דלת עומדת על הרצפה. כמה זה מעל הרצפה?"],
    no:[,["The door hangs in the air. Robots have no ladder.","הדלת באוויר. לרובוטים אין סולם."],["Now it opens straight onto the roof!","עכשיו היא נפתחת ישר לגג!"]],
    won:["On the ground. `bottom: 0` means nothing between it and the floor.","על הרצפה. `bottom: 0` אומר: אפס מרחק מלמטה."]},
  {p:"windows",n:["Windows","חלונות"],code:'<div class="windows">\n~  <div class="window"></div>\n~  <div class="window"></div>\n</div>\n.windows { gap: ▢; }',o:["0","20px","60px"],ok:2,look:[{alt:"win0"},{alt:"win20"}],
    ask:["Two windows, one on each side of the door. How much room between them?","שני חלונות, אחד בכל צד של הדלת. כמה רווח ביניהם?"],
    no:[["They are stuck together, right on the door.","הם דבוקים זה לזה, ממש על הדלת."],["There is some room, but they still cover the door.","יש קצת רווח, אבל הם עדיין מכסים את הדלת."]],
    won:["One on each side! `gap` is the room between boxes.","אחד בכל צד! `gap` הוא הרווח בין הקופסאות."]},
  {p:"saw",n:["Saw","מסור"],code:'~<div class="saw"></div>\n\n.saw {\n  background: metal;\n  border-radius: ▢;\n}',o:["0","50%","20%"],ok:1,look:[{alt:"saw0"},,{alt:"saw20"}],
    ask:["The big blade has to spin. How much do we round its corners?","המסור הגדול צריך להסתובב. כמה לעגל לו את הפינות?"],
    no:[["A square blade. It jumps and does not cut.","מסור מרובע. הוא קופץ ולא חותך."],,["The corners are softer, but it is still a square.","הפינות רכות יותר, אבל זה עדיין ריבוע."]],
    won:["A circle! `border-radius: 50%` makes a square round.","עיגול! `border-radius: 50%` הופך ריבוע לעיגול."]}
]},
charger:{done:["The Charging Station is ready, just as on the plan! You finished this code yourself.","תחנת הטעינה מוכנה, ובדיוק לפי התוכנית! את הקוד הזה השלמת בעצמך."],parts:[
  {p:"hall",n:["Hall","אולם"],code:'~<div class="hall"></div>\n\n.hall {\n  background: steel;\n  opacity: ▢;\n}',o:["0.1","0.5","1"],ok:2,look:[{f:.14},{f:.5}],
    ask:["A strong hall for the chargers. How solid should it be?","אולם חזק לעמדות הטעינה. כמה הוא צריך להיות אטום?"],
    no:[["A ghost hall! You can hardly see it.","אולם רפאים! כמעט לא רואים אותו."],["Half of it is air. It looks like fog.","הוא חצי שקוף. זה נראה כמו ערפל."]],
    won:["Good and solid. `opacity: 1` is full, and `0` cannot be seen at all.","עכשיו רואים אותו היטב. `opacity: 1` זה מלא, ו-`0` זה שקוף לגמרי."]},
  {p:"battery",n:["Battery","סוללה"],code:'<div class="battery">\n~  <div class="power"></div>\n</div>\n.battery { padding: ▢; }',o:["0","8px","24px"],ok:1,look:[{alt:"pad0"},,{alt:"pad24"}],
    ask:["The green power sits inside the battery. How much space round it?","האנרגיה הירוקה נמצאת בתוך הסוללה. כמה רווח סביבה?"],
    no:[["The power touches the sides and leaks out!","האנרגיה נוגעת בדפנות ודולפת החוצה!"],,["So much space that hardly any power fits in.","יש כל כך הרבה רווח, שכמעט לא נשאר מקום לאנרגיה."]],
    won:["Just right. `padding` is the space inside a box, round what it holds.","בדיוק. `padding` הוא הרווח בתוך הקופסה, סביב מה שיש בה."]},
  {p:"door",n:["Door","דלת"],code:'~<div class="door"></div>\n\n.door {\n  width: 40px;\n  margin: ▢;\n}',o:["0","0 auto","0 0 0 auto"],ok:1,look:[{t:"translateX(-29.8%)"},,{t:"translateX(29.8%)"}],
    ask:["The door goes in the middle. Which `margin` puts it there?","הדלת שייכת לאמצע. איזה `margin` ישים אותה שם?"],
    no:[["No space at all, so the door stays on the left.","אין רווח, אז הדלת נשארת בצד שמאל."],,["All the space is on the left, so it pushed the door to the right.","כל הרווח משמאל, אז הוא דחף את הדלת ימינה."]],
    won:["In the middle! `auto` shares the space equally on both sides.","באמצע! `auto` מחלק את הרווח שווה בשווה בין הצדדים."]},
  {p:"posts",n:["Posts","עמדות"],code:'<div class="posts">\n~  <div class="post"></div>\n~  <div class="post"></div>\n</div>\n.posts { display: ▢; }',o:["flex","block","none"],ok:0,look:[,{alt:"block"},{f:0}],
    ask:["Two charging posts, side by side. Which word puts them in a row?","שתי עמדות טעינה, זו לצד זו. איזו מילה מסדרת אותן בשורה?"],
    no:[,["One on top of the other. `block` starts a new line every time.","אחת מעל השנייה. `block` מתחיל שורה חדשה בכל פעם."],["They are gone! `none` means: do not show.","הן נעלמו! `none` אומר: לא להציג."]],
    won:["Side by side! `flex` puts boxes in a row.","זו לצד זו! `flex` מסדר קופסאות בשורה."]},
  {p:"cables",c:"cable",n:["Cables","כבלים"],code:'~<div class="cable"></div>\n\n.cable {\n  border-color: navy;\n  border-width: ▢;\n}',o:["1px","4px","20px"],ok:1,look:[{alt:"thin"},,{alt:"fat"}],
    ask:["Now the cables. How thick is a good cable?","עכשיו הכבלים. מה העובי של כבל טוב?"],
    no:[["Thin as a hair. It would snap at once.","דק כמו שערה. הוא ייקרע מיד."],,["Fat as a snake! No robot can lift it.","עבה כמו נחש! אף רובוט לא יצליח להרים אותו."]],
    won:["Strong and light. `border-width` is how thick a line is.","חזק וקל. `border-width` הוא העובי של הקו."]}
]},
forge:{done:["The Forge is ready, just as on the plan! You finished this code yourself.","הנפחייה מוכנה, ובדיוק לפי התוכנית! את הקוד הזה השלמת בעצמך."],parts:[
  {p:"walls",n:["Walls","קירות"],code:'~<div class="walls"></div>\n\n.walls {\n  width: 140px;\n  background: url(▢.png);\n}',o:["paper","stone","wood"],ok:1,look:[{alt:"paper"},,{alt:"wood"}],
    ask:["There is fire in a forge all day. What are its walls made of?","בנפחייה בוערת אש כל היום. ממה יהיו הקירות?"],
    no:[["Paper! One spark and there are no walls.","נייר! ניצוץ אחד, ואין יותר קירות."],,["Wood burns too. We need something that does not.","גם עץ נשרף. צריך משהו שלא נשרף."]],
    won:["Stone does not burn. `url` is the picture that fills the box.","אבן לא נשרפת. `url` הוא התמונה שממלאת את הקופסה."]},
  {p:"chimney",n:["Chimney","ארובה"],code:'~<div class="chimney"></div>\n\n.chimney {\n  background: stone;\n  height: ▢;\n}',o:["20px","40px","70px"],ok:2,at:[129,80],look:[{t:"scaleY(.3)"},{t:"scaleY(.58)"}],
    ask:["The smoke has to go out over the roof. How tall is the chimney?","העשן צריך לצאת מעל הגג. מה הגובה של הארובה?"],
    no:[["The smoke stays inside. The robots are coughing!","העשן נשאר בפנים. הרובוטים משתעלים!"],["Almost. It still ends under the line.","כמעט. היא עדיין נגמרת מתחת לקו."]],
    won:["The smoke goes up and away. `height` is how tall a box is.","העשן עולה החוצה. `height` הוא הגובה של הקופסה."]},
  {p:"roof",n:["Roof","גג"],code:'~<div class="roof"></div>\n\n.roof {\n  background: slate;\n  width: ▢;\n}',o:["60%","80%","100%"],ok:2,at:[84,80],look:[{t:"scaleX(.62)"},{t:"scaleX(.8)"}],
    ask:["Time for the roof. Which width covers all the walls?","הגיע הזמן לגג. איזה רוחב מכסה את כל הקירות?"],
    no:[["The roof is too narrow, and the walls will get wet in the rain.","הגג צר מדי, והקירות יירטבו בגשם."],["Wider, but the corners are still out in the rain.","יותר רחב, אבל הפינות עדיין בגשם."]],
    won:["All covered! `width: 100%` is the whole width.","הכול מכוסה! `width: 100%` הוא כל הרוחב."]},
  {p:"door",n:["Door","דלת"],code:'~<div class="door"></div>\n\n.door {\n  width: 72px;\n  border-radius: ▢;\n}',o:["50% 50% 0 0","0","10px"],ok:0,look:[,{alt:"square"},{alt:"soft"}],
    ask:["The doorway is round at the top and straight at the bottom. Which corners are round?","הפתח עגול למעלה וישר למטה. אילו פינות לעגל?"],
    no:[,["Sharp corners. There is no arch at all.","הפינות חדות. אין כאן קשת."],["A little round, but it is not an arch yet.","קצת עגול, אבל זו עוד לא קשת."]],
    won:["An arch! There is a number for each corner, and the top two come first.","קשת! יש מספר לכל פינה, ושתי העליונות באות קודם."]},
  {p:"windows",n:["Windows","חלונות"],code:'<div class="windows">\n~  <div class="window"></div>\n~  <div class="window"></div>\n</div>\n.windows { justify-content:\n  ▢; }',o:["start","center","space-between"],ok:2,look:[{alt:"start"},{alt:"center"}],
    ask:["Two windows, one at each end of the wall. Which word does that?","שני חלונות, אחד בכל קצה של הקיר. איזו מילה עושה את זה?"],
    no:[["Both windows went to the same side.","שני החלונות נצמדו לאותו צד."],["Both are in the middle, right over the door.","שניהם באמצע, ממש על הפתח."]],
    won:["One at each end! `space-between` puts all the room between them.","אחד בכל קצה! `space-between` שם את כל הרווח ביניהם."]},
  {p:"fire",n:["Fire","אש"],code:'~<div class="fire"></div>\n\n.fire {\n  background: orange;\n  transform: scale(▢);\n}',o:["0.3","1","1.8"],ok:1,at:[84,150],look:[{t:"scale(.3)"},,{t:"scale(1.8)"}],
    ask:["And now, the fire! How big should it be?","ועכשיו האש! באיזה גודל היא תהיה?"],
    no:[["That is a candle. Iron does not melt on a candle.","זה נר. ברזל לא נמס על נר."],,["Too much! It is coming out of the door.","יותר מדי! היא יוצאת מהפתח."]],
    won:["A good strong fire. `scale(1)` is the real size.","אש טובה וחזקה. `scale(1)` הוא הגודל האמיתי."]}
]},
factory:{done:["The Robot Factory is ready, just as on the plan! You finished this code yourself.","מפעל הרובוטים מוכן, ובדיוק לפי התוכנית! את הקוד הזה השלמת בעצמך."],parts:[
  {p:"walls",n:["Walls","קירות"],code:'~<div class="walls"></div>\n\n.walls {\n  height: 80px;\n  aspect-ratio: ▢;\n}',o:["1 / 2","1 / 1","2 / 1"],ok:2,at:[84,150],look:[{t:"scaleX(.25)"},{t:"scaleX(.49)"}],
    ask:["The factory is twice as wide as it is tall. Which ratio is that?","הרוחב של המפעל הוא פי שניים מהגובה. איזה יחס זה?"],
    no:[["Twice as tall as it is wide. That is a tower.","הגובה הוא פי שניים מהרוחב. זה מגדל."],["The same both ways. That is a square.","הרוחב והגובה שווים. זה ריבוע."]],
    won:["Long and low. First comes the width, then the height.","ארוך ונמוך. קודם בא הרוחב, ואחריו הגובה."]},
  {p:"roof",n:["Roof","גג"],code:'~<div class="roof"></div>\n\n.roof {\n  background: url(tooth.png);\n  background-repeat: ▢;\n}',o:["no-repeat","repeat-x","repeat-y"],ok:1,look:[{alt:"one"},,{alt:"down"}],
    ask:["The roof is one glass tooth again and again, side by side. How does it repeat?","הגג הוא שן זכוכית אחת, שוב ושוב לרוחב. איך היא חוזרת?"],
    no:[["One tooth, once. Most of the factory has no roof.","שן אחת בלבד. רוב המפעל בלי גג."],,["It repeats upwards. That is a ladder.","היא חוזרת כלפי מעלה. זה סולם."]],
    won:["Like a loop! `repeat-x` draws it again and again along the row.","כמו לולאה! `repeat-x` מצייר אותה שוב ושוב לאורך השורה."]},
  {p:"chimney",n:["Chimney","ארובה"],code:'~<div class="chimney"></div>\n\n.chimney {\n  position: absolute;\n  right: ▢;\n}',o:["10%","50%","90%"],ok:0,look:[,{t:"translateX(-32%)"},{t:"translateX(-68%)"}],
    ask:["The chimney stands near the right side. How far from it?","הארובה עומדת קרוב לצד ימין. באיזה מרחק ממנו?"],
    no:[,["That is the middle, behind the glass teeth.","זה האמצע, מאחורי שיני הזכוכית."],["Almost at the other end. On the plan it is on the right.","כמעט בקצה השני. בתוכנית היא בצד ימין."]],
    won:["Close to the side. `right` counts from the right.","קרוב לצד. `right` סופר מצד ימין."]},
  {p:"line",c:"robots",n:["Robots","רובוטים"],code:'~<div class="robots"></div>\n\n.robots {\n  background: glass;\n  filter: ▢;\n}',o:["grayscale(1)","invert(1)","none"],ok:2,look:[{alt:"gray"},{alt:"invert"}],
    ask:["New robots, fresh from the line. Which filter keeps their colours?","רובוטים חדשים בדרך החוצה. איזה פילטר שומר על הצבעים שלהם?"],
    no:[["All gray! Nobody can tell who is who.","הכול אפור! אי אפשר לדעת מי זה מי."],["Every colour turned into its opposite!","כל צבע התחלף בצבע ההפוך לו!"]],
    won:["Their real colours. `none` means no filter at all.","הצבעים האמיתיים. `none` אומר: בלי פילטר בכלל."]},
  {p:"gate",n:["Gate","שער"],code:'~<div class="gate"></div>\n\n.front {\n  display: flex;\n  align-items: ▢;\n}',o:["start","end","center"],ok:1,look:[{t:"translateY(-12%)"},,{t:"translateY(-6%)"}],
    ask:["Robots roll out through the gate, so it touches the ground. Where in the wall is that?","רובוטים יוצאים מהשער, אז הוא נוגע ברצפה. איפה זה בקיר?"],
    no:[["Up at the top. The robots would fall out!","למעלה. הרובוטים ייפלו החוצה!"],,["In the middle. There is still a step under it.","באמצע. עדיין יש מדרגה מתחתיו."]],
    won:["On the ground! `start` is the top, and `end` is the bottom.","על הרצפה! `start` זה למעלה, ו-`end` זה למטה."]}
]},
hall:{done:["The Town Hall is ready, just as on the plan! You finished this code yourself.","בניין העירייה מוכן, ובדיוק לפי התוכנית! את הקוד הזה השלמת בעצמך."],parts:[
  {p:"steps",n:["Steps","מדרגות"],code:'<div class="steps">\n~  <div class="step"></div>\n~  <div class="step"></div>\n~  <div class="step"></div>\n</div>\n.steps { flex-direction:\n  ▢; }',o:["row","column","row-reverse"],ok:1,look:[{alt:"row"},,{alt:"rowback"}],
    ask:["Three steps, one on top of the other. Which direction is that?","שלוש מדרגות, אחת על השנייה. איזה כיוון זה?"],
    no:[["They lie in a row. You walk along them, not up.","הן מונחות בשורה. הולכים עליהן, ולא עולים."],,["Still a row, only from the other side.","זו עדיין שורה, רק מהצד השני."]],
    won:["Steps! `column` puts boxes one above the other.","מדרגות! `column` שם קופסאות אחת מעל השנייה."]},
  {p:"columns",n:["Columns","עמודים"],more:["walls"],code:'~<div class="columns"></div>\n.columns {\n  display: grid;\n  grid-template-columns:\n    repeat(▢, 1fr);\n}',o:["2","3","4"],ok:2,look:[{alt:"two"},{alt:"three"}],
    ask:["Count the columns on the plan. How many times do we repeat?","כמה עמודים יש בתוכנית? סופרים, וזה המספר שחסר."],
    no:[["Two. The roof is too heavy for two.","שניים. הגג כבד מדי לשניים."],["Three, and one stands where the door goes.","שלושה, ואחד מהם עומד במקום של הדלת."]],
    won:["Four strong columns! `repeat` is a loop: the same thing, four times.","ארבעה עמודים חזקים! `repeat` הוא לולאה: אותו דבר, ארבע פעמים."]},
  {p:"roof",n:["Roof","גג"],code:'~<div class="roof"></div>\n\n.roof {\n  width: 100%;\n  background: ▢;\n}',o:["#e0505a","#56d36d","#3f8fe0"],ok:0,look:[,{alt:"green"},{alt:"blue"}],
    ask:["The roof is red. A colour code is three pairs: red, green, blue. Which one is red?","הגג אדום. בקוד של צבע יש שלושה זוגות: אדום, ירוק, כחול. איזה קוד אדום?"],
    no:[,["That is green: the middle pair, `d3`, is the biggest.","זה ירוק: הזוג האמצעי, `d3`, הוא הכי גדול."],["That is blue: the last pair, `e0`, is the biggest.","זה כחול: הזוג האחרון, `e0`, הוא הכי גדול."]],
    won:["Red! The first pair, `e0`, is the biggest.","אדום! הזוג הראשון, `e0`, הוא הכי גדול."]},
  {p:"tower",n:["Tower","מגדל"],code:'~<div class="tower"></div>\n\n.tower {\n  height: 90px;\n  z-index: ▢;\n}',o:["1","-1","99"],ok:1,look:[{alt:"front",top:1},,{alt:"front",top:1}],
    ask:["The clock tower stands behind the roof. Which number sends it to the back?","מגדל השעון עומד מאחורי הגג. איזה מספר שולח אותו לאחור?"],
    no:[["One step to the front. The tower covers the roof.","צעד אחד קדימה. המגדל מכסה את הגג."],,["All the way to the front! A big number is closer to you.","הכי קדימה שיש! מספר גדול הוא קרוב יותר."]],
    won:["Behind the roof. Less than zero is behind all the rest.","מאחורי הגג. פחות מאפס זה מאחורי כולם."]},
  {p:"door",n:["Door","דלת"],code:'~<div class="door"></div>\n\n~.window-1 { order: 1; }\n.door     { order: ▢; }\n~.window-2 { order: 3; }',o:["0","2","4"],ok:1,look:[{alt:"first"},,{alt:"last"}],
    ask:["A window, the door, a window. What is the door's place in the line?","חלון, דלת, חלון. מה המקום של הדלת בתור?"],
    no:[["First in the line, before both windows.","ראשונה בתור, לפני שני החלונות."],,["Last in the line, after both windows.","אחרונה בתור, אחרי שני החלונות."]],
    won:["Between 1 and 3! `order` is a box's place in the line.","בין 1 ל-3! `order` הוא המקום של הקופסה בתור."]},
  {p:"bushes",c:"bushes",n:["Bushes","שיחים"],code:'<div class="bushes">\n~  <div class="bush"></div>\n~  <div class="bush"></div>\n</div>\n.bushes { justify-content:\n  ▢; }',o:["center","space-between","end"],ok:1,look:[{alt:"center"},,{alt:"end"}],
    ask:["Two bushes, one on each side of the steps. You know this word from the Forge!","שני שיחים, אחד בכל צד של המדרגות. את המילה הזאת פגשנו בנפחייה!"],
    no:[["Both in the middle. They block the door.","שניהם באמצע. הם חוסמים את הדלת."],,["Both on one side, and the other side is empty.","שניהם בצד אחד, והצד השני ריק."]],
    won:["One on each side. The same word, and it works here too!","אחד בכל צד. אותה מילה, והיא עובדת גם כאן!"]}
]}
};
const WK_TXT={
  part:["Part {0} of {1}","חלק {0} מתוך {1}"], ready:["Ready","הכול מוכן"],
  next:["Next part","לחלק הבא"], see:["See the building","לראות את הבניין"], put:["Put it on the map","להעמיד על המפה"],
  code:["The code","הקוד"], pick:["The missing value","הערך החסר"]
};

/* how many parts a building has: 0 for one that is not made here */
function workParts(id){ return WORKS[id]?WORKS[id].parts.length:0; }

(function(){
let S=null;                     // {id,i: the part being made,pick: the answer in it,ok}
const E=n=>$("wk"+n);
const open=()=>{ const s=$("works"); return !!s&&s.classList.contains("open"); };
const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
/* a sentence with `code` in it. The code keeps its own direction. */
const say=s=>esc(s).replace(/`([^`]+)`/g,'<code dir="ltr">$1</code>');

/* ---------------- the code, coloured ---------------- */
const WORD=/(<\/?div)|(class)(?==)|("[^"]*")|(>)|(\.[\w-]+)(?=\s*\{)|([a-z-]+)(?=:)|(▢)/g;
const KIND=["t","a","s","t","c","a"];
function paint(line){
  let h="", at=0;
  line.replace(WORD,(m,...g)=>{
    const i=g.findIndex(x=>x!=null), p=g[7];
    h+=esc(line.slice(at,p)); at=p+m.length;
    h+=i===6?"▢":'<i class="'+KIND[i]+'">'+esc(m)+"</i>";
    return m;
  });
  return h+esc(line.slice(at));
}
function codeHTML(src,val,cls){
  return src.split("\n").map(l=>{
    const dim=l[0]==="~";
    return (dim?'<span class="dim">':"")+paint(dim?l.slice(1):l)+(dim?"</span>":"");
  }).join("\n").replace("▢",'<b class="v '+cls+'">'+esc(val)+"</b>");
}
/* the whole of it, at the end: every box by its name */
function pageHTML(id){
  return '<div class="'+id+'">\n'+WORKS[id].parts.map(q=>'  <div class="'+(q.c||q.p)+'"></div>').join("\n")+"\n</div>";
}

/* ---------------- the picture ----------------
   One <svg> a part, one over the other. Each stands in a box of its own, and
   the box is what is moved, turned, and lit: Safari does not do that to the
   inside of an <svg>. */
const svg=body=>'<svg viewBox="0 0 168 164" aria-hidden="true">'+body+"</svg>";
function stage(){
  const id=S.id, P=WORKS[id].parts, fin=S.i>=P.length, h=[];
  h.push('<div class="wk-plan">'+svg(fin?"":P.map((q,i)=>i>S.i?'<path d="'+CC_TOWN.plan(id,q.p)+'"/>':"").join(""))+"</div>");
  const up={}; P.forEach((q,i)=>{ if(i<S.i){up[q.p]=1;for(const m of q.more||[])up[m]=1;} });
  for(const p of CC_TOWN.parts(id)){
    const st=P.findIndex(q=>q.p===p||(q.more||[]).includes(p));
    if(!fin&&st<0)continue;
    h.push('<div class="wk-p" data-p="'+p+'"'+(fin||up[p]?"":" hidden")+">"+svg(CC_TOWN.part(id,p))+"</div>");
  }
  if(!fin)h.push('<div class="wk-plan now" id="wkNow">'+svg('<path d="'+CC_TOWN.plan(id,P[S.i].p)+'"/>')+"</div>");
  E("Bd").innerHTML=h.join("");
  E("St").classList.toggle("fin",fin);
}
/* the part as the answer that was tapped draws it */
function show(){
  const q=WORKS[S.id].parts[S.i], k=S.pick, el=E("Bd").querySelector('[data-p="'+q.p+'"]'); if(!el)return;
  const L=S.ok?{}:(q.look[k]||{}), was=el.hidden, pic=L.alt||"";
  for(const m of q.more||[]){ const e=E("Bd").querySelector('[data-p="'+m+'"]'); if(e)e.hidden=false; }
  el.hidden=false;
  if((el.dataset.alt||"")!==pic){ el.innerHTML=svg(pic?CC_TOWN.alt(S.id,pic):CC_TOWN.part(S.id,q.p)); el.dataset.alt=pic; }
  if(q.at)el.style.transformOrigin=(q.at[0]/1.68)+"% "+(q.at[1]/1.64)+"%";
  el.style.transform=L.t||""; el.style.opacity=L.f==null?"":L.f;
  el.classList.toggle("top",!!L.top);
  el.classList.toggle("off",!S.ok);
  if(was||S.ok||pic){ el.classList.remove("in"); void el.offsetWidth; el.classList.add("in"); }
  E("Now").classList.toggle("met",S.ok);
}

/* ---------------- the page ---------------- */
function draw(){
  const id=S.id, P=WORKS[id].parts, n=P.length, fin=S.i>=n, q=P[S.i];
  E("T").textContent=twL(TOWN_SAY[id].name);
  E("Sub").textContent=fin?twL(WK_TXT.ready):twL(WK_TXT.part).replace("{0}",S.i+1).replace("{1}",n);
  E("Pcs").innerHTML=P.map((x,i)=>{
    const ok=i<S.i||(i===S.i&&S.ok);
    return '<span class="'+(ok?"ok":i===S.i?"now":"")+'">'+(ok?'<svg viewBox="0 0 12 12"><path d="M2.5 6.5L5 9L9.7 3.5"/></svg>':"")+"<em>"+esc(twL(x.n))+"</em></span>";
  }).join("");
  stage();
  /* code, in a page of any language: VoiceOver says it in an English voice */
  E("Ans").innerHTML=fin?"":q.o.map((o,k)=>'<button type="button" lang="en" class="wk-a'+(o.length>8?" long":"")+'" data-k="'+k+'" aria-pressed="false">'+esc(o)+"</button>").join("");
  E("Ans").hidden=fin; E("Go").hidden=!fin;
  E("Go").textContent=twL(fin?WK_TXT.put:WK_TXT.next);
  E("Code").classList.toggle("all",fin);
  E("Code").classList.toggle("l7",!fin&&q.code.split("\n").length>6);
  words();
}
function words(){
  const P=WORKS[S.id].parts, fin=S.i>=P.length, q=P[S.i];
  E("Say").innerHTML=say(twL(fin?WORKS[S.id].done:S.ok?q.won:S.pick==null?q.ask:q.no[S.pick]));
  E("Code").innerHTML=fin?codeHTML(pageHTML(S.id),"",""):codeHTML(q.code,S.pick==null?"?":q.o[S.pick],S.ok?"ok":S.pick==null?"q":"");
}
function pick(k){
  const P=WORKS[S.id].parts, q=P[S.i]; if(!q||S.ok||k===S.pick)return;
  S.pick=k; S.ok=k===q.ok; S.t0=performance.now();
  for(const b of E("Ans").children){ const on=+b.dataset.k===k; b.classList.toggle("on",on); b.setAttribute("aria-pressed",on?"true":"false"); }
  show(); words();
  if(!S.ok){ if(typeof sfx==="function")sfx("miss"); if(typeof ccFeel==="function")ccFeel("error"); return; }
  const v=villageState(); v.mk=Math.max(v.mk|0,S.i+1);
  if(typeof saveSoon==="function")saveSoon();
  if(typeof sfx==="function"){sfx("brick");sfx("star",{at:.12,up:Math.min(9,S.i*2)});}
  if(typeof ccFeel==="function")ccFeel("success");
  const c=E("Pcs").children[S.i];
  c.className="ok"; c.insertAdjacentHTML("afterbegin",'<svg viewBox="0 0 12 12"><path d="M2.5 6.5L5 9L9.7 3.5"/></svg>');
  E("Ans").hidden=true; E("Go").hidden=false;
  E("Go").textContent=twL(S.i+1<P.length?WK_TXT.next:WK_TXT.see);
  E("Go").focus({preventScroll:true});       // the answer that had it is gone
}
function next(){
  const P=WORKS[S.id].parts;
  if(S.i>=P.length){ const id=S.id; shut(); townPlace("new",id); return; }
  if(!S.ok)return;
  S.i++; S.pick=null; S.ok=false; S.t0=performance.now();
  draw();
  (S.i>=P.length?E("Go"):E("Ans").children[0]).focus({preventScroll:true});
  if(S.i>=P.length){ if(typeof sfx==="function")sfx("done"); if(typeof ccFeel==="function")ccFeel("success"); }
  else if(typeof sfx==="function")sfx("on");
}

/* ---------------- the robot that says it ---------------- */
function bot(){
  const cv=E("Bot"), R=window.CC_RIG; if(!cv||!R)return;
  const d=Math.min(3,window.devicePixelRatio||1), W=60, H=92, g=cv.getContext("2d");   // room over its head to jump
  cv.width=W*d; cv.height=H*d;
  let calm=false; try{calm=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(_){}
  const r=robots[selRobot]||robots[0], t0=performance.now();
  const col=r?safeColor(r.color):"#ffb830", wear=r?{hat:r.hat,outfit:r.outfit,shoes:r.shoes}:{};
  let last=-1;
  const frame=now=>{
    if(!S||!open()){S=null;return;}
    const fin=S.i>=WORKS[S.id].parts.length, t=now-t0, a=now-S.t0;
    const mood=fin||S.ok?"yes":S.pick==null?"ask":"no", key=S.i+mood+S.pick;
    if(!calm||key!==last){
      last=key;
      const P=mood==="yes"&&(a<1500||calm)?R.pose("celebrate",calm?0:a/1500,t,{fs:0}):R.pose("idle",0,calm?0:t,{fs:0});
      P.expr=mood==="yes"?"happy":mood==="no"?"think":P.expr;
      g.setTransform(d,0,0,d,0,0); g.clearRect(0,0,W,H);
      R.drawStill(g,30,H-7,.6,-.4,col,P,{t:calm?0:t,kind:r?r.kind:"robo",wear,glow:false});
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/* the sheet comes in the place of whatever page was open, in the same task
   (nav.js, swap) */
window.workOpen=function(id){
  if(!WORKS[id]||!$("works"))return false;
  if(typeof mgState!=="undefined"&&mgState)return false;
  S={id,i:Math.min(villageState().mk|0,workParts(id)),pick:null,ok:false,t0:performance.now()};
  E("Ans").setAttribute("aria-label",twL(WK_TXT.pick));
  draw();
  document.querySelectorAll(".sheet.open").forEach(e=>e.classList.remove("open"));
  const sh=$("shopWrap"); if(sh)sh.classList.remove("open");
  $("works").classList.add("open");
  CC_TOWN.pic(id); CC_TOWN.shade(id);   // ready by the time its place is chosen
  if(typeof sfx==="function")sfx("open");
  bot();
  return true;
};
function shut(){ $("works").classList.remove("open"); }
/* what the suite reads */
window.CC_WORK={get at(){return S&&{id:S.id,i:S.i,pick:S.pick,ok:S.ok};},paint:codeHTML,say};

const w=$("works");
if(w){
  E("Ans").addEventListener("click",e=>{ const b=e.target.closest("[data-k]"); if(b&&S)pick(+b.dataset.k); });
  E("Go").addEventListener("click",()=>{ if(S)next(); });
}
})();
