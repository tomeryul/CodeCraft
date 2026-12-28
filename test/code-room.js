/* v288: the code a child is writing is on the screen (academy.js "the program
   has the room": lvOver / lvAway / lvMini / lvKeep, css/academy.css).

   The owner, twice: "in some of the levels you see nothing of the code you have
   to write, because there is no room for it". The second time it was his own
   phone, one of the tallest there are, after a run that missed: a row and a half
   of a program of six, between a whole board and four rows of blocks. In 43 of
   71 lessons and levels it was less than three. v286 had made room, but it asked
   how short the phone was, and only short ones had got it. So this suite asks
   what he asked: with a level's own answer written in it, HOW MANY ROWS of the
   program are there to see? In every lesson and level, on a tall phone first.

   1. Every lesson and level, at the sizes phones have: while the answer is
      written, and after a run that missed. No block and no row is out of reach,
      and the board does not move when the run misses.
   2. One level by hand, the one in his picture, with real taps, in both
      languages: what steps aside, what it leaves in its place, and that it is
      back when it is asked for.
   3. What is watched is in sight: the block that runs, a run's variables.
   4. Nothing moves under a finger for nothing: a + tapped three times, a row
      tapped in a long program, a program that fits.
   5. What asks again: a function's tab, a card closed, the 🐍 put away, a level
      that opens with a program, a page of another size.
   6. The two other places a program is written: a 🐍 lesson, typed, and the
      designer's Blocks tab.
   Run: NODE_PATH=/opt/node22/lib/node_modules node test/code-room.js */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const CHROME = process.env.CHROME_PATH || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const LAUNCH = fs.existsSync(CHROME) ? { executablePath: CHROME } : {};
const APP = process.env.APP_URL || 'file://' + path.join(ROOT, 'index.html');

let pass = 0, fail = 0;
const wait = ms => new Promise(r => setTimeout(r, ms));

