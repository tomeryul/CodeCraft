/* =====================================================================
   🧩 Build with code (js/game/plans.js, plans-map.js, plans-ui.js,
   css/plans.css)
   Run: NODE_PATH=/opt/node22/lib/node_modules node test/build-code.js [lane]

   What a program lays on the grass stands there and is one block of the next
   program. That holds while these do:
     · a world from the two versions in which the people of the town ordered
       drawings (test/fixtures/world-v297.json, written by v297) opens with all of
       it: what was built stands, has its name and is a block, a program that was
       begun for an order goes on as an idea of the player's, and nobody orders;
     · the number of robots does not grow: one goes to the site, its own work
       waits for it and goes on;
     · nothing is spent before the player says "Keep it", what is wrong is said
       once and says which block, and nothing that is only tried out is saved, by
       day or by night;
     · what was built can be moved and taken down, and goes into Python by its name;
     · by taps alone, in both languages, from 🔨 Build to a wall that stands and to
       the next one that is made of it;
     · on every phone three rows of the program are seen, and all of the building.
   Five lanes, each with a page of its own.
   ===================================================================== */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const LAUNCH = process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {};
const APP = 'file://' + path.resolve(__dirname, '..', 'index.html');
const OLD = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'world-v297.json'), 'utf8'));

let pass = 0, fail = 0;
const wait = ms => new Promise(r => setTimeout(r, ms));
const LINES = [];
const walk = () => { const out = []; LINES.push(out);
  return { say: t => out.push('▶ ' + t),
    ck: (n, ok, d) => { ok ? pass++ : fail++; out.push((ok ? '  ✅ ' : '  ❌ ') + n + (ok ? '' : ' — ' + JSON.stringify(d))); } }; };

/* a player past the first steps, in one known world, with a village of n who has
   met the Deep already (its news has a suite of its own, test/deep.js) */
const SETUP = () => {
  if (mgState) mgExit(false); navHome(); muted = true;
  TUTS.forEach(t => player.academy[t.id] = 1); tut.done = true; player.fresh = false; player.lastGift = new Date().toDateString(); player.level = 9;
  Object.assign(totals, { collected: 300, earned: 900, laps: 9, bags: 6 }); player.orders = 3; coins = 500;
  for (const s of JOURNEY) journeyState().claimed[s.id] = 1;
  powerState(); for (const m in PW_GATE) powerState().tried[m] = 1;
  market.orderNext = now + 9e9; market.order = null; market.event = null; unlocks.loops = unlocks.logic = true;
  window.WORLD = s => { planDrop(); player.plans = null; seed = s; buildTerrain(); objects.clear(); genObjects(); robots.length = 1;
    Object.assign(robots[0], { x: homePos.x, y: homePos.y + 1, rx: homePos.x, ry: homePos.y + 1, path: null, hold: null, bed: null, running: false }); selRobot = 0; };
  window.CALM = () => { HELD.length = 0; document.querySelectorAll('#ccCele,#toasts .toast,#bigToast').forEach(e => e.remove()); };
  window.TOWN = n => { for (const [k, o] of [...objects]) if (['vill', 'site', 'job', 'boat'].includes(o.type)) objects.delete(k);
    player.deep = { g: 1, o: 1, i: 1 }; player.chase = { v: 1, i: 1 }; player.village = { open: 1, n, got: {}, up: 0 }; player.jobs = null; jobsState().hi = 1; for (const J of JOBS) jobsState()[J.id].hi = 1; for (const k in jobLog) jobLog[k].length = 0;
    villageSync(); checkUnlocks(); updateHud(); CALM(); };
  window.OPENALL = () => { for (const k of ['vars', 'funcs', 'calc', 'andor', 'brk', 'lists']) unlocks[k] = true; };

  window.B = (t, o) => Object.assign({ t }, o);
  /* a house: twelve blocks */
  window.HOUSE = [B('repeat', { n: 3, body: [B('build', { opt: 'roof' }), B('move')] }), B('turnR'), B('move'), B('turnR'), B('move'), B('build', { opt: 'window' }), B('move'), B('build', { opt: 'door' }), B('move'), B('build', { opt: 'wall' })];
  /* a field of n by m, looked over tile by tile */
  window.FIELD = (n, m, p) => [B('repeat', { n: m, body: [B('repeat', { n, body: [B('build', { opt: p || 'flower' }), B('move')] }), B('turnR'), B('turnR'), B('repeat', { n, body: [B('move')] }), B('turnL'), B('move'), B('turnL')] })];
  /* an idea with this program, where the game finds room for it, and the robot there */
  window.IDEA = (l, at) => { planLeave(); CALM(); const s = at || planOwnSpot(); planOwn(s.x, s.y, l ? planProg(l) : null); return planState().own; };
  window.WRITE = l => { const r = siteBot; r.program = JSON.parse(JSON.stringify(l)); reUid(r.program); planEdited(r); if ($('editor').classList.contains('open')) renderProgram(); };
  /* ▶ at once: how it came out */
  window.RUN = () => { const r = siteBot; planRun(r); for (let n = 0; n < 9000 && r.running; n++) tickRobot(r); if (planRan) { planRan = false; planOver(r, true); } return planGot; };
  window.DONE = () => { planWon = null; planDance = 0; planLeave(); CALM(); $('editor').classList.remove('open'); };
  /* built and kept: its entry in the list */
  window.MAKE = (l, nm) => { IDEA(l); if (!planEnter()) return null; RUN(); const L = planOwnKeep(nm); DONE(); return L; };
  window.CELLS = c => c.map(q => q.join()).sort().join('|');
  window.TRIED = () => [...objects.values()].filter(o => o.p === 'plan').length;
  WORLD(406650536); CALM();
};
async function open(b, o) {
  o = o || {};
  const cx = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, hasTouch: true, isMobile: true, locale: o.he ? 'he-IL' : 'en-US' });
  const pg = await cx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  pg.setDefaultTimeout(20000);
  await pg.route(/^https?:/, r => r.abort());
  if (o.save) await pg.addInitScript(s => { if (!localStorage.getItem('codecraft_save_v1')) localStorage.setItem('codecraft_save_v1', s); }, JSON.stringify(Object.assign({}, o.save, { savedAt: Date.now() - 60000 })));
  await pg.goto(APP); await pg.waitForFunction(() => typeof CC_ERR !== 'undefined' && CC_ERR.booted, null, { timeout: 30000 });
  await pg.evaluate(() => { ageSet(true); player.lastGift = new Date().toDateString(); $('playBtn').click(); });
  if (o.save) { await wait(400); return { pg, errs }; }
  await pg.waitForFunction(() => typeof mgState !== 'undefined' && !!mgState, null, { timeout: 15000 });
  await wait(200); await pg.evaluate(SETUP); await pg.evaluate(n => TOWN(n), o.n == null ? 3 : o.n); await wait(200);
  return { pg, errs };
}
const quiet = async (pg, errs, ck) => { ck('no errors', errs.length === 0 && await pg.evaluate(() => CC_ERR.list.length) === 0, errs.concat(await pg.evaluate(() => CC_ERR.list.map(e => JSON.stringify(e)))).slice(0, 3)); await pg.context().close(); };

