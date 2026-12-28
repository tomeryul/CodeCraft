/* =====================================================================
   🏃 Run, Rocky! (js/game/chase*.js, css/chase.css)
   Run: NODE_PATH=/opt/node22/lib/node_modules node test/chase.js [lane]

   The owner, about the way down a cave by one set of rules: "once I changed the
   code of the right and the left, nobody touches it again … maybe the player has
   to write this code live, while the robot goes down … every few seconds something
   comes up that he has to deal with, with a simple code … several levels, so that
   whoever begins and whoever knows both find it hard, and still possible". And after
   a first demo: darker, "and programming questions, with numbers, so that it is
   really a mission". That holds while these do:
     · every gate can be got through with the keys and the places there are, a
       mistake that is shown is a mistake, and of two ways one is right;
     · every question of a door has one right answer, read here a second time as
       plain JavaScript, and every wrong one is told what was missed;
     · each level is hard and possible: whoever does nothing is caught, a child gets
       to its first friend, whoever knows gets further, nobody who plays right is
       caught on the way there, and without Rolly there is no clock at all;
     · a mistake is said, and costs the way back and nothing else; what was found
       is kept, however it ends;
     · nobody is caught while they are not looking;
     · what a friend is said to do, it does;
     · it is dark, and what has to be read stands in the light;
     · by taps alone, in both languages, from the tower in the town to the first
       friend and back up, where the friend lives now;
     · the quiet way is where it was;
     · on every phone every key is a finger wide and nothing is cut.
   The first lane needs no browser; the others have a page each.
   ===================================================================== */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const LAUNCH = process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {};
const ROOT = path.resolve(__dirname, '..'), APP = 'file://' + path.join(ROOT, 'index.html');
const PLAYER = fs.readFileSync(path.join(__dirname, 'fixtures', 'chase-player.js'), 'utf8');
/* a world v298 left behind, whose player has been down the quiet way: written by v298 itself */
const OLD = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'world-v298.json'), 'utf8'));

let pass = 0, fail = 0;
const wait = ms => new Promise(r => setTimeout(r, ms));
const LINES = [];
const walk = () => { const out = []; LINES.push(out);
  return { say: t => out.push('▶ ' + t),
    ck: (n, ok, d) => { ok ? pass++ : fail++; out.push((ok ? '  ✅ ' : '  ❌ ') + n + (ok ? '' : ' — ' + JSON.stringify(d))); } }; };

/* ---------------- 1. the gates and the questions, by rule ---------------- */
async function code() {
  const { say, ck } = walk();
  globalThis.window = globalThis;
  for (const f of ['chase-gates', 'chase-ask']) require(path.join(ROOT, 'js/game', f + '.js'));
  const G = CC_GATES, A = CC_ASK, TXT = new Function(fs.readFileSync(path.join(ROOT, 'js/game/chase-words.js'), 'utf8') + ';return CHASE_TXT')();

  say('the gates');
  const bad = { fails: [], fit: [], fix: [], pick: [], ask: [], lazy: [], own: [], num: [], twice: [], same: [] }, kinds = {}; let n = 0;
  for (let lv = 0; lv < 4; lv++) for (let s = 1; s <= 300; s++) {
    const r = G.rng(s * 7919 + lv), r2 = G.rng(s * 7919 + lv), m = {}, m2 = {}; let last = '';
    for (let i = 0; i < 36; i++) {
      const d = i * (50 / G.LEVELS[lv].n), g = G.gate(r, lv, d, i, m), h = G.gate(r2, lv, d, i, m2), id = [lv, s, i, g.kind], k = G.key(g.T); n++; kinds[lv + g.kind] = 1;
      if (JSON.stringify(g) !== JSON.stringify(h)) bad.same.push(id);
      if (!G.run(g.T, g.tiles).ok) bad.fails.push(id);
      if (G.size(g.T) - (lv <= 1 && g.kind !== 'ask' ? 1 : 0) > g.slots) bad.fit.push(id);
      if (g.kind !== 'ask' && G.size(g.T) > 2 && k === last) bad.twice.push(id); last = k;
      if (g.tiles.some(o => o.n && (o.n > 5 || o.n < 2))) bad.num.push(id);
      if (g.kind === 'fix') { const R = G.run(g.given, g.tiles); if (R.ok || R.at < 1 || g.given.length !== g.T.length || g.T.filter((x, j) => G.key([x]) !== G.key([g.given[j]])).length !== 1) bad.fix.push(id); }
      if (g.kind === 'pick' && (!G.run(g.given, g.tiles).ok || G.run(g.given, g.other).ok)) bad.pick.push(id);
      if (g.kind === 'ask' && g.K.some(a => G.run([{ t: 'r', n: 0 }, { t: 'a', k: a }], g.tiles).ok)) bad.lazy.push(id);
      if (g.C) { let ok = 0; for (const c of g.C) for (const a of g.K) for (const b of g.K) if (G.run([{ t: 'r', n: 0 }, { t: 'q', c, a, b }], g.tiles).ok) ok++; if (ok !== 1) bad.ask.push([...id, ok]); }
      /* …and with a rule of his own that does one of the things by itself */
      const own = g.K[Math.floor(r() * g.K.length)]; r2(); G.retune(r, g, own); G.retune(r2, h, own);
      if (!G.run(g.T, g.tiles, own).ok || (g.kind === 'fix' && G.run(g.given, g.tiles, own).ok) || (g.kind === 'pick' && G.run(g.given, g.other, own).ok)) bad.own.push([...id, own]);
    }
  }
  const none = k => !bad[k].length, few = k => bad[k].slice(0, 3);
  ck(n + ' gates: the answer gets through every one of them', none('fails'), few('fails'));
  ck('…in the places there are for it', none('fit'), few('fit'));
  ck('…a code with a mistake starts well, does not get through, and one tap away is right', none('fix'), few('fix'));
  ck('…of two ways exactly one is the code\'s', none('pick'), few('pick'));
  ck('…of the questions about a number one fits, with one answer under each half', none('ask'), few('ask'));
  ck('…and no gate that asks can be passed without asking', none('lazy'), few('lazy'));
  ck('…with a rule of his own all of that still holds', none('own'), few('own'));
  ck('a number on a thing is 2 to 5', none('num'), few('num'));
  ck('never the same code twice running, and the same number makes the same way down', none('twice') && none('same'), [few('twice'), few('same')]);
  ck('something to write, to mend, to pick and to ask on the levels that have them', ['0write', '1write', '1fix', '1pick', '2write', '2fix', '2pick', '2ask', '3write', '3fix', '3ask'].every(k => kinds[k]), Object.keys(kinds));

  say('the questions of the doors');
  /* the code on a door as plain JavaScript, written here and nowhere in the game */
  let v = 0;
  const cond = c => { const l = c.of === '#' ? 'num' : 'box'; return c.o === 'even' ? `${l}%2===0` : `${l}${c.o === '=' ? '===' : c.o}${c.v === 'box' ? 'box' : c.v}`; };
  const js = (B, want) => B.map(x => { switch (x.t) {
    case 'set': return `box=${x.v};`; case 'put': return 'box=num;'; case 'a': return x.k === want ? 'cnt++;' : '';
    case 'op': return x.o === '/' ? `box=Math.floor(box/${x.v});` : `box=box${x.o}(${x.v === '#' ? 'num' : x.v});`;
    case 'r': { const i = 'i' + (++v); return `for(let ${i}=0;${i}<${x.n};${i}++){${js(x.b, want)}}`; }
    case 'wh': return `while(${cond(x.c)}){${js(x.b, want)}}`; case 'if': return `if(${cond(x.c)}){${js(x.b, want)}}else{${js(x.e || [], want)}}`;
    case 'each': return `for(const num of ${JSON.stringify(x.L)}){${js(x.b, want)}}`; } throw new Error(x.t); }).join('');
  const comes = Q => new Function('let box=null,cnt=0;' + js(Q.code, Q.want) + 'return ' + (Q.want ? 'cnt' : 'box'))();
  const no = { wrong: [], one: [], mach: [], opts: [], twice: [], why: [], long: [] }, ids = new Set(); let q = 0, gaps = 0;
  const holes = t => new Set(t.match(/\{\d\}/g) || []).size;
  for (let lv = 0; lv < 4; lv++) for (let t = 0; t < 4; t++) for (let s = 1; s <= 130; s++) {
    const r = G.rng(s * 7919 + lv * 31 + t), m = {}; let last = '';
    for (let i = 0; i < 6; i++) {
      const Q = A.ask(r, lv, t, G.kindsAt(t * 60 + 20, lv), m), id = [lv, t, s, i, Q.id]; q++; ids.add(Q.id);
      if (Q.id === last) no.twice.push(id); last = Q.id; if (Q.S.length > 17) no.long.push(id);
      if (new Set(Q.opts).size !== 4 || !Q.opts.includes(Q.ans) || Q.opts.some(o => !Number.isInteger(o) || o < 0 || o > (Q.gap ? 9 : 99))) no.opts.push(id);
      /* a machine: one rule "times a, and b" explains the two numbers it made, and the third follows */
      if (Q.pairs) { const [a, b] = Q.pairs, R = new Set(); for (let f = 1; f <= 5; f++) for (let p = -9; p <= 9; p++) if (a[0] * f + p === a[1] && b[0] * f + p === b[1]) R.add(Q.x * f + p); if (R.size !== 1 || !R.has(Q.ans)) no.mach.push([...id, [...R], Q.ans]); }
      else if (Q.gap) { gaps++; const ok = []; for (let x = 0; x < 10; x++) { A.fill(Q, x); if (comes(Q) === Q.goal) ok.push(x); } A.fill(Q, Q.ans); if (ok.length !== 1 || ok[0] !== Q.ans) no.one.push([...id, ok]); }
      else if (comes(Q) !== Q.ans) no.wrong.push(id);
      /* what a wrong one is told has everything that goes in it */
      for (const b of Q.bad) if (b[1] !== 'goal' && b[1] !== 'only' && (!TXT.why[b[1]] || holes(TXT.why[b[1]][0]) > b.length - 2)) no.why.push([...id, b]);
    }
  }
  ck(q + ' questions of ' + ids.size + ' kinds: what the door says is what the code comes to', !no.wrong.length && ids.size === Object.keys(A.Z).length, [no.wrong.slice(0, 3), ids.size]);
  ck('…where a number of it is missing (' + gaps + ' times), one digit does it and no other', gaps > 1500 && !no.one.length, no.one.slice(0, 3));
  ck('…a machine has one rule that explains what it made', !no.mach.length, no.mach.slice(0, 3));
  ck('four different answers to pick from, the right one among them', !no.opts.length, no.opts.slice(0, 3));
  ck('never the same kind twice running, and none that takes for ever to watch', !no.twice.length && !no.long.length, [no.twice.slice(0, 3), no.long.slice(0, 3)]);
  ck('every wrong answer is told what was missed', !no.why.length, no.why.slice(0, 3));

  say('the words');
  const odd = [], each = (o, k) => { if (Array.isArray(o) && o.length === 2 && o.every(x => typeof x === 'string')) {
      const p = x => (x.match(/\{\d\}/g) || []).sort().join(); if (p(o[0]) !== p(o[1]) || /[א-ת]/.test(o[0]) || (!/[א-ת]/.test(o[1]) && /[a-z]{2}/i.test(o[0]))) odd.push(k); }
    else if (o && typeof o === 'object') for (const i in o) each(o[i], k ? k + '.' + i : i); };
  each(TXT, ''); ck('every line is there in both languages, with the same things filled in', !odd.length, odd);
  const src = ['chase', 'chase-run', 'chase-code', 'chase-scene', 'chase-keys', 'chase-ui', 'deep'].map(f => fs.readFileSync(path.join(ROOT, 'js/game', f + '.js'), 'utf8')).join('\n');
  const idle = Object.keys(TXT).filter(k => !new RegExp('["\'.]' + k + '\\b').test(src) && !(k.startsWith('q_') && src.includes('"q_"+'))); ck('and none that nothing says', !idle.length, idle);
}

