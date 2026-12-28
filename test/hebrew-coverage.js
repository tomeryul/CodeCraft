/* Every screen, in Hebrew, with nothing left in English
   (docs/design-audit.md, stage 6).
   test/hebrew.js checks that the Hebrew layer works; this one walks the
   whole game in Hebrew — every page, level, designer, card — and fails on
   any English word still on screen, in the text or in a label VoiceOver
   reads (aria-label, title, placeholder). A new string shipped without its
   translation fails here, instead of reaching a child who reads Hebrew.
   And two things the words themselves cannot show (v285): a line made of
   separate pieces that stands in English order (a row of them too, v287), and
   two words that touch.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/hebrew-coverage.js */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const CHROME = process.env.CHROME_PATH || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const LAUNCH = fs.existsSync(CHROME) ? { executablePath: CHROME } : {};
const APP = 'file://' + path.join(ROOT, 'index.html');

let pass = 0, fail = 0;
const ck = (n, ok, d) => { ok ? pass++ : fail++;
  console.log((ok ? '  ✅ ' : '  ❌ ') + n + (ok ? '' : ' — ' + JSON.stringify(d))); };
const wait = ms => new Promise(r => setTimeout(r, ms));

/* Words that are right in Latin letters in Hebrew too: names (the game,
   a robot, the language Python), the "English" button that
   names the other language, 2D/3D, and the web-page maker's CSS words,
   which are code — and "builder", the name a new player starts with until
   they pick one (it is their name, and it is what their published levels
   carry), and the two names in this suite's own program (`ALGO`): a list and
   a function are called what the player calls them. Anything else in Latin
   letters is a missing translation. */
const OK = /^(CodeCraft|Byte|Robo|Python|AI|2D|3D|HTML|CSS|px|English|kid|example|com|margin|border|padding|content|hat|div|span|class|id|builder|nums|fetch|v\d+|x\d+)$/;

/* a player's first program, `prog`, open in the world's editor */
const FIRST = prog => `player.journey={claimed:{academy:1}};player.village={};player.orders=0;robots.length=1;selRobot=0;stopRobot(robots[0]);` +
  `robots[0].program=${prog};reUid(robots[0].program);$('editor').classList.add('open');setTab('blocks');renderProgram();fsSync()`;

/* a program of every memory block there is */
const ALGO = `for(const k in unlocks)unlocks[k]=true;(()=>{const v=x=>typeof x==='string'?{k:'var',name:x}:{k:'num',n:x};stopRobot(robots[0]);selRobot=0;edTarget='main';
  robots[0].routines={A:{name:'fetch',params:['n'],body:[{t:'chop'}]}};for(const id of ROUTINE_IDS)routineOf(robots[0],id);
  robots[0].program=[{t:'listNew',list:'nums'},{t:'read',name:'d',src:'dist',opt:'tree'},{t:'calc',name:'x',a:v('d'),op:'*',b:v(2)},{t:'forever',body:[
    {t:'if',cond:{or:[{var:'x',op:'>=',val:v(3)},'!bagFull']},body:[{t:'listAdd',list:'nums',val:v('x')},{t:'brk'}],els:[]},{t:'if',cond:{and:['tired','bagFull']},body:[],els:[]}]},
    {t:'listGet',name:'x',list:'nums',at:v(0)},{t:'listSet',list:'nums',at:v(0),val:v('x')},{t:'listPop',name:'x',list:'nums',end:'last'},{t:'listPop',name:'x',list:'nums',end:'first'},
    {t:'eachLoop',name:'x',list:'nums',body:[{t:'say',val:v('x')}]},{t:'read',name:'n',src:'len',opt:'nums'},{t:'read',name:'w',src:'bag',opt:'wood'},{t:'read',name:'w',src:'bank',opt:'wood'},{t:'call',fn:'A',args:[v(1)],outs:['x']},{t:'brk'}];
  reUid(robots[0].program);reUid(robots[0].routines.A.body);renderPalette();$('editor').classList.add('open');setTab('blocks');renderProgram();})()`;

/* the n-th building's site with everything on it, ready to be made */
const WORKS_ON = `player.village={open:1,n:6,got:{}};player.jobs={hi:1};villageSync();checkUnlocks();JOBS.forEach(J=>jobsState()[J.id].hi=1);HELD.length=0`;
/* a town where things were built with code (plans.js): a house stands in the list,
   and `then` */
const PLAN = then => `(()=>{${WORKS_ON};player.plans=null;for(const k of ['loops','logic','vars','funcs','calc'])unlocks[k]=true;const P=planState();coins=9000;` +
  `const code=l=>{planCode();R().program=l;reUid(R().program);programChanged();};const ran=()=>{for(let i=0;i<4000&&siteBot.running;i++){siteBot.nextAct=0;tickRobot(siteBot);}planRan=false;planOver(siteBot,true);};` +
  `const own=l=>{const p=planOwnSpot();planOwn(p.x,p.y,null);code(l);};const HOUSE=[{t:'repeat',n:3,body:[{t:'build',opt:'roof'},{t:'move'}]},{t:'turnR'},{t:'move'},{t:'build',opt:'window'},{t:'build',opt:'door'}];` +
  `const made=(l,nm)=>{own(l);$('runBtn').click();ran();const L=planOwnKeep(nm);planWon=null;planDance=0;planLeave();navHome();return L;};${then}})()`;
/* the Deep (deep.js) with the laws of the first `n` layers taught, Rocky where
   that program stops, and `then` */
