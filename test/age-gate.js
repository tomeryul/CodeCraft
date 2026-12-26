/* The age question — drives the real screens in a real browser.
   It is asked where an answer changes something (signing in, Publish, the
   Community's door) and nowhere else; until it is answered nothing goes to
   the server; and the answer is kept, not the date.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/age-gate.js */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
/* Paths are derived from this file's own location, and the browser is only
   pinned when the sandbox's bundled Chromium is present — on a CI runner
   Playwright resolves its own. Hardcoding either made these suites pass
   here and fail everywhere else. */
const ROOT = path.join(__dirname, '..');
const CHROME = process.env.CHROME_PATH || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const LAUNCH = fs.existsSync(CHROME) ? { executablePath: CHROME } : {};
const APP = 'file://' + path.join(ROOT, 'index.html');

const OUT = process.env.SHOT_DIR || '/tmp/';
let pass=0, fail=0;
const ck=(n,ok,d)=>{ok?pass++:fail++; console.log((ok?'  ✅ ':'  ❌ ')+n+(ok?'':' — '+JSON.stringify(d)));};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const thisYear = new Date().getFullYear();

(async () => {
  const b = await chromium.launch(LAUNCH);
  const errs=[];

  /* a page of its own, with the server answered from here and every request
     to it written down */
  async function open(opts){
    opts=opts||{};
    const ctx = await b.newContext({ viewport:{width:390,height:844}, hasTouch:true, isMobile:true, locale:opts.he?'he-IL':'en-US' });
    const pg = await ctx.newPage(); pg.sent=[];
    await ctx.route(/supabase\.co/, r=>{ pg.sent.push(r.request().url()); r.fulfill({status:200,contentType:'application/json',body:'[]'}); });
    pg.on('pageerror',e=>errs.push(String(e))); pg.on('dialog',d=>d.dismiss());
    if(opts.init) await ctx.addInitScript(opts.init);
    await pg.goto(APP); await wait(1200);
    return pg;
  }
  const gate = pg => pg.evaluate(()=>{const g=$('agegate');return g.classList.contains('open')&&getComputedStyle(g).display!=='none';});
  async function answer(pg, age){
    await pg.selectOption('#ageMonth','6');
    await pg.selectOption('#ageYear', String(thisYear-age));
    await pg.tap('#ageGo'); await wait(500);
  }
  /* a player who has graduated and built the whole village: every mode is open,
     and what a town like that is told once it has been told (on a slow machine
     that card came up over the next tap) */
  const grown = pg => pg.evaluate(()=>{
    if(mgState)mgExit(false); navHome(); tutSet(0);
    TUTS.slice(0,ACADEMY_CORE).forEach(t=>player.academy[t.id]=1);
    totals.collected=50; totals.earned=900; player.village={open:1,n:6,got:{},free:1}; player.jobs={hi:1}; player.deep={g:1,o:1,i:1}; player.chase={v:1,i:1}; villageSync();
  });
  const toDesign = pg => pg.evaluate(()=>{
    navHome(); mgEnterCreator();
    const p=mgState.proj; p.cells=[[3,3]]; p.start={x:2,y:3,dir:0}; mgState.robot={x:2,y:3,dir:0};
    mgState.solved=true; mgCreatorUI(); setTab('design');
  });
  const community = pg => pg.evaluate(()=>{
    const t=[...document.querySelectorAll('#hub .hub-tile')].find(x=>/Community|קהילה/.test(x.textContent));
    if(!t)return false; t.id='commTile'; t.scrollIntoView({block:'center'}); return true;
  });

  // ---------------------------------------------------------------- the first screen
  console.log('▶ the first screen asks nothing');
  let pg = await open();
  ck('a first-time player meets ▶ Play, not a form', !(await gate(pg)) && await pg.isVisible('#playBtn'));
  ck('and nothing there says what is closed to anybody', await pg.evaluate(()=>!document.querySelector('#splash .agenote')));
  ck('the privacy policy is on it', await pg.isVisible('#splashAuth .sp-priv a'));
  await pg.screenshot({path:OUT+'age-1-first.png'});
  await pg.tap('#playBtn'); await wait(2200);
  ck('one tap and the first lesson is open, still with nothing asked',
     await pg.evaluate(()=>!!mgState&&mgState.proj.id==='t_move') && !(await gate(pg)));
  ck('nobody was asked, so nothing is stored about it',
     await pg.evaluate(()=>localStorage.getItem('codecraft_age_v1'))===null);

  // ---------------------------------------------------------------- where it is asked
  console.log('▶ signing in asks, once');
  await grown(pg);
  await pg.evaluate(()=>hubPage('account')); await wait(600);
  ck('the account page offers to sign in', await pg.isVisible('.authtoggle'));
  await pg.tap('.authtoggle'); await wait(400);
  ck('and a tap on it asks', await gate(pg));
  ck('it asks WHEN you were born, not whether you are old enough',
     await pg.evaluate(()=>{
       const t=document.querySelector('#agegate h2').textContent+' '+document.querySelector('.age-sub').textContent;
       return /when were you born/i.test(t) && !/\b13\b|older than|over \d|older/i.test(t);
     }));
  ck('Continue is disabled until both fields are set', await pg.evaluate(()=>{
    const a=$('ageGo').disabled; $('ageMonth').value='6'; $('ageMonth').dispatchEvent(new Event('change'));
    const c=$('ageGo').disabled; return a&&c; }));
  await pg.screenshot({path:OUT+'age-2-ask.png'});
  const shut = () => pg.evaluate(()=>({gate:$('agegate').classList.contains('open'), kept:localStorage.getItem('codecraft_age_v1'),
    form:$('authBox').classList.contains('open'), page:$('projects').classList.contains('open')}));
  const leaves = async (name, how) => {
    if(!(await gate(pg))){ await pg.tap('.authtoggle'); await wait(350); }
    await how(); await wait(300);
    const s=await shut(); ck(name+' leaves it unanswered, and the form stays shut', !s.gate && s.kept===null && !s.form && s.page, s);
  };
  await leaves('✕', ()=>pg.tap('#ageX'));
  await leaves('Escape', ()=>pg.keyboard.press('Escape'));
  await leaves('Back', ()=>pg.evaluate(()=>nativeBack()));
  await leaves('a tap beside it', ()=>pg.touchscreen.tap(20,120));
  ck('nothing went to the server before an answer', pg.sent.length===0, pg.sent);

  // ---------------------------------------------------------------- under the cutoff
  console.log('▶ a nine-year-old');
  await pg.tap('.authtoggle'); await wait(350);
  await answer(pg,9);
  ck('the question closes once answered', !(await gate(pg)));
  ck('only a yes/no is stored — never the date',
     await pg.evaluate(by=>{
       // the answer key holds one character, and the birth year entered above
       // appears nowhere on the device
       const age=localStorage.getItem('codecraft_age_v1');
       // (but for the map, whose tiles go by number: in one new world out of nine
       // a tree stands on tile 2017, and it was taken for the year 2017)
       const kept=k=>{ const v=localStorage.getItem(k); if(k!==SAVE_KEY)return v;
         const w=JSON.parse(v); delete w.objects; return JSON.stringify(w); };
       const all=Object.keys(localStorage).map(k=>k+'='+kept(k)).join('|');
       // (as a number of its own: a moment or a world's seed can have the same
       // four digits in the middle of its thirteen, and one day did)
       return age==='n' && !new RegExp('(^|[^0-9.])'+by+'([^0-9]|$)').test(all);
     }, thisYear-9), await pg.evaluate(()=>localStorage.getItem('codecraft_age_v1')));
  ck('the account page says it plainly instead of showing a locked door',
     await pg.evaluate(()=>!!document.querySelector('#authBox .agenote') && !$('authUser') && !document.querySelector('.authtoggle')));
  await pg.screenshot({path:OUT+'age-3-under.png'});
  const gated = await pg.evaluate(()=>{
    navHome(); hubOpen('play');
    const tile=[...document.querySelectorAll('#hub .hub-tile')].some(x=>/Community/.test(x.textContent));
    hubPage('community'); const page=$('projects').classList.contains('open');
    navHome(); $('projects').classList.add('open'); renderProjects();
    const list=!!$('ccList');
    navHome(); mgEnterCreator(); const p=mgState.proj; p.cells=[[3,3]]; mgState.solved=true; mgCreatorUI();
    const pub=getComputedStyle($('mgPublish')).display!=='none'&&$('mgPublish').style.display!=='none';
    let threw=null; try{ publishChallenge(); }catch(e){ threw=e.message; }
    mgExit(false); navHome();
    return {tile,page,list,pub,threw};
  });
  ck('the Community is not on the menu, and no other door opens it', !gated.tile && !gated.page && !gated.list, gated);
  ck('there is no Publish, and publishChallenge refuses even if called directly', !gated.pub && gated.threw===null, gated);
  ck('still nothing went to the server', pg.sent.length===0, pg.sent);
  // it is not asked again, and cannot be re-rolled by wiping the save
  await pg.evaluate(()=>{ saveOff=true; localStorage.removeItem(SAVE_KEY); });
  await pg.reload(); await wait(1200);
  await pg.tap('#playBtn'); await wait(2000); await grown(pg);
  await pg.evaluate(()=>hubPage('account')); await wait(500);
  ck('it is never asked twice, and clearing the save does not re-roll it',
     !(await gate(pg)) && await pg.evaluate(()=>localStorage.getItem('codecraft_age_v1')==='n' && !!document.querySelector('#authBox .agenote')));
  await pg.context().close();

  // ---------------------------------------------------------------- over the cutoff
  console.log('▶ old enough');
  pg = await open(); await pg.tap('#playBtn'); await wait(2000); await grown(pg);
  await pg.evaluate(()=>hubPage('account')); await wait(500);
  await pg.tap('.authtoggle'); await wait(350); await answer(pg,30);
  ck('the form opens by itself after the answer', await pg.isVisible('#authUser') && await pg.isVisible('#authPass'));
  ck('the stored answer is yes', await pg.evaluate(()=>localStorage.getItem('codecraft_age_v1')==='y'));
  await pg.tap('.authtoggle'); await wait(200); await pg.tap('.authtoggle'); await wait(200);
  ck('and it is not asked again', !(await gate(pg)) && await pg.isVisible('#authUser'));
  await pg.context().close();

  console.log('▶ the Community\'s door');
  pg = await open(); await pg.tap('#playBtn'); await wait(2000); await grown(pg);
  await pg.evaluate(()=>hubOpen('play')); await wait(500);
  ck('a player who was never asked sees it on the menu', await community(pg));
  await pg.tap('#commTile'); await wait(450);
  ck('and is asked at the door, with nothing fetched yet', await gate(pg) && pg.sent.length===0, pg.sent);
  await pg.tap('#ageX'); await wait(300);
  ck('leaving it leaves the menu as it was', await pg.evaluate(()=>$('hub').classList.contains('open')&&!$('projects').classList.contains('open')));
  await pg.tap('#commTile'); await wait(450); await answer(pg,30); await wait(400);
  ck('a yes opens the page and reads the list', await pg.evaluate(()=>$('projects').classList.contains('open')&&$('projects').dataset.page==='community'&&!!$('ccList'))
     && pg.sent.some(u=>/challenges/.test(u)), pg.sent);
  await pg.context().close();
  pg = await open(); await pg.tap('#playBtn'); await wait(2000); await grown(pg);
  await pg.evaluate(()=>hubOpen('play')); await wait(500); await community(pg);
  await pg.tap('#commTile'); await wait(450); await answer(pg,9); await wait(300);
  const said = await pg.evaluate(()=>({hub:$('hub').classList.contains('open'), page:$('projects').classList.contains('open'),
    tile:[...document.querySelectorAll('#hub .hub-tile')].some(x=>/Community/.test(x.textContent)),
    say:[...document.querySelectorAll('.toast')].map(t=>t.textContent).join('|')}));
  ck('a no says so in a line, and the tile is gone', said.hub && !said.page && !said.tile && /older/.test(said.say) && pg.sent.length===0, said);

  console.log('▶ Publish');
  await pg.evaluate(()=>{ ageBracket=null; localStorage.removeItem('codecraft_age_v1'); document.querySelectorAll('.toast').forEach(t=>t.remove()); });
  await toDesign(pg); await wait(500);
  ck('a player who was never asked has the button', await pg.isVisible('#mgPublish'));
  await pg.evaluate(()=>$('mgPublish').scrollIntoView({block:'center'})); await wait(200);
  const top0 = await pg.evaluate(()=>$('designTab').scrollTop);
  await pg.tap('#mgPublish'); await wait(400);
  ck('and is asked by it', await gate(pg));
  await answer(pg,9);
  const P = await pg.evaluate(()=>({pub:$('mgPublish').style.display, ready:$('dsReady').textContent, top:$('designTab').scrollTop,
    say:[...document.querySelectorAll('.toast')].map(t=>t.textContent).join('|')}));
  ck('a no takes the button away and points at 📤 Send instead', P.pub==='none' && /Send it to a friend/.test(P.ready) && !/Publish/.test(P.ready) && /older/.test(P.say), P);
  ck('and the page stays where it was', top0>300 && P.top>top0-120, {top0,now:P.top});
  await pg.evaluate(()=>{ ageBracket=null; localStorage.removeItem('codecraft_age_v1'); mgCreatorUI(); document.querySelectorAll('.toast').forEach(t=>t.remove()); });
  await pg.evaluate(()=>$('mgPublish').scrollIntoView({block:'center'})); await wait(200);
  await pg.tap('#mgPublish'); await wait(400); await answer(pg,30);
  ck('a yes goes on to signing in', /Log in first/.test(await pg.evaluate(()=>[...document.querySelectorAll('.toast')].map(t=>t.textContent).join('|'))));
  ck('and nothing was published by any of it', pg.sent.length===0, pg.sent);
  await pg.context().close();

  // ---------------------------------------------------------------- a session from before
  console.log('▶ signed in, and never asked');
  const session = "try{localStorage.setItem('codecraft_auth_v1',JSON.stringify({email:'x@y.z',uid:'u1',access:'t',refresh:'r',exp:Date.now()-1000}))}catch(_){}";
  pg = await open({init:session});
  ck('is asked at launch, before anything goes to the server', await gate(pg) && pg.sent.length===0, pg.sent);
  await pg.keyboard.press('Escape'); await pg.touchscreen.tap(10,300); await wait(200);
  ck('and there it is a gate: no ✕, and neither Escape, Back nor a tap beside it is a way round',
     await gate(pg) && !(await pg.isVisible('#ageX')) && await pg.evaluate(()=>nativeBack()&&$('agegate').classList.contains('open')));
  await answer(pg,9);
  ck('answering under the cutoff logs the account out', await pg.evaluate(()=>sbUser===null&&localStorage.getItem('codecraft_auth_v1')===null) && pg.sent.length===0, pg.sent);
  await pg.context().close();
  pg = await open(); await pg.tap('#playBtn'); await wait(2000);
  await pg.evaluate(()=>{ sbUser={email:'x@y.z',uid:'u1',access:'t',refresh:'r',exp:Date.now()+3600000}; saveOwner='u1'; saveNow(); ageAsk(()=>{}); });
  await wait(400); await answer(pg,9); await wait(300);
  ck('and so in the game, with a world waiting to go up: none of it goes', await pg.evaluate(()=>sbUser===null) && pg.sent.length===0, pg.sent);
  await pg.context().close();

  // The whole single-player game must be identical either way, so measure it
  // the same way on both sides of the cutoff and compare, rather than guessing
  // what a brand-new player's palette should contain (they start in the
  // Academy, which deliberately restricts it to the current lesson).
  console.log('▶ the game is the same game');
  const solo = async ok => {
    const p = await open(); if(ok!==null)await p.evaluate(v=>ageSet(v),ok);
    await p.tap('#playBtn'); await wait(2000);
    const r = await p.evaluate(()=>{
      document.getElementById('editor').classList.add('open','max'); setTab('blocks'); renderPalette();
      return { blocks:document.querySelectorAll('#palette .pblk').length,
               tabs:[...document.querySelectorAll('.rtab')].length,
               world:objects.size>0, robot:!!R(),
               academy:typeof academyComplete==='function' };
    });
    if(ok===false){
      const kicked = await p.evaluate(async ()=>{
        saveNow();   // make sure a local save exists, rather than racing the autosave
        sbUser={email:"x@y.z",uid:"u1",access:"t",refresh:"r",exp:Date.now()+3600000};
        localStorage.setItem(SB_AUTH_KEY,'{"x":1}');
        await sbLogout();
        return { user:sbUser, stored:localStorage.getItem(SB_AUTH_KEY), save:!!localStorage.getItem(SAVE_KEY) };
      });
      ck('logging out leaves the progress on the device alone', kicked.user===null && kicked.stored===null && kicked.save===true, kicked);
    }
    await p.context().close(); return r;
  };
  const kid=await solo(false), adult=await solo(true), nobody=await solo(null);
  ck('the world and the robot are there below the cutoff', kid.world && kid.robot, kid);
  ck('the single-player game is byte-for-byte the same on both sides of the cutoff, and before the question',
     JSON.stringify(kid)===JSON.stringify(adult) && JSON.stringify(kid)===JSON.stringify(nobody), {kid,adult,nobody});

  // ------------------------------------------------------- the boundary itself
  // Read on a fixed mid-year day. On the real clock December has no month
  // "later this year", so the check went red every December.
  pg = await open({he:true});
  const edge = await pg.evaluate(()=>{
    const Real=Date, fixed=new Real(2030,5,15).getTime();   // 15 June 2030
    globalThis.Date=class extends Real{
      constructor(...a){ if(a.length) super(...a); else super(fixed); }
      static now(){ return fixed; }
    };
    try{
      const y=2030, mo=6;
      return { exactlyToday: ageFrom(mo, y-13),    // turns 13 this month
               monthEarly:   ageFrom(mo+1, y-13),  // birthday not yet reached
               dayAfter:     ageFrom(mo, y-14) };
    }finally{ globalThis.Date=Real; }
  });
  ck('someone who turns 13 this month counts as 13', edge.exactlyToday===13, edge);
  ck('a birthday later this year has not happened yet', edge.monthEarly===12, edge);
  ck('a fourteen-year-old reads as 14', edge.dayAfter===14, edge);

  console.log('▶ in Hebrew');
  await pg.tap('#playBtn'); await wait(2000); await grown(pg);
  await pg.evaluate(()=>hubPage('account')); await wait(600); await pg.tap('.authtoggle'); await wait(500);
  const H = await pg.evaluate(()=>({h:document.querySelector('#agegate h2').textContent, all:document.querySelector('.age-card').innerText,
    x:$('ageX').getAttribute('aria-label')}));
  ck('the question is asked in Hebrew', /נולדת/.test(H.h) && !/[A-Za-z]{3}/.test(H.all) && !/[A-Za-z]/.test(H.x), H);
  await pg.screenshot({path:OUT+'age-4-he.png'});
  await pg.context().close();

  console.log('  pageerrors:', errs.length?errs.slice(0,3).join(' | '):'none');
  ck('no uncaught exceptions', errs.length===0);
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close();
  process.exit(fail?1:0);
})();
