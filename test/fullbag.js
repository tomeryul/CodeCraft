/* =====================================================================
   🎒 A full bag, and nobody there wants it (js/game/fullbag.js)
   Run: NODE_PATH=/opt/node22/lib/node_modules node test/fullbag.js [lane]

   The Sawmill has all its wood. The robot that brings wood stands there with
   a full bag; pointed at the stone, it brings none, because the bag is still
   full of wood. It used to stay that way for good, and nothing said why: a
   child who plays six minutes a day stood there from the third day to the
   thirtieth. Held here:
     · the robot says it, and the bar, the build card and the strip over its
       program say why;
     · one tap writes the two blocks where they belong, one undo takes them
       out, and the stone comes;
     · nothing is said to a robot that is not stuck;
     · a night: the robot that sells the rest works all of it, and the
       report of one that does not has the same button;
     · all of it in Hebrew.
   Four lanes, each with a page of its own, at the same time.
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

/* a player past the first steps, at the Sawmill: three logs short, no stone */
const SAWMILL = () => {
  if (mgState) mgExit(false); navHome(); muted = true;
  TUTS.slice(0, 6).forEach(t => player.academy[t.id] = 1); tut.done = true; player.fresh = false; player.lastGift = new Date().toDateString();
  totals.collected = 80; totals.earned = 300; totals.laps = 9; totals.bags = 6; player.orders = 1;
  for (const s of JOURNEY) journeyState().claimed[s.id] = 1; checkUnlocks();
  const p = player.power = player.power || {}; p.seen = 1; p.tried = { builds: 1, create: 1, cyber: 1, tower: 1, python: 1, community: 1 };
  let u = 1e6; const U = o => Object.assign(o, { uid: 'u' + u++ });
  window.LOOP = (what, act, to) => [U({ t: 'forever', body: [U({ t: 'goNear', opt: what }), U({ t: act }),
    U({ t: 'if', cond: 'bagFull', body: [U({ t: 'goNear', opt: to }), U({ t: 'drop' })], els: [] })] })];
  window.GIVE = (r, prog) => { stopRobot(r); r.program = prog; r.inv = { wood: 0, stone: 0, iron: 0, crystal: 0, water: 0 }; r.hist = []; startRobot(r); };
  window.SHAPE = r => JSON.stringify(r.program, (k, v) => k === 'uid' ? undefined : v);
  const s = robotSpot(); robots.push(makeRobot(s.x, s.y));          // a second one, asleep: past the step that asks for it
  player.deep = { g: 1, o: 1, i: 1 }; player.chase = { v: 1, i: 1 };                                  // the player has been down the Deep: neither its card nor the bar is about it (deep.js)
  player.village = { open: 1, n: 1, got: { wood: 47 } }; villageSync(); jobsState().hi = jobsState().field.hi = 1;   // the Camp's Field: its card was seen (jobs.js)
  GIVE(robots[0], LOOP('tree', 'chop', 'site')); selRobot = 0; CALM(); updateHud();
};
const CALMER = () => { window.CALM = () => { HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove()); }; };
async function open(b, o) {
  o = o || {};
  const cx = await b.newContext({ viewport: { width: o.w || 390, height: 844 }, hasTouch: true, isMobile: true, locale: o.he ? 'he-IL' : 'en-US' });
  const pg = await cx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.route(/^https?:/, r => r.abort());
  await pg.goto(APP); await wait(1000);
  await pg.evaluate(() => $('playBtn').click());
  await pg.waitForFunction(() => !!mgState, null, { timeout: 12000 });   // the first lesson, on its timer: left before it came, it came later, over the test
  await wait(200); await pg.evaluate(CALMER); await pg.evaluate(SAWMILL); await wait(300);
  return { pg, errs };
}
const words = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); return e && e.getBoundingClientRect().width ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel);
/* the world runs `min` minutes at once, or until `until()` is true in it */
const world = (pg, min, until) => pg.evaluate(async ([m, u]) => {
  const f = u && new Function('return ' + u); let t = 0;
  for (; t < m * 60000; t += 24) { worldStep(24, false); if (f && f()) break; if (t % 24000 === 0) await new Promise(r => setTimeout(r, 0)); }
  CALM(); updateHud(); return t / 60000;
}, [min, until]);

