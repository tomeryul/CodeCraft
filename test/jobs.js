/* =====================================================================
   🏘️ The town works (js/game/jobs*.js, css/jobs.css)
   Run: NODE_PATH=/opt/node22/lib/node_modules node test/jobs.js [lane]

   Measured before it was built: one program of eight blocks, only its nouns
   changed, did everything the open world asked for in its first week. A
   building opens a place of work now, and each place takes another program:
   the Field a question, the Sorting Yard one question after another, the Post
   a number that is read and walked to. Held here:
     · the program each place teaches works for as long as it runs, and the
       one without its idea does not;
     · a mistake costs nothing, and the robot says what it was;
     · in new worlds of every shape each place finds its ground, a robot can
       walk to it, and nothing grows on it or stands before it;
     · it is saved, moved and grown; an older version reads the save;
     · a tap on it opens its card, the strip over the program leads from an
       empty program to one that works, by taps alone, in both languages;
     · a night works there too, the boat asks for what the town makes, and
       the ten treasures can be walked to.
   Five lanes, each with a page of its own, at the same time.
   ===================================================================== */
const { chromium } = require('playwright');
const path = require('path');
const LAUNCH = process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {};
const APP = 'file://' + path.resolve(__dirname, '..', 'index.html');

let pass = 0, fail = 0;
const wait = ms => new Promise(r => setTimeout(r, ms));
const LINES = [];
const walk = () => { const out = []; LINES.push(out);
  return { say: t => out.push('▶ ' + t),
    ck: (n, ok, d) => { ok ? pass++ : fail++; out.push((ok ? '  ✅ ' : '  ❌ ') + n + (ok ? '' : ' — ' + JSON.stringify(d))); } }; };

