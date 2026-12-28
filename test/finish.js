/* The third walk through the whole game (v300): what it found, held here.
   Run: NODE_PATH=/opt/node22/lib/node_modules node test/finish.js [lane]

   The owner: "check the app, fix what has to be fixed, in the looks and also in
   what no longer belongs to the game, and end with a finished product". What was
   found, and what this suite says of it:
     · a question of the game is a card of the game (ask.js), never the phone's
       grey box, and leaving it any way but its button changes nothing;
     · Help says what is true: its page is read against the game's own numbers and
       against robots in every kind of trouble, in both languages;
     · a page says its name once, and a level that is done is marked one way;
     · the tower of The Deep does not stand in front of the house, in a world from
       before this version either, and stays where the player put it;
     · nothing is left of what the game no longer has: a function nobody calls, a
       style for an element that is not there, a word for a page that is gone.
   Five lanes, each with a page of its own. */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const LAUNCH = process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {};
const APP = 'file://' + path.join(ROOT, 'index.html');
const ONLY = process.argv[2] || '';

let pass = 0, fail = 0;
const wait = ms => new Promise(r => setTimeout(r, ms));
async function lane(name, title, fn) {
  if (ONLY && ONLY !== name) return;
  const out = [];
  const ck = (n, ok, d) => { ok ? pass++ : fail++; out.push((ok ? '  ✅ ' : '  ❌ ') + n + (ok ? '' : ' — ' + JSON.stringify(d))); };
  try { await fn(ck); } catch (e) { ck('this part of the suite broke', false, String(e.stack || e).slice(0, 900)); }
  console.log('▶ ' + title + '\n' + out.join('\n'));
}

/* ---------------- the source ---------------- */
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const list = (dir, ext) => fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith(ext)).map(f => dir + '/' + f);
/* without its comments, roughly: enough to tell a call from a sentence about it */
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{}])\/\/[^\n]*/g, '$1');

/* a player with a world, past the first steps; `o.world` is a save to start from */
async function open(b, o) {
  o = o || {};
  const cx = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, hasTouch: true, isMobile: true, locale: o.he ? 'he-IL' : 'en-US' });
  if (o.world) await cx.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, ['codecraft_save_v1', o.world]);
  const pg = await cx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  pg.on('dialog', d => { errs.push('the phone\'s own box: ' + d.message()); d.dismiss().catch(() => {}); });
  await pg.route(/^https?:/, r => r.abort());
  await pg.goto(APP); await pg.waitForFunction(() => typeof CC_ERR !== 'undefined' && CC_ERR.booted, null, { timeout: 30000 });
  await pg.evaluate(() => { ageSet(true); player.lastGift = new Date().toDateString(); $('playBtn').click(); });
  await pg.waitForFunction(() => started, null, { timeout: 15000 }); await wait(900);
  await pg.evaluate(() => {
    if (mgState) mgExit(false); navHome(); muted = true; window.powerModeOpen = () => true;
    TUTS.slice(0, ACADEMY_CORE).forEach(t => player.academy[t.id] = 1); tut.done = true; player.fresh = false;
    window.CALM = () => { HELD.length = 0; document.querySelectorAll('#ccCele,#toasts .toast,#bigToast').forEach(e => e.remove()); };
    window.BAG = n => ({ wood: n || 0, stone: 0, iron: 0, crystal: 0, water: 0 });
    CALM(); });
  await wait(500);
  return { cx, pg, errs };
}

