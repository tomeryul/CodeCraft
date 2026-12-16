/* 🐞 The Bug Hunt chapter (js/game/chapters.js): every level hands the
   player a program that ALMOST works, and the job is to find where it goes
   wrong with the time machine and fix it.

   What would make it a bad chapter is checked here: a "buggy" program that
   actually works, a fix that is really a rewrite, a bug the time machine
   cannot show, a hint that tells a child to write a program they were
   given, a way back to the buggy program that loses their work, or a word
   of English on any of it in Hebrew.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/bug-hunt.js */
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

/* What the time machine should mark first on each level's buggy run — the
   mark is how a child finds the step. Only the second bug of "Two Bugs"
   has none of its own: that one is found by where the robot ENDS. */
const FIRST_MARK = ['bump', 'bump', 'empty', 'bump', 'bump', 'stray', 'bump'];
const OK = /^(CodeCraft|Byte|Robo|Python|AI|2D|3D|builder|v\d+|x\d+)$/;

async function open(he) {
  const b = await chromium.launch(LAUNCH);
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  if (he) await pg.addInitScript(() => { try { localStorage.setItem('codecraft_lang', 'he'); } catch (_) {} });
  await pg.route(/supabase\.co/, r => r.abort());
  await pg.goto(APP); await wait(1200);
  await pg.selectOption('#ageMonth', '6');
  await pg.selectOption('#ageYear', String(new Date().getFullYear() - 30));
  await pg.click('#ageGo'); await wait(400);
  await pg.evaluate(() => $('playBtn').click()); await wait(1800);
  await pg.evaluate(() => {
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false);
    player.fresh = false;
    window.__B = PUZZLE_PACKS.find(p => p.id === 'bugs');
    /* a run driven by hand, with the win captured instead of celebrated (the
       card tears the board down). Returns where it ended and what the time
       machine saw. */
    window.__run = (i, prog) => {
      const s = __B.stages[i];
      const origSI = window.setInterval; window.setInterval = () => 0;
      const origS = mgSuccess; let won = false; mgSuccess = () => { won = true; mgStop(); };
      delete player.projPrograms['pack_bugs_' + i];
      packEnter(__B, i);
      if (prog) applyProg(mgRobot, prog);
      const size = progSize(mgRobot);
      mgRun();
      for (let t = 0; t < 900 && mgState && mgState.running; t++) mgTick();
      const tm = tmState(), r = { won, size, max: s.maxBlocks, at: [mgState.robot.x, mgState.robot.y],
        bad: tm ? tm.bad.length : -1, kind: null };
      if (tm && tm.bad.length) { tmGo(tm.bad[0]); r.kind = document.querySelector('#mgTime .tm-why').textContent; }
      mgSuccess = origS; window.setInterval = origSI;
      mgExit(false);
      return r;
    };
    /* the program as a flat list of tokens, so two programs can be compared
       by how many edits apart they are */
    window.__flat = p => {
      const out = [], walk = l => (l || []).forEach(b => {
        out.push(b.t + (b.n != null ? ':' + b.n : '') + (b.cond ? ':' + JSON.stringify(b.cond) : ''));
        if (b.body) { out.push('{'); walk(b.body); out.push('}'); }
        if (b.els) { out.push('else{'); walk(b.els); out.push('}'); }
      });
      walk(Array.isArray(p) ? p : p.main);
      return out;
    };
    window.__dist = (a, b) => {
      const d = Array.from({ length: a.length + 1 }, (_, i) => [i].concat(Array(b.length).fill(0)));
      for (let j = 1; j <= b.length; j++) d[0][j] = j;
      for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      return d[a.length][b.length];
    };
    window.__sig = p => JSON.stringify(p, (k, v) => k === 'uid' ? undefined : v);
  });
  return { b, pg, errs };
}

