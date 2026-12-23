/* v259: a level's program is written on a desk, and the board steps back
   while it is (academy.js lvDesk / lvMini / lvSelPlace, css/academy.css).
   Chosen by the owner from three mock-ups ("C"): his phone (440x956)
   showed 3 of a 9-block program with a block picked, and a 390x844 phone
   none.

   1. The desk: the count ("9 / 11 blocks") and the stars at its head; the
      stars are no longer over the board.
   2. A tap on the palette or the program is writing: the board steps back
      to a strip (the same canvas, drawn smaller), the program takes the
      room, and the palette and ▶ do not move — not at the end, not on the
      way.
   3. ▶, ⏭ and a tap on the small board make it whole again; a hint card
      has it whole while it is up; the 🐍 listing is writing too.
   4. A picked block's actions float over it instead of a bar that took
      the program's room; a Repeat that took the next blocks says only its
      one line there.
   5. Hebrew, a 390x844 phone, reduced motion, and the places that are not
      a level (a lesson, the world) are left as they were.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/level-desk.js */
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

async function open({ he = false, w = 440, h = 956, reduced = false } = {}) {
  const b = await chromium.launch(LAUNCH);
  const pg = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true,
    reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  pg.on('dialog', d => d.dismiss().catch(() => {}));
  if (he) await pg.addInitScript(() => { try { localStorage.setItem('codecraft_lang', 'he'); } catch (_) {} });
  await pg.route(/supabase\.co/, r => r.abort());
  await pg.goto(APP); await wait(1200);
  await pg.evaluate(() => $('playBtn').click()); await wait(1800);
  await pg.evaluate(() => {
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false); player.fresh = false;
    for (let i = 0; i < ACADEMY_CORE; i++) player.academy[TUTS[i].id] = 1;
    if (typeof navHome === 'function') navHome();
  });
  await wait(900);
  return { b, pg, errs };
}
/* a chapter level, its program put in the way a child does: block by block */
async function level(pg, pack, i, blocks) {
  await pg.evaluate(([pack, i]) => packEnter(PUZZLE_PACKS.find(p => p.id === pack), i), [pack, i]);
  await wait(1000);
  await pg.evaluate(ts => {
    mgRobot.program = []; selBlock = null; elseSel = null; programChanged();
    ts.forEach(t => addBlock(t));
    selBlock = null; selAuto = null; renderProgram(); updateSelUI();
    if (typeof nudgeHide === 'function') nudgeHide();
    $('programWrap').scrollTop = 0;
  }, blocks || []);
  await wait(300);
}
/* where things are, and how much of the program shows */
const look = pg => pg.evaluate(() => {
  const r = s => { const e = typeof s === 'string' ? document.querySelector(s) : s; if (!e) return null;
    const q = e.getBoundingClientRect(); return { t: Math.round(q.top), b: Math.round(q.bottom), l: Math.round(q.left), r: Math.round(q.right), h: Math.round(q.height), w: Math.round(q.width) }; };
  const w = $('programWrap'), wr = w.getBoundingClientRect();
  const rows = [...w.querySelectorAll('.blk')];
  const cv = $('mgCanvas');
  return {
    mini: $('editor').classList.contains('lv-mini'),
    canvas: r(cv), cvW: cv.offsetWidth, cvH: cv.offsetHeight, tr: getComputedStyle(cv).transform,
    desk: r('#blocksTab'), well: r(w), pal: r('#palette'), bar: r('#actionBar'), head: r('#lvHead'),
    blocks: rows.length,
    whole: rows.filter(b => { const q = b.getBoundingClientRect(); return q.top >= wr.top - 1 && q.bottom <= wr.bottom + 1; }).length,
    sel: $('selActions').classList.contains('show') ? r('#selActions') : null,
    selVis: getComputedStyle($('selActions')).visibility,
  };
});
const tapPal = (pg, t) => pg.evaluate(t => document.querySelector('#palette .pblk[data-t="' + t + '"]').click(), t);