(async () => {
  const b = await chromium.launch(LAUNCH);

  await lane('source', 'nothing is left of what the game no longer has', async ck => {
    const js = list('js', '.js').concat(list('js/game', '.js')), css = list('css', '.css');
    const src = {}; js.forEach(f => src[f] = code(read(f)));
    const html = read('index.html').replace(/<!--[\s\S]*?-->/g, ''), all = Object.values(src).join('\n'), suites = list('test', '.js').map(read).join('\n');

    const native = []; for (const f of js) for (const m of src[f].matchAll(/(?<![\w$.])(?:window\.)?(confirm|prompt|alert)\s*\(/g)) native.push(f + ': ' + m[1]);
    ck('the game never asks through the phone\'s own box', native.length === 0, native);

    const seen = {}; for (const w of all.match(/[A-Za-z_$][\w$]*/g)) seen[w] = (seen[w] || 0) + 1;
    const idle = []; for (const f of js) for (const m of src[f].matchAll(/(?:^|\n)\s*(?:async\s+)?function\s+([\w$]+)\s*\(/g))
      if (seen[m[1]] < 2 && !html.includes(m[1]) && !new RegExp('\\b' + m[1].replace(/\$/g, '\\$') + '\\b').test(suites)) idle.push(f + ': ' + m[1]);
    ck('every function is called by somebody', idle.length === 0, idle);

    /* a class put together from a word and a name: a block's shelf and its kind, a colour of the Python */
    const raw = all + html, gone = [];
    for (const f of css) { const sel = [...read(f).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)].map(m => m[1]).join(' ');
      for (const t of new Set(sel.match(/[.#][A-Za-z_][\w-]*/g) || [])) { const n = t.slice(1);
        if (!new RegExp('(?<![\\w-])' + n + '(?![\\w-])').test(raw) && !(/^(c|k)-/.test(n) || (f.endsWith('pyedit.css') && /^y.$/.test(n)))) gone.push(f + ': ' + t); } }
    ck('every style is for something that is there', gone.length === 0, gone);

    const old = ['mentorAnswer', 'askInput', 'questBtn', 'mentorBtn', 'hubBtn', 'fillQuests', 'QUEST_POOL', 'powerTicket', 'powerCost', 'projBanner'].filter(n => raw.includes(n) || css.some(f => read(f).includes(n)));
    ck('nothing of Byte, the quest board or the energy is in the code', old.length === 0, old);
    const words = read('js/game/i18n.js'); const said = ['Byte', 'Quests', 'Coding mentor', '⚡ energy', 'outine'].filter(w => new RegExp('"[^"\\n]*' + w + '[^"\\n]*"\\s*:').test(words));
    ck('and no Hebrew is kept for what is gone', said.length === 0, said);
  });

  for (const he of [false, true]) await lane(he ? 'ask-he' : 'ask', 'a question of the game, ' + (he ? 'Hebrew' : 'English'), async ck => {
    const { cx, pg, errs } = await open(b, { he, w: he ? 360 : 390, h: he ? 640 : 844 });
    const card = () => pg.evaluate(() => { const c = document.querySelector('#askDlg .ak-card'); if (!c) return null;
      const r = c.getBoundingClientRect(), q = s => c.querySelector(s), box = e => e.getBoundingClientRect();
      return { on: $('askDlg').classList.contains('on'), in: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, role: c.getAttribute('role'),
        q: q('.ak-q').textContent, no: q('.ak-no').textContent, go: q('.ak-go').textContent, low: Math.min(box(q('.ak-no')).height, box(q('.ak-go')).height),
        focus: document.activeElement && document.activeElement.className, all: c.textContent, stray: getComputedStyle(q('.ak-q')).direction }; });
    /* one that cannot be had back, asked the way the game asks it */
    const ask = () => pg.evaluate(() => { window.DID = 0; askYes({ q: 'Delete “Maze”?', yes: 'Delete', bad: true }, () => DID++); });
    const did = () => pg.evaluate(() => [DID, askIsOpen()].join());
    await ask(); await wait(350); const c = await card();
    ck('it is a card on the page, on the screen whole, with two buttons for a finger', c.on && c.in && c.role === 'dialog' && c.low >= 44, c);
    ck('its button says what will happen, and the one ready for Enter is Cancel', c.go === (he ? 'למחוק' : 'Delete') && c.no === (he ? 'ביטול' : 'Cancel') && /ak-no/.test(c.focus), c);
    if (he) ck('every word of it is Hebrew but the name', !/[A-Za-z]/.test(c.all.replace('Maze', '')), c.all);
    await pg.keyboard.press('Enter'); await wait(350); const enter = await did();
    await ask(); await wait(300); await pg.keyboard.press('Escape'); await wait(350); const esc = await did();
    await ask(); await wait(300); await pg.touchscreen.tap(20, 60); await wait(350); const beside = await did();
    await ask(); await wait(300); await pg.evaluate(() => nativeBack()); await wait(350); const back = await did();
    ck('Enter, Escape, a tap beside it and Back leave everything as it was', [enter, esc, beside, back].every(x => x === '0,false'), { enter, esc, beside, back });
    await ask(); await wait(300); await pg.tap('#askDlg .ak-go'); await wait(350);
    ck('its button does it, once', await did() === '1,false', await did());
    const two = await pg.evaluate(async () => { const out = []; askYes({ q: 'Start a new board?', yes: 'New board' }, () => out.push('a')); askYes({ q: 'Start a new world?', yes: 'New world' }, () => out.push('b'));
      await new Promise(r => setTimeout(r, 400)); const n = document.querySelectorAll('.ak-card').length; document.querySelector('#askDlg .ak-go').click(); return n + out.join(); });
    ck('a second question takes the place of the first', two === '1b', two);
    /* a line to type */
    const typed = await pg.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
      askWords({ q: 'Name your level', yes: 'Save', value: 'My <b>Maze</b>', max: 30 }, v => out.v = v); await w(300);
      const f = document.querySelector('#askDlg .ak-in'); out.was = f.value; out.max = f.maxLength; out.focus = document.activeElement === f; out.size = getComputedStyle(f).fontSize;
      const h = f.getBoundingClientRect(); out.tall = h.height; f.value = 'Two rooms'; document.querySelector('#askDlg form').requestSubmit(); await w(350); out.open = askIsOpen(); return out; });
    ck('a line to type holds what was there, and hands over what was typed', typed.v === 'Two rooms' && typed.was === 'My <b>Maze</b>' && typed.max === 30 && typed.focus && !typed.open, typed);
    ck('and Safari does not zoom in on it', typed.size === '16px' && typed.tall >= 44, typed);

    /* and three of the game's own, pressed where the player presses them */
    const real = await pg.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), out = {}, yes = async () => { await w(250); document.querySelector('#askDlg .ak-go').click(); await w(300); }, no = async () => { await w(250); document.querySelector('#askDlg .ak-no').click(); await w(300); };
      mgEnterCreator(); await w(600); const p = mgState.proj; p.name = 'Maze'; p.cells = [[2, 1]]; mgState.solved = true; saveMyChallenge(); await w(200); mgExit(false); navHome(); await w(300);
      hubOpen('create'); hubPage('mine'); await w(500);
      const del = () => [...document.querySelectorAll('#projList .pcard .pside')].find(x => /delete|מחיקה|למחוק/i.test(x.title + (x.getAttribute('aria-label') || '')));
      out.had = player.myChallenges.length; del().click(); await no(); out.kept = player.myChallenges.length; del().click(); await yes(); out.left = player.myChallenges.length;
      navHome(); await w(300); player.nick = ''; out.nick = 0; askNick(() => out.nick++); await w(250); document.querySelector('#askDlg .ak-in').value = 'a@b'; document.querySelector('#askDlg .ak-in').value = 'Blue Fox 7'; await yes(); out.is = player.nick; return out; });
    ck('a level is deleted after its card and not before', real.had === 1 && real.kept === 1 && real.left === 0, real);
    ck('a name to sign with is typed there, and what waited for it goes on', real.nick === 1 && real.is === 'Blue Fox 7', real);
    ck('nothing threw, and the phone\'s own box never came up', errs.length === 0, errs); await cx.close();
  });

  for (const he of [false, true]) await lane(he ? 'help-he' : 'help', 'Help, ' + (he ? 'Hebrew' : 'English'), async ck => {
    const { cx, pg, errs } = await open(b, { he, w: he ? 360 : 390, h: he ? 640 : 844 });
    const H = await pg.evaluate(async he => { const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
      hubOpen('me'); await w(500); const tile = [...document.querySelectorAll('#hub .hub-tile')].find(t => t.querySelector('.ht-name').textContent === (he ? 'עזרה' : 'Help')); out.tile = !!tile; tile.click(); await w(600);
      out.open = $('help').classList.contains('open'); out.lit = [...document.querySelectorAll('#tabbar .tb[aria-selected="true"]')].map(b => b.dataset.tab).join();
      const qs = () => [...document.querySelectorAll('#help .hp-q')]; out.n = qs().length; out.shown = HELP_QA.filter(x => !x.show || x.show()).length; out.all = HELP_QA.length;
      out.low = Math.min(...qs().map(q => q.firstChild.getBoundingClientRect().height)); out.long = []; out.lat = []; out.one = true; out.wide = []; out.side = [];
      for (let i = 0; i < qs().length; i++) { const q = qs()[i]; q.firstChild.click(); await w(60); if (document.querySelectorAll('#help .hp-a').length !== 1) out.one = false;
        const a = q.querySelector('.hp-a'); if (a.getBoundingClientRect().height > innerHeight * .6) out.long.push(q.textContent.slice(0, 30));
        if (a.scrollWidth > a.clientWidth + 1) out.wide.push(q.textContent.slice(0, 30));
        a.querySelectorAll('p').forEach(p => { if ((getComputedStyle(p).textAlign === 'right') !== he) out.side.push(p.textContent.slice(0, 30)); });
        const c = q.cloneNode(true); c.querySelectorAll('svg').forEach(e => e.remove()); if (he && /[A-Za-z]{2}/.test(c.textContent)) out.lat.push(c.textContent.slice(0, 80)); }
      qs()[qs().length - 1].firstChild.click(); await w(60); out.shut = document.querySelectorAll('#help .hp-a').length;
      navBack(); await w(500); out.back = $('hub').classList.contains('open') && !$('help').classList.contains('open'); navHome(); await w(400); return out; }, he);
    ck('it is a tile of the Me tab, and Back goes there', H.tile && H.open && H.lit === 'me' && H.back, H);
    ck('one answer is open at a time, and a second tap closes it', H.one && H.shut === 0 && H.n === H.shown && H.low >= 44, H);
    ck('what the player has not met is not spoken of', H.shown === H.all - 1, H);
    ck('an answer is short and fits', H.long.length === 0 && H.wide.length === 0, H);
    ck('its lines start on the side they are read from', H.side.length === 0, H.side);
    if (he) ck('and every word of it is Hebrew', H.lat.length === 0, H.lat);
    /* "😴 מנוחה" sent a child to look for a block that says "נוח" */
    if (he) {
      const named = await pg.evaluate(() => { const bare = s => ccTr(s).replace(/[\u200e\u200f]/g, ''), bad = [], seen = [];
        for (const [en, heb] of [...Object.values(HELP_BOT), ...HELP_QA.flatMap(x => [x.q, ...x.a])]) {
          for (const d of Object.values(DEFS)) if (en.includes(d.ic + ' ' + d.lbl)) { seen.push(d.lbl); if (!heb.includes(d.ic + ' ' + bare(d.lbl))) bad.push(heb); }
          if (en.includes('Island Path')) { seen.push('path'); if (!heb.includes(bare('Island Path'))) bad.push(heb); } }
        return { bad, n: new Set(seen).size }; });
      ck('a block and a place have the name they have in the game', named.bad.length === 0 && named.n >= 6, named);
    }

    /* the numbers in its answers are the game's */
    const T = await pg.evaluate(() => { const en = HELP_QA.map(x => x.a.map(l => l[0]).join(' ')), heb = HELP_QA.map(x => x.a.map(l => l[1]).join(' ')), of = q => HELP_QA.findIndex(x => x.q[0].startsWith(q));
      const say = (q, rx) => { const i = of(q); return i >= 0 && rx.every(r => r.test(en[i]) && r.test(heb[i])); };
      const was = player.village, h0 = (player.village = { open: 0, n: 0, got: {} }, nightHours()), h6 = (player.village = { open: 1, n: 6, got: {}, up: 0 }, nightHours()); player.village = was;
      return { night: [h0, h6, say('What happens when', [new RegExp('\\b' + h0 + '\\b'), new RegExp('\\b' + h6 + '\\b')])], age: say('How do I keep', [/13/]) && say('For parents', [/13/]), six: VILLAGE.length === 6 && /Six buildings/.test(en[of('What is the Robot')]) && /שישה/.test(heb[of('What is the Robot')]),
        blocks: HELP_QA.filter(x => x.p).every(x => x.p.every(s => DEFS[s.split(':')[0]] && (!s.includes(':') || TGT_EM[s.split(':')[1]]))),
        iron: RES.iron.price > RES.wood.price && RES.crystal.price > RES.wood.price, both: HELP_QA.every(x => x.a.concat([x.q]).every(l => l.length === 2 && /[א-ת]/.test(l[1]) && !/[א-ת]/.test(l[0]))) }; });
    ck('the hours of a night, the six buildings, the age and the prices are the game\'s own', T.night[2] && T.age && T.six && T.iron, T);
    ck('its blocks are blocks, and every line is in both languages', T.blocks && T.both, T);

    /* the program it shows is one that earns: run as it stands, by a robot beside a tree */
    const earns = await pg.evaluate(() => { const r = robots[0], c0 = coins; r.x = homePos.x; r.y = homePos.y + 1; r.rx = r.x; r.ry = r.y; r.inv = BAG(); r.tired = false; r.energy = 100;
      r.program = HELP_QA[0].p.map(s => { const [t, to] = s.split(':'), k = newBlock(t); if (to) k.opt = to; return k; }); startRobot(r);
      for (let i = 0; i < 60000 && r.running; i++) worldStep(24); const got = coins - c0; stopRobot(r); return got; });
    ck('the program in its first answer brings coins', earns > 0, earns);

    /* a robot in every kind of trouble, and one in none */
    const B = await pg.evaluate(async he => { const w = ms => new Promise(r => setTimeout(r, ms)), out = {}, L = he ? 1 : 0, r = robots[0], mv = t => newBlock(t), loop = (...b) => { const f = newBlock('forever'); f.body = b; return f; };
      const say = () => { openHelp(); const t = $('helpBots').textContent, k = Object.keys(HELP_BOT).filter(q => t.includes(HELP_BOT[q][L].split(/[😴🏪▶]/u)[0].trim())); helpClose(); return k.join() || (t ? 'fine' : ''); };
      const clear = () => { r.running = false; r.tired = false; r.energy = 100; r.inv = BAG(); r.blocked = false; };
      clear(); r.program = []; out.empty = say(); r.program = [loop(mv('turnR'))]; out.still = say(); startRobot(r); out.fine = say();
      r.tired = true; out.tired = say(); r.tired = false; r.inv = BAG(r.cap); out.full = say(); r.inv = BAG();
      openHelp(); const f = $('helpBots'); r.blocked = true; const t0 = f.textContent; for (let i = 0; i < 9; i++) { r.blocked = true; helpLook(); } out.stuck = f.textContent.includes(HELP_BOT.stuck[L]) && !t0.includes(HELP_BOT.stuck[L]);
      f.querySelector('.hp-go').click(); await w(500); out.code = $('editor').classList.contains('open') && !$('help').classList.contains('open') && selRobot === 0; clear(); navHome(); return out; }, he);
    ck('it reads a robot\'s trouble off the robot', B.empty === 'empty' && B.still === 'still' && B.tired === 'tired' && B.full === 'full' && B.fine === 'fine', B);
    ck('one is only stuck when every try failed for a while', B.stuck, B);
    ck('and "Its program" opens that robot\'s program', B.code, B);
    ck('nothing threw', errs.length === 0, errs); await cx.close();
  });

  await lane('pages', 'a page says its name once, and what is done is marked one way', async ck => {
    const { cx, pg, errs } = await open(b, { w: 440, h: 956 });
    const P = await pg.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), out = {}, vis = e => !!e && !!e.offsetParent;
      player.pyTrack = { [PY_TRACK[0].id]: 1 }; player.cyber = Object.assign(player.cyber || {}, { [CC_CYBER.levels[0].id]: 1 }); PROJECTS.slice(0, 1).forEach(p => { player.projects = player.projects || {}; player.projects[p.id] = 1; });
      for (const k of ['academy', 'python', 'builds', 'tower', 'cyber', 'mine', 'account', 'village']) { navHome(); hubOpen(); hubPage(k); await w(450);
        const l = $('projList'), rows = [...l.querySelectorAll('.pcard,.t3card')].filter(vis), name = $('projTitle').textContent.trim(), own = [...l.children].filter(vis)[0];
        out[k] = { rows: rows.length, done: rows.filter(c => c.classList.contains('done')).length, ok: rows.filter(c => c.querySelector('.pbadge.pb-ok')).length, lit: rows.filter(c => c.classList.contains('hot')).length,
          twice: rows.filter(c => c.classList.contains('done') && (/✓|✅|🏅/.test((c.querySelector('.pmeta') || {}).textContent || ''))).length,
          again: !!own && [...own.querySelectorAll('b,h3,h4,.pname')].concat(own).some(e => e.textContent.trim() === name) }; }
      navHome(); await w(300);
      const bg = e => getComputedStyle(e).backgroundColor; out.low = [bg($('tabbar')), bg($('codeBtn')), bg($('buildBtn'))];
      $('buildBtn').click(); await w(400); out.low.push(bg($('buildBar'))); $('buildBtn').click(); return out; });
    const lists = ['academy', 'python', 'builds', 'tower', 'cyber'];
    ck('no page has its own name again at the top of its list', Object.entries(P).every(([k, v]) => k === 'low' || !v.again), P);
    ck('a level that is done has the green ✓ on its picture, in every list, and nothing beside it', lists.every(k => P[k].done === P[k].ok && P[k].twice === 0) && P.academy.done === 6 && P.python.done === 1, P);
    ck('one row in a list is lit: the next one', ['academy', 'python'].every(k => P[k].lit === 1), P);
    ck('the tabs, Code | Build and the tray of pieces are one surface', new Set(P.low).size === 1, P.low);
    /* the space before a V was closed by the font: "Robot Village" read as one word */
    const V = await pg.evaluate(async () => { await document.fonts.load('700 100px Fredoka'); const m = t => { const s = document.createElement('span'); s.style.cssText = 'position:absolute;white-space:pre;font:700 100px Fredoka;letter-spacing:0'; s.textContent = t; document.body.appendChild(s); const x = s.getBoundingClientRect().width; s.remove(); return x; }; return { v: m('t V') - m('t') - m('V'), h: m('t H') - m('t') - m('H') }; });
    ck('a word that begins with V stands apart from the one before it', V.v > V.h * .75, V);
    ck('nothing threw', errs.length === 0, errs); await cx.close();
  });

  await lane('tower', 'the tower does not stand in front of the house', async ck => {
    for (const f of ['world-v298.json', 'world-v297.json']) {
      const { cx, pg, errs } = await open(b, { world: read('test/fixtures/' + f) });
      const R = await pg.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), out = {}, off = () => { const m = townFind('deep'); return m && [m.x - homePos.x, m.y - homePos.y]; };
        if (!deepIsOpen()) { deepState().o = 1; villageSync(); } CALM(); await w(200); out.at = off(); out.front = deepInFront(townFind('deep').x, townFind('deep').y);
        /* the player's own choice is the player's: in front of the house, if they want it there */
        townPlace('move', 'deep'); let to = null; for (let y = homePos.y + 5; y > homePos.y + 1 && !to; y--) for (let x = homePos.x - 2; x <= homePos.x + 2 && !to; x++) if (!townWhy(x, y, townCtx(townOwn(townFind('deep'))))) to = { x, y };
        out.can = !!to; if (to) { townTap(to.x, to.y); await w(500); townDone(); await w(900); } else townDone(); out.put = off();
        const s = JSON.parse(JSON.stringify(buildSave())); applySave(s); updateHud(); villageSync(); out.after = off(); out.robots = robots.every(r => canWalk(r.x, r.y, r)); return out; });
      ck(f + ': it stands aside, once', R.front === false, R);
      ck(f + ': where the player puts it, it stays, saved and read again', JSON.stringify(R.put) === JSON.stringify(R.after) && (!R.can || JSON.stringify(R.put) !== JSON.stringify(R.at)), R);
      ck(f + ': nobody stands inside it, and nothing threw', R.robots && errs.length === 0, { R, errs }); await cx.close();
    }
  });

  await b.close();
  console.log('\n' + (fail ? '❌ ' : '✅ ') + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
