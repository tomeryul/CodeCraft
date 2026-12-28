# Which file does what

CodeCraft is plain files: `index.html`, stylesheets, and scripts that share one
global scope. No bundler, no modules, no framework, so what is in the repository
is what the browser runs, and a test can read any name in the game.

This page is the map. **The rules, and why each one is there, are in
[`CLAUDE.md`](../CLAUDE.md)**; every file also says at its top what it is for.

## Four things to know first

- **Order matters.** Scripts run in the order of the tags in `index.html`, and a
  `function` in a later file replaces one of the same name in an earlier one.
- **A new file is four edits:** its tag in `index.html` (`defer` on a script), its
  line in `ASSETS` in `sw.js`, and the version in `sw.js` (`CACHE`) and in
  `js/game/constants.js` (`CC_BUILD`).
- **One interpreter.** Blocks, rules and typed Python are three ways to write the
  same program. Nothing else runs one, apart from The Deep and Run, Rocky!, which
  have small languages of their own.
- **Two languages.** English is in the code; `js/game/i18n.js` turns the page into
  Hebrew. Sentences with code in them stand in their own file in both languages.

## Scripts, in groups

They are in `js/game/` unless the path says otherwise.

| | |
|---|---|
| **Before the game** | `oops.js` (a fault is written down, never shown), `early.js` (the first screen while the rest loads) |
| **Pictures** | `js/sprites.js` (what stands on the map), `js/ui-icons.js` (every icon of the pages), `robot-rig.js` + `cosmetics.js` (the robots and what they wear), `terrain.js`, `air.js`, `decor-tiles.js`, `scene-art.js`, `town-art.js`, `jobs-art.js`, `deep-art.js` |
| **The state and the rules** | `constants.js`, `state.js`, `world.js` (the land), `robot.js`, `blocks.js` (what blocks there are), `memory.js` (sums, lists, questions, and when each opens), `interpreter.js` (runs a program), `loop.js` (the clock), `economy.js`, `orders.js` |
| **Writing a program** | `editor.js`, `dragdrop.js`, `values.js`, `world-editor.js` and `rules.js` (the world's), `python.js` + `pyparse.js` + `pyedit.js` (Python out, in, and the keys), `funclib.js` (My Functions) |
| **Levels** | `challenges.js` (a level: the board, the run, the win; accounts and Community too), `puzzle-tiles.js`, `academy.js` (the lessons, and how a level's screen is laid out), `chapters.js`, `gifts.js` (ready-made functions), `pytrack.js`, `tower3d.js`, `cyber.js`, `hints.js`, `stars.js`, `timemachine.js` |
| **Levels that are made** | `daygen.js` + `daily.js` (the Daily Puzzle), `islegen.js` + `isles.js` (the boat's islands). The two makers are frozen: the same date or island has to give the same board on every version |
| **Making a level** | `creator-guide.js`, `tower-editor.js`, `cyber-editor.js`, `share.js` + `qr.js` |
| **What to do next** | `journey.js`, `firststeps.js`, `tutorial.js`, `today.js`, `island.js` (the Island Path), `power.js` (what each building opens), `night.js`, `fullbag.js`, `engagement.js` (levels and the daily gift) |
| **The village** | `village.js`, `town.js` (where buildings stand), `workshop.js` (making one), `rooms.js` (inside), `jobs*.js` (places of work), `plans*.js` (build with code), `build.js` (by hand) |
| **The Deep** | `deepgen.js` (the cave and its laws, frozen), `deep.js`, `deep-ui.js`; `chase*.js` is Run, Rocky! |
| **Clothes** | `wear-maker.js`, `wear-code.js`, `wear-tutor.js` |
| **The pages** | `hub.js` (Play, Create, Me), `tabbar.js`, `nav.js` (Back, and page to page), `sheet-drag.js` (the one spring), `hud.js`, `shop.js`, `settings.js`, `help.js`, `ask.js` (every question the game asks), `fx.js` (toasts, and news that waits), `js/extras.js` (the win card), `v5-ui.js` |
| **Sound** | `sound.js`, `music.js`: made in code, no audio files |
| **Keeping things** | `save.js`, `worlds.js` (a world is never lost), `account.js`, `agegate.js`, `moderation.js`, `native.js` (inside the phone app), `boot.js` |

## Stylesheets

`styles.css` is first: the colours and the parts everything stands on. Then one
sheet for each place (`hud.css`, `academy.css`, `village.css`, `deep.css` …).
`css/apple.css` is last and has the last word: type sizes, weights, curves,
radii, targets a finger can hit, and the three accessibility settings.

## Beside the game

| | |
|---|---|
| `sw.js` | the copy the web version opens from, and what the phone apps are made of |
| `ios/`, `android/`, `capacitor.config.json` | the apps: [`NATIVE.md`](NATIVE.md) |
| `supabase/migrations/` | the server's tables and who may do what, in order |
| `scripts/` | `build-www.js` (the apps' copy of the game), `make-icons.js`, `store-shots.js` (the App Store's pictures), and three that measure the design |
| `test/` | one suite for each part, in a real browser: `NODE_PATH=/opt/node22/lib/node_modules node test/<name>.js` |

Before a change goes up, run the suites of what it touches, and `smoke`,
`design`, `hebrew-coverage`, `a11y` and `webkit` always.
