/* 🧩 The Daily Puzzle (js/game/daygen.js, js/game/daily.js).
   One puzzle a day, the same for everybody, made from the date with no
   server to ask. What would make that a bad promise is held here:
     · a day whose puzzle cannot be solved, or whose "bug" already works —
       three years of days are made, and the board's own interpreter runs
       every solution and every buggy program;
     · two children with two different puzzles on one date: forty days are
       pinned to a fingerprint, so a change to the maker fails here before
       it splits the players who updated from the ones who did not;
     · a link that prints coins, crashes the game or carries a name;
     · anything that scolds: a streak, a countdown, a missed day;
     · a word of English on any of it in Hebrew.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/daily.js */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const CHROME = process.env.CHROME_PATH || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const LAUNCH = fs.existsSync(CHROME) ? { executablePath: CHROME } : {};
const APP = 'file://' + path.join(ROOT, 'index.html');

let pass = 0, fail = 0;
const ck = (n, ok, d) => { ok ? pass++ : fail++;
  console.log((ok ? '  ✅ ' : '  ❌ ') + n + (ok ? '' : ' — ' + JSON.stringify(d))); };
const wait = ms => new Promise(r => setTimeout(r, ms));

/* The forty days from the first one, hashed. If this fails, daygen.js has
   been changed: read its header before you touch this number — the maker of
   days that have already been played can never change. */
const PINNED = '57a875afa4c72078';
const DAYS = 1100;

const G = new Function(fs.readFileSync(path.join(ROOT, 'js/game/daygen.js'), 'utf8') + ';return CC_DAYGEN;')();
const next = (d, n) => { const t = new Date(Date.UTC((d / 1e4) | 0, ((d / 100) | 0) % 100 - 1, d % 100 + n));
  return t.getUTCFullYear() * 1e4 + (t.getUTCMonth() + 1) * 100 + t.getUTCDate(); };

/* a player past the Academy, in a world that has woken up */
const GROWN = () => { for (const t of TUTS) player.academy[t.id] = 1; player.fresh = false; player.level = 4;
  tut.done = true; isNew = false; coins = 400; player.lastGift = new Date().toDateString(); };

const browsers = [];
async function open(o) {
  o = o || {};
  const b = await chromium.launch(LAUNCH); browsers.push(b);
  const cx = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, hasTouch: true, isMobile: true,
    timezoneId: o.tz || 'Asia/Jerusalem' });
  const pg = await cx.newPage();
  const errs = [], net = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.route(/^https?:/, r => { net.push(r.request().url()); r.abort(); });
  await pg.addInitScript(he => { try { localStorage.setItem('codecraft_lang', he ? 'he' : 'en'); } catch (_) {} }, !!o.he);
  await pg.goto(APP + (o.hash || '')); await wait(900);
  await pg.evaluate(() => ageSet(false)); await wait(250); // under 13: no account, no Community
  if (!o.fresh) await pg.evaluate(GROWN);
  await pg.evaluate(() => $('playBtn').click()); await wait(o.after || 1300);
  net.length = 0;
  return { b, pg, errs, net };
}
/* run a program on the open level to its end, at once, and wait for the card */
const solve = (pg, prog) => pg.evaluate(async p => {
  applyProg(mgRobot, p || mgState.proj.sol); programChanged();
  const SI = window.setInterval; window.setInterval = () => 0;
  mgRun();
  for (let i = 0; i < 4000 && mgState && mgState.running; i++) mgTick();
  window.setInterval = SI;
  for (let i = 0; i < 40 && !document.getElementById('ccCele'); i++) await new Promise(r => setTimeout(r, 60));
  const c = document.getElementById('ccCele');
  return c ? c.innerText : null;
}, prog || null);

