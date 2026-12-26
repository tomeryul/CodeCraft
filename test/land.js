/* 🌍 The bigger map and the green in the middle of it (v295): js/game/world.js,
   save.js.

   The owner asked for a little more world, and for a place in the middle of it
   with nothing in the way, to put the town's buildings where he likes. What
   holds it here:
     - the land every world already had is where it was, tile for tile, with new
       land all round it (the numbers below were read off v294);
     - on the green nothing of nature is ever in a building's way: no water, no
       step, no rock, no tree, today and after a week;
     - a world saved by v294 (test/fixtures/world-v294.json, written by it) opens
       with everything the player made at the same place by the house, and what
       the new map cannot keep where it was is not lost: a treasure moves, a
       bridge on dry land gives its stone back;
     - a save still counts its tiles as the first map did, so what is written is
       read back the same, and an older version knows it does not have it all;
     - it is said once.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/land.js */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const CHROME = process.env.CHROME_PATH || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const LAUNCH = fs.existsSync(CHROME) ? { executablePath: CHROME } : {};
const APP = 'file://' + path.join(__dirname, '..', 'index.html');
const OLD = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'world-v294.json'), 'utf8'));
const wait = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ck = (n, ok, d) => { ok ? pass++ : fail++; console.log((ok ? '  ✅ ' : '  ❌ ') + n + (ok ? '' : ' — ' + JSON.stringify(d))); };
/* the ground of seven worlds as v294 had it, away from its edge and from the green */
const GROUND = [[8919, 3088887402], [406650536, 4230188000], [17586, 1377100417], [345532125, 1557468246], [20261111, 3178764216], [777, 1677322575], [4242, 2875892559]];

async function open(b, he, save) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: he ? 'he-IL' : 'en-US' });
  const pg = await c.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.route(/^https?:/, r => r.abort());
  await pg.addInitScript(([s, he]) => {
    if (s && !localStorage.getItem('codecraft_save_v1')) localStorage.setItem('codecraft_save_v1', s);
    if (he) localStorage.setItem('codecraft_lang', 'he');
    /* what the world says, from the first moment */
    window.__said = []; document.addEventListener('DOMContentLoaded', () => { const f = window.bigToast; if (f) window.bigToast = t => { __said.push(t); return f(t); }; });
  }, [save, he]);
  await pg.goto(APP); await wait(1000);
  await pg.evaluate(() => { ageSet(true); muted = true; $('playBtn').click(); });
  await wait(900);
  return { c, pg, errs };
}

