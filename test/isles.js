/* ⛵ What there is after the village (js/game/isles.js, js/game/islegen.js).
   MEASURED before it (v283): the village was complete on day six or seven, the
   Island Path ended between day twelve and seventeen, and then the game asked
   for nothing. This holds what goes on after that, and what would spoil it:
     · an island whose board cannot be solved, whose "bug" already works, or
       whose budget is smaller than its answer: 540 boards are run on the
       board's own interpreter;
     · an island that changes under a child who is half way across it: the
       maker is pinned to a fingerprint;
     · a harbour nobody can reach, or a program that built the village and
       cannot load the boat;
     · a boat that sails at once, or piles up islands like homework;
     · a souvenir that is lost, or sold;
     · a save that lies about any of it;
     · prices that climb where the journey needs them flat;
     · anything that hurries or scolds, and any English left in Hebrew.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/isles.js */
const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const CHROME = process.env.CHROME_PATH || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const LAUNCH = fs.existsSync(CHROME) ? { executablePath: CHROME } : {};
/* served, not opened from the disk: a page of file:// can come back from a
   reload with no save at all, and one lane here closes the game for a night */
let APP = '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const serve = () => new Promise(done => { const srv = http.createServer((rq, rs) => { const f = path.join(ROOT, decodeURIComponent(rq.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || /sw\.js$/.test(f)) { rs.writeHead(404); return rs.end(); }
  rs.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); rs.end(fs.readFileSync(f)); });
  srv.listen(0, '127.0.0.1', () => { APP = 'http://127.0.0.1:' + srv.address().port + '/index.html'; done(srv); }); });
const src = f => fs.readFileSync(path.join(ROOT, 'js/game', f), 'utf8');

/* The first twelve times round of every land, hashed. If this fails,
   islegen.js has been changed: read its header before you touch this number.
   The maker of islands that children stand on can never change. */
const PINNED = 'da73ce8ae706b5ad';

let pass = 0, fail = 0;
const wait = ms => new Promise(r => setTimeout(r, ms));
/* four walks at once, each with its own lines, printed in order at the end */
const LINES = [];                                    // kept here too: a lane that stops still says how far it came
const walk = () => { const out = []; LINES.push(out);
  return { out, say: t => out.push('▶ ' + t),
    ck: (n, ok, d) => { ok ? pass++ : fail++; out.push((ok ? '  ✅ ' : '  ❌ ') + n + (ok ? '' : ' — ' + JSON.stringify(d))); } }; };

/* ---------------- the maker ---------------- */
function maker() {
  const { out, say, ck } = walk();
  say('the maker of the boards');
  const [G, D] = new Function(src('daygen.js') + ';' + src('islegen.js') + ';return [CC_ISLEGEN,CC_DAYGEN];')();
  const h = crypto.createHash('sha256'), bad = [], long = [], solved = [];
  let n = 0, slow = 0;
  G.LANDS.slice().sort().forEach((land, l) => {
    for (let r = 1; r <= 4; r++) for (let q = 0; q < 3; q++) for (let i = 0; i < G.STOPS; i++) {
      const no = l + r * 9 + q * 40, t0 = Date.now(), b = G.make(land, r, no, i); slow = Math.max(slow, Date.now() - t0); n++;
      if (!b) { bad.push([land, r, no, i]); continue; }
      const { tries, ...board } = b; h.update(JSON.stringify(board));
      if (b.gw > 8 || b.gh > 6 || b.gh > b.gw) long.push([land, r, no, i, b.gw, b.gh]);
      if (b.best > b.max) solved.push([land, r, no, i, b.best, b.max]);
    }
  });
  const print = h.digest('hex').slice(0, 16);
  ck('it is the maker that was shipped (its header says why it may not change)', print === PINNED, print);
  ck(`every land, every time round, has all six of its boards (${n} made)`, bad.length === 0, bad.slice(0, 5));
  ck('no board is wider than eight tiles or taller than six', long.length === 0, long.slice(0, 5));
  ck('no budget is smaller than the answer', solved.length === 0, solved.slice(0, 5));
  ck('no board takes half a second to make', slow < 500, slow);
  ck('the same numbers make the same board', JSON.stringify(G.make('wind', 2, 7, 3)) === JSON.stringify(G.make('wind', 2, 7, 3)));
  ck('a land there is no maker for makes nothing', G.make('mars', 1, 0, 0) === null);
  ck('the Daily Puzzle lends its tools and keeps its own maker', typeof D.kit === 'object' && typeof D.make === 'function');
  return out;
}

