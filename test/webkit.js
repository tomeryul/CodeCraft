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

   Run: node test/webkit.js            all of it, two minutes
        node test/webkit.js deep       one part: sound, places, town, deep or run */
const http = require('http'), fs = require('fs'), path = require('path');
const { spawn, execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ONLY = process.argv[2], part = n => !ONLY || ONLY === n;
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
  for (const g of ['SIGTERM', 'SIGINT']) process.on(g, () => done(1));      // stopped half way, it leaves no browser running behind it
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
  /* a tap waits, as a finger does, for what is on its way out from over the control */
  const over = sel => ev(`const e=document.querySelector(${JSON.stringify(sel)});if(!e)return true;const b=e.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
    if(x<0||y<0||x>innerWidth||y>innerHeight)return false;const q=document.elementFromPoint(x,y);return !q||!e.contains(q)`);
  const tap = async sel => { for (let i = 0; i < 40 && await over(sel); i++) await wait(100);
    const el = await rq('POST', S + '/element', { using: 'css selector', value: sel });
    await rq('POST', S + '/element/' + Object.values(el)[0] + '/click', {}); };
  const look = () => ev('return {errs:[...new Set(__errs)],notes:CC_ERR.list.filter(e=>e.kind==="note").map(e=>e.msg),card:CC_ERR.isOpen(),ctx:actx&&actx.state,rate:actx&&actx.sampleRate,music:CC_MUSIC.state().playing,mode:CC_MUSIC.state().mode,peak:+__peak().toFixed(3)}');
  const calm = s => !s.errs.length && !s.notes.length && !s.card;

  try {
    await rq('POST', S + '/window/rect', { width: 420, height: 900 });
    await rq('POST', S + '/url', { url: `http://127.0.0.1:${srv.address().port}/` }); await wait(2500);

    await ev('ageSet(true)'); await tap('#playBtn'); await wait(3500);
    let s = await look();
    if (part('sound')) {
    console.log('— the sound');
    ck('▶ Play opens the first lesson and the tune is heard', calm(s) && s.rate === 48000 && s.music && s.mode === 'focus' && s.peak > .02, s);
    for (let i = 0; i < 4; i++) { await tap('#palette .pblk[data-t="move"]'); await wait(250); }
    await tap('#runBtn'); await wait(4500); s = await look();
    ck('a lesson is run and won', calm(s) && s.peak > .05 && await ev('return !!(player.academy&&player.academy.t_move)'), s);
    await ev("document.querySelectorAll('#ccCele,.cele').forEach(e=>e.remove());mgExit(false);navHome()"); await wait(2500);
    /* the switch in Settings, by a tap: this is where the owner met it */
    const flip = async () => { await ev("openSettings()"); await wait(700);
      await ev("const r=[...document.querySelectorAll('#settings button[role=switch]')];r[r.length-1].id='__mus'"); await tap('#__mus'); await wait(1200); };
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
    }
    await ev("document.querySelectorAll('#ccCele,.cele').forEach(e=>e.remove());if(mgState)mgExit(false);navHome();for(let i=0;i<6;i++)player.academy[TUTS[i].id]=1;player.fresh=false"); await wait(600);

    console.log('— the places');
    /* `at`: what has to be open for this to have been a visit at all. It is waited
       for, `most` at the most: a busy machine gets there later */
    const is = at => ev('return !!(' + at + ')').catch(() => false);
    const there = async (name, js, at, ms = 700, most = 12000) => { let e = ''; try { await ev(js); } catch (x) { e = x.message; } await wait(ms);
      for (let t = ms; !e && t < most && !await is(at); t += 400) await wait(400); const s = await look();
      ck(name, !e && calm(s) && await is(at), [e, s]); await ev("__errs.length=0;document.querySelectorAll('#ccCele,.cele').forEach(e=>e.remove())"); };
    /* every mode open, and all that is new there told: a card of it came down over the first tap */
    await ev('for(const k in unlocks)unlocks[k]=true;player.village={open:1,n:6,got:{}};player.jobs={hi:1,field:{hi:1},yard:{hi:1},post:{hi:1}};player.isles={o:1};player.deep={g:1,o:1,i:1};player.chase={v:1,i:1};villageSync();window.askYes=(o,then)=>then()');
    for (let i = 0; i < 8; i++) { await ev("HELD.length=0;document.querySelectorAll('#ccCele,.cele').forEach(e=>e.remove())"); await wait(200); }
    if (part('places')) {
    for (const [t, at] of [['play', '#hub.open'], ['create', '#hub.open'], ['me', '#hub.open'], ['world', 'body:not(:has(.sheet.open))']]) {
      await tap(`#tabbar .tb[data-tab="${t}"]`); await there('the tab ' + t, '', `document.querySelector('${at}')`); }
    for (const p of ['academy', 'python', 'puzzles', 'builds', 'tower', 'cyber', 'mine', 'account', 'village'])   // (community is the server's)
      await there('the page ' + p, `navHome();hubPage('${p}')`, `$('projects').classList.contains('open')&&$('projects').dataset.page==='${p}'`);
    for (const [k, js, id] of [['the shop', 'openShop()', 'shopWrap'], ['Style', 'styleOpen()', 'style'], ['Settings', 'openSettings()', 'settings'], ["the world's editor", '$("codeBtn").click()', 'editor']])
      await there(k, 'navHome();' + js, `$('${id}').classList.contains('open')`);
    const n = await ev('return PUZZLE_PACKS.map(p=>p.id)'), inLevel = 'mgState&&mgState.proj';
    for (let i = 0; i < n.length; i++) await there('a level of ' + n[i] + ', its answer run',
      `navHome();packEnter(PUZZLE_PACKS[${i}],1);const s=mgState.proj.sol;applyProg(mgRobot,JSON.parse(JSON.stringify(s.main?s:{main:s,routines:{}})));mgRun()`, inLevel, 1800);
    for (const [k, js] of [['the Tower', 't3Enter(TOWER_LEVELS[1])'], ['the Cyber Lab', 'CC_CYBER.enter(CC_CYBER.levels[0])'], ['a Python lesson', "pyTrackEnter(0);CC_PY.type('robot.move()\\n')"],
      ["the day's puzzle", 'dayPlay()'], ['the designer', "mgEnterCreator();setTab('design')"]]) await there(k, js, inLevel, 1300);
    }
    if (part('town')) {
    /* the town: a building made, put down and gone into, then every room */
    await ev(`mgExit(false);navHome();while(robots.length<4)robots.push(makeRobot(homePos.x+2,homePos.y+1));
      player.village={open:1,n:3,got:Object.assign({},VILLAGE[3].need),ready:Date.now()};villageSync()`); await wait(500);
    await there('the workshop', "villageMake()", "$('works').classList.contains('open')&&$('wkAns').children.length");
    await there('every part of it made', "for(const p of WORKS.forge.parts){document.querySelectorAll('#wkAns button')[p.ok].click();$('wkGo').click();}$('wkGo').click()", 'townPlacing()', 1500);
    await there('and it goes up', '__was=player.village.n;townDone()', "player.village.n===__was+1&&VILLAGE.slice(0,4).every(b=>townFind(b.id))", 3500);
    await ev('player.village={open:1,n:6,got:{}};villageSync()');
    for (const r of await ev('return CC_ROOMS.ids')) await there('the room of ' + r, `roomClose();roomOpen('${r}')`, `roomIs()==='${r}'`, 900);
    await there('and out of it', 'roomClose()', "!roomIs()&&!document.querySelector('#room')");
    }
    if (part('deep')) {
    /* what a program builds: its site, its program, and it stands */
    await there('the editor on a site', "unlocks.loops=unlocks.logic=1;coins=9000;player.deep={g:1,o:1,i:1};player.chase={v:1,i:1};villageSync();const p=planOwnSpot();planOwn(p.x,p.y,null);planCode()", "siteBot&&$('editor').classList.contains('site')&&$('fsGoal').innerText", 1400);
    await there('…built by its program, and it can be kept', "siteBot.program=[{t:'repeat',n:4,body:[{t:'build',opt:'wall'},{t:'move'}]},{t:'build',opt:'lamp'}];reUid(siteBot.program);programChanged();$('runBtn').click()", "document.querySelector('.pl-keep')", 6000);
    await there('…and stands, and has a card', "planOwnKeep('Wall');planWon=null;planDance=0;planLeave();$('editor').classList.remove('open');navHome();villageCardOpen('plan:0')", "planState().built.length===1&&villageCardIsOpen()&&$('vilCard').querySelector('[data-act=again]')", 1200);
    /* the Deep: in through the tower, down with a rule after a rule, the journal, the lift, and out */
    await there('the Deep', "villageCardClose();player.deep={g:1,o:1};player.today=null;villageSync();HELD.length=0;deepShow(200,300)", "deepIs()&&document.querySelector('#deep.full .dp-start')", 1500);
    await there('…its robot walks to a rock', "document.querySelector('.dp-start').click();document.querySelector('.dp-panel .dp-go').click()", "CC_DEEPUI.s.state==='stop'&&deepState().best===3&&document.querySelector('.dp-say-go')", 3500);
    await there('…is taught, a tap at a time', "document.querySelector('.dp-say-go').click();document.querySelector('[data-d=mine]').click()", "deepState().r.length===1&&deepState().best===6", 5000);
    await there('…and 350 metres of the cave, with its lights', "const d=deepState(),C=deepCave();totals.collected=90000;d.r=[['rock','mine'],['water','bridge'],['wall','search'],['crystal','take']].map(q=>({w:[q[0]],d:q[1]}));for(let l=0;l<7;l++)for(const r of CC_DEEP.rulesOf(C.lawOf(l)))d.r.push({w:r.when,d:r.do,l});deepTouched(null);document.querySelector('.dp-panel .dp-go').click();CC_DEEPUI.finish()", "deepState().best>=350&&CC_DEEPUI.s.state==='stop'", 3000);
    const lit = await ev("const S=CC_DEEPUI.s,c=S.cv,d=S.g.getImageData(0,0,c.width,c.height).data;let on=0,n=0;for(let i=0;i<d.length;i+=4*97){n++;if(d[i]+d[i+1]+d[i+2]>120)on++;}return [c.width,c.height,Math.round(on/n*100)]");
    ck('…it is lit where the robot stands, and dark round it', lit[0] > 300 && lit[2] > 8 && lit[2] < 92, lit);
    await there('its journal', 'CC_DEEPUI.openBook(6)', "document.querySelector('[data-id=book].open .dp-pair')");
    await there('its way down', 'CC_DEEPUI.openMap()', "document.querySelector('[data-id=map].open .dp-lay canvas')");
    /* seven new layers are more than the day's three stops: their card is first, and nothing comes up under it */
    await there('and out of it, to the card of the day', "CC_DEEPUI.shut();deepHide()", "!deepIs()&&!document.querySelector('#deep')&&document.querySelector('#pwDlg.on .td-done')&&!deepState().u&&!townFind('dtree')", 1500);
    await there('…and to what came up', "document.querySelector('#pwDlg .pw-go').click()", "!document.querySelector('#pwDlg')&&deepState().u===7&&!!townFind('dtree')", 2500);
    const none = await ev("const bad=[],T=TILE;for(const id of PLAN_PIECES.filter(p=>p!=='tree')){const c=document.createElement('canvas');c.width=c.height=T*3;const g=c.getContext('2d');g.translate(-(homePos.x-1)*T,-(homePos.y+5)*T);CC_DECOR.put(g,id,homePos.x,homePos.y+6,0,1);const d=g.getImageData(0,0,T*3,T*3).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>40)n++;if(n<60)bad.push([id,n]);}return bad");
    ck('every piece has a picture', !none.length && calm(await look()), none);
    }
    if (part('run')) {
    /* Run, Rocky!: in through the tower by a finger, gates written as they come, a door, a friend, the dark a long way down, and home */
    await ev(fs.readFileSync(path.join(__dirname, 'fixtures', 'chase-player.js'), 'utf8'));
    /* what is lit, in hundredths; and a player with the screen's own keys, at the pace of the screen */
    const lit = () => ev("const c=document.querySelector('#chase canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let on=0,n=0;for(let i=0;i<d.length;i+=4*97){n++;if(d[i]+d[i+1]+d[i+2]>120)on++;}return Math.round(on/n*100)");
    const plays = who => `clearInterval(window.__go);__me=CHASE_PLAYER(CHASE_WHO.${who},5);__go=setInterval(()=>{if(CC_CHASE.r)__me.tick(60)},60);`;
    /* what the day has to say after all of the above is said first: it is a card, and it would lie over the tower's */
    for (let i = 0; i < 8; i++) { await ev("HELD.length=0;powerDialogClose();document.querySelectorAll('#ccCele,.cele').forEach(e=>e.remove())"); await wait(200); }
    await there('the tower has two ways down', "villageCardOpen('deep:deep')", "document.querySelectorAll('#vilCard.open .dp-way').length===2", 900);
    await tap('#vilCard .dp-way[data-act="run"]'); await there('Run, Rocky!', '', "chaseIs()&&document.querySelector('#chase.full .ch-stn')", 1200);
    await tap('#chase .ch-closet'); await there('…his wardrobe', '', "document.querySelectorAll('#chase .dp-sheet.open canvas,#chase .dp-sheet.open img').length>=8", 900);
    await ev('CC_CHASEUI.s.sheet&&nativeBack()'); await wait(500);
    await tap('#chase .ch-dock .dp-go'); await there('…he runs, and what is in his way is written while he does', plays('perfect'), "CC_CHASE.r.gates>=2&&!CC_CHASE.r.over&&!__me.lost.length", 3000, 60000);
    ck('…in the light of his lamp', await lit() > 8 && await lit() < 80, await lit());
    await there('…a door asks what a code comes to', "clearInterval(__go);CHASE_DOWN(2,'perfect',11,{until:R=>R.cur&&R.cur.kind==='num'&&!R.cur.code});CC_CHASEUI.hold(false)", "document.querySelector('#chase .ch-qp').naturalWidth>40&&document.querySelectorAll('#chase [data-g]').length===10", 900);
    await there('…somebody lives at the station, and dances', "CHASE_DOWN(1,'perfect',7,{until:R=>R.dance});CC_CHASEUI.hold(false)", "CC_CHASE.r.dance&&/Dance with me/.test(document.querySelector('#chase .ch-tell').textContent)", 1500);
    await there('…and comes along', plays('perfect'), "chaseMet().length===1&&!CC_CHASE.r.dance", 3000, 60000);
    await there('Rolly gets him: a hug, and everything is kept', "clearInterval(__go);CHASE_DOWN(3,'perfect',4,{until:R=>R.gates>=5});CC_CHASEUI.hold(false);CC_CHASE.r.ball.d=CC_CHASE.r.pos-.4", "CC_CHASE.r.over&&CC_CHASE.r.gems>0", 2500);
    await there('five hundred metres down', "CHASE_DOWN(0,'perfect',3,{rec:{fr:{0:3,1:3,2:3,3:3,4:3,5:3,6:3,7:3,8:3},team:[0,5]},until:R=>R.depth>=460,max:12e5});CC_CHASEUI.hold(false)", "CC_CHASE.r.depth>=460&&!CC_CHASE.r.over", 2500);
    ck('…it is dark there too, and he is in the light', await lit() > 6 && await lit() < 80, await lit());
    await there('up again', "CC_CHASEUI.pause(true);nativeBack()", "document.querySelector('#chase .ch-card.on [data-c=home]')", 900);
    await there('and out of it, to the town', "nativeBack();nativeBack()", "!chaseIs()&&!document.querySelector('#chase')&&CC_CHASE.r===null", 1500);
    }
  } catch (e) { ck('the walk was finished', false, e.message); }
  try { await rq('DELETE', S); } catch (_) {}
  console.log(`\n${pass} passed, ${fail} failed`);
  done(fail ? 1 : 0);
})();