/* size: "390x664", or "440x956+62+34" with the notch and the home bar */
async function open(b, size, { he = false, still = true } = {}) {
  const [box, sat, sab] = size.split('+'), [w, h] = box.split('x').map(Number);
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true,
    locale: he ? 'he-IL' : 'en-US', reducedMotion: still ? 'reduce' : 'no-preference' });
  const pg = await ctx.newPage();
  pg.errs = [];
  pg.on('pageerror', e => pg.errs.push(String(e)));
  pg.on('dialog', d => d.dismiss().catch(() => {}));
  await pg.route(/supabase\.co/, r => r.abort());
  await pg.addInitScript(l => { try { localStorage.setItem('codecraft_lang', l); } catch (_) {} }, he ? 'he' : 'en');
  await pg.goto(APP);
  await pg.waitForFunction(() => window.CC_ERR && CC_ERR.booted);
  if (sat) await pg.addStyleTag({ content: `:root{--sat:${sat}px !important;--sab:${sab}px !important;}` });
  await pg.click('#playBtn');
  await pg.waitForFunction(() => !!mgState);
  await wait(500);
  await pg.evaluate(() => {
    muted = true;
    const frame = () => new Promise(r => requestAnimationFrame(r)), rect = id => $(id).getBoundingClientRect();
    const deep = s => JSON.parse(JSON.stringify(s));
    window.T = {
      frame,
      /* it has stopped moving: a tenth of a second the same */
      async rest() {
        let last = '', same = 0;
        for (let i = 0; i < 120 && same < 6; i++) {
          await frame();
          const k = ['mgCanvas', 'blocksTab', 'palette', 'mgSay', 'programWrap'].map(id => { const r = rect(id); return r.top.toFixed(1) + ',' + r.height.toFixed(1); }).join('|') + $('programWrap').scrollTop;
          if (k === last) same++; else { same = 0; last = k; }
        }
      },
      all() {
        const go = [];
        TUTS.forEach((t, i) => go.push(['lesson ' + (i + 1), () => academyEnter(i), t]));
        for (const p of PUZZLE_PACKS) p.stages.forEach((s, i) => go.push([p.id + ' ' + (i + 1), () => packEnter(p, i), s]));
        for (const p of PROJECTS) go.push(['build ' + p.id, () => mgEnter(p), p]);
        TOWER_LEVELS.forEach((l, i) => go.push(['tower ' + (i + 1), () => t3Enter(l), l]));
        CC_CYBER.levels.forEach((l, i) => go.push(['cyber ' + (i + 1), () => CC_CYBER.enter(l), l]));
        for (let d = 0; d < 7; d++) { const l = dayLevel(20270103 + d); go.push(['daily ' + d, () => mgEnter(l), l]); }
        return go;
      },
      /* the level's own answer, or for one that stores none so many blocks of its own */
      write(l) {
        const p = mgState.proj; let sol = p.sol || l.sol, rt = null;
        if (sol && !Array.isArray(sol)) { rt = sol.routines; sol = sol.main || []; }
        if (!sol) { const a = p.allowed || CHALLENGE_BLOCKS; sol = Array.from({ length: Math.min(p.maxBlocks || 8, 8) }, (_, i) => newBlock(a[i % a.length])); }
        mgRobot.program = deep(sol); reUid(mgRobot.program);
        if (rt) { mgRobot.routines = deep(rt); for (const k in mgRobot.routines) if (Array.isArray(mgRobot.routines[k])) reUid(mgRobot.routines[k]); }
        programChanged();
      },
      /* what there is to see of the program: the whole of it, or so many rows */
      see() {
        const w = $('programWrap'), r = w.getBoundingClientRect(), end = Math.min(r.bottom, rect('blocksTab').bottom, rect('actionBar').top);
        const well = Math.max(0, end - r.top), all = well >= w.scrollHeight - 4;
        /* with the page scrolled anywhere: a row is 47 with its gap, the well has 9 above and below */
        return { all, rows: all ? 99 : Math.round((well - 18) / 47 * 10) / 10, of: document.querySelectorAll('#programEl .blk').length,
          whole: [...document.querySelectorAll('#programEl .blk')].filter(e => { const q = e.getBoundingClientRect(); return q.top >= r.top - 1 && q.bottom <= end + 1; }).length };
      },
      /* blocks to add that are not all on the screen; -1: they have stepped aside for their button */
      cut() {
        if (!$('palette').offsetHeight) return -1;
        const bk = rect('blocksTab'), end = Math.min(bk.bottom, rect('actionBar').top);
        return [...$('palette').querySelectorAll('.pblk')].filter(e => { const q = e.getBoundingClientRect(); return q.width && (q.bottom > end + 1 || q.top < bk.top - 1); }).length;
      },
      button() {
        const e = $('lvBlocks'); if (!e || !e.offsetWidth) return null;
        const q = e.getBoundingClientRect(), at = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
        return { h: Math.round(q.height), hit: !!at && e.contains(at), in: q.left >= 0 && q.right <= innerWidth, says: e.innerText.replace(/\s+/g, ' ').trim(), label: e.getAttribute('aria-label') };
      },
      board() { const r = rect('mgCanvas'); return [r.top, r.width, r.height].map(Math.round); },
      cls() { return ['lv-mini', 'lv-hush', 'lv-away'].filter(c => $('editor').classList.contains(c)).join(' '); },
      out() { if (mgState) mgExit(false); },
      over() {        // the Academy is behind this player, the world in front
        TUTS.slice(0, ACADEMY_CORE).forEach(t => player.academy[t.id] = 1);
        if (mgState) mgExit(false); navHome(); player.fresh = false; document.querySelectorAll('#ccCele').forEach(e => e.remove());
      }
    };
  });
  return pg;
}
const report = (title, lines) => {
  console.log(title);
  for (const [n, ok, d] of lines) { ok ? pass++ : fail++; console.log((ok ? '  ✅ ' : '  ❌ ') + n + (ok ? '' : ' — ' + JSON.stringify(d).slice(0, 900))); }
};

