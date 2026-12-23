/* v256: the game asks less of the hand, and says less while it works.
   Six things the comfort audit measured on v255 (390x844, EN and HE):

   1. A level played on a flat board is ONE screen, the way an Academy
      lesson is (academy.js lvOne): no tabs, the board and the program at
      once, ▶ leaves the blocks where they were, the 💡 in the robot's
      bubble, ↺ ↻ and a 🐍 in the header. The Tower, the Cyber Lab, a 🐍
      lesson and the designer keep their tabs.
   2. In a level a new 🔁 Repeat or ❓ If takes the blocks that come after
      it (editor.js addBlock), until it is tapped again; the world keeps
      its ＋ seams.
   3. A run that misses is said by the robot over the board, never by a
      toast as well.
   4. The world sells quietly, and skill level-ups are one small line —
      no confetti, no big card, no English left in Hebrew.
   5. The editor's controls are a finger's size: − n + 40x34, the bar of a
      picked block's actions 46 tall, the header 44, the palette 44.
   6. A graduate's first minutes have no order clock: the first order goes
      up at the journey's order step, and graduating is cheered once.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/comfort.js */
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

async function open(he, w, h) {
  const b = await chromium.launch(LAUNCH);
  const pg = await b.newPage({ viewport: { width: w || 390, height: h || 844 }, hasTouch: true, isMobile: true });
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  pg.on('dialog', d => d.dismiss().catch(() => {}));
  if (he) await pg.addInitScript(() => { try { localStorage.setItem('codecraft_lang', 'he'); } catch (_) {} });
  await pg.addInitScript(() => {
    window.__said = [];
    addEventListener('load', () => {
      for (const n of ['toast', 'bigToast', 'confetti']) {
        const f = window[n]; if (typeof f !== 'function') continue;
        window[n] = function (m) { __said.push(n + ':' + String(m == null ? '' : m)); return f.apply(this, arguments); };
      }
    });
  });
  await pg.route(/supabase\.co/, r => r.abort());
  await pg.goto(APP); await wait(1200);
  await pg.selectOption('#ageMonth', '6');
  await pg.selectOption('#ageYear', String(new Date().getFullYear() - 10));
  await pg.click('#ageGo'); await wait(400);
  await pg.evaluate(() => $('playBtn').click()); await wait(1800);
  return { b, pg, errs };
}
/* what is on screen, and how big */
const box = (pg, sel) => pg.evaluate(s => {
  const e = document.querySelector(s); if (!e) return null;
  const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
  return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), bottom: Math.round(r.bottom),
    shown: r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' };
}, sel);
const tap = async (pg, sel) => {
  const el = await pg.$(sel); if (!el) throw new Error('no ' + sel);
  const bb = await el.boundingBox(); if (!bb) throw new Error('hidden ' + sel);
  await pg.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
};

