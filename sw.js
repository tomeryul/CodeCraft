/* The web version's own copy of the game, so that opening it does not mean
   downloading it. (The apps carry their files with them and have no worker.)

   Until v285 every start fetched all hundred files again, so that a new
   version was never missed. On a slow phone line that is sixteen seconds, on
   every visit; and with a bar of signal and nothing coming through it the game
   never opened, with all of it on the phone.

   Only one thing has to be asked: is there a newer version? The server's copy
   of this file says so, by the CACHE line. While it is the same, the game
   opens from the copy here. When it is not, that page comes from the server,
   every file of it and never a mix of the two versions, and the browser puts
   the new worker in behind it. No internet, or no answer in WAIT ms: the copy.

   So a release that does not bump CACHE reaches nobody who has been here
   before. test/web-start.js walks all of this. */
const CACHE = "codecraft-v300";
const ASSETS = [
  "./",
  "./index.html",
  "./privacy.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png",
  "./css/styles.css",
  "./css/codecraft-v4.css",
  "./css/codecraft-v5.css",
  "./css/codecraft-v7.css",
  "./css/pyedit.css",
  "./css/timemachine.css",
  "./css/tabbar.css",
  "./css/hud.css",
  "./css/village.css",
  "./css/town.css",
  "./css/jobs.css",
  "./css/plans.css",
  "./css/deep.css",
  "./css/chase.css",
  "./css/designer.css",
  "./css/hints.css",
  "./css/share.css",
  "./css/stars.css",
  "./css/world-editor.css",
  "./css/values.css",
  "./css/firststeps.css",
  "./css/academy.css",
  "./css/power.css",
  "./css/help.css",
  "./css/daily.css",
  "./css/isles.css",
  "./css/art.css",
  "./css/oops.css",
  "./css/apple.css",
  "./fonts/fredoka-latin.woff2",
  "./fonts/fredoka-latin-ext.woff2",
  "./fonts/fredoka-hebrew.woff2",
  "./js/game/oops.js",
  "./js/game/early.js",
  "./js/sprites.js",
  "./js/extras.js",
  "./js/ui-icons.js",
  "./js/game/blocks.js",
  "./js/game/boot.js",
  "./js/game/v5-ui.js",
  "./js/game/build.js",
  "./js/game/decor-tiles.js",
  "./js/game/economy.js",
  "./js/game/funclib.js",
  "./js/game/puzzle-tiles.js",
  "./js/game/challenges.js",
  "./js/game/timemachine.js",
  "./js/game/tower3d.js",
  "./js/game/tower-editor.js",
  "./js/game/cyber.js",
  "./js/game/creator-guide.js",
  "./js/game/cyber-editor.js",
  "./js/game/academy.js",
  "./js/game/pytrack.js",
  "./js/game/hints.js",
  "./js/game/chapters.js",
  "./js/game/gifts.js",
  "./js/game/stars.js",
  "./js/game/constants.js",
  "./js/game/dragdrop.js",
  "./js/game/world-editor.js",
  "./js/game/values.js",
  "./js/game/rules.js",
  "./js/game/editor.js",
  "./js/game/engagement.js",
  "./js/game/moderation.js",
  "./js/game/orders.js",
  "./js/game/sound.js",
  "./js/game/music.js",
  "./js/game/journey.js",
  "./js/game/firststeps.js",
  "./js/game/town-art.js",
  "./js/game/town.js",
  "./js/game/jobs-art.js",
  "./js/game/jobs.js",
  "./js/game/jobs-map.js",
  "./js/game/plans.js",
  "./js/game/plans-map.js",
  "./js/game/village.js",
  "./js/game/workshop.js",
  "./js/game/rooms.js",
  "./js/game/power.js",
  "./js/game/ask.js",
  "./js/game/today.js",
  "./js/game/night.js",
  "./js/game/fullbag.js",
  "./js/game/jobs-ui.js",
  "./js/game/plans-ui.js",
  "./js/game/deepgen.js",
  "./js/game/deep-art.js",
  "./js/game/deep.js",
  "./js/game/deep-ui.js",
  "./js/game/chase-gates.js",
  "./js/game/chase-ask.js",
  "./js/game/chase-words.js",
  "./js/game/chase-things.js",
  "./js/game/chase.js",
  "./js/game/chase-run.js",
  "./js/game/chase-code.js",
  "./js/game/chase-scene.js",
  "./js/game/chase-keys.js",
  "./js/game/chase-ui.js",
  "./js/game/island.js",
  "./js/game/qr.js",
  "./js/game/share.js",
  "./js/game/daygen.js",
  "./js/game/islegen.js",
  "./js/game/daily.js",
  "./js/game/isles.js",
  "./js/game/scene-art.js",
  "./js/game/hub.js",
  "./js/game/settings.js",
  "./js/game/nav.js",
  "./js/game/tabbar.js",
  "./js/game/sheet-drag.js",
  "./js/game/i18n.js",
  "./js/game/fx.js",
  "./js/game/hud.js",
  "./js/game/input.js",
  "./js/game/interpreter.js",
  "./js/game/loop.js",
  "./js/game/help.js",
  "./js/game/pyedit.js",
  "./js/game/pyparse.js",
  "./js/game/python.js",
  "./js/game/cosmetics.js",
  "./js/game/wear-code.js",
  "./js/game/wear-maker.js",
  "./js/game/wear-tutor.js",
  "./js/game/terrain.js",
  "./js/game/air.js",
  "./js/game/render.js",
  "./js/game/robot-rig.js",
  "./js/game/robot.js",
  "./js/game/native.js",
  "./js/game/agegate.js",
  "./js/game/account.js",
  "./js/game/save.js",
  "./js/game/worlds.js",
  "./js/game/shop.js",
  "./js/game/memory.js",
  "./js/game/state.js",
  "./js/game/tutorial.js",
  "./js/game/util.js",
  "./js/game/world.js"
];

