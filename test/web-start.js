/* =====================================================================
   🌐 How the web version opens (sw.js, js/game/early.js, `defer`, boot.js)
   Run: NODE_PATH=/opt/node22/lib/node_modules node test/web-start.js [lane]

   Measured on v284 with a slow phone line and a middling phone: ▶ Play was on
   the screen after two seconds and did nothing until the sixteenth, on every
   visit; with a bar of signal and nothing coming through it the game did not
   open at all, with all of it on the phone. Held here:
     · the scripts are asked for together, and still run in their order;
     · a second visit asks the server one thing, whether there is a newer
       version, and opens from the copy: also with no internet, and also when
       nobody answers;
     · a newer version is there on the FIRST visit after it is out, all of it,
       and the page does not load itself a second time;
     · half a deploy is not installed, and a file that was handed out old is
       put right;
     · a copy with something wrong in it does not open wrong for ever: Restart
       and Update bring the server's files, and never leave a device with none;
     · ▶ Play tapped before the game is there is not a tap on nothing, the
       first screen is in the right language from its first moment, and the
       button does not move under the finger.
   Five lanes, each with a server of its own, at the same time. The server
   says "keep this for ten minutes", as GitHub Pages does.
   ===================================================================== */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const LAUNCH = process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {};
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

let pass = 0, fail = 0;
const wait = ms => new Promise(r => setTimeout(r, ms));
const LINES = [];
const walk = () => { const out = []; LINES.push(out);
  return { say: t => out.push('▶ ' + t),
    ck: (n, ok, d) => { ok ? pass++ : fail++; out.push((ok ? '  ✅ ' : '  ❌ ') + n + (ok ? '' : ' — ' + JSON.stringify(d))); } }; };

const ASSETS = [...read('sw.js').match(/const ASSETS = \[([\s\S]*?)\];/)[1].matchAll(/"\.\/([^"]*)"/g)].map(m => m[1] || 'index.html');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };

/* a site that can be on any version: `ver` is what is out, `old` the files
   that still come from an earlier one. Every script says which it is. */