/* ---------------- 1. the trap, and the way out of it ---------------- */
async function trap(b) {
  const { say, ck } = walk(), { pg, errs } = await open(b);
  say('the wood is in, and the robot stands there with a full bag');
  ck('while the site wants what it brings nothing is said', await pg.evaluate(() => journeyNext().id === 'village' && !fbAll().length));
  await world(pg, 4, 'robots[0].say');
  const A = await pg.evaluate(() => ({ say: robots[0].say && robots[0].say.txt, bag: bagCount(robots[0]), got: player.village.got, stuck: fbAll().length }));
  ck('it says what is wrong, where it happens', A.say === 'No more wood needed!' && A.got.wood === 50 && A.stuck === 1, A);
  const bar = await words(pg, '#journey');
  ck('the bar in the world says whose bag, and why', /^Robo-1's bag stays full The build site needs no more wood\./.test(bar), bar);
  await pg.tap('#journey .j-btn'); await wait(450);
  const C = await pg.evaluate(() => { const r = document.querySelector('#vilCard.open .fb-row'), g = r && r.querySelector('.fb-go'), q = g && g.getBoundingClientRect();
    return r && { first: r.previousElementSibling.className, text: r.innerText.replace(/\s+/g, ' ').trim(), tall: q.height, inSight: q.bottom <= innerHeight && q.top >= 0, green: getComputedStyle(g).backgroundImage.includes('rgb(127, 226, 143)') }; });
  ck('a tap on it opens the build card, and there it is the first thing', C && C.first === 'vc-head' && /bag stays full .* Walk To .*Drop .*Sell the rest/.test(C.text), C);
  ck('its button is the green one, 44 tall, and in sight', C && C.tall >= 44 && C.inSight && C.green, C);
  await pg.tap('#vilCard .vc-x'); await wait(250);

  say('in its code');
  await pg.tap('#codeBtn'); await wait(700); await pg.evaluate(() => { setTab('blocks'); updateHud(); }); await wait(250);
  const S = await words(pg, '#fsGoal .fs-t') + ' | ' + await words(pg, '#fsGoal .fs-r');
  ck('the strip over the program says the same, with the same button', /The build site needs no more wood\. \| .*Walk To.*Drop.*Sell the rest/.test(S), S);
  const was = await pg.evaluate(() => SHAPE(robots[0]));
  await pg.evaluate(() => { window.F0 = robots[0].frames; });
  await pg.tap('#fsGoal .fs-run'); await wait(300);
  const W = await pg.evaluate(() => ({ p: SHAPE(robots[0]), run: robots[0].running, same: robots[0].frames === F0, strip: document.getElementById('fsGoal').hidden, rows: document.querySelectorAll('#programEl .blk').length }));
  const WANT = '[{"t":"forever","body":[{"t":"goNear","opt":"tree"},{"t":"chop"},{"t":"if","cond":"bagFull","body":[{"t":"goNear","opt":"site"},{"t":"drop"},{"t":"goNear","opt":"market"},{"t":"drop"}],"els":[]}]}]';
  ck('one tap: Walk To the market and Drop stand after the Drop at the site', W.p === WANT && W.rows === 8, W);
  ck('the robot goes on from where it stands, and the strip is gone', W.run && W.same && W.strip, W);
  ck('it is said once', /Robo-1 sells the rest from now on\./.test(await words(pg, '#toasts')), await words(pg, '#toasts'));
  await pg.tap('#undoBtn'); await wait(150); const U = await pg.evaluate(() => SHAPE(robots[0]));
  await pg.tap('#redoBtn'); await wait(150); const Re = await pg.evaluate(() => SHAPE(robots[0]));
  ck('one undo takes the two blocks out, and redo puts them back', U === was && Re === WANT, [U, Re]);
  await pg.evaluate(() => navHome());

  say('and then the stone comes');
  const c0 = await pg.evaluate(() => { coins = 0; if (!robots[0].running) startRobot(robots[0]); return coins; });
  await world(pg, 2, 'coins>0');
  ck('the wood it was stuck with is sold', await pg.evaluate(() => coins > 0));
  await pg.evaluate(() => { const f = robots[0].program[0].body; f[0].opt = 'rock'; f[1].t = 'mine'; });
  const m = await world(pg, 8, 'villageReady()');
  const Z = await pg.evaluate(() => ({ got: player.village.got, ready: villageReady(), bar: journeyNext().title, stuck: fbAll().length }));
  ck(`pointed at the stone, it brings all twenty (${m.toFixed(1)} minutes)`, Z.got.stone === 20 && Z.ready, Z);
  ck('the bar is about the building again', /Make the Sawmill/.test(Z.bar) && !Z.stuck, Z);
  ck('no script error', errs.length === 0, errs);
}

/* ---------------- 2. who is told, and who is not ---------------- */
async function who(b) {
  const { say, ck } = walk(), { pg, errs } = await open(b);
  say('nothing is said to a robot that is not stuck');
  const N = await pg.evaluate(() => {
    const r = robots[0], o = {}, full = (res, n) => { for (const k in r.inv) r.inv[k] = 0; r.inv[res] = n == null ? r.cap : n; r.say = null; };
    const drop = () => { villageDrop(r, r.x, r.y); updateHud(); return fbAll().length; };
    player.village.got = { wood: 50 };
    GIVE(r, LOOP('tree', 'chop', 'site')); full('stone'); o.wanted = drop();
    const sells = LOOP('tree', 'chop', 'site'); sells[0].body[2].body.push({ t: 'goNear', opt: 'market', uid: 'x1' }, { t: 'drop', uid: 'x2' });
    GIVE(r, sells); full('wood'); o.sells = drop();
    const banks = LOOP('tree', 'chop', 'site'); banks[0].body.push({ t: 'bankAll', uid: 'x3' }); GIVE(r, banks); full('wood'); o.banks = drop();
    const chest = LOOP('tree', 'chop', 'site'); chest[0].body[2].body.push({ t: 'goNear', opt: 'chest', uid: 'x4' }, { t: 'drop', uid: 'x5' }); GIVE(r, chest); full('wood'); o.chest = drop();
    const by = LOOP('tree', 'chop', 'site'); by[0].body[2].body.push({ t: 'goNear', opt: 'tree', src: 'v', uid: 'x6' }, { t: 'drop', uid: 'x7' }); GIVE(r, by); full('wood'); o.variable = drop();
    GIVE(r, LOOP('tree', 'chop', 'site')); full('wood', 3); o.few = drop();
    full('wood'); o.yes = drop(); stopRobot(r); updateHud(); o.stopped = fbAll().length; startRobot(r);
    o.back = fbAll().length; player.village.got = { wood: 10 }; o.nextSite = fbAll().length; player.village.got = { wood: 50 };
    return o; });
  ck('the site still wants it; its program sells, banks or stores; the place is in a variable; three logs',
    !N.wanted && !N.sells && !N.banks && !N.chest && !N.variable && !N.few, N);
  ck('a full bag nobody wants is told, a stopped robot is not, and a site that wants it again ends it', N.yes === 1 && N.stopped === 0 && N.back === 1 && N.nextSite === 0, N);
  const H = await pg.evaluate(() => { const r = robots[0]; GIVE(r, LOOP('rock', 'mine', 'site')); r.inv.wood = 7; r.inv.stone = 1; player.village.got = { wood: 50 }; const n = villageDrop(r, r.x, r.y); updateHud(); return { n, stuck: fbAll().length, why: fbWhy(fbAll()) }; });
  ck('seven logs and one stone: the stone is taken, and the logs are said', H.n === 1 && H.stuck === 1 && /no more wood/.test(H.why), H);

  /* a site that has everything wants nothing more, so whatever is left in a bag
     stays there: the bar told of the bag, over the news of the whole evening */
  const D = await pg.evaluate(() => { const r = robots[0], v = player.village; GIVE(r, LOOP('tree', 'chop', 'site')); r.inv.wood = r.cap; v.got = { wood: 50, stone: 20 }; v.ready = Date.now(); villageDrop(r, r.x, r.y); updateHud();
    villageCardOpen(); const c = document.getElementById('vilCard'), k = [...c.children].map(e => e.className);
    const o = { stuck: fbAll().length, bar: journeyNext().title, order: k, go: !!c.querySelector('.fb-go') }; villageCardClose(); v.ready = 0; v.got = { wood: 50 }; return o; });
  ck('a site that has it all: the bar says it can be made, and the bag is on the card, under it', D.stuck === 1 && /Make the Sawmill/.test(D.bar) && D.go &&
    D.order.indexOf('vc-night') === 1 && D.order.indexOf('fb-row') === 2, D);

  say('more than one, and a program with nowhere to put it');
  const M = await pg.evaluate(() => { const s = robotSpot(); robots.length = 1; robots.push(makeRobot(s.x, s.y, null, 'timber')); const [a, c] = robots; player.village.got = { wood: 50, iron: 0 };
    GIVE(a, LOOP('tree', 'chop', 'site')); GIVE(c, LOOP('iron', 'mine', 'site')); a.inv.wood = a.cap; c.inv.iron = c.cap; villageDrop(a, 1, 1); villageDrop(c, 1, 1); updateHud();
    const s2 = journeyNext(); villageCardOpen(); const o = { t: s2.title, h: s2.hint, row: document.querySelector('#vilCard .fb-row').innerText.replace(/\s+/g, ' ') };
    document.querySelector('#vilCard .fb-go').click(); o.both = robots.map(r => fbEmpties(r)); o.said = document.getElementById('toasts').innerText; o.left = fbAll().length; return o; });
  ck('two at once: one line for both, and one tap for both', M.t === '2 bags stay full' && /The build site needs no more of it\./.test(M.h) && M.both.join() === 'true,true' && /2 robots sell the rest/.test(M.said) && M.left === 0, M);
  const G = await pg.evaluate(async () => { const r = robots[0]; robots[1].running = false; GIVE(r, [{ t: 'forever', uid: 'z1', body: [{ t: 'chop', uid: 'z2' }, { t: 'move', uid: 'z3' }, { t: 'drop', uid: 'z4' }] }]); r.inv.wood = r.cap; villageDrop(r, 1, 1); updateHud();
    villageCardOpen(); const g = document.querySelector('#vilCard .fb-go'), o = { label: g.innerText.trim(), blocks: document.querySelectorAll('#vilCard .fb-b').length, was: SHAPE(r) }; g.click(); await new Promise(q => setTimeout(q, 500));
    o.open = $('editor').classList.contains('open'); o.now = SHAPE(r); o.strip = !!fbHere(); navHome(); return o; });
  ck('with no walk to the site in it, the button opens the program and writes nothing', /Open the code editor/.test(G.label) && !G.blocks && G.open && G.now === G.was && !G.strip, G);
  const F = await pg.evaluate(() => { const r = robots[0]; r.routines.A = { params: [], body: [{ t: 'goNear', opt: 'site', uid: 'r1' }, { t: 'drop', uid: 'r2' }] };
    GIVE(r, [{ t: 'forever', uid: 'q1', body: [{ t: 'goNear', opt: 'tree', uid: 'q2' }, { t: 'chop', uid: 'q3' }, { t: 'call', fn: 'A', args: [], outs: [], uid: 'q4' }] }]); r.inv.wood = r.cap; villageDrop(r, 1, 1); fbFix(fbAll());
    return { a: r.routines.A.body.map(q => q.t + (q.opt || '')).join(), main: SHAPE(r).length }; });
  ck('a Drop inside a function gets them there', F.a === 'goNearsite,drop,goNearmarket,drop', F);
  const J = await pg.evaluate(() => { const st = journeyState().claimed, keep = st.order; delete st.order; const o0 = player.orders; player.orders = 0; const r = robots[0]; r.routines.A.body.length = 2; r.inv.wood = r.cap; villageDrop(r, 1, 1);
    const a = [fbAll().length, (journeyNext() || {}).id]; st.order = keep; player.orders = o0; return a; });
  ck('while the first steps last the bar is theirs', J[1] !== 'fullbag', J);
  ck('no script error', errs.length === 0, errs);
}

/* ---------------- 3. the night ---------------- */
async function night(b) {
  const { say, ck } = walk(), { pg, errs } = await open(b);
  say('six hours away, twelve logs short');
  const go = sell => pg.evaluate(async sell => {
    navHome(); CALM(); robots.length = 1; const r = robots[0], p = LOOP('tree', 'chop', 'site'); if (sell) p[0].body[2].body.push({ t: 'goNear', opt: 'market', uid: 's1' }, { t: 'drop', uid: 's2' });
    player.village = { open: 1, n: 1, got: { wood: 38 } }; villageSync(); GIVE(r, p); coins = 100; player.night = null; player.level = 5;
    nightCheck(6 * 3600000, Date.now() - 6 * 3600000);
    for (let i = 0; i < 200 && nightPending(); i++) await new Promise(q => setTimeout(q, 50));
    const R = nightState().r, k = R.bots[0]; return { got: player.village.got.wood, n: k.n, coins: k.coins, stop: k.stop && k.stop.why, to: k.to, purse: Math.round(coins) }; }, sell);
  const A = await go(false);
  ck('a robot with only the site to go to stops when the site has its wood', A.got === 50 && A.stop === 'site' && A.coins === 0, A);
  await wait(900);
  const row = await words(pg, '#questList .nt-why');
  ck('its row says why, with the button that puts it right', /already had all of what it brought, so its bag stayed full\. .*Sell the rest/.test(row), row);
  const was = await pg.evaluate(() => SHAPE(robots[0]));
  await pg.evaluate(() => document.querySelector('#questList .nt-fix').click()); await wait(120);
  const T = await pg.evaluate(() => ({ p: SHAPE(robots[0]), row: document.querySelector('#questList .nt-why').innerText.trim(), btn: !!document.querySelector('#questList .nt-fix'), open: $('quests').classList.contains('open') }));
  ck('one tap writes the two blocks, there and then, and says so', T.p.length > was.length && /"opt":"market"\},\{"t":"drop"\}/.test(T.p) && T.row === 'From now on it sells the rest.' && !T.btn && T.open, T);
  const B = await go(true);
  ck('a robot that sells the rest fills the site the same, and works all night', B.got === 50 && B.stop === null && B.n > A.n * 1.5, [A, B]);
  ck('…and what it sold is in the purse and in its row', B.coins > 40 && B.purse >= 100 + B.coins, B);
  ck('no script error', errs.length === 0, errs);
}

