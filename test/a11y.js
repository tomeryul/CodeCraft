/* VoiceOver reads a control by its accessible name. A button that shows
   only a symbol (➤, ✕, −, ＋) and carries no label is read as just
   "button" — useless to a child who cannot see it. This walks the real
   accessibility tree (what VoiceOver and TalkBack are given) over the
   game's main screens, in both languages:
     English — every control has a name with actual words in it;
     Hebrew  — no control is still named in English only.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/a11y.js */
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
const CONTROLS = ['button', 'link', 'textbox', 'combobox', 'slider', 'tab', 'checkbox', 'menuitem'];

(async () => {
  const b = await chromium.launch(LAUNCH);
  for (const lang of ['en', 'he']) {
    console.log('▶ ' + (lang === 'en' ? 'English' : 'Hebrew'));
    const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
    const errs = []; pg.on('pageerror', e => errs.push(String(e)));
    const cdp = await pg.context().newCDPSession(pg);
    await pg.goto(APP); await wait(1200);
    if (lang === 'he') { await pg.evaluate(() => langSet('he')); await wait(900); }

    const bad = new Map();
    let seen = 0;
    const scan = async where => {
      await wait(400);
      const { nodes } = await cdp.send('Accessibility.getFullAXTree');
      for (const n of nodes) {
        const role = n.role && n.role.value;
        if (!CONTROLS.includes(role) || n.ignored || !n.backendDOMNodeId) continue;
        seen++;
        const name = ((n.name && n.name.value) || '').trim();
        const wrong = lang === 'en'
          ? !/[A-Za-z֐-׿0-9]/.test(name)            // nothing but symbols, or nothing
          : !!name && /[A-Za-z]/.test(name) && !/[֐-׿]/.test(name);  // English only
        if (!wrong) continue;
        const { node } = await cdp.send('DOM.describeNode', { backendNodeId: n.backendDOMNodeId });
        const a = node.attributes || []; const at = {};
        for (let i = 0; i < a.length; i += 2) at[a[i]] = a[i + 1];
        /* Four kinds of name are the same in every language, and are right
           to stay as they are: a robot's own name (the player chose it), a
           routine's name as it is written in code (A(), B()), "3D", and a
           language written in its own tongue (the English | עברית switch
           on the first screen, and the answers of the village's workshop,
           which are code: marked lang="en" so VoiceOver reads them in an
           English voice). */
        if (lang === 'he') {
          if (at.lang === 'en') continue;
          const robotNames = await pg.evaluate(() => robots.map(r => r.name));
          if (robotNames.some(r => name.startsWith(r))) continue;
          if ((at.class || '').split(' ').includes('rtab')) continue;
          if (name === '3D') continue;
        }
        const key = (at.id ? '#' + at.id : '') + (at.class ? '.' + at.class.split(' ').join('.') : '') || node.nodeName;
        if (!bad.has(key)) bad.set(key, where + ' · ' + role + ' · ' + JSON.stringify(name));
      }
    };

    await scan('splash');
    await pg.evaluate(() => $('playBtn').click()); await wait(1500);
    await pg.evaluate(() => { const c = document.querySelector('#ccCele .cc-cta'); if (c) c.click(); });
    await scan('world and editor');
    await pg.evaluate(() => { navHome(); hubOpen(); }); await scan('menu');
    /* the age question, met where an account would be made (agegate.js): a
       dialog with a name, two lists, Continue and a ✕ */
    await pg.evaluate(() => { const was = ageBracket; ageBracket = null; ageAsk(() => {}); ageBracket = was; }); await wait(300); await scan('the age question');
    await pg.evaluate(() => ageGateLeave());
    await pg.evaluate(() => { hubOpen('me'); }); await scan('me');
    await pg.evaluate(() => { navHome(); player.level = 20; if (typeof renderProjects === 'function') renderProjects();
      $('projects').classList.add('open'); }); await scan('projects');
    await pg.evaluate(() => { navHome(); mgEnterCreator(); }); await wait(600);
    await pg.evaluate(() => setTab('design')); await scan('creator, design');
    await pg.evaluate(() => setTab('blocks')); await scan('creator, blocks');
    /* 📤 the card a level is sent from (share.js), and the rows it adds */
    await pg.evaluate(() => { window.confirm = () => true; const p = mgState.proj; p.cells = [[2, 1]]; p.name = 'Maze';
      mgState.solved = true; mgCreatorUI(); shareFromCreator(); }); await wait(500); await scan('send card');
    await pg.evaluate(() => { shareCloseCard(); navHome(); hubOpen(); hubPage('mine'); }); await scan('my challenges');
    await pg.evaluate(() => { navHome(); if (typeof settingsOpen === 'function') settingsOpen(); }); await scan('settings');
    await pg.evaluate(() => { navHome(); if (typeof styleOpen === 'function') styleOpen(); }); await scan('style');

    /* a building of the village: its card, the making of it, its place, a room */
    await pg.evaluate(() => { navHome(); player.fresh = false; player.village = { open: 1, n: 3, got: Object.assign({}, VILLAGE[3].need) }; villageSync(); HELD.length = 0;
      villageState().ready = Date.now(); villageCardOpen(); }); await wait(300); await scan('a building that can be made');
    await pg.evaluate(() => { villageCardClose(); workOpen('forge'); }); await wait(300); await scan('the workshop');
    await pg.evaluate(() => { navHome(); townPlace('new', 'forge'); }); await scan('a place on the map');
    await pg.evaluate(() => { townPlaceEnd(); roomOpen('camp'); }); await wait(500); await scan('a room');
    await pg.evaluate(() => roomClose()); await wait(500);

    /* the town's places of work: a card, the strip over the program, both pickers */
    await pg.evaluate(() => { navHome(); player.village = { open: 1, n: 6, got: {} }; villageSync(); checkUnlocks(); HELD.length = 0; villageCardOpen('job:yard'); }); await wait(400); await scan("a place's card");
    await pg.evaluate(() => { stopRobot(R()); R().program = []; jobCode('yard'); }); await wait(600); await scan("a place's program");
    await pg.evaluate(() => { const g = newBlock('goNear'), q = newBlock('if'); R().program = [g, q]; renderProgram(); wedChoose(g, 'tgt'); }); await scan('the places to walk to');
    await pg.evaluate(() => { wedPickClose(); wedChoose(R().program[1], 'cond'); }); await scan('the questions');
    await pg.evaluate(() => { wedPickClose(); navHome(); townPlace('move', 'field'); }); await scan("a place's place on the map");
    await pg.evaluate(() => { townPlaceEnd(); navHome(); });

    /* a drawing that somebody ordered (plans.js): its card, the strip over its
       program, the blocks, the pieces, the hint, and an idea of the player's own */
    await pg.evaluate(() => { for (const k in unlocks) unlocks[k] = true; player.plans = null; const P = planState(); P.hi = 2; P.n = 5;
      const q = CC_PLANS.LIST[3]; planShelf({ k: q.k, w: 3 }, planProg(CC_PLANS.prog(q)));
      const s = CC_PLANS.LIST[6]; P.order = { i: 6, s: s.s, p: s.p, k: s.k, w: 6, x: -1, y: -1, prog: null, hi: 1, hint: 0 }; planPut(); HELD.length = 0; villageCardOpen('plan:order'); }); await wait(400); await scan('an order');
    await pg.evaluate(() => { planCode('order'); R().program = [newBlock('build'), newBlock('repeat')]; reUid(R().program); programChanged(); }); await wait(600); await scan('its program');
    await pg.evaluate(() => wedPickAt(null, null, 0, null)); await scan('its blocks');
    await pg.evaluate(() => { wedPickClose(); wedChoose(R().program[0], 'piece'); }); await scan('its pieces');
    await pg.evaluate(() => { wedPickClose(); planState().order.hint = 3; planHint(); }); await scan('its hint');
    await pg.evaluate(() => { wedPickClose(); $('editor').classList.remove('open'); planLeave(); const p = planOwnSpot(); planOwn(p.x, p.y, null); planCode('own'); R().program = [newBlock('build')]; reUid(R().program); programChanged(); }); await wait(500);
    await pg.evaluate(() => { $('runBtn').click(); }); await wait(1500); await scan('an idea that was built');
    await pg.evaluate(() => { const k = document.querySelector('.pl-keep'); if (k) { k.disabled = false; k.click(); } }); await scan('its name');
    /* the album (album.js): what stands, what is only there, a photo turned over, and a place for one of them */
    await pg.evaluate(() => { wedPickClose(); $('editor').classList.remove('open'); planOwnStop(); navHome(); const P = planState(), q = CC_PLANS.LIST[8]; planPut(); planStands(P.lib[0], P.order.x, P.order.y); planShelf({ k: q.k, w: 4 }, planProg(CC_PLANS.prog(q)), { i: 8 }); hubPage('album'); });
    await wait(500); await scan('the album');
    await pg.evaluate(() => document.querySelectorAll('.alb-f')[1].click()); await wait(500); await scan('a photo turned');
    await pg.evaluate(() => document.querySelector('.alb-ph.on .alb-b button').click()); await wait(500); await scan('its place on the map');
    await pg.evaluate(() => { townPlaceEnd(true); navHome(); });

    /* the scan has to have looked at something for "none were bad" to mean anything */
    ck(`${lang}: the scan read the controls on ten screens`, seen > 200, seen);
    ck(lang === 'en'
         ? 'every control has a name VoiceOver can read'
         : 'no control is still named in English only',
       bad.size === 0, [...bad].map(([k, v]) => k + ' (' + v + ')'));
    ck(`${lang}: no uncaught exceptions`, errs.length === 0, errs.slice(0, 3));
    await pg.close();
  }
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