/* ---- 1: every lesson and level ---- */
/* `least`: rows of the program while it is written, after a run that missed, and
   after one in the first six lessons, where the blocks stay beside it */
async function walk(b, size, he, least) {
  const pg = await open(b, size, { he }), L = [];
  const R = await pg.evaluate(async least => {
    const write = [], miss = [], blocks = [], lost = [], moved = [], early = []; let n = 0;
    for (const [name, go, l] of T.all()) {
      T.out(); go(); await T.rest(); n++;
      T.write(l); lvMini(true); await T.rest();
      const w = T.see(), c = T.cut();
      if (w.rows < least[0]) write.push([name, w.rows, w.of]);
      if (c) blocks.push([name, 'writing', c]);
      /* ▶, and as if it had run and missed */
      $('runBtn').click(); await T.frame(); const a = T.board(); mgStop();
      mgState.failMsg = 'x'; acadMiss(mgState, '🧪 Passed 0/4 — failed on 3 7 2.'); await T.rest();
      const m = T.see(), d = T.cut(), q = T.button(), z = T.board();
      if (m.rows < (/^lesson [1-6]$/.test(name) ? least[2] : least[1])) miss.push([name, m.rows, m.of]);
      if (d > 0 || (d < 0 && !(q && q.hit && q.in && q.h >= 40 && q.label))) blocks.push([name, 'after a run', d, q]);
      if (/^lesson [1-6]$/.test(name) && d < 0) early.push(name);
      if (a.some((v, i) => Math.abs(v - z[i]) > 1)) moved.push([name, a, z]);
      /* and the end of it can be scrolled to */
      const W = $('programWrap'); W.scrollTop = 1e5; await T.frame();
      const last = [...document.querySelectorAll('#programEl .blk')].pop().getBoundingClientRect(), wr = W.getBoundingClientRect();
      if (last.bottom > wr.bottom + 1) lost.push(name);
    }
    T.out(); return { n, write, miss, blocks, lost, moved, early };
  }, least);
  const u = n => n === 1 ? 'a row' : n + ' rows';
  L.push([`all ${R.n}: writing the answer, ${u(least[0])} of it are in sight, or the whole of it`, R.n >= 71 && !R.write.length, R.write]);
  L.push([`after a run that missed, ${u(least[1])} (${least[2]} in the first six lessons)`, !R.miss.length, R.miss]);
  L.push(['every block is on the screen, or its button is', !R.blocks.length, R.blocks]);
  L.push(['the program scrolls to its end', !R.lost.length, R.lost]);
  L.push(['the board stays where it is when a run misses', !R.moved.length, R.moved]);
  L.push(['in the first six lessons the blocks never leave', !R.early.length, R.early]);
  L.push(['no page errors', !pg.errs.length, pg.errs.slice(0, 3)]);
  await pg.context().close();
  return ['📱 ' + size + (he ? ' Hebrew' : ''), L];
}

/* ---- 2 and 4: the level in his picture, by hand ---- */
const tapOn = async (pg, sel) => {
  const q = await pg.locator(sel).first().boundingBox(); if (!q) throw new Error('nothing to tap: ' + sel);
  await pg.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2);
};
const rest = pg => pg.evaluate(() => T.rest());
const look = pg => pg.evaluate(() => ({ cls: T.cls(), see: T.see(), cut: T.cut(), button: T.button(), board: T.board(),
  words: getComputedStyle($('mgSayMain').closest('.say-t')).visibility === 'visible', at: Math.round($('programWrap').scrollTop) }));
