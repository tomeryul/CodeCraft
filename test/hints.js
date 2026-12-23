/* 💡 The hint ladder (js/game/hints.js): three rungs on any level that
   stores a solution — the idea, the block that is out of place, the next
   block — read by comparing the child's program with the level's `sol`,
   both run quietly on the level's own interpreter.

   What would make it a bad hint is checked here: a level with no idea, or
   an idea with no Hebrew; a solution that does not solve its level or does
   not fit its budget; a hint that points at a block that is not there, or
   sends a child round in circles (a program that follows the third rung
   has to get to a win); a quiet run that leaks into the real board, the
   time machine or the robot's program; a 💡 where there is nothing to
   read (the creator, the Academy, a level with no solution); and a word
   of English on the card in Hebrew.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/hints.js */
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
const OK = /^(CodeCraft|Byte|Robo|Python|AI|2D|3D|v\d+|x\d+|A|B)$/;

async function open(he) {
  const b = await chromium.launch(LAUNCH);
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  if (he) await pg.addInitScript(() => { try { localStorage.setItem('codecraft_lang', 'he'); } catch (_) {} });
  await pg.route(/supabase\.co/, r => r.abort());
  await pg.goto(APP); await wait(1200);
  await pg.evaluate(() => $('playBtn').click()); await wait(1800);
  await pg.evaluate(() => {
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false);
    player.fresh = false;
    window.__L = [];
    for (const pk of PUZZLE_PACKS) pk.stages.forEach((s, i) => __L.push({ pk, i, s }));
    window.__enter = (k) => {
      const L = __L[k];
      delete player.projPrograms['pack_' + L.pk.id + '_' + L.i];
      packEnter(L.pk, L.i);
    };
    window.__clear = () => applyProg(mgRobot, { main: [], routines: {} });
    /* what a child does with the third rung, done on the real program */
    window.__follow = (max) => {
      const path = [];
      for (let s = 0; s < max; s++) {
        const r = hintRead(); path.push(r ? r.kind : 'null');
        if (!r || r.kind === 'works') return { ok: !!r, path };
        if (r.kind === 'empty') { applyProg(mgRobot, { main: [JSON.parse(JSON.stringify(r.next))], routines: {} }); continue; }
        const nx = hintApply(r);
        if (!nx) return { ok: false, path };
        applyProg(mgRobot, nx);
      }
      return { ok: false, path };
    };
    /* every text a child could read on the card, and every label VoiceOver
       would say */
    window.__words = (root) => {
      const out = [];
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) {
        if (n.parentElement.closest('[hidden]')) continue;
        const t = n.nodeValue.trim(); if (t) out.push(t);
      }
      for (const e of [root, ...root.querySelectorAll('[aria-label]')]) {
        const a = e.getAttribute('aria-label'); if (a) out.push('aria:' + a);
      }
      return out;
    };
  });
  return { b, pg, errs };
}

