"use strict";
/* ---------------- puzzle chapters ----------------
   A hand-built campaign that teaches each puzzle mechanic in turn. Pure data:
   every chapter is a multi-level pack, so it rides the machinery that already
   exists (packEnter / packStageSolved / player.projects["pack_<id>"]).

   Each level carries `sol` — a program that actually solves it. It is NEVER
   loaded when playing (players write their own); it exists so the smoke suite
   can run every level and prove the campaign is solvable. If a level is ever
   edited into an unsolvable state, the test fails instead of a child getting
   stuck on it.

   Directions: 0=N 1=E 2=S 3=W (DX/DY in constants.js). */
const CH_MOVE=["move","turnL","turnR","repeat","forever","if"];
const CH_CARRY=["move","turnL","turnR","pickUp","drop","repeat","forever","if"];
const CH_BUILD=["move","turnL","turnR","pickUp","drop","build","repeat","forever","if"];
// the algorithm toolbox: everything needed to inspect data and act on it
const CH_ALGO=["move","turnL","turnR","pickUp","drop","repeat","forever","whileLoop",
               "countLoop","if","setVar","changeVar","read","say","call"];
// 🚶 Walk To, named rather than counted — see mgGoList() in challenges.js
const CH_WALK=["move","turnL","turnR","goNear","repeat","if"];
const CH_ERRAND=["move","turnL","turnR","goNear","pickUp","drop","repeat","if"];
// terse level builders so the data below stays readable
const mv={t:"move"},tL={t:"turnL"},tR={t:"turnR"},pk={t:"pickUp"},dr={t:"drop"},bd={t:"build"};
// a 🔨 Build the player will SEE (a Bug Hunt program is handed out): the
// palette's own shape, or its label reads "undefined"
const bdSeen={t:"build",opt:"sapling"};
const chGo=to=>({t:"goNear",opt:to});
const rep=(n,body)=>({t:"repeat",n,body});
const rd=(name,src)=>({t:"read",name,src:src||"here"});
const setN=(name,n)=>({t:"setVar",name,val:{k:"num",n}});
const setV=(name,from)=>({t:"setVar",name,val:{k:"var",name:from}});
const addN=(name,n)=>({t:"changeVar",name,n});
const addV=(name,from)=>({t:"changeVar",name,n:{k:"var",name:from}});
const sayV=name=>({t:"say",val:{k:"var",name}});
const whil=(cond,body)=>({t:"whileLoop",cond,body});
const iff=(cond,body,els)=>({t:"if",cond,body,els:els||[]});
const cmpV=(v,op,other)=>({var:v,op,val:{k:"var",name:other}});
const cmpN=(v,op,n)=>({var:v,op,val:n});
// the call of a level's first and second ready-made function (gifts.js)
const giftA={t:"call",fn:"A"},giftB={t:"call",fn:"B"};
const giftA1=v=>({t:"call",fn:"A",outs:[v]}),giftB1=v=>({t:"call",fn:"B",outs:[v]});
/* walls along y=1 to hop over, and a wall along the row above that opens only
   where there is one to go round. With that row open a hop with no wall in
   front of it got there all the same, and "hop, move" again and again won
   every board without asking anything */
const hopWalls=(gw,ws)=>ws.map(x=>[x,1,"wall",0]).concat(
  Array.from({length:gw},(_,x)=>x).filter(x=>!ws.some(w=>Math.abs(w-x)<2)).map(x=>[x,0,"wall",0]));
// what the last two chapters are made of: a value is a number or a box's name
const chV=x=>typeof x==="string"?{k:"var",name:x}:{k:"num",n:x};
const chCalc=(name,a,op,b2)=>({t:"calc",name,a:chV(a),op,b:chV(b2)});
const chCount=(name,to,body)=>({t:"countLoop",name,to:chV(to),body});
const chBrk={t:"brk"};
const chNew=list=>({t:"listNew",list}), chAdd=(list,v)=>({t:"listAdd",list,val:chV(v)});
const chGet=(name,list,at)=>({t:"listGet",name,list,at:chV(at)}), chPut=(list,at,v)=>({t:"listSet",list,at:chV(at),val:chV(v)});
const chPop=(name,list,end)=>({t:"listPop",name,list,end:end||"last"});
const chLen=(name,list)=>({t:"read",name,src:"len",opt:list});
const chEach=(name,list,body)=>({t:"eachLoop",name,list,body});
// the row read into a list: what every level of 📋 Lists starts with. From the
// fourth on it is handed out already written — it has been learned by then
const CH_ROW_IN=[chNew("nums"),whil("brickHere",[rd("v"),chAdd("nums","v"),mv])];
// a row of numbers laid along y=1 starting at x=0 (row y=0 stays free as scratch)
const row=ns=>ns.map((n,i)=>[i,1,n]);
// the same numbers as NUMBERED target cells in sorted order — "this row, in order"
const sortedRow=ns=>ns.slice().sort((a,b)=>a-b).map((n,i)=>[i,1,n]);
// n UNNUMBERED blocks along y=1, and n plain targets on the row above. Numbers are
// deliberately absent: a numbered `initial` with plain `cells` makes the engine derive
// a SORTING goal (mgSortGoalOrder), and this level only asks for them to be carried.
const plainRow=n=>Array.from({length:n},(_,i)=>[i,1]);
const aboveN=n=>Array.from({length:n},(_,i)=>[i,0]);
/* Swap the block under the robot with the one in front of it, using the free row
   above as a parking space, and come back facing the same way one step along.
   Traced by hand and verified by the suite: park A above, fetch B, place B, fetch
   A from above, place A. 21 blocks — which is exactly why it wants to be a
   routine rather than something you retype for every comparison. */
const SWAP=[pk,tL,mv,dr,tR,mv,tR,mv,pk,tR,mv,dr,tR,mv,pk,tR,mv,tR,mv,dr,tL];
// carry the block under the robot up to the row above, then step along
const LIFT_UP=[pk,tL,mv,dr,tR,mv,tR,mv,tL];