/* ---------------- a player whose village is complete ---------------- */
const GROWN = () => {
  if (mgState) mgExit(false); navHome(); muted = true;
  for (const t of TUTS) player.academy[t.id] = 1;
  tut.done = true; player.fresh = false; player.lastGift = new Date().toDateString();
  totals.collected = 4200; totals.earned = 26000; totals.laps = 900; totals.bags = 300; player.orders = 22;
  for (const s of JOURNEY) journeyState().claimed[s.id] = 1;
  player.level = 13; coins = 24310; market.order = null;
  for (const k in unlocks) unlocks[k] = 1;
  ['timber', 'rocky', 'tipi'].forEach(k => { const s = robotSpot(); robots.push(makeRobot(s.x, s.y, null, k)); });
  player.village = { open: 1, n: 6, got: {} };
  /* the town's places of work were seen, and the boat's load is the old kind: test/jobs.js has theirs */
  player.jobs = { hi: 1, sail: 99, field: { hi: 1 }, yard: { hi: 1 }, post: { hi: 1 } };
  player.deep = { g: 1, o: 1, i: 1 }; player.chase = { v: 1, i: 1 };                      // …and the cave under it has a suite of its own (test/deep.js)
  player.stars = player.stars || {};
  PUZZLE_PACKS.forEach(q => { player.projects['pack_' + q.id] = 1; q.stages.forEach((s, i) => player.stars['pack_' + q.id + '_' + i] = 3); });
  for (const x of PROJECTS) player.projects[x.id] = 1;
  const pw = player.power = player.power || {}; pw.seen = 1; pw.tried = { builds: 1, create: 1, cyber: 1, tower: 1, python: 1, community: 1 };
  updateHud();
};
/* the page's clock: nine in the morning, and __later(hours) moves it on */
const CLOCK = () => {
  const D = Date, nine = new D(); nine.setHours(9, 0, 0, 0);
  const off = nine.getTime() - D.now(); window.__add = +(localStorage.getItem('__add') || 0);
  window.Date = class extends D {
    constructor(...a) { if (a.length) super(...a); else super(D.now() + off + window.__add); }
    static now() { return D.now() + off + window.__add; }
  };
  window.__later = h => { window.__add += h * 3600000; localStorage.setItem('__add', String(window.__add)); };
};
async function open(b, o) {
  o = o || {};
  const cx = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, hasTouch: true, isMobile: true,
    locale: o.he ? 'he-IL' : 'en-US' });
  const pg = await cx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.route(/^https?:\/\/(?!127\.)/, r => r.abort());
  await pg.addInitScript(CLOCK);
  await pg.goto(APP); await wait(1000);
  await pg.evaluate(() => $('playBtn').click()); await wait(1000);
  if (!o.fresh) await pg.evaluate(GROWN);
  return { pg, errs };
}
const words = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel);
/* the card on the screen, waited for; `want` lets the others go by */
async function card(pg, want) {
  for (let i = 0; i < 60; i++) {
    const t = await words(pg, '#ccCele:not(.out)');
    if (t && (!want || want.test(t))) return t;
    if (t) await pg.evaluate(() => document.getElementById('ccCele').remove());
    await wait(150);
  }
  return '(no card)';
}
const press = (pg, i) => pg.evaluate(i => { const b = document.querySelectorAll('#ccCele button')[i || 0]; const t = b && b.textContent; if (b) b.click(); return t; }, i);
/* let the world run `min` minutes, at once */
const world = (pg, min) => pg.evaluate(async m => {
  for (let t = 0; t < m * 60000; t += 24) { worldStep(24, false); if (t % 24000 === 0) await new Promise(r => setTimeout(r, 0)); }
}, min);
/* run the program on the open level to its end, at once */
const win = pg => pg.evaluate(() => {
  applyProg(mgRobot, mgState.proj.sol); programChanged();
  mgRun(); clearInterval(mgState.timer); let g = 0; while (mgState && mgState.running && g++ < 4000) mgTick();
});