/* ▶ and on to the end of the run, whatever it is */
const run = async pg => { await tapOn(pg, '#runBtn'); await rest(pg);
  await pg.evaluate(async () => { player.mgSpeed = 4; let i = 0; while (mgState.running && i++ < 900) mgTick(); await T.rest(); }); };

async function his(b, he) {
  const pg = await open(b, '440x956+62+34', { he, still: false }), L = [];
  await pg.evaluate(async () => { T.over(); packEnter(PUZZLE_PACKS.find(p => p.id === 'algo'), 0); await T.rest(); });
  const o = await look(pg);
  L.push(['it opens whole: its words, its board and all fifteen blocks', o.cls === '' && o.words && o.cut === 0 && !o.button, o]);
  /* six blocks, as in the picture */
  for (const t of ['set', 'move', 'read', 'move', 'read', 'say']) { await tapOn(pg, `#palette .pblk[data-t="${t}"]`).catch(async () => { await tapOn(pg, '#palette .pblk[data-t="move"]'); });
    await pg.evaluate(() => { if (typeof wedPickClose === 'function') wedPickClose(); }); await wait(120); }
  await rest(pg);
  const w = await look(pg);
  L.push(['six blocks tapped in: all six are in sight, and every block to add', w.see.of === 6 && w.see.whole === 6 && w.cut === 0 && /lv-mini/.test(w.cls), w]);
  await run(pg);
  const m = await look(pg);
  L.push(['the run misses: five rows of the six are there, not one', m.see.whole >= 5 && m.words, m]);
  L.push(['the board is the one it opened with', m.board.every((v, i) => Math.abs(v - o.board[i]) <= 1), [o.board, m.board]]);
  L.push(['where the blocks were there is a button that says so', m.cut === -1 && m.button && m.button.hit && m.button.h >= 40 && (he ? /להוסיף/.test(m.button.says) && !/[A-Za-z]/.test(m.button.says + m.button.label) : /^(＋ ?)?Add/.test(m.button.says) && m.button.label === 'Add a block'), m]);

  /* a number, tapped three times where it stands */
  await pg.evaluate(async () => { mgRobot.program = [newBlock('repeat'), ...['move', 'turnL', 'turnR', 'move', 'turnL', 'turnR', 'move', 'turnL'].map(t => newBlock(t))]; mgRobot.program[0].body = [newBlock('move')]; programChanged(); await T.rest(); });
  await run(pg); await pg.evaluate(async () => { $('programWrap').scrollTop = 0; await T.rest(); });
  const p = await pg.locator('#programEl .pbtn[data-p="inc"]').first().boundingBox(), n0 = await pg.evaluate(() => mgRobot.program[0].n), l0 = await look(pg);
  for (let i = 0; i < 3; i++) { await pg.touchscreen.tap(p.x + p.width / 2, p.y + p.height / 2); await wait(90); }
  await wait(500);
  const n1 = await pg.evaluate(() => mgRobot.program[0].n), l1 = await look(pg);
  L.push(['a + tapped three times is three more, and nothing has moved', n1 === n0 + 3 && l1.cls === l0.cls && l1.at === l0.at && String(l1.board) === String(l0.board), { n0, n1, l0, l1 }]);

  /* the button brings them back, and the board steps back for them */
  await tapOn(pg, '#lvBlocks'); await rest(pg);
  const a = await look(pg);
  L.push(['the button brings all fifteen back', a.cut === 0 && !a.button && /lv-mini/.test(a.cls), a]);

  /* so does a tap on the program. The row that was tapped does not go off with
     the desk: only up to where the blocks that come back leave it to be seen */
  await run(pg);
  const F = await pg.evaluate(async () => { const W = $('programWrap'); W.scrollTop = 1e5; await T.rest();
    const wr = W.getBoundingClientRect(), row = [...document.querySelectorAll('#programEl .blk')].find(e => e.getBoundingClientRect().top >= wr.top + 4);
    window.__uid = row.dataset.uid; const q = row.querySelector('.lbl').getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, top: row.getBoundingClientRect().top }; });
  await pg.touchscreen.tap(F.x, F.y);
  /* on the way: it never goes further off than where it ends */
  const way = await pg.evaluate(async () => { const out = []; for (let i = 0; i < 24; i++) { await T.frame(); const e = document.querySelector('#programEl .blk[data-uid="' + __uid + '"]'); out.push(e ? e.getBoundingClientRect().top : null); } return out; });
  await rest(pg);
  const G = await pg.evaluate(() => { const e = document.querySelector('#programEl .blk[data-uid="' + __uid + '"]').getBoundingClientRect(), w = $('programWrap').getBoundingClientRect(); return { top: e.top, under: w.bottom - e.bottom, first: $('programWrap').scrollTop <= 1, seen: e.top >= w.top && e.bottom <= w.bottom, sel: !!document.querySelector('#programEl .blk.sel[data-uid="' + __uid + '"]') }; });
  const t = await look(pg);
  L.push(['a tap on the program brings them back too', t.cut === 0 && /lv-mini/.test(t.cls), t]);
  const lo = Math.min(F.top, G.top) - 3, hi = Math.max(F.top, G.top) + 3;
  L.push(['and the row that was tapped stays where it was, or as near as they and the top of the list leave it', G.seen && G.sel && (Math.abs(G.top - F.top) <= 3 || G.under <= 16 || G.first) && way.every(y => y !== null && y >= lo && y <= hi), { F, G, way }]);

  /* a program that fits: nothing steps aside for it */
  await pg.evaluate(async () => { selBlock = null; mgRobot.program = [newBlock('move'), newBlock('move')]; programChanged(); await T.rest(); });
  const s1 = await look(pg); await run(pg); const s2 = await look(pg);
  L.push(['two blocks fit: after a run all of the program and all of the blocks', s2.see.all && s2.cut === 0 && !s2.button && s2.words, { s1, s2 }]);
  L.push(['no page errors', !pg.errs.length, pg.errs.slice(0, 3)]);
  await pg.context().close();
  return ['📸 the level in his picture, on his phone' + (he ? ', in Hebrew' : ''), L];
}