/* ---------------- the maker, on its own ---------------- */
function maker() {
  console.log('▶ the maker: a date in, a puzzle out');
  let d = G.FIRST, nul = [], big = [], diff = [], worst = 0;
  const kinds = {}, week = [];
  for (let i = 0; i < DAYS; i++, d = next(d, 1)) {
    const t = process.hrtime.bigint(), p = G.make(d); worst = Math.max(worst, Number(process.hrtime.bigint() - t) / 1e6);
    if (!p) { nul.push(d); continue; }
    if (i < 200 && JSON.stringify(p) !== JSON.stringify(G.make(d))) diff.push(d);
    if (p.gw > 8 || p.gh > 6 || p.gw < p.gh) big.push([d, p.gw, p.gh]);
    kinds[p.kind] = (kinds[p.kind] || 0) + 1;
    week[G.weekday(d)] = (week[G.weekday(d)] || new Set()).add(JSON.stringify(p.sol));
  }
  ck(DAYS + ' days in a row, and every one has a puzzle', nul.length === 0, nul.slice(0, 5));
  ck('the same date always makes the same puzzle', diff.length === 0, diff.slice(0, 5));
  ck('no board is bigger than 8 by 6, or taller than it is wide', big.length === 0, big.slice(0, 5));
  ck('walks, gems, trees, building, bugs and questions all come round',
    ['walk', 'gems', 'trees', 'build', 'bug', 'ask', 'feel', 'feelgems'].every(k => kinds[k] > 20), kinds);
  /* If-days have one idea with many boards; every other day has many programs */
  ck('a weekday is not the same program week after week', week.every((s, i) => s.size >= (i === 5 ? 12 : 30)), week.map(s => s.size));
  ck('a puzzle is made in less than a frame or two (' + worst.toFixed(1) + 'ms at worst)', worst < 60, worst);
  const h = crypto.createHash('sha1'); d = G.FIRST;
  for (let i = 0; i < 40; i++, d = next(d, 1)) { const p = Object.assign({}, G.make(d)); delete p.tries; h.update(JSON.stringify(p)); }
  const got = h.digest('hex').slice(0, 16);
  ck('FROZEN: the first forty days are the ones already played', got === PINNED, got);
  ck('only a real date from the first puzzle on is a puzzle',
    G.real(20261222) && G.real(20280229) && !G.real(20270229) && !G.real(20261221) && !G.real(20261301) && !G.real('x') &&
    !G.real(NaN) && !G.real(2026122.5) && G.make(20270231) === null, null);
}

/* ---------------- every day, on the real board ---------------- */
async function engine() {
  const { pg, errs, b } = await open({ after: 500 });
  const R = await pg.evaluate(DAYS => {
    const sim = (lv, p) => {
      const real = mgState, rr = mgRobot, m = muted, proj = JSON.parse(JSON.stringify(lv)), rb = makeRobot(0, 0, 't');
      rb.program = JSON.parse(JSON.stringify(p)); rb.routines = {};
      for (const id of ROUTINE_IDS) rb.routines[id] = { params: [], body: [] };
      const rs = { x: proj.start.x, y: proj.start.y, dir: proj.start.dir }; mgSeed(rs, proj);
      const st = { proj, robot: rs, steps: 0, running: true, timer: null, sim: true, cases: mgCases(proj), ci: 0, results: [], costs: [],
        failAt: -1, stepping: true, fast: true, tickMs: 0, hold: 0, wait: 0, walk: null, trace: [], onRec() {} };
      mgState = st; mgRobot = rb; muted = true;
      try { st.frames = [{ blocks: rb.program, i: 0, reps: 1 }]; rb.vars = {}; rb.say = null; rb.running = true;
        for (let g = 0; st.running && g < 4000; g++) mgTick();
        return !!mgCheck(st).ok; } finally { mgState = real; mgRobot = rr; muted = m; }
    };
    const flat = l => l.reduce((o, x) => o.concat(x.t === 'repeat' ? [].concat(...Array(x.n).fill(flat(x.body))) : [x]), []);
    const types = (l, s) => { l.forEach(x => { s.add(x.t); types(x.body || [], s); types(x.els || [], s); }); return s; };
    const out = { lose: [], bugWins: [], over: [], long: [], blocks: [], three: [], n: 0, bugs: 0 };
    let d = CC_DAYGEN.FIRST;
    for (let i = 0; i < DAYS; i++, d = dayStep(d, 1)) {
      const lv = dayLevel(d), n = countBlocks(lv.sol); out.n++;
      if (!sim(lv, lv.sol)) out.lose.push(d);
      if (n > lv.maxBlocks) out.over.push(d);
      if (starsFor(lv, n) !== 3) out.three.push(d);
      if (lv.preset) { out.bugs++; if (sim(lv, lv.preset)) out.bugWins.push(d); if (countBlocks(lv.preset) > lv.maxBlocks) out.over.push(d); }
      /* step by step, with no loop, it must not fit in the budget */
      else if (!lv.sol.some(x => x.t === 'forever') && !JSON.stringify(lv.sol).includes('"if"') && flat(lv.sol).length <= lv.maxBlocks) out.long.push(d);
      const bad = [...types(lv.sol.concat(lv.preset || []), new Set())].filter(t => !lv.allowed.includes(t));
      if (bad.length) out.blocks.push([d, bad]);
    }
    return out;
  }, DAYS);
  console.log('▶ ' + R.n + ' days, played by the board itself');
  ck('every solution wins', R.lose.length === 0, R.lose.slice(0, 5));
  ck('every one of ' + R.bugs + ' buggy programs really fails', R.bugs > 100 && R.bugWins.length === 0, R.bugWins.slice(0, 5));
  ck('the solution, and the buggy program, fit the budget', R.over.length === 0, R.over.slice(0, 5));
  ck('the solution earns all three stars', R.three.length === 0, R.three.slice(0, 5));
  ck('without a loop it does not fit: there is something to find', R.long.length === 0, R.long.slice(0, 5));
  ck('every block of the answer is in the palette', R.blocks.length === 0, R.blocks.slice(0, 5));
  ck('no script errors', errs.length === 0, errs);
  await b.close();
}

