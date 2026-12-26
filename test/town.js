/* 🏘️ The big buildings of the village (v290): js/game/town.js, town-art.js,
   workshop.js, rooms.js.

   What the owner asked for, and what holds it here:
     - a building is three tiles wide and two deep, on land, with a way round
       it and to its door, in any world; a village from before, on single
       tiles, grows where it stood and loses nothing;
     - the player says where it stands, and can move it later: carried by the
       finger, a bad place says why, what grew there grows there again;
     - the player makes it in HTML with one value missing in each part. One of
       three is right; a wrong one is SEEN on the drawing and told why; and
       whatever they tried on the way, everybody ends with the same building;
     - a building that stands is gone into: what it gave is in it, and its
       doors lead to that part of the game.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/town.js */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const CHROME = process.env.CHROME_PATH || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const LAUNCH = fs.existsSync(CHROME) ? { executablePath: CHROME } : {};
const APP = 'file://' + path.join(__dirname, '..', 'index.html');
const wait = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
/* the walks go side by side: each keeps its lines and says them together */
const walk = () => { const L = []; return { L, say: t => L.push('▶ ' + t), ck: (n, ok, d) => { ok ? pass++ : fail++; L.push((ok ? '  ✅ ' : '  ❌ ') + n + (ok ? '' : ' — ' + JSON.stringify(d))); } }; };
const IDS = ['camp', 'sawmill', 'charger', 'forge', 'factory', 'hall'];
const latin = s => (String(s).match(/[A-Za-z]{2,}/g) || []).filter(w => !/^(HTML|CSS)$/.test(w));