/* ---------------- 1. the sea, the harbour, the boat ---------------- */
async function sea(b) {
  const { out, say, ck } = walk();
  const { pg, errs } = await open(b);

  say('a village completed long ago, and a sea past the shore');
  /* it came down over the program a player was writing (v284) */
  await pg.evaluate(() => { islesState().o = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove()); $('codeBtn').click(); updateHud(); });
  await wait(2600);
  const E = await pg.evaluate(() => ({ told: islesState().o, card: !!$('ccCele'), ed: $('editor').classList.contains('open') }));
  ck('its card does not come down over the program somebody is writing', E.told === 1 && !E.card && E.ed, E);
  await pg.evaluate(() => navHome());
  const c1 = await card(pg, /HARBOUR/i);
  ck('a card says there is a new goal, and what for', /A NEW GOAL/i.test(c1) && /The Harbour/i.test(c1) && /boat/.test(c1), c1);
  const S = await pg.evaluate(() => {
    const k = villageSiteKey(), x = k % W, y = (k / W) | 0, b = isleBerth(x, y);
    const far = new Map([[key(homePos.x, homePos.y + 1), 0]]), q = [...far.keys()];
    for (let i = 0; i < q.length; i++) { const a = q[i] % W, c = (q[i] / W) | 0;
      for (let d = 0; d < 4; d++) { const n = key(a + DX[d], c + DY[d]); if (inB(a + DX[d], c + DY[d]) && !far.has(n) && canWalk(a + DX[d], c + DY[d])) { far.set(n, far.get(q[i]) + 1); q.push(n); } } }
    let beside = 0; for (let d = 0; d < 4; d++) if (far.has(key(x + DX[d], y + DY[d]))) beside++;
    return { k, sites: [...objects.values()].filter(o => o.type === 'site').length, boats: [...objects.values()].filter(o => o.type === 'boat').length,
      land: terrain[k] !== T_WATER, berth: !!b, beside, n: player.village.n, cur: villageCur().id, bar: journeyNext().title };
  });
  ck('one site stands on the shore, on land, with open water beside it', S.sites === 1 && S.land && S.berth && S.boats === 0, S);
  ck('a robot can walk up to it', S.beside >= 1, S);
  ck('the bar in the world asks for it', S.bar === 'Build the Harbour' && S.cur === 'harbour', S);
  ck('the village itself still says six, so an older game reads this save', S.n === 6, S);
  await press(pg); await wait(900);
  const v1 = await words(pg, '#vilCard.open');
  ck('"Show me where" opens its card: the name, what it needs, what it gives',
    /Harbour/.test(v1) && /Wood/i.test(v1) && /Stone/i.test(v1) && /Iron/i.test(v1) && /300/.test(v1) && /finds new islands/.test(v1), v1);

  say('the programs that built the village build it');
  const LOOP = (res, act) => [{ t: 'forever', uid: 'f' + res, body: [{ t: 'goNear', uid: 'a' + res, opt: res }, { t: act, uid: 'b' + res },
    { t: 'if', uid: 'c' + res, cond: 'bagFull', body: [{ t: 'goNear', uid: 'd' + res, opt: 'site' }, { t: 'drop', uid: 'e' + res }], els: [] }] }];
  const go = (list) => pg.evaluate(list => { villageCardClose(); list.forEach((p, i) => { const r = robots[i]; r.program = p; r.frames = [{ blocks: p, i: 0, reps: 1 }]; r.running = true; r.wait = 0; r.path = null; }); }, list);
  await go([LOOP('tree', 'chop'), LOOP('tree', 'chop'), LOOP('rock', 'mine'), LOOP('iron', 'mine')]);
  let min = 0; for (; min < 14; min++) { await world(pg, 1); if (await pg.evaluate(() => islesState().h)) break; }
  const H = await pg.evaluate(() => ({ h: islesState().h, got: player.village.got, boats: [...objects].filter(e => e[1].type === 'boat').map(e => terrain[e[0]] === T_WATER),
    n: player.village.n, cur: villageCur().id }));
  ck(`Walk To 🏗️ and Drop filled it (${min + 1} minutes of world), and it stands at once`, H.h === 1 && H.cur === 'boat', H);
  ck('one boat lies on the water', H.boats.length === 1 && H.boats[0], H);
  const c2 = await card(pg, /BUILT/i);
  ck('its card says what it is for', /Harbour/i.test(c2) && /Fill it, and it finds new islands/.test(c2), c2);
  ck('…and leads to the boat', /Load the boat/i.test(await press(pg)));
  await wait(900);

  say('the boat');
  const v2 = await words(pg, '#vilCard.open');
  ck('its card asks where to, and names two lands', /The Boat/.test(v2) && /Voyage 1/.test(v2) && /Where to first\?/.test(v2) && /Crystal Island/.test(v2) && /Key Island/.test(v2), v2);
  await pg.tap('#vilCard .isle-opt:nth-child(2)'); await wait(250);
  const T = await pg.evaluate(() => ({ to: isleTo(), on: document.querySelector('#vilCard .isle-opt.on b').textContent,
    pressed: [...document.querySelectorAll('#vilCard .isle-opt')].map(e => e.getAttribute('aria-pressed')).join(),
    big: Math.min(...[...document.querySelectorAll('#vilCard .isle-opt')].map(e => Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height))) }));
  ck('a tap picks the other one', T.to === 'keys' && T.on === 'Key Island' && T.pressed === 'false,true' && T.big >= 44, T);
  const C = await pg.evaluate(() => [0, 1, 2, 5, 9, 30, 200].map(v => isleCargo(v)));
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  ck('a voyage\'s load grows, and stops growing', sum(C[0]) >= 140 && sum(C[2]) > sum(C[0]) && sum(C[4]) > sum(C[2]) && sum(C[6]) <= 640, C.map(sum));
  ck('what it is made of changes from one to the next', Object.keys(C[0]).join() !== Object.keys(C[1]).join(), C.slice(0, 3));
  await go([LOOP('tree', 'chop'), LOOP('tree', 'chop'), LOOP('rock', 'mine'), LOOP('water', 'scoop')]);
  /* the robots come from the harbour with what it had enough of still in their
     bags: they say so, and Sell the rest is what a player taps (fullbag.js) */
  let m2 = 0, taps = 0;
  for (; m2 < 14; m2++) { await world(pg, 1); if (await pg.evaluate(() => villageReady())) break;
    if (await pg.evaluate(() => fbAll().length)) { taps++; await pg.evaluate(() => { villageCardOpen(); document.querySelector('#vilCard .fb-go').click(); }); } }
  const F = await pg.evaluate(() => ({ ready: villageReady(), isles: islesState().list.length, says: villageStep().title, hint: villageStep().hint, bar: journeyNext().id, room: isleRoom() }));
  ck(`the same programs fill it (${m2 + 1} minutes of world, ${taps} taps on Sell the rest), and it does not sail in the middle of the day`, F.ready && F.isles === 0, F);
  ck('it says when it sails, and the bar is about the Deep meanwhile (deep.js)', /sails at 4 a\.m\./.test(F.says) && /morning/.test(F.hint) && F.bar === 'deep', F);
  const over = await pg.evaluate(() => { const r = robots[0]; r.inv.wood = 5; const n = villageDrop(r, 0, 0); return { n, wood: r.inv.wood }; });
  ck('a full boat takes nothing more, and the robot keeps it', over.n === 0 && over.wood === 5, over);

  say('four in the morning');
  await pg.evaluate(() => { robots.forEach(r => { r.running = false; }); __later(17); updateHud(); }); await wait(200);      // 2 a.m.
  ck('at two it is still in the harbour', await pg.evaluate(() => islesState().list.length === 0));
  await pg.evaluate(() => { __later(3); updateHud(); });                                                                  // 5 a.m.
  const c3 = await card(pg, /ISLAND/i);
  ck('at five it has found the island that was chosen', /NEW ISLAND/i.test(c3) && /Key Island/.test(c3) && /Six new stops/.test(c3) && /souvenir/.test(c3), c3);
  const N = await pg.evaluate(() => ({ list: islesState().list, ready: villageReady(), got: player.village.got, to: islesState().to, pic: !!document.querySelector('#ccCele canvas.isle-pic') }));
  ck('it is written down, and the boat is empty again', N.list.length === 1 && N.list[0].t === 'keys' && N.list[0].r === 1 && !N.ready && !Object.keys(N.got).length && N.to === null, N);
  await press(pg); await wait(1100);
  const P = await pg.evaluate(() => { const q = document.getElementById('projList'), b = q.getBoundingClientRect(), w = q.querySelector('.isl-stop.now'), n = w ? w.getBoundingClientRect() : { top: -1 };
    if (!q.querySelector('.isle-it.on b')) return { text: q.innerText.slice(0, 200), card: (document.getElementById('ccCele') || {}).innerText, open: document.getElementById('projects').className, strip: [] };
    return { open: document.getElementById('projects').classList.contains('open'), strip: [...q.querySelectorAll('.isle-strip .isle-it')].map(e => e.innerText.replace(/\s+/g, ' ')), on: q.querySelector('.isle-it.on b').textContent,
      stops: q.querySelectorAll('.isl-reg.isle .isl-stop').length, inSight: n.top >= b.top && n.bottom <= b.bottom + 1,
      small: [...q.querySelectorAll('.isle-strip .isle-it')].filter(e => e.getBoundingClientRect().height < 44 || e.getBoundingClientRect().width < 44).length }; });
  ck('"Take me there" opens its road: six stops, the first of them in sight', P.open && P.on === 'Key Island' && P.stops === 6 && P.inSight, P);
  ck('a strip holds the big island, the boat and what it found', P.strip.length === 3 && /Big Island/.test(P.strip[0]) && /Boat/.test(P.strip[1]) && /Key Island/.test(P.strip[2]) && P.small === 0, P);
  await pg.tap('#projList .isle-it:first-child'); await wait(400);
  ck('the big island is a tap away, and says where more come from', /The boat in your harbour finds new islands/.test(await words(pg, '#projList .isl-end')));
  const Q = await pg.evaluate(() => { navHome(); updateHud(); const s = journeyNext(); return [s.title, s.hint]; });
  ck('while the boat is loaded the bar is about the load', Q[0] === 'Load the boat', Q);
  ck('no script error', errs.length === 0, errs);
  return out;
}