/* ---------------- 1. a world with orders in it ---------------- */
async function old(b) {
  const { say, ck } = walk();
  say('a world in which the people of the town had ordered drawings');
  const { pg, errs } = await open(b, { save: OLD });
  const A = await pg.evaluate(was => {
    const P = planState(), at = (o, d) => ({ x: o.x + d, y: o.y + d }), RIM0 = (W - 80) / 2, p = was.player.plans;
    const stands = P.built.map(q => { const L = planLib(q.l); return planCells(L).cells.every(c => { const o = objects.get(key(q.x + c[0], q.y + c[1])); return o && o.type === 'decor' && o.deco === c[2]; }); });
    return { how: loadHow, lost: saveLost, order: 'order' in P, orders: JSON.stringify(P).match(/"(order|done|skip|more|forms)"/g), own: P.own, begun: at(p.order, RIM0), stands, at: P.built.map(q => [q.x, q.y]).join() === p.built.map(q => { const a = at(q, RIM0); return [a.x, a.y]; }).join(), n: [P.lib.length, p.lib.length], names: P.lib.map(planLabel) };
  }, OLD);
  ck('it opens whole, and everything that was built stands where it stood', A.how === 'whole' && !A.lost.length && A.stands.length === 4 && A.stands.every(Boolean) && A.at, A);
  ck('…each by the name it had: the only house is "House", of two gardens each is somebody\'s', A.n[0] === A.n[1] && A.names.join() === "Flower bed,Maya's garden,House,Leo's garden", A.names);
  ck('nobody orders anything any more', !A.order && !A.orders && !/plan/.test(await pg.evaluate(() => (journeyNext() || {}).id || '')), A);
  ck('a program that was begun for an order goes on where it was, as an idea of the player\'s', A.own && A.own.x === A.begun.x && A.own.y === A.begun.y && A.own.prog.main[0].t === 'repeat', A.own);
  const Z = await pg.evaluate(() => {
    document.querySelectorAll('#ccCele').forEach(e => e.remove()); HELD.length = 0; const s = JSON.parse(JSON.stringify(buildSave())), n = planDry(planState().own.prog).cells.length; applySave(s); const P = planState();
    return { n, again: P.built.length === 4 && !!P.own && P.lib.length === 4, py: planReady({ program: [], routines: {} }).map(g => g.f.name), idle: (() => { const q = JSON.parse(JSON.stringify(s)); q.player.plans = { id: 2, order: { i: 3, s: 'x', p: 'w', k: 'house', w: 1, x: 40, y: 50, prog: [{ t: 'move' }], hi: 1 }, own: null, lib: [], built: [] }; applySave(q); return planState().own; })() };
  });
  ck('…with the house in it that it was made of; and it is saved and read back the same', Z.n === 12 && Z.again, Z);
  ck('one that had laid nothing yet leaves nothing on the grass', Z.idle === null, Z.idle);
  ck('in Python they have the names they had', Z.py.includes('house') && Z.py.includes('flowerbed') && Z.py.filter(n => /^garden_\d+$/.test(n)).length === 2, Z.py);
  await quiet(pg, errs, ck);
}

