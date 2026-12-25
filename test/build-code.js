/* =====================================================================
   🧩 Build with code (js/game/plan-maker.js, plans.js, plans-map.js,
   plans-ui.js, album.js, css/plans.css, album.css)
   Run: NODE_PATH=/opt/node22/lib/node_modules node test/build-code.js [lane]

   What it is for: a program that gathers is written once and works for ever,
   so ten robots left the open world with nothing to ask. A program that BUILDS
   is over when the building stands. That only holds while these do:
     · every drawing can be built by the program it was made with, exactly, on
       the game's own interpreter and through its Python too;
     · NO drawing is built by the program of an earlier one, not even with its
       numbers changed, or one program would be enough again;
     · after the last one the game makes up another;
     · the number of robots does not grow: one goes to the site, its own work
       waits for it and goes on;
     · a mistake costs nothing, is said once and says which block; nothing that
       is only tried out is saved, by day or by night;
     · what was built is one block of the next program and a page of the album;
     · THE GRASS NEVER FILLS UP: ten orders stand at a time and the oldest makes
       room, so every order there will ever be finds a place. What the player puts
       up is not counted and stays, and anything can come back out of the album;
     · by taps alone, in both languages, from the bar in the world to the first
       building and on to the second, into the album and back;
     · on every phone three rows of the program are seen, and all of the drawing.
   Seven lanes, each with a page of its own, three at the same time.
   ===================================================================== */
const { chromium } = require('playwright');
const path = require('path');
const { plans, reach } = require('../scripts/plan-check.js');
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
  window.WORLD = s => { planDrop(); player.plans = null; seed = s; buildTerrain(); objects.clear(); genObjects(); robots.length = 1;
    Object.assign(robots[0], { x: homePos.x, y: homePos.y + 1, rx: homePos.x, ry: homePos.y + 1, path: null, hold: null, bed: null, running: false }); selRobot = 0; };
  window.CALM = () => { HELD.length = 0; document.querySelectorAll('#ccCele,#toasts .toast,#bigToast').forEach(e => e.remove()); };
  window.TOWN = n => { for (const [k, o] of [...objects]) if (['vill', 'site', 'job', 'boat'].includes(o.type)) objects.delete(k);
    player.village = { open: 1, n, got: {}, up: 0 }; player.jobs = null; jobsState().hi = 1; for (const J of JOBS) jobsState()[J.id].hi = 1; for (const k in jobLog) jobLog[k].length = 0;
    villageSync(); checkUnlocks(); updateHud(); CALM(); };
  window.OPENALL = () => { for (const k of ['vars', 'funcs', 'calc', 'andor', 'brk', 'lists']) unlocks[k] = true; };

  /* order number i of the list waits on the grass; what it is made of was built */
  window.PUT = i => { planLeave(); CALM(); const P = planState(), q = CC_PLANS.LIST[i];
    for (const n of (q.s.match(/\{\w+\}/g) || []).map(t => t.slice(1, -1))) if (!planPart(n)) { const s = CC_PLANS.LIST[CC_PLANS.KNOWN[n]]; planShelf({ k: s.k, w: P.lib.length }, planProg(CC_PLANS.prog(s))); }
    P.order = { i, s: q.s, p: q.p, k: q.k, w: i % PLAN_FOLK.length, x: -1, y: -1, prog: null, hi: 1, hint: 0 }; planPut(); return P.order; };
  /* the program it was drawn with, on the robot at its site: a known drawing in it is the block that was built */
  window.ANSWER = r => { const p = CC_PLANS.prog(planState().order), fn = p.routines || {}, main = JSON.parse(JSON.stringify(p.main || p)); applyProg(r, []);
    planWalk(main, b => { if (b.t === 'call' && fn[b.fn]) b.fn = planSlot(r, planPart(fn[b.fn].name)); }); r.program = main; reUid(r.program); planEdited(r); };
  /* ▶ at once: how it came out */
  window.RUN = () => { const r = siteBot; planRun(r); for (let n = 0; n < 9000 && r.running; n++) tickRobot(r); if (planRan) { planRan = false; planOver(r, true); } return planGot; };
  window.DONE = () => { const w = planWon; planWon = null; planDance = 0; planLeave(); CALM(); return w; };
  window.BUILD = i => { PUT(i); if (!planEnter('order')) return 'no room'; ANSWER(siteBot); const g = RUN(), ok = !!(g && g.ok); DONE(); return ok; };
  window.CELLS = c => c.map(q => q.join()).sort().join('|');
  window.TRIED = () => [...objects.values()].filter(o => o.p === 'plan').length;
  window.B = (t, o) => Object.assign({ t }, o);
  window.WRITE = l => { const r = siteBot; r.program = JSON.parse(JSON.stringify(l)); reUid(r.program); planEdited(r); if ($('editor').classList.contains('open')) renderProgram(); };
  WORLD(406650536); CALM();
};
async function open(b, o) {
  o = o || {};
  const cx = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, hasTouch: true, isMobile: true, locale: o.he ? 'he-IL' : 'en-US' });
  const pg = await cx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  pg.setDefaultTimeout(9000);
  await pg.route(/^https?:/, r => r.abort());
  await pg.goto(APP); await wait(1000);
  await pg.evaluate(() => { ageSet(true); $('playBtn').click(); });
  await pg.waitForFunction(() => typeof mgState !== 'undefined' && !!mgState, null, { timeout: 15000 });
  await wait(200); await pg.evaluate(SETUP); await pg.evaluate(n => TOWN(n), o.n == null ? 3 : o.n); await wait(200);
  return { pg, errs };
}
const quiet = async (pg, errs, ck) => { ck('no errors', errs.length === 0 && await pg.evaluate(() => CC_ERR.list.length) === 0, errs.concat(await pg.evaluate(() => CC_ERR.list.map(e => JSON.stringify(e)))).slice(0, 3)); await pg.context().close(); };