(async () => {
  const STEPS = ['move', 'pickUp', 'drop', 'move', 'move', 'move', 'build', 'move', 'build'];

  console.log('▶ 1. the desk');
  const { b, pg, errs } = await open();
  await level(pg, 'gap', 3, STEPS);
  const D = await pg.evaluate(() => ({
    headIn: !!$('lvHead') && $('lvHead').parentNode === $('blocksTab') && $('lvHead').offsetHeight > 0,
    count: $('lvCount').textContent.replace(/\s+/g, ' ').trim(),
    starsOnDesk: $('mgStars').parentNode === $('lvHead') && $('mgStars').offsetHeight > 0,
    starsOverBoard: $('boardTab').contains($('mgStars')),
    deskBg: getComputedStyle($('blocksTab')).backgroundColor,
    barBg: getComputedStyle($('actionBar')).backgroundColor,
  }));
  ck('the desk has a head with the count on it', D.headIn && D.count === '9 / 11 blocks', D);
  ck('the stars are at the desk\'s head, not over the board', D.starsOnDesk && !D.starsOverBoard, D);
  ck('the desk runs down to ▶: the action bar is the desk\'s colour', D.deskBg === D.barBg && D.deskBg !== 'rgba(0, 0, 0, 0)', D);
  const L0 = await look(pg);
  ck('a level opens with the board whole', !L0.mini && L0.tr === 'none', L0);

  console.log('▶ 2. writing: the board steps back');
  await tapPal(pg, 'turnL');
  /* on the way: the palette and ▶ are where they were, the desk between */
  let Mid = null;                             // the first look that is not where it was (a busy machine starts late)
  for (let i = 0; i < 40 && (!Mid || Mid.desk.t === L0.desk.t); i++) { await wait(i ? 15 : 70); Mid = await look(pg); }
  await wait(500);
  const L1 = await look(pg);
  const cnt1 = await pg.evaluate(() => $('lvCount').textContent.replace(/\s+/g, ' ').trim());
  ck('a block tapped in counts on the desk', cnt1 === '10 / 11 blocks', cnt1);
  ck('a tap on the palette makes the board small', L1.mini && /matrix/.test(L1.tr) && L1.canvas.h < L0.canvas.h * 0.72, { before: L0.canvas, after: L1.canvas, tr: L1.tr });
  ck('it is the same canvas, not refitted (no blur, no jump on the way back)', L1.cvW === L0.cvW && L1.cvH === L0.cvH, [L0.cvW, L0.cvH, L1.cvW, L1.cvH]);
  ck('the program gets the room (at least 120px taller)', L1.well.h - L0.well.h >= 120, [L0.well.h, L1.well.h]);
  ck('on the phone it came from, 8 of 10 blocks show whole (v258: 4)', L1.whole >= 8, [L1.whole, L1.blocks]);
  ck('the palette and ▶ do not move', Math.abs(L1.pal.t - L0.pal.t) <= 1 && Math.abs(L1.bar.t - L0.bar.t) <= 1, [L0.pal, L1.pal, L0.bar, L1.bar]);
  ck('…not even on the way', Math.abs(Mid.pal.t - L0.pal.t) <= 2 && Math.abs(Mid.bar.t - L0.bar.t) <= 1, [L0.pal.t, Mid.pal.t, L0.bar.t, Mid.bar.t]);
  ck('on the way the desk\'s top is between where it was and where it goes', Mid.desk.t < L0.desk.t && Mid.desk.t > L1.desk.t, [L0.desk.t, Mid.desk.t, L1.desk.t]);
  ck('the small board sits under the robot\'s bubble, over the desk', L1.canvas.b <= L1.desk.t + 2, [L1.canvas, L1.desk]);
  const anims = await pg.evaluate(() => $('blocksTab').getAnimations().length + $('palette').getAnimations().length);
  ck('and the slide is over: nothing left running', anims === 0 && !(await pg.evaluate(() => $('blocksTab').classList.contains('lv-moving'))), anims);

  console.log('▶ 3. a picked block');
  await pg.evaluate(() => { const rows = [...document.querySelectorAll('#programEl > .blk')]; rows[4].click(); });
  await wait(400);
  const P = await look(pg);
  const PB = await pg.evaluate(() => {
    const b = document.querySelector('#programEl .blk.sel'), q = b.getBoundingClientRect();
    const btn = [...document.querySelectorAll('#selActions button')].filter(e => e.offsetParent !== null && getComputedStyle(e).display !== 'none')
      .map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
    return { blk: { t: Math.round(q.top), b: Math.round(q.bottom) }, btn, pos: getComputedStyle($('selActions')).position,
      note: getComputedStyle($('insNote')).display };
  });
  ck('picking a block takes none of the program\'s room', P.well.h === L1.well.h, [L1.well.h, P.well.h]);
  ck('its actions float, next to the block (above it, or under it)', PB.pos === 'absolute' && P.sel &&
    (P.sel.b <= PB.blk.t + 1 || P.sel.t >= PB.blk.b - 1) && Math.min(Math.abs(P.sel.b - PB.blk.t), Math.abs(P.sel.t - PB.blk.b)) <= 14, { sel: P.sel, blk: PB.blk });
  ck('…inside the desk', P.sel && P.sel.l >= P.desk.l && P.sel.r <= P.desk.r, [P.sel, P.desk]);
  ck('the board stays small while a block is picked', P.mini, P.mini);
  ck('five buttons a finger\'s size: ↑ ↓ ⧉ 📋 🗑 (📌 once something is copied)', PB.btn.length === 5 && PB.btn.every(([w, h]) => w >= 44 && h >= 46), PB.btn);
  ck('no line under them: the gold frame says where the next block goes', PB.note === 'none', PB.note);
  await pg.evaluate(() => $('copyBlk').click()); await wait(200);
  const nBtn = await pg.evaluate(() => [...document.querySelectorAll('#selActions button')].filter(e => getComputedStyle(e).display !== 'none').length);
  ck('after 📋 the 📌 is there too', nBtn === 6, nBtn);
  const P2 = await pg.evaluate(async () => {
    const w = $('programWrap'); w.scrollTop = 40; w.dispatchEvent(new Event('scroll')); await new Promise(r => setTimeout(r, 80));
    const q = $('selActions').getBoundingClientRect(), b = document.querySelector('#programEl .blk.sel').getBoundingClientRect();
    return { gapAbove: Math.round(b.top - q.bottom), gapBelow: Math.round(q.top - b.bottom) };
  });
  ck('the menu follows its block when the program scrolls', (P2.gapAbove >= 0 && P2.gapAbove <= 14) || (P2.gapBelow >= 0 && P2.gapBelow <= 14), P2);

  console.log('▶ 4. watching: the board is whole again');
  const R = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const origSI = window.setInterval; window.setInterval = () => 0;
    mgRun();
    const o = { mini: $('editor').classList.contains('lv-mini'), selVis: getComputedStyle($('selActions')).visibility };
    for (let t = 0; t < 400 && mgState && mgState.running; t++) mgTick();
    window.setInterval = origSI; await wait(500);
    o.tr = getComputedStyle($('mgCanvas')).transform;
    return o;
  });
  ck('▶ makes the board whole', !R.mini && R.tr === 'none', R);
  ck('a picked block\'s menu is put away while it runs', R.selVis === 'hidden', R);
  await pg.evaluate(() => { selBlock = null; renderProgram(); updateSelUI(); });
  await pg.evaluate(() => $('programWrap').click()); await wait(450);
  const T1 = await look(pg);
  await pg.evaluate(() => $('mgCanvas').click()); await wait(450);
  const T2 = await look(pg);
  ck('a tap on the program makes it small, a tap on the small board makes it whole', T1.mini && !T2.mini && T2.tr === 'none', [T1.mini, T2.mini, T2.tr]);
  ck('and the board comes back the size it was', T2.canvas.h === L0.canvas.h && T2.canvas.t === L0.canvas.t, [L0.canvas, T2.canvas]);
  await pg.evaluate(() => $('programWrap').click()); await wait(450);
  const St = await pg.evaluate(async () => { mgReset && mgReset(); $('mgStepBtn').click(); await new Promise(r => setTimeout(r, 450));
    const o = { mini: $('editor').classList.contains('lv-mini') }; mgStop && mgStop(); return o; });
  ck('⏭ Step makes it whole too', !St.mini, St);

  console.log('▶ 5. a card has the board whole while it is up; the 🐍 is writing');
  await pg.evaluate(() => $('programWrap').click()); await wait(450);
  const H = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const cv = $('mgCanvas'), o = {};
    $('mgHintBtn').click(); await wait(450);
    o.hint = { pop: $('editor').classList.contains('hn-pop'), tr: getComputedStyle(cv).transform, h: Math.round(cv.getBoundingClientRect().height), lh: cv.offsetHeight };
    $('mgHintBtn').click(); await wait(450);
    o.after = { pop: $('editor').classList.contains('hn-pop'), mini: $('editor').classList.contains('lv-mini') };
    $('edPy').click(); await wait(450);
    o.py = { on: $('editor').classList.contains('lv-py'), tr: getComputedStyle(cv).transform };
    cv.click(); await wait(450);
    o.pyWhole = getComputedStyle(cv).transform;
    $('pyTab').click(); await wait(450);
    o.pyTap = getComputedStyle(cv).transform;
    o.pyDesk = getComputedStyle($('pyTab')).backgroundColor === getComputedStyle($('actionBar')).backgroundColor;
    $('edPy').click(); await wait(450);
    o.back = { on: $('editor').classList.contains('lv-py'), blocks: getComputedStyle($('blocksTab')).display !== 'none' };
    return o;
  });
  ck('the 💡 card shows the board whole', H.hint.pop && H.hint.tr === 'none' && Math.abs(H.hint.h - H.hint.lh) <= 1, H.hint);
  ck('closing the card gives the program back', !H.after.pop, H.after);
  ck('the 🐍 listing is on the desk, and the board stays small while you write in it', H.py.on && H.pyDesk && /matrix/.test(H.py.tr), H);
  ck('a tap on the small board makes it whole, a tap in the listing small again (v260)', H.pyWhole === 'none' && /matrix/.test(H.pyTap), H);
  ck('and the 🐍 again brings the blocks back', !H.back.on && H.back.blocks, H.back);

  console.log('▶ 6. a Repeat that takes the next blocks');
  const A = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    mgRobot.program = []; selBlock = null; elseSel = null; programChanged();
    addBlock('move'); addBlock('repeat'); await wait(300);
    const btns = [...document.querySelectorAll('#selActions button')].some(e => e.offsetParent !== null && getComputedStyle(e).display !== 'none');
    /* since v281 the way out is on the place itself, not a line floating over
       the loop's own − 3 + (editor.js edSlot) */
    const s = document.querySelector('#programEl .nest > .slot'), w = $('programWrap').getBoundingClientRect(), q = s && s.getBoundingClientRect();
    const plus = document.querySelector('#programEl .blk.c-loops .pbtn[data-p="inc"]').getBoundingClientRect();
    const at = document.elementFromPoint(plus.left + plus.width / 2, plus.top + plus.height / 2);
    return { btns, slot: s && s.innerText.replace(/\s+/g, ' ').trim(), row: q && Math.round(q.height),
      inView: !!q && q.left >= 0 && q.right <= innerWidth && q.top >= w.top - 1 && q.bottom <= w.bottom + 1,
      plus: !!(at && at.closest('.pbtn[data-p="inc"]')) };
  });
  ck('the place inside it says so, and holds the way out', !A.btns && /new blocks go in here/.test(A.slot) && /Done/.test(A.slot), A);
  ck('it is on the screen, a block tall, and nothing lies over the loop\'s own +', A.inView && A.row >= 38 && A.row <= 48 && A.plus, A);
  /* leaving the level puts the stars back over the board's place */
  const X = await pg.evaluate(async () => {
    mgExit(false); await new Promise(r => setTimeout(r, 600));
    return { mini: $('editor').classList.contains('lv-mini'), stars: $('mgStars').nextElementSibling === $('mgCases'),
      selPos: $('selActions').style.top === '' };
  });
  ck('leaving the level takes it all back', !X.mini && X.stars && X.selPos, X);
  ck('no page errors', errs.length === 0, errs);
  await b.close();

  console.log('▶ 7. a 390x844 phone');
  {
    const { b, pg, errs } = await open({ w: 390, h: 844 });
    await level(pg, 'gap', 3, STEPS);
    await pg.evaluate(() => { const rows = [...document.querySelectorAll('#programEl > .blk')]; rows[3].click(); });
    await wait(500);
    const S = await look(pg);
    /* v275: the palette is whole now — its third row, with the ❓ If, was
       under a fold here — and that row is the program's: 4 of 9, was 5 */
    ck('with a block picked, 4 of 9 blocks show whole (v258: none)', S.mini && S.whole >= 4, [S.mini, S.whole, S.blocks]);
    ck('the menu is on the screen', S.sel && S.sel.l >= 0 && S.sel.r <= 390, S.sel);
    ck('no page errors', errs.length === 0, errs);
    await b.close();
  }

  console.log('▶ 8. Hebrew');
  {
    const { b, pg, errs } = await open({ he: true });
    await level(pg, 'gap', 3, STEPS);
    const HE = await pg.evaluate(() => {
      const c = $('lvCount').getBoundingClientRect(), s = $('mgStars').getBoundingClientRect();
      return { count: $('lvCount').textContent.replace(/\s+/g, ' ').trim(), head: $('lvHead').textContent, rtl: c.left > s.left };
    });
    ck('the count says בלוקים', HE.count === '9 / 11 בלוקים', HE);
    ck('nothing English on the desk\'s head', !/[A-Za-z]{3,}/.test(HE.head), HE.head);
    ck('it reads right to left: the count at the right, the stars at the left', HE.rtl, HE);
    await tapPal(pg, 'move'); await wait(500);
    const M = await look(pg);
    ck('the board steps back in Hebrew too', M.mini && M.whole >= 8, [M.mini, M.whole]);
    ck('no page errors', errs.length === 0, errs);
    await b.close();
  }

  console.log('▶ 9. reduced motion, a lesson, the world');
  {
    const { b, pg, errs } = await open({ reduced: true });
    await level(pg, 'gap', 3, STEPS);
    const RM = await pg.evaluate(() => {
      document.querySelector('#palette .pblk[data-t="move"]').click();
      return { mini: $('editor').classList.contains('lv-mini'), anims: $('blocksTab').getAnimations().length + $('palette').getAnimations().length,
        moving: $('blocksTab').classList.contains('lv-moving') };
    });
    ck('with reduced motion the board steps back with no slide', RM.mini && RM.anims === 0 && !RM.moving, RM);
    const LS = await pg.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      mgExit(false); await wait(500);
      academyEnter(4); await wait(900);
      const o = { lesson: $('editor').classList.contains('acad') && !$('editor').classList.contains('acad-lv'),
        head: $('lvHead') ? $('lvHead').offsetHeight : 0, whole: getComputedStyle($('mgCanvas')).transform === 'none' };
      document.querySelector('#palette .pblk').click(); await wait(400);
      o.mini = $('editor').classList.contains('lv-mini');
      o.count = $('lvCount').textContent.replace(/\s+/g, ' ').trim();
      mgExit(false); await wait(500);
      o.off = !$('editor').classList.contains('desk') && !$('editor').classList.contains('lv-mini');
      return o;
    });
    ck('an Academy lesson has the desk too (v260): its head, and the board steps back', LS.lesson && LS.head > 0 && LS.whole && LS.mini && /^1 \/ \d+ blocks$/.test(LS.count), LS);
    ck('and leaving it takes the desk off', LS.off, LS);
    const W = await pg.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      if (typeof navHome === 'function') navHome(); await wait(300);
      if (typeof tutSet === 'function') { tutSet(0); tut.done = true; }
      if (typeof nudgeHide === 'function') nudgeHide();
      R().program = [{ t: 'move' }, { t: 'turnL' }]; reUid(R().program);
      $('codeBtn').click(); setTab('blocks'); await wait(600);
      selBlock = R().program[0]; renderProgram(); updateSelUI(); await wait(200);
      const o = { head: $('lvHead') ? $('lvHead').offsetHeight : 0, pos: getComputedStyle($('selActions')).position,
        top: $('selActions').style.top, mini: $('editor').classList.contains('lv-mini'),
        world: !$('editor').classList.contains('acad') && $('selActions').classList.contains('show') };
      return o;
    });
    ck('the world\'s editor is as it was: no desk head, the bar in its place', W.world && W.head === 0 && W.pos !== 'absolute' && W.top === '' && !W.mini, W);
    ck('no page errors', errs.length === 0, errs);
    await b.close();
  }

  console.log('▶ 10. the Tower, the Cyber Lab and a 🐍 lesson are one screen with the desk (v260)');
  {
    const { b, pg, errs } = await open();
    for (const [name, enter] of [['Tower', () => t3Enter(TOWER_LEVELS[0])], ['Cyber Lab', () => CC_CYBER.enter(CC_CYBER.levels[0])]]) {
      await pg.evaluate(enter); await wait(1300);
      const O = await pg.evaluate(async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms));
        const ed = $('editor'), vis = s => { const e = $(s); return !!e && e.offsetParent !== null && getComputedStyle(e).display !== 'none'; };
        const o = { one: ed.classList.contains('acad-lv') && ed.classList.contains('desk'), tabs: vis('tabs'),
          board: vis('boardTab'), blocks: vis('blocksTab'), head: vis('lvHead'), pal: vis('palette') };
        const pal0 = $('palette').getBoundingClientRect().top, well0 = $('programWrap').getBoundingClientRect().height;
        document.querySelector('#palette .pblk').click(); await wait(500);
        o.mini = ed.classList.contains('lv-mini') && /matrix/.test(getComputedStyle($('mgCanvas')).transform);
        o.palStill = Math.abs($('palette').getBoundingClientRect().top - pal0) <= 1;
        o.room = Math.round($('programWrap').getBoundingClientRect().height - well0);
        const origSI = window.setInterval; window.setInterval = () => 0;
        mgRun(); o.runWhole = !ed.classList.contains('lv-mini');
        for (let t = 0; t < 2000 && mgState && mgState.running; t++) mgTick();
        window.setInterval = origSI;
        mgExit(false); if (typeof navHome === 'function') navHome(); await wait(600);
        document.querySelectorAll('#ccCele').forEach(e => e.remove());
        return o;
      });
      ck(name + ': one screen, no tabs, the board and the desk', O.one && !O.tabs && O.board && O.blocks && O.head && O.pal, O);
      ck(name + ': a block tapped in steps the board back, and the program gets the room', O.mini && O.palStill && O.room >= 100, O);
      ck(name + ': ▶ makes it whole', O.runWhole, O);
    }
    await pg.evaluate(() => pyTrackEnter(0)); await wait(1300);
    const PY = await pg.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const ed = $('editor'), vis = s => { const e = $(s); return !!e && e.offsetParent !== null && getComputedStyle(e).display !== 'none'; };
      const o = { one: ed.classList.contains('acad-lv') && ed.classList.contains('lv-py') && ed.classList.contains('pyl'),
        tabs: vis('tabs'), board: vis('boardTab'), py: vis('pyTab'), blocks: vis('blocksTab'), pyBtn: vis('edPy'), help: vis('mgSayHelp') };
      $('mgSayHelp').click(); await wait(400);
      o.card = ed.classList.contains('ls-pop') && vis('mgLesson') && !vis('pyTab');
      $('lsClose').click(); await wait(400);
      o.cardShut = !ed.classList.contains('ls-pop') && vis('pyTab');
      $('pyTab').click(); await wait(500);
      o.mini = ed.classList.contains('lv-mini');
      o.nudge = typeof nudgeTarget === 'function' ? (nudgeTarget() || {}).txt || null : 'n/a';
      mgExit(false); await wait(500);
      return o;
    });
    ck('a 🐍 lesson: one screen, its code on the desk, no blocks and no 🐍 button', PY.one && !PY.tabs && PY.board && PY.py && !PY.blocks && !PY.pyBtn, PY);
    ck('its ? opens the lesson card in the code\'s place, ✕ gives the code back', PY.help && PY.card && PY.cardShut, PY);
    ck('a tap in the code steps the board back', PY.mini, PY);
    ck('and no pointer at a 🐍 tab that is not there', PY.nudge !== 'Tap 🐍 Python', PY);
    ck('no page errors', errs.length === 0, errs);
    await b.close();
  }

  console.log('▶ 11. every block a level hands out is on screen (v275)');
  for (const [w, h] of [[390, 844], [440, 956]]) {
    const { b, pg, errs } = await open({ w, h });
    const P = await pg.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const cut = () => { const p = $('palette'), bk = $('blocksTab'), bar = $('actionBar');
        const end = Math.min(bk.getBoundingClientRect().bottom, bar.getBoundingClientRect().top);
        return [...p.querySelectorAll('.pblk')].filter(e => e.getBoundingClientRect().bottom > end + 1).map(e => e.dataset.t); };
      const out = {};
      const go = async (name, f) => { if (mgState) mgExit(false); await wait(200); f(); await wait(700);
        out[name] = { n: $('palette').querySelectorAll('.pblk').length, cut: cut(), mini: $('editor').classList.contains('lv-mini') }; };
      await go('algo1', () => packEnter(PUZZLE_PACKS.find(p => p.id === 'algo'), 0));
      /* a level that opened stepped back is whole to watch a run */
      if (out.algo1.mini) { addBlock('move'); await wait(100); mgRun(); await wait(300); out.algo1.runWhole = !$('editor').classList.contains('lv-mini'); mgStop && mgStop(); }
      await go('gap4', () => packEnter(PUZZLE_PACKS.find(p => p.id === 'gap'), 3));
      await go('cyber1', () => CC_CYBER.enter(CC_CYBER.levels[0]));
      await go('tower5', () => t3Enter(TOWER_LEVELS[4]));
      if (mgState) mgExit(false);
      return out;
    });
    for (const k of Object.keys(P))
      ck(w + 'px, ' + k + ': all ' + P[k].n + ' blocks on screen as it opens', P[k].n > 0 && P[k].cut.length === 0, P[k]);
    if (w === 390) ck('390px: fifteen blocks under the whole board do not fit, so Algorithms opens stepped back, and ▶ makes the board whole',
      P.algo1.mini && P.algo1.runWhole, P.algo1);
    else ck('440px: the board is whole as every level opens', !P.algo1.mini && !P.cyber1.mini && !P.gap4.mini && !P.tower5.mini, P);
    ck(w + 'px: no page errors', errs.length === 0, errs);
    await b.close();
  }

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