(async () => {
  /* ------------------------------------------------------------ English */
  let { b, pg, errs } = await open(false);

  console.log('\n— every level has an idea and a solution that wins');
  const lv = await pg.evaluate(() => __L.map((L, k) => {
    __enter(k);
    const p = mgState.proj, row = { name: L.s.name, idea: hintIdea(p), sol: !!p.sol };
    __clear(); let r = hintRead(); row.empty = r && r.kind;
    row.first = r && r.next && r.next.t;
    const S = Array.isArray(p.sol) ? { main: p.sol, routines: {} } : p.sol;
    row.solFirst = S.main[0] && S.main[0].t;
    applyProg(mgRobot, p.sol); r = hintRead();
    row.works = r && r.kind; row.size = progSize(mgRobot); row.max = p.maxBlocks;
    row.btn = $('mgPanel').classList.contains('hint') && getComputedStyle($('mgHintBtn')).display !== 'none';
    return row;
  }));
  ck('34 chapter levels', lv.length === 34, lv.length);
  ck('every level stores its own idea', lv.every(r => r.idea && r.idea.length > 30), lv.filter(r => !r.idea).map(r => r.name));
  ck('no two levels share an idea', new Set(lv.map(r => r.idea)).size === lv.length);
  ck('the solution fits the budget', lv.every(r => !r.max || r.size <= r.max), lv.filter(r => r.max && r.size > r.max).map(r => r.name));
  ck('the solution wins', lv.every(r => r.works === 'works'), lv.filter(r => r.works !== 'works').map(r => [r.name, r.works]));
  ck('an empty program is told where to start', lv.every(r => r.empty === 'empty' && r.first === r.solFirst), lv.filter(r => r.empty !== 'empty' || r.first !== r.solFirst).map(r => r.name));
  ck('💡 is on every chapter level', lv.every(r => r.btn), lv.filter(r => !r.btn).map(r => r.name));

  const pj = await pg.evaluate(() => PROJECTS.map(p => {
    mgEnter(p);
    const row = { id: p.id, btn: $('mgPanel').classList.contains('hint'), sol: !!p.sol, idea: hintIdea(mgState.proj) };
    if (p.sol) { applyProg(mgRobot, { main: p.sol, routines: {} }); row.works = (hintRead() || {}).kind; row.size = progSize(mgRobot); row.max = p.maxBlocks; }
    mgExit(false);
    return row;
  }));
  for (const r of pj) {
    if (r.sol) ck('build project ' + r.id + ': its solution wins inside the budget, with an idea and a 💡',
      r.works === 'works' && r.size <= r.max && r.idea && r.btn, r);
    else ck('build project ' + r.id + ': no solution, so no 💡', !r.btn, r);
  }

  /* rung 3 draws a block of the stored solution, which holds only what the run
     reads: two of the build projects said "Build undefined" (v288) */
  const said = await pg.evaluate(() => {
    const bad = [], look = (name, sol) => {
      applyProg(mgRobot, Array.isArray(sol) ? { main: sol, routines: {} } : sol); renderList(mgRobot.program, $('programEl'));
      if (/undefined|null|NaN|\[object/.test($('programEl').textContent)) bad.push([name, $('programEl').textContent.replace(/\s+/g, ' ').slice(0, 90)]);
    };
    __L.forEach((L, k) => { __enter(k); look(L.s.name, mgState.proj.sol); });
    PROJECTS.filter(p => p.sol).forEach(p => { mgEnter(p); look(p.id, p.sol); mgExit(false); });
    return bad;
  });
  ck('every block of every solution is drawn in words, so a hint never says "undefined"', !said.length, said);

  console.log('\n— the Bug Hunt: the hint points at the bug, and following it wins');
  const bugs = await pg.evaluate(() => __L.map((L, k) => [L, k]).filter(([L]) => L.pk.id === 'bugs').map(([L, k]) => {
    __enter(k);
    const r = hintRead(), at = r && r.at && r.at.uid;
    const inProg = !!(at && JSON.stringify(mgRobot.program).includes('"uid":' + at));
    return { name: L.s.name, bug: L.s.bug || 1, kind: r && r.kind, inProg, f: __follow(6) };
  }));
  for (const r of bugs) {
    ck(r.name + ': names a block in the program (' + r.kind + ')',
      ['change', 'replace', 'remove', 'move', 'swap', 'add'].includes(r.kind) && (r.kind === 'add' || r.inProg), r);
    ck(r.name + ': following the hints wins in ' + (r.bug + 1) + ' readings or fewer', r.f.ok && r.f.path.length <= r.bug + 1, r.f);
  }

  console.log('\n— a broken copy of the solution: the hints lead back to a win');
  const mut = await pg.evaluate(() => {
    let seed = 7; const R = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const mutate = (S) => {
      const c = JSON.parse(JSON.stringify(S)), lists = [];
      const walk = l => { lists.push(l); for (const b of l) { if (Array.isArray(b.body)) walk(b.body); if (Array.isArray(b.els)) walk(b.els); } };
      walk(c.main);
      const ls = lists.filter(l => l.length), l = ls[Math.floor(R() * ls.length)];
      const i = Math.floor(R() * l.length), kind = Math.floor(R() * 5);
      if (kind === 0) l.splice(i, 1);
      else if (kind === 1 && l[i].t === 'repeat') l[i].n = Math.max(1, (l[i].n | 0) + (R() < .5 ? -1 : 1));
      else if (kind === 2 && i + 1 < l.length) { const t = l[i]; l[i] = l[i + 1]; l[i + 1] = t; }
      else if (kind === 3 && (l[i].t === 'turnL' || l[i].t === 'turnR')) l[i].t = l[i].t === 'turnL' ? 'turnR' : 'turnL';
      else l.splice(i, 0, { t: R() < .5 ? 'move' : 'turnL' });
      return c;
    };
    let tot = 0, won = 0, pointed = 0, broken = 0; const stuck = [];
    __L.forEach((L, k) => {
      __enter(k);
      const S = Array.isArray(mgState.proj.sol) ? { main: mgState.proj.sol, routines: {} } : mgState.proj.sol;
      for (let n = 0; n < 8; n++) {
        applyProg(mgRobot, mutate(S));
        const r = hintRead();
        if (!r || r.kind === 'works' || r.kind === 'empty') continue;
        broken++;
        /* whatever rung 2 shows has to be in THIS program */
        const at = r.at || (r.run && r.run.blocks[0]) || (r.pos && (r.pos.after || r.pos.owner));
        const json = JSON.stringify(mgRobot) ;
        if (!at || json.includes('"uid":' + at.uid + ',') || json.includes('"uid":' + at.uid + '}')) pointed++;
        const f = __follow(6); tot++; if (f.ok) won++; else if (stuck.length < 6) stuck.push(L.s.name + ': ' + f.path.join('>'));
      }
    });
    return { tot, won, pointed, broken, stuck };
  });
  ck('a broken copy is read as broken, and rung 2 points into the program', mut.broken > 150 && mut.pointed === mut.broken, mut);
  ck('following the third rung wins at least 90% of the time (' + mut.won + '/' + mut.tot + ')', mut.won >= mut.tot * 0.9, mut.stuck);

  console.log('\n— too many blocks');
  const bud = await pg.evaluate(() => {
    const k = __L.findIndex(L => L.s.name === 'The Long Corridor'); __enter(k);
    applyProg(mgRobot, { main: Array.from({ length: 9 }, () => ({ t: 'move' })), routines: {} });
    const a = hintRead();
    const S = mgState.proj.sol, one = JSON.parse(JSON.stringify(S)); one.unshift({ t: 'turnL' }); one.unshift({ t: 'turnR' });
    applyProg(mgRobot, { main: one, routines: {} });
    const over = progSize(mgRobot) > mgState.proj.maxBlocks, c = hintRead();
    return { a: { kind: a.kind, run: a.run && a.run.blocks.length, next: a.next && a.next.t }, over, c: { kind: c.kind, over: c.over } };
  });
  ck('a row of the same block is shown as a row, and a 🔁 Repeat as the next block', bud.a.kind === 'budget' && bud.a.run >= 5 && bud.a.next === 'repeat', bud.a);
  ck('a near-solution with an extra block is told which block to take out', !bud.over || (bud.c.kind === 'remove' && bud.c.over), bud);

  console.log('\n— the quiet run leaves the real board alone');
  const quiet = await pg.evaluate(() => {
    const k = __L.findIndex(L => L.s.name === 'Find the Biggest'); __enter(k);
    applyProg(mgRobot, { main: [{ t: 'move' }, { t: 'move' }], routines: {} });
    const before = JSON.stringify([mgState.robot, mgState.vars, mgState.running, packProg(mgRobot), window.tmState ? tmState() : null, mgState.ci]);
    let beeps = 0; const s0 = window.sfx; window.sfx = (...a) => { beeps++; return s0 && s0(...a); };
    const r = hintRead();
    window.sfx = s0;
    const after = JSON.stringify([mgState.robot, mgState.vars, mgState.running, packProg(mgRobot), window.tmState ? tmState() : null, mgState.ci]);
    return { same: before === after, beeps, kind: r.kind, sim: !!mgState.sim };
  });
  ck('board, variables, program and time machine are as they were', quiet.same && !quiet.sim, quiet);
  ck('and it makes no sound', quiet.beeps === 0, quiet);

  const speed = await pg.evaluate(() => {
    let worst = 0, name = '';
    __L.forEach((L, k) => {
      __enter(k); __clear();
      applyProg(mgRobot, { main: [{ t: 'move' }, { t: 'turnR' }, { t: 'move' }], routines: {} });
      const t = performance.now(); hintRead(); const d = performance.now() - t;
      if (d > worst) { worst = d; name = L.s.name; }
    });
    return { worst: Math.round(worst), name };
  });
  ck('a reading takes under 150ms on every level (worst ' + speed.worst + 'ms, ' + speed.name + ')', speed.worst < 150, speed);

  console.log('\n— the card');
  await pg.evaluate(() => { __enter(__L.findIndex(L => L.s.name === 'Wrong Order')); setTab('board'); });
  await wait(700);
  await pg.tap('#mgHintBtn'); await wait(500);
  let ui = await pg.evaluate(() => ({ st: hintState(), seen: mgState.hintsSeen, open: !$('mgHint').hidden,
    exp: $('mgHintBtn').getAttribute('aria-expanded'), badge: $('mgHint').querySelector('.hn-badge').textContent,
    r1: !$('mgHint').querySelector('[data-r="1"]').hidden, r2: !$('mgHint').querySelector('[data-r="2"]').hidden,
    idea: $('mgHint').querySelector('[data-r="1"] .hn-body').textContent, max: document.querySelector('#editor').classList.contains('max') }));
  ck('💡 opens the card on the first rung: the idea', ui.open && ui.r1 && !ui.r2 && ui.st.rung === 1 && ui.seen === 1 && ui.exp === 'true' && /Hint 1 of 3/.test(ui.badge) && /hole/.test(ui.idea), ui);
  await pg.tap('#mgHint .hn-more'); await wait(300);
  ui = await pg.evaluate(() => ({ rung: hintState().rung, chips: $('mgHint').querySelectorAll('[data-r="2"] .hn-chip').length,
    show: !$('mgHint').querySelector('.hn-show').hidden, txt: $('mgHint').querySelector('[data-r="2"]').textContent }));
  ck('rung 2 shows the two blocks the wrong way round, and a way to find them', ui.rung === 2 && ui.chips === 2 && ui.show && /wrong way round/.test(ui.txt), ui);
  await pg.tap('#mgHint .hn-more'); await wait(300);
  ui = await pg.evaluate(() => ({ rung: hintState().rung, seen: mgState.hintsSeen, more: getComputedStyle($('mgHint').querySelector('.hn-more')).display,
    txt: $('mgHint').querySelector('[data-r="3"]').textContent }));
  ck('rung 3 says what to do, and there is no rung 4', ui.rung === 3 && ui.seen === 3 && ui.more === 'none' && /Swap the two/.test(ui.txt), ui);
  await pg.tap('#mgHint .hn-show'); await wait(600);
  ui = await pg.evaluate(() => {
    const m = [...document.querySelectorAll('#programEl .blk.hn-mark')];
    const vis = m.filter(e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.bottom > 0 && r.top < innerHeight; });
    return { marks: m.length, vis: vis.length, tab: document.querySelector('#editor').dataset.tab || (document.querySelector('#blocksTab') && !document.querySelector('#blocksTab').hidden) };
  });
  ck('"Show me" lights the two blocks in the Blocks tab, on screen', ui.marks === 2 && ui.vis === 2, ui);
  /* the child swaps them: the old third rung is stale, so it folds away */
  ui = await pg.evaluate(() => {
    const p = mgRobot.program, i = p.findIndex(b => b.t === 'move' && p[p.indexOf(b) + 1] && p[p.indexOf(b) + 1].t === 'drop');
    const nx = hintApply(hintRead()); applyProg(mgRobot, nx); renderProgram(); mgUpdateCount();
    return { rung: hintState().rung, marks: document.querySelectorAll('#programEl .hn-mark').length, works: hintRead().kind };
  });
  ck('a changed program folds rung 3 back to rung 2 and drops the marks', ui.rung === 2 && ui.marks === 0 && ui.works === 'works', ui);

  /* the card goes when the robot runs */
  await pg.evaluate(() => setTab('board')); await wait(200);
  if (await pg.evaluate(() => $('mgHint').hidden)) { await pg.tap('#mgHintBtn'); await wait(300); }
  ui = await pg.evaluate(() => { const o = !$('mgHint').hidden; const si = window.setInterval; window.setInterval = () => 0; mgRun(); window.setInterval = si; const c = $('mgHint').hidden; mgStop(); return { o, c }; });
  ck('▶ Run puts the card away', ui.o && ui.c, ui);

  /* two misses: the 💡 says it is there */
  ui = await pg.evaluate(() => {
    const k = __L.findIndex(L => L.s.name === 'First Wall'); __enter(k);
    applyProg(mgRobot, { main: [{ t: 'move' }], routines: {} });
    const si = window.setInterval; window.setInterval = () => 0;
    const one = () => { mgRun(); for (let t = 0; t < 200 && mgState.running; t++) mgTick(); };
    one(); const a = $('mgHintBtn').classList.contains('offer'); one();
    window.setInterval = si;
    return { a, b: $('mgHintBtn').classList.contains('offer') };
  });
  ck('after two missed runs the 💡 is marked, not after one', !ui.a && ui.b, ui);

  /* the solution counts as shown once the third rung has given half of it */
  ui = await pg.evaluate(() => {
    const k = __L.findIndex(L => L.s.name === 'The Key Is Elsewhere'); __enter(k); __clear();
    const size = (() => { const S = mgState.proj.sol; applyProg(mgRobot, S); const n = progSize(mgRobot); __clear(); return n; })();
    $('mgHintBtn').click(); $('mgHint').querySelector('.hn-more').click(); $('mgHint').querySelector('.hn-more').click();
    let steps = 0;
    while (!mgState.solShown && steps < 20) {
      const r = hintRead(); if (r.kind === 'works') break;
      if (r.kind === 'empty') applyProg(mgRobot, { main: [JSON.parse(JSON.stringify(r.next))], routines: {} });
      else applyProg(mgRobot, hintApply(r));
      mgUpdateCount(); hintSync();
      $('mgHint').querySelector('.hn-more').click();
      steps++;
    }
    return { shown: !!mgState.solShown, steps, size, half: Math.ceil(size / 2) };
  });
  ck('the solution counts as shown after half of it came from rung 3 (' + ui.steps + ' of ' + ui.size + ')', ui.shown && ui.steps >= ui.half - 1 && ui.steps <= ui.half, ui);

  console.log('\n— no 💡 where there is nothing to read');
  ui = await pg.evaluate(() => {
    const out = {};
    mgEnterCreator(); out.creator = $('mgPanel').classList.contains('hint'); mgExit(false);
    academyEnter(0); out.academy = $('mgPanel').classList.contains('hint'); mgExit(false);
    if (window.pyTrackEnter) { pyTrackEnter(0); out.python = $('mgPanel').classList.contains('hint'); mgExit(false); }
    const sort = PROJECTS.find(p => p.id === 'sort'); mgEnter(sort); out.sort = $('mgPanel').classList.contains('hint'); mgExit(false);
    return out;
  });
  ck('not in the creator, the Academy, the Python track or Sort the Blocks', !ui.creator && !ui.academy && !ui.python && !ui.sort, ui);
  ck('no page errors in English', errs.length === 0, errs.slice(0, 3));
  await b.close();

  /* ------------------------------------------------------------ Hebrew */
  ({ b, pg, errs } = await open(true));
  console.log('\n— Hebrew');
  /* the idea of every level, and each kind of reading the card can say */
  const left = await pg.evaluate(async () => {
    const tick = () => new Promise(r => setTimeout(r, 60));
    const out = [];
    /* a variable's name is an identifier — the player's own word, or the
       solution's — and is left as written, like code */
    const names = () => new Set((JSON.stringify([packProg(mgRobot), mgState.proj.sol]).match(/"name":"[^"]+"/g) || []).map(m => m.slice(8, -1)));
    const check = async (label) => {
      await tick();
      const ids = names();
      for (const t of __words($('mgHint'))) if (/[A-Za-z]{2,}/.test(t.replace(/^aria:/, '')) && !ids.has(t)) out.push(label + ': ' + t);
      for (const t of __words($('mgHintBtn'))) if (/[A-Za-z]{2,}/.test(t.replace(/^aria:/, ''))) out.push(label + ' (button): ' + t);
    };
    const show = async (label, prog) => {
      if (prog) { applyProg(mgRobot, prog); mgUpdateCount(); hintSync(); }
      setTab('board');
      if ($('mgHint').hidden) $('mgHintBtn').click();
      while (hintState().rung < 3) $('mgHint').querySelector('.hn-more').click();
      $('mgHint').querySelector('.hn-more').click();
      await check(label);
    };
    for (let k = 0; k < __L.length; k++) {
      __enter(k); setTab('board'); $('mgHintBtn').click();
      await check(__L[k].s.name);
    }
    const at = n => __L.findIndex(L => L.s.name === n);
    const kinds = new Set();
    const go = async (name, prog) => { __enter(at(name)); const label = name; await show(label, prog); kinds.add(hintRead().kind); };
    await go('First Wall', { main: [], routines: {} });                                         // empty
    await go('The Long Corridor', { main: Array.from({ length: 9 }, () => ({ t: 'move' })), routines: {} }); // budget
    await go('First Wall', null); __enter(at('First Wall')); applyProg(mgRobot, PUZZLE_PACKS[0].stages[0].sol); await show('works', null);
    for (const L of __L.filter(L => L.pk.id === 'bugs')) await go(L.s.name, null);              // swap, move, change, add, replace
    await go('Find the Biggest', { main: [{ t: 'move' }], routines: {} });                       // a run that goes its own way
    await go('Add Up the Row', { main: [{ t: 'setVar', name: 'total', val: { k: 'num', n: 0 } }], routines: {} });
    await go('Escape Any Maze', { main: [{ t: 'move' }, { t: 'move' }, { t: 'move' }], routines: {} });
    return { out, kinds: [...kinds] };
  });
  ck('the card is all Hebrew, on every level and every kind of reading (' + left.kinds.join(', ') + ')', left.out.filter(t => !OK.test(t.split(': ').pop())).length === 0, left.out.slice(0, 8));
  ck('the ideas are in Hebrew', await pg.evaluate(async () => { __enter(0); setTab('board'); $('mgHintBtn').click(); await new Promise(r => setTimeout(r, 100)); return /[\u0590-\u05FF]/.test($('mgHint').querySelector('[data-r="1"] .hn-body').textContent); }));
  ck('no page errors in Hebrew', errs.length === 0, errs.slice(0, 3));
  await b.close();

  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