(async () => {
  const { b, pg, errs } = await open(false);
  /* out of lesson 1, graduated by hand, the market awake */
  await pg.evaluate(() => {
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false);
    player.fresh = false;
    for (let i = 0; i < ACADEMY_CORE; i++) player.academy[TUTS[i].id] = 1;
    navHome && navHome();
  });
  await wait(800);

  console.log('▶ 1. a level is one screen');
  await pg.evaluate(() => { __said.length = 0; packEnter(PUZZLE_PACKS[0], 0); });
  await wait(900);
  const L1 = await pg.evaluate(() => {
    const ed = $('editor'), vis = id => { const e = $(id); return !!e && e.offsetParent !== null && e.getBoundingClientRect().height > 0; };
    return { cls: ed.className, tabs: vis('tabs'), board: vis('mgCanvas'), program: vis('programWrap'), palette: vis('palette'),
      say: $('mgSayMain').textContent, hintIn: $('mgHintBtn') && $('mgHintBtn').parentNode.id,
      undoInHead: !!document.querySelector('#editor .v5-head #undoBtn'), py: vis('edPy'),
      max: ed.classList.contains('max'), sizeBtn: vis('edMax') };
  });
  ck('a chapter level opens as one screen (.acad .acad-lv), full height', /\bacad\b/.test(L1.cls) && /acad-lv/.test(L1.cls) && L1.max, L1);
  ck('no tabs: the board, the program and the palette are all on screen', !L1.tabs && L1.board && L1.program && L1.palette, L1);
  ck('the robot says the level\'s own words over the board', plain(L1.say) === plain(PUZZLE_PACKS_0_DESC()), L1);
  ck('the 💡 is in the bubble, ↺ ↻ and the 🐍 in the header, no size button', L1.hintIn === 'mgSay' && L1.undoInHead && L1.py && !L1.sizeBtn, L1);

  /* ▶ used to jump to the Board tab and leave the blocks behind */
  const R1 = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    applyProg(mgRobot, [{ t: 'move' }, { t: 'move' }]); programChanged();
    const before = $('programWrap').getBoundingClientRect().top, cv = $('mgCanvas').getBoundingClientRect();
    __said.length = 0;
    const origSI = window.setInterval; window.setInterval = () => 0;
    mgRun(); for (let t = 0; t < 400 && mgState && mgState.running; t++) mgTick();
    window.setInterval = origSI;
    await wait(300);
    const cv2 = $('mgCanvas').getBoundingClientRect();
    return { blocks: $('programWrap').offsetParent !== null, same: Math.abs($('programWrap').getBoundingClientRect().top - before) < 1,
      board: [Math.round(cv.width), Math.round(cv.height)], board2: [Math.round(cv2.width), Math.round(cv2.height)],
      miss: $('mgSay').classList.contains('miss'), say: $('mgSayMain').textContent, said: __said.slice() };
  });
  ck('▶ leaves the program where it was, and the board the same size',
    R1.blocks && R1.same && R1.board[0] === R1.board2[0] && R1.board[1] === R1.board2[1], R1);

  console.log('▶ 3. the robot says the miss');
  ck('a run that misses is said in the bubble', R1.miss && R1.say.length > 0, R1);
  ck('and not by a toast as well', !R1.said.some(s => /^toast:/.test(s)), R1);
  const R2 = await pg.evaluate(() => { mgReset(); return { miss: $('mgSay').classList.contains('miss'), say: $('mgSayMain').textContent }; });
  ck('the next run starts from the level\'s words again', plain(R2.say) === plain(PUZZLE_PACKS_0_DESC()) && !R2.miss, R2);
  /* a maze: "1 more step" only where the way to the 🚩 is open */
  const R3 = await pg.evaluate(() => {
    const st = mgState; st.robot.x = 1; st.robot.y = 1; st.robot.dir = 1;   // facing the wall at (2,1), the 🚩 at (4,1)
    acadMiss(st); return $('mgSayMain').textContent;
  });
  ck('a wall between the robot and the 🚩: no "more steps" promise', !/more step/.test(R3) && /🚩/.test(R3), R3);

  console.log('▶ the 💡 and the 🐍 on one screen');
  const H1 = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const cv = $('mgCanvas').getBoundingClientRect();
    $('mgHintBtn').click(); await wait(400);
    const cv2 = $('mgCanvas').getBoundingClientRect();
    const o = { pop: $('editor').classList.contains('hn-pop'), card: !$('mgHint').hidden && $('mgHint').offsetParent !== null,
      blocksHidden: $('blocksTab').offsetParent === null || getComputedStyle($('blocksTab')).display === 'none',
      boardSame: Math.round(cv.width) === Math.round(cv2.width) };
    $('mgHintBtn').click(); await wait(300);
    o.back = !$('editor').classList.contains('hn-pop') && $('programWrap').offsetParent !== null;
    return o;
  });
  ck('the 💡 opens its card where the program was, and the board does not grow', H1.pop && H1.card && H1.blocksHidden && H1.boardSame, H1);
  ck('closing it gives the program back', H1.back, H1);
  const P1 = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    $('edPy').click(); await wait(300);
    const o = { py: $('pyTab').offsetParent !== null && getComputedStyle($('pyTab')).display !== 'none',
      blocks: getComputedStyle($('blocksTab')).display !== 'none', board: $('mgCanvas').offsetParent !== null,
      pressed: $('edPy').getAttribute('aria-pressed') };
    const origSI = window.setInterval; window.setInterval = () => 0;
    mgRun(); for (let t = 0; t < 400 && mgState && mgState.running; t++) mgTick();
    window.setInterval = origSI; await wait(200);
    o.stillPy = $('editor').classList.contains('lv-py');
    $('edPy').click(); await wait(300);
    o.backToBlocks = !$('editor').classList.contains('lv-py') && getComputedStyle($('blocksTab')).display !== 'none';
    return o;
  });
  ck('the 🐍 swaps the program for its Python, the board stays', P1.py && !P1.blocks && P1.board && P1.pressed === 'true', P1);
  ck('▶ from the Python leaves it there; the 🐍 again brings the blocks back', P1.stillPy && P1.backToBlocks, P1);

  console.log('▶ 5. targets a finger can hit');
  await pg.evaluate(() => {
    const p = [{ t: 'move' }, { t: 'repeat', n: 3, body: [{ t: 'move' }] }, { t: 'turnL' }];
    reUid(p); mgRobot.program = p; selBlock = p[0]; elseSel = null; programChanged();
  });
  await wait(300);
  const S5 = await pg.evaluate(() => {
    const sz = e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; };
    const vis = e => e.offsetParent !== null && e.getBoundingClientRect().width > 0;
    return {
      steppers: [...document.querySelectorAll('#programEl .blk .pbtn')].filter(vis).map(sz),
      sel: [...document.querySelectorAll('#selActions button')].filter(vis).map(sz),
      head: [...document.querySelectorAll('#editor .v5-head button')].filter(vis).map(sz),
      pal: [...document.querySelectorAll('#palette .pblk')].filter(vis).map(sz),
      loopRow: sz(document.querySelector('#programEl .blk.c-loops')) };
  });
  ck('a block\'s − n + are at least 40x34', S5.steppers.length >= 2 && S5.steppers.every(([w, h]) => w >= 40 && h >= 34), S5.steppers);
  ck('and the 🔁 row stays a short row (under 48)', S5.loopRow[1] < 48, S5.loopRow);
  /* five: since v259 a level's menu floats over the block and leaves out
     📌 until something has been copied (test/level-desk.js) */
  ck('a picked block\'s actions are at least 44x46', S5.sel.length >= 5 && S5.sel.every(([w, h]) => w >= 44 && h >= 46), S5.sel);
  ck('the header\'s buttons are 44', S5.head.length >= 4 && S5.head.every(([w, h]) => w >= 44 && h >= 44), S5.head);
  ck('every block in the palette is 44 tall', S5.pal.length > 0 && S5.pal.every(([, h]) => h >= 44), S5.pal);

  console.log('▶ 2. a new Repeat takes the next blocks');
  const A2 = await pg.evaluate(() => {
    mgRobot.program = []; selBlock = null; elseSel = null; programChanged();
    const shape = () => JSON.stringify(mgRobot.program.map(b => b.t + (b.body ? '[' + b.body.map(x => x.t) + ']' : '')));
    addBlock('repeat'); const autoSel = selBlock && selBlock.t === 'repeat';
    /* where the next block goes is said where it goes (editor.js edSlot), and
       the bar of actions is for a block the child picked (v281) */
    const sl = document.querySelector('#programEl .nest > .slot'), slot = sl && sl.innerText.replace(/\s+/g, ' ').trim();
    const btnsShown = [...document.querySelectorAll('#selActions button')].some(e => e.offsetParent !== null);
    addBlock('move'); addBlock('turnL');
    const inside = shape();
    /* a tap on the loop lets go of it */
    document.querySelector('#programEl .blk.c-loops').click();
    const let_go = !selBlock;
    addBlock('move');
    const after = shape();
    /* an If too */
    addBlock('if'); const ifSel = selBlock && selBlock.t === 'if'; addBlock('turnR');
    const ifShape = shape();
    /* and a tap on the program's empty space lets go */
    selBlock = mgRobot.program[1]; selAuto = selBlock.uid; renderProgram();
    $('programWrap').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    return { autoSel, slot, btnsShown, inside, let_go, after, ifSel, ifShape, emptyLetGo: !selBlock };
  });
  ck('a 🔁 Repeat tapped into a level is picked as it lands', A2.autoSel, A2);
  ck('the place inside it says so, with the way out on it, and no move/copy/delete', /new blocks go in here/.test(A2.slot) && /Done/.test(A2.slot) && !A2.btnsShown, A2);
  ck('the next blocks go inside it', A2.inside === '["repeat[move,turnL]"]', A2);
  ck('a tap on it lets go, and the next block lands after it', A2.let_go && A2.after === '["repeat[move,turnL]","move"]', A2);
  ck('a ❓ If takes its blocks the same way', A2.ifSel && A2.ifShape === '["repeat[move,turnL]","move","if[turnR]"]', A2);
  ck('a tap on the program\'s empty space lets go too', A2.emptyLetGo, A2);

  console.log('▶ who keeps the tabs');
  const K = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    const lv = () => $('editor').classList.contains('acad-lv');
    const tabs = () => $('tabs').offsetParent !== null;
    mgExit(false); await wait(200);
    out.worldClean = !$('editor').classList.contains('acad') && !document.querySelector('#editor .v5-head #undoBtn')
      && $('mgHintBtn').parentNode.id === 'mgPanel';
    mgNewChallenge(); await wait(300); out.creator = !lv() && tabs(); mgExit(false); await wait(200);
    academyEnter(0); await wait(300); out.lesson = $('editor').classList.contains('acad') && !lv(); mgExit(false); await wait(200);
    /* since v260 a 🐍 lesson is one screen too, its listing on the desk */
    if (typeof pyTrackEnter === 'function') { pyTrackEnter(0); await wait(300);
      out.pyl = lv() && !tabs() && $('editor').classList.contains('lv-py') && $('pyTab').offsetParent !== null;
      mgExit(false); await wait(200); } else out.pyl = true;
    if (typeof PROJECTS !== 'undefined' && PROJECTS.length) {
      const p = PROJECTS.find(x => !x.mode3d && !x.cyber && !x.t3);
      if (p) { mgEnter(p); await wait(300); out.build = lv() && !tabs(); mgExit(false); await wait(200); } else out.build = true;
    } else out.build = true;
    /* the world's editor: a Repeat is NOT picked as it lands */
    $('editor').classList.add('open'); R().program = []; selBlock = null; renderProgram();
    addBlock('repeat'); out.worldNoAuto = !selBlock || selBlock.t !== 'repeat';
    R().program = []; selBlock = null; renderProgram(); $('editor').classList.remove('open');
    return out;
  });
  ck('leaving a level puts the world\'s editor back as it was', K.worldClean, K);
  ck('the designer keeps its tabs', K.creator, K);
  ck('an Academy lesson keeps its own one screen', K.lesson, K);
  ck('a 🐍 Python lesson is one screen, its listing where the blocks would be', K.pyl, K);
  ck('a build project is one screen too', K.build, K);
  ck('in the world a new Repeat waits for a ＋ as before', K.worldNoAuto, K);

  console.log('▶ 4. a quiet world');
  const Q = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    navHome && navHome(); await wait(300);
    HELD.length = 0; __said.length = 0;
    const r = R(); for (const k in r.inv) r.inv[k] = 0; r.inv.wood = 4;
    const c0 = coins; sellInv(r);
    await wait(2000);
    const sale = { paid: coins - c0, said: __said.slice() };
    /* (what the sale itself unlocked, a card of its own, is not this) */
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    HELD.length = 0; clearTimeout(heldT); heldT = 0;
    __said.length = 0;
    skills.agility.xp = skillNeed(skills.agility.lvl) - 1; skillXP('agility', 2);
    skills.wood.xp = skillNeed(skills.wood.lvl) - 1; skillXP('wood', 2);
    await wait(5500);
    return { sale, skills: __said.slice(), lv: [skills.agility.lvl, skills.wood.lvl] };
  });
  ck('a sale pays and says nothing in a toast (the +🪙 over the robot says it)',
    Q.sale.paid > 0 && !Q.sale.said.some(s => /Sold goods/.test(s)), Q.sale);
  const sk = Q.skills.filter(s => /Skills up/.test(s));
  ck('two skills going up are ONE small line, no confetti, no big card',
    sk.length === 1 && /^toast:/.test(sk[0]) && /🏃/.test(sk[0]) && /🪓/.test(sk[0]) && !Q.skills.some(s => /^confetti|^bigToast/.test(s)), Q);

  console.log('▶ 6. a calm first minute');
  const C = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const m = marketReady(); m.order = null; player.orders = 0;
    const st = journeyState(); st.claimed = { academy: 1 };
    m.orderNext = 1; orderTick();
    const held = !m.order;
    ordersOpen(); await wait(300);
    const page = $('ordBody').textContent;
    navHome && navHome(); await wait(300);
    Object.assign(st.claimed, { chop: 1, sell: 1, loop: 1, robot2: 1 });
    m.orderNext = 1; orderTick();
    const comes = !!m.order;
    /* graduating is cheered by the Academy's own card, not again */
    m.order = null; st.claimed = {}; journeyPrimeReset(); journeyCheck();
    __said.length = 0; st.claimed = {}; journeyCheck();
    const grad = __said.slice();
    return { held, page, comes, grad };
  });
  ck('a graduate gets no order on a clock before the journey asks for one', C.held, C);
  ck('the Orders page says when the first one comes', /second robot/.test(C.page), C.page);
  ck('once robot 2 is hired the first order goes up', C.comes, C);
  ck('graduating is not cheered a second time over the world', !C.grad.some(s => /Academy|^confetti/.test(s)), C.grad);

  ck('no page errors', errs.length === 0, errs);
  await b.close();

  console.log('▶ Hebrew');
  {
    const { b, pg, errs } = await open(true);
    await pg.evaluate(() => {
      document.querySelectorAll('#ccCele').forEach(e => e.remove());
      if (mgState) mgExit(false); player.fresh = false;
      for (let i = 0; i < ACADEMY_CORE; i++) player.academy[TUTS[i].id] = 1;
      packEnter(PUZZLE_PACKS[0], 0);
    });
    await wait(900);
    const HE = await pg.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      mgRobot.program = []; selBlock = null; programChanged();
      addBlock('repeat'); await wait(300);
      const note = document.querySelector('#programEl .slot').textContent;
      const origSI = window.setInterval; window.setInterval = () => 0;
      mgRun(); for (let t = 0; t < 400 && mgState && mgState.running; t++) mgTick();
      window.setInterval = origSI; await wait(400);
      const say = $('mgSay').textContent;
      mgExit(false); navHome && navHome(); await wait(300);
      HELD.length = 0; $('toasts').innerHTML = '';
      skills.agility.xp = skillNeed(skills.agility.lvl) - 1; skillXP('agility', 2);
      await wait(4500);
      const toasts = $('toasts').textContent;
      return { note, say, toasts };
    });
    const en = s => /[A-Za-z]{3,}/.test(s);
    ck('the way out of a loop is said in Hebrew', !en(HE.note) && /סיימתי/.test(HE.note), HE.note);
    ck('the robot\'s miss over the board is Hebrew', !en(HE.say) && HE.say.length > 0, HE.say);
    ck('a skill going up leaves no English on screen (v255 left "Agility")', /הכישורים/.test(HE.toasts) && !en(HE.toasts), HE.toasts);
    ck('no page errors (Hebrew)', errs.length === 0, errs);
    await b.close();
  }

  console.log('▶ a small phone (375x667)');
  {
    const { b, pg, errs } = await open(false, 375, 667);
    await pg.evaluate(() => {
      document.querySelectorAll('#ccCele').forEach(e => e.remove());
      if (mgState) mgExit(false); player.fresh = false;
      for (let i = 0; i < ACADEMY_CORE; i++) player.academy[TUTS[i].id] = 1;
      packEnter(PUZZLE_PACKS[0], 0);
    });
    await wait(900);
    const SM = await pg.evaluate(() => {
      const r = s => document.querySelector(s).getBoundingClientRect();
      const pal = [...document.querySelectorAll('#palette .pblk')].map(e => e.getBoundingClientRect());
      const bar = r('#actionBar');
      return { board: Math.round(r('#mgCanvas').height), program: Math.round(r('#programWrap').height),
        palInView: pal.every(p => p.bottom <= bar.top + 1 && p.top >= 0), run: r('#runBtn').bottom <= innerHeight };
    });
    ck('the whole palette, a program and the board fit; ▶ on screen', SM.palInView && SM.program >= 52 && SM.board >= 80 && SM.run, SM);
    ck('no page errors (small phone)', errs.length === 0, errs);
    await b.close();
  }

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

/* a sentence as the screen shows it: an emoji is drawn as a picture
   (ui-icons.js), so it is not in the text */
function plain(t) { return String(t || '').replace(/\p{Extended_Pictographic}\uFE0F?/gu, '').replace(/\s+/g, ' ').trim(); }
/* the first level's words, read from the source so the check does not
   have its own copy of the sentence */
function PUZZLE_PACKS_0_DESC() {
  const src = fs.readFileSync(path.join(ROOT, 'js/game/chapters.js'), 'utf8');
  const m = /stages:\[\s*\{[^]*?desc:"([^"]+)"/.exec(src);
  return m ? m[1] : null;
}