/* a player past the first steps, in one known world, with a whole village */
const SETUP = () => {
  if (mgState) mgExit(false); navHome(); muted = true;
  TUTS.forEach(t => player.academy[t.id] = 1); tut.done = true; player.fresh = false; player.lastGift = new Date().toDateString(); player.level = 9;
  Object.assign(totals, { collected: 9000, earned: 9000, laps: 9, bags: 6 }); player.orders = 3; coins = 500;
  for (const s of JOURNEY) journeyState().claimed[s.id] = 1;
  powerState(); for (const m in PW_GATE) powerState().tried[m] = 1;
  market.orderNext = now + 9e9; market.order = null; market.event = null; for (const k in unlocks) unlocks[k] = true;
  window.CALM = () => { HELD.length = 0; document.querySelectorAll('#ccCele,#toasts .toast,#bigToast').forEach(e => e.remove()); };
  /* a village of six, the tower, and `chase` as the record */
  window.TOWN = chase => { for (const [k, o] of [...objects]) if (['vill', 'site', 'job', 'boat'].includes(o.type)) objects.delete(k); objects.forEach((o, k) => { if (o.type === 'tree' || o.type === 'rock') return; });
    player.isles = { o: 1 }; player.deep = { g: 1, o: 1, i: 1 }; player.chase = chase; player.village = { open: 1, n: 6, got: {}, up: 0 }; player.jobs = { hi: 1 }; for (const J of JOBS) jobsState()[J.id].hi = 1;
    villageSync(); checkUnlocks(); updateHud(); CALM(); };
  /* the screen, with this record behind it */
  window.IN = rec => { if (chaseIs()) chaseHide(true); player.chase = Object.assign({ v: 1, i: 2 }, rec); chaseShow(200, 300); return chaseState(); };
  window.SEEN = { run: 1, next: 1, two: 1, times: 1, fix: 1, pick: 1, ask: 1, askn: 1, askn1: 1, end: 1, own: 1, nums: 1, sharp: 1, big: 1 };
  window.RUN = () => CC_CHASE.r; window.AT = s => document.querySelector('#chase ' + s);
  /* the run's own time goes by, `ms` of it or until something is so; only the last of it is drawn */
  window.GO = (ms, until, who) => { let t = 0; const S = CC_CHASESCENE.s; for (; t < ms && !(until && until()); t += 20) { if (who) who.tick(20); S.clock += 20; CC_CHASE.tick(20); CC_CHASEKEYS.flying(20); } CC_CHASEUI.step(1); return t; };
};
async function open(b, o) {
  o = o || {};
  const cx = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: o.sharp || 1, locale: o.he ? 'he-IL' : 'en-US', reducedMotion: o.calm ? 'reduce' : 'no-preference' });
  const pg = await cx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  pg.setDefaultTimeout(20000);
  await pg.route(/^https?:/, r => r.abort());
  await pg.goto(APP); await pg.waitForFunction(() => typeof CC_ERR !== 'undefined' && CC_ERR.booted, null, { timeout: 30000 });
  await pg.evaluate(() => { ageSet(true); player.lastGift = new Date().toDateString(); $('playBtn').click(); });
  await pg.waitForFunction(() => typeof mgState !== 'undefined' && !!mgState, null, { timeout: 15000 });
  await wait(200); await pg.evaluate(SETUP); await pg.evaluate(PLAYER); await pg.evaluate(c => TOWN(c), o.chase === undefined ? { v: 1, i: 1 } : o.chase); await wait(200);
  return { pg, errs };
}
const quiet = async (pg, errs, ck) => { ck('no errors', errs.length === 0 && await pg.evaluate(() => CC_ERR.list.length) === 0, errs.concat(await pg.evaluate(() => CC_ERR.list.map(e => JSON.stringify(e)))).slice(0, 3)); await pg.context().close(); };

