"use strict";
/* ---------------- mentor ---------------- */
const IDEAS=[
  "🌲 Wood farm: Forever → Face Nearest tree → If tree ahead: Collect, else Move. Watch it harvest forever!",
  "🚚 Delivery bot: one robot drops wood in a line, a second robot collects it and carries it to the market. A supply chain!",
  "🌉 Bridge builder: collect 10 stone, walk to a river, and use Build → bridge to cross into new lands!",
  "🌱 Tree planter: Repeat 5 → Build sapling → Move. Plant a forest, then harvest it later — renewable resources!",
  "💎 Crystal hunter: crystals hide in rocky mountains and sell for 15 🪙 each. Program an expedition!",
  "🏭 Full factory: harvester bot fills its bag → Go Home → face the chest → Drop → back to work. Sell the chest storage in the shop!",
  "🤖 Robot fleet: buy more robots and give each one a different job — miner, lumberjack, courier, seller.",
  "♾️ The dream: a program you never have to touch again. Coins roll in while you just watch your world work!",
  "🧮 Counter bot: Set c = 0 → Forever → Collect → Change c by 1 → Say c. Watch it count its harvest out loud!",
  "🗺️ Treasure hunter: 🎁 chests hide far from home. Program a robot with Face Nearest + If blocked → Turn, and go exploring!",
];
const BRAIN=[
  /* first, so "build site" is not taken for the 🔨 Build block */
  {k:["village","build site","town hall","sawmill","forge","factory","כפר","אתר בנייה","אתר הבנייה","עירייה","מנסרה","נפחייה","מפעל"],a:"🏘️ The Robot Village is the big goal after your journey: six buildings — a Builders' Camp, a Sawmill, a Charging Station, a Forge, a Robot Factory and a Town Hall.\n\nOne 🏗️ build site stands in your world at a time. Send robots there with 🚶 Walk To 🏗️ and ⤵️ Drop — the site takes what it still needs. Every building gives your fleet a new power. Tap 🏘️ Robot Village in the Me tab to see the plan!"},
  {k:["album","photo","picture","drawing","אלבום","תמונה","תמונות","ציור"],a:"🖼️ The people of your town order drawings, and you write the program that builds them. Ten of them stand in the town at a time. When one more is up, the oldest moves into your album: Me ▸ Album.\n\nTap a photo there to turn it over. Any of them can go back to the town, for free, and stays as long as you like."},
  {k:["move","moving","stuck","walk","זז","זוז","לזוז","תקוע","נתקע","הולך","ללכת"],a:"In the world you don't count steps — you name a destination. Add 🚶 Walk To and pick what to walk to (🌳 tree, 🪨 rock, 🏪 market…). Your robot finds its own way around whatever is in between, and arrives FACING it, so a ✋ Collect or 🪓 Chop right after just works.\n\nIf it's not moving, check:\n1️⃣ Did you press ▶ Run?\n2️⃣ Is there any of that thing left on the map?\n3️⃣ Does the program have blocks in it?"},
  {k:["loop","repeat","forever","לולא","חזור","חוזר","לתמיד"],a:"Loops repeat actions so YOU don't have to! 🔁\n\n• Repeat 5 → runs its inside blocks 5 times\n• Forever ♾️ → runs them until you press Stop — perfect for automation!\n\nIn Python it looks like:\nfor i in range(5):\n    robot.move()\n\nTap a loop block, then tap other blocks — they go INSIDE it."},
  {k:["if","condition","logic","decide","תנאי","לוגיק","להחליט","מחליט","בלוק אם","בלוקי אם"," אם?"," אם "],a:"❓ If blocks let robots make decisions!\n\nExample: If tree ahead → Collect. Otherwise the robot skips it.\n\nCombine with Forever for smart bots:\n♾️ Forever\n  ❓ If tree ahead → ✋ Collect\n  ⬆️ Move\n\nThat robot harvests every tree it walks past!"},
  {k:["coin","money","sell","earn","market","buy","מטבע","כסף","למכור","מוכר","מכיר","להרוויח","מרוויח","שוק","לקנות","קונה"],a:"💰 Earning coins:\n1️⃣ Collect resources (wood 2🪙, stone 3🪙, iron 6🪙, crystal 15🪙)\n2️⃣ Walk your robot next to the market 🏪 (near your home)\n3️⃣ Face it and use ⤵️ Drop — or the 💰 Sell All smart block\n\nSpend coins in the 🛒 shop on robots and upgrades!"},
  {k:["collect","chop","mine","wood","tree","resource","לאסוף","אוסף","איסוף","עץ","עצים","חומר","משאב"],a:"✋ Collect grabs whatever is directly in FRONT of your robot: full-grown trees 🌳 → wood, rocks 🪨 → stone, ⛓️ iron, 💎 crystal.\n\nFace the thing first (turn blocks), and make sure your bag isn't full — check 🎒 at the top!"},
  {k:["build","bridge","chest","sapling","plant","לבנות","בונה","בונים","בנייה","גשר","תיבה","שתיל","לשתול"],a:"🔨 Build creates things on the tile ahead:\n• 🌱 Sapling (1 wood) — grows into a tree. Renewable farming!\n• 🌉 Bridge (2 stone) — cross water into new lands!\n• 📦 Chest (5 wood) — Drop while facing a chest to store items, then sell storage in the shop."},
  {k:["python","code","real","text","פייתון","קוד","טקסט"],a:"🐍 Tap the Python tab in the editor! Every block you place is shown as real Python code — the same language used at NASA, Google and in AI.\n\nAnd you can type it: write robot.move() there and its block appears. Make a mistake and the line tells you how to fix it."},
  {k:["fast","faster","speed","slow","optimi","מהר","מהיר","איטי","לאט","אופטימ"],a:"🚀 Ways to go faster:\n1️⃣ Buy Speed Boost in the shop\n2️⃣ Write smarter code — 🧭 Face Nearest beats wandering randomly\n3️⃣ Bigger bag = fewer trips\n4️⃣ MORE ROBOTS working in parallel — that's real optimization thinking!"},
  {k:["robot","new","another","fleet","team","רובוט חדש","עוד רובוט","רובוטים","צוות"],a:"🤖 Buy extra robots in the 🛒 shop (100 🪙). Each robot has its OWN program and runs at the same time.\n\nPro move: give each robot one job — one harvests, one hauls, one sells. That's called division of labor, and it's how real factories (and real software!) work."},
  {k:["field","vegetable"," bed","yard","plank","crate","post","letter","שדה","ערוג","ירק","ירקות","מיון","קרש","ארגז","דואר","מכתב"],a:"🏘️ The town works! Each place needs a different program:\n• 🥕 The Field — walk bed by bed, and 🚿 Water it only ❓ If it is dry\n• 🟫 The Sorting Yard — take a plank off the 🚃 belt, and ❓ If its colour is red, blue or yellow, go to that crate\n• 📮 The Post — 📖 Read the number on the letter, and 🚶 Walk To the house with that number\n\nTap a place to see how much it does in a minute."},
  {k:["water","river","lake","cross","island","scoop","מים","נהר","אגם","לחצות","לשאוב","שאיבה"],a:"🌊 At a river you can 🪣 Scoop water 💧 (face the water first!). To cross, collect 2 stone and 🔨 Build → bridge. Chain bridges to reach islands full of treasure."},
  {k:["chop","mine","action","tool","harvest","hit","לכרות","כורת","כרייה","לכרות","כלי","קציר","לקצור"],a:"🪓 Different jobs, different tools!\n• 🪓 Chop — trees (into wood)\n• ⛏️ Mine — rocks, iron & crystal\n• 🪣 Scoop — water from a river\n• ✋ Collect — does the right thing to whatever is in front (and picks up dropped items)\n\nBig things take a few swings, and your robot keeps at it until the job is done: one 🪓 Chop brings down one tree."},
  {k:["night","sleep","closed","offline","energy","⚡","לילה","סגור","אנרגיה"],a:"🌙 The night shift: when the game is closed, every robot that is running its program keeps working, for up to 6 hours. Each new building adds more hours.\n\nWhen you come back, the morning report says what each robot brought, and which one stopped and why, with a button to fix its program.\n\nA build site that has everything is built at night: one new building a day. Every building opens the next part of the 🏝️ Island Path."},
  {k:["tired","battery","rest","sleep","worn","עייף","סוללה","מנוחה","לנוח","לישון"],a:"😴 Working drains a robot\'s 🔋 battery, and 🔋 shows up top when it runs low. When a robot runs out it gets too tired to chop, mine or build!\n\nAdd a 😴 Rest block to recover — the smart trick is to put Rest INSIDE your loop, or use ❓ If tired → Rest, so your robot paces itself and never conks out. 🔋"},
  {k:["variable","memory","set","count","number","string","משתנ","זיכרון","לספור","מספר","מחרוזת"],a:"🧠 Memory blocks open one at a time on the 🏝️ Island Path, each after the level that uses it:\n• 📖 Read — how far the nearest tree is, or how much is in the bag\n• 📦 Set x = 5 and ➕ Change x by 1 — a box that remembers a number\n• 🧮 Work Out — add, take away, times, share out\n• 📋 Lists — one box for a whole row of numbers\n• 💬 Say — your robot shows it in a speech bubble\n\nTry: Set c = 0 → Forever → Collect → Change c by 1 → Say c. A robot that counts its harvest!"},
  {k:["function","array","list","advanced","רשימ","פונקצי","מערך","מתקדם"],a:"Great question! In this world they are the real thing:\n• 🔧 A function is a job you write once and give a name. Then one 🔧 Call does all of it\n• 📦 A box is a variable\n• 📋 A list is an array: many numbers in order, counted from 0\n\nYou meet each of them on the 🏝️ Island Path. Switch to the 🐍 Python tab to see the real syntax. When you're ready, try Python on a computer — you already know the ideas!"},
  {k:["quest","level","xp","hat","gift","daily","treasure","משימ","רמה","ניסיון","כובע","מתנה","יומי","אוצר"],a:"⭐ Ways to grow:\n• 🏝️ Today — three stops a day on the Island Path; 5 days in a week open the weekly chest\n• ⭐ Level up — every action gives XP; levels give coins and 🎩 hats for your robots (🛒 → Style)\n• 🏅 Skills — the more you chop/mine/build/sell, the better you get at it!\n• 🎁 Daily gift — a present every day you play\n• 🎁 Ten treasures are hidden FAR from home… 🚶 Walk To 🎁 sends a robot to the nearest one!"},
  {k:["skill","perk","better","chop","stronger","מיומנו","להשתפר","חזק"],a:"🏅 Skills level up slowly as your robots WORK (tap 🏝️ at the top → Skills):\n• 🪓 Woodcutting — chance of bonus wood per chop\n• ⛏️ Mining — chance of bonus ore\n• 🏃 Agility — all robots run a bit faster\n• 🔨 Building — chance the materials are free\n• 💰 Trading — better prices at the market\n\nEvery level is earned with real practice — just like real skills!"},
  {k:["project","workshop","challenge","mini","harder","create","publish","פרויקט","אתגר","ליצור","לפרסם","קשה"],a:"🏗️ Build Projects (on the Play tab, once your robots build the ⛺ Builders\' Camp) are coding challenges a few levels above normal play!\n\nYou get a blueprint and a tiny block budget — the only way to fit is smart loops (even loops inside loops!). Finished builds appear near home (tap one to 🚚 Move or 🗑 Delete it).\n\n✏️ Make your OWN: paint a blueprint, set the map size 📐 and budget, use ANY blocks (loops, variables, conditions!), solve it, and 🌍 Publish it for other players to try!"},
  {k:["smart","nearest","home","pathfind","חכם","הכי קרוב","הביתה","מסלול"],a:"🧭 Smart blocks (finish Errands on the 🏝️ Island Path to get them):\n• Face Nearest — auto-aims at the closest tree/rock/iron/crystal\n• Go Home — pathfinds back to base, walking around obstacles\n• Sell All — sells your bag when near the market\n• 🏦 Bank All — stores your whole bag in the Bank\n\nThe ultimate combo: Forever → Face Nearest tree → If tree ahead: Collect, else Move → If bag full: Go Home + Sell All."},
  {k:["bank","save","store","stash","deposit","בנק","לשמור","אחסון","להפקיד","מחסן"],a:"🏦 The Bank is your shared storage — it never gets sold unless YOU sell it (🛒 shop).\n\n• 🏦 Bank All block stores a robot's whole bag\n• Dropping into a chest 📦 also banks it\n• Any robot can 🔨 Build using bank materials when its own bag runs short — so stockpile wood, then send a builder to raise saplings, bridges and chests from the reserve!"},
  {k:["unlock","lock","locked","נעול","לפתוח","נפתח"],a:"🔓 You unlock powers by PLAYING:\n• 🔁 Loops — sell something at the market\n• ❓ If — run your program in a loop\n• 🤝 Teamwork, 🧭 Smart blocks, 🧠 Memory, 🔧 Functions and 📋 Lists — on the 🏝️ Island Path, each after the level that teaches it\n• 🏘️ New parts of the game — each building in your Robot Village opens one"},
  {k:["hello","hi","hey","שלום","היי"],a:"Hey there, world-builder! 👋 I'm Byte. Ask me about loops, selling, building… or tap 💡 Give me an idea and I'll suggest a project!"},
];
/* Every keyword was English, so a question typed in Hebrew — even the
   exact words of Byte's own chip, "למה הרובוט שלי לא זז?" — got the
   "interesting question!" fallback, which then suggested topics in Hebrew
   that Byte could not hear. The keyword lists carry Hebrew stems too: a
   substring match takes the prefixes (ה, ב, ל, ו) for free. The answers
   are English strings the dictionary already translates. */
