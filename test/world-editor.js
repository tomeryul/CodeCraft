/* The world's block editor and its 📜 Rules tab (js/game/world-editor.js,
   js/game/rules.js). The editor is checked by what a child does with it —
   a ＋ between two blocks puts the block exactly there, the place a 🚶 Walk
   To goes is one tap from a picture, the whole fleet fits and runs from one
   button — and that a level is left exactly as it was. The rules are
   checked against the program they come from: every block in a rule,
   nothing written back, and in Hebrew, no English left.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/world-editor.js */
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
  if (lang === 'he') await pg.addInitScript(() => localStorage.setItem('codecraft_lang', 'he'));
  await pg.goto(APP); await wait(1100);
  await pg.evaluate(() => $('playBtn').click()); await wait(1500);
  await pg.evaluate(() => {
    player.fresh = false; if (typeof HELD !== 'undefined') HELD.length = 0;
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false); navHome(); tutSet(0); tut.done = true;
    if (typeof nudgeHide === 'function') nudgeHide();
    player.academy = { t_move: 1, t_turn: 1, t_chop: 1, t_collect: 1, t_loop: 1, t_if: 1 };
    Object.assign(unlocks, unlocksFrom({ loops: 1, logic: 1, smart: 1, vars: 1, team: 1 }));
    player.palMore = true;
    /* a player past the first steps, who has the whole sheet for the program:
       the strip that guides a new one is test/first-world.js */
    Object.assign(totals, { collected: 200, earned: 600, laps: 1, bags: 1 }); player.orders = 1;
    JOURNEY.forEach(s => journeyState().claimed[s.id] = 1); player.village = { open: 1, n: 6, got: {} };
    player.jobs = { hi: 1, field: { hi: 1 }, yard: { hi: 1 }, post: { hi: 1 } };   // …and the town's places of work (test/jobs.js)
    player.deep = { g: 1, o: 1, i: 1 }; player.chase = { v: 1, i: 1 };                                            // …and the cave under it (test/deep.js)
    islesState().o = 1; villageSync();                      // the harbour's card has been seen (test/isles.js)
    while (robots.length < 4) robots.push(makeRobot(homePos.x + robots.length, homePos.y + 1));
    robots.forEach((r, i) => { r.kind = ['robo', 'timber', 'rocky', 'sabli'][i]; r.program = []; r.routines = {}; });
    selRobot = 0;
    document.querySelectorAll('#toasts .toast').forEach(e => e.remove());
    updateChips(); updateHud(); renderPalette();
  });
  await wait(300);
  return { pg, errs };
}

