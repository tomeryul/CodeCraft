/* 🌙 The night shift, and the building that waits for the player
   (js/game/night.js, js/game/village.js).

   The rules a child relies on: a robot that was running when the game
   closed keeps working while it is closed, for at most the night's hours;
   what it brought is really there in the morning; a robot that stopped is
   named with the reason, and the report's button goes straight to its
   program; a robot that was not running rests; a short break is not a
   night and a clock put back gives nothing; a build site that has
   everything is the player's to make (v290), one building a day: the next
   from the first 4 a.m. after the last one went up, and one that waits says
   so by the hour ("4 a.m.", never "tomorrow"); the FIRST does not wait (v257);
   nothing goes up by itself; and a site the night filled is the first line
   of the morning's report, with the way to making it.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/night.js */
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

async function boot(b, locale) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  /* the page's clock starts at nine in the morning whatever the hour is
     here: between midnight and 4 a.m. "last night" has no dawn in it yet,
     and this suite used to fail for those four hours of every day */
  await pg.addInitScript(() => {
    const D = Date, nine = new D(); nine.setHours(9, 0, 0, 0);
    const off = nine.getTime() - D.now();
    window.Date = class extends D {
      constructor(...a) { if (a.length) super(...a); else super(D.now() + off); }
      static now() { return D.now() + off; }
    };
  });
  await pg.goto(APP); await wait(1100);
  await pg.evaluate(() => ageSet(true)); await wait(400);
  await pg.evaluate(() => $('playBtn').click()); await wait(1500);
  /* a player on day two: the Academy done, the journey done, the Camp built */
  await pg.evaluate(() => {
    player.academy = player.academy || {}; TUTS.slice(0, ACADEMY_CORE).forEach(t => player.academy[t.id] = 1);
    if (mgState) mgExit(false); navHome(); muted = true;
    player.fresh = false; tut.done = true;
    totals.collected = Math.max(200, totals.collected); totals.earned = Math.max(600, totals.earned); player.orders = 1;
    const js = journeyState(); for (const s of JOURNEY) js.claimed[s.id] = 1;
    const v = villageState(); v.open = 1; v.n = 1; v.got = {}; v.ready = 0; villageSync();
    checkUnlocks(); HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    window.__loop = (res, act, to) => [{ t: 'forever', uid: 'f' + res + to, body: [{ t: 'goNear', opt: res }, { t: act },
      { t: 'if', cond: 'bagFull', body: [{ t: 'goNear', opt: to }, { t: 'drop' }], els: [] }] }];
    window.__go = (r, prog) => { r.program = prog; r.frames = [{ blocks: r.program, i: 0, reps: 1 }]; r.running = true; r.wait = 0; };
    window.__night = (away, from) => new Promise(res => nightRun(away, from, res));
    updateHud();
  });
  return { pg, errs };
}