/* a player whose village is open, in a world that is always the same one */
async function open(b, lang, vp, opt) {
  const c = await b.newContext(Object.assign({ viewport: vp || { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: lang === 'he' ? 'he-IL' : 'en-US' }, opt));
  const pg = await c.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(APP); await wait(1100);
  await pg.evaluate(() => { ageSet(true); $('playBtn').click(); });
  await pg.waitForFunction(() => typeof mgState !== 'undefined' && mgState, null, { timeout: 15000 }); await wait(400);
  await pg.evaluate(() => {
    TUTS.forEach(t => player.academy[t.id] = 1); if (mgState) mgExit(false); navHome(); muted = true;
    seed = 406650536; buildTerrain(); objects.clear(); genObjects(); robots[0].x = robots[0].rx = homePos.x; robots[0].y = robots[0].ry = homePos.y + 1;
    player.fresh = false; tut.done = true; player.level = 9; player.orders = 3; coins = 4000;
    Object.assign(totals, { collected: 300, earned: 9000, laps: 9, bags: 4 });
    JOURNEY.forEach(s => journeyState().claimed[s.id] = 1); powerState(); for (const m in PW_GATE) powerState().tried[m] = 1;
    market.orderNext = now + 9e6; market.event = null; player.deep = { g: 1, o: 1, i: 1 }; player.chase = { v: 1, i: 1 };     // the Deep was seen: its card is not over the first tap
    window.CALM = () => { HELD.length = 0; document.querySelectorAll('#ccCele,#toasts .toast,#bigToast').forEach(e => e.remove()); };
    window.OURS = M => (M || townMains()).filter(m => m.o.type === 'vill' && VILLAGE.some(b => b.id === m.o.id));     // the village's own: the tower of the Deep stands among them
    /* n buildings stand; the next site is empty, or has everything */
    window.TOWN = (n, full) => { player.village = { open: 1, n, got: {}, up: 0 }; for (const [k, o] of [...objects]) if (o.type === 'vill' || o.type === 'site') objects.delete(k); villageSync();
      if (full) { Object.assign(villageState().got, VILLAGE[n].need); villageState().ready = Date.now(); while (robots.length < 4) robots.push(makeRobot(homePos.x + 2, homePos.y + 1)); } updateHud(); CALM(); };
    window.FR = n => new Promise(r => { (function k() { n-- > 0 ? requestAnimationFrame(k) : r(); })(); });     // so many frames: a busy machine has fewer in a second
    window.GONE = async () => { for (let i = 0; i < 40 && $('room'); i++) await new Promise(r => setTimeout(r, 50)); };
    window.AT = m => [(townFx(m.x) - cam.x) * cam.scale + VW / 2, (townFy(m.y) - 40 - liftOf(m.x, m.y) - cam.y) * cam.scale + VH / 2];
    CALM();
  });
  await wait(300);
  const cdp = await c.newCDPSession(pg);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  return { pg, errs, touch };
}

/* ---------------- 1. six tiles, in any world, and a village from before ---------------- */
async function land(b) {
  const { L, say, ck } = walk(), { pg, errs } = await open(b, 'en');
  say('six tiles in any world');
  const S = await pg.evaluate(async () => {
    const o = { worlds: 0, bad: [], ms: 0, far: 0, save: [] };
    const keepSeed = seed;
    for (let i = 0; i < 120 && o.worlds < 28; i++) {
      seed = 1000 + i * 7919; buildTerrain(); objects.clear(); genObjects(); if (!worldFits()) continue;
      robots.length = 1; robots[0].x = homePos.x; robots[0].y = homePos.y + 1; o.worlds++;
      const t = performance.now(); player.village = { open: 1, n: 5, got: {} }; villageSync(); o.ms = Math.max(o.ms, performance.now() - t);
      const M = townMains(), used = new Set(), bad = w => o.bad.push(seed + ' ' + w);
      if (OURS(M).length !== 5 || M.filter(m => m.o.type === 'site').length !== 1) { bad('count ' + M.length); continue; }
      const C = townCtx(new Set());
      for (const m of M) {
        const T = townTiles(m.x, m.y);
        if (T.length !== 6 || !T.every(([x, y]) => objects.get(key(x, y)).type === m.o.type && terrain[key(x, y)] !== T_WATER && !canWalk(x, y))) bad(m.o.id + ' not whole');
        for (const [x, y] of T) { if (used.has(key(x, y))) bad('two on one tile'); used.add(key(x, y));
          if (Math.max(Math.abs(x - homePos.x), Math.abs(y - homePos.y)) < 2 || Math.max(Math.abs(x - marketPos.x), Math.abs(y - marketPos.y)) < 2) bad(m.o.id + ' in the way'); }
        if (!C.free.seen[key(m.x, m.y + 1)]) bad((m.o.id || 'site') + ' has no way to its door');
        o.far = Math.max(o.far, Math.hypot(m.x - homePos.x, m.y - homePos.y));
      }
      /* everything a robot must reach, it still reaches */
      if (![[0, 1], [0, -1], [1, 0], [-1, 0]].some(([i2, j]) => C.free.seen[key(marketPos.x + i2, marketPos.y + j)])) bad('the market is shut in');
      if (i % 4 === 0) await new Promise(r => setTimeout(r));
    }
    seed = keepSeed; buildTerrain(); objects.clear(); genObjects();
    return o;
  });
  ck(`${S.worlds} worlds, six buildings each: whole, on land, apart, with a way to every door (the slowest ${S.ms.toFixed(0)} ms)`, S.worlds > 25 && !S.bad.length && S.ms < 2000, S);

  say('a village from before: one tile a building');
  const V = await pg.evaluate(() => {
    const o = {};
    /* as v289 saved it: single tiles, the Forge half brought */
    TOWN(3); const d = JSON.parse(JSON.stringify(buildSave())), at = [[-3, 3], [3, 3], [-3, -3]];
    d.objects = d.objects.filter(([, q]) => q.type !== 'vill' && q.type !== 'site');
    IDS3 = ['camp', 'sawmill', 'charger']; const free = (x, y) => { d.objects = d.objects.filter(([k]) => k !== saveKey(x, y)); return saveKey(x, y); };
    IDS3.forEach((id, i) => d.objects.push([free(homePos.x + at[i][0], homePos.y + at[i][1]), { type: 'vill', id }]));
    d.objects.push([free(homePos.x + 3, homePos.y - 3), { type: 'site' }]);
    d.player.village = { open: 1, n: 3, got: { wood: 12, iron: 4 } };
    applySave(d); updateHud();
    const M = townMains(); o.n = villageCount(); o.got = JSON.stringify(villageState().got); o.ids = OURS(M).map(m => m.o.id).sort().join(); o.site = M.filter(m => m.o.type === 'site').length;
    o.near = Math.max(...M.map(m => Math.hypot(m.x - homePos.x, m.y - homePos.y)));
    /* saved: a record a building, never the fillers; read again: the same places */
    const s = JSON.parse(JSON.stringify(buildSave())), recs = s.objects.filter(([, q]) => q.type === 'vill' || q.type === 'site');
    o.recs = recs.length; o.fill = recs.filter(([, q]) => q.p).length;
    const was = M.map(m => (m.o.id || 'site') + m.k).sort().join(); applySave(s); updateHud(); o.same = townMains().map(m => (m.o.id || 'site') + m.k).sort().join() === was;
    /* a file that lies: a building in the sea, one on the house, a filler alone, twice the same */
    const l = JSON.parse(JSON.stringify(s)); let sea = 0; while (terrain[key(sea % MAP0 + RIM, (sea / MAP0 | 0) + RIM)] !== T_WATER) sea++;
    l.objects = l.objects.filter(([, q]) => q.type !== 'vill'); l.objects.push([sea, { type: 'vill', id: 'camp', w: 3 }], [saveKey(homePos.x + 1, homePos.y), { type: 'vill', id: 'sawmill', w: 3 }], [saveKey(9, 9), { type: 'vill', id: 'charger', p: 1 }], [saveKey(homePos.x + 9, homePos.y + 5), { type: 'vill', id: 'camp', w: 3 }]);
    applySave(l); updateHud(); const Q = townMains();
    o.lie = OURS(Q).map(m => m.o.id).sort().join() + ' ' + Q.every(m => townTiles(m.x, m.y).every(([x, y]) => terrain[key(x, y)] !== T_WATER)) + ' ' + (objects.get(key(homePos.x, homePos.y)) || {}).type;
    return o;
  });
  ck('it grows round where it stood, with everything it had', V.n === 3 && V.got === '{"wood":12,"iron":4}' && V.ids === 'camp,charger,sawmill' && V.site === 1 && V.near < 12, V);
  ck('a save holds one record a building (three, their site and the tower of the Deep), and opens to the same places', V.recs === 5 && V.fill === 0 && V.same, V);
  ck('a file with buildings in the sea and on the house is put right', V.lie === 'camp,charger,sawmill true home', V);

  say('robots and what grows');
  const R = await pg.evaluate(() => {
    const o = {}; TOWN(1);
    const m = townFind('camp'), P = townNear(m.x + 7, m.y + 3, townOwn(m)), r = robots[0];
    r.x = r.rx = P.x; r.y = r.ry = P.y; stopRobot(r);
    const base = baseObjects(), under = townTiles(m.x, m.y).filter(([x, y]) => base.has(key(x, y))).length;
    o.moved = townMove('camp', P.x, P.y); const q = townFind('camp'); o.at = q.x === P.x && q.y === P.y;
    o.robot = !townTiles(q.x, q.y).some(([x, y]) => x === r.x && y === r.y) && canWalk(r.x, r.y);
    o.old = townTiles(m.x, m.y).filter(([x, y]) => { const w = objects.get(key(x, y)); return w && w.type === 'vill'; }).length;
    for (let i = 0; i < 4000 && townTiles(m.x, m.y).filter(([x, y]) => objects.has(key(x, y))).length < under; i++) worldStep(100, true);
    o.grew = townTiles(m.x, m.y).filter(([x, y]) => objects.has(key(x, y))).length >= under; o.under = under;
    o.count = OURS().length;
    /* Walk To finds the site, and stops beside it, whichever side it comes from */
    r.program = [{ t: 'goNear', opt: 'site', uid: 'a' }]; startRobot(r); for (let i = 0; i < 90 && r.running; i++) tickRobot(r);
    const s = townMains().find(m2 => m2.o.type === 'site'); o.beside = Math.min(...townTiles(s.x, s.y).map(([x, y]) => Math.abs(x - r.x) + Math.abs(y - r.y)));
    return o;
  });
  ck('one that is moved leaves nothing behind, and a robot on the new place steps aside', R.moved && R.at && R.robot && R.old === 0 && R.count === 1, R);
  ck('what grew where it stood grows there again', R.grew, R);
  ck('🚶 Walk To 🏗️ stops beside it', R.beside === 1, R);
  ck('no script error', !errs.length, errs); return L;
}

/* ---------------- 2. all 32 parts ---------------- */
async function making(b, lang, ids) {
  const { L, say, ck } = walk(), he = lang === 'he', { pg, errs } = await open(b, lang, { width: 390, height: 844 }, { reducedMotion: 'reduce' });
  say((he ? 'in Hebrew: ' : 'in English: ') + ids.join(', '));
  const text = [], blind = [], same = [], over = [], shape = [], stuck = [], end = []; let parts = 0;
  /* the drawing without what moves on it */
  const pic = () => pg.locator('#wkBd').screenshot({ animations: 'disabled' });
  const read = () => pg.evaluate(() => {
    const fits = e => e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1, code = $('wkCode'), t = $('wkSay').cloneNode(true); t.querySelectorAll('code').forEach(c => c.remove());
    const low = [...document.querySelectorAll('#wkAns button,#wkGo')].filter(e => e.offsetParent).map(e => e.getBoundingClientRect());
    return { say: t.textContent, sub: $('wkSub').textContent, pcs: $('wkPcs').innerText, go: $('wkGo').offsetParent ? $('wkGo').textContent : '', open: $('wkGo').offsetParent !== null, i: CC_WORK.at.i, ok: CC_WORK.at.ok, mk: villageState().mk,
      fit: [code, $('wkSay'), $('wkBody')].map(fits).join() + (low.every(r => r.bottom <= innerHeight && r.height >= 44) ? '' : ' low') }; });
  for (const id of ids) {
    const N = await pg.evaluate(id => { navHome(); TOWN(VILLAGE.findIndex(s => s.id === id), true); villageMake(); return WORKS[id].parts.map(p => ({ n: p.o.length, ok: p.ok, no: p.no.map(x => x ? x.join('|') : ''), uniq: new Set(p.o).size, hole: (p.code.match(/▢/g) || []).length, won: p.won, ask: p.ask, name: p.n })); }, id);
    await wait(250);
    for (let i = 0; i < N.length; i++) {
      const q = N[i], where = id + ' ' + (i + 1); parts++;
      if (q.n !== 3 || q.uniq !== 3 || q.hole !== 1 || !(q.ok in [0, 1, 2]) || q.no.filter(Boolean).length !== 2 || q.no[q.ok]) shape.push(where);
      const r0 = await read(); if (r0.open || r0.i !== i) stuck.push(where + ' opened solved'); text.push(r0.say, r0.sub, r0.pcs); if (r0.fit !== 'true,true,true') over.push(where + ' ' + r0.fit);
      const seen = [];
      for (const k of [0, 1, 2].filter(k => k !== q.ok)) {
        await pg.tap(`#wkAns [data-k="${k}"]`); const r = await read(); seen.push(await pic());
        text.push(r.say); if (r.fit !== 'true,true,true') over.push(where + ' ' + k + ' ' + r.fit);
        if (r.open || r.ok || r.mk > i) stuck.push(where + ': a wrong answer went on');
        if (r.say.length < 6 || r.say === r0.say) stuck.push(where + ': nothing said about answer ' + k);
      }
      await pg.tap(`#wkAns [data-k="${q.ok}"]`); const r = await read(), right = await pic(); text.push(r.say, r.go);
      if (!r.open || !r.ok || r.mk !== i + 1) stuck.push(where + ': the right answer did not');
      if (r.fit !== 'true,true,true') over.push(where + ' right ' + r.fit);
      if (seen.some(s => s.equals(right))) blind.push(where);
      await pg.tap('#wkGo');
    }
    const r = await read(), after = await pic(); text.push(r.say, r.go); if (r.fit !== 'true,true,true') over.push(id + ' made ' + r.fit);
    /* the same building with not one mistake on the way: pixel for pixel */
    await pg.evaluate(async id => { navHome(); villageState().mk = 0; workOpen(id); for (let i = 0; i < WORKS[id].parts.length; i++) { document.querySelector(`#wkAns [data-k="${WORKS[id].parts[i].ok}"]`).click(); $('wkGo').click(); } }, id); await wait(60);
    if (!after.equals(await pic())) same.push(id);
    end.push(await pg.evaluate(id => [...document.querySelectorAll('#wkBd [data-p]')].every(e => !e.hidden && !e.dataset.alt && !e.style.transform && !e.style.opacity) && CC_TOWN.parts(id).length === document.querySelectorAll('#wkBd [data-p]').length, id));
  }
  ck(`${parts} parts: three answers to each, one right, one value missing, and both wrong ones have their reason`, !shape.length, shape);
  ck('a wrong answer costs nothing, says why and never goes on; the right one does', !stuck.length, stuck);
  ck('every wrong answer is seen on the drawing: it never looks like the right one', !blind.length, blind);
  ck('with mistakes or without, the building comes out the same, pixel for pixel', !same.length && end.every(Boolean), { same, end });
  ck('code, words and buttons all fit', !over.length, over);
  if (he) ck('every sentence is Hebrew', !text.some(t => latin(t).length), text.filter(t => latin(t).length).slice(0, 6));
  /* half way out and back, through a save */
  const H = await pg.evaluate(async id => { const o = {}; navHome(); TOWN(VILLAGE.findIndex(s => s.id === id), true); workOpen(id);
    for (let i = 0; i < 2; i++) { document.querySelector(`#wkAns [data-k="${WORKS[id].parts[i].ok}"]`).click(); $('wkGo').click(); }
    o.back = nativeBack() && !$('works').classList.contains('open') && !document.querySelector('.sheet.open'); const d = JSON.parse(JSON.stringify(buildSave())); applySave(d); updateHud(); o.mk = villageState().mk;
    villageMake(); o.i = CC_WORK.at.i; o.shown = [...document.querySelectorAll('#wkBd [data-p]')].filter(e => !e.hidden).length; navHome(); return o; }, ids[0]);
  ck('left half way (Back) and saved, it goes on from the same part', H.back && H.mk === 2 && H.i === 2 && H.shown >= 2, H);
  ck('no script error', !errs.length, errs); return L;
}

/* ---------------- 3. a finger: everything is here, make it, carry it, go in ---------------- */
async function hand(b, lang) {
  const { L, say, ck } = walk(), he = lang === 'he', { pg, errs, touch } = await open(b, lang);
  say((he ? 'in Hebrew' : 'in English') + ', by hand: from the last stone to the room');
  await pg.evaluate(() => { TOWN(1); Object.assign(villageState().got, VILLAGE[1].need); villageCheck(); });
  await pg.waitForSelector('#ccCele button', { timeout: 6000 }); await wait(500);
  const t0 = await pg.evaluate(() => $('ccCele').innerText); await pg.tap('#ccCele button'); await wait(700);
  ck('everything is here: the card is the way into the workshop', (he ? /הכול כאן/ : /EVERYTHING IS HERE/).test(t0) && await pg.evaluate(() => $('works').classList.contains('open') && document.body.classList.contains('tb-off')), t0);
  for (const i of [0, 1, 2, 3, 4]) { const k = await pg.evaluate(i => WORKS.sawmill.parts[i].ok, i); await pg.tap(`#wkAns [data-k="${k}"]`); await wait(80); await pg.tap('#wkGo'); await wait(80); }
  await pg.tap('#wkGo'); await wait(1300);
  const st = () => pg.evaluate(() => { const T = $('townCard'), r = T.getBoundingClientRect(); return { on: townPlacing(), say: $('tcP').textContent, t: T.innerText, go: !$('tcGo').disabled, h: [$('tcGo'), $('tcNo')].map(e => Math.round(e.getBoundingClientRect().height)), low: r.bottom <= innerHeight, tab: getComputedStyle($('tabbar')).visibility + getComputedStyle($('tabbar')).opacity, scale: cam.scale }; });
  await pg.waitForFunction(() => townPlacing()); const s0 = await st();
  ck('then the map, its place already a good one', s0.on && s0.go && s0.low && s0.h.every(h => h >= 44), s0);
  if (he) ck('and the card is Hebrew', !latin(s0.t).length, s0.t);
  await pg.waitForFunction(() => camAim && Math.hypot(cam.x - camAim.x, cam.y - camAim.y) < .3 && Math.abs(cam.scale - TP.zoom) < .003, null, { timeout: 8000 });
  const from = await pg.evaluate(() => { const m = townMains().find(m => m.o.type === 'site'); return { p: AT(m), x: m.x, y: m.y, c: [cam.x, cam.y] }; });
  /* carried: it stays under the finger, and the map does not go with it */
  const spot = await pg.evaluate(({ x, y }) => { const C = townCtx(townOwn(townMains().find(m => m.o.type === 'site'))); for (const [i, j] of TOWN_NEAR) if (Math.abs(i) <= 2 && Math.abs(j) <= 3 && Math.abs(i) + Math.abs(j) > 1 && !townWhy(x + i, y + j, C)) return [i, j]; return null; }, from);
  s0.scale = await pg.evaluate(() => cam.scale); const k = s0.scale * 48; await touch('touchStart', ...from.p);
  for (let i = 1; i <= 10; i++) { await touch('touchMove', from.p[0] + spot[0] * k * i / 10, from.p[1] + spot[1] * k * i / 10); await wait(16); }
  await pg.evaluate(() => FR(4));
  const mid = await pg.evaluate(([x, y]) => { const a = [(townFx(0) * 0 + TP.px - cam.x) * cam.scale + VW / 2 - x, (TP.py - cam.y) * cam.scale + VH / 2 - y]; return { a, c: [cam.x, cam.y], up: TP.up }; }, [from.p[0] + spot[0] * k, from.p[1] + spot[1] * k]);
  await touch('touchEnd'); await pg.waitForFunction(() => !TP.drag);
  const s1 = await pg.evaluate(() => ({ x: TP.x, y: TP.y, go: !$('tcGo').disabled }));
  const grab = 40 * s0.scale + (await pg.evaluate(({ x, y }) => liftOf(x, y), from)) * s0.scale;
  ck('it is carried by the point the finger took, and the map stands still', Math.abs(mid.a[0]) < 2 && Math.abs(mid.a[1] - grab) < 3 && Math.hypot(mid.c[0] - from.c[0], mid.c[1] - from.c[1]) < 1.5, { mid, from, grab });
  ck('let go, it stands on those tiles', s1.x === from.x + spot[0] && s1.y === from.y + spot[1] && s1.go, { s1, from, spot });
  /* places that will not do, each with its own reason, and the green button waits */
  const bad = await pg.evaluate(() => { const o = {}, at = (n, x, y) => { townTap(x, y); o[n] = [$('tcP').textContent, $('tcGo').disabled]; }, own = TP.C;
    at('close', homePos.x + 1, homePos.y + 1); const c = townFind('camp'); at('taken', c.x, c.y);
    let w = null; for (let y = 6; y < H - 6 && !w; y++) for (let x = 6; x < W - 6 && !w; x++) if (terrain[key(x, y)] === T_WATER) w = [x, y]; at('water', ...w);
    let s = null; for (let y = 6; y < H - 6 && !s; y++) for (let x = 6; x < W - 6 && !s; x++) if (townWhy(x, y, own) === 'step') s = [x, y]; if (s) at('step', ...s);
    townDone(); o.still = townPlacing(); return o; });
  const why = Object.entries(bad).filter(([n]) => n !== 'still');
  ck('a bad place says why, each its own words, and cannot be built on', why.length === 4 && why.every(([, v]) => v[1] && v[0].length > 8) && new Set(why.map(([, v]) => v[0])).size === 4 && bad.still && (!he || !why.some(([, v]) => latin(v[0]).length)), bad);
  /* Later: nothing is lost */
  await pg.tap('#tcNo'); await wait(300);
  const later = await pg.evaluate(() => ({ off: !townPlacing() && !document.body.classList.contains('placing'), mk: villageState().mk, n: villageCount(), step: villageStep().hint, site: townMains().find(m => m.o.type === 'site').x }));
  ck('Later: the building stays made and waits for its place', later.off && later.mk === 5 && later.n === 1 && later.site === from.x && /Choose|לבחור/.test(later.step + (he ? 'לבחור' : '')), later);
  await pg.evaluate(() => villageMake()); await wait(400);
  await pg.evaluate(([x, y]) => townTap(x, y), [s1.x, s1.y]); const c0 = await pg.evaluate(() => coins);
  await pg.tap('#tcGo'); await wait(200);
  const up = await pg.evaluate(() => ({ rising: !!townUp, n: villageCount(), card: !!$('ccCele') }));
  await pg.waitForSelector('#ccCele button', { timeout: 6000 }); await wait(500);
  const B = await pg.evaluate(c0 => ({ t: $('ccCele').innerText, paid: coins - c0, at: [townFind('sawmill').x, townFind('sawmill').y], next: townMains().filter(m => m.o.type === 'site').length, up: villageState().up > 0, mk: villageState().mk }), c0);
  ck('Build here: it goes up while they look, and then its card', up.rising && up.n === 2 && !up.card && (he ? /נבנה/ : /BUILT/i).test(B.t), { up, B });
  ck('it stands where they put it, pays once, and the next site is there', B.at[0] === s1.x && B.at[1] === s1.y && B.paid >= 100 && B.paid < 400 && B.next === 1 && B.up && B.mk === 0, B);
  await pg.tap('#ccCele button'); await pg.waitForFunction(() => document.querySelector('#room.full'), null, { timeout: 8000 }).catch(() => 0);
  const in1 = await pg.evaluate(() => ({ id: roomIs(), full: !!document.querySelector('#room.full'), hidden: worldHidden(), scale: cam.scale }));
  ck('and the card goes in', in1.id === 'sawmill' && in1.full && in1.hidden, in1);
  await pg.tap('#room .iconbtn.x'); await pg.waitForFunction(() => !$('room'), null, { timeout: 8000 }).catch(() => 0);
  ck('✕ is the world again, with nothing left over it', await pg.evaluate(() => !$('room') && !worldHidden() && !document.querySelector('.sheet.open')), null);

  /* a tap on a building goes in, whichever of its tiles; and it can be moved from inside */
  await pg.evaluate(() => { CALM(); follow = false; camAim = null; townBack = 0; cam.scale = 1; const m = townFind('sawmill'); cam.x = townFx(m.x); cam.y = townFy(m.y); }); await wait(150);
  const door = await pg.evaluate(() => AT(townFind('sawmill'))); await pg.touchscreen.tap(door[0] + 50, door[1] + 8); await pg.waitForFunction(() => document.querySelector('#room.full'), null, { timeout: 8000 }).catch(() => 0);
  ck('a tap on a building goes into it', await pg.evaluate(() => roomIs()) === 'sawmill', door);
  await pg.tap('#room .rm-mv'); await pg.waitForFunction(() => townPlacing() && !$('room'), null, { timeout: 8000 }).catch(() => 0);
  const mv = await pg.evaluate(() => ({ on: townPlacing(), kind: TP && TP.kind, room: !!$('room'), t: $('townCard').innerText, was: [TP.m.x, TP.m.y], c: coins }));
  const to = await pg.evaluate(() => { const C = TP.C; for (const [i, j] of TOWN_NEAR) if (Math.abs(i) + Math.abs(j) > 3 && !townWhy(TP.m.x + i, TP.m.y + j, C)) { townTap(TP.m.x + i, TP.m.y + j); return [TP.x, TP.y]; } });
  await pg.tap('#tcGo'); await wait(300);
  const mvd = await pg.evaluate(() => ({ at: [townFind('sawmill').x, townFind('sawmill').y], c: coins, n: villageCount(), card: !!$('ccCele'), off: !townPlacing() }));
  ck('"Move it" in the room: the map, and it stands somewhere else, for nothing', mv.on && mv.kind === 'move' && !mv.room && mvd.at.join() === to.join() && mvd.c === mv.c && mvd.n === 2 && !mvd.card && mvd.off && (!he || !latin(mv.t).length), { mv, to, mvd });
  /* trees grow back behind the card. Until v297 each of them was somebody shut in, and with five of them no place was good any more */
  const wood = await pg.evaluate(async () => {
    CALM(); townPlace('move', 'camp'); const C = TP.C, f = C.free.seen, up = [], say = () => [$('tcP').textContent, $('tcGo').disabled];
    const at = TOWN_NEAR.map(([i, j]) => [TP.m.x + i, TP.m.y + j]).filter(p => !townWhy(p[0], p[1], C)).slice(-1)[0]; townTap(at[0], at[1]); const was = say();
    for (let y = 4; y < H - 4 && up.length < 12; y += 3) for (let x = 4; x < W - 4 && up.length < 12; x += 3) { const k = key(x, y);
      if (terrain[k] === T_GRASS && !objects.has(k) && f[k] && Math.abs(x - at[0]) > 4 && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].every(d => f[key(x + d[0], y + d[1])])) { objects.set(k, { type: 'tree', stage: 2 }); up.push(k); } }
    await new Promise(r => setTimeout(r, 450)); townTap(TP.m.x, TP.m.y); townTap(at[0], at[1]); const now = say(); townPlaceEnd(true); up.forEach(k => objects.delete(k)); return { n: up.length, was, now }; });
  ck('trees that grow back while a place is chosen shut nobody in', wood.n === 12 && !wood.was[1] && wood.now.join() === wood.was.join(), wood);
  const esc = await pg.evaluate(() => { const o = {}; townPlace('move', 'camp'); o.back = nativeBack() && !townPlacing(); townPlace('move', 'camp'); hubOpen('play'); return o; }); await wait(400);
  ck('Back leaves it where it was; a page over the map does too', esc.back && await pg.evaluate(() => { const r = !townPlacing(); navHome(); return r; }), esc);
  ck('no script error', !errs.length, errs); return L;
}

