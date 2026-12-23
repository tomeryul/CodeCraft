/* The native shell adapter, exercised in a browser against a fake Capacitor
   bridge. Capacitor exposes its plugins on window.Capacitor.Plugins at
   runtime, so a stub injected before the page scripts run is the real
   interface — not a mock of our own invention.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/native.js */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
/* Paths are derived from this file's own location, and the browser is only
   pinned when the sandbox's bundled Chromium is present — on a CI runner
   Playwright resolves its own. Hardcoding either made these suites pass
   here and fail everywhere else. */
const ROOT = path.join(__dirname, '..');
const CHROME = process.env.CHROME_PATH || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const LAUNCH = require('fs').existsSync(CHROME) ? { executablePath: CHROME } : {};
const APP = 'file://' + path.join(ROOT, 'index.html');

let pass=0, fail=0;
const ck=(n,ok,d)=>{ok?pass++:fail++; console.log((ok?'  ✅ ':'  ❌ ')+n+(ok?'':' — '+JSON.stringify(d)));};

/* A stand-in for the native bridge. `seed` pre-loads native storage, which is
   how we simulate iOS having evicted the webview's localStorage. */
function bridge(seed){
  return `(() => {
    const store = ${JSON.stringify(seed||{})};
    window.__calls = [];
    const rec = (n,a) => { window.__calls.push(n+':'+JSON.stringify(a||{})); };
    window.Capacitor = {
      isNativePlatform: () => true,
      getPlatform: () => 'ios',
      Plugins: {
        Preferences: {
          get: async ({key}) => { rec('prefs.get',{key}); return {value: key in store ? store[key] : null}; },
          set: async ({key,value}) => { rec('prefs.set',{key}); store[key]=value; },
          remove: async ({key}) => { rec('prefs.remove',{key}); delete store[key]; }
        },
        App: {
          addListener: (ev, fn) => { (window.__handlers = window.__handlers || {})[ev] = fn; return {remove(){}}; },
          exitApp: () => { rec('app.exitApp'); window.__exited = true; },
          getInfo: async () => ({ version: '1.0', build: '8' })
        },
        Browser: { open: async ({url}) => { rec('browser.open',{url}); window.__opened = url; } },
        StatusBar: { setStyle: async (o) => { rec('statusbar.setStyle',o); } },
        SplashScreen: { hide: async (o) => { rec('splash.hide',o);
          window.__splashAt = window.__splashAt || performance.now(); } },
        Haptics: {
          impact: async (o) => { rec('haptics.impact',o); },
          notification: async (o) => { rec('haptics.notification',o); },
          selectionStart: async () => { rec('haptics.selectionStart'); },
          selectionChanged: async () => { rec('haptics.selectionChanged'); },
          vibrate: async (o) => { rec('haptics.vibrate',o); }
        }
      },
      __store: store
    };
  })()`;
}