/* ---------------- 2. an island, walked to its end ---------------- */
async function island(b) {
  const { out, say, ck } = walk();
  const { pg, errs } = await open(b);
  await pg.evaluate(() => { player.isles = { o: 1, h: 1, list: [{ t: 'wind', r: 1 }], to: null, free: {} }; villageSync(); updateHud(); });
  await wait(600); await pg.evaluate(() => { HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove()); });

  say('an island is a chapter: its stops, its stars, its programs');
  await pg.evaluate(() => isleGo(0)); await wait(900);
  await pg.tap('#projList .isl-stop.now'); await wait(900);
  const L = await pg.evaluate(() => ({ name: mgState.proj.name, on: document.getElementById('editor').classList.contains('open'), say: document.getElementById('mgSay').innerText, t0: todayStops(),
    hint: getComputedStyle(document.getElementById('mgHintBtn')).display !== 'none' }));
  ck('a tap on the stop opens its level, said by the robot, with a 💡', L.on && /windy here/.test(L.say) && L.hint, L);
  const coins0 = await pg.evaluate(() => coins);
  const seen = [];
  for (let i = 0; i < 6; i++) {
    seen.push(await pg.evaluate(() => mgState.proj.name));
    await win(pg);
    const t = await card(pg);
    if (i < 5) { if (!/LEVEL|SOLVED|COMPLETE|DONE/i.test(t)) ck('stop ' + (i + 1) + ' is won', false, t); await press(pg); await wait(700); }
    else {
      ck('five stops lead one to the next', new Set(seen).size === 6, seen);
      ck('the sixth ends the island, and hands over its souvenir', /ISLAND COMPLETE/i.test(t) && /Windy Island/.test(t) && /Your souvenir Windmill/i.test(t) && /Put it in my world/i.test(t) && /Later/i.test(t), t);
    }
  }
  const E = await pg.evaluate(() => ({ stars: [0, 1, 2, 3, 4, 5].map(i => starsGet('pack_isle1_' + i)), done: isleDone(0), free: islesState().free, coins, today: todayStops(), open: isleOpenList().length }));
  ck('three stars a stop, kept like a chapter\'s', E.stars.join() === '3,3,3,3,3,3' && E.done && E.open === 0, E);
  ck('its reward is paid once, and its stops are the day\'s stops', E.coins >= coins0 + 200 && E.today === L.t0 + 6, [E, coins0, L.t0]);

  say('the souvenir');
  await press(pg); await wait(1200);
  const B = await pg.evaluate(() => ({ build: buildMode, cat: buildCat, sel: buildSel, bar: document.getElementById('buildBar').innerText.replace(/\s+/g, ' '), level: !!mgState }));
  ck('"Put it in my world" is the world, in Build, with it in the hand', B.build && !B.level && B.cat === 'gifts' && B.sel === 'g_wind' && /Windmill/.test(B.bar) && /Free/.test(B.bar), B);
  /* the camera is still coming back from the level on a slow machine, and a
     tile found under a moving picture is another tile by the time it is tapped */
  await pg.waitForFunction(() => { const c = cam.x.toFixed(1) + ',' + cam.y.toFixed(1), still = window.__cam === c; window.__cam = c; return still; }, null, { polling: 250 });
  const at = await pg.evaluate(() => { for (let sy = 230; sy < 460; sy += 20) for (let sx = 100; sx < 300; sx += 20) { const t = screenTile(sx, sy), x = Array.isArray(t) ? t[0] : t.x, y = Array.isArray(t) ? t[1] : t.y;
    if (inB(x, y) && !objects.has(key(x, y)) && terrain[key(x, y)] !== T_WATER && !robots.some(q => q.x === x && q.y === y)) return [sx, sy, x, y]; } return null; });
  await pg.touchscreen.tap(at[0], at[1]); await wait(500);
  const W1 = await pg.evaluate(k => ({ o: objects.get(key(k[2], k[3])), free: Object.keys(islesState().free).length, build: buildMode, coins, solid: !canWalk(k[2], k[3]) }), at);
  ck('a tap puts it there, for nothing, and Build closes', W1.o && W1.o.deco === 'g_wind' && !W1.free && !W1.build && W1.coins === E.coins, W1);
  ck('it is a thing in the world: a robot walks round it', W1.solid === true, W1);
  const W2 = await pg.evaluate(async k => { const w = ms => new Promise(r => setTimeout(r, ms)), o = {};
    const px = () => { const c = document.createElement('canvas'); c.width = c.height = 40; const [a, b] = [k[0], k[1]], d = game.width / game.getBoundingClientRect().width;
      c.getContext('2d').drawImage(game, (a - 20) * d, (b - 34) * d, 40 * d, 40 * d, 0, 0, 40, 40); return c.toDataURL(); };
    if (window.CC_AIR) CC_AIR.on = false; const a = px(); await w(700); o.turns = a !== px();
    buildCat = 'gifts'; buildSel = 'g_wind'; toggleBuild(true); await w(100);
    o.price = document.getElementById('buildBar').innerText.replace(/\s+/g, ' ');
    const [x, y] = [k[2], k[3]], c0 = coins; buildTap(x, y); o.back = islesState().free.wind; o.gone = !objects.has(key(x, y)); o.refund = coins - c0;
    buildTap(x, y); o.again = objects.get(key(x, y)); o.paid = c0 - coins; o.closed = !buildMode;
    toggleBuild(true); buildSel = 'g_wind'; const s = robotSpot(); let free = null; for (let d = 2; d < 9 && !free; d++) for (const [dx, dy] of [[d, 0], [0, d], [-d, 0], [0, -d], [d, d], [-d, -d]]) { const a = x + dx, b = y + dy; if (inB(a, b) && !objects.has(key(a, b)) && terrain[key(a, b)] !== T_WATER && !robots.some(q => q.x === a && q.y === b)) { free = [a, b]; break; } }
    buildTap(...free); o.copy = c0 - coins; o.two = [...objects.values()].filter(q => q.deco === 'g_wind').length;
    toggleBuild(true); buildSel = 'g_wind'; const c1 = coins; coins = 20; const n = objects.size; buildTap(x + 1, y + 1); o.poor = objects.size === n && coins === 20; coins = c1; toggleBuild(false); return o; }, at);
  ck('its sails turn', W2.turns === true, W2.turns);
  ck('taken off the map it goes back on the shelf, and up again for nothing', W2.back === 1 && W2.gone && W2.refund === 0 && W2.again && W2.paid === 0 && W2.closed, W2);
  ck('one more of it costs 500, and never what a player has not got', /500/.test(W2.price) && W2.copy === 500 && W2.two === 2 && W2.poor, W2);
  const K = await pg.evaluate(() => { const d = JSON.parse(JSON.stringify(buildSave())); const n = [...objects.values()].filter(o => o.deco === 'g_wind').length;
    player.isles = null; objects.clear(); applySave(d); return { n, after: [...objects.values()].filter(o => o.deco === 'g_wind').length, isles: islesState(), stars: starsGet('pack_isle1_3'), boat: [...objects.values()].filter(o => o.type === 'boat').length }; });
  ck('the save keeps the island, its stars, the harbour and what stands in the world',
    K.after === K.n && K.isles.list.length === 1 && K.isles.h === 1 && K.stars === 3 && K.boat === 1, K);

  say('an island is walked again for a better program, and pays no second time');
  const R2 = await pg.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); document.querySelectorAll('#ccCele').forEach(e => e.remove()); const c0 = coins; packEnter(islePack(0), 5); await w(300); return c0; });
  await win(pg); const c5 = await card(pg);
  const R3 = await pg.evaluate(() => ({ coins, free: islesState().free }));
  ck('the last stop again: its card, and nothing paid', /ISLAND COMPLETE/i.test(c5) && R3.coins === R2 && !Object.keys(R3.free).length, [c5, R2, R3]);
  ck('no script error', errs.length === 0, errs);
  return out;
}

