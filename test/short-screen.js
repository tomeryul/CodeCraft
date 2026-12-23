/* v286: a short screen (academy.js acadSnug / lvFitDesk / lvSqueeze / lvOver,
   world-editor.js wedWatch, render.js camEye, css/academy.css "a short
   screen"). An iPhone's page is 844 tall in the app and 664 in its browser,
   where most players meet the game; in the app its notch and home bar take 81
   of the 844. Every suite ran at 390x844 with neither, and in the browser 36
   of 71 lessons and levels opened with blocks under the bottom edge.

   1. Every block a lesson or a level hands out is on screen as it opens, at
      the sizes phones really have. On an iPhone SE in its browser (375x553),
      where fifteen blocks and a board do not fit, from the first tap on.
   2. The board does not move: not on ▶, not when a run misses, whatever the
      words over it do.
   3. A miss with several inputs is said once, by the robot, in its bubble.
   4. Where a long palette leaves the program a slit, the words step aside
      while it is written, and are back with the whole board (on every phone
      since v288: test/code-room.js counts the rows). The 🐍 listing and a
      function's tabs share the screen, they do not lie on each other.
   5. The world: the robot a child is told to watch is in sight over the
      editor; ▶ gives it half the screen with ■ and the tabs standing still,
      and the program is back when it is written again.
   6. The strip of world over a level or a page does nothing. No light of the
      last board's robot hangs over the Tower.
   7. A wide window shows a page's places, four to a row, not one picture.
   8. A phone held sideways (v287; css/art.css "held sideways", early.js): on a
      page 340 tall the first screen had no ▶ Play and a lesson no block. It is
      asked to be turned from the first paint, in its own language; a tablet, a
      laptop and a phone being typed on are not. When it stands up again
      everything is where it was, and a tablet that is turned is as if it had
      been opened that way.
   Run: NODE_PATH=/opt/node22/lib/node_modules node test/short-screen.js */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const CHROME = process.env.CHROME_PATH || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const LAUNCH = fs.existsSync(CHROME) ? { executablePath: CHROME } : {};
const APP = 'file://' + path.join(ROOT, 'index.html');

let pass = 0, fail = 0;
const wait = ms => new Promise(r => setTimeout(r, ms));

