/* The lie of the land: terraces with rounded coasts (js/game/terrain.js),
   and the chunk cache that keeps them (js/game/render.js).
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/terrain.js */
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
  await pg.evaluate(() => $('playBtn').click()); await wait(1800);
  await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false); navHome(); await wait(300);
    /* one world, the same every run */
    seed = 20261111; buildTerrain(); genObjects();
    window.__lv = CC_LAND.level;
    /* the colour of the ground at a world pixel, read from the kept chunk */
    window.__at = (wx, wy) => {
      const cx = Math.floor(wx / (CHUNK * TILE)), cy = Math.floor(wy / (CHUNK * TILE));
      const c = getChunk(cx, cy), g = c.getContext('2d');
      const d = g.getImageData(Math.round((wx - cx * CHUNK * TILE) * 2), Math.round((wy - cy * CHUNK * TILE) * 2), 1, 1).data;
      return [d[0], d[1], d[2]];
    };
    window.__hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    window.__near = (a, b, t) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) <= (t == null ? 6 : t);
    window.__watery = c => c[2] > c[0] + 40 && c[2] > 180;
    /* a tile carries tufts, a flower or a speck here and there (v271): its
       tone is what most of a spread of samples agree on, read where the tile
       is drawn (its top stands lifted by its tier's height) */
    const SPOTS = []; for (const oy of [6, 13, 20, 27, 34, 41]) for (const ox of [5, 14, 24, 34, 43]) SPOTS.push([ox, oy]);
    window.__own = (x, y, rows) => {
      const got = SPOTS.filter(o => !rows || (o[1] >= rows[0] && o[1] <= rows[1])).map(o => __at(x * TILE + o[0], y * TILE + o[1] - CC_LAND.lift(x, y)));
      let best = null, n = 0;
      for (const c of got) { const k = got.filter(d => __near(c, d, 6)).length; if (k > n) { n = k; best = c; } }
      return { c: best, share: n / got.length };
    };
    /* the greens: a meadow leans a little lighter or deeper from place to place, so a green is near one of the three, never exactly it */
    window.__green = (x, y, rows) => { const o = __own(x, y, rows), w = __hex(CC_LAND.green(x, y)); return o.share > .5 && __near(o.c, w, 48) && o.c[1] > o.c[0] + 30 && o.c[1] > o.c[2] + 50; };
    /* a tile with nothing higher or lower anywhere round it: no face, no shade, no lip reaches it */
    window.__calm = (x, y) => { const t = CC_LAND.tier(x, y); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (CC_LAND.tier(x + dx, y + dy) !== t) return false; return true; };
    /* every tile that fits a description, well inside the map */
    window.__find = pred => { const out = []; for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) if (pred(x, y)) out.push([x, y]); return out; };
  });

  console.log('▶ the grid a child counts on is untouched');
  const G = await pg.evaluate(() => {
    const inner = __find((x, y) => __lv(x, y) === 2 && __calm(x, y)).slice(0, 400);
    let wrong = 0, pairs = 0, flat = 0;
    const lum = c => c[0] + c[1] + c[2];
    for (const [x, y] of inner) {
      if (!__green(x, y)) { wrong++; continue; }
      /* what is counted is the EDGE between two tiles: the one that is the lighter green is the lighter, and by enough to see */
      if (__lv(x + 1, y) !== 2 || !__calm(x + 1, y)) continue;
      const wa = lum(__hex(CC_LAND.green(x, y))), wb = lum(__hex(CC_LAND.green(x + 1, y)));
      if (Math.abs(wa - wb) < 12) continue;
      pairs++;
      const d = lum(__own(x, y).c) - lum(__own(x + 1, y).c);
      if (Math.sign(d) !== Math.sign(wa - wb) || Math.abs(d) < 8) flat++;
    }
    const rock = __find((x, y) => __lv(x, y) === 3 && __calm(x, y)).slice(0, 200);
    let wrongR = 0;
    for (const [x, y] of rock) {
      const o = __own(x, y);
      if (o.share < .4 || !__near(o.c, __hex(ROCKC[(x * 31 + y * 17) % 3]), 24)) wrongR++;
    }
    return { grass: inner.length, wrong, pairs, flat, rock: rock.length, wrongR };
  });
  ck('every grass tile inside the plateau is still its own one of the three greens (' + G.grass + ' tiles)', G.grass > 200 && G.wrong === 0, G);
  ck('and the edge between two of them can be seen, so the tiles can be counted (' + G.pairs + ' edges)', G.pairs > 100 && G.flat === 0, G);
  ck('and every rock tile its own grey', G.rock > 50 && G.wrongR === 0, G);

  console.log('▶ a coast is a curve, not a staircase');
  const C = await pg.evaluate(() => {
    const out = {};
    /* an outward corner: land with water to its north, west and north-west */
    const capes = __find((x, y) => __lv(x, y) >= 1 && __lv(x, y - 1) === 0 && __lv(x - 1, y) === 0 && __lv(x - 1, y - 1) === 0);
    out.capes = capes.length;
    out.cut = capes.filter(([x, y]) => __watery(__at(x * TILE + 2, y * TILE + 2))).length;       // the very corner: water now
    out.kept = capes.filter(([x, y]) => !__watery(__at(x * TILE + 16, y * TILE + 16))).length;   // a little way in: still land
    /* an inward corner: a water tile with land to its north, west and north-west */
    const bays = __find((x, y) => __lv(x, y) === 0 && __lv(x, y - 1) >= 1 && __lv(x - 1, y) >= 1 && __lv(x - 1, y - 1) >= 1);
    out.bays = bays.length;
    out.filled = bays.filter(([x, y]) => !__watery(__at(x * TILE + 2, y * TILE + 2))).length;    // the corner of the WATER tile: land now
    out.open = bays.filter(([x, y]) => __watery(__at(x * TILE + 24, y * TILE + 24))).length;     // its middle: still water
    /* two tiles that touch only at a point are not joined */
    const kiss = __find((x, y) => __lv(x, y) === 0 && __lv(x, y - 1) >= 1 && __lv(x - 1, y) >= 1 && __lv(x - 1, y - 1) === 0);
    out.kiss = kiss.length;
    out.apart = kiss.filter(([x, y]) => __watery(__at(x * TILE + 2, y * TILE + 2))).length;
    return out;
  });
  ck('an outward corner of the land is cut back: its very corner is water (' + C.capes + ' corners)', C.capes > 5 && C.cut === C.capes && C.kept === C.capes, C);
  ck('an inward corner is filled in: the corner of the water tile is land (' + C.bays + ' corners)', C.bays > 5 && C.filled === C.bays && C.open === C.bays, C);
  ck('two tiles that meet only at a point stay apart', C.kiss === 0 || C.apart === C.kiss, C);

  console.log('▶ the land stands in steps');
  const S = await pg.evaluate(() => {
    const out = {};
    const soil = __hex('#b27d48'), soilLow = __hex('#9a693a'), stone = __hex('#84849a'), stoneLow = __hex('#6f6f86'), stoneDark = __hex('#5c5c72');
    const isAny = (c, list) => list.some(k => __near(c, k, 10));
    const L = CC_LAND.lift;
    /* grass above sand, grass both sides so no corner is near, and the same tier along the edge */
    const banks = __find((x, y) => CC_LAND.tier(x, y) === 2 && __lv(x, y + 1) === 1 && CC_LAND.tier(x - 1, y) === 2 && CC_LAND.tier(x + 1, y) === 2);
    out.banks = banks.length;
    /* the face shows under the lifted top, down to where the sand begins: its foot is soil */
    out.face = banks.filter(([x, y]) => isAny(__at(x * TILE + 24, y * TILE + 46), [soil, soilLow])).length;
    out.top = banks.filter(([x, y]) => __green(x, y, [13, 34])).length;
    /* the top is the tile whole, lifted: its own green from its first row to its last */
    const open = banks.filter(([x, y]) => [-1, 0, 1].every(d => CC_LAND.tier(x + d, y - 1) <= 2));   // nothing higher behind it to shade it
    out.open = open.length;
    out.whole = open.filter(([x, y]) => __green(x, y, [6, 13]) && __green(x, y, [27, 34])).length;
    /* the north side of a plateau shows no face: you are looking down on it */
    const norths = __find((x, y) => CC_LAND.tier(x, y) === 2 && __lv(x, y - 1) === 1 && CC_LAND.tier(x - 1, y) === 2 && CC_LAND.tier(x + 1, y) === 2);
    out.norths = norths.length;
    out.flat = norths.filter(([x, y]) => __green(x, y, [6, 13])).length;
    /* rock above the ground south of it stands on stone, all the way down */
    const crags = __find((x, y) => __lv(x, y) === 3 && CC_LAND.tier(x, y + 1) < CC_LAND.tier(x, y) && __lv(x - 1, y) === 3 && __lv(x + 1, y) === 3 && CC_LAND.tier(x - 1, y) === CC_LAND.tier(x, y) && CC_LAND.tier(x + 1, y) === CC_LAND.tier(x, y));
    out.crags = crags.length;
    /* grey, and never green: a tall cliff's upper half throws its shade on the lower half, so the tone varies */
    const greyish = c => Math.abs(c[0] - c[1]) < 12 && c[2] >= c[0] && c[0] < 150;
    out.rockFace = crags.filter(([x, y]) => greyish(__at(x * TILE + 24, (y + 1) * TILE - L(x, y + 1) - 1.5)) && greyish(__at(x * TILE + 24, (y + 1) * TILE - L(x, y) + 4))).length;
    out.rockTall = crags.filter(([x, y]) => L(x, y) - L(x, y + 1) >= 18).length;
    /* it throws its shade on the sand just south of it */
    out.shaded = banks.filter(([x, y]) => { const c = __at(x * TILE + 24, y * TILE + 52), s = __hex(SANDC); return c[0] < s[0] - 8 && c[1] < s[1] - 8; }).length;
    /* and south-east: the sun is in the north-west, so a shade falls east of a plateau too, never west */
    const easts = __find((x, y) => CC_LAND.tier(x, y) === 2 && __lv(x + 1, y) === 1 && __lv(x + 1, y + 1) === 1 && __lv(x + 1, y - 1) === 1 && CC_LAND.tier(x, y - 1) === 2 && CC_LAND.tier(x, y + 1) === 2);
    out.easts = easts.length;
    const lum = c => c[0] + c[1] + c[2];
    out.eastShade = easts.filter(([x, y]) => lum(__at((x + 1) * TILE + 3, y * TILE + 20)) < lum(__at((x + 1) * TILE + 36, y * TILE + 20)) - 12).length;
    return out;
  });
  ck('grass above sand stands on a face of soil along its southern edge (' + S.banks + ' tiles)', S.banks > 10 && S.face === S.banks && S.top === S.banks, S);
  ck('its top is the whole tile, lifted, not a tile cut short', S.open > 10 && S.whole === S.open, S);
  ck('and no face along its northern edge', S.norths > 5 && S.flat === S.norths, S);
  ck('rock stands on a tall face of stone (' + S.crags + ' tiles)', S.crags > 5 && S.rockFace === S.crags && S.rockTall === S.crags, S);
  ck('a plateau shades the sand south of it, and east of it', S.shaded === S.banks && (S.easts === 0 || S.eastShade === S.easts), S);

  console.log('▶ where the land steps back a tile, the face ends square');
  /* v266, the owner's screenshot: at every step of a staircase coast the
     top's rounded inward corner bent down over the end of the face, its rim
     hooked round with it, and the face curled down into the sand — "a weird
     line that connects them by mistake". Now the face of the tile behind
     ends square against the top of the tile in front. */
  const Q = await pg.evaluate(() => {
    const out = {};
    const t = CC_LAND.tier;
    const soilish = c => c[0] > c[1] + 30 && c[1] > c[2] + 25;
    /* nothing higher than grass within two tiles, so no other shade or lip reaches the corner */
    const low = (x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (t(x + dx, y + dy) > 2) return false; return true; };
    /* grass (k,y) over sand, and the grass beside it comes a tile further south: the land steps back west (s = -1) or east (s = 1) */
    const steps = [];
    for (const s of [-1, 1]) for (const [x, y] of __find((x, y) => t(x, y) === 2 && __lv(x, y + 1) === 1 && t(x + s, y) === 2 && t(x + s, y + 1) === 2 && __lv(x - s, y) === 1 && t(x, y - 1) === 2 && low(x, y))) steps.push([x, y, s]);
    out.steps = steps.length;
    out.west = steps.filter(q => q[2] < 0).length;
    /* the corner, in the chunk: x at the side the land steps back on */
    const hi = (CC_LAND.hills ? CC_LAND.TIER_HILLS : CC_LAND.TIER_H)[2], at = ([x, y, s], ix, iy) => __at((s < 0 ? x * TILE : (x + 1) * TILE) - s * ix, (y + 1) * TILE + iy);
    /* just inside the corner, under the top's edge: the face, not a green curl of the top over it */
    out.face = steps.filter(q => soilish(at(q, 3, -hi + 2.5))).length;
    /* just below the corner, on the sand: sand, not the face carried round the corner */
    out.sand = steps.filter(q => !soilish(at(q, 3, 3)) && !soilish(at(q, 1, 4))).length;
    /* and the face runs right up to the tile in front: the last pixel before it is face too */
    out.full = steps.filter(q => soilish(at(q, 1, -hi + 5))).length;
    return out;
  });
  ck('the face under a step runs square into the tile in front: no curl of the top over its end (' + Q.steps + ' steps, ' + Q.west + ' stepping west)', Q.steps > 10 && Q.west > 3 && Q.west < Q.steps && Q.face === Q.steps && Q.full === Q.steps, Q);
  ck('and it does not curl down into the sand below the corner', Q.sand === Q.steps, Q);

  console.log('▶ every rounded inward corner is drawn the one way round');
  /* v267, the owner's iPhone: on rock, every step open to the south-west
     showed a pale crescent across its corner, the corner itself left empty.
     The sliver that rounds an inward corner was moveTo + arcTo, and Safari
     drew the two whose arc turned clockwise as the crescent between the arc
     and its chord. Chrome draws all four right, so this suite cannot see
     Safari's picture: it holds the ground to the shape Safari draws right
     (no arcTo straight after a moveTo), and checks every kind of corner is
     filled. */
  const RC = await pg.evaluate(() => {
    const out = {};
    const P = Path2D.prototype, keep = { moveTo: P.moveTo, arcTo: P.arcTo };
    let last = null; out.arcToAfterMove = 0; out.calls = 0;
    P.moveTo = function (...a) { last = 'm'; out.calls++; return keep.moveTo.apply(this, a); };
    P.arcTo = function (...a) { if (last === 'm') out.arcToAfterMove++; last = 'a'; return keep.arcTo.apply(this, a); };
    for (const k of ['lineTo', 'arc', 'closePath', 'rect']) { keep[k] = P[k]; P[k] = function (...a) { last = k; return keep[k].apply(this, a); }; }
    try { terrainReset(); for (let cy = 0; cy < H / CHUNK; cy++) for (let cx = 0; cx < W / CHUNK; cx++) { getChunk(cx, cy); if (chunks.size > 6) chunks.clear(); } }
    finally { Object.assign(P, keep); }
    terrainReset();
    /* every kind of rounded inward corner is filled with its terrace, on rock, a hill, grass and the beach */
    const t = CC_LAND.tier, L = CC_LAND.lift;
    const grey = c => Math.abs(c[0] - c[1]) < 14 && c[2] >= c[1] - 4 && c[1] > 120;
    const green = c => c[1] > c[0] + 25 && c[1] > c[2] + 40;
    const sand = c => c[0] > 200 && c[1] > 180 && c[2] < 190 && c[0] > c[2] + 30;
    const kinds = { sw: [1, -1], se: [-1, -1], nw: [1, 1], ne: [-1, 1] };
    out.miss = [];
    let n = 0;
    for (const [tier, want, flat] of [[4, grey, false], [3, green, false], [2, green, false], [1, sand, true]]) {
      const up = flat ? (x, y) => __lv(x, y) >= 1 : (x, y) => t(x, y) >= tier;
      for (const [k, [sx, sy]] of Object.entries(kinds)) {
        if (!flat && sy > 0) continue;                    // a raised terrace leaves those square (HANG)
        for (const [x, y] of __find((x, y) => !up(x, y) && up(x - sx, y) && up(x, y - sy) && up(x - sx, y - sy))) {
          /* only where nothing higher stands in front to cover the corner */
          if (!flat && [[0, 1], [-sx, 1], [0, 0]].some(([dx, dy]) => t(x + dx, y + dy) > tier)) continue;
          if (!flat && [[-sx, 0], [0, -sy], [-sx, -sy]].some(([dx, dy]) => t(x + dx, y + dy) !== tier)) continue;
          const cx = (sx > 0 ? x : x + 1) * TILE, cy = (sy > 0 ? y : y + 1) * TILE - (flat ? 0 : L(x - sx, y - sy));
          /* just inside the corner, in the tile that is NOT the terrace: the sliver */
          const c1 = __at(cx + sx * 1.5, cy + sy * 1.5), c2 = __at(cx + sx * 2.5, cy + sy * 2.5);
          n++;
          if (!(want(c1) && want(c2))) out.miss.push([tier, k, x, y, c1, c2]);
        }
      }
    }
    out.n = n; out.miss = out.miss.slice(0, 6);
    return out;
  });
  ck('no sliver of ground is drawn as moveTo + arcTo, the shape Safari draws as a crescent (' + RC.calls + ' shapes)', RC.calls > 1000 && RC.arcToAfterMove === 0, RC);
  ck('and every rounded inward corner is filled with its terrace, rock, hill, grass and beach alike (' + RC.n + ' corners)', RC.n > 100 && RC.miss.length === 0, RC);

  console.log('▶ the sea goes on past the map');
  /* v266, the owner: the edge of the map was "only blue" — a flat blue of its
     own, darker than any water on the map, with the foam ruled across it. */
  const E = await pg.evaluate(async () => {
    const out = {};
    const wait = ms => new Promise(r => setTimeout(r, ms));
    /* one still frame: no light of the hour, no clouds, the robots far away */
    for (const r of robots) { r.x = r.rx = 40; r.y = r.ry = 40; }
    CC_AIR.on = false;
    const st = simTime; simTime = 0;
    follow = false; camAim = null; cam.scale = 1; cam.y = H * TILE;
    /* over the longest beach there is along the southern edge */
    let run = 0, best = [0, 0]; for (let x = 0; x < W; x++) { run = __lv(x, H - 1) >= 1 ? run + 1 : 0; if (run > best[0]) best = [run, x]; }
    cam.x = (best[1] - best[0] / 2 + 1) * TILE;
    draw(performance.now());
    const px = (wx, wy) => {
      const sx = Math.round(((wx - cam.x) * cam.scale + VW / 2) * DPR), sy = Math.round(((wy - cam.y) * cam.scale + VH / 2) * DPR);
      const d = ctx.getImageData(sx, sy, 1, 1).data; return [d[0], d[1], d[2]];
    };
    const sea = __hex(CC_LAND.SEA);
    /* the tiles across the view */
    const xs = []; for (let x = 0; x < W; x++) if ((x * TILE - cam.x) * cam.scale + VW / 2 >= 0 && ((x + 1) * TILE - cam.x) * cam.scale + VW / 2 <= VW) xs.push(x);
    out.across = xs.length;
    /* the map's own open water, read off the ground itself */
    const o = __find((x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (__lv(x + dx, y + dy) !== 0) return false; return true; })[0];
    out.sameDeep = __near(sea, __at(o[0] * TILE + 24, o[1] * TILE + 24), 4);
    /* open sea three tiles past the edge: the map's own deep water (beside a ripple, not on one) */
    const far = [];
    for (const x of xs) far.push(px(x * TILE + 3, (H + 3) * TILE + 30));
    out.far = far.filter(c => __near(c, sea, 6)).length; out.farN = far.length; out.farC = far[0];
    /* a beach at the edge throws its shallows out past it, as a coast inside the map does */
    const beach = []; for (const x of xs) if (__lv(x - 1, H - 1) >= 1 && __lv(x, H - 1) >= 1 && __lv(x + 1, H - 1) >= 1) beach.push(x);
    out.beach = beach.length;
    const lum = c => c[0] + c[1] + c[2];
    out.shallow = beach.filter(x => { const c = px(x * TILE + 3, H * TILE + 6); return __watery(c) && lum(c) > lum(sea) + 30; }).length;
    out.deepOff = beach.filter(x => __near(px(x * TILE + 3, H * TILE + 44), sea, 8)).length;
    /* and the sea has its glints too: the same water over the same view, the air on and off */
    const strip = () => { const y0 = Math.round((((H + 2) * TILE - cam.y) * cam.scale + VH / 2) * DPR); return ctx.getImageData(0, y0, ctx.canvas.width, Math.round(TILE * 3 * DPR)).data; };
    const flat = strip(); CC_AIR.on = true; clouds.forEach(c => { c.y = -1e5; });
    /* a wave comes and goes, each in its own time, and since v272 they are few (one tile in four): looked at over one whole breath, and one or two waves are enough */
    let rip = 0;
    for (let k = 0; k < 4; k++) {
      draw(performance.now() + k * 1400); const lit = strip(); let n = 0;
      for (let i = 0; i < flat.length; i += 4) if (lum([lit[i], lit[i + 1], lit[i + 2]]) > lum([flat[i], flat[i + 1], flat[i + 2]]) + 30) n++;
      rip = Math.max(rip, n);
    }
    out.rip = rip; CC_AIR.on = false;
    /* the strips past the edge are small and kept: one row of tiles each */
    out.strips = seaStrips.size;
    out.thin = [...seaStrips.values()].every(c => Math.min(c.width, c.height) === TILE * 2);
    simTime = st;
    return out;
  });
  ck('past the map is the map\'s own deep water, not a blue of its own', E.sameDeep && E.far === E.farN, E);
  ck('a beach at the edge has its shallows past it, then the deep (' + E.beach + ' tiles of beach)', E.beach > 3 && E.shallow === E.beach && E.deepOff === E.beach, E);
  ck('the sea past the map glints like the water on it', E.across >= 6 && E.rip > 90, E);
  ck('what is baked for it is a ring one tile wide, not whole chunks', E.strips >= 1 && E.thin, E);

  console.log('▶ hills: the seed\'s own height, few and broad, and every step gentle');
  /* v265: the owner found v264 "a little too dramatic, all the height
     differences", eighteen small hills a world and peaks on the rock. Now
     a hill is at least five tiles across, there are a few a world, no
     peaks, and no face is taller than 24px. */
  const HL = await pg.evaluate(() => {
    const keep = seed, out = { seeds: 0, hills: 0, parts: 0, peaks: 0, badHill: 0, narrow: 0, home: 0, same: true, rules: true, tallest: 0, highest: 0, where: null };
    for (let i = 0; i < 40; i++) {
      seed = 1000 + i * 7919; buildTerrain(); out.seeds++;
      const before = Array.from(terrain).join('');
      const t = (x, y) => CC_LAND.tier(x, y), L = CC_LAND.lift;
      /* a 5x5 square of hill with (x,y) in it */
      const sq = (x, y) => { for (let cy = y - 2; cy <= y + 2; cy++) for (let cx = x - 2; cx <= x + 2; cx++) { let all = true; for (let dy = -2; dy <= 2 && all; dy++) for (let dx = -2; dx <= 2; dx++) if (t(cx + dx, cy + dy) !== 3) { all = false; break; } if (all) return true; } return false; };
      const seen = new Uint8Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const k = t(x, y), l = __lv(x, y);
        const ring = min => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (__lv(x + dx, y + dy) < min) return false; return true; };
        if (k === 3) {
          out.hills++;
          if (l !== 2 || !ring(2)) { out.badHill++; out.where = out.where || [seed, x, y]; }
          if (!sq(x, y)) { out.narrow++; out.where = out.where || [seed, x, y]; }
          if (Math.abs(x - homePos.x) <= 5 && Math.abs(y - homePos.y) <= 5) out.home++;
          if (!seen[key(x, y)]) {
            out.parts++; const st = [[x, y]]; seen[key(x, y)] = 1;
            while (st.length) { const [cx, cy] = st.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (t(nx, ny) === 3 && !seen[key(nx, ny)]) { seen[key(nx, ny)] = 1; st.push([nx, ny]); } } }
          }
        }
        if (k === 5) out.peaks++;
        /* a level is still its tier's kind: sand and water never lifted, rock always above any grass */
        if ((l <= 1 && k !== l) || (l === 3 && k !== 4) || (l === 2 && k > 3)) out.rules = false;
        out.highest = Math.max(out.highest, L(x, y));
        if (x < W - 1) out.tallest = Math.max(out.tallest, Math.abs(L(x, y) - L(x + 1, y)));
        if (y < H - 1) out.tallest = Math.max(out.tallest, Math.abs(L(x, y) - L(x, y + 1)));
      }
      if (Array.from(terrain).join('') !== before) out.same = false;
    }
    seed = keep; buildTerrain(); genObjects();
    out.perWorld = +(out.parts / out.seeds).toFixed(1);
    return out;
  });
  ck('the highest grass is lifted into hills, a few broad ones a world (' + HL.hills + ' hill tiles in ' + HL.parts + ' hills over ' + HL.seeds + ' seeds)', HL.hills > 2000 && HL.perWorld >= 1.5 && HL.perWorld <= 6, HL);
  ck('every hill tile is in a five-by-five square of hill, and there are no peaks', HL.narrow === 0 && HL.peaks === 0, HL);
  ck('no face is taller than 24px and nothing stands higher than 34px (' + HL.tallest + ', ' + HL.highest + ')', HL.tallest <= 24 && HL.highest <= 34 && HL.tallest >= 20, HL);
  ck('only where every tile round it is at least its own kind, so the land still comes down a step at a time', HL.badHill === 0 && HL.rules, HL);
  ck('never in the meadow round home, and the rules\' terrain is untouched', HL.home === 0 && HL.same, HL);
  /* v273: a hill in the meadow's own green had a cliff on its south and, on its
     north and west, one pale line across a lawn: "from one side it looks fine,
     from the other it is a weird strip in the middle". Now every side says it. */
  const HS = await pg.evaluate(() => {
    const keep = seed, out = {}; seed = 17586; buildTerrain(); chunks.clear(); CC_LAND.reset();
    const lum = c => c[0] + c[1] + c[2], t = CC_LAND.tier, hi = CC_LAND.lift;
    for (const [name, ax, ay, qx, qy] of [['north', 1, 0, 0, -1], ['west', 0, 1, -1, 0], ['east', 0, 1, 1, 0], ['south', 1, 0, 0, 1]]) {
      const o = out[name] = { n: 0, top: 0, rim: 0, pale: 0, where: null };
      const S = __find((x, y) => t(x, y) === 3 && [-1, 0, 1].every(i => t(x + ax * i, y + ay * i) === 3 && t(x + qx + ax * i, y + qy + ay * i) === 2 && t(x + 2 * qx + ax * i, y + 2 * qy + ay * i) === 2));
      for (const [x, y] of S) {
        o.n++;
        /* across the edge at its middle: from the hill's top (v < 0) to the low ground (v > 0) */
        const ex = (x + .5 + qx / 2) * TILE, ey = (y + .5 + qy / 2) * TILE - hi(x, y), foot = qy === 1 ? 12 : 0;
        const at = (u, v) => __at(ex + ax * u + qx * v, ey + ay * u + qy * v);
        /* the hill's own green against the meadow's, in what the seed says each tile is */
        const a = __own(x, y).c, b = __own(x + 2 * qx, y + 2 * qy).c;
        if (a[0] - __hex(CC_LAND.green(x, y))[0] > -20 && a[0] - b[0] >= 8) o.top++; else o.where = o.where || [x, y, a, b];
        const mid = (v, k) => { const L = [-16, -8, 0, 8, 16].map(u => lum(at(u, v))).sort((p, q) => p - q); return L[k == null ? 2 : k]; };
        const in1 = mid(-9), low = mid(foot + 24);
        let dark = 1e9, light = 0;
        for (let v = -5; v <= 5; v++) { const m = mid(v); dark = Math.min(dark, m); light = Math.max(light, m); }
        if (dark < Math.min(in1, low) - 20) o.rim++; else o.where = o.where || [x, y, dark, in1, low];
        if (light > Math.max(in1, low) + 20) { o.pale++; o.where = o.where || [x, y, light, in1, low]; }
      }
    }
    seed = keep; buildTerrain(); genObjects(); chunks.clear(); CC_LAND.reset();
    return out;
  });
  const sides = Object.entries(HS);
  ck('a hill is its own, sunnier green, so it is told from the meadow on every side', sides.every(([, o]) => o.n >= 8 && o.top >= o.n * .9), HS);     // the meadow's own tone comes close in a tile or two
  ck('and its edge is a darker rim of turf all round, never a pale line across a lawn', sides.every(([, o]) => o.rim >= o.n * .95 && o.pale === 0), HS);

  console.log('▶ water has depth');
  const Wt = await pg.evaluate(() => {
    const deep = __hex(CC_LAND.SEA);
    const out = {};
    /* open water: water all round, two tiles deep */
    const open = __find((x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (__lv(x + dx, y + dy) !== 0) return false; return true; }).slice(0, 150);
    out.open = open.length;
    out.deep = open.filter(([x, y]) => { const o = __own(x, y); return o.share > .6 && __near(o.c, deep, 6); }).length;   // a fold of light is painted on some
    /* a water tile with land straight north of it: lighter against the shore, darker further out */
    const shore = __find((x, y) => __lv(x, y) === 0 && __lv(x, y - 1) >= 1 && __lv(x - 1, y) === 0 && __lv(x + 1, y) === 0 && __lv(x, y + 1) === 0 && __lv(x - 1, y - 1) >= 1 && __lv(x + 1, y - 1) >= 1);
    out.shore = shore.length;
    const lum = c => c[0] + c[1] + c[2];
    out.steps = shore.filter(([x, y]) => { const a = lum(__at(x * TILE + 24, y * TILE + 5)), b2 = lum(__at(x * TILE + 24, y * TILE + 20)); return a > b2 + 10 && b2 > lum(deep) + 10; }).length;
    /* sand is darker where it is wet: right at the water, against a few pixels up the beach */
    const beach = __find((x, y) => __lv(x, y) === 1 && __lv(x, y + 1) === 0 && __lv(x - 1, y) >= 1 && __lv(x + 1, y) >= 1);
    out.beach = beach.length;
    out.wet = beach.filter(([x, y]) => [12, 24, 36].filter(o => lum(__at(x * TILE + o, y * TILE + 45)) < lum(__at(x * TILE + o, y * TILE + 34)) - 15).length >= 2).length;
    return out;
  });
  ck('open water is the deep blue (' + Wt.open + ' tiles)', Wt.open > 30 && Wt.deep === Wt.open, Wt);
  ck('against a shore it is light and runs down to the deep (' + Wt.shore + ' tiles)', Wt.shore > 5 && Wt.steps === Wt.shore, Wt);
  ck('and the sand is darker where it is wet', Wt.beach > 3 && Wt.wet === Wt.beach, Wt);

  console.log('▶ one step at a time');
  /* water < sand < grass < rock, and no two tiles that touch — corners
     included, the sea outside the map counted as water — differ by more
     than one: grass never runs straight into a lake, rock never onto a
     beach, and the map's edge comes down to sand before the sea. On forty
     seeds. Rock is never moved inside the map (its nodes are the mines),
     and the home meadow is still grass. */
  const J = await pg.evaluate(() => {
    const keep = seed, lv = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : terrain[key(x, y)];
    const out = { seeds: 0, jumps: 0, where: null, rockMoved: 0, home: true, beaches: 0 };
    const raw = window.terrainSteps;
    for (let i = 0; i < 40; i++) {
      seed = 1000 + i * 7919;
      window.terrainSteps = () => {}; buildTerrain(); const before = Array.from(terrain);
      window.terrainSteps = raw; buildTerrain(); out.seeds++;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const t = terrain[key(x, y)], d = Math.min(x, y, W - 1 - x, H - 1 - y);
        if (d >= 2 && before[key(x, y)] === T_ROCKY && t !== T_ROCKY) out.rockMoved++;
        if (before[key(x, y)] === T_GRASS && t === T_SAND) out.beaches++;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          if (Math.abs(t - lv(x + dx, y + dy)) > 1) { out.jumps++; if (!out.where) out.where = [seed, x, y, t, x + dx, y + dy]; }
        }
      }
      for (let y = homePos.y - 3; y <= homePos.y + 3; y++) for (let x = homePos.x - 3; x <= homePos.x + 3; x++)
        if (terrain[key(x, y)] !== T_GRASS) out.home = false;
    }
    seed = keep; buildTerrain(); genObjects();
    return out;
  });
  ck('no two touching tiles are more than one level apart, edge included (' + J.seeds + ' seeds)', J.seeds === 40 && J.jumps === 0, J);
  ck('a beach is cut where grass met water, and rock inside the map never moves', J.beaches > 100 && J.rockMoved === 0, J);
  ck('the meadow round home is still grass', J.home, J);

  console.log('▶ the picture is only a picture');
  const R = await pg.evaluate(() => {
    const before = Array.from(terrain).join('');
    for (let cy = 0; cy < H / CHUNK; cy++) for (let cx = 0; cx < W / CHUNK; cx++) { const c = document.createElement('canvas'); c.width = c.height = 64; CC_LAND.bake(c.getContext('2d'), cx, cy); }
    /* a rounded corner is still a whole tile to the rules */
    const capes = __find((x, y) => __lv(x, y) >= 1 && __lv(x, y - 1) === 0 && __lv(x - 1, y) === 0).slice(0, 20);
    return { same: Array.from(terrain).join('') === before, walk: capes.filter(([x, y]) => terrain[key(x, y)] !== T_WATER).length === capes.length, n: capes.length };
  });
  ck('drawing the ground changes nothing in the world, and a cut corner is still a whole tile of land', R.same && R.walk && R.n > 0, R);

  console.log('▶ the foam');
  const F = await pg.evaluate(async () => {
    const out = {};
    /* count what the foam strokes, chunk by chunk */
    const rec = { strokes: 0, alphas: new Set(), dash: new Set() };
    const fake = { save() {}, restore() {}, set lineCap(v) {}, set lineJoin(v) {}, set strokeStyle(v) {}, set lineWidth(v) {},
      set globalAlpha(v) { rec.alphas.add(v.toFixed(2)); }, set lineDashOffset(v) {}, setLineDash(a) { rec.dash.add(a.join()); }, stroke(p) { if (p instanceof Path2D) rec.strokes++; } };
    CC_LAND.foam(fake, 0, 0, W / CHUNK - 1, H / CHUNK - 1, 1000);
    out.strokes = rec.strokes; out.dashed = rec.dash.has('15,11');
    const a1 = [...rec.alphas].join();
    rec.alphas.clear(); CC_LAND.foam(fake, 0, 0, W / CHUNK - 1, H / CHUNK - 1, 3000);
    out.moves = [...rec.alphas].join() !== a1;
    /* a chunk with no coast in it costs nothing */
    let coastless = 0, coastal = 0;
    for (let cy = 0; cy < H / CHUNK; cy++) for (let cx = 0; cx < W / CHUNK; cx++) {
      let land = false, water = false;
      for (let y = cy * 16; y < cy * 16 + 16; y++) for (let x = cx * 16; x < cx * 16 + 16; x++) {
        if (__lv(x, y) === 0) continue;
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(d => __lv(x + d[0], y + d[1]) === 0)) water = true;
        land = true;
      }
      water ? coastal++ : coastless++;
    }
    out.coastal = coastal; out.coastless = coastless;
    return out;
  });
  ck('two rings are stroked for every chunk that has a coast, and none for one that has not',
    F.strokes === F.coastal * 2 && F.coastal > 3, F);
  ck('the outer ring is broken, and the two fade against each other over time', F.dashed && F.moves, F);

  console.log('▶ the ground is kept in pieces, ahead of the walk, and not for ever');
  const K = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    let inDraw = 0, ahead = 0, drawing = false;
    const bk = CC_LAND.bake; CC_LAND.bake = function () { drawing ? inDraw++ : ahead++; return bk.apply(this, arguments); };
    const frame = () => { drawing = true; draw(performance.now()); drawing = false; };
    follow = false; cam.scale = 1; cam.x = 8 * TILE; cam.y = 40.5 * TILE;
    for (let i = 0; i < 12; i++) { frame(); await wait(40); }      // settle where the walk starts
    inDraw = ahead = 0;
    /* right across the map at twice a robot's pace */
    for (let x = 8 * TILE; x < (W - 8) * TILE; x += TILE * 6 / 60) { cam.x = x; frame(); await wait(16); }
    out.walk = { inDraw, ahead, kept: chunks.size };
    /* a jump far away, pinched right out: many at once */
    cam.x = 20.5 * TILE; cam.y = 20.5 * TILE; cam.scale = .4;
    const per = [];
    for (let i = 0; i < 10; i++) { const n0 = inDraw; frame(); per.push(inDraw - n0); await wait(16); }
    out.burst = per;
    /* everywhere on the map, one screen at a time */
    cam.scale = 1; let most = 0;
    for (let cy = 0; cy < H / CHUNK; cy++) for (let cx = 0; cx < W / CHUNK; cx++) { cam.x = (cx * 16 + 8) * TILE; cam.y = (cy * 16 + 8) * TILE; frame(); await wait(30); most = Math.max(most, chunks.size); }
    out.roam = { most, all: Math.ceil(W / CHUNK) * Math.ceil(H / CHUNK) };
    /* a new seed: nothing kept is true any more */
    const had = chunks.size; seed = 5; buildTerrain(); out.reset = { had, now: chunks.size };
    seed = 20261111; buildTerrain(); genObjects();
    CC_LAND.bake = bk;
    return out;
  });
  ck('walking across the whole map, no chunk is drawn in the frame it appears — each was ready ahead (' + K.walk.ahead + ' ahead)',
    K.walk.inDraw === 0 && K.walk.ahead >= 4, K.walk);
  ck('when many are needed at once, at most two are drawn in a frame', Math.max(...K.burst) <= 2 && K.burst.reduce((a, n) => a + n, 0) >= 2, K.burst);
  ck('a walk over all ' + K.roam.all + ' keeps a dozen at most, not all of them', K.roam.most <= 12 && K.roam.all === 36, K.roam);
  ck('a new seed throws the kept ground away', K.reset.had > 0 && K.reset.now === 0, K.reset);

  console.log('▶ the board of a level is a slab of the same ground');
  const B = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    if (mgState) mgExit(false); academyEnter(0); await wait(500);
    const cv = $('mgCanvas'), cs = getComputedStyle(cv), p = mgState.proj;
    out.slab = cv.classList.contains('slab');
    out.face = /rgb\(178, 125, 72\) 0px 7px 0px/.test(cs.boxShadow) && /rgb\(154, 105, 58\) 0px 10px 0px/.test(cs.boxShadow);
    /* the grid is the canvas, whole: the face is shadow, not pixels of the board */
    const r = cv.getBoundingClientRect(), cell = Math.floor(cv.clientWidth / p.gw);
    /* the canvas is the grid and nothing else: its shape is the board's, columns by rows */
    out.dims = [cv.clientWidth, cv.clientHeight, cv.width, cv.height, p.gw, p.gh];
    out.grid = Math.abs(cv.clientHeight / cv.clientWidth - p.gh / p.gw) < 0.012 && Math.abs(cv.width / cv.height - p.gw / p.gh) < 0.012;
    /* nothing under the board is covered by it: the face ends above the next thing */
    const next = $('mgRead').getBoundingClientRect();
    out.clear = next.top >= r.bottom + 10;
    /* its grass is the world's grass: a corner tile is its own green, not a darkened one */
    const g = cv.getContext('2d'), k = cv.width / cv.clientWidth;
    const px = (x, y) => { const d = g.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data; return [d[0], d[1], d[2]]; };
    const want = __hex(GRASS[0]);                       // tile (0,0)
    out.corner = [[6, 8], [cell - 8, 10], [10, cell - 8], [cell / 2, cell / 2 + 6], [cell - 12, cell - 12]].filter(o => __near(px(o[0], o[1]), want, 4)).length >= 3;
    { const d = g.getImageData(cv.width >> 1, cv.height - 2, 1, 1).data; out.rim = __near([d[0], d[1], d[2]], __hex('#5fa83a'), 8); }
    mgExit(false);
    /* the 3D scene is a view of a sky: no soil under it */
    t3Enter(TOWER_LEVELS[0]); await wait(800);
    out.tower = { slab: $('mgCanvas').classList.contains('slab'), shadow: getComputedStyle($('mgCanvas')).boxShadow };
    mgExit(false); await wait(200);
    return out;
  });
  ck('a flat board stands on the same two-tone face of soil as the plateau', B.slab && B.face, B);
  ck('the face is shadow: the canvas is still exactly the grid, and nothing below it is covered', B.grid && B.clear, B);
  ck('its grass is the world\'s grass, undarkened, with the turf\'s rim along the near edge', B.corner && B.rim, B);
  ck('the 3D board, a view of a sky, has none', B.tower.slab === false && B.tower.shadow === 'none', B.tower);

  console.log('▶ what stands on a terrace stands on it');
  const ST = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const frames = async n => { for (let i = 0; i < n; i++) await new Promise(f => requestAnimationFrame(f)); };
    const out = {};
    document.querySelectorAll('.sheet.open').forEach(e => e.classList.remove('open'));
    const r = R(); stopRobot(r); r.anim = null;
    /* a robot on a hill: its feet are lifted with the hill */
    const hill = __find((x, y) => CC_LAND.tier(x, y) === 3 && __calm(x, y) && !objects.has(key(x, y)))[0];
    r.x = r.rx = hill[0]; r.y = r.ry = hill[1];
    follow = false; cam.scale = 1; cam.x = (hill[0] + .5) * TILE; cam.y = (hill[1] + .5) * TILE;
    await frames(10);
    const g = CC_RIG.botFor(r).anchors.ground;
    out.hillFeet = g && Math.round((hill[1] + .5) * TILE + CC_RIG.FOOT * TILE - CC_LAND.lift(hill[0], hill[1]) - g.y);
    out.hillLift = CC_LAND.lift(hill[0], hill[1]);
    /* half way off a step, half way up it — never a jump at the tile line */
    const up = __find((x, y) => CC_LAND.tier(x, y) === 3 && CC_LAND.tier(x, y - 1) === 2)[0];
    out.mid = Math.round(liftAt(up[0], up[1] - .5) * 10) / 10;
    out.ends = [liftAt(up[0], up[1] - 1), liftAt(up[0], up[1])];
    /* a finger on the hill's lifted centre picks the hill */
    const sx = VW / 2, sy = VH / 2 - CC_LAND.lift(hill[0], hill[1]);
    out.tap = screenTile(sx, sy).slice(0, 2).join() === hill.join();
    /* the foot of a cliff: a tile with a higher one south of it. A finger on
       the lip of the higher one picks it, and what stands behind is hidden by it */
    const foot = __find((x, y) => CC_LAND.tier(x, y + 1) - CC_LAND.tier(x, y) >= 1 && CC_LAND.lift(x, y + 1) - CC_LAND.lift(x, y) >= 18 && !objects.has(key(x, y)) && !objects.has(key(x, y + 1)) && CC_LAND.tier(x - 1, y + 1) === CC_LAND.tier(x, y + 1) && CC_LAND.tier(x + 1, y + 1) === CC_LAND.tier(x, y + 1) &&
      /* bare stone where it is looked at: the edge of a slab in it reads as something drawn there */
      [-9, -6, -3, 3, 6, 9].every(dx => { const wy = (y + .5 + CC_RIG.FOOT) * TILE - CC_LAND.lift(x, y) - 3; return __near(__at((x + .5) * TILE + dx, wy), __at((x + .5) * TILE, wy), 4); }))[0];
    out.foot = foot;
    const Lb = CC_LAND.lift(foot[0], foot[1]), Lf = CC_LAND.lift(foot[0], foot[1] + 1);
    cam.x = (foot[0] + .5) * TILE; cam.y = (foot[1] + .5) * TILE;
    const lipY = (foot[1] + 1) * TILE - (Lf + Lb) / 2;            // inside the band, world px
    out.lipTap = screenTile(VW / 2, VH / 2 + (lipY - cam.y)).slice(0, 2).join() === [foot[0], foot[1] + 1].join();
    r.x = r.rx = foot[0]; r.y = r.ry = foot[1]; r.dir = 2;
    const keepG = LIP_GHOST; LIP_GHOST = 0;
    await frames(10);
    /* a row of screen pixels across the robot's legs, inside the lip's band,
       against the kept ground there */
    const fy = (foot[1] + 1) * TILE - Lb - 2, fx = (foot[0] + .5) * TILE;
    const scr = (wx, wy) => { const d = ctx.getImageData(Math.round((wx - cam.x) * cam.scale * DPR + VW * DPR / 2), Math.round((wy - cam.y) * cam.scale * DPR + VH * DPR / 2), 1, 1).data; return [d[0], d[1], d[2]]; };
    const row = y => [-9, -6, -3, 0, 3, 6, 9].map(dx => __near(scr(fx + dx, y), __at(fx + dx, y), 12));
    const legY = (foot[1] + .5 + CC_RIG.FOOT) * TILE - Lb - 3;
    out.band = [(foot[1] + 1) * TILE - Lf, (foot[1] + 1) * TILE - Lb, legY];
    out.hidden = row(legY).every(Boolean);
    /* …and with the see-through on, it shows faintly */
    LIP_GHOST = keepG; await frames(6);
    out.ghost = row(legY).some(v => !v);
    /* on open ground, nothing is in front of it */
    const open = __find((x, y) => CC_LAND.tier(x, y) === 2 && __calm(x, y) && __calm(x, y + 1) && !objects.has(key(x, y)))[0];
    r.x = r.rx = open[0]; r.y = r.ry = open[1];
    cam.x = (open[0] + .5) * TILE; cam.y = (open[1] + .5) * TILE;
    await frames(10);
    const oy = (open[1] + .5 + CC_RIG.FOOT) * TILE - CC_LAND.lift(open[0], open[1]) - 3, ox = (open[0] + .5) * TILE;
    out.shows = [-9, -6, -3, 0, 3, 6, 9].some(dx => !__near(scr(ox + dx, oy), __at(ox + dx, oy), 12));
    /* a tree stands on its terrace too, with its shade */
    out.cast = typeof CAST === 'object' && !!CAST.tree && !!CAST.rock;
    return out;
  });
  ck('a robot on a hill stands on the hill: its feet lifted by the hill\'s height (' + ST.hillLift + 'px)', ST.hillLift > 16 && Math.abs(ST.hillFeet) <= 2, ST);
  ck('a step is taken in the middle of the crossing, not at the tile line', ST.mid > ST.ends[0] && ST.mid < ST.ends[1], ST);
  ck('a finger finds the tile it sees: a hill\'s lifted top, and the lip of the tile in front', ST.tap && ST.lipTap, ST);
  ck('at the foot of a cliff the cliff is in front of the robot, which still shows through it faintly', ST.hidden && ST.ghost, ST);
  ck('on open ground nothing is drawn in front of it, and what stands throws a shade', ST.shows && ST.cast, ST);

  console.log('▶ it ships');
  const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  ck('terrain.js is loaded before render.js, and is in the service worker\'s list',
    idx.indexOf('js/game/terrain.js') > 0 && idx.indexOf('js/game/terrain.js') < idx.indexOf('js/game/render.js') && sw.includes('"./js/game/terrain.js"'), {});

  ck('no uncaught exceptions', errs.length === 0, errs.slice(0, 3));
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
