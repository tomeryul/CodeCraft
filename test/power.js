/* The village that opens the game, today's three stops, the week and the
   Island Path (js/game/power.js, js/game/today.js, js/game/island.js).
   The night shift has its own suite, test/night.js.

   The rules a child relies on (v254): learning never costs anything — no
   energy, no ticket, no card in front of a level or a piece of clothing; a
   shut mode says which building opens it and cannot be got into by another
   door; a save keeps what it already played; a stop counts once a day and
   the third ends the day with a card; five days of three in a week open
   the chest once, and a missed day costs nothing; the path is walked in
   order, a region opens with a building, and three regions teach the
   robots a block for the open world.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/power.js */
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

async function boot(b, locale) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(APP); await wait(1100);
  await pg.evaluate(() => ageSet(true)); await wait(400);
  await pg.evaluate(() => $('playBtn').click()); await wait(1500);
  return { pg, errs };
}

(async () => {
  const b = await chromium.launch(LAUNCH);
  const { pg, errs } = await boot(b, 'en-US');

  console.log('▶ a new game');
  const fresh = await pg.evaluate(() => {
    const out = {};
    out.btnHidden = $('pwBtn').hidden;
    out.battery = $('energyIc').textContent;
    out.open = {}; for (const m of ['builds', 'create', 'cyber', 'tower', 'python', 'community']) out.open[m] = powerModeOpen(m);
    out.steps = JOURNEY.map(s => s.id);
    out.todayOn = todayOn();
    out.path = islShut(PUZZLE_PACKS[0]);
    return out;
  });
  ck('the 🏝️ button waits until the Academy is done (the first lesson has nothing on it)', fresh.btnHidden, fresh);
  ck('the robots\' battery is 🔋', fresh.battery.indexOf('🔋') >= 0 || fresh.battery === '', fresh);
  ck('every mode a building opens is shut on day one', Object.values(fresh.open).every(v => v === false), fresh);
  ck('the journey is seven steps, all in the world after the Academy', fresh.steps.join(',') === 'academy,chop,sell,loop,full,robot2,order', fresh);
  ck('today\'s stops and the path wait for the Academy too', fresh.todayOn === false && fresh.path && fresh.path.why === 'academy', fresh);

  await pg.evaluate(() => {
    player.academy = player.academy || {}; TUTS.slice(0, ACADEMY_CORE).forEach(t => player.academy[t.id] = 1);
    HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false); navHome(); updateHud();
  });
  await wait(300);

  console.log('▶ learning never costs anything (v254: energy is gone)');
  const free = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    /* a stop of the path, tapped: the level, with no card in the way */
    hubOpen('play'); hubPage('puzzles'); await w(400);
    document.querySelector('#projList .isl-stop.now').click(); await w(500);
    out.went = !!mgState && !mgState.creator; out.dlg = !!$('pwDlg');
    if (mgState) mgExit(false); navHome(); await w(300);
    /* v280: not beside the first program. It comes when a robot goes round on
       its own (the night shift needs one), a stop is done, or on day two */
    pwSync(); out.early = $('pwBtn').hidden;
    totals.laps = 1; pwSync();
    out.btn = $('pwBtn').hidden === false && $('pwEl').textContent;
    out.icon = $('pwBtn').querySelector('.sk').textContent;
    /* the clothes maker opens with no card in the way */
    makerOpen && makerOpen(); await w(400);
    out.maker = !$('pwDlg') && $('maker') && $('maker').classList.contains('open');
    navHome(); await w(300);
    return out;
  });
  ck('a new level opens at once, with no card in front of it', free.went && !free.dlg, free);
  ck('the button up top waits until there is something to say, then counts today\'s stops, 0/3', free.early && free.btn === '0/3', free);
  ck('a new piece of clothing is free too', free.maker, free);

  console.log('▶ a mode still shut');
  const shut = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    hubOpen('play'); await w(300);
    const tiles = [...document.querySelectorAll('#hubBody .hub-tile')];
    out.names = tiles.map(t => (t.classList.contains('pw-shut') ? '-' : '+') + t.querySelector('.ht-name').textContent);
    const cy = tiles.find(t => /Cyber/.test(t.textContent));
    out.cyShut = cy.classList.contains('pw-shut');
    cy.click(); await w(300);
    out.page = $('projects').classList.contains('open');
    out.dlg = $('pwDlg') ? $('pwDlg').textContent : '';
    powerDialogClose(); await w(300);
    hubPage('cyber'); await w(300);
    out.byPage = !!$('pwDlg') && !$('projects').classList.contains('open');
    powerDialogClose(); await w(300);
    hubOpen('create'); await w(300);
    out.create = $('hubBody').textContent;
    out.createTiles = [...document.querySelectorAll('#hubBody .hub-tile .ht-name')].map(t => t.textContent);
    navHome();
    return out;
  });
  ck('the Play tab shows what is open first (today\'s puzzle, the Academy and the Island Path), then what is shut',
    shut.names.slice(0, 3).join() === '+Daily Puzzle,+Academy,+Island Path' && shut.names.length > 3 &&
    shut.names.slice(3).every(n => n[0] === '-'), shut.names);
  ck('a shut tile opens a card that names its building, not the mode',
    shut.cyShut && !shut.page && /Charging Station/.test(shut.dlg), shut);
  ck('no other door gets in: hubPage asks the same building', shut.byPage, shut);
  ck('the Create tab before the Sawmill is one card, plus My Functions',
    /Sawmill/.test(shut.create) && shut.createTiles.join() === 'My Functions', shut);

  console.log('▶ the village opens the game, the path and the night');
  const vil = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    window.ccBuildNow = 1;                       // this section is about what a building opens
    totals.collected = Math.max(3, totals.collected); totals.earned = Math.max(40, totals.earned);
    totals.laps = 1; totals.bags = 1;            // a loop that ran, a whole bag sold (journey.js)
    while (robots.length < 2) robots.push(makeRobot(homePos.x + 1, homePos.y + 1));
    player.orders = 1;
    player.jobs = { hi: 1, field: { hi: 1 } };   // the Field the Camp opens comes before it on the bar, until it is seen (test/jobs.js)
    journeyCheck(); updateHud(); await w(100);
    out.villageOpen = villageIsOpen();
    out.step0 = journeyNext() && journeyNext().id;
    out.gapShut = islShut(puzzlePack('gap'));
    villageState().got = { wood: 30 }; villageCheck(); HELD.length = 0;
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    out.builds = powerModeOpen('builds'); out.hours = nightHours();
    out.step1 = journeyNext() && journeyNext().id;
    out.gift = powerGiftHTML('camp');
    journeyNext().go(); await w(300);
    out.page = $('projects').dataset.page;
    out.step2 = journeyNext() && journeyNext().id;
    const v = villageState();
    v.n = 6; out.allOpen = ['builds', 'create', 'cyber', 'tower', 'python', 'community'].every(powerModeOpen);
    v.n = 1;
    window.ccBuildNow = 0;
    navHome();
    return out;
  });
  ck('the journey\'s seven steps open the village', vil.villageOpen && vil.step0 === 'village', vil);
  ck('the Builders\' Camp opens Build Projects and makes the night 8 hours', vil.builds && vil.hours === 8, vil);
  ck('what it opened is the next step on the bar, once', vil.step1 === 'try-builds' && vil.page === 'builds' && vil.step2 === 'village', vil);
  ck('the building\'s card says what it opens: the mode, the next region, the night',
    /Opens/.test(vil.gift) && /Island Path/.test(vil.gift) && /Mind the Gap/.test(vil.gift) && /8 hours/.test(vil.gift), vil.gift);
  ck('the second region waited for that building', vil.gapShut && vil.gapShut.why !== 'academy', vil.gapShut);
  ck('the whole village opens every mode', vil.allOpen, vil);

  console.log('▶ a save keeps what it played');
  const kept = await pg.evaluate(() => {
    const out = {};
    const v = villageState(); v.n = 0; v.open = 1;
    out.before = powerModeOpen('cyber');
    player.projects[CC_CYBER.levels[0].id] = 1;
    out.after = powerModeOpen('cyber');
    player.pyTrack = { [PY_TRACK[0].id]: 1 };
    out.python = powerModeOpen('python');
    /* a save from a file is read through powerState: garbage in, sane out;
       v253's energy fields are dropped */
    player.power = { n: 'x', at: -5, open: { a: 1 }, tried: [1], seen: 'yes' };
    const p = powerState();
    out.clean = p.n === undefined && p.at === undefined && p.open === undefined && !Array.isArray(p.tried) && p.seen === 1;
    player.power = [1, 2]; out.arr = !Array.isArray(powerState());
    v.n = 1;
    return out;
  });
  ck('a mode this save already played stays open whatever was built', !kept.before && kept.after && kept.python, kept);
  ck('a save from a file is cleaned, and v253\'s energy is dropped', kept.clean && kept.arr, kept);

  console.log('▶ today\'s three stops, and the week');
  const today = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    player.today = null; player.week = null; HELD.length = 0;
    todayStop('pack_maze_0'); todayStop('pack_maze_0');
    out.dedup = todayStops() === 1;
    todayStop('pack_maze_1');
    out.two = todayStops() === 2 && $('pwEl').textContent === '2/3';
    navHome(); await w(200);
    todayStop('pack_maze_2'); await w(900);
    out.done = $('pwDlg') ? $('pwDlg').textContent : '';
    out.full = $('pwBtn').classList.contains('full');
    powerDialogClose(); await w(300);
    todayStop('pack_maze_3');
    out.more = todayStops() === 4 && !$('pwDlg');
    /* a new day: the boxes are empty again, the week remembers */
    const s = todayState(); s.d = '2000-01-01';
    out.newDay = todayStops() === 0;
    /* five days of three open the weekly chest, once */
    const wk = weekState(); const base = new Date(); base.setDate(base.getDate() - base.getDay());
    const days = {};
    for (let i = 0; i < 5; i++) days[todayKey(new Date(base.getFullYear(), base.getMonth(), base.getDate() + i))] = 3;
    wk.days = days; wk.chest = 0;
    out.five = weekDays() === 5 && weekClaimable();
    const c0 = coins;
    out.chest = weekChest() && coins - c0 >= WEEK_COINS;
    out.once = weekChest() === false;
    wk.w = 'old'; out.newWeek = weekDays() === 0 && !weekState().chest;
    /* a solved level that is not a chapter level counts, through mgSuccess */
    player.today = null;
    const id = PROJECTS[0].id; delete player.projects[id];
    mgEnter(JSON.parse(JSON.stringify(PROJECTS[0]))); await w(100);
    mgSuccess(); await w(100);
    out.solveCounted = todayStops() === 1;
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false);
    mgEnter(JSON.parse(JSON.stringify(PROJECTS[0]))); await w(100);
    mgSuccess(); await w(100);
    out.replayNot = todayStops() === 1;
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false);
    /* the sheet: the night shift, then today and the week, then skills */
    HELD.length = 0;
    powerSheet(); await w(400);
    out.sheet = [...document.querySelectorAll('#questList > *')].map(e => e.className || e.id).slice(0, 4);
    out.title = document.querySelector('#quests .m-head h3').textContent;
    $('quests').classList.remove('open');
    navHome();
    return out;
  });
  ck('a stop counts once a day, and the button shows it', today.dedup && today.two, today);
  ck('the third stop ends the day with a card', /Today's 3 stops: done!/.test(today.done) && /See you tomorrow/.test(today.done) && today.full, today.done);
  ck('stops after three still count, quietly', today.more, today);
  ck('a new day starts empty', today.newDay, today);
  ck('five days of three in a week open the weekly chest, once; a new week starts over',
    today.five && today.chest && today.once && today.newWeek, today);
  ck('a level solved the first time is a stop; solving it again is not', today.solveCounted && today.replayNot, today);
  ck('the Today sheet: the night shift, then today and the week',
    /nt-card/.test(today.sheet[0]) && /td-sec/.test(today.sheet[1]) && today.title === 'Today', today);

  console.log('▶ the Island Path');
  const path = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    for (const k of Object.keys(player.projects)) if (/^pack_/.test(k)) delete player.projects[k];
    player.stars = {};
    const v = villageState(); v.n = 0; v.open = 1;
    out.next0 = islNext() && islNext()[0].id + islNext()[1];
    out.ahead = islPlayable(puzzlePack('maze'), 2);
    hubPage('puzzles'); await w(400);
    out.now = document.querySelectorAll('#projList .isl-stop.now').length;
    out.robot = !!document.querySelector('#projList .isl-stop.now canvas');
    /* a stop ahead does not open, and says why */
    document.querySelectorAll('#projList .isl-reg')[0].querySelectorAll('.isl-stop')[2].click(); await w(200);
    out.aheadOpened = !!mgState;
    /* the whole first region: the second waits for the Builders' Camp */
    PUZZLE_PACKS[0].stages.forEach((s, i) => player.stars['pack_maze_' + i] = 1);
    out.gap = islShut(puzzlePack('gap'));
    hubPage('puzzles'); await w(400);
    const lock = document.querySelectorAll('#projList .isl-reg')[1].querySelector('.isl-lock');
    out.lock = lock ? lock.textContent : '';
    v.n = 1;
    out.gapOpen = islShut(puzzlePack('gap')) === null && islNext()[0].id === 'gap';
    /* a save that played a stop in a shut region keeps it */
    v.n = 0; player.stars.pack_keys_0 = 2;
    out.kept = islShut(puzzlePack('keys')) === null;
    delete player.stars.pack_keys_0; v.n = 1;
    /* a region that teaches the world: The Machine → 🤝 teamwork */
    const had = unlocks.team; unlocks.team = false; unlocks.loops = unlocks.logic = true;
    out.teamBefore = islTaught('team');
    puzzlePack('machine').stages.forEach((s, i) => player.stars['pack_machine_' + i] = 1);
    out.teamAfter = islTaught('team');
    HELD.length = 0; navHome(); await w(200);
    checkUnlocks(); await w(900);
    out.unlocked = unlocks.team === true;
    out.card = document.querySelector('#ccCele') ? document.querySelector('#ccCele').textContent : '';
    document.querySelectorAll('#ccCele').forEach(e => e.remove()); unlocks.team = had || unlocks.team;
    out.tile = islMeta();
    navHome();
    return out;
  });
  ck('the path starts at the first stop of the first region', path.next0 === 'maze0', path);
  ck('one next stop, with your robot standing on it', path.now === 1 && path.robot, path);
  ck('a stop ahead does not open', path.ahead === false && path.aheadOpened === false, path);
  ck('the next region opens with a building, and says which', path.gap && path.gap.why === 'build' && /Builders' Camp/.test(path.lock) && /To the village/.test(path.lock), path);
  ck('…and once it is built the road goes on', path.gapOpen, path);
  ck('a region this save already played stays open', path.kept, path);
  ck('finishing The Machine teaches the robots 🤝 teamwork, with a card', !path.teamBefore && path.teamAfter && path.unlocked && /YOUR ROBOTS LEARNED/.test(path.card) && /Teamwork/.test(path.card), path);
  ck('the Play tile counts stops walked', /^\d+\/59$/.test(path.tile), path.tile);

  console.log('▶ in Hebrew');
  const he = await boot(b, 'he-IL');
  const heOut = await he.pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    player.academy = player.academy || {}; TUTS.slice(0, ACADEMY_CORE).forEach(t => player.academy[t.id] = 1);
    HELD.length = 0; if (mgState) mgExit(false); navHome(); updateHud();
    const out = {};
    powerLocked('cyber'); await w(400);
    out.lock = $('pwDlg').textContent;
    powerDialogClose(); await w(300);
    todayStop('a'); todayStop('b'); navHome(); await w(200); todayStop('c'); await w(900);
    out.done = $('pwDlg') ? $('pwDlg').textContent : '';
    powerDialogClose(); await w(300);
    powerSheet(); await w(500);
    const names = robots.map(r => r.name);
    let t = $('quests').textContent; for (const nm of names) t = t.split(nm).join(' ');
    out.sheet = t;
    navHome(); await w(300);
    hubPage('puzzles'); await w(500);
    out.path = $('projects').textContent;
    out.btn = $('pwBtn').getAttribute('aria-label');
    navHome();
    return out;
  });
  const latin = s => (s.match(/[A-Za-z]{3,}/g) || []);
  ck('the shut-mode card is Hebrew, the building\'s name too', latin(heOut.lock).length === 0 && /תחנת טעינה/.test(heOut.lock), latin(heOut.lock));
  ck('the day-done card is Hebrew', latin(heOut.done).length === 0 && /נתראה מחר/.test(heOut.done), latin(heOut.done));
  ck('the Today sheet is Hebrew', latin(heOut.sheet).length === 0, latin(heOut.sheet));
  ck('the Island Path is Hebrew', latin(heOut.path).length === 0 && /שביל האי/.test(heOut.path), latin(heOut.path));
  ck('VoiceOver reads the 🏝️ button in Hebrew', heOut.btn === 'היום', heOut.btn);

  ck('no page errors', errs.length === 0 && he.errs.length === 0, errs.concat(he.errs));
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close();
  process.exit(fail ? 1 : 0);
})();
