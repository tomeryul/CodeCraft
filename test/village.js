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
  /* a full site waits for the player, who makes the building and gives it its
     place (village.js, v290). This suite is about what a building needs and
     what it gives, so here it goes up by itself; test/town.js is the player. */
  await pg.evaluate(() => { window.ccBuildNow = 1; });
  await pg.evaluate(() => ageSet(true)); await wait(400);
  await pg.evaluate(() => $('playBtn').click()); await wait(1500);
  await pg.evaluate(() => { player.fresh = false; HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false); navHome(); });
  await wait(300);

  console.log('▶ shut until the journey is over');
  const shut = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    player.deep = { g: 1, o: 1, i: 1 }; player.chase = { v: 1, i: 1 };                    // …and the cave has a suite of its own (test/deep.js)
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
    totals.laps = 1; totals.bags = 1;             // a loop that ran, a whole bag sold (journey.js)
    robots[0].program = [{ t: 'forever', uid: 'f', body: [{ t: 'collect', uid: 'c' }] }];
    while (robots.length < 2) robots.push(makeRobot(homePos.x + 1, homePos.y + 1));
    player.orders = 1; player.projects.house = 1; player.projects[TOWER_LEVELS[0].id] = 1;
    player.myChallenges = [{ id: 'x', name: 'mine' }];
    journeyCheck(); updateHud(); await w(100);
    out.journeyDone = journeyStep() === null;
    out.open = villageIsOpen();
    const sites = [...objects.entries()].filter(([, o]) => o.type === 'site' && !o.p);
    out.sites = sites.length;
    const k = sites.length ? sites[0][0] : -1, x = k % W, y = (k / W) | 0;
    out.at = [x - homePos.x, y - homePos.y];
    out.onLand = k >= 0 && terrain[k] !== T_WATER;
    out.clearOfHome = Math.max(Math.abs(x - homePos.x), Math.abs(y - homePos.y)) >= 2 &&
                      Math.max(Math.abs(x - marketPos.x), Math.abs(y - marketPos.y)) >= 2;
    out.solid = townTiles(x, y).every(([i, j]) => !canWalk(i, j));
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
    out.near = Math.min(...townTiles(sx, sy).map(([x, y]) => Math.abs(r.x - x) + Math.abs(r.y - y)));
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
    const sites = [...objects.entries()].filter(([, o]) => o.type === 'site' && !o.p);
    out.newSite = sites.length === 1 && sites[0][0] !== sk;
    out.step = villageStep() && villageStep().title;
    /* an empty bag at the site is a bump */
    r.inv = { wood: 0, stone: 0, iron: 0, crystal: 0, water: 0 };
    const k2 = villageSiteKey(); faceTo(r, k2 % W, (k2 / W) | 0);
    r.x = (k2 % W) + 2; r.y = (k2 / W) | 0; faceTo(r, (k2 % W) + 1, (k2 / W) | 0);
    doAction(r, { t: 'drop', uid: 'y' });
    out.bump = r.blocked;
    return out;
  });
  ck('it took 22 of 40 and the robot kept the rest', camp.left === 18, camp);
  ck('the Builders’ Camp stands where the site was, and paid 60 🪙',
    camp.n === 1 && camp.built && camp.built.type === 'vill' && camp.built.id === 'camp' && camp.paid === 60, camp);
  ck('the next site went up somewhere else, and the bar moved on to the Sawmill', camp.newSite && camp.step === 'Build the Sawmill', camp);
  ck('a drop with nothing the site needs is a bump', camp.bump === true, camp);

  /* ---- what a building needs: the journey card's chips, the build card
     in the world, and the page's strip (village.js, villageNeeds) ---- */
  console.log('▶ the journey card says what the building needs, thing by thing');
  await pg.evaluate(() => { HELD.length = 0; document.querySelectorAll('#ccCele,.cele,#bigToast').forEach(e => e.remove());
    document.querySelectorAll('#toasts .toast').forEach(e => e.remove()); const c = $('coach'); if (c) c.classList.remove('show'); });
  const chips = await pg.evaluate(() => {
    const out = {};
    window.__keep = { stash: Object.assign({}, stash), inv: robots.map(r => Object.assign({}, r.inv)) };
    for (const J of JOBS) jobsState()[J.id].hi = 1;          // a place is on the bar until its card was seen (test/jobs.js)
    const v = villageState(); v.got = { wood: 23 };
    stash.wood = 12; stash.stone = 5; stash.iron = 0; stash.crystal = 0; stash.water = 0;
    robots.forEach(r => { r.inv = { wood: 0, stone: 0, iron: 0, crystal: 0, water: 0 }; r.running = false; });
    robots[0].inv.stone = 4;
    navHome(); updateHud(); renderJourney();
    out.chips = [...document.querySelectorAll('#journey .j-chip')].map(c => c.dataset.res + ' ' + (c.textContent.match(/\d+\/\d+/) || [''])[0] + (c.classList.contains('ok') ? ' ok' : ''));
    out.noTotal = !/23\/70/.test($('journey').textContent);
    return out;
  });
  ck('one chip a resource, delivered out of needed: 🪵 23/50 and 🪨 0/20 — not a total of 70',
    chips.chips.join('|') === 'wood 23/50|stone 0/20' && chips.noTotal, chips);

  console.log('▶ a tap on the journey card opens the build card in the world');
  await pg.tap('#journey .j-btn'); await wait(900);
  const card = await pg.evaluate(() => {
    const out = {}, el = $('vilCard');
    out.open = villageCardIsOpen();
    out.page = $('projects').classList.contains('open');
    out.journeyHidden = getComputedStyle($('journey')).display === 'none';
    out.name = (el.querySelector('#vcName') || {}).textContent;
    out.rows = [...el.querySelectorAll('.vn-row')].map(r => r.dataset.res).join(',');
    const row = k => el.querySelector('.vn-row[data-res="' + k + '"]');
    const txt = (r, s) => { const e = r && r.querySelector(s); return e && !e.closest('[hidden]') ? e.textContent.trim() : null; };
    out.wood = [txt(row('wood'), '.vn-n'), txt(row('wood'), '.vn-miss'), txt(row('wood'), '.vn-bank .t'), txt(row('wood'), '.vn-bag .t')];
    out.stone = [txt(row('stone'), '.vn-n'), txt(row('stone'), '.vn-miss'), txt(row('stone'), '.vn-bank .t'), txt(row('stone'), '.vn-bag .t')];
    out.gives = el.querySelector('.vn-gift').textContent;
    const bank = el.querySelector('[data-act="bank"]');
    out.bank = bank && bank.textContent.trim();
    out.bankGold = bank && bank.classList.contains('main');
    out.x = el.querySelector('.vc-x').getAttribute('aria-label');
    /* the bar: delivered in gold, and beside it, striped, what is held */
    const w = s => parseFloat(row('wood').querySelector(s).style.width);
    out.bar = [w('.vn-got'), w('.vn-have')];
    /* the site sits above the card, in the world still in view */
    const k = villageSiteKey();
    const sy = (((k / W) | 0) + .5) * TILE - cam.y + VH / 2;
    out.siteAbove = sy > $('topbar').getBoundingClientRect().bottom - 20 && sy < el.getBoundingClientRect().top;
    return out;
  });
  ck('it opens over the world — not a page — and the journey card steps aside',
    card.open && !card.page && card.journeyHidden && card.name === 'Sawmill', card);
  ck('a row a resource, and each says how many are still missing',
    card.rows === 'wood,stone' && card.wood[0] === '23/50' && card.wood[1] === '27 more' && card.stone[1] === '20 more', card);
  ck('and where more of it already is: in the 🏦 bank, in the robots’ 🎒 bags',
    card.wood[2] === '12 in the bank' && card.wood[3] === null && card.stone[2] === '5 in the bank' && card.stone[3] === '4 in bags', card);
  ck('the bar shows the delivered part and, striped beside it, what is held', card.bar[0] === 46 && card.bar[1] === 24, card.bar);
  ck('what the building gives is on the card', /What it gives/.test(card.gives) && /Trees grow back twice as fast/.test(card.gives) && /\+100/.test(card.gives), card.gives);
  ck('the bank button is the one gold thing, and says how many it will send', card.bankGold && /Send 17 from the bank/.test(card.bank), card.bank);
  ck('✕ has a label a screen reader can say', card.x === 'Close', card.x);
  ck('the camera brings the site into view above the card', card.siteAbove, card);

  console.log('▶ it counts live, in place');
  const live = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {}, el = $('vilCard');
    const n0 = el.querySelector('.vn-row[data-res="wood"] .vn-n');
    const r = robots[0], sk = villageSiteKey(), sx = sk % W, sy = (sk / W) | 0;
    r.x = r.rx = sx + 2; r.y = r.ry = sy; r.inv.wood = 6;
    faceTo(r, sx + 1, sy); doAction(r, { t: 'drop', uid: 'z' });
    updateHud(); await w(50);
    const n1 = el.querySelector('.vn-row[data-res="wood"] .vn-n');
    out.same = n0 === n1; out.txt = n1.textContent; out.miss = el.querySelector('.vn-row[data-res="wood"] .vn-miss').textContent;
    out.chip = [...document.querySelectorAll('#journey .j-chip')].map(c => c.textContent.trim()).join('|');
    stash.wood = 21; updateHud(); await w(50);   // 29+21 = all of it, once sent
    el.querySelector('[data-act="bank"]').click(); await w(100);
    out.done = el.querySelector('.vn-row[data-res="wood"]').classList.contains('done');
    out.woodN = el.querySelector('.vn-row[data-res="wood"] .vn-n').textContent;
    out.stoneLeft = villageLeft(villageCur()).stone;
    out.stillOpen = villageCardIsOpen();
    return out;
  });
  ck('a robot’s ⤵️ Drop moves the numbers without redrawing the row', live.same && live.txt === '29/50' && live.miss === '21 more', live);
  ck('the bank button sends what is needed: wood goes green, stone still wanted',
    live.done && live.woodN === '50/50' && live.stoneLeft === 11 && live.stillOpen, live);

  console.log('▶ it opens from the site, and goes away the way it should');
  const away = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    villageCardClose(); await w(200);
    out.followBack = follow === true;
    /* a tap on the site itself, through the world's own tap */
    const k = villageSiteKey(); follow = false; cam.x = (k % W + .5) * TILE; cam.y = (((k / W) | 0) + .5) * TILE;
    const sx = (k % W + .5) * TILE - cam.x + VW / 2, sy = (((k / W) | 0) + .5) * TILE - cam.y + VH / 2;
    handleTap(sx, sy); await w(250);
    out.tapSite = villageCardIsOpen();
    out.origin = $('vilCard').style.transformOrigin;
    /* a tap on grass somewhere else closes it */
    let gx = -1, gy = -1;
    for (let d = 3; d < 8 && gx < 0; d++) for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d]]) {
      const x = (k % W) + dx, y = ((k / W) | 0) + dy;
      if (gx < 0 && inB(x, y) && !objects.has(key(x, y)) && !robots.some(r => Math.round(r.rx) === x && Math.round(r.ry) === y)) { gx = x; gy = y; }
    }
    handleTap((gx + .5) * TILE - cam.x + VW / 2, (gy + .5) * TILE - cam.y + VH / 2); await w(250);
    out.tapAway = !villageCardIsOpen();
    villageCardOpen(); await w(200);
    $('vilCard').querySelector('.vc-x').click(); await w(200);
    out.x = !villageCardIsOpen();
    villageCardOpen(); await w(200);
    out.back = nativeBack() === true && !villageCardIsOpen();
    villageCardOpen(); await w(200);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await w(100);
    out.esc = !villageCardIsOpen();
    villageCardOpen(); await w(200);
    hubOpen('play'); await w(60);
    out.sheetHides = getComputedStyle($('vilCard')).visibility === 'hidden';   // at once, before the tick
    await w(1200);
    out.sheet = !villageCardIsOpen();
    navHome(); await w(300);
    /* a building that stands is gone into: a tap on any of its six tiles */
    const ck = [...objects.entries()].find(([, o]) => o.type === 'vill' && o.id === 'camp' && !o.p)[0];
    cam.x = (ck % W + .5) * TILE; cam.y = (((ck / W) | 0) + .5) * TILE;
    handleTap(VW / 2 + TILE * cam.scale, VH / 2 - (TILE + liftOf(ck % W, (ck / W) | 0)) * cam.scale); await w(700);
    out.built = roomIs() === 'camp' && !villageCardIsOpen();
    roomClose(); await w(600);
    return out;
  });
  ck('closing it hands the camera back to the robot', away.followBack, away);
  ck('a tap on the 🏗️ site opens it, growing out of the tap', away.tapSite && /px/.test(away.origin), away);
  ck('a tap anywhere else in the world closes it', away.tapAway, away);
  ck('✕, Back and Escape each close it', away.x && away.back && away.esc, away);
  ck('a page opening over the world hides it at once, and the next tick closes it', away.sheetHides && away.sheet, away);
  /* the world's news came down over the site the camera had just gone to, and
     on a short screen over the card's own name (v286) */
  const news = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
    const lane = () => [...document.querySelectorAll('#toasts .toast')].map(e => e.textContent).join('|');
    const clear = () => { HELD.length = 0; document.querySelectorAll('#ccCele,#toasts .toast').forEach(e => e.remove()); };
    clear(); for (let i = 0; i < 30 && heldT; i++) await w(100); clear();      // what the walk so far still had to say
    worldNews('before the card', true); await w(100);
    villageCardOpen(); await w(100); out.leaves = !/before/.test(lane());
    worldNews('while it is read', true);
    whenCalm('t:reward', () => { out.reward = villageCardIsOpen(); }, Infinity, true);
    await w(1700); out.waits = !/while/.test(lane()) && HELD.some(h => /while/.test(h.key));
    villageCardClose();
    for (let i = 0; i < 40 && !out.said; i++) {      // the walk's own cards come first: each is put away
      document.querySelectorAll('#ccCele').forEach(e => e.remove());
      await w(100); out.said = /while/.test(lane());
    }
    document.querySelectorAll('#toasts .toast').forEach(e => e.remove());
    return out;
  });
  ck('the news leaves when the card opens, waits behind it and is said after; a reward does not wait',
    news.leaves && news.waits && news.said && news.reward === true, news);
  ck('a tap on a building that stands goes into it', away.built, away);

  console.log('▶ the page: tap any building to see what it needs');
  const plan = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    hubPage('village'); await w(300);
    const dots = [...document.querySelectorAll('.vil-sec .vil-dot')];
    out.buttons = dots.every(d => d.tagName === 'BUTTON' && d.getAttribute('aria-label'));
    out.pressed = dots.map(d => d.getAttribute('aria-pressed')).join(',');
    out.now = /Being built now/.test(document.querySelector('.vil-sec .vil-card').textContent);
    document.querySelector('.vil-dot[data-i="3"]').click(); await w(200);
    const c = document.querySelector('.vil-sec .vil-card');
    out.forge = /Forge/.test(c.textContent) && /Comes later/.test(c.textContent);
    out.rows = [...c.querySelectorAll('.vn-row')].map(r => r.dataset.res + ' ' + r.querySelector('.vn-n').textContent).join('|');
    out.noBtns = !$('vilBank') && !$('vilCode');
    out.sel = document.querySelector('.vil-dot.sel').dataset.i;
    out.sitebtn = !!$('vilSite');
    document.querySelector('.vil-dot[data-i="1"]').click(); await w(200);
    $('vilSite').click(); await w(400);
    out.toSite = villageCardIsOpen() && !$('projects').classList.contains('open');
    villageCardClose();
    return out;
  });
  ck('the six across the top are buttons, named, the one being built pressed',
    plan.buttons && plan.pressed === 'false,true,false,false,false,false' && plan.now, plan);
  ck('a building still to come shows what it will need, the fleet included, and no buttons',
    plan.forge && plan.rows === 'wood 0/40|stone 0/50|iron 0/30|robots 2/3' && plan.noBtns && plan.sel === '3', plan);
  ck('“Show the site” goes to the build card in the world', plan.toSite, plan);

  await pg.evaluate(() => {
    /* back as it was for what follows: nothing delivered, the bank and the bags as they were */
    villageState().got = {};
    Object.assign(stash, window.__keep.stash);
    robots.forEach((r, i) => { if (window.__keep.inv[i]) r.inv = window.__keep.inv[i]; });
    navHome(); updateHud();
  });

  console.log('▶ the bank, and the powers');
  const pw = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    hubPage('village'); await w(250);
    out.noBank = !$('vilBank');
    stash.wood = 70; stash.stone = 5; updateHud(); await w(1200);
    out.bankBtn = !!$('vilBank');
    out.rows = [...document.querySelectorAll('.vil-sec .vn-row')].map(r => r.dataset.res).join(',');
    out.mul0 = villageTreeMul();
    $('vilBank').click(); await w(200);
    out.gotWood = villageState().got.wood; out.bankLeft = stash.wood;
    out.n1 = villageCount();
    out.txt = document.querySelector('.vil-sec .vn-row[data-res="wood"] .vn-n').textContent;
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
    out.robotRow = (document.querySelector('.vil-sec .vn-row[data-res="robots"] .vn-n') || {}).textContent;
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
    out.objs = [...objects.values()].filter(o => o.type === 'vill' && !o.p && VILLAGE.some(b => b.id === o.id)).map(o => o.id).sort().join(',');
    out.sites = [...objects.values()].filter(o => o.type === 'site' && !o.p).length;
    renderJourney();
    out.bar = $('journey').style.display;
    hubPage('village'); await w(250);
    out.page = $('projList').textContent;
    HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    return out;
  });
  ck('🏭 the Factory hands over a Sabli, with the Forge’s bigger bag', end.gift, end);
  ck('the Town Hall asks for four robots — the gift makes four', end.hallWaitsFor4, end);
  ck('six buildings stand, and what the site asks for next is the harbour (isles.js)', end.n === 6 && end.step && end.step.title === 'Build the Harbour' && end.sites === 1 &&
    end.objs === 'camp,charger,factory,forge,hall,sawmill' && end.meta === '6/6', end);
  ck('the page says the village is complete', /village is complete/.test(end.page), end.page.slice(0, 120));

  console.log('▶ a save keeps it, and a save cannot lie about it');
  const sv = await pg.evaluate(() => {
    const out = {};
    const d = JSON.parse(JSON.stringify(buildSave()));
    applySave(d); updateHud();
    out.n = villageCount();
    out.objs = [...objects.values()].filter(o => o.type === 'vill' && !o.p && VILLAGE.some(b => b.id === o.id)).length;
    /* a building lost from the map comes back */
    const k = [...objects.entries()].find(([, o]) => o.type === 'vill' && o.id === 'forge' && !o.p)[0];
    objects.delete(k); villageSync();
    out.back = [...objects.values()].filter(o => o.type === 'vill' && !o.p && VILLAGE.some(b => b.id === o.id)).length;
    /* a save that claims too much, or carries junk */
    const bad = JSON.parse(JSON.stringify(buildSave()));
    bad.player.village = { open: 1, n: 99, got: { wood: -5, gold: 3, stone: 'x' } };
    bad.objects.push([saveKey(9, 9), { type: 'vill', id: 'castle' }], [saveKey(10, 9), { type: 'site' }]);
    applySave(bad); updateHud();
    const v = villageState();
    out.badN = v.n; out.badGot = JSON.stringify(v.got);
    out.junk = [...objects.values()].some(o => o.type === 'vill' && o.id === 'castle');
    out.strayStie = [...objects.values()].filter(o => o.type === 'site' && !o.p).length;
    /* half way: three built, the fourth on its site */
    const half = JSON.parse(JSON.stringify(buildSave()));
    half.player.village = { open: 1, n: 3, got: { wood: 7 } };
    applySave(half); updateHud();
    out.half = [...objects.values()].filter(o => o.type === 'vill' && !o.p && VILLAGE.some(b => b.id === o.id)).length + '+' +
      [...objects.values()].filter(o => o.type === 'site' && !o.p).length + ' ' + villageCur().id + ' ' + villageState().got.wood;
    return out;
  });
  ck('a save and a load keep all six buildings', sv.n === 6 && sv.objs === 6, sv);
  ck('a building missing from the map is put back', sv.back === 6, sv);
  ck('a save claiming 99 buildings is read as six, with no junk in the bag or on the map',
    sv.badN === 6 && sv.badGot === '{}' && !sv.junk && sv.strayStie === 1, sv);       // the one site is the harbour's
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
    /* v253: a building that opens a mode says "try it" on the bar once
       (power.js); seen already here, so the bar is the next building */
    for (const m in PW_GATE) powerState().tried[m] = 1;
    updateHud();
    langSet('he'); await w(200);
    hubPage('village'); await w(500);
    const t = $('projList').innerText;
    const en = (t.match(/[A-Za-z]{2,}/g) || []).filter(x => !/^(Robo|Python)$/.test(x));
    const title = $('projTitle').textContent;
    document.querySelector('.vil-dot[data-i="5"]').click(); await w(400);
    const later = $('projList').innerText;
    const enLater = (later.match(/[A-Za-z]{2,}/g) || []).filter(x => !/^(Robo|Python)$/.test(x));
    const dotLabels = [...document.querySelectorAll('.vil-sec .vil-dot')].map(d => d.getAttribute('aria-label'));
    navHome(); renderJourney(); await w(300);
    const bar = $('journey').innerText;
    stash.wood = 7; robots[0].inv.stone = 3; updateHud();
    villageCardOpen(); await w(500);
    const cardTx = $('vilCard').innerText;
    const enCard = (cardTx.match(/[A-Za-z]{2,}/g) || []);
    const labels = [...$('vilCard').querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label'));
    villageCardClose();
    langSet('en'); await w(200);
    return { en, title, bar, enLater, dotLabels, cardTx, enCard, labels };
  });
  ck('the page has no English left in it', he.en.length === 0, he.en);
  ck('its title is Hebrew', /כפר הרובוטים/.test(he.title), he.title);
  ck('and so is the bar in the world', /נפחייה/.test(he.bar) && !/[A-Za-z]{3,}/.test(he.bar), he.bar);
  ck('a building still to come, picked on the strip, has no English either', he.enLater.length === 0, he.enLater);
  ck('the strip’s buttons are named in Hebrew', he.dotLabels.length === 6 && he.dotLabels.every(l => /[א-ת]/.test(l) && !/[A-Za-z]/.test(l)), he.dotLabels);
  ck('the build card in the world is all Hebrew: rows, what is missing, the bank, the bags',
    he.enCard.length === 0 && /מה צריך/.test(he.cardTx) && /עוד \d+/.test(he.cardTx) && /\d+ בבנק/.test(he.cardTx) && /\d+ בתיקים/.test(he.cardTx) && /רובוטים/.test(he.cardTx), he.cardTx);
  ck('and its ✕ is read out in Hebrew', he.labels.length && he.labels.every(l => !/[A-Za-z]/.test(l)), he.labels);

  ck('no uncaught exceptions', errs.length === 0, errs);
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