/* ---------------- 4. the rooms ---------------- */
async function rooms(b, lang) {
  const { L, say, ck } = walk(), he = lang === 'he', { pg, errs } = await open(b, lang);
  say('the six rooms, ' + (he ? 'in Hebrew' : 'in English') + ', from a small phone to a tablet');
  await pg.evaluate(() => { TOWN(6); player.stars = {}; islesState().free = { gem: 1 }; robots.push(makeRobot(homePos.x + 2, homePos.y + 1, null, 'timber')); });
  const bad = [], paint = [], words = [];
  for (const [w, h] of [[320, 568], [360, 640], [390, 664], [390, 844], [440, 956], [820, 1180], [1280, 800]]) {
    await pg.setViewportSize({ width: w, height: h }); await wait(150);
    for (const id of IDS) {
      const r = await pg.evaluate(async ([id, first]) => {
        roomOpen(id); const P = [...document.querySelectorAll('.rm-pill')], hd = document.querySelector('.rm-head').getBoundingClientRect(), o = { out: [], n: P.length, go: P.filter(p => p.tagName === 'BUTTON').length };
        const R = P.map(p => p.getBoundingClientRect());
        R.forEach((r, i) => { if (r.left < 0 || r.right > innerWidth || r.bottom > innerHeight || r.top < hd.bottom) o.out.push('off ' + P[i].textContent); if (P[i].tagName === 'BUTTON' && r.height < 44) o.out.push('small ' + P[i].textContent);
          R.slice(i + 1).forEach((q, j) => { if (r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom) o.out.push('two on one ' + P[i].textContent + '/' + P[i + 1 + j].textContent); }); });
        const t = document.querySelector('.rm-tt'); for (const e of t.children) if (e.scrollWidth > e.clientWidth + 1) o.out.push('cut ' + e.textContent);
        if (hd.left < 0 || hd.right > innerWidth) o.out.push('header');
        o.t = $('room').innerText;
        /* painted to its edges, and not one colour */
        if (first) { await new Promise(r => setTimeout(r, 300)); const c = $('room').querySelector('canvas'), g = c.getContext('2d', { willReadFrequently: true }), s = new Set(); let hole = 0; for (let i = 0; i < 60; i++) { const d = g.getImageData((i % 6 + .5) / 6 * c.width | 0, (Math.floor(i / 6) + .5) / 10 * c.height | 0, 1, 1).data; if (d[3] < 255) hole++; s.add(d.slice(0, 3).map(v => v >> 4).join()); } o.col = s.size; o.hole = hole; }
        roomClose(true); await GONE(); o.gone = !$('room'); return o;
      }, [id, w === 390 && h === 844 || w === 1280]);
      if (r.out.length || !r.go || r.n > 3 || !r.gone) bad.push([w + 'x' + h, id, r]); if (r.col != null && (r.col < 7 || r.hole)) paint.push([id, r.col, r.hole]); words.push(r.t);
    }
  }
  ck('its signs are on the screen, a finger\'s size, and never over one another', !bad.length, bad.slice(0, 4));
  ck('and the picture fills the screen, a wide one too', !paint.length, paint);
  if (he) ck('every word in them is Hebrew', !words.some(t => latin(t).length), words.filter(t => latin(t).length).slice(0, 3));
  await pg.setViewportSize({ width: 390, height: 844 }); await wait(150);
  /* every door, by a tap */
  const doors = {};
  for (const id of IDS) for (let i = 0; i < 2; i++) {
    await pg.evaluate(async id => { roomClose(true); await GONE(); navHome(); CALM(); roomOpen(id); }, id); await pg.waitForFunction(() => document.querySelector('#room.full'), null, { timeout: 8000 });
    const P = pg.locator('.rm-pill.go'); if (i >= await P.count()) continue;
    await P.nth(i).tap(); await pg.waitForFunction(() => !$('room'), null, { timeout: 8000 }).catch(() => 0);
    doors[id + i] = await pg.evaluate(() => [$('room') ? 'room' : '', $('projects').classList.contains('open') ? $('projects').dataset.page : $('shopWrap').classList.contains('open') ? 'shop' : $('hub').classList.contains('open') ? 'hub' : '?'].join(''));
  }
  ck('its doors lead to what the building opened', JSON.stringify(doors) === JSON.stringify({ camp0: 'village', camp1: 'builds', sawmill0: 'hub', charger0: 'cyber', forge0: 'tower', factory0: 'python', factory1: 'shop', hall0: 'puzzles', hall1: 'community' }), doors);
  const X = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), o = {}; navHome(); await w(400); CALM();
    /* from the village page: the page is there under it, and after it */
    hubPage('village'); await w(300); document.querySelector('.vil-dot[data-i="3"]').click(); await w(150); $('vilIn').click(); await w(500); o.page = roomIs() + ' ' + $('projects').classList.contains('open');
    o.back = nativeBack(); await GONE(); o.after = !$('room') && $('projects').classList.contains('open'); navHome(); await w(400);
    roomOpen('hall'); await w(450); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); o.esc0 = !roomIs(); await GONE(); o.esc = !$('room');
    /* shut while it still opens: the same circle, back */
    roomOpen('camp', 60, 700); await w(120); roomClose(); await GONE(); o.quick = !$('room');
    /* the world's news waits outside */
    roomOpen('camp'); await w(450); o.calm = calmNow(); o.twice = roomOpen('hall'); roomClose(); await GONE(); CALM(); await w(700); o.calm2 = calmNow();
    /* nobody under 13 is shown the Community's door */
    const was = ageBracket; ageBracket = 'under'; if (!ageNo()) ageSet(false); roomOpen('hall'); o.kid = document.querySelectorAll('.rm-pill.go').length; roomClose(true); ageBracket = was; ageSet(true); await GONE();
    /* one that is not there, or in a level */
    o.none = roomOpen('castle'); packEnter(PUZZLE_PACKS[0], 0); o.level = roomOpen('camp'); mgExit(false); navHome(); return o;
  });
  ck('from its page it opens over the page, and Back returns to it; Escape and an early ✕ close it', X.page === 'forge true' && X.back === true && X.after && X.esc && X.quick, X);
  ck('news waits outside, a child under 13 has no door to the Community, and there is no room in a level', X.calm === false && X.calm2 === true && X.kid === 1 && !X.none && !X.level && !X.twice, X);
  /* what lives in it costs no more than a frame has (the middle one of 21: another program may have had the machine) */
  const ms = await pg.evaluate(async () => {
    const w = n => new Promise(r => setTimeout(r, n)), o = {}, raf = requestAnimationFrame;
    for (const id of CC_ROOMS.ids) {
      roomOpen(id); await w(450);
      let q = []; window.requestAnimationFrame = g => { q.push(g); return 0; };      // the world's loop and the room's, by hand
      for (let i = 0; i < 60 && q.length < 2; i++) await w(50);
      const t = []; for (let i = 0; i < 21; i++) { const now = q; q = []; for (const g of now) { const a = performance.now(); g(a); if (g !== loop) t.push(performance.now() - a); } }
      window.requestAnimationFrame = raf; q.forEach(g => raf(g));
      o[id] = t.length < 21 ? 99 : +t.sort((a, b) => a - b)[10].toFixed(2); roomClose(true); await GONE();
    }
    return o;
  });
  ck('and drawing what moves in one takes a few milliseconds', Object.values(ms).every(v => v < 9), ms);
  ck('no script error', !errs.length, errs); return L;
}

(async () => {
  const b = await chromium.launch(LAUNCH);
  const out = [];
  for (const set of [[land(b), making(b, 'en', IDS.slice(0, 3)), making(b, 'en', IDS.slice(3))], [making(b, 'he', IDS.slice(0, 3)), making(b, 'he', IDS.slice(3)), hand(b, 'en')], [hand(b, 'he'), rooms(b, 'en'), rooms(b, 'he')]].map(s => () => Promise.all(s)))
    out.push(...await set());
  for (const L of out) for (const l of L) console.log(l);
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