/* ---------------- 2. the rules ---------------- */
async function rules(b) {
  const { say, ck } = walk(); const { pg, errs } = await open(b, { n: 3 });
  say('one robot builds, and the crew does not grow');
  const A = await pg.evaluate(() => {
    const out = {}; while (robots.length < 3) { const s = robotSpot(); robots.push(makeRobot(s.x, s.y)); }
    const loop = () => [{ t: 'forever', uid: uid(), body: [{ t: 'goNear', uid: uid(), opt: 'tree' }, { t: 'chop', uid: uid() }] }];
    for (const r of robots) { r.program = loop(); startRobot(r); } selRobot = 1; for (let i = 0; i < 40; i++) worldStep(24, false);
    const did = r => [r.x, r.y, r.running, JSON.stringify(r.inv)].join(), real = robots[1], at = () => did(real), n = robots.length, prog = JSON.stringify(real.program);
    IDEA(HOUSE); planCode(); const a = at(), o0 = did(robots[0]); for (let i = 0; i < 400; i++) worldStep(24, false);
    out.site = { bot: R() === siteBot, n: robots.length === n, stood: at() === a, other: did(robots[0]) !== o0, name: siteBot.name === real.name };
    RUN(); out.kept = !!planOwnKeep('A house'); DONE(); const x = at(); for (let i = 0; i < 400; i++) worldStep(24, false);
    out.back = { n: robots.length === n, run: real.running, moved: at() !== x, prog: JSON.stringify(real.program) === prog, bot: siteBot }; selRobot = 0; robots.length = 1; stopRobot(robots[0]); return out;
  });
  ck('the one in view goes to the site; its own work waits, the others go on', Object.values(A.site).every(Boolean) && A.kept, A);
  ck('…and goes on with the same program after', A.back.n && A.back.run && A.back.moved && A.back.prog && !A.back.bot, A.back);

  say('a mistake costs nothing');
  const E = await pg.evaluate(() => {
    const out = {}; coins = 500; IDEA(); const all = () => JSON.stringify([...objects].filter(q => q[1].p !== 'plan')), was = [all(), coins, JSON.stringify(stash)];
    planCode(); const say = l => { WRITE(l); const g = RUN(); return [g && g.why, planLine().k, (fsSync(), (document.querySelector('#fsGoal .fs-sub') || {}).textContent)]; };
    out.empty = say([]); out.none = say([B('move')]); out.endless = say([B('forever', { body: [B('build', { opt: 'roof' }), B('turnR')] })]); out.far = say([B('repeat', { n: 99, body: [B('move')] })]);
    /* a wall that runs into something that stands: that piece stays out, and its block is lit */
    const S = planState().own; objects.set(key(S.x + 2, S.y), { type: 'rock', hits: 3 }); const was2 = all(); WRITE([B('build', { opt: 'wall' }), B('move'), B('build', { opt: 'wall' }), B('move'), B('build', { opt: 'lamp' })]); const g = RUN(); planLight(); const lit = document.querySelector('#programEl .pl-bad');
    out.room = [g.hit, g.lost, g.L.id, !!lit && +lit.dataset.uid === siteBot.program[4].uid, planWhyText(g), planLine().k]; out.tried = TRIED();
    const s = buildSave(); out.saved = [s.objects.concat((s.rim || []).map(q => q.slice(1))).filter(q => q[1] && q[1].p === 'plan').length, s.player.plans.own.prog.length];
    planOwnStop(); $('editor').classList.remove('open'); const back = all() === was2; objects.delete(key(S.x + 2, S.y)); out.same = [back && all() === was[0], coins === was[1], JSON.stringify(stash) === was[2], TRIED(), planState().own]; return out;
  });
  ck('nothing yet, nothing built, no end, too far: each is said in its own words', E.empty[0] === 'empty' && E.none[0] === 'none' && E.endless[0] === 'endless' && E.far[0] === 'far' && [E.empty, E.none, E.endless, E.far].every(q => q[1] === 'bad' && q[2]) && new Set([E.empty, E.none, E.endless, E.far].map(q => q[2])).size === 4, E);
  ck('a piece there is no room for stays out, and the block that laid it is lit', E.room[0] === 2 && E.room[1] === 1 && E.room[2] === 'lamp' && E.room[3] && /no room/.test(E.room[4]) && E.room[5] === 'keep', E.room);
  ck('what is only tried out is on the grass and never in the save; the program is', E.tried === 2 && E.saved[0] === 0 && E.saved[1] === 5, E);
  ck('…and once it is let go the grass, the coins and the bank are as they were', E.same[0] && E.same[1] && E.same[2] && E.same[3] === 0 && E.same[4] === null, E.same);

  say('"Keep it"');
  const I = await pg.evaluate(() => {
    const out = {}, P = planState(); coins = 0; stash = { wood: 0, stone: 0, iron: 0, crystal: 0, water: 0 }; const s = IDEA([B('repeat', { n: 3, body: [B('build', { opt: 'lamp' }), B('move')] })]); planCode();
    out.pieces = PLAN_PIECES.length; out.seen = planView().cells.length; RUN(); fsSync(); const k = document.querySelector('#fsGoal .pl-keep');
    out.poor = [planLine().k, k && k.disabled, planOwnBill().ok, planOwnKeep('Lights'), TRIED()];
    const bill = planBill(planOwnCells(s)), r0 = Object.keys(bill)[0], part = {}; for (const q in bill) part[q] = q === r0 ? 1 : 0; Object.assign(stash, part); coins = 500; const buy = planWorth(planShort(bill)); fsSig = ''; fsSync();
    const n = P.built.length, L = planOwnKeep('Lights'); out.paid = [500 - coins, buy, stash[r0], planWorth(bill) > buy]; out.kept = [L && planLabel(L), P.built.length - n, TRIED(), P.own]; DONE();
    /* moved, and taken down */
    const b2 = P.built[P.built.length - 1], c0 = Object.assign({}, stash), D = planCells(planLib(b2.l)).cells, to = planOwnSpot(); planCarry(b2, to.x, to.y); out.moved = D.every(c => (objects.get(key(to.x + c[0], to.y + c[1])) || {}).deco === c[2]) && !D.some(c => (objects.get(key(s.x + c[0], s.y + c[1])) || {}).type === 'decor');
    planDown(b2); out.down = [P.built.length === n, D.every(c => (objects.get(key(to.x + c[0], to.y + c[1])) || {}).type !== 'decor'), Object.keys(planBill(D)).every(k => stash[k] === (c0[k] || 0) + planBill(D)[k]), !!planLib(b2.l)]; return out;
  });
  ck('every piece there is, and what the program lays is on the grass while it is written', I.pieces === 31 && I.seen === 3, I);
  ck('without what it costs it cannot be kept, and stays as it is', I.poor[0] === 'keep' && I.poor[1] === true && !I.poor[2] && I.poor[3] === null && I.poor[4] === 3, I.poor);
  ck('it is paid out of the bank first, and what is missing there with coins', I.paid[0] === I.paid[1] && I.paid[1] > 0 && I.paid[2] === 0 && I.paid[3], I.paid);
  ck('…then it stands under its name', I.kept[0] === 'Lights' && I.kept[1] === 1 && I.kept[2] === 0 && I.kept[3] === null, I.kept);
  ck('a building can be moved, and taken down: its materials come back, its block stays', I.moved && I.down.every(Boolean), I);

  say('what was built is one block');
  const S = await pg.evaluate(() => {
    const out = {}, P = planState(); coins = 5000; const house = P.lib.find(L => L.nm === 'A house'), two = MAKE(HOUSE, 'A house');
    IDEA(); planCode(); renderPalette(); out.tiles = [...document.querySelectorAll('#palette .pblk[data-b]')].map(e => e.textContent.trim());
    WRITE([B('repeat', { n: 3, body: [] })]); renderProgram(); wedPickAt(siteBot.program[0].uid, 'body', 0, null); out.used = planUse(house); wedPickClose();
    const r = siteBot, loop = r.program[0]; loop.body.push({ t: 'turnR', uid: uid() }, { t: 'move', uid: uid() }, { t: 'turnR', uid: uid() }, { t: 'repeat', n: 4, uid: uid(), body: [{ t: 'move', uid: uid() }] }); planEdited(r); renderProgram();
    out.row = (document.querySelector('#programEl .blk.c-funcs') || {}).textContent; out.size = progSize(r); const g = RUN(); out.cells = g.of; const L = planOwnKeep('My street'); DONE();
    /* in the slots a program calls, and nothing in it depends on the list any more */
    const was = CELLS(planDry(L.prog).cells); P.lib.splice(P.lib.indexOf(house), 1); P.built = P.built.filter(q => q.l !== house.id); planSeen.clear(); out.whole = CELLS(planDry(L.prog).cells) === was; out.name = planLabel(L); return out;
  });
  ck('the house is a tile of the next palette, and a street of three is seven blocks', S.used && S.size === 7 && S.cells >= 18 && S.tiles.length >= 3 && S.tiles.includes('A house'), S);
  ck('…with its name on the row, and what it lays kept whole', /A house/.test(S.row) && S.whole && S.name === 'My street', S);

  say('the same programs as Python');
  const Y = await pg.evaluate(() => {
    OPENALL(); coins = 9000; const P = planState(), out = { bad: [], n: 0 }; if (!P.lib.some(L => L.nm === 'Hut')) MAKE(HOUSE, 'Hut'); const hut = P.lib.find(L => L.nm === 'Hut');
    const V = n => ({ k: 'var', name: n }), N = n => ({ k: 'num', n }), all = PLAN_PIECES.map((p, i) => [B('build', { opt: p }), B(i % 3 ? 'move' : 'turnL')]).flat();
    const L = [HOUSE, FIELD(5, 3), all, [B('countLoop', { name: 'i', to: 5, body: [B('if', { cond: { var: 'i', op: '%', val: N(2) }, body: [B('build', { opt: 'lamp' })], els: [B('build', { opt: 'bush' })] }), B('move')] })],
      [B('setVar', { name: 'n', val: N(3) }), B('whileLoop', { cond: { var: 'n', op: '>', val: N(0) }, body: [B('build', { opt: 'wall' }), B('move'), B('changeVar', { name: 'n', val: N(-1) })] })],
      [B('repeat', { n: 2, body: [B('call', { fn: 'HUT', args: [], outs: [] }), B('move')] })]];
    for (const l of L) { IDEA(); planEnter(); const r = siteBot, c = JSON.parse(JSON.stringify(l)); planWalk(c, q => { if (q.t === 'call' && q.fn === 'HUT') q.fn = planSlot(r, hut); }); r.program = c; reUid(r.program); planEdited(r); out.n++;
      const t = pyDoc(r), a = pyCanon(r), lays = CELLS(planDry(planPack(r)).cells), q = pyParse(t); if (!q.ok) { out.bad.push([q.err, t]); continue; } if (pyCanonOf(q) !== a) { out.bad.push(['reads back as another', t]); continue; }
      const was = r.routines; r.program = q.program; r.routines = {}; for (const id of ROUTINE_IDS) r.routines[id] = q.routines[id]; planTyped(r, was); if (CELLS(planDry(planPack(r)).cells) !== lays) out.bad.push(['builds another', t]); out.doc = t; }
    planOwnStop(); return out;
  });
  ck('every piece, a loop that counts, a question and a box go into Python and back, and build the same', Y.n === 6 && !Y.bad.length, Y.bad.slice(0, 2));
  ck('…a building is called by its name: from town import hut', /^from town import hut$/m.test(Y.doc) && /^\s+hut\(\)$/m.test(Y.doc), Y.doc);

  say('blocks from one place to another');
  const C = await pg.evaluate(() => {
    const out = {}, P = planState(), show = l => (l || []).map(b => b.t + (b.opt ? ':' + b.opt : '') + (b.body ? '(' + show(b.body) + ')' : '')).join(','), hut = P.lib.find(L => L.nm === 'Hut');
    IDEA(); planEnter(); WRITE([B('repeat', { n: 3, body: [B('move')] })]); siteBot.program[0].body.push({ t: 'call', uid: uid(), fn: planSlot(siteBot, hut), args: [], outs: [] }); planEdited(siteBot);
    const clip = planTake(siteBot, siteBot.program); IDEA(); planEnter(); siteBot.program = planGive(siteBot, JSON.parse(JSON.stringify(clip))); reUid(siteBot.program); planEdited(siteBot); out.site = [show(siteBot.program), planDry(planPack(siteBot)).cells.length];
    siteBot.program = planGive(siteBot, [B('chop'), B('goNear', { opt: 'tree' }), B('if', { cond: 'treeAhead', body: [B('move'), B('chop')], els: [] }), B('build', { opt: 'bridge' })]); out.gather = [show(siteBot.program), isPiece(siteBot.program[1].opt), typeof siteBot.program[0].cond]; planOwnStop();
    out.world = show(planGive(robots[0], JSON.parse(JSON.stringify(clip)))); return out;
  });
  ck('a house in a copied loop goes along to another site', /^repeat\(move,call\)$/.test(C.site[0]) && C.site[1] > 6, C);
  ck('…and what has no use where it arrives stays behind', C.gather[0].startsWith('if(move),build:') && C.gather[1] && C.gather[2] === 'object' && C.world === 'repeat(move)', C);

  say('a night, a level, another world');
  const T = await pg.evaluate(async () => {
    const out = {}; IDEA(FIELD(5, 3)); planCode(); planRun(siteBot); for (let i = 0; i < 9; i++) tickRobot(siteBot); out.tried = TRIED(); const s = JSON.stringify(buildSave()), n = planState().built.length;
    robots[0].program = [{ t: 'forever', uid: uid(), body: [{ t: 'goNear', uid: uid(), opt: 'tree' }, { t: 'chop', uid: uid() }] }]; startRobot(robots[0]);
    out.went = nightCheck(3 * 3600000, Date.now() - 3 * 3600000); for (let i = 0; i < 200 && nightOn; i++) await new Promise(r => setTimeout(r, 50)); out.night = [TRIED(), !!siteBot, $('editor').classList.contains('open'), planState().own.prog.length]; stopRobot(robots[0]); CALM(); navHome();
    planCode(); mgEnter(PUZZLE_PACKS[0].stages[0]); planTick(); out.level = [!!siteBot, R() === mgRobot]; mgExit(false); CALM(); navHome();
    planCode(); applySave(JSON.parse(s)); out.load = [!!siteBot, TRIED(), saveLost.length, !!planState().own, planState().built.length === n, planState().built.every(b => { const L = planLib(b.l), c = planCells(L).cells[0], g = planBuiltAt(b.x + c[0], b.y + c[1]); return g && g.b === b; })]; $('editor').classList.remove('open'); planOwnStop(); return out;
  });
  ck('a night closes the site before it is counted, and keeps its program', T.went === true && T.tried > 0 && T.night[0] === 0 && !T.night[1] && !T.night[2] && T.night[3] > 0, T);
  ck('so does a level', !T.level[0] && T.level[1], T.level);
  ck('a save opens with the idea, the buildings, and nothing that was only tried', !T.load[0] && T.load[1] === 0 && T.load[2] === 0 && T.load[3] && T.load[4] && T.load[5], T.load);

  say('where an idea begins');
  const G = await pg.evaluate(() => {
    const out = [];
    for (let s = 1, n = 0; n < 10 && s < 60; s++) {
      WORLD(s * 7919 + 13); if (!worldFits()) continue; n++; TOWN(n % 2 ? 6 : 3); const road = new Set(); for (const l of townPaths()) for (const [x, y] of l) road.add(key(x, y));
      const p = planOwnSpot(), bad = [], lift = new Set(); for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const k = key(p.x + i, p.y + j), o = objects.get(k); lift.add(liftOf(p.x + i, p.y + j)); if (terrain[k] === T_WATER || (o && !PLAN_SOFT[o.type]) || road.has(k)) bad.push(k); }
      out.push([bad.length, lift.size, Math.round(Math.hypot(p.x - homePos.x, p.y - homePos.y))]);
    }
    return out;
  });
  ck('in ten worlds: dry, level and free, off the streets, and near the house', G.length === 10 && G.every(q => q[0] === 0 && q[1] === 1 && q[2] <= 24), G);

  say('the words, and the pieces');
  const V = await pg.evaluate(() => { const bad = [], n = t => (t.match(/\{\d\}/g) || []).sort().join(), names = Object.keys(PLAN_KIND).map(k => PLAN_PY[k] || k);
    for (const k in PLAN_UI) { const T = PLAN_UI[k]; if (T.length !== 2 || n(T[0]) !== n(T[1]) || !T[0].trim() || !/[א-ת]/.test(T[1])) bad.push(k); }
    for (const k in PLAN_KIND) if (PLAN_KIND[k].length !== 3 || !/[א-ת]/.test(PLAN_KIND[k][1]) || PLAN_KIND[k][2].replace(/ה/g, '') === PLAN_KIND[k][2]) bad.push('kind ' + k);
    /* a piece drawn from its kept picture (CC_DECOR.put) looks as it does when it is painted */
    const T = TILE, one = (f, id, x, y) => { const c = document.createElement('canvas'); c.width = c.height = T * 3; const g = c.getContext('2d', { willReadFrequently: true }); g.translate(-(x - 1) * T, -(y - 1) * T); f(g, id, x, y); return g.getImageData(0, 0, T * 3, T * 3).data; };
    const keep = objects, px = {}; objects = new Map(); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) objects.set(key(40 + i, 40 + j), { type: 'decor', deco: 'wall' });
    try { for (const id of ['wall', 'roof', 'door', 'fence', 'path', 'bush', 'awning', 'rug', 'lamp', 'bench']) { objects.set(key(40, 40), { type: 'decor', deco: id }); const a = one((g, i, x, y) => CC_DECOR.draw(g, i, x, y, 0), id, 40, 40), z = one((g, i, x, y) => CC_DECOR.put(g, i, x, y, 0, 1), id, 40, 40); let d = 0, m = 0; for (let k = 0; k < a.length; k += 4) { if (!a[k + 3] && !z[k + 3]) continue; m++; d += (Math.abs(a[k] - z[k]) + Math.abs(a[k + 1] - z[k + 1]) + Math.abs(a[k + 2] - z[k + 2]) + Math.abs(a[k + 3] - z[k + 3])) / 4; } px[id] = +(d / Math.max(1, m)).toFixed(1); } } finally { objects = keep; }
    return { bad, py: names.filter((q, i) => !/^[a-z]{1,10}$/.test(q) || names.indexOf(q) !== i || q === 'robot' || q === 'market'), px }; });
  ck('every line is in both languages, with the same numbers in it', !V.bad.length, V.bad);
  ck('every building has a name of its own that Python takes', !V.py.length, V.py);
  ck('a piece drawn from its kept picture looks as it does when it is painted', Object.values(V.px).every(d => d < 14), V.px);
  await quiet(pg, errs, ck);
}

