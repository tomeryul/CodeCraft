/* =====================================================================
   ⛏️ The Deep (js/game/deepgen.js, deep.js, deep-ui.js, deep-art.js, css/deep.css)
   Run: NODE_PATH=/opt/node22/lib/node_modules node test/deep.js [lane]

   The owner, about everything there was to do in the open world: "once I have
   written the code for a place it works for ever, I have ten robots that supply
   everything and nothing left to do". One robot, one program, and a cave with no
   end is what was built instead of asking for one more thing. That answer holds
   while these do:
     · the cave is the one it was: what a save holds is a number and a depth, and
       every opening, law and journal is made again from them (PIN);
     · every layer has a law no layer before it had, its own rules explain every
       opening of it, all of them can be said with what the sheet offers, and the
       program that knows every law so far stops in the next layer, never before;
     · whatever stops the robot is said in its own words, with the tap that helps;
     · nothing is lost, nothing is paid, nothing is asked for and nothing hurries:
       a rule taken out can be put back, a station takes nothing from the bank,
       a game closed on the way keeps the depth;
     · in towns of every shape the tower, the spring and the tree have ground,
       nobody is shut in, and never more than six walk about;
     · by taps alone, in both languages, from the tower in the town to the first
       law and past it;
     · on every phone three of the rules are seen, and the robot with them.
   Six lanes, each with a page of its own.
   ===================================================================== */
const { chromium } = require('playwright');
const path = require('path');
const LAUNCH = process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {};
const APP = 'file://' + path.resolve(__dirname, '..', 'index.html');
/* three caves, thirty stretches and forty laws of each, as v298 made them */
const PIN = [[914916994, 2710177452, 1568999087], [493549613, 1765903468, 1706047917], [1431939353, 605016860, 3953834373]];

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
  window.WORLD = s => { player.deep = null; seed = s; buildTerrain(); objects.clear(); genObjects(); robots.length = 1;
    Object.assign(robots[0], { x: homePos.x, y: homePos.y + 1, rx: homePos.x, ry: homePos.y + 1, path: null, hold: null, bed: null, running: false }); selRobot = 0; };
  window.CALM = () => { HELD.length = 0; document.querySelectorAll('#ccCele,#toasts .toast,#bigToast').forEach(e => e.remove()); };
  window.TOWN = (n, deep) => { for (const [k, o] of [...objects]) if (['vill', 'site', 'job', 'boat'].includes(o.type)) objects.delete(k);
    player.deep = deep === undefined ? { g: 1, o: 1, i: 1 } : deep; player.chase = { v: 1, i: 1 }; player.village = { open: 1, n, got: {}, up: 0 }; player.jobs = null; jobsState().hi = 1; for (const J of JOBS) jobsState()[J.id].hi = 1;
    villageSync(); checkUnlocks(); updateHud(); CALM(); };

  window.BASE = [['rock', 'mine'], ['wall', 'search'], ['water', 'bridge'], ['crystal', 'take']];
  /* nothing known, the tower standing, the player has been inside; `o` over that */
  window.FRESH = o => { if (deepIs()) deepHide(true); player.deep = Object.assign({ g: 1, o: 1, i: 1 }, o); villageSync(); CALM(); return deepState(); };
  /* these rules, and the laws of the first n layers as the cave has them */
  window.KNOW = (n, base) => { const d = deepState(), C = deepCave(); d.r = (base || BASE).map(q => ({ w: q[0].split('+'), d: q[1] }));
    for (let l = 0; l < n; l++) for (const r of CC_DEEP.rulesOf(C.lawOf(l))) d.r.push({ w: r.when.slice(), d: r.do, l }); deepTouched(null); return d; };
  /* down, and seen to the end */
  window.DOWN = () => { const run = deepDescend(); for (const f of run.frames) deepReach(f.y); deepStopped(run); return run; };
  window.HASH = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
  window.CAVE = (s, n, t) => { const C = CC_DEEP.cave(s, t), rows = []; for (let k = 0; k < n; k++) { const g = C.seg(k); for (let y = k * CC_DEEP.SEG; y < (k + 1) * CC_DEEP.SEG; y++) { let r = ''; for (let x = 0; x < CC_DEEP.W; x++) r += C.cell(x, y); rows.push(r); } rows.push(JSON.stringify(g.gaps.map(q => [q.x, q.y, q.t, q.dir, q.sign]))); } return { h: HASH(rows.join('\n')), t: C.tries.slice(0, n), C }; };
  WORLD(406650536); CALM();
};
async function open(b, o) {
  o = o || {};
  const cx = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, hasTouch: true, isMobile: true, locale: o.he ? 'he-IL' : 'en-US', reducedMotion: o.calm ? 'reduce' : 'no-preference' });
  const pg = await cx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  pg.setDefaultTimeout(20000);
  await pg.route(/^https?:/, r => r.abort());
  await pg.goto(APP); await pg.waitForFunction(() => typeof CC_ERR !== 'undefined' && CC_ERR.booted, null, { timeout: 30000 });
  await pg.evaluate(() => { ageSet(true); player.lastGift = new Date().toDateString(); $('playBtn').click(); });
  await pg.waitForFunction(() => typeof mgState !== 'undefined' && !!mgState, null, { timeout: 15000 });
  await wait(200); await pg.evaluate(SETUP); await pg.evaluate(n => TOWN(n), o.n == null ? 3 : o.n); await wait(200);
  return { pg, errs };
}
const quiet = async (pg, errs, ck) => { ck('no errors', errs.length === 0 && await pg.evaluate(() => CC_ERR.list.length) === 0, errs.concat(await pg.evaluate(() => CC_ERR.list.map(e => JSON.stringify(e)))).slice(0, 3)); await pg.context().close(); };

