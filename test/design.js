/* One design language, as numbers (docs/design-audit.md).
   Stage 2: every piece of text on every page is one of six sizes and three
   weights — the tokens in css/apple.css. It was sixteen sizes and five
   weights, each added by whichever feature came along; this is what stops
   the seventeenth.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/design.js */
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

/* the scale, and the wordmark on the splash (a logo, not a size) */
const SIZES = ['11px', '12.5px', '14.5px', '16.5px', '22px', '33px', '48px'];
const WEIGHTS = ['400', '600', '700'];

(async () => {
  console.log('▶ the stylesheets name the tokens, not numbers');
  const css = fs.readdirSync(path.join(ROOT, 'css')).filter(f => f.endsWith('.css'))
    .map(f => [f, fs.readFileSync(path.join(ROOT, 'css', f), 'utf8')]);
  const stray = [];
  for (const [f, src] of css) {
    const body = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face\s*\{[^}]*\}/g, '');
    for (const m of body.matchAll(/font-weight:\s*(\d{3}|bold|bolder|lighter)/g)) stray.push(f + ': ' + m[0]);
  }
  ck('no font-weight is typed as a number outside the tokens', stray.length === 0, stray.slice(0, 8));

  const b = await chromium.launch(LAUNCH);
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(APP); await wait(1100);
  /* what text on this page is set in, and anything off the scale */
  const survey = (name) => pg.evaluate(([name, SIZES, WEIGHTS]) => {
    const sizes = new Set(), weights = new Set(), off = [];
    for (const e of document.querySelectorAll('body *')) {
      if (e.closest('svg,canvas,.ui-emoji')) continue;
      const own = [...e.childNodes].some(n => n.nodeType === 3 && /[A-Za-z֐-׿0-9]/.test(n.nodeValue));
      if (!own) continue;
      const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
      const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
      sizes.add(cs.fontSize); weights.add(cs.fontWeight);
      if (!SIZES.includes(cs.fontSize) || !WEIGHTS.includes(cs.fontWeight))
        off.push(name + ': ' + (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]) +
          ' ' + cs.fontSize + '/' + cs.fontWeight + ' "' + e.textContent.trim().slice(0, 24) + '"');
    }
    /* stage 3: section titles, the header; stage 4: buttons */
    const vis = e => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden'; };
    const secs = [...document.querySelectorAll('#hub .hub-sec,#hub .hub-nlab,.sheet h4.qsec,#projList .acad-grp,#projList .t3title,#projList .cy-act-n,#palette h4,#maker .mk-sect,#mgLesson .ls-sec,#mgHint .hn-sec,#styleBody .st-name')]
      .filter(vis).map(e => { const c = getComputedStyle(e); return c.fontSize + ' ' + c.fontWeight + ' ' + c.textTransform + ' ' + c.color; });
    /* v262: a section title is words — its first node is not an icon */
    const secIcons = [...document.querySelectorAll('.sheet h4.qsec,#mgLesson .ls-sec,#mgHint .hn-sec')].filter(vis).filter(e => {
      let n = e.firstChild; while (n && n.nodeType === 3 && !n.nodeValue.trim()) n = n.nextSibling;
      return n && n.nodeType === 1 && n.matches('.ui-emoji') && vis(n); }).map(e => name + ': "' + e.textContent.trim().slice(0, 30) + '"');
    const sheet = [...document.querySelectorAll('.sheet.open,#shopWrap.open')].pop();
    const hd = sheet && (sheet.querySelector(':scope > .m-head') || sheet.querySelector('.m-head') || sheet.querySelector('.v5-head'));
    let head = null;
    if (hd && vis(hd)) {
      const sub = hd.querySelector('p,small'), ttl = hd.querySelector('h3,b');
      head = { h: Math.round(hd.getBoundingClientRect().height),
        subCut: !!sub && vis(sub) && sub.scrollWidth > sub.clientWidth + 1,
        hasSub: !hd.classList.contains('m-head') || (!!sub && vis(sub) && !!sub.textContent.trim()),
        titleIcon: !!ttl && [...ttl.querySelectorAll('.ui-emoji')].some(vis) };
    }
    /* the amber circle is "play this" — a ▶, or a row already done / locked */
    const amber = [...document.querySelectorAll('.pcard .pbadge')].filter(vis).filter(e => {
      const c = getComputedStyle(e); return c.backgroundImage !== 'none' && !e.closest('.done,.locked'); })
      .map(e => { const ic = e.querySelector('.ui-emoji'); return ((ic && ic.dataset.e) || e.textContent).trim(); })   // an icon keeps its glyph in data-e
      .filter(t => t !== '▶');
    /* purple is "selected", never a button's resting colour */
    const purple = [...document.querySelectorAll('button')].filter(vis).filter(b => !b.classList.contains('on') && !b.closest('#routineTabs,#ticker')).filter(b => {
      const c = getComputedStyle(b), bg = c.backgroundImage + ' ' + c.backgroundColor;
      return /(155, 107, 255|122, 77, 255|95, 52, 214|69, 58, 119)/.test(bg); })
      .map(b => (b.id ? '#' + b.id : '.' + String(b.className).split(' ')[0]) + ' "' + b.textContent.trim().slice(0, 18) + '"');
    return { sizes: [...sizes], weights: [...weights], off, secs, secIcons, head, amber, purple };
  }, [name, SIZES, WEIGHTS]);

  console.log('▶ every page is set in the six sizes and three weights');
  const seen = { sizes: new Set(), weights: new Set(), off: [], secs: new Set(), heads: {}, cut: [], icon: [], amber: [], purple: [], secIcons: [], noSub: [] };
  let where = '';
  const add = s => { s.sizes.forEach(x => seen.sizes.add(x)); s.weights.forEach(x => seen.weights.add(x)); seen.off.push(...s.off);
    s.secs.forEach(x => seen.secs.add(x)); seen.secIcons.push(...s.secIcons);
    if (s.head) { seen.heads[where] = s.head.h; if (s.head.subCut) seen.cut.push(where); if (s.head.titleIcon) seen.icon.push(where);
      if (!s.head.hasSub) seen.noSub.push(where); }
    s.amber.forEach(t => seen.amber.push(where + ': ' + t)); s.purple.forEach(t => seen.purple.push(where + ': ' + t)); };
  add(await survey('age gate'));
  await pg.evaluate(() => ageSet(true)); await wait(400);
  add(await survey('splash'));
  await pg.evaluate(() => $('playBtn').click()); await wait(2400);
  /* v253: every mode a village building opens (power.js) is open here, and the bar full — this suite is about those modes, not the gate */
  await pg.evaluate(() => { window.powerModeOpen = () => true; powerGive(89); });
  await pg.evaluate(() => { player.fresh = false; HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false); navHome(); });
  /* a town with something that was built with code in it (plans.js) */
  const PLAN = "window.wasOpen=Object.assign({},unlocks);for(const k in unlocks)unlocks[k]=true;coins=9000;player.village={open:1,n:6,got:{}};player.jobs={hi:1};player.deep={g:1,o:1,i:1};player.chase={v:1,i:1};player.plans=null;villageSync();HELD.length=0;" +
    "const own=l=>{const p=planOwnSpot();planOwn(p.x,p.y,null);planCode();R().program=l.map(newBlock);reUid(R().program);programChanged();};";
  /* …and the Deep with the laws of five layers taught, Rocky where that stops (deep.js) */
  const DEEP = "player.village={open:1,n:6,got:{}};player.jobs={hi:1};totals.collected=90000;player.deep={g:1,o:1,i:1};player.chase={v:1,i:1};villageSync();const d=deepState(),C=deepCave();for(const q of [['rock','mine'],['water','bridge'],['wall','search'],['crystal','take']])d.r.push({w:[q[0]],d:q[1]});" +
    "for(let l=0;l<5;l++)for(const r of CC_DEEP.rulesOf(C.lawOf(l)))d.r.push({w:r.when,d:r.do,l});const run=deepDescend();d.best=run.depth;d.u=Math.floor(d.best/50);deepStopped(run);villageSync();HELD.length=0;";
  /* …and the way down that is run (chase.js), for a player with three friends, as far as the suites' own player takes it */
  const RUN = "player.village={open:1,n:6,got:{}};player.jobs={hi:1};player.deep={g:1,o:1,i:1};player.chase={v:1,i:2,c:3,lv:1,top:[0,187,120,60],gems:640,fr:{0:2,1:1,2:1},team:[0,1],runs:9};villageSync();HELD.length=0;chaseShow();";
  const DOWN = (lv, until, rec, who) => `CHASE_DOWN(${lv},'${who || 'perfect'}',7,{rec:${rec || '{from:3,fr:{0:1,1:1,2:1},team:[1,2]}'},until:R=>{const g=CC_CHASEKEYS.cur();return ${until};}})`;
  await pg.evaluate(fs.readFileSync(path.join(__dirname, 'fixtures', 'chase-player.js'), 'utf8'));
  const pages = [
    ['world', 'navHome()'], ['menu', 'hubOpen()'], ['me', "hubOpen('me')"], ['create', "hubOpen('create')"],
    ['academy', "hubOpen();hubPage('academy')"], ['python', "hubOpen();hubPage('python')"], ['chapters', "hubOpen();hubPage('puzzles')"],
    ['community', "hubOpen();hubPage('community')"],
    ['cyber', "hubOpen();hubPage('cyber')"], ['account', "hubOpen();hubPage('account')"],
    ['village', "player.village={open:1,n:3,got:{wood:4}};stash.iron=3;villageSync();hubOpen();hubPage('village')"],
    ['shop', 'openShop()'], ['style', 'styleOpen()'], ['settings', 'openSettings()'],
    ['orders', 'ordersOpen()'], ['quests', "renderQuests();$('quests').classList.add('open')"],
    ['functions', 'openFuncLib()'], ['guide', 'openGuide()'], ['mentor', "$('mentor').classList.add('open')"],
    ['market', "totals.earned=Math.max(1,totals.earned);$('ticker').classList.add('open');renderMarket()"],
    ['editor', "$('editor').classList.add('open');setTab('blocks');renderProgram()"],
    ['a level', "packEnter(PUZZLE_PACKS[1],0)"], ['a lesson', 'academyEnter(2)'],
    ['a lesson card', "academyEnter(2);setTimeout(()=>$('mgSayHelp').click(),300)"],
    ['a hint card', "packEnter(PUZZLE_PACKS[1],0);setTimeout(()=>$('mgHintBtn').click(),300)"],
    ['a tower level', 't3Enter(TOWER_LEVELS[1])'],
    ['the workshop', "while(robots.length<4)robots.push(makeRobot(homePos.x+2,homePos.y+1));player.village={open:1,n:3,got:Object.assign({},VILLAGE[3].need),ready:Date.now()};villageSync();workOpen('forge')"],
    ['a building\'s place', "while(robots.length<4)robots.push(makeRobot(homePos.x+2,homePos.y+1));player.village={open:1,n:3,got:Object.assign({},VILLAGE[3].need),ready:Date.now()};villageSync();townPlace('new','forge')"],
    ['a room', "roomOpen('camp')"],
    ['a building\'s program', PLAN + "own(['build','repeat'])"],
    ['its pieces', PLAN + "own(['build']);wedChoose(R().program[0],'piece')"],
    ['an idea of your own, built', PLAN + "own(['build']);$('runBtn').click()"],
    ['a building\'s card', PLAN + "own(['build']);planRun(R());for(let i=0;i<99&&R().running;i++){R().nextAct=0;tickRobot(R());}planRan=false;planOver(siteBot,true);planOwnKeep();planWon=null;planDance=0;planLeave();$('editor').classList.remove('open');villageCardOpen('plan:0')"],
    ['the Deep\'s door', DEEP + "d.i=0;deepShow()"], ['the Deep', DEEP + "deepShow()"], ['its robot on the way', DEEP + "deepShow();d.r.splice(9,1);CC_DEEPUI.go()"],
    ['a rule of it', DEEP + "deepShow();CC_DEEPUI.teach([],null,null)"], ['a law of it', DEEP + "deepShow();CC_DEEPUI.teach(['big:5'],null,2)"],
    ['its journal', DEEP + "deepShow();d.h[5]=2;CC_DEEPUI.openBook(5)"], ['its way down', DEEP + "deepShow();CC_DEEPUI.openMap()"],
    ['the Hot Spring\'s card', DEEP + "villageCardOpen('deep:pool')"], ['the tower\'s two ways down', DEEP + "villageCardOpen('deep:deep')"],
    ['Run, Rocky!', RUN], ['a friend of it', RUN + "CC_CHASEUI.friend(1)"], ['its wardrobe', RUN + "CC_CHASEUI.looks()"],
    ['a gate of it', RUN + DOWN(1, "g&&g.kind==='write'&&R.gates>1")], ['two ways of it', RUN + DOWN(2, "g&&g.kind==='pick'")], ['a question of it', RUN + DOWN(3, 'g&&g.C')],
    ['a door of it', RUN + DOWN(1, "g&&g.kind==='num'")], ['a door of it to type on', RUN + DOWN(3, "g&&g.kind==='num'")], ['a dance of it', RUN + DOWN(1, 'R.dance', '{fr:{},team:[]}')],
    ['somebody it is joined by', RUN + DOWN(1, "document.querySelector('#chase .ch-card.on')", '{fr:{},team:[]}')], ['a rule for its way', RUN + DOWN(1, "document.querySelector('#chase .ch-opt')", '{}')],
    ['it waits', RUN + DOWN(1, 'R.gates>1') + ';CC_CHASEUI.pause(true)'], ['how it went', RUN + DOWN(1, "document.querySelector('#chase [data-c=again]')", '{}', 'child8')],
    ['the designer', "window.confirm=()=>true;mgEnterCreator();setTab('board')"],
  ];
  for (const [name, js] of pages) {
    await pg.evaluate(() => { document.querySelectorAll('#ccCele').forEach(e => e.remove());
      $('shopWrap').classList.remove('open'); if (mgState) mgExit(false); navHome(); if (roomIs()) roomClose(); if (deepIs()) deepHide(true); if (chaseIs()) chaseHide(true); if (townPlacing()) townPlaceEnd(1);
      if (window.wasOpen) { planLeave(); Object.assign(unlocks, wasOpen); window.wasOpen = null; } });
    await wait(250);
    await pg.evaluate(js); await wait(700);
    where = name; add(await survey(name));
  }
  await pg.evaluate(() => { setTab('design'); }); await wait(400);
  add(await survey('the designer, design tab'));
  await pg.evaluate(() => { if (mgState) mgExit(false); navHome();
    CC_EXTRAS.celebrate('✅', 'Lesson 1 of 10', 'First Steps', 'Next', 'Next lesson ▶', { alt: 'Not now' }); });
  await wait(600);
  add(await survey('win card'));

  const sizes = [...seen.sizes].sort((a, b) => parseFloat(a) - parseFloat(b));
  ck('text comes in at most the six sizes and the wordmark (it was 16)', sizes.every(s => SIZES.includes(s)), sizes);
  ck('and in three weights — Fredoka has no heavier (it was 5)', [...seen.weights].every(w => WEIGHTS.includes(w)), [...seen.weights]);
  ck('nothing on any page is off the scale', seen.off.length === 0, seen.off.slice(0, 10));

  console.log('▶ stage 3 — one section title, one header');
  ck('every section title on every page is the same label (it was 8 styles)', seen.secs.size === 1, [...seen.secs]);
  /* the world's editor is the one that is not: its title is a row of faces
     with a name under each, and in 71 they stood right under the grip (v291) */
  const { editor: edHead, ...pageHeads } = seen.heads;
  for (const k of ["a building's program", 'its pieces', 'an idea of your own, built']) { seen.heads[k] === edHead && delete pageHeads[k]; }   // it is the same editor
  const hs = new Set(Object.values(pageHeads));
  ck('every page header is the same height (it was 85, 75 and 71)', hs.size === 1, seen.heads);
  ck("…but the world editor's, by the height of its robots' names", edHead - [...hs][0] === 16, seen.heads);
  ck('no header subtitle is cut — each says it in one line', seen.cut.length === 0, seen.cut);
  ck('a page title is words, with no icon in front', seen.icon.length === 0, seen.icon);
  /* v262: nine section titles still led with an icon (Your save, Community,
     My Functions, the guide, the lesson and hint cards) and the rest did
     not; Settings and Byte were the two pages with no line under the title */
  ck('a section title is words too, with no icon in front', seen.secIcons.length === 0, seen.secIcons.slice(0, 8));
  ck('every page says in one line what it is for, under its title', seen.noSub.length === 0, seen.noSub);

  console.log('▶ stage 4 — one set of buttons');
  ck('the amber circle on a row only ever means "play this"', seen.amber.length === 0, seen.amber);
  ck('no button rests in purple — purple means "selected"', seen.purple.length === 0, seen.purple.slice(0, 6));
  const B = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const bg = e => { const c = getComputedStyle(e); return c.backgroundImage !== 'none' ? c.backgroundImage : c.backgroundColor; };
    const green = e => !!e && /(127, 226, 143|55, 200, 92|46, 158, 74|84, 214, 106)/.test(bg(e));
    const out = {};
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    CC_EXTRAS.celebrate('✅', 'Lesson 1 of 10', 'First Steps', 'Next', 'Next lesson ▶', { alt: 'Not now' }); await wait(500);
    out.cta = green(document.querySelector('#ccCele .cc-cta'));
    const alt = document.querySelector('#ccCele .cc-alt'); out.altH = alt ? Math.round(alt.getBoundingClientRect().height) : 0;
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    navHome(); $('mentor').classList.add('open'); await wait(400);
    out.send = green($('askSend') || document.querySelector('#askrow button'));
    navHome(); await wait(300);
    return out;
  });
  ck('the main action is green: the win card\'s Next, and Send to Byte', B.cta && B.send, B);
  ck('"Not now" is a quiet button a thumb can hit (44px), not bare words', B.altH >= 44, B);

  console.log('▶ stage 5 — the pages that were still their own thing');
  const P = await pg.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const vis = e => !!e && !!e.offsetParent;
    const home = async () => { document.querySelectorAll('#ccCele').forEach(e => e.remove()); if (mgState) mgExit(false); navHome(); await wait(300); };
    const out = {};
    await home(); hubOpen(); hubPage('mine'); await wait(500);
    const creates = [...document.querySelectorAll('#projList .pnew,#projList .t3new')].filter(vis);
    out.creates = creates.length;
    out.cyan = creates.some(c => getComputedStyle(c).backgroundImage !== 'none');
    await home(); await wait(300);
    const c = $('codeBtn').getBoundingClientRect(), b = $('buildBtn').getBoundingClientRect();
    out.pairGap = Math.round(b.left - c.right);
    out.pairSame = getComputedStyle($('codeBtn')).backgroundImage === getComputedStyle($('buildBtn')).backgroundImage &&
                   getComputedStyle($('codeBtn')).backgroundColor === getComputedStyle($('buildBtn')).backgroundColor;
    const ready = window.sbReady; window.sbReady = () => true;
    hubOpen(); hubPage('account'); await wait(500);
    const tog = document.querySelector('#authBox .authtoggle');
    out.signIn = tog ? { h: Math.round(tog.getBoundingClientRect().height), r: getComputedStyle(tog).borderTopLeftRadius } : null;
    window.sbReady = ready;
    await home(); renderQuests(); $('quests').classList.add('open'); await wait(400);
    out.questsLink = vis($('projBanner'));
    await home(); window.confirm = () => true; mgEnterCreator(); await wait(700); setTab('design'); await wait(300);
    const h = document.querySelector('.dsec .ds-t h4');
    out.cardTitle = h ? getComputedStyle(h).textTransform + ' ' + getComputedStyle(h).color : null;
    await home(); $('editor').classList.add('open'); setTab('blocks'); renderProgram(); await wait(400);
    const lm = document.querySelector('#palette .lockmsg');
    out.lockInk = lm ? getComputedStyle(lm).color : null;
    out.ink2 = getComputedStyle(document.documentElement).getPropertyValue('--ink2').trim();
    // "New tower level" makes a tower; "Tower Mode" is the page of tower levels
    await home(); hubOpen('create'); await wait(300);   // a tile of the Create tab
    const tile = [...document.querySelectorAll('.hub-tile')].find(t => /New tower level/.test(t.textContent));
    if (tile) tile.click(); await wait(900);
    out.newTower = { designer3d: !!(mgState && mgState.proj.mode3d), towerPage: $('projects').classList.contains('open') };
    await home();
    return out;
  });
  ck('My Challenges has one way to start a level, not two', P.creates === 1, P);
  ck('and it is the dashed card, not a colour nothing else uses', P.cyan === false, P);
  ck('Code | Build is one control: the same surface, no gap through the middle', P.pairSame && P.pairGap <= 1, P);
  ck('"Sign in" is a row like the others (a card, not a strip)', !!P.signIn && P.signIn.h >= 56 && P.signIn.r === '16px', P);
  ck('Quests no longer has a second door into Build Projects', P.questsLink === false, P);
  ck('a designer card\'s title is a title, not amber capitals', !!P.cardTitle && !/uppercase/.test(P.cardTitle), P);
  ck('how to unlock a group of blocks is information, not amber', !!P.lockInk && !/255, 184, 48/.test(P.lockInk), P);
  ck('"New tower level" opens the designer in 3D — not the same page as "Tower Mode"',
    P.newTower && P.newTower.designer3d && !P.newTower.towerPage, P.newTower);

  /* One inset under the header, and nothing under a board cut off. The
     first thing on a page started anywhere from on the header's line to
     14px below it; the hint under a level's board lost its last line to
     the bottom fade because the fit counted 8px of margin for 16. */
  const G = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const home = () => { if (mgState) mgExit(false); navHome(); };
    const gap = () => { const top = [...document.querySelectorAll('.sheet.open,#shopWrap.open #shop,#editor.open')].filter(e => e.getBoundingClientRect().height > 50).pop();
      const head = top.querySelector('.m-head,.v5-head'); const hb = head.getBoundingClientRect().bottom;
      const firsts = [...top.querySelectorAll('*')].filter(e => { if (head.contains(e) || !e.offsetParent) return false; const r = e.getBoundingClientRect(); if (r.height < 4 || r.top < hb - 1) return false;
        return e.matches('button,input,canvas') || [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()) || (getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)' && r.width > 100); });
      return Math.round(Math.min(...firsts.map(e => e.getBoundingClientRect().top)) - hb); };
    const out = { gaps: {}, cut: {} };
    const pages = { hub: () => hubOpen(), academy: () => { hubOpen(); hubPage('academy'); }, account: () => { hubOpen(); hubPage('account'); },
      shop: () => openShop(), settings: () => openSettings(), orders: () => ordersOpen(), quests: () => { renderQuests(); $('quests').classList.add('open'); },
      level: () => { packEnter(PUZZLE_PACKS[1], 0); setTab('board'); }, tower: () => t3Enter(TOWER_LEVELS[1]), cyber: () => CC_CYBER.enter(CC_CYBER.levels[0]) };
    for (const [k, f] of Object.entries(pages)) { home(); f(); await w(700); out.gaps[k] = gap();
      if (['level', 'tower', 'cyber'].includes(k)) { const bt = $('boardTab'); out.cut[k] = bt.classList.contains('fade-b') ? Math.round(bt.scrollHeight - bt.clientHeight) : 0;
        if (out.cut[k]) out.cut[k + 'Why'] = [...$('mgRead').children].filter(e => e.offsetParent).map(e => (e.id || e.className) + ':' + Math.round(e.getBoundingClientRect().height)).join(' '); } }
    home(); return out;
  });
  ck('every page starts the same distance under its header (12px)',
     Object.values(G.gaps).every(g => g === 12), G.gaps);
  ck("nothing under a level's board is cut off by the fade", Object.values(G.cut).every(c => c === 0), G.cut);

  /* The kind of board is one choice of three, the current one lit. There
     was no 2D button, and Tower's renamed itself "2D" while it was on. */
  const KM = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)); const c = window.confirm; window.confirm = () => true;
    if (mgState) mgExit(false); navHome(); mgEnterCreator(); setTab('design'); await w(500);
    const row = () => [...document.querySelectorAll('#dsModes button')].filter(b => b.offsetParent);
    const read = () => ({ names: row().map(b => b.id), lit: row().filter(b => b.classList.contains('on')).map(b => b.id) });
    const out = { flat: read() }; $('t3Btn').click(); setTab('design'); await w(400); out.tower = read();
    $('cyBtn').click(); setTab('design'); await w(400); out.cyber = read();
    ($('flatBtn') || { click() {} }).click(); setTab('design'); await w(400); out.back = read();
    out.towerLabel = $('t3Btn').textContent.trim();
    window.confirm = c; mgExit(false); return out;
  });
  ck('the kind of board is three fixed choices with only the current one lit',
     ['flat', 'tower', 'cyber', 'back'].every(k => KM[k].names.join() === 'flatBtn,t3Btn,cyBtn') &&
     KM.flat.lit.join() === 'flatBtn' && KM.tower.lit.join() === 't3Btn' && KM.cyber.lit.join() === 'cyBtn' &&
     KM.back.lit.join() === 'flatBtn' && /3D/.test(KM.towerLabel), KM);

  /* One side inset: a page's list is 14px from the sheet's sides. Style,
     Report and Delete account ran edge to edge, Orders sat at 6. */
  const IN = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const home = () => { if (mgState) mgExit(false); navHome(); sbUser = null; };
    const inset = () => { const top = [...document.querySelectorAll('.sheet.open,#shopWrap.open #shop')].filter(e => e.getBoundingClientRect().height > 50).pop();
      const head = top.querySelector('.m-head'); const sr = top.getBoundingClientRect();
      const els = [...top.querySelectorAll('*')].filter(e => { if (head && head.contains(e) || !e.offsetParent) return false; const r = e.getBoundingClientRect(); if (r.width < 8 || r.height < 8 || r.top > innerHeight) return false;
        const cs = getComputedStyle(e); return ((cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(cs.borderLeftWidth) > 0) && r.width < sr.width - 4) || e.matches('button') || [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()); });
      return Math.round(Math.min(...els.map(e => e.getBoundingClientRect().left)) - sr.left); };
    const pages = { hub: () => hubOpen(), shop: () => openShop(), style: () => styleOpen(), settings: () => openSettings(), orders: () => ordersOpen(),
      report: () => { sbUser = { uid: 'u1', email: 'k@e.com' }; reportChallenge({ id: 'x', name: 'Sample', author: 'a', author_name: 's' }); },
      delacc: () => { sbUser = { uid: 'u1', email: 'k@e.com' }; openDeleteAccount(); } };
    const out = {}; for (const [k, f] of Object.entries(pages)) { home(); f(); await w(600); out[k] = inset(); }
    home(); return out;
  });
  ck("every page's list sits 14px from the sheet's sides", Object.values(IN).every(x => x === 14), IN);

  /* Stage 7 (v262) — the same thing looks the same. A walk of every
     surface at 390 and 440, in both languages, found the same job done in
     two looks: the one commit on a card was green on the win card and gold
     on five others; a second gold button on the night report; the Style
     pose switch a solid amber chip where the designer's segmented control
     is a tint and a ring; the Python page titling its one list again. */
  console.log('▶ stage 7 — the same thing looks the same');
  const S7 = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const home = async () => { document.querySelectorAll('#ccCele').forEach(e => e.remove());
      try { powerDialogClose(); } catch (_) {} try { shareCloseCard(); } catch (_) {}
      if (mgState) mgExit(false); navHome(); await w(350); };
    const look = sel => { const e = document.querySelector(sel); if (!e || !e.offsetParent) return null;
      const c = getComputedStyle(e), r = e.getBoundingClientRect();
      return { bg: c.backgroundImage, pill: parseFloat(c.borderTopLeftRadius) >= r.height / 2 - 1, h: Math.round(r.height) }; };
    const out = {};
    await home(); CC_EXTRAS.celebrate('✅', 'Lesson 1 of 10', 'First Steps', 'Next', 'Next lesson ▶', { alt: 'Not now' }); await w(500);
    out.win = look('#ccCele .cc-cta');
    await home(); powerLocked('tower'); await w(450); out.locked = look('#pwDlg .pw-go');
    await home(); todayDone(); await w(450); out.today = look('#pwDlg .pw-go');
    await home(); window.confirm = () => true; mgEnterCreator(); setTab('design'); await w(400);
    const p = mgState.proj; p.cells = [[2, 1]]; p.name = 'Maze'; mgState.solved = true; mgCreatorUI(); shareFromCreator(); await w(900);
    out.share = look('#shareCard .sh-go');
    await home();
    const n = nightState();
    n.r = { at: Date.now(), from: Date.now() - 8 * 3600000, away: 8 * 3600000, hours: 8, cap: 8, idle: [], tot: { wood: 4 }, coins: 0, built: [],
      bots: [{ name: robots[0].name, kind: 'robo', color: robots[0].color, idx: 0, res: 'wood', n: 4, to: 'bag', coins: 0, stop: { at: Date.now() - 3600000, why: 'bag' } }] };
    n.seen = 0; powerSheet(); await w(500);
    out.night = look('#questList .nt-go');
    const fx = document.querySelector('#questList .nt-fix');
    out.fixGold = !!fx && /255, 214, 107|255, 184, 48/.test(getComputedStyle(fx).backgroundImage);
    n.seen = 1;
    /* the pose switch and the kind of level: one segmented control */
    await home(); styleOpen(); await w(500);
    const st = document.querySelector('#styleBody .st-mode.on'), sc = st && getComputedStyle(st);
    out.pose = sc && [sc.backgroundColor, sc.color, sc.boxShadow].join(' / ');
    await home(); mgEnterCreator(); setTab('design'); await w(500);
    const km = document.querySelector('#dsModes button.on'), kc = km && getComputedStyle(km);
    out.kind = kc && [kc.backgroundColor, kc.color, kc.boxShadow].join(' / ');
    await home(); hubOpen(); hubPage('python'); await w(500);
    out.pyTitle = [...document.querySelectorAll('#projList > h4.qsec')].filter(e => e.offsetParent).map(e => e.textContent.trim());
    await home();
    return out;
  });
  const cards = ['locked', 'today', 'share', 'night'];
  ck('the one commit on every card is the win card\'s green pill (it was gold on four)',
    !!S7.win && S7.win.pill && cards.every(k => S7[k] && S7[k].bg === S7.win.bg && S7[k].pill), S7);
  ck('the night report has one main button — "Fix the program" is not a second gold one', S7.fixGold === false, S7);
  ck('Style\'s pose switch is the designer\'s segmented control, not a solid amber chip', !!S7.pose && S7.pose === S7.kind, { pose: S7.pose, kind: S7.kind });
  ck('the Python page does not title its one list again under its own name', S7.pyTitle.length === 0, S7.pyTitle);

  /* Stage 8 (v263) — a second walk, 89 surfaces at 390 and 440 in both
     languages, for what the first one missed: level names cut to "Never
     the S…" with the desk's "0 / 12 blocks" said again under them; a field
     in the phone's own font; ⭐ meaning XP, a star earned AND how hard a
     level is; a third look for "this one" in a segment (solid gold in the
     outfit maker, blue in the Tower designer); an empty board said in red;
     "4200" where the HUD says "4,200"; ✖ beside ✕; buttons of 30-37px. */
  console.log('▶ stage 8 — the second walk');
  const S8 = await pg.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const keep = { open: window.powerModeOpen, ready: window.sbReady };
    window.powerModeOpen = () => true; player.fresh = false;
    const home = async () => { document.querySelectorAll('#ccCele').forEach(e => e.remove());
      if (mgState) mgExit(false); navHome(); sbUser = null; await w(300); };
    const look = e => { if (!e) return null; const c = getComputedStyle(e); return [c.backgroundColor, c.color, c.boxShadow].join(' / '); };
    const tall = sel => [...document.querySelectorAll(sel)].filter(e => e.offsetParent).map(e => Math.round(e.getBoundingClientRect().height));
    const out = { cut: [], count: [] };
    /* a Range, not scrollWidth: a cut Hebrew line reports no overflow */
    const fits = el => { if (el.classList.contains('two')) return el.scrollHeight <= el.clientHeight + 1;
      const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width <= el.clientWidth + 1; };
    /* the longest names there are: the Cyber Lab's and the Tower's */
    const lv = [...CC_CYBER.levels.map(l => () => CC_CYBER.enter(l)), ...TOWER_LEVELS.map(l => () => t3Enter(l))];
    for (const go of lv) {
      await home(); go(); await w(250);
      const ti = $('v5EdTitle'), su = $('v5EdSub');
      if (!fits(ti)) out.cut.push(ti.textContent.trim());
      if ($('editor').classList.contains('desk') && /\d+\s*\/\s*\d+/.test(su.textContent)) out.count.push(ti.textContent.trim() + ' · ' + su.textContent);
    }
    out.levels = lv.length;
    t3Enter(TOWER_LEVELS[1]); await w(700); out.rot = tall('#t3RotL,#t3RotR');
    /* a field is in the game's type, like the words round it */
    const body = getComputedStyle(document.body).fontFamily;
    /* (the Python field is code, and code is monospace on purpose) */
    out.fields = [...document.querySelectorAll('input:not([type=file]):not([type=range]):not([type=checkbox]),select,textarea')]
      .filter(e => e.id !== 'pyEdit' && getComputedStyle(e).fontFamily !== body).map(e => e.id || e.className || e.tagName);
    /* the designer: its tabs and tools in the tab bar's Title Case, and an
       empty board is where a design starts, not an error */
    await home(); window.confirm = () => true; mgEnterCreator(); await w(400);
    out.upper = [...document.querySelectorAll('#editor #tabs button,#mgCreatorBar .tool .tl-lb,#actionBar .ibtn i')]
      .filter(e => getComputedStyle(e).textTransform === 'uppercase' || /^[A-Z]{3,}$/.test(e.textContent.trim())).map(e => e.textContent.trim());
    out.empty = $('mgStatus').className;
    setTab('design'); await w(300);
    out.kind = look(document.querySelector('#dsModes button.on'));
    out.diffWord = ($('mgDiff') && getComputedStyle($('mgDiff').querySelector('b') || $('mgDiff')).color) || '';
    setTab('board'); $('t3Btn').click(); await w(500);
    out.t3empty = $('t3Warn') && $('t3Warn').className;
    out.plan = look(document.querySelector('.t3vbtn.on'));
    await home(); makerOpen('hat'); await w(300);
    const ob = [...document.querySelectorAll('#mkTabs button')][3]; if (ob) ob.click(); await w(500);
    out.pose = look(document.querySelector('#maker .mk-sm.on'));
    out.poseH = tall('#maker .mk-outfit .mk-sm');
    await home();
    /* difficulty is three bars, never ⭐ */
    hubOpen(); hubPage('builds'); await w(500);
    const nm = [...document.querySelectorAll('#projList .pcard .pname s')].filter(e => e.offsetParent);
    out.diff = { n: nm.length, star: nm.filter(e => /⭐/.test(e.textContent) || e.querySelector('[data-e="⭐"]')).length, bars: nm.filter(e => e.querySelector('.dif')).length };
    /* the Me page says a number the way the HUD does */
    await home(); coins = 4200; hubOpen('me'); await w(500);
    out.coins = (document.querySelector('.me-st b') || {}).textContent;
    /* one ✕, and controls a finger can hit */
    await home();
    for (const [k, o] of objects) if (o.type === 'chest') { openObjMenu(k, o, 200, 400); break; }
    await w(300); const xb = $('objCancel'), xe = xb.querySelector('[data-e]');
    out.x = xe ? xe.dataset.e : xb.textContent.trim(); closeObjMenu();
    player.village = { open: 1, n: 1, got: { wood: 6 } }; villageSync(); navHome(); villageCardOpen(); await w(700);
    out.vc = tall('#vilCard .vc-btn');
    await home(); window.sbReady = () => true; sbUser = { uid: 'u1', email: 'kiddo@players.codecraft.invalid' };
    hubOpen(); hubPage('account'); await w(500);
    out.acct = tall('#authBox button'); out.acctRows = document.querySelectorAll('#authBox .authrow .pico').length;
    await home(); window.powerModeOpen = keep.open; window.sbReady = keep.ready;
    return out;
  });
  ck('every Cyber and Tower level name fits its header, wrapped to two lines where it must', S8.levels >= 10 && S8.cut.length === 0, S8.cut);
  ck('a level\'s header does not say the desk\'s "n / max blocks" again', S8.count.length === 0, S8.count);
  ck('every field is in the game\'s type, not the phone\'s', S8.fields.length === 0, S8.fields);
  ck('the designer\'s tabs, tools and Reset/Step are Title Case, as the tab bar is', S8.upper.length === 0, S8.upper);
  ck('an empty board is a quiet note, not a red error, in both designers', /\btodo\b/.test(S8.empty) && /\btodo\b/.test(S8.t3empty || ''), { flat: S8.empty, tower: S8.t3empty });
  ck('the outfit maker\'s poses and the Tower\'s 3D | Plan are the designer\'s segmented control', !!S8.kind && S8.pose === S8.kind && S8.plan === S8.kind, { kind: S8.kind, pose: S8.pose, plan: S8.plan });
  ck('…and its segments are 40 tall, as Style\'s are', S8.poseH.length === 3 && S8.poseH.every(h => h >= 40), S8.poseH);
  ck('how hard a level is is three bars — ⭐ is XP and stars earned', S8.diff.n > 0 && S8.diff.star === 0 && S8.diff.bars === S8.diff.n, S8.diff);
  ck('the Me page writes 4,200 as the HUD does', S8.coins === '4,200', S8.coins);
  ck('the object menu closes with the same ✕ as every other close', S8.x === '✕', S8.x);
  ck('the Tower\'s rotate buttons and the build card\'s buttons are 40 or more', S8.rot.length >= 2 && S8.rot.every(h => h >= 40) && S8.vc.length > 0 && S8.vc.every(h => h >= 40), { rot: S8.rot, vc: S8.vc });
  ck('signed in, the account is two rows like Settings\' with 40px buttons', S8.acctRows === 2 && S8.acct.length === 2 && S8.acct.every(h => h >= 40), { rows: S8.acctRows, h: S8.acct });

  /* In Hebrew the shop's buttons said "קנה", and the code that gives a
     price its gold read the word "Get" off the button: every one was grey */
  const he = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  he.on('pageerror', e => errs.push(String(e)));
  await he.addInitScript(() => { try { localStorage.setItem('codecraft_lang', 'he'); } catch (_) {} });
  await he.goto(APP); await wait(1100);
  await he.evaluate(() => ageSet(true)); await wait(400);
  await he.evaluate(() => $('playBtn').click()); await wait(2400);
  const SH = await he.evaluate(async () => {
    player.fresh = false; coins = 5000; HELD.length = 0; document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false); navHome(); updateHud(); openShop();
    await new Promise(r => setTimeout(r, 600));
    const bs = [...document.querySelectorAll('#shopItems .shopitem > button')].filter(b => b.dataset.buy === '1' && !b.disabled);
    return { n: bs.length, words: bs.map(b => b.textContent.trim()).slice(0, 3),
      gold: bs.filter(b => b.classList.contains('v5-buy') && /255, 214, 107/.test(getComputedStyle(b).backgroundImage)).length };
  });
  ck('the Hebrew shop\'s buy buttons carry the gold of a price, as the English ones do', SH.n >= 6 && SH.gold === SH.n && SH.words.every(t => !/Get/.test(t)), SH);
  /* Stage 8: Hebrew is never tracked out (a tile tag was 0.44px apart, the
     win card's kicker 3px), and a button says what it does the one way the
     rest do — "לקנות", "לכבות", never "קנה", "כבה" */
  const HE8 = await he.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const spaced = () => [...document.querySelectorAll('body *')].filter(e => e.offsetParent && [...e.childNodes].some(n => n.nodeType === 3 && /[\u0590-\u05FF]/.test(n.nodeValue)))
      .filter(e => { const l = getComputedStyle(e).letterSpacing; return l !== 'normal' && parseFloat(l) !== 0; }).map(e => (e.id || e.className) + ' ' + getComputedStyle(e).letterSpacing);
    const out = { ls: [] };
    navHome(); await w(300); out.ls.push(...spaced());
    hubOpen('play'); await w(500); out.ls.push(...spaced());
    if (mgState) mgExit(false); navHome(); window.confirm = () => true; mgEnterCreator(); await w(500); out.ls.push(...spaced());
    mgExit(false); navHome(); CC_EXTRAS.celebrate('✅', 'Lesson 1 of 10', 'First Steps', 'Next', 'Next lesson ▶', { alt: 'Not now' }); await w(500);
    out.ls.push(...spaced()); document.querySelectorAll('#ccCele').forEach(e => e.remove());
    navHome(); openSettings(); await w(500);
    out.set = [...document.querySelectorAll('#settingsList button')].filter(b => b.offsetParent).map(b => b.textContent.trim());
    navHome(); await w(300);
    return out;
  });
  ck('no Hebrew is letter-spaced, on the world, a menu, the designer or the win card', HE8.ls.length === 0, HE8.ls.slice(0, 6));
  ck('every Settings button in Hebrew is an infinitive ("להפעיל", "לשנות"), never an order', HE8.set.length >= 4 && HE8.set.every(t => /^ל/.test(t) || /^[A-Za-z]/.test(t)), HE8.set);
  await he.close();

  ck('no uncaught exceptions', errs.length === 0, errs.slice(0, 3));
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
