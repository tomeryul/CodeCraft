/* The Academy, done WRONG, and written the way a child writes it
   (js/game/academy.js, js/game/editor.js).
   test/academy.js proves every lesson can be solved. This is the rest of the
   time a child spends in one: a run that misses, a block in the wrong place,
   a loop that will not let go. Walked tap by tap as a new player (v281):
   lesson 6, the last before the world, was won by lesson 5's program, with no
   ❓ If in it; a child who did exactly what the screen said there got a program
   that could not work; and every miss was told the same sentence.
   1. the robot says what went wrong, and it is the right thing, in both languages
   2. no program without an ❓ If wins lesson 6 (every one of them is tried)
   3. blocks go where the child thinks they go
   4. lessons 5 and 6 with real taps, following only what is on the screen
   5. the win card says what was learned
   6. the robot in the top row keeps its antenna
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/lessons.js */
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

/* a program as a child would say it: "repeat3(if:treeAhead(chop) move)" */
const prog = s => { let i = 0;
  const list = () => { const out = [];
    while (i < s.length && s[i] !== ')') { if (s[i] === ' ') { i++; continue; }
      const m = /^([a-zA-Z]+)(\d*)(?::(!?\w+))?/.exec(s.slice(i)); i += m[0].length;
      const b = { t: m[1] }; if (m[2]) b.n = +m[2]; if (m[3]) b.cond = m[3];
      if (s[i] === '(') { i++; b.body = list(); i++; if (b.t === 'if') b.els = []; }
      out.push(b); }
    return out; };
  return list(); };