/* ---- 3: what is watched is in sight ---- */
async function watched(b) {
  const pg = await open(b, '390x664'), L = [];
  const R = await pg.evaluate(async () => {
    T.over(); packEnter(PUZZLE_PACKS.find(p => p.id === 'algo'), 0); await T.rest();
    const p = mgState.proj, L = []; for (let i = 0; i < p.maxBlocks; i++) L.push(newBlock(i % 2 ? 'turnL' : 'turnR'));
    const v = newBlock('setVar'); v.name = 'x'; L[0] = v; mgRobot.program = L; programChanged(); await T.rest();
    /* with its own clock stopped, one action at a time */
    const SI = window.setInterval; window.setInterval = () => 0; $('runBtn').click(); window.setInterval = SI; await T.rest();
    const b0 = T.board(), out = [], vars = []; let n = 0;
    while (mgState.running && n++ < L.length) {
      mgTick(); if (!mgState.running) break; updateExecHighlight(); await T.rest();
      const e = document.querySelector('#programEl .blk.exec'), w = $('programWrap').getBoundingClientRect(), q = e && e.getBoundingClientRect();
      if (!q || q.top < w.top - 1 || q.bottom > w.bottom + 1) out.push([n, q && Math.round(q.top - w.top)]);
      const V = $('mgVars').getBoundingClientRect(), c = $('mgCanvas').getBoundingClientRect(), chip = $('mgVars').querySelector('.vchip');
      if (n > 1) vars.push([!!chip && chip.getBoundingClientRect().height > 14, V.top >= c.bottom - 24 && V.bottom <= $('blocksTab').getBoundingClientRect().top + 1, $('varWatch').offsetHeight === 0]);
    }
    return { n, out, vars, same: String(T.board()) === String(b0), rows: L.length };
  });
  L.push(['of ten blocks in a short list, the one that runs is always there', R.n >= 9 && !R.out.length, R]);
  L.push(['a run\'s variables stand on the edge of the board, and cost the program no row', R.vars.length > 5 && R.vars.every(v => v.every(Boolean)) && R.same, R]);
  L.push(['no page errors', !pg.errs.length, pg.errs.slice(0, 3)]);
  await pg.context().close();
  return ['👀 what is watched', L];
}

