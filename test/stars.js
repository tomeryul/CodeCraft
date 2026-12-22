/* ⭐ Three stars a level (js/game/stars.js): every Puzzle Chapter level is
   worth up to three stars — solved, solved in fewer blocks, solved as short
   as the game's own `sol` — shown on the win card, over the board and on
   the chapter cards, kept in the save and paid for once.

   What would make it a bad feature is checked here: a level whose three
   stars cannot be reached, a star paid twice or for a win nobody ran, a
   best that goes DOWN on a worse replay, a save that loses them or trusts
   junk from a file, a board that changes size when the line appears, a
   star line on a level that has no stars, or a word of English in Hebrew.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/stars.js */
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

async function open(he) {
  const b = await chromium.launch(LAUNCH);
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  if (he) await pg.addInitScript(() => { try { localStorage.setItem('codecraft_lang', 'he'); } catch (_) {} });
  await pg.route(/supabase\.co/, r => r.abort());
  await pg.goto(APP); await wait(1200);
  await pg.selectOption('#ageMonth', '6');
  await pg.selectOption('#ageYear', String(new Date().getFullYear() - 30));
  await pg.click('#ageGo'); await wait(400);
  await pg.evaluate(() => $('playBtn').click()); await wait(1800);
  await pg.evaluate(() => {
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false);
    player.fresh = false;
    /* every chapter already cleared, so a last level pays no chapter reward
       and every coin that moves below is a star's */
    for (const p of PUZZLE_PACKS) player.projects['pack_' + p.id] = 1;
    /* the win card's words, taken instead of shown (the card tears the
       board down when it closes) */
    window.__cards = [];
    CC_EXTRAS.celebrate = (ic, kick, title, desc) => { __cards.push(desc); };
    /* a real ▶ run of `prog` on level i of pack p, ticked by hand */
    window.__play = (p, i, prog) => {
      delete player.projPrograms['pack_' + p.id + '_' + i];
      packEnter(p, i);
      applyProg(mgRobot, JSON.parse(JSON.stringify(prog)));
      const size = progSize(mgRobot), c0 = coins, n0 = __cards.length;
      const origSI = window.setInterval; window.setInterval = () => 0;
      mgRun();
      for (let t = 0; t < 2000 && mgState && mgState.running; t++) mgTick();
      window.setInterval = origSI;
      const r = { size, paid: coins - c0, best: starsGet('pack_' + p.id + '_' + i),
        card: __cards.length > n0 ? __cards[__cards.length - 1] : null, line: $('mgStars').textContent };
      if (mgState) mgExit(false);
      return r;
    };
    /* `sol` with k blocks that do nothing in front: a 🔁 Repeat 1 with nothing in it */
    window.__pad = (sol, k) => {
      const s = JSON.parse(JSON.stringify(sol)), pad = Array.from({ length: k }, () => ({ t: 'repeat', n: 1, body: [] }));
      if (Array.isArray(s)) return pad.concat(s);
      s.main = pad.concat(s.main || []); return s;
    };
  });
  return { b, pg, errs };
}

