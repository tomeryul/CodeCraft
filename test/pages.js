/* Fewer pages, one stack, and Back to where you were
   (.claude/skills/game-app-design §2; docs/ux-roadmap.md topic 4).
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/pages.js */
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
  await pg.goto(APP); await wait(1100);
  await pg.selectOption('#ageMonth', '6');
  await pg.selectOption('#ageYear', String(new Date().getFullYear() - 30));
  await pg.click('#ageGo'); await wait(400);
  await pg.evaluate(() => $('playBtn').click()); await wait(1600);
  /* v253: every mode a village building opens (power.js) is open here, and the bar full — this suite is about those modes, not the gate */
  await pg.evaluate(() => { window.powerModeOpen = () => true; powerGive(89); });

  const R = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
    const shown = e => !!e && !!e.offsetParent;
    HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false); navHome(); await w(300);

    hubOpen(); await w(200); hubPage('mine'); await w(300);
    // only your own towers — and ONE card that starts a level (design-audit stage 5)
    out.mine = [...document.querySelectorAll('#projList .t3sec:not(.cy-sec) .t3card')].filter(shown)
      .map(c => c.classList.contains('mine'));
    out.creates = [...document.querySelectorAll('#projList .pnew,#projList .t3new')].filter(shown).length;
    out.mineHead = shown(document.querySelector('#projList .t3sec:not(.cy-sec) .t3head'));
    hubPage('tower'); await w(300);
    out.tower = [...document.querySelectorAll('#projList .t3sec:not(.cy-sec) .t3card')].filter(shown).length;

    hubPage('academy'); await w(300);
    out.lessons = [...document.querySelectorAll('#projList .acad-lesson')].filter(shown).length;
    out.lessonsTotal = TUTS.length;
    document.querySelector('#projList .acad-lesson[data-lesson="3"]').click(); await w(500);
    out.opened = !!mgState && mgState.proj.id === TUTS[3].id;
    if (mgState) mgExit(false); navHome(); await w(300);

    openShop(); await w(300); navHome(); await w(300);
    out.shopAfterHome = $('shopWrap').classList.contains('open');

    hubOpen(); await w(200); hubPage('puzzles'); await w(300);
    const pl = $('projList'); pl.scrollTop = 400; await w(100); out.scrolled = pl.scrollTop;
    packEnter(PUZZLE_PACKS[3], 0); await w(600);
    navBack(); await w(600);
    out.backPage = $('projects').dataset.page; out.backScroll = $('projList').scrollTop;
    hubOpen(); await w(200); hubPage('builds'); await w(300);
    out.freshPage = $('projList').scrollTop;
    navHome(); await w(300);
    return out;
  });
  ck('My Challenges holds only your own towers and the one card to make a level',
    R.mine.every(Boolean) && R.creates === 1 && R.mineHead === false, R);
  ck('the built-in Tower levels live on the Tower page', R.tower >= 6, R);
  ck('the Academy page lists every lesson as a row of its own', R.lessons === R.lessonsTotal, R);
  ck('and a row opens its lesson', R.opened === true, R);
  ck('going home closes the shop too', R.shopAfterHome === false, R);
  ck('Back from a level lands on its page, scrolled where it was',
    R.backPage === 'puzzles' && Math.abs(R.backScroll - R.scrolled) <= 2, R);
  ck('while a page opened from the menu starts at the top', R.freshPage === 0, R);

  console.log('▶ what a page says is true, and a child can act on it');
  const P = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
    HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false); navHome(); await w(300);
    /* a lesson is one screen now (academy.js): "How do I do this?" is the
       robot's ? beside what it says, and the card takes the program's place */
    academyEnter(0); await w(700);
    const q = $('mgSayHelp'), qr = q.getBoundingClientRect();
    out.peek = !!q.offsetParent && /How do I do this/.test(q.getAttribute('aria-label')) && qr.height >= 44 && qr.width >= 44;
    out.badgeOnly = !!$('lsPeek') && !!$('lsPeek').offsetParent;
    q.click(); await w(500);
    out.opensFull = $('editor').classList.contains('max') && !$('blocksTab').offsetParent;
    out.cardAtFull = !!document.querySelector('#mgLesson .ls-steps').offsetParent;
    mgExit(false); navHome(); await w(300);
    // no internet: words a child understands, not the browser's
    const f = window.fetch; window.fetch = () => Promise.reject(new TypeError('Failed to fetch'));
    const ready = window.sbReady; window.sbReady = () => true;
    // on the Community page — the one place its list is built now (projWant)
    hubPage('community'); await w(300);
    await loadCommunity();
    out.offline = $('ccList').textContent;
    window.fetch = f; window.sbReady = ready;
    return out;
  });
  ck('a lesson says "How do I do this?" with a ? beside the robot\'s words, big enough to tap', P.peek === true && P.badgeOnly === false, P);
  ck('tapping it shows the whole lesson where the program was', P.opensFull && P.cardAtFull, P);
  ck('with no internet, Community says so in words — not "Failed to fetch"',
    /internet/.test(P.offline) && /try again/.test(P.offline) && !/Failed to fetch/.test(P.offline), P.offline);

  console.log('▶ design audit, stage 1 — the five bugs');
  const B = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
    const home = async () => { document.querySelectorAll('#ccCele').forEach(e => e.remove());
      HELD.length = 0; clearTimeout(heldT); heldT = 0; if (mgState) mgExit(false); navHome(); await w(400);
      if ($('editor').classList.contains('max')) { $('edMax').click(); await w(500); } };
    await home();
    // 1. going home closes the delete-account page too
    const ready = window.sbReady; window.sbReady = () => true; sbUser = { uid: 'u1', email: 'kid@example.com' };
    openDeleteAccount(); await w(300);
    out.delOpen = $('delacc').classList.contains('open');
    navHome(); await w(300);
    out.delAfterHome = $('delacc').classList.contains('open');
    window.sbReady = ready; sbUser = null;
    // 2. news that arrived in the world leaves when a page opens; a reply to the player stays
    await home(); $('toasts').innerHTML = '';
    worldNews('📣 news in the world', true); toast('👍 your own tap');
    out.newsShown = !!document.querySelector('#toasts .toast.news');
    hubOpen(); await w(250);
    out.newsAfter = !!document.querySelector('#toasts .toast.news');
    out.replyAfter = [...$('toasts').children].some(t => /your own tap/.test(t.textContent));
    // 3. a level's title fits, and its number is on the line under it
    await home(); packEnter(PUZZLE_PACKS[1], 0); await w(700);
    $('edMax').click(); await w(700);
    const ti = $('v5EdTitle');
    out.title = ti.textContent; out.sub = $('v5EdSub').textContent;
    out.desk = ($('lvCount') || {}).textContent || '';
    out.fits = ti.scrollWidth <= ti.clientWidth + 1;
    $('edMax').click(); await w(600);
    // 4. at half height a cut-off area fades at its edge, and stops fading at the end
    /* The level's own board and strip fit the tab now (the fit counts every
       margin), so nothing fades on an untouched level; the fade is checked
       with something really below the fold. */
    await home(); t3Enter(TOWER_LEVELS[1]); await w(1000);
    const bt = $('boardTab');
    out.wholeNoFade = !bt.classList.contains('fade-b');
    const more = document.createElement('div'); more.style.height = '240px'; $('mgRead').appendChild(more); await w(300);
    out.over = bt.scrollHeight > bt.clientHeight + 4;
    out.faded = bt.classList.contains('fade-b');
    bt.scrollTop = bt.scrollHeight; await w(200);
    out.fadedAtEnd = bt.classList.contains('fade-b');
    more.remove();
    // 5. finishing a journey step says what was done; the bar says what is next
    await home(); $('toasts').innerHTML = '';
    /* (graduating is cheered once, by the Academy's own card, since v256:
       the step after it is the first the journey cheers itself) */
    const st = journeyState(); st.claimed.academy = 1;
    const first = JOURNEY.find(j => !st.claimed[j.id]);
    const was = first.done; first.done = () => true;
    journeyCheck(); await w(300);
    first.done = was;
    out.stepToast = [...$('toasts').children].map(t => t.textContent).join(' | ');
    out.bar = $('journey').textContent;
    await home();
    return out;
  });
  ck('going home closes the delete-account page', B.delOpen && B.delAfterHome === false, B);
  ck('world news leaves when a page opens over it', B.newsShown && B.newsAfter === false, B);
  ck('while a reply to the player\'s own tap stays', B.replyAfter === true, B);
  ck('a level\'s name fits its header at full height', B.fits === true && !/Level/.test(B.title), B);
  /* the block count is the desk's ("0 / 12 blocks", v259); the header said
     it again until v263 */
  ck('and the level number sits on the line under it, the block count on the desk once', /Level 1\/4/.test(B.sub) && !/\d\s*\/\s*\d+\s*$/.test(B.sub.replace(/Level 1\/4/, '')) && /0\s*\/\s*\d/.test(B.desk), B);
  ck('a level whose board and strip fit its tab does not fade', B.wholeNoFade === true, B);
  ck('a board tab with more below fades at its edge, not in the middle of a line', B.over && B.faded, B);
  ck('scrolled to the end, the fade goes', B.fadedAtEnd === false, B);
  ck('a finished journey step says what was done, not what is next (the bar shows that)',
    B.stepToast.trim().length > 0 && !/Next/.test(B.stepToast) && B.bar.length > 0, B);

  /* Every list of levels glows on the next one to play. Puzzles, Builds and
     the Academy did; Tower and Cyber, which draw their own cards, did not. */
  const HOT = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)); const out = {};
    /* the Island Path starts after the Academy's six basics */
    player.academy = player.academy || {}; TUTS.slice(0, ACADEMY_CORE).forEach(t => player.academy[t.id] = 1);
    for (const p of ['puzzles', 'builds', 'tower', 'cyber']) {
      navHome(); hubOpen(); hubPage(p); await w(400);
      /* the Island Path (v254) is a road: its next stop is the one glowing */
      if (p === 'puzzles') { out[p] = [...document.querySelectorAll('#projList .isl-stop.now')].filter(c => c.offsetParent).length; continue; }
      const vis = [...document.querySelectorAll('#projList .pcard')].filter(c => c.offsetParent);
      out[p] = vis.filter(c => c.classList.contains('hot')).length;
    }
    navHome(); return out;
  });
  ck('every list of levels marks exactly one as the next to play',
     Object.values(HOT).every(n => n === 1), HOT);

  ck('no uncaught exceptions', errs.length === 0, errs.slice(0, 3));
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