const VER = CACHE.split("-").pop();        // the same number as CC_BUILD (js/game/constants.js)
const WAIT = 1500, PAGE = 5000;            // how long the server has for its answer, and for the page itself
const AGAIN = 15 * 60000;

/* ---------------- the copy: one version, whole ----------------
   Every file is checked with the server ("no-cache"), so that what the browser
   kept of the last version is not taken for this one. A deploy that is still
   on its way out can hand over a new sw.js and old files: the number inside
   constants.js says which version these are, and half of one is not installed.
   The browser tries again at the next look; until then the worker before this
   one goes on. */
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(ASSETS.map(async u => {
      const r = await fetch(u, { cache: "no-cache" });
      if (!r.ok) throw new Error(u + " " + r.status);
      await c.put(u, r);
    }));
    const made = await (await c.match("./js/game/constants.js")).text();
    if (!made.includes('"' + VER + '"')) throw new Error("half a version");
    await c.put("./__since", new Response(String(Date.now())));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()                            // ours only: every site at this address shares the one store
      .then(ks => Promise.all(ks.filter(k => /^codecraft-/.test(k) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* ---------------- opening the game ---------------- */
const own = async q => {                   // nothing there, or a store that does not open: the server has it
  try { return await (await caches.open(CACHE)).match(q, { ignoreSearch: true, ignoreVary: true }); } catch (_) { return undefined; }
};
const live = new Set();                    // pages that are being opened from the server
let liveTill = 0;                          // ...in a browser that does not say which page is being opened

/* the version that is out now; "" when nobody answers in time */
const soon = (p, ms) => Promise.race([p.catch(() => null), new Promise(r => setTimeout(r, ms, null))]);
async function out() {
  if (navigator.onLine === false) return "";
  const m = /^const CACHE = "([^"]+)"/m.exec(await soon(fetch("./sw.js", { cache: "no-store" }).then(r => r.ok ? r.text() : ""), WAIT));
  return m ? m[1] : "";
}
async function open(e) {
  const copy = own(e.request), v = await out();
  if (v && v !== CACHE) {
    const page = await soon(ask(e.request), PAGE);
    if (page && page.ok) {
      if (e.resultingClientId) live.add(e.resultingClientId); else liveTill = Date.now() + 60000;
      return page;
    }
  } else e.waitUntil(lookAgain().catch(() => {}));
  return (await copy) || ask(e.request);
}
/* "no-cache" asks the server about every file: what the browser kept of an
   older version is never taken for this one (on iOS the home-screen app went on
   being given old scripts for as long as GitHub Pages allows), and what comes is
   kept, so that the copy that is made next does not download it a second time.
   A line that drops half way, or a server that is not well, is answered from
   the copy. */
const ask = q => fetch(q, { cache: "no-cache" });
async function fromServer(q) {
  const r = await ask(q).catch(() => null);
  return r && r.ok ? r : (await own(q)) || r || Response.error();
}
const fromCopy = async q => (await own(q)) || ask(q);

self.addEventListener("fetch", e => {
  const q = e.request;
  if (q.method !== "GET" || new URL(q.url).origin !== location.origin) return;   // the accounts' server is not ours to answer for
  if (q.mode === "navigate") e.respondWith(open(e));
  else e.respondWith(live.has(e.clientId) || Date.now() < liveTill ? fromServer(q) : fromCopy(q));
});

/* Once for each version, a quarter of an hour or more after it was installed,
   every file is checked again. GitHub's servers hand a file out for ten
   minutes before they look for a newer one, so one that was old in the first
   moments of a deploy is put right here, not at the next version.
   And a copy that is gone is made again: a browser lets go of one when the
   phone is full, and Restart on a game that is stuck throws it away (oops.js).
   After a moment, since the page that is opening needs the line more. */
const same = (a, b) => {
  const x = new Uint8Array(a), y = new Uint8Array(b);
  return x.length === y.length && x.every((v, i) => v === y[i]);
};
async function lookAgain() {
  const c = await caches.open(CACHE), s = await c.match("./__since"), at = s ? +(await s.text()) : -1;
  if (at === 0 || Date.now() - at < AGAIN) return;          // 0: it was checked
  if (at < 0) await new Promise(r => setTimeout(r, 6000));
  const got = await Promise.all(ASSETS.map(async u => {
    const a = await c.match(u), b = await fetch(u, { cache: "no-cache" });
    if (!b.ok) throw new Error(u + " " + b.status);
    return a && same(await a.arrayBuffer(), await b.clone().arrayBuffer()) ? null : [u, b];
  }));
  if (await out() !== CACHE) return;       // a deploy in the middle of it: that version installs itself
  await Promise.all(got.filter(Boolean).map(([u, r]) => c.put(u, r)));
  await c.put("./__since", new Response("0"));
}