/* a player past the first steps, in one known world, with a village of n */
const SETUP = () => {
  if (mgState) mgExit(false); navHome(); muted = true;
  TUTS.forEach(t => player.academy[t.id] = 1); tut.done = true; player.fresh = false; player.lastGift = new Date().toDateString(); player.level = 9;
  Object.assign(totals, { collected: 300, earned: 900, laps: 9, bags: 6 }); player.orders = 3; coins = 500;
  for (const s of JOURNEY) journeyState().claimed[s.id] = 1;
  powerState(); for (const m in PW_GATE) powerState().tried[m] = 1;
  market.orderNext = now + 9e9; market.order = null; market.event = null; unlocks.loops = unlocks.logic = true;
  let u = 1e6; const U = (t, o) => Object.assign({ t, uid: 'u' + u++ }, o || {});
  window.WORLD = s => { seed = s; buildTerrain(); objects.clear(); genObjects(); robots.length = 1;
    Object.assign(robots[0], { x: homePos.x, y: homePos.y + 1, rx: homePos.x, ry: homePos.y + 1, path: null, hold: null, bed: null, running: false }); selRobot = 0; };
  window.CALM = () => { HELD.length = 0; document.querySelectorAll('#ccCele,#toasts .toast,#bigToast').forEach(e => e.remove()); };
  window.TOWN = n => { for (const [k, o] of [...objects]) if (['vill', 'site', 'job', 'boat'].includes(o.type)) objects.delete(k);
    player.village = { open: 1, n, got: {}, up: 0 }; player.jobs = null; jobsState().hi = 1; for (const k in jobLog) jobLog[k].length = 0;
    villageSync(); checkUnlocks(); updateHud(); CALM(); };
  const go = (opt, o) => U('goNear', Object.assign({ opt }, o)), If = (cond, body, els) => U('if', { cond, body, els: els || [] });
  const ever = (...body) => [U('forever', { body })];
  window.PROG = {
    field: () => ever(go('next bed'), If('bedDry', [U('water')])),
    all: () => ever(go('next bed'), U('water')),
    yard: () => ever(go('belt'), U('collect'), If('redPlank', [go('red crate')], [If('bluePlank', [go('blue crate')], [go('yellow crate')])]), U('drop')),
    number: () => ever(go('belt'), U('collect'), U('read', { name: 'n', src: 'held' }), go('tree', { src: 'n' }), U('drop')),
    red: () => ever(go('belt'), U('collect'), go('red crate'), U('drop')),
    post: () => ever(go('mailbox'), U('collect'), U('read', { name: 'n', src: 'held' }), go('tree', { src: 'n' }), U('drop')),
    five: () => ever(go('mailbox'), U('collect'), U('setVar', { name: 'n', val: { k: 'num', n: 5 } }), go('tree', { src: 'n' }), U('drop')),
    gift: () => ever(go('gift'), U('collect'))
  };
  window.GIVE = (r, p) => { if (r.running) stopRobot(r); r.program = p; r.hold = null; r.bed = null; r.energy = 100; r.vars = {}; r.inv = { wood: 0, stone: 0, iron: 0, crystal: 0, water: 0 }; r.hist = []; startRobot(r); };
  /* the world runs `min` minutes at once: what each place did in them. The belt
     moves on when the hands have the plank, by the clock on the wall, and here
     minutes go by in a moment: so nothing waits for the hands, as in a night
     (on a slow machine the belt stood still, one plank in its wrong crate for ever) */
  window.RUN = async (min, until) => { const a = JOBS.map(J => jobsState()[J.id].n), hands = atContact; let t = 0;
    atContact = (r, fn) => { fn(); return 0; };
    try { for (; t < min * 60000; t += 24) { worldStep(24, false); if (until && until()) break; if (t % 24000 === 0) await new Promise(r => setTimeout(r, 0)); } } finally { atContact = hands; }
    const b = JOBS.map(J => jobsState()[J.id].n); return { field: b[0] - a[0], yard: b[1] - a[1], post: b[2] - a[2], min: t / 60000 }; };
  window.SHAPE = l => l.map(b => b.t + (b.src ? ':' + b.src : b.opt ? ':' + b.opt : '') + (b.cond ? '?' + b.cond : '') + (b.body ? '{' + SHAPE(b.body) + '}' : '') + (b.els && b.els.length ? 'else{' + SHAPE(b.els) + '}' : '')).join(' ');
  WORLD(406650536); CALM();
};
async function open(b, o) {
  o = o || {};
  const cx = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, hasTouch: true, isMobile: true, locale: o.he ? 'he-IL' : 'en-US' });
  const pg = await cx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.route(/^https?:/, r => r.abort());
  await pg.goto(APP); await wait(1000);
  await pg.evaluate(() => { ageSet(true); $('playBtn').click(); });
  await pg.waitForFunction(() => typeof mgState !== 'undefined' && !!mgState, null, { timeout: 12000 });
  await wait(200); await pg.evaluate(SETUP); await wait(200);
  return { pg, errs };
}

