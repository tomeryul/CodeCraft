/* ⚡ Energy, the village that opens the game, and today's three tasks
   (js/game/power.js, js/game/today.js).

   The rules a child relies on: energy fills by the clock and never by
   turning the clock back; a NEW level costs one and only the first time;
   a replay, a retry and a solved level are free; an empty bar answers with
   a card, never a dead tap; a shut mode says which building opens it and
   cannot be got into by another door; a save keeps what it already played;
   and today's three never ask for something this player cannot do yet.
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
  await pg.selectOption('#ageMonth', '6');
  await pg.selectOption('#ageYear', String(new Date().getFullYear() - 30));
  await pg.click('#ageGo'); await wait(400);
  await pg.evaluate(() => $('playBtn').click()); await wait(1500);
  return { pg, errs };
}

(async () => {
  const b = await chromium.launch(LAUNCH);
  const { pg, errs } = await boot(b, 'en-US');

  console.log('▶ a new game');
  const fresh = await pg.evaluate(() => {
    const out = {};
    out.n = powerNow(); out.max = powerMax(); out.every = powerEvery() / 60000;
    out.btnHidden = $('pwBtn').hidden;
    out.battery = $('energyIc').textContent;
    out.open = {}; for (const m of ['builds', 'create', 'cyber', 'tower', 'python', 'community']) out.open[m] = powerModeOpen(m);
    out.steps = JOURNEY.map(s => s.id);
    out.todayOn = todayOn();
    return out;
  });
  ck('starts with 10 of 10, one every 30 minutes', fresh.n === 10 && fresh.max === 10 && fresh.every === 30, fresh);
  ck('the ⚡ button waits until the Academy is done (the first lesson has nothing on it)', fresh.btnHidden, fresh);
  ck('the robots\' battery is 🔋, so ⚡ means one thing', fresh.battery.indexOf('🔋') >= 0 || fresh.battery === '', fresh);
  ck('every mode a building opens is shut on day one', Object.values(fresh.open).every(v => v === false), fresh);
  ck('the journey is six steps, all in the world', fresh.steps.join(',') === 'academy,chop,sell,loop,robot2,order', fresh);
  ck('today\'s tasks wait for the Academy too', fresh.todayOn === false, fresh);

  await pg.evaluate(() => {
    player.academy = player.academy || {}; TUTS.slice(0, ACADEMY_CORE).forEach(t => player.academy[t.id] = 1);
    HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false); navHome(); updateHud();
  });
  await wait(300);

  console.log('▶ the clock');
  const clock = await pg.evaluate(() => {
    const out = {}, p = powerState(), M = 60000;
    out.btn = !$('pwBtn').hidden;
    p.n = 3; p.at = Date.now() - 65 * M; out.after65 = powerNow();
    out.nextMs = powerNext();
    p.n = 3; p.at = Date.now() - 20 * 60 * M; out.overnight = powerNow();
    p.n = 4; p.at = Date.now() + 5 * 60 * M; out.clockBack = powerNow(); out.atFixed = p.at <= Date.now();
    p.n = 10; powerGive(5); out.overfill = powerNow();
    powerGive(500); out.ceiling = powerNow();
    p.n = 10; p.at = Date.now() - 3 * 60 * M;
    out.fullStays = powerNow();
    out.spent = powerSpend(1); const at = p.at;
    out.waitStartsNow = Math.abs(at - Date.now()) < 2000;
    p.n = 0; out.cannot = powerSpend(1); out.stillZero = p.n === 0;
    return out;
  });
  ck('the ⚡ button is up once the Academy is done', clock.btn, clock);
  ck('65 minutes gives two, and the third is 25 minutes off', clock.after65 === 5 && clock.nextMs > 24 * 60000 && clock.nextMs <= 25 * 60000, clock);
  ck('a night away fills it, and no further than the top', clock.overnight === 10, clock);
  ck('a clock put back gives nothing and takes nothing', clock.clockBack === 4 && clock.atFixed, clock);
  ck('a reward may fill past the top', clock.overfill === 15, clock);
  ck('but not without end', clock.ceiling === 99, clock);
  ck('a full bar does not bank the hours it sat full: the wait starts at the first spend',
    clock.fullStays === 10 && clock.spent && clock.waitStartsNow, clock);
  ck('nothing is spent that is not there', clock.cannot === false && clock.stillZero, clock);

  console.log('▶ a ticket per new level');
  const tick = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {}, p = powerState();
    p.n = 5; p.open = {};
    hubPage('puzzles'); await w(250);
    const cards = [...document.querySelectorAll('#projList .pcard')];
    out.cost = cards.slice(0, 3).map(c => (c.querySelector('.pw-cost') || {}).textContent || '');
    cards[0].click(); await w(250);
    out.inLevel = !!mgState && mgState.proj.id; out.after1 = powerNow();
    mgExit(false); await w(100);
    hubPage('puzzles'); await w(250);
    out.costAfter = ((document.querySelectorAll('#projList .pcard')[0].querySelector('.pw-cost')) || {}).textContent || '';
    document.querySelectorAll('#projList .pcard')[0].click(); await w(250);
    out.again = powerNow();
    mgExit(false); await w(100);
    /* a dot on the chapter is its own level */
    hubPage('puzzles'); await w(250);
    document.querySelectorAll('#projList .pcard')[0].querySelectorAll('.acad-dot')[2].click(); await w(250);
    out.dot = mgState && mgState.proj.id; out.afterDot = powerNow();
    mgExit(false); await w(100);
    /* a level solved before there was energy is free */
    player.stars = player.stars || {}; player.stars[ 'pack_' + PUZZLE_PACKS[1].id + '_0' ] = 2;
    out.solvedFree = powerCost('pack_' + PUZZLE_PACKS[1].id + '_0') === 0;
    /* the Academy costs nothing, ever */
    const n0 = powerNow(); academyStart && academyStart(); await w(200);
    out.academyFree = powerNow() === n0 && !!mgState;
    if (mgState) mgExit(false);
    /* mgEnter on its own charges nothing: only the taps go through the ticket */
    const n1 = powerNow(); packEnter(PUZZLE_PACKS[3], 0); out.mgEnterFree = powerNow() === n1;
    mgExit(false); navHome();
    return out;
  });
  ck('a level not yet opened says what it takes, beside its ▶', tick.cost.every(t => /1/.test(t)), tick);
  ck('opening it takes one and opens it', /^pack_/.test(tick.inLevel) && tick.after1 === 4, tick);
  ck('once opened it is yours: no cost on the row, nothing taken again', tick.costAfter === '' && tick.again === 4, tick);
  ck('each level of a chapter is its own ticket', /_2$/.test(tick.dot || '') && tick.afterDot === 3, tick);
  ck('a level solved before energy existed is free', tick.solvedFree, tick);
  ck('the Academy is always free', tick.academyFree, tick);
  ck('the game opening a level itself charges nothing', tick.mgEnterFree, tick);

  console.log('▶ an empty bar');
  const empty = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {}, p = powerState();
    p.n = 0; p.at = Date.now() - 60000; p.open = {};
    hubPage('puzzles'); await w(250);
    document.querySelectorAll('#projList .pcard')[4].click(); await w(300);
    out.inLevel = !!mgState;
    const d = $('pwDlg');
    out.dlg = !!d; out.text = d ? d.textContent : '';
    out.clock = d ? (d.querySelector('.pw-clock') || {}).textContent : '';
    out.buttons = d ? [...d.querySelectorAll('.pw-btns button')].map(x => x.textContent.trim()) : [];
    out.back = nativeBack(); await w(350);
    out.gone = !$('pwDlg') && !powerDialogOpen();
    navHome();
    return out;
  });
  ck('a tap with nothing left opens no level', empty.inLevel === false, empty);
  ck('it answers with a card: out of energy, and when the next one comes',
    empty.dlg && /Out of energy/.test(empty.text) && /^\d+:\d\d$/.test(empty.clock), empty);
  ck('the card offers the world and today\'s tasks', empty.buttons.length === 2 && /world/.test(empty.buttons[0]), empty);
  ck('Back closes the card', empty.back === true && empty.gone, empty);

  console.log('▶ a mode still shut');
  const shut = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    powerState().n = 8;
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
    hubOpen('me'); await w(300);
    out.me = [...document.querySelectorAll('#hubBody .hub-tile .ht-name')].map(t => t.textContent);
    navHome();
    return out;
  });
  ck('the Play tab shows what is open first, then what is shut',
    shut.names[0] === '+Academy' && shut.names[1] === '+Puzzle Chapters' && shut.names.slice(2).every(n => n[0] === '-'), shut.names);
  ck('a shut tile opens a card that names its building, not the mode',
    shut.cyShut && !shut.page && /Charging Station/.test(shut.dlg), shut);
  ck('no other door gets in: hubPage asks the same building', shut.byPage, shut);
  ck('the Create tab before the Sawmill is one card, plus My Functions',
    /Sawmill/.test(shut.create) && shut.createTiles.join() === 'My Functions', shut);
  ck('Market Orders and Quests left the Me tab (each has its own button up top)',
    shut.me.indexOf('Market Orders') < 0 && shut.me.indexOf('Quests') < 0 && shut.me.indexOf('Shop') >= 0, shut.me);

  console.log('▶ the village opens the game');
  const vil = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    totals.collected = Math.max(3, totals.collected); totals.earned = Math.max(40, totals.earned);
    robots[0].program = [{ t: 'forever', uid: 'f', body: [{ t: 'collect', uid: 'c' }] }];
    while (robots.length < 2) robots.push(makeRobot(homePos.x + 1, homePos.y + 1));
    player.orders = 1;
    journeyCheck(); updateHud(); await w(100);
    out.villageOpen = villageIsOpen();
    out.step0 = journeyNext() && journeyNext().id;
    powerState().n = 2;
    villageState().got = { wood: 30 }; villageCheck(); HELD.length = 0;
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    out.builds = powerModeOpen('builds'); out.max = powerMax(); out.filled = powerNow();
    out.step1 = journeyNext() && journeyNext().id;
    out.gift = powerGiftHTML('camp');
    journeyNext().go(); await w(300);
    out.page = $('projects').dataset.page;
    out.step2 = journeyNext() && journeyNext().id;
    /* each building's numbers */
    const v = villageState();
    v.n = 6; out.allMax = powerMax(); out.allEvery = powerEvery() / 60000;
    out.allOpen = ['builds', 'create', 'cyber', 'tower', 'python', 'community'].every(powerModeOpen);
    v.n = 1;
    navHome();
    return out;
  });
  ck('the journey\'s six steps open the village', vil.villageOpen && vil.step0 === 'village', vil);
  ck('the Builders\' Camp opens Build Projects, holds 12, and fills the bar', vil.builds && vil.max === 12 && vil.filled === 12, vil);
  ck('what it opened is the next step on the bar, once', vil.step1 === 'try-builds' && vil.page === 'builds' && vil.step2 === 'village', vil);
  ck('the build card says what it opens and what it does for energy', /Opens/.test(vil.gift) && /Holds 12/.test(vil.gift), vil.gift);
  ck('the whole village: 20 at most, one every 10 minutes, every mode open',
    vil.allMax === 20 && vil.allEvery === 10 && vil.allOpen, vil);

  console.log('▶ a save keeps what it played');
  const kept = await pg.evaluate(() => {
    const out = {};
    const v = villageState(); v.n = 0; v.open = 1;
    out.before = powerModeOpen('cyber');
    player.projects[CC_CYBER.levels[0].id] = 1;
    out.after = powerModeOpen('cyber');
    out.lvlFree = powerCost(CC_CYBER.levels[0].id) === 0;
    player.pyTrack = { [PY_TRACK[0].id]: 1 };
    out.python = powerModeOpen('python');
    /* a save from a file is read through powerState: garbage in, sane out */
    player.power = { n: 'x', at: -5, open: { __proto__: null, a: 1, ['b'.repeat(200)]: 1 }, tried: [1], seen: 'yes' };
    const p = powerState();
    out.clean = p.n === 10 && p.at > 0 && p.open.a === 1 && Object.keys(p.open).length === 1 &&
      !Array.isArray(p.tried) && p.seen === 1;
    player.power = [1, 2]; out.arr = powerState().n === 10;
    saveNow();
    out.saved = JSON.parse(localStorage.getItem(SAVE_KEY)).player.power.n === 10;
    v.n = 1;
    return out;
  });
  ck('a mode this save already played stays open whatever was built', !kept.before && kept.after && kept.python, kept);
  ck('a level it solved is free', kept.lvlFree, kept);
  ck('a save from a file is cleaned: a bad count, a key too long, the wrong shapes', kept.clean && kept.arr, kept);
  ck('energy rides the save', kept.saved, kept);

  console.log('▶ a new piece of clothing');
  const wear = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {}, p = powerState();
    p.n = 1;
    makerOpen('hat', null); await w(200);
    out.blocked = !$('maker').classList.contains('open') && !!$('pwDlg');
    powerDialogClose(); await w(300);
    p.n = 5;
    makerOpen('hat', null); await w(200);
    out.opened = $('maker').classList.contains('open');
    out.notYet = powerNow() === 5;
    mkParts = [{ x: 0, y: 0, w: 4, h: 4, c: 0 }];
    const id = mkId; mkSave(); await w(200);
    out.paid = powerNow() === 3;
    makerOpen('hat', id); await w(200);
    mkSave(); await w(200);
    out.repaintFree = powerNow() === 3;
    navHome();
    return out;
  });
  ck('the ＋ asks for two before anything is drawn', wear.blocked, wear);
  ck('with two it opens, and nothing is taken until it is saved', wear.opened && wear.notYet, wear);
  ck('saving a new piece takes two', wear.paid, wear);
  ck('repainting a piece you have is free', wear.repaintFree, wear);

  console.log('▶ today\'s three');
  const today = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    player.today = null;
    out.t = todayTasks().map(x => x.id);
    out.cols = out.t.map(id => TODAY_BY[id].col);
    out.same = todayTasks().map(x => x.id).join() === out.t.join();
    /* never something this player cannot do: 400 days, three worlds */
    const v = villageState(), sv = v.n, so = v.open, sr = robots.length;
    let bad = [];
    for (const shape of [{ n: 0, open: 0 }, { n: 1, open: 1 }]) {
      v.n = shape.n; v.open = shape.open;
      for (let d = 0; d < 400; d++) {
        player.today = { d: 'x' + d, t: [] };
        const real = Date.prototype.getDate;
        Date.prototype.getDate = function () { return (real.call(this) + d) % 28 + 1; };
        try { todayRoll(true); } finally { Date.prototype.getDate = real; }
        for (const x of todayState().t) {
          const def = TODAY_BY[x.id];
          if (def.need && !def.need()) bad.push(shape.n + ':' + x.id);
        }
      }
    }
    out.bad = bad.slice(0, 5);
    v.n = sv; v.open = so;
    /* the progress, the claim, the chest */
    player.today = null; todayTasks();
    const s = todayState();
    s.t = [{ id: 'wood', p: 0, c: 0 }, { id: 'solve', p: 0, c: 0 }, { id: 'dress', p: 0, c: 0 }];
    todayEv('collect', 'stone', 5); out.wrongRes = s.t[0].p === 0;
    todayEv('collect', 'wood', 25); out.capped = s.t[0].p === 20;
    out.claimable = todayClaimable();
    const p = powerState(); p.n = 3; const c0 = coins;
    out.claimed = todayClaim('wood') && powerNow() >= 5 && coins - c0 >= TODAY_COINS;   // >=: the XP may level up, which fills it
    out.twice = todayClaim('wood') === false;
    todayEv('solve'); todayEv('dress');
    todayClaim('solve'); todayClaim('dress');
    out.chestReady = todayClaimable();
    const n0 = powerNow(); out.chest = todayChest() && powerNow() === n0 + CHEST_PW;
    out.chestOnce = todayChest() === false;
    /* a solved level counts, through mgSuccess */
    player.today = null; todayTasks(); todayState().t = [{ id: 'two', p: 0, c: 0 }];
    mgEnter(JSON.parse(JSON.stringify(PROJECTS[0]))); await w(100);
    mgSuccess(); await w(100);
    out.solveCounted = todayState().t[0].p === 1;
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false);
    /* the sheet: meter, then today, then skills */
    powerSheet(); await w(300);
    out.sheet = [...document.querySelectorAll('#questList > *')].map(e => e.className || e.id).slice(0, 4);
    $('quests').classList.remove('open');
    navHome();
    return out;
  });
  ck('three tasks: one in the world, one level, one thing to make', today.cols.join() === 'world,play,make', today);
  ck('the same three however often the day is read', today.same, today);
  ck('in 800 days not one task asks for something this player cannot do', today.bad.length === 0, today.bad);
  ck('progress counts only the right thing, and stops at the goal', today.wrongRes && today.capped, today);
  ck('a done task can be claimed once: +2 ⚡ and coins', today.claimable && today.claimed && today.twice, today);
  ck('all three open the chest, once', today.chestReady && today.chest && today.chestOnce, today);
  ck('a solved level counts for today', today.solveCounted, today);
  ck('the ⚡ sheet: the meter, then today, then the skills',
    /pw-meter/.test(today.sheet[0]) && /td-sec/.test(today.sheet[1]) && /qsec/.test(today.sheet[2]), today.sheet);

  console.log('▶ in Hebrew');
  const he = await boot(b, 'he-IL');
  const heOut = await he.pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    player.academy = player.academy || {}; TUTS.slice(0, ACADEMY_CORE).forEach(t => player.academy[t.id] = 1);
    HELD.length = 0; if (mgState) mgExit(false); navHome(); updateHud();
    const out = {};
    powerState().n = 0;
    powerEmpty(1); await w(400);
    out.empty = $('pwDlg').textContent;
    powerDialogClose(); await w(300);
    powerLocked('cyber'); await w(400);
    out.lock = $('pwDlg').textContent;
    powerDialogClose(); await w(300);
    powerSheet(); await w(500);
    out.sheet = $('quests').textContent;
    out.btn = $('pwBtn').getAttribute('aria-label');
    return out;
  });
  const latin = s => (s.match(/[A-Za-z]{3,}/g) || []);
  ck('the empty card is Hebrew', latin(heOut.empty).length === 0 && /נגמרה האנרגיה/.test(heOut.empty), latin(heOut.empty));
  ck('the shut-mode card is Hebrew, the building\'s name too', latin(heOut.lock).length === 0 && /תחנת טעינה/.test(heOut.lock), latin(heOut.lock));
  ck('the energy sheet is Hebrew', latin(heOut.sheet).length === 0, latin(heOut.sheet));
  ck('VoiceOver reads the ⚡ button in Hebrew', heOut.btn === 'אנרגיה', heOut.btn);

  ck('no page errors', errs.length === 0 && he.errs.length === 0, errs.concat(he.errs));
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close();
  process.exit(fail ? 1 : 0);
})();