/* ---------------- 1. the drawings ---------------- */
async function drawings(b) {
  const { say, ck } = walk(); const { pg, errs } = await open(b, { n: 6 });
  say('the drawings, and the program each was made with');
  const D = await pg.evaluate(() => {
    const L = CC_PLANS.LIST, out = { n: L.length, bad: [], size: [], kinds: [], early: [], parts: [], big: [0, 0, 0] };
    let h = 2166136261; const t = L.slice(0, 389).map(o => o.s + '~' + o.p + '~' + o.k).join(' '); for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); out.pin = h >>> 0;
    L.forEach((o, i) => {
      const p = CC_PLANS.prog(o), G = CC_PLANS.draw(o), T = planDry(planProg(p)), q = CC_PLANS.norm(G.cells);
      if (T.why || CELLS(T.cells) !== CELLS(G.cells)) out.bad.push([i, T.why]);
      if (countBlocks(p.main || p) !== CC_PLANS.size(o)) out.size.push([i, countBlocks(p.main || p), CC_PLANS.size(o)]);
      if (!PLAN_KIND[o.k]) out.kinds.push(o.k);
      if (i < 29 && CC_PLANS.locks(o).join() !== 'loops') out.early.push([i, CC_PLANS.locks(o)]);
      for (const n of o.s.match(/\{\w+\}/g) || []) if (!(CC_PLANS.KNOWN[n.slice(1, -1)] < i)) out.parts.push([i, n]);
      out.big = [Math.max(out.big[0], q.w), Math.max(out.big[1], q.h), Math.max(out.big[2], CC_PLANS.size(o))];
    });
    out.forms = new Set(L.map(CC_PLANS.formOf)).size; out.ids = new Set(L.map(CC_PLANS.idOf)).size;
    return out;
  });
  ck('more than a year of them, and each is built exactly by its own program', D.n >= 365 && !D.bad.length, D);
  ck('…in as many blocks as whoever ordered it says', !D.size.length, D.size.slice(0, 5));
  ck('the first month asks for nothing but loops; one made of others comes after them', !D.early.length && !D.parts.length, [D.early, D.parts]);
  ck('none is wider or higher than a phone can show, or longer than a page', D.big[0] <= 13 && D.big[1] <= 11 && D.big[2] <= 27, D.big);
  ck('a save remembers a drawing by its place: the list only grows at its end', D.pin === PIN, D.pin);
  ck('each has a name, in both languages', !D.kinds.length, D.kinds);

  say('one program is never enough');
  /* a short look: scripts/plan-check.js runs all of it, and a drawing that joins the list goes through that */
  let s0 = 7; const dice = () => { s0 = (s0 * 1103515245 + 12345) & 0x7fffffff; return (s0 >> 8) / 0x800000; };
  const N = reach(plans(), { mine: () => true, budget: 9000, any: 700, dice });
  ck('no program builds a later drawing with other numbers in it, or in other pieces (' + N.runs + ' tried)', D.forms === D.n && D.ids === D.n && !N.hits.length && N.runs > 1e6, [D.forms, D.ids, N]);

  say('and after the last one');
  const M = await pg.evaluate(() => {
    const ids = new Set(), forms = [], out = { n: 0, bad: [], ms: 0 };
    for (let i = 0; i < 60; i++) { const t = performance.now(), o = CC_PLANS.make(9000 + i * 77, h => ids.has(h), h => forms.slice(-40).includes(h)); out.ms = Math.max(out.ms, performance.now() - t);
      const h = CC_PLANS.idOf(o), T = planDry(planProg(CC_PLANS.prog(o)));
      if (ids.has(h) || CC_PLANS.listed(h) || !PLAN_KIND[o.k] || T.why || CELLS(T.cells) !== CELLS(CC_PLANS.draw(o).cells)) out.bad.push([i, o]); ids.add(h); forms.push(CC_PLANS.formOf(o)); out.n++; }
    return out;
  });
  ck('it makes up new ones, each never seen before and built by its own program', M.n === 60 && !M.bad.length && M.ms < 1500, M);

  say('the same programs as Python');
  const Y = await pg.evaluate(async () => {
    OPENALL(); const out = { n: 0, bad: [] };
    for (let i = 0; i < CC_PLANS.LIST.length; i++) {
      PUT(i); planEnter('order'); const r = siteBot; ANSWER(r); const t = pyDoc(r), a = pyCanon(r), q = pyParse(t); out.n++;
      if (!q.ok) { out.bad.push([i, q.err, t]); continue; }
      if (pyCanonOf(q) !== a) { out.bad.push([i, 'reads back as another', t]); continue; }
      const was = r.routines; r.program = q.program; r.routines = {}; for (const id of ROUTINE_IDS) r.routines[id] = q.routines[id]; planTyped(r, was);
      if (CELLS(planDry(planPack(r)).cells) !== CELLS(CC_PLANS.draw(planState().order).cells)) out.bad.push([i, 'builds another', t]);
      if (i % 40 === 0) await new Promise(r => setTimeout(r, 0));
    }
    planLeave(); PUT(6); planEnter('order'); ANSWER(siteBot); out.doc = pyDoc(siteBot); planLeave(); return out;
  });
  ck('all ' + D.n + ' go into Python and back, and still build their drawing', Y.n === D.n && !Y.bad.length, Y.bad.slice(0, 2));
  ck('…a building is called by its name: from town import house', /^from town import house$/m.test(Y.doc) && /^\s+house\(\)$/m.test(Y.doc), Y.doc);

  say('the words');
  const W = await pg.evaluate(() => { const bad = [], n = t => (t.match(/\{\d\}/g) || []).sort().join(), names = Object.keys(PLAN_KIND).map(k => PLAN_PY[k] || k);
    for (const k in PLAN_UI) { const T = PLAN_UI[k]; if (T.length < 2 || T.some(t => n(t) !== n(T[0]) || !t.trim()) || T.slice(1).some(t => !/[א-ת]/.test(t))) bad.push(k); }
    for (const k in PLAN_KIND) if (!/[א-ת]/.test(PLAN_KIND[k][2]) || PLAN_KIND[k][3].replace(/ה/g, '') === PLAN_KIND[k][3]) bad.push('kind ' + k);
    return { bad, py: names.filter((q, i) => !/^[a-z]{1,10}$/.test(q) || names.indexOf(q) !== i || q === 'robot' || q === 'market') }; });
  ck('every line is in both languages, with the same numbers in it', !W.bad.length, W.bad);
  ck('and every building has a name of its own that Python takes', !W.py.length, W.py);
  await quiet(pg, errs, ck);
}
/* the first 389, which are out there in saves. Add at the end, and leave this as it is */
const PIN = 1904314355;