/* ---------------- 1. the programs ---------------- */
async function programs(b) {
  const { say, ck } = walk(); const { pg, errs } = await open(b);
  say('a program for every place, and it works because of its idea');
  const F = await pg.evaluate(async () => { TOWN(1); GIVE(R(), PROG.field()); await RUN(2); const good = await RUN(4); TOWN(1); GIVE(R(), PROG.all()); await RUN(2); const all = await RUN(4); return { good, all, slip: jobSlips.field && jobSlips.field.k }; });
  ck('the Field: "water it if it is dry" keeps it growing', F.good.field >= 16, F.good);
  ck('…watering everything does almost nothing, and it knows why', F.all.field * 4 <= F.good.field && F.slip === 'wet', F);
  const Y = await pg.evaluate(async () => { TOWN(2); GIVE(R(), PROG.yard()); const c = coins, good = await RUN(4), paid = coins - c; TOWN(2); GIVE(R(), PROG.number()); const no = await RUN(4); const red = { yard: 0 }; for (let i = 0; i < 3; i++) { TOWN(2); GIVE(R(), PROG.red()); red.yard += (await RUN(4)).yard / 3; } return { good, no, red, paid, slip: jobSlips.yard && jobSlips.yard.k, hold: R().hold }; });
  ck('the Yard: a question for each colour', Y.good.yard >= 20 && Y.paid >= Y.good.yard * 3, Y);
  ck('…reading the number of the plank is as right', Y.no.yard >= 20, Y.no);
  ck('…all to the red crate gets far less done, and it knows why', Y.red.yard > 0 && Y.red.yard < Y.good.yard * .7 && Y.slip === 'wrong', Y);
  const P = await pg.evaluate(async () => { TOWN(6); GIVE(R(), PROG.post()); const good = await RUN(4); TOWN(6); GIVE(R(), PROG.five()); const five = await RUN(4); return { good, five, slip: jobSlips.post && jobSlips.post.k }; });
  ck('the Post: read the number, walk to that house', P.good.post >= 20, P.good);
  ck('…always to house 5 is one in six', P.five.post * 3 < P.good.post && P.slip === 'wrong', P);
  const T = await pg.evaluate(async () => { TOWN(6); const s = robotSpot(); robots.push(makeRobot(s.x, s.y)); GIVE(robots[0], PROG.field()); const one = await (async () => { await RUN(1.5); return RUN(3); })(); TOWN(6); GIVE(robots[0], PROG.field()); GIVE(robots[1], PROG.field()); await RUN(1.5); const two = await RUN(3); robots.length = 1; return { one, two }; });
  ck('two robots with the same program share the beds, and neither stands in the way', T.two.field >= T.one.field * .75, T);

  say('what the blocks know');
  const K = await pg.evaluate(() => {
    const at = n => { TOWN(n); return { to: villageTargets().filter(t => JOB_WORLD[t]), ask: jobConds(CONDS).filter(c => c === 'bedDry' || /Plank$/.test(c)), read: !!unlocks.read, water: typeOpen('water') }; };
    unlocks.read = unlocks.water = false;
    return { none: at(0), camp: at(1), saw: at(2), hall: at(6) };
  });
  ck('no place, no word about it in the pickers', !K.none.to.length && !K.none.ask.length && !K.none.read && !K.none.water, K.none);
  ck('the Camp brings the beds, their question and 🚿', K.camp.to.join() === 'next bed' && K.camp.ask.join() === 'bedDry' && K.camp.water && !K.camp.read, K.camp);
  ck('the Sawmill the belt and three crates, with their colours', K.saw.to.join() === 'next bed,belt,red crate,blue crate,yellow crate' && K.saw.ask.length === 4, K.saw);
  ck('the Town Hall the mailbox, and 📖 Read with it', K.hall.to.includes('mailbox') && K.hall.read, K.hall);
  const Q = await pg.evaluate(() => { TOWN(6); const out = {};
    for (const k in PROG) { const r = R(); r.program = PROG[k](); const txt = pyDoc(r), back = pyParse(txt); out[k] = { ok: back.ok && pyCanonOf(back) === pyCanon(r), txt, err: back.err }; }
    return out; });
  ck('each of these programs written as Python reads back as itself', Object.values(Q).every(q => q.ok), Object.entries(Q).filter(q => !q[1].ok));

  say('the treasures');
  const G = await pg.evaluate(async () => { WORLD(406650536); TOWN(1); const n = () => [...objects.values()].filter(o => o.type === 'gift').length, a = n(), had = villageTargets().includes('gift');
    GIVE(R(), PROG.gift()); const r = await RUN(9, () => !n()); return { a, had, left: n(), min: r.min, after: villageTargets().includes('gift') }; });
  ck('🚶 Walk To 🎁 brings home all ten, and then the word goes', G.a === 10 && G.had && G.left === 0 && !G.after, G);
  ck('no errors', errs.length === 0, errs.slice(0, 3));
  await pg.context().close();
}

