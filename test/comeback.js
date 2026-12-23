/* Opening the game again: what a player is met by, and what the first screen
   may not do to the world behind it.
   - nothing is saved before ▶ Play: somebody who only looked at the first
     screen is still new, and a night's work is not cut short by a look
   - a child who closed the game half way through the first six lessons comes
     back to the lesson they stopped at; who left it for the world, to the world
   - the line under ▶ Play says what is waiting, only when something is
   - the robot that waves is their own
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/comeback.js */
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
  const errs = [];
  const phone = async (he) => {
    const cx = await b.newContext({ viewport: he ? { width: 440, height: 956 } : { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: he ? 'he-IL' : 'en-US' });
    const pg = await cx.newPage(); pg.on('pageerror', e => errs.push(String(e)));
    return pg;
  };
  const saved = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('codecraft_save_v1')));
  const where = pg => pg.evaluate(() => ({ level: mgState ? mgState.proj.id : null, coach: $('coach').classList.contains('show') }));
  const line = pg => pg.evaluate(() => ($('contBtn') || {}).textContent || '');
  /* put a save on this device, with some of it changed, and open the game on it */
  const openWith = async (pg, f, arg) => {
    await pg.evaluate(([f, arg]) => { const d = JSON.parse(localStorage.getItem('codecraft_save_v1'));
      eval('(' + f + ')')(d, arg); saveOff = true; localStorage.setItem('codecraft_save_v1', JSON.stringify(d)); }, [String(f), arg]);
    await pg.reload(); await wait(1200);
  };

  /* ---------------------------------------------------------------- */
  console.log('▶ looking at the first screen changes nothing');
  let pg = await phone();
  await pg.goto(APP); await wait(9300);          // the autosave's eight seconds, and a bit
  await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange')); });
  ck('nobody pressed ▶ Play, so nothing is saved', await saved(pg) === null);
  await pg.reload(); await wait(1200);
  ck('and there is nothing to welcome back', await line(pg) === '');
  await pg.tap('#playBtn'); await wait(2000);
  ck('a player who only looked is still new: ▶ Play is lesson 1', (await where(pg)).level === 't_move', await where(pg));

  /* a world whose robot was left running eight hours ago */
  await pg.evaluate(() => { mgExit(false); navHome(); tut.done = true;
    TUTS.slice(0, ACADEMY_CORE).forEach(t => player.academy[t.id] = 1); totals.collected = 9; totals.earned = 9;
    robots[0].program = [{ t: 'forever', uid: uid(), body: [{ t: 'move', uid: uid() }] }]; startRobot(robots[0]); saveNow(); });
  const H8 = 8 * 3600e3;
  await openWith(pg, (d, h) => { d.savedAt = Date.now() - h; }, H8);
  ck('the first screen says the robots worked', /robots worked/i.test(await line(pg)), await line(pg));
  await wait(8600);
  const S = await saved(pg);
  ck('eight seconds on the first screen do not cut the night short', Date.now() - S.savedAt > H8, Math.round((Date.now() - S.savedAt) / 60000) + ' min ago');
  await pg.tap('#playBtn'); await wait(3500);
  ck('and the night is counted from when they left', await pg.evaluate(() => !!(player.night && player.night.r && player.night.r.away > 7.9 * 3600e3)),
    await pg.evaluate(() => player.night && player.night.r && player.night.r.away));
  await wait(6000);
  ck('once they play, the game saves itself again', Date.now() - (await saved(pg)).savedAt < 12000);
  await pg.context().close();

  /* ---------------------------------------------------------------- */
  console.log('▶ half way through the lessons');
  pg = await phone();
  await pg.goto(APP); await wait(1200); await pg.tap('#playBtn'); await wait(2000);
  await pg.evaluate(() => saveNow());
  await openWith(pg, d => { d.player.academy = { t_move: 1, t_turn: 1 }; });
  ck('the first screen says which lesson is next', /lesson 3\b/i.test(await line(pg)), await line(pg));
  await pg.tap('#playBtn'); await wait(2000);
  ck('▶ Play goes on from it, and the world\'s coach waits', JSON.stringify(await where(pg)) === JSON.stringify({ level: 't_chop', coach: false }), await where(pg));
  await openWith(pg, d => { d.player.academy = {}; });
  await pg.tap('#contBtn'); await wait(2000);
  ck('closed in the middle of lesson 1: lesson 1 (and the line is a way in too)', (await where(pg)).level === 't_move', await where(pg));
  await openWith(pg, d => { d.player.academy = { t_move: 1 }; d.totals.collected = 1; });
  ck('who left it for the world has no lesson pressed on them', !/lesson/i.test(await line(pg)), await line(pg));
  await pg.tap('#playBtn'); await wait(2200);
  ck('they are met by the world', (await where(pg)).level === null, await where(pg));
  ck('whose bar still says how many lessons are left', await pg.evaluate(() => journeyNext().id === 'academy'));
  await openWith(pg, d => { d.player.academy = { t_move: 1 }; d.totals.collected = 0; d.robots[0].program = [{ t: 'move' }]; });
  await pg.tap('#playBtn'); await wait(2000);
  ck('a program written in the world counts as having been there', (await where(pg)).level === null, await where(pg));
  await openWith(pg, d => { d.tutDone = false; d.robots[0].program = []; for (const id of ['t_move', 't_turn', 't_chop', 't_collect', 't_loop', 't_if']) d.player.academy[id] = 1; });
  await pg.tap('#playBtn'); await wait(2200);
  ck('a graduate who has not touched the world yet gets its coach', JSON.stringify(await where(pg)) === JSON.stringify({ level: null, coach: true }), await where(pg));

  /* ---------------------------------------------------------------- */
  console.log('▶ the line under ▶ Play is true');
  await openWith(pg, d => { d.tutDone = true; d.totals.collected = 5; d.player.lastGift = new Date().toDateString(); d.player.days = 3; });
  ck('the same day again: no gift is waiting, and none is promised', await line(pg) === '', await line(pg));
  await openWith(pg, d => { d.player.lastGift = new Date(Date.now() - 864e5).toDateString(); d.player.days = 3; });
  ck('a new day: the day the gift will say', /Day 4\b/.test(await line(pg)), await line(pg));
  await pg.tap('#playBtn'); await wait(2600);
  ck('and it says it', await pg.evaluate(() => player.days) === 4);
  await pg.context().close();

  /* ---------------------------------------------------------------- */
  console.log('▶ who waves');
  pg = await phone();
  await pg.goto(APP); await wait(1200);
  const face = () => pg.evaluate(async () => {
    /* the wave runs on the clock: hold it still, and ask twice, dressed and plain */
    const f = o => { const c = document.createElement('canvas'); c.width = 220; c.height = 190; const g = c.getContext('2d');
      CC_RIG.drawStill(g, 110, 178, 1.72, .25, o.color, CC_RIG.pose('idle', 0, 0, { fs: 0 }), { t: 0, kind: o.kind, wear: o.wear }); return c; };
    const sum = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } return [r / n, g / n, b / n].map(Math.round); };
    const r = robots[0];
    return { screen: sum($('splashBot')), mine: sum(f({ color: safeColor(r.color), kind: r.kind, wear: { hat: r.hat, outfit: r.outfit, shoes: r.shoes } })),
      robo: sum(f({ color: '#ffb830', kind: 'robo', wear: {} })) };
  });
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  let F = await face();
  ck('somebody new is met by Robo', far(F.screen, F.robo) < 12, F);
  await pg.tap('#playBtn'); await wait(1800);
  await pg.evaluate(() => { mgExit(false); navHome(); robots[0].color = '#3f8cff'; robots[0].kind = 'robo'; robots[0].hat = '🎩'; robots[0].outfit = 'cape'; saveNow(); });
  await openWith(pg, d => { d.totals.collected = 1; });
  F = await face();
  ck('and a player who comes back by their own robot, as they dressed it', far(F.screen, F.mine) < 14 && far(F.screen, F.robo) > 40, F);
  await pg.context().close();

  /* ---------------------------------------------------------------- */
  console.log('▶ in Hebrew');
  pg = await phone(true);
  await pg.goto(APP); await wait(1200); await pg.tap('#playBtn'); await wait(2000);
  await pg.evaluate(() => saveNow());
  await openWith(pg, d => { d.player.academy = { t_move: 1, t_turn: 1, t_chop: 1 }; });
  const h1 = await line(pg);
  ck('the lesson line', /שיעור 4/.test(h1) && !/[A-Za-z]/.test(h1), h1);
  await openWith(pg, d => { d.totals.collected = 1; d.savedAt = Date.now() - 3 * 3600e3; d.robots[0].program = [{ t: 'forever', body: [{ t: 'move' }] }]; d.robots[0].run = 1; });
  const h2 = await line(pg);
  ck('the robots\' line', /הרובוטים/.test(h2) && !/[A-Za-z]/.test(h2), h2);
  await openWith(pg, d => { d.robots[0].run = 0; d.player.lastGift = ''; d.player.days = 6; });
  const h3 = await line(pg);
  ck('the day\'s line', /יום 7/.test(h3) && !/[A-Za-z]/.test(h3), h3);
  await pg.context().close();

  ck('no uncaught exceptions', errs.length === 0, errs.slice(0, 3));
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
