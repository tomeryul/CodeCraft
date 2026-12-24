/* The blocks that make real algorithms possible, and when a player gets them:
   🧮 sums, "and / or", 🛑 out of a loop, 📋 lists, functions with names, and
   what 📖 Read can find out in the world.
   Four things are held here. A block does the same thing on a board and in the
   world, and the thing Python would do. The two chapters that teach them can be
   solved, only with what they hand out, and not without the idea. Nothing
   reaches a player before the level that teaches it, and nothing a save already
   had is taken away. And the chips are picked with real taps, in both languages.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/algorithms.js */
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

async function boot(b, lang) {
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(l => localStorage.setItem('codecraft_lang', l), lang);
  await pg.goto(APP); await wait(1000);
  await pg.evaluate(() => { ageSet(true); $('playBtn').click(); }); await wait(1200);
  await pg.evaluate(() => {
    player.fresh = false; if (typeof HELD !== 'undefined') HELD.length = 0;
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false); navHome(); tutSet(0); tut.done = true;
    player.academy = {}; TUTS.forEach(t => player.academy[t.id] = 1);
    Object.assign(totals, { collected: 200, earned: 600, laps: 1, bags: 1 }); player.orders = 1; player.palMore = true;
    JOURNEY.forEach(s => journeyState().claimed[s.id] = 1);
    while (robots.length < 2) robots.push(makeRobot(homePos.x + robots.length, homePos.y + 1));

    window.__V = x => typeof x === 'string' ? { k: 'var', name: x } : { k: 'num', n: x };
    /* a board with a row of numbers, and a program run on it to its end */
    window.__board = (nums, prog, o) => {
      o = o || {};
      const si = window.setInterval; window.setInterval = () => 0;
      const S = mgSuccess; let won = false; mgSuccess = () => { won = true; mgStop(); };
      const T = window.toast; const said = []; window.toast = t => said.push(String(t));
      const row = nums.map((n, i) => [i, 1, n]);
      mgEnter({ id: 'custom', em: '🧪', name: 'x', diff: 1, coins: 0, xp: 0, maxBlocks: o.max || 60, gw: Math.max(5, nums.length + 1), gh: 2,
        allowed: CHALLENGE_BLOCKS.concat(['calc', 'andor', 'brk'], LIST_BLOCKS), start: { x: 0, y: 1, dir: 1 }, cells: [], tiles: [],
        initial: row, goalType: 'answer', question: 'q', expect: o.expect, cases: [{ initial: row, expect: o.expect }] });
      const out = {};
      if (typeof prog === 'string') {
        const p = pyParse(prog, pyCtx());
        if (!p.ok) out.err = p.err.key + '@' + p.err.line;
        else { mgRobot.program = p.program; mgRobot.routines = p.routines; for (const id of ROUTINE_IDS) routineOf(mgRobot, id); }
        out.same = p.ok && pyCanonOf(pyParse(pyDoc(mgRobot), pyCtx())) === pyCanon(mgRobot);
      } else { mgRobot.program = prog.main || prog; mgRobot.routines = prog.routines || {}; for (const id of ROUTINE_IDS) routineOf(mgRobot, id); reUid(mgRobot.program); }
      mgRun(); let n = 0;
      for (; n < 20000 && mgState && mgState.running; n++) mgTick();
      out.won = won; out.steps = n; out.toast = said; out.vars = JSON.stringify(mgRobot.vars);
      mgSuccess = S; window.setInterval = si; window.toast = T; mgExit(false);
      return out;
    };
    /* the same program in the world, beat by beat, till it ends */
    window.__world = (prog, o) => {
      const r = robots[0]; stopRobot(r);
      r.program = prog.main || prog; r.routines = prog.routines || {}; for (const id of ROUTINE_IDS) routineOf(r, id);
      reUid(r.program); r.vars = {}; Object.assign(r, (o && o.set) || {});
      startRobot(r); let n = 0;
      for (; n < 4000 && r.running; n++) tickRobot(r);
      const out = { beats: n, ended: !r.running, vars: JSON.stringify(r.vars) };
      stopRobot(r); return out;
    };
  });
  return { pg, errs };
}