(async () => {
  const b = await chromium.launch(LAUNCH);
  const errs=[];

  // ============================================================ native mode
  let ctx = await b.newContext({ viewport:{width:420,height:940} });
  await ctx.addInitScript(bridge());
  let pg = await ctx.newPage(); pg.on('pageerror',e=>errs.push(String(e)));
  const swReqs=[]; pg.on('request',r=>{ if(/sw\.js/.test(r.url())) swReqs.push(r.url()); });
  await pg.goto(APP); await pg.waitForTimeout(1200);

  ck('the app knows it is running natively',
     await pg.evaluate(()=>isNative()===true && document.documentElement.classList.contains('native')));
  ck('the service worker is not registered in the packaged app', swReqs.length===0, swReqs);
  /* In the app the files are inside it, so "Update" reloaded the same build:
     the version row sends the player to the store, and shows the store's
     build number (the one TestFlight lists) beside the game's own. */
  const ver = await pg.evaluate(async ()=>{
    openSettings(); await new Promise(r=>setTimeout(r,300));
    const row=[...document.querySelectorAll('#settingsList .shopitem')]
      .find(d=>/^Version /.test(d.querySelector('.tx b').textContent));
    const out={ title:row&&row.querySelector('.tx b').textContent.replace(/\u200e/g,''), sub:row&&row.querySelector('.tx small').textContent,
      button:!!(row&&row.querySelector('button')) };
    $('settings').classList.remove('open');
    return out;
  });
  ck('in the app the version row has no Update button, and says the store brings a new one',
     ver.title===('Version '+await pg.evaluate(()=>CC_BUILD)+' (8)') && /App Store/.test(ver.sub||'') && !ver.button, ver);
  ck('the status bar is styled for the dark theme',
     await pg.evaluate(()=>window.__calls.some(c=>c.startsWith('statusbar.setStyle'))));
  ck('a back-button handler is installed',
     await pg.evaluate(()=>!!(window.__handlers && window.__handlers.backButton)));

  // where it is a gate (a session that was never asked) back is no way out of it;
  // met inside the game, back leaves the question unanswered (test/age-gate.js)
  ck('back does nothing while the age gate is up',
     await pg.evaluate(()=>{ ageGateShow(()=>renderSplashAuth()); window.__handlers.backButton();
       return $('agegate').classList.contains('open') && !window.__exited; }));

  await pg.selectOption('#ageMonth','6');
  await pg.selectOption('#ageYear', String(new Date().getFullYear()-30));
  await pg.click('#ageGo'); await pg.waitForTimeout(300);

  // the answer is mirrored into device storage (debounced, so wait it out)
  await pg.waitForTimeout(1000);
  ck('the age answer is mirrored into native storage',
     await pg.evaluate(()=>Capacitor.__store['codecraft_age_v1']==='y'),
     await pg.evaluate(()=>Object.keys(Capacitor.__store)));

  await pg.click('#playBtn').catch(()=>{}); await pg.waitForTimeout(1400);
  await pg.evaluate(()=>{const c=document.querySelector('#ccCele .cc-cta');if(c)c.click();});
  await pg.waitForTimeout(400);

  await pg.evaluate(()=>{ saveNow(); }); await pg.waitForTimeout(1000);
  ck('the game save is mirrored into native storage',
     await pg.evaluate(()=>{
       const v=Capacitor.__store['codecraft_save_v1'];
       return !!v && v===localStorage.getItem('codecraft_save_v1');
     }));

  /* The hardware button has to agree with the ‹ in the headers, and in this
     game Back means ONE step to wherever you came from — which from a
     destination sheet is the menu, not the sheet underneath. A stack that
     unwinds sheet by sheet would be a second navigation model that only
     Android users ever see. So: sheet -> menu -> world -> leave. */
  const wait = ms => new Promise(r=>setTimeout(r,ms));

  await pg.evaluate(()=>{ navHome(); if(typeof hubClose==="function")hubClose(); });
  await wait(250);

  await pg.evaluate(()=>{ navHome(); $('projects').classList.add('open'); });
  await wait(100);
  await pg.evaluate(()=>{ window.__exited=false; window.__handlers.backButton(); });
  await wait(350);                       // navBack reopens the menu on a timer
  const fromSheet = await pg.evaluate(()=>({
    projects:$('projects').classList.contains('open'),
    hub:$('hub').classList.contains('open'),
    exited:window.__exited }));
  ck('back from a sheet goes to the menu, not out of the app',
     fromSheet.projects===false && fromSheet.hub===true && fromSheet.exited===false,
     fromSheet);

  await pg.evaluate(()=>{ window.__exited=false; window.__handlers.backButton(); });
  await wait(250);
  const fromHub = await pg.evaluate(()=>({
    hub:$('hub').classList.contains('open'), exited:window.__exited }));
  ck('back from the menu closes it to the world rather than leaving',
     fromHub.hub===false && fromHub.exited===false, fromHub);

  const fromWorld = await pg.evaluate(()=>{
    window.__exited=false; window.__handlers.backButton(); return window.__exited; });
  ck('back with nothing open leaves the app', fromWorld===true, fromWorld);

  /* The shop hides by opacity and is display:block even when shut, so a
     handler that asked the style system whether it was visible swallowed
     this press — and the inline display:none it then set broke the shop
     for the rest of the session. */
  const shopShut = await pg.evaluate(()=>$('shopWrap').style.display);
  ck('a closed shop is not mistaken for an open one', shopShut==='', {shopShut});

  await pg.evaluate(()=>{ $('shopWrap').classList.add('open'); window.__exited=false;
                          window.__handlers.backButton(); });
  await wait(200);
  const shopBack = await pg.evaluate(()=>({
    open:$('shopWrap').classList.contains('open'),
    inline:$('shopWrap').style.display, exited:window.__exited }));
  ck('back closes an open shop, by its class',
     shopBack.open===false && shopBack.inline==='' && shopBack.exited===false, shopBack);

  // links out go through the native browser, not a dead _blank
  const opened = await pg.evaluate(()=>{
    window.__opened=null;
    const a=document.createElement('a');
    a.href='./privacy.html'; a.target='_blank'; a.textContent='p';
    document.body.appendChild(a); a.click();
    return window.__opened;
  });
  ck('a _blank link opens through the native browser', /privacy\.html$/.test(opened||''), opened);

  // deleting the account must reach the mirror too
  const wiped = await pg.evaluate(async()=>{
    accountWipeLocal();
    await new Promise(r=>setTimeout(r,1000));
    return { local:localStorage.getItem('codecraft_save_v1'),
             native:Capacitor.__store['codecraft_save_v1'] };
  });
  ck('deleting the account clears the native mirror too',
     wiped.local===null && wiped.native===undefined, wiped);
  await ctx.close();

  // ================================= the save survives an evicted localStorage
  ctx = await b.newContext({ viewport:{width:420,height:940} });
  const seeded = JSON.stringify({v:2,coins:4242,player:{level:9,xp:77,quests:[],projects:{},projPrograms:{}}});
  await ctx.addInitScript(bridge({ 'codecraft_age_v1':'y', 'codecraft_save_v1':seeded }));
  pg = await ctx.newPage(); pg.on('pageerror',e=>errs.push(String(e)));
  await pg.goto(APP);                      // localStorage is empty; native storage is not
  await pg.waitForTimeout(2500);           // nativeRestore writes it back, then reloads
  const back = await pg.evaluate(()=>({
    local: localStorage.getItem('codecraft_save_v1'),
    age:   localStorage.getItem('codecraft_age_v1'),
    gate:  document.getElementById('agegate').classList.contains('open')
  }));
  ck('an evicted save is restored from native storage', back.local===seeded, back && {got:(back.local||'').slice(0,40)});
  ck('the age answer is restored too, so the gate is not asked again',
     back.age==='y' && back.gate===false, back);
  await ctx.close();

  // ============================================================ the launch screen
  console.log('▶ the launch screen');
  {
    const ctx2 = await b.newContext({ viewport:{width:420,height:940} });
    await ctx2.addInitScript(bridge());
    /* a session from before the age question existed: the one player who is
       still asked at launch */
    await ctx2.addInitScript(()=>{ try{ localStorage.setItem('codecraft_auth_v1','{"access":"t","refresh":"r","exp":1}'); }catch(_){} });
    const p2 = await ctx2.newPage(); p2.on('pageerror',e=>errs.push(String(e)));
    await p2.goto(APP); await p2.waitForTimeout(700);
    const sp = await p2.evaluate(()=>({
      hides: window.__calls.filter(c=>c.startsWith('splash.hide')).length,
      gate: document.getElementById('agegate').classList.contains('open') }));
    /* It lifts while the age gate is still UP. The gate waits for the child
       to answer, and a child cannot answer a gate behind a launch screen. */
    ck('the launch screen lifts once the first screen has painted, gate and all',
       sp.hides===1 && sp.gate===true, sp);
    await p2.waitForTimeout(4200);
    ck('and only once: the safety timer does not hide it a second time',
       await p2.evaluate(()=>window.__calls.filter(c=>c.startsWith('splash.hide')).length)===1);
    await ctx2.close();
  }
  {
    /* The safety net itself. rAF is frozen so boot's handover can never
       run — standing in for a boot that threw — and the launch screen must
       still lift on the timer rather than sit over a dead app for ever. */
    const ctx3 = await b.newContext({ viewport:{width:420,height:940} });
    await ctx3.addInitScript(bridge());
    await ctx3.addInitScript(`window.requestAnimationFrame=function(){return 0;};`);
    const p3 = await ctx3.newPage();
    await p3.goto(APP); await p3.waitForTimeout(1500);
    const early = await p3.evaluate(()=>window.__calls.filter(c=>c.startsWith('splash.hide')).length);
    await p3.waitForTimeout(3200);
    const late = await p3.evaluate(()=>window.__calls.filter(c=>c.startsWith('splash.hide')).length);
    ck('if boot never hands over, the launch screen still lifts on its own timer',
       early===0 && late===1, {early, late});
    await ctx3.close();
  }

  // ============================================================ haptics
  console.log('▶ one voice for the hand');
  const hctx = await b.newContext({ viewport:{width:420,height:940} });
  await hctx.addInitScript(bridge());
  const hp = await hctx.newPage(); hp.on('pageerror',e=>errs.push(String(e)));
  await hp.goto(APP); await hp.waitForTimeout(900);
  await hp.evaluate(()=>ageSet(true));
  await hp.click('#playBtn').catch(()=>{}); await hp.waitForTimeout(1400);
  await hp.evaluate(()=>{const c=document.querySelector('#ccCele .cc-cta');if(c)c.click();});
  await hp.waitForTimeout(300);
  const feel = await hp.evaluate(()=>{
    window.__calls.length = 0;
    ccFeel('snap'); ccFeel('commit'); ccFeel('success'); ccFeel('error');
    return window.__calls.slice();
  });
  ck('a snap is a light tap on the Taptic Engine', feel[0]==='haptics.impact:{"style":"LIGHT"}', feel);
  ck('a commit is a firmer one', feel[1]==='haptics.impact:{"style":"MEDIUM"}', feel);
  ck('a solve is the success notification', feel[2]==='haptics.notification:{"type":"SUCCESS"}', feel);
  ck('a failed run is the error notification', feel[3]==='haptics.notification:{"type":"ERROR"}', feel);
  /* A key of the code keyboard (v269) comes a few times a second, so it is
     the lightest tick there is: on an iPhone the selection generator, started
     once and kept prepared so it does not lag the finger; on Android a 10ms
     pulse, because the plugin's own selection buzzes for 100ms. */
  const keyFeel = await hp.evaluate(()=>{
    window.__calls.length = 0;
    ccFeel('key'); ccFeel('key'); ccFeel('key');
    const ios = window.__calls.slice();
    const was = Capacitor.getPlatform; Capacitor.getPlatform = () => 'android';
    window.__calls.length = 0; ccFeel('key');
    Capacitor.getPlatform = was;
    return { ios, android: window.__calls.slice() };
  });
  ck('a key is the selection tick on an iPhone, started once and then only ticked',
     keyFeel.ios.map(c=>c.split(':')[0]).join()==='haptics.selectionStart,haptics.selectionChanged,haptics.selectionChanged,haptics.selectionChanged', keyFeel);
  ck('…and a short pulse on Android', keyFeel.android.join()==='haptics.vibrate:{"duration":10}', keyFeel);

  /* The real moments, not the router in isolation: a creator proving
     their level solvable goes through mgSuccess() like every other solve. */
  const solved = await hp.evaluate(async ()=>{
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    navHome(); await wait(200);
    mgEnterCreator(); await wait(400);
    window.__calls.length = 0;
    mgSuccess(); await wait(50);
    const out = window.__calls.filter(c=>c.startsWith('haptics.')).slice();
    mgExit(false);
    return out;
  });
  ck('solving a challenge is felt, once', solved.length===1 &&
     solved[0]==='haptics.notification:{"type":"SUCCESS"}', solved);

  /* The haptic belongs to the operating system's own switch, not to the
     game's Sound toggle — muting the blips must not silence the Taptic
     Engine, which makes no sound. */
  const mutedNative = await hp.evaluate(()=>{
    const was = muted; muted = true;
    window.__calls.length = 0; ccFeel('snap');
    muted = was;
    return window.__calls.filter(c=>c.startsWith('haptics.')).length;
  });
  ck('the game\'s mute does not silence native haptics', mutedNative===1, mutedNative);
  await hctx.close();

  // ======================================================== plain browser
  ctx = await b.newContext({ viewport:{width:420,height:940} });   // no bridge
  pg = await ctx.newPage(); pg.on('pageerror',e=>errs.push(String(e)));
  const swReqs2=[]; pg.on('request',r=>{ if(/sw\.js/.test(r.url())) swReqs2.push(r.url()); });
  await pg.goto(APP); await pg.waitForTimeout(1200);
  ck('in a plain browser the adapter reports not-native',
     await pg.evaluate(()=>isNative()===false && !document.documentElement.classList.contains('native')));
  ck('in a plain browser mirroring is a silent no-op',
     await pg.evaluate(()=>{ try{ nativeMirror('x','y'); return true; }catch(e){ return 'threw '+e.message; } })===true);
  ck('on the web the version row keeps its Update button',
     await pg.evaluate(()=>{ renderSettings();
       const row=[...document.querySelectorAll('#settingsList .shopitem')]
         .find(d=>/^Version /.test(d.querySelector('.tx b').textContent));
       return !!(row&&row.querySelector('button')&&/Update/.test(row.textContent)); }));
  const web = await pg.evaluate(()=>{
    const got=[]; const had=navigator.vibrate;
    navigator.vibrate = p => { got.push(p); return true; };
    ccFeel('snap'); ccFeel('success');
    const was = muted; muted = true; ccFeel('error'); muted = was;
    navigator.vibrate = had;
    return got;
  });
  /* Android Chrome's vibrate is an audible motor, so on the web it answers
     the game's Sound toggle: two buzzes, and the muted error is silent. */
  ck('in a plain browser feedback falls back to vibrate()',
     web.length===2 && web[0]===8 && Array.isArray(web[1]), web);
  ck('and a muted game does not buzz', web.length===2, web);
  ck('in a plain browser there is no launch screen to lift',
     await pg.evaluate(()=>{ try{ nativeSplashHide(); return true; }catch(e){ return 'threw '+e.message; } })===true);
  await pg.evaluate(()=>ageAsk(()=>{})); await pg.waitForTimeout(200);
  ck('the age question still works with no bridge present',
     await pg.evaluate(()=>document.getElementById('agegate').classList.contains('open')));

  // ============================================================ the committed projects
  console.log('▶ what the native projects say');
  const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const cfg = JSON.parse(rd('capacitor.config.json'));
  ck('the launch screen is told to wait for the game',
     cfg.plugins && cfg.plugins.SplashScreen && cfg.plugins.SplashScreen.launchAutoHide===false,
     cfg.plugins && cfg.plugins.SplashScreen);
  const pkg = JSON.parse(rd('package.json'));
  ck('haptics and the splash screen are real dependencies',
     !!pkg.dependencies['@capacitor/haptics'] && !!pkg.dependencies['@capacitor/splash-screen']);
  /* Registered in both native projects — that is what `cap sync` writes,
     and without it the plugin is in node_modules and nowhere else. */
  ck('both plugins are registered in the Android build',
     /capacitor-haptics/.test(rd('android/capacitor.settings.gradle')) &&
     /capacitor-splash-screen/.test(rd('android/capacitor.settings.gradle')));
  ck('and in the iOS package',
     /CapacitorHaptics/.test(rd('ios/App/CapApp-SPM/Package.swift')) &&
     /CapacitorSplashScreen/.test(rd('ios/App/CapApp-SPM/Package.swift')));
  const plist = rd('ios/App/App/Info.plist');
  const orient = key => {
    const m = new RegExp('<key>'+key.replace(/[~]/g,'\\~')+'</key>\\s*<array>([\\s\\S]*?)</array>').exec(plist);
    return m ? (m[1].match(/UIInterfaceOrientation\w+/g)||[]) : null;
  };
  const phone = orient('UISupportedInterfaceOrientations');
  const pad = orient('UISupportedInterfaceOrientations~ipad');
  ck('on an iPhone the game is portrait and nothing else',
     !!phone && phone.length===1 && phone[0]==='UIInterfaceOrientationPortrait', phone);
  /* An iPad app that does not support all four orientations is rejected
     at upload (ITMS-90474) unless it opts out of multitasking. Portrait on
     the iPad without this key is a build that cannot be submitted. */
  ck('on an iPad it is portrait, and says it needs the full screen',
     !!pad && pad.every(o=>/Portrait/.test(o)) &&
     /<key>UIRequiresFullScreen<\/key>\s*<true\/>/.test(plist), {pad});
  /* HTTPS only, which is exempt — declaring it here is what stops App Store
     Connect asking the export-compliance question on every single upload. */
  ck('the app declares it uses only exempt encryption',
     /<key>ITSAppUsesNonExemptEncryption<\/key>\s*<false\/>/.test(plist));
  /* Required since May 2024 for any app using a "required reason" API.
     @capacitor/preferences writes UserDefaults and ships no manifest, so
     without this the upload comes back with ITMS-91053. It must also be IN
     the build, not just in the folder — hence the Resources phase check. */
  const privPath = 'ios/App/App/PrivacyInfo.xcprivacy';
  const priv = fs.existsSync(path.join(ROOT, privPath)) ? rd(privPath) : '';
  ck('the app ships a privacy manifest',
     /NSPrivacyAccessedAPICategoryUserDefaults/.test(priv) && /<string>CA92\.1<\/string>/.test(priv),
     priv ? 'present, reason missing' : 'missing');
  /* what it declares as collected mirrors the App Store answers
     (docs/store-listing.md): a username is a User ID, and there is no
     email since v250 */
  const kinds = (priv.match(/NSPrivacyCollectedDataType[A-Z][A-Za-z]+(?=<)/g) || []);
  ck('it declares the username as a User ID and no email address',
     kinds.includes('NSPrivacyCollectedDataTypeUserID') &&
     !kinds.includes('NSPrivacyCollectedDataTypeEmailAddress'), kinds);
  ck('which says the app does not track',
     /<key>NSPrivacyTracking<\/key>\s*<false\/>/.test(priv));
  const pbx = rd('ios/App/App.xcodeproj/project.pbxproj');
  const resPhase = (pbx.match(/isa = PBXResourcesBuildPhase;[\s\S]*?\);/) || [''])[0];
  ck('and it is in the build, not just in the folder',
     /PrivacyInfo\.xcprivacy in Resources/.test(resPhase));
  ck('on Android the activity is locked to portrait',
     /android:screenOrientation="portrait"/.test(rd('android/app/src/main/AndroidManifest.xml')));

  console.log('  pageerrors:', errs.length?errs.slice(0,3).join(' | '):'none');
  ck('no uncaught exceptions', errs.length===0);
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close();
  process.exit(fail?1:0);
})();