/* A very short screen folds the words at two lines (.lv-lean), and the board has the
   line they gave. It found out at some later draw: written and run at once, the
   board was one size on ▶ and another a moment after. GitHub's machine was quick
   enough to see it, no hand is */
async function atOnce(b, size, he) {
  const pg = await open(b, size, { he }), L = [];
  const R = await pg.evaluate(async () => {
    T.over(); const algo = PUZZLE_PACKS.find(p => p.id === 'algo'), moved = [], sz = () => $('mgCanvas').offsetWidth + 'x' + $('mgCanvas').offsetHeight; let lean = 0;
    for (let i = 0; i < algo.stages.length; i++) {
      T.out(); packEnter(algo, i); for (let k = 0; k < 4; k++) await T.frame();
      T.write(algo.stages[i]); lvMini(true); await T.frame(); const a = sz();
      $('runBtn').click(); await T.frame(); const r = sz();
      mgStop(); mgState.failMsg = 'x'; acadMiss(mgState, '🧪 Passed 0/4 — failed on 3 7 2.'); await new Promise(f => setTimeout(f, 420)); mgDraw(); await T.frame();
      const z = sz(); if ($('editor').classList.contains('lv-lean')) lean++; if (a !== z || r !== z) moved.push([i + 1, a, r, z]);
    }
    T.out(); return { lean, moved };
  });
  L.push(['written and run with no wait between, the board is the size it stays', R.lean > 0 && !R.moved.length, R]);
  L.push(['no page errors', !pg.errs.length, pg.errs.slice(0, 3)]);
  await pg.context().close();
  return ['⏱️ at once: ' + size + (he ? ' Hebrew' : ''), L];
}