(async () => {
  const b = await chromium.launch(LAUNCH);
  const { pg, errs } = await boot(b, 'en-US');

  console.log('▶ how long a night is');
  const H = await pg.evaluate(() => {
    const v = villageState(), out = {};
    v.n = 0; out.none = nightHours();
    v.n = 1; out.camp = nightHours();
    v.n = 6; out.all = nightHours();
    v.n = 1;
    return out;
  });
  ck('six hours to start, eight with the Builders\' Camp, sixteen with the whole village',
    H.none === 6 && H.camp === 8 && H.all === 16, H);

  console.log('▶ a robot that was running is still running after a reload');
  const R0 = await pg.evaluate(() => {
    while (robots.length < 4) { const p = robotSpot(); robots.push(makeRobot(p.x, p.y)); }
    __go(robots[0], __loop('tree', 'chop', 'market'));
    robots[1].running = false; robots[1].program = [{ t: 'chop', uid: 'c1' }];
    const d = buildSave();
    const run = d.robots.map(r => r.run);
    robots[0].running = false;
    applySave(JSON.parse(JSON.stringify(d)));
    return { run, back: robots[0].running, at: robots[0].frames && robots[0].frames.length === 1 && robots[0].frames[0].i === 0,
      idle: robots[1].running };
  });
  ck('the save says which robots were running', R0.run[0] === 1 && R0.run[1] === 0, R0);
  ck('…and those start again from the top of their program, the others stay still', R0.back && R0.at && R0.idle === false, R0);

  console.log('▶ a night of 9 hours 36 minutes');
  const N = await pg.evaluate(async () => {
    const v = villageState(); v.n = 1; v.got = {}; v.ready = 0;
    __go(robots[0], __loop('tree', 'chop', 'market'));                     // works all night
    __go(robots[1], [{ t: 'goNear', uid: 'g', opt: 'tree' }, { t: 'chop', uid: 'c' }]);  // its program ends
    __go(robots[2], [{ t: 'forever', uid: 'f2', body: [{ t: 'goNear', uid: 'g2', opt: 'tree' }, { t: 'chop', uid: 'c2' }] }]); // never empties its bag
    robots[3].running = false; robots[3].program = [];                        // rests
    const idlePos = [robots[3].x, robots[3].y];
    const c0 = coins, e0 = totals.earned, k0 = totals.collected;
    const away = 9.6 * 3600000, from = Date.now() - away;
    const t0 = performance.now();
    const R = await __night(away, from);
    const ms = performance.now() - t0;
    const by = n => R.bots.find(x => x.name === robots[n].name) || null;
    return { now: Date.now(), ms, hours: R.hours, cap: R.cap, nb: R.bots.length, idle: R.idle, coins: coins - c0, rc: R.coins,
      earned: totals.earned - e0, got: totals.collected - k0, tot: R.tot,
      b0: by(0), b1: by(1), b2: by(2), idleStill: robots[3].x === idlePos[0] && robots[3].y === idlePos[1] && !robots[3].running,
      sound: typeof sfx === 'function' && !/function\(\)\{\}/.test(String(window.sfx).replace(/\s/g, '')),
      busy: nightBusy };
  });
  console.log(`    (the night took ${Math.round(N.ms)} ms here)`);
  ck('the robots worked the night\'s hours, not the whole absence', N.hours === 8 && N.cap === 8, N);
  ck('three robots in the report; the one that was not running is listed as resting',
    N.nb === 3 && N.idle.length === 1, N);
  ck('what was sold is really in the purse, and counted (a level-up\'s coins on top, never multiplied by the night)',
    N.rc > 0 && N.coins >= N.rc && N.coins - N.rc < 400 && N.earned >= N.rc * 0.9 && N.got > 0, N);
  ck('the robot on a forever loop worked all night', N.b0 && !N.b0.stop && N.b0.to === 'market' && N.b0.res === 'wood', N.b0);
  ck('a program that came to an end is named as the reason', N.b1 && N.b1.stop && N.b1.stop.why === 'ended', N.b1);
  ck('a bag that filled and was never emptied is named as the reason', N.b2 && N.b2.stop && N.b2.stop.why === 'bag', N.b2);
  ck('a stop has a time between going and coming back',
    /* by the page's clock, which says nine in the morning: read off this one it failed from nine past nine on */
    [N.b1, N.b2].every(x => x && x.stop.at >= N.now - 9.6 * 3600000 - 60000 && x.stop.at <= N.now), [N.now, N.b1, N.b2]);
  ck('the resting robot did not move', N.idleStill, N);
  ck('the world\'s sounds and the HUD are back on after the night', N.sound && N.busy === false, N);
  ck('a night is worked out quickly (under 4 s even here)', N.ms < 4000, Math.round(N.ms));

  console.log('▶ what is not a night');
  const no = await pg.evaluate(() => {
    const out = {};
    out.short = nightCheck(10 * 60000, Date.now() - 10 * 60000);
    out.back = nightCheck(-3600000, Date.now() + 3600000);
    const all = robots.map(r => r.running); robots.forEach(r => r.running = false);
    out.nobody = nightCheck(8 * 3600000, Date.now() - 8 * 3600000);
    robots.forEach((r, i) => r.running = all[i]);
    const f = player.fresh, ac = player.academy, lv = player.level; player.academy = {}; player.fresh = true; player.level = 1;
    out.lesson = nightCheck(8 * 3600000, Date.now() - 8 * 3600000);
    player.academy = ac; player.fresh = f; player.level = lv;
    return out;
  });
  ck('ten minutes away is not a night, and a clock put back gives nothing', no.short === false && no.back === false, no);
  ck('no robot running and nothing to build: no report', no.nobody === false, no);
  ck('before the Academy is done there is no night', no.lesson === false, no);

  console.log('▶ the first building can be made the moment it has everything');
  const C = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const cele = async () => { for (let i = 0; i < 40 && !document.querySelector('#ccCele'); i++) await w(100);
      const t = document.querySelector('#ccCele') ? document.querySelector('#ccCele').textContent : '';
      document.querySelectorAll('#ccCele').forEach(e => e.remove()); HELD.length = 0; await w(50); return t; };
    const camp = () => { const v = villageState(); v.n = 0; v.ready = 0; v.up = 0; v.got = {}; villageSync();
      Object.assign(v.got, villageCur().need); return v; };
    window.ccBuildNow = 0; navHome(); HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    const out = {};
    /* while playing: the delivery that fills it is cheered, and it is the player's turn */
    let v = camp();
    out.now = villageCheck(); out.n = v.n; out.ready = !!v.ready; out.can = villageCanMake();
    out.cele = await cele();
    updateHud(); await w(1200); out.alone = v.n;             // nobody made it: it is still a site
    /* a save from before: it filled hours ago and waited for 4 a.m. */
    v = camp(); v.ready = Date.now() - 4 * 3600000; delete v.up;
    updateHud(); out.oldCan = villageCanMake() && v.n === 0; out.oldBar = villageStep().title;
    /* filled inside a night's sample: noted, and not said there */
    v = camp(); nightBusy = true; HELD.length = 0;
    out.inSample = villageCheck(); out.sampleReady = !!v.ready; out.sampleSaid = HELD.length;
    nightBusy = false;
    villageWake(); out.wakeN = v.n;
    /* made and put down: it stands, and pays once */
    const c0 = coins; out.up = villageRaise(); out.upN = v.n; out.paid = coins - c0; out.stands = !!townFind('camp'); out.dated = v.up > 0;
    await w(1500); await cele();
    return out;
  });
  ck('the last wood lands: it is ready at once, and nothing goes up by itself', C.now === false && C.n === 0 && C.ready && C.can && C.alone === 0, C);
  ck('and that is cheered at once', /EVERYTHING IS HERE/.test(C.cele) && /Camp/.test(C.cele), C);
  ck('a save whose Camp was waiting for the night can make it now', C.oldCan && /Make the Builders' Camp/.test(C.oldBar), C);
  ck('filled by the night: noted inside the sample, said by the report and not over it', C.inSample === false && C.sampleReady && !C.sampleSaid && C.wakeN === 0, C);
  ck('put down it stands, pays once and remembers the day', C.up === true && C.upN === 1 && C.paid === 60 && C.stands && C.dated, C);

  console.log('▶ one building a day: the next from 4 a.m.');
  const B = await pg.evaluate(async () => {
    const out = {};
    const v = villageState(), at = (days, h) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(h, 0, 0, 0); return d.getTime(); };
    v.n = 1; v.ready = 0; v.got = {}; villageSync(); Object.assign(v.got, villageCur().need);
    v.up = Date.now(); HELD.length = 0;
    out.check = villageCheck(); out.can = villageCanMake(); out.due = villageDue(); out.n = v.n;
    out.news = HELD.map(h => h.key).join('|') + document.getElementById('toasts').textContent;
    out.bar = villageStep().title; out.hint = villageStep().hint;
    const tx = h => { const d = document.createElement('div'); d.innerHTML = h; return d; };
    const card = tx(vcHTML(v.n)), plan = tx(villagePlan(v.n));
    out.card = card.textContent; out.plan = plan.textContent; out.btn = !!card.querySelector('[data-act="make"]') || !!plan.querySelector('#vilMake');
    out.make = villageMake();
    /* the day is the builders': it turns at 4 a.m. */
    v.ready = Date.now();
    v.up = at(-1, VIL_DAWN + 1); out.nextDay = villageCanMake();        // yesterday
    v.up = at(0, VIL_DAWN - 1); out.beforeDawn = villageCanMake();      // today, before 4 (the page's clock says nine)
    v.up = at(0, VIL_DAWN + 1); out.sameDay = villageCanMake();
    const c2 = tx(vcHTML(v.n));
    v.up = at(-1, VIL_DAWN + 1); out.btn2 = !!tx(vcHTML(v.n)).querySelector('[data-act="make"]') && !!tx(villagePlan(v.n)).querySelector('#vilMake') && !c2.querySelector('[data-act="make"]');
    return out;
  });
  ck('the same day a full site waits: not made, not due', B.check === false && B.can === false && B.due === false && B.n === 1 && B.make === false, B);
  ck('it says from what hour, on the news, the bar, the card and the page, and never "tomorrow"',
    [B.news, B.hint, B.plan].every(t => /4 a\.m\./.test(t || '')) && /One building a day/.test(B.card) && ![B.news, B.hint, B.card, B.plan].some(t => /tomorrow|Built tonight/i.test(t || '')) && !B.btn, B);
  ck('from the first dawn after the last one went up it can be made, and there is a button', B.nextDay && B.beforeDawn && !B.sameDay && B.btn2, B);

  console.log('▶ the morning: the report, and the way to the building');
  const M = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    const v = villageState(), st = villageCur();
    v.got = Object.assign({}, st.need);
    const y = new Date(); y.setDate(y.getDate() - 1); y.setHours(22, 0, 0, 0);
    v.ready = y.getTime(); v.up = y.getTime() - 6 * 3600000;
    __go(robots[0], __loop('tree', 'chop', 'market'));
    HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove()); navHome();
    /* the game opens on the save: the world ticks before the night is read */
    nightFrom = y.getTime();
    updateHud();
    nightBoot();
    for (let i = 0; i < 80 && !$('quests').classList.contains('open'); i++) await w(100);
    out.sheet = $('quests').classList.contains('open');
    out.cele = !!document.querySelector('#ccCele');
    out.title = document.querySelector('#quests .m-head h3').textContent;
    out.first = (document.querySelector('#questList .nt-rep > .nt-built:first-child') || {}).textContent || '';
    out.badge = $('pwBtn').classList.contains('badge');
    /* both of the button's pseudo-elements once drew a dot, side by side (v278) */
    out.dots = ['::before', '::after'].filter(p => !/^(none|normal)$/.test(getComputedStyle($('pwBtn'), p).content)).length;
    out.n = v.n;
    $('ntMake').click(); await w(500);
    out.works = $('works').classList.contains('open') && !$('quests').classList.contains('open');
    out.seen = nightState().seen; out.badgeAfter = $('pwBtn').classList.contains('badge');
    navHome(); await w(400);
    /* read instead of made: "Collect it all" is the world */
    nightState().seen = 0; nightShow(); await w(500);
    document.querySelector('#questList .nt-go').click(); await w(500);
    out.closed = !document.querySelector('.sheet.open') && nightState().seen === 1;
    HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    return out;
  });
  ck('the report opens on its own, with a greeting', M.sheet && !M.cele && /Good morning|Welcome back/.test(M.title), M);
  ck('the site that has everything is the first thing in it, with its button', /Sawmill/.test(M.first) && /has everything/.test(M.first) && /Make it/.test(M.first) && M.n === 1, M);
  ck('the 🏝️ button carries a dot until it is read', M.badge && !M.badgeAfter, M);
  ck('and it is one dot, not two', M.dots === 1, M.dots);
  ck('its button opens the making of it', M.works && M.seen === 1, M);
  ck('"Collect it all" goes back to the world', M.closed, M);

  console.log('▶ the report\'s button goes to the program');
  const F = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const n = nightState();
    n.r = { at: Date.now(), from: Date.now() - 8 * 3600000, away: 8 * 3600000, hours: 8, cap: 8, idle: [], tot: { wood: 4 }, coins: 0, built: [],
      bots: [{ name: robots[2].name, kind: 'robo', color: robots[2].color, idx: 2, res: 'wood', n: 4, to: 'bag', coins: 0,
        stop: { at: Date.now() - 3600000, why: 'bag' } }] };
    n.seen = 0;
    powerSheet(); await w(500);
    const out = { why: ($('questList').querySelector('.nt-why') || {}).textContent || '' };
    $('questList').querySelector('.nt-fix').click(); await w(600);
    out.sel = selRobot; out.closed = !$('quests').classList.contains('open');
    out.editor = $('editor').classList.contains('open');
    navHome(); await w(300);
    return out;
  });
  ck('a stopped robot says why, with a button', /full/.test(F.why) && /Fix the program/.test(F.why), F);
  ck('the button opens that robot\'s program', F.sel === 2 && F.closed && F.editor, F);

  console.log('▶ a save from a file');
  const S = await pg.evaluate(() => {
    player.night = { r: 'x', seen: 'yes' }; const a = nightState();
    player.night = [1]; const b2 = nightState();
    player.night = { r: { bots: 3 } }; const c = nightState();
    return { a: a.r === null && a.seen === 1, b: !Array.isArray(player.night) && b2.seen === 0, c: c.r === null };
  });
  ck('a report of the wrong shape is dropped, not drawn', S.a && S.b && S.c, S);

  console.log('▶ in Hebrew');
  const he = await boot(b, 'he-IL');
  const heOut = await he.pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    while (robots.length < 2) { const p = robotSpot(); robots.push(makeRobot(p.x, p.y)); }
    __go(robots[0], __loop('tree', 'chop', 'market'));
    __go(robots[1], [{ t: 'goNear', uid: 'g', opt: 'tree' }, { t: 'chop', uid: 'c' }]);
    const R = await __night(9 * 3600000, Date.now() - 9 * 3600000);
    R.built = ['camp']; R.ready = null;
    const n = nightState(); n.r = R; n.seen = 0;
    powerSheet(); await w(600);
    const names = robots.map(r => r.name);
    let t = document.querySelector('#quests .m-head').textContent + ' ' + $('questList').textContent;
    for (const nm of names) t = t.split(nm).join(' ');
    const out = { t, btn: $('pwBtn').getAttribute('aria-label') };
    /* a site waiting for 4 a.m., in Hebrew: the card and the bar */
    navHome(); HELD.length = 0; window.ccBuildNow = 0;
    const v = villageState(); v.n = 1; v.ready = 0; v.got = {}; villageSync();
    Object.assign(v.got, villageCur().need); v.up = Date.now(); villageCheck();
    villageCardOpen(); await w(400);
    out.card = $('vilCard').textContent.split(robots[0].name).join(' ');
    out.bar = ccTr(villageStep().title) + ' ' + ccTr(villageStep().hint);
    villageCardClose(); await w(300);
    return out;
  });
  const latin = s => (s.match(/[A-Za-z]{3,}/g) || []);
  ck('the morning report is Hebrew (robots\' names aside)', latin(heOut.t).length === 0 && /בוקר טוב|ברוך שובך/.test(heOut.t), latin(heOut.t));
  ck('VoiceOver reads the 🏝️ button in Hebrew', heOut.btn === 'היום', heOut.btn);
  ck('a waiting site says its hour in Hebrew, card and the bar\'s words', latin(heOut.card).length === 0 && /מבנה אחד ביום/.test(heOut.card) &&
    latin(heOut.bar).length === 0 && /4 לפנות בוקר/.test(heOut.bar), { card: heOut.card, bar: heOut.bar });

  ck('no page errors', errs.length === 0 && he.errs.length === 0, errs.concat(he.errs));
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close();
  process.exit(fail ? 1 : 0);
})();
