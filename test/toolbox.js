/* 🧰 The Toolbox: ready-made functions (js/game/gifts.js) and the chapter that
   hands them out (js/game/chapters.js). The player writes only the main.

   What is held here: every function does what its line says, wherever the robot
   stands; it is ONE step of the player's program for the budget, the time
   machine, ⏭ Step, the variables and the lit block; it can be read and not
   changed; the same program typed in Python calls it by its name; every level
   is won by its answer and lost by the programs a child tries first; and what
   the robot says after a miss is true.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/toolbox.js */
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

async function open(he) {
  const b = await chromium.launch(LAUNCH);
  const pg = await b.newPage({ viewport: { width: 440, height: 956 }, hasTouch: true, isMobile: true });
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  if (he) await pg.addInitScript(() => { try { localStorage.setItem('codecraft_lang', 'he'); } catch (_) {} });
  await pg.route(/supabase\.co/, r => r.abort());
  await pg.goto(APP); await wait(1200);
  await pg.evaluate(() => ageSet(true)); await wait(400);
  await pg.evaluate(() => $('playBtn').click()); await wait(1800);
  await pg.evaluate(() => {
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false);
    player.fresh = false;
    window.__T = puzzlePack('toolbox');
    window.__call = (id, args, outs) => ({ t: 'call', fn: id, args: args || [], outs: outs || [] });
    window.__enter = i => { if (mgState) mgExit(false); delete player.projPrograms['pack_toolbox_' + i]; packEnter(__T, i); };
    window.__put = p => { applyProg(mgRobot, p); giftsPut(mgRobot, mgState.proj); programChanged(); };
    /* a run driven by hand, the win caught instead of cheered. `see` is asked
       after every tick */
    window.__run = (i, prog, see) => {
      const origSI = window.setInterval; window.setInterval = () => 0;
      const origS = mgSuccess; let won = false; mgSuccess = () => { won = true; mgStop(); };
      __enter(i);
      if (prog) __put(prog);
      const size = progSize(mgRobot);
      mgRun();
      let n = 0;
      for (; n < 9000 && mgState && mgState.running; n++) { mgTick(); if (see) see(mgState); }
      mgSuccess = origS; window.setInterval = origSI;
      return { won, size, n, res: mgState.results.slice(), say: ($('mgSayMain') || {}).textContent };
    };
    /* one ready-made function, alone, on a board of its own */
    window.__gift = (key, board, start, call) => {
      const origSI = window.setInterval; window.setInterval = () => 0;
      const origF = mgFinish; mgFinish = () => { mgStop(); };
      if (mgState) mgExit(false);
      delete player.projPrograms.gift_test;
      const G = GIFTS[key];
      mgEnter(Object.assign({ id: 'gift_test', em: '🧰', name: 'T', desc: 'T', maxBlocks: 9, gw: 7, gh: 2, tiles: [], cells: [], initial: [],
        allowed: ['call'], gifts: [key], start, goalType: 'answer', expect: 'x' }, board));
      __put([__call('A', (call || []).map(n => ({ k: 'num', n })), (G.outs || []).slice())]);
      mgRun();
      let n = 0; for (; n < 2000 && mgState.running; n++) mgTick();
      const r = mgState.robot, out = { at: [r.x, r.y, r.dir], no: Object.assign({}, r.brickNo), bricks: [...r.bricks].sort(), held: r.held,
        vars: Object.assign({}, mgRobot.vars), n };
      mgFinish = origF; window.setInterval = origSI;
      mgExit(false);
      return out;
    };
  });
  return { b, pg, errs };
}

