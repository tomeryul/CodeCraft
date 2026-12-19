/* 🐍 The Python track (js/game/pytrack.js).
   Eight lessons a child solves by TYPING Python — no blocks to drag. Four
   things have to hold for that to be true and kind:
     1. every lesson can be solved by typing: its sample answer, typed into
        the editor, reads without a mistake, fits the budget and wins on
        every input, the secret one included;
     2. there is no other way: in a lesson the 🧩 Blocks tab, the block
        chips and "blocks only" are gone, and come back on any other level;
        a block the lesson doesn't hand out can't be typed either;
     3. it is a track: a solve is recorded, the next lesson is offered, the
        whole track pays once, and what was typed is kept;
     4. it speaks both languages: every sentence exists in each, with the
        same code in it, and in Hebrew the code stays code.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/pytrack.js */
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
  const open = async (o) => {
    const pg = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const errs = []; pg.on('pageerror', e => errs.push(String(e)));
    if (o && o.he) await pg.addInitScript(() => { try { localStorage.setItem('codecraft_lang', 'he'); } catch (_) {} });
    await pg.goto(APP); await wait(1100);
    await pg.selectOption('#ageMonth', '6');
    await pg.selectOption('#ageYear', String(new Date().getFullYear() - 11));
    await pg.click('#ageGo'); await wait(400);
    await pg.evaluate(() => $('playBtn').click()); await wait(2200);
    await pg.evaluate(() => { player.fresh = false; for (let i = 0; i < 6; i++) player.academy[TUTS[i].id] = 1;
      if (mgState) mgExit(false); navHome(); });
    await wait(300);
    return { pg, errs };
  };
  let { pg, errs } = await open();

  // -------------------------------------------------------- 1. solvable by typing
  console.log('▶ every lesson is solved by typing its answer');
  const SOLVE = await pg.evaluate(() => {
    const out = { n: PY_TRACK.length, bad: [] };
    const origSI = window.setInterval; window.setInterval = () => 0;   // drive every tick by hand
    const origSuccess = mgSuccess; let won = false;
    mgSuccess = () => { won = true; mgStop(); };
    PY_TRACK.forEach((t, i) => {
      delete player.projPrograms[t.id]; if (player.projPy) delete player.projPy[t.id];
      pyTrackEnter(i); setTab('python');
      CC_PY.type(t.py);
      const S = CC_PY.state, r = mgRobot, n = progSize(r);
      if (S.err) { out.bad.push(t.id + ': ' + pyErrText(S.err, 'en')); mgExit(false); return; }
      if (!r.program.length) { out.bad.push(t.id + ': nothing read'); mgExit(false); return; }
      if (r.py.gen) out.bad.push(t.id + ': the text is not the player\'s');
      if (n > t.maxBlocks) out.bad.push(t.id + ': ' + n + ' > ' + t.maxBlocks);
      won = false; mgRun();
      for (let g = 0; g < 40 && mgState && mgState.running; g++)
        for (let k = 0; k < 900 && mgState && mgState.running; k++) mgTick();
      const res = (mgState && mgState.results) || [];
      if (!won) out.bad.push(t.id + ' did not win [' + res.map(x => x ? 1 : 0).join('') + '] ' + (mgState && mgState.failMsg));
      if ((t.cases || []).length && res.length !== t.cases.length) out.bad.push(t.id + ' judged ' + res.length + '/' + t.cases.length);
      mgExit(false);
    });
    mgSuccess = origSuccess; window.setInterval = origSI;
    out.multi = PY_TRACK.filter(t => (t.cases || []).length > 1).length;
    out.hidden = PY_TRACK.filter(t => (t.cases || []).some(c => c.hidden)).length;
    out.ids = new Set(PY_TRACK.map(t => t.id)).size;
    return out;
  });
  ck('the track has 8 lessons with their own ids', SOLVE.n === 8 && SOLVE.ids === 8, SOLVE);
  ck('each sample answer, typed, reads clean, fits its budget and wins every input', SOLVE.bad.length === 0, SOLVE.bad);
  ck('from lesson 4 on, a lesson has several inputs and a secret one, so counting by hand fails', SOLVE.multi >= 4 && SOLVE.hidden >= 4, SOLVE);

  /* the lesson is about the idea: the version without it must lose */
  const NEED = await pg.evaluate(() => {
    const origSI = window.setInterval; window.setInterval = () => 0;
    const origSuccess = mgSuccess; let won = false;
    mgSuccess = () => { won = true; mgStop(); };
    const run = (i, text) => {
      pyTrackEnter(i); setTab('python'); CC_PY.type(text);
      const err = CC_PY.state.err && CC_PY.state.err.key;
      won = false; if (!err) { mgRun(); for (let k = 0; k < 20000 && mgState && mgState.running; k++) mgTick(); }
      const r = { err, won }; mgExit(false); return r;
    };
    const ix = id => PY_TRACK.findIndex(t => t.id === id);
    const o = {
      // building everywhere, without the if, lays blocks off the plan
      noIf: run(ix('py_if'), 'for i in range(6):\n    robot.build()\n    robot.move()'),
      // one row's answer, said straight out, is wrong for the others
      guess: run(ix('py_vars'), 'robot.say(4)'),
      // five copies of the loop's body don't fit in three lines
      noLoop: run(ix('py_for'), 'robot.chop()\nrobot.move()\nrobot.chop()\nrobot.move()\nrobot.chop()'),
    };
    mgSuccess = origSuccess; window.setInterval = origSI;
    return o;
  });
  ck('without the if, the 🎯 lesson is lost', NEED.noIf.err == null && NEED.noIf.won === false, NEED.noIf);
  ck('saying one row\'s answer fails the counting lesson', NEED.guess.won === false, NEED.guess);
  ck('the loop lesson can\'t be typed out longhand', NEED.noLoop.won === false, NEED.noLoop);

  // -------------------------------------------------------- 2. no other way
  console.log('▶ in a lesson, the keyboard is the only way');
  const ONLY = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const shown = el => !!el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0;
    const blocksTab = () => document.querySelector('#tabs button[data-tab="blocks"]');
    const o = {};
    pyTrackEnter(0); await wait(400);
    /* one screen since v260: no tabs at all, the listing is the desk, and
       no 🐍 button to swap it for blocks */
    o.blocksTab = shown(blocksTab()) || shown($('blocksTab')); o.pyTab = shown($('pyTab'));
    o.focus = shown($('edFocus')); o.edPy = shown($('edPy'));
    setTab('python'); await wait(300);
    o.chips = [...document.querySelectorAll('#pySnips .pblk')].filter(shown).length;
    o.indent = [...document.querySelectorAll('#pySnips .pysk')].filter(shown).length;
    CC_PY.type('# x\n'); await wait(200);
    o.hint = $('pyHint').innerText.replace(/\s+/g, ' ');
    o.hintCode = [...$('pyHint').querySelectorAll('.ph-les code')].map(c => c.textContent);
    // lesson 1 hands out ⬆️ Move and nothing else
    CC_PY.type('robot.move()\nrobot.turn_left()'); await wait(200);
    o.locked = CC_PY.state.err && CC_PY.state.err.key;
    // ▶ with nothing typed says so in the lesson's own words
    CC_PY.type('# x\n'); await wait(200);
    const toasts = []; const t0 = window.toast; window.toast = (...a) => { toasts.push(a[0]); return t0(...a); };
    mgRun(); window.toast = t0;
    o.emptyRun = toasts.join('|');
    // …and on any other level, the blocks are back
    mgExit(false); packEnter(PUZZLE_PACKS[0], 0); await wait(400);
    /* (a level is one screen since v256: its blocks are under the board,
       with no tab to them, and the 🐍 in the header swaps them for this) */
    o.back = (shown(blocksTab()) || ($('editor').classList.contains('acad-lv') && shown($('programWrap')) && shown($('edPy'))))
      && !$('editor').classList.contains('pyl');
    setTab('python'); await wait(300);
    o.chipsBack = [...document.querySelectorAll('#pySnips .pblk')].filter(shown).length;
    CC_PY.type('# x\n'); await wait(200);
    o.hintBack = $('pyHint').innerText.replace(/\s+/g, ' ');
    mgExit(false);
    o.afterExit = $('editor').classList.contains('pyl');
    return o;
  });
  ck('no 🧩 Blocks and no "blocks only" in a lesson, and the listing is on screen',
    !ONLY.blocksTab && !ONLY.focus && !ONLY.edPy && ONLY.pyTab, ONLY);
  ck('no block chips, but the two indent keys stay', ONLY.chips === 0 && ONLY.indent === 2, ONLY);
  ck('the empty editor says what the first line is, as code', /Type/.test(ONLY.hint) && !/tap a block/.test(ONLY.hint) &&
    ONLY.hintCode.join() === 'robot.move()', ONLY);
  ck('a block the lesson doesn\'t hand out can\'t be typed in', ONLY.locked === 'notHere', ONLY);
  ck('▶ with nothing typed asks for code, not for blocks', /Type your program/.test(ONLY.emptyRun) && !/blocks/.test(ONLY.emptyRun), ONLY);
  ck('any other level has its blocks, its chips and its own hint back', ONLY.back && ONLY.chipsBack > 0 &&
    /tap a block/.test(ONLY.hintBack) && !ONLY.afterExit, ONLY);

  const NUDGE = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    pyTrackEnter(0); setTab('board'); nudgeSoon(); await wait(900);
    const b = $('nudge'), o = { txt: b.textContent, on: b.classList.contains('show'),
      listing: $('pyTab').offsetParent !== null, hint: $('pyHint').innerText.replace(/\s+/g, ' ') };
    mgExit(false); nudgeHide();
    return o;
  });
  /* there is no 🐍 tab to point at since v260: the listing is the desk,
     and the empty editor itself says what the first line is */
  ck('lesson 1 opens on its listing, which says the first line, with no pointer over it',
    !NUDGE.on && NUDGE.listing && /robot\.move\(\)/.test(NUDGE.hint), NUDGE);

  // -------------------------------------------------------- 3. a track
  console.log('▶ the track: progress, the next lesson, the reward, the page');
  const TRACK = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const o = {};
    player.pyTrack = {};
    const xp0 = player.xp + (player.level - 1) * 1e6, c0 = coins;
    let cards = [];
    const cele = window.CC_EXTRAS.celebrate;
    CC_EXTRAS.celebrate = (icon, kick, title, desc, cta, opts) => { cards.push({ kick, title, desc, cta }); opts.onClose('away'); };
    pyTrackEnter(0); mgSuccess(); await wait(50);
    o.first = { rec: !!player.pyTrack.py_hello, card: cards[0], xp: player.xp + (player.level - 1) * 1e6 > xp0 };
    o.coinsAfterOne = coins - c0;
    o.stays = !!mgState && mgState.proj.id === 'py_hello';     // "Not now" leaves the board as it is
    mgExit(false);
    // the last lesson, with lesson 2 still to do, offers lesson 2
    for (const t of PY_TRACK) player.pyTrack[t.id] = 1;
    delete player.pyTrack.py_turn; cards = [];
    pyTrackEnter(PY_TRACK.length - 1); mgSuccess(); await wait(50);
    o.gap = cards[0] && cards[0].desc; if (mgState) mgExit(false);
    player.pyTrack = { py_hello: 1 };
    // every lesson but the last done; the last one finishes the track
    // (a level-up pays coins of its own, so XP is held still here)
    for (const t of PY_TRACK.slice(0, -1)) player.pyTrack[t.id] = 1;
    cards = []; const ax = window.addXP; window.addXP = () => {};
    pyTrackEnter(PY_TRACK.length - 1); mgSuccess(); await wait(50);
    o.end = { card: cards[0], coins: coins - c0 - o.coinsAfterOne, all: pyTrackAll() };
    if (mgState) mgExit(false);
    // solving it again does not pay again
    cards = []; const c1 = coins;
    pyTrackEnter(PY_TRACK.length - 1); mgSuccess(); await wait(50);
    o.again = { card: cards[0], coins: coins - c1 };
    if (mgState) mgExit(false);
    CC_EXTRAS.celebrate = cele; window.addXP = ax;
    // the page: one card, then a row per lesson; a row opens its lesson
    player.pyTrack = { py_hello: 1 };
    navHome(); hubOpen('play'); await wait(400);
    o.tile = [...document.querySelectorAll('#hub .hub-tile')].map(x => x.querySelector('.ht-name').textContent + '|' + ((x.querySelector('.ht-n') || {}).textContent || ''))
      .find(s => /^Python\|/.test(s));
    hubPage('python'); await wait(400);
    o.title = $('projTitle').textContent;
    const vis = e => getComputedStyle(e).display !== 'none' && e.offsetParent !== null;
    o.rows = [...document.querySelectorAll('#projList [data-pylesson]')].filter(vis).length;
    o.card = !!document.querySelector('#projList [data-pytrack="card"]');
    o.next = (document.querySelector('#projList .acad-lesson.hot') || {}).dataset ? document.querySelector('#projList .acad-lesson.hot').dataset.pylesson : null;
    o.others = [...document.querySelectorAll('#projList h4.qsec')].filter(vis).map(h => h.textContent);
    document.querySelector('#projList [data-pylesson="2"]').click(); await wait(500);
    o.opened = !!mgState && mgState.proj.id === PY_TRACK[2].id && $('editor').classList.contains('pyl');
    // what was typed is still there when the lesson is opened again
    setTab('python'); CC_PY.type('for i in range(5):\n    robot.chop()\n    # my note\n    robot.move()'); await wait(300);
    mgExit(false); pyTrackEnter(2); setTab('python'); await wait(300);
    o.kept = /# my note/.test($('pyEdit').value);
    mgExit(false);
    return o;
  });
  ck('a solve is recorded, earns XP, and offers the next lesson', TRACK.first.rec && TRACK.first.xp &&
    TRACK.first.card && /Lesson 1 of 8/.test(TRACK.first.card.kick) && /Next lesson/.test(TRACK.first.card.cta), TRACK.first);
  ck('one lesson pays no coins; "Not now" leaves the board as it is', TRACK.coinsAfterOne === 0 && TRACK.stays, TRACK);
  ck('the last lesson completes the track and pays 400 🪙 once', TRACK.end.all && TRACK.end.coins === 400 &&
    /PYTHON TRACK COMPLETE/.test(TRACK.end.card.kick) && TRACK.again.coins === 0 && !/COMPLETE/.test(TRACK.again.card.kick), TRACK);
  ck('after the last lesson, the one still to do is next', /Left and Right/.test(TRACK.gap || ''), TRACK.gap);
  ck('Play has a 🐍 Python tile with its count', TRACK.tile === 'Python|1/8', TRACK.tile);
  ck('its page is the track: one card, eight lessons, the next one lit, nothing else',
    /* no section title at all: a page that is one list does not title it
       again under its own name (v262, apple.css — as the Academy's) */
    /Python/.test(TRACK.title) && TRACK.card && TRACK.rows === 8 && TRACK.next === '1' && TRACK.others.length === 0, TRACK);
  ck('a lesson row opens that lesson, in Python', TRACK.opened, TRACK);
  ck('what the player typed is kept, notes and all', TRACK.kept, TRACK);
  ck('no uncaught exceptions', errs.length === 0, errs.slice(0, 3));
  await pg.close();

  // -------------------------------------------------------- 4. both languages
  console.log('▶ in both languages');
  const DATA = await (async () => {
    ({ pg, errs } = await open({ he: true }));
    return pg.evaluate(() => {
      const bad = [];
      const pair = (where, p) => {
        if (!Array.isArray(p) || p.length !== 2 || !p[0] || !p[1]) { bad.push(where + ': not two languages'); return; }
        const code = s => (s.match(/`[^`]*`/g) || []).sort().join('|');
        if (code(p[0]) !== code(p[1])) bad.push(where + ': the code differs between the languages');
        if ((p[0].split('`').length % 2) === 0) bad.push(where + ': an odd number of backticks');
        if (/[֐-׿]/.test(p[0])) bad.push(where + ': Hebrew in the English');
        if (/[A-Za-z]{2}/.test(p[1].replace(/`[^`]*`/g, '').replace(/Python/g, ''))) bad.push(where + ': English outside code in the Hebrew');
      };
      for (const t of PY_TRACK) {
        pair(t.id + '.intro', t.intro); pair(t.id + '.hint', t.hint);
        (t.teach || []).forEach((x, i) => pair(t.id + '.teach' + i, x.txt));
        (t.steps || []).forEach((x, i) => pair(t.id + '.step' + i, x));
      }
      return bad;
    });
  })();
  ck('every sentence is in both languages, with the same code in each', DATA.length === 0, DATA);

  await pg.evaluate(() => { pyTrackEnter(3); $('edMax').click(); });
  await wait(900);
  const HE = await pg.evaluate(() => {
    const L = $('mgLesson');
    const words = [];
    const w = document.createTreeWalker(L, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { if (n.parentElement.closest('code,pre')) continue;
      const t = n.nodeValue.replace(/Python/g, ''); if (/[A-Za-z]{3}/.test(t)) words.push(t.trim()); }
    const pre = L.querySelector('pre.ls-code');
    const li = L.querySelector('.ls-steps li span:last-child');
    return { words, he: /[֐-׿]/.test(L.innerText), code: [...L.querySelectorAll('pre.ls-code')].map(p => p.textContent),
      preDir: pre && getComputedStyle(pre).direction, liDir: li && getComputedStyle(li).direction,
      goal: $('mgGoal').innerText, badge: (L.querySelector('.ls-badge') || {}).textContent };
  });
  ck('the lesson card is Hebrew, with no English outside the code', HE.he && HE.words.length === 0, HE);
  ck('the code in it is left as code, left to right, in a right-to-left card',
    HE.code[0] === 'robot.build()' && HE.preDir === 'ltr' && HE.liDir === 'rtl', HE);
  ck('the goal and the badge are Hebrew too', /[֐-׿]/.test(HE.goal) && /שיעור 4 מתוך 8/.test(HE.badge), HE);
  await pg.evaluate(() => { setTab('python'); CC_PY.type('# x\n'); });
  await wait(400);
  const HH = await pg.evaluate(() => ({ t: $('pyHint').innerText.replace(/\s+/g, ' '),
    code: [...$('pyHint').querySelectorAll('.ph-les code')].map(c => c.textContent) }));
  ck('the hint over the empty editor is Hebrew, with its code as code',
    /[֐-׿]/.test(HH.t) && HH.code.join() === 'for i in range(6):' && !/[A-Za-z]{3}/.test(HH.t.replace(/for i in range\(6\):/, '')), HH);
  ck('no uncaught exceptions in Hebrew', errs.length === 0, errs.slice(0, 3));

  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