/* size: "390x664", or "390x844+47+34" with the notch and the home bar */
async function open(b, size, { he = false, still = true, touch = true } = {}) {
  const [box, sat, sab] = size.split('+'), [w, h] = box.split('x').map(Number);
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch,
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
    const frame = () => new Promise(r => requestAnimationFrame(r));
    const box = id => { const r = $(id).getBoundingClientRect(); return [r.top, r.height]; };
    window.T = {
      frame,
      /* the lesson or level has stopped moving: a tenth of a second the same */
      async rest() {
        let last = '', same = 0;
        for (let i = 0; i < 90 && same < 6; i++) {
          await frame();
          const k = ['mgCanvas', 'blocksTab', 'palette', 'mgSay'].map(id => box(id).map(v => v.toFixed(1)).join()).join('|');
          if (k === last) same++; else { same = 0; last = k; }
        }
      },
      board() { return box('mgCanvas').map(Math.round); },
      /* blocks under the desk's edge, and what there is to see of the program */
      cut() {
        const bk = $('blocksTab').getBoundingClientRect(), end = Math.min(bk.bottom, $('actionBar').getBoundingClientRect().top);
        return [...$('palette').querySelectorAll('.pblk')].filter(e => e.offsetParent).filter(e => {
          const r = e.getBoundingClientRect(); return r.bottom > end + 1 || r.top < bk.top - 1; }).map(e => e.dataset.t);
      },
      well() {
        const w = $('programWrap').getBoundingClientRect(), end = Math.min($('blocksTab').getBoundingClientRect().bottom, $('actionBar').getBoundingClientRect().top);
        return Math.round(Math.max(0, Math.min(w.bottom, end) - w.top));
      },
      all() {
        const go = [];
        TUTS.forEach((t, i) => go.push(['lesson ' + (i + 1), () => academyEnter(i)]));
        for (const p of PUZZLE_PACKS) p.stages.forEach((s, i) => go.push([p.id + ' ' + (i + 1), () => packEnter(p, i)]));
        for (const p of PROJECTS) go.push(['build ' + p.id, () => mgEnter(p)]);
        TOWER_LEVELS.forEach((l, i) => go.push(['tower ' + (i + 1), () => t3Enter(l)]));
        CC_CYBER.levels.forEach((l, i) => go.push(['cyber ' + (i + 1), () => CC_CYBER.enter(l)]));
        for (let d = 0; d < 7; d++) go.push(['daily ' + d, () => mgEnter(dayLevel(20270103 + d))]);
        return go;
      },
      out() { if (mgState) mgExit(false); },
      over() {        // the Academy is behind this player, the world in front
        TUTS.slice(0, ACADEMY_CORE).forEach(t => player.academy[t.id] = 1);
        if (mgState) mgExit(false); navHome(); player.fresh = false;
        document.querySelectorAll('#ccCele').forEach(e => e.remove());
      }
    };
  });
  return pg;
}
const report = (title, lines) => {
  console.log(title);
  for (const [n, ok, d] of lines) { ok ? pass++ : fail++; console.log((ok ? '  ✅ ' : '  ❌ ') + n + (ok ? '' : ' — ' + JSON.stringify(d))); }
};
const tapOn = async (pg, sel) => {
  const p = await pg.evaluate(s => { const e = typeof s === 'string' ? document.querySelector(s) : null; if (!e) return null;
    const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
  if (!p) throw new Error('nothing to tap: ' + sel);
  await pg.touchscreen.tap(p[0], p[1]);
};

/* ---- 1 and 2: every lesson and level ---- */
/* `move`: also press ▶ on a program that cannot win, and miss, looking at the
   board — in every one, or in one of so many */
async function walk(b, size, he, move) {
  const pg = await open(b, size, { he }), L = [], who = size + (he ? ' Hebrew' : '');
  const R = await pg.evaluate(async move => {
    const cut = [], slit = [], moved = [], more = []; let n = 0;
    for (const [name, go] of T.all()) {
      T.out(); go(); await T.rest(); n++;
      const c = T.cut(); if (c.length) cut.push([name, c.join()]);
      if (T.well() < 44) slit.push([name, T.well()]);
      if (!move || n % move) continue;
      lvMini(false); await T.rest();
      const a = T.board(), t = (mgState.proj.allowed || CHALLENGE_BLOCKS)[0];
      mgRobot.program = [newBlock(t)]; renderProgram();
      $('runBtn').click(); await T.frame(); await T.frame(); await T.frame();
      const r = T.board();
      /* "More" is for words that are not all there */
      const say = $('mgSay'), main = $('mgSayMain');
      if (say.classList.contains('fold') && !say.classList.contains('open') && main.scrollHeight <= main.clientHeight + 2) more.push(name);
      mgStop(); mgState.failMsg = 'x'; acadMiss(mgState, '🧪 Passed 0/4 — failed on 3 7 2.'); await T.rest();
      const m = T.board();
      if (Math.abs(a[0] - r[0]) > 1 || Math.abs(a[1] - r[1]) > 1) moved.push([name, '▶', a, r]);
      else if (Math.abs(a[0] - m[0]) > 1 || Math.abs(a[1] - m[1]) > 1) moved.push([name, 'miss', a, m]);
    }
    T.out();
    return { n, cut, slit, moved, more };
  }, move || 0);
  L.push([`every block of all ${R.n} is on screen as it opens`, R.n >= 71 && !R.cut.length, R.cut]);
  L.push(['and the program under it is a row at least', !R.slit.length, R.slit]);
  if (move) {
    L.push(['the board stays where it is, and as big, on ▶ and on a miss', !R.moved.length, R.moved.slice(0, 6)]);
    L.push(['no "More" beside words that are all there', !R.more.length, R.more]);
  }
  L.push(['no page errors', !pg.errs.length, pg.errs.slice(0, 3)]);
  await pg.context().close();
  return ['📱 ' + who, L];
}
/* an iPhone SE's browser: 553. The board and fifteen blocks do not fit; what
   is under the edge fades there, and the first tap makes the room */
async function smallest(b) {
  const pg = await open(b, '375x553'), L = [];
  const R = await pg.evaluate(async () => {
    const late = [], sharp = [], slit = []; let n = 0;
    for (const [name, go] of T.all()) {
      T.out(); go(); await T.rest(); n++;
      if (T.cut().length && !$('editor').classList.contains('lv-more')) sharp.push(name);
      const one = () => $('palette').querySelector('.pblk[data-t="move"],.pblk').click();
      one(); await T.rest(); one(); await T.rest();
      if (T.cut().length && !/^build/.test(name)) late.push([name, T.cut().join()]);
      if (T.well() < (/^build/.test(name) ? 44 : 76)) slit.push([name, T.well()]);
    }
    T.out(); return { n, late, sharp, slit };
  });
  L.push(['what is under the edge fades there, so it reads as more to come', !R.sharp.length, R.sharp]);
  L.push(['once a program is being written every block is there (but for the four big builds)', !R.late.length, R.late]);
  L.push(['with two rows of it in sight, one in a big build', !R.slit.length, R.slit]);
  L.push(['no page errors', !pg.errs.length, pg.errs.slice(0, 3)]);
  await pg.context().close();
  return ['📱 375x553, an iPhone SE in its browser', L];
}

/* ---- 3 and 4: one level, by hand ---- */
async function level(b) {
  const pg = await open(b, '390x664'), L = [];
  await pg.evaluate(async () => { T.over(); packEnter(PUZZLE_PACKS.find(p => p.id === 'algo'), 0); await T.rest(); });
  const words = () => pg.evaluate(() => ({ hush: $('editor').classList.contains('lv-hush'), seen: getComputedStyle($('mgSayMain').closest('.say-t')).visibility === 'visible',
    mini: $('editor').classList.contains('lv-mini'), away: $('editor').classList.contains('lv-away'), well: T.well(), cut: T.cut(), board: T.board() }));
  const o = await words();
  L.push(['it opens with its words up, to be read', !o.hush && o.seen, o]);
  await pg.evaluate(async () => { lvMini(false); await T.rest(); });
  const whole = await words();
  /* fifteen blocks do not fit under the whole board: it is one or the other, and
     what the empty program says is about the button that is there (v288) */
  const none = await pg.evaluate(() => ({ pal: $('palette').offsetHeight, add: $('lvBlocks').offsetHeight, says: $('programEl').innerText.trim() }));
  L.push(['the board made whole, the blocks step aside for a button, and the empty program says so', whole.away && !none.pal && none.add >= 40 && /Add a block/.test(none.says) && !/below/.test(none.says), { whole, none }]);
  await tapOn(pg, '#lvBlocks'); await pg.evaluate(() => T.rest());
  const bk = await words();
  L.push(['the button brings them back', !bk.away && bk.mini && !bk.cut.length, bk]);
  await tapOn(pg, '#palette .pblk[data-t="move"]'); await pg.evaluate(() => T.rest());
  await tapOn(pg, '#palette .pblk[data-t="move"]'); await pg.evaluate(() => T.rest());
  const w = await words();
  L.push(['writing, they step aside and the program has its rows', w.hush && !w.seen && w.mini && w.well >= 100 && !w.cut.length, w]);
  await tapOn(pg, '#runBtn'); await pg.evaluate(() => T.rest());
  const r = await words();
  L.push(['▶ brings them back, over the same board', !r.hush && r.seen && !r.mini && Math.abs(r.board[1] - whole.board[1]) <= 1, { r, whole }]);

  /* the run ends in a miss: several inputs, one message */
  await pg.evaluate(() => { document.querySelectorAll('#toasts .toast').forEach(e => e.remove()); window.__t = [];
    for (const n of ['toast', 'bigToast']) { const f = window[n]; window[n] = function (t) { __t.push(t); return f.apply(this, arguments); }; }
    let i = 0; while (mgState.running && i++ < 400) mgTick(); });
  await wait(250);
  const m = await pg.evaluate(() => ({ n: mgState.cases.length, said: $('mgSayMain').textContent, sub: ($('mgSay').textContent || ''), toasts: __t.concat([...document.querySelectorAll('#toasts .toast')].map(e => e.textContent)) }));
  L.push(['a miss with several inputs is said by the robot, once', m.n > 1 && /Passed \d+\/\d+/.test(m.sub) && !m.toasts.length, m]);

  /* a tap on the program is writing again */
  await tapOn(pg, '#programEl'); await pg.evaluate(() => T.rest());
  const again = await words();
  L.push(['and a tap on the program is writing again', again.mini && again.hush, again]);
  await tapOn(pg, '#mgCanvas'); await pg.evaluate(() => T.rest());

  /* a function's tabs stand beside the count; the 🐍 listing is alone */
  const f = await pg.evaluate(async () => {
    T.out(); academyEnter(TUTS.findIndex(t => t.id === 't_func')); await T.rest();
    const y = id => { const r = $(id).getBoundingClientRect(); return [Math.round(r.top + r.height / 2), Math.round(r.height)]; };
    const les = { tabs: y('routineTabs'), count: y('lvCount'), shown: !$('routineTabs').hidden };
    T.out(); mgEnter(PROJECTS[0]); await T.rest(); $('edPy').click(); await T.rest();
    const py = { blocks: getComputedStyle($('blocksTab')).display, py: getComputedStyle($('pyTab')).display };
    $('edPy').click(); await T.rest();
    return { les, py, back: getComputedStyle($('blocksTab')).display };
  });
  L.push(['a function\'s tabs share the row of the count', f.les.shown && Math.abs(f.les.tabs[0] - f.les.count[0]) < 14, f.les]);
  L.push(['the 🐍 listing stands alone, and the blocks come back', f.py.blocks === 'none' && f.py.py !== 'none' && f.back !== 'none', f]);

  /* the last board's robot leaves its light on no other */
  const s = await pg.evaluate(async () => {
    T.out(); const g = makeProjLike(); mgEnter(g); await T.rest(); mgDraw(); const on = !$('mgOver').hidden;
    T.out(); t3Enter(TOWER_LEVELS[0]); await T.rest(); mgDraw(); return { on, off: $('mgOver').hidden };
    function makeProjLike() { const p = JSON.parse(JSON.stringify(PUZZLE_PACKS[0].stages[0])); p.start = Object.assign({}, p.start, { y: 0 }); return p; }
  });
  L.push(['no antenna of the last board hangs over the Tower', s.off === true, s]);
  L.push(['"less motion" is none at all, never a hundredth of a millisecond', await pg.evaluate(() => getComputedStyle($('palette')).transitionDuration.split(',').every(v => parseFloat(v) === 0)), 0]);
  L.push(['no page errors', !pg.errs.length, pg.errs.slice(0, 3)]);
  await pg.context().close();
  return ['🧩 a level by hand, 390x664', L];
}

/* ---- 5: the world ---- */
async function world(b, size, he) {
  const pg = await open(b, size, { he, still: false }), L = [];
  await pg.evaluate(() => T.over()); await wait(700);
  await tapOn(pg, '#codeBtn'); await wait(700);
  await pg.evaluate(() => { const r = R(), w = newBlock('goNear'), t = newBlock('rest'); t.n = 2;
    w.opt = 'tree'; r.program = [w, t]; programChanged(); if (typeof wedPickClose === 'function') wedPickClose(); });
  await wait(700);
  const look = () => pg.evaluate(() => {
    const ed = $('editor'), r = R(), y = ((r.ry + .5) * TILE - liftAt(r.rx, r.ry) - cam.y) * cam.scale + VH / 2;
    const go = $('stopBtn').offsetParent ? $('stopBtn') : $('runBtn');
    return { watch: ed.classList.contains('watch'), run: r.running, y: Math.round(y), hud: Math.round($('stats').getBoundingClientRect().bottom), top: Math.round(ed.getBoundingClientRect().top),
      go: Math.round(go.getBoundingClientRect().top), tabs: Math.round($('tabs').getBoundingClientRect().top) }; });
  const seen = v => v.y - 8 > v.hud && v.y + 8 < v.top;
  /* the camera glides there: it is asked about once it stands (a busy machine
     found it on its way) */
  let w = await look();
  for (let i = 0, same = 0; i < 30 && same < 3; i++) { await wait(100); const n = await look(); same = n.y === w.y && n.top === w.top ? same + 1 : 0; w = n; }
  L.push(['the robot stands in sight over the editor', seen(w) && !w.watch, w]);
  await tapOn(pg, '#runBtn');
  const way = []; for (let i = 0; i < 7; i++) { await wait(30); way.push(await look()); }
  await wait(450);
  const v = await look(), H = +size.split('+')[0].split('x')[1];
  L.push(['▶ gives the world the room', v.run && v.watch && v.top > w.top + 60 && v.top >= H * .3 && seen(v), { w, v }]);
  L.push(['■ and the tabs stand still, on the way too', way.concat(v).every(p => Math.abs(p.go - w.go) <= 1 && Math.abs(p.tabs - w.tabs) <= 1), { w, way }]);
  await tapOn(pg, '#programEl .blk .lbl'); await wait(500);
  const back = await look();
  L.push(['a tap on the program brings it back while it runs', !back.watch && Math.abs(back.top - w.top) <= 1 && back.run, back]);
  await tapOn(pg, '#stopBtn'); await wait(300);
  await tapOn(pg, '#runBtn'); await wait(500);
  const two = await look();
  await tapOn(pg, '#stopBtn'); await wait(500);
  const end = await look();
  L.push(['and so does ■', two.watch && !end.watch && !end.run && Math.abs(end.top - w.top) <= 1, { two, end }]);
  await pg.evaluate(() => { R().program = [newBlock('rest')]; programChanged(); });
  await tapOn(pg, '#runBtn'); await wait(300);
  let left = 0; for (; left < 40; left++) { const p = await look(); if (!p.run) break; await wait(200); }
  const rest = await look(); await wait(2600); const up = await look();
  L.push(['when the run is over it is looked at a moment, then the program is back', rest.watch && !rest.run && !up.watch, { rest, up }]);
  L.push(['no page errors', !pg.errs.length, pg.errs.slice(0, 3)]);
  await pg.context().close();
  return ['🌍 the world\'s editor, ' + size + (he ? ' Hebrew' : ''), L];
}
/* where half the screen is half already nothing steps down */
async function tall(b) {
  const pg = await open(b, '390x844', { still: false }), L = [];
  await pg.evaluate(() => T.over()); await wait(700);
  await tapOn(pg, '#codeBtn'); await wait(700);
  await pg.evaluate(() => { R().program = [newBlock('rest')]; programChanged(); }); await wait(300);
  const top = () => pg.evaluate(() => Math.round($('editor').getBoundingClientRect().top));
  const a = await top(); await tapOn(pg, '#runBtn'); await wait(500); const c = await top();
  L.push(['on a tall phone ▶ moves nothing', a === c, [a, c]]);

  /* ---- 6: the strip of world over a level and over a page ---- */
  await pg.evaluate(() => { stopRobot(R()); while (robots.length < 2) robots.push(makeRobot(R().x + 1, R().y, 'Two')); navHome(); selRobot = 0; follow = true; });
  await wait(500);
  const strip = async (open, dy) => {
    await pg.evaluate(open); await wait(700);
    const at = await pg.evaluate(dy => {      // the second robot is put under the finger
      const x = 200, y = dy || Math.max(10, document.querySelector('.sheet.open').getBoundingClientRect().top - 12);
      follow = false; const r = robots[1]; cam.x = (r.rx + .5) * TILE - (x - VW / 2) / cam.scale; cam.y = (r.ry + .5) * TILE - (y - VH / 2) / cam.scale;
      window.__n = []; for (const n of ['toast', 'bigToast']) { const f = window[n]; window[n] = function (t) { __n.push(t); return f.apply(this, arguments); }; }
      return [x, y, document.elementFromPoint(x, y) === $('game')]; }, dy || 0);
    await pg.touchscreen.tap(at[0], at[1]); await wait(250);
    return pg.evaluate(at => ({ at, sel: selRobot, said: __n, menu: !!document.querySelector('#objMenu.open') }), at);
  };
  const lv = await strip(() => { packEnter(PUZZLE_PACKS[0], 1); });
  L.push(['a tap on the strip over a level picks no robot and says nothing', lv.at[2] && lv.sel === 0 && !lv.said.length && !lv.menu, lv]);
  await pg.evaluate(() => { mgExit(false); navHome(); }); await wait(500);
  const hb = await strip(() => { hubOpen('play'); });
  L.push(['nor on the one over a page', hb.at[2] && hb.sel === 0 && !hb.said.length && !hb.menu, hb]);
  await pg.evaluate(() => navHome()); await wait(500);
  const wd = await strip(() => { $('codeBtn').click(); }, 200);
  L.push(['the world under its own editor still answers', wd.at[2] && wd.sel === 1, wd]);
  L.push(['no page errors', !pg.errs.length, pg.errs.slice(0, 3)]);
  await pg.context().close();
  return ['📱 a tall phone', L];
}

/* ---- 7: a wide window ---- */
async function wide(b) {
  const L = [];
  for (const [size, touch] of [['1280x720', false], ['820x1180', true]]) {
    const pg = await open(b, size, { touch });
    const r = await pg.evaluate(async () => {
      T.over(); player.level = 6; hubOpen('play'); for (let i = 0; i < 12; i++) await T.frame();
      const t = [...document.querySelectorAll('#hub .hub-tile')].filter(e => e.offsetParent).map(e => e.getBoundingClientRect()), bar = $('tabbar').getBoundingClientRect().top;
      return { n: t.length, whole: t.filter(q => q.bottom <= bar).length, begun: t.filter(q => q.top < bar - 40).length, wide: Math.round(Math.max(...t.map(q => q.width)) / innerWidth * 100),
        side: document.documentElement.scrollWidth - innerWidth };
    });
    /* a laptop's half sheet: the first row whole, the next one begun */
    L.push([`${size}: the Play page shows its places, not one picture of them`, r.n >= 7 && r.whole >= (touch ? r.n : 3) && r.begun >= 7 && r.wide < 60 && r.side <= 0, r]);
    /* the shop is a page like the others: from 920 wide it was a panel of half
       a height hanging in the top corner, a third of it empty (v287) */
    const at = await pg.evaluate(async () => {
      const box = id => { const r = $(id).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); };
      hubOpen('me'); for (let i = 0; i < 20; i++) await T.frame(); const me = box('hub');
      hubClose(); openShop(); for (let i = 0; i < 20; i++) await T.frame();
      const row = document.querySelector('#shopItems .shopitem').getBoundingClientRect();
      return { me, shop: box('shop'), row: Math.round(row.width), mid: Math.round(row.left + row.width / 2 - innerWidth / 2) };
    });
    L.push([`${size}: the shop stands where the page before it stood, its rows in the same column`, at.me.join() === at.shop.join() && at.row <= 960 && Math.abs(at.mid) <= 8, at]);
    L.push([`${size}: no page errors`, !pg.errs.length, pg.errs.slice(0, 3)]);
    await pg.context().close();
  }
  return ['💻 a wide window', L];
}

/* ---- 8: held sideways ---- */
async function sideways(b) {
  const L = [];
  const bare = async (w, h, { he = false, touch = true, dead = false } = {}) => {
    const pg = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, locale: he ? 'he-IL' : 'en-US' })).newPage();
    await pg.route(/supabase\.co/, r => r.abort());
    if (dead) await pg.route(/\.js(\?|$)/, r => r.abort());
    await pg.goto(APP); if (!dead) await pg.waitForFunction(() => window.CC_ERR && CC_ERR.booted);
    return pg;
  };
  const up = pg => pg.evaluate(() => {
    const t = document.getElementById('turn'), all = [[2, 2], [innerWidth - 3, 2], [2, innerHeight - 3], [innerWidth - 3, innerHeight - 3], [innerWidth / 2, innerHeight / 2]];
    const inside = [...t.children].map(e => e.getBoundingClientRect()).every(r => r.width > 40 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth);
    const shown = t.offsetWidth > 0;
    return { shown, agree: window.sideways === undefined || sideways === shown, covers: all.every(([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && t.contains(e); }), inside, words: t.innerText.replace(/\n+/g, ' ').trim() };
  });
  const EN = 'Turn your phone Your robot is lying on its side.', HE = 'תסובב את הטלפון הרובוט שלך שוכב על הצד.';
  const bad = [], shown = [];
  for (const [w, h, he] of [[844, 340, 1], [667, 331, 0], [956, 372, 1], [568, 232, 0], [1005, 352, 1]]) {
    const pg = await bare(w, h, { he }), r = await up(pg);
    if (!(r.shown && r.agree && r.covers && r.inside && r.words === (he ? HE : EN))) bad.push([w + 'x' + h, r]);
    await pg.context().close();
  }
  L.push(['a phone on its side is asked to be turned, over everything, in its own language', !bad.length, bad]);
  const first = await bare(844, 340, { dead: true }), r0 = await up(first);
  L.push(['from the first paint: it waits for no script', r0.shown && r0.covers && r0.words === EN, r0]);
  await first.context().close();
  for (const [who, w, h, touch] of [['a phone', 390, 664, true], ['a phone with its keyboard up', 390, 300, true], ['a big phone unfolded, typing', 690, 440, true],
    ['a tablet', 1180, 746, true], ['a small tablet on its side', 960, 540, true], ['a laptop', 1280, 720, false], ['a low window on a laptop', 844, 340, false]]) {
    const pg = await bare(w, h, { touch }), r = await up(pg); if (r.shown || !r.agree) shown.push([who, w + 'x' + h, r.agree]); await pg.context().close();
  }
  L.push(['nobody else is: a tablet, a laptop, a phone being typed on', !shown.length, shown]);

  /* tilted and back: every place as it was */
  const pg = await open(b, '390x844');
  const where = () => pg.evaluate(async () => { await T.rest();
    return ['mgSay', 'mgCanvas', 'blocksTab', 'palette', 'programWrap'].map(id => { const r = $(id).getBoundingClientRect(); return id + ' ' + [r.top, r.width, r.height].map(Math.round).join(); }).join(' · ') + ' · ' + /lv-mini/.test($('editor').className); });
  const tilt = async between => { await pg.setViewportSize({ width: 844, height: 340 }); await wait(350); const r = between ? await between() : 0; await pg.setViewportSize({ width: 390, height: 844 }); await wait(250); return r; };
  const off = [];
  for (const [name, go] of [['lesson 1', () => academyEnter(0)], ['a level with long words', () => packEnter(PUZZLE_PACKS.find(p => p.id === 'algo'), 0)],
    ['a level with one line of them', () => packEnter(PUZZLE_PACKS.find(p => p.id === 'errands'), 2)], ['the Tower', () => t3Enter(TOWER_LEVELS[0])]]) {
    await pg.evaluate(() => T.out()); await pg.evaluate(go); await wait(200);
    const a = await where(); await tilt(); const c = await where(); if (a !== c) off.push([name, a, c]);
  }
  L.push(['a lesson and a level are where they were when the phone stands up again', !off.length, off]);
  await pg.evaluate(() => { T.over(); window.__d = 0; const d0 = draw; window.draw = t => { __d++; return d0(t); }; }); await wait(900);
  const calm = await pg.evaluate(() => [calmNow(), __d > 5]);
  const under = await tilt(async () => { const n = await pg.evaluate(() => { const n = __d; worldNews('🌙 Night is falling'); return n; }); await wait(400);
    return pg.evaluate(n => ({ drawn: __d - n, said: document.querySelectorAll('#toasts .toast').length }), n); });
  await wait(1100);
  const after = await pg.evaluate(() => ({ said: [...document.querySelectorAll('#toasts .toast')].map(e => e.dataset.msg || e.textContent), d: __d }));
  L.push(['behind the card nothing is drawn, and what the world has to say waits', calm[0] && calm[1] && !under.drawn && !under.said && after.said.some(t => /Night/.test(t)), { calm, under, after }]);
  L.push(['no page errors', !pg.errs.length, pg.errs.slice(0, 3)]);
  await pg.context().close();

  /* a tablet turned, and a window pulled down and up again */
  const pad = await open(b, '820x1106'), code = () => pad.evaluate(async () => { await T.rest(); return Math.round($('pyTab').getBoundingClientRect().height); });
  await pad.evaluate(() => packEnter(PUZZLE_PACKS.find(p => p.id === 'errands'), 2)); await wait(300); await pad.evaluate(() => $('edPy').click()); await wait(200);
  const tall1 = await code(); await pad.setViewportSize({ width: 1180, height: 746 }); await wait(250); const low = await code();
  await pad.setViewportSize({ width: 820, height: 1106 }); await wait(250); const tall2 = await code();
  L.push(['a tablet that is turned has room for its 🐍 listing, and back', low > 200 && tall1 === tall2, { tall1, low, tall2 }]);
  await pad.context().close();
  const lap = await open(b, '1280x800', { touch: false }), look = () => lap.evaluate(async () => { await T.rest(); return T.board().join() + ' ' + /lv-mini/.test($('editor').className); });
  await lap.evaluate(() => packEnter(PUZZLE_PACKS.find(p => p.id === 'algo'), 4)); await wait(300);
  const w1 = await look(); await lap.setViewportSize({ width: 1280, height: 520 }); await wait(250); const w2 = await look();
  await lap.setViewportSize({ width: 1280, height: 800 }); await wait(250); const w3 = await look();
  L.push(['a window pulled down and up again has its board back', w1 === w3 && w1 !== w2, { w1, w2, w3 }]);
  await lap.context().close();
  return ['🔄 held sideways', L];
}

(async () => {
  const b = await chromium.launch(LAUNCH);
  /* four at a time: the longest first */
  const jobs = [
    () => walk(b, '390x664', true, 1),
    () => walk(b, '390x844', true, 1),
    () => walk(b, '390x664', false, 3),
    () => smallest(b),
    () => walk(b, '360x640', true),
    () => walk(b, '390x844+47+34', false),
    () => walk(b, '375x812+50+34', false),
    () => level(b),
    () => world(b, '390x664', false),
    () => world(b, '360x640', true),
    () => sideways(b),
    () => tall(b),
    () => wide(b)
  ];
  const out = []; let n = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (n < jobs.length) { const i = n++;
    try { out[i] = await jobs[i](); } catch (e) { out[i] = ['part ' + (i + 1), [['it ran', false, String(e && e.message || e).slice(0, 300)]]]; } } }));
  out.forEach(([t, l]) => report(t, l));
  await b.close();
  console.log(`\n${pass}/${pass + fail} passed`);
  process.exit(fail ? 1 : 0);
})();