(async () => {
  let { b, pg, errs } = await open(false);

  console.log('▶ the chapter');
  const C = await pg.evaluate(() => {
    const ids = PUZZLE_PACKS.map(p => p.id), i = ids.indexOf('bugs');
    return { i, before: ids[i - 1], after: ids[i + 1], needs: __B.needs, algoNeeds: puzzlePack('algo').needs,
      n: __B.stages.length, everyBug: __B.stages.every(s => s.bug >= 1 && Array.isArray(s.preset) && s.preset.length),
      bugs: __B.stages.map(s => s.bug), ems: __B.stages.map(s => s.em) };
  });
  ck('Bug Hunt comes after Errands and before Algorithms in the suggested order',
    C.before === 'errands' && C.after === 'algo' && C.needs === 'errands' && C.algoNeeds === 'bugs', C);
  ck('seven levels, each handing out a program with a bug in it', C.n === 7 && C.everyBug, C);
  ck('the last level has two bugs, every other one', C.bugs.join() === '1,1,1,1,1,1,2', C.bugs);

  console.log('▶ every level: the bug is real, visible, and small');
  const L = await pg.evaluate(() => __B.stages.map((s, i) => {
    delete player.projPrograms['pack_bugs_' + i];
    packEnter(__B, i);
    const given = __sig(packProg(mgRobot)) === __sig(s.preset);
    mgExit(false);
    delete player.projPrograms['pack_bugs_' + i];
    return { name: s.name, given, buggy: __run(i, null), fixed: __run(i, s.sol),
      dist: __dist(__flat(s.preset), __flat(s.sol)), bug: s.bug };
  }));
  ck('a level opens with its buggy program already on the Blocks tab', L.every(l => l.given), L.map(l => l.given));
  ck('the buggy program fits the budget, so ▶ runs it as it is handed out',
    L.every(l => l.buggy.size <= l.buggy.max), L.map(l => l.buggy.size + '/' + l.buggy.max));
  ck('every buggy program really fails', L.every(l => !l.buggy.won), L.map(l => l.name + ':' + l.buggy.won));
  ck('every fixed program solves its level, inside the same budget',
    L.every(l => l.fixed.won && l.fixed.size <= l.fixed.max), L.map(l => l.name + ':' + l.fixed.won + ' ' + l.fixed.size + '/' + l.fixed.max));
  ck('the fix is never more than two edits per bug — a fix, not a rewrite',
    L.every(l => l.dist > 0 && l.dist <= 2 * l.bug), L.map(l => l.name + ':' + l.dist));
  const WHY = { bump: 'Blocked', empty: 'Nothing happened', stray: 'Off the plan' };
  ck('the time machine marks the step where each bug shows itself',
    L.every((l, i) => l.buggy.bad > 0 && l.buggy.kind === WHY[FIRST_MARK[i]]),
    L.map((l, i) => l.name + ': ' + l.buggy.kind + ' (want ' + WHY[FIRST_MARK[i]] + ')'));
  ck('…and has no mark at all on a fixed run', L.every(l => l.fixed.bad === 0), L.map(l => l.fixed.bad));

  const T = await pg.evaluate(() => {
    const s = __B.stages[6], fix1 = JSON.parse(JSON.stringify(s.preset)), fix2 = JSON.parse(JSON.stringify(s.preset));
    fix1[4] = { t: 'turnL' };                         // the wrong turn, put right
    fix2[7].n = 5;                                    // the short count, put right
    return { first: __run(6, fix1), second: __run(6, fix2) };
  });
  ck('Two Bugs: either fix alone still fails', !T.first.won && !T.second.won, T);
  ck('…and the second bug hides behind the first: once the turn is fixed nothing is marked, the robot just stops short',
    T.first.bad === 0 && T.first.at.join() === '5,1' && T.second.bad > 0, T);

  console.log('▶ the line under the board');
  const U = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const shown = id => { const e = $(id); return !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; };
    const hint = () => document.querySelector('#mgBug .bug-hint');
    const out = {};
    delete player.projPrograms['pack_bugs_1'];
    packEnter(__B, 1); setTab('board'); await wait(150);
    out.fresh = { bug: $('mgPanel').classList.contains('bug'), tip: hint().getClientRects().length > 0,
      usual: shown('mgBoardHint'), back: shown('mgBugBack') };
    /* change it (a count that is still wrong): the way back appears */
    pushUndo(); mgRobot.program[0].n = 2; programChanged(); await wait(50);
    out.changed = shown('mgBugBack');
    /* a failed run: the time machine takes the hint's place, the way back stays */
    const origSI = window.setInterval; window.setInterval = () => 0;
    mgRun(); for (let t = 0; t < 300 && mgState.running; t++) mgTick();
    window.setInterval = origSI; await wait(50);
    out.afterRun = { bar: shown('mgTime'), tip: hint().getClientRects().length > 0, back: shown('mgBugBack') };
    /* press it: the buggy program is back, the button goes, and ↶ undoes it */
    $('mgBugBack').click(); await wait(50);
    out.restored = __sig(mgRobot.program) === __sig(__B.stages[1].preset) && !shown('mgBugBack');
    doUndo(); await wait(50);
    out.undone = mgRobot.program[0].n === 2 && shown('mgBugBack');
    /* the player's own work is kept: leave and come back, and it is still theirs */
    mgExit(false); packEnter(__B, 1); await wait(50);
    out.kept = mgRobot.program[0].n === 2;
    mgExit(false);
    /* any other level: no bug line. (Nor "tap Blocks to write your
       program": since v256 a level is one screen, the blocks are under the
       board and there is no Blocks tab to send anyone to.) */
    packEnter(PUZZLE_PACKS[0], 0); setTab('board'); await wait(150);
    out.other = { bug: $('mgPanel').classList.contains('bug'), usual: shown('mgBoardHint'), line: shown('mgBug'),
      one: $('editor').classList.contains('acad-lv') };
    mgExit(false);
    /* nor in the designer */
    window.confirm = () => true;
    mgEnterCreator(); setTab('board'); await wait(150);
    out.designer = $('mgPanel').classList.contains('bug') || shown('mgBug');
    mgExit(false);
    out.gone = !$('mgPanel').classList.contains('bug');
    return out;
  });
  ck('a bug level says to press ▶ and look back, instead of "tap Blocks to write your program"',
    U.fresh.bug && U.fresh.tip && !U.fresh.usual, U.fresh);
  ck('no way back to the buggy program while the program IS the buggy one', U.fresh.back === false, U.fresh);
  ck('change it, and the way back appears', U.changed === true, U);
  ck('after a run the time machine takes the hint\'s place, and the way back stays',
    U.afterRun.bar && !U.afterRun.tip && U.afterRun.back, U.afterRun);
  ck('the way back puts the buggy program back, and ↶ undoes it', U.restored && U.undone, U);
  ck('the player\'s own half-fixed program is what a level reopens with', U.kept === true, U);
  ck('any other level has no bug line (and, on one screen, no "tap Blocks" either), nor has the designer',
    !U.other.bug && U.other.usual === !U.other.one && !U.other.line && !U.designer && U.gone, U);

  console.log('▶ looking back, then at the blocks');
  const V = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    delete player.projPrograms['pack_bugs_4'];
    if ($('editor').classList.contains('max')) $('edMax').click();
    packEnter(__B, 4); setTab('board'); await wait(100);
    const origSI = window.setInterval; window.setInterval = () => 0;
    mgRun(); for (let t = 0; t < 300 && mgState.running; t++) mgTick();
    window.setInterval = origSI;
    tmNextBad(); await wait(50);
    const uid = mgRobot.curUid;
    setTab('blocks'); await wait(450);
    const wrap = $('programWrap'), blk = wrap.querySelector('.blk[data-uid="' + uid + '"]');
    const w = wrap.getBoundingClientRect(), r = blk.getBoundingClientRect();
    const out = { lit: blk.classList.contains('exec'), inView: r.top >= w.top - 1 && r.bottom <= w.bottom + 1,
      scrolled: wrap.scrollTop, room: Math.round(w.height) };
    mgExit(false);
    return out;
  });
  ck('the step the bar stands on is lit on the Blocks tab, and brought into view in a short list',
    V.lit && V.inView && V.scrolled > 0, V);

  ck('no uncaught exceptions (English)', errs.length === 0, errs.slice(0, 3));
  await b.close();

  console.log('▶ in Hebrew');
  ({ b, pg, errs } = await open(true));
  const scan = where => pg.evaluate(([where, okSrc]) => {
    const OK = new RegExp(okSrc), found = [];
    const vis = e => { if (!e) return false; const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
      const c = getComputedStyle(e); return c.visibility !== 'hidden' && c.display !== 'none'; };
    const english = t => (t.match(/[A-Za-z][A-Za-z'’-]*[A-Za-z]/g) || []).filter(w => !OK.test(w));
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) {
      const p = n.parentElement;
      if (!p || !vis(p) || p.closest('script,style,pre,code,textarea,#pyCode,#pyGut,.mono,svg')) continue;
      const t = n.nodeValue.replace(/\s+/g, ' ').trim();
      if (t && english(t).length) found.push(where + ': "' + t.slice(0, 70) + '"');
    }
    for (const e of document.querySelectorAll('[aria-label],[title],[placeholder]')) {
      if (!vis(e)) continue;
      for (const a of ['aria-label', 'title', 'placeholder']) {
        const v = e.getAttribute(a);
        if (v && english(v).length) found.push(where + ': @' + a + ' "' + v.slice(0, 60) + '"');
      }
    }
    return found;
  }, [where, OK.source]);
  const left = [];
  await pg.evaluate(() => { hubOpen(); hubPage('puzzles'); }); await wait(700);
  left.push(...await scan('the chapter card'));
  await pg.evaluate(() => navHome()); await wait(300);
  for (let i = 0; i < 7; i++) {
    /* the board as it opens, the whole goal (MORE pressed), then the blocks */
    await pg.evaluate(i => { delete player.projPrograms['pack_bugs_' + i]; packEnter(__B, i); setTab('board');
      if (!$('editor').classList.contains('max')) $('edMax').click(); }, i);
    await wait(800);
    await pg.evaluate(() => { const m = $('mgMore'); if (m && m.getClientRects().length) m.click(); }); await wait(250);
    left.push(...await scan('level ' + (i + 1)));
    /* a failed run: the bar, its caption, the toast, and the way back */
    await pg.evaluate(() => { const origSI = window.setInterval; window.setInterval = () => 0;
      mgRun(); for (let t = 0; t < 300 && mgState.running; t++) mgTick(); window.setInterval = origSI;
      if (tmState() && tmState().bad.length) tmNextBad(); });
    await wait(600);
    left.push(...await scan('level ' + (i + 1) + ', after a run'));
    await pg.evaluate(() => setTab('blocks')); await wait(400);
    left.push(...await scan('level ' + (i + 1) + ', blocks'));
    await pg.evaluate(() => { document.querySelectorAll('#ccCele').forEach(e => e.remove()); mgExit(false); navHome(); }); await wait(250);
  }
  /* the way back, and what it says when pressed */
  await pg.evaluate(() => { packEnter(__B, 0); setTab('board'); mgRobot.program.pop(); programChanged(); });
  await wait(600);
  left.push(...await scan('the way back'));
  await pg.evaluate(() => $('mgBugBack').click()); await wait(500);
  left.push(...await scan('the way back, pressed'));
  const uniq = [...new Set(left)];
  ck('every level, its run and its blocks, in Hebrew with no English left', uniq.length === 0, uniq.slice(0, 8));
  const he = await pg.evaluate(() => ({ title: $('mgTitle').textContent, hint: document.querySelector('#mgBug .bug-hint').textContent }));
  ck('the title and the hint are really Hebrew', /[֐-׿]/.test(he.title) && /[֐-׿]/.test(he.hint), he);
  ck('no uncaught exceptions (Hebrew)', errs.length === 0, errs.slice(0, 3));
  await b.close();

  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
