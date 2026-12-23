/* Performance: draw only what can be seen, never resize a canvas per
   frame, no DOM churn at idle (.claude/skills/game-app-design §9;
   docs/ux-roadmap.md topic 6).
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/perf.js */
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
  /* The splash robot (boot.js, splashBot) is drawn only while it can be
     seen. Its first guard asked the age gate for offsetParent, which is
     null for anything position:fixed — so it never saw the gate and drew
     the robot 60 times a second underneath it. Counted at the rig, for the
     splash's own canvas only. */
  const splashDraws = ms => pg.evaluate(async ms => {
    let n = 0; const o = CC_RIG.drawStill;
    CC_RIG.drawStill = function (g) { if (g && g.canvas && g.canvas.id === 'splashBot') n++; return o.apply(this, arguments); };
    await new Promise(r => setTimeout(r, ms)); CC_RIG.drawStill = o; return n;
  }, ms);
  console.log('▶ the splash robot is drawn only where it can be seen');
  /* the question comes on the first screen only to whoever is signed in from
     before there was one (agegate.js) */
  await pg.evaluate(() => ageGateShow(() => {})); await wait(400);
  const SB = { underGate: await splashDraws(600) };
  await pg.evaluate(() => { $('agegate').classList.remove('open'); ageSet(true); }); await wait(400);
  SB.onSplash = await splashDraws(600);
  await pg.evaluate(() => $('playBtn').click()); await wait(1600);
  SB.afterPlay = await splashDraws(600);
  ck('not drawn under the age gate', SB.underGate === 0, SB);
  ck('drawn, every frame, on the splash itself', SB.onSplash > 20, SB);
  ck('and never again once the splash is gone', SB.afterPlay === 0, SB);
  await pg.evaluate(() => {
    window.__home = async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      HELD.length = 0; clearTimeout(heldT); heldT = 0;
      document.querySelectorAll('#ccCele').forEach(e => e.remove());
      if (mgState) mgExit(false); navHome(); await wait(500);
      if ($('editor').classList.contains('max')) $('edMax').click();
      await wait(400);
    };
    /* what changed in the page, and how often the world was painted, over ms */
    window.__watch = async ms => {
      const by = {}; let draws = 0, boards = 0;
      const mo = new MutationObserver(l => { for (const m of l) {
        const t = m.target.nodeType === 1 ? m.target : m.target.parentElement;
        const k = m.type + ':' + (t ? t.id || t.className || t.tagName : '?') + (m.attributeName ? '[' + m.attributeName + ']' : '');
        by[k] = (by[k] || 0) + 1; } });
      mo.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
      const od = window.draw, om = window.mgDraw;
      window.draw = function () { draws++; return od.apply(this, arguments); };
      window.mgDraw = function () { boards++; return om.apply(this, arguments); };
      await new Promise(r => setTimeout(r, ms));
      mo.disconnect(); window.draw = od; window.mgDraw = om;
      return { draws, boards, by, total: Object.values(by).reduce((a, n) => a + n, 0) };
    };
  });

  console.log('▶ a board is drawn every frame, but its canvas is not resized every frame');
  const L = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    await __home();
    const out = {};
    for (const [k, go] of [['flat', () => packEnter(PUZZLE_PACKS[0], 0)], ['tower', () => t3Enter(TOWER_LEVELS[0])]]) {
      go(); await wait(900);
      const w = await __watch(1000);
      const canvasWrites = Object.entries(w.by).filter(([k2]) => /mgCanvas/.test(k2)).reduce((a, [, n]) => a + n, 0);
      // and it is still a picture: the middle of the board is not blank
      const cv = $('mgCanvas'), g = cv.getContext('2d');
      const px = g.getImageData(cv.width >> 1, cv.height >> 1, 1, 1).data;
      const w0 = cv.width;
      /* a level played on a flat board is one screen with no size to
         choose (v256, academy.js lvOne): what changes there is the room
         the board is given (a rotated phone, a smaller window) */
      const one = $('editor').classList.contains('acad'), bt = $('boardTab'), h0 = bt.style.getPropertyValue('--acad-h');
      const room = h => { bt.style.setProperty('--acad-h', h); if (window.mgFitReset) mgFitReset(); };
      if (one) room((parseFloat(h0) - 90) + 'px'); else $('edMax').click();
      await wait(700);
      out[k] = { boards: w.boards, canvasWrites, painted: px[3] > 0, resizes: cv.width !== w0, one };
      if (one) room(h0); else $('edMax').click();
      await wait(500);
      mgExit(false); await wait(300);
    }
    return out;
  });
  for (const k of ['flat', 'tower']) {
    ck(k + ': the board keeps animating', L[k].boards > 30, L[k]);
    ck(k + ': with no canvas size written while nothing changed size', L[k].canvasWrites === 0, L[k]);
    ck(k + ': and it is not blank', L[k].painted === true, L[k]);
    ck(k + ': when the sheet changes size, the canvas does follow', L[k].resizes === true, L[k]);
  }

  console.log('▶ the world is not painted where it cannot be seen');
  const W = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    await __home();
    const out = { world: (await __watch(600)).draws };
    hubOpen(); await wait(600);
    out.half = (await __watch(600)).draws;
    $('edMax').click(); await wait(700);
    out.full = (await __watch(600)).draws;
    navHome(); await wait(400);
    out.after = (await __watch(600)).draws;
    return out;
  });
  ck('in the world, it is drawn every frame', W.world > 20, W);
  ck('under a half sheet, where it shows, it still is', W.half > 20, W);
  ck('under a sheet at full height, it is not drawn at all', W.full === 0, W);
  ck('and it is drawn again as soon as the sheet is gone', W.after > 20, W);

  const D = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    hubOpen(); await wait(600);
    const covered = (await __watch(300)).draws;
    // a press on the sheet's header may be the start of a drag that shows the world
    document.querySelector('#hub .m-head').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 200 }));
    const pressed = (await __watch(200)).draws;
    await wait(900);
    /* a tap on a menu tile is not a drag: it used to buy half a second of
       world drawn under the opaque page, in its own transition's frames */
    document.querySelector('#hub .hub-tile').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 200 }));
    const tile = (await __watch(200)).draws;
    await __home();
    return { covered, pressed, tile };
  });
  ck('a press on a full sheet header (maybe a drag) brings the world back at once',
    D.covered === 0 && D.pressed > 5, D);
  ck('a tap on a menu tile does not draw the world under the page', D.tile === 0, D);

  console.log('▶ a tap on a menu tile');
  /* "Pressing a button is stuck": what a page change cost, and what kept
     costing under every page. */
  const T = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    // the splash, once gone, animates nothing
    out.splashAnims = document.getAnimations().filter(a => a.playState === 'running' &&
      a.effect && a.effect.target && $('splash').contains(a.effect.target)).length;
    out.splashHidden = getComputedStyle($('splash')).visibility === 'hidden';
    // a page builds its own band, not all seven
    hubOpen(); await wait(500);
    const tile = document.querySelector('#hub .hub-tile');
    hubPage('academy'); await wait(600);
    out.nodes = document.querySelectorAll('#projList *').length;
    out.others = !!document.querySelector('#projList .t3sec, #ccList');
    // Back: the menu is not rebuilt when nothing in it changed, and does not re-stagger in
    navBack(); await wait(40);
    out.sameTile = document.querySelector('#hub .hub-tile') === tile;
    out.stagger = document.getAnimations().filter(a => a.animationName === 'hubTileIn' && a.playState === 'running').length;
    // no frosted glass inside a page
    out.blur = [...document.querySelectorAll('.sheet .iconbtn')].filter(e =>
      (getComputedStyle(e).backdropFilter || 'none') !== 'none').length;
    await __home();
    return out;
  });
  ck('the splash, once gone, is gone: nothing in it still animates', T.splashAnims === 0 && T.splashHidden, T);
  ck('a menu page builds only its own band', T.others === false && T.nodes < 250, T);
  ck('Back to an unchanged menu reuses its tiles', T.sameTile === true, T);
  ck('...and they do not stagger in again', T.stagger === 0, T);
  ck('no header button inside a page blurs what is behind it', T.blur === 0, T);

  console.log('▶ nothing is rewritten at idle');
  const I = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    await __home();
    // an order on the clock: the ticker's timer ticks, the rest stands still
    player.fresh = false;   // a new game's market sleeps until graduation (first-session.js)
    totals.earned = Math.max(1, totals.earned);   // …and its button comes with the first coins (first-world.js)
    const m = marketReady();
    m.order = { need: { wood: 3 }, got: {}, reward: 10, until: now + 120000, at: now };
    renderMarket(); await wait(300);
    const w = await __watch(3000);
    const rebuilt = Object.entries(w.by).filter(([k]) => /^childList:(ticker|journey)$/.test(k));
    return { total: w.total, rebuilt, by: w.by, clock: !!document.querySelector('#ticker .tk-clk'),
      ticks: (w.by['childList:tk-clk'] || 0) > 0 };
  });
  ck('the market ticker and the journey bar are not rebuilt every second', I.rebuilt.length === 0, I.by);
  ck('while the order clock on it does tick', I.clock && I.ticks, I);
  ck('the world at idle writes a handful of text nodes a second, not markup', I.total <= 30, I.by);

  const V = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const r = R(); r.vars = { x: 3 };
    $('editor').classList.add('open'); updateExecHighlight();
    const w = await __watch(1200);
    const out = { varWrites: Object.entries(w.by).filter(([k]) => /varWatch/.test(k)).length, shown: $('varWatch').textContent };
    r.vars.x = 4; updateExecHighlight(); out.updated = $('varWatch').textContent;
    r.vars = {}; updateExecHighlight(); $('editor').classList.remove('open');
    await __home();
    return out;
  });
  ck('the variable watch is not rebuilt while its values stand still', V.varWrites === 0 && /x = 3/.test(V.shown), V);
  ck('and it is when a value changes', /x = 4/.test(V.updated), V);

  console.log('▶ a step of a run asks the stylesheets nothing new');
  /* A :has() that reads a style or a [hidden] is asked again each time one is
     written ANYWHERE under it, and a step writes a dozen. One that read a
     style and a dozen that read whether the function tabs are hidden made a
     step on a board cost seven times, then three and a half times, what it
     had (v286). A class put on where the thing is shown costs nothing. The
     world's own editor (#editor:not(.mg)) asks it of its first steps. */
  const asks = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'css')).filter(f => /\.css$/.test(f))) {
    const css = fs.readFileSync(path.join(ROOT, 'css', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of css.matchAll(/([^{}]*:has\([^{}]*)\{/g)) for (const sel of m[1].split(/,(?![^(]*\))/)) {
      if (/\[style/.test(sel.slice(sel.indexOf(':has('))) || (/:has\(.*\[hidden/.test(sel) && !/#editor:not\(\.mg\)/.test(sel)))
        asks.push(f + ': ' + sel.trim());
    }
  }
  ck('no :has() reads a style, and none on a board reads what is hidden', asks.length === 0, asks);

  ck('no uncaught exceptions', errs.length === 0, errs.slice(0, 3));
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
