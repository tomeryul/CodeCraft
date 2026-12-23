/* A fault in the game's own code is never read out to the child.
   It used to be: a toast of the browser's sentence, sixty times a second
   when it was in the draw loop, and "JSERR" in the tab. And a refused
   publish read out the database's. Now a fault is written down (CC_ERR),
   and only a game that is really stuck says anything, in a child's words.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/oops.js */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const CHROME = process.env.CHROME_PATH || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const LAUNCH = fs.existsSync(CHROME) ? { executablePath: CHROME } : {};
const APP = 'file://' + path.join(ROOT, 'index.html');

let pass = 0, fail = 0;
/* Each part has a page of its own, so three run at a time; what a part
   says is kept until it is done, so the parts still read in order. */
const PARTS = [];
const part = (title, fn) => PARTS.push({ title, fn, out: [] });
const checker = P => (n, ok, d) => { ok ? pass++ : fail++;
  P.out.push((ok ? '  ✅ ' : '  ❌ ') + n + (ok ? '' : ' — ' + JSON.stringify(d))); };
const wait = ms => new Promise(r => setTimeout(r, ms));
/* what a browser or a database says, and a child must not read */
const RAW = /TypeError|ReferenceError|undefined|JSERR|Uncaught|Cannot read|\bnull\b|row-level|policy|JWT|constraint/i;
const HEB = /[֐-׿]/;

async function open(b, o) {
  o = o || {};
  const ctx = await b.newContext({ viewport: o.vp || { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: o.locale || 'en-US' });
  await ctx.route(/supabase\.co/, o.server || (r => r.abort()));
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(APP + (o.q || '')); await wait(1100);
  if (o.stay) return { ctx, pg, errs };
  await pg.evaluate(() => ageSet(true)); await wait(400);
  await pg.evaluate(() => $('playBtn').click()); await wait(1500);
  await world(pg);
  return { ctx, pg, errs };
}
/* the world, with nothing over it */
const world = async pg => { await pg.evaluate(() => { document.querySelectorAll('#ccCele').forEach(e => e.remove());
  if (mgState) mgExit(false); tutSet(0); navHome(); nudgeHide(); }); await wait(900);
  await pg.evaluate(() => { $('toasts').innerHTML = ''; }); };
/* a mistake in the draw loop: every frame, from now on */
const breakDraw = pg => pg.evaluate(() => { const was = draw; window.draw = t => { was(t); robots[99].x; }; });
/* the card comes after the fifth fault in 1.5 seconds, and faults come a frame at a time: a busy machine is late with them */
const cardUp = pg => pg.waitForFunction(() => CC_ERR.isOpen(), null, { timeout: 12000 }).catch(() => {}).then(() => wait(300));
const seen = pg => pg.evaluate(() => { const o = document.getElementById('oops');
  return { card: o ? o.innerText.replace(/\s+/g, ' ').trim() : null, page: document.body.innerText, title: document.title,
    toasts: [...$('toasts').children].map(t => t.textContent), buttons: o ? [...o.querySelectorAll('button')].map(x => x.textContent) : [],
    list: CC_ERR.list.map(e => ({ kind: e.kind, msg: e.msg, at: e.at, n: e.n, stack: !!e.stack })) }; });

part('a fault that passes says nothing', async (b, ck) => {
  const { ctx, pg, errs } = await open(b);
  const t0 = await pg.title();
  ck('a clean start has written nothing down', (await seen(pg)).list.length === 0, (await seen(pg)).list);
  await pg.evaluate(() => { setTimeout(() => { robots[99].x; }, 0); }); await wait(300);
  const one = await seen(pg);
  ck('nothing on screen: no toast, no card, the tab keeps its name',
    one.toasts.length === 0 && one.card === null && one.title === t0 && !RAW.test(one.page), one);
  ck('it is written down for a developer: what, where, and the stack',
    one.list.length === 1 && one.list[0].kind === 'error' && /Cannot read/.test(one.list[0].msg) && one.list[0].stack, one.list);
  ck('and the browser still reports it, so every suite still fails on it', errs.length === 1, errs);

  /* and what is not a fault */
  await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < 8; i++) {
      dispatchEvent(new ErrorEvent('error', { message: 'ResizeObserver loop completed with undelivered notifications.' }));
      dispatchEvent(new ErrorEvent('error', { message: 'Script error.' }));
      Promise.reject(new Error('Failed to fetch'));
      await w(260);
    }
  });
  const not = await seen(pg);
  ck('a late resize and somebody else\'s script are not written down', not.list.filter(e => e.kind === 'error').length === 1, not.list);
  ck('a promise nobody caught is, and never brings the card',
    not.list.some(e => e.kind === 'promise' && e.n === 8) && not.card === null && not.toasts.length === 0, not);
  await ctx.close();
});