/* ---------------- 3. every board, on the real interpreter ---------------- */
async function boards(b) {
  const { out, say, ck } = walk();
  const { pg, errs } = await open(b);
  say('540 boards on the board\'s own interpreter');
  const A = { n: 0, bugs: 0, lose: [], bugWins: [], over: [], three: [], blocks: [], names: [], same: [], ideas: [] };
  for (const land of ['gem', 'keys', 'wind', 'forest', 'portal', 'bridge', 'fog', 'build', 'stone']) {
    const r = await pg.evaluate(land => {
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
      const types = (l, s) => { l.forEach(x => { s.add(x.t); types(x.body || [], s); types(x.els || [], s); }); return s; };
      const o = { n: 0, bugs: 0, lose: [], bugWins: [], over: [], three: [], blocks: [], names: [], same: [], ideas: [] };
      for (let q = 0; q < 10; q++) {
        const r = 1 + (q % 4), k = (q * 9 + ISLE_LANDS.findIndex(L => L.id === land)) % 200, seen = new Set(), nm = new Set();
        for (let i = 0; i < 6; i++) {
          const lv = isleLevel({ t: land, r }, k, i), tag = [land, r, k, i].join('/'), n = countBlocks(lv.sol); o.n++;
          if (!sim(lv, lv.sol)) o.lose.push(tag);
          if (n > lv.maxBlocks) o.over.push(tag);
          if (starsFor(lv, n) !== 3) o.three.push(tag);
          if (lv.preset) { o.bugs++; if (sim(lv, lv.preset)) o.bugWins.push(tag); if (countBlocks(lv.preset) > lv.maxBlocks) o.over.push(tag + ' bug'); }
          const bad = [...types(lv.sol.concat(lv.preset || []), new Set())].filter(t => !lv.allowed.includes(t)); if (bad.length) o.blocks.push([tag, bad]);
          const id = JSON.stringify([lv.start, lv.tiles, lv.goal, lv.items, lv.trees, lv.cells]); if (seen.has(id)) o.same.push(tag); seen.add(id);
          if (nm.has(lv.name)) o.names.push(tag + ' ' + lv.name); nm.add(lv.name);
          if (!lv.desc || lv.desc.length < 12) o.ideas.push(tag);
        }
      }
      return o;
    }, land);
    for (const k in A) A[k] = Array.isArray(A[k]) ? A[k].concat(r[k]) : A[k] + r[k];
  }
  ck(`every answer wins (${A.n} boards)`, A.n === 540 && A.lose.length === 0, A.lose.slice(0, 5));
  ck(`every program with a bug fails (${A.bugs} of them)`, A.bugs >= 60 && A.bugWins.length === 0, A.bugWins.slice(0, 5));
  ck('every answer fits its budget and is worth three stars', A.over.length === 0 && A.three.length === 0, [A.over.slice(0, 5), A.three.slice(0, 5)]);
  ck('every block of an answer is one the level hands out', A.blocks.length === 0, A.blocks.slice(0, 5));
  ck('no two stops of an island are the same board, or have the same name', A.same.length === 0 && A.names.length === 0, [A.same.slice(0, 4), A.names.slice(0, 4)]);
  ck('every stop says what to do', A.ideas.length === 0, A.ideas.slice(0, 5));

  say('the first four robots cost what they always did, and then each a bit more');
  const S = await pg.evaluate(() => { const o = { list: [], bag: [] }, keep = robots.length; robots.length = 1; o.first = ROBOT_KINDS.timber.price;
    while (robots.length < 14) { o.list.push(robotPrice('timber')); const s = robotSpot(); robots.push(makeRobot(s.x, s.y, null, 'robo')); }
    const r = R(); for (let i = 0; i < 6; i++) { o.bag.push(bagPrice(r)); r.cap += 4; }
    robots.length = 5; coins = 5000; openShop(); const row = [...document.querySelectorAll('#shopItems .shop-item,#shopItems > *')].find(e => /Timber/.test(e.textContent)); o.row = row.textContent; o.price = robotPrice('timber');
    o.note = !!document.querySelector('#shopItems .shop-note'); const c0 = coins; row.querySelector('button').click(); o.paid = c0 - coins; o.now = robots.length; navHome(); return o; });
  ck('robots two, three and four are at the list price', S.list.slice(0, 3).every(p => p === S.first), S.list);
  ck('from the fifth on every price is above the last, and never more than half again', S.list.slice(3).every((p, i) => p > S.list[i + 2] && p <= S.list[i + 2] * 1.5), S.list);
  ck('a robot\'s first bag is 60, and each one after it a bit more', S.bag[0] === 60 && S.bag.every((p, i) => !i || p > S.bag[i - 1]), S.bag);
  ck('the shop\'s row says the price it takes, and that prices climb', S.row.replace(/,/g, '').includes(String(S.price)) && S.paid === S.price && S.now === 6 && S.note, S);
  /* v285: the shop was asked for its prices once, as it opened. A child with 110
     coins watched the robots bring in 500 behind it, and every button but the
     first stayed grey */
  const row = n => `[...document.querySelectorAll('#shopItems .shopitem')].find(e => e.textContent.includes('${n}')).querySelector('button')`;
  const L = await pg.evaluate(([t, b]) => { selRobot = 0; robots.length = 1; coins = 110; stash = { wood: 5, stone: 0, iron: 0, crystal: 0, water: 0 }; openShop();
    window.__b = eval(t); window.__bank = eval(b); const o = { off: __b.disabled, grey: !__b.classList.contains('v5-buy') }; coins = 160; return o; }, [row('Timber'), row('Sell the Bank')]);
  const lit = await pg.waitForFunction(() => __b.isConnected && !__b.disabled && __b.classList.contains('v5-buy'), null, { timeout: 5000 }).then(() => true, () => false);
  ck('a price that can be paid by now says so while the shop is open', L.off && L.grey && lit, { L, lit });
  const K = await pg.evaluate(() => { stash.wood += 4; const c0 = coins; __bank.click(); const o = { got: coins - c0, want: 9 * RES.wood.price, left: stash.wood }; navHome(); return o; });
  ck('and the bank sells what the robots have put in since', K.got === K.want && K.left === 0, K);
  ck('no script error', errs.length === 0, errs);
  return out;
}