const DEEP = (n, then) => `(()=>{${WORKS_ON};totals.collected=90000;player.deep={g:1,o:1,i:1};player.chase={v:1,i:1};villageSync();const d=deepState(),C=deepCave(),R0=[['rock','mine'],['water','bridge'],['wall','search'],['crystal','take']];` +
  `d.r=R0.map(q=>({w:[q[0]],d:q[1]}));for(let l=0;l<${n};l++)for(const r of CC_DEEP.rulesOf(C.lawOf(l)))d.r.push({w:r.when,d:r.do,l});const run=deepDescend();d.best=run.depth;d.u=Math.floor(d.best/50);deepStopped(run);villageSync();HELD.length=0;` +
  `const U=CC_DEEPUI,q=c=>document.querySelector('#deep '+c),down=r=>{if(r)d.r=r.map(q=>({w:q[0].split('+'),d:q[1]}));U.go();for(let i=0;i<9000&&U.s.state==='run';i++)U.tick(60);U.tell(true);};${then}})()`;
/* Run, Rocky! (chase.js) for a player with three friends, and `then`. `down` is a way
   down by the suites' own player, as far as `until` */
const RUN = then => `(()=>{${WORKS_ON};player.deep={g:1,o:1,i:1};player.chase={v:1,i:2,c:3,lv:1,top:[0,187,120,60],gems:640,fr:{0:2,1:1,2:1},team:[0,1],runs:4,looks:[0,1]};villageSync();HELD.length=0;chaseShow();` +
  `const U=CC_CHASEUI,q=c=>document.querySelector('#chase '+c),cur=()=>CC_CHASEKEYS.cur(),down=(lv,until,rec,who)=>CHASE_DOWN(lv,who||'perfect',7,{rec,until});${then}})()`;
const ALL9 = '{0:1,1:1,2:1,3:1,4:1,5:1,6:1,7:1,8:1}';
/* the bar in the world, when there is nothing of the journey or of the village left to say */
const BAR = `powerState();for(const m in PW_GATE)powerState().tried[m]=1;JOURNEY.forEach(s=>journeyState().claimed[s.id]=1);navHome();renderJourney()`;
const SITE = n => `player.village={open:1,n:${n},got:Object.assign({},VILLAGE[${n}].need),ready:Date.now()};villageSync();while(robots.length<4)robots.push(makeRobot(homePos.x+2,homePos.y+1))`;

