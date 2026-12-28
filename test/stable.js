/* Stable: nothing moves by itself (.claude/skills/game-app-design §4;
   docs/ux-roadmap.md topic 2).
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/stable.js */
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

(async () => {
  const b = await chromium.launch(LAUNCH);
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => {
    window.__shifts = [];
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__shifts.push({ t: e.startTime, v: e.value }); })
      .observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
  });
  await pg.goto(APP); await wait(1100);
  await pg.evaluate(() => ageSet(true)); await wait(400);
  await pg.evaluate(() => $('playBtn').click()); await wait(1600);
  await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false); navHome(); await wait(400);
    if ($('editor').classList.contains('max')) $('edMax').click();
    await wait(600);
  });

  console.log('▶ a size change glides; it does not jump or relayout per frame');
  const S = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    /* the world's code editor: an Academy lesson and (since v256) a level
       played on a flat board are always the whole screen, with no size to
       choose (academy.js) */
    $('codeBtn').click(); await wait(700);
    const ed = $('editor');
    const tops = [];
    $('edMax').click();
    for (let i = 0; i < 40; i++) { await new Promise(r => requestAnimationFrame(r)); tops.push(ed.getBoundingClientRect().top); }
    const steps = tops.slice(1).map((t, i) => Math.abs(t - tops[i]));
    const out = { first: Math.round(tops[0]), last: Math.round(tops[tops.length - 1]), biggest: Math.round(Math.max(...steps)),
      heightCurve: /height/.test(getComputedStyle(ed).transitionProperty) };
    $('edMax').click(); await wait(700);
    if (mgState) mgExit(false); navHome(); await wait(300);
    return out;
  });
  /* from half height (top ~370) to full (~50): 320px, over many frames —
     never most of it in one */
  ck('the top edge travels from where it was, over many frames', S.first > 250 && S.last < 90 && S.biggest < 120, S);
  ck('and height is never on a curve (a layout on every frame)', S.heightCurve === false, S);

  console.log('▶ every page\'s header is the same height');
  const H = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const h = id => { const e = document.querySelector('#' + id + ' > .m-head'); return e ? Math.round(e.getBoundingClientRect().height) : null; };
    const out = {};
    hubOpen(); await wait(300); out.hub = h('hub');
    for (const k of ['academy', 'community', 'account', 'puzzles']) { hubPage(k); await wait(250); out[k] = h('projects'); }
    navHome(); await wait(250); openSettings(); await wait(250); out.settings = h('settings');
    navHome(); await wait(250); ordersOpen(); await wait(250); out.orders = h('orders');
    navHome(); await wait(300);
    return out;
  });
  ck('a one-line and a two-line subtitle make the same header', new Set(Object.values(H)).size === 1, H);

  console.log('▶ the board keeps its size');
  const B = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const lv = PUZZLE_PACKS.find(p => p.id === 'algo').stages[0];   // a run fills the text under it
    const p = JSON.parse(JSON.stringify(lv)); p.id = 'stable_b';
    mgEnter(p); await wait(700);
    /* the canvas's fitted size: a level that opens with the board stepped
       back (v275, a small phone) is drawn smaller by a transform, and ▶
       makes it whole — that is not the board being refitted */
    const size = () => { const c = $('mgCanvas'); return c.offsetWidth + 'x' + c.offsetHeight; };
    const before = size(), readBefore = $('mgRead').scrollHeight;
    applyProg(mgRobot, lv.sol); renderProgram(); mgRun();
    for (let i = 0; i < 300 && mgState && mgState.running; i++) await wait(40);
    await wait(700);
    const out = { before, after: mgState ? size() : null, readBefore, readAfter: mgState ? $('mgRead').scrollHeight : null };
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false); await wait(300);
    return out;
  });
  ck('the text under the board changes during a run, the board does not',
    B.after === B.before, B);

  console.log('▶ a Tower level is one screen (v260)');
  /* At half height the rotate buttons used to sit beside a thumbnail of a
     board. A Tower level is one screen now, like every level (lvOne): the
     board, the camera's two buttons in the corners of its sky (v288: a row of
     their own under it was a row of the program's), then the desk. */
  const T = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    if (powerDialogOpen()) powerDialogClose();      // the Community's door, asked for by the headers above
    t3Enter(TOWER_LEVELS[0]); await wait(900);
    const ed = $('editor');
    const c = $('mgCanvas').getBoundingClientRect(), l = $('t3RotL').getBoundingClientRect(),
      r = $('t3RotR').getBoundingClientRect(), bk = $('blocksTab').getBoundingClientRect();
    /* inside the picture, a finger's size, and nothing over them */
    const own = (id, q) => { const e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !!e && !!e.closest('#' + id); };
    const inside = q => q.left >= c.left - 1 && q.right <= c.right + 1 && q.top > c.top + c.height / 2 && q.bottom <= c.bottom + 1 && q.width >= 44 && q.height >= 44;
    const out = { h: Math.round(c.height), w: Math.round(c.width),
      one: ed.classList.contains('acad') && ed.classList.contains('desk'),
      tabs: getComputedStyle($('tabs')).display,
      corners: inside(l) && inside(r) && l.left - c.left < 30 && c.right - r.right < 30,
      answer: own('t3RotL', l) && own('t3RotR', r),
      deskBelow: bk.top >= c.bottom - 1 };
    mgExit(false); await wait(300);
    return out;
  });
  ck('a Tower level is one screen with the desk, no tabs', T.one && T.tabs === 'none', T);
  ck('its camera stands in the two corners of the scene, and answers a finger', T.corners && T.answer, T);
  ck('and the board is no thumbnail', T.h >= 125, T);
  ck('the desk starts under the scene', T.deskBelow, T);
  /* Straight from one level into the next. The copy a level leaves with
     (nav.js edGhost) held the last level's camera row under the same id, so
     the next Tower level was never given one, nor the Cyber Lab its line of
     codes until the board had been sized without it. */
  const N = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const has = id => !!$('editor').querySelector('#' + id), tall = () => $('mgCanvas').offsetHeight;
    t3Enter(TOWER_LEVELS[0]); await wait(600); mgExit(false); t3Enter(TOWER_LEVELS[1]);
    const out = { copies: document.querySelectorAll('.ed-ghost').length };
    await wait(600); out.camera = has('t3Bar'); mgExit(false); await wait(500);
    CC_CYBER.enter(CC_CYBER.levels[2]); await wait(700); out.alone = [tall(), has('cyBar')];
    mgExit(false); CC_CYBER.enter(CC_CYBER.levels[1]); await wait(500);
    mgExit(false); CC_CYBER.enter(CC_CYBER.levels[2]); await wait(700); out.next = [tall(), has('cyBar')];
    mgExit(false); await wait(300);
    return out;
  });
  ck('a level straight after a level has its camera row, its line of codes and its whole board',
     N.copies === 0 && N.camera && N.next[1] && String(N.next) === String(N.alone), N);

  console.log('▶ designing, the board you design is the big thing');
  /* The box of tools used to get up to 70% of the tab: at half height a
     designer board came out 96×66 in every kind of level. */
  const D = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    window.askYes = (o, then) => then();
    mgEnterCreator(); await wait(600); setTab('board');
    if ($('editor').classList.contains('max')) $('edMax').click();
    await wait(700);
    const h = () => { mgFitReset(); mgDraw(); return Math.round($('mgCanvas').getBoundingClientRect().height); };
    const out = { flat: h() };
    $('t3Btn').click(); await wait(500); setTab('board'); $('t3View').click(); await wait(500); out.tower = h();
    $('cyBtn').click(); await wait(600); setTab('board'); await wait(200); out.cyber = h();
    mgExit(false); await wait(300);
    return out;
  });
  ck('at half height the designer board is no longer a thumbnail — flat, Tower and Cyber',
    D.flat >= 130 && D.tower >= 130 && D.cyber >= 100, D);

  console.log('▶ designing, the line under the board does not resize it');
  /* "Nothing on the board yet" is one line here and "Now write it in
     Blocks…" two, so the first tile placed wrapped the line and the board
     shrank under the author's finger — the box's min-height of "two lines"
     counted its own padding and held one. The Tower's line did the same on
     the first brick. The box is as tall as the tallest thing it says now
     (mgSteady), and full height is where the board is held by its height. */
  const SL = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    window.askYes = (o, then) => then();
    mgEnterCreator(); await wait(600); setTab('board');
    if (!$('editor').classList.contains('max')) $('edMax').click();
    await wait(700);
    const size = async () => { await wait(300); mgFitReset(); mgDraw();
      const r = $('mgCanvas').getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); };
    const box = id => Math.round($(id).getBoundingClientRect().height);
    const said = id => Math.round(($(id).querySelector('.st-in') || $(id)).getBoundingClientRect().height);
    const out = { flat: {}, tower: {} };
    out.flat.empty = await size(); out.flat.emptyBox = box('mgStatus'); out.flat.emptySaid = said('mgStatus');
    mgState.proj.cells = [[3, 3]]; mgState.solved = false; mgCreatorUI();
    out.flat.placed = await size(); out.flat.placedBox = box('mgStatus'); out.flat.placedSaid = said('mgStatus');
    mgState.solved = true; mgCreatorUI();
    out.flat.solved = await size(); out.flat.solvedBox = box('mgStatus');
    out.flat.class = $('mgStatus').className;
    /* the Tower designer's plan view: an empty blueprint, then one brick */
    mgExit(false); await wait(300);
    mgEnterCreator(); await wait(600);
    $('t3Btn').click(); await wait(500); setTab('board'); $('t3Plan').click(); await wait(500);
    out.tower.empty = await size(); out.tower.emptyBox = box('t3Warn');
    const cv = $('mgCanvas'), r = cv.getBoundingClientRect();
    const at = { clientX: r.left + r.width * .5, clientY: r.top + r.height * .5, bubbles: true, pointerId: 1 };
    cv.dispatchEvent(new PointerEvent('pointerdown', at)); cv.dispatchEvent(new PointerEvent('pointerup', at));
    out.tower.brick = await size(); out.tower.brickBox = box('t3Warn');
    out.tower.class = $('t3Warn').className;
    $('edMax').click(); await wait(400);
    mgExit(false); await wait(300);
    return out;
  });
  ck('the first tile wraps the designer\'s line to two lines (so this check means something)',
    SL.flat.placedSaid > SL.flat.emptySaid, SL.flat);
  ck('and the board, and the box the line is in, stay the size they were — empty, placed and solved',
    SL.flat.empty === SL.flat.placed && SL.flat.placed === SL.flat.solved &&
    SL.flat.emptyBox === SL.flat.placedBox && SL.flat.placedBox === SL.flat.solvedBox &&
    /ok/.test(SL.flat.class), SL.flat);
  ck('the Tower designer\'s board does not shrink on the first brick either',
    SL.tower.empty === SL.tower.brick && SL.tower.emptyBox === SL.tower.brickBox &&
    !/bad/.test(SL.tower.class), SL.tower);

  console.log('▶ nothing moves after the player stops touching it');
  await pg.keyboard.press('Shift');          // the tap that opens the designer
  const C = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const t0 = performance.now();
    mgEnterCreator(); await wait(1600);
    const late = window.__shifts.filter(s => s.t > t0);
    mgExit(false); await wait(300);
    return { late: +late.reduce((a, s) => a + s.v, 0).toFixed(3), n: late.length };
  });
  ck('opening the designer: no layout shift once the tap is answered', C.late < 0.02, C);

  /* The Orders sheet was rewritten every second while open, which replaced
     its buttons under the finger: a press held across a rewrite ended on a
     different element and was no click at all. The clock ticks in place. */
  const O = await pg.evaluate(async () => {
    if (mgState) mgExit(false); navHome();
    marketReady(); market.order = { need: { wood: 12 }, got: {}, until: now + 300000, reward: 99, shape: 'spread', at: now };
    ordersOpen();
    const clk = () => (document.querySelector('#ordBody .ord-clk') || {}).textContent;
    const btn = $('ordCode'), t0 = clk();
    await new Promise(r => setTimeout(r, 2300));
    const out = { sameButton: $('ordCode') === btn, t0, t1: clk() };
    ordersClose(); market.order = null;
    return out;
  });
  ck('the Orders sheet keeps its buttons while its clock ticks', O.sameButton === true && O.t0 !== O.t1, O);

  /* Quests rebuilt its list on every robot step while a walk quest was on
     it: with three robots walking, a 600ms press on Claim paid 0 times in
     5. The Today sheet (today.js, v254) keeps that rule: the world ticking
     under it changes nothing, and the sheet changes shape only when a stop
     or the week did. */
  const Q = await pg.evaluate(() => {
    player.fresh = false; player.today = null;
    const wk = weekState(); wk.days = {}; wk.chest = 0;
    const base = new Date(); base.setDate(base.getDate() - base.getDay());
    for (let i = 0; i < 5; i++) wk.days[todayKey(new Date(base.getFullYear(), base.getMonth(), base.getDate() + i))] = 3;
    renderQuests(); $('quests').classList.add('open');
    const btn = document.querySelector('#questList .td-claim'), path = document.querySelector('#questList .td-path');
    for (let i = 0; i < 5; i++) updateHud();
    const out = { sameButton: !!btn && document.querySelector('#questList .td-claim') === btn,
      samePath: !!path && document.querySelector('#questList .td-path') === path };
    todayStop('pack_maze_0');
    out.shown = document.querySelector('#questList .td-tx b').textContent;
    $('quests').classList.remove('open'); wk.days = {};
    return out;
  });
  ck('the world ticking under the Today sheet leaves its buttons where they are', Q.sameButton === true && Q.samePath === true, Q);
  ck('and a new stop still shows at once', /^1 of 3/.test(Q.shown), Q);

  /* Build mode: picking a piece rebuilt the bar and threw the row back to
     its start; and a placed piece's menu opened on top of the bar. */
  const BB = await pg.evaluate(async () => {
    navHome(); $('buildBtn').click(); await new Promise(r => setTimeout(r, 300));
    const row = () => document.querySelector('#buildBar .bb-items');
    const fadeAtStart = row().classList.contains('fade-r') && !row().classList.contains('fade-l');
    row().scrollLeft = 1e4; await new Promise(r => setTimeout(r, 100));
    const items = [...row().querySelectorAll('.bb-item')]; items[items.length - 1].click();
    await new Promise(r => setTimeout(r, 150));
    const sel = row().querySelector('.bb-item.sel').getBoundingClientRect(), rr = row().getBoundingClientRect();
    const out = { fadeAtStart, kept: sel.left >= rr.left - 1 && sel.right <= rr.right + 1,
      fadeAtEnd: row().classList.contains('fade-l') && !row().classList.contains('fade-r') };
    const k = [...objects.keys()].find(k => objects.get(k).type === 'chest');
    openObjMenu(k, objects.get(k), innerWidth / 2, innerHeight / 2); await new Promise(r => setTimeout(r, 350));
    out.menuAbove = $('objMenu').getBoundingClientRect().bottom <= $('buildBar').getBoundingClientRect().top + 1;
    closeObjMenu(); $('buildBtn').click();
    return out;
  });
  ck('a picked build piece stays where the row was scrolled', BB.kept === true, BB);
  ck('the row fades only on the side with more beyond it', BB.fadeAtStart && BB.fadeAtEnd, BB);
  ck("a placed piece's menu opens above the build bar, not on it", BB.menuAbove === true, BB);

  /* Leaving a level, three things moved with nobody touching them. The
     world's camera flew from the corner of the map back to the robot: in a
     level it had been following the LEVEL's robot, made at (0,0). The level
     sank showing the world editor's contents, because mgExit hands the
     editor back to the world before it has left (nav.js edGhost). And a
     sheet shrinking from full to half lifted its bottom edge off the screen
     with the world showing under it. */
  const LV = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const frame = () => new Promise(r => requestAnimationFrame(r));
    HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false); navHome(); follow = true; await w(1500);
    const before = { x: cam.x, y: cam.y };
    packEnter(PUZZLE_PACKS[1], 0); await w(1500);
    const out = { jump: Math.round(Math.hypot(cam.x - before.x, cam.y - before.y)) };
    $('edClose').click();
    const g = document.querySelector('.ed-ghost');
    out.copy = !!g && g.classList.contains('mg') && !!g.querySelector('canvas') && g.getAttribute('aria-hidden') === 'true';
    out.realFirst = document.getElementById('runBtn') === $('editor').querySelector('#runBtn');
    await frame(); await frame();
    out.realHidden = getComputedStyle($('editor')).visibility === 'hidden';
    await w(700);
    out.gone = !document.querySelector('.ed-ghost') && getComputedStyle($('editor')).visibility !== 'hidden';
    /* the shrink: while the spring has it, its own fill runs on below it */
    if (!$('editor').classList.contains('max')) $('edMax').click();
    $('editor').classList.add('open'); await w(700);
    $('edMax').click(); await frame();
    const ed = $('editor'), sk = getComputedStyle(ed, '::after');
    const bot = ed.getBoundingClientRect().bottom;
    out.skirt = { moving: ed.classList.contains('sheet-anim'), lifted: bot < innerHeight - 50,
      covered: bot + (parseFloat(sk.height) || 0) >= innerHeight, content: sk.content };
    await w(900);
    out.rest = getComputedStyle(ed, '::after').content;
    ed.classList.remove('open'); navHome(); await w(400);
    return out;
  });
  ck('a level open does not take the world camera off the robot', LV.jump < 300, LV);
  ck('a level leaves showing itself, not the world editor', LV.copy && LV.realFirst && LV.realHidden, LV);
  ck('and the copy it left with is gone once it has left', LV.gone === true, LV);
  ck('a sheet gliding down to half has no gap under it while it moves',
     LV.skirt.moving && LV.skirt.lifted && LV.skirt.covered, LV);
  ck('and at rest it carries nothing below its edge', LV.rest === 'none', LV);

  /* The designer's Design tab. Every tap redraws it (`mgCreatorUI`), and
     every redraw used to take each section out of the page and put it back
     where it was: the browser lost what had the focus, and the page jumped to
     its top. A child half way down pressed + on the map's height and was
     looking at the level's name. */
  await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    powerDialogClose(); await w(400);   // the walk over the pages met a shut one
    mgEnterCreator(); const p = mgState.proj;
    p.cells = [[3, 3]]; p.start = { x: 2, y: 3, dir: 0 }; mgState.robot = { x: 2, y: 3, dir: 0 };
    mgCreatorUI(); setTab('design'); await w(700);
  });
  const top = () => pg.evaluate(() => Math.round($('designTab').scrollTop));
  const moved = []; pg.setDefaultTimeout(4000);
  for (const sel of ['#mgHInc', '#mgHDec', '#mgDiff', '#mgAddCase', '#mgAddStage']) {
    const there = await pg.evaluate(s => { const e = document.querySelector(s); if (!e || !e.offsetParent) return false;
      e.scrollIntoView({ block: 'center' }); return true; }, sel);
    if (!there) { moved.push(sel + ' is not on the page'); continue; }
    await wait(150);
    const was = await top(); await pg.tap(sel); await wait(250); const is = await top();
    if (was < 30) moved.push(sel + ' needs no scroll to reach'); else if (Math.abs(is - was) > 60) moved.push(sel + ' ' + was + '→' + is);
  }
  ck('a tap on the Design tab leaves the page where the finger is', moved.length === 0, moved);

  ck('no uncaught exceptions', errs.length === 0, errs.slice(0, 3));
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
