/* 🔊 The sound of the game (js/game/sound.js).

   Nobody can listen to a test, so what is checked is what a bad sound
   looks like in its samples: silence, clipping, a click where it stops,
   a wrong note, one ten times as loud as the next. And then WHEN it is
   heard: never before a touch, never muted, never from the world's robot
   under a level, never a hint's quiet run, and again after a phone call.

   At the rate of a PHONE. A machine without a speaker says 44,100, an iPhone
   48,000, and what will not play at that rate throws there and nowhere else:
   v279 to v288 were silent on every iPhone, with all of this green.

   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/sound.js */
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
/* before the page: its AudioContext runs at this rate, as the device's would */
const atRate = r => { const A = window.AudioContext; window.AudioContext = class extends A { constructor() { super({ sampleRate: r }); } }; };

(async () => {
  const b = await chromium.launch(LAUNCH);
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'en-US' });
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(atRate, 48000);
  await pg.route(/supabase\.co/, r => r.abort());
  await pg.goto(APP); await wait(1200);

  // ------------------------------------------------ the source
  console.log('— the names');
  const files = [];
  (function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (f.name.endsWith('.js')) files.push(p); } })(path.join(ROOT, 'js'));
  const src = files.filter(f => !/sound\.js$/.test(f)).map(f => [path.basename(f), fs.readFileSync(f, 'utf8')]);
  const names = await pg.evaluate(() => Object.keys(CC_SOUND.S));
  const numbers = [], unknown = [], own = [];
  for (const [f, t] of src) {
    for (const m of t.matchAll(/\bsfx(?:If)?\(\s*(?:[\w.\[\]]+\s*,\s*)?(-?\d[\d.]*)/g)) numbers.push(f + ': ' + m[0]);
    for (const m of t.matchAll(/\bsfx(?:If)?\(([^;]*?)\)/g))
      for (const q of m[1].matchAll(/"([a-z]+)"/g)) if (!names.includes(q[1]) && !/===?\s*$/.test(m[1].slice(0, q.index)) && !/^(function|get|goNear)$/.test(q[1])) unknown.push(f + ': ' + q[1]);
    if (/new \(?window\.(webkit)?AudioContext|new AudioContext|createOscillator/.test(t)) own.push(f);
  }
  ck('a sound is asked for by name, never by a pitch', !numbers.length, numbers);
  ck('every name that is asked for is in the table', !unknown.length, unknown);
  const all = src.map(x => x[1]).join('\n');
  const never = names.filter(n => !new RegExp('["\']' + n + '["\']').test(all));
  ck('and every sound in the table is used', !never.length, never);
  ck('nothing else opens an AudioContext (iOS gives out only a few)', !own.length, own);

  // ------------------------------------------------ the samples
  console.log('— what they are made of');
  const cold = await pg.evaluate(() => ({ ctx: CC_SOUND.state().ctx, made: CC_SOUND.state().made }));
  ck('nothing is opened or made before a touch', cold.ctx === null && cold.made === 0, cold);
  const raw = await pg.evaluate(() => {
    const X = CC_SOUND, bad = [], off = [], ms = [];
    const look = (n, d, want, fs) => {
      let peak = 0, nan = 0; for (const v of d) { if (!(v === v)) nan++; const a = Math.abs(v); if (a > peak) peak = a; }
      let end = 0; for (let i = d.length - 30; i < d.length; i++) end = Math.max(end, Math.abs(d[i]));
      if (nan || peak < .004 || peak > .701 || end > peak * .06 || Math.abs(d[0]) > peak * .5) bad.push([n, nan, +peak.toFixed(3), +end.toFixed(4), +d[0].toFixed(3)]);
      const l = X.level(d, fs); if (peak < .699 && Math.abs(l - want) > .6) off.push([n, +l.toFixed(1), want]);
    };
    for (const n in X.S) { const D = X.S[n]; if (!D.make) continue;
      for (let v = 0; v < (D.takes || 1); v++) { const t = performance.now(), d = X.raw(n, v); ms.push([n, performance.now() - t]); look(n + v, d, X.LOUD[D.loud]); } }
    for (const i in X.INST) for (const m of X.INST[i].flat ? [0] : i === 'bas' ? [36, 48] : i === 'pad' ? [55, 69] : i === 'glk' ? [79, 96] : [57, 72, 90]) {
      const t = performance.now(), d = X.rawNote(i, m); ms.push([i + m, performance.now() - t]); look(i + m, d, -22, X.INST[i].half ? X.SR / 2 : X.SR); }
    ms.sort((a, b) => b[1] - a[1]);
    return { bad, off, slow: ms.slice(0, 4).map(x => [x[0], +x[1].toFixed(1)]), sum: ms.reduce((s, x) => s + x[1], 0) };
  });
  ck('each one is audible, unclipped, and starts and stops without a click', !raw.bad.length, raw.bad);
  ck('each one is as loud as the others of its kind', !raw.off.length, raw.off);
  ck('making one never costs a frame that is felt (' + raw.slow.map(x => x.join(' ')).join('ms, ') + 'ms)', raw.slow[0][1] < 90, raw.slow);
  const key = await pg.evaluate(() => {
    const bad = [], five = [0, 2, 4, 7, 9], seven = [0, 2, 4, 5, 7, 9, 11], X = CC_SOUND;
    for (const n in X.S) for (const [i, m] of X.S[n].play || []) if (!X.INST[i].flat && !seven.includes(m % 12)) bad.push(n + ':' + m);
    for (const m of [...X.TUNE, ...X.FILL]) if (!five.includes(m % 12)) bad.push('tune:' + m);
    return bad;
  });
  ck('every note is in the key both themes are in', !key.length, key);

  const score = await pg.evaluate(async () => {
    const X = CC_SOUND, bad = [];
    for (const n in X.S) { const D = X.S[n]; if (!D.play) continue;
      const m = await X.render(1.6, R => X.put(R, n, {}, .01)), a = m.getChannelData(0), c = m.getChannelData(1), z = new Float32Array(a.length);
      let k = 0; for (let i = 0; i < z.length; i++) { z[i] = (a[i] + c[i]) / 2; k = Math.max(k, Math.abs(a[i])); }
      const over = X.level(z) - X.LOUD[D.loud]; if (over > 2.6 || over < -3.2 || k > .62) bad.push([n, +over.toFixed(1), +k.toFixed(2)]); }
    return bad;
  });
  ck('a little score is as loud as its kind too: its notes add up', !score.length, score);

  /* all of it at once: a big sale in the world, a win in a level */
  const mix = await pg.evaluate(async () => {
    const X = CC_SOUND, out = {};
    const peakOf = b => { let p = 0; for (let c = 0; c < 2; c++) for (const v of b.getChannelData(c)) p = Math.max(p, Math.abs(v)); return +p.toFixed(3); };
    const loud = b => X.level(b.getChannelData(0));
    const jobs = { win: ['win'], level: ['level'], tap: ['tap'], chop: ['chop'], coin: ['coin'], foot: ['foot'] };
    for (const k in jobs) out[k] = +loud(await X.render(1.6, R => { for (const n of jobs[k]) X.put(R, n, {}, .01); })).toFixed(1);
    out.busy = peakOf(await X.render(2.4, R => {
      for (let i = 0; i < 6; i++) X.put(R, 'coin', {}, .02 + i * .06);
      for (const n of ['level', 'fell', 'chop', 'get', 'yay', 'done', 'star', 'open']) X.put(R, n, {}, .02);
    }));
    return out;
  });
  ck('what is rare is louder than what repeats', mix.foot < mix.tap && mix.tap < mix.chop && mix.chop < mix.win && mix.coin < mix.win && mix.win < -14, mix);
  ck('everything at once still does not clip', mix.busy < .98, mix.busy);

  // ------------------------------------------------ when it is heard
  console.log('— when');
  await wait(300);
  await pg.tap('#playBtn'); await wait(1800);
  const T = (f, a) => pg.evaluate(f, a);
  const heard = () => T(() => CC_SOUND.log.splice(0));
  ck('the first touch opens it, and Play is the first thing heard', (await heard()).includes('start') && (await T(() => actx.state)) === 'running', await T(() => CC_SOUND.state()));
  await T(() => { document.querySelectorAll('#ccCele').forEach(e => e.remove()); });

  /* the first lesson: a block has a note where it stands, and plays it */
  for (let i = 0; i < 4; i++) { await pg.tap('#palette .pblk[data-t="move"]'); await wait(120); }
  const put = await heard();
  ck('a block clicks into the program', put.filter(n => n === 'snap').length === 4, put);
  await pg.tap('#runBtn'); await wait(4200);
  const run = await heard(), notes = run.filter(n => /^note/.test(n));
  ck('a program plays as it runs: four blocks, four notes, all different', notes.length === 4 && new Set(notes).size >= 3, run);
  ck('and a win is said once, with the robot cheering', run.filter(n => n === 'win').length === 1 && run.includes('yay') && !run.includes('lose'), run);
  await T(() => { document.querySelectorAll('#ccCele,.cele').forEach(e => e.remove()); mgExit(false); navHome(); tutSet(0); player.fresh = false; });
  await wait(900); await heard();

  /* a loop is heard as a loop */
  const loop = await T(() => {
    const pk = PUZZLE_PACKS[0]; packEnter(pk, 0);
    const m1 = newBlock('move'), tl = newBlock('turnL'), rep = newBlock('repeat'); rep.n = 3; rep.body = [m1, tl];
    applyProg(mgRobot, { main: [rep], routines: {} });
    const by = {}; const tune = CC_SOUND.TUNE;
    const a = mgRobot.program[0].body.map(x => CC_SOUND.noteOf(mgRobot, x.uid, true));
    const again = mgRobot.program[0].body.map(x => CC_SOUND.noteOf(mgRobot, x.uid));
    CC_SOUND.log.length = 0;
    mgState.fast = false; mgRun();
    return { a, again };
  });
  await wait(2600);
  const ln = (await heard()).filter(n => /^note/.test(n)).map(n => +n.slice(5));
  ck('a Repeat is the same few notes round again', ln.length >= 4 && ln.every((n, i) => n === loop.a[i % 2]) && loop.a[0] !== loop.a[1], { ln, loop });

  /* the world does not go on under a level */
  const under = await T(() => {
    CC_SOUND.log.length = 0; const r = robots[selRobot];
    sfxIf(r, 'chop'); sfxCoins(r, 80); return { in: CC_SOUND.log.slice(), where: CC_SOUND.where(r) };
  });
  ck('the world\'s robot is silent while a level is open', !under.in.length && under.where === null, under);
  const quiet = await T(async () => {
    CC_SOUND.log.length = 0; hintRead && hintRead(); return CC_SOUND.log.slice();
  });
  ck('a hint reads the program without a sound', !quiet.length, quiet);
  await T(() => { mgStop(); mgExit(false); navHome(); }); await wait(700);

  const world = await T(async () => {
    const W8 = ms => new Promise(r => setTimeout(r, ms)), X = CC_SOUND, out = {};
    const r = robots[selRobot], far = Object.assign({}, r, { rx: r.rx + 5 });
    follow = true; await W8(400); X.log.length = 0;
    out.near = X.where(r); out.far = X.where(far);
    sfxIf({}, 'chop'); out.other = X.log.splice(0);
    sfxIf(r, 'chop'); out.mine = X.log.splice(0);
    const all = robots.slice(); out.n = all.length;
    /* the same one twice in a row, faster than a hand can */
    await W8(200); for (let i = 0; i < 20; i++) sfx('tap'); out.burst = X.log.splice(0).length;
    muted = true; await W8(100); sfx('tap'); sfx('win'); out.muted = X.log.splice(0); muted = false;
    sfx('nosuch'); out.typo = X.log.splice(0);
    for (let i = 0; i < 80; i++) sfxCoins(null, 1e6); out.voices = X.state().voices;
    await W8(1400); out.after = X.state().voices;
    return out;
  });
  ck('the player\'s robot is heard from the middle, a far one softer and to its side', world.near.gain > .9 && Math.abs(world.near.pan) < .15 && world.far.gain < world.near.gain && world.far.pan > .2, world);
  ck('another robot\'s work is not', !world.other.length && world.mine[0] === 'chop', world);
  ck('twenty taps at once are one tap', world.burst === 1, world.burst);
  ck('Sound off is silence', !world.muted.length, world.muted);
  ck('a name that is not in the table says so and breaks nothing', world.typo[0] === '?nosuch', world.typo);
  ck('a flood of coins stops at a phone\'s share of voices, and drains', world.voices <= 60 && world.after < 30, world);

  /* the bag, heard filling up */
  const bag = await T(() => CC_SOUND.FILL.every((n, i, a) => !i || n > a[i - 1]));
  ck('each thing into the bag is a step higher', bag);

  // ------------------------------------------------ the sound of the place
  console.log('— the island');
  const air = await T(async () => {
    const W8 = ms => new Promise(r => setTimeout(r, ms)), X = CC_SOUND, out = {};
    document.querySelectorAll('.sheet.open').forEach(x => x.classList.remove('open'));
    const h0 = CC_AIR.hour; CC_AIR.hour = () => ({ night: 0, t: .5 });
    /* the tile of this world that is furthest from any water: in some worlds
       the house stands beside a beach, and waves are heard from it */
    follow = false; camAim = null; let s = null, far = null, best = -1; const wet = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (terrain[key(x, y)] === T_WATER) wet.push([x, y]);
    for (let y = 9; y < H - 9; y++) for (let x = 5; x < W - 5; x++) {
      let d = 99; for (const [a, b] of wet) { d = Math.min(d, Math.max(Math.abs(a - x) * 2, Math.abs(b - y))); if (d <= best) break; }
      if (d > best) { best = d; far = [x, y]; }
    }
    cam.x = far[0] * TILE; cam.y = far[1] * TILE; await W8(700); X.airTick(); out.inland = X.state().air;
    for (let y = 0; y < H && !s; y++) for (let x = 0; x < W && !s; x++) if (terrain[key(x, y)] === T_WATER) s = [x, y];
    cam.x = s[0] * TILE; cam.y = s[1] * TILE; await W8(60); X.airTick(); out.sea = X.state().air; out.loops = X.state().loops;
    CC_AIR.hour = () => ({ night: 1, t: 0 }); X.airTick(); out.night = X.state().air;
    musicOff = true; for (let i = 0; i < 7; i++) X.airTick(); out.off = X.state().air; out.none = X.state().loops;
    sfx('tap'); out.tap = X.log.splice(0).includes('tap');
    musicOff = false; CC_AIR.hour = h0; follow = true; musicStart(); return out;
  });
  ck('waves where there is water in view, none far from it', air.sea.sea > .4 && air.inland.sea < .2 && air.loops.includes('sea'), air);
  ck('crickets only at night', air.night.cricket > 0 && air.sea.cricket === 0, air);
  ck('they go with the Music switch, and the taps stay', !air.off.sea && !air.off.cricket && !air.none.length && air.tap, air);

  /* a message that waits for a calm moment waits with its sound */
  const news = await T(async () => {
    const W8 = ms => new Promise(r => setTimeout(r, ms)), X = CC_SOUND, out = {};
    packEnter(PUZZLE_PACKS[0], 0); await W8(300); X.log.length = 0;
    worldNews('📋 New order! test', true, 60000, 'order'); await W8(900); out.level = X.log.slice();
    mgExit(false); navHome(); for (let i = 0; i < 40 && !X.log.includes('order'); i++) await W8(200);
    out.world = X.log.slice(); return out;
  });
  ck('news of the world does not ring inside a level, it comes after', !news.level.includes('order') && news.world.includes('order'), news);

  // ------------------------------------------------ an iPhone takes the sound away
  console.log('— a phone call');
  const call = await T(async () => {
    const W8 = ms => new Promise(r => setTimeout(r, ms)), X = CC_SOUND, out = {};
    let fake = null, res = 0, sus = 0; const P = Object.getPrototypeOf(Object.getPrototypeOf(actx)) , real = Object.getOwnPropertyDescriptor(P, 'state') || Object.getOwnPropertyDescriptor(Object.getPrototypeOf(P), 'state');
    const s0 = () => real.get.call(actx);
    Object.defineProperty(actx, 'state', { configurable: true, get: () => fake || s0() });
    const r0 = actx.resume.bind(actx), u0 = actx.suspend.bind(actx);
    actx.resume = () => { res++; fake = null; return r0(); }; actx.suspend = () => { sus++; return u0(); };
    /* "interrupted": no page ever resumed from it, because nobody asked for that word */
    fake = 'interrupted'; document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); await W8(150);
    out.touch = { res, state: s0() };
    /* a home press and back */
    res = sus = 0; const hid = v => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); };
    hid(true); await W8(300); out.away = { sus, state: s0() };
    X.log.length = 0; sfx('tap'); out.asleep = X.log.slice();
    hid(false); await W8(500); out.home = { res, state: s0(), music: CC_MUSIC.state().playing };
    /* a declined call: it still says "running", over a dead speaker */
    res = sus = 0; X.back(); await W8(200); out.declined = { sus, res, state: s0() };
    delete actx.state; delete actx.resume; delete actx.suspend; delete document.hidden; return out;
  });
  ck('a touch wakes a sound the phone interrupted', call.touch.res >= 1 && call.touch.state === 'running', call.touch);
  ck('away from the game it sleeps, and says nothing', call.away.sus >= 1 && call.away.state === 'suspended' && !call.asleep.includes('tap'), call);
  ck('back in it, it plays', call.home.res >= 1 && call.home.state === 'running' && call.home.music, call.home);
  ck('after a declined call it is put to sleep and woken', call.declined.sus === 1 && call.declined.res === 1 && call.declined.state === 'running', call.declined);
  ck('the app asks for that when it is in front again', /s\.isActive\)\{[^}]*CC_SOUND\.back\(\)/.test(fs.readFileSync(path.join(ROOT, 'js/game/native.js'), 'utf8')));

  // ------------------------------------------------ the beat
  console.log('— in time');
  const time = await T(async () => {
    const W8 = ms => new Promise(r => setTimeout(r, ms)), out = {};
    packEnter(PUZZLE_PACKS[0], 0); await W8(1400);
    out.mode = CC_MUSIC.state().mode; out.two = 60 / CC_MUSIC.tracks.focus.bpm / 2 * 1000;
    const rep = newBlock('forever'); rep.body = [newBlock('turnL')]; applyProg(mgRobot, { main: [rep], routines: {} });
    mgRun(); await W8(1300); out.run = mgState && mgState.running; out.st = CC_MUSIC.state(); mgStop(); mgExit(false); navHome(); return out;
  });
  ck('two sixteenths of the level\'s tune are one step of the robot', Math.abs(time.two - 340) < .01 && time.mode === 'focus', time);

  // ------------------------------------------------ the device
  console.log('— on whatever it is played');
  /* ▶ Play by a real tap, a few more taps, and what came out of the mixer */
  const device = async (before, arg) => {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'en-US' });
    const bad = []; p.on('pageerror', e => bad.push(String(e).slice(0, 160)));
    await p.addInitScript(before, arg); await p.route(/supabase\.co/, r => r.abort());
    await p.goto(APP); await wait(900); await p.evaluate(() => ageSet(true));
    await p.tap('#playBtn'); await wait(900);
    const st = await p.evaluate(async () => {
      let peak = 0;
      if (actx) { const an = actx.createAnalyser(), d = new Float32Array(an.fftSize); CC_SOUND.ear().out.connect(an);
        for (let i = 0; i < 50; i++) { an.getFloatTimeDomainData(d); for (const v of d) peak = Math.max(peak, Math.abs(v)); await new Promise(r => setTimeout(r, 40)); } }
      return { rate: actx && actx.sampleRate, peak: +peak.toFixed(3) };
    });
    for (let i = 0; i < 6; i++) { await p.tap('#palette .pblk'); await wait(350); }
    Object.assign(st, await p.evaluate(() => ({ music: CC_MUSIC.state().playing && CC_MUSIC.state().scheduled > 0, taps: CC_SOUND.log.length,
      blocks: mgRobot.program.length, card: CC_ERR.isOpen(), noted: CC_ERR.list.filter(e => e.kind === 'note').length })), { bad });
    await p.close(); return st;
  };
  for (const [rate, who] of [[48000, 'an iPhone'], [44100, 'an older one'], [24000, 'a headset with a microphone'], [16000, 'an old headset'], [96000, 'a good sound card']]) {
    const d = await device(atRate, rate);
    ck(`at ${rate} (${who}) the tune plays and nothing throws`, d.rate === rate && d.music && d.peak > .02 && d.taps && !d.noted && !d.bad.length && !d.card, d);
  }
  /* the same echo at every rate: how loud what comes back is, a twentieth of a
     second after a click and a fifth */
  const echo = await pg.evaluate(async () => {
    const out = [];
    for (const fs of [44100, 48000, 24000, 96000]) {
      const a = new OfflineAudioContext(2, fs * .6, fs), R = CC_SOUND.room(a), s = a.createBufferSource(), c = a.createBuffer(1, Math.round(fs * .004), fs);
      c.getChannelData(0).forEach((v, i, d) => d[i] = Math.sin(2 * Math.PI * 1000 * i / fs)); s.buffer = c; s.connect(R.wet); s.start();
      const d = (await a.startRendering()).getChannelData(0), db = (x, y) => { let e = 0, n = 0; for (let i = Math.round(x * fs); i < y * fs; i++) { e += d[i] * d[i]; n++; } return 10 * Math.log10(e / n + 1e-12); };
      out.push([fs, +db(.05, .1).toFixed(1), +db(.2, .3).toFixed(1)]);
    }
    return out;
  });
  ck('and the room it plays in is the same one', echo.every(e => e[1] > -80 && Math.abs(e[1] - echo[0][1]) < 1.5 && Math.abs(e[2] - echo[0][2]) < 1.5), echo);
  const dry = await device(() => Object.defineProperty(ConvolverNode.prototype, 'buffer', { set() { throw new DOMException('no', 'NotSupportedError'); } }));
  ck('a device that will not do the echo plays without it', dry.music && dry.peak > .02 && dry.noted && !dry.bad.length && !dry.card, dry);
  const deaf = await device(() => { BaseAudioContext.prototype.createWaveShaper = () => { throw new DOMException('no', 'NotSupportedError'); }; });
  ck('one that will not do the mixer has a silent game, not a stuck one', !deaf.music && deaf.blocks === 6 && !deaf.bad.length && !deaf.card, deaf);

  ck('no uncaught exceptions', !errs.length, errs.slice(0, 3));
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close();
  process.exit(fail ? 1 : 0);
})();