/* ---------------- 2. the rules ---------------- */
async function rules(b) {
  const { say, ck } = walk(); const { pg, errs } = await open(b, { n: 3 });
  say('one robot builds, and the crew does not grow');
  const A = await pg.evaluate(() => {
    const out = {}; while (robots.length < 3) { const s = robotSpot(); robots.push(makeRobot(s.x, s.y)); }
    const loop = () => [{ t: 'forever', uid: uid(), body: [{ t: 'goNear', uid: uid(), opt: 'tree' }, { t: 'chop', uid: uid() }] }];
    for (const r of robots) { r.program = loop(); startRobot(r); } selRobot = 1; for (let i = 0; i < 40; i++) worldStep(24, false);
    const did = r => [r.x, r.y, r.running, JSON.stringify(r.inv)].join(), real = robots[1], at = () => did(real), n = robots.length, prog = JSON.stringify(real.program);
    PUT(3); planCode('order'); const a = at(), o0 = did(robots[0]); for (let i = 0; i < 400; i++) worldStep(24, false);
    out.site = { bot: R() === siteBot, n: robots.length === n, stood: at() === a, other: did(robots[0]) !== o0, name: siteBot.name === real.name };
    ANSWER(siteBot); const g = RUN(); out.ok = !!g.ok; DONE(); $('editor').classList.remove('open'); const x = at(); for (let i = 0; i < 400; i++) worldStep(24, false);
    out.back = { n: robots.length === n, run: real.running, moved: at() !== x, prog: JSON.stringify(real.program) === prog, bot: siteBot }; selRobot = 0; robots.length = 1; stopRobot(robots[0]); return out;
  });
  ck('the one in view goes to the site; its own work waits, the others go on', Object.values(A.site).every(Boolean) && A.ok, A);
  ck('…and goes on with the same program after', A.back.n && A.back.run && A.back.moved && A.back.prog && !A.back.bot, A.back);

  say('a mistake costs nothing');
  const E = await pg.evaluate(() => {
    const out = {}, H = [B('repeat', { n: 3, body: [B('build', { opt: 'roof' }), B('move')] }), B('turnR'), B('move'), B('turnR'), B('move'), B('build', { opt: 'window' }), B('move'), B('build', { opt: 'door' }), B('move'), B('build', { opt: 'wall' })];
    PUT(3); const o = planState().order; const all = () => JSON.stringify([...objects].filter(q => q[1].p !== 'plan')), was = [all(), coins, JSON.stringify(stash)];
    planCode('order'); const say = l => { WRITE(l); const g = RUN(); const row = planGot && planGot.L && !planGot.cut ? (planLight(), !!document.querySelector('#programEl .pl-bad')) : null; return [g && g.why, planLine().k, row, document.querySelector('#fsGoal .fs-sub') ? (fsSync(), document.querySelector('#fsGoal .fs-sub').textContent) : '']; };
    out.empty = say([]); out.none = say([B('move')]); out.endless = say([B('forever', { body: [B('build', { opt: 'roof' }), B('turnR')] })]); out.far = say([B('repeat', { n: 99, body: [B('move')] })]);
    out.short = say([B('build', { opt: 'roof' })]); out.out = say([B('turnL'), B('move'), B('build', { opt: 'roof' })]);
    const bad = JSON.parse(JSON.stringify(H)); bad[7].opt = 'window'; WRITE(bad); const g = RUN(); planLight(); const lit = document.querySelector('#programEl .pl-bad');
    out.wrong = [g.why, g.want, g.L.id, lit && +lit.dataset.uid === siteBot.program[7].uid, planWhyText(g)]; out.tried = TRIED();
    /* ■ half way is no mistake */
    WRITE(H); planRun(siteBot); for (let i = 0; i < 6; i++) tickRobot(siteBot); stopRobot(siteBot); planRan = false; planOver(siteBot, false); out.cut = [planGot.cut, planLine().k];
    const s = buildSave(); out.saved = [s.objects.concat((s.rim || []).map(q => q.slice(1))).filter(q => q[1] && q[1].p === 'plan').length, (s.player.plans.order.prog || []).length];
    $('editor').classList.remove('open'); planLeave(); out.same = [all() === was[0], coins === was[1], JSON.stringify(stash) === was[2], TRIED()]; out.kept = (o.prog || []).length; return out;
  });
  ck('nothing yet, nothing built, no end, too far: each is said in its own words', E.empty[0] === 'empty' && E.none[0] === 'none' && E.endless[0] === 'endless' && E.far[0] === 'far' && new Set([E.empty, E.none, E.endless, E.far].map(q => q[3])).size === 4, E);
  ck('a piece missing, one outside, one that is another', E.short[0] === 'short' && E.out[0] === 'out' && E.wrong[0] === 'wrong' && E.wrong[1] === 'door' && E.wrong[2] === 'window' && /Door/.test(E.wrong[4]) && /Window/.test(E.wrong[4]), E);
  ck('…the block that did it is lit', E.wrong[3] === true && E.out[2] === true, [E.wrong, E.out]);
  ck('stopped by hand is no mistake', E.cut[0] === 1 && E.cut[1] === 'idle', E.cut);
  ck('what is only tried out is on the grass and never in the save; the program is', E.tried > 0 && E.saved[0] === 0 && E.saved[1] === 10, E);
  ck('…and when the page is closed the grass, the coins and the bank are as they were', E.same[0] && E.same[1] && E.same[2] && E.same[3] === 0 && E.kept === 10, [E.same, E.kept]);

  say('it is right');
  const G = await pg.evaluate(() => {
    const out = {}; coins = 500; stash = { wood: 3, stone: 0, iron: 0, crystal: 0, water: 0 }; const P = planState(), n = P.n, m = P.built.length;
    PUT(3); const o = P.order, D = CC_PLANS.draw(o), bill = planBill(D.cells), pay = planReward(o, 0), t = { x: o.x, y: o.y };
    /* somebody who did it in one block more: no bonus */
    planEnter('order'); ANSWER(siteBot); siteBot.program.push({ t: 'turnR', uid: uid() }); planEdited(siteBot); RUN(); const w = DONE(), short = planWorth(planShort.call(null, bill));
    out.pay = { got: w.got, want: pay.coins - planWorth(Object.fromEntries(Object.entries(bill).map(([k, v]) => [k, Math.max(0, v - (k === 'wood' ? 3 : 0))]))), extra: w.extra, coins, bank: stash.wood };
    out.stands = D.cells.every(c => { const q = objects.get(key(t.x + c[0], t.y + c[1])); return q && q.type === 'decor' && q.deco === c[2] && !q.p; }) && P.built.length === m + 1 && P.n === n + 1;
    updateHud(); out.next = !!P.order && P.order.k !== 'house';
    PUT(2); planEnter('order'); ANSWER(siteBot); RUN(); const w2 = DONE(); out.extra = [w2.extra, w2.size, w2.par];
    /* an empty bank never makes one a loss */
    out.loss = CC_PLANS.LIST.map((q, i) => [i, planReward(q, 0).coins - planWorth(planBill(CC_PLANS.draw(q).cells))]).filter(q => q[1] < 10);
    return out;
  });
  ck('paid out of the bank first, the rest out of the reward', G.pay.got === G.pay.want && G.pay.got > 0 && G.pay.extra === 0 && G.pay.coins === 500 + G.pay.got && G.pay.bank === 0, G.pay);
  ck('…it stands, and the next one is ordered', G.stands && G.next, G);
  ck('as short as the one it was drawn with pays more', G.extra[0] > 0 && G.extra[1] === G.extra[2], G.extra);
  ck('no order is ever a loss, whatever the bank has', !G.loss.length, G.loss);

  say('what was built is one block');
  const S = await pg.evaluate(() => {
    const out = {}, P = planState(); PUT(6); planCode('order'); renderPalette(); const T = [...document.querySelectorAll('#palette .pblk[data-b]')].map(e => e.textContent.trim()); out.tiles = T;
    WRITE([B('repeat', { n: 3, body: [] })]); renderProgram(); const house = P.lib.find(L => L.k === 'house');
    wedPickAt(siteBot.program[0].uid, 'body', 0, null); out.used = planUse(house); wedPickClose();
    const r = siteBot, loop = r.program[0]; loop.body.push({ t: 'turnR', uid: uid() }, { t: 'move', uid: uid() }, { t: 'turnR', uid: uid() }, { t: 'repeat', n: 4, uid: uid(), body: [{ t: 'move', uid: uid() }] }); planEdited(r); renderProgram();
    out.row = (document.querySelector('#programEl .blk.c-funcs') || {}).textContent; const g = RUN(); out.ok = !!g.ok; out.size = planWon && planWon.size; out.cells = planGot.of; DONE();
    $('editor').classList.remove('open');
    /* in the slots a program calls, and nothing in it depends on the list any more */
    const L = P.lib[P.lib.length - 1]; out.whole = CELLS(planDry(L.prog).cells) === CELLS(CC_PLANS.draw(CC_PLANS.LIST[6]).cells); out.name = planLabel(L); return out;
  });
  ck('the house is a tile of the next palette, and a street of three is seven blocks', S.used && S.ok && S.size === 7 && S.cells >= 18 && S.tiles.some(t => /house/i.test(t)), S);
  ck('…two houses of one person are told apart', new Set(S.tiles).size === S.tiles.length, S.tiles);
  ck('…with its name on the row, and what it lays kept whole', /house/i.test(S.row) && S.whole && /Street/.test(S.name), S);

  say('💡 three hints, each asked for');
  const H = await pg.evaluate(async () => {
    const out = []; OPENALL(); const W = ms => new Promise(r => setTimeout(r, ms));
    for (const i of [0, 3, 6, 17, 40, 90, 222, 312]) { PUT(i); planCode('order'); const o = planState().order; planHint(); const n = [document.querySelectorAll('.pl-hint p').length];
      for (let k = 0; k < 3 && document.querySelector('.pl-more'); k++) { document.querySelector('.pl-more').click(); await W(20); n.push(document.querySelectorAll('.pl-hint p').length); }
      out.push({ i, n: n.join(), hint: o.hint, read: document.querySelectorAll('.pl-read .blk').length, size: countBlocks(CC_PLANS.prog(o).main || CC_PLANS.prog(o)), prog: (o.prog || []).length, off: [...document.querySelectorAll('.pl-read button')].every(b => b.disabled) }); wedPickClose(); $('editor').classList.remove('open'); planLeave(); }
    return out;
  });
  ck('the way, what comes again, and the whole program to read; none of it is written for the player', H.every(q => q.hint === 3 && q.read >= Math.min(q.size, 3) && q.off && !q.prog && /^1(,2)?,3$|^1,2$/.test(q.n)), H);

  say('an idea of the player\'s own');
  const I = await pg.evaluate(() => {
    const out = {}, P = planState(); coins = 0; stash = { wood: 0, stone: 0, iron: 0, crystal: 0, water: 0 }; const s = planOwnSpot(); planOwn(s.x, s.y, null); planCode('own'); renderPalette();
    out.pieces = planPieces().length; WRITE([B('repeat', { n: 3, body: [B('build', { opt: 'lamp' }), B('move')] })]); out.seen = planView('own').cells.length; RUN(); fsSync(); const k = document.querySelector('#fsGoal .pl-keep');
    out.poor = [planLine().k, k && k.disabled, planOwnBill().ok, planOwnKeep('Lights'), TRIED()]; coins = 500; fsSig = ''; fsSync(); const n = P.built.length, L = planOwnKeep('Lights'); out.kept = [L && planLabel(L), P.built.length - n, coins < 500, TRIED(), !P.own]; DONE(); $('editor').classList.remove('open');
    /* moved, put into the album, put up again, and pulled out by hand */
    const b2 = P.built[P.built.length - 1], page = planPage(b2.l), D = planCells(page).cells, to = planFind(D, [[0, 0]], null, 'own'), purse = () => JSON.stringify([coins, stash]), c0 = purse();
    const there = () => D.filter(c => { const q = objects.get(key(to.x + c[0], to.y + c[1])); return q && q.type === 'decor' && q.deco === c[2] && !q.p; }).length;
    planCarry(b2, to.x, to.y); out.moved = there() === 3 && !objects.has(key(s.x, s.y));
    planDown(b2); out.down = [P.built.length === n, there() === 0, purse() === c0, !!planLib(b2.l), P.album.includes(page)];
    planUp(page, to.x, to.y); const b3 = P.built[P.built.length - 1]; out.up = [there() === 3, b3.l === page.id, b3.m === 1, purse() === c0, P.album.filter(A => A.id === page.id).length === 1];
    for (const c of D) buildTap(to.x + c[0], to.y + c[1]); out.bare = [there() === 0, P.built.length === n, purse() === c0];
    /* one that was paid for gives its materials back when it is pulled out, as any piece does */
    const q = planFind(D, [[0, 0]], null, 'own'); planStay(D, q.x, q.y); planStands(page, q.x, q.y); buildTap(q.x + D[0][0], q.y + D[0][1]); out.paid = [purse() !== c0, P.built.length === n + 1]; planDown(P.built[P.built.length - 1]); CALM(); return out;
  });
  ck('every piece there is, and what the program lays is on the grass while it is written', I.pieces === 31 && I.seen === 3, I);
  ck('it stays when the player says so and has what it takes', I.poor[0] === 'keep' && I.poor[1] === true && !I.poor[2] && I.poor[3] === null && I.poor[4] === 3 && I.kept[0] === 'Lights' && I.kept[1] === 1 && I.kept[2] && I.kept[3] === 0 && I.kept[4], I);
  ck('a building can be moved, and put into the album: its block stays, and its page', I.moved && I.down.every(Boolean), I);
  ck('…out of there it is whole again, for nothing, and pulled out by hand it gives nothing', I.up.every(Boolean) && I.bare.every(Boolean) && I.paid.every(Boolean), I);

  say('blocks from one place to another');
  const C = await pg.evaluate(() => {
    const out = {}, P = planState(), show = l => (l || []).map(b => b.t + (b.opt ? ':' + b.opt : '') + (b.body ? '(' + show(b.body) + ')' : '')).join(','), house = P.lib.find(L => L.k === 'house');
    PUT(6); planEnter('order'); WRITE([B('repeat', { n: 3, body: [B('move')] })]); siteBot.program[0].body.push({ t: 'call', uid: uid(), fn: planSlot(siteBot, house), args: [], outs: [] }); planEdited(siteBot);
    const clip = planTake(siteBot, siteBot.program); planLeave(); const s = planOwnSpot(); planOwn(s.x, s.y, null); planEnter('own'); siteBot.program = planGive(siteBot, JSON.parse(JSON.stringify(clip))); reUid(siteBot.program); planEdited(siteBot); out.site = [show(siteBot.program), planDry(planPack(siteBot)).cells.length];
    siteBot.program = planGive(siteBot, [B('chop'), B('goNear', { opt: 'tree' }), B('if', { cond: 'treeAhead', body: [B('move'), B('chop')], els: [] }), B('build', { opt: 'bridge' })]); out.gather = [show(siteBot.program), isPiece(siteBot.program[1].opt), typeof siteBot.program[0].cond]; planOwnStop();
    out.world = show(planGive(robots[0], JSON.parse(JSON.stringify(clip)))); return out;
  });
  ck('a house in a copied loop goes along to another site', /^repeat\(move,call\)$/.test(C.site[0]) && C.site[1] > 6, C);
  ck('…and what has no use where it arrives stays behind', C.gather[0].startsWith('if(move),build:') && C.gather[1] && C.gather[2] === 'object' && C.world === 'repeat(move)', C);

  say('a night, a level, another world');
  const T = await pg.evaluate(async () => {
    const out = {}; PUT(7); planCode('order'); ANSWER(siteBot); planRun(siteBot); for (let i = 0; i < 9; i++) tickRobot(siteBot); out.tried = TRIED(); const s = JSON.stringify(buildSave());
    robots[0].program = [{ t: 'forever', uid: uid(), body: [{ t: 'goNear', uid: uid(), opt: 'tree' }, { t: 'chop', uid: uid() }] }]; startRobot(robots[0]);
    out.went = nightCheck(3 * 3600000, Date.now() - 3 * 3600000); for (let i = 0; i < 200 && nightOn; i++) await new Promise(r => setTimeout(r, 50)); out.night = [TRIED(), !!siteBot, $('editor').classList.contains('open'), (planState().order.prog || []).length]; stopRobot(robots[0]); CALM(); navHome();
    planCode('order'); mgEnter(PUZZLE_PACKS[0].stages[0]); planTick(); out.level = [!!siteBot, R() === mgRobot]; mgExit(false); CALM(); navHome();
    planCode('order'); applySave(JSON.parse(s)); out.load = [!!siteBot, TRIED(), saveLost.length, planState().order.k, planState().built.length > 0, planState().built.every(b => { const L = planLib(b.l), c = planCells(L).cells[0], g = planBuiltAt(b.x + c[0], b.y + c[1]); return g && g.b === b; })]; $('editor').classList.remove('open'); return out;
  });
  ck('a night closes the site before it is counted, and keeps its program', T.went === true && T.tried > 0 && T.night[0] === 0 && !T.night[1] && !T.night[2] && T.night[3] > 0, T);
  ck('so does a level', !T.level[0] && T.level[1], T.level);
  ck('a save opens with its order, its buildings, and nothing that was only tried', !T.load[0] && T.load[1] === 0 && T.load[2] === 0 && T.load[3] === 'fort' && T.load[4] && T.load[5], T.load);
  await quiet(pg, errs, ck);
}

