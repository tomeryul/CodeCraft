/* A world is never lost (js/game/worlds.js, save.js, challenges.js).
   Until v283 one thing in the save the game could not read — an order with no
   list, a robot with no bag, a save cut off in the middle — was answered with
   "there is no save", and eight seconds later a new, empty world was written
   over the real one. A sign-in, a file, a New World, a second tab and a phone
   that had slept each did it another way. Here every one of them is tried:

   - a save is broken in every place, seven ways each, and the game still opens
     the rest of it, keeps the whole of it as it was, and says so
   - what gives up its place is kept, and can be gone back to
   - two devices, two tabs, a server that is slow, silent or gone
   - a device with no room, and the app's own copy of the save

   Supabase is a fake server on the same URLs, and it answers the way the real
   one does: a write is a 201 with NOTHING in it. That was read as JSON and
   failed, so every sign-up said "couldn't reach the cloud" about a world that
   was in it.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/worlds.js */
const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const CHROME = process.env.CHROME_PATH || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const LAUNCH = fs.existsSync(CHROME) ? { executablePath: CHROME } : {};
const APP = 'file://' + path.join(ROOT, 'index.html');
const SAVE = 'codecraft_save_v1', KEPT = 'codecraft_kept_v1';

let pass = 0, fail = 0;
/* The parts have nothing to do with one another, so they run side by side, and
   each says its piece when it is through. `node test/worlds.js file` runs only
   the ones with that word in their title. */
const ONLY = process.argv[2] || '';
async function part(title, fn) {
  if (!title.includes(ONLY)) return;
  const out = [], t = Date.now();
  const ck = (n, ok, d) => { ok ? pass++ : fail++; out.push((ok ? '  ✅ ' : '  ❌ ') + n + (ok ? '' : ' — ' + JSON.stringify(d))); };
  try { await fn(ck, s => out.push('    ' + s)); }
  catch (e) { ck('this part of the suite broke', false, String(e.stack || e).slice(0, 900)); }
  console.log('▶ ' + title + '\n' + out.join('\n') + '\n    ' + Math.round((Date.now() - t) / 1000) + ' s');
}
const wait = ms => new Promise(r => setTimeout(r, ms));
/* a condition in the page, waited for and never thrown about: the page may be in the middle of starting again */
const until = (p, f, arg, ms) => p.waitForFunction(new Function('arg', 'try { return (' + f + ')(arg); } catch (_) { return false; }'),
  arg, { timeout: ms || 6000 }).then(() => true, () => false);

/* ---------------- a fake Supabase ---------------- */
const S = { users: {}, rows: {} };
/* `net` is the device's own line to it: slow, gone, or cut before the answer comes */
async function fake(route, net) {
  const req = route.request(), url = new URL(req.url()), m = req.method();
  let body = null; try { body = JSON.parse(req.postData() || 'null'); } catch (_) {}
  const json = (status, o) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(o) }).catch(() => {});
  if (net.off) return route.abort().catch(() => {});
  net.log.push({ m, p: url.pathname, q: url.search, n: (req.postData() || '').length });
  const sess = u => ({ access_token: 'a' + Math.random(), refresh_token: 'r-' + u.id, expires_in: 3600, user: { id: u.id, email: u.email } });
  if (url.pathname === '/auth/v1/signup') {
    const u = S.users[body.email] = { id: 'uid-' + Object.keys(S.users).length, email: body.email };
    return json(200, sess(u));
  }
  if (url.pathname === '/auth/v1/token') {
    const u = S.users[body.email] || Object.values(S.users).find(x => 'r-' + x.id === body.refresh_token);
    return u ? json(200, sess(u)) : json(400, { error_code: 'invalid_credentials' });
  }
  if (url.pathname === '/rest/v1/saves') {
    if (m === 'GET') {
      const row = S.rows[(url.searchParams.get('user_id') || '').replace(/^eq\./, '')];
      if (net.slow) await wait(net.slow);
      return json(200, row ? [url.searchParams.get('select') === 'updated_at' ? { updated_at: row.updated_at } : row] : []);
    }
    S.rows[body.user_id] = { data: body.data, updated_at: body.updated_at };
    if (net.mute) return route.abort().catch(() => {});                     // it is there, and the answer never came
    return route.fulfill({ status: 201, body: '' }).catch(() => {});
  }
  return json(200, []);
}
const ups = p => p.net.log.filter(l => l.m === 'POST' && l.p === '/rest/v1/saves');

