/* A block carried by the finger (js/game/dragdrop.js), with real presses.

   What a child relies on: the block lands where the line stands; the line is
   seen while the block is in the hand; and nowhere on the program is a trap.
   Until v281 every gap between two rows, and the foot of every loop, meant
   "the end of the program": the line jumped to the bottom each time the finger
   crossed one, and a block let go there went there. The block in the hand was
   a row wide and lay over the line. A carried block could not be put in an
   Else at all.

   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/carry.js */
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

async function open(b, he) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: he ? 'he-IL' : 'en-US' });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.route(/supabase\.co/, r => r.abort());
  await pg.goto(APP); await wait(1100);
  await pg.evaluate(() => $('playBtn').click()); await wait(1500);
  await pg.evaluate(() => {
    player.academy = player.academy || {}; TUTS.slice(0, ACADEMY_CORE).forEach(t => player.academy[t.id] = 1);
    if (mgState) mgExit(false); navHome(); muted = true; tut.done = true;
    const js = journeyState(); for (const s of JOURNEY) js.claimed[s.id] = 1;
    /* every block is this player's already, or the card that hands over ❓ If comes up in the middle of it */
    Object.assign(unlocks, { loops: true, logic: true, smart: true, vars: true, team: true });
    totals.collected = Math.max(200, totals.collected); HELD.length = 0; renderPalette();
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    /* a program out of a short word: "a b [c d (e|f)] g": [ ] a Repeat, ( | ) an If and its Else */
    window.__make = src => { let i = 0;
      const T = { a: 'chop', b: 'mine', c: 'move', d: 'turnL', e: 'turnR', f: 'collect', g: 'drop', h: 'wait' };
      const list = end => { const L = []; while (i < src.length) { const ch = src[i++];
        if (ch === ' ') continue; if (end.indexOf(ch) >= 0) { i--; return L; }
        if (ch === '[') { const n = newBlock('repeat'); n.body = list(']'); i++; L.push(n); }
        else if (ch === '(') { const n = newBlock('if'); n.body = list('|)'); if (src[i] === '|') { i++; n.els = list(')'); } i++; L.push(n); }
        else { const n = newBlock(T[ch]); n.nm = ch; L.push(n); } } return L; };
      const L = list(''); return L; };
    window.__say = L => (L || curList()).map(b => b.t === 'repeat' ? '[' + __say(b.body) + ']'
      : b.t === 'if' ? '(' + __say(b.body) + (b.els && b.els.length ? '|' + __say(b.els) : '') + ')' : b.nm).join('');
    window.__put = src => { const L = curList(); L.length = 0; L.push(...__make(src)); selBlock = null; elseSel = null; selHole = null;
      const r = R(); r.hist = []; r.redoS = []; programChanged(); $('programWrap').scrollTop = 0; };
    /* a row by its name; a loop by its bracket */
    window.__row = nm => { const all = []; (function w(L) { for (const b of L) { all.push(b); if (b.body) w(b.body); if (b.els) w(b.els); } })(curList());
      const b = all.find(b => nm === '[' ? b.t === 'repeat' : nm === '(' ? b.t === 'if' : b.nm === nm);
      return document.querySelector('#programEl .blk[data-uid="' + b.uid + '"]'); };
    window.__box = nm => { const e = nm === 'else' ? document.querySelector('#programEl [data-els]') : __row(nm); e.scrollIntoView({ block: 'nearest' });
      const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, b: r.bottom, r: r.right }; };
  });
  await wait(300);
  return { ctx, pg, errs };
}