(async () => {
  const b = await chromium.launch(LAUNCH);
  try {
    let { c, pg, errs } = await open(b);

    console.log('▶ the land a player knows is where it was');
    const G = await pg.evaluate(list => {
      const out = { size: [W, H], home: [homePos.x, homePos.y], bad: [], sea: 0, more: [] };
      for (const [s, want] of list) {
        seed = s; buildTerrain(); let h = 2166136261;
        for (let y = 4; y < 76; y++) for (let x = 4; x < 76; x++) {
          if (Math.abs(x - 40) <= 16 && y >= 35 && y <= 58) continue;
          h = Math.imul(h ^ terrain[key(x + RIM, y + RIM)], 16777619) >>> 0;
        }
        if (h !== want) out.bad.push([s, h]);
        let land = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!inMap0(x, y) && terrain[key(x, y)] !== T_WATER) land++;
        out.more.push(land);
      }
      return out;
    }, GROUND);
    ck('seven worlds of v294 are all there, tile for tile, in the middle of the new map', !G.bad.length, G);
    ck('the map is 96 by 96, the house still in its middle, and most of what is new is land', G.size.join() === '96,96' && G.home.join() === '48,48' && G.more.every(n => n > 1000), G);

    console.log('▶ the green: nothing of nature in a building\'s way');
    const N = await pg.evaluate(async () => {
      const out = { worlds: 0, tiles: 0, bad: [], why: {}, free: 1, grown: [] };
      robots.length = 1;
      for (let i = 0; i < 60 && out.worlds < 14; i++) {
        seed = 500 + i * 7919; buildTerrain(); respawnQ = []; genObjects(); if (!worldFits()) continue; out.worlds++;
        robots[0].x = homePos.x; robots[0].y = homePos.y + 1; robots[0].path = null;
        player.jobs = null; player.village = { open: 1, n: 0, got: {}, up: 0 };
        let tiles = 0; const lift = CC_LAND.lift(homePos.x, homePos.y);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          if (!onGreen(x, y)) continue; tiles++;
          const o = objects.get(key(x, y));
          if (terrain[key(x, y)] !== T_GRASS || CC_LAND.lift(x, y) !== lift || (o && !['home', 'market', 'chest'].includes(o.type))) out.bad.push([seed, x, y, terrain[key(x, y)], o && o.type]);
        }
        out.tiles = tiles;
        /* a building wherever all six of its tiles are on it: only the house and what stands by it may say no */
        const C = townCtx(new Set()); let ok = 0, all = 0;
        for (let y = homePos.y - 3; y <= homePos.y + 16; y++) for (let x = homePos.x - 14; x <= homePos.x + 14; x++) {
          if (!townTiles(x, y).every(([i, j]) => onGreen(i, j))) continue;
          const w = townWhy(x, y, C); all++; if (!w) ok++; else out.why[w] = (out.why[w] || 0) + 1;
        }
        out.free = Math.min(out.free, ok / all);
        /* an hour of the world later, and after a load's tidying, it is as empty */
        if (out.worlds <= 3) {
          for (const [k, o] of [...objects]) if (o.type === 'tree') { objects.delete(k); respawnQ.push({ at: now + 1000, x: k % W, y: k / W | 0, type: 'tree' }); }
          worldTidy(); for (let k = 0; k < 40; k++) worldStep(6000, false);
          out.grown.push([...objects].filter(([k, o]) => onGreen(k % W, k / W | 0) && !['home', 'market', 'chest', 'site'].includes(o.type)).length);
        }
        await new Promise(r => setTimeout(r, 0));
      }
      /* a rich seam comes up beside it, never on it */
      out.lode = 0; mktPool(); for (let i = 0; i < 30; i++) { startLode(); const e = market.event; if (e && e.spots) { out.lode += e.spots.filter(s => onGreen(s.x, s.y)).length; clearLode(e); } market.event = null; }
      return out;
    });
    ck('level grass and nothing on it, in ' + N.worlds + ' worlds: ' + N.tiles + ' tiles of it', N.worlds === 14 && N.tiles > 500 && !N.bad.length, N);
    ck('a building goes anywhere on it but on the house\'s doorstep (' + Math.round(N.free * 100) + '% of the places)', N.free > .85 && Object.keys(N.why).every(w => w === 'close'), N);
    ck('and nothing grows on it later', N.grown.length === 3 && N.grown.every(n => n === 0) && N.lode === 0, N);
    ck('no page errors', !errs.length, errs);
    await c.close();

    console.log('▶ a world saved by v294');
    /* saved a moment ago: no night to count, and the day's gift taken (with the
       day it was written on in it, this passed on that day and on no other) */
    OLD.savedAt = Date.now(); OLD.player.lastGift = new Date().toDateString(); const raw = JSON.stringify(OLD);
    ({ c, pg, errs } = await open(b, true, raw));
    const M = await pg.evaluate(old => {
      const out = { how: loadHow, lost: saveLost, gone: [], coins };
      const at = (x, y) => objects.get(key(x + RIM, y + RIM));
      const nature = { tree: 1, flower: 1, rock: 1, iron: 1, crystal: 1 };
      let n = 0;
      for (const [k, o] of old.objects) {
        const x = k % 80, y = k / 80 | 0, q = at(x, y), green = onGreen(x + RIM, y + RIM);
        if (nature[o.type] ? green : ['gift', 'bridge'].includes(o.type) && green) continue;
        if (o.type === 'site' || o.type === 'boat') continue;   // the harbour looks for a shore again (isles.js)
        n++; if (!q || q.type !== o.type || q.id !== o.id || q.deco !== o.deco) out.gone.push([x, y, o.type]);
      }
      out.n = n;
      out.wild = [...objects].filter(([k, o]) => nature[o.type] && onGreen(k % W, k / W | 0)).map(([k, o]) => [k % W - RIM, (k / W | 0) - RIM, o.type]);
      out.coming = respawnQ.filter(e => onGreen(e.x, e.y)).length; out.far = respawnQ.some(e => e.x === 70 + RIM && e.y === 70 + RIM && e.type === 'tree');
      out.gifts = [old.objects.filter(([, o]) => o.type === 'gift').length, [...objects.values()].filter(o => o.type === 'gift').length];
      out.giftOn = [...objects].filter(([k, o]) => o.type === 'gift' && onGreen(k % W, k / W | 0)).length;
      out.bridge = [...objects.values()].filter(o => o.type === 'bridge').length; out.stone = [old.stash.stone, stash.stone];
      out.bots = robots.map((r, i) => r.x - RIM === old.robots[i].x && r.y - RIM === old.robots[i].y && r.kind === old.robots[i].kind);
      out.jobs = JOBS.map(J => { const a = old.player.jobs[J.id], s = jobsState()[J.id], P = jobPlot(J.id); return !!P && P.x === a.x + RIM && P.y === a.y + RIM && s.x === P.x; });
      out.sea = villageSiteKey() >= 0 && [...objects.values()].filter(o => o.type === 'boat').length;
      out.rim = [...objects].filter(([k, o]) => o.type === 'tree' && !inMap0(k % W, k / W | 0)).length;
      /* a program that reads where it stands is told the same number as before */
      const r = robots[0]; out.reads = [lookUp(r, { src: 'x' }), lookUp(r, { src: 'y' }), old.robots[0].x, old.robots[0].y];
      return out;
    }, OLD).catch(e => ({ err: String(e) }));
    ck('opens whole', M.how === 'whole' && M.lost && !M.lost.length && M.coins === 1234, M);
    ck('every building, place of work, chest and wall stands where it stood by the house (' + M.n + ' things)', M.n > 500 && !M.gone.length && M.jobs.every(Boolean), M);
    ck('the robots too, the one at the old edge and the one in the corner', M.bots && M.bots.length === 4 && M.bots.every(Boolean), M);
    ck('the green is clear, but for the tree the player planted', M.wild && M.wild.length === 1 && M.wild[0][2] === 'tree' && M.coming === 0, M);
    ck('what was on its way back elsewhere still is', M.far, M);
    ck('the treasure that lay there is hidden further out, none is lost', M.gifts && M.gifts[0] === M.gifts[1] && M.giftOn === 0, M);
    ck('the bridge that has no water under it any more gave its stone back', M.bridge === 0 && M.stone[1] === M.stone[0] + 2, M);
    ck('the harbour and its boat found a shore', M.sea === 1, M);
    ck('the new land is planted from the start (' + M.rim + ' trees)', M.rim > 60, M);
    ck('a program that reads its column and its row is told what it always was', M.reads && M.reads[0] === M.reads[2] && M.reads[1] === M.reads[3], M.reads);

    console.log('▶ and it is said once, in the player\'s language');
    const said = await pg.evaluate(async () => {
      for (let i = 0; i < 60; i++) { document.querySelectorAll('#ccCele').forEach(e => e.remove()); document.querySelectorAll('.sheet.open').forEach(e => e.classList.remove('open'));
        const t = [...document.querySelectorAll('#toasts .toast')].map(e => e.textContent).find(t => /העולם גדל/.test(t)); if (t) return t; await new Promise(r => setTimeout(r, 200)); }
      return [...document.querySelectorAll('#toasts .toast')].map(e => e.textContent).join('|') + ' held ' + HELD.length;
    });
    ck('"the land grew"', /העולם גדל/.test(said) && !/[A-Za-z]{3}/.test(said), said);

    console.log('▶ what is written is read back the same');
    const S = await pg.evaluate(() => {
      const out = {}, list = () => [...objects].filter(([, o]) => !o.p && o.type !== 'item').map(([k, o]) => k + o.type + (o.id || '')).sort().join();
      /* something of the player's on the new land, and a robot, and a place of work */
      let far = null; for (let x = W - 4; x > 0 && !far; x--) if (terrain[key(x, 3)] !== T_WATER && !objects.has(key(x, 3))) far = [x, 3];
      objects.set(key(...far), { type: 'chest' }); robots[1].x = robots[1].rx = 0; robots[1].y = robots[1].ry = H - 1;
      respawnQ.forEach(e => { e.at += 6e4; });            // what is due in this very second would be on the map after the load and not before it
      respawnQ.push({ at: now + 9e6, x: 2, y: 2, type: 'tree' });
      const was = list(), d = JSON.parse(JSON.stringify(buildSave()));
      out.map = d.map; out.inner = d.objects.every(([k]) => k >= 0 && k < 6400); out.rim = d.rim.length; out.home = d.objects.find(([, o]) => o.type === 'home')[0];
      applySave(d); updateHud();
      out.same = list() === was; out.grew = landGrew; out.lost = saveLost.slice(); out.chest = (objects.get(key(...far)) || {}).type;
      out.bot = [robots[1].x, robots[1].y]; out.back = respawnQ.some(e => e.x === 2 && e.y === 2); out.friends = player.friendLevels.length;
      /* what an older version meets: a level that is none, so it knows this is not all of it (cloudAdopt) */
      out.mark = d.player.friendLevels.filter(l => !isLevel(l)).length;
      /* no place yet, there and back */
      player.jobs = null; jobsState(); const e = JSON.parse(JSON.stringify(buildSave())); player.village = { open: 0 }; e.player.village = { open: 0 }; applySave(e); out.none = JOBS.every(J => jobsState()[J.id].x === -1);
      return out;
    });
    ck('the same world, the new land and all', S.same && !S.grew && !S.lost.length && S.chest === 'chest' && S.bot.join() === '0,95' && S.back && S.none, S);
    ck('counted as the first map did: the house is still tile 3240', S.map === 2 && S.inner && S.rim > 60 && S.home === 3240, S);
    ck('and an older version is told that this is not all of it', S.mark === 1 && S.friends === 0, S);
    ck('no page errors', !errs.length, errs);
    await c.close();

    console.log('▶ moving a building there, by hand');
    ({ c, pg, errs } = await open(b, false, raw));
    const T = await pg.evaluate(async () => {
      const out = {}, w = ms => new Promise(r => setTimeout(r, ms));
      for (let i = 0; i < 20; i++) { HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove()); await w(60); }
      document.querySelectorAll('.sheet.open').forEach(e => e.classList.remove('open'));
      out.on = townPlace('move', 'sawmill'); await w(300);
      return out;
    });
    /* four taps, one after another, right across the green: every one is a place that fits */
    const spots = [];
    for (const [dx, dy] of [[11, 8], [-9, 12], [6, 15], [10, 12]]) {
      await pg.evaluate(([dx, dy]) => { camAim = null; cam.x = (homePos.x + dx + .5) * TILE; cam.y = (homePos.y + dy + 1.5) * TILE; }, [dx, dy]); await wait(120);
      const q = await pg.evaluate(([dx, dy]) => [(townFx(homePos.x + dx) - cam.x) * cam.scale + VW / 2, ((homePos.y + dy + .5) * TILE - liftOf(homePos.x + dx, homePos.y + dy) - cam.y) * cam.scale + VH / 2], [dx, dy]);
      await pg.touchscreen.tap(q[0], q[1]); await wait(150);
      spots.push(await pg.evaluate(([dx, dy]) => [TP && TP.x - homePos.x === dx && TP.y - homePos.y === dy, TP && TP.why, $('tcGo').disabled], [dx, dy]));
    }
    ck('a tap anywhere on it carries the building there, and it fits', T.on && spots.every(s => s[0] === true && s[1] === '' && !s[2]), spots);
    await pg.tap('#tcGo'); await wait(300);
    const E = await pg.evaluate(() => { const m = townFind('sawmill'); return m && [m.x - homePos.x, m.y - homePos.y, townPaths().some(l => l[0][0] === m.x && l[0][1] === m.y + 1)]; });
    ck('it stands there, with a path to its door', E && E.join() === '10,12,true', E);
    ck('no page errors', !errs.length, errs);
    await c.close();
  } finally { await b.close(); }
  console.log((fail ? '❌' : '✅') + ' land: ' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
