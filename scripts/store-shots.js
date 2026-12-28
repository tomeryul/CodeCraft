/* The App Store's pictures, taken from the game itself: seven screens, in the two
   sizes and the two languages the store page has. They used to be taken by hand,
   and showed the game of fifty versions ago.

   Run: NODE_PATH=/opt/node22/lib/node_modules node scripts/store-shots.js [he|en-US] [iphone|ipad]
   Without them all four sets, two at a time: a minute and a half.
   OUT=/tmp/shots puts them somewhere else, to look at first. Then LOOK at them:
   fastlane sends the folder as it is (docs/store-listing.md). */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = process.env.OUT || path.join(ROOT, 'fastlane', 'screenshots');
const LANGS = { 'en-US': 'en', he: 'he' };
/* what the store takes is 1320x2868 and 2064x2752, and nothing else */
const SIZES = {
  iphone: { width: 440, height: 956, k: 3 },
  ipad: { width: 1032, height: 1376, k: 2 }
};
const fixture = f => fs.readFileSync(path.join(ROOT, 'test', 'fixtures', f), 'utf8');

/* Each is run in the page and left as it is to be seen; the number is how long
   it takes to come to rest. `S` is what they share: see the page's own half below. */
const SCENES = [
  /* the town, at work */
  ['01-world', 3500, () => {
    S.crew(); follow = false; cam.scale = innerWidth > 800 ? 1.3 : .8;
    cam.x = (homePos.x + 1) * TILE; cam.y = (homePos.y + 1.5) * TILE;
  }],
  /* a level, its answer on the desk */
  ['02-level', 900, async () => {
    const p = PUZZLE_PACKS.find(p => p.id === 'machine'), i = p.stages.length - 1;
    packEnter(p, i); await S.wait(700);
    applyProg(R(), { main: p.stages[i].sol, routines: {} }); renderProgram(); programChanged();
  }],
  /* the same thing in real Python */
  ['03-python', 900, async () => {
    const l = PY_TRACK.length - 1;
    pyTrackEnter(l); await S.wait(900);
    $('pyEdit').focus(); CC_PY.type(PY_TRACK[l].py);
  }],
  /* the way down that is run */
  ['04-run-rocky', 700, () => {
    player.chase = { v: 1, i: 2, c: 3, lv: 1, top: [0, 187, 120, 60], gems: 640, fr: { 0: 2, 1: 1, 2: 1 }, team: [0, 1], runs: 9 };
    villageSync(); chaseShow();
    CHASE_DOWN(1, 'perfect', 7, { rec: player.chase, until: () => { const g = CC_CHASEKEYS.cur(); return g && g.kind === 'write' && CC_CHASE.r.gates > 3; } });
    /* the first half of what this gate asks is written */
    const K = CHASE_PLAYER('perfect', 1).keys(CC_CHASEKEYS.cur());
    for (const k of K.slice(0, K.length >> 1)) document.querySelector('#chase .ch-play ' + k).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    CC_CHASEUI.hold(false);
  }],
  /* height */
  ['05-tower3d', 2600, async () => {
    t3Enter(TOWER_LEVELS[0]); await S.wait(800);
    const B = (t, o) => Object.assign(newBlock(t), o);
    R().program = [B('build'), B('climb'), B('repeat', { n: 2, body: [B('build')] }), B('climb'), B('repeat', { n: 3, body: [B('build')] }), B('climb')];
    reUid(R().program); renderProgram(); programChanged(); await S.wait(400);
    $('runBtn').click();
  }],
  /* the road of a hundred levels */
  ['06-path', 1200, () => {
    for (let i = 0; i < 4; i++) player.stars['pack_maze_' + i] = 3;
    player.stars.pack_gap_0 = 3; player.stars.pack_gap_1 = 2; player.today = null; todayStop('pack_gap_1'); 
    hubOpen(); hubPage('puzzles');
  }],
  /* a building of the village, made in HTML by the player */
  ['07-workshop', 900, () => { player.village = { open: 1, n: 3, got: Object.assign({}, VILLAGE[3].need), ready: Date.now(), mk: 2 }; villageSync(); workOpen('forge'); }]
];

/* the page's own half */
const shared = () => {
  window.S = {
    wait: ms => new Promise(r => setTimeout(r, ms)),
    /* four robots at work, each of its own kind */
    crew() {
      const B = (t, o) => Object.assign(newBlock(t), o);
      const work = [['robo', 'tree', 'chop', 1, 1], ['timber', 'tree', 'chop', -3, 2], ['rocky', 'rock', 'mine', 2, 6], ['sabli', 'tree', 'chop', 2, -3]];
      work.forEach(([kind, to, act, dx, dy], i) => {
        const r = robots[i]; r.kind = kind; r.name = ROBOT_KINDS[kind].name + '-' + (i + 1); r.x = r.rx = homePos.x + dx; r.y = r.ry = homePos.y + dy;
        r.program = [B('forever', { body: [B('goNear', { opt: to }), B(act)] })]; reUid(r.program); startRobot(r);
      });
    }
  };
};

(async () => {
  const [lang, size] = ['he', 'en-US'].includes(process.argv[2]) ? process.argv.slice(2) : [null, process.argv[2]];
  const only = (process.env.ONLY || '').split(',').filter(Boolean);
  const browser = await chromium.launch();
  const bad = [];

  async function set(folder, device) {
    const { width, height, k } = SIZES[device];
    const cx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: k, hasTouch: true, isMobile: true, locale: LANGS[folder] === 'he' ? 'he-IL' : 'en-US' });
    fs.mkdirSync(path.join(OUT, folder), { recursive: true });
    for (const [name, rest, scene] of SCENES) {
      if (only.length && !only.includes(name)) continue;
      const pg = await cx.newPage();
      pg.on('pageerror', e => bad.push(folder + ' ' + device + ' ' + name + ': ' + e));
      await pg.addInitScript(([l, w]) => { localStorage.setItem('codecraft_lang', l); localStorage.setItem('codecraft_save_v1', w); }, [LANGS[folder], fixture('world-v298.json')]);
      await pg.goto('file://' + path.join(ROOT, 'index.html'));
      await pg.waitForFunction(() => window.CC_ERR && CC_ERR.booted);
      await pg.evaluate(shared);
      await pg.evaluate(fixture('chase-player.js'));
      await pg.evaluate(() => { muted = true; $('playBtn').click(); });
      await pg.waitForFunction(() => started);
      await pg.waitForTimeout(1500);
      await pg.evaluate(() => { document.querySelectorAll('#ccCele').forEach(e => e.remove()); powerDialogClose(); navHome(); HELD.length = 0;
        sheetFull = true; $('editor').classList.add('max'); market.order = null; player.fresh = true;
        player.jobs.hi = 1; player.deep = { g: 1, o: 1, i: 1 }; player.chase = { v: 1, i: 1 }; villageSync(); });
      await pg.evaluate('(' + scene + ')()');
      await pg.waitForTimeout(rest);
      await pg.evaluate(() => { $('toasts').textContent = ''; });
      /* a JPEG, which the store takes as well: as PNG the 28 of them are 50 MB */
      await pg.screenshot({ path: path.join(OUT, folder, device + '_' + name + '.jpg'), type: 'jpeg', quality: 88 });
      await pg.close();
    }
    await cx.close();
  }

  const sets = [];
  for (const f of Object.keys(LANGS)) for (const d of Object.keys(SIZES)) if ((!lang || f === lang) && (!size || d === size)) sets.push([f, d]);
  const next = async () => { while (sets.length) await set(...sets.shift()); };
  await Promise.all([next(), next()]);
  await browser.close();
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
})();