/* ---------------- a day with it, in English ---------------- */
async function day() {
  const { pg, errs, net, b } = await open();
  console.log('▶ found on the Play tab and on the Today sheet');
  const T = await pg.evaluate(async () => {
    hubOpen('play'); await new Promise(r => setTimeout(r, 500));
    const g = document.querySelector('#hubBody .hub-grid'), t = g.firstElementChild, r = t.getBoundingClientRect(), G = g.getBoundingClientRect();
    const a = g.children[1].querySelector('canvas').getBoundingClientRect(), cv = t.querySelector('canvas'), c = cv.getBoundingClientRect();
    const px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, seen = new Set();
    for (let i = 0; i < px.length; i += 4 * 97) seen.add(px[i] >> 4 | (px[i + 1] >> 4) << 4 | (px[i + 2] >> 4) << 8);
    return { txt: t.innerText, wide: Math.abs(r.width - G.width) < 1, pic: Math.abs(c.height - a.height), h: r.height, colours: seen.size,
      cut: [...t.querySelectorAll('.ht-name,.ht-when')].some(e => e.scrollWidth > e.clientWidth + 1), date: dayText(dayNow()), n: hubTabNow() };
  });
  ck('the first tile is today\'s: its name, its date, how hard it is', /Daily Puzzle/.test(T.txt) && T.txt.includes(T.date), T);
  ck('it is as wide as the grid and no taller than a tile, its picture a tile\'s own size', T.wide && T.pic < 3 && T.h < 130 && !T.cut, T);
  ck('its picture is painted (today\'s board)', T.colours > 20, T.colours);

  console.log('▶ playing it');
  await pg.evaluate(() => document.querySelector('.hub-tile.ht-wide').click()); await wait(700);
  const P = await pg.evaluate(() => ({ id: mgState && mgState.proj.id, title: $('v5EdTitle').textContent, sub: $('v5EdSub').textContent,
    say: $('mgSay').innerText.trim(), stars: $('mgStars').innerText.trim(), on: $('mgStars').classList.contains('on'),
    hint: !!($('mgHintBtn') && $('mgHintBtn').getBoundingClientRect().width), want: dayId(dayNow()), date: dayText(dayNow()),
    cut: $('palette').scrollHeight > $('palette').clientHeight + 1,
    /* on a day with a program to mend the blocks are aside for it, and the stars' words for their button (v288) */
    away: $('editor').classList.contains('lv-away'), add: $('lvBlocks').offsetHeight, asks: $('mgStars').textContent,
    tw: $('v5EdTitle').scrollWidth <= $('v5EdTitle').clientWidth + 1 }));
  ck('the tile opens today\'s level, under its own name and date', P.id === P.want && P.title === 'Daily Puzzle' && P.sub === P.date && P.tw, P);
  ck('the robot says what to do, the stars say what they ask, and there is a 💡', P.say.length > 20 && P.on && /star/i.test(P.away ? P.asks : P.stars) && P.hint, P);
  ck('every block it hands out is on screen, or the button that brings them is', P.away ? P.add >= 40 : !P.cut, P);
  const before = await pg.evaluate(() => ({ coins, stops: todayStops(),  }));
  const txt = await solve(pg);
  const W = await pg.evaluate(() => ({ coins, stops: todayStops(), kept: dayGet(dayNow()), cta: getComputedStyle(document.querySelector('#ccCele .cc-cta')).backgroundImage }));
  ck('solved: the card has the stars and the way to send it', /Daily Puzzle/.test(txt) && /As short as it gets/.test(txt) && /Send to a friend/.test(txt), txt);
  ck('60 coins for the day and 10 for each new star', W.coins - before.coins >= 90 && W.kept && W.kept.s === 3, [before, W]);
  ck('it is one of today\'s stops', W.stops === before.stops + 1, [before.stops, W.stops]);
  await pg.evaluate(() => document.querySelector('#ccCele .cc-cta').click()); await wait(500);
  const back = await pg.evaluate(() => ({ hub: $('hub').classList.contains('open'), tab: hubTabNow(), mg: !!mgState,
    stars: document.querySelectorAll('.hub-tile.ht-wide .star.on').length }));
  ck('the card lands on the Play tab, and the tile shows the stars', back.hub && back.tab === 'play' && !back.mg && back.stars === 3, back);
  const again = await pg.evaluate(() => { dayPlay(); return { coins, prog: mgRobot.program.length, line: $('mgStars').innerText.trim() }; });
  await wait(200);
  ck('opened again, the program is where it was left', again.prog > 0 && /All 3 stars/.test(again.line), again);
  await solve(pg);
  const twice = await pg.evaluate(() => { const c = coins; document.querySelector('#ccCele .cc-cta').click(); return { c, stops: todayStops() }; });
  ck('solving it twice pays once', twice.c === again.coins && twice.stops === W.stops, [again, twice]);
  await wait(400);

  console.log('▶ sending it');
  const S = await pg.evaluate(async () => {
    navHome(); powerSheet(); await new Promise(r => setTimeout(r, 400));
    const row = document.querySelector('#questList .dy-row'), send = row && row.querySelector('.dy-send');
    const sizes = [...row.querySelectorAll('button')].map(b => { const r = b.getBoundingClientRect(); return [r.width, r.height]; });
    const words = document.querySelector('#questList .td-sec').innerText;
    let copied = null; Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { copied = t; return Promise.resolve(); } }, configurable: true });
    player.nick = 'Dana'; send.click(); await new Promise(r => setTimeout(r, 400));
    const card = document.getElementById('shareCard'), txt = card.innerText, qr = !!card.querySelector('.sh-qr svg');
    card.querySelector('.sh-btns button:last-child').click(); await new Promise(r => setTimeout(r, 60));
    const url = dayLink(dayNow()); shareCloseCard();
    row.querySelector('.dy-go').click(); await new Promise(r => setTimeout(r, 300)); const lv = mgState && mgState.proj.day;
    navBack(); await new Promise(r => setTimeout(r, 400));
    const back = lv === dayNow() && !mgState && $('quests').classList.contains('open') && !!document.querySelector('#questList .dy-row') && !$('hub').classList.contains('open');
    return { back, label: send.getAttribute('aria-label'), sizes, words, txt, qr, copied, url, today: dayNow(), n: dayGet(dayNow()).n };
  });
  ck('the Today sheet has its row, with a way to send it once it is solved, and each a finger\'s size',
    /Daily Puzzle/.test(S.words) && S.label === 'Send to a friend' && S.sizes.every(s => s[0] >= 44 && s[1] >= 44), S);
  ck('played from there, Back returns there', S.back, S.back);
  ck('the link is a date and a number, and nothing else', S.url === 'https://tomeryul.github.io/CodeCraft/#day=' + S.today + '.' + S.n, S.url);
  ck('the card shows the code, the stars and the blocks', S.qr && /Daily Puzzle/.test(S.txt) && S.txt.includes(S.n + ' blocks'), S.txt);
  ck('what is copied says how it went, never how it is done, and has no name in it',
    S.copied && S.copied.includes(S.url) && S.copied.includes('⭐⭐⭐') && !/Dana|Move|Turn|Repeat/i.test(S.copied), S.copied);
  ck('nothing about it scolds: no streak, no countdown, no missed day', !/streak|hurry|left today|expires|miss(ed)? (a|the|your) puzzle|don.t lose/i.test(S.words + S.txt + txt), null);

  console.log('▶ what is kept');
  const K = await pg.evaluate(() => {
    const old = dayStep(dayToday(), -30), yes = dayStep(dayToday(), -1);
    player.projPrograms['day_' + old] = [{ t: 'move' }]; player.projPrograms['day_' + yes] = [{ t: 'move' }];
    dayTidy();
    const tidy = [!('day_' + old in player.projPrograms), 'day_' + yes in player.projPrograms];
    const many = {}; let d = CC_DAYGEN.FIRST; for (let i = 0; i < 90; i++, d = dayStep(d, 1)) many[d] = { s: 1 + i % 3, n: 7 };
    const c = dayClean(many), ks = Object.keys(c);
    const evil = dayClean({ '20261222': { s: 9, n: 5 }, '20270101': { s: 2, n: '<b>' }, '20270102': { s: 2, n: 6, x: '<img>' }, __proto__x: 1, '20270230': { s: 1, n: 4 }, '20270103': null });
    const s = buildSave(); const js = JSON.parse(JSON.stringify(s));
    return { tidy, n: ks.length, last: ks[ks.length - 1] === String(dayStep(CC_DAYGEN.FIRST, 89)), evil: JSON.stringify(evil), junk: JSON.stringify([dayClean(null), dayClean([1]), dayClean('x')]),
      saved: js.player.daily && js.player.daily[dayNow()] };
  });
  ck('an old puzzle\'s program is let go after a week, yesterday\'s is not', K.tidy.every(Boolean), K.tidy);
  ck('sixty days of stars are kept, the newest', K.n === 60 && K.last, K);
  ck('a save from a file is cleaned', K.evil === '{"20270102":{"s":2,"n":6}}' && K.junk === '[{},{},{}]', K);
  ck('the stars ride the save', K.saved && K.saved.s === 3, K.saved);
  ck('nothing asked the network for anything', net.length === 0, net.slice(0, 3));
  ck('no script errors', errs.length === 0, errs);
  await b.close();
}