const PUZZLE_PACKS=[
  /* ---------- 1. walls: there is now something to walk around ---------- */
  {id:"maze",em:"🧱",name:"Labyrinth",diff:1,coins:150,xp:70,needs:null,
   desc:"Walls block the way. Teach your robot to find a way around them.",
   stages:[
    {em:"🧱",name:"First Wall",diff:1,maxBlocks:12,gw:5,gh:3,allowed:CH_MOVE,
     start:{x:0,y:1,dir:1},tiles:[[2,1,"wall",0]],cells:[],initial:[],
     goal:[4,1],goalType:"reach",
     desc:"A wall sits between you and the 🚩. Step around it: up, across, and back down.",
     idea:"Turning doesn't move the robot. Count the squares up, across and down, and put a turn at every corner.",
     sol:[mv,tL,mv,tR,mv,mv,tR,mv,tL,mv]},
    {em:"🧱",name:"The Long Corridor",diff:1,maxBlocks:6,gw:6,gh:3,allowed:CH_MOVE,
     start:{x:0,y:0,dir:1},tiles:[[1,1,"wall",0],[2,1,"wall",0],[3,1,"wall",0],[4,1,"wall",0]],
     cells:[],initial:[],goal:[5,2],goalType:"reach",
     desc:"A long wall — but only 6 blocks. Put ⬆️ Move inside a 🔁 Repeat and let the loop do the walking.",
     idea:"When the same block comes again and again in a row, one 🔁 Repeat can do them all. Then you only have to count how many.",
     sol:[rep(5,[mv]),tR,mv,mv]},
    {em:"🧱",name:"Zigzag",diff:2,maxBlocks:12,gw:8,gh:3,allowed:CH_MOVE,
     start:{x:0,y:1,dir:1},tiles:[[2,1,"wall",0],[5,1,"wall",0]],cells:[],initial:[],
     goal:[7,1],goalType:"reach",
     desc:"Two walls, and the SAME dodge works for both. Find the pattern, then 🔁 Repeat it twice.",
     idea:"Write the dodge for ONE wall. The second wall needs exactly the same blocks.",
     sol:[mv,rep(2,[tL,mv,tR,mv,mv,tR,mv,tL,mv])]},
    {em:"🧱",name:"Feel Your Way",diff:3,maxBlocks:5,gw:5,gh:5,allowed:CH_MOVE,
     start:{x:0,y:0,dir:1},
     tiles:[[1,1,"wall",0],[2,1,"wall",0],[3,1,"wall",0],[1,2,"wall",0],[2,2,"wall",0],
            [3,2,"wall",0],[1,3,"wall",0],[2,3,"wall",0],[3,3,"wall",0]],
     cells:[],initial:[],goal:[0,4],goalType:"reach",
     desc:"Only 5 blocks! Don't count steps — let the robot FEEL: ♾️ Forever ❓ If 🚧 blocked → ↪️ Turn, else ⬆️ Move.",
     idea:"Don't plan the route. Give the robot a rule it checks at every step: blocked? Turn. Not blocked? Move.",
     sol:[{t:"forever",body:[{t:"if",cond:"blocked",body:[tR],els:[mv]}]}]},
   ]},

  /* ---------- 2. pits: the robot builds its own bridge ---------- */
  {id:"gap",em:"🕳️",name:"Mind the Gap",diff:2,coins:220,xp:110,needs:"maze",
   desc:"Pits can't be crossed — unless the robot drops a block into one first.",
   stages:[
    {em:"🕳️",name:"Bridge It",diff:1,maxBlocks:8,gw:5,gh:3,allowed:CH_CARRY,
     start:{x:0,y:1,dir:1},tiles:[[2,1,"pit",0]],cells:[],initial:[[1,1]],
     goal:[4,1],goalType:"reach",
     desc:"A hole in the ground! ✊ Lift the block, face the hole and ⤵️ Drop it IN — now you can walk over it.",
     idea:"A hole stops you until something fills it. The block can — drop it while you face the hole.",
     sol:[mv,pk,dr,mv,mv,mv]},
    {em:"🕳️",name:"Two Holes",diff:2,maxBlocks:6,gw:5,gh:3,allowed:CH_CARRY,
     start:{x:0,y:1,dir:1},tiles:[[1,1,"pit",0],[3,1,"pit",0]],cells:[],initial:[[0,1],[2,1]],
     goal:[4,1],goalType:"reach",
     desc:"Two holes, two blocks — and the same four steps each time. One 🔁 Repeat does it all.",
     idea:"Solve the first hole. The second hole is the same job — so the same blocks, again.",
     sol:[rep(2,[pk,dr,mv,mv])]},
    {em:"🕳️",name:"Carry It Further",diff:2,maxBlocks:9,gw:6,gh:3,allowed:CH_CARRY,
     start:{x:0,y:1,dir:1},tiles:[[4,1,"pit",0]],cells:[],initial:[[1,1]],
     goal:[5,1],goalType:"reach",
     desc:"The block is nowhere near the hole. Pick it up and CARRY it — the robot keeps holding it while it walks.",
     idea:"Lift the block where it lies. The robot keeps holding it while it walks — drop it when the hole is right in front.",
     sol:[mv,pk,mv,mv,dr,mv,mv]},
    {em:"🕳️",name:"Bridge, Then Build",diff:3,maxBlocks:11,gw:6,gh:3,allowed:CH_BUILD,
     start:{x:0,y:1,dir:1},tiles:[[2,1,"pit",0]],cells:[[4,1],[5,1]],initial:[[1,1]],
     desc:"Cross the hole, then lay the last two tiles of the plan with 🔨 Build. The bridge block doesn't count against you.",
     idea:"Two jobs, one after the other: first fill the hole, then walk onto the targets and build on each one.",
     sol:[mv,pk,dr,mv,mv,mv,bd,mv,bd]},
   ]},

  /* ---------- 3. keys, doors, portals: state and order ---------- */
  {id:"keys",em:"🔑",name:"Locked Vault",diff:2,coins:300,xp:150,needs:"gap",
   desc:"Doors stay shut until the robot is carrying a key of the same colour.",
   stages:[
    {em:"🔑",name:"One Key, One Door",diff:1,maxBlocks:4,gw:6,gh:3,allowed:CH_MOVE,
     start:{x:0,y:1,dir:1},tiles:[[1,1,"key",1],[3,1,"door",1]],cells:[],initial:[],
     goal:[5,1],goalType:"reach",
     desc:"Walk over the 🔑 to pick it up, and the 🚪 of the same colour opens for you. Just 4 blocks.",
     idea:"Walking over a key picks it up — no block needed. With the key, the door is just another square.",
     sol:[rep(5,[mv])]},
    {em:"🔑",name:"The Key Is Elsewhere",diff:2,maxBlocks:13,gw:6,gh:3,allowed:CH_MOVE,
     start:{x:0,y:1,dir:1},tiles:[[2,1,"door",1],[1,0,"key",1]],cells:[],initial:[],
     goal:[5,1],goalType:"reach",
     desc:"The 🚪 is straight ahead but the 🔑 isn't. Go and fetch it FIRST, then come back.",
     idea:"The order matters: first a trip to the key, then back to the path and through the door.",
     sol:[tL,mv,tR,mv,tR,mv,tL,mv,mv,mv,mv]},
    {em:"🔑",name:"Two Colours",diff:3,maxBlocks:14,gw:7,gh:3,allowed:CH_MOVE,
     start:{x:0,y:1,dir:1},
     tiles:[[1,1,"key",1],[1,0,"key",2],[2,1,"door",1],[4,1,"door",2]],cells:[],initial:[],
     goal:[6,1],goalType:"reach",
     desc:"Two doors, two colours. Collect BOTH keys before you set off — the robot keeps every key it finds.",
     idea:"Each door needs the key of its own colour. Collect both keys before you reach the first door.",
     sol:[mv,tL,mv,tR,tR,mv,tL,mv,mv,mv,mv,mv]},
    {em:"🌀",name:"Portal Vault",diff:2,maxBlocks:5,gw:7,gh:3,allowed:CH_MOVE,
     start:{x:0,y:1,dir:1},
     tiles:[[2,0,"wall",0],[2,1,"wall",0],[2,2,"wall",0],[1,1,"portal",1],[3,1,"portal",1]],
     cells:[],initial:[],goal:[6,1],goalType:"reach",
     desc:"A wall with no way round it — but two 🌀 portals of the same colour are a pair. Step on one, come out the other.",
     idea:"Step onto a portal and you come out of its twin — then keep moving the same way.",
     sol:[rep(4,[mv])]},
   ]},

  /* ---------- 4. plates, gates, one-way tiles ---------- */
  {id:"machine",em:"🔘",name:"The Machine",diff:3,coins:400,xp:200,needs:"keys",
   desc:"Gates open while their plates are held down — by the robot, or by a block it leaves behind.",
   stages:[
    {em:"🔘",name:"Leave It Behind",diff:2,maxBlocks:8,gw:5,gh:3,allowed:CH_CARRY,
     start:{x:0,y:1,dir:1},tiles:[[1,1,"plate",1],[2,1,"gate",1]],cells:[],initial:[[0,1]],
     goal:[4,1],goalType:"reach",
     desc:"The 🚧 gate opens while its 🔘 plate is pressed — but you can't stand on the plate AND walk through. Leave a block on it instead.",
     idea:"The gate stays open only while something is on the plate. Let the block stay there, not the robot.",
     sol:[pk,mv,dr,mv,mv,mv]},
    {em:"➡️",name:"One Way Only",diff:2,maxBlocks:8,gw:5,gh:4,allowed:CH_MOVE,
     start:{x:0,y:0,dir:1},tiles:[[2,0,"arrow",2]],cells:[],initial:[],
     goal:[2,3],goalType:"reach",
     desc:"A ➡️ one-way tile only lets you leave the way it points. Step on it, then turn to face that way.",
     idea:"From the arrow tile you can only leave the way it points — turn to face that way before you move.",
     sol:[mv,mv,tR,mv,mv,mv]},
    {em:"🔘",name:"Locked Machine",diff:3,maxBlocks:10,gw:7,gh:3,allowed:CH_CARRY,
     start:{x:0,y:1,dir:1},
     tiles:[[1,1,"key",1],[2,1,"door",1],[3,1,"plate",2],[4,1,"gate",2]],
     cells:[],initial:[[0,1]],goal:[6,1],goalType:"reach",
     desc:"A door AND a gate. Take the block with you from the very start — you'll need it on the plate later.",
     idea:"Pick the block up at the very start and carry it: the key opens the door, and the block holds the gate.",
     sol:[pk,mv,mv,mv,dr,mv,mv,mv]},
    {em:"🏆",name:"The Full Machine",diff:3,maxBlocks:10,gw:7,gh:3,allowed:CH_CARRY,
     start:{x:0,y:1,dir:1},
     tiles:[[1,1,"pit",0],[2,0,"wall",0],[2,2,"wall",0],[3,1,"key",1],[4,1,"door",1]],
     cells:[],initial:[[0,1]],goal:[6,1],goalType:"reach",
     desc:"Everything at once: bridge the hole, squeeze through the gap, grab the key, open the door. You've learned all of it.",
     idea:"One job at a time, in the order you meet them: the hole, the gap, the key, the door.",
     sol:[pk,dr,rep(6,[mv])]},
   ]},

  /* ---------- 5. errands: name WHERE, not how ----------
     The first chapter where the route is not the puzzle. Every level hands
     out 🚶 Walk To with only the destinations it needs, and budgets that
     leave no room to spell the walk out step by step — so what is left to
     think about is what to fetch, in which order, and what a place does
     while you stand on it. Walls make each one a route nobody would want to
     count out, and Walk To's own rule (the NEAREST one it can REACH) is what
     level 2 is built on. */
  {id:"errands",em:"🚶",name:"Errands",diff:2,coins:350,xp:170,needs:"machine",
   desc:"Stop counting steps. Name WHERE to go and the robot finds its own way — then think about what to fetch, and in which order.",
   stages:[
    {em:"🚶",name:"Fetch the Key",diff:1,maxBlocks:3,gw:7,gh:5,allowed:CH_WALK,goTargets:["key","flag"],
     start:{x:0,y:2,dir:1},
     tiles:[[1,1,"wall",0],[2,1,"wall",0],[3,1,"wall",0],[3,2,"wall",0],[3,3,"wall",0],
            [5,1,"wall",0],[6,1,"wall",0],[5,3,"wall",0],[6,3,"wall",0],
            [2,0,"key",1],[5,2,"door",1]],
     cells:[],initial:[],goal:[6,2],goalType:"reach",
     desc:"🚶 Walk To takes a place, not a number of steps — the robot finds its own way round the walls. The 🚩 is locked away: walk to the 🔑 first, then to the flag.",
     idea:"🚶 Walk To finds its own way round the walls. The flag is locked — so what does the robot need first?",
     sol:[chGo("key"),chGo("flag")]},
    {em:"🔑",name:"Nearest First",diff:2,maxBlocks:3,gw:8,gh:5,allowed:CH_WALK,goTargets:["key","flag"],
     start:{x:0,y:2,dir:1},
     tiles:[[3,0,"wall",0],[3,1,"wall",0],[3,3,"wall",0],[3,4,"wall",0],[3,2,"door",1],
            [6,0,"wall",0],[6,1,"wall",0],[6,3,"wall",0],[6,4,"wall",0],[6,2,"door",2],
            [1,4,"key",1],[5,0,"key",2]],
     cells:[],initial:[],goal:[7,2],goalType:"reach",
     desc:"Walk To always goes to the NEAREST one it can reach. The second 🔑 is behind the first door — so one block, used twice, fetches them in the right order.",
     idea:"🚶 Walk To always picks the NEAREST key it can reach. Once the first door is open, the nearest key is a different one.",
     sol:[rep(2,[chGo("key")]),chGo("flag")]},
    {em:"🟧",name:"Delivery",diff:2,maxBlocks:5,gw:7,gh:5,allowed:CH_ERRAND,goTargets:["block","target"],
     start:{x:3,y:2,dir:1},
     tiles:[[2,1,"wall",0],[2,2,"wall",0],[2,3,"wall",0],[4,1,"wall",0],[4,2,"wall",0],[4,3,"wall",0]],
     cells:[[6,0],[6,2],[6,4]],initial:[[0,0],[0,2],[0,4]],
     desc:"Three 🟧 blocks on one side, three 🎯 targets on the other. Walk to a block, ✊ Lift it, walk to a target, ⤵️ Drop it — and let a 🔁 loop do it three times.",
     idea:"Write ONE delivery — to a block, lift it, to a target, drop it. Then let a 🔁 Repeat do it three times.",
     sol:[rep(3,[chGo("block"),pk,chGo("target"),dr])]},
    {em:"🔘",name:"Hold the Gate",diff:3,maxBlocks:5,gw:8,gh:5,allowed:CH_ERRAND,goTargets:["block","plate","flag"],
     start:{x:0,y:2,dir:1},
     tiles:[[5,0,"wall",0],[5,1,"wall",0],[5,3,"wall",0],[5,4,"wall",0],[5,2,"gate",1],
            [2,4,"plate",1],[1,1,"wall",0],[2,1,"wall",0]],
     cells:[],initial:[[1,0]],goal:[7,2],goalType:"reach",
     desc:"The 🚧 gate is open only while its 🔘 plate is pressed. Stand on it and it opens — until you walk away. Fetch the 🟧 block and leave IT on the plate.",
     idea:"The gate is open only while its plate is pressed. Something has to stay on the plate when you walk away — and it can't be the robot.",
     sol:[chGo("block"),pk,chGo("plate"),dr,chGo("flag")]},
   ]},

  /* ---------- 6. bug hunt: the program is written, and it is wrong ----------
     Every level hands the player a program that ALMOST works (`preset`, the
     same door the Sort level's Swap comes through) and the job is to find
     the step where it goes wrong and change as little as it takes. The tool
     is the time machine under the board: run, drag back, and the Blocks tab
     lights the block that had just run. Each level is one KIND of bug — a
     wrong turn, a wrong number, a missing step, two in the wrong order, one
     outside its loop, one in the wrong branch — and the last has two, the
     second showing only once the first is fixed.

     `bug` is how many there are. The budget is the size of the right
     program, so writing it again from nothing is no easier than fixing it.
     test/bug-hunt.js proves each preset really fails, each `sol` really
     passes, and the two are no more than two edits apart per bug. Before
     algorithms on purpose: those are long programs, and long programs are
     where a child first needs to know how to find a mistake. */
  {id:"bugs",em:"🐞",name:"Bug Hunt",diff:2,coins:400,xp:200,needs:"errands",
   desc:"Every program here is already written — and every one has a bug. Run it, slide back in time to the step where it goes wrong, and fix it.",
   stages:[
    {em:"↪️",name:"Wrong Turn",diff:1,bug:1,maxBlocks:11,gw:6,gh:3,allowed:CH_MOVE,
     start:{x:0,y:1,dir:1},tiles:[[2,1,"wall",0]],cells:[],initial:[],
     goal:[5,1],goalType:"reach",
     desc:"This program should take the robot round the wall to the 🚩 — but ONE turn goes the wrong way. Find the step where the robot gets stuck and fix that turn.",
     preset:[mv,tL,mv,tR,mv,mv,tL,mv,tL,mv,mv],
     idea:"Run it and watch where the robot first goes the wrong way. The turn just before that is the bug.",
     sol:[mv,tL,mv,tR,mv,mv,tR,mv,tL,mv,mv]},
    {em:"🔢",name:"One Step Short",diff:1,bug:1,maxBlocks:5,gw:7,gh:3,allowed:CH_MOVE,
     start:{x:0,y:0,dir:1},
     tiles:[[1,1,"wall",0],[2,1,"wall",0],[3,1,"wall",0],[4,1,"wall",0],[5,1,"wall",0]],
     cells:[],initial:[],goal:[6,2],goalType:"reach",
     desc:"The robot turns one tile too early and walks into the wall. Every block here is the right block — the bug is a NUMBER.",
     preset:[rep(5,[mv]),tR,mv,mv],
     idea:"Count the squares along the wall on the board, then count what the loop does. They are not the same number.",
     sol:[rep(6,[mv]),tR,mv,mv]},
    // the plate is two tiles from its gate, so standing on it cannot hold the
    // gate open on the way through: only the block left behind can
    {em:"✊",name:"Something's Missing",diff:2,bug:1,maxBlocks:7,gw:6,gh:3,allowed:CH_CARRY,
     start:{x:0,y:1,dir:1},tiles:[[1,1,"plate",1],[3,1,"gate",1]],cells:[],initial:[[0,1]],
     goal:[5,1],goalType:"reach",
     desc:"The 🚧 gate only opens while its 🔘 plate is pressed, so the robot should leave the 🟧 block on the plate. It tries to — but one step is MISSING from the program.",
     preset:[mv,dr,mv,mv,mv,mv],
     idea:"Read the program one block at a time. The robot tries to drop a block — but when did it ever lift one?",
     sol:[pk,mv,dr,mv,mv,mv,mv]},
    {em:"🔀",name:"Wrong Order",diff:2,bug:1,maxBlocks:7,gw:6,gh:3,allowed:CH_CARRY,
     start:{x:0,y:1,dir:1},tiles:[[2,1,"pit",0]],cells:[],initial:[[1,1]],
     goal:[5,1],goalType:"reach",
     desc:"Every block in this program is the right one — but two of them are in the wrong ORDER. Watch what the robot tries to do at the 🕳️ hole.",
     preset:[mv,pk,mv,dr,mv,mv,mv],
     idea:"Watch the robot at the hole. To fill it, the robot has to drop the block while it is still facing the hole.",
     sol:[mv,pk,dr,mv,mv,mv,mv]},
    {em:"🔁",name:"Outside the Loop",diff:2,bug:1,maxBlocks:11,gw:8,gh:3,allowed:CH_MOVE,
     start:{x:0,y:1,dir:1},tiles:[[2,1,"wall",0],[5,1,"wall",0]],cells:[],initial:[],
     goal:[7,1],goalType:"reach",
     desc:"The dodge is right and so is the 🔁 Repeat — but one block is on the wrong side of the loop, so it runs once instead of every time.",
     preset:[mv,rep(2,[tL,mv,tR,mv,mv,tR,mv,tL]),mv],
     idea:"Everything inside a 🔁 Repeat happens every time; a block after it happens once. Which step is needed every time?",
     sol:[mv,rep(2,[tL,mv,tR,mv,mv,tR,mv,tL,mv])]},
    {em:"❓",name:"The Wrong Branch",diff:3,bug:1,maxBlocks:4,gw:7,gh:2,allowed:CH_BUILD,
     start:{x:0,y:1,dir:1},tiles:[],cells:[[1,1],[3,1],[4,1],[6,1]],initial:[],
     desc:"The robot should 🔨 Build on every 🎯 target and nowhere else — but it builds in all the wrong places. Check what the ❓ If does when the answer is yes, and when it is no.",
     preset:[rep(6,[mv,iff("onTarget",[],[bdSeen])])],
     idea:"❓ If has two parts: the blocks for yes, and the ones under Else for no. The build is in the wrong part.",
     sol:[rep(6,[mv,iff("onTarget",[bdSeen])])]},
    // two bugs, and the second cannot be seen until the first is gone: the
    // wrong turn walks the robot off the bottom edge long before the short
    // count could leave it one tile from the flag
    {em:"🐞",name:"Two Bugs",diff:3,bug:2,maxBlocks:9,gw:7,gh:3,allowed:CH_MOVE,
     start:{x:0,y:1,dir:1},
     tiles:[[1,1,"key",1],[1,2,"key",2],[2,1,"door",1],[4,1,"door",2]],cells:[],initial:[],
     goal:[6,1],goalType:"reach",
     desc:"This one has TWO bugs, and the second hides behind the first. Fix one, run it again, and see what the robot does next — real programmers work exactly like this.",
     preset:[mv,tR,mv,tL,tR,mv,tR,rep(4,[mv])],
     idea:"Fix the first thing that goes wrong, then run it again. The second bug only shows itself after that.",
     sol:[mv,tR,mv,tL,tL,mv,tR,rep(5,[mv])]},
   ]},

  /* ---------- 7. algorithms: one program, every input ----------
     These are the levels the whole language work was for. Each ships several
     inputs, so a hardcoded answer cannot pass — the program has to READ the row,
     decide, and be right every time. */
  /* ---------- 7. ready-made functions: only the main is yours (gifts.js) ----------
     The owner asked for it: "I am given a function or two, already built, and
     I only make the main with them." So a function's block is most of what a
     level hands out, and the budget is far too small to do its job by hand.
     It stands beside the road (`side`): the Algorithms wait for the Bug Hunt
     and the Town Hall as they always did, never for this. */
  {id:"toolbox",em:"🧰",name:"The Toolbox",diff:2,coins:450,xp:220,needs:"bugs",side:true,
   desc:"Somebody already wrote the functions. You write the main program that uses them.",
   stages:[
    {em:"🦘",name:"Hop, Ready-Made",diff:1,maxBlocks:5,gw:8,gh:3,allowed:["call","move","repeat"],gifts:["hop"],
     start:{x:0,y:1,dir:1},tiles:hopWalls(8,[2,5]),cells:[],initial:[],
     goal:[7,1],goalType:"reach",
     desc:"This time a function is ready for you: 🦘 Hop Over goes round one wall, all by itself. You only write the main program.",
     idea:"Walk up to the wall, then let the function do the hard part. After it, the robot stands right behind the wall.",
     sol:[mv,rep(2,[giftA,mv])]},
    {em:"🧱",name:"Walls Anywhere",diff:2,maxBlocks:6,gw:9,gh:3,allowed:["call","move","repeat","forever","if"],gifts:["hop"],
     start:{x:0,y:1,dir:1},tiles:hopWalls(9,[2,6]),cells:[],initial:[],
     goal:[8,1],goalType:"reach",
     desc:"The walls stand somewhere else every time. One main program has to get to the 🚩 on every board.",
     cases:[{tiles:hopWalls(9,[2,6])},{tiles:hopWalls(9,[4])},{tiles:hopWalls(9,[1,3,7])},
            {tiles:hopWalls(9,[3,5]),hidden:true}],
     idea:"Don't count steps. At every step ask one question: is there a wall in front of me? Then hop. If not, move.",
     sol:[{t:"forever",body:[iff("blocked",[giftA],[mv])]}]},
    {em:"🏰",name:"The Castle",diff:2,maxBlocks:6,gw:8,gh:4,allowed:["call","move","repeat"],gifts:["tower","wall"],
     start:{x:0,y:3,dir:1},tiles:[],initial:[],
     cells:[0,3,6].reduce((L,x)=>L.concat([[x,1],[x,2],[x,3]]),[]).concat([[1,3],[2,3],[4,3],[5,3]]),
     desc:"Two functions, one castle. Each of them builds its part and leaves the robot where the next part begins.",
     idea:"Read the plan from left to right and say its parts out loud. The same two come again.",
     sol:[rep(2,[giftA,giftB]),giftA]},
    {em:"🔀",name:"Swap Two",diff:2,maxBlocks:3,gw:4,gh:2,allowed:["call","move","if"],gifts:["swap"],sees:["bigger"],
     start:{x:0,y:1,dir:1},initial:[],cells:[],tiles:[],
     desc:"Put the two numbers in order, the smaller one first. 🔀 Swap trades them, but sometimes they are in order already.",
     cases:[{initial:row([3,1]),cells:sortedRow([3,1])},{initial:row([1,3]),cells:sortedRow([1,3])},
            {initial:row([5,2]),cells:sortedRow([5,2])},{initial:row([4,9]),cells:sortedRow([4,9]),hidden:true}],
     idea:"Swap only when it is needed. When is it needed? When the first number is bigger than the next one.",
     sol:[iff("bigger",[giftA])]},
    {em:"🚶",name:"One Walk",diff:2,maxBlocks:6,gw:5,gh:2,allowed:["call","move","repeat","if"],gifts:["swap"],sees:["bigger"],
     start:{x:0,y:1,dir:1},initial:[],cells:[],tiles:[],
     desc:"A longer row. In these rows one walk is enough: look at every two neighbours and 🔀 Swap those that stand the wrong way round.",
     cases:[{initial:row([4,1,2,3]),cells:sortedRow([4,1,2,3])},{initial:row([1,4,2,3]),cells:sortedRow([1,4,2,3])},
            {initial:row([2,1,4,3]),cells:sortedRow([2,1,4,3])},{initial:row([3,1,2,5]),cells:sortedRow([3,1,2,5]),hidden:true}],
     idea:"You already know what to do with two neighbours. Do it, take one step, and do it again.",
     sol:[rep(3,[iff("bigger",[giftA]),mv])]},
    {em:"🏅",name:"Sort the Row",diff:3,maxBlocks:8,gw:5,gh:2,allowed:["call","move","repeat","if"],gifts:["swap","back"],sees:["bigger"],
     start:{x:0,y:1,dir:1},initial:[],cells:[],tiles:[],
     desc:"Now any row at all, and one walk is not enough. 🏁 Back to Start brings the robot back, ready to walk the row again.",
     cases:[{initial:row([3,1,2]),cells:sortedRow([3,1,2])},{initial:row([4,3,2,1]),cells:sortedRow([4,3,2,1])},
            {initial:row([2,5,1,4]),cells:sortedRow([2,5,1,4])},{initial:row([5,4,3,2,1]),cells:sortedRow([5,4,3,2,1]),hidden:true}],
     idea:"One walk takes the biggest number to the end. Go back and walk again, as many times as the longest row may need.",
     sol:[rep(4,[rep(4,[iff("bigger",[giftA]),mv]),giftB])]},
    {em:"📈",name:"Biggest and Smallest",diff:2,maxBlocks:6,gw:6,gh:2,allowed:["call","setVar","changeVar","say"],gifts:["biggest","smallest"],
     start:{x:0,y:1,dir:1},initial:[],cells:[],tiles:[],
     goalType:"answer",question:"What do the biggest and the smallest number add up to?",
     desc:"These functions hand something back: the number they found goes into a 📦 variable. Use the two of them and 💬 Say the answer.",
     cases:[{initial:row([3,7,2]),expect:9},{initial:row([9,1,4]),expect:10},
            {initial:row([2,5,8,6]),expect:10},{initial:row([4,6,3,9,5]),expect:12,hidden:true}],
     idea:"First let both functions run. Then change one variable by the other, and say it.",
     sol:[giftA1("big"),giftB1("small"),addV("big","small"),sayV("big")]},
    {em:"🚚",name:"Every Number Home",diff:3,maxBlocks:6,gw:6,gh:2,allowed:["call","move","read","repeat","whileLoop"],gifts:["deliver"],
     start:{x:0,y:1,dir:1},initial:[],cells:[],tiles:[],
     desc:"🚚 Deliver has an input: tell it n, and it carries the block under the robot to place n on the top row. Bring every number home.",
     cases:[[3,1,2],[4,2,1,5],[1,5],[2,4,5,3,1]].map((L,i)=>{
       const c={initial:row(L),cells:L.map(n=>[n,0,n])}; if(i===3)c.hidden=true; return c; }),
     idea:"The number on the block is the place it belongs to. 📖 Read it into a variable and hand that variable to the function.",
     sol:[whil("brickHere",[rd("v"),{t:"call",fn:"A",args:[{k:"var",name:"v"}]},mv])]},
    {em:"🏆",name:"Flip to Sort",diff:3,maxBlocks:8,gw:6,gh:2,allowed:["call","repeat","setVar","changeVar"],gifts:["flip","where"],
     start:{x:0,y:1,dir:1},initial:[],cells:[],tiles:[],
     desc:"No swap here. ↔️ Flip turns the first n blocks around, and 🔍 Find the Biggest tells you which of them is the biggest.",
     cases:[[3,1,4,2],[2,4,1,3],[1,4,3,2],[4,2,3,1]].map((L,i)=>{
       const c={initial:L.map((n,x)=>[x+1,1,n]),cells:L.slice().sort((a,b)=>a-b).map((n,x)=>[x+1,1,n])};
       if(i===3)c.hidden=true; return c; }),
     idea:"Flip the biggest to the front, then flip it to the end. Now it is home, and the rest of the row is one shorter.",
     sol:[setN("n",4),rep(3,[{t:"call",fn:"B",args:[{k:"var",name:"n"}],outs:["p"]},
       {t:"call",fn:"A",args:[{k:"var",name:"p"}]},{t:"call",fn:"A",args:[{k:"var",name:"n"}]},addN("n",-1)])]},
   ]},

  {id:"algo",em:"🧠",name:"Algorithms",diff:3,coins:500,xp:260,needs:"bugs",
   desc:"Now the real thing: write ONE program that is right for every row we give it — including one you never see.",
   stages:[
    {em:"🔍",name:"Find the Biggest",diff:2,maxBlocks:10,gw:6,gh:2,allowed:CH_ALGO,
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"What is the biggest number in the row?",
     desc:"Walk the row, remember the biggest number you've seen, and 💬 Say it at the end. The rows are different every time — so no guessing.",
     cases:[{initial:row([3,7,2]),expect:7},{initial:row([9,1,4]),expect:9},
            {initial:row([2,5,8,6]),expect:8},{initial:row([4,4,1]),expect:4,hidden:true}],
     idea:"Keep the biggest number so far in a 📦 variable. At every block, if the new number is bigger, it becomes the biggest.",
     sol:[rd("best"),whil("brickHere",[rd("v"),iff(cmpV("v",">","best"),[setV("best","v")]),mv]),sayV("best")]},

    {em:"➕",name:"Add Up the Row",diff:2,maxBlocks:9,gw:6,gh:2,allowed:CH_ALGO,
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"What do all the numbers add up to?",
     desc:"Keep a running total: start at 0, and for every block you stand on, ➕ Change the total BY the number you just read.",
     cases:[{initial:row([1,2,3]),expect:6},{initial:row([5,5]),expect:10},
            {initial:row([2,4,6,8]),expect:20},{initial:row([7,3,1,9]),expect:20,hidden:true}],
     idea:"A total starts at 0 and grows: every time you read a number, add it to the total.",
     sol:[setN("s",0),whil("brickHere",[rd("v"),addV("s","v"),mv]),sayV("s")]},

    {em:"🔢",name:"Count the Big Ones",diff:2,maxBlocks:10,gw:6,gh:2,allowed:CH_ALGO,
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"How many numbers are bigger than 4?",
     desc:"Same walk, but this time only count the blocks that pass a test. Counting IF something is true is one of the most useful things a program does.",
     cases:[{initial:row([3,7,2,9]),expect:2},{initial:row([1,2,3]),expect:0},
            {initial:row([5,6,7,8]),expect:4},{initial:row([4,5,4,6]),expect:2,hidden:true}],
     idea:"A count starts at 0. Add 1 only when the number passes the test — that is a ❓ If inside the loop.",
     sol:[setN("c",0),whil("brickHere",[rd("v"),iff(cmpN("v",">",4),[addN("c",1)]),mv]),sayV("c")]},

    {em:"🎯",name:"Where Is It?",diff:3,maxBlocks:10,gw:6,gh:2,allowed:CH_ALGO,
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"Which position holds the 7? (the first block is position 0)",
     desc:"Search the row for the 7 and 💬 Say WHERE it was, not what it was. 📖 Read can tell the robot its own column.",
     cases:[{initial:row([3,7,2]),expect:1},{initial:row([7,1,4]),expect:0},
            {initial:row([2,5,8,7]),expect:3},{initial:row([1,2,7,4]),expect:2,hidden:true}],
     idea:"You want WHERE the 7 is, not the 7. When you find it, 📖 Read the robot's own column into a variable.",
     sol:[setN("p",0),whil("brickHere",[rd("v"),iff(cmpN("v","=",7),[rd("p","x")]),mv]),sayV("p")]},

    {em:"🧭",name:"Escape Any Maze",diff:3,maxBlocks:6,gw:5,gh:5,allowed:CH_ALGO,
     start:{x:0,y:0,dir:1},cells:[],initial:[],goal:[0,4],goalType:"reach",
     tiles:[[1,1,"wall",0],[2,1,"wall",0],[3,1,"wall",0],[1,2,"wall",0],[2,2,"wall",0],
            [3,2,"wall",0],[1,3,"wall",0],[2,3,"wall",0],[3,3,"wall",0]],
     desc:"Four different mazes, one program, only 6 blocks. Don't count steps — teach the robot to feel the wall and follow it round.",
     cases:[
      {gw:5,gh:5,start:{x:0,y:0,dir:1},goal:[0,4],
       tiles:[[1,1,"wall",0],[2,1,"wall",0],[3,1,"wall",0],[1,2,"wall",0],[2,2,"wall",0],
              [3,2,"wall",0],[1,3,"wall",0],[2,3,"wall",0],[3,3,"wall",0]]},
      {gw:6,gh:4,start:{x:0,y:0,dir:1},goal:[0,3],
       tiles:[[2,1,"wall",0],[3,1,"wall",0],[2,2,"wall",0],[3,2,"wall",0]]},
      {gw:4,gh:5,start:{x:0,y:0,dir:1},goal:[0,4],
       tiles:[[1,2,"wall",0],[2,2,"wall",0],[1,3,"wall",0]]},
      {gw:7,gh:5,start:{x:0,y:0,dir:1},goal:[0,4],hidden:true,
       tiles:[[2,2,"wall",0],[3,2,"wall",0],[4,2,"wall",0],[2,3,"wall",0],[4,3,"wall",0]]}],
     idea:"One rule for every maze, checked at every step, forever: blocked? Turn. Clear? Move.",
     sol:[{t:"forever",body:[iff("blocked",[tR],[mv])]}]},

    {em:"🔧",name:"One Job, Many Times",diff:3,maxBlocks:14,gw:6,gh:2,allowed:CH_ALGO,
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     desc:"Carry EVERY block up to the row above. Moving one block is nine steps — so don't write them over and over. Put them in 🔧 function A (lift · turn left · move · drop · turn right · move · turn right · move · turn left) and your main program becomes: 🔄 While a block is under me → 🔧 Call A.",
     cases:[{initial:plainRow(3),cells:aboveN(3)},
            {initial:plainRow(2),cells:aboveN(2)},
            {initial:plainRow(4),cells:aboveN(4)},
            {initial:plainRow(5),cells:aboveN(5),hidden:true}],
     preset:{main:[],routines:{A:[],B:[]}},
     idea:"A job you do many times gets a name: write it once in a 🔧 function, then call it as often as you need.",
     sol:{main:[whil("brickHere",[{t:"call",fn:"A"}])],routines:{A:LIFT_UP,B:[]}}},

    {em:"🏆",name:"Sort Any Row",diff:3,maxBlocks:40,gw:6,gh:2,allowed:CH_ALGO,
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     desc:"The real thing: put ANY row in order, smallest first. 🔧 Function A already holds a Swap — it trades the block under you with the one in front. Your job is the algorithm: walk the row comparing each block with the next, swap when they're the wrong way round, walk back to the start, and do that enough times.",
     cases:[{initial:row([3,1,2]),cells:sortedRow([3,1,2])},
            {initial:row([2,3,1]),cells:sortedRow([2,3,1])},
            {initial:row([4,3,2,1]),cells:sortedRow([4,3,2,1])},
            {initial:row([5,2,8,4]),cells:sortedRow([5,2,8,4]),hidden:true}],
     preset:{main:[],routines:{A:SWAP,B:[]}}, // the Swap is a gift; the algorithm isn't
     idea:"Walk the row comparing each block with the next, and swap when they're the wrong way round. Walk it enough times and the row is sorted.",
     sol:{main:[rep(4,[
            rd("b","ahead"),
            whil(cmpN("b",">",0),[
              rd("a","here"),
              iff(cmpV("a",">","b"),[{t:"call",fn:"A"}],[mv]),
              rd("b","ahead")]),
            tL,tL,                                  // turn around and walk home
            rd("cx","x"),
            whil(cmpN("cx",">",0),[mv,rd("cx","x")]),
            tL,tL])],
          routines:{A:SWAP,B:[]}}},
   ]},

  /* ---------- 8. numbers: the sums, two questions in one, and leaving a loop ----------
     A block at a time, and each in a level that cannot be done without it: 🧮 in
     the first two, "and" with ≥ ≤, "or" where two Ifs would count one twice, 🛑
     where the only loop on offer never ends. Every level hands out only what it
     needs, so the palette stays short (test/algorithms.js). */
  {id:"numbers",em:"🧮",name:"Numbers",diff:3,coins:600,xp:320,needs:"algo",
   desc:"Times, share out, what is left over: with a few sums your robot can answer questions people have asked for two thousand years.",
   stages:[
    {em:"🌳",name:"Rows of Trees",diff:1,maxBlocks:5,gw:4,gh:2,allowed:["move","read","calc","say"],
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"How many trees are there in all?",
     desc:"The first block says how many rows of trees there are, the next one how many trees in a row. 🧮 Work Out does the sum and puts it in a box.",
     cases:[{initial:row([3,4]),expect:12},{initial:row([5,2]),expect:10},
            {initial:row([7,1]),expect:7},{initial:row([6,8]),expect:48,hidden:true}],
     idea:"Three rows of four trees are 3 × 4. Read both numbers into boxes, and let 🧮 do the times.",
     sol:[rd("a"),rd("b","ahead"),chCalc("x","a","*","b"),sayV("x")]},

    {em:"🎲",name:"Every Third One",diff:2,maxBlocks:9,gw:6,gh:2,allowed:["move","whileLoop","if","setVar","changeVar","read","calc","say"],
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"How many of the numbers can be shared among 3?",
     desc:"Share 7 among 3 and 1 is left over. Share 6 and nothing is. The % in 🧮 Work Out gives you what is LEFT OVER.",
     cases:[{initial:row([3,4,9]),expect:2},{initial:row([5,7]),expect:0},
            {initial:row([6,3,12,8]),expect:3},{initial:row([9,10,15]),expect:2,hidden:true}],
     idea:"A number can be shared among 3 when nothing is left over: work out number % 3 and ask if it is 0.",
     sol:[setN("c",0),whil("brickHere",[rd("v"),chCalc("r","v","%",3),iff(cmpN("r","=",0),[addN("c",1)]),mv]),sayV("c")]},

    {em:"🎯",name:"Just Right",diff:2,maxBlocks:7,gw:6,gh:2,allowed:["move","whileLoop","if","andor","setVar","changeVar","read","say"],
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"How many numbers are from 3 to 6?",
     desc:"Not too small AND not too big. Tap ＋ and on the ❓ If to ask two things in one question. 3 and 6 count too, so you need ≥ and ≤.",
     cases:[{initial:row([3,7,2,6]),expect:2},{initial:row([1,8]),expect:0},
            {initial:row([4,5,3]),expect:3},{initial:row([6,2,3,9]),expect:2,hidden:true}],
     idea:"A number is just right when it is ≥ 3 and also ≤ 6. Both have to be true, so join them with “and”.",
     sol:[setN("c",0),whil("brickHere",[rd("v"),iff({and:[cmpN("v",">=",3),cmpN("v","<=",6)]},[addN("c",1)]),mv]),sayV("c")]},

    {em:"🐝",name:"Fizz Buzz",diff:2,maxBlocks:10,gw:6,gh:2,allowed:["move","whileLoop","if","andor","setVar","changeVar","read","calc","say"],
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"How many numbers can be shared among 3 or among 5?",
     desc:"A famous one! 15 can be shared both ways, and it still counts only ONCE. Tap the word “and” between two questions to turn it into “or”.",
     cases:[{initial:row([3,4,5]),expect:2},{initial:row([15,2]),expect:1},
            {initial:row([9,10,7,30]),expect:3},{initial:row([1,45,25,8]),expect:2,hidden:true}],
     idea:"Work out what is left over from 3 and what is left over from 5, each in its own box. One question asks if this one or that one is 0.",
     sol:[setN("c",0),whil("brickHere",[rd("v"),chCalc("a","v","%",3),chCalc("b","v","%",5),
       iff({or:[cmpN("a","=",0),cmpN("b","=",0)]},[addN("c",1)]),mv]),sayV("c")]},

    {em:"🛑",name:"Stop at the Zero",diff:2,maxBlocks:9,gw:7,gh:2,allowed:["move","forever","if","brk","setVar","changeVar","read","say"],
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"What do the numbers before the 0 add up to?",
     desc:"♾️ Forever never ends by itself. 🛑 Stop Loop gets the robot out of it, and the program goes on with the block after the loop.",
     cases:[{initial:row([3,4,0,9]),expect:7},{initial:row([5,0]),expect:5},
            {initial:row([2,2,6,0,7]),expect:10},{initial:row([1,8,3,0,1,1]),expect:12,hidden:true}],
     idea:"Inside the loop, read a number first. If it is 0, stop the loop. If not, add it and move on.",
     sol:[setN("s",0),{t:"forever",body:[rd("v"),iff(cmpN("v","=",0),[chBrk]),addV("s","v"),mv]},sayV("s")]},

    {em:"🧪",name:"Is It Prime?",diff:3,maxBlocks:12,gw:4,gh:2,allowed:["whileLoop","if","brk","setVar","changeVar","read","calc","say"],
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"Is the number prime? Say 1 for yes and 0 for no.",
     desc:"A prime can't be shared out evenly, except among 1 and itself. Try 2, then 3, then 4 … and the moment one of them fits, you know: 🛑 no need to go on.",
     cases:[{initial:row([7]),expect:1},{initial:row([9]),expect:0},
            {initial:row([17]),expect:1},{initial:row([49]),expect:0,hidden:true}],
     idea:"Begin by saying yes: put 1 in a box. Then try every number from 2 up. If nothing is left over, the answer turns to 0 and the loop can stop.",
     sol:[rd("n"),setN("p",1),setN("d",2),whil(cmpV("d","<","n"),[chCalc("r","n","%","d"),
       iff(cmpN("r","=",0),[setN("p",0),chBrk]),addN("d",1)]),sayV("p")]},

    {em:"✂️",name:"Take It Apart",diff:3,maxBlocks:9,gw:4,gh:2,allowed:["whileLoop","setVar","changeVar","read","calc","say"],
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"What do the digits of the number add up to?",
     desc:"47 is 4 and 7, so the answer is 11. How do you get at a digit? Share 47 among 10: you get 4, and 7 is left over.",
     cases:[{initial:row([47]),expect:11},{initial:row([305]),expect:8},
            {initial:row([9]),expect:9},{initial:row([678]),expect:21,hidden:true}],
     idea:"n % 10 is the last digit: add it. n ÷ 10 is the number without it. Go round while there is still a number.",
     sol:[rd("n"),setN("s",0),whil(cmpN("n",">",0),[chCalc("d","n","%",10),addV("s","d"),chCalc("n","n","/",10)]),sayV("s")]},

    {em:"📏",name:"The Longest Piece",diff:3,maxBlocks:9,gw:4,gh:2,allowed:["whileLoop","setVar","read","calc","say"],
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"How long is the longest piece that fits both ropes exactly?",
     desc:"Two ropes, cut into equal pieces with nothing wasted, as long as they can be. Ropes of 12 and 18 make pieces of 6. Euclid wrote this program 2,300 years ago!",
     cases:[{initial:row([12,18]),expect:6},{initial:row([20,8]),expect:4},
            {initial:row([7,3]),expect:1},{initial:row([48,36]),expect:12,hidden:true}],
     idea:"Measure the long rope with the short one and look at what is left over. Now do the same with the short rope and the leftover, until nothing is left.",
     sol:[rd("a"),rd("b","ahead"),whil(cmpN("b","!=",0),[chCalc("r","a","%","b"),setV("a","b"),setV("b","r")]),sayV("a")]}
   ]},

  /* ---------- 9. lists: one box for a whole row ----------
     The robot sees a row one block at a time and it is gone. A list keeps it,
     so a question about the whole row can be asked after the walk. From the
     fourth level the walk is handed out written (`preset`): it has been learned,
     and what is left to write is the idea of the level. */
  {id:"lists",em:"📋",name:"Lists",diff:3,coins:800,xp:400,needs:"numbers",
   desc:"One box that holds a whole row. Remember it, turn it round, search it, and put it in order without lifting a single block.",
   stages:[
    {em:"📋",name:"Remember the Row",diff:1,maxBlocks:7,gw:6,gh:2,allowed:["move","whileLoop","read","listNew","listAdd","say"],
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"What are all the numbers, in order?",
     desc:"A box holds one number. A 📋 list holds as many as you like, in order. Make a new list, walk the row, add every number to it, and 💬 Say the whole list.",
     cases:[{initial:row([3,7,2]),expect:"[3, 7, 2]"},{initial:row([9,1]),expect:"[9, 1]"},
            {initial:row([4,4,8,5]),expect:"[4, 4, 8, 5]"},{initial:row([6,2,6]),expect:"[6, 2, 6]",hidden:true}],
     idea:"The 📋 New List goes before the loop, so it starts empty once. Inside the loop: read, add, move.",
     sol:CH_ROW_IN.concat([sayV("nums")])},

    {em:"🗝️",name:"Look It Up",diff:2,maxBlocks:9,gw:7,gh:2,allowed:["move","whileLoop","read","listNew","listAdd","listGet","say"],
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"The first block says a place. Which number is there?",
     desc:"Places in a list are counted from 0, so the first number is at place 0. If the row is 2 5 8 9, the first block says 2, and at place 2 stands the 8.",
     cases:[{initial:row([2,5,8,9]),expect:8},{initial:row([1,4,6]),expect:4},
            {initial:row([3,7,7,1,5]),expect:1},{initial:row([4,2,9,6,3]),expect:3,hidden:true}],
     idea:"Put the whole row in a list first. The number at place 0 is itself a place: look there next.",
     sol:CH_ROW_IN.concat([chGet("p","nums",0),chGet("x","nums","p"),sayV("x")])},

    {em:"🏁",name:"Bigger Than the Last",diff:2,maxBlocks:12,gw:6,gh:2,allowed:["move","whileLoop","if","setVar","changeVar","read","listNew","listAdd","eachLoop","say"],
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"How many numbers are bigger than the last one?",
     desc:"You only find out which one is last at the end of the row, and then it is too late to look again. Unless you kept them! 🔂 For Each goes over a list, one number at a time.",
     cases:[{initial:row([5,9,2,4]),expect:2},{initial:row([1,2,3]),expect:0},
            {initial:row([8,7,6,5]),expect:3},{initial:row([4,6,4,4]),expect:1,hidden:true}],
     idea:"After the walk, the box you read into still holds the last number. Now go over the list and count the ones that are bigger.",
     sol:CH_ROW_IN.concat([setN("c",0),chEach("x","nums",[iff(cmpV("x",">","v"),[addN("c",1)])]),sayV("c")])},

    {em:"📈",name:"Above Average",diff:3,maxBlocks:16,gw:6,gh:2,allowed:["move","whileLoop","if","setVar","changeVar","read","calc","listNew","listAdd","eachLoop","say"],
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"How many numbers are bigger than the average?",
     desc:"The average is everything added up, shared among how many there are. The robot already puts the row in a list. 📖 Read can tell you how many are in it.",
     cases:[{initial:row([2,4,9]),expect:1},{initial:row([1,1,1]),expect:0},
            {initial:row([10,2,6,6]),expect:1},{initial:row([1,9,8,2]),expect:2,hidden:true}],
     preset:{main:CH_ROW_IN,routines:{}},
     idea:"Go over the list twice. The first time add everything up, then share it among how many there are. The second time count what is bigger.",
     sol:CH_ROW_IN.concat([setN("s",0),chEach("x","nums",[addV("s","x")]),chLen("n","nums"),chCalc("a","s","/","n"),
       setN("c",0),chEach("x","nums",[iff(cmpV("x",">","a"),[addN("c",1)])]),sayV("c")])},

    {em:"🔄",name:"Turn It Round",diff:3,maxBlocks:13,gw:6,gh:2,allowed:["move","whileLoop","repeat","read","listNew","listAdd","listPop","say"],
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"What is the row from the last number to the first?",
     desc:"Think of a pile of plates: the last one you put on is the first one you take off. 📤 Take from List takes a number out and hands it to you.",
     cases:[{initial:row([3,7,2]),expect:"[2, 7, 3]"},{initial:row([9,1]),expect:"[1, 9]"},
            {initial:row([4,4,8,5]),expect:"[5, 8, 4, 4]"},{initial:row([1,2,3,4,5]),expect:"[5, 4, 3, 2, 1]",hidden:true}],
     preset:{main:CH_ROW_IN,routines:{}},
     idea:"Make a second list. Take the last number out of the first one and add it to the second, as many times as there are numbers.",
     sol:CH_ROW_IN.concat([chNew("back"),chLen("n","nums"),{t:"repeat",n:3,src:"n",body:[chPop("x","nums","last"),chAdd("back","x")]},sayV("back")])},

    {em:"🔍",name:"Seen It Before",diff:3,maxBlocks:13,gw:7,gh:2,allowed:["move","whileLoop","if","brk","setVar","changeVar","read","listNew","listAdd","eachLoop","say"],
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"How many blocks show a number that already came before?",
     desc:"At every block, look back at all the numbers you kept so far. In 7 7 7 the answer is 2. Found it? 🛑 Stop looking, or you will count it twice.",
     cases:[{initial:row([3,5,3]),expect:1},{initial:row([1,2,4]),expect:0},
            {initial:row([7,7,7]),expect:2},{initial:row([2,9,2,9,2]),expect:3,hidden:true}],
     idea:"First look for the new number in the list, and only then add it. When it is found, count one and stop the loop you are in.",
     sol:[chNew("nums"),setN("c",0),whil("brickHere",[rd("v"),chEach("x","nums",[iff(cmpV("x","=","v"),[addN("c",1),chBrk])]),
       chAdd("nums","v"),mv]),sayV("c")]},

    {em:"↔️",name:"The Same Both Ways",diff:3,maxBlocks:16,gw:7,gh:2,allowed:["move","whileLoop","if","setVar","read","listNew","listAdd","listPop","say"],
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"Does the row read the same from both ends? Say 1 for yes and 0 for no.",
     desc:"3 7 3 does, and so does 4 6 6 4. Take one number from each end of the list and compare them. Then the next two, for as long as there are two.",
     cases:[{initial:row([3,7,3]),expect:1},{initial:row([1,2]),expect:0},
            {initial:row([4,6,6,4]),expect:1},{initial:row([5,1,2,5]),expect:0,hidden:true}],
     preset:{main:CH_ROW_IN,routines:{}},
     idea:"Start with yes. While the list has more than one number, take the first and the last. If they are different, the answer is no.",
     sol:CH_ROW_IN.concat([setN("ok",1),chLen("n","nums"),whil(cmpN("n",">",1),[chPop("a","nums","first"),chPop("b","nums","last"),
       iff(cmpV("a","!=","b"),[setN("ok",0)]),chLen("n","nums")]),sayV("ok")])},

    {em:"🏆",name:"Sort It in Your Head",diff:3,maxBlocks:20,gw:6,gh:2,allowed:["move","whileLoop","countLoop","if","read","calc","listNew","listAdd","listGet","listSet","say"],
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     goalType:"answer",question:"What is the row in order, smallest first?",
     desc:"You sorted blocks by carrying them. In a list nobody has to walk: look at two neighbours, and if they are the wrong way round, put each in the other's place.",
     cases:[{initial:row([3,1,2]),expect:"[1, 2, 3]"},{initial:row([2,3,1]),expect:"[1, 2, 3]"},
            {initial:row([4,3,2,1]),expect:"[1, 2, 3, 4]"},{initial:row([5,2,8,4]),expect:"[2, 4, 5, 8]",hidden:true}],
     preset:{main:CH_ROW_IN,routines:{}},
     idea:"🔢 Count j from 1 to the last place and compare place j with the one before it. One pass moves the biggest to the end, so do the whole pass once for every number.",
     sol:CH_ROW_IN.concat([chLen("n","nums"),chCalc("n","n","-",1),chCount("i","n",[chCount("j","n",[chCalc("k","j","-",1),chGet("a","nums","k"),chGet("b","nums","j"),
       iff(cmpV("a",">","b"),[chPut("nums","k","b"),chPut("nums","j","a")])])]),sayV("nums")])}
   ]}
];
/* a chapter by its name, or an island the boat found (isles.js) */
function puzzlePack(id){return PUZZLE_PACKS.find(p=>p.id===id)||(typeof islePackOf==="function"?islePackOf(id):null);}
function puzzleDone(p){return !!(player.projects&&player.projects["pack_"+p.id]);}
/* The chapters' page is the 🗺️ Island Path (island.js): one road of stops,
   a region per chapter. It replaced the seven chapter cards (v254). */