/* ---------------- 1. the cave ---------------- */
async function cave(b) {
  const { say, ck } = walk(); const { pg, errs } = await open(b);
  say('the cave is frozen');
  const P = await pg.evaluate(() => [1, 42, 406650536].map(s => { const A = CAVE(s, 30), Z = CAVE(s, 30, A.t); const laws = Array.from({ length: 40 }, (_, l) => A.C.lawOf(l).id); return { h: A.h, z: Z.h, t: HASH(A.t.join()), l: HASH(laws.join()) }; }));
  ck('three caves are, to the last stone, the ones players have been down', JSON.stringify(P.map(p => [p.h, p.t, p.l])) === JSON.stringify(PIN), P.map(p => [p.h, p.t, p.l]));
  ck('…and made again from what is saved they are the same', P.every(p => p.h === p.z), P);

  say('the laws');
  const L = await pg.evaluate(() => {
    const out = { same: [], wrong: [], sheet: [], long: 0, one: [], kinds: new Set(), n: 0 };
    FRESH(); deepShow(); const S = CC_DEEPUI.s;
    for (const s of [3, 77, 5150]) {
      const C = CC_DEEP.cave(s), ids = new Set(); S.C = C;
      for (let l = 0; l < 40; l++) {
        const law = C.lawOf(l), R = CC_DEEP.rulesOf(law); out.n++; out.kinds.add(law.kind); if (ids.has(law.id)) out.same.push([s, l, law.id]); ids.add(law.id); out.long = Math.max(out.long, R.length);
        /* every opening of it, by its own rules, and by the lazy one that always says the same side */
        let n = 0, ok = 0, right = 0;
        for (const k of [l * 2, l * 2 + 1]) { const q = C.seg(k), m = Object.assign({}, q.mem0); for (const g of q.gaps) { if (!g.dir) continue; let side = m.last; const V = { sign: g.sign, m: { last: m.last, num: m.num, i: m.i }, y: g.land.y };
          for (const r of R) if (r.when.every(c => CC_DEEP.holds(c, V))) side = CC_DEEP.sideAfter(r.do, side, m.last); n++; if (side === g.dir) ok++; if (g.dir === 'R') right++; m.last = g.dir; m.num = g.sign.num || m.num; m.i++; } if (l > 11 && k > l * 2) break; }
        if (ok !== n) out.wrong.push([s, l, law.id, ok, n]); if (Math.min(right, n - right) < n * .2) out.one.push([s, l, right, n]);
        /* what a rule of it asks is in the sheet, with a number that can be set there */
        const asks = CC_DEEPUI.asks(l).map(c => c.split(':')[0]);
        for (const r of R) for (const c of r.when) { const [a, k] = c.split(':'); if (!asks.includes(a) || r.when.length > 3 || (k && (+k < 1 || +k > (a.startsWith('sum') ? 17 : 9)))) out.sheet.push([s, l, c]); }
      }
    }
    deepHide(true); out.kinds = [...out.kinds]; return out;
  });
  ck('three caves of forty layers: no law comes twice in a cave', L.n === 120 && !L.same.length, L.same);
  ck('…every opening is where its own rules say it is', !L.wrong.length, L.wrong.slice(0, 5));
  ck('…both sides come up in every layer: no rule of thumb is a law', !L.one.length, L.one.slice(0, 5));
  ck('…and every one of them can be taught with what the sheet offers', !L.sheet.length && L.long <= 6, [L.long, L.sheet.slice(0, 5)]);

  say('a program is never finished');
  const D = await pg.evaluate(() => {
    const b = CC_DEEP.descend, al = [{ when: ['always'], do: 'down' }], act = BASE.map(q => ({ when: [q[0]], do: q[1] })), out = { none: [], base: [], step: [], early: [], n: 0 };
    for (let s = 1; s <= 12; s++) { const C = CC_DEEP.cave(s * 7919), at = k => { const R = []; for (let l = 0; l < k; l++) for (const r of CC_DEEP.rulesOf(C.lawOf(l))) R.push({ when: ['in:' + l].concat(r.when), do: r.do }); return b(C, R.concat(act, al), { built: 999 }).depth; };
      out.none.push(b(C, al, { built: 999 }).depth); out.base.push(at(0));
      if (s <= 6) for (let k = 1; k <= 9; k++) { const y = at(k); out.n++; if (y < k * 50) out.early.push([s, k, y]); if (y < (k + 1) * 50) out.step.push(y); } }
    return out;
  });
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  ck('knowing nothing it stops at the first rock, three metres down', D.none.every(y => y === 3), D.none);
  ck('with the four plain rules it gets to the end of the first law, no further', avg(D.base) > 35 && avg(D.base) < 60, D.base);
  ck('with every law so far it never stops before the next layer', !D.early.length, D.early);
  ck('…and nearly always in it', D.step.length >= D.n * .85, [D.step.length, D.n]);
  await quiet(pg, errs, ck);
}

