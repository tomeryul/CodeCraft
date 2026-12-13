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
  await pg.selectOption('#ageMonth', '6');
  await pg.selectOption('#ageYear', String(new Date().getFullYear() - 11));
  await pg.click('#ageGo'); await wait(400);
  await pg.evaluate(() => $('playBtn').click()); await wait(1500);
  await pg.evaluate(() => {
    player.fresh = false; if (typeof HELD !== 'undefined') HELD.length = 0;
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false); navHome(); tutSet(0); tut.done = true;
    if (typeof nudgeHide === 'function') nudgeHide();
    player.academy = { t_move: 1, t_turn: 1, t_chop: 1, t_collect: 1, t_loop: 1, t_if: 1 };
    Object.assign(unlocks, { loops: true, logic: true, smart: true, vars: true, team: true });
    player.palMore = true;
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
    document.querySelector('#wedGrid .wtile[data-v="site"]') ? out.site = true : out.site = false;
    document.querySelector('#wedGrid .wtile[data-v="rock"]').click(); await w(300);
    out.rock = R().program[0].opt;
    doUndo(); out.undo = R().program[0].opt;
    return out;
  });
  ck('a new 🚶 Walk To asks where at once, as pictures of every place', T.mode === 'tgt' &&
    T.tiles === 'tree,rock,iron,crystal,water,market,home,chest,@var' && T.pressed === 'tree', T);
  ck('one tap on 🏪 and it is Walk To market', T.prog === '[["goNear","market"]]' && T.closed, T);
  ck('a tap on a Walk To\'s place opens the pictures instead of stepping to the next', T.chipMode === 'tgt' && T.still === 'market', T);
  ck('the build site is only offered once there is one', T.site === false, T);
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
  ck('a new If opens its questions: the nine sensors and "compare numbers"', Q.mode === 'cond' && Q.tiles === 10 && Q.cmp, Q);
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
    out.selFace = document.querySelectorAll('#robotChips .rchip.face.sel').length === 1 &&
      document.querySelectorAll('#robotChips .rchip.face')[2].classList.contains('sel');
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
    out.at = wedAimNow && near && Math.abs(wedAimNow.bx - (near.x + .5) * TILE) < 1 && Math.abs(wedAimNow.by - (near.y + .5) * TILE) < 1;
    setTab('rules'); await w(200); out.rulesTab = wedAimNow; setTab('blocks'); await w(200);
    startRobot(R()); await w(200); out.running = wedAimNow; stopRobot(R());
    return out;
  });
  ck('while picking, and after, the ring is on the nearest one', A.duringPick === 'goNear' && A.aim && A.aim.opt === 'market' && A.at, A);
  ck('…and not on the 📜 tab, nor while the robot is running', A.rulesTab === null && A.running === null, A);

  console.log('▶ 📜 rules: the program, said as rules');
  const S = await pg.evaluate(() => {
    const P = (p) => { reUid(p); return p; };
    const brief = secs => secs.map(s => ({ k: s.k, dead: s.dead,
      rules: s.rules.map(r => r.when.k + (r.when.conds ? '(' + r.when.conds.join('&') + ')' : '') + ':' +
        r.did.map(d => d.k === 'act' ? d.b.t + (d.n > 1 ? '×' + d.n : '') : '[' + d.b.t + ']').join(',')) }));
    const out = {};
    out.std = brief(rulesSections(P([{ t: 'forever', body: [{ t: 'goNear', opt: 'tree' }, { t: 'chop' },
      { t: 'if', cond: 'bagFull', body: [{ t: 'goNear', opt: 'market' }, { t: 'sellAll' }], els: [] }] }])));
    out.elif = brief(rulesSections(P([{ t: 'forever', body: [{ t: 'if', cond: 'bagFull', body: [{ t: 'sellAll' }],
      els: [{ t: 'if', cond: 'tired', body: [{ t: 'rest', n: 2 }], els: [{ t: 'chop' }] }] }] }])));
    out.and = brief(rulesSections(P([{ t: 'if', cond: 'treeAhead', body: [{ t: 'if', cond: '!bagFull', body: [{ t: 'chop' }], els: [] }], els: [] }])));
    out.times = brief(rulesSections(P([{ t: 'chop' }, { t: 'chop' }, { t: 'chop' }, { t: 'drop' }])));
    out.parts = brief(rulesSections(P([{ t: 'goHome' }, { t: 'forever', body: [{ t: 'collect' }] }, { t: 'chop' }])));
    out.nested = brief(rulesSections(P([{ t: 'forever', body: [{ t: 'repeat', n: 3, body: [{ t: 'chop' }] }, { t: 'goHome' }] }])));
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
      secs.forEach(s => { if (s.uid != null) loops.add(s.uid); s.rules.forEach(r => r.uids.forEach(u => seen.add(u))); });
      const missing = [...all].filter(u => !seen.has(u) && !loops.has(u));
      let html = '';
      try { html = rulesHTML({ program: prog, routines: {} }); } catch (e) { bad.push('throw ' + e); }
      if (missing.length) bad.push('missing ' + missing.length);
      if (JSON.stringify(prog) !== before) bad.push('wrote the program');
      if (!/class="rl"/.test(html) && secs.some(s => s.rules.length)) bad.push('no rules drawn');
    }
    return bad.slice(0, 5);
  });
  ck('200 random programs: every block is in a rule, and the program is never written', RND.length === 0, RND);

  console.log('▶ the 📜 Rules tab');
  const U = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    robots.forEach(r => stopRobot(r));
    R().program = [{ t: 'forever', body: [{ t: 'goNear', opt: 'tree' }, { t: 'chop' },
      { t: 'if', cond: 'bagFull', body: [{ t: 'goNear', opt: 'market' }, { t: 'sellAll' }], els: [] }] }];
    reUid(R().program);
    const before = JSON.stringify(R().program);
    renderProgram();
    out.tab = getComputedStyle($('rulesTabBtn')).display !== 'none';
    $('rulesTabBtn').click(); await w(300);
    out.rules = [...document.querySelectorAll('#rulesEl .rl')].map(r => r.innerText.replace(/\s+/g, ' ').trim());
    out.same = JSON.stringify(R().program) === before;
    // the rule that is running is marked
    const ifb = R().program[0].body[2];
    R().running = true; R().curUid = ifb.body[1].uid; updateExecHighlight(); await w(50);
    out.now = [...document.querySelectorAll('#rulesEl .rl')].findIndex(r => r.classList.contains('now'));
    out.cur = (document.querySelector('#rulesEl .rl.now') || {}).getAttribute && document.querySelector('#rulesEl .rl.now').getAttribute('aria-current');
    R().running = false; R().curUid = null; updateExecHighlight();
    // a change made in Blocks is in the rules when you come back
    setTab('blocks'); R().program[0].body.splice(1, 1); renderProgram(); setTab('rules'); await w(100);
    out.after = document.querySelector('#rulesEl .rl').innerText.replace(/\s+/g, ' ').trim();
    // a tap on a rule opens its blocks
    document.querySelectorAll('#rulesEl .rl')[1].click(); await w(300);
    out.tabNow = document.querySelector('#tabs button.on').dataset.tab;
    out.selected = selBlock && selBlock.t;
    out.rowSel = !!document.querySelector('#programEl .blk.sel[data-uid="' + ifb.uid + '"]');
    // empty: says what to do, and goes to Blocks
    R().program = []; setTab('rules'); await w(100);
    out.empty = $('rulesEl').innerText.replace(/\s+/g, ' ').trim();
    $('rulesToBlocks').click(); await w(100);
    out.backTo = document.querySelector('#tabs button.on').dataset.tab;
    return out;
  });
  ck('the tab is there in the world', U.tab, U);
  ck('it shows the program as two rules', U.rules.length === 2 && /^1 Always .*tree.*Chop$/.test(U.rules[0]) &&
    /^2 When bag full.*market.*Sell All$/.test(U.rules[1]), U.rules);
  ck('showing it does not touch the program', U.same, U);
  ck('the rule that is running now is marked', U.now === 1 && U.cur === 'step', U);
  ck('a change in Blocks shows in the rules', /^1 Always .*tree$/.test(U.after), U.after);
  ck('a tap on a rule opens Blocks with that rule\'s block selected', U.tabNow === 'blocks' && U.selected === 'if' && U.rowSel, U);
  ck('with no program it says how to get one, and goes to Blocks', /No program yet/.test(U.empty) && U.backTo === 'blocks', U);

  console.log('▶ a level is left as it was');
  const M = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    const st = PUZZLE_PACKS.find(p => p.id === 'errands').stages[0];
    mgEnter(Object.assign(JSON.parse(JSON.stringify(st)), { id: 'we_test' })); await w(300);
    setTab('blocks'); await w(200);
    out.palHome = $('palette').parentNode.id;
    out.palShown = $('palette').getBoundingClientRect().height > 0;
    out.rulesTab = getComputedStyle($('rulesTabBtn')).display;
    out.all = getComputedStyle($('runAllBtn')).display;
    addBlock('goNear'); await w(200);
    out.gaps = document.querySelectorAll('#programEl .wgap,#programEl .wadd').length;
    out.pick = wedPickIsOpen();
    const before = mgRobot.program[0].opt;
    document.querySelector('#programEl .pbtn[data-p="tgt"]').click(); await w(200);
    out.cycled = mgRobot.program[0].opt !== before && !wedPickIsOpen();
    out.chip = document.querySelectorAll('#robotChips .rchip.face').length;
    mgExit(false); await w(300);
    out.backHome = $('palette').parentNode.id;
    return out;
  });
  ck('in a level the palette is under the program, as before', M.palHome === 'blocksTab' && M.palShown, M);
  ck('…with no ＋ seams, no 📜 tab, no ALL and no faces', M.gaps === 0 && M.rulesTab === 'none' && M.all === 'none' && M.chip === 0, M);
  ck('…and a place still steps on a tap there', M.cycled && !M.pick, M);
  ck('leaving the level puts the palette back in the picker', M.backHome === 'wedPickBody', M);

  console.log('▶ the coach points at ＋, then Walk To, then the tree');
  const K = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    R().program = []; tut.done = false; renderProgram(); tutSet(2); await w(50);
    const on = () => { const e = document.querySelector('.tut-pulse'); return e ? (e.id || e.dataset.t || e.dataset.v) : null; };
    out.a = on();
    $('wedAdd').click(); await w(200); out.b = on();
    document.querySelector('#palette .pblk[data-t="goNear"]').click(); await w(200); out.c = on();
    document.querySelector('#wedGrid .wtile[data-v="tree"]').click(); await w(200); out.d = on();
    out.n = document.querySelectorAll('.tut-pulse').length;
    tutSet(0); tut.done = true;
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
    setTab('rules'); await w(500);
    out.rules = eng($('rulesEl').innerText);
    out.tabs = eng($('tabs').innerText);
    out.all = eng($('runAllBtn').innerText + ' ' + $('runAllBtn').getAttribute('aria-label'));
    out.plus = [...document.querySelectorAll('.wplus')].slice(0, 1).map(x => x.getAttribute('aria-label'));
    out.dir = getComputedStyle(document.querySelector('#rulesEl .rl')).direction;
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
    return out;
  });
  ck('he: the picker, its places and its questions are Hebrew', !H.empty.length && !H.pal.length && !H.tgt.length && !H.cond.length, H);
  ck('he: the rules are Hebrew, and read right to left', !H.rules.length && H.dir === 'rtl', H);
  ck('he: the tabs, ALL and the ＋ labels are Hebrew', !H.tabs.length && !H.all.length && !/[A-Za-z]/.test(H.plus.join('')), H);
  ck('he: the program reads right to left — the word on the right, the rail and its ＋ too', H.pdir === 'rtl' && H.wordRight && H.railRight, H);
  ck('he: the blocks, the slim Else and the empty program say nothing in English', !H.ui.length && !H.labels.length && !H.recipe.length, H);
  ck('he: what to try fits one row on a phone', H.recipeRows === 1, H);
  ck('no uncaught exceptions (Hebrew)', he.errs.length === 0, he.errs.slice(0, 3));

  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
