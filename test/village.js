/* 🏘️ The Robot Village: the long goal after the journey (js/game/village.js).
   It opens when the journey ends, stands one build site at a time, takes
   from a robot only what the site still needs, builds in order, gives the
   fleet its powers, waits for the fleet where a building asks for one,
   survives a save, and refuses a save that lies about it.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/village.js */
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

(async () => {
  const b = await chromium.launch(LAUNCH);
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(APP); await wait(1100);
  await pg.selectOption('#ageMonth', '6');
  await pg.selectOption('#ageYear', String(new Date().getFullYear() - 30));
  await pg.click('#ageGo'); await wait(400);
  await pg.evaluate(() => $('playBtn').click()); await wait(1500);
  await pg.evaluate(() => { player.fresh = false; HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false); navHome(); });
  await wait(300);

  console.log('▶ shut until the journey is over');
  const shut = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    player.village = {}; updateHud();
    out.open = villageIsOpen();
    out.site = [...objects.values()].some(o => o.type === 'site' || o.type === 'vill');
    out.targets = villageTargets().indexOf('site') >= 0;
    out.step = villageStep();
    out.meta = villageMeta();
    hubOpen('me'); await w(300);
    out.tile = [...document.querySelectorAll('#hubBody .hub-tile')].map(t => t.textContent).join(' | ');
    hubPage('village'); await w(300);
    out.page = $('projList').textContent;
    out.title = $('projTitle').textContent;
    out.tab = document.querySelector('#tabbar .tb.on, #tabbar .tb[aria-selected="true"]');
    out.tab = out.tab ? out.tab.dataset.tab : null;
    out.next = !!$('vilNext');
    navHome(); await w(200);
    return out;
  });
  ck('a new game has no village yet', shut.open === false && shut.site === false && shut.step === null, shut);
  ck('the site is not offered as a Walk To target before there is one', shut.targets === false, shut);
  ck('the Me tab lists the Robot Village, locked', /Robot Village/.test(shut.tile) && shut.meta === '🔒', shut);
  ck('its page says it opens after the journey, and points at the next step',
    /opens after your journey/.test(shut.page) && /Journey/.test(shut.page) && shut.next && /Robot Village/.test(shut.title), shut);
  ck('the page lights the Me tab', shut.tab === 'me', shut);

  console.log('▶ the journey ends, and the village opens');
  const open = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    player.academy = { t_move: 1, t_turn: 1, t_chop: 1, t_collect: 1, t_loop: 1, t_if: 1 };
    totals.collected = Math.max(3, totals.collected); totals.earned = Math.max(40, totals.earned);
    robots[0].program = [{ t: 'forever', uid: 'f', body: [{ t: 'collect', uid: 'c' }] }];
    while (robots.length < 2) robots.push(makeRobot(homePos.x + 1, homePos.y + 1));
    player.orders = 1; player.projects.house = 1; player.projects[TOWER_LEVELS[0].id] = 1;
    player.myChallenges = [{ id: 'x', name: 'mine' }];
    journeyCheck(); updateHud(); await w(100);
    out.journeyDone = journeyStep() === null;
    out.open = villageIsOpen();
    const sites = [...objects.entries()].filter(([, o]) => o.type === 'site');
    out.sites = sites.length;
    const k = sites.length ? sites[0][0] : -1, x = k % W, y = (k / W) | 0;
    out.at = [x - homePos.x, y - homePos.y];
    out.onLand = k >= 0 && terrain[k] !== T_WATER;
    out.clearOfHome = Math.max(Math.abs(x - homePos.x), Math.abs(y - homePos.y)) >= 2 &&
                      Math.max(Math.abs(x - marketPos.x), Math.abs(y - marketPos.y)) >= 2;
    out.solid = !canWalk(x, y);
    out.targets = villageTargets().indexOf('site') >= 0;
    renderJourney();
    out.bar = $('journey').textContent;
    out.barShown = $('journey').style.display !== 'none';
    out.meta = villageMeta();
    hubOpen('play'); await w(250);
    out.nextUp = (document.querySelector('#hubBody .hub-next') || {}).textContent || '';
    navHome(); await w(150);
    return out;
  });
  ck('the moment the journey is over the village opens', open.journeyDone && open.open, open);
  ck('one build site stands in the world, on land, clear of the house and the market',
    open.sites === 1 && open.onLand && open.clearOfHome, open);
  ck('the site is solid, like the market', open.solid, open);
  ck('and is a Walk To target now', open.targets, open);
  ck('the journey bar goes on: it names the first building and its count',
    open.barShown && /Builders' Camp/.test(open.bar) && /0\/30/.test(open.bar), open);
  ck('the menu’s Next up is the village too, and the tile counts 0/6', /Builders' Camp/.test(open.nextUp) && open.meta === '0/6', open);

  console.log('▶ a robot delivers: 🚶 Walk To 🏗️, then ⤵️ Drop');
  const walk = await pg.evaluate(() => {
    const out = {};
    const r = robots[0];
    /* a robot a few tiles off, with a bag of wood and a two-block program */
    const sk = villageSiteKey(), sx = sk % W, sy = (sk / W) | 0;
    let p = null;
    for (let d = 3; d < 8 && !p; d++) for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d]]) {
      if (!p && canWalk(sx + dx, sy + dy)) p = [sx + dx, sy + dy];
    }
    r.x = r.rx = p[0]; r.y = r.ry = p[1]; r.running = false; r.path = null;
    r.inv = { wood: 8, stone: 3, iron: 0, crystal: 0, water: 0 }; r.cap = 8 + 8;
    r.program = [{ t: 'goNear', opt: 'site', uid: 'g' }, { t: 'drop', uid: 'd' }];
    startRobot(r);
    for (let i = 0; i < 60 && r.running; i++) tickRobot(r);
    out.got = Object.assign({}, villageState().got);
    out.bag = Object.assign({}, r.inv);
    out.near = Math.abs(r.x - sx) + Math.abs(r.y - sy);
    out.py = toPy(r.program, '');
    return out;
  });
  ck('the robot walked to the site and stands beside it', walk.near === 1, walk);
  ck('the site took the wood it needs and left the stone in the bag',
    walk.got.wood === 8 && !walk.got.stone && walk.bag.wood === 0 && walk.bag.stone === 3, walk);
  ck('in Python it is walk_to("site")', /robot\.walk_to\("site"\)\nrobot\.drop\(\)/.test(walk.py), walk.py);

  console.log('▶ the site takes only what it still needs, and builds');
  const camp = await pg.evaluate(() => {
    const out = {};
    const r = robots[0], sk = villageSiteKey(), sx = sk % W, sy = (sk / W) | 0;
    out.coins0 = coins;
    r.inv.wood = 40;
    faceTo(r, sx, sy);
    doAction(r, { t: 'drop', uid: 'x' });
    out.left = r.inv.wood;                    // 30 needed, 8 in: 22 taken, 18 kept
    out.n = villageCount();
    out.built = objects.get(sk);
    out.paid = coins - out.coins0;
    const sites = [...objects.entries()].filter(([, o]) => o.type === 'site');
    out.newSite = sites.length === 1 && sites[0][0] !== sk;
    out.step = villageStep() && villageStep().title;
    /* an empty bag at the site is a bump */
    r.inv = { wood: 0, stone: 0, iron: 0, crystal: 0, water: 0 };
    const k2 = villageSiteKey(); faceTo(r, k2 % W, (k2 / W) | 0);
    r.x = (k2 % W) + 1; r.y = (k2 / W) | 0; faceTo(r, k2 % W, (k2 / W) | 0);
    doAction(r, { t: 'drop', uid: 'y' });
    out.bump = r.blocked;
    return out;
  });
  ck('it took 22 of 40 and the robot kept the rest', camp.left === 18, camp);
  ck('the Builders’ Camp stands where the site was, and paid 60 🪙',
    camp.n === 1 && camp.built && camp.built.type === 'vill' && camp.built.id === 'camp' && camp.paid === 60, camp);
  ck('the next site went up somewhere else, and the bar moved on to the Sawmill', camp.newSite && camp.step === 'Build the Sawmill', camp);
  ck('a drop with nothing the site needs is a bump', camp.bump === true, camp);

  console.log('▶ the bank, and the powers');
  const pw = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    hubPage('village'); await w(250);
    out.noBank = !$('vilBank');
    stash.wood = 70; stash.stone = 5; updateHud(); await w(1200);
    out.bankBtn = !!$('vilBank');
    out.rows = [...document.querySelectorAll('.vil-sec .ord-row')].map(r => r.dataset.res).join(',');
    out.mul0 = villageTreeMul();
    $('vilBank').click(); await w(200);
    out.gotWood = villageState().got.wood; out.bankLeft = stash.wood;
    out.n1 = villageCount();
    out.txt = document.querySelector('.vil-sec .ord-row[data-res="wood"] .ord-n').textContent;
    stash.stone = 40; villageFromBank(); await w(150);
    out.n2 = villageCount(); out.mul = villageTreeMul();
    out.charge0 = villageCharge();
    stash.stone = 40; stash.iron = 15; stash.water = 10; villageFromBank();
    out.charge = villageCharge();
    out.page = $('projList').textContent;
    HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    return out;
  });
  ck('the bank button shows only when the bank holds something the site needs', pw.noBank && pw.bankBtn, pw);
  ck('the Sawmill asks for wood and stone', pw.rows === 'wood,stone', pw);
  ck('the bank pays what is needed and keeps the rest', pw.gotWood === 50 && pw.bankLeft === 20 && pw.n1 === 1, pw);
  ck('the page counts it in place', pw.txt.indexOf('50/50') === 0, pw);
  ck('🪚 the Sawmill: trees come back in half the time', pw.n2 === 2 && pw.mul0 === 1 && pw.mul === .5, pw);
  ck('🔋 the Charging Station: the battery fills twice as fast', pw.charge0 === 3 && pw.charge === 6, pw);
  ck('the page lists what is built', /Sawmill/.test(pw.page) && /Charging Station/.test(pw.page) && /Built/.test(pw.page), pw.page.slice(0, 200));

  console.log('▶ the Forge waits for a fleet of three');
  const fleet = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    robots.length = 2;
    stash.wood = 40; stash.stone = 50; stash.iron = 30; villageFromBank(); await w(100);
    out.waits = villageCount() === 3;
    out.hint = villageStep().hint;
    hubPage('village'); await w(250);
    out.shopBtn = !!$('vilShop');
    out.robotRow = (document.querySelector('.vil-sec .ord-row[data-res="robots"] .ord-n') || {}).textContent;
    const caps = robots.map(r => r.cap);
    robots.push(makeRobot(homePos.x, homePos.y + 1)); caps.push(robots[2].cap);
    updateHud(); await w(100);
    out.built = villageCount() === 4;
    out.caps = robots.map((r, i) => r.cap - caps[i]);
    out.bag = villageBag();
    HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    return out;
  });
  ck('with resources in and two robots, the Forge waits', fleet.waits && /needs 3 robots/.test(fleet.hint), fleet);
  ck('and the page says so: a robots row and a way to the shop', fleet.shopBtn && /^2\/3/.test(fleet.robotRow), fleet);
  ck('a third robot, and it stands', fleet.built, fleet);
  ck('⚒️ the Forge: every robot’s bag holds 2 more', fleet.caps.every(c => c === 2) && fleet.bag === 2, fleet);

  console.log('▶ the Factory, the Town Hall, and the end');
  const end = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    const n0 = robots.length;
    stash.stone = 60; stash.iron = 50; stash.crystal = 6; villageFromBank();
    const nr = robots[robots.length - 1];
    out.gift = robots.length - n0 === 1 && nr.kind === 'sabli' && nr.cap === 16 + 2;
    out.hallWaitsFor4 = villageCur().robots === 4 && robots.length >= 4;
    stash.wood = 80; stash.stone = 80; stash.iron = 40; stash.crystal = 12; stash.water = 30; villageFromBank();
    out.n = villageCount();
    out.step = villageStep();
    out.meta = villageMeta();
    out.objs = [...objects.values()].filter(o => o.type === 'vill').map(o => o.id).sort().join(',');
    out.sites = [...objects.values()].filter(o => o.type === 'site').length;
    renderJourney();
    out.bar = $('journey').style.display;
    hubPage('village'); await w(250);
    out.page = $('projList').textContent;
    HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    return out;
  });
  ck('🏭 the Factory hands over a Sabli, with the Forge’s bigger bag', end.gift, end);
  ck('the Town Hall asks for four robots — the gift makes four', end.hallWaitsFor4, end);
  ck('six buildings, no site left, and nothing more to ask', end.n === 6 && end.step === null && end.sites === 0 &&
    end.objs === 'camp,charger,factory,forge,hall,sawmill' && end.meta === '6/6', end);
  ck('the bar steps aside once the village is done', end.bar === 'none', end);
  ck('the page says the village is complete', /village is complete/.test(end.page), end.page.slice(0, 120));

  console.log('▶ a save keeps it, and a save cannot lie about it');
  const sv = await pg.evaluate(() => {
    const out = {};
    const d = JSON.parse(JSON.stringify(buildSave()));
    applySave(d); updateHud();
    out.n = villageCount();
    out.objs = [...objects.values()].filter(o => o.type === 'vill').length;
    /* a building lost from the map comes back */
    const k = [...objects.entries()].find(([, o]) => o.type === 'vill' && o.id === 'forge')[0];
    objects.delete(k); villageSync();
    out.back = [...objects.values()].filter(o => o.type === 'vill').length;
    /* a save that claims too much, or carries junk */
    const bad = JSON.parse(JSON.stringify(buildSave()));
    bad.player.village = { open: 1, n: 99, got: { wood: -5, gold: 3, stone: 'x' } };
    bad.objects.push([key(1, 1), { type: 'vill', id: 'castle' }], [key(2, 1), { type: 'site' }]);
    applySave(bad); updateHud();
    const v = villageState();
    out.badN = v.n; out.badGot = JSON.stringify(v.got);
    out.junk = [...objects.values()].some(o => o.type === 'vill' && o.id === 'castle');
    out.strayStie = [...objects.values()].filter(o => o.type === 'site').length;
    /* half way: three built, the fourth on its site */
    const half = JSON.parse(JSON.stringify(buildSave()));
    half.player.village = { open: 1, n: 3, got: { wood: 7 } };
    applySave(half); updateHud();
    out.half = [...objects.values()].filter(o => o.type === 'vill').length + '+' +
      [...objects.values()].filter(o => o.type === 'site').length + ' ' + villageCur().id + ' ' + villageState().got.wood;
    return out;
  });
  ck('a save and a load keep all six buildings', sv.n === 6 && sv.objs === 6, sv);
  ck('a building missing from the map is put back', sv.back === 6, sv);
  ck('a save claiming 99 buildings is read as six, with no junk in the bag or on the map',
    sv.badN === 6 && sv.badGot === '{}' && !sv.junk && sv.strayStie === 0, sv);
  ck('a save half way through loads half way: three buildings, one site, the Forge, its wood', sv.half === '3+1 forge 7', sv);

  console.log('▶ the world draws it');
  const draw = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    navHome(); follow = false;
    const k = villageSiteKey();
    cam.x = ((k % W) + .5) * TILE; cam.y = (((k / W) | 0) + .5) * TILE; cam.scale = 1.4;
    await w(600);
    const s = CC_SPRITES.list();
    return { ok: true, art: ['🏗️', '⛺', '🪚', '🔋', '⚒️', '🏭', '🏛️', '🏘️'].every(e => s.indexOf(e) >= 0) };
  });
  ck('every building and the site have their own art', draw.art, draw);

  console.log('▶ in Hebrew');
  const he = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    langSet('he'); await w(200);
    hubPage('village'); await w(500);
    const t = $('projList').innerText;
    const en = (t.match(/[A-Za-z]{2,}/g) || []).filter(x => !/^(Robo|Python)$/.test(x));
    const title = $('projTitle').textContent;
    navHome(); renderJourney(); await w(300);
    const bar = $('journey').innerText;
    langSet('en'); await w(200);
    return { en, title, bar };
  });
  ck('the page has no English left in it', he.en.length === 0, he.en);
  ck('its title is Hebrew', /כפר הרובוטים/.test(he.title), he.title);
  ck('and so is the bar in the world', /נפחייה/.test(he.bar) && !/[A-Za-z]{3,}/.test(he.bar), he.bar);

  ck('no uncaught exceptions', errs.length === 0, errs);
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