(async () => {
  const b = await chromium.launch(LAUNCH);
  const { pg, errs } = await boot(b, 'en');

  console.log('▶ the program has the sheet: the palette is behind ＋');
  const L = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    R().program = [{ t: 'forever', body: [{ t: 'goNear', opt: 'tree' }, { t: 'chop' },
      { t: 'if', cond: 'bagFull', body: [{ t: 'goNear', opt: 'market' }, { t: 'sellAll' }], els: [] }] }];
    reUid(R().program);
    $('codeBtn').click(); setTab('blocks'); await w(500);
    const h = id => Math.round($(id).getBoundingClientRect().height);
    const shown = el => !!el && getComputedStyle(el).visibility !== 'hidden' && el.getBoundingClientRect().height > 0 &&
      el.getBoundingClientRect().top < innerHeight;
    return {
      palHome: $('palette').parentNode.id, palShown: shown($('palette')),
      prog: h('programWrap'), pick: $('wedPick').classList.contains('open'),
      gaps: document.querySelectorAll('#programEl .wgap').length,
      add: !!$('wedAdd'), rows: document.querySelectorAll('#programEl .blk[data-uid]').length
    };
  });
  ck('in the world the palette lives in the ＋ picker, which starts closed', L.palHome === 'wedPickBody' && !L.palShown && !L.pick, L);
  ck('the program gets the room the palette had (over 200px on a phone, was 122)', L.prog > 200, L);
  /* forever(goNear, chop, if(goNear, sellAll)[]) : root 1 seam, forever body 3, if body 2 — each list's
     seams before every block, and its end */
  ck('a ＋ on every seam, and "Add a block" at the end', L.gaps === 1 + 3 + 2 + 2 + 0 && L.add && L.rows === 6, L);

  console.log('▶ a ＋ puts the block exactly there');
  const I = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    const prog = () => JSON.stringify(R().program, (k, v) => k === 'uid' ? undefined : v);
    // the seam between Walk To and Chop inside the loop: the second gap in the forever's nest
    const nest = document.querySelector('#programEl > .nest');
    const g = nest.querySelectorAll(':scope > .wgap')[1];
    g.querySelector('.wplus').click(); await w(350);
    out.open = wedPickIsOpen(); out.mode = $('wedPick').dataset.mode;
    out.on = g.classList.contains('on');
    document.querySelector('#palette .pblk[data-t="rest"]').click(); await w(300);
    out.closed = !wedPickIsOpen();
    out.body = R().program[0].body.map(b => b.t).join(',');
    // inside the empty Else of the If
    const elseAdd = [...document.querySelectorAll('#programEl .wadd.in')].pop();
    elseAdd.click(); await w(300);
    document.querySelector('#palette .pblk[data-t="chop"]').click(); await w(300);
    const iff = R().program[0].body.find(b => b.t === 'if');
    out.els = iff.els.map(b => b.t).join(',');
    // the end of the program
    $('wedAdd').click(); await w(300);
    document.querySelector('#palette .pblk[data-t="goHome"]').click(); await w(300);
    out.root = R().program.map(b => b.t).join(',');
    // a ＋ press without a block chosen leaves no insertion point behind
    $('wedAdd').click(); await w(200); $('wedPickX').click(); await w(300);
    out.left = wedIns;
    const before = prog(); addBlock('mine'); out.fallback = R().program.length;
    doUndo(); out.undone = prog() === before;
    return out;
  });
  ck('a ＋ between two blocks opens the palette picker, marked', I.open && I.mode === 'blocks' && I.on, I);
  ck('…and the block goes in that seam, and the picker goes away', I.closed && I.body === 'goNear,rest,chop,if', I);
  ck('"Add inside" an empty Else puts it in the Else', I.els === 'chop', I);
  ck('"Add a block" puts it at the end of the program', I.root === 'forever,goHome', I);
  ck('a closed picker forgets its seam: a block added any other way goes where it always did', I.left === null && I.fallback === 3 && I.undone, I);

  console.log('▶ a place, from a picture: ＋ → Walk To → market is three taps');
  const T = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    const cur = window.villageCur; window.villageCur = () => null;             // as it is before the village
    R().program = []; renderProgram(); await w(100);
    $('wedAdd').click(); await w(300);                                         // 1
    document.querySelector('#palette .pblk[data-t="goNear"]').click(); await w(300); // 2
    out.mode = $('wedPick').dataset.mode;
    out.tiles = [...document.querySelectorAll('#wedGrid .wtile')].map(t => t.dataset.v).join(',');
    out.pressed = (document.querySelector('#wedGrid .wtile[aria-pressed="true"]') || {}).dataset;
    out.pressed = out.pressed && out.pressed.v;
    document.querySelector('#wedGrid .wtile[data-v="market"]').click(); await w(300); // 3
    out.prog = JSON.stringify(R().program.map(b => [b.t, b.opt]));
    out.closed = !wedPickIsOpen();
    // the place on a block that is already there: a tap opens the pictures, it does not step
    const chip = document.querySelector('#programEl .blk .pbtn[data-p="tgt"]');
    chip.click(); await w(300);
    out.chipMode = $('wedPick').dataset.mode; out.still = R().program[0].opt;
    const site = () => !!document.querySelector('#wedGrid .wtile[data-v="site"]');
    out.site = site();
    document.querySelector('#wedGrid .wtile[data-v="rock"]').click(); await w(300);
    out.rock = R().program[0].opt;
    doUndo(); out.undo = R().program[0].opt;
    window.villageCur = cur;
    document.querySelector('#programEl .blk .pbtn[data-p="tgt"]').click(); await w(300);
    out.then = site(); $('wedPickX').click(); await w(300);
    return out;
  });
  ck('a new 🚶 Walk To asks where at once, as pictures of every place', T.mode === 'tgt' &&
    T.tiles === 'tree,rock,iron,crystal,water,market,home,chest,gift,next bed,belt,red crate,blue crate,yellow crate,mailbox,@var' && T.pressed === 'tree', T);
  ck('one tap on 🏪 and it is Walk To market', T.prog === '[["goNear","market"]]' && T.closed, T);
  ck('a tap on a Walk To\'s place opens the pictures instead of stepping to the next', T.chipMode === 'tgt' && T.still === 'market', T);
  ck('the build site is only offered once there is one', T.site === false && T.then === true, T);
  ck('picking a place is one undo step', T.rock === 'rock' && T.undo === 'market', T);

  console.log('▶ an ❓ If asks its question as pictures');
  const Q = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    R().program = []; renderProgram(); await w(100);
    $('wedAdd').click(); await w(250);
    document.querySelector('#palette .pblk[data-t="if"]').click(); await w(300);
    out.mode = $('wedPick').dataset.mode;
    out.tiles = document.querySelectorAll('#wedGrid .wtile').length;
    out.cmp = !!document.querySelector('#wedGrid .wtile[data-v="cmp"]');
    document.querySelector('#wedGrid .wtile[data-v="bagFull"]').click(); await w(300);
    out.cond = R().program[0].cond;
    // is / is not stays on the block, and survives a new question
    document.querySelector('#programEl .pbtn[data-p="cneg"]').click(); await w(200);
    document.querySelector('#programEl .pbtn[data-p="cond"]').click(); await w(300);
    document.querySelector('#wedGrid .wtile[data-v="tired"]').click(); await w(300);
    out.neg = R().program[0].cond;
    document.querySelector('#programEl .pbtn[data-p="cond"]').click(); await w(300);
    document.querySelector('#wedGrid .wtile[data-v="cmp"]').click(); await w(300);
    out.obj = typeof R().program[0].cond;
    return out;
  });
  ck('a new If opens its questions: the nine sensors, the town\'s four and "compare numbers"', Q.mode === 'cond' && Q.tiles === 14 && Q.cmp, Q);
  ck('one tap sets the question', Q.cond === 'bagFull', Q);
  ck('"is not" is kept when the question changes', Q.neg === '!tired', Q);
  ck('"compare numbers" turns it into a comparison', Q.obj === 'object', Q);

  console.log('▶ the blocks, drawn the way the mock-up drew them');
  const D = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    const shown = el => !!el && getComputedStyle(el).display !== 'none';
    R().program = [{ t: 'forever', body: [{ t: 'goNear', opt: 'tree' }, { t: 'chop' },
      { t: 'if', cond: 'bagFull', body: [{ t: 'sellAll' }], els: [] },
      { t: 'if', cond: 'tired', body: [{ t: 'rest', n: 2 }], els: [{ t: 'goHome' }] }] }];
    reUid(R().program); renderProgram(); await w(100);
    // a choice that opens as pictures carries a ▾; one that steps does not
    const caret = el => !!el && getComputedStyle(el, '::before').content !== 'none';
    out.caretTgt = caret(document.querySelector('#programEl .pbtn[data-p="tgt"]'));
    out.caretCond = caret(document.querySelector('#programEl .pbtn[data-p="cond"]'));
    // the rails are their block's colour
    const rail = el => getComputedStyle(el, '::before').backgroundColor;
    const nests = document.querySelectorAll('#programEl .nest');
    const tone = v => { const d = document.createElement('div'); d.style.color = getComputedStyle(document.documentElement).getPropertyValue(v).trim();
      document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; };
    out.railLoop = rail(nests[0]) === tone('--c-loops');
    out.railIf = rail(nests[1]) === tone('--c-logic');
    // an empty Else is one slim row; one with blocks in it keeps its bar
    out.welse = document.querySelectorAll('#programEl .welse').length;
    out.elserows = document.querySelectorAll('#programEl .elserow').length;
    out.hint = document.querySelectorAll('#programEl .nest .hint').length;
    document.querySelector('#programEl .welse').click(); await w(250);
    out.welseOpens = wedPickIsOpen() && $('wedPick').dataset.mode === 'blocks';
    document.querySelector('#palette .pblk[data-t="chop"]').click(); await w(250);
    out.intoEls = R().program[0].body[2].els.map(b => b.t).join(',');
    out.welseAfter = document.querySelectorAll('#programEl .welse').length;
    // is / is not: the block shows only "not"; the switch is in the question picker
    const iff = () => R().program[0].body[3];
    const neg = () => document.querySelectorAll('#programEl .pbtn[data-p="cneg"]')[1];
    out.isHidden = !shown(neg());
    document.querySelectorAll('#programEl .pbtn[data-p="cond"]')[1].click(); await w(250);
    const seg = [...document.querySelectorAll('#wedGrid .wseg button')];
    out.seg = seg.map(b => b.textContent + ':' + b.getAttribute('aria-pressed')).join('|');
    const before = JSON.stringify(iff().cond);
    seg[1].click(); await w(150);
    out.negCond = iff().cond; out.stillOpen = wedPickIsOpen();
    out.segOn = [...document.querySelectorAll('#wedGrid .wseg button')].map(b => b.classList.contains('on')).join(',');
    document.querySelector('#wedGrid .wtile[data-v="bagFull"]').click(); await w(250);
    out.kept = iff().cond;
    out.notShown = shown(neg());
    doUndo(); doUndo(); out.undone = JSON.stringify(iff().cond) === before;
    // a Walk To to a place has no 📦 switch; "From a variable" is a tile
    const wt = () => R().program[0].body[0];
    out.noSwitch = !shown(document.querySelector('#programEl .pbtn[data-p="tmode"]'));
    document.querySelector('#programEl .pbtn[data-p="tgt"]').click(); await w(250);
    document.querySelector('#wedGrid .wtile[data-v="@var"]').click(); await w(250);
    out.src = wt().src;
    out.mapBack = shown(document.querySelector('#programEl .pbtn[data-p="tmode"]'));
    document.querySelector('#programEl .pbtn[data-p="tmode"]').click(); await w(150);
    out.place = wt().src === null && wt().opt === 'tree';
    // nothing written yet: the recipe is four little blocks
    R().program = []; renderProgram(); await w(100);
    out.recipe = [...document.querySelectorAll('#programEl .empty .wtry-b')].map(c => c.className.replace('wtry-b ', '')).join(',');
    out.recipeRows = new Set([...document.querySelectorAll('#programEl .empty .wtry-b')].map(c => Math.round(c.getBoundingClientRect().top))).size;
    return out;
  });
  ck('the place and the question carry a ▾: they open as pictures', D.caretTgt && D.caretCond, D);
  ck('a loop\'s blocks hang from a rail in its colour, an If\'s in its purple', D.railLoop && D.railIf, D);
  ck('an empty Else is one slim row, and an Else with blocks keeps its bar', D.welse === 1 && D.elserows === 1 && D.hint === 0, D);
  ck('…which opens the picker and puts the block in the Else', D.welseOpens && D.intoEls === 'chop' && D.welseAfter === 0, D);
  ck('an If shows no "is" — its yes/no switch is over the questions', D.isHidden && D.seg === 'When yes:true|When no:false', D);
  ck('"When no" makes it "not" at once and leaves the picker open', D.negCond === '!tired' && D.stillOpen && D.segOn === 'false,true', D);
  ck('…a question picked after keeps the "not", which the block shows', D.kept === '!bagFull' && D.notShown, D);
  ck('…and both are undone the way they were made', D.undone, D);
  ck('a Walk To to a place carries no 📦 switch; "From a variable" is a tile', D.noSwitch && D.src === 'what', D);
  ck('…and a Walk To that follows a variable keeps its 🗺️ way back', D.mapBack && D.place, D);
  ck('an empty program shows what to try as four blocks', D.recipe === 'c-basic,c-basic,c-basic,c-basic' && D.recipeRows <= 2, D);

  console.log('▶ the picker goes away the ways a sheet does');
  const C = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    const o = () => { $('wedAdd').click(); };
    o(); await w(200); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await w(50);
    out.esc = !wedPickIsOpen();
    o(); await w(200); out.back = nativeBack() === true && !wedPickIsOpen() && $('editor').classList.contains('open');
    o(); await w(200);
    $('programWrap').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); await w(50);
    out.away = !wedPickIsOpen();
    o(); await w(200); $('edClose').click(); await w(100);
    out.withEditor = !wedPickIsOpen();
    $('codeBtn').click(); setTab('blocks'); await w(300);
    return out;
  });
  ck('Escape, Back, a tap elsewhere and closing the editor each put it away', C.esc && C.back && C.away && C.withEditor, C);

  console.log('▶ the fleet, as faces, and ▶▶ ALL');
  const F = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    const faces = [...document.querySelectorAll('#robotChips .rchip.face:not(.add)')];
    out.n = faces.length;
    out.drawn = faces.every(f => { const c = f.querySelector('canvas.rf'); if (!c) return false;
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i]) k++; return k > 200; });
    const row = $('robotChips').getBoundingClientRect();
    out.fit = faces.every(f => { const r = f.getBoundingClientRect(); return r.right <= row.right + 1 && r.left >= row.left - 1; });
    out.add = !!document.querySelector('#robotChips .rchip.face.add');
    faces[2].click(); await w(200);
    out.sel = selRobot;
    /* the sheet's grip has clear air round it (v291): the faces stood 3px
       under it, level with the green lights, while every page has 10 */
    const ed = $('editor').getBoundingClientRect(), hd = document.querySelector('#editor .v5-head'), g = getComputedStyle(hd, '::before');
    const gripEnd = hd.getBoundingClientRect().top + parseFloat(g.top) + parseFloat(g.height);
    const top = e => e.getBoundingClientRect().top, vis = [...hd.querySelectorAll('.iconbtn')].filter(e => e.offsetParent);
    const plates = [...document.querySelectorAll('#robotChips .rchip.face:not(.add) .rf')];
    out.air = { grip: g.width, clear: Math.round(Math.min(...vis.map(top), ...plates.map(top)) - gripEnd),
      level: plates.concat(vis).every(e => Math.abs(top(e) - top(vis[0])) < 1.1),
      names: Math.round(hd.getBoundingClientRect().bottom - Math.max(...[...document.querySelectorAll('#robotChips .rn')].map(e => e.getBoundingClientRect().bottom))) };
    out.selFace = document.querySelectorAll('#robotChips .rchip.face.sel').length === 1 &&
      document.querySelectorAll('#robotChips .rchip.face')[2].classList.contains('sel');
    /* the one being programmed is in the row's sight, whichever it is */
    const row2 = $('robotChips'); row2.style.maxWidth = '120px'; out.inSight = [];
    for (let i = 0; i < 4; i++) { selRobot = i; updateChips();
      const a = row2.getBoundingClientRect(), s = row2.querySelector('.sel').getBoundingClientRect();
      out.inSight.push(s.left >= a.left - 1 && s.right <= a.right + 1); }
    row2.style.maxWidth = '';
    selRobot = 0; updateChips(); renderProgram();
    // ALL: three robots with programs, one without
    robots.forEach((r, i) => { r.program = i < 3 ? [{ t: 'forever', uid: 7000 + i, body: [{ t: 'rest', n: 2, uid: 7100 + i }] }] : []; stopRobot(r); });
    updateFab(); await w(50);
    const btn = $('runAllBtn');
    out.shown = getComputedStyle(btn).display !== 'none';
    out.label = btn.getAttribute('aria-label');
    btn.click(); await w(100);
    out.running = robots.map(r => !!r.running).join(',');
    out.halt = btn.classList.contains('halt') && btn.getAttribute('aria-label');
    out.lights = document.querySelectorAll('#robotChips .rchip.face.run .live').length;
    btn.click(); await w(100);
    out.stopped = robots.every(r => !r.running);
    // one robot only: no ALL
    const keep = robots.slice(1); robots.length = 1; updateChips(); updateFab(); await w(50);
    out.solo = getComputedStyle(btn).display === 'none';
    robots.push(...keep); updateChips(); updateFab();
    return out;
  });
  ck('four robots are four faces, each drawn by the rig', F.n === 4 && F.drawn && F.add, F);
  ck('all four faces fit the row on a phone (two name chips used to)', F.fit, F);
  ck('nothing stands close under the grip, and the faces and the buttons are one line', F.air.grip === '36px' && F.air.clear >= 10 && F.air.level && F.air.names >= 6, F.air);
  ck('the robot being programmed is always in sight in a row that scrolls', F.inSight.every(Boolean), F.inSight);
  ck('a tap on a face programs that robot', F.sel === 2 && F.selFace, F);
  ck('▶▶ ALL shows with two robots or more', F.shown && F.label === 'Run every robot', F);
  ck('…runs every robot that has a program, and lights their faces', F.running === 'true,true,true,false' &&
    F.halt === 'Stop every robot' && F.lights === 3, F);
  ck('…and a second press stops them all', F.stopped, F);
  ck('with one robot there is no ALL', F.solo, F);

  console.log('▶ the map shows where a Walk To goes');
  const A = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    robots.forEach(r => stopRobot(r));
    R().program = []; renderProgram(); await w(100);
    $('wedAdd').click(); await w(200);
    document.querySelector('#palette .pblk[data-t="goNear"]').click(); await w(200);
    out.duringPick = wedAimBlock() && wedAimBlock().t;
    document.querySelector('#wedGrid .wtile[data-v="market"]').click(); await w(400);
    out.aim = wedAimNow && { opt: wedAimNow.opt };
    const near = findNearestList(R(), 'market', 1)[0];
    out.at = wedAimNow && near && Math.abs(wedAimNow.bx - (near.x + .5) * TILE) < 1 && Math.abs(wedAimNow.by - ((near.y + .5) * TILE - liftOf(near.x, near.y))) < 1;   // on its terrace, lifted
    setTab('rules'); await w(200); out.rulesTab = wedAimNow; setTab('blocks'); await w(200);
    startRobot(R()); await w(200); out.running = wedAimNow; stopRobot(R());
    return out;
  });
  ck('while picking, and after, the ring is on the nearest one', A.duringPick === 'goNear' && A.aim && A.aim.opt === 'market' && A.at, A);
  ck('…and not on the 📜 tab, nor while the robot is running', A.rulesTab === null && A.running === null, A);

  console.log('▶ 📜 rules: the program, said as rules');
  const S = await pg.evaluate(() => {
    const P = (p) => { reUid(p); return p; };
    const one = r => r.sub ? { in: r.k, rules: r.rules.map(one) } : r.when.k + (r.when.conds ? '(' + r.when.conds.join('&') + ')' : '') + ':' +
        r.did.map(d => d.k === 'act' ? d.b.t + (d.n > 1 ? '×' + d.n : '') : '[' + d.b.t + ']').join(',');
    const brief = secs => secs.map(s => ({ k: s.k, dead: s.dead, rules: s.rules.map(one) }));
    const out = {};
    out.std = brief(rulesSections(P([{ t: 'forever', body: [{ t: 'goNear', opt: 'tree' }, { t: 'chop' },
      { t: 'if', cond: 'bagFull', body: [{ t: 'goNear', opt: 'market' }, { t: 'sellAll' }], els: [] }] }])));
    out.elif = brief(rulesSections(P([{ t: 'forever', body: [{ t: 'if', cond: 'bagFull', body: [{ t: 'sellAll' }],
      els: [{ t: 'if', cond: 'tired', body: [{ t: 'rest', n: 2 }], els: [{ t: 'chop' }] }] }] }])));
    out.and = brief(rulesSections(P([{ t: 'if', cond: 'treeAhead', body: [{ t: 'if', cond: '!bagFull', body: [{ t: 'chop' }], els: [] }], els: [] }])));
    out.times = brief(rulesSections(P([{ t: 'chop' }, { t: 'chop' }, { t: 'chop' }, { t: 'drop' }])));
    out.parts = brief(rulesSections(P([{ t: 'goHome' }, { t: 'forever', body: [{ t: 'collect' }] }, { t: 'chop' }])));
    out.nested = brief(rulesSections(P([{ t: 'forever', body: [{ t: 'repeat', n: 3, body: [{ t: 'chop' }] }, { t: 'goHome' }] }])));
    /* the owner's own program (2026-12-14): a ×y loop round an If and its
       Else was one box the size of the screen inside "Always" */
    out.inner = brief(rulesSections(P([{ t: 'forever', body: [{ t: 'read', name: 'x', src: 'order' }, { t: 'read', name: 'y', src: 'orderLeft' },
      { t: 'repeat', n: 3, src: 'y', body: [{ t: 'if', cond: 'bagFull', body: [{ t: 'goNear', opt: 'chest' }, { t: 'sellAll' }],
        els: [{ t: 'if', cond: 'tired', body: [{ t: 'rest' }], els: [] }] }, { t: 'goNear', src: 'x' }] },
      { t: 'collect' }] }])));
    out.long = brief(rulesSections(P([{ t: 'forever', body: [{ t: 'repeat', n: 2, body: [{ t: 'goNear', opt: 'tree' }, { t: 'chop' },
      { t: 'goHome' }, { t: 'drop' }] }] }])));
    return JSON.stringify(out);
  });
  const SS = JSON.parse(S);
  ck('a loop with an If: "Always" then "When bag full"', JSON.stringify(SS.std) ===
    '[{"k":"forever","dead":false,"rules":["always:goNear,chop","if(bagFull):goNear,sellAll"]}]', SS.std);
  ck('an Else holding only an If is "Otherwise, when", and the last Else "Otherwise"', JSON.stringify(SS.elif) ===
    '[{"k":"forever","dead":false,"rules":["if(bagFull):sellAll","elif(tired):rest","else:chop"]}]', SS.elif);
  ck('an If whose whole body is another If is one rule asking both', JSON.stringify(SS.and) ===
    '[{"k":"once","dead":false,"rules":["if(treeAhead&!bagFull):chop"]}]', SS.and);
  ck('the same block three times is one chip ×3', JSON.stringify(SS.times) ===
    '[{"k":"once","dead":false,"rules":["always:chop×3,drop"]}]', SS.times);
  ck('before a ♾️ is "First", after it is "Then" — marked as never running', JSON.stringify(SS.parts) ===
    '[{"k":"first","dead":false,"rules":["always:goHome"]},{"k":"forever","dead":false,"rules":["always:collect"]},{"k":"then","dead":true,"rules":["always:chop"]}]', SS.parts);
  ck('a loop inside a rule is a group chip with its own blocks', JSON.stringify(SS.nested) ===
    '[{"k":"forever","dead":false,"rules":["always:[repeat],goHome"]}]', SS.nested);
  ck('a loop that asks a question is a section inside the section, its rules one line each', JSON.stringify(SS.inner) ===
    '[{"k":"forever","dead":false,"rules":["always:read,read",{"in":"repeat","rules":["if(bagFull):goNear,sellAll","elif(tired):rest","always:goNear"]},"always:collect"]}]', SS.inner);
  ck('…and so is a loop that does more than two things', JSON.stringify(SS.long) ===
    '[{"k":"forever","dead":false,"rules":[{"in":"repeat","rules":["always:goNear,chop,goHome,drop"]}]}]', SS.long);

  /* two hundred random programs from every world block: every block is in
     some rule (or is a section's loop), rendering never writes the program,
     and the HTML never fails to build */
  const RND = await pg.evaluate(() => {
    let seed = 7; const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
    const types = [].concat(...CATS.map(c => c.types));
    const mk = d => {
      const t = types[rnd(types.length)], b = newBlock(t);
      if (b.body) { const n = d > 2 ? 0 : rnd(4); for (let i = 0; i < n; i++) b.body.push(mk(d + 1)); }
      if (b.els && d < 3 && rnd(2)) { const n = rnd(3); for (let i = 0; i < n; i++) b.els.push(mk(d + 1)); }
      if (b.cond && rnd(3) === 0) b.cond = condFlip(b.cond);
      return b;
    };
    const bad = [];
    for (let k = 0; k < 200; k++) {
      const prog = []; const n = 1 + rnd(6); for (let i = 0; i < n; i++) prog.push(mk(0));
      reUid(prog);
      const before = JSON.stringify(prog);
      const all = new Set(), loops = new Set();
      const walk = l => l.forEach(b => { all.add(b.uid); walk(b.body || []); walk(b.els || []); });
      walk(prog);
      const secs = rulesSections(prog);
      const seen = new Set();
      const see = rs => rs.forEach(r => { if (r.sub) { loops.add(r.uid); see(r.rules); } else r.uids.forEach(u => seen.add(u)); });
      secs.forEach(s => { if (s.uid != null) loops.add(s.uid); see(s.rules); });
      const missing = [...all].filter(u => !seen.has(u) && !loops.has(u));
      let html = '';
      try { html = rulesHTML({ program: prog, routines: {} }); } catch (e) { bad.push('throw ' + e); }
      if (missing.length) bad.push('missing ' + missing.length);
      if (JSON.stringify(prog) !== before) bad.push('wrote the program');
      if (!/class="rl"/.test(html) && secs.some(s => s.rules.length)) bad.push('no rules drawn');
      /* no loop that asks a question is left as one chip in a section's run */
      const chipIf = l => l.some(b => b.body && (b.t === 'if' || chipIf(b.body) || chipIf(b.els || [])));
      const runs = rs => rs.some(r => r.sub ? runs(r.rules) : r.when.k === 'always' && r.did.some(d => d.k === 'grp' && d.b.t !== 'if' && chipIf(d.b.body)));
      if (secs.some(s => runs(s.rules))) bad.push('a loop with a question left as a chip');
    }
    return bad.slice(0, 5);
  });
  ck('200 random programs: every block is in a rule, and the program is never written', RND.length === 0, RND);

  console.log('▶ the 📜 Rules tab: one line a rule, and a rule opens where it is');
  const U = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    const P = () => JSON.stringify(R().program, (k, v) => k === 'uid' ? undefined : v);
    const txt = () => [...document.querySelectorAll('#rulesEl .rl')].map(r => r.innerText.replace(/\s+/g, ' ').trim());
    robots.forEach(r => stopRobot(r));
    R().program = [{ t: 'forever', body: [{ t: 'goNear', opt: 'tree' }, { t: 'chop' },
      { t: 'if', cond: 'bagFull', body: [{ t: 'goNear', opt: 'market' }, { t: 'sellAll' }], els: [] }] }];
    reUid(R().program);
    const before = P();
    renderProgram();
    out.tab = getComputedStyle($('rulesTabBtn')).display !== 'none';
    // the world's editor opens on the rules once there is a program
    $('edClose').click(); await w(200); setTab('blocks'); rulesPref = 'rules';
    $('codeBtn').click(); await w(300);
    out.opensOn = document.querySelector('#tabs button.on').dataset.tab;
    out.rules = txt();
    out.lines = [...document.querySelectorAll('#rulesEl .rl-head')].map(h => Math.round(h.getBoundingClientRect().height));
    out.same = P() === before;
    out.bar = $('selActions').parentNode.id;
    // the rule that is running is marked
    const ifb = R().program[0].body[2];
    R().running = true; R().curUid = ifb.body[1].uid; updateExecHighlight(); await w(50);
    out.now = [...document.querySelectorAll('#rulesEl .rl')].findIndex(r => r.classList.contains('now'));
    out.cur = (document.querySelector('#rulesEl .rl.now') || {}).getAttribute && document.querySelector('#rulesEl .rl.now').getAttribute('aria-current');
    R().running = false; R().curUid = null; updateExecHighlight();
    // a change made in Blocks is in the rules when you come back
    setTab('blocks'); R().program[0].body.splice(1, 1); renderProgram(); setTab('rules'); await w(100);
    out.after = txt()[0];
    // a tap opens the rule in place: its own blocks, with ＋ seams, the rest one line each
    const head = document.querySelectorAll('#rulesEl .rl-head')[1];
    out.exp0 = head.getAttribute('aria-expanded');
    head.click(); await w(300);
    out.tabNow = document.querySelector('#tabs button.on').dataset.tab;
    const card = document.querySelector('#rulesEl .rl.open');
    out.openRows = [...card.querySelectorAll('.rl-body .blk[data-uid]')].map(x => +x.dataset.uid);
    out.ifBody = ifb.body.map(b => b.uid);
    out.openGaps = card.querySelectorAll('.wgap').length;
    out.shut = document.querySelectorAll('#rulesEl .rl:not(.open) .rl-head').length;
    out.exp1 = card.querySelector('.rl-x').getAttribute('aria-expanded');
    // ＋ between its two blocks puts the block exactly there
    card.querySelectorAll('.wplus')[1].click(); await w(300);
    out.pick = wedPickIsOpen() && $('wedPick').dataset.mode;
    document.querySelector('#palette .pblk[data-t="wait"]').click(); await w(300);
    out.added = R().program[0].body[1].body.map(b => b.t).join(',');
    out.stillOpen = document.querySelectorAll('#rulesEl .rl.open').length === 1;
    // its question is a chip that opens the questions as pictures
    document.querySelector('#rulesEl .rl.open .rl-cb').click(); await w(300);
    out.condPick = wedPickIsOpen() && $('wedPick').dataset.mode;
    document.querySelector('#wedGrid .wtile[data-v="tired"]').click(); await w(300);
    out.cond = R().program[0].body[1].cond;
    // a block in it is selected, and the bar of a block's actions is under the rules
    document.querySelector('#rulesEl .rl.open .blk[data-uid]').click(); await w(200);
    out.sel = selBlock && selBlock.t; out.barShown = $('selActions').parentNode.id === 'rulesTab' && $('selActions').classList.contains('show');
    out.aim = (wedAimBlock() || {}).opt;
    $('delBlk').click(); await w(200);
    out.afterDel = R().program[0].body[1].body.map(b => b.t).join(',');
    // shut
    document.querySelector('#rulesEl .rl.open .rl-x').click(); await w(200);
    out.closed = document.querySelectorAll('#rulesEl .rl.open').length === 0 && !selBlock;
    setTab('blocks'); await w(100); out.barBack = $('selActions').parentNode.id; setTab('rules'); await w(100);
    return out;
  });
  ck('the tab is there in the world, and the editor opens on it once there is a program', U.tab && U.opensOn === 'rules', U);
  ck('it shows the program as two rules', U.rules.length === 2 && /^Always .*tree.*Chop$/.test(U.rules[0]) &&
    /^When bag full.*market.*Sell All$/.test(U.rules[1]), U.rules);
  ck('each rule is one line (under 60px)', U.lines.length === 2 && U.lines.every(h => h < 60), U.lines);
  ck('showing it does not touch the program', U.same, U);
  ck('the rule that is running now is marked', U.now === 1 && U.cur === 'step', U);
  ck('a change in Blocks shows in the rules', /^Always .*tree$/.test(U.after), U.after);
  ck('a tap opens the rule where it is, with its own blocks and ＋ seams', U.tabNow === 'rules' && U.exp0 === 'false' && U.exp1 === 'true' &&
    JSON.stringify(U.openRows) === JSON.stringify(U.ifBody) && U.openGaps === 3 && U.shut === 1, U);
  ck('…a ＋ in it puts the block exactly there, and it stays open', U.pick === 'blocks' && U.added === 'goNear,wait,sellAll' && U.stillOpen, U);
  ck('…its question opens as pictures', U.condPick === 'cond' && U.cond === 'tired', U);
  ck('…a block in it is selected, with the bar under the rules and the map aiming its Walk To', U.sel === 'goNear' && U.barShown && U.aim === 'market' && U.afterDel === 'wait,sellAll', U);
  ck('…and it shuts, and the bar goes home to Blocks', U.closed && U.barBack === 'blocksTab', U);

  console.log('▶ ＋ New rule and 🗑: the chain keeps its order');
  const N = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    const P = () => JSON.stringify(R().program, (k, v) => k === 'uid' ? undefined : v);
    R().program = [{ t: 'forever', body: [{ t: 'if', cond: 'bagFull', body: [{ t: 'sellAll' }],
      els: [{ t: 'if', cond: 'tired', body: [{ t: 'rest', n: 2 }], els: [{ t: 'chop' }] }] }] }];
    reUid(R().program); rulesOpenK = null; renderProgram(); setTab('rules'); await w(200);
    // a new rule goes before the last "Otherwise", and asks its question at once
    document.querySelector('#rulesEl .rl-add').click(); await w(300);
    out.pick = wedPickIsOpen() && $('wedPick').dataset.mode;
    document.querySelector('#wedGrid .wtile[data-v="blocked"]').click(); await w(300);
    out.kinds = [...document.querySelectorAll('#rulesEl .rl .rl-when')].map(x => x.className.match(/k-(\w+)/)[1]).join(',');
    out.open = (document.querySelector('#rulesEl .rl.open .rl-when') || {}).innerText;
    out.prog = P();
    // 🗑 on it: the chain closes up
    document.querySelector('#rulesEl .rl.open .rl-del').click(); await w(300);
    out.del1 = P();
    // 🗑 on the first: the next "Otherwise, when" moves up
    document.querySelector('#rulesEl .rl-head').click(); await w(200);
    document.querySelector('#rulesEl .rl.open .rl-del').click(); await w(300);
    out.del2 = P();
    // undo brings it back
    doUndo(); await w(200); out.undo = P() === out.del1;
    // with no program, the first rule is the first rule of a ♾️ loop
    R().program = []; renderProgram(); await w(100);
    out.empty = $('rulesEl').innerText.replace(/\s+/g, ' ').trim();
    $('rulesFirst').click(); await w(300);
    document.querySelector('#wedGrid .wtile[data-v="bagFull"]').click(); await w(300);
    out.first = P();
    // "🧩 Blocks" from the empty page still goes there
    R().program = []; renderProgram(); await w(100);
    $('rulesToBlocks').click(); await w(100);
    out.backTo = document.querySelector('#tabs button.on').dataset.tab;
    setTab('rules');
    return out;
  });
  ck('＋ New rule asks its question as pictures and goes before "Otherwise"', N.pick === 'cond' && N.kinds === 'if,elif,elif,else' &&
    N.prog === '[{"t":"forever","body":[{"t":"if","cond":"bagFull","body":[{"t":"sellAll"}],"els":[{"t":"if","cond":"tired","body":[{"t":"rest","n":2}],"els":[{"t":"if","cond":"blocked","body":[],"els":[{"t":"chop"}]}]}]}]}]', N);
  ck('…and is open, ready for its blocks', /Otherwise, when/.test(N.open || ''), N);
  ck('🗑 takes a rule out and the chain closes up', N.del1 === '[{"t":"forever","body":[{"t":"if","cond":"bagFull","body":[{"t":"sellAll"}],"els":[{"t":"if","cond":"tired","body":[{"t":"rest","n":2}],"els":[{"t":"chop"}]}]}]}]' &&
    N.del2 === '[{"t":"forever","body":[{"t":"if","cond":"tired","body":[{"t":"rest","n":2}],"els":[{"t":"chop"}]}]}]' && N.undo, N);
  ck('with no program it offers a first rule, inside a ♾️ loop', /No program yet/.test(N.empty) &&
    N.first === '[{"t":"forever","body":[{"t":"if","cond":"bagFull","body":[],"els":[]}]}]' && N.backTo === 'blocks', N);

  console.log('▶ an "Always" run, a routine, and a drag inside an open rule');
  const G0 = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    R().program = [{ t: 'goHome' }, { t: 'forever', body: [{ t: 'goNear', opt: 'tree' }, { t: 'chop' }, { t: 'drop' },
      { t: 'if', cond: 'bagFull', body: [{ t: 'goNear', opt: 'market' }, { t: 'sellAll' }], els: [] }] }];
    reUid(R().program); rulesOpenK = null; renderProgram(); setTab('rules'); await w(200);
    document.querySelectorAll('#rulesEl .rl-head')[1].click(); await w(300);
    return [...document.querySelectorAll('#rulesEl .rl.open .blk[data-uid]')].map(x => x.innerText.replace(/\s+/g, ' ').trim());
  });
  const rows = await pg.$$('#rulesEl .rl.open .blk[data-uid]');
  const src = await rows[2].boundingBox(), dst = await rows[0].boundingBox();
  await pg.mouse.move(src.x + src.width / 2, src.y + src.height / 2); await pg.mouse.down(); await wait(350);
  await pg.mouse.move(src.x + src.width / 2, src.y + src.height / 2 - 20, { steps: 3 });
  await pg.mouse.move(dst.x + dst.width / 2, dst.y + 4, { steps: 8 }); await wait(100);
  await pg.mouse.up(); await wait(400);
  const G = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    dragSuppress = false;
    const out = {};
    out.afterDrag = R().program[1].body.map(b => b.t).join(',');
    out.open = document.querySelectorAll('#rulesEl .rl.open').length;
    const g = [...document.querySelectorAll('#rulesEl .rl.open .wplus')]; g[g.length - 1].click(); await w(300);
    document.querySelector('#palette .pblk[data-t="wait"]').click(); await w(300);
    out.endAdd = R().program[1].body.map(b => b.t).join(',');
    routineOf(R(), 'A').body = [{ t: 'chop' }, { t: 'chop' }]; reUid(routineOf(R(), 'A').body); renderProgram(); await w(200);
    [...document.querySelectorAll('#rulesEl .rl')].find(c => c.dataset.tgt === 'A').querySelector('.rl-head').click(); await w(300);
    out.target = edTarget;
    document.querySelector('#rulesEl .rl.open .wplus').click(); await w(200);
    document.querySelector('#palette .pblk[data-t="drop"]').click(); await w(300);
    out.fn = routineOf(R(), 'A').body.map(b => b.t).join(',');
    out.main = R().program[1].body.length;
    document.querySelector('#rulesEl .rl.open .rl-x').click(); await w(200);
    edTarget = 'main'; routineOf(R(), 'A').body = []; renderProgram();
    return out;
  });
  ck('an "Always" rule opens on its own run of blocks', JSON.stringify(G0) === '["Walk To tree","Chop","Drop"]', G0);
  ck('a block dragged in an open rule lands where it was dropped', G.afterDrag === 'drop,goNear,chop,if' && G.open === 1, G);
  ck('the last ＋ of a run adds to the end of the run, before the If', G.endAdd === 'drop,goNear,chop,wait,if', G);
  ck('a routine\'s rule opens on the routine, and writes there', G.target === 'A' && G.fn === 'drop,chop,chop' && G.main === 5, G);

  console.log('▶ the row over the rules: Main · A · B and ↺ ↻ are here too');
  const UR = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    const P = () => JSON.stringify(R().program, (k, v) => k === 'uid' ? undefined : v);
    const row = () => document.querySelector('#editor .v5-edrow');
    const tab = () => document.querySelector('#tabs button.on').dataset.tab;
    R().program = [{ t: 'forever', body: [{ t: 'if', cond: 'bagFull', body: [{ t: 'sellAll' }], els: [{ t: 'chop' }] }] }];
    reUid(R().program); rulesOpenK = null; edTarget = 'main'; renderProgram(); setTab('rules'); await w(200);
    out.rowIn = row().parentNode.id;
    out.rowFirst = row().nextElementSibling && row().nextElementSibling.id;
    out.undoShown = $('undoBtn').getBoundingClientRect().height > 0 && $('undoBtn').closest('#rulesTab') !== null;
    // 🗑 a rule, then the ↺ in this tab brings it back
    const before = P();
    document.querySelector('#rulesEl .rl-head').click(); await w(200);
    document.querySelector('#rulesEl .rl.open .rl-del').click(); await w(200);
    out.gone = P() !== before;
    $('undoBtn').click(); await w(200);
    out.back = P() === before && document.querySelectorAll('#rulesEl .rl').length === 2;
    // to 🧩 Blocks and back, the row goes with the tab
    setTab('blocks'); await w(100);
    out.inBlocks = row().parentNode.id === 'blocksTab' && row() === $('blocksTab').firstElementChild;
    setTab('rules'); await w(100);
    out.again = row().parentNode.id;
    // an empty function has no rules to show: it is written in 🧩 Blocks
    document.querySelector('#routineTabs .rtab[data-rt="A"]').click(); await w(200);
    out.emptyFn = [tab(), edTarget].join(',');
    // one with blocks is a section of the rules: its tab stays on the rules
    routineOf(R(), 'A').body = [{ t: 'chop' }]; reUid(routineOf(R(), 'A').body);
    edTarget = 'main'; renderProgram(); setTab('rules'); await w(200);
    document.querySelector('#routineTabs .rtab[data-rt="A"]').click(); await w(200);
    out.fullFn = [tab(), edTarget, !!document.querySelector('#rulesEl .rl-fn[data-fn="A"]')].join(',');
    document.querySelector('#routineTabs .rtab[data-rt="main"]').click(); await w(200);
    out.main = [tab(), edTarget].join(',');
    routineOf(R(), 'A').body = []; renderProgram();
    return out;
  });
  ck('in 📜 Rules the row with ↺ ↻ sits over the rules', UR.rowIn === 'rulesTab' && UR.rowFirst === 'rulesEl' && UR.undoShown, UR);
  ck('…and its ↺ brings back a rule taken out with 🗑', UR.gone && UR.back, UR);
  ck('…and it goes back over the blocks in 🧩 Blocks', UR.inBlocks && UR.again === 'rulesTab', UR);
  ck('an empty function opens in 🧩 Blocks; one with blocks stays on its rules', UR.emptyFn === 'blocks,A' &&
    UR.fullFn === 'rules,A,true' && UR.main === 'rules,main', UR);

  console.log('▶ a loop round a question is a section of its own, and its rules open where they are');
  const IN = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    R().program = [{ t: 'forever', body: [{ t: 'read', name: 'x', src: 'order' }, { t: 'read', name: 'y', src: 'orderLeft' },
      { t: 'repeat', n: 3, src: 'y', body: [{ t: 'if', cond: 'bagFull', body: [{ t: 'goNear', opt: 'chest' }, { t: 'sellAll' }],
        els: [{ t: 'if', cond: 'tired', body: [{ t: 'rest' }], els: [] }] }, { t: 'goNear', src: 'x' }] },
      { t: 'collect' }] }];
    reUid(R().program); rulesOpenK = null; edTarget = 'main'; renderProgram(); setTab('rules'); await w(200);
    out.grp = document.querySelectorAll('#rulesEl .rl-grp').length;
    const box = document.querySelector('#rulesEl .rl-in');
    out.inner = box ? box.querySelectorAll('.rl').length : 0;
    out.all = document.querySelectorAll('#rulesEl .rl-part > .rl').length;
    out.pill = box ? box.querySelector('.rl-st').innerText.replace(/\s+/g, ' ').trim() : '';
    const outer = document.querySelector('#rulesEl .rl-part > .rl').getBoundingClientRect();
    out.stepIn = box ? Math.round(box.querySelector('.rl').getBoundingClientRect().left - outer.left) : 0;
    // open "When bag full" inside the loop, and add a ⏳ at its end
    box.querySelector('.rl-head').click(); await w(300);
    out.open = !!document.querySelector('#rulesEl .rl-in .rl.open');   // drawn afresh: ask the page again
    const g = [...document.querySelectorAll('#rulesEl .rl-in .rl.open .wplus')]; g[g.length - 1].click(); await w(300);
    document.querySelector('#palette .pblk[data-t="wait"]').click(); await w(300);
    const loop = () => R().program[0].body[2];
    out.added = loop().body[0].body.map(b => b.t).join(',');
    // 🗑 on "Otherwise, when tired": only the loop's If loses its Else
    [...document.querySelectorAll('#rulesEl .rl-in .rl')][1].querySelector('.rl-head').click(); await w(300);
    document.querySelector('#rulesEl .rl.open .rl-del').click(); await w(300);
    out.del = loop().body[0].els.length === 0 && loop().body.length === 2 && R().program[0].body.length === 4;
    doUndo(); await w(200);
    out.undo = loop().body[0].els.length === 1;
    // running the loop's Walk To: the rule inside the loop is the one marked
    const r = R(); r.running = true; r.curUid = loop().body[1].uid; updateExecHighlight(); await w(100);
    const now = document.querySelector('#rulesEl .rl.now');
    out.now = !!now && !!now.closest('.rl-in') && now.dataset.uids === String(loop().body[1].uid);
    r.running = false; r.curUid = null; updateExecHighlight();
    rulesOpenK = null; renderProgram();
    return out;
  });
  ck('a ×y loop round an If is no longer one box: its rules are lines, a step in', IN.grp === 0 && IN.inner === 3 &&
    IN.all === 2 && IN.pill === '×y' && IN.stepIn >= 15, IN);
  ck('…a rule inside it opens there and its ＋ writes inside the loop', IN.open && IN.added === 'goNear,sellAll,wait', IN);
  ck('…🗑 on its "Otherwise, when" changes only that loop, and ↺ brings it back', IN.del && IN.undo, IN);
  ck('…and the rule running inside it is the one marked', IN.now, IN);

  console.log('▶ a level is left as it was');
  const M = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    const st = PUZZLE_PACKS.find(p => p.id === 'errands').stages[0];
    mgEnter(Object.assign(JSON.parse(JSON.stringify(st)), { id: 'we_test' })); await w(300);
    setTab('blocks'); await w(200);
    out.palHome = $('palette').parentNode.id;
    out.rowHome = document.querySelector('#editor .v5-edrow').parentNode.id;
    out.palShown = $('palette').getBoundingClientRect().height > 0;
    out.rulesTab = getComputedStyle($('rulesTabBtn')).display;
    out.all = getComputedStyle($('runAllBtn')).display;
    addBlock('goNear'); await w(200);
    out.gaps = document.querySelectorAll('#programEl .wgap,#programEl .wadd').length;
    out.pick = wedPickIsOpen();
    const before = mgRobot.program[0].opt;
    document.querySelector('#programEl .pbtn[data-p="tgt"]').click(); await w(200);
    /* v275: a level's place opens as pictures too — of the places its
       author allowed, not the world's */
    out.opened = wedPickIsOpen() && $('wedPick').dataset.mode === 'tgt';
    out.tiles = [...document.querySelectorAll('#wedGrid .wtile')].map(t => t.dataset.v).join(',');
    out.want = mgGoList(mgState.proj).join(',');
    const other = [...document.querySelectorAll('#wedGrid .wtile')].find(t => t.dataset.v !== before);
    other.click(); await w(200);
    out.set = mgRobot.program[0].opt === other.dataset.v && !wedPickIsOpen();
    out.chip = document.querySelectorAll('#robotChips .rchip.face').length;
    document.querySelector('#programEl .pbtn[data-p="tgt"]').click(); await w(200);
    out.reopened = wedPickIsOpen();
    mgExit(false); await w(300);
    out.closed = !wedPickIsOpen();
    out.backHome = $('palette').parentNode.id;
    return out;
  });
  ck('in a level the palette is under the program, as before', M.palHome === 'blocksTab' && M.palShown && M.rowHome === 'blocksTab', M);
  ck('…with no ＋ seams, no 📜 tab, no ALL and no faces', M.gaps === 0 && M.rulesTab === 'none' && M.all === 'none' && M.chip === 0, M);
  ck('…a place opens as pictures of the level\'s own places, and one tap sets it', !M.pick && M.opened && M.tiles === M.want && M.set, M);
  ck('…and leaving the level takes an open picker along', M.reopened && M.closed, M);
  ck('leaving the level puts the palette back in the picker', M.backHome === 'wedPickBody', M);

  console.log('▶ a level asks with pictures, and a name is picked in the game (v275)');
  let dialogs = 0;
  pg.on('dialog', d => { dialogs++; d.dismiss().catch(() => {}); });
  const LQ = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    /* Mind the Gap 4: pits, no variables */
    packEnter(PUZZLE_PACKS.find(p => p.id === 'gap'), 3); await w(500);
    mgRobot.program = []; programChanged(); addBlock('if'); selAuto = null; selBlock = null; renderProgram(); await w(200);
    out.dflt = mgRobot.program[0].cond;
    document.querySelector('#programEl .pbtn[data-p="cond"]').click(); await w(200);
    out.open = wedPickIsOpen() && $('wedPick').dataset.mode === 'cond';
    out.tiles = [...document.querySelectorAll('#wedGrid .wtile')].map(t => t.dataset.v).join(',');
    out.want = mgCondList().join(',');
    document.querySelector('#wedGrid .wtile[data-v="pitAhead"]').click(); await w(200);
    out.set = mgRobot.program[0].cond === 'pitAhead' && !wedPickIsOpen();
    doUndo(); await w(100);
    out.undone = mgRobot.program[0].cond === 'blocked';
    mgExit(false); await w(300);
    /* Algorithms 1: variables */
    packEnter(PUZZLE_PACKS.find(p => p.id === 'algo'), 0); await w(500);
    mgRobot.program = []; programChanged(); addBlock('if'); selAuto = null; selBlock = null; renderProgram(); await w(200);
    document.querySelector('#programEl .pbtn[data-p="cond"]').click(); await w(200);
    out.cmp = !!document.querySelector('#wedGrid .wtile[data-v="cmp"]');
    wedPickClose();
    mgRobot.program = []; programChanged(); addBlock('setVar'); addBlock('read'); selAuto = null; selBlock = null; renderProgram(); await w(200);
    document.querySelector('#programEl .pbtn[data-p="vname"]').click(); await w(200);
    out.nameOpen = wedPickIsOpen() && $('wedPick').dataset.mode === 'name';
    out.pills = [...document.querySelectorAll('#wedGrid .wname')].map(t => t.textContent + (t.classList.contains('on') ? '*' : '') + (t.classList.contains('free') ? '~' : '')).join(' ');
    const f = $('wedNameIn'); f.value = 'my best'; f.form.requestSubmit(); await w(200);
    out.typed = mgRobot.program[0].name;
    out.closed = !wedPickIsOpen();
    document.querySelectorAll('#programEl .pbtn[data-p="vname"]')[1].click(); await w(200);
    out.pills2 = [...document.querySelectorAll('#wedGrid .wname')].map(t => t.textContent).join(' ');
    [...document.querySelectorAll('#wedGrid .wname')].find(t => t.textContent === 'my_best').click(); await w(200);
    out.picked = mgRobot.program[1].name;
    doUndo(); await w(100);
    out.undo1 = mgRobot.program.map(b => b.name).join(',');
    /* 💬 Say's words are the field alone */
    mgRobot.program = []; programChanged(); addBlock('say'); selAuto = null; selBlock = null; renderProgram(); await w(200);
    const sb = mgRobot.program[0]; sb.val = { k: 'str', s: 'Hi' }; renderProgram(); await w(100);
    document.querySelector('#programEl .pbtn[data-p="vtxt"]').click(); await w(200);
    out.text = $('wedPick').dataset.mode === 'text' && $('wedNameIn').value === 'Hi' && !document.querySelector('#wedGrid .wname');
    $('wedNameIn').value = 'Done!'; $('wedNameIn').form.requestSubmit(); await w(200);
    out.said = mgRobot.program[0].val.s;
    mgExit(false); await w(300);
    return out;
  });
  ck('a new If in a level asks something the board can answer', LQ.dflt === 'blocked', LQ);
  ck('an If\'s question opens as pictures of the board\'s own sensors', LQ.open && LQ.tiles === LQ.want, LQ);
  ck('…one tap sets it, one undo takes it back', LQ.set && LQ.undone, LQ);
  ck('…"compare numbers" only where the level hands out a variable', !/cmp/.test(LQ.tiles) && LQ.cmp, LQ);
  ck('a variable\'s name opens the picker: the name in use, marked, and free letters', LQ.nameOpen && /^x\* y~ n~$/.test(LQ.pills), LQ);
  ck('…a new name is typed in the game and cleaned the way it always was', LQ.typed === 'my_best' && LQ.closed, LQ);
  ck('…the next name offers the names in use first, and one tap takes one', /^my_best x/.test(LQ.pills2) && LQ.picked === 'my_best', LQ);
  ck('…a name picked is one undo step', LQ.undo1 === 'my_best,x', LQ);
  ck('Say\'s words are a field in the game, the old words in it', LQ.text && LQ.said === 'Done!', LQ);
  ck('no phone dialog asked for any of it', dialogs === 0, dialogs);

  console.log('▶ the first step points at ＋, then Walk To, then the tree');
  const K = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    /* v280: the journey's own step, on the strip over the program (firststeps.js) */
    TUTS.slice(0, ACADEMY_CORE).forEach(t => player.academy[t.id] = 1);
    totals.collected = 0; totals.earned = 0; totals.laps = 0; totals.bags = 0; journeyState().claimed = { academy: 1 };
    player.orders = 0; player.village = {};
    R().program = []; setTab('blocks'); renderProgram(); fsSync(); await w(50);
    const on = () => { const e = document.querySelector('.fs-next'); return e ? (e.id || e.dataset.t || e.dataset.v) : null; };
    out.a = on();
    $('wedAdd').click(); await w(200); out.b = on();
    document.querySelector('#palette .pblk[data-t="goNear"]').click(); await w(200); out.c = on();
    document.querySelector('#wedGrid .wtile[data-v="tree"]').click(); await w(200); out.d = on();
    out.n = document.querySelectorAll('.fs-next').length;
    return out;
  });
  ck('the pulse follows the hand: ＋, Walk To, 🌳, back to ＋', K.a === 'wedAdd' && K.b === 'goNear' && K.c === 'tree' && K.d === 'wedAdd' && K.n === 1, K);
  ck('no uncaught exceptions (English)', errs.length === 0, errs.slice(0, 3));
  await pg.close();

  console.log('▶ in Hebrew: no English left in the picker or the rules');
  const he = await boot(b, 'he');
  const H = await he.pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    R().program = [{ t: 'goHome' }, { t: 'forever', body: [{ t: 'goNear', opt: 'tree' }, { t: 'chop' }, { t: 'chop' },
      { t: 'if', cond: 'bagFull', body: [{ t: 'goNear', opt: 'market' }, { t: 'sellAll' }],
        els: [{ t: 'if', cond: '!tired', body: [{ t: 'repeat', n: 3, body: [{ t: 'mine' }] }], els: [{ t: 'rest', n: 2 }] }] }] },
      { t: 'drop' }];
    reUid(R().program);
    $('codeBtn').click(); setTab('blocks'); await w(400);
    const eng = s => (s.match(/[A-Za-z]{2,}/g) || []);
    out.empty = eng(document.querySelector('#wedAdd').innerText);
    $('wedAdd').click(); await w(400);
    out.pal = eng($('wedPick').innerText);
    document.querySelector('#palette .pblk[data-t="goNear"]').click(); await w(400);
    out.tgt = eng($('wedPick').innerText);
    document.querySelector('#wedGrid .wtile[data-v="tree"]').click(); await w(300);
    document.querySelector('#programEl .pbtn[data-p="cond"]').click(); await w(400);
    out.cond = eng($('wedPick').innerText);
    wedPickClose();
    /* v275: a name's picker and Say's words — only the names are code */
    const keep = R().program; R().program = [{ t: 'setVar', name: 'x', val: { k: 'num', n: 1 } }, { t: 'say', val: { k: 'str', s: 'שלום' } }];
    reUid(R().program); renderProgram(); await w(200);
    document.querySelector('#programEl .pbtn[data-p="vname"]').click(); await w(400);
    const nameIn = $('wedNameIn');
    out.name = eng([...$('wedPick').querySelectorAll('*')].filter(e => !e.closest('.wname') && e.children.length === 0).map(e => e.textContent).join(' ')
      + ' ' + nameIn.placeholder + ' ' + nameIn.getAttribute('aria-label') + ' ' + $('wedPickX').getAttribute('aria-label'));
    wedPickClose();
    document.querySelector('#programEl .pbtn[data-p="vtxt"]').click(); await w(400);
    out.say = eng($('wedPick').innerText + ' ' + $('wedNameIn').placeholder);
    wedPickClose();
    R().program = keep; renderProgram(); await w(200);
    setTab('rules'); await w(500);
    out.rules = eng($('rulesEl').innerText);
    out.tabs = eng($('tabs').innerText);
    out.all = eng($('runAllBtn').innerText + ' ' + $('runAllBtn').getAttribute('aria-label'));
    out.plus = [...document.querySelectorAll('.wplus')].slice(0, 1).map(x => x.getAttribute('aria-label'));
    out.dir = getComputedStyle(document.querySelector('#rulesEl .rl')).direction;
    // an open rule, its 🗑 and chevron, and ＋ New rule say nothing in English either
    document.querySelectorAll('#rulesEl .rl-head')[1].click(); await w(400);
    out.open = eng($('rulesEl').innerText);
    out.openLabels = [...document.querySelectorAll('#rulesEl [aria-label]')].map(x => x.getAttribute('aria-label')).filter(t => /[A-Za-z]{2,}/.test(t));
    document.querySelector('#rulesEl .rl.open .rl-x').click(); await w(200);
    // the program reads from the right: the word, then its choice; the rail on the right
    setTab('blocks'); await w(300);
    out.pdir = getComputedStyle($('programEl')).direction;
    const blk = document.querySelector('#programEl .blk[data-uid] .pbtn[data-p="tgt"]').closest('.blk');
    const lb = blk.querySelector('.lbl').getBoundingClientRect(), ch = blk.querySelector('.pbtn[data-p="tgt"]').getBoundingClientRect();
    out.wordRight = lb.left > ch.right;
    const nest = document.querySelector('#programEl .nest');
    const inner = nest.querySelector('.blk').getBoundingClientRect(), plus = nest.querySelector(':scope > .wgap .wplus').getBoundingClientRect();
    out.railRight = plus.left + plus.width / 2 > inner.right;
    out.ui = eng(document.querySelector('#programEl').innerText);
    out.labels = [...document.querySelectorAll('#programEl [aria-label]')].map(x => x.getAttribute('aria-label')).filter(t => /[A-Za-z]{2,}/.test(t));
    R().program = []; renderProgram(); await w(100);
    out.recipe = eng(document.querySelector('#programEl .empty').innerText);
    out.recipeRows = new Set([...document.querySelectorAll('#programEl .empty .wtry-b')].map(c => Math.round(c.getBoundingClientRect().top))).size;
    // a loop's own rules: Hebrew, and their rail on the right
    R().program = [{ t: 'forever', body: [{ t: 'read', name: 'x', src: 'order' }, { t: 'read', name: 'y', src: 'orderLeft' },
      { t: 'repeat', n: 3, src: 'y', body: [{ t: 'if', cond: 'bagFull', body: [{ t: 'goNear', opt: 'chest' }, { t: 'sellAll' }],
        els: [{ t: 'if', cond: 'tired', body: [{ t: 'rest' }], els: [] }] }, { t: 'goNear', src: 'x' }] },
      { t: 'collect' }] }];
    reUid(R().program); rulesOpenK = null; setTab('rules'); await w(300);
    out.inRules = eng($('rulesEl').innerText);
    const ib = document.querySelector('#rulesEl .rl-ib'), ic = ib && ib.querySelector('.rl');
    out.inRail = !!ic && getComputedStyle(ib).direction === 'rtl' && ic.getBoundingClientRect().right < ib.getBoundingClientRect().right - 3;
    return out;
  });
  ck('he: the picker, its places and its questions are Hebrew', !H.empty.length && !H.pal.length && !H.tgt.length && !H.cond.length, H);
  ck('he: a name\'s picker and Say\'s words are Hebrew, but for the names', !H.name.length && !H.say.length, H);
  ck('he: the rules are Hebrew, and read right to left', !H.rules.length && H.dir === 'rtl', H);
  ck('he: an open rule and its buttons are Hebrew', !H.open.length && !H.openLabels.length, H);
  ck('he: the tabs, ALL and the ＋ labels are Hebrew', !H.tabs.length && !H.all.length && !/[A-Za-z]/.test(H.plus.join('')), H);
  ck('he: the program reads right to left — the word on the right, the rail and its ＋ too', H.pdir === 'rtl' && H.wordRight && H.railRight, H);
  ck('he: the blocks, the slim Else and the empty program say nothing in English', !H.ui.length && !H.labels.length && !H.recipe.length, H);
  ck('he: what to try fits one row on a phone', H.recipeRows === 1, H);
  ck('he: a loop\'s own rules are Hebrew, their rail on the right', !H.inRules.length && H.inRail, H);
  ck('no uncaught exceptions (Hebrew)', he.errs.length === 0, he.errs.slice(0, 3));

  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