(async () => {
  const b = await chromium.launch(LAUNCH);
  const errs = [];
  const open = async (o) => {
    o = o || {};
    const cx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: o.he ? 'he-IL' : 'en-US' });
    const net = { log: [], slow: 0, off: false, mute: false };
    await cx.route(/supabase\.co/, r => fake(r, net));
    /* nobody looks at these pages, and there are many of them: a few frames a second will do */
    await cx.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => setTimeout(() => raf(f), 200); });
    if (o.init) await cx.addInitScript(o.init);
    const p = await cx.newPage(); p.said = []; p.net = net;
    p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
    p.on('dialog', d => { p.said.push(d.message()); d.accept(); });
    await p.goto(APP); await ready(p);
    return p;
  };
  /* the page is up, from the start or started again, and ▶ Play works */
  const ready = p => until(p, () => CC_ERR.booted === true && !started, null, 15000);
  /* ▶ Play, and the first lesson with it where there is one: it comes a moment later */
  const play = async p => { await p.evaluate(() => $('playBtn').click()); await until(p, () => started, null, 9000);
    if (await p.evaluate(() => academyCoreDone() < 6 && !document.querySelector('#pwDlg'))) await until(p, () => !!mgState, null, 2500);
    await wait(400); };
  const world = p => p.evaluate(() => { if (mgState) mgExit(false); navHome(); });
  /* a world that is worth something: robots, programs, a village, levels solved */
  const rich = (p, n) => p.evaluate(n => {
    if (mgState) mgExit(false); navHome(); powerDialogClose();
    coins = n; stash.wood = 12; totals.collected = 900; totals.earned = 5000; tut.done = true;
    player.fresh = false; player.level = 9; player.xp = 30; player.lastGift = new Date().toDateString(); player.orders = 3; player.nick = 'Kit';
    for (let i = 0; i < 6; i++) player.academy[TUTS[i].id] = 1;
    player.stars = { pack_gap_0: 3, pack_gap_1: 1 }; player.village = { open: 1, n: 2, got: { wood: 4 } };
    player.projects = { pack_gap: 1 };
    for (const k of Object.keys(unlocks)) unlocks[k] = true;
    const r = robots[0], all = Object.keys(DEFS).filter(t => t !== 'tryCode').map(newBlock);
    const B = (t, o) => Object.assign(newBlock(t), o), v = { k: 'var', name: 'x' };
    const loop = B('forever', { body: all.concat([B('if', { cond: { var: 'x', op: '>', val: v }, body: [B('move')], els: [B('turnL')] }), B('setVar', { val: v }),
      B('changeVar', { n: v }), B('countLoop', { to: v }), B('call', { args: [v], outs: ['y'] }), B('ret', { vals: [v] })]) });
    r.program = [loop, B('say')]; r.routines = { A: { params: ['a'], body: [B('move'), B('ret', { vals: [v] })] }, B: { params: [], body: [] } };
    r.inv.wood = 3; r.vars = { x: 5 };
    /* what a player makes: a level, a pack, a function, a board half built, a program on a lesson; and a friend's level */
    const lv = Object.assign(JSON.parse(JSON.stringify(PUZZLE_PACKS[0].stages[0])), { id: 'my_1', mine: true, name: 'Kit one', diff: 1 }), copy = o => Object.assign(JSON.parse(JSON.stringify(lv)), o);
    player.myChallenges = [lv, { id: 'my_2', mine: true, pack: true, em: '🎬', name: 'Kit two', diff: 2, stages: [copy({}), copy({})], desc: '' }];
    player.friendLevels = [copy({ id: 'fr_1', friend: true })]; player.funcLib = [{ id: 'f_1', name: 'swap', params: ['a'], body: [B('move')] }];
    player.draft = { proj: copy({ id: 'custom' }), program: [B('move')], stages: [], solved: false, editingId: null, publishId: null, at: 1 };
    player.projPrograms = { t_move: [B('move')], pack_gap_0: { main: [B('move')], routines: { A: { params: [], body: [B('chop')] } } } };
    player.projPy = { t_move: 'robot.move()' }; player.pyTrack = { py1: 1 }; player.blocked = ['u-9']; player.reported = [3]; player.sold = { wood: 40 };
    player.daily = { 20261222: { s: 3, n: 5 } }; player.ordSize = .5; player.mgSpeed = 2;
    if (robots.length < 2) robots.push(makeRobot(homePos.x + 2, homePos.y + 1, 'Rocky-2', 'rocky'));
    robots[1].program = [newBlock('forever')]; robots[1].program[0].body = [newBlock('move'), newBlock('turnR')];
    market.order = { need: { wood: 9 }, got: { wood: 2 }, until: now + 9e5, reward: 120, shape: 'spread', calm: 0 };
    saveNow();
  }, n);
  const facts = p => p.evaluate(() => ({ coins, level: player.level, bots: robots.map(r => r.kind), how: loadHow }));
  const kept = p => p.evaluate(k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (_) { return []; } }, KEPT)
    .then(a => a.map(e => { let d = null; try { d = JSON.parse(e.raw); } catch (_) {} return { why: e.why, coins: d && d.coins, seed: e.seed, raw: e.raw }; }));
  const why = a => a.map(e => e.why + ':' + e.coins).sort().join(' ');
  const put = a => why(a.filter(e => e.why !== 'day'));                    // without how the last day was left
  const card = p => p.evaluate(() => { const c = document.querySelector('#pwDlg .kw-card'); return c ? c.innerText.replace(/\s+/g, ' ').trim() : ''; });
  /* put a save on this device as the text it is, and open the game on it */
  const openWith = async (p, f, arg) => {
    const raw = await p.evaluate(([k, f, arg]) => { const raw = eval('(' + f + ')')(localStorage.getItem(k), arg);
      saveOff = true; localStorage.setItem(k, raw); return raw; }, [SAVE, String(f), arg]);
    await p.reload(); await ready(p); return raw;
  };
  const hide = (p, h) => p.evaluate(h => { Object.defineProperty(document, 'hidden', { value: h, configurable: true });
    document.dispatchEvent(new Event('visibilitychange')); }, h);
  const later = (p, ms) => p.evaluate(ms => { const n = Date.now.bind(Date); Date.now = () => n() + ms; }, ms);
  const sign = async (p, name, up) => {
    await p.evaluate(() => { ageSet(true); navHome(); hubOpen(); hubPage('account'); document.querySelector('#authBox .authtoggle').click(); });
    await p.fill('#authUser', name); await p.fill('#authPass', 'secret1'); await p.click(up ? '#authSignup' : '#authLogin');
  };
  const uid = name => S.users[name + '@players.codecraft.invalid'].id;

  /* ---------------------------------------------------------------- */
  const fuzz = () => part('a save broken in every place, seven ways each', async (ck, say) => {
  let p;
  p = await open(); await play(p); await rich(p, 4321);
  /* and a town with things built with code in it (plans.js): an idea half written, two that
     stand, one made of the other; and the Deep, with three of its laws taught (deep.js), and
     three friends from the way down that is run (chase.js) */
  await p.evaluate(() => {
    const B = (t, o) => Object.assign(newBlock(t), o), row = (n, id) => B('repeat', { n, body: [B('build', { opt: id }), B('move')] });
    player.village.n = 3; player.plans = null; planState().id = 3;
    player.plans.lib = [{ id: 1, k: 'house', w: 2, prog: planProg([row(3, 'wall'), B('build', { opt: 'door' })]) }];
    const r = { routines: {}, program: [] }, s = planSlot(r, player.plans.lib[0]);
    player.plans.lib.push({ id: 2, k: '', w: -1, nm: 'My street', prog: planProg({ main: [B('repeat', { n: 2, body: [B('call', { fn: s }), B('move')] })], routines: r.routines }) });
    player.plans.built = [{ x: homePos.x + 9, y: homePos.y + 9, l: 1 }, { x: homePos.x - 9, y: homePos.y + 9, l: 2 }];
    planOwn(homePos.x + 2, homePos.y + 11, planProg({ main: [row(4, 'fence'), B('call', { fn: 'A' })], routines: { A: { params: [], body: [B('turnR')], name: 'corner' } } }), 'Pen');
    player.deep = { g: 1, o: 1, i: 1 }; const d = deepState(), C = deepCave(); for (const q of [['rock', 'mine'], ['water', 'bridge'], ['wall', 'search'], ['crystal', 'take']]) d.r.push({ w: [q[0]], d: q[1] });
    for (let l = 0; l < 3; l++) for (const q of CC_DEEP.rulesOf(C.lawOf(l))) d.r.push({ w: q.when, d: q.do, l });
    totals.collected += 900; const run = deepDescend(); d.best = run.depth; d.u = Math.floor(d.best / 50); d.h = { 3: 2 }; deepStopped(run);
    player.chase = { v: 1, i: 2, c: 3, lv: 2, top: [0, 187, 120, 60], gems: 640, fr: { 0: 2, 1: 1, 2: 1 }, team: [0, 2], from: 1, seen: { run: 1, fix: 1 }, runs: 4, secret: 1, look: 1, looks: [0, 1] }; villageSync();
  });
  const whole = await p.evaluate(() => { saveOff = true; return JSON.stringify(buildSave()); });
  await p.context().close();
  /* the places are shared out between six pages: it is a few thousand worlds */
  const fuzz = async (raw, n, of) => {
    const p = await open(); await play(p); let last = '', at = Date.now(), over = false;
    p.on('console', m => { if (m.text().startsWith('@@')) { last = m.text().slice(2); at = Date.now(); } });
    /* a page that hangs stands on one place; a busy machine is only slow */
    const stuck = (async () => { while (!over && Date.now() - at < 60000) await wait(500); return { n: 0, ms: 0, threw: [], shut: [], less: [], quiet: [], again: [], hung: [last] }; })();
    const out = await Promise.race([stuck, p.evaluate(([raw, n, of]) => {
      saveOff = true; if (mgState) mgExit(false); navHome(); powerDialogClose();
      /* the ground is made from the seed and nothing else, and is the one slow thing to draw */
      window.drawGround = window.drawSeaRing = window.frontLip = () => {};
      const base = JSON.parse(raw), out = { n: 0, threw: [], shut: [], less: [], quiet: [], again: [] }, paths = [];
      (function walk(o, at) {
        if (at.length) paths.push(at);
        if (!o || typeof o !== 'object' || at.length > 6) return;
        let ks = Object.keys(o);
        if (at[0] === 'objects') ks = at.length > 1 ? ks : ks.filter(i => o.findIndex(x => x.type === o[i].type) === +i);   // one of each kind
        else if (Array.isArray(o) && at[at.length - 1] !== 'body') ks = [...new Set(at[0] === 'player' ? [0, o.length - 1] : [0, 1, o.length - 1])].filter(i => i >= 0 && i < o.length);
        /* the same level four times over: its fields once, and of the others what the page draws */
        if (at[0] === 'player' && at.length > { myChallenges: +at[2] ? 4 : 3, friendLevels: 2, draft: 2 }[at[1]]) return;
        for (const k of ks) walk(o[k], at.concat(k));
      })(base, []);
      const vals = [['gone', undefined], ['null', null], ['-3', -3], ['1e12', 1e12], ['"x"', 'x'], ['[]', []], ['{}', {}]];
      const T = performance.now();
      for (const at of paths.filter((_, i) => i % of === n)) for (const [name, v] of vals) {
        const d = JSON.parse(raw); let o = d; for (const k of at.slice(0, -1)) o = o[k];
        const k = at[at.length - 1];
        if (v === undefined) { if (Array.isArray(o)) o.splice(k, 1); else delete o[k]; } else o[k] = JSON.parse(JSON.stringify(v));
        /* a broken block is the first one its robot comes to */
        const bi = at.indexOf('body'), list = at[0] === 'robots' && bi > 0 && at.length > bi + 1 && at.slice(1, bi + 1).reduce((l, k) => l && l[k], d.robots);
        if (Array.isArray(list)) list.unshift(...list.splice(+at[bi + 1]));
        const text = JSON.stringify(d), id = at.join('.') + ' = ' + name; out.n++;
        console.log('@@' + id);                                    // read from outside, when a page hangs on one
        let how = '';
        try {
          how = saveOpen(text);
          if (how === 'shut') { if (at[0] !== 'v' && at[0] !== 'seed') out.shut.push(id); continue; }
          /* the game goes on from it: every screen it feeds is drawn, the world turns */
          refreshAllUI(); for (const r of robots) robotResume(r);
          for (let i = 0; i < 12; i++) worldStep(400);
          draw(performance.now());
          if (at[0] === 'player' || at[0] === 'skills' || at[0] === 'market') { renderShop(); renderQuests(); renderProjects(); renderMarket(); villageState(); todayState(); }
          if (at[1] === 'plans' || at[1] === 'village') {
            updateHud(); const P = planState();
            for (const k of ['own', ...P.built.keys()]) if (planCardOk(k)) { planCardHTML(k); planCardShape(k); }
            if (planSite() && planCode()) { startRobot(siteBot); for (let i = 0; i < 6; i++) worldStep(200); draw(performance.now()); planLeave(); }
            for (const L of P.lib) { planUse(L); planIcon(L); planLabel(L); }
            $('editor').classList.remove('open');
          }
          if (at[1] === 'deep' || at[1] === 'village') {
            updateHud(); for (const id of ['pool', 'dtree']) if (deepCardOk(id)) deepCardHTML(id);
            if (deepShow()) {
              const U = CC_DEEPUI; if (U.s.state === 'home') document.querySelector('#deep:last-of-type .dp-start').click();
              deepRiddle(); for (const l of deepLayers()) U.openBook(l); U.openMap(); for (const r of deepState().r) U.teach(r.w.slice(), r);
              U.shut(true); U.go(); U.finish(); U.tick(16); U.tell(); deepHide(true);
            }
            draw(performance.now());
          }
          if (at[1] === 'chase' || at[1] === 'village') {
            updateHud(); deepCardHTML('deep');
            if (chaseShow()) {
              const U = CC_CHASEUI; U.hold(); U.step(16); for (const i of chaseMet()) U.friend(i); U.looks(); U.start(3);
              for (let i = 0; i < 80; i++) { CC_CHASESCENE.s.clock += 100; CC_CHASE.tick(100); } U.step(16); U.pause(true); CC_CHASE.leave(); U.home(); chaseHide(true);
            }
            draw(performance.now());
          }
        } catch (e) { out.threw.push(id + ' → ' + String(e.message).slice(0, 90)); continue; }
        /* everything else is there */
        const top = at[0], deep = at.length > 1;
        if ((top !== 'coins' && coins < base.coins) || ((top !== 'player' || deep && at[1] !== 'level') && player.level !== base.player.level) ||
            ((top !== 'robots' || deep && v !== undefined) && robots.length !== base.robots.length)) out.less.push(id);
        /* what comes out of it opens whole: the fault is not handed on */
        const re = JSON.stringify(buildSave()), again = saveOpen(re);
        if (again !== 'whole' && again !== 'light') out.again.push(id + ' → ' + again);
        /* a robot, a program or an object that went is not gone without a word */
        if ((top === 'robots' || top === 'objects' || top === 'player') && at.length === 1 && how === 'whole' && !(Array.isArray(v) && !v.length && top === 'objects')) out.quiet.push(id + ' → ' + how);
      }
      out.ms = Math.round(performance.now() - T); out.paths = paths.length;
      return out;
    }, [raw, n, of])]);
    over = true; await p.context().close();
    return out;
  };
  /* two pages at a time, and a new one after every sixth of them: what the pages
     of the game are painted on is not let go of while this goes on */
  const parts = [], lane = async L => { for (const n of L) parts.push(await fuzz(whole, n, 6)); };
  await Promise.all([lane([0, 2, 4]), lane([1, 3, 5])]);
  const F = parts.reduce((a, o) => { for (const k of ['threw', 'shut', 'less', 'quiet', 'again']) a[k] = a[k].concat(o[k]);
    a.hung = a.hung.concat(o.hung || []); a.n += o.n; a.ms = Math.max(a.ms, o.ms); a.paths = o.paths || a.paths; return a; },
    { n: 0, ms: 0, hung: [], threw: [], shut: [], less: [], quiet: [], again: [] });
  const few = a => a.slice(0, 6).concat(a.length > 6 ? ['… ' + a.length] : []);
  say(F.n + ' broken saves, ' + F.paths + ' places');
  ck('none of them hangs the game', F.hung.length === 0, F.hung);
  ck('the game opens every one of them, and plays on', F.threw.length === 0, few(F.threw));
  ck('none is answered with "there is no save"', F.shut.length === 0, few(F.shut));
  ck('what was not broken is all there: the coins, the level, the robots', F.less.length === 0, few(F.less));
  ck('what it writes down afterwards is whole', F.again.length === 0, few(F.again));
  ck('a player, the robots or the land gone is never passed over in silence', F.quiet.length === 0, few(F.quiet));
  });

  /* ---------------------------------------------------------------- */
  const met = () => part('what the player is met by', async (ck) => {
  let p, x, k, c, raw;
  p = await open(); await play(p); await rich(p, 87654321);
  raw = await openWith(p, r => { const d = JSON.parse(r); d.robots[1] = null; return JSON.stringify(d); });
  await play(p);
  x = await facts(p); k = await kept(p); c = await card(p);
  ck('one robot that does not read: the rest of the world is there, and a plain one in its place', x.coins === 87654321 && x.level === 9 && x.bots.join() === 'robo,robo', x);
  ck('the whole save is kept, letter for letter', k.length === 1 && k[0].why === 'bad' && k[0].raw === raw, k.map(e => e.why));
  ck('and the player is told, and where it is', /Part of your world did not open/.test(c) && /kept on this device/.test(c), c);
  ck('nothing of what was wrong with it', !/error|undefined|null|JSON/i.test(c), c);
  await p.evaluate(() => document.querySelector('#pwDlg .pw-go').click()); await wait(300);
  await p.evaluate(() => saveNow()); await p.reload(); await ready(p); await play(p);
  k = await kept(p);
  ck('it is said once, not every start', await card(p) === '' && k.filter(e => e.why === 'bad').length === 1, { c: await card(p), k: why(k) });
  await p.context().close();

  p = await open(); await play(p); await rich(p, 87654321);
  await openWith(p, r => { const d = JSON.parse(r); d.market = { prices: { wood: 'x' }, order: { untilIn: 9e5, calm: 1, need: null } }; return JSON.stringify(d); });
  await play(p); x = await facts(p);
  ck('a broken market is not worth a word: everything else is there', x.coins === 87654321 && x.bots.length === 2 && await card(p) === '', { x, c: await card(p) });
  await p.context().close();

  p = await open(); await play(p); await rich(p, 87654321);
  await p.evaluate(() => { TUTS.slice(0, 6).forEach(t => delete player.academy[t.id]); saveNow(); });
  raw = await openWith(p, r => r.slice(0, r.length * .7 | 0));
  ck('a save cut off in the middle, and no other copy: a new world stands in', (await facts(p)).coins === 25, await facts(p));
  await play(p); c = await card(p);
  ck('it is said before anything else, over no lesson', /Your world did not open/.test(c) && /It is not lost/.test(c) && await p.evaluate(() => !mgState), c);
  await p.evaluate(() => document.querySelector('#pwDlg .pw-go').click());
  ck('and "Play in a new world" goes on to the first lesson', await until(p, () => mgState && mgState.proj.id === 't_move', null, 9000));
  await world(p); await wait(8500);
  k = await kept(p);
  ck('eight seconds later the old one is still there, as it was', k.length === 1 && k[0].raw === raw, k.map(e => e.why));
  await p.context().close();

  /* yesterday's copy: how the last day was left */
  p = await open(); await play(p); await rich(p, 87654321);
  await openWith(p, r => { const d = JSON.parse(r); d.savedAt = Date.now() - 864e5; return JSON.stringify(d); });
  k = await kept(p);
  ck('the first start of a new day puts aside how the last one was left', why(k) === 'day:87654321', why(k));
  await play(p); await p.evaluate(() => { coins = 99999999; saveNow(); });
  await p.reload(); await ready(p); k = await kept(p);
  ck('and the second start of the same day does not write over it', why(k) === 'day:87654321', why(k));
  await play(p); await p.evaluate(() => saveNow());
  await openWith(p, r => r.slice(0, r.length - 40)); await play(p); x = await facts(p); c = await card(p);
  ck('today\'s save does not open: yesterday\'s world does', x.coins === 87654321 && x.bots.length === 2, x);
  ck('and that is what is said', /the last time you played/.test(c), c);
  await p.context().close();
  });

  /* ---------------------------------------------------------------- */
  const newWorld = () => part('a New World, and back', async (ck) => {
  let p, x, k, c, row;
  p = await open(); await play(p); await rich(p, 87654321);
  await p.evaluate(() => { openSettings(); [...document.querySelectorAll('#settingsList button')].find(x => x.classList.contains('danger')).click(); });
  c = await p.evaluate(() => $('askDlg').innerText);
  ck('it is asked first, and says where the old one goes', /kept on Account & save/.test(c) && (await facts(p)).coins === 87654321, c);
  await p.evaluate(() => document.querySelector('#askDlg .ak-go').click()); await ready(p);
  k = await kept(p);
  ck('the old world is kept, the new one is new', why(k) === 'reset:87654321' && (await facts(p)).coins === 25, { k: why(k), x: await facts(p) });
  await play(p); await world(p);
  await p.evaluate(() => { hubOpen(); hubPage('account'); }); await wait(400);
  row = await p.evaluate(() => { const r = document.querySelector('#projects .kw-row'); return r && { txt: r.innerText.replace(/\s+/g, ' '), shown: r.offsetHeight > 40 }; });
  ck('it stands on Account & save, with its day, its level and its robots', row && row.shown && /Your world on \w+ \d+/.test(row.txt) && /Lv 9/.test(row.txt) && /2 robots/.test(row.txt), row);
  await p.evaluate(() => document.querySelector('#projects .kw-row').click()); await wait(300);
  c = await card(p);
  ck('a tap asks, and says the one being played is kept too', /Go back to this world\?/.test(c) && /kept here too/.test(c), c);
  await p.evaluate(() => document.querySelector('#pwDlg .pw-go').click()); await ready(p);
  await play(p); x = await facts(p);
  ck('and the old world is back, whole', x.coins === 87654321 && x.level === 9 && x.bots.length === 2, x);
  ck('the shelf has let go of it, and an empty new world is not worth a place', put(await kept(p)) === '', why(await kept(p)));

  /* four worlds: the oldest put away goes, never the day's */
  await p.evaluate(() => { keptWrite([]); const raw = localStorage.getItem(SAVE_KEY);
    for (let i = 0; i < 6; i++) { const d = JSON.parse(raw); d.coins = 100 + i; d.savedAt -= 1e6 * (9 - i); d.seed += i + 1; worldKeep(i === 0 ? 'day' : i === 1 ? 'bad' : 'reset', JSON.stringify(d)); } });
  k = await kept(p);
  ck('three are kept beside the day\'s, the last ones put away and the one that did not open', why(k) === 'bad:101 day:100 reset:104 reset:105', why(k));
  /* one that did not open is not a place to go */
  await p.evaluate(() => { worldAsk(keptAll().find(e => e.why === 'bad')); }); await wait(300); c = await card(p);
  ck('one that did not open offers no way back into it, but a copy to take away', /does not open yet/.test(c) && /Export a copy/.test(c) && !/Go back to it$/.test(c), c);
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), p.evaluate(() => document.querySelector('#pwDlg .pw-alt').click())]);
  ck('and the copy is that world', !!dl && JSON.parse(fs.readFileSync(await dl.path(), 'utf8')).coins === 101);
  await p.context().close();
  });

  /* ---------------------------------------------------------------- */
  const file = () => part('a file', async (ck) => {
  let p, x, k;
  p = await open(); await play(p); await rich(p, 87654321);
  const good = await p.evaluate(() => { const d = buildSave(); d.coins = 7; d.seed = 42; d.owner = 'somebody'; d.cloudAt = 5; return JSON.stringify(d); });
  await p.evaluate(() => { hubOpen(); hubPage('account'); window.__toasts = []; const t = toast; toast = m => { __toasts.push(m); t(m); }; });
  for (const [n, t] of [['{"v":2}', '{"v":2}'], ['a list', '[]'], ['nothing', ''], ['words', 'hello'], ['a picture', '\x89PNG\r\n\x1a\n'],
    ['a world with no robots', JSON.stringify(Object.assign(JSON.parse(good), { robots: [] }))], ['a world with no land', JSON.stringify(Object.assign(JSON.parse(good), { objects: null }))],
    ['a level', '{"name":"x","cells":[[1,2]]}'], ['a seed that is no number', JSON.stringify(Object.assign(JSON.parse(good), { seed: 'x' }))]]) {
    await p.setInputFiles('#importFile', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(t, 'latin1') }); await wait(250);
    x = await p.evaluate(() => ({ coins, started, said: __toasts.splice(0).join() }));
    ck(n + ' is not a world, and nothing is touched', x.coins === 87654321 && x.started && /isn't a CodeCraft world/.test(x.said), x);
  }
  await p.setInputFiles('#importFile', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(good) }); await ready(p); await play(p);
  x = await facts(p); k = await kept(p);
  ck('a world is: it is the one played now, and the old one is kept', x.coins === 7 && put(k) === 'import:87654321', { x, k: why(k) });
  ck('and it is nobody\'s: whose it was is not taken from a file', await p.evaluate(() => saveOwner === null && cloudTag === null));
  await p.context().close();
  });

  /* ---------------------------------------------------------------- */
  const acc = () => part('an account, and two devices', async (ck) => {
  let p, q, x, k;
  p = await open(); await play(p); await rich(p, 87654321);
  await p.evaluate(() => { window.__toasts = []; const t = toast; toast = m => { __toasts.push(m); t(m); }; });
  await sign(p, 'kid1', true); await until(p, () => __toasts.length > 0);
  x = await p.evaluate(() => ({ said: __toasts.join(' | '), tag: cloudTag, owner: saveOwner, row: $('authBox').innerText }));
  ck('a sign-up that worked is not followed by "couldn\'t reach the cloud"', /Account created/.test(x.said) && !/cloud/.test(x.said), x);
  ck('the world is in the account, and this device knows which copy', S.rows[uid('kid1')].data.coins === 87654321 && x.tag === Date.parse(S.rows[uid('kid1')].updated_at), x);
  ck('and the page says it is online', /saved online/.test(x.row), x.row);

  /* a second device signs in, slowly, and its autosave comes in the middle */
  q = await open(); await play(q); await world(q);
  await q.evaluate(() => { totals.collected = 5; coins = 55; });
  q.net.slow = 1500; await sign(q, 'kid1', false); await until(q, () => !!sbUser);
  await q.evaluate(() => saveAuto()); await wait(200); await q.evaluate(() => saveAuto());
  await until(q, () => coins === 87654321, null, 8000); await wait(300); q.net.slow = 0;
  k = await kept(q);
  ck('an autosave while the answer is on its way does not send the guest\'s world over the account\'s', S.rows[uid('kid1')].data.coins === 87654321, S.rows[uid('kid1')].data.coins);
  ck('the account\'s world is the one on screen, and what was here is kept', (await facts(q)).coins === 87654321 && put(k) === 'account:55', why(k));

  /* how much goes up */
  await p.evaluate(() => { powerDialogClose(); navHome(); }); p.net.log.length = 0;
  for (let i = 0; i < 12; i++) { await p.evaluate(() => { coins++; saveAuto(); }); await wait(60); }
  await wait(5200); const n1 = ups(p).length;
  await hide(p, true); await wait(400); const n2 = ups(p).length;
  ck('twelve autosaves are at most one copy sent, and leaving sends the last one', n1 <= 1 && n2 >= 1 && n2 <= 2 && S.rows[uid('kid1')].data.coins === 87654333, { n1, n2, there: S.rows[uid('kid1')].data.coins });

  /* p sleeps. The account is played on q. p wakes with what it had. */
  await q.evaluate(() => { coins = 99999999; saveNow(); }); await hide(q, true); await wait(600);
  ck('the second device plays on and leaves', S.rows[uid('kid1')].data.coins === 99999999, S.rows[uid('kid1')].data.coins);
  await later(p, 3600e3); await hide(p, false); await ready(p);
  x = await p.evaluate(() => ({ started, line: ($('contBtn') || {}).textContent }));
  ck('the first wakes up, sees it is behind, and is back at ▶ Play', x.started === false && /other device/.test(x.line || ''), x);
  await play(p); x = await facts(p);
  ck('which brings the newer world, and nothing went up over it', x.coins === 99999999 && S.rows[uid('kid1')].data.coins === 99999999, x);
  ck('nothing needed keeping: what it had was in the account', !(await kept(p)).some(e => e.why === 'device'), why(await kept(p)));

  q.net.off = true;                                                        // the second one has no internet for a while

  /* the answer to the last copy never came: a phone put away in the middle of it */
  await p.evaluate(() => { coins = 1234567; saveNow(); }); p.net.mute = true; await hide(p, true); await wait(600); p.net.mute = false;
  ck('(it did get there)', S.rows[uid('kid1')].data.coins === 1234567, S.rows[uid('kid1')].data.coins);
  await later(p, 3600e3); await hide(p, false); await wait(1500);
  ck('its own copy is not taken for another device\'s', await p.evaluate(() => started && coins === 1234567 && cloudTag !== null));

  /* a look at the phone, and back in the pocket before the account has answered */
  await hide(p, true); await later(p, 3600e3); p.net.slow = 700; await hide(p, false); await wait(150); await hide(p, true); await wait(1300); p.net.slow = 0;
  x = await p.evaluate(() => { const was = saveAt; saveAuto(); return { away: saveAway, wrote: saveAt !== was }; });
  ck('put away again before it had looked round, it is still away and writes nothing', x.away && !x.wrote, x);
  await hide(p, false); await until(p, () => !saveAway, null, 4000);
  ck('and back again it goes on', await p.evaluate(() => { const was = saveAt; saveAuto(); return started && !saveAway && saveAt !== was; }));

  /* both are played at once: each goes on, and what one writes over is kept */
  await p.evaluate(() => { coins = 1111111; touchedAt = Date.now(); saveNow(); cloudTry = null; });
  S.rows[uid('kid1')] = { data: Object.assign(JSON.parse(JSON.stringify(S.rows[uid('kid1')].data)), { coins: 2222222, savedAt: Date.now() + 9e6 }), updated_at: new Date(Date.now() + 9e6).toISOString() };
  await p.evaluate(() => cloudPush());
  k = await kept(p);
  ck('two devices played at the same time: this one goes on …', S.rows[uid('kid1')].data.coins === 1111111 && await p.evaluate(() => started && coins === 1111111));
  ck('… and what the other had done is kept here', k.some(e => e.why === 'device' && e.coins === 2222222), why(k));
  S.rows[uid('kid1')] = { data: Object.assign(JSON.parse(JSON.stringify(S.rows[uid('kid1')].data)), { coins: 3333333, savedAt: Date.now() + 99e6 }), updated_at: new Date(Date.now() + 99e6).toISOString() };
  await p.evaluate(() => cloudPush()); k = await kept(p);
  ck('to and fro, it takes one place on the shelf, not all of them', k.filter(e => e.why === 'device').length === 1 && k.some(e => e.coins === 3333333), why(k));

  /* a device left open that nobody touches gives way */
  S.rows[uid('kid1')] = { data: Object.assign(JSON.parse(JSON.stringify(S.rows[uid('kid1')].data)), { coins: 4444444, savedAt: Date.now() + 199e6 }), updated_at: new Date(Date.now() + 199e6).toISOString() };
  await p.evaluate(() => { touchedAt = Date.now() - 200000; cloudPush(); }); await ready(p);
  ck('a device left open on the table gives way to the one being played', S.rows[uid('kid1')].data.coins === 4444444 && await p.evaluate(() => !started));
  await play(p);
  ck('and has its world on the next ▶ Play', (await facts(p)).coins === 4444444, await facts(p));

  /* a clock an hour ahead is not a newer world */
  await p.evaluate(() => { const n = Date.now.bind(Date); Date.now = () => n() + 864e5; saveNow(); return cloudPush(); });
  S.rows[uid('kid1')] = { data: Object.assign(JSON.parse(JSON.stringify(S.rows[uid('kid1')].data)), { coins: 5555555, savedAt: Date.now() }), updated_at: new Date().toISOString() };
  await p.reload(); await ready(p); await play(p);
  ck('a device whose clock is a day ahead does not win for that', (await facts(p)).coins === 5555555 && S.rows[uid('kid1')].data.coins === 5555555, { x: await facts(p), there: S.rows[uid('kid1')].data.coins });

  /* played with no internet, then opened with it */
  p.net.off = true; await p.evaluate(() => { coins = 6666666; }); await later(p, 300e3);
  await p.evaluate(() => saveNow()); await wait(100); await p.reload(); await ready(p); p.net.off = false; await play(p);
  ck('what was played with no internet goes up when there is some', (await facts(p)).coins === 6666666 && S.rows[uid('kid1')].data.coins === 6666666, { x: await facts(p), there: S.rows[uid('kid1')].data.coins });

  /* a New World is the account's new world, here and on the other device, and both keep the old one */
  q.net.off = false; await hide(q, true); await q.reload(); await ready(q); await play(q); await hide(q, true); await wait(400);
  ck('(both have the same world now)', (await facts(q)).coins === 6666666, await facts(q));
  await p.reload(); await ready(p); await play(p);
  await p.evaluate(() => { keptWrite([]); worldNew(); }); await ready(p); await play(p); await wait(300);
  k = await kept(p);
  ck('a New World when signed in is the account\'s too, and the old one is kept once', S.rows[uid('kid1')].data.coins === 25 && why(k) === 'reset:6666666', { there: S.rows[uid('kid1')].data.coins, k: why(k) });
  await q.evaluate(() => keptWrite([])); await q.reload(); await ready(q); await play(q); k = await kept(q);
  ck('the other device gets it, and keeps the old one too', (await facts(q)).coins === 25 && put(k) === 'reset:6666666', { x: await facts(q), k: why(k) });
  await p.context().close(); await q.context().close();
  });

  /* ---------------------------------------------------------------- */
  const two = () => part('two accounts on one device', async (ck) => {
  let p, x, k;
  p = await open(); await play(p); await rich(p, 777000); await sign(p, 'big', true); await until(p, () => cloudTag);
  await p.evaluate(() => sbLogout()); await until(p, () => !sbUser);
  await sign(p, 'small', true); await until(p, () => cloudTag && saveOwner !== null && coins === 25); await wait(200);
  x = await p.evaluate(() => ({ coins, shown: worldsShown().length, all: keptAll().length, done: tut.done }));
  ck('a brother signs up on it: he starts fresh, and the first one\'s world is kept and not shown to him', x.coins === 25 && x.shown === 0 && x.all === 1 && !x.done, x);
  ck('nor is it in his account', S.rows[uid('small')].data.coins === 25 && S.rows[uid('big')].data.coins === 777000);
  await p.evaluate(() => sbLogout()); await until(p, () => !sbUser);
  await sign(p, 'big', false); await until(p, () => coins === 777000);
  ck('and the first one signs in to his own', (await facts(p)).coins === 777000, await facts(p));
  /* deleting one account leaves the other's world where it is */
  await p.evaluate(() => { worldKeep('reset', JSON.stringify(Object.assign(buildSave(), { seed: 5 }))); accountWipeLocal(); });
  k = await p.evaluate(() => JSON.parse(localStorage.getItem('codecraft_kept_v1') || '[]').map(e => e.owner));
  ck('an account deleted takes its own kept worlds with it, and nobody else\'s', k.every(o => o === uid('small')), k);
  await p.context().close();
  });

  /* ---------------------------------------------------------------- */
  const older = () => part('an app older than the site', async (ck) => {
  let p, x, k, c;
  p = await open(); await play(p); await rich(p, 888000); await sign(p, 'two', true); await until(p, () => cloudTag);
  const newer = JSON.parse(JSON.stringify(S.rows[uid('two')].data));
  newer.robots[0].program.main.push({ t: 'teleport', uid: 999, n: 3 }); newer.robots[1].kind = 'giga'; newer.coins = 999000; newer.savedAt = Date.now() + 1000;
  S.rows[uid('two')] = { data: newer, updated_at: new Date(Date.now() + 1000).toISOString() };
  const there = JSON.stringify(S.rows[uid('two')]);
  await p.reload(); await ready(p); await play(p); x = await facts(p); c = await card(p);
  ck('a world played in a newer version: what this one knows of it opens, and it says so', x.coins === 999000 && x.bots.length === 2 && /Part of your world/.test(c), { x, c });
  await p.evaluate(() => { powerDialogClose(); coins = 999001; saveNow(); return cloudPush(); });
  ck('and this version\'s half does not go up over the whole', JSON.stringify(S.rows[uid('two')]) === there);
  await p.reload(); await ready(p); await play(p); await p.evaluate(() => { saveNow(); return cloudPush(); });
  ck('not after a restart either, and the player goes on where they were', JSON.stringify(S.rows[uid('two')]) === there && (await facts(p)).coins === 999001 && await card(p) === '', { x: await facts(p), c: await card(p) });
  /* the update: the block and the robot are known now */
  newer.robots[0].program.main.pop(); newer.robots[1].kind = 'rocky';
  await p.evaluate(raw => { const d = JSON.parse(localStorage.getItem(SAVE_KEY)); d.cloudShut = d.cloudShut.replace(CC_BUILD, 'v1'); saveOff = true; localStorage.setItem(SAVE_KEY, JSON.stringify(d));
    const a = keptAll(); for (const e of a) { e.build = 'v1'; e.raw = raw; } localStorage.setItem(KEPT_KEY, JSON.stringify(a)); }, JSON.stringify(newer));
  S.rows[uid('two')].data = newer;
  await p.reload(); await ready(p); await play(p); x = await facts(p); k = await kept(p); c = await card(p);
  ck('after the update the account\'s world opens whole, and what was played meanwhile is kept', x.coins === 999000 && x.how !== 'part' && k.some(e => e.why === 'device' && e.coins === 999001), { x, k: why(k) });
  ck('and a kept world that did not open is offered again, once', /opens again/.test(c) && k.some(e => e.why === 'mended'), { c, k: why(k) });
  await p.context().close();
  });

  /* ---------------------------------------------------------------- */
  const tabs = () => part('two tabs, and a device with no room', async (ck) => {
  let p, q, x, c;
  p = await open(); await play(p); await rich(p, 87654321);
  q = await p.context().newPage(); q.on('pageerror', e => errs.push(String(e))); await q.goto(APP); await ready(q);
  await hide(p, true); await play(q);
  await q.evaluate(() => { coins = 97654321; saveNow(); }); await wait(8600);
  x = await p.evaluate(k => JSON.parse(localStorage.getItem(k)).coins, SAVE);
  ck('the tab behind does not write over the one being played', x === 97654321, x);
  await hide(q, true); await hide(p, false); await ready(p); await play(p);
  ck('and when it is looked at again it has the newer world', (await facts(p)).coins === 97654321, await facts(p));
  /* side by side, both on screen */
  await hide(q, false); await ready(q); await play(q);
  await p.evaluate(() => { touchedAt = Date.now() - 60000; });
  await q.evaluate(() => { touchedAt = Date.now(); saveAway = false; coins = 98654321; saveNow(); }); await wait(300);
  /* its own autosave may have seen it first, and then the page is already on
     its way back to ▶ Play with none of its scripts there */
  await p.evaluate(() => { if (typeof saveAuto === 'function') saveAuto(); }).catch(() => {}); await ready(p);
  x = await p.evaluate(k => ({ started, there: JSON.parse(localStorage.getItem(k)).coins }), SAVE);
  ck('of two windows side by side the one nobody touches stops', x.started === false && x.there === 98654321, x);
  await p.close();

  /* no room: a kept world gives way, then it is said once */
  await q.evaluate(() => { powerDialogClose(); worldKeep('reset', JSON.stringify(Object.assign(buildSave(), { seed: 9, coins: 1 }))); });
  await q.evaluate(() => { let s = 'x'.repeat(1 << 20), i = 0; while (s.length > 50) { try { localStorage.setItem('fill' + (i++), s); } catch (_) { s = s.slice(0, s.length / 2 | 0); } } });
  const room = await q.evaluate(() => { coins = 98700000; const d = JSON.parse(JSON.stringify(player.myChallenges)); player.pad = 'y'.repeat(9000); saveNow();
    return { saved: JSON.parse(localStorage.getItem(SAVE_KEY)).coins, kept: keptAll().map(e => e.why).join(), card: !!document.querySelector('#pwDlg') }; });
  ck('a full device: a kept world gives way to the one being played', room.saved === 98700000 && !/reset/.test(room.kept) && !room.card, room);
  await q.evaluate(() => { player.pad = 'y'.repeat(200000); saveNow(); }); await wait(300); c = await card(q);
  ck('nothing left to give way: the player is told it is not being saved', /not being saved/.test(c), c);
  await q.evaluate(() => { powerDialogClose(); saveNow(); }); await wait(300);
  ck('once', await card(q) === '');
  await q.context().close();
  });

  /* ---------------------------------------------------------------- */
  const app = () => part('in the app', async (ck) => {
  let p, x, k;
  const bridge = `(() => { const K='__dev'; const st=()=>JSON.parse(sessionStorage.getItem(K)||'{}'), put=o=>sessionStorage.setItem(K,JSON.stringify(o));
    window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'ios',Plugins:{Preferences:{
      get:async({key})=>({value:key in st()?st()[key]:null}), set:async({key,value})=>{const o=st();o[key]=value;put(o);}, remove:async({key})=>{const o=st();delete o[key];put(o);}},
      App:{addListener:()=>({remove(){}}),exitApp(){},getInfo:async()=>({version:'1.0',build:'1'})}}};
    navigator.canShare=()=>true; navigator.share=async o=>{window.__shared=o;}; })()`;
  p = await open({ init: bridge }); await play(p); await rich(p, 87654321); await wait(1000);
  await p.evaluate(() => worldNew()); await ready(p); await play(p);
  x = await facts(p); k = await kept(p);
  ck('a New World is not undone by the phone\'s own copy of the old one', x.coins === 25 && why(k) === 'reset:87654321', { x, k: why(k) });
  await p.evaluate(() => { saveOff = true; localStorage.clear(); }); await p.reload();
  await until(p, k => !!localStorage.getItem(k), KEPT, 10000); await wait(400); await ready(p); k = await kept(p);
  ck('storage the phone threw away comes back with the kept worlds in it', why(k) === 'reset:87654321', why(k));
  await play(p); await p.evaluate(() => worldExport()); await wait(200);
  x = await p.evaluate(async () => { const f = window.__shared && __shared.files[0]; return f && { name: f.name, v: JSON.parse(await f.text()).v }; });
  ck('Export hands the file to the phone\'s share sheet', x && x.name === 'codecraft-world.json' && x.v === 2, x);
  await p.context().close();
  });

  /* ---------------------------------------------------------------- */
  const ver = () => part('a new version arrives', async (ck) => {
  let p;
  let ver = 1;
  const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
  const srv = http.createServer((rq, rs) => { const f = path.join(ROOT, decodeURIComponent(rq.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { rs.writeHead(404); return rs.end(); }
    let t = fs.readFileSync(f); if (/sw\.js$/.test(f)) t = Buffer.from(String(t).replace(/const CACHE = "[^"]+"/, 'const CACHE = "codecraft-test' + ver + '"'));
    if (/constants\.js$/.test(f)) t = Buffer.from(String(t).replace(/CC_BUILD="[^"]+"/, 'CC_BUILD="test' + ver + '"'));
    rs.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); rs.end(t); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const site = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const cx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-US' });
  p = await cx.newPage(); p.on('pageerror', e => errs.push(String(e))); let loads = 0; p.on('load', () => loads++);
  await p.goto(site); await until(p, () => navigator.serviceWorker.controller || navigator.serviceWorker.ready.then(() => false), null, 20000).catch(() => {});
  await p.reload(); await until(p, () => !!navigator.serviceWorker.controller, null, 20000);
  const update = async () => { ver++; await p.evaluate(() => new Promise(async r => { const reg = await navigator.serviceWorker.getRegistration();
    const old = navigator.serviceWorker.controller; const done = () => r(true); navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }); reg.update(); setTimeout(() => r(false), 40000); })).catch(() => {}); };
  loads = 0; await update(); for (let i = 0; i < 150 && !loads; i++) await wait(200); await wait(500);
  ck('on the first screen the new version is taken at once', loads === 1, loads);
  await ready(p);
  await p.evaluate(() => $('playBtn').click()); await until(p, () => started); loads = 0; await update(); await wait(1500);
  ck('and never over a child who is playing', loads === 0 && await p.evaluate(() => started), loads);
  await hide(p, true); await hide(p, false); await wait(600);
  ck('nor for a glance at another app', loads === 0, loads);
  await hide(p, true); await later(p, 400e3); await hide(p, false);
  for (let i = 0; i < 60 && !loads; i++) await wait(200); await wait(600);
  ck('it waits until they have been away', loads === 1, loads);
  await cx.close(); srv.close();
  });

  /* ---------------------------------------------------------------- */
  const he = () => part('in Hebrew', async (ck) => {
  let p, x;
  p = await open({ he: true }); await play(p); await rich(p, 4321);
  await p.evaluate(() => { navHome(); const raw = localStorage.getItem(SAVE_KEY);
    ['day', 'reset', 'import', 'account', 'device', 'swap', 'bad', 'mended'].forEach((why, i) => { const d = JSON.parse(raw), a = keptAll(); d.savedAt -= 864e5 * (i + 1); if (i === 1) d.robots.length = 1; a.push(worldEntry(why, JSON.stringify(d), d)); keptWrite(a); });
    hubOpen(); hubPage('account'); });
  await wait(700);
  const latin = t => (t.replace(/CodeCraft/g, '').match(/[A-Za-z]{2,}/g) || []).join(' ');
  x = await p.evaluate(() => $('projects').innerText);
  ck('the kept worlds are all in Hebrew', latin(x) === '' && /עולמות שמורים/.test(x) && /רובוט/.test(x), latin(x));
  const cards = [];
  for (const h of ['shut', 'day', 'part', 'cloud', 'mended', 'full', 'ask', 'bad']) {
    await p.evaluate(h => { powerDialogClose(); if (h === 'mended') worldMended = keptAll()[0]; else if (h === 'full') { worldFullSaid = false; worldFull(); return; }
      else if (h === 'ask' || h === 'bad') { worldAsk(keptAll().find(e => (e.why === 'bad') === (h === 'bad'))); return; } else loadHow = h; worldTell(() => {}); }, h);
    await wait(350);
    const t = await card(p); const over = await p.evaluate(() => { const c = document.querySelector('#pwDlg .kw-card'); return c.scrollWidth > c.clientWidth + 1 || [...c.querySelectorAll('.pw-go,.pw-alt')].some(b => b.scrollWidth > b.clientWidth + 1); });
    if (latin(t) || !/[א-ת]/.test(t) || over) cards.push(h + ': ' + t);
  }
  ck('and so is every card, with nothing cut', cards.length === 0, cards);
  await p.evaluate(() => { powerDialogClose(); }); p.said.length = 0;
  await p.evaluate(() => { openSettings(); }); await wait(400);
  ck('and the New World row', latin(await p.evaluate(() => [...document.querySelectorAll('#settingsList .shopitem')].find(e => e.querySelector('.danger')).innerText)) === '');
  await p.context().close();
  });

  /* ---------------------------------------------------------------- */
  /* five at a time: the first keeps two pages busy, the others mostly wait */
  const lane = async l => { for (const f of l) await f(); };
  await Promise.all([lane([fuzz]), lane([acc]), lane([met, file]), lane([two, tabs, app]), lane([older, newWorld, ver, he])]);
  if (errs.length) { fail++; console.log('  ❌ no uncaught exceptions — ' + JSON.stringify(errs.slice(0, 3))); } else { pass++; console.log('  ✅ no uncaught exceptions'); }
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('  ❌ the suite broke: ' + String(e.stack || e).slice(0, 900)); process.exit(1); });
