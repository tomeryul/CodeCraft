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
     desc:"Carry EVERY block up to the row above. Moving one block is nine steps — so don't write them over and over. Put them in 🔧 routine A (lift · turn left · move · drop · turn right · move · turn right · move · turn left) and your main program becomes: 🔄 While a block is under me → 🔧 Call A.",
     cases:[{initial:plainRow(3),cells:aboveN(3)},
            {initial:plainRow(2),cells:aboveN(2)},
            {initial:plainRow(4),cells:aboveN(4)},
            {initial:plainRow(5),cells:aboveN(5),hidden:true}],
     preset:{main:[],routines:{A:[],B:[]}},
     idea:"A job you do many times gets a name: write it once in a 🔧 function, then call it as often as you need.",
     sol:{main:[whil("brickHere",[{t:"call",fn:"A"}])],routines:{A:LIFT_UP,B:[]}}},

    {em:"🏆",name:"Sort Any Row",diff:3,maxBlocks:40,gw:6,gh:2,allowed:CH_ALGO,
     start:{x:0,y:1,dir:1},cells:[],initial:[],tiles:[],
     desc:"The real thing: put ANY row in order, smallest first. 🔧 Routine A already holds a Swap — it trades the block under you with the one in front. Your job is the algorithm: walk the row comparing each block with the next, swap when they're the wrong way round, walk back to the start, and do that enough times.",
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
];
function puzzlePack(id){return PUZZLE_PACKS.find(p=>p.id===id)||null;}
function puzzleDone(p){return !!(player.projects&&player.projects["pack_"+p.id]);}
// a chapter card per pack — the same compact ccCard as the rest of the sheet,
// with the level track tucked inside the card body.
function renderPuzzleSection(el){
  const h=document.createElement("h4");h.className="qsec";
  h.textContent="🧩 Puzzle Chapters — learn every trick";
  el.appendChild(h);
  let hot=true; // glow marks only the suggested next chapter
  for(const pack of PUZZLE_PACKS){
    const done=puzzleDone(pack);
    // No chapter is locked any more — `needs` is a suggested order, not a gate.
    const need=pack.needs?puzzlePack(pack.needs):null;
    const after=(need&&!puzzleDone(need))?need:null;
    const isHot=!done&&!after&&hot; if(isHot)hot=false;
    /* ⭐ The stars a chapter has earned (stars.js) took the place of its
       difficulty stars beside the name: two rows of stars meaning two
       different things on one card read as one. */
    const won=typeof starsOf==="function"?starsOf(pack):null;
    const card=ccCard(el,{em:done?"🏆":pack.em,name:esc(pack.name),done,hot:isHot,
      meta:'<i>🎬 '+pack.stages.length+' lv</i> · '+pack.coins+' 🪙'+
        (won?' · <span class="star-sum" role="img" aria-label="'+won[0]+' of '+won[1]+' stars"><i class="star on"></i>'+won[0]+'/'+won[1]+'</span>':'')+
        (after?' · 💡 easier after '+esc(after.name):''),
      desc:esc(pack.desc),
      badge:done?"🔁":"▶",
      /* ⚡ its first level, the first time (power.js); a finished chapter is yours */
      ticket:done?null:"pack_"+pack.id+"_0",
      onTap:()=>{$("projects").classList.remove("open");packEnter(pack,0);}});
    // every level is its own door: tap a dot to jump straight into that level
    const tr=document.createElement("div");tr.className="acad-track"+(won?" star-track":"");
    pack.stages.forEach((s,i)=>{
      const d=document.createElement("span");
      // a level is done once it has a star, or when its whole chapter was
      // cleared before stars existed
      const k=won?starsGet("pack_"+pack.id+"_"+i):0;
      d.className="acad-dot tapp "+((done||k)?"done":"soon");
      d.title=s.name+" — Level "+(i+1);d.textContent=s.em;
      if(won){
        const m=document.createElement("i");m.className="star-mini";m.setAttribute("aria-hidden","true");
        m.innerHTML='<i class="star'+(k>0?" on":"")+'"></i><i class="star'+(k>1?" on":"")+'"></i><i class="star'+(k>2?" on":"")+'"></i>';
        d.appendChild(m);
      }
      d.addEventListener("click",e=>{e.stopPropagation();
        const go=()=>{$("projects").classList.remove("open");packEnter(pack,i);};
        if(typeof powerTicket==="function")powerTicket("pack_"+pack.id+"_"+i,go); else go();});
      tr.appendChild(d);
    });
    card.querySelector(".pmain").appendChild(tr);
  }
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
    selBlock=null;elseSel=null;
    programChanged();
    toast("🐞 The buggy program is back.");
  });
})();