/* ---------------- 3. the grass ---------------- */
async function ground(b) {
  const { say, ck } = walk(); const { pg, errs } = await open(b, { n: 6 });
  /* one order after another, each built where it lies; `f` looks at it first. As the game does it: the oldest of more than ten goes */
  await pg.evaluate(() => { window.LAY = async (n, f) => { const P = planState(), out = { n: 0, bad: [], most: 0 }; if (!P.order) planNew();
    for (let k = 0; k < n; k++) { const o = P.order, D = CC_PLANS.draw(o); if (o.x < 0) { out.bad.push([k, 'no room for ' + o.i, D.w, D.h]); break; } if (!CC_PLANS.locks(o).every(lockOpen)) out.bad.push([k, 'a lock']); if (f) f(o, D, out);
      planStay(D.cells, o.x, o.y); planStands(planShelf({ k: o.k, w: o.w }, planProg(CC_PLANS.prog(o)), o.i >= 0 ? { i: o.i } : { s: o.s, p: o.p }), o.x, o.y); if (o.i >= 0) P.done.push(o.i); else P.more.push(CC_PLANS.idOf(o)); P.forms.push(CC_PLANS.formOf(o)); if (P.forms.length > PLAN_KEEP.forms) P.forms.shift();
      P.n++; P.order = null; planTurn(); const t = performance.now(); planNew(); out.most = Math.max(out.most, Math.round(performance.now() - t)); out.n++; if (k % 5 === 0) await new Promise(r => setTimeout(r, 0)); }
    return out; }; });
  say('ten new worlds, the first thirty orders in each');
  const G = await pg.evaluate(async () => {
    const out = []; OPENALL();
    for (let s = 1, n = 0; n < 10 && s < 60; s++) {
      WORLD(s * 7919 + 13); if (!worldFits()) continue; n++; TOWN(n % 2 ? 6 : 3); const P = planState(), row = { seed, far: [], most: 0 }; P.hi = 2;
      const r = await LAY(30, (o, D, out) => { const lift = new Set();
        for (const c of D.cells) { const at = key(o.x + c[0], o.y + c[1]), q = objects.get(at); lift.add(liftOf(o.x + c[0], o.y + c[1])); if (terrain[at] === T_WATER || (q && !PLAN_SOFT[q.type])) out.bad.push('on ' + (q ? q.type : 'water')); }
        if (lift.size > 1) out.bad.push('over a step'); row.far.push(Math.round(Math.hypot(o.x + D.w / 2 - homePos.x || o.x - homePos.x, o.y - homePos.y))); });
      const seen = townWalk({ own: new Set() }, null).seen; for (const q of townMains()) if (!seen[key(q.x, q.y + 1)]) r.bad.push('door of ' + q.o.id); if (!seen[key(homePos.x, homePos.y + 1)]) r.bad.push('home');
      /* every piece on the map is one of the ten's */
      const mine = P.built.reduce((a, b) => a + planCells(planPage(b.l)).cells.length, 0), all = [...objects.values()].filter(o => o.type === 'decor').length;
      out.push(Object.assign(row, { n: r.n, bad: r.bad.slice(0, 5), up: P.built.length, last: P.built.map(b => planPage(b.l)).every((A, i) => A === P.album[P.album.length - 10 + i]), stray: all - mine, album: P.album.length, w: P.lib.length }));
    }
    return out;
  });
  ck('each finds a place: dry, level, on nothing that stands', G.length === 10 && G.every(r => r.n === 30 && !r.bad.length), G.filter(r => r.bad.length || r.n < 30));
  ck('…and the first ten of them by the house', G.every(r => { const l = r.far.slice(0, 10); return l.every(d => d <= 40) && l.reduce((a, d) => a + d, 0) <= 200; }), G.map(r => r.far.slice(0, 10)));
  ck('the last ten stand and nothing else does; all thirty are in the album, and blocks', G.every(r => r.up === 10 && r.last && r.stray === 0 && r.album === 30 && r.w === 30), G.map(r => [r.up, r.last, r.stray, r.album, r.w]));

  say('and there always is a place for the next');
  /* two worlds that ran out of small drawings: from order 262 and 281 on the biggest went round with no place for any of them */
  const F = await pg.evaluate(async () => {
    const out = [];
    for (const s of [222, 3333]) { WORLD(s); TOWN(6); for (const k of ['vars', 'funcs', 'calc', 'andor', 'brk', 'lists']) unlocks[k] = false; const P = planState(); P.hi = 2; const size = i => planCellsOf(i), L = CC_PLANS.LIST.map((q, i) => i).filter(planMay).concat(CC_PLANS.LIST.map((q, i) => i).filter(i => (CC_PLANS.LIST[i].s.match(/\{\w+\}/) || []).length && CC_PLANS.locks(CC_PLANS.LIST[i]).every(lockOpen)));
      const all = [...new Set(L)].sort((a, b) => size(b) - size(a)); P.done = all.slice(28); P.skip = all.slice(0, 28); P.order = null; planNew();
      const r = await LAY(26); const w = P.order; planSkip(); out.push(Object.assign(r, { up: P.built.length, made: P.more.length, other: P.order.x >= 0 && CC_PLANS.idOf(P.order) !== CC_PLANS.idOf(w), fresh: P.order.i < 0 })); }
    OPENALL(); return out;
    function planCellsOf(i) { const n = planSizeOf(CC_PLANS.draw(CC_PLANS.LIST[i]).cells); return n[0] * n[1]; }
  });
  ck('with only the biggest of the list left it makes up others, of blocks the player has', F.every(r => r.n === 26 && !r.bad.length && r.up === 10 && r.made > 0), F);
  ck('…and "Another drawing" is one nobody has seen', F.every(r => r.other && r.fresh), F);

  say('the player fills the grass by hand');
  const M = await pg.evaluate(async () => {
    WORLD(406650536); TOWN(6); OPENALL(); const P = planState(); P.hi = 2; await LAY(3); const mine = P.album[0], D = planCells(planPage(P.album[2].id)).cells; let n = 0;
    for (let k = 0; k < 400; k++) { const p = planFind(D, [[0, 0]], null, 'page'); if (!p) break; planUp(P.album[2], p.x, p.y); n++; if (k % 10 === 0) await new Promise(r => setTimeout(r, 0)); }
    /* the biggest there is has no place now */
    const o = P.order, big = CC_PLANS.LIST.map((q, i) => [i, planSizeOf(CC_PLANS.draw(q).cells)]).sort((a, b) => b[1][0] * b[1][1] - a[1][0] * a[1][1])[0][0], q = CC_PLANS.LIST[big]; Object.assign(o, { i: big, s: q.s, p: q.p, k: q.k, prog: null }); planPut(); const full = o.x < 0, had = P.built.length, orders = planOrders().length;
    villageCardOpen('plan:order'); const btn = document.querySelector('#vilCard [data-act=old]'), txt = btn && btn.textContent, old = planWay(o), name = planThe(planPage(old.l)); btn.click(); const said = [...document.querySelectorAll('.toast')].map(e => e.textContent).join('|'); villageCardClose(); CALM();
    /* …and the next one the game picks is one there is room for, or it says so */
    P.order = null; planNew(); return { n, full, had, gone: had - P.built.length, orders, txt, name, first: planOrders().length < orders || !!old.m, said, next: P.order.x >= 0 || !!planWay(P.order) };
  });
  ck('that fills up, and then the card names one that could go into the album', M.full && M.txt.includes(M.name) && M.gone === 1 && M.said.includes(M.name) && M.next, M);

  say('a town in view');
  const V = await pg.evaluate(async () => {
    const T = TILE, one = (f, id, x, y) => { const c = document.createElement('canvas'); c.width = c.height = T * 3; const g = c.getContext('2d', { willReadFrequently: true }); g.translate(-(x - 1) * T, -(y - 1) * T); f(g, id, x, y); return g.getImageData(0, 0, T * 3, T * 3).data; };
    const keep = objects, out = {}; objects = new Map(); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) objects.set(key(40 + i, 40 + j), { type: 'decor', deco: 'wall' });
    try { for (const id of ['wall', 'roof', 'door', 'fence', 'path', 'bush', 'awning', 'rug', 'lamp', 'bench']) { objects.set(key(40, 40), { type: 'decor', deco: id }); const a = one((g, i, x, y) => CC_DECOR.draw(g, i, x, y, 0), id, 40, 40), z = one((g, i, x, y) => CC_DECOR.put(g, i, x, y, 0, 1), id, 40, 40); let d = 0, n = 0; for (let k = 0; k < a.length; k += 4) { if (!a[k + 3] && !z[k + 3]) continue; n++; d += (Math.abs(a[k] - z[k]) + Math.abs(a[k + 1] - z[k + 1]) + Math.abs(a[k + 2] - z[k + 2]) + Math.abs(a[k + 3] - z[k + 3])) / 4; } out[id] = +(d / Math.max(1, n)).toFixed(1); } } finally { objects = keep; }
    return out;
  });
  ck('a piece drawn from its kept picture looks as it does when it is painted', Object.values(V).every(d => d < 14), V);
  await quiet(pg, errs, ck);
}