(async () => {
  let { b, pg, errs } = await open(false);

  console.log('▶ every level has three stars a child can reach');
  const T = await pg.evaluate(() => PUZZLE_PACKS.flatMap(p => p.stages.map((s, i) => {
    const t = starTiers(s), n = starSize(s.sol);
    return { id: p.id + i, max: s.maxBlocks, sol: n, t,
      solStars: starsFor(s, n), maxStars: starsFor(s, s.maxBlocks), over: starsFor(s, s.maxBlocks + 1),
      ordered: t[0] >= t[1] && t[1] >= t[2] && t[2] >= 1 };
  })));
  ck('34 chapter levels, every one with a `sol`', T.length === 34, T.length);
  ck('the three limits never cross: ★ ≥ ★★ ≥ ★★★ blocks', T.every(l => l.ordered), T.filter(l => !l.ordered));
  ck('the game\'s own solution fits its budget, and is worth all three',
    T.every(l => l.sol <= l.max && l.solStars === 3), T.filter(l => !(l.sol <= l.max && l.solStars === 3)));
  ck('a solve that uses the whole budget is worth at least one, and only three when the budget IS the solution',
    T.every(l => l.maxStars >= 1 && (l.maxStars === 3) === (l.sol === l.max)), T.map(l => l.id + ':' + l.maxStars));
  ck('★★ sits halfway between the solution and the budget',
    T.every(l => l.t[1] === Math.floor((l.sol + l.max) / 2)), T.map(l => l.id + ':' + l.t.join('/')));
  ck('over the budget (⏭ Step never checks it) is still a solve: one star', T.every(l => l.over === 1), T.map(l => l.over));
  ck('the stars on offer add up to 102', await pg.evaluate(() => starsTotal()[1]) === 102);

  console.log('▶ a real run of every level\'s own solution earns three, paid once');
  const R = await pg.evaluate(() => PUZZLE_PACKS.flatMap(p => p.stages.map((s, i) => {
    const a = __play(p, i, s.sol), again = __play(p, i, s.sol);
    return { id: p.id + i, a: { best: a.best, paid: a.paid, card: !!a.card && a.card.indexOf('aria-label="3 of 3 stars"') >= 0 },
      again: { best: again.best, paid: again.paid } };
  })));
  ck('every level, played with its own solution, wins three stars',
    R.every(r => r.a.best === 3 && r.a.card), R.filter(r => !(r.a.best === 3 && r.a.card)));
  ck('…and pays 10 🪙 a star, 30 in all, the first time', R.every(r => r.a.paid === 30), R.map(r => r.id + ':' + r.a.paid));
  ck('solving it again pays nothing and keeps three', R.every(r => r.again.paid === 0 && r.again.best === 3), R.filter(r => r.again.paid));
  ck('all 102 stars are in player.stars', await pg.evaluate(() => starsTotal()[0]) === 102);

  console.log('▶ fewer stars for a longer program, and the best never goes down');
  const P = await pg.evaluate(() => {
    player.stars = {};
    const p = PUZZLE_PACKS.find(x => x.id === 'machine'), s = p.stages[3];   // The Full Machine: 4 of 10
    const one = __play(p, 3, __pad(s.sol, 6));       // 10 blocks: the whole budget
    const two = __play(p, 3, __pad(s.sol, 3));       // 7: halfway
    const worse = __play(p, 3, __pad(s.sol, 6));     // back to 10 after two
    const three = __play(p, 3, s.sol);
    const strip = c => c.replace(/<[^>]+>/g, '|').split('|').map(x => x.trim()).filter(Boolean);
    return { one: { size: one.size, best: one.best, paid: one.paid, words: strip(one.card) },
      two: { size: two.size, best: two.best, paid: two.paid, words: strip(two.card) },
      worse: { best: worse.best, paid: worse.paid, words: strip(worse.card) },
      three: { best: three.best, paid: three.paid, words: strip(three.card) } };
  });
  ck('the whole budget (10 of 10): one star, 10 🪙', P.one.size === 10 && P.one.best === 1 && P.one.paid === 10, P.one);
  ck('…and the card says how many it took and what the next star asks for',
    P.one.words.indexOf('You used 10 blocks. Can you do it in 7?') >= 0, P.one.words);
  ck('7 of 10: two stars, and only the new one is paid', P.two.best === 2 && P.two.paid === 10, P.two);
  ck('a worse replay keeps the best and says so', P.worse.best === 2 && P.worse.paid === 0 &&
    P.worse.words.indexOf('Your best is still 2 stars.') >= 0, P.worse);
  ck('as short as the game\'s own: three, and the third one paid',
    P.three.best === 3 && P.three.paid === 10 && P.three.words.indexOf('As short as it gets!') >= 0 &&
    P.three.words.indexOf('+10 🪙 for new stars') >= 0, P.three);

  console.log('▶ only a run counts, and an answer the hints gave away is worth one');
  const H = await pg.evaluate(() => {
    player.stars = {};
    const p = PUZZLE_PACKS[0], c0 = coins, n0 = __cards.length;
    /* the smoke suite's way: a win nobody ran */
    packEnter(p, 0); packStageSolved(); const ran = { paid: coins - c0, best: starsGet('pack_maze_0'), card: __cards[n0] };
    mgExit(false);
    /* a run after the hint ladder showed enough of `sol` to copy */
    const s = p.stages[1];
    packEnter(p, 1); applyProg(mgRobot, JSON.parse(JSON.stringify(s.sol))); mgState.solShown = true;
    const origSI = window.setInterval; window.setInterval = () => 0;
    mgRun(); for (let t = 0; t < 900 && mgState && mgState.running; t++) mgTick();
    window.setInterval = origSI;
    const shown = { best: starsGet('pack_maze_1'), card: __cards[__cards.length - 1] };
    if (mgState) mgExit(false);
    /* a ⏭ Step run counts like a ▶ one */
    packEnter(p, 2); applyProg(mgRobot, JSON.parse(JSON.stringify(p.stages[2].sol)));
    for (let t = 0; t < 900 && mgState && (t === 0 || mgState.running); t++) mgStep();
    const stepped = starsGet('pack_maze_2');
    if (mgState) mgExit(false);
    return { ran, shown, stepped };
  });
  ck('a win nobody ran (packStageSolved by hand) earns no star and no coin',
    H.ran.paid === 0 && H.ran.best === 0 && H.ran.card.indexOf('star-win') < 0, H.ran);
  ck('a solve after the hints showed the answer is one star, and the card says why',
    H.shown.best === 1 && H.shown.card.indexOf('Solve it without the answer hints for more stars.') >= 0, H.shown);
  ck('stepping through a solution with ⏭ counts like running it', H.stepped === 3, H);

  console.log('▶ over the board');
  const B = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const on = () => $('mgStars').classList.contains('on') && $('mgStars').getClientRects().length > 0;
    const out = {};
    player.stars = { pack_maze_1: 2 };
    const p = PUZZLE_PACKS[0];
    /* (a level is one screen since v256 and glides to full height as it
       opens: the first look is once it is there) */
    packEnter(p, 0); setTab('board'); await wait(900);
    const w0 = $('mgCanvas').getBoundingClientRect();
    out.fresh = { on: on(), text: $('mgStars').textContent, lit: $('mgStars').querySelectorAll('.star.on').length,
      label: document.querySelector('#mgStars .star-row') ? document.querySelector('#mgStars .star-row').getAttribute('aria-label') : null };
    /* win it: the line changes, the board does not move */
    const origSI = window.setInterval; window.setInterval = () => 0;
    applyProg(mgRobot, JSON.parse(JSON.stringify(p.stages[0].sol)));
    mgRun(); for (let t = 0; t < 900 && mgState && mgState.running; t++) mgTick();
    window.setInterval = origSI; await wait(350);
    const w1 = $('mgCanvas').getBoundingClientRect();
    out.won = { text: $('mgStars').textContent, lit: $('mgStars').querySelectorAll('.star.on').length };
    out.moved = [w0, w1].map(w => [w.top, w.width, w.height].map(Math.round).join());
    out.same = Math.abs(w0.width - w1.width) < 1 && Math.abs(w0.height - w1.height) < 1 && Math.abs(w0.top - w1.top) < 1;
    /* the board is fitted with the line already there: the same size as a
       fit made from scratch a moment later */
    mgFitReset(); mgDraw(); await wait(50);
    const w2 = $('mgCanvas').getBoundingClientRect();
    out.settled = Math.abs(w1.width - w2.width) < 1;
    mgExit(false);
    packEnter(p, 1); setTab('board'); await wait(100);
    out.second = { text: $('mgStars').textContent, lit: $('mgStars').querySelectorAll('.star.on').length };
    mgExit(false);
    packEnter(PUZZLE_PACKS.find(x => x.id === 'bugs'), 0); setTab('board'); await wait(100);
    out.bug = $('mgStars').textContent;
    mgExit(false);
    /* no line where there are no stars: a lesson, a build, the designer, a pack of your own */
    academyEnter(0); await wait(50); out.lesson = on(); mgExit(false);
    mgEnter(PROJECTS[0]); await wait(50); out.build = on(); mgExit(false);
    window.confirm = () => true;
    mgEnterCreator(); await wait(50); out.designer = on(); mgExit(false);
    packEnter({ id: 'my_1', name: 'Mine', em: '🎬', stages: [JSON.parse(JSON.stringify(p.stages[0]))] }, 0);
    await wait(50); out.own = on(); mgExit(false);
    out.after = on();
    return out;
  });
  ck('a chapter level shows its best and what all three ask for, before the first run',
    B.fresh.on && B.fresh.lit === 0 && B.fresh.text === '3 stars: 10 blocks or fewer' && B.fresh.label === '0 of 3 stars', B.fresh);
  ck('after the win it shows the three it has', B.won.text === 'All 3 stars!' && B.won.lit === 3, B.won);
  ck('the board stays exactly where it was from the first look to the win', B.same && B.settled, B);
  ck('a level with two says what the next one asks for',
    B.second.text === 'Next star: 5 blocks or fewer' && B.second.lit === 2, B.second);
  ck('a level whose budget is its solution says one solve is all three', B.bug === 'Solve it for all 3 stars', B.bug);
  ck('no star line on a lesson, a build, the designer or a pack of your own, nor after leaving',
    !B.lesson && !B.build && !B.designer && !B.own && !B.after, B);

  console.log('▶ the Island Path and the Play tab');
  /* v254: the chapters are one road of stops (js/game/island.js) */
  const C = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    player.stars = { pack_maze_0: 3, pack_maze_1: 1, pack_gap_2: 2 };
    for (const k of Object.keys(player.projects)) if (/^pack_/.test(k)) delete player.projects[k];
    hubPage('puzzles'); await wait(300);
    const regs = [...document.querySelectorAll('#projList .isl-reg')];
    const reg = i => {
      const c = regs[i];
      return { sum: c.querySelector('.star-sum') ? c.querySelector('.star-sum').textContent.trim() : null,
        label: c.querySelector('.star-sum') ? c.querySelector('.star-sum').getAttribute('aria-label') : null,
        dots: [...c.querySelectorAll('.isl-stop')].map(d => d.querySelectorAll('.star-mini .star.on').length + (d.classList.contains('done') ? 'd' : '')) };
    };
    const out = { n: regs.length, maze: reg(0), gap: reg(1), keys: reg(2) };
    /* a stop behind you is still the door into its level */
    regs[0].querySelectorAll('.isl-stop')[1].click(); await wait(50);
    out.door = !!(mgState && mgState.packCtx && mgState.packCtx.packId === 'maze' && mgState.packCtx.i === 1);
    if (mgState) mgExit(false);
    hubOpen('play'); await wait(300);
    const t = [...document.querySelectorAll('#hubBody .hub-tile')].find(x => /Island Path/.test(x.textContent));
    out.tile = t ? t.querySelector('.ht-n').textContent.replace(/\s+/g, ' ').trim() : null;
    hubClose && hubClose();
    return out;
  });
  ck('every region of the path has its stars by its name', C.n === 7 && C.maze.sum === '4/12' && C.gap.sum === '2/12' && C.keys.sum === '0/12', C);
  ck('…read out as a sentence, not as shapes', C.maze.label === '4 of 12 stars', C.maze);
  ck('each stop carries its own stars, and is done once it has one',
    C.maze.dots.join() === '3d,1d,0,0' && C.gap.dots.join() === '0,0,2d,0', C);
  ck('a stop behind you still opens its own level', C.door === true, C);
  ck('the Play tab counts the stops walked', C.tile === '3/34', C.tile);

  console.log('▶ the save');
  const S = await pg.evaluate(() => {
    player.stars = { pack_maze_0: 3, pack_algo_6: 2 };
    const d = JSON.parse(JSON.stringify(buildSave()));
    player.stars = {};
    applySave(d);
    const kept = JSON.stringify(player.stars);
    /* a save from a file somebody else wrote */
    d.player.stars = JSON.parse('{"pack_maze_0":9,"pack_gap_1":2,"pack_maze_0<img>":3,"x":3,"pack_keys_2":"3",' +
      '"pack_keys_3":-1,"__proto__":{"polluted":3},"constructor":3}');
    applySave(d);
    const clean = JSON.stringify(player.stars);
    d.player.stars = 'lots';
    applySave(d);
    const junk = JSON.stringify(player.stars);
    delete d.player.stars;
    applySave(d);
    const old = JSON.stringify(player.stars) + '|' + starsTotal()[0];
    return { kept, clean, junk, old, polluted: ({}).polluted === undefined };
  });
  ck('stars survive a save and a load (the cloud save is the same object)', S.kept === '{"pack_maze_0":3,"pack_algo_6":2}', S);
  ck('a save from a file keeps only real levels and 1–3 stars', S.clean === '{"pack_gap_1":2,"pack_keys_2":3}' && S.polluted, S);
  ck('…and anything that is not a list of stars is no stars', S.junk === '{}', S);
  ck('a save from before stars loads with none', S.old === '{}|0', S);

  ck('no page errors in English', errs.length === 0, errs);
  await b.close();

  console.log('▶ in Hebrew');
  ({ b, pg, errs } = await open(true));
  const HE = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const words = el => {
      const out = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode());) if (/[A-Za-z]{2,}/.test(n.nodeValue)) out.push(n.nodeValue.trim());
      el.querySelectorAll('[aria-label]').forEach(e => { if (/[A-Za-z]{2,}/.test(e.getAttribute('aria-label'))) out.push('@' + e.getAttribute('aria-label')); });
      return out;
    };
    const out = {};
    player.stars = { pack_maze_1: 1 };
    const p = PUZZLE_PACKS.find(x => x.id === 'machine');
    packEnter(p, 3); setTab('board'); await wait(300);
    out.line0 = words($('mgStars'));
    out.text0 = $('mgStars').textContent;
    const origSI = window.setInterval; window.setInterval = () => 0;
    applyProg(mgRobot, __pad(p.stages[3].sol, 6));
    mgRun(); for (let t = 0; t < 900 && mgState && mgState.running; t++) mgTick();
    window.setInterval = origSI;
    out.card = __cards[__cards.length - 1];
    /* put the card's words on the page the way the card does, and let the
       Hebrew layer at them */
    const box = document.createElement('div'); box.className = 'cc-desc'; box.innerHTML = out.card;
    document.body.appendChild(box); await wait(300);
    out.cardWords = words(box); out.cardText = box.textContent;
    box.remove();
    out.line1 = words($('mgStars'));
    if (mgState) mgExit(false);
    /* and all three: the other sentences of the card and the line */
    packEnter(p, 3); setTab('board'); await wait(100);
    window.setInterval = () => 0;
    applyProg(mgRobot, JSON.parse(JSON.stringify(p.stages[3].sol)));
    mgRun(); for (let t = 0; t < 900 && mgState && mgState.running; t++) mgTick();
    window.setInterval = origSI;
    const box2 = document.createElement('div'); box2.className = 'cc-desc'; box2.innerHTML = __cards[__cards.length - 1];
    document.body.appendChild(box2); await wait(300);
    out.cardWords = out.cardWords.concat(words(box2)); box2.remove();
    await wait(100);
    out.line1 = out.line1.concat(words($('mgStars')));
    out.text1 = $('mgStars').textContent;
    if (mgState) mgExit(false);
    packEnter(PUZZLE_PACKS[0], 1); setTab('board'); await wait(300);
    out.line2 = words($('mgStars')); out.text2 = $('mgStars').textContent;
    mgExit(false);
    packEnter(PUZZLE_PACKS.find(x => x.id === 'bugs'), 0); setTab('board'); await wait(300);
    out.line3 = words($('mgStars'));
    mgExit(false);
    hubPage('puzzles'); await wait(400);
    out.cards = [...document.querySelectorAll('#projList .star-sum')].flatMap(e => words(e.parentNode));
    return out;
  });
  ck('the line over the board is Hebrew, before and after a win',
    HE.line0.length === 0 && HE.line1.length === 0 && HE.line2.length === 0 && HE.line3.length === 0, HE);
  ck('…and keeps its numbers', /4/.test(HE.text0) && /5/.test(HE.text2), [HE.text0, HE.text2]);
  ck('the win card\'s stars are Hebrew, numbers and all',
    HE.cardWords.length === 0 && /10/.test(HE.cardText) && /7/.test(HE.cardText), HE.cardWords.concat([HE.cardText]));
  ck('the chapter cards\' star counts are read out in Hebrew', HE.cards.length === 0, HE.cards);
  ck('no page errors in Hebrew', errs.length === 0, errs);
  await b.close();

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