function renderPuzzleSection(el){
  if(typeof renderIsland==="function")renderIsland(el);
}

/* ---------------- 🐞 a bug level, under its board ----------------
   "Tap Blocks to write your program" is wrong on a level whose program is
   already written, so a bug level says what to do instead: press ▶, then
   drag the time machine back to the step where it goes wrong. The line
   steps aside once the bar is there (css: #mgPanel.tm), as the usual hint
   does. And once the player has changed the program, a way back to the
   buggy one — undo only reaches as far as this visit, and a level left
   half-fixed yesterday is today's mess. */
const bugSig=p=>JSON.stringify(p||[],(k,v)=>k==="uid"?undefined:v);
function bugHuntOn(){
  const p=typeof mgState!=="undefined"&&mgState&&mgState.proj;
  return !!(p&&p.bug&&p.preset&&!mgState.creator);
}
function bugHuntSync(){
  const on=bugHuntOn(), panel=$("mgPanel"), back=$("mgBugBack");
  if(panel&&panel.classList.contains("bug")!==on)panel.classList.toggle("bug",on);
  if(!back)return;
  const hide=!on||!mgRobot||bugSig(packProg(mgRobot))===bugSig(mgState.proj.preset);
  if(back.hidden!==hide)back.hidden=hide;
}
(function(){
  const back=$("mgBugBack"); if(!back)return;
  back.addEventListener("click",()=>{
    if(!bugHuntOn()||!mgRobot)return;
    if(mgState.running)mgStop();
    pushUndo();                        // ↶ takes it back again
    applyProg(mgRobot,mgState.proj.preset);
    selBlock=null;elseSel=null;selHole=null;
    programChanged();
    toast("🐞 The buggy program is back.");
  });
})();
