/* 👣 A new player's first hour in the open world (js/game/firststeps.js,
   journey.js, economy.js, interpreter.js, v280).

   The heart of it is a player who does nothing but tap WHAT PULSES, with real
   taps, from an empty program to the first building of the village: every
   pulse has to be on screen, under the finger, and lead to the next one, in
   both languages. Around it, the rules that made the first hour work:

     - one 🪓 Chop is one tree;
     - a step is done by what happens in the world, never by a shape;
     - loops come with the first coins, ❓ If once a loop has run;
     - the first order can be filled, has no clock, and comes before the
       village's own card; the market keeps quiet until then.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/first-world.js */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const CHROME = process.env.CHROME_PATH || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const LAUNCH = fs.existsSync(CHROME) ? { executablePath: CHROME } : {};
const APP = 'file://' + path.join(__dirname, '..', 'index.html');

let pass = 0, fail = 0;
const ck = (n, ok, d) => { ok ? pass++ : fail++;
  console.log((ok ? '  ✅ ' : '  ❌ ') + n + (ok ? '' : ' — ' + JSON.stringify(d))); };
const wait = ms => new Promise(r => setTimeout(r, ms));

/* a graduate, standing in the world for the first time */
async function boot(b, lang) {
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: lang === 'he' ? 'he-IL' : 'en-US' });
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  pg.setDefaultTimeout(6000);
  await pg.goto(APP); await wait(1100);
  await pg.evaluate(() => $('playBtn').click());
  await pg.waitForFunction(() => typeof mgState !== 'undefined' && mgState, null, { timeout: 15000 });
  await pg.evaluate(() => {
    TUTS.slice(0, ACADEMY_CORE).forEach(t => player.academy[t.id] = 1);
    mgExit(false); navHome(); journeyCheck();
    /* what the game says over the world: every toast, big line and card */
    window.__said = [];
    const n = (k, f) => { const o = window[f]; window[f] = function (m) { __said.push(k + ':' + m); return o.apply(this, arguments); }; };
    n('toast', 'toast'); n('big', 'bigToast');
    const c = CC_EXTRAS.celebrate; CC_EXTRAS.celebrate = function (i, k, t) { __said.push('card:' + k + ' ' + t); return c.apply(this, arguments); };
    /* the world's own time, fast: what a robot does in n seconds */
    window.fast = s => { for (let i = 0; i < s * 1000 / 24; i++) worldStep(24, false); updateHud(); };
    window.shape = l => (l || []).map(b => b.t + (b.opt ? ':' + b.opt : '') + (b.cond ? '?' + b.cond : '') +
      (b.body && b.body.length ? '{' + shape(b.body) + '}' : '') + (b.els && b.els.length ? 'else{' + shape(b.els) + '}' : '')).join(' ');
  });
  await wait(1700);
  return { pg, errs };
}
/* the one thing that pulses, and whether a finger can really tap it */
const next = pg => pg.evaluate(() => {
  const all = [...document.querySelectorAll('.fs-next')], e = all[0];
  if (!e) return null;
  const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const top = document.elementFromPoint(x, y);
  return { n: all.length, x, y, at: e.id || e.dataset.t || e.dataset.v || (e.dataset.o ? 'inside' : '') || (e.classList.contains('fs-run') ? 'way' : '') || (e.dataset.p ? 'chip:' + e.dataset.p : '') || (e.closest('[data-at]') ? 'seam' : '?'),
    inView: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, hit: !!top && (top === e || e.contains(top) || top.contains(e)) };
});
/* taps what pulses until nothing does, or the robot runs, or `stop` */
async function follow(pg, max) {
  const went = [], bad = [];
  for (let i = 0; i < (max || 14); i++) {
    const p = await next(pg);
    if (!p) break;
    went.push(p.at);
    if (p.n !== 1 || !p.inView || !p.hit) bad.push(p);
    await pg.touchscreen.tap(p.x, p.y);
    if (p.at === 'runBtn' || p.at === 'way') { await wait(500); break; }
    await wait(620);                          // the picker slides, the list scrolls to the next one
  }
  return { went, bad };
}
const strip = pg => pg.evaluate(() => { const g = $('fsGoal'); return !g || g.hidden ? '' : g.innerText.replace(/\s+/g, ' ').trim(); });
const card = pg => pg.evaluate(() => { const c = $('ccCele') || $('pwDlg'); return c ? c.innerText.replace(/\s+/g, ' ').trim() : ''; });
async function untilCard(pg, ms) { for (let t = 0; t < ms; t += 150) { const c = await card(pg); if (c) return c; await wait(150); } return ''; }
const program = pg => pg.evaluate(() => shape(R().program));