/* ---- 5: what asks again ---- */
async function again(b) {
  const pg = await open(b, '440x956+62+34'), L = [];
  const R = await pg.evaluate(async () => {
    const o = {}, s = () => ({ cls: T.cls(), see: T.see(), cut: T.cut() }), algo = PUZZLE_PACKS.find(p => p.id === 'algo');
    const long = () => { mgRobot.program = Array.from({ length: mgState.proj.maxBlocks }, (_, i) => newBlock(i % 2 ? 'turnL' : 'turnR')); programChanged(); };
    T.over(); packEnter(algo, 0); await T.rest(); long(); lvMini(false); await T.rest(); o.whole = s();
    /* an empty function under the same board has room for the blocks */
    const tab = i => $('routineTabs').querySelectorAll('.rtab')[i];
    tab(1).click(); await T.rest(); o.fn = s(); tab(0).click(); await T.rest(); o.main = s();
    /* the hint's card takes the program's place; closed, the program has it back */
    $('mgHintBtn').click(); await T.rest(); o.card = $('editor').classList.contains('hn-pop'); $('mgHintBtn').click(); await T.rest(); o.hint = s();
    if ($('editor').classList.contains('hn-pop')) { ccHints.close && ccHints.close(); await T.rest(); }
    $('edPy').click(); await T.rest(); $('edPy').click(); await T.rest(); o.py = s();
    /* the way in from ▶ with nothing written: the robot speaks of a block below */
    T.out(); packEnter(algo, 0); await T.rest(); mgRobot.program = []; programChanged(); $('editor').classList.add('lv-away'); $('runBtn').click(); await T.rest();
    o.none = Object.assign(s(), { says: $('mgSay').innerText, words: getComputedStyle($('mgSayMain').closest('.say-t')).visibility });
    /* too many blocks, said while the words had stepped aside */
    long(); lvMini(true); await T.rest(); o.hushed = T.cls();
    mgRobot.program.push(newBlock('turnL'), newBlock('turnL')); $('runBtn').click(); await T.rest();
    o.many = Object.assign(s(), { says: $('mgSayMain').textContent, words: getComputedStyle($('mgSayMain').closest('.say-t')).visibility });
    /* a level that hands out a program that almost works: it is read first */
    const bugs = PUZZLE_PACKS.find(p => p.stages.some(q => q.bug)); o.bugs = [];
    for (let i = 0; i < bugs.stages.length; i++) { T.out(); packEnter(bugs, i); await T.rest(); const q = s(); if (q.see.rows < 4 || q.cut > 0) o.bugs.push([i + 1, q]); }
    o.nbugs = bugs.stages.length;
    T.out(); return o;
  });
  const away = s => s && /lv-away/.test(s.cls) && s.cut === -1 && s.see.rows >= 4;
  L.push(['a long program under a whole board has the blocks\' room', away(R.whole), R.whole]);
  L.push(['a function with nothing in it gives it back, and the program takes it again', R.fn.cut === 0 && !/away/.test(R.fn.cls) && away(R.main), [R.fn, R.main]]);
  L.push(['a hint read and closed, the 🐍 looked at and put away: it is the same', R.card && away(R.hint) && away(R.py), [R.card, R.hint, R.py]]);
  L.push(['▶ with nothing written brings back the blocks it speaks of', R.none.cut === 0 && R.none.words === 'visible' && /below/.test(R.none.says), R.none]);
  L.push(['what the robot has to say is seen, though its words had stepped aside', /lv-hush/.test(R.hushed) && R.many.words === 'visible' && /I can only take/.test(R.many.says), [R.hushed, R.many]]);
  L.push([`the Bug Hunt's ${R.nbugs} levels open on their program`, R.nbugs >= 5 && !R.bugs.length, R.bugs]);

  /* a page of another size asks again, both ways */
  await pg.evaluate(async () => { packEnter(PUZZLE_PACKS.find(p => p.id === 'algo'), 0); await T.rest(); mgRobot.program = Array.from({ length: 6 }, () => newBlock('turnL')); programChanged(); lvMini(false); await T.rest(); });
  const p1 = await look(pg); await pg.setViewportSize({ width: 768, height: 1180 }); await wait(300); await rest(pg);
  const p2 = await look(pg); await pg.setViewportSize({ width: 440, height: 956 }); await wait(300); await rest(pg);
  const p3 = await look(pg);
  L.push(['a page that grows has room for both, and one that is itself again is as it was', p1.cut === -1 && p2.cut === 0 && p2.see.all && p3.cls === p1.cls && String(p3.board) === String(p1.board), { p1, p2, p3 }]);
  L.push(['no page errors', !pg.errs.length, pg.errs.slice(0, 3)]);
  await pg.context().close();
  return ['🔁 what asks again', L];
}

/* ---- 6: the two other places a program is written ----
   The 🐍 lessons, where it is typed, and the designer's Blocks tab, where a level's
   author writes the answer: in an iPhone's browser that had a row and a half, and
   the last of its eighteen blocks was cut. `least`: lines of the listing after a
   miss, and with the game's own keys up */