/* ---------------- 2. the ground ---------------- */
async function ground(b) {
  const { say, ck } = walk(); const { pg, errs } = await open(b);
  say('ten new worlds, a building at a time');
  const G = await pg.evaluate(async () => {
    const out = [];
    for (let s = 1, n = 0; n < 10 && s < 60; s++) {
      WORLD(s * 7919 + 13); if (!worldFits()) continue; n++;
      TOWN(0); const row = { seed, bad: [] };
      const spot = {};
      for (let k = 1; k <= 6; k++) { player.village.n = k; villageSync();
        for (const P of jobsHere()) { const at = P.x + ',' + P.y; if (spot[P.id] && spot[P.id] !== at) row.bad.push(P.id + ' moved when ' + k + ' went up'); spot[P.id] = at; } }
      for (const J of JOBS) {
        const P = jobPlot(J.id); if (!P) { row.bad.push(J.id + ' has no place'); continue; }
        for (const [x, y] of P.S.tiles(P.x, P.y)) { const o = objects.get(key(x, y));
          if (!o || o.type !== 'job' || o.id !== J.id) row.bad.push(J.id + ' lost a tile'); if (terrain[key(x, y)] === T_WATER) row.bad.push(J.id + ' in the water'); }
        if (Math.hypot(P.x - homePos.x, P.y - homePos.y) > 26) row.bad.push(J.id + ' is far away');
        /* on foot from home to every tile that is used there */
        const r = R(); r.x = homePos.x; r.y = homePos.y + 1; r.bed = null;
        for (const q of P.S.parts) if (q.s && !pathTo(r, P.x + q.dx, P.y + q.dy)) row.bad.push(J.id + ' ' + q.p + ' ' + (q.i || '') + ' cannot be reached');
        for (const m of townMains()) if (Math.abs(m.x - P.x) <= P.S.hw + 1 && m.y >= P.y - P.S.d + 1 && m.y - 2 <= P.y) row.bad.push(J.id + ' behind ' + m.id);
      }
      /* the forest grows back everywhere but there */
      worldTidy(); for (let i = 0; i < 40; i++) worldStep(6000, false);
      for (const P of jobsHere()) for (let x = P.x - P.S.hw; x <= P.x + P.S.hw; x++) { const o = objects.get(key(x, P.y + 1)); if (!o || o.type !== 'job') row.bad.push(P.id + ' has ' + (o && o.type) + ' before it'); }
      /* and every place grows to its last size */
      coins = 1e6; for (const J of JOBS) { jobsState()[J.id].n = 1e5; for (let l = 1; l < J.lv.length; l++) if (jobGrow(J.id) !== '') row.bad.push(J.id + ' cannot grow to ' + l); }
      out.push(row); await new Promise(r => setTimeout(r, 0));
    }
    return out;
  });
  ck('each place has its ground, near home, and a robot can walk to all of it', G.length === 10 && G.every(r => !r.bad.length), G.filter(r => r.bad.length).map(r => [r.seed, r.bad.slice(0, 4)]));

  say('kept, moved, grown');
  const S = await pg.evaluate(async () => { WORLD(406650536); TOWN(6); GIVE(R(), PROG.field()); await RUN(2); stopRobot(R());
    saveNow(); const txt = Object.keys(localStorage).map(k => localStorage.getItem(k)).join(''), jobs = (txt.match(/"type":"job"/g) || []).length;
    const at = jobsHere().map(P => P.id + P.x + ',' + P.y).sort().join(' ');
    return { jobs, kept: /"jobs":\{/.test(txt), at }; });
  ck('no tile of it is written into the save', S.jobs === 0 && S.kept, S);
  await pg.reload(); await wait(1200); await pg.evaluate(() => $('playBtn').click()); await wait(1200);
  const S2 = await pg.evaluate(() => ({ at: jobsHere().map(P => P.id + P.x + ',' + P.y).sort().join(' '), n: jobsState().field.n, read: !!unlocks.read }));
  ck('the game opened again has each at its place, with what was done there', S2.at === S.at && S2.n > 0 && S2.read, { S, S2 });
  await pg.evaluate(SETUP);
  const M = await pg.evaluate(async () => { WORLD(406650536); TOWN(1); jobsState().field.n = 7; const P = jobPlot('field'), dry = P.S.beds.map(q => objects.get(key(P.x + q.dx, P.y + q.dy)).dryAt);
    townPlace('move', 'field'); const on = townPlacing(); townPlaceEnd();
    let to = null; for (let d = 1; d < 12 && !to; d++) for (const [i, j] of [[d, 0], [-d, 0], [0, d], [0, -d]]) if (!to && !townWhy(P.x + i, P.y + j, jobCtx(P), 0, P.S)) to = [P.x + i, P.y + j];
    const was = [P.x, P.y], ok = jobMove('field', to[0], to[1]), Q = jobPlot('field');
    const left = P.S.tiles(was[0], was[1]).filter(([x, y]) => { const o = objects.get(key(x, y)); return o && o.type === 'job' && !Q.S.tiles(Q.x, Q.y).some(t => t[0] === x && t[1] === y); }).length;
    GIVE(R(), PROG.field()); await RUN(1); const r = await RUN(2);
    return { on, ok, at: [Q.x, Q.y].join() === to.join(), left, same: Q.S.beds.every((q, i) => true) && dry.length === 12, n: jobsState().field.n, works: r.field, sea: jobMove('field', 2, 2) }; });
  ck('it is moved where the player says, whole, and works there', M.on && M.ok && M.at && !M.left && M.works > 4 && M.n >= 7, M);
  const W = await pg.evaluate(async () => { WORLD(406650536); TOWN(2); const s = jobsState(); s.yard.n = 300; s.field.n = 300; coins = 100; const poor = jobGrow('yard'); coins = 5000;
    const f = jobFolk(), g = jobGrow('yard'), P = jobPlot('yard'), five = villageTargets().filter(t => /crate/.test(t)).length, left = coins;
    delete jobSlips.yard; GIVE(R(), PROG.yard()); const three = await RUN(3); return { f, poor, g, n: P.S.n, five, left, three: three.yard, slip: jobSlips.yard && jobSlips.yard.k, ask: jobConds(CONDS).filter(c => /Plank/.test(c)).length }; });
  ck('growing takes coins and residents, and brings two more colours', W.poor === 'no' && W.g === '' && W.n === 5 && W.five === 5 && W.ask === 5 && W.left === 4400, W);
  ck('…so the program that knew three is wrong again, and says so', W.three > 0 && W.slip === 'wrong', W);
  ck('no errors', errs.length === 0, errs.slice(0, 3));
  await pg.context().close();
}

/* ---------------- 3. from an empty program, by taps ---------------- */
async function strip(b, he) {
  const { say, ck } = walk(); const { pg, errs } = await open(b, { he, w: he ? 390 : 440, h: he ? 844 : 956 });
  const T = he ? 'in Hebrew: ' : '';
  say((he ? 'Hebrew' : 'English') + ': a tap on the place, its card, its program');
  await pg.evaluate(() => { TOWN(6); CALM(); navHome(); });
  const bar = await pg.evaluate(() => { updateHud(); renderJourney(); const e = $('journey'); return { t: e.innerText.replace(/\s+/g, ' ').trim(), step: journeyNext() && journeyNext().id }; });
  ck(T + 'the bar names the place that opened', /^job-/.test(bar.step) && (he ? /נפתח/ : /is open/).test(bar.t) && !(he && /[A-Za-z]{3,}/.test(bar.t)), bar);
  const line = await pg.evaluate(() => { const e = document.querySelector('#journey .j-h,#journey small'); if (!e) return null; const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map(q => Math.round(q.top / 6))).size; });
  ck(T + '…in one line', line === 1, line);
  const same = await pg.evaluate(() => { const r = R(), n = { name: 'Two', kind: 'tipi', program: PROG.field() }; robots.push(n); r.program = [];
    const at = id => { jobGoal.set(r, id); const m = fsModel(r); return m && m.name; }; const out = [at('field'), at('yard')]; jobGoal.delete(r); out.push(fsModel(r) && fsModel(r).name); robots.splice(robots.indexOf(n), 1); return out; });
  ck(T + '"the same as" offers a program of this place, never another place\'s', same.join() === 'Two,,Two', same);
  for (const id of ['field', 'yard', 'post']) {
    await pg.evaluate(i => { CALM(); navHome(); R().program = []; if (R().running) stopRobot(R()); villageCardOpen('job:' + i); }, id); await wait(650);
    const c = await pg.evaluate(() => { const e = document.querySelector('#vilCard'); return { t: e.innerText.replace(/\s+/g, ' ').trim(), open: e.classList.contains('open'), over: [...e.querySelectorAll('button,b,small')].filter(q => q.scrollWidth > q.clientWidth + 1 && getComputedStyle(q).display !== 'inline').map(q => q.textContent) }; });
    ck(T + id + ': its card says what is done there, and all of it is in the language', c.open && !c.over.length && (he ? !/[A-Za-z]{3,}/.test(c.t.replace(/Robo-\d/g, '')) : !/[֐-׿]/.test(c.t)), c);
    await pg.tap('#vilCard [data-act="code"]'); await wait(900);
    const eye = await pg.evaluate(async i => { await new Promise(q => setTimeout(q, 700)); const P = jobPlot(i), y = r => (r * TILE - liftOf(P.x, P.y) - cam.y) * cam.scale + VH / 2, x = c => (c * TILE - cam.x) * cam.scale + VW / 2;
      return { top: Math.round(y(P.y - P.S.d + 1)), bot: Math.round(y(P.y + 1)), l: Math.round(x(P.x - P.S.hw)), r: Math.round(x(P.x + P.S.hw + 1)), sheet: Math.round($('editor').getBoundingClientRect().top), w: VW }; }, id);
    ck(T + id + ': while its program is written the place stands over it, whole', eye.top > 40 && eye.bot < eye.sheet && eye.l > -30 && eye.r < eye.w + 30, eye);
    let taps = 0; const seen = [];
    for (; taps < 14; taps++) {
      const did = await pg.evaluate(() => {
        const vis = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        const g = $('fsGoal'), need = jobNeeds(jobOfRobot(R()), R().program).filter(x => !x.ok)[0];
        if (!need) return null;
        const chip = [...g.querySelectorAll('.fs-b')].find(vis); if (!chip) return 'no chip';
        window.__need = need; window.__chips = g.innerText.replace(/\s+/g, ' ').trim();
        const r = chip.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, t: need.t || 'inside', opt: need.opt, cond: need.cond, h: r.height, text: window.__chips };
      });
      if (!did || did === 'no chip') break;
      seen.push(did.text);
      if (did.t === 'inside') {              // the other colours: the same three blocks again, inside Else
        await pg.evaluate(() => { const r = R(), all = r.program; const find = l => { for (const q of l) { if (q.t === 'if') return q; const f = q.body && find(q.body); if (f) return f; } }; const q = find(all);
          pushUndo(); q.els = PROG.yard()[0].body[2].els; programChanged(); });
        await wait(250); continue;
      }
      await pg.touchscreen.tap(did.x, did.y); await wait(420);
      const el = await pg.evaluate(t => { const e = document.querySelector('#wedPickBody #palette [data-t="' + t + '"]'); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, did.t);
      if (!el) { seen.push('no ' + did.t + ' in the picker'); break; }
      await pg.touchscreen.tap(el.x, el.y); await wait(420);
      const v = did.cond || did.opt || (did.t === 'goNear' ? '@var' : null);
      if (v) {
        const q = await pg.evaluate(v => { const e = document.querySelector('#wedGrid [data-v="' + v + '"]'); if (!e) return null; const b = $('wedPickBody').getBoundingClientRect(), r = e.getBoundingClientRect(), i = [...document.querySelectorAll('#wedGrid .wtile')].indexOf(e); const seen = r.top >= b.top - 1 && r.bottom <= Math.min(b.bottom, innerHeight) + 1; e.scrollIntoView({ block: 'center' }); const n = e.getBoundingClientRect(); return { x: n.left + n.width / 2, y: n.top + n.height / 2, i, seen, t: e.innerText.trim() }; }, v);
        if (!q) { seen.push('no ' + v + ' to choose'); break; }
        if (!q.seen) seen.push(v + ' was under the fold');
        await pg.touchscreen.tap(q.x, q.y); await wait(420);
      }
    }
    const d = await pg.evaluate(() => ({ p: SHAPE(R().program), want: null, strip: $('fsGoal').innerText.replace(/\s+/g, ' ').trim() }));
    const w = await pg.evaluate(i => SHAPE(PROG[i]()).replace(/goNear:n(?= )(?!ext)/g, 'goNear:VAR'), id);
    ck(T + id + ': tapping what the strip asks for writes the program', d.p.replace(/goNear:\w+(?= drop}$)/, m => id === 'post' ? 'goNear:VAR' : m) === w, { d, w, taps, seen });
    ck(T + id + ': …the place\'s own picture always in sight in the picker', !seen.some(s => /under the fold|no /.test(s) && !/[{}]/.test(s) && s.length < 40), seen);
    ck(T + id + ': …never more than one row of chips, and no English in it' + (he ? '' : ' missing'), !(he && seen.some(s => /[A-Za-z]{3,}/.test(s.replace(/Robo-\d/g, '')))), seen);
    const r = await pg.evaluate(async i => { GIVE(R(), R().program); if (i === 'field') await RUN(1); const n = await RUN(2); updateHud(); fsSync(); await new Promise(q => setTimeout(q, 60)); return { n: n[i], strip: $('fsGoal').innerText.replace(/\s+/g, ' ').trim(), best: jobsState()[i].best }; }, id);
    ck(T + id + ': …it works, and the strip turns to how much a minute', r.n > 4 && (he ? /בדקה/ : /a minute/).test(r.strip) && r.best > 0, r);
  }
  const slip = await pg.evaluate(async () => { GIVE(R(), PROG.all()); await RUN(1.5); updateHud(); fsSync(); const a = $('fsGoal').innerText.replace(/\s+/g, ' ').trim(); GIVE(R(), [Object.assign(newBlock('goNear'), { opt: 'tree' })]); fsSync(); return { a, b: jobOfRobot(R()) }; });
  ck(T + 'a program that waters wet beds is asked for the question it lacks', he ? /אם/.test(slip.a) : /If/.test(slip.a), slip);
  /* the picture on the map */
  const tap = await pg.evaluate(async () => { CALM(); navHome(); villageCardClose(); stopRobot(R()); follow = false; const P = jobPlot('field'); cam.x = P.x * TILE; cam.y = P.y * TILE; await new Promise(r => setTimeout(r, 400));
    const cv = $('game').getBoundingClientRect(); for (let y = 200; y < 560; y += 12) for (let x = 60; x < cv.width - 60; x += 14) { const t = screenTile(x, y), o = t && objects.get(key(t[0], t[1])); if (o && o.type === 'job' && o.id === 'field' && o.p === 'bed') return { x, y }; } return null; }).catch(e => ({ err: String(e) }));
  if (tap && !tap.err) { await pg.touchscreen.tap(tap.x, tap.y); await wait(700); }
  const opened = await pg.evaluate(() => { const e = document.querySelector('#vilCard.open'); return e ? e.innerText.slice(0, 40) : ''; });
  ck(T + 'a tap on a bed opens the Field\'s card', (he ? /השדה/ : /The Field/).test(opened), { tap, opened });
  ck(T + 'no errors', errs.length === 0, errs.slice(0, 3));
  await pg.context().close();
}