/* what each lesson's child does wrong, and what the robot has to say about it */
const MISS = [
  ['t_move', 'move', /^Almost! 3 more steps to the 🚩\.$/],
  ['t_move', 'move move move', /^Almost! 1 more step to the 🚩\.$/],
  ['t_move', '', /^No blocks yet, so I don't know what to do!$/, /Tap a block below/],
  ['t_move', 'move move move move move move move', /^That's 7 blocks\. I can only take 6!$/, /^Take some out/],
  ['t_turn', 'move move move', /^The 🚩 is on my right\.$/, /Turn me right first/],
  ['t_turn', 'move move move turnL', /^The 🚩 is behind me!$/, /^Turn me the other way\.$/],
  ['t_turn', 'move move move turnR move move', /^Almost! 1 more step/],
  ['t_turn', 'turnR move move move', /^The 🚩 is on my left\.$/, /Turn me left first/],
  ['t_turn', 'move', /^2 more steps, then turn me to the 🚩\.$/],
  ['t_turn', 'move move', /^1 more step, then turn me to the 🚩\.$/],
  ['t_chop', 'chop', /chopped too soon!$/, /^Walk me 3 more steps first\.$/],
  ['t_chop', 'move move chop', /chopped too soon!$/, /^Walk me 1 more step first\.$/],
  ['t_chop', 'chop move move move', /chopped too soon!$/, /^First walk me up to the 🌳/],
  ['t_chop', 'move move move', /^I'm next to the 🌳!$/, /Chop it\.$/],
  ['t_chop', 'move', /^The 🌳 is still too far\.$/, /^Walk me 2 more steps first\.$/],
  ['t_collect', 'collect', /reached too soon!$/, /^Walk me 3 more steps first\.$/],
  ['t_collect', 'move move move move', /^The 💎 is right here!$/, /Collect it\.$/],
  ['t_collect', 'move', /^I can't reach the 💎 yet\.$/, /^Walk me 2 more steps first\.$/],
  ['t_loop', 'repeat5()', /^My 🔁 Repeat is empty!$/, /^Tap it, then tap the blocks/],
  ['t_loop', 'repeat3(move chop)', /^2 🌳 left!$/, /^Make the number on my 🔁 Repeat bigger\.$/],
  ['t_loop', 'repeat4(chop move)', /^1 🌳 left!$/, /Repeat bigger\.$/],
  ['t_loop', 'repeat5(chop)', /never walks!$/, /Move inside it too\.$/],
  ['t_loop', 'repeat5(move)', /never chops!$/, /Chop inside it too\.$/],
  ['t_loop', 'repeat5(chop) move', /never walks!$/],
  ['t_loop', 'chop move chop move', /^3 🌳 left!$/, /Repeat do it again and again\.$/],
  ['t_loop', 'chop move chop move chop', /^That's 5 blocks\. I can only take 4!$/, /Repeat do it again and again\.$/],
  ['t_if', 'repeat5(chop move)', /^Oh no, that was a 🌼!$/, /If can look first/],
  ['t_if', 'repeat3(if:treeAhead(chop) move)', /^1 🌳 left!$/, /Repeat bigger\.$/],
  ['t_if', 'repeat6(if:treeAhead(chop)) move', /never walks!$/],
  ['t_if', 'repeat6(if:treeAhead(chop move))', /so I stood still!$/, /not inside it\.$/],
  ['t_if', 'repeat6(if:treeAhead() move)', /^My ❓ If is empty!$/],
  ['t_if', 'repeat6(if:treeAhead(move) chop move)', /^Oh no, that was a 🌼!$/, /Chop inside the ❓ If\.$/],
  ['t_if', 'repeat2(if:!treeAhead(chop) move)', /wrong way round!$/, /When yes/],
  ['t_if', 'repeat6(if:!treeAhead(chop) move)', /^Oh no, that was a 🌼!$/, /when the answer is yes\.$/],
  ['t_if', 'if:treeAhead(chop) repeat6(move)', /never chops!$/],
  ['t_if', 'repeat3(if:blocked(chop) move)', /^My question is not about the 🌳!$/, /pick the 🌳/],
  ['t_while', 'whileLoop:treeAhead(chop)', /never walks!$/],
  ['t_while', 'whileLoop:treeAhead(move)', /never chops!$/],
  ['t_while', 'whileLoop:treeAhead(chop move move)', /so my loop stopped!$/, /Chop first, then/],
  ['t_while', 'repeat9(repeat99(turnL))', /never stop!$/, /never ends\.$/],
];

async function open(b, LANG, vp) {
  const pg = await b.newPage({ viewport: vp || { width: 393, height: 852 }, hasTouch: true, isMobile: true });
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(l => { try { localStorage.setItem('codecraft_lang', l); } catch (_) {} }, LANG);
  await pg.goto(APP); await wait(1100);
  await pg.click('#playBtn'); await wait(2000);
  return { pg, errs };
}

(async () => {
  const b = await chromium.launch(LAUNCH);
  const { pg, errs } = await open(b, 'en');
  const he = await open(b, 'he', { width: 440, height: 956 });

  /* run it on the lesson, ticked by hand, and read the bubble */
  const RUN = async (page, id, p) => page.evaluate(async ([id, p]) => {
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    const SI = window.setInterval; window.setInterval = () => 0;
    const i = TUTS.findIndex(t => t.id === id);
    if (!mgState || mgState.proj.id !== id) academyEnter(i); else { mgReset(); acadIntro(); }
    delete player.academy[id];
    applyProg(mgRobot, p); selBlock = null; elseSel = null; selAuto = null; programChanged();
    $('toasts').innerHTML = '';
    mgRun();
    for (let k = 0; k < 9000 && mgState && mgState.running; k++) mgTick();
    window.setInterval = SI;
    await new Promise(r => setTimeout(r, 60));   // the Hebrew and icon layers
    const txt = el => [...el.childNodes].map(n => n.nodeType === 3 ? n.textContent : (n.dataset && n.dataset.e) || (n.getAttribute && (n.getAttribute('aria-label') || n.getAttribute('data-em'))) || '').join('');
    return { won: !!player.academy[id], main: $('mgSayMain').textContent, sub: $('mgSaySub').textContent,
      miss: $('mgSay').classList.contains('miss'), toast: $('toasts').textContent.trim(), raw: txt($('mgSayMain')) };
  }, [id, p]);
  /* the icon layer swaps an emoji for its picture, so what is compared is the
     words: take the emoji out of the pattern too */
  const bare = re => new RegExp(re.source.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').replace(/ {2,}/g, ' ').replace(/ (?=\\?[.!$])/g, ' ?').replace(/^\^ /, '^ ?'), 'u');
  const flat = s => s.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').replace(/\s+/g, ' ').trim();

  console.log('▶ 1. a run that misses is answered with what went wrong');
  for (const [id, src, main, sub] of MISS) {
    const p = prog(src), r = await RUN(pg, id, p), h = await RUN(he.pg, id, p);
    ck(`${id}: ${src || '(nothing)'} → ${flat(main.source).replace(/[\\^$]/g, '')}`,
      !r.won && r.miss && bare(main).test(flat(r.main)) && (!sub || bare(sub).test(flat(r.sub))) && !r.toast,
      { said: [r.main, r.sub], won: r.won, toast: r.toast });
    if (/[A-Za-z]{2,}/.test(h.main + h.sub) || !/[\u0590-\u05FF]/.test(h.main) || h.toast)
      ck(`   …and in Hebrew`, false, h);
  }
  ck('every one of them is in Hebrew too', fail === 0, fail);
  const PAST = await pg.evaluate(async () => {
    const SI = window.setInterval; window.setInterval = () => 0;
    mgEnter({ id: 'x_past', name: 'Past', em: '🚩', desc: 'Get to the flag', maxBlocks: 9, gw: 6, gh: 3, allowed: ['move', 'turnL', 'turnR'],
      start: { x: 0, y: 1, dir: 1 }, goal: [2, 1], goalType: 'reach', cells: [], initial: [] });
    mgRobot.program = [1, 2, 3, 4].map(u => ({ t: 'move', uid: 900 + u })); programChanged(); mgRun();
    for (let k = 0; k < 99 && mgState.running; k++) mgTick();
    const past = $('mgSayMain').textContent;
    /* a wall between it and the 🚩: it never sends a child into it */
    mgEnter({ id: 'x_wall', name: 'Wall', em: '🚩', desc: 'Get to the flag', maxBlocks: 9, gw: 6, gh: 3, allowed: ['move', 'turnL', 'turnR'],
      start: { x: 0, y: 1, dir: 1 }, goal: [4, 1], goalType: 'reach', cells: [], initial: [], tiles: [[2, 1, 'wall', 0]] });
    mgRobot.program = [{ t: 'move', uid: 950 }]; programChanged(); mgRun();
    for (let k = 0; k < 99 && mgState.running; k++) mgTick();
    const wall = $('mgSayMain').textContent;
    window.setInterval = SI; mgExit(false);
    return { past: past.trim(), wall: wall.trim() };
  });
  ck('a robot that went over the 🚩 says so', /^I walked past the/.test(PAST.past), PAST);
  ck('and with a wall in the way it promises no number of steps', /^I'm not on the .*yet\.$/.test(PAST.wall), PAST);
  const FRESH = await pg.evaluate(async () => {
    const SI = window.setInterval; window.setInterval = () => 0;
    academyEnter(4); addBlock('repeat'); mgRun(); for (let k = 0; k < 99 && mgState.running; k++) mgTick();
    const a = $('mgSayMain').textContent, was = $('mgSay').classList.contains('miss');
    addBlock('chop'); const c = $('mgSayMain').textContent, now = $('mgSay').classList.contains('miss');
    window.setInterval = SI; return { a, was, c, now };
  });
  ck('"my Repeat is empty" goes the moment it is not', /empty/.test(FRESH.a) && FRESH.was && !/empty/.test(FRESH.c) && !FRESH.now, FRESH);

  console.log('▶ 2. lesson 6 cannot be won without an ❓ If');
  const L6 = await pg.evaluate(() => { const t = TUTS.find(x => x.id === 't_if');
    return { gw: t.gw, gh: t.gh, max: t.maxBlocks, start: t.start, trees: t.trees, flowers: t.flowers, allowed: t.allowed }; });
  ck('it hands out Move, Chop, Repeat and If, and nothing that is not needed', L6.allowed.join() === 'move,chop,repeat,if', L6.allowed);
  /* every program of up to the budget, with every number a 🔁 could need */
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], memo = {}, NS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12];
  const lists = n => { if (memo[n]) return memo[n]; if (!n) return memo[0] = [[]]; const out = [];
    for (let k = 1; k <= n; k++) { const firsts = k === 1 ? ['move', 'chop'] : [];
      if (k > 1) for (const body of lists(k - 1)) for (const r of NS) firsts.push([r, body]);
      for (const f of firsts) for (const rest of lists(n - k)) out.push([f, ...rest]); }
    return memo[n] = out; };
  const wins = p => { let x = L6.start.x, y = L6.start.y, ok = true, steps = 0; const d = L6.start.dir;
    const T = new Set(L6.trees.map(c => c.join('_'))), F = new Set(L6.flowers.map(c => c.join('_')));
    const go = l => { for (const q of l) { if (!ok || !T.size || steps > 400) return;
      if (Array.isArray(q)) { for (let i = 0; i < q[0] && ok && T.size; i++) go(q[1]); continue; }
      /* a robot on a board walks in among the trees; a 🪓 takes the one it
         stands in, else the one in front of it, else the flower there */
      steps++; const h = x + '_' + y, a = (x + DX[d]) + '_' + (y + DY[d]);
      if (q === 'move') { if (x + DX[d] < L6.gw) x += DX[d]; }
      else if (T.has(h)) T.delete(h); else if (T.has(a)) T.delete(a); else if (F.has(a)) ok = false; } };
    go(p); return ok && !T.size; };
  let tried = 0; const won = [];
  for (let n = 1; n <= L6.max; n++) for (const p of lists(n)) { tried++; if (wins(p) && won.length < 3) won.push(JSON.stringify(p)); }
  ck(`all ${tried} programs without one miss`, tried > 20000 && won.length === 0, won);
  /* the little model above is the board: the same verdicts, one hundred times */
  const some = []; for (let i = 0; i < 100; i++) { const n = 1 + (i % L6.max), L = lists(n); some.push(L[(i * 7919) % L.length]); }
  const real = await pg.evaluate(ps => { const SI = window.setInterval; window.setInterval = () => 0; const out = [];
    const mk = l => l.map(q => Array.isArray(q) ? { t: 'repeat', n: q[0], uid: uid(), body: mk(q[1]) } : { t: q, uid: uid() });
    academyEnter(5);
    for (const p of ps) { delete player.academy.t_if; mgReset(); mgRobot.program = mk(p); mgRun();
      for (let k = 0; k < 9000 && mgState.running; k++) mgTick();
      out.push(!!player.academy.t_if); document.querySelectorAll('#ccCele').forEach(e => e.remove()); }
    window.setInterval = SI; return out; }, some);
  ck('and the board agrees with the search', real.every((v, i) => v === wins(some[i])), real.map((v, i) => v !== wins(some[i]) && some[i]).filter(Boolean).slice(0, 3));
  const GOOD = await RUN(pg, 't_if', prog('repeat6(if:treeAhead(chop) move)'));
  ck('with one, four blocks do it', GOOD.won, GOOD);
  const FL = await pg.evaluate(async () => {
    const SI = window.setInterval; window.setInterval = () => 0;
    academyEnter(5); mgRobot.program = [{ t: 'chop', uid: 1 }, { t: 'move', uid: 2 }, { t: 'chop', uid: 3 }, { t: 'move', uid: 4 }, { t: 'chop', uid: 5 }]; mgRun();
    let n = 0; while (mgState.running && n++ < 99) mgTick();
    const end = { x: mgState.robot.x, cut: [...mgState.robot.cut], left: mgState.robot.flowers.size, trees: mgState.robot.trees.size };
    mgReset(); const back = mgState.robot.flowers.size; window.setInterval = SI;
    return { end, back, list: mgCondList() };
  });
  ck('a 🪓 cuts the 🌼 in front of it, and the run ends there', FL.end.cut.join() === '3_1' && FL.end.left === 2 && FL.end.trees === 1, FL);
  ck('↺ plants it again', FL.back === 3, FL);
  ck('the questions offered are the ones this board can answer', FL.list.join() === 'blocked,treeAhead', FL.list);

  console.log('▶ 3. blocks go where the child thinks they go');
  const E = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    const S = l => l.map(q => q.t + (q.body ? '[' + S(q.body) + ']' : '') + (q.els && q.els.length ? '{' + S(q.els) + '}' : '')).join(' ');
    const shape = () => S(mgRobot.program), o = {};
    const fresh = () => { mgRobot.program = []; mgRobot.hist = []; selBlock = null; elseSel = null; selAuto = null; selHole = null; programChanged(); };
    const el = q => document.querySelector(q), row = q => el('#programEl .blk[data-uid="' + q.uid + '"]');
    academyEnter(5); await w(200);
    /* done on the ❓ If is back in the 🔁 it sits in */
    fresh(); addBlock('repeat'); addBlock('if'); addBlock('chop');
    o.slots = document.querySelectorAll('#programEl .slot').length;
    el('.slot .slot-ok').click(); addBlock('move'); o.nested = shape();
    el('.slot .slot-ok').click(); addBlock('chop'); o.out = shape(); o.noSlot = !el('#programEl .slot');
    /* a tap on the loop is the same as its Done */
    fresh(); addBlock('repeat'); addBlock('if'); addBlock('chop'); row(selBlock).click(); addBlock('move'); o.tapOut = shape();
    o.noElse = !el('#programEl .elserow');
    /* two blocks after a picked one keep the order they were tapped in */
    fresh(); addBlock('move'); addBlock('chop'); row(mgRobot.program[0]).click(); addBlock('repeat'); el('.slot .slot-ok').click(); o.after = shape();
    fresh(); addBlock('move'); addBlock('move'); row(mgRobot.program[0]).click(); addBlock('chop'); addBlock('move'); addBlock('chop'); o.order = shape();
    /* a wrong block: 🗑, and the next one goes where it was */
    academyEnter(1); await w(200);
    fresh(); ['move', 'turnL', 'move', 'move'].forEach(t => addBlock(t));
    row(mgRobot.program[1]).click(); el('#delBlk').click(); o.hole = !!el('#programEl > .slot') && [...el('#programEl').children].indexOf(el('.slot'));
    addBlock('turnR'); o.filled = shape(); addBlock('turnL'); o.caret = shape();
    el('.slot .slot-ok').click(); addBlock('move'); o.closed = shape();
    /* the last of a loop taken out: the loop goes on taking blocks */
    academyEnter(4); await w(200);
    fresh(); addBlock('repeat'); addBlock('move'); addBlock('turnL'); row(mgRobot.program[0].body[1]).click(); el('#delBlk').click(); addBlock('chop'); o.lastOut = shape();
    /* ↑ ↓ go through the loop as it is read */
    fresh(); addBlock('repeat'); addBlock('chop'); el('.slot .slot-ok').click(); addBlock('move');
    row(mgRobot.program[1]).click(); el('#mvUp').click(); o.up1 = shape(); el('#mvUp').click(); o.up2 = shape(); el('#mvUp').click(); o.up3 = shape();
    el('#mvDn').click(); el('#mvDn').click(); el('#mvDn').click(); o.down = shape();
    /* two quick taps on a 🔁 do not throw it away, in a lesson */
    selBlock = null; renderProgram(); row(mgRobot.program[0]).click(); row(mgRobot.program[0]).click(); o.twice = shape();
    /* ▶ lets go of a block picked by hand, never of a loop that is taking */
    const SI = window.setInterval; window.setInterval = () => 0;
    selBlock = mgRobot.program[1]; selAuto = null; renderProgram(); $('runBtn').click(); await w(60); o.letGo = !selBlock && !$('selActions').classList.contains('show'); mgStop();
    fresh(); addBlock('repeat'); addBlock('chop'); $('runBtn').click(); await w(60); o.kept = selBlock && selBlock.t; mgStop(); window.setInterval = SI;
    /* an undo brings it all back */
    fresh(); addBlock('repeat'); addBlock('chop'); addBlock('move'); doUndo(); o.undo = shape(); o.undoSlot = !!el('#programEl .slot');
    return o;
  });
  ck('one place at a time takes blocks', E.slots === 1, E);
  ck('Done on an ❓ If inside a 🔁 goes back to the 🔁', E.nested === 'repeat[if[chop] move]', E.nested);
  ck('Done on that goes back to the program', E.out === 'repeat[if[chop] move] chop' && E.noSlot, E.out);
  ck('a tap on the block itself is the same Done', E.tapOut === 'repeat[if[chop] move]', E.tapOut);
  ck('the first ❓ If has no Else to read', E.noElse, E);
  ck('blocks tapped after a picked one keep their order', E.order === 'move chop move chop move' && E.after === 'move repeat[] chop', [E.order, E.after]);
  ck('🗑 keeps the place, and says so', E.hole === 1, E.hole);
  ck('the next block goes there, and the one after it goes on from there', E.filled === 'move turnR move move' && E.caret === 'move turnR turnL move move', [E.filled, E.caret]);
  ck('Done closes it', E.closed === 'move turnR turnL move move move', E.closed);
  ck('the last block of a loop taken out, the loop takes the next', E.lastOut === 'repeat[move chop]', E.lastOut);
  ck('↑ takes a block into the loop above it, through it and out', E.up1 === 'repeat[chop move]' && E.up2 === 'repeat[move chop]' && E.up3 === 'move repeat[chop]', [E.up1, E.up2, E.up3]);
  ck('and ↓ all the way back', E.down === 'repeat[chop] move', E.down);
  ck('a double tap in a lesson deletes nothing', E.twice === 'repeat[chop] move', E.twice);
  ck('▶ lets go of a picked block, so its menu is not over the loop\'s +', E.letGo, E);
  ck('but a loop that is taking blocks goes on', E.kept === 'repeat', E.kept);
  ck('an undo leaves no place open that is not there', E.undo === 'repeat[chop]' && !E.undoSlot, E);

  console.log('▶ 4. lessons 5 and 6 with real taps');
  for (const [name, page, L] of [['en', pg, 'en'], ['he', he.pg, 'he']]) {
    const tap = async (sel, o = {}) => { const q = await page.locator(sel).first().boundingBox(); if (!q) throw new Error('nothing to tap: ' + sel);
      await page.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); await wait(o.w || 420); };
    const seen = sel => page.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const q = e.getBoundingClientRect();
      const at = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !!at && (e === at || e.contains(at)); }, sel);
    const enter = i => page.evaluate(i => { document.querySelectorAll('#ccCele').forEach(e => e.remove()); player.mgSpeed = 4;
      for (const t of TUTS) delete player.academy[t.id]; for (const t of TUTS.slice(0, i)) player.academy[t.id] = 1; academyEnter(i); }, i);
    const say = () => page.evaluate(() => $('mgSayMain').textContent);
    const done = async () => { for (let i = 0; i < 250; i++) { if (await page.evaluate(() => !!document.querySelector('#ccCele') || (!mgState.running && $('mgSay').classList.contains('miss')))) return; await wait(100); } };
    await enter(4); await wait(700);
    await tap('#palette .pblk[data-t="repeat"]');
    const s1 = await page.evaluate(() => { const s = document.querySelector('.slot'); const q = s.getBoundingClientRect(), ok = s.querySelector('.slot-ok').getBoundingClientRect();
      return { t: s.innerText.replace(/\s+/g, ' ').trim(), h: Math.round(q.height), ok: [Math.round(ok.width), Math.round(ok.height)] }; });
    ck(`${name}: the place in the new 🔁 is said in the player's language`, L === 'en' ? /new blocks go in here.*Done/.test(s1.t) : !/[A-Za-z]/.test(s1.t) && /סיימתי/.test(s1.t), s1);
    await tap('#palette .pblk[data-t="chop"]'); await tap('#palette .pblk[data-t="move"]');
    await tap('#runBtn'); await done(); await wait(300);
    ck(`${name}: three times round, and it asks for a bigger number`, /2/.test(await say()) && await seen('#programEl .blk.c-loops .pbtn[data-p="inc"]'), await say());
    await tap('#programEl .blk.c-loops .pbtn[data-p="inc"]'); await tap('#programEl .blk.c-loops .pbtn[data-p="inc"]');
    await tap('#runBtn'); await done(); await wait(700);
    const w5 = await page.evaluate(() => { const c = $('ccCele'); return c && { t: c.querySelector('.cc-title').textContent, got: [...c.querySelectorAll('.acad-b')].map(e => e.textContent.trim()), latin: /[A-Za-z]{2,}/.test(c.innerText) }; });
    ck(`${name}: lesson 5's card is about the loop: 3 blocks did the work of 10`, !!w5 && /3/.test(w5.t) && /10/.test(w5.t) && w5.got.length === 1 && (L === 'en' || !w5.latin), w5);
    /* lesson 6: the words on the screen, in their order */
    await enter(5); await wait(700);
    await tap('#palette .pblk[data-t="repeat"]'); await tap('#palette .pblk[data-t="if"]');
    ck(`${name}: an ❓ If asks its question as it lands`, await page.evaluate(() => wedPickIsOpen() && document.querySelectorAll('#wedGrid .wtile').length === 2));
    await tap('#wedGrid .wtile[data-v="treeAhead"]'); await tap('#palette .pblk[data-t="chop"]');
    await tap('.slot .slot-ok'); await tap('#palette .pblk[data-t="move"]');
    await tap('#runBtn'); await done(); await wait(300);
    const m6 = await page.evaluate(() => ({ s: $('mgSayMain').textContent, trees: mgState.robot.trees.size, cut: mgState.robot.cut.size }));
    ck(`${name}: following the lesson chops two trees and no flower`, m6.trees === 1 && m6.cut === 0, m6);
    await wait(500);
    ck(`${name}: the number it asks for is in sight, wherever the run left the list`, await seen('#programEl .blk.c-loops .pbtn[data-p="inc"]'));
    /* three quick taps in one place: nothing moves under the finger (v288) */
    const plus = await page.locator('#programEl .blk.c-loops .pbtn[data-p="inc"]').boundingBox();
    for (let i = 0; i < 3; i++) { await page.touchscreen.tap(plus.x + plus.width / 2, plus.y + plus.height / 2); await wait(110); }
    const n6 = await page.evaluate(() => [mgRobot.program[0].n, $('editor').classList.contains('lv-mini')]);
    ck(`${name}: + tapped three times is three more`, n6[0] === 6 && !n6[1], n6);
    await tap('#runBtn'); await done(); await wait(700);
    const w6 = await page.evaluate(() => { const c = $('ccCele'); return c && { t: c.innerText.replace(/\s+/g, ' ').trim(), got: c.querySelectorAll('.acad-b').length,
      labels: [...c.querySelectorAll('.acad-b')].map(e => e.getAttribute('aria-label')) }; });
    ck(`${name}: and the number wins it; the card shows all seven blocks`, !!w6 && w6.got === 7 && w6.labels.every(Boolean) && (L === 'en' || !/[A-Za-z]{2,}/.test(w6.t + w6.labels)), w6);
  }

  console.log('▶ 5. the win card says what was learned');
  for (const [id, src, title] of [['t_move', 'move move move move', 'You wrote your first program!'], ['t_turn', 'move move move turnR move move move', 'You can steer a robot!'],
    ['t_chop', 'move move move chop', 'You can chop wood!'], ['t_collect', 'move move move move collect', 'You can pick things up!'], ['t_while', 'whileLoop:treeAhead(chop move)', 'It stops by itself: no counting!']]) {
    const get = async page => { await RUN(page, id, prog(src)); await wait(700);
      return page.evaluate(() => { const c = $('ccCele'); return c && { t: c.querySelector('.cc-title').textContent.trim(), all: c.innerText.replace(/\s+/g, ' '), n: c.querySelectorAll('.acad-b').length }; }); };
    const e = await get(pg), h = await get(he.pg);
    ck(`${id}: ${title}`, !!e && e.t === title && e.n >= 1 && !!h && !/[A-Za-z]{2,}/.test(h.all), [e, h]);
  }

  console.log('▶ 6. the robot in the top row keeps its antenna');
  const A = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    academyEnter(1); await w(700);
    const o = $('mgOver'), c = $('mgCanvas'), read = () => { const g = o.getContext('2d').getImageData(0, 0, o.width, o.height).data; let n = 0; for (let i = 3; i < g.length; i += 4) if (g[i] > 40) n++; return n; };
    const q = o.getBoundingClientRect(), r = c.getBoundingClientRect(), s = $('mgSay').getBoundingClientRect();
    const out = { up: !o.hidden, px: read(), sits: Math.abs(q.bottom - r.top) < 1.5 && Math.abs(q.left - r.left) < 2, words: q.top >= s.bottom - 8, taps: getComputedStyle(o).pointerEvents };
    mgRobot.program = [{ t: 'move', uid: 1 }]; programChanged(); lvMini(true); await w(500);
    const q2 = o.getBoundingClientRect(), r2 = c.getBoundingClientRect();
    out.mini = r2.width < r.width - 10 && Math.abs(q2.bottom - r2.top) < 1.5 && Math.abs(q2.width - r2.width) < 3;
    mgState.robot.y = 2; await w(120); mgDraw(); out.down = o.hidden;
    mgState.robot.y = 0; await w(120); mgDraw(); out.again = !o.hidden;
    academyEnter(0); await w(400); out.other = $('mgOver').hidden;
    return out;
  });
  ck('what stands past the board\'s edge is drawn on it', A.up && A.px > 30 && A.sits, A);
  ck('not over the words, and nothing taps it', A.words && A.taps === 'none', A);
  ck('it steps back with the board', A.mini, A);
  ck('and is there only while the robot is up there', A.down && A.again && A.other, A);

  ck('no page errors', errs.length === 0 && he.errs.length === 0, [errs, he.errs]);
  await b.close();
  console.log(fail ? `\n❌ ${fail} failed, ${pass} passed` : `\n✅ all ${pass} checks passed`);
  process.exit(fail ? 1 : 0);
})();