/* ---------------- 4. the night, two open islands, a save that lies ---------------- */
async function night(b) {
  const { out, say, ck } = walk();
  const { pg, errs } = await open(b);
  const calm = () => pg.evaluate(() => { HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove()); navHome(); });

  say('it is filled and sails while the game is closed');
  await pg.evaluate(() => {
    player.isles = { o: 1, h: 1, list: [], to: 'gem', free: {} }; villageSync();
    const v = villageState(), s = isleStage(); v.got = Object.assign({}, s.need); v.got.wood -= 20; v.ready = 0;
    const p = [{ t: 'forever', uid: 'f', body: [{ t: 'goNear', uid: 'a', opt: 'tree' }, { t: 'chop', uid: 'b' }, { t: 'if', uid: 'c', cond: 'bagFull', body: [{ t: 'goNear', uid: 'd', opt: 'site' }, { t: 'drop', uid: 'e' }], els: [] }] }];
    const r = robots[0]; r.program = p; r.frames = [{ blocks: p, i: 0, reps: 1 }]; r.running = true; r.wait = 0; robots.slice(1).forEach(q => { q.running = false; q.program = []; });
  }); await calm();
  await pg.evaluate(() => { __later(9); saveNow(); saveOff = true; __later(13); });         // closed at six in the evening, opened at seven
  await pg.reload(); await wait(1000); await pg.evaluate(() => { muted = true; $('playBtn').click(); });
  let rep = ''; for (let i = 0; i < 80; i++) { rep = await words(pg, '#questList .nt-rep'); if (rep) break;
    if (/DAILY GIFT/i.test(await words(pg, '#ccCele'))) await press(pg); await wait(200); }
  ck('the morning\'s report tells it first', /The boat found: Crystal Island/.test(rep) && /the boat/.test(rep), rep.slice(0, 400));
  ck('…and the robot that loaded it is a job done, not a robot that failed', /The boat is full\. It can sell the rest\./.test(rep) && /Done at/.test(rep) && !/stood still|Fix the program/.test(rep), rep.slice(0, 500));
  await pg.evaluate(() => nightCollect());
  const c1 = await card(pg, /ISLAND/i);
  ck('the island\'s card waits behind the report', /NEW ISLAND/i.test(c1) && /Crystal Island/.test(c1), c1);
  await press(pg, 0); await wait(600); await calm();

  say('two islands still to walk, and the boat waits');
  const W1 = await pg.evaluate(() => { robots.forEach(q => { q.running = false; }); const s = islesState(); s.list.push({ t: 'keys', r: 1 }); const v = villageState(); v.got = Object.assign({}, isleStage().need); v.ready = 0; updateHud(); __later(24); updateHud(); updateHud();
    const nx = villageStep(); return { n: s.list.length, ready: villageReady(), room: isleRoom(), says: nx.title, hint: nx.hint, bar: journeyNext().id }; });
  ck('a day later it is still there, full, and it is about the next stop', W1.n === 2 && W1.ready && !W1.room && /The next stop on Crystal Island/.test(W1.hint) && W1.bar === 'deep', W1);
  await pg.evaluate(() => villageCardOpen()); await wait(500);
  const v1 = await words(pg, '#vilCard.open');
  ck('its card says why, and hurries nobody', /The boat is full/.test(v1) && /as soon as one of your islands is finished/.test(v1) && !/Where to/.test(v1), v1);
  await calm();
  await pg.evaluate(() => { villageCardClose(); packEnter(islePack(0), 5); }); await wait(300); await win(pg);
  await card(pg, /ISLAND COMPLETE/i); await press(pg, 1); await wait(300); await pg.evaluate(() => { navHome(); updateHud(); });
  const c2 = await card(pg, /NEW ISLAND/i);
  ck('one of them is finished, and it sails at once', /NEW ISLAND/i.test(c2) && await pg.evaluate(() => islesState().list.length === 3), c2);
  await calm();

  say('nine voyages see nine lands, and then they come round again, harder');
  const V = await pg.evaluate(() => { const s = islesState(), keep = JSON.stringify(s); s.list = []; const out = [];
    for (let i = 0; i < 20; i++) { const c = isleChoices(); if (c.length !== 2 || c[0] === c[1]) out.push('two?'); s.to = c[i % 2]; const t = isleTo(); s.list.push({ t, r: s.list.filter(q => q.t === t).length + 1 }); out.push(t + s.list[s.list.length - 1].r); }
    player.isles = JSON.parse(keep); return out; });
  const met = n => { const c = {}; V.slice(0, n).forEach(t => { const l = t.replace(/\d+$/, ''); c[l] = (c[l] || 0) + 1; }); return c; };
  ck('the first nine are nine different lands', Object.keys(met(9)).length === 9 && V.slice(0, 9).every(t => /[a-z]1$/.test(t)), V);
  ck('…and from then on nobody is met three times while somebody waits for a second, but one',
    V.every((t, i) => i < 9 || Object.values(met(i + 1)).filter(c => c < Math.max(...Object.values(met(i + 1))) - 1).length <= 1), V);

  say('a save that lies, and one from a later version');
  const Z = await pg.evaluate(() => {
    const bad = [null, 7, 'x', [], {}, { h: 1 }, { list: 5 }, { list: [null, 3, 'a', {}, { t: 7 }, { t: '<b>', r: 'x' }, { t: 'gem', r: -4 }, { t: 'gem', r: 1e9 }] }, { list: [{ t: '__proto__', r: 1 }, { t: 'constructor', r: 1 }], free: { __proto__: 5, gem: 'x', keys: -1, wind: 1e9, mars: 4 } }, { o: 'x', h: {}, to: 'mars', list: {}, free: [] }];
    const o = { fail: [], shape: [] };
    for (const x of bad) try { const s = islesClean(x); if (!Array.isArray(s.list) || typeof s.free !== 'object' || s.list.some(q => !(q.r >= 1 && q.r <= 99) || typeof q.t !== 'string')) o.shape.push(x);
      player.isles = x; updateHud(); isleGo(); villageCardOpen(); villageCardClose(); navHome(); JSON.stringify(buildSave()); } catch (e) { o.fail.push([x, String(e)]); }
    const f = islesClean(bad[8]).free; o.free = JSON.stringify(f); delete player.projects.pack_isle1; delete player.projects.pack_isle4;
    const s = islesClean({ o: 1, h: 1, list: [{ t: 'gem', r: 1 }, { t: 'volcano', r: 1 }, { t: 'keys', r: 1, g: 2 }, { t: 'wind', r: 1 }], free: {} }); player.isles = s;
    o.names = islePacks().map(p => p.id + ':' + p.name); o.kept = JSON.stringify(islesState().list); o.gone = isleLand(1) === null && isleLand(2) === null; o.open = isleOpenList();
    return o; });
  ck('nothing in it stops the game', Z.fail.length === 0 && Z.shape.length === 0 && Z.free === '{"wind":99}', Z);
  ck('a land or a maker this version does not know keeps its place, and the others keep their numbers',
    Z.names.join() === 'isle1:Crystal Island,isle4:Windy Island' && /volcano/.test(Z.kept) && /"g":2/.test(Z.kept) && Z.gone && Z.open.join() === '0,3', Z);

  say('a house walled in, and a world with everything in the way');
  const Y = await pg.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), o = {};
    navHome(); player.isles = { o: 0, h: 0, list: [], to: null, free: {} }; HELD.length = 0; for (const [k, q] of [...objects]) if (q.type === 'site' || q.type === 'boat') objects.delete(k);
    const spot = isleSpot(); o.spot = !!spot; const real = window.isleBerth; let n = 0; const old = isleSpot;
    window.isleSpot = () => { n++; return null; }; isleLook = 0; for (let i = 0; i < 40; i++) villageTick(); o.looks = n; o.said = islesState().o; o.site = villageSiteKey();
    window.isleSpot = old; isleLook = 0; villageTick(); o.later = villageSiteKey() >= 0 && islesState().o === 1; return o; });
  ck('with no way to the sea nothing is announced, and it is not looked for on every tick', Y.spot && Y.looks <= 2 && Y.said === 0 && Y.site === -1, Y);
  ck('…and when there is one, the site is there', Y.later, Y);
  ck('no script error', errs.length === 0, errs);
  return out;
}