function mentorAnswer(q){
  const s=q.toLowerCase();
  const has=(...w)=>w.some(x=>s.includes(x));
  if(has("idea","what should","bored","רעיון","מה לעשות","משעמם","משועמם"))return IDEAS[Math.floor(Math.random()*IDEAS.length)];
  if((has("why")&&has("not","n't","stop"))||(has("למה")&&has("לא ","לא?","עוצר","נעצר","תקוע"))){
    const r=R();
    if(!r.program.length)return "🔍 I checked "+r.name+" — its program is EMPTY! Open 🧩 Code and add some blocks first.";
    if(!r.running)return "🔍 "+r.name+" has a program but isn't running. Press the green ▶ button!";
    if(r.blocked)return "🔍 "+r.name+" is blocked! Something is in the way (or its bag is full / nothing to collect). Try a ❓ If blocked → Turn Right block so it steers around obstacles by itself.";
    return "🔍 "+r.name+" looks fine — it's at ("+r.x+", "+r.y+") and running. Tap 🎯 to jump the camera to it! Maybe it finished its program? Use ♾️ Forever to keep it going.";
  }
  for(const e of BRAIN)if(e.k.some(k2=>s.includes(k2)))return e.a;
  return "🤔 Interesting question! I know a lot about: loops 🔁, if-logic ❓, collecting ✋, building 🔨, selling 💰, robots 🤖, Python 🐍 and speed 🚀. Try asking about one of those — or say \"give me an idea\"!";
}
let mentorFlags={};
function mentorFlag(f){
  if(mentorFlags[f])return;mentorFlags[f]=true;
  if(f==="bagFull")worldNews("🎒 A robot's bag is full! Sell at the market 🏪 or Drop into a chest 📦.");
  if(f==="farFromMarket")worldNews("💰 Sell All only works within 2 tiles of the market 🏪.");
  if(f==="tired")worldNews("😴 Your robot is worn out! Add a Rest 😴 block (put it in the loop so it rests as it works).");
}
function say(txt,me){
  const d=document.createElement("div");
  d.className="msg "+(me?"me":"ai");d.textContent=txt;
  $("chat").appendChild(d);$("chat").scrollTop=1e6;
}
function ask(q){
  if(!q.trim())return;
  say(q,true);
  setTimeout(()=>say(mentorAnswer(q),false),350);
}
$("askSend").addEventListener("click",()=>{ask($("askInput").value);$("askInput").value="";});
$("askInput").addEventListener("keydown",e=>{if(e.key==="Enter"){ask($("askInput").value);$("askInput").value="";}});
[["🤔 Why isn't my robot moving?","Why isn't my robot moving?"],
 ["🔁 Explain loops","Explain loops"],
 ["💰 How do I earn coins?","How do I earn coins?"],
 ["💡 Give me an idea","Give me an idea"],
 ["🐍 Show me Python","Tell me about python"],
 ["🚀 Make it faster","How can I make this faster?"]].forEach(([lbl,q])=>{
  const b=document.createElement("button");b.textContent=lbl;
  b.addEventListener("click",()=>ask(q));
  $("chips").appendChild(b);
});
$("mentorBtn").addEventListener("click",()=>{$("mentor").classList.add("open");});
$("mClose").addEventListener("click",()=>$("mentor").classList.remove("open"));
