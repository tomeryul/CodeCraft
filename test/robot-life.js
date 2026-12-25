/* Three things the owner saw in one evening with four robots (v261):
   a robot looking for iron that stood still while the iron lay on the far
   side of the map; a map covered in logs that nobody could pick up, and
   no trees left; and a robot asleep on its feet while it walked away, its
   swings out of step with what they did.
   One cause for the first two: 🚶 Walk To looked 14 tiles each way. Past
   that the iron, or the chest back home, did not exist, Walk To was
   blocked, and the Drop that followed put the load down on the grass, a
   log at a time where each tree had stood. A respawn that found a log on
   its tile was thrown away, so every log took a tree with it.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/robot-life.js */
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

(async () => {
  const b = await chromium.launch(LAUNCH);
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(APP); await wait(1100);
  await pg.evaluate(() => ageSet(true)); await wait(400);
  await pg.evaluate(() => $('playBtn').click()); await wait(1600);
  await pg.evaluate(() => {
    document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false);
    player.fresh = false;
    for (const r of robots) stopRobot(r);
  });

  /* a flat open field over the whole map, and a helper to stand a robot */
  const field = `
    objects=new Map(); claims=new Map(); radio={}; respawnQ.length=0;
    for(let i=0;i<W*H;i++)terrain[i]=T_GRASS;
    const r=robots[0]; stopRobot(r); r.kind='robo'; r.energy=100; r.anim=null;
    for(const k in r.inv)r.inv[k]=0;
    const at=(x,y,d)=>{r.x=x;r.y=y;r.rx=x;r.ry=y;r.dir=d==null?1:d;r.path=null;r.faceAfter=null;r.blocked=false;};
  `;

  console.log('▶ Walk To reaches what is anywhere on the map');
  const F = await pg.evaluate(`(()=>{ ${field}
    const o={};
    at(4,4); r.running=true; r.frames=[];
    terrain[key(70,72)]=T_ROCKY; objects.set(key(70,72),{type:'iron'});
    doAction(r,{t:'goNear',opt:'iron'});
    o.far=!r.blocked&&!!r.path&&r.path.length>100;
    for(let i=0;i<400&&r.path&&r.path.length;i++)tickRobot(r);
    o.arrived=Math.abs(r.x-70)+Math.abs(r.y-72)===1;
    o.facing=evalCond(r,'ironAhead'); r.running=false; r.frames=null;
    /* the chest back home, from the far corner */
    objects.set(key(6,6),{type:'chest'}); at(76,2);
    doAction(r,{t:'goNear',opt:'chest'});
    o.chest=!r.blocked&&!!r.path&&r.path.length>60;
    /* the nearest on foot, not as the crow flies: a tree three tiles away
       behind a long wall, and one six away in the open */
    objects=new Map(); at(30,30);
    objects.set(key(33,30),{type:'tree',stage:2});
    for(let y=10;y<=50;y++)objects.set(key(32,y),{type:'decor',deco:'wall',em:'x'});
    objects.set(key(24,30),{type:'tree',stage:2});
    doAction(r,{t:'goNear',opt:'tree'});
    o.onFoot=!!r.path&&r.path.length===5&&r.faceAfter&&r.faceAfter.x===24;
    /* walled in on every side: there is none it can reach, so it is blocked */
    objects=new Map(); at(30,30);
    objects.set(key(60,60),{type:'iron'});
    for(const d of [[1,0],[-1,0],[0,1],[0,-1]])objects.set(key(60+d[0],60+d[1]),{type:'rock'});
    doAction(r,{t:'goNear',opt:'iron'});
    o.walled=r.blocked===true&&!r.path;
    /* next to one already: it turns to it and does not walk */
    objects=new Map(); at(30,30,0); objects.set(key(31,30),{type:'tree',stage:2});
    doAction(r,{t:'goNear',opt:'tree'});
    o.adjacent=!r.path&&r.dir===1&&!r.blocked;
    /* Face Nearest turns to one far away too */
    objects=new Map(); at(5,40,0); objects.set(key(75,40),{type:'crystal'});
    doAction(r,{t:'faceNearest',opt:'crystal'});
    o.faceFar=r.dir===1&&!r.blocked;
    return JSON.stringify(o); })()`).then(JSON.parse);
  ck('iron 130 tiles away on foot: Walk To finds a path to it', F.far, F);
  ck('...arrives next to it, facing it', F.arrived && F.facing, F);
  ck('the chest back home is found from the far corner of the map', F.chest, F);
  ck('the nearest is the nearest on foot, not past a wall', F.onFoot, F);
  ck('one that cannot be reached is not walked to: blocked', F.walled, F);
  ck('one next to it already is faced, not walked to', F.adjacent, F);
  ck('Face Nearest turns to one far away', F.faceFar, F);

  console.log('▶ a way that closes while it is walked');
  const G = await pg.evaluate(`(()=>{ ${field}
    const o={};
    const go=(b,n)=>{ r.running=true; r.frames=[]; r.anim=null; doAction(r,b); for(let i=0;i<n;i++)tickRobot(r); };
    const rest=()=>{ let i=0; while(i<300&&r.path&&r.path.length){ tickRobot(r); i++; } r.running=false; r.frames=null; return i; };
    /* a rock grows back on the next tile of the way to a tree */
    at(20,20); objects.set(key(31,20),{type:'tree',stage:2});
    go({t:'goNear',opt:'tree'},3); o.on=r.x===23&&r.y===20;
    objects.set(key(24,20),{type:'rock'}); o.steps=rest();
    o.round=evalCond(r,'treeAhead')&&!r.blocked&&(!r.anim||r.anim.type!=='bump');
    /* what grew back is what it was looking for: that is the nearest now */
    objects=new Map(); at(20,30); objects.set(key(31,30),{type:'rock'});
    go({t:'goNear',opt:'rock'},3); objects.set(key(24,30),{type:'rock'}); o.nearSteps=rest();
    o.nearer=r.x===23&&evalCond(r,'rockAhead')&&!r.blocked&&!r.path;
    /* a wall goes up on the way home, and on the way to a pinned spot */
    objects=new Map(); at(homePos.x-12,homePos.y); objects.set(key(homePos.x,homePos.y),{type:'home'});
    go({t:'goHome'},4); for(let y=-3;y<=3;y++)objects.set(key(homePos.x-6,homePos.y+y),{type:'decor',deco:'wall',em:'x'}); rest();
    o.home=Math.abs(r.x-homePos.x)+Math.abs(r.y-homePos.y)===1&&!r.blocked;
    objects=new Map(); at(20,40); radio={}; radioPost('tree',30,40,0);
    go({t:'goTo',opt:'tree'},2); objects.set(key(23,40),{type:'rock'}); rest();
    o.pin=Math.abs(r.x-30)+Math.abs(r.y-40)===1&&!r.blocked;
    /* shut in on every side: only then is it blocked */
    objects=new Map(); at(20,50); objects.set(key(31,50),{type:'tree',stage:2});
    go({t:'goNear',opt:'tree'},3); for(const d of [[1,0],[-1,0],[0,1],[0,-1]])objects.set(key(23+d[0],50+d[1]),{type:'iron'});
    tickRobot(r); o.shut=r.x===23&&r.blocked===true&&!r.path&&r.anim&&r.anim.type==='bump'; r.running=false; r.frames=null;
    return JSON.stringify(o); })()`).then(JSON.parse);
  ck('a rock that grew back on its way is walked round, and it gets there', G.on && G.round && G.steps === 9, G);
  ck('...or is the one it takes, when a rock is what it was looking for', G.nearer && G.nearSteps === 1, G);
  ck('the way home and the way to a pinned spot go round too', G.home && G.pin, G);
  ck('shut in on every side, it is blocked, and bumps', G.shut, G);

  console.log('▶ the owner\'s mining program, iron on one side, the chest on the other');
  const P = await pg.evaluate(`(()=>{ ${field}
    const o={};
    objects.set(key(5,40),{type:'chest'});
    for(const y of [38,40,42])objects.set(key(74,y),{type:'iron'});
    at(72,39); r.inv.iron=r.cap-2;                       // by the iron, the bag nearly full
    /* forever: if not bag full { walk to iron; while iron ahead: mine }
                else if bag full { walk to chest; drop } */
    r.program=[{t:'forever',uid:1,body:[
      {t:'if',uid:2,cond:'!bagFull',body:[
        {t:'goNear',uid:3,opt:'iron'},
        {t:'whileLoop',uid:4,cond:'ironAhead',body:[{t:'mine',uid:5}]}],
      els:[{t:'if',uid:6,cond:'bagFull',body:[{t:'goNear',uid:7,opt:'chest'},{t:'drop',uid:8}],els:[]}]}]}];
    const iron0=stash.iron||0;
    startRobot(r);
    for(let i=0;i<10000;i++){r.energy=100;worldStep(24,true);}
    stopRobot(r);
    o.banked=(stash.iron||0)-iron0; o.cap=r.cap;
    o.onGrass=[...objects.values()].filter(x=>x.type==='item').length;
    return JSON.stringify(o); })()`).then(JSON.parse);
  ck('it carries its full bag across the map to the chest', P.banked >= P.cap, P);
  ck('...and puts nothing down on the grass', P.onGrass === 0, P);

  console.log('▶ what is put down on the grass is gone after a while');
  const D = await pg.evaluate(`(()=>{ ${field}
    const o={};
    at(20,20,1); r.inv.wood=3;
    doAction(r,{t:'drop'});
    const it=objects.get(key(21,20));
    o.down=!!it&&it.type==='item'&&it.until>now;
    o.life=it&&Math.round((it.until-now)/1000);
    /* a tree that was felled here is waiting to come back */
    respawnQ.push({at:now+1000,x:21,y:20,type:'tree'});
    for(let i=0;i<200;i++)worldStep(24,true);            // ~5s: the respawn is due
    o.treeWaits=objects.get(key(21,20)).type==='item'&&respawnQ.some(e=>e.x===21&&e.y===20);
    for(let i=0;i<2700;i++)worldStep(24,true);           // past ITEM_LIFE_MS
    const now2=objects.get(key(21,20));
    o.gone=!now2||now2.type!=='item';
    for(let i=0;i<300;i++)worldStep(24,true);
    const t=objects.get(key(21,20));
    o.treeBack=!!t&&t.type==='tree';
    /* a second one dropped on the pile starts its clock again */
    objects.delete(key(21,20)); r.inv.wood=2;
    doAction(r,{t:'drop'}); const p=objects.get(key(21,20)); const u0=p.until;
    for(let i=0;i<100;i++)worldStep(24,true);
    doAction(r,{t:'drop'}); o.stack=p.n===2&&p.until>u0;
    return JSON.stringify(o); })()`).then(JSON.parse);
  ck('a Drop on bare grass lies there for a minute', D.down && D.life === 60, D);
  ck('a tree due back on that tile waits for it, rather than being lost', D.treeWaits, D);
  ck('after a minute it is gone', D.gone, D);
  ck('...and the tree comes back where it stood', D.treeBack, D);
  ck('one more on the pile starts its minute again', D.stack, D);

  console.log('▶ a save keeps the clock, and a map that lost its trees gets them back');
  const S = await pg.evaluate(`(()=>{
    const o={};
    for(const r of robots)stopRobot(r);
    buildTerrain(); genObjects(); respawnQ.length=0;
    const base=baseObjects();
    const trees=[...base].filter(([k,v])=>v.type==='tree').slice(0,40).map(([k])=>k);
    /* what the owner's map looked like: a log where each tree stood, its
       respawn long gone, one item from a save older than the clock */
    for(const k of trees)objects.set(k,{type:'item',item:'wood',n:1});
    const k0=trees[0];
    const fresh=key(homePos.x+5,homePos.y-5); objects.delete(fresh);
    objects.set(fresh,{type:'item',item:'stone',n:1,until:now+20000});
    const d=buildSave();
    const row=d.objects.find(e=>e[0]===saveKey(homePos.x+5,homePos.y-5));
    o.savedAsLeft=row&&row[1].goneIn>19000&&row[1].goneIn<=20000&&row[1].until===undefined;
    d.savedAt=Date.now()-5000;                           // closed five seconds ago
    applySave(d);
    const f=objects.get(fresh);
    o.kept=!!f&&Math.round((f.until-now)/1000)===15;
    const old=objects.get(k0);
    o.oldGetsMinute=!!old&&Math.round((old.until-now)/1000)===60;
    o.healed=trees.every(k=>respawnQ.some(e=>key(e.x,e.y)===k&&e.type==='tree'));
    /* a world with nothing missing gets nothing queued */
    genObjects(); respawnQ.length=0; worldTidy();
    o.quiet=respawnQ.length===0;
    /* a chest standing on a tree's spot keeps its spot */
    const kc=trees[1]; objects.set(kc,{type:'chest'}); respawnQ.length=0; worldTidy();
    o.chestStays=!respawnQ.some(e=>key(e.x,e.y)===kc);
    return JSON.stringify(o); })()`).then(JSON.parse);
  ck('an item\'s clock is saved as the time it has left', S.savedAsLeft, S);
  ck('...and loads with the time it was away taken off', S.kept, S);
  ck('an item from a save older than the clock gets its minute from now', S.oldGetsMinute, S);
  ck('every tree lost under a log is on its way back after a load', S.healed, S);
  ck('a world with nothing missing has nothing added', S.quiet, S);
  ck('something built on a tree\'s spot keeps its place', S.chestStays, S);

  console.log('▶ a nap lasts as long as the robot is asleep');
  const R = await pg.evaluate(`(()=>{ ${field}
    const o={};
    at(20,20,1);
    const step=robotStepMs(r);
    doAction(r,{t:'rest',n:2});
    o.ticks=r.wait+1; o.want=2*REST_TICKS;
    o.clip=r.anim&&r.anim.type==='rest'&&Math.abs(animMs('rest',step,r,r.anim)-step*2*REST_TICKS*.97)<1;
    o.fits=r.anim&&r.anim.ms<=step*2*REST_TICKS;
    /* run it: the clip is over before the first step of the walk after it */
    objects.set(key(26,20),{type:'tree',stage:2}); r.anim=null; r.nextAct=0;
    r.program=[{t:'rest',uid:1,n:1},{t:'goNear',uid:2,opt:'tree'}];
    startRobot(r);
    let t=0, a=null, walked=null;
    for(let i=0;i<400&&walked==null;i++){
      worldStep(10,true); t+=10;
      if(r.anim&&r.anim.type==='rest'&&!a)a={t,ms:r.anim.ms};
      if(r.x!==20&&walked==null)walked=t;
    }
    stopRobot(r);
    o.asleepUntil=a&&a.t+a.ms; o.walkedAt=walked;
    o.endsFirst=!!a&&walked!=null&&a.t+a.ms<=walked;
    return JSON.stringify(o); })()`).then(JSON.parse);
  ck('Rest 2 is ' + R.want + ' ticks long', R.ticks === R.want, R);
  ck('...and its clip is exactly that long', R.clip && R.fits, R);
  ck('the robot is awake before it takes the first step after a rest', R.endsFirst, R);

  const M = await pg.evaluate(`(()=>{ ${field}
    const o={};
    at(20,20,1); r.anim={type:'rest',t0:performance.now(),ms:5000};
    r.x=21;                                              // the walk has begun
    draw(performance.now());
    o.restEnds=r.anim===null;
    at(20,20,1); robotKeep(r,'cheer',1600); r.x=21; draw(performance.now());
    o.cheerRides=!!r.anim&&r.anim.type==='cheer';
    at(20,20,1); r.anim=null;
    return JSON.stringify(o); })()`).then(JSON.parse);
  ck('a robot that sets off walking is not still playing its nap', M.restEnds, M);
  ck('...while a kept moment (a cheer) rides on top of the walk', M.cheerRides, M);

  console.log('▶ what a swing looks like lands when the tool does');
  const C = await pg.evaluate(`(async()=>{ ${field}
    const o={}, sleep=ms=>new Promise(f=>setTimeout(f,ms));
    at(20,20,1);
    objects.set(key(21,20),{type:'tree',stage:2,hp:2});
    pops.length=0; parts.length=0; fxDue.length=0;       // what the parts before this one still had in the air
    doAction(r,{t:'chop'});
    const due=contactIn(r);
    o.due=Math.round(due);
    o.notYet=parts.length===0&&!r.pop;
    await sleep(due+80);
    o.landed=parts.length>0;
    o.quiet=pops.length===0;                             // a swing that gave nothing yet says nothing
    /* the last hit: off the map at once, still drawn until the axe lands */
    await sleep(700);
    pops.length=0; const p1=0, wood=r.inv.wood;
    doAction(r,{t:'chop'});
    o.taken=!objects.has(key(21,20))&&r.inv.wood===wood+1;
    o.ghost=nodeGhosts.has(key(21,20));
    o.noPopYet=pops.length===p1;
    await sleep(contactIn(r)+GHOST_FADE+200);
    o.ghostGone=!nodeGhosts.has(key(21,20))&&pops.length>p1;
    /* the contact is where the clip says: chop's hit, a fraction of its length */
    const clip=CC_RIG.anim.chop.ev.find(e=>e[1]==='hit')[0];
    o.atHit=Math.abs(due-animMs('chop',robotStepMs(r),r)*clip)<40;
    /* inside a night nothing waits: it is all muted and nobody is looking */
    objects.set(key(21,20),{type:'rock',hp:3});
    nightBusy=true; doAction(r,{t:'mine'}); o.nightNow=fxDue.length===0; nightBusy=false;
    /* a Drop on the grass is on the map at once, drawn once the hands let go */
    objects.delete(key(21,20)); r.inv.wood=1;
    doAction(r,{t:'drop'});
    o.dropHidden=objects.has(key(21,20))&&nodeHidden.has(key(21,20));
    return JSON.stringify(o); })()`).then(JSON.parse);
  ck('the chips and the sound of a chop wait for the axe (' + C.due + 'ms)', C.notYet && C.due > 100, C);
  ck('...and come when it lands', C.landed, C);
  ck('...with no picture of the axe over the tree', C.quiet, C);
  ck('the contact is the clip\'s own hit', C.atHit, C);
  ck('the felled tree is in the bag at once, and still drawn until the axe lands', C.taken && C.ghost && C.noPopYet, C);
  ck('...then fades', C.ghostGone, C);
  ck('inside a night nothing waits', C.nightNow, C);
  ck('a log put down appears when the hands let go', C.dropHidden, C);

  /* v291, the owner's phone: a log came up as an emoji, the axe stood in a
     badge over the robot's head and again over the tree it was swinging at */
  console.log('▶ what is gathered is the game\'s own drawing, and what it does is only seen');
  const ART = await pg.evaluate(`(async()=>{ ${field}
    const o={said:[],emoji:[],tools:[],blank:[],drawn:{}}, sleep=ms=>new Promise(f=>setTimeout(f,ms));
    const E=/\\p{Extended_Pictographic}/u, P=CanvasRenderingContext2D.prototype, keep={f:P.fillText,s:P.strokeText,sprite};
    P.fillText=function(s,...a){if(E.test(String(s)))o.emoji.push(String(s));return keep.f.call(this,s,...a);};
    P.strokeText=function(s,...a){if(E.test(String(s)))o.emoji.push(String(s));return keep.s.call(this,s,...a);};
    const TOOL=/🪓|⛏|🪣|✋|⤵|🔨|✊/u;
    window.sprite=function(ch,z){if(TOOL.test(ch))o.tools.push(ch);const c=keep.sprite(ch,z);if(z===POP_RES||z===POP_IC)o.drawn[ch]=c;return c;};
    const k=key(21,20), put=v=>()=>objects.set(k,v), bag=(res,n)=>()=>{r.inv[res]=n;};
    const acts=[
      ['a swing',{t:'chop'},put({type:'tree',stage:2,hp:3}),0],
      ['wood',{t:'chop'},put({type:'tree',stage:2,hp:1}),1],
      ['stone',{t:'mine'},put({type:'rock',hp:1}),1],
      ['iron',{t:'mine'},put({type:'iron',hp:1}),1],
      ['crystal',{t:'mine'},put({type:'crystal',hp:1}),1],
      ['a log on the grass',{t:'collect'},put({type:'item',item:'wood',n:3}),1],
      ['a gift',{t:'collect'},put({type:'gift'}),1],
      ['water',{t:'scoop'},()=>{terrain[k]=T_WATER;},1],
      ['the bank',{t:'drop'},()=>{objects.set(k,{type:'chest'});r.inv.wood=2;},1],
      ['the bank from afar',{t:'bankAll'},bag('iron',2),1],
      ['a sale',{t:'drop'},()=>{objects.set(k,{type:'market'});r.inv.wood=5;},1],
      ['a call on the radio',{t:'broadcast',opt:'tree'},put({type:'tree',stage:2}),1],
      ['planted from the bank',{t:'build',opt:'sapling'},()=>{stash.wood=3;},1],
    ];
    for(const [name,b,before,pop] of acts){
      objects=new Map(); terrain[k]=T_GRASS; for(const q in r.inv)r.inv[q]=0;
      at(20,20,1); r.energy=100; r.cap=20; r.anim=null; r.say=null; pops.length=0; fxDue.length=0;
      before(); doAction(r,b); draw(performance.now());
      await sleep(contactIn(r)+40); fxFlush(); draw(performance.now());
      o.said.push([name,pops.map(p=>p.txt).join(' | ')]);
      if((pops.length>0)!==!!pop)o.blank.push(name);
      if(pops.length)await sleep(60),draw(performance.now());
    }
    await sleep(200);
    /* a picture that is there: not an empty square waiting for its art */
    o.empty=Object.keys(o.drawn).filter(ch=>{const c=o.drawn[ch],d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;
      for(let i=3;i<d.length;i+=4)if(d[i]>40)n++;return n<c.width*c.height*.08;});
    o.has=Object.keys(o.drawn).join(' '); delete o.drawn;
    /* what the phone's font would have drawn is still not what sprite() gives */
    o.art=['🪵','🪨','⛓️','💎','💧','🪙','🏦','📡','🔨','✨','🎁','📦','🏗️','🆘'].filter(c=>!CC_SPRITES.has(c)&&!CC_ICONS.has(c));
    /* two said at once over one tile stand one over the other */
    pops.length=0; addPop(5,5,'🏦 −1 🪵'); addPop(5,5,'✨ +1 🪵'); o.stack=pops.map(p=>p.up).join(); pops.length=0;
    P.fillText=keep.f; P.strokeText=keep.s; window.sprite=keep.sprite;
    return JSON.stringify(o); })()`).then(JSON.parse);
  ck('no pop and nothing else on the map is written in the phone\'s emoji', ART.emoji.length === 0 && ART.art.length === 0, ART);
  ck('no tool is drawn over a robot at work or over what it works on', ART.tools.length === 0, ART);
  ck('each of them says what came in, and a swing that gave nothing is silent', ART.blank.length === 0, ART);
  ck('every picture in a pop is really drawn (' + ART.has + ')', ART.empty.length === 0 && /🪵/.test(ART.has) && /💎/.test(ART.has) && /🏦/.test(ART.has), ART);
  ck('two pops over one tile do not lie on each other', ART.stack === '0,1', ART);

  ck('no page errors', errs.length === 0, errs);
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
