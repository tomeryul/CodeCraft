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
const PLAYER = fs.readFileSync(path.join(__dirname, 'fixtures', 'chase-player.js'), 'utf8');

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
    await pg.evaluate(() => { window.askYes = (o, then) => then(); const p = mgState.proj; p.cells = [[2, 1]]; p.name = 'Maze';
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

    /* what a program builds (plans.js): the strip over its program, the blocks,
       the pieces, its name, and the card of what stands */
    await pg.evaluate(() => { for (const k in unlocks) unlocks[k] = true; coins = 9000; player.plans = null; HELD.length = 0; const p = planOwnSpot(); planOwn(p.x, p.y, null); planCode(); R().program = [newBlock('build'), newBlock('repeat')]; reUid(R().program); programChanged(); }); await wait(600); await scan('a building\'s program');
    await pg.evaluate(() => wedPickAt(null, null, 0, null)); await scan('its blocks');
    await pg.evaluate(() => { wedPickClose(); wedChoose(R().program[0], 'piece'); }); await scan('its pieces');
    await pg.evaluate(() => { wedPickClose(); R().program.length = 1; programChanged(); $('runBtn').click(); }); await pg.waitForSelector('.pl-keep'); await scan('an idea that was built');
    await pg.evaluate(() => { document.querySelector('.pl-keep').click(); }); await scan('its name');
    await pg.evaluate(() => { wedPickClose(); planOwnKeep('הבית'); planWon = null; planDance = 0; planLeave(); $('editor').classList.remove('open'); HELD.length = 0; navHome(); villageCardOpen('plan:0'); }); await wait(300); await scan('its card');
    await pg.evaluate(() => { villageCardClose(); navHome(); });

    /* the Deep (deep-ui.js): the door, the robot's program, every kind of rule being
       taught, the journal with a hint, and the way down */
    await pg.evaluate(() => { totals.collected = 9000; player.deep = { g: 1, o: 1 }; villageSync(); HELD.length = 0; deepShow(); }); await wait(600); await scan('the Deep');
    await pg.evaluate(() => { const d = deepState(), C = deepCave(); for (const q of [['rock', 'mine'], ['water', 'bridge'], ['wall', 'search'], ['crystal', 'take']]) d.r.push({ w: [q[0]], d: q[1] });
      for (let l = 0; l < 4; l++) for (const r of CC_DEEP.rulesOf(C.lawOf(l))) d.r.push({ w: r.when, d: r.do, l }); document.querySelector('.dp-start').click(); CC_DEEPUI.go(); }); await wait(300); await scan('its robot on the way');
    await pg.evaluate(() => { CC_DEEPUI.finish(); }); await wait(900); await scan('its robot, stopped');
    await pg.evaluate(() => { CC_DEEPUI.teach([], null, null); }); await wait(300); await scan('a rule');
    await pg.evaluate(() => { CC_DEEPUI.teach(['big:5'], null, 2); }); await wait(300); await scan('a rule with a number');
    await pg.evaluate(() => { deepState().h[4] = 2; CC_DEEPUI.openBook(4); }); await wait(300); await scan('the journal');
    await pg.evaluate(() => { CC_DEEPUI.openMap(); }); await wait(300); await scan('the way down');
    await pg.evaluate(() => { deepHide(true); }); await wait(400);

    /* Run, Rocky! (chase-ui.js): the tower's card, who lives where, and the keys of
       every kind of gate, of a door, a dance, a rule and the end */
    await pg.evaluate(PLAYER);
    await pg.evaluate(() => { player.chase = { v: 1, i: 1, lv: 1, top: [0, 187, 0, 0], gems: 640, fr: { 0: 2, 1: 1, 2: 1 }, team: [0, 1], runs: 9, c: 3 }; HELD.length = 0; navHome(); villageCardOpen('deep:deep'); }); await wait(300); await scan('the tower');
    await pg.evaluate(() => { villageCardClose(); chaseShow(); }); await wait(600); await scan('Run, Rocky!');
    await pg.evaluate(() => { CC_CHASEUI.friend(1); }); await wait(400); await scan('a friend');
    await pg.evaluate(() => { CC_CHASEUI.looks(); }); await wait(400); await scan('his wardrobe');
    for (const [name, lv, until, from] of [['a gate', 1, "g&&g.kind==='write'&&R.gates>1", 0], ['a gate with a mistake', 1, "g&&g.kind==='fix'", 0], ['two ways', 2, "g&&g.kind==='pick'", 3], ['a gate that asks', 2, "g&&g.kind==='ask'", 3], ['…about a number', 3, 'g&&g.C', 3],
      ['a door to pick a number', 1, "g&&g.kind==='num'", 0], ['a door to type one', 3, "g&&g.kind==='num'", 0], ['a dance', 1, 'R.dance', 0], ['somebody new', 1, "c.querySelector('.ch-card.on')", 0], ['a rule for the way', 1, "c.querySelector('.ch-card.on .ch-opt')", 0]]) {
      await pg.evaluate(([lv, until, from]) => { const f = new Function('R', 'g', 'c', 'return ' + until); CHASE_DOWN(lv, 'perfect', 7, { rec: { from, fr: from ? { 0: 1, 1: 1, 2: 1 } : {}, team: from ? [1, 2] : [] }, until: R => f(R, CC_CHASEKEYS.cur(), document.querySelector('#chase')) }); }, [lv, until, from]);
      await wait(200); await scan(name); }
    await pg.evaluate(() => { CHASE_DOWN(1, 'child8', 6, { until: () => document.querySelector('#chase .ch-card.on [data-c=again]') }); }); await wait(300); await scan('how it went');
    await pg.evaluate(() => { chaseHide(true); }); await wait(300);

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