/* ---------------- 4. taps, and nothing but taps ---------------- */
async function taps(b, he) {
  const { say, ck } = walk(); const { pg, errs } = await open(b, { he, w: he ? 390 : 440, h: he ? 844 : 956 });
  const L = he ? 'Hebrew' : 'English';
  say(L + ': from the bar in the world to the first building');
  const at = f => pg.evaluate(f), shape = () => at(() => { const f = l => l.map(b => b.t + (b.opt ? ':' + b.opt : '') + (b.n ? b.n : '') + (b.body ? '(' + f(b.body) + ')' : '')).join(' '); return siteBot ? f(siteBot.program) : null; });
  const tap = async (s, ms) => { const l = pg.locator(s).first(); await l.waitFor({ state: 'visible' }); await l.scrollIntoViewIfNeeded(); await l.tap(); await wait(ms || 420); };
  const line = () => at(() => { const e = document.querySelector('#fsGoal'); return e && !e.hidden ? e.innerText.replace(/\s+/g, ' ').trim() : ''; });
  /* the blocks the strip says are missing, one after another, by its own chips */
  const chips = async () => { for (let i = 0; i < 9; i++) { const t = await at(() => { const e = document.querySelector('#fsGoal .fs-r .fs-b'); if (!e) return null; const it = planLine().need[0]; return it.t; }); if (!t) return i;
    await tap('#fsGoal .fs-r .fs-b'); await tap('#palette .pblk[data-t=' + t + ']'); if (await at(() => wedPickIsOpen())) await at(() => { const S = planState().order, used = []; planWalk(siteBot.program, b => { if (b.t === 'build') used.push(b.opt); }); return 0; }); if (await at(() => wedPickIsOpen() && wedMode === 'piece')) { const want = await at(() => { const need = planNeeds(planState().order, siteBot).find(x => x.t === 'build' && !x.ok); const b = []; planWalk(siteBot.program, q => { if (q.t === 'build') b.push(q); }); return need ? need.opt : b[b.length - 1].opt; }); await tap('#wedGrid .wtile[data-v=' + want + ']'); } } return 99; };
  await at(() => { updateHud(); CALM(); }); await wait(300);
  const bar = await at(() => ({ t: $('journey').innerText, on: getComputedStyle($('journey')).display !== 'none' }));
  ck('the bar says who ordered what', bar.on && (he ? /הזמי/ : /ordered a flower bed/).test(bar.t), bar);
  await tap('#journey .j-btn', 700);
  const card = await at(() => ({ on: villageCardIsOpen(), t: $('vilCard').innerText.replace(/\s+/g, ' ') }));
  ck('…its card what it takes and what it pays', card.on && /5/.test(card.t) && /3/.test(card.t), card);
  await tap('#vilCard [data-act=code]', 900);
  const ed = await at(() => ({ site: !!siteBot, open: $('editor').classList.contains('open'), tab: document.querySelector('#tabs button.on,#tabs button.active') ? 1 : 0, pal: (renderPalette(), [...document.querySelectorAll('#palette .pblk')].map(e => e.dataset.t || e.dataset.b)), rob: robots.length }));
  ck('one tap more and the program of its site is open, with five blocks to choose from', ed.site && ed.open && ed.pal.join() === 'build,move,turnL,turnR,repeat' && ed.rob === 1, ed);
  const n = await chips(); const p1 = await shape();
  ck('the strip leads to the three blocks it takes', n === 3 && p1 === 'repeat3(build:flower move)', [n, p1]);
  await tap('#runBtn', 300); await pg.waitForFunction(() => siteBot && !siteBot.running && planGot, null, { timeout: 15000 }); await wait(200);
  const miss = await line();
  ck('too few of them: it says how many are missing, and nothing is lost', (he ? /2/ : /2 pieces are still missing/).test(miss) && await at(() => coins === 500 && planState().built.length === 0), miss);
  await tap('#programEl .blk [data-p=inc]'); await tap('#programEl .blk [data-p=inc]');
  ck('＋ ＋ makes it five', await shape() === 'repeat5(build:flower move)', await shape());
  await tap('#runBtn', 300); await pg.waitForSelector('#ccCele .cc-cta', { timeout: 20000 }); await wait(700);
  const won = await at(() => ({ t: $('ccCele').innerText.replace(/\s+/g, ' '), n: planState().built.length, coins, sheet: $('editor').classList.contains('open') }));
  ck('it stands: a thank you, the coins, and the block it has become', won.n === 1 && won.coins > 500 && !won.sheet && (he ? /ערוגת פרחים/ : /flower bed/i).test(won.t), won);
  await tap('#ccCele .cc-cta', 1100);
  const next = await at(() => ({ card: villageCardIsOpen(), i: planState().order && planState().order.i, t: $('vilCard').innerText.replace(/\s+/g, ' '), bot: !!siteBot, real: robots.length }));
  ck('"Next drawing" shows the next one, and the robot is back at its own work', next.card && next.i === 1 && !next.bot && next.real === 1, next);

  say(L + ': the second one');
  await tap('#vilCard [data-act=code]', 900); await chips(); const p2 = await shape();
  ck('two kinds of piece: each Build asks which', /build:bush/.test(p2) && /build:flower/.test(p2), p2);
  /* the player's own part: a step after the second piece, and four times round */
  await at(() => { const b = siteBot.program[0].body; return b.map(x => x.t).join(); });
  await at(() => { const L = siteBot.program[0]; const m = { bush: null, flower: null }; L.body.forEach(b => { if (b.t === 'build') m[b.opt] = b; }); L.n = 4; L.body = [m.bush, L.body.find(b => b.t === 'move'), m.flower, { t: 'move', uid: uid() }]; programChanged(); }); await wait(300);
  await tap('#runBtn', 300); await pg.waitForSelector('#ccCele .cc-cta', { timeout: 20000 }); await wait(600);
  ck('…and it stands too', await at(() => planState().built.length === 2 && planState().n === 2));
  await tap('#ccCele .cc-alt', 900);
  ck('"Back to the world" is the world, with the third on the bar', await at(() => !siteBot && !document.querySelector('.sheet.open') && planState().order.i === 2 && !$('ccCele')));

  say(L + ': a building that stands');
  const spot = await at(() => { const b = planState().built[0]; follow = false; cam.scale = 1; cam.x = (b.x + 2.5) * TILE; cam.y = (b.y + 1) * TILE; return 0; }); await wait(400);
  const xy = await at(() => { const b = planState().built[0]; const X = (b.x + 2.5) * TILE, Y = (b.y + .5) * TILE - liftOf(b.x + 2, b.y); return [(X - cam.x) * cam.scale + VW / 2, (Y - cam.y) * cam.scale + VH / 2]; });
  await pg.touchscreen.tap(xy[0], xy[1]); await wait(700);
  const own = await at(() => ({ on: villageCardIsOpen(), a: [...document.querySelectorAll('#vilCard [data-act]')].map(e => e.dataset.act) }));
  ck('a tap on it opens its card: build another, move it, to the album', own.on && own.a.filter(a => a !== 'x').join() === 'again,move,down', [own, xy]);
  await tap('#vilCard [data-act=down]', 500);
  const gone = await at(() => ({ n: planState().built.length, t: [...document.querySelectorAll('.toast')].map(e => e.textContent).join('|') }));
  ck('…and there it goes, and it is said where to', gone.n === 1 && (he ? /באלבום/ : /Noa's flower bed is in your album now/).test(gone.t), gone);

  say(L + ': the album');
  await wait(900); await at(() => CALM()); await tap('#tabbar .tb[data-tab=me]', 700); const tile = await at(() => { const l = [...document.querySelectorAll('#hub .hub-tile')], i = l.findIndex(b => (he => he ? /אלבום/ : /Album/)(lang === 'he').test(b.innerText)); if (i >= 0) l[i].id = 'ALBUM'; return i; });
  await tap('#ALBUM', 900);
  const alb = await at(() => ({ page: $('projects').dataset.page, h: [...document.querySelectorAll('.alb-sec h4')].map(e => e.textContent), n: [...document.querySelectorAll('.alb-grid')].map(g => g.querySelectorAll('.alb-ph').length), t: [...document.querySelectorAll('.alb-f')].map(e => e.innerText.replace(/\s+/g, ' ').trim()), drawn: [...document.querySelectorAll('.alb-pic')].map(c => { if (!c.done || !c.width) return 0; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 400) s.add((d[i] >> 3) + ',' + (d[i + 1] >> 3) + ',' + (d[i + 2] >> 3)); return s.size; }) }));
  ck('on the Me tab: a photo of each, what stands and what is only here', tile === 1 && alb.page === 'album' && alb.h.length === 2 && alb.n.join() === '1,1' && alb.drawn.every(n => n > 40) && (he ? /תום/ : /for Tom/).test(alb.t[0]) && (he ? /נועה/ : /for Noa/).test(alb.t[1]), [tile, alb]);
  await tap('.alb-grid >> nth=1 >> .alb-f', 700);
  const back = await at(() => { const d = document.querySelector('.alb-ph.on'), b = d && d.querySelector('.alb-b'), r = b && b.getBoundingClientRect(); return b && { t: b.innerText.replace(/\s+/g, ' ').trim(), hit: b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height - 30)), exp: d.querySelector('.alb-f').getAttribute('aria-expanded'), one: b.querySelectorAll('button').length }; });
  ck('a tap turns it over: how many blocks, when, and one button', !!back && back.hit && back.exp === 'true' && back.one === 1 && (he ? /3 בלוקים/ : /3 blocks/).test(back.t), back);
  await tap('.alb-ph.on .alb-b button', 900);
  const put = await at(() => ({ on: townPlacing(), sheet: !!document.querySelector('.sheet.open'), no: $('townCard').classList.contains('no') })); await tap('#tcNo', 700);
  ck('"Put it back" asks where, and Cancel is the album again', put.on && !put.sheet && !put.no && await at(() => $('projects').classList.contains('open') && $('projects').dataset.page === 'album' && planState().built.length === 1), put);
  await tap('.alb-grid >> nth=1 >> .alb-f', 700); await tap('.alb-ph.on .alb-b button', 900); await tap('#tcGo', 700);
  ck('…or it stands again, whole, and is the player\'s own to keep', await at(() => { const P = planState(), b = P.built[1]; return P.built.length === 2 && b.m === 1 && planBuiltAt(b.x, b.y).b === b && planOrders().length === 1 && coins >= 500; }));
  await at(() => CALM()); await tap('#tabbar .tb[data-tab=me]', 700); await at(() => { const l = [...document.querySelectorAll('#hub .hub-tile')]; l[1].click(); }); await wait(700); await tap('.alb-grid .alb-ph:nth-child(2) .alb-f', 700); await tap('.alb-ph.on .alb-b button', 900);
  ck('"Show me" goes to where it stands, with its card', await at(() => villageCardIsOpen() && planPage(planState().built[+vcI.slice(5)].l).w === 0 && !document.querySelector('.sheet.open')), await at(() => [vcI, villageCardIsOpen()]));
  await quiet(pg, errs, ck);
}