/* ---------------- 2. how hard it is ---------------- */
async function people(b) {
  const { say, ck } = walk(); const { pg, errs } = await open(b);
  say('hard, and possible');
  await pg.evaluate(() => { IN({}); }); await wait(600);
  /* two gates, and then nothing at all */
  const N = await pg.evaluate(() => [0, 1, 2, 3].map(lv => { CHASE_DOWN(lv, 'grown', 5, { until: R => R.gates >= 2 }); const R = RUN(), t = R.t; GO(3e5, () => R.over); return [R.over, Math.round(R.t - t), R.ball.state]; }));
  ck('whoever stops writing is caught, within a minute and not at once', N.slice(1).every(q => q[0] && q[1] > 6000 && q[1] < 6e4), N);
  ck('…and without Rolly nobody is, however long it takes', !N[0][0] && N[0][1] >= 2.9e5 && N[0][2] === 'sleep', N[0]);
  const Z = await pg.evaluate(() => [1, 2, 3].map(lv => { const r = CHASE_DOWN(lv, null, 5, { max: 3e5 }); return [r.over, RUN().ball.state]; }));
  ck('he sleeps until two gates are behind: whoever does not know yet what to do has all the time there is', Z.every(q => !q[0] && q[1] === 'sleep'), Z);
  /* eight times down each: a child, and somebody who knows */
  const med = async (lv, who, n) => { const D = []; for (let s = 1; s <= n; s++) D.push(await pg.evaluate(([lv, who, s]) => { const r = CHASE_DOWN(lv, who, s * 37); return [r.m, r.lost.length, r.lost[0]]; }, [lv, who, s])); D.sort((a, b) => a[0] - b[0]); return { m: D[n >> 1][0], low: D[0][0], top: D[n - 1][0], lost: D.filter(q => q[1]) }; };
  const M = {}; for (const lv of [1, 3]) for (const who of ['child8', 'coder']) M[who + lv] = await med(lv, who, 8);
  ck('a child of eight gets to a friend among the beginners, the first times', M.child81.m >= 45 && M.child81.m <= 150, M.child81);
  ck('whoever knows gets much further on every level, and is caught in the end as well', M.coder1.m > 1.6 * M.child81.m && M.coder3.m > 1.6 * M.child83.m && Math.max(M.coder1.top, M.coder3.top) < 900, M);
  ck('…and the champions have enough to do for them', M.coder3.m >= 100 && M.coder3.m <= 450, M.coder3);
  const P = []; for (const lv of [1, 2, 3]) P.push(await pg.evaluate(lv => { const r = CHASE_DOWN(lv, 'perfect', 11, { until: R => R.depth >= 200 }); return [lv, r.over, r.m, r.gates === r.first, r.lost]; }, lv));
  ck('who writes every gate right, and at once, is not caught in the first two hundred metres', P.every(q => !q[1] && q[2] >= 200 && q[3] && !q[4].length), P);
  ck('every key that was needed was there', Object.values(M).every(q => !q.lost.length), M);
  await quiet(pg, errs, ck);
}

