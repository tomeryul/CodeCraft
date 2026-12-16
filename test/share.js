/* 📤 Send a level to a friend — by a link, or a QR code of it.
   The level travels inside the address and nowhere else, so this holds
   the three things that make that safe to hand a child:
     · the QR code is a real one — read back here module by module, with
       its own Reed-Solomon check, by a reader that shares no code with
       the encoder;
     · what goes out is the level and only the level (no nickname, no
       account, no solution), for every kind of level, and it comes back
       playing exactly as it was made;
     · what comes in is someone else's data — a hostile link changes
       nothing it should not, and no link, sent or opened, asks the network
       for anything.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/share.js */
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

/* ------------------------------------------------------------------
   A QR reader, written from the standard and sharing nothing with
   js/game/qr.js but the block table (whose totals are checked against
   the standard's own capacities below).
   ------------------------------------------------------------------ */
const ALIGN = [[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],
  [6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],
  [6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],
  [6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],
  [6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],
  [6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],
  [6,26,54,82,110,138,166],[6,30,58,86,114,142,170]];
const EXP = new Array(512), LOG = new Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; }
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const bch = (v, poly, n) => { let r = v << n; const top = Math.floor(Math.log2(poly));
  for (let i = Math.floor(Math.log2(r)); i >= top; i--) if ((r >> i) & 1) r ^= poly << (i - top); return r; };
function readQR(rows, T) {
  const N = rows.length, ver = (N - 17) / 4, at = (x, y) => rows[y][x] === '1';
  const fn = rows.map(r => r.split('').map(() => false));
  const mark = (x, y) => { if (x >= 0 && y >= 0 && x < N && y < N) fn[y][x] = true; };
  for (const [cx, cy] of [[0, 0], [N - 7, 0], [0, N - 7]])
    for (let y = -1; y <= 7; y++) for (let x = -1; x <= 7; x++) mark(cx + x, cy + y);
  for (let i = 0; i < N; i++) { mark(6, i); mark(i, 6); }
  const ap = ALIGN[ver - 1];
  for (const ay of ap) for (const ax of ap) {
    if ((ax < 9 && ay < 9) || (ax > N - 10 && ay < 9) || (ax < 9 && ay > N - 10)) continue;
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) mark(ax + x, ay + y);
  }
  for (let i = 0; i < 9; i++) { mark(8, i); mark(i, 8); }
  for (let i = 0; i < 8; i++) { mark(N - 1 - i, 8); mark(8, N - 1 - i); }
  if (ver >= 7) for (let i = 0; i < 18; i++) { mark(N - 11 + i % 3, Math.floor(i / 3)); mark(Math.floor(i / 3), N - 11 + i % 3); }
  /* format: both copies, and a valid BCH codeword */
  let f1 = 0, f2 = 0;
  const A = []; for (let i = 0; i <= 5; i++) A.push([8, i]); A.push([8, 7], [8, 8], [7, 8]); for (let i = 9; i < 15; i++) A.push([14 - i, 8]);
  const B = []; for (let i = 0; i < 8; i++) B.push([N - 1 - i, 8]); for (let i = 8; i < 15; i++) B.push([8, N - 15 + i]);
  A.forEach(([x, y], i) => { if (at(x, y)) f1 |= 1 << i; });
  B.forEach(([x, y], i) => { if (at(x, y)) f2 |= 1 << i; });
  const raw = f1 ^ 0x5412, data = raw >> 10;
  if (f1 !== f2) return { err: 'format copies differ' };
  if (bch(data, 0x537, 10) !== (raw & 0x3FF)) return { err: 'format BCH' };
  if (!at(8, N - 8)) return { err: 'dark module' };
  const ecl = ['M', 'L', 'H', 'Q'][data >> 3], mask = data & 7;
  if (ver >= 7) {
    let v1 = 0, v2 = 0;
    for (let i = 0; i < 18; i++) { if (at(N - 11 + i % 3, Math.floor(i / 3))) v1 |= 1 << i; if (at(Math.floor(i / 3), N - 11 + i % 3)) v2 |= 1 << i; }
    if (v1 !== v2 || (v1 >> 12) !== ver || bch(ver, 0x1F25, 12) !== (v1 & 0xFFF)) return { err: 'version bits' };
  }
  const M = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0,
    (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0][mask];
  /* the codewords, in the zigzag */
  const bits = [];
  for (let right = N - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let v = 0; v < N; v++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? N - 1 - v : v;
      if (!fn[y][x]) bits.push(at(x, y) !== M(x, y) ? 1 : 0);
    }
  }
  const words = []; for (let i = 0; i + 8 <= bits.length; i += 8) { let b = 0; for (let k = 0; k < 8; k++) b = (b << 1) | bits[i + k]; words.push(b); }
  const L = 'LMQH'.indexOf(ecl), nb = T.BLOCKS[L][ver], el = T.ECC_PER_BLOCK[L][ver];
  const total = words.length, shortLen = Math.floor(total / nb), nShort = nb - total % nb;
  const blocks = []; for (let j = 0; j < nb; j++) blocks.push([]);
  let k = 0;
  for (let i = 0; i < shortLen - el; i++) for (let j = 0; j < nb; j++) blocks[j].push(words[k++]);
  for (let j = nShort; j < nb; j++) blocks[j].push(words[k++]);
  for (let i = 0; i < el; i++) for (let j = 0; j < nb; j++) blocks[j].push(words[k++]);
  /* every block's syndromes are zero: the correction bytes really correct */
  for (const bl of blocks) for (let s = 0; s < el; s++) {
    let acc = 0; for (const c of bl) acc = (acc === 0 ? 0 : EXP[LOG[acc] + s]) ^ c;
    if (acc !== 0) return { err: 'Reed-Solomon syndrome' };
  }
  const data2 = []; for (const bl of blocks) data2.push(...bl.slice(0, bl.length - el));
  let bp = 0; const take = n => { let v = 0; for (let i = 0; i < n; i++) { const byte = data2[bp >> 3]; v = (v << 1) | ((byte >> (7 - (bp & 7))) & 1); bp++; } return v; };
  if (take(4) !== 4) return { err: 'not byte mode' };
  const len = take(ver < 10 ? 8 : 16), out = [];
  for (let i = 0; i < len; i++) out.push(take(8));
  return { text: Buffer.from(out).toString('utf8'), ver, ecl, mask };
}