(async () => {
  let { b, pg, errs } = await open(false);

  console.log('▶ the chapter');
  const C = await pg.evaluate(() => {
    const ids = PUZZLE_PACKS.map(p => p.id), i = ids.indexOf('toolbox');
    return { before: ids[i - 1], after: ids[i + 1], n: __T.stages.length,
      gifts: __T.stages.map(s => s.gifts), known: __T.stages.every(s => s.gifts.every(k => GIFTS[k])),
      call: __T.stages.every(s => s.allowed[0] === 'call' && s.allowed.indexOf('ret') < 0),
      names: Object.values(GIFTS).every(G => /^[A-Za-z_]\w{0,9}$/.test(G.name)),
      used: Object.keys(GIFTS).every(k => __T.stages.some(s => s.gifts.indexOf(k) >= 0)),
      tight: __T.stages.every(s => s.maxBlocks < Math.max(...s.gifts.map(k => countBlocks(GIFTS[k].body))) || s.name === 'The Castle'),
      raw: __T.stages.map(s => [s.maxBlocks, s.gifts.map(k => countBlocks(GIFTS[k].body))]) };
  });
  ck('nine levels between the Bug Hunt and the Algorithms', C.n === 9 && C.before === 'bugs' && C.after === 'algo', C);
  ck('one or two ready-made functions each, first in the palette, and nothing to write one with',
    C.known && C.call && C.used && C.gifts.every(g => g.length === 1 || g.length === 2), C.gifts);
  ck('every name can be typed: letters, ten at the most', C.names);
  ck('the budget is too small to do a function’s job by hand', C.tight, C.raw);

  console.log('▶ on the road: open after the Bug Hunt, and never in anybody’s way');
  const I = await pg.evaluate(() => {
    const was = [player.stars, player.projects, window.todayOn, window.villageHas];
    todayOn = () => true; villageHas = () => true;
    const done = ids => { player.stars = {}; player.projects = {}; ids.forEach(id => { player.projects['pack_' + id] = true; }); };
    const algo = puzzlePack('algo'), why = p => { const s = islShut(p); return s ? s.why + (s.pack ? ':' + s.pack.id : '') : null; };
    const r = {};
    done(['maze', 'gap', 'keys', 'machine', 'errands']); r.early = [why(__T), why(algo)];
    done(['maze', 'gap', 'keys', 'machine', 'errands', 'bugs']); r.on = [why(__T), why(algo), islNext()[0].id];
    done([]); player.stars['pack_algo_0'] = 1; r.past = [why(__T), why(algo)];
    [player.stars, player.projects, todayOn, villageHas] = was;
    return r;
  });
  ck('shut until the Bug Hunt is done, like the Algorithms', I.early.join() === 'before:bugs,before:bugs', I);
  ck('then both are open, and the Toolbox is the next stop', I.on[0] === null && I.on[1] === null && I.on[2] === 'toolbox', I);
  ck('a save that is past it already finds it open', I.past[0] === null, I);

  console.log('▶ every function does what its line says');
  const G = await pg.evaluate(() => {
    const bad = {}, no = (k, d) => { (bad[k] = bad[k] || []).push(d); };
    const row = (L, x0) => L.map((n, i) => [i + (x0 || 0), 1, n]);
    const read = (o, x0, n) => Array.from({ length: n }, (_, i) => o.no[(i + x0) + '_1']);
    const perm = L => L.length < 2 ? [L] : [].concat(...L.map((v, i) => perm(L.filter((_, j) => j !== i)).map(p => [v].concat(p))));
    /* swap: anywhere along the row */
    for (let x = 0; x < 4; x++) { const L = [5, 3, 8, 1, 6], o = __gift('swap', { initial: row(L) }, { x, y: 1, dir: 1 });
      const W = L.slice(); [W[x], W[x + 1]] = [W[x + 1], W[x]];
      if (read(o, 0, 5).join() !== W.join() || o.at.join() !== [x, 1, 1].join() || o.held != null) no('swap', [x, o]); }
    for (let x = 0; x < 7; x++) { const o = __gift('back', {}, { x, y: 1, dir: 1 }); if (o.at.join() !== '0,1,1') no('back', [x, o.at]); }
    for (const L of [[4], [2, 9], [7, 3, 5], [6, 6, 1, 2], [1, 2, 3, 4, 5]]) {
      const p = __gift('biggest', { initial: row(L) }, { x: 0, y: 1, dir: 1 }), q = __gift('smallest', { initial: row(L) }, { x: 0, y: 1, dir: 1 });
      if (p.vars.big !== Math.max(...L) || p.at.join() !== '0,1,1') no('biggest', [L, p.vars, p.at]);
      if (q.vars.small !== Math.min(...L) || q.at.join() !== '0,1,1') no('smallest', [L, q.vars, q.at]);
      if (Object.keys(p.vars).join() !== 'big') no('own', p.vars);
    }
    for (let x = 0; x < 6; x++) for (let n = 0; n < 7; n++) { const o = __gift('deliver', { initial: [[x, 1, 9]] }, { x, y: 1, dir: 1 }, [n]);
      if (o.no[n + '_0'] !== 9 || o.at.join() !== [x, 1, 1].join() || o.held != null) no('deliver', [x, n, o]); }
    for (const L of perm([1, 2, 3, 4])) for (let n = 1; n <= 4; n++) {
      const o = __gift('flip', { initial: row(L, 1) }, { x: 0, y: 1, dir: 1 }, [n]);
      const W = L.slice(0, n).reverse().concat(L.slice(n));
      if (read(o, 1, 4).join() !== W.join() || o.at.join() !== '0,1,1' || o.held != null || o.bricks.length !== 4) no('flip', [L, n, o]);
      const w = __gift('where', { initial: row(L, 1) }, { x: 0, y: 1, dir: 1 }, [n]);
      if (w.vars.p !== 1 + L.indexOf(Math.max(...L.slice(0, n))) || w.at.join() !== '0,1,1') no('where', [L, n, w]);
    }
    for (let x = 0; x < 4; x++) { const o = __gift('hop', { gh: 3, tiles: [[x + 1, 1, 'wall', 0]] }, { x, y: 1, dir: 1 }); if (o.at.join() !== [x + 2, 1, 1].join()) no('hop', o); }
    for (let x = 0; x < 5; x++) {
      const t = __gift('tower', { gh: 4 }, { x, y: 3, dir: 1 }), w = __gift('wall', { gh: 4 }, { x, y: 3, dir: 1 });
      if (t.at.join() !== [x + 1, 3, 1].join() || t.bricks.join() !== [1, 2, 3].map(y => x + '_' + y).join()) no('tower', t);
      if (w.at.join() !== [x + 2, 3, 1].join() || w.bricks.join() !== [x, x + 1].map(q => q + '_3').join()) no('wall', w);
    }
    return bad;
  });
  ck('swap, back, biggest, smallest, deliver, flip, where, hop, tower and wall, from every place', !Object.keys(G).length, G);

  console.log('▶ every level: its answer wins, what a child tries first does not');
  const L = await pg.evaluate(() => __T.stages.map((s, i) => { const r = __run(i, s.sol); return { name: s.name, max: s.maxBlocks, ...r, n: r.n, stars: starSize(s.sol) }; }));
  L.forEach(l => ck(l.name + ': won in ' + l.size + ' of ' + l.max + ' blocks, on every input', l.won && l.size <= l.max && l.res.every(Boolean), l));
  const N = await pg.evaluate(() => {
    const m = { t: 'move' }, A = __call('A'), B = __call('B'), rep = (n, body) => ({ t: 'repeat', n, body }), big = b => ({ t: 'if', cond: 'bigger', body: b, els: [] });
    const v = n => ({ k: 'var', name: n });
    return Object.fromEntries(Object.entries({
      'one hop': [0, [m, A, m]], 'only hops': [0, [rep(5, [A])]],
      'counted steps': [1, [m, A, m, m, A, m]], 'a hop at every step': [1, [rep(5, [A, m])]],
      'one tower and a wall': [2, [A, B, A]], 'walls first': [2, [rep(3, [B, A])]],
      'always swap': [3, [A]], 'never swap': [3, [m]],
      'one swap': [4, [big([A])]], 'swap without asking': [4, [rep(3, [A, m])]],
      'one walk': [5, [rep(4, [big([A]), m])]], 'walks that never go back': [5, [rep(9, [rep(4, [big([A]), m])])]], 'two walks': [5, [rep(2, [rep(4, [big([A]), m]), B])]],
      'the biggest alone': [6, [__call('A', [], ['big']), { t: 'say', val: v('big') }]],
      'every number to 1': [7, [{ t: 'whileLoop', cond: 'brickHere', body: [__call('A', [{ k: 'num', n: 1 }]), m] }]],
      'flip it all': [8, [__call('A', [{ k: 'num', n: 4 }])]]
    }).map(([k, [i, p]]) => [k, __run(i, p).won]));
  });
  ck('none of ' + Object.keys(N).length + ' first tries wins', Object.values(N).every(w => !w), N);

  console.log('▶ one step of the player’s program');
  const O = await pg.evaluate(() => {
    const s = __T.stages[5], lit = new Set(), out = {};
    /* the first input: 3 1 2 */
    let ticks = 0, inside = 0, uidsOff = 0, vars = 0;
    __run(5, s.sol, st => { if (st.ci) return; ticks++; if (st.gift) { inside++; if (mgRobot.curUid !== st.gift.b.uid) uidsOff++; } lit.add(mgRobot.curUid); out.steps = st.steps; });
    const main = []; (function w(l) { l.forEach(b => { main.push(b.uid); if (b.body) w(b.body); if (b.els) w(b.els); }); })(mgRobot.program);
    out.lit = [...lit].every(u => main.indexOf(u) >= 0); out.ticks = ticks; out.inside = inside; out.uidsOff = uidsOff;
    /* the time machine has a stop for each step of the main, and calls the function by its name */
    __enter(5); __put([__call('A'), { t: 'move' }, __call('B')]);
    const SI = window.setInterval; window.setInterval = () => 0; mgRun();
    const one = mgState; one.cases = one.cases.slice(0, 1);
    while (mgState.running) mgTick();
    window.setInterval = SI;
    out.tm = tmState().n || tmState().snaps; out.names = [];
    for (let k = 1; k <= 3; k++) { tmGo(k); out.names.push(document.querySelector('#mgTime .tm-what').textContent + (document.querySelector('#programEl .blk.exec') ? '' : '')); }
    tmGo(1); out.after1 = [0, 1, 2].map(x => mgState.robot.brickNo[x + '_1']).join('');
    return out;
  });
  ck('steps are the main’s: a walk of swaps costs what it says', O.steps < 40 && O.ticks > 80, O);
  ck('while one runs the block that called it is lit, and no other', O.lit && O.uidsOff === 0 && O.inside > 40, O);
  ck('the time machine has one stop for each, by its name', O.names.join() === 'Swap,Move,Back to Start' && O.after1 === '132', O);

  const S = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
    __enter(5); __put([__call('A'), { t: 'move' }]);
    mgStep(); out.began = !!mgState.gift; out.steps0 = mgState.steps;
    for (let i = 0; i < 80 && mgState.gift; i++) await w(50);
    out.over = !mgState.gift && mgState.running; out.row = [0, 1, 2].map(x => mgState.robot.brickNo[x + '_1']).join(''); out.at = mgState.robot.x;
    mgStep(); out.next = mgState.robot.x;
    mgReset(); if (mgState.running) mgStop();
    /* another tap before it is over: the rest of it has happened, and the next step is taken */
    __enter(5); __put([__call('A'), { t: 'move' }]);
    mgStep(); mgStep(); out.hurry = [mgState.robot.x, [0, 1, 2].map(x => mgState.robot.brickNo[x + '_1']).join('')];
    mgStop();
    /* ■ in the middle of one, and ▶ again */
    __enter(5); __put([__call('A')]); mgRun(); for (let i = 0; i < 5; i++) mgTick(); const mid = !!mgState.gift, pace = mgState.tickMs;
    mgStop(); mgRun(); out.again = [mid, !mgState.gift, pace < 100, mgState.tickMs]; mgStop();
    return out;
  });
  ck('⏭ Step goes over it, to its end', S.began && S.over && S.row === '132' && S.at === 0 && S.next === 1, S);
  ck('a second tap finishes it and takes the next step', S.hurry[0] === 1 && S.hurry[1] === '132', S);
  ck('stopped half way, the next run starts clean and at the level’s own pace', S.again[0] && S.again[1] && S.again[2] && S.again[3] >= 300, S);

  console.log('▶ to read, not to change');
  await pg.evaluate(() => __enter(5)); await wait(500);
  const P0 = await pg.evaluate(() => ({ pal: [...document.querySelectorAll('#palette .pblk')].map(e => e.textContent.trim()), tabs: [...document.querySelectorAll('#routineTabs .rtab')].map(e => e.textContent.trim()) }));
  ck('the palette has a block for each by its name', P0.pal.slice(0, 2).join() === 'Swap,Back to Start', P0);
  ck('Main, and a look into each: no inputs, no library', P0.tabs.length === 3 && /^Main/.test(P0.tabs[0].replace(/\W*/, '')) && P0.tabs[1] === 'Swap', P0);
  await pg.tap('#palette .pblk[data-fn="A"]'); await wait(250);
  await pg.tap('#routineTabs .rtab[data-rt="A"]'); await wait(300);
  const P1 = await pg.evaluate(() => {
    const rows = [...document.querySelectorAll('#programEl .blk')], btn = [...document.querySelectorAll('#programEl .gf-read button')];
    return { n: rows.length, note: document.querySelector('.gf-note').textContent, off: btn.every(x => x.disabled), pe: getComputedStyle(document.querySelector('.gf-read')).pointerEvents, count: $('lvCount').textContent, size: progSize(mgRobot) };
  });
  ck('its blocks are there to read, with what it does over them', P1.n === 22 && /Ready-made/.test(P1.note) && /ends where it began/.test(P1.note), P1);
  ck('and nothing on them to press', P1.off && P1.pe === 'none', P1);
  ck('they are not in the count: 1 of 8', P1.size === 1 && /^1\s*\/\s*8/.test(P1.count.trim()), P1);
  await pg.tap('#palette .pblk[data-fn="B"]'); await wait(250);
  const P2 = await pg.evaluate(() => ({ t: edTarget, main: mgRobot.program.map(b => b.t + b.fn).join(), a: countBlocks(mgRobot.routines.A.body), kept: JSON.stringify(packProg(mgRobot)) }));
  ck('a block tapped while reading goes into the main', P2.t === 'main' && P2.main === 'callA,callB' && P2.a === 22, P2);
  ck('what is kept is the main alone', !/gift|pickUp/.test(P2.kept), P2.kept);
  const P3 = await pg.evaluate(() => {
    doUndo(); const u = mgRobot.program.length; doRedo(); const r = mgRobot.program.length, g = isGift(mgRobot, 'A') && isGift(mgRobot, 'B');
    mgExit(false); packEnter(__T, 5);
    return { u, r, g, back: mgRobot.program.length, ready: isGift(mgRobot, 'A') && countBlocks(mgRobot.routines.A.body) };
  });
  ck('↺ ↻ and leaving the level lose nothing', P3.u === 1 && P3.r === 2 && P3.g && P3.back === 2 && P3.ready === 22, P3);

  console.log('▶ inputs, and what comes back');
  await pg.evaluate(() => __enter(6)); await wait(400);
  await pg.tap('#palette .pblk[data-fn="A"]'); await wait(250);
  await pg.tap('#programEl [data-p="gout"]'); await wait(300);
  const V = await pg.evaluate(() => ({ open: wedPickIsOpen(), names: [...document.querySelectorAll('.wname')].map(e => e.textContent) }));
  await pg.evaluate(() => [...document.querySelectorAll('.wname')].find(e => e.textContent === 'x').click()); await wait(200);
  const V2 = await pg.evaluate(() => mgRobot.program[0].outs.join());
  ck('it hands its number to a variable, whose name is picked in the game', V.open && V.names[0] === 'big' && V2 === 'x', [V, V2]);
  await pg.evaluate(() => { __enter(7); __put([{ t: 'read', name: 'v', src: 'here' }]); }); await wait(300);
  await pg.tap('#palette .pblk[data-fn="A"]'); await wait(250);
  const V3 = await pg.evaluate(() => JSON.stringify(mgRobot.program[1].args));
  await pg.tap('#programEl [data-p="akind"]'); await wait(250);
  const V4 = await pg.evaluate(() => JSON.stringify(mgRobot.program[1].args));
  ck('an input starts at 1, and as a variable it is one the program has', V3 === '[{"k":"num","n":1}]' && V4 === '[{"k":"var","name":"v"}]', [V3, V4]);

  console.log('▶ in Python');
  const Y = await pg.evaluate(() => __T.stages.map((s, i) => {
    __enter(i); __put(s.sol);
    const doc = pyDoc(mgRobot), p = pyParse(doc), same = p.ok && pyCanonOf(p) === pyCanon(mgRobot);
    const bare = pyParse(doc.replace(/^from.*\n/m, '')), star = pyParse(doc.replace(/import .*/, 'import *'));
    return { name: s.name, doc, ok: p.ok, err: p.err, same, bare: bare.ok && pyCanonOf(bare) === pyCanon(mgRobot), star: star.ok,
      defs: /def |routine_/.test(doc), first: doc.split('\n')[1] };
  }));
  ck('every answer reads back as itself, with the import line, without it and with *', Y.every(y => y.ok && y.same && y.bare && y.star), Y.filter(y => !(y.same && y.bare && y.star)));
  ck('no def in sight: they come from the toolbox', Y.every(y => !y.defs && /^from toolbox import \w+(, \w+)?$/.test(y.first)), Y.map(y => y.first));
  console.log(Y[8].doc.split('\n').map(l => '      ' + l).join('\n'));
  const E = await pg.evaluate(() => {
    __enter(5);
    const e = t => { const p = pyParse(t); return p.ok ? 'ok' : p.err.key + ':' + (p.err.args || [])[0] + ',' + (p.err.args || [])[1]; };
    return { lift: e('robot.lift()'), def: e('def swap():\n    robot.move()'), def2: e('def routine_a():\n    robot.move()'), slip: e('swpa()'), old: e('routine_a()'),
      other: e('from toolbox import hop'), bad: e('from tools import swap'), args: e('swap(3)'), ask: e('if robot.bigger_than_next():\n    swap()') };
  });
  ck('what is inside one is not the player’s to use', /^notHere/.test(E.lift), E);
  ck('writing one is answered: here they are ready-made', /^defReady/.test(E.def) && /^defReady/.test(E.def2), E);
  ck('a slip, a name that is not here and a call that is wrong are each said', /^unknownMethodSug:swpa\(\),swap\(\)/.test(E.slip) && /^unknownFunc/.test(E.old) && /^readyNames:hop/.test(E.other) && /^shape/.test(E.bad) && /^callShape/.test(E.args), E);
  ck('the question has a name too', E.ask === 'ok', E);
  await pg.evaluate(() => { __enter(5); $('edPy').click(); }); await wait(500);
  const Z = await pg.evaluate(() => ({ chips: [...document.querySelectorAll('#pySnips .pblk code')].map(e => e.textContent), empty: $('pyTab').classList.contains('empty'), ro: $('pyEdit').readOnly }));
  ck('a chip for each, and no def', Z.chips.slice(0, 2).join() === 'swap(),back()' && Z.chips.indexOf('def') < 0 && !Z.ro, Z);
  ck('with nothing written yet the page still says how to start', Z.empty, Z);
  await pg.tap('#pySnips .pblk[data-fn="A"]'); await wait(400);
  await pg.evaluate(() => { const t = $('pyEdit'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); }); await pg.keyboard.press('Enter');
  await pg.keyboard.type('back()'); await wait(500);
  const Z2 = await pg.evaluate(() => ({ v: $('pyEdit').value, prog: mgRobot.program.map(x => x.t + x.fn).join(), ready: isGift(mgRobot, 'A') && isGift(mgRobot, 'B') && countBlocks(mgRobot.routines.A.body) }));
  ck('a chip and a typed line are blocks, and the functions stay as they were', Z2.prog === 'callA,callB' && Z2.ready === 22, Z2);

  console.log('▶ what the robot says after a miss');
  const M = await pg.evaluate(() => {
    const m = { t: 'move' }, A = __call('A'), B = __call('B'), rep = (n, body) => ({ t: 'repeat', n, body });
    const say = (i, p) => { __run(i, p); return $('mgSay').textContent.replace(/\s+/g, ' '); };
    return { none: say(3, [m]), one: say(5, [A]), pair: say(4, [A]), home: say(7, [__call('A', [{ k: 'num', n: 1 }])]), hop: say(0, [m, A]) };
  });
  ck('it never used the function', /I never used the ready-made function!/.test(M.none), M.none);
  ck('it used one of the two', /only one of the two/.test(M.one), M.one);
  ck('which two numbers are the wrong way round, and on which input', /4 still stands before 2\./.test(M.pair) && /failed on 4 1 2 3/.test(M.pair), M.pair);
  ck('which number is not home', /3 is not home yet\./.test(M.home), M.home);
  ck('and where there is a 🚩, what it always says', /I'm not on the .*yet/.test(M.hop), M.hop);

  ck('no page errors', !errs.length, errs);
  await b.close();

  console.log('▶ in Hebrew');
  ({ b, pg, errs } = await open(true));
  const H = [];
  const scan = where => pg.evaluate(w => {
    const bad = [];
    const walk = n => { if (n.nodeType === 3) { const t = n.nodeValue.trim(), p = n.parentElement;
      if (/[A-Za-z]{2,}/.test(t) && p.closest('[translate="no"],code,.vchip,#pyTab,.mono') == null && p.getClientRects().length && !p.closest('[data-p$="name"],[data-p="gout"],[data-p="cvar"],[data-p="vvar"]')) bad.push(t); return; }
      n.childNodes.forEach(walk); };
    walk($('editor'));
    document.querySelectorAll('#editor [aria-label]').forEach(e => { const a = e.getAttribute('aria-label'); if (/[A-Za-z]{2,}/.test(a) && e.getClientRects().length && !e.closest('#pyTab')) bad.push('@' + a); });
    return bad.map(x => w + ': ' + x);
  }, where);
  for (let i = 0; i < 9; i++) {
    await pg.evaluate(i => __enter(i), i); await wait(250); H.push(...await scan(i + ' open'));
    await pg.evaluate(i => { __put(__T.stages[i].sol); lvMini(true); }, i); await wait(200); H.push(...await scan(i + ' written'));
    await pg.evaluate(() => document.querySelector('#routineTabs .rtab.gf').click()); await wait(200); H.push(...await scan(i + ' read'));
    await pg.evaluate(i => { const p = JSON.parse(JSON.stringify(__T.stages[i].sol)); p.pop(); __run(i, p.length ? p : [__call('A')]); }, i); await wait(200); H.push(...await scan(i + ' missed'));
  }
  ck('nine levels opened, written, read and missed: no word of English', !H.length, H.slice(0, 12));
  const HL = await pg.evaluate(() => { __enter(5); return [...document.querySelectorAll('#palette .pblk')].map(e => e.textContent.trim()); });
  ck('their names are in Hebrew, and "Wall" is a block, not a word for everywhere', HL[0] === 'החלף' || /החלף/.test(HL[0]), HL);
  ck('no page errors in Hebrew', !errs.length, errs);
  await b.close();

  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