/* ---------------- 3. taps, and nothing but taps ---------------- */
async function taps(b, he) {
  const { say, ck } = walk(); const { pg, errs } = await open(b, { he, w: he ? 390 : 440, h: he ? 844 : 956 });
  const L = he ? 'Hebrew' : 'English';
  say(L + ': from 🔨 Build to a wall that stands');
  const at = f => pg.evaluate(f), shape = () => at(() => { const f = l => l.map(b => b.t + (b.opt ? ':' + b.opt : '') + (b.n ? b.n : '') + (b.body ? '(' + f(b.body) + ')' : '')).join(' '); return siteBot ? f(siteBot.program) : null; });
  const tap = async (s, ms) => { const l = pg.locator(s).first(); await l.waitFor({ state: 'visible' }); await l.scrollIntoViewIfNeeded(); await l.tap(); await wait(ms || 420); };
  await tap('#buildBtn'); await tap('#bbCode', 700);
  ck('it asks where, on the grass', await at(() => !!TP && !!TP.K && !!planState().own && !siteBot));
  await tap('#tcGo', 900);
  const ed = await at(() => ({ site: !!siteBot, open: $('editor').classList.contains('open'), pal: (renderPalette(), [...document.querySelectorAll('#palette .pblk')].map(e => e.dataset.t || e.dataset.b)), rob: robots.length }));
  ck('…and there the program of its site is open, with five blocks to choose from', ed.site && ed.open && ed.pal.join() === 'build,move,turnL,turnR,repeat' && ed.rob === 1, ed);
  const seam = '#programEl .wadd, #programEl .wgap', pick = async t => { await tap(seam); await tap('#palette .pblk[data-t=' + t + ']'); };
  await pick('repeat'); await at(() => { const L = siteBot.program[0]; wedPickAt(L.uid, 'body', 0, null); }); await wait(300); await tap('#palette .pblk[data-t=build]');
  ck('a Build asks which piece', await at(() => wedPickIsOpen() && wedMode === 'piece'));
  await tap('#wedGrid .wtile[data-v=wall]'); await at(() => { const L = siteBot.program[0]; wedPickAt(L.uid, 'body', 1, null); }); await wait(300); await tap('#palette .pblk[data-t=move]');
  const p1 = await shape(); ck('three blocks', /^repeat\d+\(build:wall move\)$/.test(p1), p1);
  const strip = () => at(() => $('fsGoal').innerText.replace(/\s+/g, ' ').trim()); const s1 = await strip(), n = +p1.match(/\d+/)[0];
  ck('the strip says how many pieces that lays', new RegExp('(^|\\D)' + n + '(\\D|$)').test(s1), s1);
  await tap('#runBtn', 300); await pg.waitForFunction(() => siteBot && !siteBot.running && planGot, null, { timeout: 20000 }); await wait(300);
  ck('▶ builds it, and nothing is spent yet', await at(() => coins === 500 && planState().built.length === 0 && TRIED() > 0));
  await tap('#fsGoal .pl-keep'); await pg.locator('#wedGrid input').fill(he ? 'חומה' : 'Long wall'); await tap('#wedGrid .wuse'); await pg.waitForSelector('#ccCele .cc-cta', { timeout: 20000 }); await wait(500);
  const won = await at(() => ({ t: $('ccCele').innerText.replace(/\s+/g, ' '), n: planState().built.length, coins, sheet: $('editor').classList.contains('open') }));
  ck('"Keep it" asks for its name; it stands, and it is a block now', won.n === 1 && won.coins < 500 && !won.sheet && (he ? /חומה/ : /Long wall/i).test(won.t), won);
  await tap('#ccCele .cc-cta', 900);
  ck('…and that is all: the world, the robot at its own work, and nobody asks for another', await at(() => !siteBot && !document.querySelector('.sheet.open') && !$('ccCele') && planState().own === null && !/plan/.test((journeyNext() || {}).id || '')));

  say(L + ': a building that stands');
  await at(() => { const b = planState().built[0]; follow = false; cam.scale = 1; cam.x = (b.x + 2) * TILE; cam.y = (b.y + 1) * TILE; }); await wait(400);
  const xy = await at(() => { const b = planState().built[0]; const X = (b.x + 1.5) * TILE, Y = (b.y + .5) * TILE - liftOf(b.x + 1, b.y); return [(X - cam.x) * cam.scale + VW / 2, (Y - cam.y) * cam.scale + VH / 2]; });
  await pg.touchscreen.tap(xy[0], xy[1]); await wait(700);
  const own = await at(() => ({ on: villageCardIsOpen(), a: [...document.querySelectorAll('#vilCard [data-act]')].map(e => e.dataset.act) }));
  ck('a tap on it opens its card: build another, move it, take it down', own.on && ['again', 'move', 'sure'].every(a => own.a.includes(a)), [own, xy]);
  await tap('#vilCard [data-act=sure]', 300); const two = await at(() => [...document.querySelectorAll('#vilCard [data-act]')].map(e => e.dataset.act)); await tap('#vilCard [data-act=leave]', 300);
  ck('…and taking it down is asked twice', two.includes('down') && two.includes('leave') && await at(() => planState().built.length === 1), two);
  await tap('#vilCard [data-act=again]', 700); await tap('#tcGo', 900);
  ck('"Build another" begins one beside it, with the whole of it in one block', await at(() => !!siteBot && siteBot.program.length === 1 && siteBot.program[0].t === 'call' && planNow(siteBot).cells.length === planCells(planState().lib[0]).cells.length));
  await quiet(pg, errs, ck);
}