const PAGES = [
  ['the world', 'navHome()'],
  ['the menu', 'hubOpen()'],
  /* the tab bar's other two pages, and the bar itself on the world */
  ['tab: create', "hubOpen('create')"], ['tab: me', "hubOpen('me')"],
  ...['academy', 'python', 'puzzles', 'builds', 'tower', 'cyber', 'mine', 'community', 'account', 'village'].map(k => ['page: ' + k, `hubOpen();hubPage('${k}')`]),
  /* the Robot Village while it is being built (the Forge: every kind of row and
     button), and once it is done */
  ['the village, building', "player.village={open:1,n:3,got:{wood:4}};stash.iron=3;robots.length=Math.min(robots.length,2);villageSync();hubOpen();hubPage('village')"],
  ['the village, done', "player.village={open:1,n:6,got:{}};villageSync();hubOpen();hubPage('village')"],
  ['the village on the bar', "player.village={open:1,n:1,got:{}};villageSync();JOURNEY.forEach(s=>journeyState().claimed[s.id]=1);navHome();renderJourney()"],
  ['the shop', 'openShop()'], ['style', 'styleOpen()'], ['settings', 'openSettings()'],
  ['orders', 'ordersOpen()'], ['quests', "renderQuests();$('quests').classList.add('open')"],
  ['my functions', 'openFuncLib()'], ['the design guide', 'openGuide()'], ['help', 'openHelp()'], ['help, every answer open', "openHelp();document.querySelectorAll('#help .hp-qb').forEach(b=>b.click())"],
  ['the market panel', "navHome();totals.earned=Math.max(1,totals.earned);$('ticker').classList.add('open');renderMarket()"],
  ['the editor', "$('editor').classList.add('open');setTab('blocks');renderProgram()"],
  /* the Python tab is an editor now, with words of its own round the code:
     empty, with a mistake in it (the message has code in it, in <code>), and
     with a block that is still locked */
  ['the python tab, empty', "$('editor').classList.add('open');R().program=[];renderProgram();setTab('python')"],
  ['the python tab, a mistake', "$('editor').classList.add('open');setTab('python');CC_PY.type('# x\\nrobot.jupm()')"],
  ['the python tab, a locked block', "$('editor').classList.add('open');setTab('python');unlocks.loops=false;CC_PY.type('# x\\nfor i in range(3):\\n    robot.chop()')"],
  ['a level', 'packEnter(PUZZLE_PACKS[1],0)'], ['its blocks', "packEnter(PUZZLE_PACKS[1],0);setTab('blocks')"],
  ['its python', "packEnter(PUZZLE_PACKS[1],0);setTab('python')"],
  ['a lesson, full height', "academyEnter(2);$('edMax').click()"],
  /* a 🐍 Python lesson: its card says things about code (pytrack.js keeps
     both languages), and its empty editor names the first line */
  ['a python lesson', 'pyTrackEnter(0)'],
  ['a python lesson, full height', "pyTrackEnter(6);$('edMax').click()"],
  ['a python lesson, its editor', "pyTrackEnter(3);setTab('python');CC_PY.type('# x\\n')"],
  ['a tower level', 't3Enter(TOWER_LEVELS[1])'], ['a cyber level', 'CC_CYBER.enter(CC_CYBER.levels[0])'],
  ['an errand', "packEnter(PUZZLE_PACKS.find(p=>p.id==='errands'),0)"],
  /* 🐞 a Bug Hunt level: its own line under the board, and once the program
     has been changed, the way back to the buggy one */
  ['ready-made functions', "packEnter(PUZZLE_PACKS.find(p=>p.id==='toolbox'),5)"],
  ['inside one', "packEnter(PUZZLE_PACKS.find(p=>p.id==='toolbox'),7);document.querySelector('#routineTabs .rtab.gf').click()"],
  ['a bug hunt', "packEnter(PUZZLE_PACKS.find(p=>p.id==='bugs'),6)"],
  ['a bug hunt, changed', "packEnter(PUZZLE_PACKS.find(p=>p.id==='bugs'),0);mgRobot.program.pop();programChanged();setTab('board')"],
  ['the designer', "window.askYes=(o,then)=>then();mgEnterCreator();setTab('board')"],
  ['the designer, design tab', "window.askYes=(o,then)=>then();mgEnterCreator();setTab('design')"],
  ['the designer in 3D', "window.askYes=(o,then)=>then();mgEnterCreator();setTab('board');t3SetMode(true)"],
  ['the designer in Cyber', "window.askYes=(o,then)=>then();mgEnterCreator();setTab('board');$('cyBtn').click()"],
  /* 📤 a level sent to a friend (share.js): the card with its code, the
     card a level arrives on (the name is the player's own text, so it is a
     Hebrew one here), and My Challenges with a friend's level and pack */
  ['the send card', "window.askYes=(o,then)=>then();mgEnterCreator();setTab('design');const p=mgState.proj;p.cells=[[2,1]];p.name='מבוך';mgState.solved=true;mgCreatorUI();shareFromCreator()"],
  ['the send card, copied', "window.askYes=(o,then)=>then();mgEnterCreator();const p=mgState.proj;p.cells=[[2,1]];p.name='מבוך';mgState.solved=true;mgCreatorUI();navigator.clipboard.writeText=()=>Promise.resolve();shareFromCreator();setTimeout(()=>document.querySelector('#shareCard .sh-go').click(),300)"],
  ['a level from a friend', "ccShare.link({pack:true,name:'שלושה',diff:1,stages:[0,1,2].map(i=>({maxBlocks:5,gw:6,gh:4,start:{x:0,y:1,dir:1},cells:[[2+i,1]],initial:[],tiles:[]}))}).then(u=>{location.hash=u.split('#')[1];})"],
  ['my challenges, with friends', "window.askYes=(o,then)=>then();mgEnterCreator();const p=mgState.proj;p.cells=[[2,1]];p.name='מבוך';mgState.solved=true;saveMyChallenge();mgExit(false);Promise.all([ccShare.link({name:'של חבר',diff:1,maxBlocks:5,gw:6,gh:4,start:{x:0,y:1,dir:1},cells:[[2,1]],initial:[],tiles:[]}),ccShare.link({pack:true,name:'שלושה',diff:1,stages:[0,1].map(i=>({maxBlocks:5,gw:6,gh:4,start:{x:0,y:1,dir:1},cells:[[2+i,1]],initial:[],tiles:[]}))})]).then(L=>Promise.all(L.map(u=>ccShare.decode(u.split('#lv=')[1])))).then(F=>{player.friendLevels=F;hubOpen();hubPage('mine');})"],
  /* 👣 a new player's first steps in the world (firststeps.js). test/first-world.js
     walks the way itself, cards included; here is what that walk does not meet */
  ...[['a walk forgotten', "[{t:'chop'},{t:'goNear',opt:'tree'}]"], ['the wrong tool', "[{t:'goNear',opt:'tree'},{t:'mine'}]"],
    ['the wrong place', "[{t:'goNear',opt:'rock'},{t:'chop'}]"], ['the bucket at a tree', "[{t:'goNear',opt:'tree'},{t:'scoop'}]"]]
    .map(([k, prog]) => ['the first step, ' + k, `totals={collected:0,earned:0,laps:0,bags:0};${FIRST(prog)}`]),
  ['blocks above and below an empty loop', `totals={collected:9,earned:9,laps:0,bags:0};unlocks.loops=true;${FIRST("[{t:'goNear',opt:'tree'},{t:'chop'},{t:'forever',body:[]},{t:'drop'}]")}`],
  ['an empty robot beside a working one', `totals={collected:9,earned:9,laps:1,bags:1};${FIRST("[]")};robots.push(makeRobot(homePos.x+2,homePos.y+1));robots[1].program=[{t:'chop'}];reUid(robots[1].program);renderProgram()`],
  ['the first order', "player.orders=0;player.sold={wood:9};market.order=null;newOrder();ordersOpen()"],
  ['a spread order', "player.orders=4;market.order=null;for(let i=0;i<60&&!(market.order&&market.order.shape!=='bulk'&&Object.keys(market.order.need).length>1);i++){market.order=null;newOrder();}ordersOpen()"],
  ['the day sheet', "navHome();powerSheet()"],
  /* 🧮 sums, joined questions, 🛑, 📋 lists and functions with names (memory.js,
     values.js): the blocks, each picker one of their chips opens, the same as
     rules, what is still shut, and every level of the two chapters with its idea */
  ['the memory blocks', ALGO], ['…as rules', `${ALGO};setTab('rules')`],
  ...[['a value', 'val'], ['a sum', 'calcop'], ['what to read', 'rsrc'], ['a question of two', 'cond'], ['which list', 'lname'], ['which function', 'fn'], ['its answers', 'out']]
    .map(([k, p]) => ['picker: ' + k, `${ALGO};document.querySelector('#programEl [data-p="${p}"]').click()`]),
  ['picker: this function', `${ALGO};document.querySelector('#routineTabs [data-new]').click();document.querySelector('#routineTabs [data-func]').click()`],
  ['my functions, one to save', `${ALGO};openFuncLib()`],
  ['all that is still shut', "$('editor').classList.add('open');setTab('blocks');renderPalette();for(const k in LOCK_NEED){const d=document.createElement('div');d.className='lockmsg';d.textContent=LOCK_NEED[k];$('programEl').appendChild(d);}"],
  ['the designer, every block it can hand out', "for(const k in unlocks)unlocks[k]=true;window.askYes=(o,then)=>then();mgEnterCreator();setTab('design');document.querySelectorAll('#designTab *').forEach(e=>{if(e.dataset&&e.dataset.blk==='calc')e.scrollIntoView();})"],
  ...['numbers', 'lists'].flatMap(id => [0, 1, 2, 3, 4, 5, 6, 7].map(i => [id + ' ' + (i + 1), `packEnter(puzzlePack('${id}'),${i});setTimeout(()=>$('mgHintBtn').click(),300)`])),
  /* the player makes a building, gives it its place and goes in (workshop.js,
     town.js, rooms.js). Every sentence of every part is read in test/town.js */
  ...['camp', 'sawmill', 'charger', 'forge', 'factory', 'hall'].flatMap((id, n) => [
    ['the making of it: ' + id, `${SITE(n)};workOpen('${id}');document.querySelector('#wkAns [data-k="'+(WORKS['${id}'].parts[0].ok?0:1)+'"]').click()`],
    ['the room: ' + id, `player.village={open:1,n:6,got:{}};islesState().free={gem:1};villageSync();roomOpen('${id}')`]]),
  ['a building that is made', `${SITE(3)};villageState().mk=6;workOpen('forge')`],
  ['its place', `${SITE(3)};townPlace('new','forge')`],
  ['its place, too close to home', `${SITE(3)};townPlace('new','forge');townTap(homePos.x+1,homePos.y+1)`],
  ['another place for it', "player.village={open:1,n:6,got:{}};villageSync();townPlace('move','hall')"],
  ['the village page, a building to make', `${SITE(3)};hubOpen();hubPage('village')`],
  ['the village page, one that waits for tomorrow', `${SITE(3)};villageState().up=Date.now();hubOpen();hubPage('village')`],
  ['the bar, a building to make', `${SITE(3)};JOURNEY.forEach(s=>journeyState().claimed[s.id]=1);navHome();renderJourney()`],
  /* the town's places of work (jobs.js): the card, the strip over the program
     at every stage, both pickers, the bar, and the boat that asks for more */
  ...['field', 'yard', 'post'].flatMap(id => [
    ['the place: ' + id, `${WORKS_ON};villageCardOpen('job:${id}')`],
    ['its program, empty: ' + id, `${WORKS_ON};R().program=[];jobCode('${id}')`],
    ['its program, one block: ' + id, `${WORKS_ON};R().program=[Object.assign(newBlock('goNear'),{opt:'${{ field: 'next bed', yard: 'belt', post: 'mailbox' }[id]}'})];jobCode('${id}',R())`]]),
  ['a place at work, and its best', `${WORKS_ON};jobsState().field.best=9;jobsState().field.n=1240;jobSlips.field={k:'wet',t:now};R().program=[Object.assign(newBlock('goNear'),{opt:'next bed'})];villageCardOpen('job:field')`],
  ['a robot that has another job', `${WORKS_ON};R().program=[newBlock('goNear'),newBlock('chop')];jobCode('field',R())`],
  ['where to walk, in the town', `(()=>{${WORKS_ON};const g=newBlock('goNear');R().program=[g];$('editor').classList.add('open');setTab('blocks');renderProgram();wedChoose(g,'tgt')})()`],
  ['what to ask, in the town', `(()=>{${WORKS_ON};const q=newBlock('if');q.cond='redPlank';R().program=[q];$('editor').classList.add('open');setTab('blocks');renderProgram();wedChoose(q,'cond')})()`],
  ['the rules of a sorting robot', `(()=>{${WORKS_ON};const q=newBlock('if'),g=newBlock('goNear');q.cond='bluePlank';g.opt='blue crate';q.body=[g,newBlock('water')];const f=newBlock('forever');f.body=[q];R().program=[f];$('editor').classList.add('open');setTab('rules');renderProgram()})()`],
  ['the bar, a place that opened', `${WORKS_ON};jobsState().field.hi=0;JOURNEY.forEach(s=>journeyState().claimed[s.id]=1);navHome();renderJourney()`],
  ['another place for the Field', `${WORKS_ON};townPlace('move','field')`],
  ['the boat asks for what the town makes', `${WORKS_ON};islesState().h=1;jobsState().sail=0;villageSync();villageCardOpen()`],
  /* 🧩 what a program builds (plans.js): the strip over it at every stage, every
     picker, its card, and what stands */
  ['🔨 Build, with a way to build with code', PLAN(`navHome();toggleBuild(true)`)],
  ['an idea of your own, where it starts', PLAN(`navHome();planOwnNew()`)],
  ['its program, empty', PLAN(`own([])`)],
  ['its program, written', PLAN(`own(HOUSE)`)],
  ['its program, running', PLAN(`own(HOUSE);$('runBtn').click()`)],
  ['its program, with no end', PLAN(`own([{t:'whileLoop',cond:{var:'x',op:'<',val:3},body:[{t:'move'},{t:'turnR'}]}]);$('runBtn').click()`)],
  ['its program, too far', PLAN(`own([{t:'repeat',n:99,body:[{t:'move'}]}]);$('runBtn').click()`)],
  ['its program, a piece there is no room for', PLAN(`own([]);const S=P.own;objects.set(key(S.x+1,S.y),{type:'rock',hits:3});code([{t:'build',opt:'roof'},{t:'move'},{t:'build',opt:'roof'}]);$('runBtn').click();ran()`)],
  ['its program as rules', PLAN(`own([{t:'repeat',n:3,body:[{t:'build',opt:'roof'},{t:'turnR'}]},{t:'move'}]);setTab('rules')`)],
  ['its program in Python', PLAN(`own([{t:'build',opt:'roof'}]);setTab('python')`)],
  ['its program in Python, a piece there is not', PLAN(`own([]);setTab('python');CC_PY.type('# x\\nrobot.build("rof")')`)],
  ['its blocks', PLAN(`made(HOUSE);own([]);wedPickAt(null,null,0,null)`)],
  ['its pieces, every one there is', PLAN(`own([{t:'build',opt:'roof'}]);document.querySelector('#programEl .pl-p').click()`)],
  ['a look into a building', PLAN(`made(HOUSE,'הבית');own([]);planUse(P.lib[0]);document.querySelector('#routineTabs .pl-tab').click()`)],
  ['an idea of your own, built', PLAN(`own([{t:'build',opt:'roof'},{t:'move'},{t:'build',opt:'fountain'}]);$('runBtn').click();ran()`)],
  ['an idea of your own, too dear', PLAN(`own([{t:'build',opt:'fountain'}]);coins=0;for(const k in stash)stash[k]=0;$('runBtn').click();ran()`)],
  ['an idea of your own, its name', PLAN(`own([{t:'build',opt:'roof'}]);$('runBtn').click();ran();document.querySelector('.pl-keep').click()`)],
  ['an idea of your own, its card', PLAN(`own([{t:'build',opt:'roof'}]);planLeave();navHome();villageCardOpen('plan:own')`)],
  ['a building that stands', PLAN(`made(HOUSE);villageCardOpen('plan:0')`)],
  ['a building to take down', PLAN(`made(HOUSE);villageCardOpen('plan:0');planCardAct('0','sure')`)],
  ['another place for a building', PLAN(`made(HOUSE);navHome();planPlace('0')`)],
  ['the Charging Station, and what it opens', `player.village={open:1,n:2,got:{wood:4}};villageSync();villageCardOpen()`],
  /* ⛏️ the Deep (deep-ui.js): the first screen, what Rocky knows and what he says of
     every way to stop, a rule being taught, the journal of every kind of law with
     its hints, the way down, and what stands in the town */
  ['the Deep, the first time', DEEP(0, `player.deep={g:1,o:1};villageSync();deepShow()`)],
  ['the Deep, hello', DEEP(0, `player.deep={g:1,o:1};villageSync();deepShow();q('.dp-start').click()`)],
  ...[['a rock', `down([])`], ['a wall', `down([['rock','mine']])`], ['the wrong side', `down([['rock','mine'],['wall','right']]);if(U.s.run.d.done.why!=='wall')down([['rock','mine'],['wall','left']])`],
    ['water', `down([['rock','mine'],['wall','search']])`], ['no battery', `down([['rock','mine'],['wall','search'],['water','bridge']])`], ['nothing to mine', `down([['rock','bridge']])`],
    ['in circles', `down([['rock','right']])`], ['a station that is not there yet', `down();totals.collected=0;U.s.run.d.done={why:'station',k:9};U.tell(true)`], ['the last metre', `down();U.s.run.d.done={why:'far'};U.tell(true)`]]
    .map(([k, js]) => ['Rocky stopped: ' + k, DEEP(0, `d.best=0;d.c=0;deepShow();${js}`)]),
  ['the Deep, on the way', DEEP(3, `deepShow();d.r.splice(5,1);U.go()`)],
  ['the Deep, everything it knows', DEEP(5, `deepShow()`)],
  ['a rule for a rock', DEEP(0, `deepShow();U.teach(['rock'])`)], ['a new rule', DEEP(1, `deepShow();U.teach([],null,null)`)],
  ['a rule that was forgotten', DEEP(1, `deepShow();q('.dp-list .dp-rule[data-r]').click();q('.dp-del').click()`)],
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 11].map(l => ['the journal, layer ' + (l + 1), DEEP(l, `deepShow();d.h[${l}]=${l % 2 + 1};U.openBook(${l})`)]),
  ...[0, 2, 3, 5, 7, 8].map(l => ['a law taught, layer ' + (l + 1), DEEP(l, `deepShow();const a=U.asks(${l});U.teach([a[a.length-1]],null,${l})`)]),
  ['the way down', DEEP(9, `deepShow();U.openMap()`)],
  ['the Hot Spring', DEEP(5, `villageCardOpen('deep:pool')`)], ['the Glowing Tree', DEEP(5, `villageCardOpen('deep:dtree')`)], ['another place for the tower', DEEP(5, `townPlace('move','deep')`)],
  /* 🏃 Run, Rocky! (chase-ui.js): the tower's two ways, who lives where, what each of
     them does at every strength, and every kind of gate, door, station and end */
  ['the tower, two ways down', DEEP(2, `player.chase={v:1,i:1};villageCardOpen('deep:deep')`)],
  ['Run, Rocky!, the first time', RUN(`chaseHide(true);player.chase={v:1,i:1};chaseShow()`)],
  ['Run, Rocky!', RUN('')], ['…the end of the road', RUN(`chaseState().lv=3;U.home();q('.ch-lad').scrollTop=1e6`)],
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => ['a friend, ' + (i + 1), RUN(`chaseState().fr=${ALL9};chaseState().fr[${i}]=${i % 3 + 1};U.home();U.friend(${i})`)]),
  ['a friend, too dear', RUN(`chaseState().gems=20;U.friend(2);q('.dp-sheet.open [data-c=grow]').click()`)],
  ['his wardrobe', RUN(`U.looks()`)],
  ['the first gate there is', RUN(`down(1,R=>R.t>2600&&cur(),{seen:{}},null)`)],
  ...[['of all kinds', 1, `cur()&&cur().kind==='write'&&R.gates>2`], ['with a mistake in it', 1, `cur()&&cur().kind==='fix'`], ['of two ways', 2, `cur()&&cur().kind==='pick'`], ['that asks', 2, `cur()&&cur().kind==='ask'`],
    ['about a number', 3, `cur()&&cur().C`], ['on a door, to pick', 1, `cur()&&cur().kind==='num'`], ['on a door, to type', 3, `cur()&&cur().kind==='num'`]]
    .map(([k, lv, u]) => ['a gate ' + k, RUN(`down(${lv},R=>${u},{seen:{},from:3,fr:${ALL9}})`)]),
  ['a wrong number', RUN(`down(1,R=>cur()&&cur().kind==='num',{from:1});const g=cur(),R=CC_CHASE.r,go=f=>{for(let i=0;i<2000&&!f();i++){CC_CHASESCENE.s.clock+=25;CC_CHASE.tick(25);CC_CHASEKEYS.flying(25);}};go(()=>R.cur===g&&R.beat&&R.beat.until);` +
    `q('[data-o="'+g.Q.opts.find(v=>v!==g.Q.ans)+'"]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}));go(()=>g.res==='no'&&q('.ch-say.on'))`)],
  ['somebody at a station', RUN(`down(1,R=>R.dance,{fr:{},team:[]})`)], ['…who comes along', RUN(`down(1,()=>q('.ch-card.on'),{fr:{},team:[]})`)],
  ['a rule for the way', RUN(`down(1,()=>q('.ch-card.on .ch-opt'),{})`)], ['Rolly\'s secret', RUN(`down(0,R=>R.depth>=500&&q('.ch-card.on'),{from:9,fr:${ALL9}})`)],
  ['Rocky waits', RUN(`down(1,R=>R.gates>1,{});U.pause(true)`)], ['how it went', RUN(`down(1,()=>q('.ch-card.on [data-c=again]'),{},'child8')`)],
  ['the bar, a second way down', DEEP(2, `player.chase=null;${BAR}`)],
  ['the bar, who is next to meet', DEEP(2, `player.chase={v:1,i:2,runs:3,lv:1,top:[0,30,0,0]};islesState().h=2;islesState().v=isleLeg();${BAR}`)],
  ['the bar, a cave under the town', DEEP(0, `d.i=0;JOURNEY.forEach(s=>journeyState().claimed[s.id]=1);navHome();renderJourney()`)],
  ['the bar, where Rocky stopped', DEEP(2, `islesState().h=2;islesState().v=isleLeg();${BAR}`)],
  /* the cards. Nobody had walked them in Hebrew: "Day 2 of your adventure!" met
     every Hebrew player on every morning, in English */
  ...[['a lesson won', 'academyEnter(0);academySolved(mgState.proj)'], ['the Academy done', 'academyEnter(5);academySolved(mgState.proj)'],
    ['a bonus lesson won', 'academyEnter(6);academySolved(mgState.proj)'], ['every lesson done', 'academyEnter(9);academySolved(mgState.proj)'],
    ['a level won', 'packEnter(PUZZLE_PACKS[0],0);packStageSolved()'], ['a chapter done', 'packEnter(PUZZLE_PACKS[0],PUZZLE_PACKS[0].stages.length-1);packStageSolved()'],
    ['a python lesson won', 'pyTrackEnter(0);pyTrackSolved(mgState.proj)'], ["the day's puzzle won", 'dayPlay();daySolved(mgState.proj)'],
    ['the first sale', 'fsFirstSale()'], ['❓ If', 'robots.forEach(r=>r.program=[]);fsLogic()'], ['a region that teaches', "islLearned('team')"],
    ...['read', 'vars', 'funcs', 'calc', 'andor', 'brk', 'lists'].map(k => ['learned: ' + k, `player.village={open:1,n:6,got:{}};islLearned('${k}')`]),
    ['a new robot', 'robots.push(makeRobot(homePos.x+2,homePos.y+1));fsWelcome(robots[robots.length-1])'],
    ['the daily gift', "player.lastGift='';dailyGift()"],
    ['loops, for who gathered and never sold', 'unlocks.loops=false;totals={collected:10,earned:0,laps:0,bags:0};checkUnlocks();totals.earned=9'],
    ['a building to come', 'player.village={open:1,n:1,got:{wood:4}};villageSync();villageCardOpen()'],
    ['a building the robots brought everything for', `${SITE(3)};villageFull(villageCur())`],
    ['one that waits for tomorrow', `${SITE(3)};villageState().up=Date.now();villageCardOpen()`],
    ['one that can be made', `${SITE(3)};villageCardOpen()`],
    ['a building that goes up', 'window.ccBuildNow=1;player.village={open:1,n:1,got:{}};villageSync();villageState().got=Object.assign({},villageCur().need);villageCheck();window.ccBuildNow=0'],
    ['a mode still shut', "player.village={open:1,n:0,got:{}};hubOpen();powerLocked('cyber')"],
    ['the third stop', 'todayDone()'], ['the harbour', 'player.village={open:1,n:6,got:{}};villageSync();isleOpened()'],
    ['an idea of your own that was kept', PLAN(`own([{t:'build',opt:'roof'}]);$('runBtn').click();ran();planOwnKeep('הגן')`)],
    ['the Deep, new in the town', DEEP(0, `deepCard()`)],
    ['a town that works, for who had it already', 'player.village={open:1,n:6,got:{}};player.jobs=null;villageSync();updateHud()'],
    ['an island found', "islesState().h=1;islesState().list=[{t:'gem',r:1}];isleFoundCard(0)"],
    ['an island done', 'packEnter(islePack(0),5);packStageSolved()']].map(([k, js]) => ['card: ' + k, js]),
];