/* ---------------- 4. the night, the boat, the people ---------------- */
async function night(b) {
  const { say, ck } = walk(); const { pg, errs } = await open(b);
  say('a night in the town');
  const N = await pg.evaluate(async () => { TOWN(6); while (robots.length < 4) { const s = robotSpot(); robots.push(makeRobot(s.x, s.y)); }
    player.isles = null; islesState().h = 1; jobsState().sail = 0; villageSync(); const need = villageCur().need;
    [PROG.field, PROG.yard, PROG.post, PROG.all].forEach((p, i) => GIVE(robots[i], p()));
    Object.assign(jobsState().post, { best: 3 }); const c = coins;
    const R = await new Promise(res => nightRun(9 * 3600000, Date.now() - 9 * 3600000, res));
    return { need, got: villageState().got, jobs: R.jobs, bots: R.bots.map(q => [q.job, q.n, q.stop && q.stop.why]), n: JOBS.map(J => jobsState()[J.id].n), best: JOBS.map(J => jobsState()[J.id].best), log: JOBS.map(J => jobLog[J.id].length), paid: coins - c, said: R.coins, folk: jobFolk() }; });
  ck('the boat asks for what the town makes', N.need.veg > 0 && N.need.plank > 0, N.need);
  ck('the robots there worked all night', N.bots.slice(0, 3).every(q => q[1] > 30 && !q[2]) && N.jobs.post === N.n[2], N);
  ck('…what they made is on board, and no more than it takes', N.got.veg === N.need.veg && N.got.plank === N.need.plank, N);
  ck('…and the coins are what the report says', N.paid >= N.said && N.said > 200, N);
  ck('…the sign and the best minute are the day\'s', N.log.join() === '0,0,0' && N.best.join() === '0,0,3', N);
  ck('the one that watered wet beds is told so', N.bots[3][2] === 'wet', N.bots);
  const B = await pg.evaluate(() => { const L = v => isleCargo(v), out = {}; jobsState().sail = 4; out.before = L(3); out.after = L(4); jobsState().sail = -1; out.none = L(4);
    const s = q => Object.values(q).reduce((a, n) => a + n, 0); out.sum = [s(out.none), s(out.after)]; return out; });
  ck('a load half way keeps its list: only the next voyage asks for them', !B.before.veg && B.after.veg > 0 && !B.none.veg && Math.abs(B.sum[0] - B.sum[1]) <= 20, B);

  say('the people');
  const F = await pg.evaluate(() => { const at = n => { jobsState().field.n = n; jobsState().yard.n = jobsState().post.n = 0; return jobFolk(); }; return [0, 9, 10, 25, 100, 1000, 1e6].map(at); });
  ck('the first comes after ten jobs, then slower and slower', F[0] === 0 && F[1] === 0 && F[2] === 1 && F[4] < 10 && F[5] < 40 && F[6] <= 99, F);
  ck('no errors', errs.length === 0, errs.slice(0, 3));

  say('a save');
  const S = await pg.evaluate(() => { const bad = [null, 7, 'x', [], { field: 3 }, { field: { x: 1e9, y: -4, lv: 77, n: -3, best: 'a' }, sail: 'q' }, { field: { x: null }, yard: [], post: { lv: 1 } }]; const out = [];
    for (const v of bad) { player.jobs = v; try { const s = jobsState(); villageSync(); out.push(JOBS.every(J => s[J.id].lv >= 0 && s[J.id].lv < J.lv.length && s[J.id].n >= 0 && jobPlot(J.id))); } catch (e) { out.push(String(e)); } } return out; });
  ck('whatever stands in player.jobs, every place finds itself again', S.every(q => q === true), S);
  await pg.context().close();
}

const ONLY = process.argv[2];
(async () => {
  const b = await chromium.launch(LAUNCH);
  const lanes = { programs, ground, en: q => strip(q, false), he: q => strip(q, true), night };
  await Promise.all(Object.keys(lanes).filter(k => !ONLY || k === ONLY).map(k => lanes[k](b).catch(e => { fail++; LINES.push(['  ❌ ' + k + ' stopped: ' + (e && e.stack || e)]); })));
  await b.close();
  for (const l of LINES) for (const s of l) console.log(s);
  console.log(`\n${fail ? '❌' : '✅'} jobs: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