/* ---------------- 4. in Hebrew ---------------- */
async function hebrew(b) {
  const { say, ck } = walk(), { pg, errs } = await open(b, { he: true });
  say('every word of it in Hebrew');
  await pg.evaluate(() => { window.EN = sel => { const root = document.querySelector(sel); if (!root) return ['(nothing at ' + sel + ')']; const o = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const t = n.nodeValue.replace(/Robo-\d+|Timber-\d+/g, ''); if (/[A-Za-z]{2,}/.test(t) && n.parentElement.getBoundingClientRect().width) o.push(t.trim()); }
    root.querySelectorAll('[aria-label]').forEach(e => { const v = e.getAttribute('aria-label'); if (/[A-Za-z]{2,}/.test(v) && e.getBoundingClientRect().width) o.push('aria: ' + v); }); return o; }; });
  const left = [], look = async (n, sel) => { await wait(150); const r = await pg.evaluate(s => EN(s), sel); if (r.length) left.push([n, r]); };
  await world(pg, 4, 'robots[0].say');
  ck('what the robot says', await pg.evaluate(() => robots[0].say.txt === 'לא צריך עוד עץ!' && sayDir(robots[0].say.txt) === 'rtl' && sayDir('No!') === 'ltr'));
  await look('the bar', '#journey'); await pg.evaluate(() => villageCardOpen()); await look('the card', '#vilCard');
  await pg.evaluate(() => { villageCardClose(); $('codeBtn').click(); }); await wait(700); await pg.evaluate(() => { setTab('blocks'); updateHud(); }); await look('the strip', '#fsGoal');
  await pg.evaluate(() => document.querySelector('#fsGoal .fs-run').click()); await look('what is said after', '#toasts');
  await pg.evaluate(() => { navHome(); CALM(); toast('🏪 2 robots sell the rest from now on.'); }); await look('…of two', '#toasts');
  const every = await pg.evaluate(async () => { const box = document.createElement('div'); box.id = 'heBox'; box.style.cssText = 'position:fixed;left:0;top:0;width:300px;z-index:9999'; const add = t => { const d = document.createElement('div'); d.textContent = t; box.appendChild(d); };
    for (const w of ['The build site', 'The boat']) for (const k of ['wood', 'stone', 'iron', 'crystals', 'water', 'of it']) add(w + ' needs no more ' + k + '.');
    ['3 bags stay full', 'From now on it sells the rest.'].concat(Object.values(NIGHT_WHY)).forEach(add); document.body.appendChild(box); await new Promise(r => setTimeout(r, 200)); const o = EN('#heBox'); box.remove(); return o; });
  if (every.length) left.push(['every way of saying it', every]);
  ck('the bar, the card, the strip, the toasts and the report', left.length === 0, left);
  const D = await pg.evaluate(() => { const r = robots[0]; r.program[0].body[2].body.length = 2; r.inv.wood = r.cap; villageDrop(r, 1, 1); villageCardOpen(); const b = [...document.querySelectorAll('#vilCard .fb-b')].map(e => e.getBoundingClientRect().left); return b; });
  ck('the two blocks stand in the order they run, from the right', D.length === 2 && D[0] > D[1], D);
  ck('no script error', errs.length === 0, errs);
}

(async () => {
  const b = await chromium.launch(LAUNCH);
  const only = process.argv[2], all = { trap, who, night, hebrew };
  await Promise.all(Object.keys(all).filter(k => !only || only === k).map(k => all[k](b).catch(e => { fail++; LINES.push(['  ❌ ' + k + ' stopped: ' + String(e.stack || e).slice(0, 600)]); })));
  LINES.forEach(o => console.log(o.join('\n')));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