/* ---------------- 5. room for the program ---------------- */
async function pages(b) {
  const { say, ck } = walk();
  say('how much of the program is seen, and all of the drawing');
  const one = async (w, h, he, notch, least) => {
    const { pg, errs } = await open(b, { w, h, he, n: 6 });
    if (notch) await pg.addStyleTag({ content: ':root{--sat:47px !important;--sab:34px !important}' });
    await pg.evaluate(() => { OPENALL(); planState().hi = 2; planState().n = 5; while (robots.length < 4) robots.push(makeRobot(homePos.x - 2 + robots.length, homePos.y + 2, null, ['robo', 'timber', 'rocky', 'tipi'][robots.length])); updateChips(); });
    /* until the camera has come to rest, however slow the machine is */
    const still = async () => { await wait(500); for (let n = 0, was = ''; n < 40; n++) { const c = await pg.evaluate(() => [cam.x, cam.y, cam.scale * 900].map(v => v.toFixed(0)).join()); if (c === was) return; was = c; await wait(150); } };
    const out = [];
    for (const i of [3, 6, 13, 74, 222, 250]) {
      await pg.evaluate(i => { $('editor').classList.remove('open'); PUT(i); planCode('order'); ANSWER(siteBot); programChanged(); }, i); await still();
      out.push(await pg.evaluate(i => {
        const e = $('programEl'), q = e.getBoundingClientRect(); let top = q.top, bot = q.bottom; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const r = p.getBoundingClientRect(); if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowY)) { top = Math.max(top, r.top); bot = Math.min(bot, r.bottom); } }
        const run = $('runBtn').getBoundingClientRect(); bot = Math.min(bot, run.top); const L = [...e.querySelectorAll('.blk')].map(x => x.getBoundingClientRect()), V = planView('order'), s = planStrip(-1), y = Y => (Y - cam.y) * cam.scale + VH / 2, x = X => (X - cam.x) * cam.scale + VW / 2;
        const lift = liftOf(V.x, V.y); return { i, all: L.length, seen: L.reduce((n, r) => n + Math.max(0, Math.floor((Math.min(r.bottom, bot + 1) - Math.max(r.top, top - 1) + 1) / 38)), 0), run: run.bottom <= innerHeight + 1 && run.top > 0, wide: document.documentElement.scrollWidth <= innerWidth + 1,
          up: Math.round(y((V.y + V.box[1]) * TILE - lift) - s.top), low: Math.round(s.bot - y((V.y + V.box[3] + 1) * TILE - lift)), left: Math.round(x((V.x + V.box[0]) * TILE)), right: Math.round(innerWidth - x((V.x + V.box[2] + 1) * TILE)), z: +cam.scale.toFixed(2) };
      }, i));
    }
    const name = w + 'x' + h + (he ? ' he' : '') + (notch ? ' notch' : '');
    ck(name + ': ' + least + ' lines of every program at the least, and ▶', out.every(q => q.seen >= Math.min(q.all, least) && q.run && q.wide), out.map(q => [q.i, q.seen + '/' + q.all, q.run, q.wide]));
    ck('…with the whole drawing over it', out.every(q => q.up >= -10 && q.low >= -12 && q.left >= -2 && q.right >= -2), out);
    await quiet(pg, errs, ck);
  };
  await Promise.all([one(440, 956, true, false, 5), one(390, 664, false, false, 3)]); await Promise.all([one(360, 640, true, false, 3), one(390, 844, false, true, 3)]);
}