(async () => {
  const b = await chromium.launch(LAUNCH);
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  /* nothing in this feature may reach a server — record any attempt */
  const net = [];
  await ctx.route(/^https?:/, r => { net.push(r.request().url()); r.abort(); });
  await pg.goto(APP); await wait(1100);
  /* a child under the cutoff: no account, no Community — the player this is for */
  await pg.selectOption('#ageMonth', '6');
  await pg.selectOption('#ageYear', String(new Date().getFullYear() - 9));
  await pg.click('#ageGo'); await wait(400);
  await pg.evaluate(() => $('playBtn').click()); await wait(1500);
  /* v253: every mode a village building opens (power.js) is open here, and the bar full — this suite is about those modes, not the gate */
  await pg.evaluate(() => { window.powerModeOpen = () => true; powerGive(89); });
  await pg.evaluate(() => { document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false); navHome(); player.fresh = false; player.nick = 'SecretNick';
    for (let i = 0; i < 6; i++) player.academy[TUTS[i].id] = 1; });
  await wait(300);

  console.log('▶ the QR code is a real one');
  const T = await pg.evaluate(() => ({ ECC_PER_BLOCK: ccQRTables.ECC_PER_BLOCK, BLOCKS: ccQRTables.BLOCKS }));
  const cap = await pg.evaluate(() => {
    const T = ccQRTables, out = {}, fits = [];
    for (let v = 1; v <= 40; v++) for (let l = 0; l < 4; l++)
      fits.push(T.dataCodewords(v, l) + T.ECC_PER_BLOCK[l][v] * T.BLOCKS[l][v] === Math.floor(T.rawModules(v) / 8));
    out.fits = fits.every(Boolean);
    const bytes = (v, l) => Math.floor((T.dataCodewords(v, l) * 8 - 4 - (v < 10 ? 8 : 16)) / 8);
    out.caps = [[1, 0], [1, 1], [1, 2], [1, 3], [10, 0], [10, 1], [10, 2], [10, 3], [40, 0], [40, 1], [40, 2], [40, 3]].map(([v, l]) => bytes(v, l));
    return out;
  });
  ck('every version and level fills its matrix exactly', cap.fits, cap);
  ck('byte capacities are the standard\'s (v1 17/14/11/7, v10 271/213/151/119, v40 2953/2331/1663/1273)',
    cap.caps.join() === '17,14,11,7,271,213,151,119,2953,2331,1663,1273', cap.caps);
  const samples = await pg.evaluate(() => {
    const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const out = [];
    for (const n of [1, 14, 40, 90, 160, 250, 400, 640, 900, 1300, 1800, 2400, 2900]) {
      let s = n < 20 ? 'שלום héllo 12345'.slice(0, n) : ccShare.home() + '#lv=z';
      while (s.length < n) s += A[Math.floor(rnd() * 64)];
      const q = ccQR(s); if (!q) { out.push({ s, none: true }); continue; }
      const rows = []; for (let y = 0; y < q.size; y++) { let r = ''; for (let x = 0; x < q.size; x++) r += q.dark(x, y) ? '1' : '0'; rows.push(r); }
      out.push({ s, rows, ver: q.ver });
    }
    /* every mask, forced, on one text */
    for (let m = 0; m < 8; m++) {
      const s = ccShare.home() + '#lv=zmask' + m, q = ccQR(s, m), rows = [];
      for (let y = 0; y < q.size; y++) { let r = ''; for (let x = 0; x < q.size; x++) r += q.dark(x, y) ? '1' : '0'; rows.push(r); }
      out.push({ s, rows, ver: q.ver, mask: m });
    }
    return { out, tooBig: ccQR('x'.repeat(3000)) === null };
  });
  const bad = [];
  for (const s of samples.out) {
    if (s.none) { bad.push('no code for ' + s.s.length); continue; }
    const r = readQR(s.rows, T);
    if (r.err || r.text !== s.s || (s.mask != null && r.mask !== s.mask)) bad.push({ len: s.s.length, ver: s.ver, err: r.err, mask: s.mask });
  }
  ck(samples.out.length + ' codes, 1 to 2900 bytes and all eight masks, read back byte for byte', bad.length === 0, bad.slice(0, 4));
  ck('a text too long for any code gives no code rather than a broken one', samples.tooBig);
  const svg = await pg.evaluate(() => ccQRSvg('https://example.com/#lv=zabc', 'A code to scan for this level'));
  ck('the drawing has a white quiet zone and one dark path', /<rect width="(\d+)" height="\1" fill="#fff"\/><path fill="#14102a" d="M4 4h/.test(svg), svg.slice(0, 160));

  console.log('▶ what goes out: the level, and only the level');
  /* a real level of every kind, made the way a child makes it — through its
     designer and its own Save — then sent, opened and played */
  const made = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    window.confirm = () => true; player.myChallenges = [];
    const out = {};
    /* flat, with numbers, two inputs, a starter routine and 🚶 Walk To */
    mgEnterCreator(); let p = mgState.proj;
    p.name = 'Sort Me'; p.diff = 2; p.maxBlocks = 14;
    p.cells = [[1, 3, 1], [2, 3, 2]]; p.initial = [[4, 1, 2], [5, 1, 1]]; p.tiles = [[3, 2, 'wall', 0]];
    p.allowed = ['move', 'turnL', 'turnR', 'goNear', 'repeat']; p.goTargets = ['flag'];
    p.cases = [{ initial: [[4, 1, 2], [5, 1, 1]], cells: [[1, 3, 1], [2, 3, 2]], tiles: [], start: { x: 0, y: 0, dir: 1 } },
               { initial: [[4, 2, 1], [6, 2, 2]], cells: [[1, 3, 1], [2, 3, 2]], tiles: [], start: { x: 0, y: 0, dir: 1 }, hidden: true }];
    p.preset = { main: [{ t: 'move', uid: 91 }], routines: { A: { params: [], body: [{ t: 'turnL', uid: 92 }] }, B: { params: [], body: [] } } };
    mgRobot.program = [newBlock('move'), newBlock('turnR')];
    mgState.solved = true; saveMyChallenge(); out.flat = player.myChallenges[player.myChallenges.length - 1];
    mgExit(false); await wait(100);
    /* a pack of three */
    mgEnterCreator(); p = mgState.proj; p.name = 'Three Steps';
    for (let i = 0; i < 3; i++) { p.cells = [[2 + i, 1]]; p.start = { x: 0, y: 1, dir: 1 }; mgState.solved = true;
      if (i < 2) mgAddStage(); else saveMyChallenge(); }
    out.pack = player.myChallenges[player.myChallenges.length - 1];
    mgExit(false); await wait(100);
    /* Tower */
    mgEnterCreator(); t3SetMode(true); await wait(100); p = mgState.proj; p.name = 'Tall One';
    p.plan = [[2, 1, 1], [3, 1, 2]]; p.terrain = [[1, 2, 1]]; p.holes = []; p.start = { x: 0, y: 1, dir: 1 };
    mgState.solved = true; saveMyChallenge(); out.t3 = player.myChallenges.filter(x => x.t3).pop() || null;
    mgExit(false); await wait(100);
    /* Cyber, the way test/cyber.js builds one */
    cyDesign(); await wait(200); p = mgState.proj; p.name = 'My Lock'; p.desc2 = 'Read the note. Do not guess.';
    mgState.paintMode = 'bot'; mgPaintTile(1, 1);
    mgState.paintMode = 'lock'; mgState.tileNum = 58; mgPaintTile(3, 1);
    mgState.paintMode = 'note'; mgState.tileNum = 58; mgPaintTile(2, 1);
    mgState.paintMode = 'flag'; mgPaintTile(5, 1);
    p.strikes = 2; mgState.solved = true; saveMyChallenge(); out.cy = player.myChallenges.filter(x => x.cy).pop() || null;
    mgExit(false); await wait(100);
    return out;
  });
  ck('a flat level, a pack, a Tower level and a Cyber level are all saved to send',
    !!(made.flat && made.pack && made.pack.pack && made.t3 && made.cy), Object.keys(made).filter(k => !made[k]));

  const trip = await pg.evaluate(async () => {
    const out = {};
    const rawOf = async code => {
      const u = Uint8Array.from(atob(code.slice(1).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((code.length - 1 + 3) % 4)), c => c.charCodeAt(0));
      const s = new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return JSON.parse(await new Response(s).text());
    };
    const keysDeep = (v, acc) => { if (Array.isArray(v)) v.forEach(x => keysDeep(x, acc));
      else if (v && typeof v === 'object') for (const k of Object.keys(v)) { acc.add(k); keysDeep(v[k], acc); } return acc; };
    for (const k of ['flat', 'pack', 't3', 'cy']) {
      const e = player.myChallenges.find(x => (k === 'flat' ? !x.pack && !x.t3 && !x.cy : k === 'pack' ? x.pack : x[k]));
      const link = await ccShare.link(e), code = link.split('#lv=')[1];
      const raw = await rawOf(code), keys = [...keysDeep(raw, new Set())];
      const back = await ccShare.decode(code);
      out[k] = { link, len: link.length, keys, raw: JSON.stringify(raw), back, e };
    }
    return out;
  });
  const home = 'https://tomeryul.github.io/CodeCraft/#lv=z';
  ck('a link opens the public game, carrying the level after # (never sent to a server)',
    Object.values(trip).every(t => t.link.startsWith(home)), Object.values(trip).map(t => t.link.slice(0, 50)));
  const leak = Object.entries(trip).filter(([, t]) =>
    /SecretNick|builder/.test(t.raw) || t.keys.some(k => ['sol', 'id', 'uid', 'mine', 'coins', 'xp', 'author', 'nick', 'owner', 'email'].includes(k)));
  ck('no link holds the nickname, an id, the author\'s solution or a reward', leak.length === 0,
    leak.map(([k, t]) => k + ': ' + t.keys.join(',')));
  ck('every link is short enough for a phone to read off a screen',
    Object.values(trip).every(t => t.len < 700), Object.fromEntries(Object.entries(trip).map(([k, t]) => [k, t.len])));
  console.log('     link lengths: ' + Object.entries(trip).map(([k, t]) => k + ' ' + t.len).join(', '));

  const F = trip.flat, FB = F.back, FE = F.e;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  ck('a flat level comes back with its board, inputs, budget and blocks',
    same(FB.cells, FE.cells) && same(FB.initial, FE.initial) && same(FB.tiles, FE.tiles) && same(FB.cases, FE.cases) &&
    same(FB.start, FE.start) && FB.maxBlocks === 14 && same(FB.allowed, FE.allowed) && same(FB.goTargets, ['flag']) &&
    FB.name === 'Sort Me' && FB.diff === 2 && FB.em === '🔢', { FB, FE });
  ck('and its starter routine, without the uids', same(FB.preset, { main: [{ t: 'move' }], routines: { A: { params: [], body: [{ t: 'turnL' }] }, B: { params: [], body: [] } } }), FB.preset);
  ck('a received level is marked as a friend\'s, pays nothing, and says what to do',
    FB.friend === true && FB.coins === 0 && FB.xp === 0 && !FB.mine && /^fr_/.test(FB.id) && FB.desc === 'Sort the numbered blocks into order', FB);
  const P = trip.pack.back;
  ck('a pack comes back as three levels in order', P.pack === true && P.stages.length === 3 &&
    P.stages.map(s => s.cells[0][0]).join() === '2,3,4' && P.stages.every(s => s.name === 'Three Steps'), P);
  const T3 = trip.t3.back;
  ck('a Tower level comes back with its plan, ground and start', T3.t3 === true && same(T3.plan, [[2, 1, 1], [3, 1, 2]]) &&
    same(T3.terrain, [[1, 2, 1]]) && same(T3.start, trip.t3.e.start), T3);
  const CY = trip.cy.back;
  ck('a Cyber level comes back with its keypad, note, flag and strikes', CY.cy === true && CY.cyber === true &&
    same(CY.tiles, trip.cy.e.tiles) && same(CY.goal, trip.cy.e.goal) && CY.strikes === 2 && CY.desc === 'Read the note. Do not guess.', CY);
  ck('the same level makes the same link — and the same id at the other end',
    await pg.evaluate(async () => { const e = player.myChallenges[0]; const a = await ccShare.link(e), c = await ccShare.link(e);
      return a === c && (await ccShare.decode(a.split('#lv=')[1])).id === (await ccShare.decode(c.split('#lv=')[1])).id; }));

  /* a built-in level with a known solution, sent and played back */
  const plays = await pg.evaluate(async () => {
    const run = (lv, prog) => {
      const origSI = window.setInterval; window.setInterval = () => 0;
      const origS = mgSuccess; let won = false; mgSuccess = () => { won = true; mgStop(); };
      mgEnter(lv); applyProg(mgRobot, prog); mgRun();
      for (let t = 0; t < 900 && mgState && mgState.running; t++) mgTick();
      mgSuccess = origS; window.setInterval = origSI;
      const proj = mgState && mgState.proj; if (mgState) mgExit(false);
      return { won, friend: proj && proj.friend };
    };
    const out = [];
    /* the chapter levels a designer could have made: a board of blocks and
       blueprints (no flag to reach, no question to answer — the flat
       designer has neither), with a stored solution to play them with */
    const flatOnly = s => s.sol && !s.goal && !s.goalType && !s.question && !s.goalOrder && s.expect == null && mgHasDesign(s);
    for (const pk of PUZZLE_PACKS) for (const s of pk.stages) {
      if (!flatOnly(s)) continue;
      const e = Object.assign(JSON.parse(JSON.stringify(s)), { mine: true, id: 'my_x', name: 'Copy' });
      const lv = await ccShare.decode((await ccShare.link(e)).split('#lv=')[1]);
      out.push(Object.assign({ id: s.id }, run(lv, s.sol)));
    }
    return out;
  });
  ck(plays.length + ' chapter levels, sent and opened, are won by their own solutions', plays.length >= 4 && plays.every(p => p.won && p.friend), plays);

  console.log('▶ what comes in is someone else\'s data');
  const hostile = await pg.evaluate(async () => {
    const enc = async obj => {
      const s = new Blob([typeof obj === 'string' ? obj : JSON.stringify(obj)]).stream().pipeThrough(new CompressionStream('deflate-raw'));
      const u = new Uint8Array(await new Response(s).arrayBuffer());
      let t = ''; for (const c of u) t += String.fromCharCode(c);
      return 'z' + btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    };
    const tryDec = async c => { try { return await ccShare.decode(c); } catch (e) { return { threw: e.message }; } };
    const base = { v: 1, k: 'f', name: 'Fine', diff: 1, gw: 6, gh: 4, start: { x: 0, y: 1, dir: 1 }, cells: [[2, 1]] };
    const out = {};
    out.garbage = await tryDec('zzzz!!');
    out.notALevel = await tryDec(await enc({ hello: 'world' }));
    out.empty = await tryDec(await enc(Object.assign({}, base, { cells: [] })));
    /* written as text: an object literal with __proto__ in it would set the
       prototype here, in the test, instead of carrying the key */
    const proto = await tryDec(await enc('{"v":1,"k":"f","name":"Proto","gw":6,"gh":4,"cells":[[2,1]],"__proto__":{"polluted":1},"start":{"__proto__":{"polluted":2},"x":0,"y":1,"dir":1},"preset":[{"t":"move","__proto__":{"polluted":3}}]}'));
    out.proto = { name: proto.name, polluted: ({}).polluted, objPolluted: Object.prototype.polluted };
    out.protoJ = await tryDec('j' + btoa('{"v":1,"k":"f","name":"Proto","gw":6,"gh":4,"cells":[[2,1]],"__proto__":{"polluted":1}}').replace(/=+$/, ''));
    out.afterJ = ({}).polluted;
    out.markup = (await tryDec(await enc(Object.assign({}, base, { name: '<img src=x onerror=alert(1)>"Hi"' })))).name;
    out.phone = (await tryDec(await enc(Object.assign({}, base, { name: 'call 0541234567' })))).name;
    out.link = (await tryDec(await enc(Object.assign({}, base, { name: 'www.example.com' })))).name;
    const huge = await tryDec(await enc(Object.assign({}, base, { gw: 999, gh: -5, maxBlocks: 1e9, diff: 77,
      cells: [[2, 1], [50, 1], [-1, 0], [1.5, 1], [2, 1], 'x', [1, 1, { evil: 1 }], [1, 2, 'wall', 'javascript:alert(1)']],
      tiles: [[3, 1, 'wall', 0], [4, 1, 'no spaces allowed', 0]], start: { x: 400, y: -3, dir: 9 } })));
    out.huge = { gw: huge.gw, gh: huge.gh, maxBlocks: huge.maxBlocks, diff: huge.diff, cells: huge.cells, tiles: huge.tiles, start: huge.start };
    const pre = await tryDec(await enc(Object.assign({}, base, { preset: [{ t: 'move' }, { t: 'launchMissiles' }, { t: 'repeat', n: 2, body: [{ t: 'nope' }, { t: 'turnL', uid: 4 }] }] })));
    out.preset = pre.preset;
    out.allowed = (await tryDec(await enc(Object.assign({}, base, { allowed: ['move', 'evalJS', 'turnL', 'move'] })))).allowed;
    out.stages = (await tryDec(await enc({ v: 1, k: 'p', name: 'Many', stages: new Array(40).fill(base) }))).stages.length;
    /* a few hundred bytes that inflate to megabytes */
    out.bomb = await tryDec(await enc(Object.assign({}, base, { name: 'x', pad: ' '.repeat(3e6) })));
    out.future = await tryDec(await enc(Object.assign({}, base, { v: 2 })));
    return out;
  });
  ck('garbage, a non-level and an empty board are refused', !!(hostile.garbage.threw && hostile.notALevel.threw && hostile.empty.threw), hostile);
  ck('a __proto__ in a link reaches no prototype', hostile.proto.name === 'Proto' && hostile.proto.polluted === undefined &&
    hostile.proto.objPolluted === undefined && hostile.afterJ === undefined, hostile.proto);
  ck('a name loses anything that could become markup', hostile.markup === 'img src=x onerror=alert(1)Hi', hostile.markup);
  ck('a name with a phone number or a link is replaced, as a published one is refused',
    hostile.phone === "A friend's level" && hostile.link === "A friend's level", [hostile.phone, hostile.link]);
  ck('sizes are clamped to the designer\'s, and squares off the board or malformed are dropped',
    hostile.huge.gw === 12 && hostile.huge.gh === 2 && hostile.huge.maxBlocks === 999 && hostile.huge.diff === 3 &&
    JSON.stringify(hostile.huge.cells) === '[[2,1]]' && JSON.stringify(hostile.huge.tiles) === '[[3,1,"wall",0]]' &&
    JSON.stringify(hostile.huge.start) === '{"x":11,"y":0,"dir":3}', hostile.huge);
  ck('a block type that does not exist is dropped from a starter, at any depth',
    JSON.stringify(hostile.preset) === '[{"t":"move"},{"t":"repeat","n":2,"body":[{"t":"turnL"}]}]', hostile.preset);
  ck('and from the toolbox', JSON.stringify(hostile.allowed) === '["move","turnL"]', hostile.allowed);
  ck('a pack keeps at most twelve levels', hostile.stages === 12, hostile.stages);
  ck('a link that inflates past the cap is refused before it is parsed', hostile.bomb.threw === 'big', hostile.bomb);
  ck('a format this game does not know is refused, not guessed at', !!hostile.future.threw, hostile.future);

  console.log('▶ the designer, below 13');
  const des = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    window.confirm = () => true; player.myChallenges = [];
    mgEnterCreator(); setTab('design'); await wait(200);
    const p = mgState.proj; p.name = 'Little Maze';
    const vis = id => getComputedStyle($(id)).display !== 'none';
    const out = { publish: vis('mgPublish'), send: vis('mgShare'), lockedEmpty: $('mgShare').classList.contains('locked'),
      sub: $('dsDone').querySelector('.ds-t p').textContent };
    p.cells = [[2, 1]]; p.start = { x: 0, y: 1, dir: 1 }; mgCreatorUI();
    out.lockedUnproven = $('mgShare').classList.contains('locked');
    out.unprovenClick = (() => { $('mgShare').click(); return !!document.getElementById('shareCard'); })();
    out.savedUnproven = player.myChallenges.length;
    mgState.solved = true; mgCreatorUI();
    out.lockedProven = $('mgShare').classList.contains('locked');
    /* the line on show, not its sizers (mgSteady keeps every sentence for the box's height) */
    out.status = ($('dsReady').querySelector('.st-in') || $('dsReady')).textContent;
    let copied = null;
    navigator.clipboard.writeText = s => { copied = s; return Promise.resolve(); };
    $('mgShare').click(); await wait(500);
    const c = document.querySelector('#shareCard .sh-card');
    out.card = !!c && c.getAttribute('role') === 'dialog' && c.getAttribute('aria-modal') === 'true';
    out.qr = !!(c && c.querySelector('.sh-qr svg path'));
    out.saved = player.myChallenges.length;
    out.focus = document.activeElement && document.activeElement.className;
    const btn = [...c.querySelectorAll('.sh-btns button')].find(x => /Copy/.test(x.textContent));
    btn.click(); await wait(100);
    out.copied = copied; out.copiedSays = btn.textContent;
    out.title = c.querySelector('.sh-title').textContent;
    out.svgLabel = c.querySelector('.sh-qr svg').getAttribute('aria-label');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await wait(350);
    out.escClosed = !document.getElementById('shareCard');
    $('mgShare').click(); await wait(500);
    out.again = player.myChallenges.length;
    out.backClosed = nativeBack() === true && (await wait(350), !document.getElementById('shareCard'));
    out.stillDesigning = !!(mgState && mgState.creator);
    /* a name the publish sieve would refuse is refused here too */
    p.name = 'ring 0541234567'; mgState.solved = true; mgCreatorUI();
    $('mgShare').click(); await wait(400);
    out.piiCard = !!document.getElementById('shareCard');
    out.piiToast = [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | ');
    mgExit(false); navHome();
    return out;
  });
  ck('no 🌍 Publish below 13, and 📤 Send to a friend is there instead', des.publish === false && des.send === true, des);
  ck('the card says what Send does, and does not promise a Publish', /Send it to a friend with a link/.test(des.sub) && !/publish/i.test(des.sub), des.sub);
  ck('Send stays shut until the level is proven, and an unproven one is neither saved nor sent',
    des.lockedEmpty && des.lockedUnproven && !des.unprovenClick && des.savedUnproven === 0 && des.lockedProven === false, des);
  ck('"Solved" points at Send, not at a Publish the player does not have', /Send it to a friend/.test(des.status) && !/Publish/.test(des.status), des.status);
  ck('Send saves the level and opens a dialog with its QR code', des.card && des.qr && des.saved === 1, des);
  ck('the first thing focused on the card is its button', /sh-go/.test(des.focus || ''), des.focus);
  ck('Copy puts the link on the clipboard and says so on the button',
    /^https:\/\/tomeryul\.github\.io\/CodeCraft\/#lv=z/.test(des.copied || '') && /Copied/.test(des.copiedSays), des);
  ck('the code has a name a screen reader can read', des.svgLabel === 'A code to scan for this level', des.svgLabel);
  ck('Escape closes the card, and so does Back — without leaving the designer', des.escClosed && des.backClosed && des.stillDesigning, des);
  ck('sending twice updates the one saved level, it does not add a copy', des.again === 1, des.again);
  ck('a name with a phone number is refused, with the publish sieve\'s words', !des.piiCard && /contact details/.test(des.piiToast), des);

  console.log('▶ My Challenges');
  const mine = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    hubOpen(); hubPage('mine'); await wait(400);
    const row = document.querySelector('#projList .pcard.my-row');
    const send = row && [...row.querySelectorAll('.pside')].find(b => b.getAttribute('aria-label') === 'Send to a friend');
    const out = { row: !!row, send: !!send };
    if (send) { send.click(); await wait(500); out.card = !!document.querySelector('#shareCard .sh-qr svg'); shareCloseCard(); await wait(350); }
    const r = row.getBoundingClientRect(), g = row.querySelector('.pgo').getBoundingClientRect();
    out.rowH = r.height; out.pgoH = g.height;
    return out;
  });
  ck('every saved level has a 📤 on its row, and it opens the same card', mine.row && mine.send && mine.card, mine);
  ck('with four buttons the row is no taller than it was with three', mine.pgoH <= 80, mine);

  console.log('▶ opening a link');
  const link = trip.flat.link, packLink = trip.pack.link;
  const open = async (url, opts) => {
    const c2 = await b.newContext({ viewport: { width: 390, height: 844 } });
    const n2 = []; await c2.route(/^https?:/, r => { n2.push(r.request().url()); r.abort(); });
    const p2 = await c2.newPage(); const e2 = []; p2.on('pageerror', e => e2.push(String(e)));
    if (opts && opts.returning) await p2.addInitScript(() => { try { localStorage.setItem('codecraft_age_v1', 'n'); } catch (_) {} });
    await p2.goto(url); await wait(1100);
    if (!(opts && opts.returning)) {
      await p2.selectOption('#ageMonth', '6');
      await p2.selectOption('#ageYear', String(new Date().getFullYear() - 9));
      await p2.click('#ageGo'); await wait(400);
    }
    return { c2, p2, n2, e2 };
  };
  const A = await open(APP + link.slice(link.indexOf('#')));
  const before = await A.p2.evaluate(() => ({ card: !!document.getElementById('shareCard'), hash: location.hash.slice(0, 4) }));
  await A.p2.evaluate(() => $('playBtn').click()); await wait(1500);
  await A.p2.evaluate(() => { window.powerModeOpen = () => true; powerGive(89); });
  const arrived = await A.p2.evaluate(() => {
    const c = document.querySelector('#shareCard.on .sh-card');
    return { card: !!c, label: c && c.getAttribute('aria-label'), title: c && c.querySelector('.sh-title').textContent,
      hash: location.hash, kept: (player.friendLevels || []).map(x => x.name), lesson: !!mgState,
      coins, xp: player.xp, objs: objects.size };
  });
  ck('the level waits behind the splash and the age gate', before.card === false && before.hash === '#lv=', before);
  ck('after Play, a card says a friend sent it, by its name', arrived.card && arrived.label === 'A level from a friend' && arrived.title === 'Sort Me', arrived);
  ck('the first lesson waits instead of opening on top of it', arrived.lesson === false, arrived);
  ck('the address is cleaned, and the level is kept in My Challenges', arrived.hash === '' && arrived.kept.join() === 'Sort Me', arrived);
  await A.p2.evaluate(() => document.querySelector('#shareCard .sh-go').click()); await wait(1000);
  const playing = await A.p2.evaluate(() => ({ open: !!mgState, friend: mgState && mgState.proj.friend,
    initial: mgState && JSON.stringify(mgState.proj.initial), goal: $('mgGoal').textContent, title: $('mgTitle').textContent,
    prog: mgRobot && JSON.stringify(mgRobot.program.map(b => b.t)) }));
  ck('Play it opens the friend\'s level, with their starter routine handed out',
    playing.open && playing.friend && playing.initial === '[[4,1,2],[5,1,1]]' && playing.prog === '["move"]' &&
    /Sort the numbered blocks/.test(playing.goal), playing);
  const won = await A.p2.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const c0 = coins, x0 = player.xp, o0 = objects.size;
    mgSuccess(); await wait(1200);
    const t = document.querySelector('#ccCele .cc-title');
    const out = { paid: coins - c0, xp: player.xp - x0, placed: objects.size - o0, title: t && t.textContent,
      desc: (document.querySelector('#ccCele .cc-desc') || {}).textContent };
    document.querySelector('#ccCele .cc-cta').click(); await wait(1300);
    out.back = { projects: $('projects').classList.contains('open'), page: $('projects').dataset.page, lesson: !!(mgState && mgState.proj.tut) };
    return out;
  });
  ck('solving it pays nothing and builds nothing in the world — a link is not a coin machine',
    won.paid === 0 && won.xp === 0 && won.placed === 0 && won.title === 'Sort Me' && /friend made/.test(won.desc), won);
  ck('a brand-new player goes on to the first lesson after it', won.back.lesson === true, won.back);
  ck('no request left the device, opening the link or playing it', A.n2.length === 0 && A.e2.length === 0, { net: A.n2, errs: A.e2 });

  /* the same link a second time, in the same tab, on a game already running */
  const again = await A.p2.evaluate(async l => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    if (mgState) mgExit(false); navHome(); await wait(200);
    location.hash = l.slice(l.indexOf('#') + 1); await wait(1200);
    const card = !!document.querySelector('#shareCard.on');
    document.querySelector('#shareCard .sh-alt').click(); await wait(400);
    return { card, kept: player.friendLevels.length, toast: [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | '),
      lesson: !!mgState };
  }, link);
  ck('a link opened in a tab the game is already in arrives too', again.card, again);
  ck('the same level twice is kept once', again.kept === 1, again);
  ck('Later says where it went, and a returning player is not sent to a lesson', /waiting in My Challenges/.test(again.toast) && !again.lesson, again);
  const list = await A.p2.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    hubOpen(); hubPage('mine'); await wait(400);
    const head = document.querySelector('#projList .fr-head');
    const rows = [...document.querySelectorAll('#projList .pcard')].filter(r => /Sort Me/.test(r.textContent));
    const shown = head && getComputedStyle(head).display !== 'none';
    const edit = rows[0] && [...rows[0].querySelectorAll('.pside')].map(b => b.getAttribute('aria-label') || b.title);
    window.confirm = () => true;
    const rm = rows[0] && [...rows[0].querySelectorAll('.pside')].find(b => (b.getAttribute('aria-label') || b.title) === 'Remove');
    if (rm) rm.click(); await wait(200);
    return { shown, rows: rows.length, side: edit, left: player.friendLevels.length, done: !!(rows[0] && rows[0].classList.contains('done')) };
  });
  ck('My Challenges shows it under From friends, solved, with no ✏️ — it is someone else\'s',
    list.shown && list.rows === 1 && JSON.stringify(list.side) === '["Remove"]' && list.done, list);
  ck('and 🗑 lets go of it', list.left === 0, list);
  await A.c2.close();

  /* a pack, opened by a returning player (no age question this time) */
  const Bq = await open(APP + packLink.slice(packLink.indexOf('#')), { returning: true });
  await Bq.p2.evaluate(() => $('playBtn').click()); await wait(1500);
  await Bq.p2.evaluate(() => { window.powerModeOpen = () => true; powerGive(89); });
  const pk = await Bq.p2.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const meta = (document.querySelector('#shareCard .sh-meta') || {}).textContent;
    document.querySelector('#shareCard .sh-go').click(); await wait(800);
    return { meta, title: $('mgTitle').textContent, ctx: mgState && mgState.packCtx && mgState.packCtx.total };
  });
  ck('a pack arrives as its levels, and plays from the first', /3 levels/.test(pk.meta || '') && pk.ctx === 3 && /Level 1\/3/.test(pk.title), pk);
  ck('and nothing reached the network here either', Bq.n2.length === 0 && Bq.e2.length === 0, { net: Bq.n2, errs: Bq.e2 });
  await Bq.c2.close();

  /* a broken link says so and goes away */
  const Cq = await open(APP + '#lv=zthis-is-not-a-level');
  await Cq.p2.evaluate(() => $('playBtn').click()); await wait(1600);
  const br = await Cq.p2.evaluate(() => ({ card: !!document.getElementById('shareCard'), hash: location.hash,
    toast: [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | ') }));
  ck('a broken link is a sentence, not a crash — and the game goes on', !br.card && br.hash === '' && /didn't hold a level/.test(br.toast) && Cq.e2.length === 0, br);
  await Cq.c2.close();

  ck('the sending side made no request either', net.length === 0, net);
  ck('no uncaught exceptions', errs.length === 0, errs.slice(0, 3));
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