part('a game that is stuck says so once, in a child\'s words', async (b, ck) => {
  const { ctx, pg } = await open(b);
  const t0 = await pg.title();
  await pg.evaluate(() => { coins = 777; });
  await breakDraw(pg); await wait(700);
  ck('not at once: half a second of it may pass', (await seen(pg)).card === null);
  await cardUp(pg);
  const stuck = await seen(pg);
  ck('one card: what happened, that the world is saved, and what to do',
    stuck.card === 'Oops! The game got stuck Your world is saved. Restart to keep playing. Restart Not now', stuck.card);
  ck('and not a word of the browser\'s anywhere', !RAW.test(stuck.page) && stuck.toasts.length === 0 && stuck.title === t0, stuck.toasts);
  ck('"saved" is true: the save was written as the card came up',
    await pg.evaluate(() => { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s.coins === 777 && Date.now() - s.savedAt < 4000; }));
  const look = await pg.evaluate(() => {
    const o = $('oops'), c = o.querySelector('.oo-card'), g = o.querySelector('.oo-go'), s = getComputedStyle(g), r = c.getBoundingClientRect();
    const probe = document.createElement('button'); probe.className = 'cc-cta'; document.body.appendChild(probe);
    const green = getComputedStyle(probe).backgroundImage; probe.remove();
    const cv = o.querySelector('canvas'), px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
    let ink = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 200) ink++;
    return { role: c.getAttribute('role'), named: !!$(c.getAttribute('aria-labelledby')) && !!$(c.getAttribute('aria-describedby')),
      green: s.backgroundImage === green, pill: parseFloat(s.borderTopLeftRadius) >= g.offsetHeight / 2, tall: [...o.querySelectorAll('button')].every(x => x.offsetHeight >= 44),
      top: document.elementFromPoint(195, 60) === o, inside: r.top >= 0 && r.bottom <= innerHeight, focus: document.activeElement === g, ink };
  });
  ck('it is a dialog, named and described, with Restart in focus', look.role === 'alertdialog' && look.named && look.focus, look);
  ck('Restart is the green pill of every card, and both buttons are a finger\'s size', look.green && look.pill && look.tall, look);
  ck('it covers the world and fits the screen, with the robot on it', look.top && look.inside && look.ink > 2000, look);

  await pg.click('#oops .oo-later'); await wait(500);
  ck('"Not now" puts it away', (await seen(pg)).card === null);
  await wait(2600);
  const left = await seen(pg);
  ck('and the child is left alone after that, though it is still broken',
    left.card === null && left.toasts.length === 0 && left.list.some(e => e.kind === 'error' && e.n > 60), left);
  await ctx.close();

});

part('Restart, Back and Escape', async (b, ck) => {
  let { ctx, pg } = await open(b);
  await pg.evaluate(() => { coins = 4321; });
  await breakDraw(pg); await cardUp(pg);
  await Promise.all([pg.waitForEvent('load'), pg.click('#oops .oo-go')]); await wait(1100);
  ck('Restart starts the game again, with the world it had',
    await pg.evaluate(() => coins === 4321 && !document.getElementById('oops') && CC_ERR.list.length === 0));
  await pg.evaluate(() => $('playBtn').click()); await wait(1200); await world(pg);
  await breakDraw(pg); await cardUp(pg);
  ck('Android\'s Back is its "Not now"', await pg.evaluate(async () => { const up = CC_ERR.isOpen(), took = nativeBack();
    await new Promise(r => setTimeout(r, 400)); return up && took === true && !document.getElementById('oops'); }));
  await ctx.close();
  ({ ctx, pg } = await open(b));
  await breakDraw(pg); await cardUp(pg);
  await pg.keyboard.press('Escape'); await wait(400);
  ck('and so is Escape', (await seen(pg)).card === null);
  await ctx.close();

});

part('a world that could not be saved is not called saved', async (b, ck) => {
  const { ctx, pg } = await open(b);
  await pg.evaluate(() => { window.buildSave = () => { throw new Error('boom'); }; });
  await breakDraw(pg); await cardUp(pg);
  const uns = await seen(pg);
  ck('the card leaves that line out', uns.card === 'Oops! The game got stuck Restart to keep playing. Restart Not now', uns.card);
  await ctx.close();

});

part('in Hebrew', async (b, ck) => {
  const { ctx, pg } = await open(b, { locale: 'he-IL', vp: { width: 320, height: 568 } });
  await breakDraw(pg); await cardUp(pg);
  const he = await seen(pg);
  ck('every word is Hebrew', !!he.card && HEB.test(he.card) && !/[A-Za-z]/.test(he.card) && he.buttons.length === 2, he.card);
  ck('and it fits the smallest phone', await pg.evaluate(() => { const c = document.querySelector('#oops .oo-card'), r = c.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= innerHeight && c.scrollHeight <= c.clientHeight + 1; }));
  await ctx.close();

});

/* world.js is the one to fear: without it the save cannot be read, a new
   game is begun in its place, and that used to be autosaved over it */