/* ---------------- 5. in Hebrew, and with no word that hurries ---------------- */
async function hebrew(b) {
  const { out, say, ck } = walk();
  const { pg, errs } = await open(b, { he: true, w: 440, h: 956 });
  say('every word of it in Hebrew');
  await pg.evaluate(() => {
    window.EN = sel => { const root = document.querySelector(sel); if (!root) return ['(nothing at ' + sel + ')']; const o = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) { const e = n.parentElement; if (!e || e.closest('script,style')) continue; if (/[A-Za-z]{2,}/.test(n.nodeValue) && e.getBoundingClientRect().width) o.push(n.nodeValue.trim()); }
      root.querySelectorAll('[aria-label]').forEach(e => { const v = e.getAttribute('aria-label'); if (/[A-Za-z]{2,}/.test(v) && e.getBoundingClientRect().width) o.push('aria: ' + v); });
      return [...new Set(o)]; };
  });
  const left = [], look = async (n, sel) => { await wait(120); const r = await pg.evaluate(s => EN(s), sel); if (r.length) left.push([n, r]); };
  await card(pg, /נמל/); await look('the goal', '#ccCele'); await press(pg); await wait(700); await look('the site', '#vilCard'); await look('the bar', '#journey');
  await pg.evaluate(() => { villageCardClose(); hubPage('puzzles'); }); await wait(500); await look('the path before the harbour', '#projList');
  await pg.evaluate(() => { navHome(); const v = villageState(); v.got = Object.assign({}, ISLE_HARBOUR.need); villageCheck(); });
  await card(pg, /נבנ/); await look('the harbour', '#ccCele'); await press(pg); await wait(700); await look('the boat', '#vilCard');
  await pg.evaluate(() => { villageCardClose(); hubPage('village'); }); await wait(500); await look('the village page', '#projList');
  await pg.evaluate(() => { navHome(); const v = villageState(); v.got = Object.assign({}, isleStage().need); villageCheck(); updateHud(); }); await wait(300); await look('it is full', '#toasts'); await look('the bar, full', '#journey');
  await pg.evaluate(() => villageCardOpen()); await look('the full boat', '#vilCard');
  await pg.evaluate(() => { villageCardClose(); islesState().list.push({ t: 'gem', r: 1 }, { t: 'fog', r: 1 }); updateHud(); toast(isleFullNews()); }); await look('no room', '#toasts'); await look('the bar, no room', '#journey');
  await pg.evaluate(() => villageCardOpen()); await look('the boat waits', '#vilCard'); await pg.evaluate(() => villageCardClose());
  for (const land of ['gem', 'keys', 'wind', 'forest', 'portal', 'bridge', 'fog', 'build', 'stone']) {
    await pg.evaluate(l => { document.querySelectorAll('#ccCele').forEach(e => e.remove()); const s = islesState(); s.list = [1, 2, 3].map(r => ({ t: l, r })); s.free = {}; isleFoundCard(2); }, land); await look(land + ' found', '#ccCele');
    await pg.evaluate(() => { document.querySelectorAll('#ccCele').forEach(e => e.remove()); isleGo(2); }); await wait(260); await look(land + ' road', '#projList');
    /* the words of all three times round, side by side */
    const r = await pg.evaluate(async () => { const box = document.createElement('div'); box.id = 'heBox'; box.style.cssText = 'position:fixed;left:0;top:0;width:300px;z-index:9999';
      for (const k of [0, 1, 2]) for (const s of islePack(k).stages) for (const t of [s.name, s.desc, s.idea]) { const d = document.createElement('div'); d.textContent = t; box.appendChild(d); }
      document.body.appendChild(box); await new Promise(r => setTimeout(r, 120)); const o = EN('#heBox'); box.remove(); return o; });
    if (r.length) left.push([land + ' stops', r]);
  }
  await pg.evaluate(() => { navHome(); const s = islesState(); s.list = ISLE_LANDS.map(L => ({ t: L.id, r: 1 })); s.list.forEach((q, k) => player.projects['pack_isle' + (k + 1)] = 1); s.free = { gem: 1, wind: 2 }; packEnter(islePack(0), 5); });
  await wait(300); await win(pg); await card(pg, /./); await look('the end of an island', '#ccCele'); await press(pg); await wait(900); await look('the shelf', '#buildBar');
  await pg.evaluate(() => { toggleBuild(false); toast('😕 Need 500 🪙 for one more.'); toast('🎁 It stands in your world now!'); toast('🎁 Back on the shelf. Put it up again any time.'); }); await look('what is said of it', '#toasts');
  ck('nothing in English on any of its screens', left.length === 0, left.slice(0, 6));

  say('nothing that hurries, counts down or scolds');
  const text = src('isles.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const said = (text.match(/"(?:[^"\\]|\\.)*"/g) || []).filter(s => / /.test(s)).join('\n');
  ck('no hurry, no last chance, no streak, no "you missed"', !/hurry|last chance|streak|missed|expires?|only \d+ (left|days?)|don't forget|running out/i.test(said), said.match(/.*(hurry|last chance|streak|missed|expires?|don't forget|running out).*/i));
  ck('no script error', errs.length === 0, errs);
  return out;
}

(async () => {
  const srv = await serve(), b = await chromium.launch(LAUNCH);
  const only = process.argv[2], all = { sea, island, boards, night, hebrew };
  maker();
  const lanes = Object.keys(all).filter(k => !only || only === k);
  await Promise.all(lanes.map(k => all[k](b).catch(e => { fail++; LINES.push(['  ❌ ' + k + ' stopped: ' + String(e.stack || e).slice(0, 600)]); })));
  LINES.forEach(o => console.log(o.join('\n')));
  await b.close(); srv.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