/* ---------------- a link arrives ---------------- */
async function links() {
  const today = (() => { const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jerusalem' })); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); })();
  const A = open({ fresh: true, hash: '#day=' + today + '.7', after: 2600 });
  const B = open();
  const { pg, errs, b } = await A;
  console.log('▶ a new player who came by a friend\'s link');
  const N = await pg.evaluate(() => { const c = document.getElementById('shareCard'); return { txt: c && c.innerText, acad: !!mgState, hash: location.hash }; });
  ck('the friend\'s puzzle is offered first, with how the friend did', N.txt && /From a friend/i.test(N.txt) && /solved it in 7 blocks/.test(N.txt) && !N.acad && !N.hash, N);
  await pg.evaluate(() => document.querySelector('#shareCard .sh-go').click()); await wait(700);
  const N2 = await pg.evaluate(() => mgState && mgState.proj.day);
  ck('Play opens it', N2 === today, N2);
  await pg.evaluate(() => mgExit(true)); await wait(1300);
  const N3 = await pg.evaluate(() => ({ tut: mgState && mgState.proj.tut, tile: !!document.querySelector('.hub-tile.ht-wide'), on: dayOn() }));
  ck('coming out of it, the first lesson starts', !!N3.tut, N3);
  ck('before the Academy is done the menu does not have it', !N3.on && !N3.tile, N3);
  ck('no script errors', errs.length === 0, errs);
  await b.close();

  const q = await B, p2 = q.pg;
  console.log('▶ links, good and bad, in an open game');
  const H = await p2.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
    const said = []; const t0 = window.toast; window.toast = m => { said.push(m); };
    const go = async h => { said.length = 0; location.hash = h; await w(800); const c = document.getElementById('shareCard');
      const r = { card: c ? c.innerText : null, said: said.slice(), hash: location.hash }; if (c) { c.querySelector('.sh-alt').click(); await w(320); } r.after = said.slice(); return r; };
    const T = dayToday();
    out.today = await go('#day=' + T);
    out.tomorrow = await go('#day=' + dayStep(T, 1) + '.6');
    out.far = await go('#day=' + dayStep(T, 2) + '.6');
    out.nan = await go('#day=20270230.6');
    out.before = await go('#day=20200101');
    out.big = dayRead(T + '.99999'); out.neg = dayRead(T + '.-3'); out.html = dayRead(T + '.6<b>'); out.one = dayRead(T + '.1');
    window.toast = t0; return out;
  });
  ck('a link with no number still opens', H.today.card && /sent you this puzzle/.test(H.today.card) && H.today.hash === '', H.today);
  ck('Later says where it waits', H.today.after.some(s => /Play tab/.test(s)), H.today);
  ck('a friend further east is a day ahead, and theirs opens', !!H.tomorrow.card, H.tomorrow);
  ck('a day that has not come, is no date, or is before the first one opens nothing and says so',
    [H.far, H.nan, H.before].every(r => !r.card && r.said.length === 1 && !r.hash), [H.far, H.nan, H.before]);
  ck('anything but digits is refused', H.big === null && H.neg === null && H.html === null && H.one.n === 0, H);
  /* an old day by link: played, starred, not paid */
  const O = await p2.evaluate(async () => {
    /* the clock of this device, moved on: today becomes nine days ago */
    const w = ms => new Promise(r => setTimeout(r, ms)), D = window.dayToday, out = [];
    for (const [ahead, name] of [[9, 'old'], [1, 'yesterday']]) {
      const d = D(); const base = name === 'old' ? d : dayStep(d, 20); window.dayToday = () => dayStep(base, ahead);
      const c0 = coins, was = !!player.projects['day_' + base];
      dayPlay(base); applyProg(mgRobot, mgState.proj.sol); programChanged();
      const SI = window.setInterval; window.setInterval = () => 0; mgRun(); for (let i = 0; i < 4000 && mgState && mgState.running; i++) mgTick(); window.setInterval = SI;
      for (let i = 0; i < 40 && !document.getElementById('ccCele'); i++) await w(60);
      out.push({ name, was, got: coins - c0, s: (dayGet(base) || {}).s, card: document.getElementById('ccCele').innerText });
      document.querySelector('#ccCele .cc-cta').click(); await w(500);
    }
    window.dayToday = D; return out;
  });
  ck('an old day played from a link keeps its stars and pays nothing', !O[0].was && O[0].got === 0 && O[0].s === 3 && !/🪙|\+\d/.test(O[0].card), O[0]);
  ck('yesterday\'s still pays: a puzzle begun before midnight is not lost', O[1].got >= 90 && O[1].s === 3, O[1]);
  ck('no script errors', q.errs.length === 0, q.errs);
  await q.b.close();
}