for (const [file, loc] of [['boot.js', 'en-US'], ['world.js', 'he-IL'], ['i18n.js', 'he-IL']])
  part('a game whose ' + file + ' is broken', async (b, ck) => {
    const c2 = await b.newContext({ viewport: { width: 390, height: 844 }, locale: loc });
    await c2.route(/supabase\.co/, r => r.abort());
    const p2 = await c2.newPage();
    await p2.goto(APP); await wait(1200);
    await p2.evaluate(() => { coins = 909; saveNow(); saveOff = true; });
    const before = await p2.evaluate(() => localStorage.getItem('codecraft_save_v1'));
    await p2.route('**/js/game/' + file, r => r.fulfill({ contentType: 'text/javascript', body: '"use strict"; null.x;' }));
    await p2.reload(); await wait(1200);
    const s = await p2.evaluate(() => { const o = document.getElementById('oops');
      return { booted: CC_ERR.booted, card: o && o.innerText.replace(/\s+/g, ' ').trim(), n: o ? o.querySelectorAll('button').length : 0 }; });
    if (file === 'i18n.js') { ck('one broken file the game can do without is no reason to stop it', s.booted && s.card === null, s); await c2.close(); return; }
    ck(file + ' broken: the card, with Restart alone (there is nothing to go back to)',
      !s.booted && s.n === 1 && !RAW.test(s.card) && (loc === 'he-IL' ? HEB.test(s.card) && !/[A-Za-z]/.test(s.card) : /^Oops! .* Your world is saved\. Restart/.test(s.card)), s);
    /* what the autosave, and leaving the app, both call */
    await p2.keyboard.press('Escape'); await p2.evaluate(() => { saveNow(); document.dispatchEvent(new Event('visibilitychange')); }); await wait(300);
    ck('and the world on the device is not written over while it is up',
      await p2.evaluate(() => localStorage.getItem('codecraft_save_v1')) === before && await p2.evaluate(() => !!document.getElementById('oops')));
    await c2.close();
  });

const refuse = r => r.fulfill({ status: 403, contentType: 'application/json',
    body: JSON.stringify({ code: '42501', message: 'new row violates row-level security policy for table "challenges"' }) });
for (const loc of ['en-US', 'he-IL'])
  part('what the server says stays with the developer, ' + loc, async (b, ck) => {
    const { ctx, pg } = await open(b, { server: refuse, locale: loc });
    const say = await pg.evaluate(async () => {
      const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
      sbUser = { email: 'kid@players.codecraft.invalid', uid: 'u1', access: 'a', refresh: 'r', exp: Date.now() + 3600000 };
      const toasted = async fn => { $('toasts').innerHTML = ''; await fn(); await w(350); return [...$('toasts').children].map(t => t.textContent.trim()).join(' | '); };
      out.report = await toasted(() => sendReport({ id: 'x', name: 'Maze' }, 'rude'));
      window.confirm = () => true; window.prompt = () => 'BlueFox'; player.nick = 'BlueFox';
      mgEnterCreator(); const p = mgState.proj; p.cells = [[2, 1]]; p.name = 'Maze'; mgState.solved = true; mgCreatorUI();
      out.publish = await toasted(() => publishChallenge());
      mgExit(false); await w(300);
      openDeleteAccount(); await doDeleteAccount(); await w(200); out.del = $('delMsg').textContent; closeDeleteAccount();
      out.notes = CC_ERR.list.filter(e => e.kind === 'note').map(e => e.msg).join();
      return out;
    });
    const ok = t => !!t && !RAW.test(t) && (loc === 'he-IL' ? HEB.test(t) && !/[A-Za-z]/.test(t) : /Something went wrong\. Try again in a little while\./.test(t));
    ck('a refused publish, report and account deletion are said in our words', ok(say.report) && ok(say.publish) && ok(say.del), say);
    ck('and the server\'s own are kept', /row-level security/.test(say.notes), say.notes);
    await ctx.close();
  });

part('and a developer can still see it', async (b, ck) => {
  /* the next one written the old way fails here */
  const bad = [];
  for (const d of ['js', 'js/game']) for (const f of fs.readdirSync(path.join(ROOT, d)).filter(f => /\.js$/.test(f) && f !== 'oops.js'))
    fs.readFileSync(path.join(ROOT, d, f), 'utf8').split('\n').forEach((l, i) => {
      if (/(toast|say|msg|splashMsg)\([^;]*\b(e|err|error)\.(message|stack)|(textContent|innerHTML)\s*=[^;]*\b(e|err|error)\.(message|stack)/i.test(l)) bad.push(f + ':' + (i + 1)); });
  ck('no file puts an error\'s own message on screen', bad.length === 0, bad);

  const { ctx, pg } = await open(b, { q: '?dev' });
  await pg.evaluate(() => { setTimeout(() => { robots[99].x; }, 0); }); await wait(300);
  ck('with ?dev in the address a fault is a toast, word for word', (await seen(pg)).toasts.some(t => /Cannot read/.test(t)), (await seen(pg)).toasts);
  await ctx.close();
});

(async () => {
  const b = await chromium.launch(LAUNCH);
  let next = 0;
  const lane = async () => { while (next < PARTS.length) { const P = PARTS[next++];
    try { await P.fn(b, checker(P)); } catch (e) { checker(P)('this part ran to its end', false, String(e)); } } };
  await Promise.all([lane(), lane(), lane()]);
  for (const P of PARTS) console.log(['▶ ' + P.title, ...P.out].join('\n'));
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close();
  process.exit(fail ? 1 : 0);
})();