/* ---------------- 2. what it says, and what is kept ---------------- */
async function rules(b) {
  const { say, ck } = walk(); const { pg, errs } = await open(b);
  say('it stopped, and says why');
  const W = await pg.evaluate(async () => {
    const out = {}, U = CC_DEEPUI, q = c => document.querySelector('#deep:last-of-type ' + c);
    const go = (base, o) => { FRESH(o); KNOW(0, base); deepShow(); U.go(); U.finish(); U.tell(); const d = U.s.run.d, r = { why: d.done.why, y: d.depth, says: q('.dp-say p').textContent, tap: (q('.dp-say-go') || {}).textContent };
      if (q('.dp-say-go')) { q('.dp-say-go').click(); r.sheet = U.s && U.s.sheet; r.when = [...document.querySelectorAll('#deep .dp-sheet.open .dp-h3.as .dp-ask b')].map(e => e.textContent).join(); r.on = [...document.querySelectorAll('#deep .dp-sheet.open .act .on')].map(e => e.dataset.d).join(); r.book = (q('.dp-sheet.open h2') || {}).textContent; }
      return r; };
    out.rock = go([]); out.wall = go([['rock', 'mine']]); out.water = go([['rock', 'mine'], ['wall', 'search']]);
    out.bat = go([['rock', 'mine'], ['wall', 'search'], ['water', 'bridge']], { best: 0 });
    const dir = deepCave().seg(0).gaps.find(g => g.dir).dir; out.side = go([['rock', 'mine'], ['wall', dir === 'R' ? 'left' : 'right']]);
    out.brR = go([['rock', 'bridge']]); out.noTake = go([['rock', 'take']]); out.mineW = go([['rock', 'mine'], ['wall', 'search'], ['water', 'mine']]); out.mineH = go([['rock', 'mine'], ['wall', 'mine']]); out.brH = go([['rock', 'mine'], ['wall', 'bridge']]);
    out.loop = null; for (const r of [[['rock', 'right'], ['wall', 'left']], [['rock', 'left'], ['wall', 'right']], [['rock', 'mine'], ['wall', 'left'], ['wall+rock', 'right']]]) { const g = go(r); if (g.why === 'loop') { out.loop = g; break; } }
    totals.collected = 0; for (const J of JOBS) jobsState()[J.id].n = 0; FRESH(); KNOW(2); deepShow(); U.go(); U.finish(); U.tell(); out.stn = { why: U.s.run.d.done.why, y: U.s.run.d.depth, says: q('.dp-say p').textContent, sub: q('.dp-say small').textContent, tap: q('.dp-say-go').textContent };
    const lit = () => !q('.dp-panel .dp-go').classList.contains('quiet'), was = lit(); totals.collected = 39; updateHud(); const one = q('.dp-say p').textContent; totals.collected = 40; updateHud(); out.up = { was, one, says: q('.dp-say p').textContent, lit: lit() }; U.go(); U.finish(); out.up.y = U.s.run.d.depth; totals.collected = 300; deepHide(true); return out;
  });
  const taught = (r, when) => r.sheet === 'teach' && r.when === when;
  ck('a rock, a wall, water: it says what it met, and the tap is a rule about just that', W.rock.y === 3 && /rock/.test(W.rock.says) && taught(W.rock, 'Rock ahead') && /^A wall/.test(W.wall.says) && taught(W.wall, 'Wall below') && /Water/.test(W.water.says) && taught(W.water, 'Water ahead'), [W.rock, W.wall, W.water]);
  ck('the battery: it was looking on the wrong side, and the tap is the journal of that layer', W.bat.why === 'battery' && /battery ran out/.test(W.bat.says) && ((W.bat.sheet === 'book' && /Roots/.test(W.bat.book)) || taught(W.bat, 'Crystal beside me')), W.bat);
  ck('to the wall, and the opening was on the other side: the tap is the rule that sent it', W.side.why === 'wall' && /opening was not there/.test(W.side.says) && taught(W.side, 'Wall below') && /^(left|right)$/.test(W.side.on), W.side);
  ck('each thing that cannot be done says why it cannot', /bridge, but this is a rock/.test(W.brR.says) && /nothing here to take/.test(W.noTake.says) && /this is water/.test(W.mineW.says) && /too hard/.test(W.mineH.says) && /does not help against a wall/.test(W.brH.says) && [W.brR, W.noTake, W.mineW, W.mineH, W.brH].every(r => r.why === 'useless' && r.sheet === 'teach' && r.on), [W.brR, W.noTake, W.mineW, W.mineH, W.brH]);
  ck('walking in circles is noticed', !W.loop || (/circles/.test(W.loop.says) && W.loop.sheet === 'teach'), W.loop);
  ck('a station that is not there yet: how many things more, and nobody has to do anything for it', W.stn.why === 'station' && W.stn.y === 50 && /bring 40 things/.test(W.stn.says) && /builds itself/.test(W.stn.sub) && W.stn.tap === 'Back to the town', W.stn);
  ck('…the town brings them while the player looks, and it can go on', !W.up.was && /one|1 thing|last/i.test(W.up.one) && /station is built/i.test(W.up.says) && W.up.lit && W.up.y > 50, W.up);

  say('the program');
  const G = await pg.evaluate(() => {
    const out = {}; FRESH(); totals.collected = 9000; const d = KNOW(4), F = r => JSON.stringify(r.frames.map(f => [f.x, f.y])), a = deepDescend(), was = F(a); out.y = a.depth;
    /* taught in any order it is the same program */
    let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; out.order = 0; for (let i = 0; i < 12; i++) { for (let j = d.r.length - 1; j > 0; j--) { const k = Math.floor(rnd() * (j + 1)); [d.r[j], d.r[k]] = [d.r[k], d.r[j]]; } if (F(deepDescend()) !== was) out.order++; }
    /* a law holds in its own layer only: three quarters of the way back, the second's rules in the first */
    const two = d.r.filter(q => q.l !== 0); d.r = two; out.own = deepDescend().depth; KNOW(4);
    /* what is known goes by in seconds, however far down it is */
    KNOW(9); const U = CC_DEEPUI; for (const f of deepDescend().frames) deepReach(f.y); deepStopped(deepDescend()); deepShow(); const best = deepState().best; for (const q of CC_DEEP.rulesOf(deepCave().lawOf(9))) deepState().r.push({ w: q.when, d: q.do, l: 9 }); deepTouched(9); U.go(); let ms = 0; const y = () => U.s.run.F[U.s.run.i].y; while (U.s.state === 'run' && (U.s.ride || y() < 450) && ms < 60000) { U.tick(16); ms += 16; } out.back = [best, ms]; U.finish(); out.on = U.s.run.d.depth;
    /* Stop, and again from the top */
    U.go(); for (let i = 0; i < 30; i++) U.tick(16); document.querySelector('#deep .dp-stop').click(); out.stop = [U.s.state, U.s.run.cut, deepState().best]; U.go(); U.finish(); out.again = U.s.run.d.depth; deepHide(true); return out;
  });
  ck('taught in any order it is the same program', G.order === 0 && G.y >= 200, G);
  ck('a law holds in its own layer: without the first one it is stuck in the first', G.own < 75, G);
  ck('what was walked before goes by in seconds, 450 metres down as well', G.back[0] >= 450 && G.back[1] < 5000 && G.on > G.back[0], G);
  ck('Stop stops it, ▶ starts again, and the record stays', G.stop[0] === 'stop' && G.stop[1] === true && G.stop[2] === G.on && G.again === G.on, G);

  say('teaching');
  const T = await pg.evaluate(async () => {
    const out = {}, U = CC_DEEPUI, q = c => document.querySelector('#deep:last-of-type ' + c), all = c => [...document.querySelectorAll('#deep:last-of-type ' + c)], later = ms => new Promise(r => setTimeout(r, ms));
    FRESH(); totals.collected = 9000; deepShow(); q('.dp-start').click(); out.add = [q('.dp-add').hidden]; U.go(); U.finish(); U.tell(); out.add.push(q('.dp-add').hidden); q('.dp-add').click(); out.first = all('.ask button').map(e => e.dataset.w);
    q('[data-d=mine]').click(); out.none = [deepState().r.length, U.s.sheet, q('.dp-live').textContent]; q('[data-w=rock]').click(); q('[data-d=mine]').click(); out.put = JSON.stringify(deepState().r); U.finish(); await later(700); U.finish(); out.went = deepState().best;
    /* the same question again: the new answer is what was meant */
    U.shut(true); U.teach(['rock']); q('[data-d=left]').click(); out.twin = JSON.stringify(deepState().r); await later(700); U.finish(); U.teach(['rock'], deepState().r[0]); q('.dp-del').click(); out.del = [deepState().r.length, q('.dp-say p').textContent, q('.dp-say-go').textContent]; q('.dp-say-go').click(); out.undo = JSON.stringify(deepState().r);
    /* a number: up and down, and no further than there are */
    KNOW(2); DOWN(); U.teach([], null, 2); q('[data-w^="big"]').click(); const n = () => +q('.dp-num b').textContent; out.num = [n()]; for (let i = 0; i < 12; i++) q('.dp-num [data-s="1"]').click(); out.num.push(n()); for (let i = 0; i < 12; i++) q('.dp-num [data-s="-1"]').click(); out.num.push(n());
    /* three questions at the most, and the oldest goes */
    U.teach([], null, 8); all('.ask button').slice(0, 4).forEach((_, i) => all('.ask button')[i].click()); out.three = all('.ask .on').length; U.shut(true); return out;
  });
  ck('there is nothing but ▶ before it met anything, and then a rule is about that', T.add.join() === 'true,false' && T.first.join() === 'rock', [T.add, T.first]);
  ck('what to do without when is not a rule, and it says so', T.none[0] === 0 && T.none[1] === 'teach' && /when/.test(T.none[2]), T.none);
  ck('a rule that does something: down it goes by itself', T.put === '[{"w":["rock"],"d":"mine"}]' && T.went >= 6, T);
  ck('the same question with another answer takes the place of the first', T.twin === '[{"w":["rock"],"d":"left"}]', T.twin);
  ck('a rule taken out can be put back', T.del[0] === 0 && /forgot/.test(T.del[1]) && T.undo === T.twin, T);
  ck('a number goes from one to nine', T.num.join() === '5,9,1', T.num);
  ck('and a rule asks three things at the most', T.three === 3, T.three);

  say('the journal');
  const J = await pg.evaluate(() => {
    const out = {}, U = CC_DEEPUI, q = c => document.querySelector('#deep:last-of-type ' + c), all = c => [...document.querySelectorAll('#deep:last-of-type ' + c)];
    deepHide(true); FRESH(); totals.collected = 9000; KNOW(0); DOWN(); deepShow(); U.openBook(0); const L = deepOpenings(0); out.n = [L.length, all('.dp-pair:not(.prev)').length]; out.lead = q('.dp-lead').textContent; out.none = all('.dp-pair.none').length;
    /* one rule of it, a wrong one, then all: the ticks follow */
    const R = CC_DEEP.rulesOf(deepCave().lawOf(0)), put = r => U.put(r.when.slice(), r.do, null, 0); put(R[0]); out.one = [all('.dp-pair.yes').length, all('.dp-pair.no').length, q('.dp-lead').textContent]; put({ when: R[1].when, do: R[0].do }); out.bad = all('.dp-pair.no').length; put(R[1]); out.all = [all('.dp-pair.yes').length, q('.dp-lead').textContent, !q('.dp-bgo').classList.contains('quiet')];
    U.go(); U.finish(); out.deeper = deepState().best;
    /* a hint is asked for, a step at a time, and the first never gives it away */
    FRESH(); KNOW(0); DOWN(); deepState().r = deepState().r.filter(r => r.l == null); deepShow(); U.openBook(0); out.h0 = !!q('.dp-told'); q('.dp-hint').click(); out.h1 = [all('.dp-told').length, !!q('.dp-teachit'), q('.dp-told').textContent]; q('.dp-hint').click(); out.h2 = !!q('.dp-teachit'); q('.dp-teachit').click(); out.h3 = [deepState().r.length, !!q('.dp-teachit'), !!q('.dp-hint')]; deepHide(true); return out;
  });
  ck('every opening it was at is in the journal, with nothing said about it yet', J.n[0] >= 6 && J.n[0] === J.n[1] && J.none === J.n[0] && /What is the law/.test(J.lead), J);
  ck('a tick on each that a taught rule explains, a mark on each it has wrong', J.one[0] > 0 && J.one[0] < J.n[0] && /explain \d+ of \d+/.test(J.one[2]) && J.bad > 0 && J.all[0] === J.n[0] && /every opening/.test(J.all[1]) && J.all[2], J);
  ck('…and with all of them it gets past the layer', J.deeper >= 50, J.deeper);
  ck('a hint is asked for, and the first says where to look, not what is there', !J.h0 && J.h1[0] === 1 && !J.h1[1] && /mushroom/.test(J.h1[2]) && J.h2 && J.h3[0] === 5 && !J.h3[1] && J.h3[2], J);

  say('nothing is lost, and nothing is paid');
  const K = await pg.evaluate(() => {
    const out = {}, U = CC_DEEPUI; FRESH(); totals.collected = 9000; coins = 777; stash = { wood: 5, stone: 5, iron: 5, crystal: 5, water: 5 }; const bank = JSON.stringify(stash); out.need = [1, 2, 3, 4, 5, 10, 11].map(deepNeed);
    KNOW(5); DOWN(); deepState().h[3] = 2; const s = JSON.parse(JSON.stringify(buildSave())), d0 = JSON.stringify(s.player.deep), book = JSON.stringify(deepOpenings(2)), y = deepAgain().depth; out.paid = [coins, JSON.stringify(stash) === bank];
    applySave(s); out.save = [saveLost.length, JSON.stringify(buildSave().player.deep) === d0, JSON.stringify(deepOpenings(2)) === book, deepAgain().depth === y, y]; out.size = d0.length;
    /* the game is closed while it is on its way */
    deepShow(); const best = deepState().best; for (const q of CC_DEEP.rulesOf(deepCave().lawOf(5))) deepState().r.push({ w: q.when, d: q.do, l: 5 }); deepTouched(5); U.go(); for (let i = 0; i < 4000 && deepState().best <= best + 3 && U.s.state === 'run'; i++) U.tick(16); const mid = deepState().best, z = JSON.parse(JSON.stringify(buildSave())); deepHide(true); applySave(z); out.mid = [mid > best, deepState().best === mid, deepAgain()]; deepShow(); out.waits = [U.s.state, U.s.me.y, document.querySelector('#deep:last-of-type .dp-say p').textContent]; U.go(); U.finish(); out.then = deepState().best >= mid; deepHide(true);
    /* a record of a later version is nobody's here: left as it is, and the tower stays away */
    const l = JSON.parse(JSON.stringify(z)); l.player.deep = { g: 2, best: 900, rules: 'other' }; applySave(l); updateHud(); out.later = [deepIsOpen(), !!townFind('deep'), JSON.stringify(buildSave().player.deep), deepShow()]; applySave(z); return out;
  });
  ck('a station costs forty things more than the one before it at first, and two hundred from the tenth on', K.need.join() === '0,40,100,180,280,1080,1280', K.need);
  ck('…and takes nothing from the bank or the purse', K.paid[0] === 777 && K.paid[1], K.paid);
  ck('a save has all of it, and the cave, the journal and the robot are where they were', K.save[0] === 0 && K.save.slice(1, 4).every(Boolean) && K.size < 4000, [K.save, K.size]);
  ck('closed on the way down: the depth it was seen at stays, and it waits at the top', K.mid[0] && K.mid[1] && K.mid[2] === null && K.waits[0] === 'stop' && K.waits[1] === 0 && K.then, [K.mid, K.waits, K.then]);
  ck('a cave a later version made is left alone', K.later[0] === false && !K.later[1] && K.later[2] === '{"g":2,"best":900,"rules":"other"}' && K.later[3] === false, K.later);

  say('the words');
  const V = await pg.evaluate(() => { const bad = [], n = t => (t.match(/\{\d\}/g) || []).sort().join(), names = Array.from({ length: 60 }, (_, l) => { const was = lang; lang = 'he'; const h = CC_DEEPART.layerName(l); lang = 'en'; const e = CC_DEEPART.layerName(l); lang = was; if (!/[א-ת]/.test(h) || /[א-ת]/.test(e)) bad.push('layer ' + l); return e + '|' + h; });
    for (const k in DEEP_SAY) { const T = DEEP_SAY[k]; if (T.length !== 2 || n(T[0]) !== n(T[1]) || !/[א-ת]/.test(T[1])) bad.push(k); }
    return { bad, names: new Set(names).size, first: names.slice(0, 4) }; });
  ck('every layer has a name in both languages, and the first sixty are all different', !V.bad.length && V.names === 60, V);
  await quiet(pg, errs, ck);
}