/* ---------------- 4. room for the program ---------------- */
async function pages(b) {
  const { say, ck } = walk();
  say('how much of the program is seen, and all of the building');
  const one = async (w, h, he, notch, least) => {
    const { pg, errs } = await open(b, { w, h, he, n: 6 });
    if (notch) await pg.addStyleTag({ content: ':root{--sat:47px !important;--sab:34px !important}' });
    await pg.evaluate(() => { OPENALL(); player.plans.hi = 2; while (robots.length < 4) robots.push(makeRobot(homePos.x - 2 + robots.length, homePos.y + 2, null, ['robo', 'timber', 'rocky', 'tipi'][robots.length])); updateChips(); });
    /* until the camera has come to rest, however slow the machine is */
    const still = async () => { await wait(500); for (let n = 0, was = ''; n < 40; n++) { const c = await pg.evaluate(() => [cam.x, cam.y, cam.scale * 900].map(v => v.toFixed(0)).join()); if (c === was) return; was = c; await wait(150); } };
    const out = [];
    for (const i of ['HOUSE', 'FIELD(11,2)', 'FIELD(4,9)', 'FIELD(9,9)']) {
      await pg.evaluate(i => { DONE(); IDEA(eval(i)); planCode(); }, i); await still();
      out.push(await pg.evaluate(i => {
        const e = $('programEl'), q = e.getBoundingClientRect(); let top = q.top, bot = q.bottom; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const r = p.getBoundingClientRect(); if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowY)) { top = Math.max(top, r.top); bot = Math.min(bot, r.bottom); } }
        const run = $('runBtn').getBoundingClientRect(); bot = Math.min(bot, run.top); const L = [...e.querySelectorAll('.blk')].map(x => x.getBoundingClientRect()), V = planView(), s = planStrip(-1), y = Y => (Y - cam.y) * cam.scale + VH / 2, x = X => (X - cam.x) * cam.scale + VW / 2;
        const lift = liftOf(V.x, V.y); return { i, all: L.length, seen: L.reduce((n, r) => n + Math.max(0, Math.floor((Math.min(r.bottom, bot + 1) - Math.max(r.top, top - 1) + 1) / 38)), 0), run: run.bottom <= innerHeight + 1 && run.top > 0, wide: document.documentElement.scrollWidth <= innerWidth + 1,
          up: Math.round(y((V.y + V.box[1]) * TILE - lift) - s.top), low: Math.round(s.bot - y((V.y + V.box[3] + 1) * TILE - lift)), left: Math.round(x((V.x + V.box[0]) * TILE)), right: Math.round(innerWidth - x((V.x + V.box[2] + 1) * TILE)), z: +cam.scale.toFixed(2) };
      }, i));
    }
    const name = w + 'x' + h + (he ? ' he' : '') + (notch ? ' notch' : '');
    ck(name + ': ' + least + ' lines of every program at the least, and ▶', out.every(q => q.seen >= Math.min(q.all, least) && q.run && q.wide), out.map(q => [q.i, q.seen + '/' + q.all, q.run, q.wide]));
    ck('…with the whole building over it', out.every(q => q.up >= -10 && q.low >= -12 && q.left >= -2 && q.right >= -2), out);
    await quiet(pg, errs, ck);
  };
  await Promise.all([one(440, 956, true, false, 4), one(390, 664, false, false, 3)]); await Promise.all([one(360, 640, true, false, 3), one(390, 844, false, true, 3)]);
}

const ONLY = process.argv[2];
(async () => {
  const b = await chromium.launch(LAUNCH);
  const lanes = { old, rules, en: q => taps(q, false), he: q => taps(q, true), pages };
  const run = k => lanes[k](b).catch(e => { fail++; LINES.push(['  ❌ ' + k + ' stopped: ' + (e && e.stack || e)]); });
  const todo = Object.keys(lanes).filter(k => !ONLY || k === ONLY);
  /* the two that tap wait for real time: they have the machine with one that counts */
  await Promise.all(['old', 'en', 'he'].filter(k => todo.includes(k)).map(run)); await Promise.all(['rules', 'pages'].filter(k => todo.includes(k)).map(run));
  await b.close();
  for (const l of LINES) for (const s of l) console.log(s);
  console.log(`\n${fail ? '❌' : '✅'} build-code: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