(async () => {
  const b = await chromium.launch(LAUNCH);
  for (const he of [false, true]) {
    const L = he ? 'he' : 'en';
    const { ctx, pg, errs } = await open(b, he);
    const box = nm => pg.evaluate(n => __box(n), nm);
    const now = () => pg.evaluate(() => __say());
    /* press the words of `nm`, wait for it to come loose, carry it to where
       `to` says (asked again at the end, since the list may have moved) */
    const carry = async (nm, to, hold) => {
      /* a program put in by hand may send the words aside (academy.js lvMini): the desk stands first */
      await pg.waitForFunction(() => !document.querySelector('.lv-moving'));
      const r = await box(nm), rtl = await pg.evaluate(() => getComputedStyle(document.querySelector('#programEl .blk')).direction === 'rtl');
      const x = rtl ? r.r - 40 : r.x + 40, y = r.y + r.h / 2;
      await pg.mouse.move(x, y); await pg.mouse.down(); await pg.waitForFunction(() => !!dragCtx, null, { timeout: 4000 });
      for (let i = 0; i < 2; i++) {
        const t = await to(); await pg.mouse.move(x + (t.dx || 0) * (rtl ? -1 : 1), t.y, { steps: i ? 2 : 6 }); await wait(40);
      }
      if (hold) return { x, rtl };
      await pg.mouse.up(); await wait(120);
      await pg.evaluate(() => { dragSuppress = false; });
      return { x, rtl };
    };
    const still = n => pg.evaluate(n => { const e = n === 'else' ? document.querySelector('#programEl [data-els]') : __row(n);
      const r = e.getBoundingClientRect(); return { y: r.top, b: r.bottom, h: r.height }; }, n);

    for (const place of ['world', 'level']) {
      console.log(`▶ ${L}: ${place}`);
      if (place === 'world') {
        await pg.click('#codeBtn'); await wait(700);
        await pg.evaluate(() => { setTab('blocks'); if (!$('editor').classList.contains('max')) $('edMax').click(); }); await wait(500);
      } else {
        await pg.evaluate(() => { navHome(); const P = PUZZLE_PACKS.find(p => p.stages.some(s => (s.allowed || []).includes('if')));
          packEnter(P, P.stages.findIndex(s => (s.allowed || []).includes('if'))); lvMini(true, true); }); await wait(900);
      }
      const n = `${L}, ${place}: `;

      await pg.evaluate(() => __put('ab[cd]eg'));
      await carry('a', async () => { const r = await still('d'), q = await still('c'); return { y: (q.b + r.y) / 2 }; });
      ck(n + 'let go in the gap between two rows, it lands between them', await now() === 'b[cad]eg', await now());

      await pg.evaluate(() => __put('ab[cd]eg'));
      await carry('a', async () => { const r = await still('['); return { y: r.y + r.h / 2 }; }, true);
      const S = await pg.evaluate(() => { const c = document.querySelector('.drag-clone').getBoundingClientRect(), r = __row('b').getBoundingClientRect();
        return { into: __row('[').classList.contains('dz-into'), line: getComputedStyle($('dropline') || document.body).display, w: c.width / r.width }; });
      await pg.mouse.up(); await wait(120); await pg.evaluate(() => { dragSuppress = false; });
      ck(n + 'on the middle of a loop, the loop lights up and takes it, after what it holds', S.into && await now() === 'b[cda]eg', { S, now: await now() });

      await pg.evaluate(() => __put('ab[cd]eg'));
      await carry('g', async () => { const r = await still('['); return { y: r.b - 3 }; }, true);
      const V = await pg.evaluate(() => { const c = document.querySelector('.drag-clone').getBoundingClientRect(), l = $('dropline').getBoundingClientRect(), f = __row('c').getBoundingClientRect();
        const cover = Math.max(0, Math.min(c.right, l.right) - Math.max(c.left, l.left));
        return { seen: (l.width - cover) / l.width, shown: getComputedStyle($('dropline')).display, at: Math.round(l.top + 2 - f.top), left: Math.abs(l.left - f.left) < 2 && Math.abs(l.width - f.width) < 2,
          knob: getComputedStyle($('dropline'), '::before').width }; });
      await pg.mouse.up(); await wait(120); await pg.evaluate(() => { dragSuppress = false; });
      ck(n + 'on its bottom edge it is the first thing in it, where the line stands', await now() === 'ab[gcd]e', await now());
      ck(n + 'and most of the line is seen past the block in the hand', V.shown === 'block' && V.seen > .5 && V.left && Math.abs(V.at) < 14 && V.knob === '12px', V);

      await pg.evaluate(() => __put('ab[cd]'));
      await carry('c', async () => { const r = await still('d'); return { y: r.b + 6 }; });
      ck(n + 'straight down past the last one, it stays in its loop', await now() === 'ab[dc]', await now());
      await pg.evaluate(() => __put('ab[cd]'));
      await carry('c', async () => { const r = await still('d'); return { y: r.b + 6, dx: -26 }; });
      ck(n + 'carried out sideways as well, it comes out of the loop', await now() === 'ab[d]c', await now());
      await pg.evaluate(() => __put('a[c[d]]'));
      await carry('d', async () => { const r = await still('d'); return { y: r.b + 8, dx: -28 }; });
      ck(n + 'one step out of two loops is the outer one', await now() === 'a[c[]d]', await now());
      await pg.evaluate(() => __put('a[cd]'));
      await carry('c', async () => { const r = await still('d'); return { y: r.b + 70 }; });
      ck(n + 'far below the program is the end of the program', await now() === 'a[d]c', await now());

      await pg.evaluate(() => __put('a(c)b'));
      await carry('b', async () => { const r = await still('else'); return { y: r.y + r.h * .6 }; }, true);
      const El = await pg.evaluate(() => document.querySelector('#programEl [data-els]').classList.contains('dz-into'));
      await pg.mouse.up(); await wait(120); await pg.evaluate(() => { dragSuppress = false; });
      ck(n + 'an empty Else lights up and takes it', El && await now() === 'a(c|b)', { El, now: await now() });
      await carry('a', async () => { const r = await still('else'); return { y: r.b - 2 }; });
      ck(n + 'and its bottom edge is the first thing in it', await now() === '(c|ab)', await now());

      await pg.evaluate(() => __put('ab[cd]eg'));
      await carry('b', async () => { const r = await still('b'); return { y: r.b - 4 }; });
      const U = await pg.evaluate(() => ({ now: __say(), undo: (R().hist || []).length, dim: !!document.querySelector('#programEl .drag-src'), clone: !!document.querySelector('.drag-clone') }));
      ck(n + 'let go where it was, nothing changed and there is nothing to undo', U.now === 'ab[cd]eg' && U.undo === 0 && !U.dim && !U.clone, U);

      /* every program, every block, every height: it lands where the line stood */
      const P = await pg.evaluate(() => {
        let seed = 7; const rnd = n => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
          t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % n; };
        /* where a row is, not where its landing has it on the first frame */
        const st = document.createElement('style'); st.textContent = '.blk.new{animation:none !important}'; document.head.appendChild(st);
        const word = d => { let s = ''; const n = 1 + rnd(4); for (let i = 0; i < n; i++) { const k = rnd(9);
          s += d < 3 && k === 0 ? '[' + (rnd(5) ? word(d + 1) : '') + ']' : d < 3 && k === 1 ? '(' + (rnd(5) ? word(d + 1) : '') + (rnd(2) ? '|' + word(d + 1) : '') + ')' : 'abcdefgh'[rnd(8)]; } return s; };
        const flat = (L, out) => { for (const b of L) { out.push(b.uid); if (b.body) flat(b.body, out); if (b.els) flat(b.els, out); } return out; };
        const bad = []; let moved = 0, ends = 0;
        for (let k = 0; k < 160; k++) {
          const src = word(0) + word(0); __put(src);
          const all = flat(curList(), []), uid = all[rnd(all.length)], blk = byUid(curList(), uid);
          const row = document.querySelector('#programEl .blk[data-uid="' + uid + '"]'), r = row.getBoundingClientRect();
          const rtl = getComputedStyle(row).direction === 'rtl', mine = new Set(flat([blk], []));
          dragCtx = { b: blk, uid, row, rtl, sx: 0, edge: rtl ? -r.right : r.left, host: dragHost(row) };
          const rows = [...document.querySelectorAll('#programEl .blk[data-uid]')].filter(e => !mine.has(+e.dataset.uid)).map(e => ({ uid: +e.dataset.uid, r: e.getBoundingClientRect() }));
          const bot = Math.max(...rows.map(o => o.r.bottom), r.bottom), top = $('programEl').getBoundingClientRect().top;
          const y = top + rnd(Math.ceil(bot - top + 20)), x = rnd(3) * 30 - 30, t = computeDrop(x, y);
          if (!t) { dragCtx = null; continue; }
          const box = t.mode === 'into' ? null : (t.el || row).getBoundingClientRect();
          const near = t.mode === 'into' ? 0 : Math.abs(t.y - y);
          const above = t.mode === 'into' ? null : rows.filter(o => (o.r.top + o.r.bottom) / 2 < t.y).length;
          const last = t.mode === 'into' ? (() => { const o = byUid(curList(), t.uid); return flat((t.which === 'els' ? o.els : o.body).filter(q => q.uid !== uid), []); })() : null;
          dragCtx = null;
          const before = all.slice().sort().join(), ok = moveBlock(uid, t.mode, t.uid, t.which);
          const after = flat(curList(), []), rest = after.filter(u => u === uid || !mine.has(u)), i = rest.indexOf(uid);
          const nr = document.querySelector('#programEl .blk[data-uid="' + uid + '"]').getBoundingClientRect();
          moved++; if (t.mode === 'root-end') ends++;
          const kept = after.slice().sort().join() === before;
          const right = t.mode === 'into' ? (last.length ? rest[i - 1] === last[last.length - 1] : ownerOf(curList(), byUid(curList(), uid)).b.uid === t.uid)
            : i === above && Math.abs(rtl ? nr.right - box.right : nr.left - box.left) < 2;
          const far = t.mode !== 'into' && near > 40 && t.mode !== 'root-end';
          if (!ok || !kept || !right || far) bad.push({ src, uid, y: Math.round(y - top), t: t.mode + ' ' + (t.uid || ''), i, above, near: Math.round(near), now: __say() });
        }
        st.remove();
        return { moved, ends, n: bad.length, bad: bad.slice(0, 3) };
      });
      ck(n + `in ${P.moved} random drops every block landed where the line stood`, P.moved > 90 && P.n === 0, P);
      ck(n + 'and the end of the program is only at the end of the program', P.ends < P.moved * .3, P);

      /* a long program: a still finger at the edge brings the rest */
      await pg.evaluate(() => __put('abcdefghabcdefghabcdefgh'));
      const W = await pg.evaluate(() => { const r = $('programWrap').getBoundingClientRect(); return { t: r.top, b: r.bottom, s: $('programWrap').scrollTop }; });
      await carry('a', async () => ({ y: W.b - 12 }), true);
      const s1 = await pg.evaluate(() => $('programWrap').scrollTop); await wait(500);
      const s2 = await pg.evaluate(() => $('programWrap').scrollTop);
      await pg.evaluate(() => dragAbort()); await pg.mouse.up(); await wait(100);
      await pg.evaluate(() => { dragSuppress = false; });
      ck(n + 'held still at the bottom edge, the program comes up to it', s2 - s1 > 60, { s1, s2 });

      if (place === 'level') {
        await pg.evaluate(() => __put('ab[cd]eg'));
        await carry('a', async () => { const r = await still('d'); return { y: r.b - 6 }; });
        const F = await pg.evaluate(() => ({ now: __say(), sel: !!selBlock, bar: $('selActions').classList.contains('show') }));
        ck(n + 'once it has landed no bar lies over the rows round it', F.now === 'b[cda]eg' && !F.sel && !F.bar, F);
        const M = await pg.evaluate(() => { const out = []; __put('(cd)g'); const i = curList()[0]; selBlock = i.body[1];
          for (let k = 0; k < 3; k++) { moveSel(1); out.push(__say()); } for (let k = 0; k < 3; k++) { moveSel(-1); out.push(__say()); } return out; });
        ck(n + '↓ at the end of an If goes into its Else, then out; ↑ comes back into the If', M.join(' ') === '(c|d)g (c)dg (c)gd (c)dg (cd)g (dc)g', M);
        const E = await pg.evaluate(async () => { __put('(c)g'); await new Promise(r => setTimeout(r, 250)); const t = document.querySelector('#programEl .elserow'); return { t: t.innerText.replace(/\s+/g, ' ').trim(), nests: document.querySelectorAll('#programEl .nest').length }; });
        ck(n + 'an Else with nothing in it is one row that says when it is asked', E.nests === 1 && (he ? /אחרת.*כשהתשובה לא/ : /Else.*when the answer is no/).test(E.t), E);
        const G = await pg.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms));
          __put('abcdefgh(c)'); await w(100); const wr = $('programWrap'); wr.scrollTop = 0; document.querySelector('#programEl .elserow').click(); await w(700);
          const s = document.querySelector('#programEl .slot').getBoundingClientRect(), q = wr.getBoundingClientRect(); return { b: Math.round(q.bottom - s.bottom), t: Math.round(s.top - q.top) }; });
        ck(n + 'and the place it opens is brought into sight', G.b >= 4 && G.t >= 0, G);
      }
    }
    ck(`${L}: no page errors`, errs.length === 0, errs);
    await ctx.close();
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