(async () => {
  const b = await chromium.launch(LAUNCH);
  const { pg, errs } = await boot(b, 'en');

  console.log('▶ 🧮 a sum is the one Python does');
  const C = await pg.evaluate(() => {
    const bad = []; let n = 0;
    const T = [[7, '+', 5, 12], [7, '-', 9, -2], [6, '*', 7, 42], [17, '/', 5, 3], [17, '%', 5, 2], [-7, '/', 2, -4], [-7, '%', 2, 1], [7, '%', -2, -1], [7, '/', -2, -4],
      [5, '/', 0, 0], [5, '%', 0, 0], ['3', '*', 2, 6], ['tree', '+', 2, 2], [[1, 2], '+', 2, 2], [undefined, '+', 4, 4], [1e12, '*', 1e12, 1e12], [-1e12, '*', 9, -1e12]];
    for (const [a, o, c, w] of T) { n++; if (calcOf(a, o, c) !== w) bad.push([a, o, c, calcOf(a, o, c), w]); }
    /* what is shared out and what is left over always fit together */
    for (let a = -30; a <= 30; a++) for (let c = -9; c <= 9; c++) if (c) { n++;
      const q = calcOf(a, '/', c), m = calcOf(a, '%', c); if (q * c + m !== a || (m && Math.sign(m) !== Math.sign(c))) bad.push([a, c, q, m]); }
    return { n, bad: bad.slice(0, 4) };
  });
  ck(C.n + ' sums, below zero and by nought too', C.bad.length === 0, C.bad);

  console.log('▶ 📋 a list, from both ends and past them');
  const L = await pg.evaluate(() => {
    const go = (setup, t) => { const r = { vars: setup }; memAct(r, t); return JSON.stringify(r.vars); };
    const V = __V, o = {};
    o.add = go({ l: [1] }, { t: 'listAdd', list: 'l', val: V(4) });
    o.addNew = go({}, { t: 'listAdd', list: 'l', val: V(4) });
    o.get = go({ l: [5, 6, 7] }, { t: 'listGet', name: 'x', list: 'l', at: V(2) });
    o.getLast = go({ l: [5, 6, 7] }, { t: 'listGet', name: 'x', list: 'l', at: V(-1) });
    o.getPast = go({ l: [5, 6, 7] }, { t: 'listGet', name: 'x', list: 'l', at: V(3) });
    o.getNone = go({ l: 3 }, { t: 'listGet', name: 'x', list: 'l', at: V(0) });
    o.set = go({ l: [5, 6], v: 9 }, { t: 'listSet', list: 'l', at: V(1), val: V('v') });
    o.setPast = go({ l: [5] }, { t: 'listSet', list: 'l', at: V(1), val: V(2) });
    o.popL = go({ l: [5, 6, 7] }, { t: 'listPop', name: 'x', list: 'l', end: 'last' });
    o.popF = go({ l: [5, 6, 7] }, { t: 'listPop', name: 'x', list: 'l', end: 'first' });
    o.pop0 = go({ l: [] }, { t: 'listPop', name: 'x', list: 'l', end: 'last' });
    o.full = JSON.parse(go({ l: Array(LIST_MAX).fill(1) }, { t: 'listAdd', list: 'l', val: V(4) })).l.length;
    o.text = valText([1, 'tree', 3]);
    /* two boxes, one list, as in Python; and a list is never put in a list */
    const r = { vars: { l: [1] } }; memAct(r, { t: 'setVar', name: 'm', val: V('l') }); memAct(r, { t: 'listAdd', list: 'm', val: V(2) }); memAct(r, { t: 'listAdd', list: 'l', val: V('m') });
    o.one = JSON.stringify(r.vars.l);
    return o;
  });
  ck('add, look, put and take do what they say', L.add === '{"l":[1,4]}' && L.addNew === '{"l":[4]}' && L.get === '{"l":[5,6,7],"x":7}' && L.getLast === '{"l":[5,6,7],"x":7}' &&
    L.set === '{"l":[5,9],"v":9}' && L.popL === '{"l":[5,6],"x":7}' && L.popF === '{"l":[6,7],"x":5}', L);
  ck('a place that is not there is 0, and changes nothing', L.getPast === '{"l":[5,6,7],"x":0}' && L.getNone === '{"l":3,"x":0}' && L.setPast === '{"l":[5]}' && L.pop0 === '{"l":[],"x":0}', L);
  ck('it stops growing before the phone does', L.full === 100, L.full);
  ck('it is said the way Python prints it, two names can hold the same one, and none goes into another', L.text === '[1, tree, 3]' && L.one === '[1,2,0]', L);

  console.log('▶ two questions in one');
  const Q = await pg.evaluate(() => {
    const cmp = (v, op, n) => ({ var: v, op, val: __V(n) }), bad = [];
    const ev = (c, v) => { const P = __board([v], [{ t: 'read', name: 'v', src: 'here' }, { t: 'setVar', name: 'y', val: __V(0) }, { t: 'if', cond: c, body: [{ t: 'setVar', name: 'y', val: __V(1) }], els: [] }]);
      return JSON.parse(P.vars).y === 1; };
    for (const v of [2, 3, 4, 6, 7]) {
      const W = [[{ and: [cmp('v', '>=', 3), cmp('v', '<=', 6)] }, v >= 3 && v <= 6], [{ or: [cmp('v', '<', 3), cmp('v', '>', 6)] }, v < 3 || v > 6],
        [{ and: ['brickHere', '!blocked', cmp('v', '=', 4)] }, v === 4], [{ or: ['!brickHere', cmp('v', '>=', 7), cmp('v', '=', 2)] }, v >= 7 || v === 2],
        [{ and: ['!brickHere', cmp('v', '!=', 4)] }, false], [cmp('v', '>=', 4), v >= 4], [cmp('v', '<=', 4), v <= 4]];
      W.forEach(([c, w], i) => { if (ev(c, v) !== w) bad.push([v, i]); });
    }
    return bad;
  });
  ck('and is every one, or is any one; not, ≥ and ≤ go inside them', Q.length === 0, Q);

  console.log('▶ 🛑 out of a loop');
  const K = await pg.evaluate(() => {
    const V = __V, set = (n, v) => ({ t: 'setVar', name: n, val: V(v) }), inc = (n, k) => ({ t: 'changeVar', name: n, n: k === undefined ? 1 : k }), brk = { t: 'brk' };
    const at = (n, k) => ({ t: 'if', cond: { var: n, op: '=', val: V(k) }, body: [brk], els: [] });
    const run = p => { const x = __board([1], JSON.parse(JSON.stringify(p))), y = __world(JSON.parse(JSON.stringify(p))); return x.vars === y.vars ? JSON.parse(x.vars) : { board: x.vars, world: y.vars }; };
    const o = {};
    for (const [k, lp] of Object.entries({ forever: { t: 'forever' }, repeat: { t: 'repeat', n: 9 }, whileLoop: { t: 'whileLoop', cond: { var: 'a', op: '<', val: V(99) } }, countLoop: { t: 'countLoop', name: 'i', to: 9 } }))
      o[k] = run([set('a', 0), Object.assign({}, lp, { body: [inc('a'), at('a', 4), inc('b')] }), set('done', 1)]);
    o.each = run([{ t: 'listNew', list: 'l' }, { t: 'listAdd', list: 'l', val: V(4) }, { t: 'listAdd', list: 'l', val: V(5) }, { t: 'listAdd', list: 'l', val: V(6) },
      { t: 'eachLoop', name: 'x', list: 'l', body: [at('x', 5), inc('s', V('x'))] }]);
    o.inner = run([set('n', 0), { t: 'repeat', n: 3, body: [set('a', 0), { t: 'forever', body: [inc('a'), inc('n'), at('a', 2)] }] }]);
    o.fn = run({ main: [set('n', 0), { t: 'repeat', n: 3, body: [{ t: 'call', fn: 'A', args: [], outs: ['r'] }, inc('n')] }], routines: { A: { params: [], body: [brk, { t: 'ret', vals: [V(7)] }] } } });
    o.lost = run([brk, set('ok', 1)]);
    return o;
  });
  ck('every kind of loop is left at once, and the program goes on after it', ['forever', 'repeat', 'whileLoop', 'countLoop'].every(k => K[k].a === 4 && K[k].b === 3 && K[k].done === 1), K);
  ck('only the loop it stands in: the one round it goes on, and a function never breaks its caller’s', K.each.s === 4 && K.inner.n === 6 && K.fn.n === 3 && K.fn.r === 7, K);
  ck('with no loop round it, it does nothing', K.lost.ok === 1, K.lost);

  console.log('▶ the same program does the same thing on a board and in the world');
  const D = await pg.evaluate(() => {
    let seed = 41; const rnd = n => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % n; };
    const N = ['x', 'y', 'n'], LL = ['l', 'm'], V = () => rnd(2) ? __V(N[rnd(3)]) : __V(rnd(15) - 4), pick = a => a[rnd(a.length)];
    const cond = () => { const c = () => ({ var: pick(N), op: pick(OPS), val: V() }); return rnd(3) ? c() : { [pick(['and', 'or'])]: rnd(2) ? [c(), c()] : [c(), c(), c()] }; };
    const gen = (d, lp, fn) => { const L = [];
      for (let i = 2 + rnd(3); i > 0; i--) { const k = rnd(d > 2 ? 9 : 14);
        L.push(k === 0 ? { t: 'setVar', name: pick(N), val: V() } : k === 1 ? { t: 'changeVar', name: pick(N), n: rnd(2) ? rnd(7) - 3 : __V(pick(N)) }
          : k < 4 ? { t: 'calc', name: pick(N), a: V(), op: pick(CALC_OPS), b: V() } : k === 4 ? { t: 'listAdd', list: pick(LL), val: V() }
          : k === 5 ? { t: 'listGet', name: pick(N), list: pick(LL), at: V() } : k === 6 ? { t: 'listSet', list: pick(LL), at: V(), val: V() }
          : k === 7 ? { t: 'listPop', name: pick(N), list: pick(LL), end: pick(['first', 'last']) } : k === 8 ? { t: 'read', name: pick(N), src: 'len', opt: pick(LL) }
          : k === 9 ? { t: 'if', cond: cond(), body: gen(d + 1, lp, fn).concat(lp && rnd(2) ? [{ t: 'brk' }] : []), els: rnd(2) ? gen(d + 1, lp, fn) : [] }
          : k === 10 ? { t: 'eachLoop', name: pick(N), list: pick(LL), body: gen(d + 1, 1, fn) } : k === 11 ? { t: 'countLoop', name: pick(N), to: rnd(2) ? rnd(5) : __V(pick(N)), body: gen(d + 1, 1, fn) }
          : k === 12 ? { t: 'repeat', n: 1 + rnd(4), body: gen(d + 1, 1, fn) } : fn ? { t: 'listNew', list: pick(LL) } : { t: 'call', fn: 'A', args: [V(), V()], outs: ['y'] }); }
      return L; };
    const bad = []; let ran = 0, py = 0;
    for (let i = 0; i < 170; i++) {
      const P = { main: [{ t: 'listNew', list: 'l' }, { t: 'listNew', list: 'm' }].concat(gen(0, 0, 0)), routines: { A: { params: ['x', 'n'], body: gen(1, 0, 1).concat([{ t: 'ret', vals: [__V('x')] }]) } } };
      const cp = () => JSON.parse(JSON.stringify(P));
      const a = __board([1], cp(), { max: 999 }), w = __world(cp());
      if (!w.ended || a.toast.some(t => /too many|never ends/.test(t))) continue;       // one that never ends says so, and is not what this is about
      ran++; if (a.vars !== w.vars && bad.length < 2) bad.push([JSON.stringify(P).slice(0, 700), a.vars, w.vars]);
    }
    return { ran, bad };
  });
  ck(D.ran + ' random programs of sums, lists, loops and functions leave the same boxes', D.ran > 100 && D.bad.length === 0, D);

  console.log('▶ algorithms, typed as Python');
  const A = await pg.evaluate(() => {
    const row = 'nums = []\nwhile robot.on_block():\n    v = robot.read()\n    nums.append(v)\n    robot.move()\n';
    const T = {
      gcd: [[48, 36], 12, 'a = robot.read()\nb = robot.read_ahead()\nwhile b != 0:\n    r = a % b\n    a = b\n    b = r\nrobot.say(a)'],
      prime: [[97], 1, 'n = robot.read()\nd = 2\np = 1\nwhile d < n:\n    r = n % d\n    if r == 0:\n        p = 0\n        break\n    d = d + 1\nrobot.say(p)'],
      fib: [[10], 55, 'def fib(n):\n    if n < 2:\n        return n\n    a = n - 1\n    x = fib(a)\n    b = n - 2\n    y = fib(b)\n    s = x + y\n    return s\nk = robot.read()\nz = fib(k)\nrobot.say(z)'],
      sort: [[5, 2, 8, 4, 1, 9, 3, 7], '[1, 2, 3, 4, 5, 7, 8, 9]', row + 'n = len(nums)\nn = n - 1\nfor i in range(1, n + 1):\n    for j in range(1, n + 1):\n        k = j - 1\n        a = nums[k]\n        b = nums[j]\n        if a > b:\n            nums[k] = b\n            nums[j] = a\nrobot.say(nums)'],
      search: [[2, 3, 5, 8, 11, 14, 20], 5, row + 'lo = 0\nhi = len(nums)\nwhile lo < hi:\n    m = lo + hi\n    m = m // 2\n    x = nums[m]\n    if x < 14:\n        lo = m + 1\n    else:\n        hi = m\nrobot.say(lo)'],
      max2: [[4, 9, 7], 9, 'def best(a, b):\n    if a > b:\n        return a\n    return b\nm = 0\nwhile robot.on_block():\n    v = robot.read()\n    m = best(m, v)\n    robot.move()\nrobot.say(m)'],
      power: [[3], 59049, 'n = robot.read()\nx = 1\nfor i in range(1, 11):\n    x = x * n\nrobot.say(x)'],
      both: [[1, 3, 5, 6, 9], 3, 'c = 0\nwhile robot.on_block():\n    v = robot.read()\n    if v >= 3 and v <= 6:\n        c = c + 1\n    robot.move()\nrobot.say(c)']
    };
    const o = {}; for (const k in T) { const r = __board(T[k][0], T[k][2], { expect: T[k][1] }); o[k] = { won: r.won, same: r.same, err: r.err, steps: r.steps }; }
    return o;
  });
  ck('gcd, primes, recursion, a sort of eight, binary search …: each says the right answer', Object.values(A).every(r => r.won), A);
  ck('…and each reads back as the same Python', Object.values(A).every(r => r.same), A);

  console.log('▶ remembering takes hardly any time, and nothing runs for ever');
  const F = await pg.evaluate(async () => {
    const o = {}, V = __V;
    /* forty things to remember, then a step: in the world they are over in a few beats */
    const forty = []; for (let i = 0; i < 40; i++) forty.push({ t: 'calc', name: 'x', a: V('x'), op: '+', b: V(1) });
    o.world = __world(forty).beats;
    /* on a board, the timer takes several of them in the time of one step */
    const si = window.setInterval; let tick = null; window.setInterval = f => { tick = f; return 0; };
    mgEnter({ id: 'custom', em: '🧪', name: 'x', diff: 1, coins: 0, xp: 0, maxBlocks: 99, gw: 5, gh: 2, allowed: CHALLENGE_BLOCKS.concat(['calc']), start: { x: 0, y: 1, dir: 1 }, cells: [], tiles: [], initial: [], goalType: 'answer', question: 'q', expect: 1 });
    const T = window.toast; window.toast = () => {};
    const time = p => { mgStop(); mgRobot.program = JSON.parse(JSON.stringify(p)); reUid(mgRobot.program); tick = null; mgRun(); let n = 0; for (; n < 5000 && mgState.running; n++) mgRunTick(); return { n, ms: mgState.ms || null }; };
    o.think = time(forty).n; o.steps = mgState.steps;
    mgExit(false); window.setInterval = si;
    /* one that never ends, and a function with no way out, are stopped and say so */
    const said = []; window.toast = t => said.push(String(t));
    o.loop = __board([1], [{ t: 'forever', body: [{ t: 'changeVar', name: 'x', n: 1 }] }]);
    o.deep = __board([1], { main: [{ t: 'call', fn: 'A', args: [], outs: [] }], routines: { A: { params: [], body: [{ t: 'call', fn: 'A', args: [], outs: [] }] } } });
    window.toast = T;
    o.loop = { n: o.loop.steps, t: o.loop.toast }; o.deep = { n: o.deep.steps, t: o.deep.toast };
    return o;
  });
  ck('forty sums in the world are over in a handful of beats', F.world <= 8, F.world);
  ck('an endless loop of remembering is stopped, and so is a function that never comes back', F.loop.n < 5000 && F.deep.n < 5000 && F.deep.t.length > 0, F);

  console.log('▶ 📖 Read, in the world');
  const R0 = await pg.evaluate(() => {
    const r = robots[0], o = {}; stopRobot(r);
    const inv = r.inv; r.inv = { wood: 3, iron: 1 }; stash.wood = 7;
    const rd = (src, opt) => lookUp(r, { t: 'read', name: 'x', src, opt });
    o.bag = [rd('bag', 'wood'), rd('bag', 'iron'), rd('bag', 'stone')]; o.bank = rd('bank', 'wood');
    const w = walkNearest(r, 'tree'); o.dist = rd('dist', 'tree'); o.way = w.path.length;
    o.none = rd('dist', 'site') === undefined; r.inv = inv;
    o.offer = readSources({ src: 'bag' });
    return o;
  });
  ck('how much of it is in the bag and in the bank', R0.bag.join() === '3,1,0' && R0.bank === 7, R0);
  ck('how far the nearest one is, on foot: the steps 🚶 Walk To would take', R0.dist === R0.way && R0.dist > 0, R0);

  console.log('▶ the two chapters');
  const H = await pg.evaluate(() => {
    const o = { lv: [], bad: [] }, si = window.setInterval; window.setInterval = () => 0;
    const seen = new Set(PUZZLE_PACKS.filter(p => !['numbers', 'lists'].includes(p.id)).flatMap(p => p.stages.flatMap(s => s.allowed)));
    for (const id of ['numbers', 'lists']) puzzlePack(id).stages.forEach((s, i) => {
      const k = id + (i + 1), p = puzzlePack(id);
      const go = prog => { packEnter(p, i); applyProg(mgRobot, JSON.parse(JSON.stringify(prog))); const S = mgSuccess, T = window.toast; let won = false; mgSuccess = () => { won = true; mgStop(); }; window.toast = () => {};
        mgRun(); for (let n = 0; n < 9000 && mgState.running; n++) mgTick(); mgSuccess = S; window.toast = T; const size = progSize(mgRobot); mgExit(false); return { won, size }; };
      const sol = go(s.sol), types = new Set(), w = l => (l || []).forEach(b => { types.add(b.t); if (b.cond) { if (condJoin(b.cond)) types.add('andor'); condEach(b.cond, c => { if (isCmp(c) && (c.op === '>=' || c.op === '<=')) types.add('andor'); }); } w(b.body); w(b.els); });
      w(s.sol);
      if (!sol.won) o.bad.push(k + ' its answer does not win'); if (sol.size > s.maxBlocks) o.bad.push(k + ' over budget');
      if ([...types].some(t => !s.allowed.includes(t))) o.bad.push(k + ' uses a block it does not hand out');
      /* (the first one hands out Move as well: walking to the second number is the other way to read it) */
      const spare = s.allowed.filter(t => !types.has(t) && !(k === 'numbers1' && t === 'move'));
      if (spare.length) o.bad.push(k + ' hands out a block it has no use for: ' + spare);
      if (!s.cases.some(c => c.hidden)) o.bad.push(k + ' has no secret row');
      const fresh = s.allowed.filter(t => !seen.has(t)); fresh.forEach(t => seen.add(t)); o.lv.push([k, fresh.join('+')]);
      if (s.preset && go(s.preset).won) o.bad.push(k + ' is won by what it hands out');
      /* the best answer the last case does not need: a program that only says the first answer */
      if (go([{ t: 'say', val: typeof s.cases[0].expect === 'number' ? { k: 'num', n: s.cases[0].expect } : { k: 'str', s: s.cases[0].expect } }]).won) o.bad.push(k + ' is won by a guess');
    });
    window.setInterval = si; return o;
  });
  ck('sixteen levels: each is solved inside its budget with what it hands out, nothing spare, a secret row, no guessing', H.lv.length === 16 && H.bad.length === 0, H.bad);
  ck('at most two new things in a level, and the new ones come one by one', H.lv.every(([, f]) => f.split('+').filter(Boolean).length <= 2) &&
    H.lv.filter(([, f]) => f).map(([k, f]) => k + ':' + f).join(' ') === 'numbers1:calc numbers3:andor numbers5:brk lists1:listNew+listAdd lists2:listGet lists3:eachLoop lists5:listPop lists8:listSet', H.lv);
  const N = await pg.evaluate(() => {
    /* the thing each level is about cannot be left out */
    const cp = x => JSON.parse(JSON.stringify(x)), o = {}, si = window.setInterval; window.setInterval = () => 0;
    const go = (id, i, f) => { const p = puzzlePack(id), sol = f(cp(p.stages[i].sol)); packEnter(p, i); applyProg(mgRobot, sol); const S = mgSuccess, T = window.toast; let won = false; mgSuccess = () => { won = true; mgStop(); }; window.toast = () => {};
      mgRun(); for (let n = 0; n < 9000 && mgState.running; n++) mgTick(); mgSuccess = S; window.toast = T; mgExit(false); return won; };
    const iff = (l, f) => l.forEach(b => { if (b.t === 'if') f(b); iff(b.body || [], f); iff(b.els || [], f); });
    const drop = (l, t) => { for (let i = l.length - 1; i >= 0; i--) { if (l[i].t === t) l.splice(i, 1); else { drop(l[i].body || [], t); drop(l[i].els || [], t); } } };
    o.half = go('numbers', 2, s => { iff(s, b => { b.cond = b.cond.and[0]; }); return s; });
    o.ge = go('numbers', 2, s => { iff(s, b => { b.cond.and[0].op = '>'; b.cond.and[1].op = '<'; }); return s; });
    o.twice = go('numbers', 3, s => { const w = s.find(b => b.t === 'whileLoop').body, i = w.findIndex(b => b.t === 'if'), q = w[i]; w.splice(i, 1, { t: 'if', cond: q.cond.or[0], body: q.body, els: [] }, { t: 'if', cond: q.cond.or[1], body: cp(q.body), els: [] }); return s; });
    o.go = go('numbers', 4, s => { drop(s, 'brk'); return s; });
    o.seen = go('lists', 5, s => { drop(s, 'brk'); return s; });
    window.setInterval = si; return o;
  });
  ck('without its idea a level is lost: one question of two, > for ≥, two Ifs for one “or”, no 🛑', Object.values(N).every(v => v === false), N);

  console.log('▶ a block arrives with the level that teaches it, and not before');
  const U = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), o = { steps: [] };
    const open = () => Object.keys(LOCK_NEED).filter(k => unlocks[k]).join(' ');
    const pal = () => { renderPalette(); return [...document.querySelectorAll('#palette .pblk[data-t]')].filter(e => !e.classList.contains('locked')).map(e => e.dataset.t); };
    player.village = { open: 1, n: 0, got: {} }; player.stars = {}; for (const k of Object.keys(player.projects || {})) delete player.projects[k];
    Object.assign(unlocks, unlocksFrom(null)); totals.earned = 0; totals.laps = 0; totals.collected = 0; robots[0].program = []; const J = journeyState(), had = J.claimed, two = robots[1]; J.claimed = {}; robots.length = 1; $('editor').classList.add('open'); setTab('blocks');
    checkUnlocks(); o.start = open(); o.pal0 = pal(); o.lock0 = [...document.querySelectorAll('#palette .lockmsg')].length;
    J.claimed = had; robots.push(two); totals.collected = 9; totals.earned = 9; checkUnlocks(); totals.laps = 3; checkUnlocks(); o.steps.push(open());
    const solve = (id, to) => { for (let i = 0; i < to; i++) player.stars['pack_' + id + '_' + i] = 1; checkUnlocks(); o.steps.push(open()); };
    solve('machine', puzzlePack('machine').stages.length); solve('errands', puzzlePack('errands').stages.length);
    player.village.n = 6; villageSync(); checkUnlocks(); o.steps.push(open());
    solve('algo', 1); solve('algo', 2); solve('algo', 5); solve('algo', 6); solve('algo', 7);
    solve('numbers', 1); solve('numbers', 2); solve('numbers', 4); solve('numbers', 6); solve('lists', 2); solve('lists', 3);
    o.locks = document.querySelectorAll('#palette .lockmsg').length; o.pal1 = pal(); o.next = lockNext() || null;
    HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    return o;
  });
  ck('a new player starts with none of it, and is told of one thing to come', U.start === '' && U.lock0 === 1 && !U.pal0.some(t => ['repeat', 'if', 'calc', 'brk', 'read', 'listNew', 'call'].includes(t)), U);
  ck('they come one at a time, in the order they are learned', JSON.stringify(U.steps) === JSON.stringify(['loops logic', 'loops logic team', 'loops logic team smart', 'loops logic water team smart read',
    'loops logic water team smart read', 'loops logic water team smart read vars', 'loops logic water team smart read vars', 'loops logic water team smart read vars funcs', 'loops logic water team smart read vars funcs', 'loops logic water team smart read vars funcs',
    'loops logic water team smart read vars funcs calc', 'loops logic water team smart read vars funcs calc andor', 'loops logic water team smart read vars funcs calc andor brk', 'loops logic water team smart read vars funcs calc andor brk',
    'loops logic water team smart read vars funcs calc andor brk lists']), U.steps);
  ck('at the end of the road every block is there, and nothing is locked', U.locks === 0 && U.next === null && ['calc', 'brk', 'read', 'call', 'ret', 'listNew', 'listSet', 'eachLoop'].every(t => U.pal1.includes(t)), U);

  const O = await pg.evaluate(() => {
    const o = {}, keep = Object.assign({}, unlocks);
    const on = u => Object.entries(unlocksFrom(u)).filter(e => e[1]).map(e => e[0]).sort().join(' ');
    o.old = on({ loops: true, logic: true, smart: false, team: true, vars: true });      // a save from before v292
    o.older = on({ loops: true, logic: true, smart: false, team: false, vars: false });
    o.now = on({ loops: true, vars: true, funcs: false, read: true });
    o.junk = [on(null), on('x'), on([])].join('|');
    /* a palette with some of it */
    Object.assign(unlocks, unlocksFrom({ loops: 1, logic: 1, vars: 1 })); o.smart = typeOpen('calc') + ',' + typeOpen('setVar') + ',' + typeOpen('brk') + ',' + typeOpen('repeat');
    o.need = typeNeed('calc');
    Object.assign(unlocks, keep); return o;
  });
  ck('a save from before keeps all it had, functions and 📖 Read with the boxes, and is given nothing it never met', O.old === 'funcs logic loops read team vars' && O.older === 'logic loops' && O.now === 'loops read vars' && O.junk === '||', O);
  ck('a block still shut says how to open it', O.smart === 'false,true,false,true' && /Numbers/.test(O.need), O);

  const DS = await pg.evaluate(async () => {
    const o = {}, keep = Object.assign({}, unlocks);
    Object.assign(unlocks, unlocksFrom({ loops: 1, logic: 1 }));
    o.none = flatLater({ allowed: ['move'] }).length; o.has = flatLater({ allowed: ['move', 'calc'] }).join();
    Object.assign(unlocks, keep); o.all = flatLater({ allowed: [] }).join();
    o.own = [flatOwnBlocks({ allowed: ['move', 'if'] }), flatOwnBlocks({ allowed: ['move', 'listNew'] }), flatOwnBlocks({ allowed: ['andor'] })].join();
    return o;
  });
  ck('a level’s maker is offered only what they have learned, and a level that uses it goes up with its list of blocks', DS.none === 0 && DS.has === 'calc' && DS.all === 'brk,andor,calc,listNew,listAdd,listGet,listSet,listPop,eachLoop' && DS.own === 'false,true,true', DS);

  console.log('▶ it is saved and sent whole, and what comes in is cleaned');
  const SV = await pg.evaluate(() => {
    const V = __V, o = {};
    const P = [{ t: 'listNew', list: 'nums' }, { t: 'calc', name: 'x', a: V('y'), op: '%', b: V(3) }, { t: 'listAdd', list: 'nums', val: V('x') }, { t: 'listGet', name: 'x', list: 'nums', at: V(-1) }, { t: 'listSet', list: 'nums', at: V('i'), val: V(4) },
      { t: 'listPop', name: 'x', list: 'nums', end: 'first' }, { t: 'countLoop', name: 'i', to: V('n'), body: [{ t: 'brk' }] }, { t: 'eachLoop', name: 'x', list: 'nums', body: [{ t: 'if', cond: { and: ['!bagFull', { var: 'x', op: '>=', val: V(3) }] }, body: [], els: [] }] },
      { t: 'read', name: 'x', src: 'dist', opt: 'tree' }, { t: 'read', name: 'x', src: 'len', opt: 'nums' }, { t: 'call', fn: 'C', args: [V('x')], outs: ['x', 'y'] }];
    robots[0].program = JSON.parse(JSON.stringify(P)); reUid(robots[0].program); robots[0].routines = { C: { name: 'fetch', params: ['n'], body: [{ t: 'chop' }] } }; for (const id of ROUTINE_IDS) routineOf(robots[0], id);
    const was = pyDoc(robots[0]), d = JSON.parse(JSON.stringify(buildSave()));
    applySave(d); o.same = pyDoc(robots[0]) === was; o.name = fnName(robots[0], 'C');
    /* a save, or a friend's level, somebody wrote by hand */
    const E = JSON.parse(JSON.stringify(d));
    E.robots[0].program = [{ t: 'calc', name: 7, a: { k: 'evil' }, op: '**', b: null }, { t: 'listAdd', list: '<img>', val: [[1]] }, { t: 'if', cond: { and: [] }, body: [] }, { t: 'if', cond: { and: [{ and: ['x'] }, 5, { var: 'x', op: '~', val: {} }] }, body: [] },
      { t: 'eachLoop', list: {}, body: 5 }, { t: 'listPop', end: 'middle' }, { t: 'read', src: 'dist', opt: '__proto__' }, { t: 'countLoop', to: { k: 'var', name: {} } }];
    E.robots[0].routines = { C: { name: '__proto__!', params: 5, body: {} }, A: 5 };
    applySave(E); stopRobot(robots[0]); o.ran = '';
    try { renderProgram(); setTab('rules'); setTab('blocks'); pyDoc(robots[0]); startRobot(robots[0]); for (let i = 0; i < 60; i++) tickRobot(robots[0]); o.ran = 'ok'; } catch (e) { o.ran = String(e); }
    stopRobot(robots[0]);
    o.html = $('programEl').querySelector('img') ? 'img' : ''; o.polluted = ({}).evil;
    applySave(d); renderProgram();
    return o;
  });
  ck('every new block, a named function and a joined question come back from a save as they were', SV.same && SV.name === 'fetch', SV);
  ck('a save written by hand opens, draws and runs', SV.ran === 'ok' && !SV.html, SV);

  console.log('▶ the chips, with real taps');
  await pg.evaluate(() => {
    for (const k in unlocks) unlocks[k] = true; HELD.length = 0; document.querySelectorAll('#ccCele,#toasts .toast').forEach(e => e.remove());
    const V = __V; robots[0].routines = {}; for (const id of ROUTINE_IDS) routineOf(robots[0], id); selRobot = 0;
    R().program = [{ t: 'calc', name: 'x', a: V('d'), op: '+', b: V(2) }, { t: 'if', cond: { var: 'x', op: '>', val: V(3) }, body: [{ t: 'listAdd', list: 'nums', val: V('x') }], els: [] }, { t: 'read', name: 'w', src: 'bag', opt: 'wood' }, { t: 'brk' }];
    reUid(R().program); renderPalette(); $('editor').classList.add('open', 'max'); setTab('blocks'); edTarget = 'main'; renderProgram();
  }); await wait(500);
  const prog = () => pg.evaluate(() => JSON.stringify(R().program, (k, v) => k === 'uid' ? undefined : v));
  const tap = async (s, ms) => { await pg.evaluate(q => { const e = document.querySelector(q); if (e) e.scrollIntoView({ block: 'center' }); }, s); await pg.tap(s, { timeout: 4000 }); await wait(ms || 260); };
  const row = i => `#programEl > .blk[data-uid="${i}"]`;
  const uids = () => pg.evaluate(() => R().program.map(x => x.uid)); let ids = await uids();
  await tap(row(ids[0]) + ' [data-p="val"][data-f="b"]');
  await tap('#wedGrid .wn-b[data-d="1"]'); await tap('#wedGrid .wn-b[data-d="1"]');
  const v1 = await prog(); await pg.tap('#wedNumIn'); await pg.fill('#wedNumIn', '-12'); await wait(100); const v2 = await prog();
  await pg.keyboard.press('Enter'); await wait(300);
  const shut = await pg.evaluate(() => $('wedPick').classList.contains('open') || getComputedStyle($('wedPick')).display !== 'none' && !$('wedPick').hidden && $('wedPick').getBoundingClientRect().top < innerHeight - 5 && $('wedPick').classList.contains('on'));
  await pg.evaluate(() => doUndo()); await wait(150); const v3 = await prog(); ids = await uids();   // an undo makes them anew
  ck('a number is stepped or typed on its block at once, and the whole visit is one undo', /"op":"\+","b":\{"k":"num","n":4\}/.test(v1) && /"n":-12\}/.test(v2) && !shut && /"op":"\+","b":\{"k":"num","n":2\}/.test(v3), [v1.slice(0, 90), v2.slice(0, 90), v3.slice(0, 90), shut]);
  await tap(row(ids[0]) + ' [data-p="val"][data-f="b"]'); await tap('#wedGrid .wname:nth-child(2)');
  await tap(row(ids[0]) + ' [data-p="calcop"]'); await tap('#wedGrid .wtile[data-v="%"]');
  const v4 = await prog(); ck('or it is a box, and the sum is picked by its sign', /"t":"calc","name":"x","a":\{"k":"var","name":"d"\},"op":"%","b":\{"k":"var","name":"\w+"\}/.test(v4), v4.slice(0, 120));
  await tap(row(ids[1]) + ' [data-p="cadd"]'); await tap('#wedGrid .wtile[data-v="bagFull"]');
  const j1 = await prog(); await tap(row(ids[1]) + ' [data-p="cjoin"]'); const j2 = await prog();
  await tap(row(ids[1]) + ' [data-p="cond"]'); await tap('#wedGrid .wtile[data-v="@out"]'); const j3 = await prog();
  ck('＋ and asks one more thing, a tap on the word turns it into or, and a question can go again',
    /"cond":\{"and":\[\{"var":"x","op":">","val":\{"k":"num","n":3\}\},"bagFull"\]\}/.test(j1) && /"cond":\{"or":\[/.test(j2) && /"cond":\{"var":"x","op":">","val":\{"k":"num","n":3\}\}/.test(j3), [j1, j2, j3]);
  await tap(row(ids[2]) + ' [data-p="rsrc"]'); await tap('#wedGrid .wtile[data-v="dist"]');
  await tap(row(ids[2]) + ' [data-p="rtgt"]'); await tap('#wedGrid .wtile[data-v="rock"]'); const r1 = await prog();
  ck('📖 Read is asked what, and then of what', /"t":"read","name":"w","src":"dist","opt":"rock"/.test(r1), r1);
  const lost = await pg.evaluate(u => (document.querySelector(`#programEl .blk[data-uid="${u}"] .lost`) || {}).textContent, ids[3]);
  ck('a 🛑 with no loop round it says so', lost === 'needs a loop', lost);

  await tap('#routineTabs [data-new]'); await tap('#routineTabs [data-func]');
  await pg.fill('#wedGrid .wfield input', 'fetch it!'); await pg.tap('#wedGrid .wfield .wuse'); await wait(300);
  const f1 = await pg.evaluate(() => ({ t: edTarget, n: fnName(R(), edTarget), tab: document.querySelector('#routineTabs .rtab.on').textContent }));
  await tap('#routineTabs [data-func]'); await tap('#wedGrid .wmany .wname:nth-child(1)'); await tap('#wedGrid .wmany .wname:nth-child(2)');
  const f2 = await pg.evaluate(() => { const p = routineOf(R(), edTarget).params.length; wedPickClose(); return { p, dlg: document.querySelectorAll('.wuse').length }; });
  ck('a function is made with ＋, named and given what it takes in, in the game and never in the phone’s own dialog', /^fetch/.test(f1.n) && f1.tab.includes(f1.n) && f2.p === 2, [f1, f2]);
  const f3 = await pg.evaluate(() => { const r = R(); routineOf(r, 'A').body = [{ t: 'chop' }]; edTarget = 'main'; r.program = [{ t: 'call', fn: 'A', args: [], outs: [] }]; reUid(r.program); routineOf(r, 'A').name = 'fetch'; renderProgram();
    return { py: pyDoc(r).replace(/\s+/g, ' '), taken: fnNameOk(r, 'B', 'fetch'), chip: document.querySelector('#programEl [data-p="fn"]').textContent }; });
  ck('its name is what the chip and the Python say, and no two have the same one', /def fetch\(\):.* fetch\(\)$/.test(f3.py.trim()) && f3.taken === false && /fetch/.test(f3.chip), f3);
  ck('no uncaught exceptions', errs.length === 0, errs);

  console.log('▶ in Hebrew');
  const he = await boot(b, 'he');
  const HB = await he.pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), V = __V; for (const k in unlocks) unlocks[k] = true; HELD.length = 0; selRobot = 0;
    R().program = [{ t: 'calc', name: 'x', a: V('d'), op: '-', b: V(2) }, { t: 'if', cond: { var: 'x', op: '>', val: V(3) }, body: [], els: [] }, { t: 'if', cond: { or: [{ var: 'x', op: '>=', val: V(3) }, 'bagFull'] }, body: [], els: [] }, { t: 'listSet', list: 'nums', at: V(0), val: V('x') }];
    reUid(R().program); $('editor').classList.add('open', 'max'); setTab('blocks'); renderProgram(); await w(500);
    const x = (row, q) => { const r = document.querySelectorAll('#programEl > .blk')[row].querySelector(q).getBoundingClientRect(); return r.left; };
    const o = {};
    o.sum = x(0, '[data-p="vname"]') < x(0, '[data-f="a"]') && x(0, '[data-f="a"]') < x(0, '[data-p="calcop"]') && x(0, '[data-p="calcop"]') < x(0, '[data-f="b"]');
    o.cmp = x(1, '[data-p="cvar"]') < x(1, '[data-p="cop"]') && x(1, '[data-p="cop"]') < x(1, '.num');
    o.two = x(2, '[data-p="cvar"]') < x(2, '[data-p="cop"]') && x(2, '[data-p="cop"]') < x(2, '[data-p="val"]') && x(2, '[data-p="cjoin"]') < x(2, '[data-p="cvar"]') + 1;
    o.words = x(3, '[data-f="val"]') > x(3, '[data-p="lname"]') && x(3, '[data-p="lname"]') > x(3, '[data-f="at"]');
    o.txt = [...document.querySelectorAll('#programEl > .blk')].map(e => e.textContent.replace(/\s+/g, ' ').trim());
    return o;
  });
  ck('a row of words goes from right to left, and the sum or the comparison in it from left to right', HB.sum && HB.cmp && HB.two && HB.words, HB);
  ck('…and says it in Hebrew', /חשב/.test(HB.txt[0]) && /או/.test(HB.txt[2]) && /כתוב.*בתוך.*במקום/.test(HB.txt[3]), HB.txt);
  ck('no uncaught exceptions', he.errs.length === 0, he.errs);

  await b.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