/* ---------------- 6. ten at a time ---------------- */
async function album(b) {
  const { say, ck } = walk(); const { pg, errs } = await open(b, { w: 440, h: 956, n: 6 });
  const at = (f, a) => pg.evaluate(f, a);
  await at(() => { planState().hi = 2; coins = 500; window.NEXT = () => { if (!planState().order) planNew(); planEnter('order'); ANSWER(siteBot); const g = RUN(); return !!(g && g.ok); }; });
  const card = async () => { await pg.waitForSelector('#ccCele .cc-cta', { timeout: 15000 }); await wait(300); return at(() => { const r = document.querySelector('#ccCele .pl-room'), i = r && r.querySelector('img'); return { t: $('ccCele').innerText.replace(/\s+/g, ' '), room: !!r, pic: !!i && i.complete && i.naturalWidth > 40, block: !!document.querySelector('#ccCele .pl-bl'), built: planState().built.length, orders: planOrders().length }; }); };
  say('the first ten');
  const one = await at(() => { const ok = NEXT(), b = planState().built[0]; window.FIRST = { id: b.l, x: b.x, y: b.y, cells: planCells(planPage(b.l)).cells }; return ok; }); const w1 = await card(); await pg.click('#ccCele .cc-alt'); await wait(400);
  ck('a building is a block, and no word of room', one && w1.block && !w1.room && /one block now/.test(w1.t), w1);
  await at(() => { CALM(); while (planState().n < 9) { NEXT(); DONE(); } NEXT(); }); const w10 = await card(); await pg.click('#ccCele .cc-alt'); await wait(400);
  ck('with the tenth it is said what comes: the oldest makes room, and its photo', w10.room && w10.pic && !w10.block && w10.built === 10 && /Ten stand in the town now/.test(w10.t), w10);
  say('the eleventh');
  await at(() => { CALM(); NEXT(); }); const up = () => at(() => FIRST.cells.filter(c => { const q = objects.get(key(FIRST.x + c[0], FIRST.y + c[1])); return q && q.type === 'decor' && q.deco === c[2]; }).length); const before = await up(); const w11 = await card();
  ck('the oldest stands until the new one does, and then goes', before === 5 && w11.built === 10 && w11.orders === 10 && await up() === 0, [before, w11]);
  ck('…the card says who made room, and that it is in the album', w11.room && w11.pic && /Noa's flower bed made room\. It is in your album now\./.test(w11.t), w11.t);
  ck('…its page and its block are there, and it cost nothing to lose it', await at(() => !!planPage(FIRST.id) && planState().album.some(A => A.id === FIRST.id) && !!planLib(FIRST.id)));
  const fly = await at(() => { document.querySelector('#ccCele .cc-alt').click(); return document.querySelectorAll('.alb-fly').length; }); await wait(1300);
  ck('…and its photo goes to the tab it is behind', fly === 1 && await at(() => !document.querySelector('.alb-fly')), fly);

  say('what the player puts up stays');
  const P1 = await at(() => { CALM(); const P = planState(), A = P.album.find(A => A.id === FIRST.id), c = planCells(A).cells, p = planFind(c, [[0, 0]], null, 'page'); planUp(A, p.x, p.y);
    const s = planOwnSpot(); planOwn(s.x, s.y, null, 'Mine'); planEnter('own'); siteBot.program = [B('build', { opt: 'lamp' })]; reUid(siteBot.program); planEdited(siteBot); planRun(siteBot); for (let i = 0; i < 9; i++) tickRobot(siteBot); planRan = false; planOver(siteBot, true); planOwnKeep('Mine'); DONE();
    for (let i = 0; i < 12; i++) { NEXT(); planTurn(); DONE(); } return { built: P.built.length, orders: planOrders().length, back: P.built.some(b => b.l === FIRST.id && b.m), mine: P.built.some(b => planPage(b.l).nm === 'Mine'), album: P.album.length }; });
  ck('twelve orders later ten of them stand, and with them what came back and an idea of their own', P1.built === 12 && P1.orders === 10 && P1.back && P1.mine && P1.album === 24, P1);

  /* v290 to v296 measured against the world as it was when the card opened, and with ten robots at the trees every place was "in the way" a quarter of a minute later */
  const W1 = await at(async () => { CALM(); navHome(); planPlace(planState().built.length - 1); const x = TP.x, y = TP.y, was = TP.why; let n = 0;
    for (let j = homePos.y - 34; j < homePos.y && n < 12; j += 2) for (let i = homePos.x - 24; i < homePos.x + 24 && n < 12; i += 3) { const k = key(i, j); if (terrain[k] === T_GRASS && !objects.has(k)) { objects.set(k, { type: 'tree', stage: 2 }); n++; } }
    await new Promise(r => setTimeout(r, 450)); townTo(townFx(x + 1), townFy(y)); townTo(townFx(x), townFy(y)); const now = TP.why; townPlaceEnd(true); return { n, was, now }; });
  ck('trees that grow back while a place is chosen shut nobody in', W1.n === 12 && W1.was === '' && W1.now === '', W1);

  say('a town from before there was an album');
  const O = await at(() => { const v = JSON.parse(JSON.stringify(player.plans)), up = v.built.map(b => b.l); delete v.album; v.built.forEach(b => delete b.m); v.lib = v.lib.filter((L, i) => up.includes(L.id) || i % 3 === 0); const n = v.lib.length, P = plansClean(v), same = JSON.stringify(plansClean(JSON.parse(JSON.stringify(P)))) === JSON.stringify(P);
    return { n, done: v.done.length, album: P.album.length, ids: new Set(P.album.map(A => A.id)).size, built: P.built.length === v.built.length, drawn: P.album.every(A => planCells(A).cells.length > 0), had: P.lib.every(L => P.album.some(A => A.id === L.id && planCells(A).cells.length === planDry(L.prog).cells.length)), who: P.album.filter(A => A.w < 0 && A.k).length, same }; });
  ck('what stands and what is a block has its page, and so has every drawing that was built', O.album === O.done + 1 && O.ids === O.album && O.built && O.drawn && O.had && O.who === O.done + 1 - O.n && O.same, O);

  say('a thick album');
  const T = await at(async () => { const W = ms => new Promise(r => setTimeout(r, ms)), P = planState(); for (let i = 0; i < 320; i++) P.album.unshift({ id: 900000 + i, k: CC_PLANS.LIST[i].k, w: i % 24, n: 5, d: 20251103, i }); const t = performance.now(); hubPage('album'); const ms = Math.round(performance.now() - t); await W(900);
    const lit = () => [...document.querySelectorAll('.alb-pic')].filter(c => c.done).length, out = { ms, first: document.querySelectorAll('.alb-ph').length, lit: lit() }; out.most = 0;
    for (let i = 0; i < 90; i++) { const l = $('projList'), was = l.scrollTop; l.scrollTop += 900; await W(60); out.most = Math.max(out.most, lit()); if (l.scrollTop === was && i > 60) break; } out.all = document.querySelectorAll('.alb-ph').length; await W(400); out.end = lit(); out.year = albDay(20251103);
    /* the same photo twice is the same photo */
    const c = document.createElement('canvas'), A = P.album[7]; albPaint(c, A, 120, 90); const a = c.toDataURL(); albPaint(c, A, 120, 90); out.same = a === c.toDataURL(); P.album.splice(0, 320); navHome(); return out; });
  ck('opens with what is on the screen painted, goes on as it is scrolled, and lets go of what is far away', T.first <= 40 && T.lit >= 6 && T.lit <= 14 && T.all === 344 && T.most <= 20 && T.end >= 2, T);
  ck('…a photo is always the same photo, and an old one says its year', T.same && /2025/.test(T.year), T);
  await quiet(pg, errs, ck);
}

const ONLY = process.argv[2];
(async () => {
  const b = await chromium.launch(LAUNCH);
  const lanes = { drawings, rules, ground, en: q => taps(q, false), he: q => taps(q, true), pages, album };
  const run = k => lanes[k](b).catch(e => { fail++; LINES.push(['  ❌ ' + k + ' stopped: ' + (e && e.stack || e)]); });
  const todo = Object.keys(lanes).filter(k => !ONLY || k === ONLY);
  /* the two that tap wait for real time: they have the machine with one that counts */
  await Promise.all(['drawings', 'en', 'he'].filter(k => todo.includes(k)).map(run)); await Promise.all(['rules', 'ground', 'pages', 'album'].filter(k => todo.includes(k)).map(run));
  await b.close();
  for (const l of LINES) for (const s of l) console.log(s);
  console.log(`\n${fail ? '❌' : '✅'} build-code: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