async function walk(b, lang) {
  const { pg, errs } = await boot(b, lang), L = lang + ': ', he = lang === 'he';
  const eng = s => he && /[A-Za-z]{2,}/.test((s || '').replace(/\bRobo-\d\b/g, ''));
  const out = [];
  const say = (n, ok, d) => out.push([L + n, ok, d]);

  /* ---- the first log ---- */
  await pg.tap('#codeBtn'); await wait(900);
  const s0 = await strip(pg);
  say('the editor says what to write, on a strip over the program', he ? /לך אל.*כרות/.test(s0) : /Send your robot for wood.*Walk To.*Chop/.test(s0), s0);
  const f1 = await follow(pg), p1 = await program(pg);
  say('tapping only what pulses writes Walk To 🌳, Chop — and presses ▶', p1 === 'goNear:tree chop' && f1.went[f1.went.length - 1] === 'runBtn', { f1, p1 });
  say('…every pulse on screen and under the finger', f1.bad.length === 0, f1.bad);
  await pg.evaluate(() => fast(9)); await wait(250);
  const c1 = await strip(pg), i1 = await pg.evaluate(() => ({ wood: R().inv.wood, got: totals.collected }));
  say('one Chop brings a whole log home, and the strip says so', i1.got === 1 && (he ? /בתיק/.test(c1) : /first log/.test(c1)), { c1, i1 });
  await wait(3100);

  /* ---- the first coins ---- */
  const f2 = await follow(pg), p2 = await program(pg);
  say('then Walk To 🏪 and Drop, at the end', p2 === 'goNear:tree chop goNear:market drop', { f2, p2 });
  say('…every pulse on screen and under the finger', f2.bad.length === 0, f2.bad);
  const lk0 = await pg.evaluate(() => ({ loops: unlocks.loops, logic: unlocks.logic }));
  await pg.evaluate(() => fast(25));
  const lk1 = await pg.evaluate(() => ({ loops: unlocks.loops, logic: unlocks.logic, earned: totals.earned }));
  say('the first coins bring the loops, and only the loops', !lk0.loops && !lk0.logic && lk1.earned >= 2 && lk1.loops && !lk1.logic, { lk0, lk1 });
  const cd1 = await untilCard(pg, 5000);
  say('and the first sale has its card, with the new blocks on it', he ? /המכירה הראשונה/.test(cd1) && /לתמיד/.test(cd1) : /FIRST SALE/i.test(cd1) && /Forever/.test(cd1), cd1);
  await pg.evaluate(() => document.querySelector('#ccCele button').click()); await wait(900);

  /* ---- the loop ---- */
  const room = await pg.evaluate(() => Math.round($('programWrap').getBoundingClientRect().height));
  say('the strip leaves the program its room: four blocks and more', room >= 185, room);
  const f3 = await follow(pg), p3 = await program(pg);
  say('Forever goes in and takes the four blocks above it, in one tap', p3 === 'forever{goNear:tree chop goNear:market drop}' && f3.went.indexOf('inside') > 0, { f3, p3 });
  say('…every pulse on screen and under the finger', f3.bad.length === 0, f3.bad);
  const j0 = await pg.evaluate(() => ({ laps: totals.laps | 0, step: journeyStep().id }));
  await pg.evaluate(() => fast(16)); await wait(200);
  const j1 = await pg.evaluate(() => ({ laps: totals.laps | 0, step: journeyStep().id, logic: unlocks.logic }));
  say('the step is done by the second round, not by the loop being there', j0.laps === 0 && j0.step === 'loop' && j1.laps === 1 && j1.step === 'full' && j1.logic === true, { j0, j1 });
  const cd2 = await untilCard(pg, 14000);
  say('❓ If comes with its reason, once the loop has been seen to go', he ? /התיק מלא|תיק/.test(cd2) : /is the bag full/.test(cd2), cd2);
  await pg.evaluate(() => document.querySelector('#ccCele button').click()); await wait(900);

  /* ---- a whole bag ---- */
  const f4 = await follow(pg), p4 = await program(pg);
  say('If the bag is full, with the selling inside it', p4 === 'forever{goNear:tree chop if?bagFull{goNear:market drop}}', { f4, p4 });
  say('…every pulse on screen and under the finger', f4.bad.length === 0, f4.bad);
  const run4 = await pg.evaluate(() => R().running);
  if (!run4) { const f = await follow(pg); f4.went.push(...f.went); }
  await pg.evaluate(() => { for (let i = 0; i < 12 && !totals.bags; i++) fast(10); });
  const j2 = await pg.evaluate(() => ({ bags: totals.bags | 0, step: journeyStep().id, run: R().running }));
  say('a whole bag sold is the step after it', j2.bags >= 1 && j2.step === 'robot2', { j2, f4 });

  /* ---- the second robot ---- */
  await wait(3200);
  await pg.evaluate(() => { coins = Math.max(coins, 100); updateHud(); }); await wait(300);
  const s5 = await strip(pg), n5 = await next(pg);
  say('100 🪙: the strip is the way to the shop', n5 && n5.at === 'way' && n5.inView && n5.hit && (he ? /חנות/.test(s5) : /Shop/.test(s5)), { s5, n5 });
  await follow(pg, 1); await wait(700);
  await pg.evaluate(() => document.querySelector('#shop button[data-buy]').click()); await wait(1500);
  const cd3 = await card(pg);
  say('the new robot says it has no program, and offers the first one\'s', (he ? /אין לי תוכנית/.test(cd3) : /no program yet/.test(cd3)) && /Robo-1/.test(cd3), cd3);
  await pg.tap('#pwDlg .pw-go'); await wait(700);
  const two = await pg.evaluate(() => ({ same: shape(robots[1].program) === shape(robots[0].program), run: robots.map(r => !!r.running) }));
  say('one tap, and two are at work', two.same && two.run.join() === 'true,true', two);

  /* ---- the first order, then the village ---- */
  await pg.evaluate(() => { __said.length = 0; for (let i = 0; i < 6 && !market.order; i++) fast(1); });
  const o0 = await pg.evaluate(() => ({ o: market.order && { need: market.order.need, calm: market.order.calm }, step: journeyStep() && journeyStep().id, bar: $('journey').innerText.replace(/\s+/g, ' ').trim() }));
  say('the first order asks for two bags of wood, on no clock, and the bar counts it', !!o0.o && o0.o.need.wood === 16 && !!o0.o.calm && o0.step === 'order' && /\/16/.test(o0.bar), o0);
  await pg.evaluate(() => { for (let i = 0; i < 24 && !player.orders; i++) fast(5); });
  const cd4 = await untilCard(pg, 4000);
  say('two robots on the taught program fill it, and its card comes first', he ? /ההזמנה הראשונה/.test(cd4) : /FIRST ORDER/i.test(cd4), cd4);
  await pg.evaluate(() => document.querySelector('#ccCele button').click()); await wait(1200);
  const cd5 = await untilCard(pg, 6000);
  say('then the village\'s', he ? /כפר|מטרה/.test(cd5) : /NEW GOAL/i.test(cd5) || /Village/.test(cd5), cd5);
  await pg.evaluate(() => document.querySelector('#ccCele button').click()); await wait(1300);
  const vc = await pg.evaluate(() => ({ open: !!document.querySelector('#vilCard.open'), next: Math.round((market.orderNext - now) / 1000), order: !!market.order }));
  say('whose button shows the building site, with no clock running meanwhile', vc.open && !vc.order && vc.next > 30, vc);

  /* ---- the first building ---- */
  await pg.evaluate(() => { villageCardClose(); selRobot = 0; $('codeBtn').click(); }); await wait(1100);
  const s6 = await strip(pg);
  const f6 = await follow(pg), p6 = await program(pg);
  say('the 🏪 of one Walk To becomes the site, by tapping what pulses', p6 === 'forever{goNear:tree chop if?bagFull{goNear:site drop}}', { s6, f6, p6 });
  say('…every pulse on screen and under the finger', f6.bad.length === 0, f6.bad);
  await pg.evaluate(() => { if (!R().running) startRobot(R()); for (let i = 0; i < 12 && !(villageState().got.wood > 0); i++) fast(5); }); await wait(200);
  const s7 = await strip(pg), g7 = await pg.evaluate(() => villageState().got);
  say('and the strip counts what was brought', g7.wood > 0 && /\/30/.test(s7), { s7, g7 });
  await pg.evaluate(() => { for (let i = 0; i < 40 && !villageState().ready; i++) fast(5); });
  const cd6 = await untilCard(pg, 5000);
  say('until everything is there, and that is said where the player is looking', he ? /הכול כאן/.test(cd6) : /EVERYTHING IS HERE/i.test(cd6), cd6);

  const said = await pg.evaluate(() => __said.filter(s => /📣|💎|📈|🌙|📻/.test(s)));

  /* ---- they put it off: the strip is the way to making it ---- */
  await pg.evaluate(() => document.querySelector('#ccCele button').click()); await wait(700);
  await pg.tap('#works .iconbtn.x'); await wait(700);
  await pg.evaluate(() => $('codeBtn').click()); await wait(1100);
  const s8 = await strip(pg), n8 = await next(pg);
  say('put off, the strip is the way to it', n8 && n8.at === 'way' && n8.inView && n8.hit && (he ? /להכין/.test(s8) : /Make/.test(s8)), { s8, n8 });
  await pg.touchscreen.tap(n8.x, n8.y); await wait(800);
  /* a child who tries the answers from the left until one is right */
  let made = '', tries = 0;
  for (; tries < 60 && !(await pg.evaluate(() => townPlacing())); tries++) {
    made += ' ' + await pg.evaluate(() => $('works').innerText.replace(/[\s]+/g, ' '));
    if (await pg.locator('#wkGo').isVisible()) { await pg.tap('#wkGo'); await wait(450); continue; }
    const left = await pg.evaluate(() => { const b = [...document.querySelectorAll('#wkAns button')], i = b.findIndex(x => x.getAttribute('aria-pressed') === 'true'); return (i + 1) % b.length; });
    await pg.locator('#wkAns button').nth(left).tap(); await wait(450);
  }
  say('the building is made by trying: a wrong answer costs nothing', tries < 40 && await pg.evaluate(() => townPlacing()), tries);
  const pl = await pg.evaluate(() => $('townCard').innerText.replace(/\s+/g, ' '));
  await pg.tap('#tcGo');
  const cd7 = await untilCard(pg, 6000);
  say('one tap puts it down, it goes up, and that has a card', (he ? /נבנה/ : /BUILT/i).test(cd7) && await pg.evaluate(() => villageState().n === 1 && !!townFind('camp')), cd7);
  await wait(700); await pg.tap('#ccCele button'); await wait(900);
  const rm = await pg.evaluate(() => ({ id: roomIs(), txt: document.querySelector('#room') ? $('room').innerText.replace(/\s+/g, ' ') : '' }));
  say('and its button goes inside', rm.id === 'camp', rm);
  await pg.evaluate(() => roomClose()); await wait(600);

  const all = [s0, c1, cd1, cd2, s5, cd3, o0.bar, cd4, cd5, s6, s7, cd6, s8, pl, cd7, rm.txt];
  if (he) say('not one English word on a strip or a card on the way', !all.some(eng), all.filter(eng));
  say('and the market said nothing over any of it: no rush, no seam, no prices', said.length === 0, said);
  say('no page errors', errs.length === 0, errs.slice(0, 3));
  await pg.close();
  return out;
}

