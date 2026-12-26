/* Run, Rocky!: a player made of code, for the suites (test/chase.js, test/webkit.js)
   ---------------------------------------------------------------------------
   It is put into the page and plays with the keys that are on the screen: it looks
   at a gate, thinks as long as somebody of its age would, presses one key after the
   other and now and then the wrong one. Four people and a perfect one:

     a     ms to take in something new        b     ms from one key to the next
     e     how often a key is the wrong one   sees  how often it uses Rocky's own rule

   They are guesses about people, not people. What the suite holds with them is that
   a level is hard and not impossible, and that nobody who plays right is caught.

   CHASE_PLAYER(who, seed)            somebody; .tick(ms) is their clock, and
                                      .keys(gate) what they would press now
   CHASE_DOWN(lv, who, seed, o)       a whole way down, as fast as the machine goes */
window.CHASE_WHO = {
  child8: { a: 3000, b: 800, e: .16, sees: .5 }, child11: { a: 2100, b: 600, e: .11, sees: .75 },
  grown: { a: 1700, b: 470, e: .08, sees: .9 }, coder: { a: 1100, b: 360, e: .05, sees: 1 }, perfect: { a: 300, b: 90, e: 0, sees: 1 }
};
window.CHASE_PLAYER = (who, seed) => {
  const G = CC_GATES, r = G.rng(seed || 7), q = s => document.querySelector('#chase ' + s), one = a => a[Math.floor(r() * a.length)];
  const press = s => { const e = q('.ch-play ' + s); if (!e) return false; e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return true; };
  const about = v => v * (1 + (r() + r() - 1) * .28);
  /* how much there is to think, against the simplest gate there is */
  const think = g => g.kind === 'num' ? .5 + .95 * g.Q.w : g.C ? (g.C.length > 1 ? 2.3 : 1.7) : g.kind === 'pick' ? 1.1 : g.kind === 'fix' ? 1.15 : g.kind === 'ask' ? 1.2 : g.kind === 'dance' ? 1.6
    : g.lv <= 1 ? .8 + .12 * g.T.length : g.lv === 2 ? 1 + .1 * G.size(g.T) : 1.2 + .12 * G.size(g.T);
  /* what Rocky's own rule does need not be written */
  const short = g => {
    const own = CC_CHASE.r.own; if (!own || g.t !== 'gate' || r() > who.sees) return g.T;
    const W = [], go = L => { let n = 0; for (const o of L) { if (o.x.t === 'r') { const at = W.length; W.push(o.x); if (!go(o.b) && !o.x.fix) W.length = at; else { W.push({ t: 'e' }); n++; } } else if (!(o.x.t === 'a' && o.x.k === own)) { W.push(o.x); n++; } } return n; };
    go(G.parse(g.T)); while (W.length && W[W.length - 1].t === 'e') W.pop();
    return W.some(x => x.t === 'a' || x.t === 'q') && G.run(W, g.tiles, own).ok ? W : g.T;
  };
  /* the keys that turn what is on the line into the answer */
  const keys = g => {
    const K = [];
    if (g.kind === 'num') {
      const Q = g.Q, v = r() < who.e * (.8 + .6 * Q.w) ? one(Q.opts.filter(o => o !== Q.ans)) : Q.ans;
      if (g.lv < 2) return ['[data-o="' + v + '"]'];
      for (const _ of g.ans || '') K.push('[data-e="del"]'); for (const d of String(v)) K.push('[data-g="' + d + '"]'); return K.concat('[data-e="run"]');
    }
    if (g.kind === 'pick') return ['[data-p="' + (r() < who.e ? 1 - g.right : g.right) + '"]'];
    const T = g.T0, W = short(g).map(x => Object.assign({}, x)), like = (x, y) => G.key([x]) === G.key([y]);
    if (g.sel >= 0 && T.length !== W.length) K.push('[data-i="' + g.sel + '"]');
    if (T.length === W.length && g.kind !== 'ask' && T.every((x, i) => x.t === W[i].t)) {
      T.forEach((x, i) => { if (like(x, W[i])) return; if (g.sel !== i) K.push('[data-i="' + i + '"]'); K.push(W[i].t === 'a' ? '[data-k="' + W[i].k + '"]' : '[data-n="' + W[i].n + '"]'); });
      return K.concat('[data-e="run"]');
    }
    let same = 0; while (same < T.length && same < W.length && like(T[same], W[same])) same++;
    for (let i = T.length; i > same; i--) K.push('[data-e="del"]');
    const verbs = W.map((x, i) => i >= same && x.t === 'a' ? i : -1).filter(i => i >= 0), slip = g.kind !== 'dance' && r() < who.e && verbs.length ? one(verbs) : -1;
    W.slice(same).forEach((x, n) => {
      if (x.t === 'a') K.push('[data-k="' + (n + same === slip ? one(g.K.filter(k => k !== x.k)) || x.k : x.k) + '"]');
      else if (x.t === 'r') K.push('[data-n="' + x.n + '"]');
      else if (x.t === 'e') K.push('[data-e="end"]');
      else K.push(g.C ? '[data-q="' + (g.C.length > 1 && r() < who.e * 1.5 ? Math.floor(r() * g.C.length) : g.C.findIndex(c => c.o === x.c.o && c.v === x.c.v)) + '"]' : '[data-e="ask"]', '[data-k="' + x.a + '"]', '[data-k="' + x.b + '"]');
    });
    return K.concat('[data-e="run"]');
  };
  const me = { keys, lost: [], g: null, id: '', wait: 0, todo: null, card: 0 };
  me.tick = ms => {
    const R = CC_CHASE.r; if (!R || R.done || R.over) return;
    const c = q('.ch-card.on [data-c=go]') || q('.ch-card.on .ch-opt'); if (c) { me.card += ms; if (me.card > 1500) { me.card = 0; c.click(); } return; }
    const g = CC_CHASEKEYS.cur(); if (!g || g.code) { me.g = null; return; }
    const id = g.tries + '/' + (g.i != null ? g.i : 'dance ' + g.s);
    if (me.id !== id || me.g !== g) { me.g = g; me.id = id; me.todo = null; me.wait = about(who.a * think(g) * (g.tries && g.kind !== 'num' ? .6 : 1) + (g.kind === 'dance' ? who.a : 0)); return; }
    me.wait -= ms; if (me.wait > 0) return;
    me.todo = me.todo || keys(g); const k = me.todo.shift();
    if (!press(k)) me.lost.push(k + ' in ' + g.kind + ', level ' + R.lv);
    me.wait = about(who.b); if (!me.todo.length) { me.todo = me.g = null; me.id = ''; }
  };
  return me;
};
/* `o`: the record to begin with, `until` a function of R that stops it, `max` ms. The
   screen's own clock is held; the two that things wait for, the run's and that of the
   chips in the air, are wound by hand, and nothing is drawn. */
window.CHASE_DOWN = (lv, who, seed, o) => {
  o = o || {}; const P = chaseState(); Object.assign(P, { lv, from: 0, top: [0, 0, 0, 0], fr: {}, team: [], runs: 9, gems: 0, secret: 0, seen: { run: 1, next: 1, two: 1, times: 1, fix: 1, pick: 1, ask: 1, askn: 1, askn1: 1, end: 1, own: 1, nums: 1, sharp: 1, big: 1 } }, o.rec);
  CC_CHASEUI.hold(); CC_CHASEUI.start(seed); const R = CC_CHASE.r, S = CC_CHASESCENE.s, me = who && CHASE_PLAYER(CHASE_WHO[who], seed * 31 + 7); let t = 0;
  while (!R.done && t < (o.max || 6e5) && !(o.until && o.until(R))) { if (me) me.tick(25); S.clock += 25; CC_CHASE.tick(25); CC_CHASEKEYS.flying(25); t += 25; }
  return { m: Math.floor(R.done ? CC_CHASE.depthNow() : R.depth), ms: t, gates: R.gates, first: R.firsts, gems: R.gems, over: !!(R.over && R.ball.state === 'hug'), done: !!R.done, lost: me ? me.lost : [] };
};
