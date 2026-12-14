/* App Store screenshots, at the exact sizes App Store Connect asks for:
     iPhone 6.9"  1320×2868  (440×956 points at 3×)
     iPad 13"     2064×2752  (1032×1376 points at 2×)
   in English and in Hebrew. A small team of robots is put to work first, so
   the world shots show the game running rather than an empty map.

   Run: node scripts/store-screenshots.js [outDir]
   (needs Playwright's Chromium: npx playwright install chromium)
   CI: .github/workflows/store-screenshots.yml runs it and keeps the result. */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = path.resolve(process.argv[2] || 'store-screenshots');
const APP = 'file://' + path.join(__dirname, '..', 'index.html');
const DEVICES = {
  iphone: { viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  ipad: { viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

async function tour(browser, device, lang) {
  const dir = path.join(OUT, device + '-' + lang);
  fs.mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext(DEVICES[device]);
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  if (lang === 'he') await pg.addInitScript(() => { try { localStorage.setItem('codecraft_lang', 'he'); } catch (_) {} });
  await pg.goto(APP);
  await pg.waitForLoadState('load');
  const ev = s => pg.evaluate(s);
  const wait = ms => pg.waitForTimeout(ms);
  const cele = () => ev("{const c=document.querySelector('#ccCele .cc-cta');if(c&&c.offsetParent)c.click();}");
  const shot = async name => { await cele(); await wait(500); await pg.screenshot({ path: path.join(dir, name + '.png') }); console.log(device, lang, name); };
  const step = async (name, js, ms) => { try { await ev(js); await wait(ms || 900); await shot(name); } catch (e) { console.log('STEP FAIL', device, lang, name, e.message.slice(0, 160)); } };

  // past the age gate (an adult: the account option shows) and into the world
  await ev("ageSet(true);document.getElementById('agegate').classList.remove('open')");
  await ev("$('playBtn').click()");
  await wait(2500);
  await cele();
  await ev("try{if(typeof mgState!=='undefined'&&mgState)mgExit(false)}catch(_){};try{tutSet(0)}catch(_){}");
  // the coaching bubble ("Tap Blocks") and passing toasts are for the player, not the store
  await pg.addStyleTag({ content: '#nudge,#toasts{display:none!important}.nudge-on{animation:none!important;box-shadow:none!important}' });

  // a small working team: one chops, one mines, one carries home and sells
  await ev(`(()=>{
    let u=0; const B=(t,o)=>Object.assign({t,uid:'ss'+(++u)},o||{});
    coins=480; for(const k in unlocks)unlocks[k]=true;
    const progs=[
      [B('forever',{body:[B('goNear',{opt:'tree'}),B('chop'),B('chop'),B('chop'),B('say',{val:{k:'str',s:'🌳'}})]})],
      [B('forever',{body:[B('goNear',{opt:'rock'}),B('mine'),B('mine'),B('rest',{n:1})]})],
      [B('forever',{body:[B('repeat',{n:3,body:[B('goNear',{opt:'tree'}),B('chop'),B('chop')]}),B('goHome'),B('sellAll')]})],
    ];
    while(robots.length<3){const p=robotSpot();robots.push(makeRobot(p.x,p.y,null));}
    robots.forEach((r,i)=>{r.energy=100;applyProg(r,progs[i%progs.length]);startRobot(r);});
    selRobot=2;
    if(typeof checkUnlocks==='function')checkUnlocks();
  })()`);
  await wait(9000);
  // the world itself, with no sheet over it
  await ev("navHome();$('editor').classList.remove('open')");
  await wait(1500);
  await shot('01-world');

  await step('02-blocks', "$('editor').classList.add('open');setTab('blocks');renderProgram()", 1200);
  await step('03-python', "setTab('python')", 1200);
  await step('04-level', "navHome();hubOpen();hubPage('puzzles');packEnter(PUZZLE_PACKS[0],0)", 1800);
  await step('05-tower3d', "navHome();t3Enter(TOWER_LEVELS[0])", 2500);
  await step('06-builds', "navHome();hubOpen();hubPage('builds')", 1200);

  if (errs.length) console.log('PAGE ERRORS', device, lang, errs.slice(0, 3));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  for (const device of Object.keys(DEVICES))
    for (const lang of ['en', 'he'])
      await tour(browser, device, lang);
  await browser.close();
})();