/* ---------------- 3. the way down ---------------- */
async function run(b) {
  const { say, ck } = walk(); const { pg, errs } = await open(b);
  say('a mistake');
  const W = await pg.evaluate(() => {
    const out = {}, tap = s => { const e = AT('.ch-play ' + s); if (!e) return false; e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return true; };
    IN({ lv: 1, seen: SEEN, runs: 9 }); CC_CHASEUI.hold(); CC_CHASEUI.start(3); const g = CC_CHASEKEYS.cur(), right = g.T.find(x => x.t === 'a').k, wrong = g.K.find(k => k !== g.tiles[0].k && g.T.every(x => x.k !== k)) || g.K.find(k => k !== g.tiles[0].k);
    out.dim = AT('[data-e=run]').className; tap('[data-e=run]'); out.empty = !!g.code; tap('[data-k="' + wrong + '"]'); tap('[data-e=run]'); const gems = RUN().gems;
    GO(20000, () => g.tries === 1 && !g.code && AT('.ch-say.on')); out.says = AT('.ch-say').textContent; out.has = CHASE_TXT.is[g.tiles[0].k][0]; out.said = CHASE_TXT.act[wrong][0]; out.red = !!AT('.ch-strip .red') || g.red;
    GO(4000, () => RUN().beat && RUN().beat.until); out.back = [RUN().pos === g.p0, g.done || 0, RUN().over, RUN().flow, RUN().gems === gems];
    /* and right this time: the wrong one is picked out already, one key puts another in its place */
    tap('[data-k="' + right + '"]'); while (G9(g).length) tap(G9(g)[0]); function G9(g) { const T = g.T0.filter(x => !x.fix), W = g.T.filter(x => !x.fix); return T.length < W.length ? ['[data-k="' + W[T.length].k + '"]'] : []; }
    tap('[data-e=run]'); GO(30000, () => g.done); out.on = [!!g.done, g.tries, RUN().gates, RUN().firsts]; out.chips = JSON.stringify(g.code); return out;
  });
  ck('▶ on no code runs nothing', /dim/.test(W.dim) && !W.empty, W);
  ck('he says what is there and what the code said', W.says.toLowerCase().includes(W.has.toLowerCase()) && W.says.includes(W.said), W);
  ck('…it costs the way back, and nothing that was found', W.back[0] && !W.back[1] && !W.back[2] && W.back[3] === 0 && W.back[4], W);
  ck('…and the right one gets through, only not for the first time', W.on[0] && W.on[1] === 2 && W.on[2] === 1 && W.on[3] === 0, W);

  say('what goes up over him');
  const O = await pg.evaluate(() => {
    const out = { grew: [], two: 0 }, ui = CC_CHASE.ui, pop = ui.pop, me = CHASE_PLAYER(CHASE_WHO.child8, 7); let flow = 0; IN({ lv: 1, top: [0, 14, 0, 0], seen: SEEN, runs: 9 }); CC_CHASEUI.hold(); CC_CHASEUI.start(6);      // some of it on time, some of it late, and a record on the way
    const R = RUN(); CC_CHASEUI.step(20); out.sign = AT('.ch-dep').classList.contains('off');
    ui.pop = (x, k) => { if (/In a row|Super fast/.test(x)) out.grew.push(R.flow - flow); pop(x, k); };
    for (let t = 0; t < 70000 && R.depth < 48 && !R.over; t += 40) { me.tick(40); CC_CHASEUI.step(40); flow = R.flow; if (R.pops.filter(p => p.t < 1050).length > 1) out.two++; }
    ui.pop = pop; out.at = [R.gates, R.firsts, AT('.ch-dep').classList.contains('off')]; return out;
  });
  ck('the metres are not written over the sign he sets out from', O.sign && !O.at[2], O);
  ck('a row of right ones is told when it grows and only then, and one word goes before the next', O.grew.length > 1 && O.grew.every(n => n === 1) && O.two === 0, O);

  say('a door with a code on it');
  const Q = await pg.evaluate(() => {
    const out = [], tap = s => { const e = AT('.ch-play ' + s); if (!e) return false; e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return true; };
    for (const lv of [1, 2, 3]) {
      const me = CHASE_PLAYER(CHASE_WHO.perfect, 5); IN({ lv, seen: SEEN, runs: 9 }); CC_CHASEUI.hold(); CC_CHASEUI.start(21 + lv); const R = RUN(), num = () => { const g = CC_CHASEKEYS.cur(); return g && g.kind === 'num' && !g.code && R.cur === g && R.beat && R.beat.until ? g : null; };
      GO(120000, num, { tick: ms => { const g = CC_CHASEKEYS.cur(); if (!g || g.kind !== 'num') me.tick(ms); } }); const g = num(), o = { lv, there: !!g }; out.push(o); if (!g) continue;
      const give = v => { if (lv < 2) return tap('[data-o="' + v + '"]'); for (const d of String(v)) tap('[data-g="' + d + '"]'); return tap('[data-e=run]'); };
      o.keys = lv < 2 ? document.querySelectorAll('#chase [data-o]').length : document.querySelectorAll('#chase [data-g]').length; o.alt = AT('.ch-qp').alt;
      const Q0 = g.Q, wrong = Q0.opts.find(v => v !== Q0.ans); give(wrong); GO(20000, () => g.res === 'no' && AT('.ch-say.on')); o.says = AT('.ch-say').textContent; o.came = String(Q0.gap ? CC_ASK.fill(Q0, wrong).v : Q0.ans);
      GO(8000, () => num()); o.other = g.Q !== Q0 && !g.done; give(g.Q.ans); GO(30000, () => g.open); o.open = !!g.open; o.over = R.over;
    } return out;
  });
  ck('it asks on every level, to pick from four or to type', Q.every(o => o.there && o.keys === (o.lv < 2 ? 4 : 10) && o.alt.length > 8), Q);
  ck('…a wrong number: the code runs, what came out is said, and there is another question', Q.every(o => o.there && o.says.includes(o.came) && o.says.length > 14 && o.other), Q);
  ck('…the right one opens it, and nobody was caught over it', Q.every(o => o.open && !o.over), Q);

  say('a station');
  const S = await pg.evaluate(() => {
    const out = {}, me = CHASE_PLAYER(CHASE_WHO.perfect, 9), tap = s => { const e = AT('.ch-play ' + s); if (!e) return false; e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return true; };
    player.today = null; const stops = () => typeof todayState === 'function' ? JSON.stringify(todayState()) : ''; IN({ lv: 1, seen: SEEN, runs: 9 }); CC_CHASEUI.hold(); CC_CHASEUI.start(7); const R = RUN(), was = stops(); out.xp = [player.xp, player.level];
    /* the way on is not to be written before he goes on: its keys would turn into others under the finger */
    let early = 0; const inside = () => { const o = R.plan[R.at], g = CC_CHASEKEYS.cur(); if (o.t === 'room' && !o.first && !o.done && g && g !== R.dance) early++; };
    GO(200000, () => { inside(); return R.dance; }, me); out.d = [R.depth, R.door != null, stops() !== was]; const pos = R.pos, d = R.dance;
    /* two minutes of looking at it */
    GO(120000); out.wait = [R.pos === pos, R.over, R.ball.d < R.pos - 2, R.dance === d]; out.tell = AT('.ch-tell').textContent;
    /* a wrong step, and it is shown again */
    tap('[data-k="' + d.K.find(k => k !== d.tiles[0].k) + '"]'); tap('[data-e=run]'); GO(9000, () => d.tries === 1 && !d.code); out.no = [d.tries, R.dance === d, chaseMet().length];
    GO(60000, () => AT('.ch-card.on'), me); out.met = [chaseMet(), chaseState().team.slice(), JSON.parse(JSON.stringify(buildSave())).player.chase.fr]; out.card = AT('.ch-card').textContent; out.gems = chaseState().gems;
    /* on, to the next one: this time a rule as well */
    AT('.ch-card [data-c=go]').click(); GO(200000, () => { inside(); return AT('.ch-card.on .ch-opt'); }, { tick: ms => { const c = AT('.ch-card.on [data-c=go]'); if (c) c.click(); else me.tick(ms); } });
    out.two = [R.depth, chaseMet(), document.querySelectorAll('#chase .ch-opt').length, [...document.querySelectorAll('#chase .ch-opt')].map(e => e.textContent)]; out.early = early; AT('.ch-opt').click(); out.rule = [R.rule.k, R.own, AT('.ch-rule').classList.contains('on'), AT('.ch-rule').getAttribute('aria-label')];
    /* what he does by himself: nothing of it needs writing */
    const own = R.own; GO(90000, () => R.gates >= 21, me); const W = R.plan.filter(g => g.t === 'gate' && g.done && g.d0 >= 100 && g.kind === 'write' && g.tiles.some(t => t.k === own));
    out.self = [own, W.length, W.every(g => !g.code.some(x => x.k === own) && g.res.S.filter(s => s.own).length === g.tiles.filter(t => t.k === own).length), R.over]; return out;
  });
  ck('at fifty metres the door falls behind him, and it is one of the day\'s stops', S.d[0] === 50 && S.d[1] && S.d[2], S.d);
  ck('…there is no clock in there, and nothing of the way on to write', S.wait[0] && !S.wait[1] && S.wait[2] && S.wait[3] && S.early === 0, [S.wait, S.early]);
  ck('…who lives there asks for a dance, and shows it again after a wrong step', /Dance with me/.test(S.tell) && S.no[0] === 1 && S.no[1] && S.no[2] === 0, [S.tell, S.no]);
  ck('…danced, it comes along, says what it does, and is in the save', S.met[0].join() === '0' && S.met[1].join() === '0' && S.met[2][0] === 1 && /is coming with us/.test(S.card) && /Lights up/.test(S.card), S);
  ck('the second one brings a rule as well: one of three', S.two[0] === 100 && S.two[1].join() === '0,1' && S.two[2] === 3 && S.two[3].every(t => /When/.test(t)), S.two);
  ck('…and what it is about he does by himself', S.rule[0] === 'own' && S.rule[1] && S.rule[2] && /When he meets/.test(S.rule[3]) && S.self[1] >= 2 && S.self[2] && !S.self[3], [S.rule, S.self]);

  say('nobody is caught while they are not looking');
  const H = await pg.evaluate(() => {
    const out = {}, st = () => [Math.round(RUN().t), RUN().pos, RUN().ball.d, RUN().over]; IN({ lv: 1, seen: SEEN, runs: 9 }); CC_CHASEUI.hold(); CC_CHASEUI.start(3); const me = CHASE_PLAYER(CHASE_WHO.coder, 3); GO(26000, () => RUN().ball.state === 'roll' && RUN().ball.d > 3, me); out.rolls = RUN().ball.state;
    const a = JSON.stringify(st()); CC_CHASEUI.pause(); GO(60000); out.hid = [a === JSON.stringify(st()), AT('.ch-card').textContent]; AT('.ch-card [data-c=go]').click(); const b = JSON.stringify(st()); GO(700); out.breath = b === JSON.stringify(st()); GO(1500); out.on = b !== JSON.stringify(st());
    /* Back, from a run: asked first, then up with everything */
    const gems = RUN().gems, m = CC_CHASE.depthNow(); nativeBack(); out.ask = [!!AT('.ch-card.on [data-c=up]'), RUN().done || 0]; nativeBack(); out.up = [RUN().done, AT('.ch-card h2').textContent, chaseState().gems >= gems, chaseState().top[1] >= Math.floor(m), chaseState().runs]; nativeBack(); out.home = [AT('.ch-home') && document.querySelector('#chase').dataset.s, !RUN()]; nativeBack(); out.town = !chaseIs();
    /* closed in the middle: what was picked up and how deep it was is in the save already */
    IN({ lv: 1, seen: SEEN, runs: 9 }); CC_CHASEUI.hold(); CC_CHASEUI.start(5); const you = CHASE_PLAYER(CHASE_WHO.perfect, 4); GO(60000, () => RUN().gates >= 4 && RUN().gems > 5, you); const q = JSON.parse(JSON.stringify(buildSave())).player.chase; out.kept = [q.gems, RUN().gems, q.top[1], Math.floor(RUN().depth)]; applySave(JSON.parse(JSON.stringify(buildSave()))); out.gone = !chaseIs(); return out;
  });
  ck('a page that is hidden finds him waiting, and Rolly too', H.rolls === 'roll' && H.hid[0] && /Rocky is waiting/.test(H.hid[1]) && /so is Rolly/.test(H.hid[1]), H);
  ck('…and there is a moment to look before it goes on', H.breath && H.on, H);
  ck('Back asks first, then goes up with everything, then home, then the town', H.ask[0] && !H.ask[1] && H.up[0] && /Back home/.test(H.up[1]) && H.up[2] && H.up[3] && H.up[4] === 10 && H.home[0] === 'home' && H.home[1] && H.town, H);
  ck('the gems and the metres are in the save as they come, and a save that is read puts the run away', H.kept[0] > 5 && H.kept[0] === H.kept[1] && H.kept[2] === H.kept[3] && H.gone, H);

  say('what a friend does');
  const F = await pg.evaluate(() => {
    const out = {}, rec = (i, l) => i == null ? {} : { fr: { [i]: l || 1 }, team: [i] }, base = { lv: 1, runs: 9 };
    IN({}); /* how long it takes him to catch somebody who stopped, and how many gates he sleeps through */
    const alone = (i, l) => { CHASE_DOWN(1, 'perfect', 5, { rec: Object.assign({}, base, rec(i, l)), until: R => R.gates >= 2 }); const R = RUN(), t = R.t; GO(2e5, () => R.over); return Math.round(R.t - t); }, wakes = (i, l) => { CHASE_DOWN(1, 'perfect', 5, { rec: Object.assign({}, base, rec(i, l)), until: R => R.ball.state === 'roll' }); return RUN().gates; }, to = (i, l, m) => CHASE_DOWN(1, 'perfect', 5, { rec: Object.assign({}, base, rec(i, l)), until: R => R.gates >= m });
    out.slow = [alone(), alone(2, 3)]; out.late = [wakes(), wakes(7, 1), wakes(7, 3)]; const g0 = to(null, 0, 5); out.gems = [g0.gems, to(4, 3, 5).gems]; out.run = [g0.ms, to(6, 3, 5).ms];
    /* the hedgehog: caught, and it goes on */
    CHASE_DOWN(1, 'perfect', 5, { rec: Object.assign({}, base, rec(3)), until: R => R.ball.state === 'roll' && R.gates >= 3 }); const R = RUN(); out.saves = [R.saves]; CC_CHASEUI.hold(); GO(90000, () => R.saves === 0); out.saves.push(R.saves, R.over, R.pos - R.ball.d > 1); GO(90000, () => R.over); out.saves.push(R.over);
    /* the bat: a key that writes the last code; the mushroom: one place more; the beetle and the owl light something up */
    CHASE_DOWN(1, 'perfect', 5, { rec: Object.assign({}, base, rec(1, 3)), until: R => R.gates >= 3 && CC_CHASEKEYS.cur() && CC_CHASEKEYS.cur().kind === 'write' && !CC_CHASEKEYS.cur().T0.some(x => x.t === 'a') }); CC_CHASEKEYS.strip(); out.bat = document.querySelectorAll('#chase [data-b]').length; const b = AT('[data-b]'), g = CC_CHASEKEYS.cur(); if (b) { b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); out.wrote = g.T0.filter(x => x.t === 'm').length; }
    const left = i => { CHASE_DOWN(1, null, 5, { max: 25, rec: Object.assign({}, base, rec(i, 3)) }); return CC_CHASE.slotsLeft(CC_CHASEKEYS.cur()); }; out.room = [left(0), left(8)];
    const look = i => { CHASE_DOWN(1, null, 5, { max: 3000, rec: Object.assign({}, base, rec(i, 3)) }); const S = CC_CHASESCENE.s, g = CC_CHASEKEYS.cur(); for (const x of g.T.filter(x => x.t === 'a').slice(0, 2)) AT('.ch-play ' + '[data-k="' + x.k + '"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); CC_CHASESCENE.snap(); CC_CHASEUI.step(16); const c = S.cv, d = S.g.getImageData(0, 0, c.width, Math.round((S.VH - S.ph) * S.D)).data; let h = 0; for (let k = 0; k < d.length; k += 16) h = (Math.imul(h, 31) + d[k]) | 0; return h; };
    out.look = [look(0), look(5), look(2)]; return out;
  });
  ck('the turtle slows Rolly down, the flying fish lets him sleep', F.slow[1] > F.slow[0] * 1.08 && F.late.join() === '2,3,5', F);
  ck('the jellyfish makes gems worth more, the lizard makes him run faster', F.gems[1] >= F.gems[0] * 2 && F.run[1] < F.run[0] * .97, F);
  ck('the hedgehog: caught, saved, and on he goes, once', F.saves[0] === 1 && F.saves[1] === 0 && !F.saves[2] && F.saves[3] && F.saves[4] === 1, F.saves);
  ck('the bat writes the last codes with one key, the mushroom makes room for one more', F.bat >= 1 && F.wrote === 1 && F.room[1] === F.room[0] + 3, F);
  ck('the beetle and the owl show something in the cave', new Set(F.look).size === 3, F.look);
  /* gems are paid for a stronger one: every strength is more than the one before it, and its line says how much */
  const U = await pg.evaluate(() => { const bad = [], of = ['see', 'bats', 'slow', 'saves', 'gems', 'owl', 'run', 'late', 'room'];
    CHASE_FRIENDS.forEach((f, i) => { const a = CHASE_POWER[of[i]]; if (f.p.length !== 3 || new Set(f.p.map(p => p[0])).size !== 3 || new Set(f.p.map(p => p[1])).size !== 3 || a.length !== 4 || a.some((v, l) => l && v <= a[l - 1])) bad.push(f.n[0]); f.p.forEach((p, l) => { const n = /\d/.exec(p[0]); if (n && +n[0] !== a[l + 1]) bad.push([f.n[0], l + 1, p[0]]); }); }); return bad; });
  ck('a friend made stronger does more at every strength, and says what', !U.length, U);

  say('dark, and what is read is in the light');
  const L = await pg.evaluate(() => {
    const out = []; for (const [lv, m] of [[1, 20], [1, 120], [2, 60], [3, 160]]) { CHASE_DOWN(lv, 'perfect', 3 + m, { rec: { lv, from: Math.floor(m / 50), fr: { 0: 1, 1: 1, 2: 1 }, runs: 9 }, until: R => R.depth >= m && R.cur.t === 'gate' && CC_CHASEKEYS.cur() });
      const S = CC_CHASESCENE.s; S.clock += 2000; CC_CHASESCENE.snap(); for (let i = 0; i < 40; i++) CC_CHASEUI.step(16); const D = S.D, H = Math.round((S.VH - S.ph) * D), g = S.g, lum = (x, y, w, h) => { const d = g.getImageData(Math.max(0, x * D | 0), Math.max(0, y * D | 0), Math.max(1, w * D | 0), Math.max(1, h * D | 0)).data, a = []; for (let i = 0; i < d.length; i += 4 * 13) a.push(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11); a.sort((p, q) => p - q); return { mid: a[a.length >> 1], hi: a[Math.floor(a.length * .9)] }; };
      const me = CC_CHASE.me, X = CC_CHASESCENE.px(me.u), Y = (me.y + .5) * S.T - S.cam, f = CC_CHASEKEYS.cur(), b = f && CC_CHASE.spot(f, 0), all = lum(0, S.top, S.VW, H / D - S.top), here = lum(X - S.T, Y - S.T, S.T * 2, S.T * 1.6), gate = b && lum(CC_CHASESCENE.px(b.u) - S.T * .5, (b.y - .1) * S.T - S.cam, S.T, S.T); out.push({ lv, m, all: Math.round(all.mid), here: Math.round(here.hi), gate: gate && Math.round(gate.hi) }); } return out;
  });
  ck('it is a cave: most of the picture is dark on every layer', L.every(q => q.all < 60), L);
  ck('…and he, and the gate that is being written, are lit', L.every(q => q.here > 90 && q.here > q.all * 2 && q.gate > 70), L);
  await quiet(pg, errs, ck);
}

/* ---------------- 4. what is kept, and what the town has of it ---------------- */
async function keep(b) {
  const { say, ck } = walk(); const { pg, errs } = await open(b, { chase: null });
  say('the record');
  const K = await pg.evaluate(() => {
    const out = { bad: [], keys: new Set() }, N = [null, 0, -3, 1e99, NaN, '7', 'x', [], {}, [1, 2], { 0: 5 }, true, { __proto__: { a: 1 } }], good = { v: 1, lv: 2, top: [10, 60, 160, 0], gems: 900, fr: { 0: 3, 2: 1 }, team: [2, 0], from: 1, seen: { run: 1 }, runs: 7, secret: 0, look: 2, looks: [0, 2], i: 2, c: 2 };
    /* every place of it broken every way: it reads, it is a record, and a second reading changes nothing */
    const fine = d => d.v === 1 && [0, 1, 2, 3].includes(d.lv) && d.top.length === 4 && d.top.every(v => Number.isInteger(v) && v >= 0) && d.gems >= 0 && Number.isInteger(d.gems) && d.team.length <= 2 && d.team.every(i => d.fr[i]) && Object.values(d.fr).every(v => v >= 1 && v <= 3) && (d.from === 0 || d.fr[d.from - 1]) && d.looks.includes(d.look) && d.looks[0] === 0 && d.c <= Object.keys(d.fr).length;
    for (const k in good) for (const v of N) { if (k === 'v') continue; const q = JSON.parse(JSON.stringify(good)); q[k] = v; player.chase = q; try { const d = chaseState(), s = JSON.stringify(d); player.chase = JSON.parse(s); if (!fine(d) || JSON.stringify(chaseState()) !== s) out.bad.push([k, String(v)]); } catch (e) { out.bad.push([k, String(v), String(e)]); } }
    for (const v of N) { player.chase = v; try { if (!fine(chaseState())) out.bad.push(['all', String(v)]); } catch (e) { out.bad.push(['all', String(v), String(e)]); } }
    /* as good as it was, through a save */
    player.chase = JSON.parse(JSON.stringify(good)); const s0 = JSON.stringify(chaseState()), z = JSON.parse(JSON.stringify(buildSave())); applySave(z); out.same = [JSON.stringify(chaseState()) === s0, saveLost.length, s0.length];
    /* a later version's: left as it is, and the run is not offered */
    const l = JSON.parse(JSON.stringify(z)); l.player.chase = { v: 2, gems: 'many', rooms: [1] }; applySave(l); updateHud(); out.later = [chaseIsOpen(), deepIsOpen(), JSON.stringify(buildSave().player.chase), chaseShow(9, 9), chaseMost()]; applySave(z); return out;
  });
  ck('broken in every place, every way, it still reads, and reads the same again', !K.bad.length, K.bad.slice(0, 5));
  ck('a save has all of it', K.same[0] && K.same[1] === 0 && K.same[2] < 1200, K.same);
  ck('a record a later version made is left alone, and only the quiet way is offered', K.later[0] === false && K.later[1] && K.later[2] === '{"v":2,"gems":"many","rooms":[1]}' && K.later[3] === false && K.later[4] === 0, K.later);

  say('gems');
  const G = await pg.evaluate(async () => {
    const out = {}, later = ms => new Promise(r => setTimeout(r, ms)), tap = s => { const e = AT(s); if (!e) return false; e.click(); return true; }, d = () => chaseState(); coins = 777; stash = { wood: 5, stone: 5, iron: 5, crystal: 5, water: 5 }; const bank = JSON.stringify(stash);
    IN({ gems: 200, fr: { 0: 1, 1: 1, 2: 1 }, team: [0, 1], top: [0, 160, 0, 0], c: 3 }); await later(500);
    CC_CHASEUI.friend(4); out.stranger = CC_CHASEUI.s.sheet; CC_CHASEUI.friend(1); out.who = AT('.dp-sheet.open h2').textContent; tap('.dp-sheet.open [data-c=grow]'); out.grew = [d().fr[0], d().gems]; tap('.dp-sheet.open [data-c=grow]'); out.few = [d().fr[0], d().gems, AT('.dp-sheet.open .ch-note').textContent];
    CC_CHASEUI.friend(3); tap('.dp-sheet.open [data-c=with]'); out.two = [d().team.join(), AT('.dp-sheet.open .ch-note').textContent]; CC_CHASEUI.friend(1); tap('.dp-sheet.open [data-c=with]'); CC_CHASEUI.friend(3); tap('.dp-sheet.open [data-c=with]'); out.team = d().team.join(); tap('.dp-sheet.open [data-c=from]'); out.from = d().from; chaseBack();
    out.go = AT('.ch-dock .dp-go').textContent; CC_CHASEUI.looks(); tap('.dp-sheet.open [data-c="1"]'); out.look0 = [d().look, d().gems]; d().gems = 120; tap('.dp-sheet.open [data-c="1"]'); out.look = [d().look, d().gems, d().looks.join()]; tap('.dp-sheet.open [data-c="0"]'); tap('.dp-sheet.open [data-c="1"]'); out.again = [d().look, d().gems]; chaseBack();
    out.kept = JSON.parse(JSON.stringify(buildSave())).player.chase; CC_CHASEUI.start(4); out.at = RUN().depth; chaseHide(true); out.money = [coins, JSON.stringify(stash) === bank];
    deepShow(9, 9); document.querySelector('#deep .dp-start').click(); CC_DEEPUI.tick(16); out.worn = CC_DEEPUI.s.bot.color; deepHide(true); return out;
  });
  ck('a friend grows for gems, and says how many are missing when they are', G.stranger === null && G.who === 'Lantern Beetle' && G.grew.join() === '2,50' && G.few[0] === 2 && G.few[1] === 50 && /450/.test(G.few[2]), G);
  ck('two come along and never three, and the way can begin where one of them lives', /two/i.test(G.two[1]) && G.two[0] === '0,1' && G.team === '1,2' && G.from === 3 && /150/.test(G.go) && G.at === 150, G);
  ck('what Rocky wears is bought once, with gems and nothing else', G.look0.join() === '0,50' && G.look.join('|') === '1|20|0,1' && G.again.join() === '1,20' && G.kept.look === 1 && G.money[0] === 777 && G.money[1], G);
  ck('…and he wears it on the quiet way too', G.worn === '#6fd0ff', G.worn);

  say('the town');
  const T = await pg.evaluate(async () => {
    const out = {}, later = ms => new Promise(r => setTimeout(r, ms)), step = () => { const s = journeyNext(); return s ? [s.id, s.title, s.hint] : null; };
    /* a player of v298, who knows the cave and not the run */
    TOWN(null); out.bar = step(); const p = townFind('deep'); follow = false; cam.scale = 1; cam.x = townFx(p.x); cam.y = townFy(p.y) - 60; journeyNext().go(); await later(500); const C = document.getElementById('vilCard'); out.card = [C.classList.contains('open'), [...C.querySelectorAll('.dp-way')].map(e => e.dataset.act), C.innerText.replace(/\s+/g, ' ')]; out.once = [chaseState().i, (step() || [])[1] !== out.bar[1]];
    C.querySelector('[data-act=quiet]').click(); await later(300); out.quiet = [deepIs(), chaseIs(), C.classList.contains('open')]; deepHide(true); await later(300);
    villageCardOpen('deep:deep'); await later(200); C.querySelector('[data-act=run]').click(); await later(600); out.run = [deepIs(), chaseIs(), chaseState().i, calmNow(), worldHidden()]; out.one = deepShow(9, 9); chaseHide(true); await later(300); villageCardOpen('deep:deep'); await later(200); out.old = /New/.test(C.innerText);
    /* a card of the day that comes just now waits until the door is shut */
    let said = 0; whenCalm('today:done', () => { said++; }, Infinity, true); await later(1000); out.door = [said, calmNow()]; villageCardClose(); for (let i = 0; i < 40 && !said; i++) await later(100); out.door.push(said); out.calm = [calmNow(), worldHidden()];
    /* friends come up: once, with a name, and they walk about, never more than six and never two of a kind */
    HELD.length = 0; document.querySelector('#toasts').textContent = ''; const d = deepState(); d.best = 310; d.u = 6; chaseState().fr = { 0: 1, 1: 1 }; out.waits = deepWaits(); deepRise(); await later(200); out.news = document.querySelector('#toasts').textContent + HELD.map(h => h.text || h.t || '').join(); out.after = [chaseWaits(), chaseState().c];
    CC_AIR.on = false; cam.scale = .5; const seen = n => { for (let i = 0; i < n; i++) draw(performance.now()); return deepFolk.map(f => f.l); }; out.folk = seen(2); chaseState().fr = { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1 }; chaseState().c = 9; d.best = 900; d.u = 18; out.many = seen(2); out.kinds = new Set(out.many.map(l => CC_DEEPART.kindOf(l))).size;
    /* what the village has to say comes first; then who is next to meet, for somebody who has run */
    chaseState().runs = 3; chaseState().top = [0, 130, 0, 0]; chaseState().fr = { 0: 1, 1: 1 }; chaseState().c = 2; islesState().v = isleLeg(); out.next = step(); return out;
  });
  ck('who has been down the quiet way hears once that there is something new', T.bar && T.bar[0] === 'deep' && /Something new in the Deep/.test(T.bar[1]) && T.once[0] === 1 && T.once[1], T);
  ck('the tower has two buttons, and the quiet way is one of them, as it was', T.card[0] && T.card[1].join() === 'quiet,run' && /The quiet way/.test(T.card[2]) && /Run, Rocky!/.test(T.card[2]) && /New/.test(T.card[2]) && T.quiet[0] && !T.quiet[1] && !T.quiet[2], T);
  ck('…the other one runs, one screen at a time, and the world waits under it', !T.run[0] && T.run[1] && T.run[2] === 2 && !T.run[3] && T.run[4] && T.one === false && !T.old && T.calm[0] && !T.calm[1], T);
  ck('nothing comes down over the two buttons: what the day has to say waits until the card is shut', T.door.join() === '0,false,1', T.door);
  ck('a friend that was met lives in the town: one line says so', T.waits && /Cave Bat lives in your town now/.test(T.news) && !T.after[0] && T.after[1] === 2, T);
  ck('…no more than six walk about, and never two of a kind', T.folk.length >= 3 && T.folk.length <= 6 && T.many.length === 6 && T.kinds === 6, T);
  ck('the bar says who is next only when nothing else asks', T.next && /Run, Rocky/.test(T.next[1]) && /20 m to go/.test(T.next[2]), T.next);

  say('a world v298 left behind');
  const V = await pg.evaluate(async s => {
    const out = {}, later = ms => new Promise(r => setTimeout(r, ms)); applySave(JSON.parse(JSON.stringify(s))); updateHud(); await later(60); const d = s.player.deep, D = deepState(); out.deep = [saveLost.length, D.best === d.best, D.r.length === d.r.length, D.u === d.u, deepMarks().every(id => townFind(id)), D.best];
    out.run = [chaseIsOpen(), chaseMost(), chaseMet().length, chaseState().i]; CALM(); deepShow(9, 9); await later(500); out.quiet = [deepIs(), document.querySelectorAll('#deep .dp-row,#deep .dp-rule').length, CC_DEEPUI.s.state]; const y = CC_DEEPUI.s.me && CC_DEEPUI.s.me.y; out.y = y; deepHide(true); await later(300);
    chaseShow(9, 9); out.in = chaseIs(); chaseHide(true); return out;
  }, OLD);
  ck('the quiet way is as he left it: how deep, his rules, and what came up', V.deep.slice(0, 5).join() === '0,true,true,true,true' && V.deep[5] > 100 && V.quiet[0] && V.quiet[2] === 'stop', V);
  ck('…and the run is open to him, from the top', V.run.join() === 'true,0,0,0' && V.in, V);
  await quiet(pg, errs, ck);
}

/* ---------------- 5. taps, and nothing but taps ---------------- */
async function taps(b, he) {
  const { say, ck } = walk(); const { pg, errs } = await open(b, { he, w: he ? 390 : 440, h: he ? 844 : 956 });
  const at = (f, a) => pg.evaluate(f, a), T = (en, hb) => he ? hb : en;
  /* a finger on the middle of what is on the screen there, and it has to be that */
  const spot = s => at(s => { for (const e of document.querySelectorAll(s)) { const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (!r.width || c.visibility === 'hidden') continue; const x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y); if (h && (h === e || e.contains(h))) return [x, y]; } return null; }, s);
  const tap = async (s, ms) => { let p = null; for (let i = 0; i < 100 && !(p = await spot(s)); i++) await wait(50); if (!p) throw new Error('nothing to tap: ' + s); await pg.touchscreen.tap(p[0], p[1]); await wait(ms == null ? 420 : ms); };
  const till = (f, ms, a) => pg.waitForFunction(f, a === undefined ? null : a, { timeout: ms || 20000, polling: 60 }).then(() => true, () => false);
  say(T('English: from the town to the first friend and back up', 'Hebrew: from the town to the first friend and back up'));
  await at(() => { player.chase = null; updateHud(); CALM(); const m = townFind('deep'); follow = false; camAim = null; cam.scale = 1; cam.x = townFx(m.x); cam.y = townFy(m.y) - 60; }); await wait(400);
  const xy = await at(() => deepAt()); await pg.touchscreen.tap(xy[0], xy[1]);
  ck('a tap on the tower: two ways down', await till(() => document.querySelectorAll('#vilCard.open .dp-way').length === 2)); await wait(500);
  await tap('#vilCard .dp-way[data-act=run]', 100); ck('…and the second is the run', await till(() => chaseIs() && !!document.querySelector('#chase.full')));
  await tap('#chase .ch-dock .dp-go', 200); ck('down we go', await till(() => CC_CHASE.r && document.querySelector('#chase').dataset.s === 'run'));

  /* the very first gate: a ring stands round the next key, and that is all this one follows */
  ck('the first gate: a ring stands round the next key', await till(() => document.querySelector('#chase .ch-panel .nudge')));
  const hint = await at(() => document.querySelector('#chase .ch-tell').textContent); await tap('#chase .ch-panel .nudge', 150); const two = await at(() => document.querySelector('#chase .ch-panel .nudge').dataset.e); await tap('#chase .ch-panel .nudge', 0);
  ck('…two taps, and it goes', two === 'run' && (he ? /לוחצים/ : /Press/).test(hint) && await till(() => CC_CHASE.r.plan[1].code && CC_CHASE.r.plan[1].done, 30000), [two, hint]);

  /* every other one is read and written, at the pace it comes. In English half of it on a real keyboard */
  await at(() => { window.ME = CHASE_PLAYER(CHASE_WHO.perfect, 5); });
  const typed = k => { const m = /data-e="(run|del)"/.exec(k); return m ? (m[1] === 'run' ? 'Enter' : 'Backspace') : null; };
  let gates = 0, keys = 0, board = 0, lost = [];
  const play = async until => { for (let i = 0; i < 2000; i++) {
    const s = await at(() => { const g = CC_CHASEKEYS.cur(), R = CC_CHASE.r; if (!R || R.done || document.querySelector('#chase .ch-card.on')) return { stop: 1 }; if (!g || g.code) return {}; const K = ME.keys(g); return { K, kind: g.kind, verbs: g.K }; });
    if (s.stop || await at(until)) return; if (!s.K) { await wait(60); continue; }
    gates++;
    for (const k of s.K) { keys++; const verb = /data-k="(\w+)"/.exec(k), n = verb && s.verbs.indexOf(verb[1]) + 1, key = !he && keys % 2 ? (n ? String(n) : typed(k)) : null;
      if (key) { board++; await pg.keyboard.press(key); } else { const p = await spot('#chase .ch-play ' + k); if (!p) { lost.push([k, s.kind]); break; } await pg.touchscreen.tap(p[0], p[1]); } await wait(45); }
  } };
  await play(() => !!CC_CHASE.r.dance); let R = await at(() => ({ d: CC_CHASE.r.depth, over: CC_CHASE.r.over, dance: !!CC_CHASE.r.dance, first: CC_CHASE.r.firsts, gates: CC_CHASE.r.gates, ball: CC_CHASE.r.ball.state, gems: CC_CHASE.r.gems }));
  ck('fifty metres of gates, written while he runs' + (he ? '' : ', half of them on a real keyboard'), R.d === 50 && !R.over && R.dance && R.gates === 8 && R.first >= 7 && R.ball === 'roll' && R.gems > 8 && !lost.length && (he || board > 4), [R, gates, keys, board, lost]);
  ck('the first friend asks for a dance', await till(t => new RegExp(t).test(document.querySelector('#chase .ch-tell').textContent), 4000, he ? 'רוקדים' : 'Dance with me'), await at(() => document.querySelector('#chase .ch-tell').textContent));
  await play(() => !CC_CHASE.r.dance); ck('…and comes along', await till(() => document.querySelector('#chase .ch-card.on') && chaseMet().length === 1), await at(() => document.querySelector('#chase .ch-card').textContent));
  await tap('#chase .ch-card.on [data-c=up]'); const E = await at(() => document.querySelector('#chase .ch-card.on').innerText.replace(/\s+/g, ' '));
  ck('up again: how it went, and who is next', (he ? /שיא חדש/ : /New record/).test(E) && /50/.test(E) && (he ? /עטלף/ : /Cave Bat/).test(E), E);
  await tap('#chase .ch-card.on [data-c=home]', 500); ck('home: she lives there now', await at(() => document.querySelector('#chase').dataset.s === 'home' && !document.querySelector('#chase .ch-stn[data-s="1"]').classList.contains('no')));
  /* a sheet, pulled down with a finger like any other */
  await tap('#chase .ch-closet', 600); const g = await at(() => { const r = document.querySelector('#chase .dp-sheet.open').getBoundingClientRect(); return [r.left + r.width / 2, r.top + 14, r.height]; }), cdp = await pg.context().newCDPSession(pg);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await touch('touchStart', g[0], g[1]); for (let i = 1; i <= 8; i++) { await touch('touchMove', g[0], g[1] + g[2] * .7 * i / 8); await wait(16); } await touch('touchEnd');
  ck('the wardrobe is pulled down like any other sheet', await till(() => !CC_CHASEUI.s.sheet && !document.querySelector('#chase .dp-sheet.open'), 8000)); await wait(300);
  await tap('#chase .ch-top .x', 100); ck('✕ is the town', await till(() => !chaseIs() && !document.querySelector('#chase')));
  ck('…and she has come up to live in it', await till(() => chaseState().c === 1, 20000) && await till(t => new RegExp(t).test(document.querySelector('#toasts').textContent), 20000, he ? 'חיפושית הפנס גרה עכשיו' : 'Lantern Beetle lives in your town'), await at(() => [chaseState().c, document.querySelector('#toasts').textContent]));
  await quiet(pg, errs, ck);
}

