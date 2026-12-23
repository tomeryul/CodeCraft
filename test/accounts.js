/* Accounts: a username and a password, no email (2026-12-15).
   Supabase's own mail reaches only the project's team, so a sign-up by
   email waited for a confirmation that never came. Now the player picks a
   username, it becomes an address that can never receive mail
   (players.codecraft.invalid), and "Confirm email" is off in Supabase, so
   the account is ready at once.

   And it is an app, not a website: the first screen is ▶ Play for
   everybody, signing in lives on Me ▸ Account & save, and a session stays
   until the player logs out — through a reload, an expired token, and a
   launch with no internet.

   Supabase is played here by a fake server on the same URLs, so this runs
   offline and never touches the real project.
   Run: NODE_PATH=/opt/node22/lib/node_modules /opt/node22/bin/node test/accounts.js */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const CHROME = process.env.CHROME_PATH || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const LAUNCH = fs.existsSync(CHROME) ? { executablePath: CHROME } : {};
const APP = 'file://' + path.join(ROOT, 'index.html');
const HOST = '@players.codecraft.invalid';

let pass = 0, fail = 0;
const ck = (n, ok, d) => { ok ? pass++ : fail++;
  console.log((ok ? '  ✅ ' : '  ❌ ') + n + (ok ? '' : ' — ' + JSON.stringify(d))); };
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------------- a fake Supabase ---------------- */
const S = { users: {}, cloud: {}, at: {}, log: [], refresh: 'ok', saves: 'ok', n: 0 };
/* another device wrote there: every copy has its moment (updated_at), which is what the game goes by */
const elsewhere = (uid, data, at) => { S.cloud[uid] = data; S.at[uid] = new Date(at || Date.now()).toISOString().replace('Z', '+00:00'); };
const session = u => ({ access_token: 'acc-' + (++S.n), refresh_token: 'ref-' + S.n, expires_in: 3600,
  token_type: 'bearer', user: { id: u.id, email: u.email } });
async function fake(route) {
  const req = route.request(), url = new URL(req.url()), m = req.method();
  let body = null; try { body = JSON.parse(req.postData() || 'null'); } catch (_) {}
  S.log.push({ m, path: url.pathname, q: url.search, body });
  const json = (status, o) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(o) });
  if (url.pathname === '/auth/v1/signup') {
    if (S.users[body.email]) return json(422, { code: 422, error_code: 'user_already_exists', msg: 'User already registered' });
    const u = S.users[body.email] = { id: 'uid-' + Object.keys(S.users).length, email: body.email, pw: body.password };
    return json(200, session(u));
  }
  if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password') {
    const u = S.users[body.email];
    if (!u || u.pw !== body.password) return json(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
    return json(200, session(u));
  }
  if (url.pathname === '/auth/v1/token') {                       // refresh
    if (S.refresh === 'offline') return route.abort();
    if (S.refresh === 'reject') return json(400, { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
    const u = Object.values(S.users)[0] || { id: 'uid-x', email: 'x' + HOST };
    return json(200, session(u));
  }
  if (url.pathname === '/rest/v1/saves' && S.saves === 'offline') return route.abort();
  if (url.pathname === '/rest/v1/saves' && m === 'GET') {
    const uid = (url.searchParams.get('user_id') || '').replace(/^eq\./, '');
    const row = { data: S.cloud[uid], updated_at: S.at[uid] }, want = (url.searchParams.get('select') || 'data').split(',');
    return json(200, S.cloud[uid] ? [Object.fromEntries(want.map(k => [k, row[k]]))] : []);
  }
  if (url.pathname === '/rest/v1/saves' && m === 'POST') { elsewhere(body.user_id, body.data, body.updated_at); return route.fulfill({ status: 201, body: '' }); }
  return json(200, []);
}
const posts = uid => S.log.filter(r => r.path === '/rest/v1/saves' && r.m === 'POST' && (!uid || r.body.user_id === uid));
const calls = p => S.log.filter(r => r.path === p);

async function open(b, opts) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(/supabase\.co/, fake);
  if (opts && opts.lang) await ctx.addInitScript(l => { try { localStorage.setItem('codecraft_lang', l); } catch (_) {} }, opts.lang);
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(APP); await wait(1200);
  await pg.evaluate(() => ageSet(true));   // old enough for an account (agegate.js asks; test/age-gate.js)
  return { ctx, pg, errs };
}
async function play(pg) {
  await pg.evaluate(() => $('playBtn').click()); await wait(1600);
  await pg.evaluate(() => { document.querySelectorAll('#ccCele').forEach(e => e.remove());
    if (mgState) mgExit(false); if (typeof tutSet === 'function') tutSet(0);
    document.querySelectorAll('.sheet.open').forEach(x => x.classList.remove('open')); });
  await wait(300);
}
/* Me ▸ Account & save, the sign-in row unfolded */
async function accountPage(pg) {
  await pg.evaluate(() => { hubOpen('me'); hubPage('account');
    const box = $('authBox'); if (box.querySelector('.authtoggle') && !box.classList.contains('open')) box.querySelector('.authtoggle').click(); });
  await wait(300);
}
async function form(pg, user, pw, btn) {
  await pg.fill('#authUser', user); await pg.fill('#authPass', pw);
  await pg.click(btn); await wait(900);
  return pg.evaluate(() => ($('authMsg') && $('authMsg').textContent) || '');
}
const splash = pg => pg.evaluate(() => ({ inputs: document.querySelectorAll('#splashAuth input').length,
  login: !!document.getElementById('spLogin') || !!document.getElementById('spSignup'),
  text: $('splashAuth').textContent.replace(/\s+/g, ' ').trim(), play: $('playBtn').textContent.trim() }));

