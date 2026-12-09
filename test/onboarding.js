/* A new player always knows the next tap (js/game/tutorial.js).
   Testers did not know where to start: lesson 1 opened on the Board, the
   ⬆️ Move it asked for was on the Blocks tab, and nothing pointed at it; and
   after the Academy the world's own three-step coach never started, because
   it was only ever started at boot for a RETURNING player.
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
    await pg.selectOption('#ageMonth', '6');
    await pg.selectOption('#ageYear', String(new Date().getFullYear() - 10));
    await pg.click('#ageGo'); await wait(400);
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
        line: $('mgGoal').innerText.trim(), lineWords: words($('mgGoal').innerText),
        intro: (document.querySelector('#mgLesson .ls-intro') || {}).textContent || '',
        splashChips: !!document.querySelector('#splash .feats'),
        tag: words(document.querySelector('#splash .tag').innerText)
      };
    });
    ck(`${LANG}: every basic lesson says its goal in 10 words or fewer`,
      T.briefs.length === 6 && T.briefs.every(n => n > 0 && n <= 10), T.briefs);
    ck(`${LANG}: and every lesson's 🚩 still has its cell`, T.goalsAreCells, T);
    ck(`${LANG}: lesson 1 shows the short line, in the player's language`,
      T.lineWords <= 10 && (LANG === 'en' ? /robot/.test(T.line) : !/[A-Za-z]/.test(T.line)), T.line);
    ck(`${LANG}: the full explanation opens "How do I do this?"`, T.intro.split(/\s+/).length > 12, T.intro);
    ck(`${LANG}: the splash is one short line and no chips`, !T.splashChips && T.tag <= 6, T);

    console.log('  lesson 1, the moment it opens');
    const s1 = await look();
    ck(`${LANG}: lesson 1 opens on the board, goal first`, s1.lesson === 't_move' && s1.tab === 'board', s1);
    ck(`${LANG}: and the Blocks tab is pointed at straight away`,
      s1.shown && s1.on.length === 1 && s1.on[0] === 'tab:blocks', s1);
    ck(`${LANG}: the bubble says so in the player's language`,
      LANG === 'en' ? /Blocks/.test(s1.text) : (!s1.latin && /בלוקים/.test(s1.text)), s1);
    ck(`${LANG}: it never covers the board, and takes no taps`, !s1.overBoard && s1.taps === 'none', s1);
    ck(`${LANG}: the pulse is finite — three times, then still`, s1.iter === '3', s1);

    await pg.click('#tabs button[data-tab="blocks"]'); await wait(1300);
    const E = await pg.evaluate(() => [...document.querySelectorAll('#programEl .empty > div')].map(d => d.innerText.trim()));
    ck(`${LANG}: an empty lesson-1 program is one line, and says nothing of 🔁`,
      E.length === 1 && !/Repeat|חזור/.test(E.join(' ')), E);
    const s2 = await look();
    ck(`${LANG}: on Blocks, the block to tap is pointed at`,
      s2.shown && s2.on.length === 1 && /^block:/.test(s2.on[0]), s2);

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
    ck(`${LANG}: ▶ with no program points at Blocks straight away`,
      s6.shown && s6.on[0] === 'tab:blocks', s6);
    await pg.mouse.click(5, 300); await wait(7800);
    const s7 = await look();
    ck(`${LANG}: and after a long enough pause, it comes back`, s7.shown && s7.on[0] === 'tab:blocks', s7);

    console.log('  never during a run, never over another page');
    await pg.click('#tabs button[data-tab="blocks"]'); await wait(300);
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
    await pg.click('#codeBtn'); await wait(900);
    const w2 = await pg.evaluate(() => ({ step: tut.step, text: $('coach').innerText.replace(/\s+/g, ' ').trim(),
      pulse: [...document.querySelectorAll('.tut-pulse')].map(e => e.dataset.t || e.id) }));
    ck(`${LANG}: step 2 names the journey's own blocks — Walk To, then Chop`,
      w2.step === 2 && (LANG === 'en' ? /Walk To.*Chop/.test(w2.text) : /לך אל.*כרות/.test(w2.text)) && w2.pulse.length === 1, w2);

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
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
