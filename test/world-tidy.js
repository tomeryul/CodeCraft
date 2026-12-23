/* The world does not fill up. A 💎 rich seam is a visit: it sinks away when
   its event ends. It used to stay for good two ways — a seam up when the game
   closed (every update reloads it) never got its ending, and a mined seam
   node came back as a plain permanent one — until the tiles around home were
   solid stone and a robot could not take a step. This checks both leaks are
   closed and that a world that already filled up heals on load.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/world-tidy.js */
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

(async () => {
  const b = await chromium.launch(LAUNCH);
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(APP); await wait(1100);
  await pg.evaluate(() => ageSet(true)); await wait(400);
  await pg.evaluate(() => $('playBtn').click()); await wait(1600);

  const nodes = () => pg.evaluate(() => [...objects.values()].filter(o => /^(rock|iron|crystal)$/.test(o.type)).length);
  const reload = async () => {
    await pg.evaluate(() => saveNow());
    await pg.reload(); await wait(1300);
    await pg.evaluate(() => { const p = $('playBtn'); if (p && p.offsetParent) p.click(); }); await wait(1600);
  };
  await pg.evaluate(() => { player.fresh = false; });
  const N0 = await nodes();

  console.log('▶ a seam up when the game closes does not stay');
  const L = await pg.evaluate(() => { market.event = null; startLode(); return market.event ? market.event.spots.length : 0; });
  ck('a seam surfaced (' + L + ' nodes)', L > 0, L);
  await reload();
  ck('after a reload the world has exactly the nodes it started with', await nodes() === N0, { N0, now: await nodes() });

  console.log('▶ a mined seam node does not come back');
  const M = await pg.evaluate(() => {
    market.event = null; startLode();
    const s = market.event.spots[0], k = key(s.x, s.y), o = objects.get(k), r = robots[0];
    r.energy = 100; for (const i in r.inv) r.inv[i] = 0; o.hp = 1;
    hitNode(r, { x: s.x, y: s.y }, k, o);
    return { gone: !objects.has(k), queued: respawnQ.some(e => e.x === s.x && e.y === s.y) };
  });
  ck('the node is mined', M.gone, M);
  ck('and is not queued to grow back', !M.queued, M);
  const W = await pg.evaluate(() => {
    /* a node of the world's own is still queued when mined */
    const [k, o] = [...objects].find(([, o]) => o.type === 'rock' && !o.lode);
    const x = k % W, y = Math.floor(k / W), r = robots[0];
    r.energy = 100; for (const i in r.inv) r.inv[i] = 0; o.hp = 1;
    hitNode(r, { x, y }, k, o);
    return respawnQ.some(e => e.x === x && e.y === y);
  });
  ck('a node of the world\'s own still grows back', W, W);

  console.log('▶ a world that already filled up heals on load');
  await pg.evaluate(() => {
    respawnQ.length = 0; market.event = null;
    for (const [k, o] of [...objects]) if (o.lode) objects.delete(k);
    /* what a long-played save looked like: stone on every free tile near
       home, and more on the way back */
    for (let y = homePos.y - 11; y <= homePos.y + 11; y++) for (let x = homePos.x - 11; x <= homePos.x + 11; x++) {
      const k = key(x, y);
      if (!inB(x, y) || terrain[k] === T_WATER || objects.has(k) || robots.some(r => r.x === x && r.y === y)) continue;
      objects.set(k, { type: ['rock', 'iron', 'crystal'][(x + y) % 3] });
    }
    respawnQ.push({ at: now + 50000, x: homePos.x + 5, y: homePos.y + 5, type: 'rock' });
  });
  const full = await nodes();
  ck('the stuffed world has far more nodes than it started with', full > N0 + 100, { N0, full });
  await reload();
  const S = await pg.evaluate(() => { const base = baseObjects();
    return [...objects].filter(([k, o]) => /^(rock|iron|crystal)$/.test(o.type) && !(base.get(k) && base.get(k).type === o.type)).length; });
  ck('after a load every node stands where the seed put one', S === 0, S);
  ck('and only the one mined above is missing', await nodes() === N0 - 1, { N0, now: await nodes() });
  const Q = await pg.evaluate(() => respawnQ.some(e => e.x === homePos.x + 5 && e.y === homePos.y + 5));
  ck('and the stray waiting to come back is dropped', !Q, Q);
  const free = await pg.evaluate(() => {
    const r = robots[0];
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => canWalk(r.x + dx, r.y + dy) && !objects.has(key(r.x + dx, r.y + dy)));
  });
  ck('the robot has somewhere to step', free, free);

  console.log('▶ a new world has something to work on');
  /* one seed in 450 put the home on an island with not a tree and not a rock */
  const NEW = await pg.evaluate(() => {
    const keep = buildSave(), bare = [996348669, 643567437, 951678061, 246921623, 903482371, 809810047, 834864407, 365711438, 864565530, 543461582], R = Math.random;
    const put = sd => { seed = sd; buildTerrain(); genObjects(); };
    const out = { bare: 0, worlds: 0, poor: [], shut: [], steps: { tree: 0, rock: 0, iron: 0, crystal: 0 } };
    for (const sd of bare) { put(sd); if (worldFits()) out.bare++; }
    /* the dice fall on one of those: another land is looked for */
    let n = 0; Math.random = () => n++ ? R() : bare[0] / 1e9; newGame(); Math.random = R; out.again = seed !== bare[0] && worldFits();
    /* asked again the way a robot asks, by Walk To itself */
    for (let i = 0; i < 150; i++) {
      newGame(); out.worlds++; const r = robots[0]; claims.clear();
      for (const what of ['tree', 'rock', 'iron', 'crystal']) {
        const c = walkNearest(r, what);
        if (!c) out.shut.push([seed, what]); else out.steps[what] = Math.max(out.steps[what], c.path.length);
      }
      if (!worldFits()) out.poor.push(seed);
    }
    applySave(keep); return out;
  });
  ck('a land with not a tree on it is no land to start on', NEW.bare === 0 && NEW.again, NEW);
  ck('in 150 new worlds the first robot can walk to wood, stone, iron and crystal', NEW.worlds === 150 && !NEW.shut.length && !NEW.poor.length, NEW);
  ck('...and never far: ' + JSON.stringify(NEW.steps).replace(/["{}]/g, '').replace(/,/g, ', ') + ' steps at the most', NEW.steps.tree <= 12 && NEW.steps.rock <= 24 && NEW.steps.iron <= 30 && NEW.steps.crystal <= 50, NEW.steps);

  console.log('▶ a build project stands once, however often it is solved');
  const BUILT = await pg.evaluate(async () => {
    const sol = [{ t: 'repeat', n: 4, uid: 1, body: [{ t: 'repeat', n: 3, uid: 2, body: [{ t: 'build', uid: 3 }, { t: 'move', uid: 4 }] }, { t: 'turnR', uid: 5 }] }];
    const houses = () => [...objects.values()].filter(o => o.type === 'proj' && o.em === PROJECTS[0].em).length;
    delete player.projects[PROJECTS[0].id];
    const out = [];
    for (let i = 0; i < 3; i++) {
      document.querySelectorAll('#ccCele').forEach(e => e.remove());
      const c0 = coins;
      mgEnter(JSON.parse(JSON.stringify(PROJECTS[0])));
      applyProg(mgRobot, JSON.parse(JSON.stringify(sol)));
      mgRun(); for (let k = 0; k < 20000 && mgState && mgState.running; k++) mgTick();
      await new Promise(r => setTimeout(r, 800));
      out.push({ paid: coins - c0, houses: houses() });
      document.querySelectorAll('#ccCele').forEach(e => e.remove());
      if (mgState) mgExit(false);
    }
    return out;
  });
  ck('the first solve pays and places the building', BUILT[0].paid > 0 && BUILT[0].houses === 1, BUILT);
  ck('solving it again pays nothing and places nothing', BUILT.slice(1).every(r => r.paid === 0 && r.houses === 1), BUILT);
  await pg.evaluate(() => {
    let n = 0;
    for (let r = 2; r <= 7 && n < 3; r++) for (let dx = -r; dx <= r && n < 3; dx++) {
      const x = homePos.x + dx, y = homePos.y + r;
      if (inB(x, y) && !objects.has(key(x, y))) { objects.set(key(x, y), { type: 'proj', em: PROJECTS[0].em }); n++; }
    }
  });
  await reload();
  const copies = await pg.evaluate(() => [...objects.values()].filter(o => o.type === 'proj' && o.em === PROJECTS[0].em).length);
  ck('a world that already has copies keeps one after a load', copies === 1, copies);

  /* A robot from the shop appeared on the tile under home whatever stood
     there, and every one after it on the same tile: six robots in one rock. */
  const bought = await pg.evaluate(() => {
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    coins = 5000; objects.set(key(homePos.x, homePos.y + 1), { type: 'rock', hp: 3 });
    const first = robots.length;
    for (let i = 0; i < 6; i++) { renderShop(); document.querySelectorAll('#shopItems button')[0].click();
      document.querySelectorAll('#ccCele').forEach(e => e.remove()); }
    const fresh = robots.slice(first);
    return { n: fresh.length, standable: fresh.every(r => canWalk(r.x, r.y)),
             own: new Set(robots.map(r => r.x + ',' + r.y)).size === robots.length };
  });
  ck('a robot bought with a rock on its spawn tile stands where it can walk', bought.n === 6 && bought.standable, bought);
  ck('and each one bought gets a tile of its own', bought.own, bought);

  ck('no uncaught exceptions', errs.length === 0, errs.slice(0, 3));
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
