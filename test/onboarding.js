/* A new player always knows the next tap (js/game/tutorial.js).
   Testers did not know where to start: lesson 1 opened on the Board, the
   ⬆️ Move it asked for was on the Blocks tab, and nothing pointed at it; and
   after the Academy the world's own three-step coach never started, because
   it was only ever started at boot for a RETURNING player.
   Since v252 a lesson is one screen (academy.js): the board, the robot
   saying what to do, the program and the blocks together, no tabs — and
   the game opens in the device's language, with a switch on the gate.
   Played with real taps, in English and in Hebrew.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/onboarding.js */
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
  for (const LANG of ['en', 'he']) {
    console.log(`▶ ${LANG}`);
    const pg = await b.newPage({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true });
    const errs = [];
    pg.on('pageerror', e => errs.push(String(e)));
    if (LANG === 'he') await pg.addInitScript(() => { try { localStorage.setItem('codecraft_lang', 'he'); } catch (_) {} });
    await pg.goto(APP); await wait(1100);
    await pg.click('#playBtn'); await wait(2400);

    /* what the nudge is doing right now */
    const look = () => pg.evaluate(() => {
      const n = $('nudge'), on = [...document.querySelectorAll('.nudge-on')];
      const nb = n.getBoundingClientRect(), cv = $('mgCanvas') ? $('mgCanvas').getBoundingClientRect() : null;
      const tab = (document.querySelector('#tabs button.on') || {}).dataset;
      return {
        shown: n.classList.contains('show'), text: n.innerText.replace(/\s+/g, ' ').trim(),
        on: on.map(e => e.id || (e.dataset.tab ? 'tab:' + e.dataset.tab : e.dataset.t ? 'block:' + e.dataset.t : e.className)),
        iter: on[0] ? getComputedStyle(on[0]).animationIterationCount : null,
        taps: getComputedStyle(n).pointerEvents,
        overBoard: !!(cv && n.classList.contains('show') && cv.width > 0 &&
          nb.left < cv.right && nb.right > cv.left && nb.top < cv.bottom && nb.bottom > cv.top),
        latin: /[A-Za-z]/.test(n.innerText), lesson: mgState && mgState.proj.id, tab: tab && tab.tab
      };
    });

    console.log('  less to read');
    const T = await pg.evaluate(() => {
      const words = t => (t || '').trim().split(/\s+/).filter(w => /[A-Za-z\u0590-\u05FF0-9]/.test(w)).length;
      const lesson = TUTS.slice(0, ACADEMY_CORE);
      return {
        briefs: lesson.map(t => words(t.brief)),
        /* the 🚩's cell is goal; a text under the same key once replaced it,
           and lesson 1 could not be won */
        goalsAreCells: TUTS.every(t => !t.goal || (Array.isArray(t.goal) && t.goal.length === 2)),
        line: $('mgSayMain').innerText.trim(), lineWords: words($('mgSayMain').innerText),
        says: lesson.map(t => ACAD_SAY[t.id] ? [words(ACAD_SAY[t.id][0]), words(ACAD_SAY[t.id][1])] : null),
        intro: (document.querySelector('#mgLesson .ls-intro') || {}).textContent || '',
        splashChips: !!document.querySelector('#splash .feats'),
        tag: words(document.querySelector('#splash .tag').innerText)
      };
    });
    ck(`${LANG}: every basic lesson says its goal in 10 words or fewer`,
      T.briefs.length === 6 && T.briefs.every(n => n > 0 && n <= 10), T.briefs);
    ck(`${LANG}: and every lesson's 🚩 still has its cell`, T.goalsAreCells, T);
    ck(`${LANG}: the robot says every basic lesson in a line of 10 words, and 16 under it`,
      T.says.every(x => x && x[0] > 0 && x[0] <= 10 && x[1] <= 16), T.says);
    ck(`${LANG}: lesson 1 opens with Robo's hello, in the player's language`,
      T.lineWords <= 10 && (LANG === 'en' ? /Robo/.test(T.line) : (!/[A-Za-z]/.test(T.line) && /רובו/.test(T.line))), T.line);
    ck(`${LANG}: the full explanation opens "How do I do this?"`, T.intro.split(/\s+/).length > 12, T.intro);
    ck(`${LANG}: the splash is one short line and no chips`, !T.splashChips && T.tag <= 6, T);

    console.log('  lesson 1, the moment it opens');
    const s1 = await look();
    ck(`${LANG}: lesson 1 opens, with the board drawn`, s1.lesson === 't_move' && s1.tab === 'board', s1);
    const one = await pg.evaluate(() => {
      const vis = el => { if (!el) return false; const r = el.getBoundingClientRect(), c = getComputedStyle(el);
        return c.display !== 'none' && c.visibility !== 'hidden' && r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; };
      return { board: vis($('mgCanvas')), say: vis($('mgSay')), block: vis(document.querySelector('#palette .pblk')),
        run: vis($('runBtn')), tabs: getComputedStyle($('tabs')).display, step: vis($('mgStepBtn')), speed: vis($('mgSpeedBtn')),
        top: getComputedStyle($('topbar')).visibility, size: vis($('edMax')) };
    });
    ck(`${LANG}: one screen — the board, the robot's words, the blocks and ▶ all in view`,
      one.board && one.say && one.block && one.run && one.tabs === 'none', one);
    ck(`${LANG}: lesson 1 has no Step, no speed and no size to choose`, !one.step && !one.speed && !one.size, one);
    ck(`${LANG}: and the world's coins, bag and battery wait for the world`, one.top === 'hidden', one);
    ck(`${LANG}: the block to tap is pointed at straight away`,
      s1.shown && s1.on.length === 1 && /^block:/.test(s1.on[0]), s1);
    ck(`${LANG}: the pointer says so in the player's language`,
      LANG === 'en' ? /block/.test(s1.text) : (!s1.latin && /בלוק/.test(s1.text)), s1);
    ck(`${LANG}: it never covers the board, and takes no taps`, !s1.overBoard && s1.taps === 'none', s1);
    ck(`${LANG}: the pulse is finite — three times, then still`, s1.iter === '3', s1);

    const E = await pg.evaluate(() => [...document.querySelectorAll('#programEl .empty > div')].filter(d => d.offsetParent).map(d => d.innerText.trim()));
    ck(`${LANG}: an empty lesson-1 program is one line, and says nothing of 🔁`,
      E.length === 1 && !/Repeat|חזור/.test(E.join(' ')), E);

    await pg.click('#palette .pblk[data-t="move"]'); await wait(250);
    const s3 = await look();
    ck(`${LANG}: a tap takes the pointer away`, !s3.shown && s3.on.length === 0, s3);
    await wait(2000);
    const s3b = await look();
    ck(`${LANG}: and a player who is adding blocks is not rushed to ▶`, !s3b.shown, s3b);
    await wait(5500);
    const s4 = await look();
    ck(`${LANG}: a player who stops is shown ▶ Run`,
      s4.shown && s4.on[0] === 'runBtn' && (LANG === 'en' ? /Run/.test(s4.text) : !s4.latin), s4);

    console.log('  lesson 3: only once the player has stopped');
    await pg.evaluate(() => { mgExit(false); academyEnter(2); }); await wait(1500);
    const s5 = await look();
    ck(`${LANG}: past the first two lessons nothing points at once`, s5.lesson === 't_chop' && !s5.shown, s5);
    await pg.click('#runBtn'); await wait(500);
    const s6 = await look();
    ck(`${LANG}: ▶ with no program points at a block straight away`,
      s6.shown && /^block:/.test(s6.on[0] || ''), s6);
    await pg.mouse.click(5, 300); await wait(7800);
    const s7 = await look();
    ck(`${LANG}: and after a long enough pause, it comes back`, s7.shown && /^block:/.test(s7.on[0] || ''), s7);

    console.log('  never during a run, never over another page');
    await pg.click('#palette .pblk[data-t="move"]'); await wait(200);
    await pg.click('#runBtn'); await wait(400);
    const s8 = await look();
    ck(`${LANG}: nothing points while the program runs`, !s8.shown && s8.on.length === 0, s8);
    await pg.evaluate(() => { mgExit(false); navHome(); }); await wait(600);
    const s9 = await look();
    ck(`${LANG}: and nothing is left behind in the world`, !s9.shown && s9.on.length === 0, s9);

    console.log('  the world, the first time, after the Academy');
    await pg.evaluate(() => {
      TUTS.slice(0, ACADEMY_CORE).forEach(t => player.academy[t.id] = true);
      tut.done = false; tut.step = 0; academyEnter(ACADEMY_CORE - 1);
    }); await wait(800);
    await pg.evaluate(() => academyExitToWorld()); await wait(1500);
    const w1 = await pg.evaluate(() => ({
      step: tut.step, shown: $('coach').classList.contains('show'),
      text: $('coach').innerText.replace(/\s+/g, ' ').trim(),
      journey: getComputedStyle($('journey')).visibility,
      pulse: [...document.querySelectorAll('.tut-pulse')].map(e => e.id)
    }));
    ck(`${LANG}: a graduate meets the world's coach`, w1.step === 1 && w1.shown && w1.pulse[0] === 'codeBtn', w1);
    ck(`${LANG}: one instruction at a time — the journey card waits`, w1.journey === 'hidden', w1);
    if (LANG === 'he') ck(`he: the coach is all Hebrew`, !/[A-Za-z]/.test(w1.text), w1.text);
    /* v285: who looks round first. The line speaks over the world, and it lay
       on the tiles of Play, Create and Me */
    const seen = [];
    for (const t of ['play', 'create', 'me', 'world']) {
      await pg.click(`#tabbar .tb[data-tab="${t}"]`); await wait(500);
      seen.push(t + ':' + await pg.evaluate(() => getComputedStyle($('coach')).visibility));
    }
    ck(`${LANG}: a page covers it, and it is there again over the world`, seen.join() === 'play:hidden,create:hidden,me:hidden,world:visible', seen);
    await pg.click('#codeBtn'); await wait(900);
    /* v280: the coach is one line, and is done here. What to write stands in
       the editor until it is written (firststeps.js, test/first-world.js) */
    const w2 = await pg.evaluate(() => ({ coach: $('coach').classList.contains('show'), done: tut.done,
      text: $('fsGoal') && !$('fsGoal').hidden ? $('fsGoal').innerText.replace(/\s+/g, ' ').trim() : '',
      pulse: [...document.querySelectorAll('.fs-next, .tut-pulse')].map(e => e.id || e.dataset.t) }));
    ck(`${LANG}: then the editor says what to write — Walk To, then Chop — and points at ＋`,
      !w2.coach && w2.done && (LANG === 'en' ? /Walk To.*Chop/.test(w2.text) : /לך אל.*כרות/.test(w2.text)) &&
      w2.pulse.join() === 'wedAdd', w2);

    /* and nobody whose robots work is told that robots only move when you
       program them: it is done with the first program, coach up or not */
    const w3 = await pg.evaluate(() => {
      const o = {}, was = robots[0].program;
      tut.done = false; tut.step = 0; $('editor').classList.remove('open'); $('codeBtn').click(); o.byCode = tut.done;
      tut.done = false; robots[0].program = [{ t: 'chop' }]; reUid(robots[0].program); o.waits = tutWaits(); o.bySave = tut.done;
      tut.done = false; robots[0].program = []; o.empty = tutWaits();
      robots[0].program = was; return o;
    });
    ck(`${LANG}: and it is for somebody whose robots have no program yet`, w3.byCode && !w3.waits && w3.bySave && w3.empty, w3);

    console.log('  the world palette: what the first tasks need, the rest a tap away');
    await pg.evaluate(() => { tutSet(0); tut.done = true; });
    const P = await pg.evaluate(async () => {
      const w = ms => new Promise(r => setTimeout(r, ms));
      const read = () => ({
        basics: [...document.querySelectorAll('#palette .pcat:first-child .pblk[data-t]')].map(b => b.dataset.t).join(','),
        more: !!$('palMore'), locked: document.querySelectorAll('#palette .pcat.locked').length,
        lockmsg: document.querySelectorAll('#palette .lockmsg').length
      });
      player.palMore = false; R().program = []; renderPalette();
      const fresh = read();
      R().program = [newBlock('mine')]; renderPalette();
      const usesMine = read();
      R().program = []; renderPalette();
      return { fresh, usesMine };
    });
    ck(`${LANG}: Basics opens with the journey's four`, P.fresh.basics === 'goNear,collect,chop,drop' && P.fresh.more, P);
    ck(`${LANG}: and of the locked, only the next — one line`, P.fresh.locked === 1 && P.fresh.lockmsg === 1, P);
    ck(`${LANG}: a program that already uses a hidden block shows them all`,
      P.usesMine.basics.split(',').length === 9 && !P.usesMine.more, P);
    await pg.evaluate(() => { $('editor').classList.add('open'); setTab('blocks'); renderProgram(); });
    await wait(300);
    /* in the world the palette opens from ＋ (world-editor.js) */
    await pg.click('#wedAdd'); await wait(500);
    await pg.click('#palMore'); await wait(400);
    const P2 = await pg.evaluate(() => { renderPalette();
      return { n: document.querySelectorAll('#palette .pcat:first-child .pblk[data-t]').length, more: !!$('palMore'),
        kept: player.palMore === true }; });
    ck(`${LANG}: ➕ More blocks opens the other five, and stays open`, P2.n === 9 && !P2.more && P2.kept, P2);

    ck(`${LANG}: no uncaught exceptions`, errs.length === 0, errs.slice(0, 3));
    await pg.close();
  }
  /* ---------------- the robot answers a run ----------------
     A miss used to be a toast that was gone before a seven year old had read
     it. Now the robot says what happened, over the board, where the eyes
     are; the board does not move when it does; and the card at the end
     counts to the world (six), not to ten. */
  for (const LANG of ['en', 'he']) {
    console.log(`▶ ${LANG}: a lesson's robot`);
    const pg = await b.newPage({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true });
    const errs = [];
    pg.on('pageerror', e => errs.push(String(e)));
    if (LANG === 'he') await pg.addInitScript(() => { try { localStorage.setItem('codecraft_lang', 'he'); } catch (_) {} });
    await pg.addInitScript(() => {
      window.__toasts = [];
      new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes)
        if (n.nodeType === 1 && n.parentElement && n.parentElement.id === 'toasts') __toasts.push(n.textContent); })
        .observe(document, { childList: true, subtree: true });
    });
    await pg.goto(APP); await wait(1100);
    await pg.click('#playBtn'); await wait(2400);
    const size = () => pg.evaluate(() => { const r = $('mgCanvas').getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height) + '@' + Math.round(r.top); });
    const before = await size();
    for (let i = 0; i < 3; i++) { await pg.click('#palette .pblk[data-t="move"]'); await wait(200); }
    await pg.evaluate(() => { __toasts.length = 0; });
    await pg.click('#runBtn'); await wait(3800);
    const M = await pg.evaluate(() => ({ main: $('mgSayMain').innerText.trim(), sub: $('mgSaySub').innerText.trim(),
      miss: $('mgSay').classList.contains('miss'), toasts: __toasts.slice() }));
    ck(`${LANG}: three Moves of four — the robot says one more step`,
      M.miss && (LANG === 'en' ? /Almost! 1 more step/.test(M.main) : /כמעט! עוד צעד אחד/.test(M.main)), M);
    ck(`${LANG}: in the player's language, and says what to do next`,
      M.sub.length > 0 && (LANG === 'en' || !/[A-Za-z]/.test(M.main + M.sub)), M);
    ck(`${LANG}: and no toast says it a second time`, M.toasts.length === 0, M.toasts);
    const after = await size();
    ck(`${LANG}: the board did not move or change size`, before === after, [before, after]);

    /* facing away from the flag: the robot says to turn */
    await pg.evaluate(() => { academyEnter(1); }); await wait(900);
    for (let i = 0; i < 3; i++) { await pg.click('#palette .pblk[data-t="move"]'); await wait(150); }
    await pg.click('#runBtn'); await wait(3200);
    const T2 = await pg.evaluate(() => $('mgSay').textContent.replace(/\s+/g, ' ').trim());
    ck(`${LANG}: round the corner, it says where the flag is and asks to be turned`,
      LANG === 'en' ? /is on my right\..*Turn me right/.test(T2) : /מימין לי\..*תסובב אותי ימינה/.test(T2), T2);

    /* the win card counts to six, and draws the way to the world */
    await pg.evaluate(() => { academyEnter(0); }); await wait(900);
    for (let i = 0; i < 4; i++) { await pg.click('#palette .pblk[data-t="move"]'); await wait(150); }
    await pg.click('#runBtn'); await wait(4500);
    const W = await pg.evaluate(() => { const c = $('ccCele'); return c ? { text: c.innerText.replace(/\s+/g, ' '),
      dots: c.querySelectorAll('.acad-path i').length, lit: c.querySelectorAll('.acad-path i.on').length } : null; });
    ck(`${LANG}: the card says lesson 1 of 6`,
      W && (LANG === 'en' ? /Lesson 1 of 6/i.test(W.text) : /שיעור 1 מתוך 6/.test(W.text)), W);
    ck(`${LANG}: and six dots to the world, one lit`, W && W.dots === 6 && W.lit === 1, W);
    ck(`${LANG}: no uncaught exceptions`, errs.length === 0, errs.slice(0, 3));
    await pg.close();
  }

  /* ---------------- the lesson's size ----------------
     A lesson is the whole screen whatever size the player keeps the code
     sheet at, and leaving hands their size back. With the tabs gone, ↺ and
     ▶ are the last row, so they clear an iPhone's home indicator. */
  console.log('▶ the lesson\'s size');
  {
    const pg = await b.newPage({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true });
    await pg.goto(APP); await wait(1100);
    await pg.click('#playBtn'); await wait(2400);
    await pg.addStyleTag({ content: ':root{--sab:34px !important;}' });
    const Z = await pg.evaluate(async () => {
      const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
      if (mgState) mgExit(false); navHome(); await w(300);
      $('editor').classList.add('open'); await w(200);
      if ($('editor').classList.contains('max')) $('edMax').click();
      await w(400); $('editor').classList.remove('open'); await w(300);
      out.chose = sheetFull;
      academyEnter(0); await w(800);
      const ed = $('editor'), e = ed.getBoundingClientRect(), bar = $('actionBar').getBoundingClientRect();
      out.full = ed.classList.contains('max');
      out.barLast = Math.abs(e.bottom - bar.bottom) < 2;
      out.barPad = parseFloat(getComputedStyle($('actionBar')).paddingBottom);
      out.runAbove = $('runBtn').getBoundingClientRect().bottom <= e.bottom - 34;
      mgExit(false); await w(700);
      out.after = $('editor').classList.contains('max');
      return out;
    });
    ck('a lesson is the whole screen even when the code sheet is kept at half', Z.chose === false && Z.full === true, Z);
    ck('and leaving it gives the half back', Z.after === false, Z);
    ck('↺ and ▶ are the last row, clear of the home indicator', Z.barLast && Z.barPad >= 34 && Z.runAbove, Z);
    await pg.close();
  }

  /* ---------------- the language ----------------
     It opened in English on every phone, so a child on a Hebrew iPhone met
     words they may not read. The device's own language now decides, until the
     player taps the switch on the first screen. */
  console.log('▶ the language');
  for (const [loc, want] of [['he-IL', 'he'], ['en-US', 'en'], ['fr-FR', 'en']]) {
    const pg = await b.newPage({ viewport: { width: 393, height: 852 }, locale: loc });
    await pg.goto(APP); await wait(1100);
    const L = await pg.evaluate(() => ({ lang, html: document.documentElement.lang, stored: localStorage.getItem('codecraft_lang'),
      h: document.querySelector('#splash .tag').innerText, pick: getComputedStyle($('langPick')).display,
      pressed: (document.querySelector('#langPick [aria-pressed="true"]') || {}).dataset }));
    ck(`a ${loc} device opens in ${want}, and nothing is stored for it`,
      L.lang === want && L.stored === null && (want === 'he' ? /רובוטים/.test(L.h) : /robots/.test(L.h)), L);
    ck(`${loc}: the switch is on the first screen, showing ${want}`, L.pick !== 'none' && L.pressed && L.pressed.l === want, L);
    if (loc === 'he-IL') {
      await pg.click('#langPick [data-l="en"]'); await wait(1500);
      const E = await pg.evaluate(() => ({ lang, stored: localStorage.getItem('codecraft_lang'), h: document.querySelector('#splash .tag').innerText }));
      ck('a tap on English is remembered, and the first screen is in English', E.lang === 'en' && E.stored === 'en' && /robots/.test(E.h), E);
      await pg.click('#langPick [data-l="he"]'); await wait(600);
      const H = await pg.evaluate(() => ({ lang, stored: localStorage.getItem('codecraft_lang'), h: document.querySelector('#splash .tag').innerText }));
      ck('and a tap on עברית turns it Hebrew in place', H.lang === 'he' && H.stored === 'he' && /רובוטים/.test(H.h), H);
      await wait(400);
      await pg.click('#playBtn'); await wait(1200);
      ck('the switch goes with the splash', await pg.evaluate(() => getComputedStyle($('langPick')).display) === 'none');
    }
    await pg.close();
  }

  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