(async () => {
  const b = await chromium.launch(LAUNCH);

  console.log('▶ the first screen asks for nothing');
  const A = await open(b);
  const s0 = await splash(A.pg);
  ck('no sign-in form on the first screen, for a player old enough to have one', s0.inputs === 0 && !s0.login, s0);
  ck('the button is ▶ Play, not "Play offline"', s0.play === 'Play', s0);
  await play(A.pg);

  console.log('▶ the form: a username, never an email');
  await accountPage(A.pg);
  const f0 = await A.pg.evaluate(() => {
    const u = $('authUser'), p = $('authPass');
    return { user: !!u && u.type === 'text' && u.autocomplete === 'username' && u.getAttribute('autocapitalize') === 'none',
      pass: !!p && p.type === 'password', email: document.querySelectorAll('#authBox input[type=email]').length,
      hint: (document.querySelector('#authBox .authhint') || {}).textContent || '' };
  });
  ck('it asks for a username and a password, and no email', f0.user && f0.pass && f0.email === 0, f0);
  ck('it says, before anything is made, that a forgotten password cannot be reset',
    /forgotten password can't be reset/i.test(f0.hint) && /write it down/i.test(f0.hint), f0.hint);

  const bad = await form(A.pg, 'Ab', 'secret1', '#authSignup');
  ck('a username too short is refused on the device, with the rule', /3 to 16/.test(bad) && calls('/auth/v1/signup').length === 0, bad);
  const bad2 = await form(A.pg, 'dani@home', 'secret1', '#authSignup');
  ck('an email is not taken as a new username', /3 to 16/.test(bad2) && calls('/auth/v1/signup').length === 0, bad2);
  const short = await form(A.pg, 'dani_7', '123', '#authSignup');
  ck('a password under 6 is refused on the device', /6 or more/.test(short) && calls('/auth/v1/signup').length === 0, short);

  console.log('▶ signing up');
  const coins0 = await A.pg.evaluate(() => { coins = 321; saveNow(); return coins; });
  const nativeCalls = await A.pg.evaluate(() => { window.__nm = []; const was = window.nativeMirror;
    window.nativeMirror = (k, v) => { window.__nm.push([k, v === null ? null : 'set']); if (was) was(k, v); }; return true; });
  await form(A.pg, '  Dani_7 ', 'secret1', '#authSignup'); await wait(400);
  const up = calls('/auth/v1/signup');
  ck('the username becomes an address that can never receive mail',
    up.length === 1 && up[0].body.email === 'dani_7' + HOST && up[0].body.password === 'secret1', up.map(r => r.body));
  const me = await A.pg.evaluate(() => ({ user: sbUser && sbUser.uid, who: (document.querySelector('#authBox .authrow b') || {}).textContent,
    stored: JSON.parse(localStorage.getItem('codecraft_auth_v1') || 'null'), nm: window.__nm }));
  ck('it is signed in at once, and shows the username, not the address', !!me.user && me.who === 'dani_7', me);
  const uid = me.user;
  ck('the world on screen became the new account\'s world', posts(uid).some(r => r.body.data.coins === coins0), posts(uid).map(r => r.body.data.coins));
  ck('the session is kept on the device, and mirrored for the app (iOS can clear web storage)',
    !!me.stored && me.stored.refresh && me.nm.some(c => c[0] === 'codecraft_auth_v1' && c[1] === 'set'), me.nm);

  console.log('▶ staying signed in');
  elsewhere(uid, Object.assign({}, S.cloud[uid], { coins: 777, savedAt: Date.now() + 60000 }), Date.now() + 60000);
  await A.pg.reload(); await wait(1300);
  const s1 = await splash(A.pg);
  ck('the next launch asks for nothing and says who is signed in', s1.inputs === 0 && /Signed in as dani_7/.test(s1.text) && s1.play === 'Play', s1);
  await play(A.pg);
  ck('▶ Play opens the account\'s world, when the account\'s copy is the newer one',
    await A.pg.evaluate(() => coins) === 777, await A.pg.evaluate(() => coins));

  S.saves = 'offline';
  await A.pg.evaluate(() => { coins = 4040; saveNow(); });
  await A.pg.reload(); await wait(1300); S.saves = 'ok';
  const before = posts(uid).length;
  await play(A.pg); await wait(300);
  const kept = await A.pg.evaluate(() => coins);
  ck('this device\'s copy is kept when it is newer than the account\'s (the app closed before it went up)', kept === 4040, kept);
  ck('and it is sent up', posts(uid).slice(before).some(r => r.body.data.coins === 4040), posts(uid).slice(before).map(r => r.body.data.coins));

  await A.pg.evaluate(() => { const d = JSON.parse(localStorage.getItem('codecraft_auth_v1')); d.exp = Date.now() - 1000;
    localStorage.setItem('codecraft_auth_v1', JSON.stringify(d)); });
  S.refresh = 'offline';
  await A.pg.reload(); await wait(1600);
  const off = await A.pg.evaluate(() => ({ user: !!sbUser, kept: !!localStorage.getItem('codecraft_auth_v1') }));
  const s2 = await splash(A.pg);
  ck('an expired session with no internet is kept, not logged out', off.user && off.kept && /Signed in as dani_7/.test(s2.text), { off, s2 });

  S.refresh = 'ok';
  const nRef = calls('/auth/v1/token').filter(r => /refresh_token/.test(r.q)).length;
  await A.pg.evaluate(async () => { await sbRest('challenges?select=*', { method: 'GET' }); });
  const renewed = await A.pg.evaluate(() => JSON.parse(localStorage.getItem('codecraft_auth_v1')).exp > Date.now() + 60000);
  ck('once the internet is back, the next request renews it first',
    renewed && calls('/auth/v1/token').filter(r => /refresh_token/.test(r.q)).length === nRef + 1, renewed);

  await A.pg.evaluate(() => { const d = JSON.parse(localStorage.getItem('codecraft_auth_v1')); d.exp = Date.now() - 1000;
    localStorage.setItem('codecraft_auth_v1', JSON.stringify(d)); });
  S.refresh = 'reject';
  await A.pg.reload(); await wait(1600);
  const dead = await A.pg.evaluate(() => ({ user: !!sbUser, kept: !!localStorage.getItem('codecraft_auth_v1') }));
  const s3 = await splash(A.pg);
  ck('a session the server refuses is ended, quietly', !dead.user && !dead.kept && !/Signed in/.test(s3.text) && s3.inputs === 0, { dead, s3 });
  S.refresh = 'ok';
  ck('no page errors so far', A.errs.length === 0, A.errs);
  await A.ctx.close();

  console.log('▶ logging in, inside the game');
  S.users['ruth' + HOST] = { id: 'uid-ruth', email: 'ruth' + HOST, pw: 'hunter22' };
  const B = await open(b);
  await play(B.pg);
  elsewhere('uid-ruth', Object.assign(await B.pg.evaluate(() => buildSave()), { owner: 'uid-ruth', seed: 4242, coins: 4321,
    savedAt: Date.now() - 3600000 }), Date.now() - 3600000);
  await B.pg.evaluate(() => { coins = 25; saveNow(); });
  await accountPage(B.pg);
  const wrong = await form(B.pg, 'ruth', 'nope123', '#authLogin');
  ck('a wrong password is said in the game\'s words', /Wrong username or password/.test(wrong), wrong);
  const taken = await form(B.pg, 'ruth', 'whatever1', '#authSignup');
  ck('a username that is taken says so', /taken/.test(taken), taken);
  await form(B.pg, 'Ruth', 'hunter22', '#authLogin'); await wait(600);
  const got = await B.pg.evaluate(() => ({ coins, who: (document.querySelector('#authBox .authrow b') || {}).textContent }));
  ck('the account\'s world replaces the one on screen', got.coins === 4321 && got.who === 'ruth', got);
  ck('and the world that was on screen never went up over it', !posts('uid-ruth').some(r => r.body.data.coins === 25),
    posts('uid-ruth').map(r => r.body.data.coins));
  await B.pg.evaluate(() => { $('projects').classList.remove('open'); });
  await B.pg.evaluate(() => { hubOpen('me'); hubPage('account'); });
  await wait(300);
  await B.pg.evaluate(() => document.querySelector('#authBox .authbtn.out').click()); await wait(300);
  const out = await B.pg.evaluate(() => ({ user: !!sbUser, kept: !!localStorage.getItem('codecraft_auth_v1'),
    toggle: !!document.querySelector('#authBox .authtoggle') }));
  ck('Log out ends the session on this device', !out.user && !out.kept && out.toggle, out);

  S.users['kid@example.com'] = { id: 'uid-old', email: 'kid@example.com', pw: 'oldpass1' };
  await accountPage(B.pg);
  await form(B.pg, 'Kid@Example.com', 'oldpass1', '#authLogin');
  const old = calls('/auth/v1/token').filter(r => /password/.test(r.q)).pop();
  ck('an account made with an email before still logs in with it', old && old.body.email === 'kid@example.com'
    && await B.pg.evaluate(() => !!sbUser && sbUser.uid === 'uid-old'), old && old.body);
  ck('no page errors', B.errs.length === 0, B.errs);
  await B.ctx.close();

  console.log('▶ in Hebrew');
  const H = await open(b, { lang: 'he' });
  await play(H.pg);
  await accountPage(H.pg);
  const he = await H.pg.evaluate(() => ({ user: $('authUser').placeholder, userL: $('authUser').getAttribute('aria-label'),
    pass: $('authPass').getAttribute('aria-label'), hint: document.querySelector('#authBox .authhint').textContent }));
  ck('the fields are named in Hebrew, for the eye and for VoiceOver',
    he.user === 'שם משתמש' && he.userL === 'שם משתמש' && he.pass === 'סיסמה', he);
  ck('and so is the line about the password', /סיסמה שנשכחה/.test(he.hint), he.hint);
  const heWrong = await form(H.pg, 'ruth', 'nope123', '#authLogin');
  ck('and the answer to a wrong password', /שם משתמש או סיסמה לא נכונים/.test(heWrong), heWrong);
  await H.ctx.close();

  console.log('▶ a username is never shown to other players');
  const src = ['tower-editor.js', 'cyber-editor.js', 'challenges.js']
    .map(f => fs.readFileSync(path.join(ROOT, 'js/game', f), 'utf8')).join('\n');
  ck('a published level is signed with the nickname, never the account',
    !/(author_name|display_name):\s*\(?\s*sbUser/.test(src) && (src.match(/author_name:\(typeof nickOf==="function"\)\?nickOf\(\)/g) || []).length === 3);

  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
