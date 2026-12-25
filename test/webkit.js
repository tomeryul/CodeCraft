/* 🍎 The game in Safari's own engine.

   Every other suite runs in Chromium, and an iPhone does not. Twice now what
   Chromium lets pass reached the phone: corners of rock drawn as crescents
   (v267), and a game with no sound and a "got stuck" card (v279 to v288).
   This one opens the game in WebKitGTK, which is the same WebKit as Safari's
   with other hands on its screen and speaker, at the rate of an iPhone's
   speaker. It plays, walks through the pages and the kinds of level, and
   asks one thing everywhere: did anything throw?

   What it cannot say: anything about Apple's own parts (the keyboard, the
   notch, the silent switch, a phone call).

   It needs WebKit, which is not in the container from the start:
     apt-get update && apt-get install -y webkit2gtk-driver xvfb dbus
   Without it the suite says so and passes; the pull request checks have it.

   Run: node test/webkit.js */
const http = require('http'), fs = require('fs'), path = require('path');
const { spawn, execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ck = (n, ok, d) => { ok ? pass++ : fail++;
  console.log((ok ? '  ✅ ' : '  ❌ ') + n + (ok ? '' : ' — ' + JSON.stringify(d))); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const which = c => { try { return execFileSync('which', [c]).toString().trim(); } catch (_) { return ''; } };
const mini = ['x86_64', 'aarch64'].map(a => `/usr/lib/${a}-linux-gnu/webkit2gtk-4.1/MiniBrowser`).find(f => fs.existsSync(f));

if (!which('WebKitWebDriver') || !which('Xvfb') || !which('dbus-run-session') || !mini) {
  console.log('  ⚠️  NOT RUN: no WebKit here. apt-get update && apt-get install -y webkit2gtk-driver xvfb dbus');
  process.exit(process.env.CI ? 1 : 0);
}

/* what stands before the game's first script: a speaker at 48,000 as an
   iPhone's is, every error by name, and how loud it has been since asked */
const BEFORE = `(()=>{const A=window.AudioContext;window.AudioContext=class extends A{constructor(){super({sampleRate:48000});}};
window.__errs=[];const put=m=>{if(!/^ResizeObserver loop/.test(m))__errs.push(m);};
addEventListener("error",e=>put(e.message+" "+String(e.filename).split("/").pop()+":"+e.lineno));
addEventListener("unhandledrejection",e=>{const r=e.reason;if(!/fetch|network|load failed|access control/i.test(String(r&&r.message)))put("promise: "+(r&&r.message||r));});
window.__peak=()=>{const p=__pk;__pk=0;return p;};window.__pk=0;
setInterval(()=>{if(!window.__an){if(typeof actx==="undefined"||!actx)return;const R=CC_SOUND.ear();window.__an=R.a.createAnalyser();R.out.connect(__an);}
const d=new Float32Array(__an.fftSize);__an.getFloatTimeDomainData(d);for(const v of d)__pk=Math.max(__pk,Math.abs(v));},40);})();\n`;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };

(async () => {
  const kids = [];
  const done = code => { for (const k of kids) try { process.kill(-k.pid); } catch (_) {} process.exit(code); };
  const start = (cmd, args, env) => { const k = spawn(cmd, args, { detached: true, stdio: 'ignore', env: Object.assign({}, process.env, env) }); kids.push(k); };
  const srv = http.createServer((rq, rs) => {
    const u = decodeURIComponent(rq.url.split('?')[0]), f = path.join(ROOT, u === '/' ? 'index.html' : u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || u === '/sw.js') { rs.writeHead(404); return rs.end(); }
    rs.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
    const t = fs.readFileSync(f);
    /* the stylesheets are the last to come: Safari runs a deferred script without them */
    setTimeout(() => rs.end(u === '/js/game/oops.js' ? BEFORE + t : t), /\.css$/.test(f) ? 400 : 0);
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));

  const disp = ':' + (90 + process.pid % 400), port = 4500 + process.pid % 400;
  start('Xvfb', [disp, '-screen', '0', '800x1000x24']); await wait(900);
  start('dbus-run-session', ['--', 'WebKitWebDriver', '--port=' + port], { DISPLAY: disp, LIBGL_ALWAYS_SOFTWARE: '1', WEBKIT_DISABLE_DMABUF_RENDERER: '1', GDK_BACKEND: 'x11' });
  const rq = async (m, p, body) => {
    const r = await fetch(`http://127.0.0.1:${port}${p}`, { method: m, body: body && JSON.stringify(body) }), v = (await r.json()).value;
    if (v && v.error) throw new Error((v.message || v.error).slice(0, 300)); return v;
  };
  let S = '';
  for (let i = 0; !S; i++) {
    await wait(700);
    try { S = '/session/' + (await rq('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: mini, args: ['--automation'] } } } })).sessionId; }
    catch (e) { if (i > 12) { console.log('  ❌ WebKit did not start — ' + e.message); done(1); } }
  }
  const ev = js => rq('POST', S + '/execute/sync', { script: js, args: [] });
  const tap = async sel => { const el = await rq('POST', S + '/element', { using: 'css selector', value: sel });
    await rq('POST', S + '/element/' + Object.values(el)[0] + '/click', {}); };
  const look = () => ev('return {errs:[...new Set(__errs)],notes:CC_ERR.list.filter(e=>e.kind==="note").map(e=>e.msg),card:CC_ERR.isOpen(),ctx:actx&&actx.state,rate:actx&&actx.sampleRate,music:CC_MUSIC.state().playing,mode:CC_MUSIC.state().mode,peak:+__peak().toFixed(3)}');
  const calm = s => !s.errs.length && !s.notes.length && !s.card;

  try {
    await rq('POST', S + '/window/rect', { width: 420, height: 900 });
    await rq('POST', S + '/url', { url: `http://127.0.0.1:${srv.address().port}/` }); await wait(2500);

    console.log('— the sound');
    await ev('ageSet(true)'); await tap('#playBtn'); await wait(3500);
    let s = await look();
    ck('▶ Play opens the first lesson and the tune is heard', calm(s) && s.rate === 48000 && s.music && s.mode === 'focus' && s.peak > .02, s);
    for (let i = 0; i < 4; i++) { await tap('#palette .pblk[data-t="move"]'); await wait(250); }
    await tap('#runBtn'); await wait(4500); s = await look();
    ck('a lesson is run and won', calm(s) && s.peak > .05 && await ev('return !!(player.academy&&player.academy.t_move)'), s);
    await ev("document.querySelectorAll('#ccCele,.cele').forEach(e=>e.remove());mgExit(false);navHome()"); await wait(2500);
    /* the switch in Settings, by a tap: this is where the owner met it */
    const flip = async () => { await ev("openSettings()"); await wait(700);
      await ev("const r=[...document.querySelectorAll('#settings button')].filter(b=>/^Turn o/.test(b.textContent));r[r.length-1].id='__mus'"); await tap('#__mus'); await wait(1200); };
    const which0 = await ev('return musicOff'); await flip(); const off = await ev('__peak();return musicOff'); await wait(900); s = await look();
    ck('Music turned off in Settings is silence', calm(s) && !which0 && off && !s.music && s.peak < .004, [which0, off, s]);
    await flip(); await wait(2200); s = await look();
    ck('and turned on again it plays', calm(s) && s.music && s.peak > .02, s);
    await ev('navHome()'); await wait(900);
    const px = await ev("return [sideways,document.styleSheets.length,...$('game').getContext('2d').getImageData(innerWidth/2|0,innerHeight/2|0,1,1).data]");
    ck('the world is on the screen (stylesheets that came late left it empty)', !px[0] && px[1] > 9 && px[5] === 255, px);
    const bad = await ev("const bad=[];for(const n in CC_SOUND.S)try{CC_SOUND.put(CC_SOUND.ear(),n,{kind:'robo',n:3},actx.currentTime+.05);}catch(e){bad.push(n+': '+e);}CC_SOUND.airTick();return bad");
    await wait(1500); s = await look();
    ck('every sound there is can be played', !bad.length && calm(s) && s.peak > .1, [bad, s]);
    await ev('actx.suspend()'); await wait(500); await tap('#game'); await wait(1200); s = await look();
    ck('asleep, a tap wakes it', calm(s) && s.ctx === 'running' && s.peak > .02, s);

    console.log('— the places');
    /* `at`: what has to be open for this to have been a visit at all */
    const there = async (name, js, at, ms) => { let e = ''; try { await ev(js); } catch (x) { e = x.message; } await wait(ms || 700); const s = await look();
      ck(name, !e && calm(s) && await ev('return !!(' + at + ')'), [e, s]); await ev("__errs.length=0;document.querySelectorAll('#ccCele,.cele').forEach(e=>e.remove())"); };
    for (const [t, at] of [['play', '#hub.open'], ['create', '#hub.open'], ['me', '#hub.open'], ['world', 'body:not(:has(.sheet.open))']]) {
      await tap(`#tabbar .tb[data-tab="${t}"]`); await there('the tab ' + t, '', `document.querySelector('${at}')`); }
    await ev('player.village={open:1,n:6,got:{}};villageSync();window.confirm=()=>true');            // every mode open
    for (const p of ['academy', 'python', 'puzzles', 'builds', 'tower', 'cyber', 'mine', 'account', 'village'])   // (community is the server's)
      await there('the page ' + p, `navHome();hubPage('${p}')`, `$('projects').classList.contains('open')&&$('projects').dataset.page==='${p}'`);
    for (const [k, js, id] of [['the shop', 'openShop()', 'shopWrap'], ['Style', 'styleOpen()', 'style'], ['Settings', 'openSettings()', 'settings'], ["the world's editor", '$("codeBtn").click()', 'editor']])
      await there(k, 'navHome();' + js, `$('${id}').classList.contains('open')`);
    const n = await ev('return PUZZLE_PACKS.map(p=>p.id)'), inLevel = 'mgState&&mgState.proj';
    for (let i = 0; i < n.length; i++) await there('a level of ' + n[i] + ', its answer run',
      `navHome();packEnter(PUZZLE_PACKS[${i}],1);const s=mgState.proj.sol;applyProg(mgRobot,JSON.parse(JSON.stringify(s.main?s:{main:s,routines:{}})));mgRun()`, inLevel, 1800);
    for (const [k, js] of [['the Tower', 't3Enter(TOWER_LEVELS[1])'], ['the Cyber Lab', 'CC_CYBER.enter(CC_CYBER.levels[0])'], ['a Python lesson', "pyTrackEnter(0);CC_PY.type('robot.move()\\n')"],
      ["the day's puzzle", 'dayPlay()'], ['the designer', "mgEnterCreator();setTab('design')"]]) await there(k, js, inLevel, 1300);
    /* the town: a building made, put down and gone into, then every room */
    await ev(`mgExit(false);navHome();while(robots.length<4)robots.push(makeRobot(homePos.x+2,homePos.y+1));
      player.village={open:1,n:3,got:Object.assign({},VILLAGE[3].need),ready:Date.now()};villageSync()`); await wait(500);
    await there('the workshop', "villageMake()", "$('works').classList.contains('open')&&$('wkAns').children.length");
    await there('every part of it made', "for(const p of WORKS.forge.parts){document.querySelectorAll('#wkAns button')[p.ok].click();$('wkGo').click();}$('wkGo').click()", 'townPlacing()', 1500);
    await there('and it goes up', '__was=player.village.n;townDone()', "player.village.n===__was+1&&townMains().filter(m=>m.o.type==='vill').length===4", 3500);
    await ev('player.village={open:1,n:6,got:{}};villageSync()');
    for (const r of await ev('return CC_ROOMS.ids')) await there('the room of ' + r, `roomClose();roomOpen('${r}')`, `roomIs()==='${r}'`, 900);
    await there('and out of it', 'roomClose()', "!roomIs()&&!document.querySelector('#room')");
    /* what somebody ordered: its card, its program, and it stands */
    await there('the card of a drawing', "unlocks.loops=unlocks.logic=1;planState().hi=2;planState().order=null;planNew();villageCardOpen('plan:order')", "villageCardIsOpen()&&$('vilCard').querySelector('[data-act=code]')", 1200);
    await there('the editor on its site', "planCode('order')", "siteBot&&$('editor').classList.contains('site')&&$('fsGoal').innerText", 1400);
    await there('…built by its program, and there is a card that says so', "const p=CC_PLANS.prog(planState().order);siteBot.program=JSON.parse(JSON.stringify(p));reUid(siteBot.program);programChanged();$('runBtn').click()", "planState().built.length===1&&document.querySelector('#ccCele')", 9000);
    /* …and its photo, turned over, and up again somewhere else (album.js) */
    await there('the album', "planLeave();navHome();hubPage('album')", "$('projects').dataset.page==='album'&&document.querySelector('.alb-pic').done", 1400);
    await there('a photo turned over', "document.querySelector('.alb-f').click()", "document.querySelector('.alb-ph.on .alb-b button')", 900);
    await there('one goes into it', "navHome();planGone(planState().built[0])", "!planState().built.length&&planState().album.length===1", 1400);
    await there('…and out of it again', "planPlace(planState().album[0]);townDone()", "planState().built.length===1&&planState().built[0].m===1", 900);
    const none = await ev("const bad=[],T=TILE;for(const id of PLAN_PIECES.filter(p=>p!=='tree')){const c=document.createElement('canvas');c.width=c.height=T*3;const g=c.getContext('2d');g.translate(-(homePos.x-1)*T,-(homePos.y+5)*T);CC_DECOR.put(g,id,homePos.x,homePos.y+6,0,1);const d=g.getImageData(0,0,T*3,T*3).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>40)n++;if(n<60)bad.push([id,n]);}return bad");
    ck('every piece has a picture', !none.length && calm(await look()), none);
  } catch (e) { ck('the walk was finished', false, e.message); }
  try { await rq('DELETE', S); } catch (_) {}
  console.log(`\n${pass} passed, ${fail} failed`);
  done(fail ? 1 : 0);
})();