(async () => {
  const b = await chromium.launch(LAUNCH);

  console.log('▶ a player who only ever taps what pulses');
  const both = await Promise.all([walk(b, 'en'), walk(b, 'he')]);
  for (const o of both) for (const [n, ok, d] of o) ck(n, ok, d);

  const { pg, errs } = await boot(b, 'en');

  console.log('▶ one block brings the whole tree down');
  const C = await pg.evaluate(() => {
    const out = {};
    robots.forEach(r => stopRobot(r)); robots.length = 1;
    const r = R();
    /* the robot beside one tree, on open grass: ticks until the program ends */
    const run = (prog, type, inv) => {
      objects.clear(); r.x = r.rx = homePos.x; r.y = r.ry = homePos.y + 1; r.dir = 1; r.energy = 100; r.cap = 8;
      for (const k in r.inv) r.inv[k] = 0; Object.assign(r.inv, inv || {});
      const at = key(r.x + 1, r.y); objects.set(at, { type: type || 'tree', stage: 2 });
      r.program = prog; reUid(r.program); startRobot(r);
      const ns = skills.wood.lvl; skills.wood.lvl = 0; skills.mine.lvl = 0;      // no lucky second log
      let t = 0; while (r.running && t < 60) { tickRobot(r); t++; }
      skills.wood.lvl = ns;
      return { t, wood: r.inv.wood, stone: r.inv.stone, gone: !objects.has(at) };
    };
    out.one = run([{ t: 'chop' }]);
    out.three = run([{ t: 'chop' }, { t: 'chop' }, { t: 'chop' }]);
    out.rep = run([{ t: 'repeat', n: 3, body: [{ t: 'chop' }] }]);
    out.repMove = run([{ t: 'repeat', n: 3, body: [{ t: 'chop' }] }, { t: 'move' }]);
    out.oneMove = run([{ t: 'chop' }, { t: 'move' }]);
    out.mine = run([{ t: 'mine' }], 'rock');
    out.collect = run([{ t: 'collect' }]);
    out.full = run([{ t: 'chop' }], 'tree', { stone: 8 });
    return out;
  });
  ck('one Chop, one tree, one log', C.one.wood === 1 && C.one.gone, C.one);
  ck('Mine and Collect do the same', C.mine.stone === 1 && C.mine.gone && C.collect.wood === 1 && C.collect.gone, C);
  ck('a program that asked for the three swings one by one still works, and is not a tick slower',
    C.three.wood === 1 && C.rep.wood === 1 && C.three.t === C.one.t && C.repMove.t <= C.oneMove.t, C);
  ck('a full bag is not a swing for ever', C.full.wood === 0 && C.full.t < 10, C.full);

  console.log('▶ a step is done by what happens, and unlocks come in the order they are used');
  const S = await pg.evaluate(() => {
    const out = {}; const r = R();
    stopRobot(r); worldTidy && worldTidy();
    totals = { collected: 3, earned: 0, laps: 0, bags: 0 }; Object.assign(unlocks, { loops: false, logic: false });
    player.journey = { claimed: { academy: 1, chop: 1 } }; player.orders = 0; player.level = 1;
    checkUnlocks(); out.three = [unlocks.loops, unlocks.logic];
    totals.earned = 2; checkUnlocks(); out.sold = [unlocks.loops, unlocks.logic];
    /* an empty loop, and one that stands on the spot, are not a robot at work */
    const loop = body => { r.program = [{ t: 'forever', body }]; reUid(r.program); startRobot(r); for (let i = 0; i < 40; i++) tickRobot(r); stopRobot(r); return totals.laps | 0; };
    out.empty = loop([]); out.still = loop([{ t: 'turnL' }]); out.goes = loop([{ t: 'goHome' }]);
    return out;
  });
  ck('no loops before a sale, no If with them', S.three.join() === 'false,false' && S.sold.join() === 'true,false', S);
  ck('an empty Forever is not a loop that ran; one that goes somewhere is', S.empty === 0 && S.still === 0 && S.goes === 1, S);

  console.log('▶ a program that cannot work says why, on the block');
  const W = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {}; const r = R();
    totals = { collected: 0, earned: 0, laps: 0, bags: 0 }; player.journey = { claimed: { academy: 1 } };
    $('editor').classList.add('open'); setTab('blocks');
    const at = async p => { r.program = p; reUid(p); renderProgram(); fsSync(); await w(60);
      const e = document.querySelector('.fs-next'); return $('fsGoal').innerText.replace(/\s+/g, ' ').trim() + ' > ' + (e ? e.dataset.p ? 'chip' : (e.closest('.blk') || {}).className ? 'block' : e.id || 'seam' : 'none'); };
    out.first = await at([{ t: 'chop' }, { t: 'goNear', opt: 'tree' }]);
    out.mine = await at([{ t: 'goNear', opt: 'tree' }, { t: 'mine' }]);
    out.rock = await at([{ t: 'goNear', opt: 'rock' }, { t: 'chop' }]);
    out.ok = await at([{ t: 'goNear', opt: 'rock' }, { t: 'mine' }]);
    /* on 📜 Rules the way in is the strip's own block */
    r.program = [{ t: 'goNear', opt: 'tree' }]; reUid(r.program); renderProgram(); setTab('rules'); fsSync(); await w(60);
    const e = document.querySelector('.fs-next'); out.rules = !!e && !!e.closest('#fsGoal'); setTab('blocks');
    return out;
  });
  ck('Chop before the walk: "Walk first", and the pulse is on the block', /Walk first/.test(W.first) && /block$/.test(W.first), W);
  ck('⛏️ at a tree and 🪓 at a rock each say which tool is for what', /Mine is for rocks/.test(W.mine) && /Chop is for trees/.test(W.rock), W);
  ck('any way that works is right: a rock with ⛏️ Mine goes on to ▶', /Run/.test(W.ok) && /runBtn$/.test(W.ok), W);
  ck('on 📜 Rules the pulse is on the strip\'s own block', W.rules, W);

  console.log('▶ blocks beside an empty loop go into it, and one undo takes them out');
  const G = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {}; const r = R(); unlocks.loops = unlocks.logic = true;
    r.program = [{ t: 'goNear', opt: 'tree' }, { t: 'chop' }, { t: 'forever', body: [] }, { t: 'drop' }]; reUid(r.program);
    setTab('blocks'); renderProgram(); await w(60);
    const btn = () => [...document.querySelectorAll('#programEl .wscoop')];
    out.offers = btn().map(b => b.innerText.replace(/\s+/g, ' ').trim());
    btn()[0].click(); await w(80); out.after = shape(r.program);
    $('undoBtn') ? $('undoBtn').click() : undo(); await w(80); out.undone = shape(r.program);
    /* a loop that has its blocks is left alone */
    r.program = [{ t: 'chop' }, { t: 'forever', body: [{ t: 'chop' }] }]; reUid(r.program); renderProgram(); out.none = btn().length;
    navHome(); return out;
  });
  ck('both sides are offered, by how many there are', G.offers.length === 2 && /2 blocks above/.test(G.offers[0]) && /below/.test(G.offers[1]), G);
  ck('one tap puts them inside, in order; one undo puts them back',
    G.after === 'forever{goNear:tree chop} drop' && G.undone === 'goNear:tree chop forever drop' && G.none === 0, G);

  console.log('▶ orders that grow with the player, and news only about what they know');
  const O = await pg.evaluate(() => {
    const out = {}; robots.forEach(r => stopRobot(r));
    market = freshMarket(); player.fresh = false; player.sold = { wood: 20 }; player.orders = 1; player.ordSize = 0; HELD.length = 0;
    const units = () => { market.order = null; newOrder(); const o = market.order; return [Object.keys(o.need), Object.values(o.need).reduce((a, x) => a + x, 0)]; };
    const many = n => { const k = {}; let s = 0; for (let i = 0; i < n; i++) { const [ks, u] = units(); ks.forEach(x => k[x] = 1); s += u; } return [Object.keys(k).sort().join(), Math.round(s / n)]; };
    out.second = many(80);
    player.orders = 12; player.ordSize = 0; player.sold = { wood: 9, stone: 9, iron: 9, crystal: 9 }; out.later = many(120);
    /* filled: a little more next time. Ran out: a little less */
    player.ordSize = .5; market.order = { need: { wood: 1 }, got: {}, until: now + 9e4, reward: 5, shape: 'bulk', at: now }; orderCredit('wood', 1); out.up = player.ordSize;
    market.order = { need: { wood: 9 }, got: {}, until: now - 1, reward: 5, shape: 'bulk', at: now }; orderTick(); out.down = player.ordSize;
    /* a seam and a rush are about something that can be gathered */
    player.sold = { wood: 9 }; const res = {}; for (let i = 0; i < 40; i++) { market.event = null; startRush(); res[market.event.res] = 1; } market.event = null;
    out.rush = Object.keys(res).sort().join();
    document.querySelectorAll('#ccCele').forEach(e => e.remove()); HELD.length = 0;
    /* the first order, saved and loaded, is still the first order: no clock */
    player.orders = 0; player.sold = { wood: 5 }; market.order = null; newOrder(); market.order.got = { wood: 7 };
    const s = JSON.parse(JSON.stringify(buildSave())); market.order = null; applySave(s);
    out.saved = market.order && { calm: !!market.order.calm, got: market.order.got.wood, need: market.order.need.wood };
    renderOrders(); out.page = $('ordBody').innerText.replace(/\s+/g, ' ');
    return out;
  });
  ck('the second order is small, of what this player sells or the next thing in line', O.second[0] === 'stone,wood' && O.second[1] < 24, O);
  ck('a player who fills them gets bigger ones, of everything', O.later[0] === 'crystal,iron,stone,wood' && O.later[1] > O.second[1], O);
  ck('one filled asks for more next time, one that ran out for less', O.up > .5 && O.down < O.up, O);
  ck('a rush is only ever on something that can be brought', O.rush === 'stone,wood', O);
  ck('the first order keeps its place in a save, still with no clock', O.saved && O.saved.calm && O.saved.got === 7 && O.saved.need === 16 && /No clock/.test(O.page), O);

  console.log('▶ a level opens on its own ▶, whatever the world is doing');
  const V = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    navHome(); const r = R(); r.program = [{ t: 'forever', body: [{ t: 'goNear', opt: 'tree' }, { t: 'chop' }] }]; reUid(r.program); startRobot(r); updateFab();
    const out = { world: r.running };
    packEnter ? packEnter(PUZZLE_PACKS[0], 0) : 0; await w(500);
    out.level = !!mgState; out.stop = $('runBtn').classList.contains('stop') || /■|Stop/.test($('runBtn').innerText);
    mgExit(false); navHome(); return out;
  });
  ck('the world\'s robot at work does not show ■ Stop in a level', V.world && V.level && !V.stop, V);

  ck('no page errors', errs.length === 0, errs.slice(0, 3));
  await b.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