/* ---------------- 3. the town ---------------- */
async function town(b) {
  const { say, ck } = walk(); const { pg, errs } = await open(b, { n: 0 });
  say('how it comes to a town');
  const A = await pg.evaluate(async () => {
    const out = {}, later = ms => new Promise(r => setTimeout(r, ms)), cards = () => { const e = document.querySelector('#ccCele'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }; deepAsked = null;
    TOWN(0, null); for (let i = 0; i < 4; i++) updateHud(); out.none = [deepIsOpen(), !!townFind('deep'), HELD.length, (journeyNext() || {}).id];
    /* the first building stands: the Field says what it is first */
    TOWN(1); for (const [k, o] of [...objects]) if (o.id === 'deep') objects.delete(k); player.deep = player.chase = null; deepAsked = null; jobsState().field.hi = 0; jobsState().field.n = 0; updateHud(); out.first = [deepDue(), !!townFind('deep')];
    /* a night has its say before it */
    jobsState().field.hi = 1; nightFrom = 1; updateHud(); await later(600); out.night = [deepDue(), !!townFind('deep'), cards()]; nightFrom = 0;
    updateHud(); for (let i = 0; i < 80 && !cards(); i++) { await later(100); updateHud(); } out.card = cards(); out.up = [!!townFind('deep'), deepState().o, deepState().i]; out.bar = [journeyNext().id, journeyNext().title];
    document.querySelector('#ccCele .cc-cta').click(); const ways = () => document.querySelectorAll('#vilCard.open .dp-way'); for (let i = 0; i < 30 && !ways().length; i++) await later(100); out.ways = [...ways()].map(e => e.dataset.act).join(); updateHud(); out.seen = (journeyNext() || {}).id; document.querySelector('#vilCard .dp-way[data-act=quiet]').click(); for (let i = 0; i < 30 && !deepIs(); i++) await later(100); out.in = [deepIs(), CC_DEEPUI.s && CC_DEEPUI.s.state]; document.querySelector('#deep .dp-start').click(); deepHide(true); CALM(); updateHud(); out.after = [journeyNext().id, deepAsked === player]; for (let i = 0; i < 10; i++) updateHud(); out.once = !cards() && !HELD.length;
    return out;
  });
  ck('nothing of it before there is a town', !A.none[0] && !A.none[1] && A.none[3] !== 'deep', A.none);
  ck('with the first building, once its Field was seen: the tower goes up, and one card says so', !A.first[0] && !A.first[1] && A.up[0] && /The Deep/.test(A.card) && /cave under it/.test(A.card), A);
  ck('…after the report of a night, when there is one', A.night[0] && !A.night[1] && !A.night[2], A.night);
  ck('the card opens the tower\'s two ways down, and the quiet one goes in', A.ways === 'quiet,run' && A.in[0] && A.in[1] === 'home', A);
  ck('…the bar names it until they were seen, and never again before the village is whole', A.bar[0] === 'deep' && /cave under your town/.test(A.bar[1]) && A.seen === 'village' && A.after[0] === 'village' && A.once, A);

  say('what is found below is in the town');
  const F = await pg.evaluate(async () => {
    const out = {}, later = ms => new Promise(r => setTimeout(r, ms)), rise = async best => { deepState().best = best; deepCave().look(Math.ceil(best / 25) + 1, 1e9); deepWaits() && deepRise(); await later(30); draw(performance.now()); return { marks: deepMarks().join(), lamps: deepLamps().length, folk: deepFolk.map(f => f.l).join() }; };
    TOWN(6); CC_AIR.on = false; follow = false; cam.scale = .5; cam.x = homePos.x * TILE; cam.y = homePos.y * TILE; out.at0 = await rise(12); for (const [k, m] of [['one', 60], ['two', 110], ['three', 160], ['four', 210], ['five', 260], ['far', 1010]]) out[k] = await rise(m);
    const S = townPaths(), on = new Set(); for (const l of S) for (const [x, y] of l) on.add(key(x, y)); out.lampsOff = deepLamps().every(q => !on.has(key(q.x, q.y)) && !objects.has(key(q.x, q.y)));
    out.riddle = deepRiddle(); out.says = [...Array(8)].map((_, l) => { deepState().best = l * 50 + 12; return deepRiddle(); }).every(Boolean); deepState().best = 1010;
    /* moved, and saved where it stands */
    const m = townFind('pool'), to = (() => { for (let r = 3; r < 14; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (!townWhy(m.x + i, m.y + j, townCtx(townOwn(m)))) return { x: m.x + i, y: m.y + j }; })(); townPlace('move', 'pool'); townTap(to.x, to.y); await later(500); out.place = TP && [TP.x, TP.y, TP.why]; townDone(); await later(900); const q = townFind('pool'); out.moved = q && [q.x === out.place[0] && q.y === out.place[1], deepState().at.pool.join() === [q.x - homePos.x, q.y - homePos.y].join()];
    const s = JSON.parse(JSON.stringify(buildSave())); applySave(s); const z = townFind('pool'); out.saved = z && z.x === q.x && z.y === q.y;
    /* an older version takes off the map what it does not know: here it comes back to its place */
    const o = JSON.parse(JSON.stringify(s)); for (const L of ['objects']) o[L] = o[L].filter(e => !(e[1] && e[1].type === 'vill' && ['deep', 'pool', 'dtree'].includes(e[1].id))); applySave(o); updateHud(); const y = townFind('pool'); out.older = y && y.x === q.x && y.y === q.y && deepMarks().every(id => townFind(id)); return out;
  });
  const K = await pg.evaluate(async () => {
    const later = ms => new Promise(r => setTimeout(r, ms)), up = () => [!!townFind('pool'), deepState().u | 0], out = {};
    TOWN(6); CALM(); await later(900); deepState().best = 60; deepCave().look(4, 1e9); out.calm = calmNow();
    HELD.push({ key: 'today:done', run: todayDone, at: performance.now(), ttl: Infinity, reward: true });
    updateHud(); out.waits = up(); heldFlush(); await later(100); updateHud(); out.under = [powerDialogOpen(), ...up()];
    powerDialogClose(); for (let i = 0; i < 40 && !up()[0]; i++) { await later(100); updateHud(); } out.after = up(); return out;
  });
  ck('a card that is waiting is first: nothing comes up under it, and once it is closed it does', K.calm && !K.waits[0] && !K.waits[1] && K.under[0] && !K.under[1] && K.after[0] && K.after[1] === 1, K);
  ck('the spring, the lamps, the old robot, the tree and a new neighbour, a layer each', F.at0.marks === 'deep' && F.one.marks === 'deep,pool' && !F.one.lamps && F.two.lamps > 3 && F.three.folk === '3' && F.four.marks === 'deep,pool,dtree' && F.five.folk.split(',').includes('5'), F);
  ck('however deep it got, no more than six of them walk about', F.far.folk.split(',').length === 6, F.far);
  ck('a lamp stands beside the street, never on it', F.lampsOff, F);
  ck('the old robot has something to say about every layer', F.says && !!F.riddle, F.riddle);
  ck('what came up can be moved, and a save has it there', F.place && !F.place[2] && F.moved && F.moved.every(Boolean) && F.saved && F.older, F);

  say('there is ground for it in every world');
  const G = await pg.evaluate(async () => {
    const bad = [], far = []; let n = 0;
    for (let s = 1; n < 24 && s < 120; s++) {
      WORLD(s * 104729 + 7); if (!worldFits()) continue; n++; if (n % 8 === 0) await new Promise(r => setTimeout(r, 0));
      TOWN(6, { g: 1, o: 1, i: 1, best: 210, u: 4 }); const M = townMains(), ids = M.map(m => m.o.id).filter(Boolean);
      for (const id of VILLAGE.map(v => v.id).concat('deep', 'pool', 'dtree')) if (ids.filter(i => i === id).length !== 1) bad.push([s, id, 'stands ' + ids.filter(i => i === id).length]);
      /* six tiles each and none shared, on dry level ground, and the way round reaches every door */
      const used = new Set(); for (const m of M) { for (const [x, y] of townTiles(m.x, m.y)) { const k = key(x, y); if (used.has(k)) bad.push([s, m.o.id, 'shared']); used.add(k); if (terrain[k] === T_WATER) bad.push([s, m.o.id, 'wet']); } if (new Set(townTiles(m.x, m.y).map(([x, y]) => liftOf(x, y))).size > 1) bad.push([s, m.o.id, 'step']); }
      const seen = new Set(), Q = [[homePos.x, homePos.y + 1]]; while (Q.length) { const [x, y] = Q.pop(), k = key(x, y); if (seen.has(k) || !inB(x, y) || Math.abs(x - homePos.x) > 34 || Math.abs(y - homePos.y) > 34 || !canWalk(x, y)) continue; seen.add(k); for (let d = 0; d < 4; d++) Q.push([x + DX[d], y + DY[d]]); }
      for (const m of M) if (!seen.has(key(m.x, m.y + 1))) bad.push([s, m.o.id, 'shut in']);
      const t = M.find(m => m.o.id === 'deep'); if (t) far.push(Math.hypot(t.x - homePos.x, t.y - homePos.y));
    }
    return { bad, n, far: Math.max(...far) };
  });
  ck('twenty-four worlds: every building and the three of the cave stand, each on ground of its own, and a robot gets to every door', G.n === 24 && !G.bad.length, [G.n, G.bad.slice(0, 6)]);
  ck('…and the tower is in the middle of the town', G.far <= 9, G.far);
  await quiet(pg, errs, ck);
}

/* ---------------- 4. taps, and nothing but taps ---------------- */
async function taps(b, he) {
  const { say, ck } = walk(); const { pg, errs } = await open(b, { he, w: he ? 390 : 440, h: he ? 844 : 956, n: 3 });
  const L = he ? 'Hebrew' : 'English', at = (f, a) => pg.evaluate(f, a);
  const tap = async (s, ms) => { const l = pg.locator(s).first(); await l.waitFor({ state: 'visible' }); await l.scrollIntoViewIfNeeded(); await l.tap(); await wait(ms || 420); };
  const st = () => at(() => { const S = CC_DEEPUI.s; return { s: S.state, sheet: S.sheet, best: deepState().best, why: S.run && S.run.d.done.why, say: S.say.hidden ? '' : S.say.innerText.replace(/\s+/g, ' ') }; });
  /* on its way: until it stands, and what it says is up */
  const stood = async was => { await pg.waitForFunction(w => CC_DEEPUI.s.state === 'stop' && deepState().n > w && !CC_DEEPUI.s.say.hidden, was, { timeout: 60000 }); await wait(150); };
  const runs = () => at(() => deepState().n);
  say(L + ': from the town to the first law and past it');
  await at(() => { player.deep = { g: 1, o: 1 }; player.chase = null; totals.collected = 900; villageSync(); updateHud(); CALM(); const m = townFind('deep'); follow = false; camAim = null; cam.scale = 1; cam.x = townFx(m.x); cam.y = townFy(m.y) - 60; }); await wait(500);
  const xy = await at(() => deepAt());
  await pg.touchscreen.tap(xy[0], xy[1]); await wait(900);
  ck('a tap on the tower: its two ways down', await at(() => document.querySelectorAll('#vilCard.open .dp-way').length === 2), xy);
  await tap('#vilCard .dp-way[data-act=quiet]', 900); ck('…the quiet one goes in', await at(() => deepIs() && CC_DEEPUI.s.state === 'home'));
  await tap('.dp-start', 600); let s = await st(); ck('the robot says hello', s.s === 'stop' && (he ? /רוקי/ : /Rocky/).test(s.say), s);
  let n = await runs(); await tap('.dp-panel .dp-go', 100); await stood(n); s = await st(); ck('▶, and it stands at a rock', s.best === 3 && s.why === 'rock' && (he ? /סלע/ : /rock/).test(s.say), s);
  for (const [w, d, next] of [['rock', 'mine', 'wall'], ['wall', 'search', 'water'], ['water', 'bridge', 'battery']]) {
    await tap('.dp-say-go'); n = await runs(); await tap('.dp-sheet.open [data-d=' + d + ']', 100); await stood(n); s = await st();
    ck('"Teach me", one tap, and it goes on by itself: ' + w, s.why === next, s);
  }
  ck('it is past thirty metres, the first station, and stuck in the first law', s.best > 25 && s.best < 75, s);
  /* the journal: what is there is read, and taught in taps */
  if (await at(() => deepOpenings(0).length < 6 || !/book/.test('book'))) ck('the journal has something in it', false);
  await tap('.dp-book'); const law = await at(() => CC_DEEP.rulesOf(deepCave().lawOf(CC_DEEPUI.s.book)).map(r => [r.when, r.do])), page = await at(() => [CC_DEEPUI.s.sheet, CC_DEEPUI.s.book, document.querySelectorAll('.dp-sheet.open .dp-pair').length]);
  ck('the journal: what stood beside every opening', page[0] === 'book' && page[2] >= 4, page);
  for (const [when, what] of law) { await tap('.dp-badd'); for (const w of when) await tap('.dp-sheet.open [data-w="' + w + '"]', 250); await tap('.dp-sheet.open [data-d=' + what + ']'); }
  /* a finger pulls it down like any other sheet (sheet-drag.js), and it is there again */
  const g = await at(() => { const r = document.querySelector('.dp-sheet.open').getBoundingClientRect(); return [r.left + r.width / 2, r.top + 14, r.height]; }), cdp = await pg.context().newCDPSession(pg);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await touch('touchStart', g[0], g[1]); for (let i = 1; i <= 8; i++) { await touch('touchMove', g[0], g[1] + g[2] * .7 * i / 8); await wait(16); } await touch('touchEnd');
  ck('pulled down it goes', await pg.waitForFunction(() => !CC_DEEPUI.s.sheet && !document.querySelector('.dp-sheet.open'), null, { timeout: 8000 }).then(() => true, () => false)); await wait(500); await tap('.dp-book');
  ck('taught, every one of them has its tick', await at(() => deepSolved(CC_DEEPUI.s.book).all && !document.querySelector('.dp-sheet.open .dp-pair:not(.yes):not(.prev)')));
  n = await runs(); await tap('.dp-bgo', 100); await tap('.dp-fast', 50); await stood(n); s = await st();
  ck('…and it is deeper than ever, in the next layer', s.best >= 50, s);
  await at(() => { const b = document.querySelector('#toasts'); if (b) b.innerHTML = ''; }); await tap('.dp-x', 1200);
  ck('✕ is the town again, and what it found is coming up', await at(() => !deepIs()) && await pg.waitForFunction(() => !!townFind('pool'), null, { timeout: 15000 }).then(() => true, () => false));
  await at(() => { CALM(); deepShow(); }); await wait(700); const z = await st(); ck('in again: the robot stands where it stood, and says the same', z.s === 'stop' && z.best === s.best && z.why === s.why, [s, z]);
  await quiet(pg, errs, ck);
}

/* ---------------- 5. every phone ---------------- */
async function pages(b) {
  const { say, ck } = walk();
  say('the rules, the robot and every button, on every phone');
  const one = async (w, h, he, notch, calm) => {
    const { pg, errs } = await open(b, { w, h, he, n: 6, calm }); const at = f => pg.evaluate(f), name = w + 'x' + h + (he ? ' he' : '') + (notch ? ' notch' : '') + (calm ? ', reduced motion' : '');
    if (notch) await pg.addStyleTag({ content: ':root{--sat:47px !important;--sab:34px !important}' });
    await at(() => { totals.collected = 9000; FRESH(); KNOW(5); DOWN(); deepState().u = 5; deepShow(); });
    /* until what slides has arrived: by itself, not by the clock */
    const still = () => pg.waitForFunction(() => !document.querySelector('#deep').getAnimations({ subtree: true }).some(a => a.playState === 'running' && a.effect.getComputedTiming().endTime < Infinity), null, { timeout: 15000 });
    await wait(300); await still();
    const see = () => at(() => {
      const S = CC_DEEPUI.s, box = e => e.getBoundingClientRect(), vis = [...document.querySelectorAll('#deep button')].filter(e => { const r = box(e), c = getComputedStyle(e); return r.width && c.visibility !== 'hidden' && (!e.closest('.dp-sheet') || e.closest('.dp-sheet.open')); });
      const L = S.list.getBoundingClientRect(), rows = [...S.list.children].map(box).filter(r => r.top >= L.top - 1 && r.bottom <= L.bottom + 1).length;
      const up = S.hud.box.getBoundingClientRect().bottom, low = innerHeight - S.panelH - S.sayH, y = (S.me.y + .5) * S.T - S.cam;
      return { rows, small: vis.filter(e => { const r = box(e); return r.height < 43.5 && !e.closest('.dp-pair'); }).map(e => e.className + ' ' + Math.round(box(e).height)), wide: vis.filter(e => { const r = box(e); return (r.left < -1 || r.right > innerWidth + 1) && !e.closest('.dp-tabs'); }).map(e => e.className), cut: [...document.querySelectorAll('#deep .dp-sheet.open button b,#deep .dp-panel b,#deep .dp-say *')].filter(e => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline' && box(e).width).map(e => e.textContent).slice(0, 4),
        me: [Math.round(y), Math.round(up), Math.round(low)], seen: y > up && y < low, go: (r => r.bottom <= innerHeight - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sab')) || 0) + 1)(box(document.querySelector('#deep .dp-panel .dp-go'))) };
    });
    const A = await see(), B = {}; for (const [k, js] of [['a rule', "CC_DEEPUI.teach([],null,null)"], ['a law', "CC_DEEPUI.teach(['big:5'],null,8)"], ['the journal', 'deepState().h[5]=2;CC_DEEPUI.openBook(5)'], ['the way down', 'CC_DEEPUI.openMap()']]) { await pg.evaluate(js); await wait(120); await still(); B[k] = await see(); }
    ck(name + ': three rows of the program at the least, the robot over them, and ▶', A.rows >= 3 && A.seen && A.go, A);
    ck('…no button too small, too wide or cut, there or in a sheet', [A, ...Object.values(B)].every(q => !q.small.length && !q.wide.length && !q.cut.length), Object.assign({ A }, B));
    if (calm) { const y = await at(() => { CC_DEEPUI.shut(true); KNOW(6); CC_DEEPUI.go(); const s = !CC_DEEPUI.s.ride; CC_DEEPUI.finish(); return [s, CC_DEEPUI.s.run.d.depth]; }); ck('…without the lift, and as deep', y[0] && y[1] >= 300, y); }
    await quiet(pg, errs, ck);
  };
  await Promise.all([one(440, 956, true), one(390, 664, false)]); await Promise.all([one(360, 640, true), one(390, 844, true, true, true)]);
}

const ONLY = process.argv[2];
(async () => {
  const b = await chromium.launch(LAUNCH);
  const lanes = { cave, rules, town, en: q => taps(q, false), he: q => taps(q, true), pages };
  const run = k => lanes[k](b).catch(e => { fail++; LINES.push(['  ❌ ' + k + ' stopped: ' + (e && e.stack || e)]); });
  const todo = Object.keys(lanes).filter(k => !ONLY || k === ONLY);
  /* the two that tap wait for real time: they have the machine with one that counts */
  await Promise.all(['cave', 'en', 'he'].filter(k => todo.includes(k)).map(run)); await Promise.all(['rules', 'town', 'pages'].filter(k => todo.includes(k)).map(run));
  await b.close();
  for (const l of LINES) for (const s of l) console.log(s);
  console.log(`\n${fail ? '❌' : '✅'} deep: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