/* ---------------- 6. every phone ---------------- */
async function pages(b) {
  const { say, ck } = walk();
  say('every key a finger wide, nothing cut, on every phone');
  /* `sharp`: three dots of an iPhone's screen to one of the page's. The picture was that much too
     large there and nobody had looked: every page of a suite has one dot to one */
  const one = async (w, h, he, sharp, notch, calm) => {
    const { pg, errs } = await open(b, { w, h, he, sharp, calm }), name = w + 'x' + h + (he ? ' he' : '') + (sharp ? ' x' + sharp : '') + (notch ? ' notch' : '') + (calm ? ', reduced motion' : '');
    if (notch) await pg.addStyleTag({ content: ':root{--sat:47px !important;--sab:34px !important}' });
    /* until what slides has arrived: by itself, not by the clock */
    const still = () => pg.waitForFunction(() => !document.querySelector('#chase').getAnimations({ subtree: true }).some(a => a.playState === 'running' && a.effect.getComputedTiming().endTime < Infinity), null, { timeout: 15000 });
    await pg.evaluate(() => { window.REC = { gems: 640, fr: { 0: 2, 1: 1, 2: 1 }, team: [0, 1], top: [0, 187, 120, 60], seen: SEEN, runs: 9, looks: [0, 1], c: 3 }; IN(REC);
      /* to the first moment that is so, as a player gets there */
      window.TO = (lv, seed, until, o, who) => { Object.assign(chaseState(), { lv, from: 0, fr: { 0: 2, 1: 1, 2: 1 }, team: [0, 1] }, o); CC_CHASEUI.hold(); CC_CHASEUI.start(seed); const me = CHASE_PLAYER(CHASE_WHO[who || 'coder'], seed); const f = new Function('R', 'g', 'return ' + until), t = GO(3e5, () => f(RUN(), CC_CHASEKEYS.cur()), me); CC_CHASESCENE.snap(); CC_CHASEUI.step(16); return t < 3e5; }; });
    await wait(500); await still();
    const see = () => pg.evaluate(() => {
      const box = e => e.getBoundingClientRect(), sab = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sab')) || 0, sat = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0, S = CC_CHASESCENE.s, R = CC_CHASE.r;
      const shown = e => { const r = box(e), c = getComputedStyle(e); if (!r.width || c.visibility === 'hidden' || +c.opacity < .05) return false; const p = e.closest('.dp-sheet,.ch-card,.ch-play,.ch-home,.ch-tell'); return !p || (p.matches('.dp-sheet') ? p.matches('.open') : p.matches('.ch-card,.ch-tell') ? p.matches('.on') : p.matches('.ch-play') ? !p.matches('.off') : document.querySelector('#chase').dataset.s === 'home'); };
      const vis = [...document.querySelectorAll('#chase button')].filter(e => !e.closest('.ch-fly') && shown(e)), roll = e => !!e.closest('.ch-lad'), name = e => (e.className + ' ' + (e.textContent || e.getAttribute('aria-label') || '')).trim().slice(0, 40), r0 = v => Math.round(v * 10) / 10;
      /* a chip on the line is as big as lets all of the code be on it */
      const small = vis.filter(e => { const r = box(e), min = e.closest('.ch-st') ? 24 : 39.5; return r.height < min || r.width < min; }).map(e => name(e) + ' ' + r0(box(e).width) + 'x' + r0(box(e).height));
      const off = vis.filter(e => { const r = box(e); return r.left < -1 || r.right > innerWidth + 1 || (!roll(e) && !e.closest('.dp-b,.ch-card') && (r.bottom > innerHeight - sab + 1 || r.top < sat - 1)); }).map(name);
      /* words: all of them on the thing they stand on, and none cut where it hides what is over */
      const own = e => { const g = document.createRange(), a = [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()).map(n => { g.selectNodeContents(n); return g.getBoundingClientRect(); }); return a.length ? { left: Math.min(...a.map(r => r.left)), right: Math.max(...a.map(r => r.right)), top: Math.min(...a.map(r => r.top)), bottom: Math.max(...a.map(r => r.bottom)) } : null; };
      const cut = [...document.querySelectorAll('#chase h1,#chase h2,#chase p,#chase b,#chase span,#chase small,#chase em,#chase button')].filter(e => { if (e.closest('.ch-fly,.ch-cv') || !shown(e)) return false; const r = own(e); if (!r) return false; const p = box(e.closest('button,.dp-sheet,.ch-card,.ch-tell,.ch-st,.ch-top,.ch-hud,.ch-dock,.ch-land') || e), c = getComputedStyle(e);
        return r.left < Math.max(p.left, 0) - 1 || r.right > Math.min(p.right, innerWidth) + 1 || (e.closest('button') && c.position !== 'absolute' && (r.top < p.top - 3 || r.bottom > p.bottom + 3)) || (c.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1); }).map(name);
      /* a card is all there or scrolls, and its green button is in sight */
      const C = document.querySelector('#chase .ch-card.on,#chase .dp-sheet.open'), go = C && C.querySelector('.dp-go,.ch-opt,.ch-lk button'), card = !C || (box(C).top >= sat && (!go || box(go).bottom <= innerHeight - sab + 1));
      /* in a run: he, and the gate that is being written, are over the keys */
      let seen = true; if (R && !R.done && !C) { const y = (CC_CHASE.me.y + .5) * S.T - S.cam, f = CC_CHASEKEYS.cur(), q = f && f.t === 'gate' ? (f.y + .5) * S.T - S.cam : y; seen = y > S.top && y < S.VH - S.ph && q < S.VH - S.ph && (S.VH - S.ph) / S.VH > .4; if (!seen) seen = [Math.round(y), Math.round(q), S.top, S.VH - S.ph]; }
      const cv = box(document.querySelector('#chase .ch-cv')), app = box(document.querySelector('#chase .ch-app')), pics = [...document.querySelectorAll('#chase img,#chase canvas')].filter(e => !e.closest('.ch-fly') && shown(e) && box(e).width > innerWidth + 1).map(name);
      if (Math.abs(cv.width - app.width) > 1 || Math.abs(cv.height - app.height) > 1) pics.push([cv.width, cv.height, app.width, app.height]);
      return { n: vis.length, small, off, cut, card, seen, pics, at: R ? R.cur.kind || R.cur.t : 'home' };
    });
    const B = {}, st = async (k, js, on) => { const ok = await pg.evaluate(js); await wait(60); await still(); B[k] = await see(); B[k].ok = ok !== false && (!on || await pg.evaluate(on)); };
    await st('home', '1'); await st('the end of it', "AT('.ch-lad').scrollTop=1e6"); await st('a friend', "AT('.ch-lad').scrollTop=0;CC_CHASEUI.friend(2)", "CC_CHASEUI.s.sheet==='friend'"); await st('the wardrobe', 'chaseBack();CC_CHASEUI.looks()', "CC_CHASEUI.s.sheet==='looks'");
    await st('beginners', "chaseBack();TO(1,5,'R.at>=2&&g&&g.kind===\"write\"&&g.T0.length>2')"); await st('a mistake to find', "TO(1,5,'g&&g.kind===\"fix\"')"); await st('two ways', "TO(1,2,'g&&g.kind===\"pick\"',{from:3})"); await st('a door', "TO(1,5,'g&&g.kind===\"num\"')");
    await st('advanced', "TO(2,4,'g&&g.kind===\"write\"&&g.T0.length>2')"); await st('champions', "TO(3,9,'g&&g.kind===\"write\"&&g.T0.length>=CC_GATES.size(g.T)&&g.T0.length>3')"); await st('a door to type at', "TO(3,9,'g&&g.kind===\"num\"&&g.ans')"); await st('a question', "TO(3,11,'g&&g.C&&g.T0.length>1')");
    await st('a dance', "TO(1,6,'R.dance&&R.dance.T0.length>1',{fr:{},team:[]})"); await st('who comes along', "TO(1,6,'AT(\".ch-card.on\")',{fr:{},team:[]})", "!!AT('.ch-card.on .ch-who')"); await st('one rule of three', "TO(1,6,'AT(\".ch-card.on .ch-opt\")',{fr:{0:1},team:[0]})", "document.querySelectorAll('#chase .ch-card.on .ch-opt').length===3");
    await st('waiting', "TO(2,6,'R.t>9000');CC_CHASEUI.pause(true)", "!!AT('.ch-card.on [data-c=up]')"); await st('how it went', "AT('.ch-card.on [data-c=up]').click()", "!!AT('.ch-card.on .ch-num')");
    const bad = Object.keys(B).filter(k => { const q = B[k]; return !q.ok || q.small.length || q.off.length || q.cut.length || q.pics.length || !q.card || q.seen !== true; }), why = {}; for (const k of bad) why[k] = B[k];
    ck(name + ': seventeen places, every key and word of them', !bad.length && Object.keys(B).length === 17, why);
    await quiet(pg, errs, ck);
  };
  await Promise.all([one(440, 956, false, 3), one(390, 664, true)]); await Promise.all([one(360, 640, false, 2), one(390, 844, true, 3, true, true)]);
}

const ONLY = process.argv[2];
(async () => {
  const lanes = { code, people, run, keep, he: q => taps(q, true), en: q => taps(q, false), pages };
  const todo = Object.keys(lanes).filter(k => !ONLY || k === ONLY), b = await chromium.launch(LAUNCH);
  const go = k => lanes[k](b).catch(e => { fail++; LINES.push(['  ❌ ' + k + ' stopped: ' + (e && e.stack || e)]); });
  if (todo.includes('code')) await go('code');
  /* the two that tap play in real time: they have the machine with one that waits */
  await Promise.all(['he', 'en', 'keep'].filter(k => todo.includes(k)).map(go)); await Promise.all(['people', 'run', 'pages'].filter(k => todo.includes(k)).map(go));
  await b.close();
  for (const l of LINES) for (const s of l) console.log(s);
  console.log(`\n${fail ? '❌' : '✅'} chase: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