async function site(o) {
  const S = Object.assign({ ver: 'v1', old: {}, off: false, hang: false, sick: false, left: Infinity, delay: () => 0, log: [], sent: [] }, o);
  S.srv = http.createServer((rq, rs) => {
    const u = decodeURIComponent(rq.url.split('?')[0]).replace(/\/$/, '/index.html'), name = u.slice(1), f = path.join(ROOT, name);
    if (S.off || S.left-- <= 0) return rq.socket.destroy();
    S.log.push(name); if (S.hang === true || (S.hang && S.hang.includes(name))) return;
    if (S.sick && name !== 'sw.js') { rs.writeHead(503); return rs.end('busy'); }
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || (S.gone || []).includes(name)) { rs.writeHead(404); return rs.end(); }
    let t = fs.readFileSync(f); const v = S.old[name] || S.ver;
    if (name === 'sw.js') t = Buffer.from(String(t).replace(/^const CACHE = "[^"]+"/m, 'const CACHE = "codecraft-' + v + '"'));
    if (name === 'js/game/constants.js') t = Buffer.from(String(t).replace(/CC_BUILD="[^"]+"/, 'CC_BUILD="' + v + '"'));
    if (/^js\//.test(name)) t = Buffer.from(t + '\n;(window.__v=window.__v||{})["' + name + '"]="' + v + '";\n');
    const h = { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': S.keep || 'max-age=600', ETag: '"' + crypto.createHash('md5').update(t).digest('hex') + '"' };
    setTimeout(() => { if (rq.headers['if-none-match'] === h.ETag) { rs.writeHead(304, h); rs.end(); } else { S.sent.push(name); rs.writeHead(200, h); rs.end(t); } }, S.delay(name));
  });
  await new Promise(r => S.srv.listen(0, '127.0.0.1', r));
  S.url = 'http://127.0.0.1:' + S.srv.address().port + '/';
  return S;
}
const until = (p, f, arg, ms) => p.waitForFunction(new Function('arg', 'try { return (' + f + ')(arg); } catch (_) { return false; }'), arg, { timeout: ms || 15000 }).then(() => true, () => false);
const booted = (p, ms) => until(p, () => CC_ERR.booted === true && document.readyState === 'complete', null, ms);
const phone = (b, o) => b.newContext(Object.assign({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'en-US' }, o));
async function open(cx, S, ms) {
  const p = await cx.newPage(); p.errs = []; p.loads = 0; p.on('pageerror', e => p.errs.push(String(e))); p.on('load', () => p.loads++);
  const t = Date.now(); await p.goto(S.url, { waitUntil: 'commit', timeout: ms || 20000 }).catch(e => p.errs.push(String(e).split('\n')[0]));
  p.up = await booted(p, ms); p.ms = Date.now() - t; return p;
}
/* which version each script on the page came from */
const from = p => p.evaluate(() => ({ n: Object.keys(window.__v || {}).length, v: [...new Set(Object.values(window.__v || {}))].sort().join(), build: typeof CC_BUILD === 'string' ? CC_BUILD : '' }));
const copies = p => p.evaluate(async () => (await caches.keys()).sort().join());
const held = (p, v, name) => p.evaluate(async ([v, n]) => { const r = await (await caches.open('codecraft-' + v)).match('./' + n); return r ? (/\["[^"]+"\]="(v\d+)"/.exec(await r.text()) || [])[1] : ''; }, [v, name]);
/* how many of the game's files are in the copy, and when it was last looked over */
const kept = (p, v) => p.evaluate(async ([v, l]) => { const c = await caches.open('codecraft-' + v), s = await c.match('./__since'); let n = 0; for (const u of l) if (await c.match('./' + (u === 'index.html' ? '' : u))) n++; return { n, since: s ? await s.text() : null }; }, [v, ASSETS]);
/* (waitForFunction takes a promise for a yes, so this one asks by itself) */
const installed = async (p, v, ms) => {
  for (const t = Date.now(); Date.now() - t < (ms || 20000); await wait(80))
    if (await p.evaluate(async v => !!navigator.serviceWorker.controller && (await caches.keys()).filter(k => /^codecraft-/.test(k)).join() === 'codecraft-' + v, v).catch(() => false)) return true;
  return false; };
const SCRIPTS = [...read('index.html').matchAll(/<script([^>]*) src="\.\/([^"]+)"/g)].map(m => ({ attr: m[1], src: m[2] }));

/* ---------------- 1. a second visit ---------------- */
async function again(b) {
  const { say, ck } = walk(), S = await site(), cx = await phone(b);
  say('the first visit');
  let p = await open(cx, S); const in1 = await installed(p, 'v1');
  const C = await p.evaluate(async l => { const c = await caches.open('codecraft-v1'); return { all: (await c.keys()).length, none: (await Promise.all(l.map(async u => (await c.match('./' + (u === 'index.html' ? '' : u))) ? '' : u))).filter(Boolean) }; }, ASSETS);
  ck('the game opens, and every file of it is kept on the device', p.up && in1 && !C.none.length && !p.errs.length, { up: p.up, in1, C, e: p.errs });
  await p.close();

  say('the second');
  S.log = []; p = await open(cx, S); await wait(600);
  const F = await from(p), asked = S.log.filter(n => n !== 'sw.js');
  ck('it asks the server one thing: is there a newer version?', p.up && !asked.length && S.log.length >= 1 && S.log.length <= 4, S.log.slice(0, 12));
  ck('and all of it is the version it was', F.v === 'v1' && F.build === 'v1' && F.n === SCRIPTS.length, F);
  await p.close();

  say('no internet');
  S.off = true; p = await open(cx, S); ck('the game opens', p.up && !p.errs.length, { up: p.up, e: p.errs });
  await p.tap('#playBtn'); ck('and is played', await until(p, () => started && mgState && mgState.proj.id === 't_move', null, 8000));
  await p.close(); S.off = false;

  say('a bar of signal, and nothing coming through it');
  S.hang = true; p = await open(cx, S, 20000);
  ck(`the game opens anyway, after a second and a half of asking (${p.ms} ms)`, p.up && p.ms < 9000 && !p.errs.length, { up: p.up, ms: p.ms, e: p.errs });
  await cx.close(); S.srv.close(); S.srv.closeAllConnections();
}

/* ---------------- 2. a new version ---------------- */
async function version(b) {
  const { say, ck } = walk(), S = await site(), cx = await phone(b);
  let p = await open(cx, S); await installed(p, 'v1'); await p.close();

  say('a new version is out');
  await (async () => { const q = await cx.newPage(); await q.goto(S.url); await q.evaluate(async () => { await (await caches.open('another-game')).put('./x', new Response('theirs')); }); await q.close(); })();
  S.ver = 'v2'; S.sent = []; p = await open(cx, S); let F = await from(p);
  ck('the first visit after it has it, every script of it', p.up && F.v === 'v2' && F.build === 'v2' && F.n === SCRIPTS.length, F);
  const took = await installed(p, 'v2'); await wait(1200);
  ck('it is kept, the last one is let go, and the page does not load itself again', took && p.loads === 1 && !p.errs.length, { took, loads: p.loads, keys: await copies(p), e: p.errs });
  const twice = SCRIPTS.map(s => s.src).filter(f => S.sent.filter(n => n === f).length !== 1);
  ck('and each script came down the line once, for the page and for the copy', !twice.length, { twice: twice.length, first: twice.slice(0, 3) });
  ck('what another site at this address keeps on the device is still there', await p.evaluate(async () => !!(await (await caches.open('another-game')).match('./x')) && await caches.delete('another-game')), await copies(p));
  await p.close();
  S.log = []; p = await open(cx, S); F = await from(p);
  ck('the visit after that is from the copy', F.v === 'v2' && !S.log.some(n => n !== 'sw.js'), { F, log: S.log.slice(0, 6) });
  /* it comes while the page is open: on the first screen it is taken at once (test/worlds.js has the rest) */
  S.ver = 'v3'; await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update())).catch(() => {});
  for (let i = 0; i < 100 && p.loads < 2; i++) await wait(100); await booted(p); F = await from(p);
  ck('one that comes while the first screen is up is taken there', p.loads === 2 && F.v === 'v3', { loads: p.loads, F });
  await p.close();

  say('half a deploy');
  S.ver = 'v4'; S.old = { 'js/game/constants.js': 'v3' }; p = await open(cx, S); await wait(2500);
  const half = await p.evaluate(async n => { const c = await caches.open('codecraft-v3'); return { v3: (await c.keys()).length, build: CC_BUILD }; });
  await p.close(); S.off = true; p = await open(cx, S); F = await from(p);
  ck('a new sw.js with old files behind it is not kept: the copy is still the whole version before', p.up && F.v === 'v3' && half.v3 >= ASSETS.length, { half, F });
  await p.close(); S.off = false; S.old = {}; p = await open(cx, S); F = await from(p);
  ck('and when the rest of it arrives it is', F.v === 'v4' && await installed(p, 'v4'), { F, keys: await copies(p) });
  await p.close();

  say('one file handed out old');
  S.ver = 'v5'; S.old = { 'js/game/util.js': 'v4' }; p = await open(cx, S); await installed(p, 'v5'); S.old = {};
  const was = await held(p, 'v5', 'js/game/util.js');
  await p.close(); p = await open(cx, S); await wait(1500); const soon = await held(p, 'v5', 'js/game/util.js');
  await p.evaluate(async () => { const c = await caches.open('codecraft-v5'); await c.put('./__since', new Response(String(Date.now() - 16 * 60000))); });
  await p.close(); p = await open(cx, S);
  let now = ''; for (let i = 0; i < 80 && now !== 'v5'; i++) { await wait(100); now = await held(p, 'v5', 'js/game/util.js'); }
  await wait(300); const once = (await kept(p, 'v5')).since === '0';
  ck('a quarter of an hour later it is put right, once', was === 'v4' && soon === 'v4' && now === 'v5' && once, { was, soon, now, once });
  await p.close(); p = await open(cx, S); F = await from(p); ck('and the next visit runs it', F.v === 'v5', F); await p.close();

  say('a new version, and a line that does not carry it');
  S.ver = 'v6'; S.hang = ['index.html']; p = await open(cx, S, 25000); F = await from(p);
  ck(`its page never comes: the game opens from the copy, whole (${p.ms} ms)`, p.up && F.v === 'v5' && F.build === 'v5' && p.ms < 13000, { up: p.up, F, ms: p.ms, e: p.errs });
  await p.close(); S.hang = false; S.sick = true; p = await open(cx, S); F = await from(p);
  ck('the server is not well: the same', p.up && F.v === 'v5' && F.build === 'v5', { up: p.up, F, e: p.errs });
  await p.close(); S.sick = false; S.left = 40; p = await open(cx, S);
  ck('it drops half way: what did not come is taken from the copy, and the game opens', p.up, { up: p.up, e: p.errs.slice(0, 3) });
  await cx.close(); S.srv.close(); S.srv.closeAllConnections();
}

/* ---------------- 3. a copy that is no good ---------------- */
async function broken(b) {
  /* a copy from more than ten minutes ago: a younger one's scripts are also in
     the browser's own memory, and a reload takes them from there */
  const { say, ck } = walk(), S = await site({ keep: 'max-age=0' }), cx = await phone(b);
  let p = await open(cx, S); await installed(p, 'v1');
  const spoil = () => p.evaluate(async () => { await (await caches.open('codecraft-v1')).put('./js/game/state.js', new Response('nonsense(', { headers: { 'Content-Type': 'text/javascript' } })); });
  const card = q => until(q, () => !!document.querySelector('#oops.on'), null, 12000), restart = async q => { await q.tap('#oops .oo-go'); await wait(50); };
  const visit = async () => { const q = await cx.newPage(); q.errs = []; q.on('pageerror', e => q.errs.push(String(e))); await q.goto(S.url, { waitUntil: 'commit' }); return q; };
  await spoil(); await p.close();

  say('one file of the copy is broken, and there is no internet');
  S.off = true; p = await visit(); let up = await card(p); await restart(p); await wait(1500);
  const K = { again: await card(p), n: (await kept(p, 'v1')).n };
  ck('Restart keeps the copy: it is all there is', up && K.again && K.n === ASSETS.length, { up, K });
  say('and with internet');
  S.off = false; S.log = []; await restart(p); up = await until(p, () => CC_ERR.booted === true && !document.getElementById('oops'), null, 15000);
  ck('Restart brings the files from the server, and the game opens', up && (await from(p)).n === SCRIPTS.length, { up, n: S.log.length, e: p.errs });
  await p.tap('#playBtn'); ck('and is played', await until(p, () => started && mgState && mgState.proj.id === 't_move', null, 8000));
  let G = {}; for (let i = 0; i < 160 && G.since !== '0'; i++) { await wait(100); G = await kept(p, 'v1'); }
  ck('a whole copy is made again behind it', G.n === ASSETS.length && G.since === '0' && await held(p, 'v1', 'js/game/state.js') === 'v1', G);
  await p.close(); S.log = []; p = await open(cx, S);
  ck('and the next visit opens from that', p.up && !S.log.some(n => n !== 'sw.js') && !p.errs.length, { up: p.up, log: S.log.slice(0, 6), e: p.errs });

  say('the browser let go of the copy by itself');
  await p.evaluate(() => caches.delete('codecraft-v1')); await p.close(); p = await open(cx, S); up = p.up;
  G = {}; for (let i = 0; i < 160 && G.since !== '0'; i++) { await wait(100); G = await kept(p, 'v1'); }
  await p.close(); S.off = true; p = await open(cx, S);
  ck('the game opens from the server, makes the copy again, and then opens with no internet', up && G.n === ASSETS.length && p.up, { up, G, off: p.up });

  say('Update, on Me ▸ Settings');
  const update = async q => { await q.evaluate(() => { window.__was = 1; renderSettings(); [...document.querySelectorAll('#settings button')].find(x => x.textContent.trim() === 'Update').click(); });
    return until(q, () => !window.__was && CC_ERR.booted === true && document.readyState === 'complete'); };
  up = await update(p); let n = (await kept(p, 'v1')).n;
  ck('with no internet it takes nothing away', up && n === ASSETS.length, { up, n });
  S.off = false; S.log = []; up = await update(p);
  ck('and with it every file is asked for again', up && SCRIPTS.every(s => S.log.includes(s.src)), { up, n: S.log.length });
  await cx.close(); S.srv.close(); S.srv.closeAllConnections();
}

/* ---------------- 4. before the game is there ---------------- */
async function early(b) {
  /* one script near the front is late, and all those after it wait for their
     turn; with nothing kept on the device, every visit here is a slow one */
  const { say, ck } = walk(), S = await site({ delay: n => n === 'js/sprites.js' ? 1800 : 0, keep: 'no-store' }), SLOW = { serviceWorkers: 'block' };
  const first = p => until(p, () => document.querySelector('#langPick [aria-pressed="true"]') && document.getElementById('playBtn').getBoundingClientRect().height > 20);
  const start = async (cx) => { const p = await cx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); await p.goto(S.url, { waitUntil: 'commit' }); await first(p); return p; };
  const words = p => p.evaluate(() => ['#playBtn', '#splash .tag', '#splash .sp-priv a'].map(s => document.querySelector(s).textContent.replace('▶', '').trim()).concat(document.documentElement.lang, document.documentElement.className, document.querySelector('#langPick [aria-pressed="true"]').dataset.l).join('|'));
  const at = p => p.evaluate(() => { const r = document.getElementById('playBtn').getBoundingClientRect(); return Math.round(r.top); });
  const soon = p => p.evaluate(() => !(window.CC_ERR && CC_ERR.booted));
  const middle = (p, s) => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s);

  say('the first screen, before the scripts');
  await Promise.all([['he-IL', 'Hebrew'], ['en-US', 'English'], ['fr-FR', 'French']].map(async ([locale, name]) => {
    const cx = await phone(b, { locale, serviceWorkers: 'block' }), p = await start(cx), was = await words(p), y = await at(p), yes = await soon(p);
    await booted(p); await wait(500); const is = await words(p), y2 = await at(p);
    ck(`a phone in ${name}: its words, its language and its button are what they will be`, yes && was === is && Math.abs(y - y2) <= 1 && (/[֐-׿]/.test(was) === (locale === 'he-IL')), { yes, was, is, y, y2 });
    await cx.close(); }));
  const keys = await (async () => { const cx = await phone(b, SLOW), p = await start(cx); await booted(p); const k = await p.evaluate(() => [SAVE_KEY, SB_AUTH_KEY, LANG_KEY]); await cx.close(); return k; })();
  ck('it knows the game\'s own names for the save, the session and the language', keys.every(k => read('js/game/early.js').includes('"' + k + '"')), keys);

  say('a tap before the game is there');
  { const cx = await phone(b, { locale: 'he-IL', serviceWorkers: 'block' }), p = await start(cx), y = await soon(p);
    await p.touchscreen.tap(...await middle(p, '#playBtn')); await wait(120);
    const T = await p.evaluate(() => { const b = document.getElementById('playBtn'); return { t: b.textContent, busy: b.getAttribute('aria-busy'), cls: b.className, ring: getComputedStyle(b, '::before').width }; });
    ck('▶ Play says at once that it was heard', y && T.t === 'כבר מתחילים…' && T.busy === 'true' && T.cls === 'wait' && parseFloat(T.ring) > 8, T);
    const on = await until(p, () => started && mgState && mgState.proj.id === 't_move', null, 12000);
    ck('and the first lesson opens by itself', on && !p.errs.length && await p.evaluate(() => !document.getElementById('playBtn').className), { on, e: p.errs });
    await cx.close(); }
  { const cx = await phone(b, SLOW), p = await start(cx); let loads = 0; p.on('load', () => loads++);
    await p.touchscreen.tap(...await middle(p, '#langPick [data-l="he"]')); await wait(80); const w = await words(p), y = await soon(p);
    await booted(p); await wait(600); const G = await p.evaluate(() => ({ lang, kept: localStorage.getItem('codecraft_lang'), tab: document.querySelector('#tabbar .tb[data-tab="world"]').textContent.trim() }));
    ck('the language changes under the finger, and the game comes in it', y && /^לשחק\|/.test(w) && /\|he$/.test(w) && G.lang === 'he' && G.kept === 'he' && G.tab === 'עולם' && loads === 1 && !p.errs.length, { w, G, loads, e: p.errs });
    /* and back: English is the page's own language, so nothing has to be loaded twice */
    await p.reload({ waitUntil: 'commit' }); await first(p); loads = 0; const was = await soon(p);
    await p.touchscreen.tap(...await middle(p, '#langPick [data-l="en"]')); await booted(p); await wait(900);
    const E = await p.evaluate(() => ({ lang, t: document.getElementById('playBtn').textContent.trim() }));
    ck('and back again', was && E.lang === 'en' && /Play/.test(E.t) && loads === 1, { was, E, loads });
    await cx.close(); }

  say('somebody who comes back');
  { const cx = await phone(b, SLOW), p = await start(cx); await booted(p);
    await p.evaluate(() => { $('playBtn').click(); }); await until(p, () => started && mgState);
    await p.evaluate(() => { mgExit(false); TUTS.slice(0, 6).forEach(t => player.academy[t.id] = 1); tut.done = true; player.lastGift = 'x'; ageSet(true); saveNow(); saveOff = true;
      localStorage.setItem(SB_AUTH_KEY, JSON.stringify({ uid: 'x', access: 'a', refresh: 'b', email: 'maya_builder@players.codecraft.invalid', exp: Date.now() + 9e8 })); });
    await p.goto(S.url, { waitUntil: 'commit' }); await first(p); const yes = await soon(p), y = await at(p); await booted(p); await until(p, () => !!document.querySelector('.sp-welcome'), null, 6000); await wait(300);
    const R = await p.evaluate(() => ({ say: $('splashSay').innerText.trim(), who: $('splashAuth').innerText.replace(/\s+/g, ' ') })), y2 = await at(p);
    ck('▶ Play stays where it was while the lines under it arrive', yes && R.say.length > 8 && /maya_builder/.test(R.who) && Math.abs(y - y2) <= 1, { yes, R, y, y2 });
    await cx.close(); }

  say('a game that does not start');
  { S.gone = ['js/game/state.js']; const cx = await phone(b, SLOW), p = await start(cx); await p.touchscreen.tap(...await middle(p, '#playBtn'));
    const card = await until(p, () => !!document.querySelector('#oops.on'), null, 12000);
    ck('the tap is not pressed again on it: it says so, with Restart', card && await p.evaluate(() => !CC_ERR.booted), card);
    await cx.close(); }
  S.srv.close(); S.srv.closeAllConnections();
}

/* ---------------- 5. asked for together ---------------- */
async function together(b) {
  const { say, ck } = walk(), S = await site({ delay: () => 70 }), cx = await phone(b, { serviceWorkers: 'block' });
  say('the scripts');
  const p = await open(cx, S);
  const T = await p.evaluate(() => { const l = performance.getEntriesByType('resource').filter(r => /\.js$/.test(r.name)).map(r => r.startTime); return { n: l.length, spread: Math.round(Math.max(...l) - Math.min(...l)) }; });
  ck('are asked for together, not each after the one before it', p.up && T.n === SCRIPTS.length && T.spread < 600, T);
  ck('every one of them says so in the page', SCRIPTS.length > 80 && SCRIPTS.every(s => /\bdefer\b/.test(s.attr)), SCRIPTS.filter(s => !/\bdefer\b/.test(s.attr)));
  ck('oops.js is still the first, and early.js is right behind it', SCRIPTS[0].src === 'js/game/oops.js' && SCRIPTS[1].src === 'js/game/early.js', SCRIPTS.slice(0, 3));
  const soon = SCRIPTS.map(s => s.src).filter(f => /readyState\s*===\s*["']loading/.test(read(f)));
  ck('and none starts early for it: with `defer` the page is no longer "loading" when a script runs', !soon.length, soon);
  await cx.close(); S.srv.close(); S.srv.closeAllConnections();

  say('a release');
  const cache = /^const CACHE = "codecraft-(v\d+)"/m.exec(read('sw.js')), build = /CC_BUILD="([^"]+)"/.exec(read('js/game/constants.js'));
  ck('sw.js and constants.js name the same version', cache && build && cache[1] === build[1], [cache && cache[1], build && build[1]]);
  ck('every file the page asks for is in the copy', SCRIPTS.every(s => ASSETS.includes(s.src)) && [...read('index.html').matchAll(/<link rel="stylesheet" href="\.\/([^"]+)"/g)].every(m => ASSETS.includes(m[1])) && ASSETS.every(f => fs.existsSync(path.join(ROOT, f))), ASSETS.filter(f => !fs.existsSync(path.join(ROOT, f))));
  /* CACHE is what tells a device that there is something new: a change that
     goes out without a new number reaches nobody who has been here before */
  const git = (...a) => execFileSync('git', ['-C', ROOT].concat(a), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  let live = null, changed = []; try { live = /^const CACHE = "([^"]+)"/m.exec(git('show', 'origin/main:sw.js'))[1]; changed = git('diff', '--name-only', 'origin/main').split('\n').filter(f => ASSETS.includes(f)); } catch (_) {}
  if (live) ck('what is different from the version that is out has a number of its own', !changed.length || live !== 'codecraft-' + cache[1], { live, changed: changed.slice(0, 5) });
}

(async () => {
  const only = process.argv[2], lanes = { again, version, broken, early, together }, b = await chromium.launch(LAUNCH);
  let lost = 0;
  await Promise.all(Object.keys(lanes).filter(k => !only || k === only).map(k => lanes[k](b).catch(e => { lost++; LINES.push(['  ❌ lane "' + k + '" stopped: ' + String(e.stack || e).slice(0, 700)]); })));
  await b.close();
  LINES.forEach(l => console.log(l.join('\n')));
  console.log(`\n${pass} passed, ${fail + lost} failed`);
  process.exit(fail + lost ? 1 : 0);
})();