(async () => {
  const b = await chromium.launch(LAUNCH);
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.setItem('codecraft_lang', 'he'); } catch (_) {} });
  /* The Community page lists what other players made, under the names they
     gave it, in whatever language they write — that is their text, not the
     game's, and with a network this suite failed on "Sorting challenge".
     Offline, the page shows only the game's own words, every time. */
  await pg.route(/supabase\.co/, r => r.abort());
  await pg.goto(APP); await wait(1300);

  const scan = where => pg.evaluate(([where, okSrc]) => {
    const OK = new RegExp(okSrc), found = [];
    const vis = e => { if (!e) return false; const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
      const c = getComputedStyle(e); return c.visibility !== 'hidden' && c.display !== 'none'; };
    const english = t => (t.match(/[A-Za-z][A-Za-z'’-]*[A-Za-z]/g) || []).filter(w => !OK.test(w));
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) {
      const p = n.parentElement;
      if (!p || !vis(p) || p.closest('script,style,pre,code,textarea,#pyCode,#pyGut,.mono,svg,#delWho,#wkAns')) continue;
      const t = n.nodeValue.replace(/\s+/g, ' ').trim();
      if (t && english(t).length) found.push(where + ': "' + t.slice(0, 70) + '"');
    }
    for (const e of document.querySelectorAll('[aria-label],[title],[placeholder]')) {
      if (!vis(e)) continue;
      for (const a of ['aria-label', 'title', 'placeholder']) {
        const v = e.getAttribute(a);
        if (v && english(v).length) found.push(where + ': @' + a + ' "' + v.slice(0, 60) + '"');
      }
    }
    return found;
  }, [where, OK.source]);

  /* Two neighbours on one line of Hebrew: the first stands to the RIGHT of the
     second, and there is air between two words. Rows (flex, grid) are left out:
     their order is the layout's, which Hebrew does not move (`rows` below asks
     about those whose pieces are one phrase). */
  const lines = where => pg.evaluate(where => {
    const HE = /[\u05d0-\u05ea]/, IN = /^(inline|contents)$/, found = [], by = new Map();
    const css = e => getComputedStyle(e), box = e => { while (e && IN.test(css(e).display)) e = e.parentElement; return e; };
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) {
      const p = n.parentElement, t = n.nodeValue.replace(/\s+/g, ' ').trim();
      if (!p || !HE.test(t) || css(p).visibility === 'hidden' || p.closest('script,style,pre,code,textarea,.mono,svg')) continue;
      const add = (b, unit) => {
        if (!b || /flex|grid/.test(css(b).display)) return;
        const g = document.createRange(); if (unit) g.selectNode(unit); else g.selectNodeContents(n);
        const r = [...g.getClientRects()].filter(r => r.width > 1 && r.height > 4);
        if (r.length) (by.has(b) ? by.get(b) : by.set(b, []).get(b)).push({ t, raw: n.nodeValue, a: r[0], z: r[r.length - 1] });
      };
      let b = box(p); add(b, null);
      while (b && /^inline-/.test(css(b).display)) { const up = box(b.parentElement); add(up, b); b = up; }   // a chip on a line
    }
    for (const L of by.values()) for (let i = 1; i < L.length; i++) {
      const p = L[i - 1], q = L[i], A = p.z, B = q.a;
      if (p.t === q.t || Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) < Math.min(A.height, B.height) / 2) continue;
      const pair = '"' + p.t.slice(-24) + '" then "' + q.t.slice(0, 24) + '"';
      if (A.right <= B.left + 2) found.push(where + ': backwards, ' + pair);
      else if (/[\w\u05d0-\u05ea]$/.test(p.raw) && /^[\w\u05d0-\u05ea]/.test(q.raw) && A.left - B.right < 2) found.push(where + ': touching, ' + pair);
    }
    return found;
  }, where);

  /* A row (flex) of short pieces side by side is a line of words too: the Me tab
     said "8 level", a button "Robo-2 the same as" (v287). A new one here is
     named in css/codecraft-v5.css ("a row whose pieces are one phrase"), or, if
     it really is two things that happen to stand together, in APART. */
  const APART = '#cyBar,.hub-tile,' +            // two chips; a name and its count at the two ends
    '.isl-tn,.td-tx b';                           // "0 of 3" and "stops" say the same either way round
  const rows = where => pg.evaluate(([where, APART]) => {
    const HE = /[\u05d0-\u05ea]/, found = [];
    for (const e of document.querySelectorAll('body *')) {
      const c = getComputedStyle(e);
      if (!/flex/.test(c.display) || /column/.test(c.flexDirection) || !e.offsetParent || c.visibility === 'hidden' || e.matches(APART)) continue;
      let last = null, pics = 0;
      for (const n of e.childNodes) {
        const t = n.textContent.replace(/\s+/g, ' ').trim(); if (!t && !(n.nodeType === 1 && n.querySelector('img,svg,canvas'))) continue;
        const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect();
        if (r.width < 1 || r.height < 4 || (n.nodeType === 1 && n.getBoundingClientRect().width < 3)) continue;   // (or only for VoiceOver)
        /* a picture between two words is not a word */
        if (n.nodeType === 1 && (n.matches('.ui-emoji,img,svg,canvas') || (n.querySelector('.ui-emoji,img,svg,canvas') && !/[\w\u05d0-\u05ea]{2}/.test([...n.childNodes].filter(k => !(k.matches && k.matches('.ui-emoji'))).map(k => k.textContent).join(''))))) { pics++; continue; }
        if (last && !(n.nodeType === 1 && n.matches('button,a,input,.set-seg,.pgo')) && t.length <= 26 && last.t.length <= 26 && (HE.test(t) || HE.test(last.t)) &&
          Math.min(r.bottom, last.r.bottom) - Math.max(r.top, last.r.top) >= Math.min(r.height, last.r.height) / 2 &&
          last.r.right <= r.left + 1 && r.left - last.r.right <= 14 + 24 * pics)
          found.push(where + ': backwards, "' + last.t + '" then "' + t + '" in ' + (e.id ? '#' + e.id : '.' + String(e.className).trim().split(/\s+/).join('.')));
        last = { t, r }; pics = 0;
      }
    }
    return found;
  }, [where, APART]);

  console.log('▶ from the first screen');
  const first = await scan('the first screen');
  await pg.evaluate(() => $('playBtn').click()); await wait(2500);
  /* the age question is met inside the game now: where an account would be
     made, at Publish and at the Community's door (agegate.js) */
  await pg.evaluate(() => { mgExit(false); navHome(); player.village = { open: 1, n: 6, got: {} }; hubOpen(); hubPage('community'); }); await wait(500);
  const asks = await pg.evaluate(() => $('agegate').classList.contains('open'));
  first.push(...await scan('the age question'));
  await pg.selectOption('#ageMonth', '6'); await pg.selectOption('#ageYear', String(new Date().getFullYear() - 9));
  await pg.click('#ageGo'); await wait(500);
  const said = await pg.evaluate(() => $('toasts').textContent);
  first.push(...await scan('its answer'));
  await pg.evaluate(() => { hubPage('account'); }); await wait(500);
  first.push(...await scan('the account page of a player under 13'));
  ck('the first screen, the age question and what it answers are all Hebrew', asks && /קהילה/.test(said) && first.length === 0, { asks, said, first: first.slice(0, 6) });

  console.log('▶ every page, level and designer');
  await pg.evaluate(() => { ageSet(true); navHome(); player.village = null; $('toasts').innerHTML = ''; });
  await pg.evaluate(() => { player.fresh = false; for (let i = 0; i < 6; i++) player.academy[TUTS[i].id] = 1; HELD.length = 0; });
  await pg.evaluate(fs.readFileSync(path.join(__dirname, 'fixtures', 'chase-player.js'), 'utf8'));
  const left = [], order = [], none = [];
  for (const [name, js] of PAGES) {
    await pg.evaluate(() => { document.querySelectorAll('#ccCele').forEach(e => e.remove()); $('shopWrap').classList.remove('open');
      if (window.shareCloseCard) shareCloseCard();
      powerDialogClose(); villageCardClose(); townPlaceEnd(true); roomClose(); deepHide(true); if (chaseIs()) chaseHide(true); planLeave(); HELD.length = 0;
      if (mgState) mgExit(false); navHome(); if ($('editor').classList.contains('max')) $('edMax').click(); });
    await wait(300);
    await pg.evaluate(js); await wait(900);
    if (/^card: /.test(name)) await pg.waitForSelector('#ccCele, #pwDlg, #vilCard.open', { timeout: 13000 }).catch(() => none.push(name));
    left.push(...await scan(name)); order.push(...await lines(name), ...await rows(name));
  }
  const uniq = [...new Set(left.map(s => s.replace(/^[^:]*: /, '')))];
  ck(PAGES.length + ' surfaces, and not one English word on any of them', uniq.length === 0, uniq.slice(0, 40));
  ck('every card came up to be read', none.length === 0, none);
  ck('and every line of them reads from the right, with air between its words', order.length === 0, [...new Set(order)].slice(0, 10));

  console.log('▶ a label that changes after it arrives');
  const L = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    if (mgState) mgExit(false); navHome(); await wait(300);
    packEnter(PUZZLE_PACKS[1], 0); await wait(700);
    const b = $('edMax'), before = b.getAttribute('title');
    b.click(); await wait(600);
    const after = b.getAttribute('title');
    b.click(); await wait(400); mgExit(false);
    return { before, after };
  });
  ck('the size button\'s title is Hebrew both before and after it flips', !/[A-Za-z]{3}/.test(L.before + L.after), L);

  ck('no uncaught exceptions', errs.length === 0, errs.slice(0, 3));
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