/* ---------------- the same day everywhere, in Hebrew too ---------------- */
async function zones() {
  const [W, E] = await Promise.all([open({ tz: 'America/Los_Angeles', after: 400 }), open({ tz: 'Pacific/Kiritimati', after: 400 })]);
  const f = () => [dayToday(new Date(2027, 0, 5, 0, 1)), dayToday(new Date(2027, 0, 5, 23, 59)), dayText(20270105),
    JSON.stringify([20270105, 20270108, 20270113, 20270318].map(dayLevel)), dayStep(20261231, 1), dayStep(20270301, -1)];
  const w = await W.pg.evaluate(f), e = await E.pg.evaluate(f);
  console.log('▶ the same day everywhere');
  ck('one date is one puzzle in Los Angeles and in Kiritimati, from midnight to midnight', w[0] === 20270105 && w[1] === 20270105 && JSON.stringify(w) === JSON.stringify(e), [w.slice(0, 3), e.slice(0, 3)]);
  ck('days are counted over a year\'s end and a February', w[4] === 20270101 && w[5] === 20270228 && w[2] === 'January 5', w.slice(2, 6));
  await W.b.close(); await E.b.close();
}
async function hebrew() {
  const { pg, errs, b } = await open({ he: true, w: 360, h: 740 });
  const R = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), out = { eng: [], kinds: {}, cut: [] };
    const OK = /^(CodeCraft|Robo(-\d+)?|XP|v\d+|x\d+|\d+x?|QR)$/i;
    const sweep = (where, root) => {
      const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n; (n = it.nextNode());) {
        const p = n.parentElement; if (!p || p.closest('script,style,code,pre,textarea,svg,#pyTab') || !p.getClientRects().length) continue;
        for (const x of n.nodeValue.match(/[A-Za-z]{2,}(-\d+)?/g) || []) if (!OK.test(x)) out.eng.push(where + ': ' + n.nodeValue.trim().slice(0, 60));
      }
      for (const e of [root, ...root.querySelectorAll('[aria-label],[title]')]) for (const a of ['aria-label', 'title']) {
        const v = e.getAttribute && e.getAttribute(a); if (v && /[A-Za-z]{3,}/.test(v) && e.getClientRects().length && !/Robo/.test(v)) out.eng.push(where + ' [' + a + ']: ' + v.slice(0, 60));
      }
    };
    hubOpen('play'); await w(400); const tile = document.querySelector('.hub-tile.ht-wide'); sweep('tile', tile); out.tile = tile.innerText;
    for (const e of tile.querySelectorAll('.ht-name,.ht-when')) if (e.scrollWidth > e.clientWidth + 1) out.cut.push(e.textContent);
    navHome(); powerSheet(); await w(350); sweep('row', document.querySelector('.dy-row'));
    /* one day of every kind: its words, its first hint, its board on one screen */
    let d = CC_DAYGEN.FIRST; const seen = new Set();
    for (let i = 0; i < 400 && seen.size < 11; i++, d = dayStep(d, 1)) {
      const m = CC_DAYGEN.make(d), k = m.kind === 'bug' ? 'bug-' + m.made : m.kind; if (seen.has(k)) continue; seen.add(k);
      dayPlay(d); await w(260); sweep(k, $('editor'));
      const idea = hintIdea(mgState.proj), he = idea && ccTr(idea); if (!he || /[A-Za-z]{2,}/.test(he)) out.eng.push(k + ' idea: ' + idea);
      out.kinds[k] = $('mgSay').innerText.trim().slice(0, 50);
      if ($('palette').scrollHeight > $('palette').clientHeight + 1) out.cut.push(k + ' palette');
    }
    navHome(); player.daily = {}; player.daily[dayNow()] = { s: 2, n: 9 };
    daySend(dayNow()); await w(400); sweep('send', $('shareCard')); out.msg = dayMessage(dayNow()); shareCloseCard(); await w(320);
    for (const h of ['.6', '']) { location.hash = '#day=' + dayNow() + h; await w(900); sweep('arrive' + h, $('shareCard')); out.arr = $('shareCard').innerText; shareCloseCard(); await w(320); }
    return out;
  });
  console.log('▶ in Hebrew, at 360 wide');
  ck('no English on the tile, the row, any kind of day, the card or the arrival', R.eng.length === 0, [...new Set(R.eng)].slice(0, 8));
  ck('all kinds of day were opened', Object.keys(R.kinds).length >= 10, R.kinds);
  ck('nothing is cut', R.cut.length === 0, R.cut);
  ck('the message is Hebrew too', /חידת היום/.test(R.msg) && !/blocks|Puzzle/.test(R.msg), R.msg);
  ck('no script errors', errs.length === 0, errs);
  await b.close();
}

(async () => {
  maker();
  const jobs = [engine, day, links, zones, hebrew];
  for (const j of jobs) { try { await j(); } catch (e) { ck(j.name + ' ran to its end', false, String(e && e.stack || e).slice(0, 400)); } }
  await Promise.all(browsers.map(b => b.close().catch(() => {})));
  console.log(`\n  ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