async function others(b, size, he, least) {
  const pg = await open(b, size, { he }), L = [];
  await pg.evaluate(() => { T.over(); window.askYes = (o, then) => then();
    T.lines = () => { const c = getComputedStyle($('pyEdit')), r = $('pyBox').getBoundingClientRect(), end = Math.min(r.bottom, $('actionBar').getBoundingClientRect().top);
      return Math.round((end - r.top - parseFloat(c.paddingTop)) / parseFloat(c.lineHeight) * 10) / 10; }; });
  const P = await pg.evaluate(async () => {
    const out = []; let long = 0;
    for (let i = 0; i < PY_TRACK.length; i++) {
      T.out(); pyTrackEnter(i); await T.rest(); CC_PY.type(PY_TRACK[i].py); await T.rest();
      mgRun(); await T.frame(); mgStop(); mgState.failMsg = 'x'; acadMiss(mgState, '🧪 Passed 0/4 — failed on 3 7 2.'); await T.rest();
      out.push([PY_TRACK[i].id, T.lines()]); if (PY_TRACK[i].py.split('\n').length > PY_TRACK[long].py.split('\n').length) long = i;
    }
    T.out(); pyTrackEnter(long); await T.rest(); CC_PY.type(PY_TRACK[long].py); await T.rest(); return { out, of: $('pyEdit').value.split('\n').length };
  });
  L.push([`all ${P.out.length} 🐍 lessons: ${least[0]} lines of what was typed are in sight after a miss`, P.out.length >= 8 && P.out.every(q => q[1] >= least[0]), P.out]);
  await tapOn(pg, '#pyEdit'); await wait(400); await rest(pg);
  const K = await pg.evaluate(() => ({ keys: $('pyKb').offsetHeight, lines: T.lines() }));
  L.push([`${least[1]} of the longest one's ${P.of} with the keys up`, K.keys > 200 && K.lines >= least[1], K]);
  const M = await pg.evaluate(async () => {
    const out = []; document.activeElement.blur(); T.out(); mgNewChallenge(); await T.rest();
    for (let k = 0; k < document.querySelectorAll('#dsModes button').length; k++) {
      setTab('design'); await T.rest(); document.querySelectorAll('#dsModes button')[k].click(); await T.rest(); setTab('blocks');
      mgRobot.program = Array.from({ length: 10 }, (_, i) => newBlock(['move', 'turnL', 'turnR'][i % 3])); programChanged(); await T.rest();
      out.push([k, T.see().whole, T.cut(), $('palette').querySelectorAll('.pblk').length]);
    }
    T.out(); return out;
  });
  L.push(['the designer: three rows of the answer and every block, whatever kind of level it is', M.length === 3 && M.every(q => q[1] >= 3 && q[2] === 0 && q[3] > 5), M]);
  L.push(['no page errors', !pg.errs.length, pg.errs.slice(0, 3)]);
  await pg.context().close();
  return ['⌨️ typed, and designed: ' + size + (he ? ' Hebrew' : ''), L];
}

(async () => {
  const b = await chromium.launch(LAUNCH);
  /* four at a time: the longest first */
  const jobs = [
    () => walk(b, '440x956+62+34', false, [5, 4, 4]),       // his: an iPhone Pro Max, in the app
    () => walk(b, '390x844+47+34', true, [4, 3, 3]),        // an iPhone, in the app
    () => walk(b, '390x664', false, [3, 3, 2.5]),           // and in its browser
    () => walk(b, '360x640', true, [3, 3, 2.5]),            // a small Android phone
    () => his(b, false),
    () => his(b, true),
    () => watched(b),
    () => again(b),
    () => atOnce(b, '360x640', true),
    () => atOnce(b, '375x553', false),
    () => others(b, '440x956+62+34', false, [8, 12]),
    () => others(b, '390x664', false, [5, 8]),
    () => others(b, '360x640', true, [5, 7])
  ];
  const out = []; let n = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (n < jobs.length) { const i = n++;
    try { out[i] = await jobs[i](); } catch (e) { out[i] = ['part ' + (i + 1), [['it ran', false, String(e && e.message || e).slice(0, 400)]]]; } } }));
  out.forEach(([t, l]) => report(t, l));
  await b.close();
  console.log(`\n${pass}/${pass + fail} passed`);
  process.exit(fail ? 1 : 0);
})();
