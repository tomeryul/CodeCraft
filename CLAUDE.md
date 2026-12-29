# CodeCraft

An open-world game that teaches kids to program. Zero build step: plain
files, classic `<script>` tags, one global scope, HTML5 canvas. Supabase
is the only backend and the only external domain.

## Ground rules that bite

- **Load order matters.** Everything shares one global scope, so a
  `function foo(){}` in a later file REPLACES an earlier `window.foo =`
  wrapper. Export a wrapper under a different name than the function it
  wraps, or it will call itself. That has cost this project a blown
  stack and a whole afternoon.
- **A new JS or CSS file costs four edits:** the tag in `index.html` (a
  script's has `defer`), an entry in `sw.js`'s `ASSETS`, the `CACHE` bump in
  `sw.js`, and `CC_BUILD` in `js/game/constants.js`. Miss one and it ships
  broken, or reaches nobody (see "How the web version opens").
- **Hebrew matches WHOLE text nodes.** A `<b>` welded into a sentence
  splits it into fragments that match nothing. Build labelled rows out
  of separate elements. See the tables at the top of `js/game/i18n.js`.
  And a line of words made ONLY of separate elements has no letter of its
  own to say which way it reads, and falls back to English order ("turn and
  walk next", v285): name it in the `direction:rtl` rule under
  `html.he *{unicode-bidi:plaintext;}` in `css/codecraft-v5.css`. A flex row
  whose pieces are one phrase is such a line too (the Me tab said "8 level"
  until v287): the rule after that one, or `APART` in the Hebrew suite if they
  really are two things.
- **Every emoji in `js/*.js` needs icon art** or `test/smoke.js` fails.
- **Every new string needs its Hebrew.** `test/hebrew-coverage.js` walks
  every page, level, designer and card in Hebrew and fails on any English
  word left on screen or in a label VoiceOver reads, on a line in the wrong
  order and on two words that touch. A new card goes in its list: until v285
  the daily gift greeted every Hebrew player in English. A short word ("one",
  "Building") goes in `SCOPED` in `i18n.js`, under the element it lives in,
  never in the global table where it could translate someone's name.
- **A control that shows only a symbol needs an `aria-label`** (➤, ✕, −,
  ＋), or VoiceOver reads it as just "button". The Hebrew layer translates
  `aria-label` too, so each label also needs its entry in `HE`.
  `test/a11y.js` walks the real accessibility tree in both languages.
- **An iPhone is not Chromium.** `test/webkit.js` opens the game in Safari's own
  engine (WebKitGTK) and fails on anything that throws there. It is not in the
  container from the start: `apt-get update && apt-get install -y
  webkit2gtk-driver xvfb dbus` (a minute); without it the suite says NOT RUN.
  Run it for anything about sound, canvas or a browser API. And Safari may run a
  deferred script BEFORE the stylesheets are in: nothing measured while a script
  first runs is true there. From v287 to v289 `early.js` asked then whether the
  "turn your phone" card was up, was told yes, and most first visits had an
  empty sea for a world. (The suite serves the stylesheets last.) And its screen
  has three dots to one of the page's, where a page of a suite has one: a canvas
  whose size no stylesheet says comes out three times too large there, and v299
  very nearly went out with one. Look at a new canvas at `deviceScaleFactor:3`.
- Run the suites before shipping:
  `NODE_PATH=/opt/node22/lib/node_modules node test/<name>.js`

## Design principles

The interface follows Apple's fluid-interface work. The full text is in
`.claude/skills/apple-design/SKILL.md` — load that skill before any
substantial UI or motion work. What a stylesheet can enforce on its own
lives in `css/apple.css`, which loads last. These are the rules a person
has to keep:

**Respond on the press, not the release.** Feedback belongs on
`pointerdown`. Waiting for the tap to complete before showing anything
reads as a dead control. Use `--dur-quick` (120ms).

**Track the finger 1:1, from where it grabbed.** Anything dragged stays
glued to the point that grabbed it — never re-centred under the finger.
`beginDrag` in `js/game/dragdrop.js` is the worked example.

**Two curves, and a reason for each.** `--ease-settle` for anything that
simply moves or appears; `--ease-carry`, which overshoots slightly, only
when the hand pushed the thing. Overshoot on a panel that merely
appeared feels wrong. Don't invent a third curve without a reason you
can say out loud — the one that exists, `--ease-celebrate`, is the
solved-level card and nothing else. Every curve lives in `css/apple.css`
and nowhere else; `test/motion.js` fails if a stylesheet types one out.
Frequency sets the budget: a block lands two hundred times a session, so
it gets 180ms and a hair of give, not a bounce.

**Dragged means sprung.** A CSS curve is enough for a surface that
only ever opens by a tap. The moment something can be dragged and
released, it is not: the animation has to start from the live on-screen
value, inherit the release velocity, and be grabbable again mid-flight.
Sheets crossed that line — `js/game/sheet-drag.js` holds the spring
(`ccSpring`) and the momentum projection (`ccProject`), and both are
exported for the next thing that needs them. Do not add a second spring.
The shop is the one page that is not a `.sheet` (`#shop` stands in
`#shopWrap`, which carries `.open` and dims the world with its own
`::before`, faded by `--dim`), so until v255 it was the one page a finger
could not pull down. `PANELS` and `OPEN` in `sheet-drag.js` name it; a
page built that way again needs the same.

Three traps that file already paid for. Read the release velocity over
a WINDOW of the last ~80ms, never from the last two points (a burst of
moves can share a timestamp, and a real flick then arrives at zero).
Let the gesture do what the on-screen control does — a fling clicks the
sheet's own ✕, a pull up presses its own size button, and a swipe in
from the left edge calls `nativeBack()`, the same step as the ‹ and as
Android's hardware back — rather than inventing a second way out or a
second idea of "big". And judge the
throw on the UNDAMPED finger travel: upward is rubber-banded, so a
threshold read off the sheet silently asks for twice the pull going up
as coming down.

A pull down from full has two rungs below it, half and gone, and the
projected landing picks the nearer — a slow pull to the middle stops at
half, a long pull or a hard flick leaves. When the size changes under
the finger, the height flips with no curve and the transform absorbs the
difference (`resize()`), so the top edge never jumps at release.

**Out the way it came in.** A surface that arrives from the bottom
leaves to the bottom, and a menu grows from the control that opened it.

**Between pages the panel does not move.** Every destination is a
sheet of its own, so menu → page used to be two sheets crossing — the
old one sinking (it read as shrinking) while the new one rose. `swap()`
in `js/game/nav.js` watches the sheets: when one closes and another
opens in the SAME task, the new one takes the old one's place with no
slide, the old one fades out above it, and the contents step in from
the side (right going deeper, left coming Back). So close-then-open
must be synchronous — a `setTimeout` between them brings the crossing
back. Only arriving from the world and leaving to it still slide.

**A level leaves as itself.** `mgExit` empties `#editor` back into the
world's code editor before the sheet has gone, so a level used to slide
out showing somebody else's program. `edGhost` in `nav.js` (the outermost
`mgExit` wrapper) leaves a still copy of the level in its place that does
the leaving — sliding down, or fading when `swap()` hands the place to a
page — and the real editor stays hidden under it. It has the last level's
elements under the same ids, so it goes before the next level is put up
(`ghostOff`): what a level makes under its board "when it is not there yet"
was found in the copy, and a Tower level after a Tower level had no camera. And the camera follows
`robots[selRobot]`, never `R()`: inside a level that is the level's robot
at (0,0), and the world flew across the map on the way out.
`test/stable.js` holds both.

**A tap on a page costs one page.** "Pressing a button feels stuck" was
five costs stacked on every tap, and each has a guard in `test/perf.js`:
the splash, once hidden, kept animating full-screen forever (it is
`visibility:hidden` now, its animations paused); a page built all seven
bands of the list to show one (`hubPage` sets `window.projWant` for its
own render, so a tap builds one band and Community is fetched only on its
own page; any other render builds them all and the open page filters
them, by the `data-band` on each band's title, never by its words: a page is
its `bands` in `PAGES`, hub.js); Back rebuilt and re-staggered an unchanged menu (`hubSig`; a page
that arrives by `swap()` carries `.swap-in`, which skips entrances); any
press drew the world for half a second (only a press where a drag can
start does); and rows measured one by one, each read forcing a layout
after the last row's write (`fadeSoon` batches them). iOS shows
`:active` only with a `touchstart` listener above the element —
`input.js` registers a passive one; take it away and every press goes
silent on an iPhone.

**A target is a finger's size.** The editor's controls are 44 where they
can be (`css/apple.css`, "targets a finger can hit", v256): a block's
− n + 40×34 with its row's padding giving way, so a 🔁 row is 44 tall; the
bar of a picked block's actions six equal 46-tall buttons with its line on
a row of its own (in a level, a floating menu of 46×46 squares, 📌 only once
something is copied); a level's header squares 44; the palette's blocks 44 tall.
The time machine's ‹ › stay 40 — the strip under the board is one 64px row.

**Answer the three accessibility settings.** `prefers-reduced-motion`,
`prefers-reduced-transparency` and `prefers-contrast` are all handled in
`css/apple.css`. New animation inherits that for free; a new translucent
surface does NOT — add it to the solid-background list there, because
removing the blur without solidifying the fill makes it harder to read,
not easier.

**Tracking is size-specific, and this app is bilingual.** Large Latin
display text wants slightly negative tracking; small uppercase labels
want a little more. Hebrew wants neither — do not pull Hebrew letters
together. The rule in `css/apple.css` is scoped for that reason.

**Feedback has to earn its place.** Haptics and sound are for commits,
snaps, successes and errors. Put them everywhere and players learn to
ignore all of them. Those four, and a KEY of the game's code keyboard
(v269, the owner asked for it: the lightest tick there is — the iPhone's
selection tick, kept prepared; a 10ms pulse on Android), are the only
arguments `ccFeel()` takes (`js/game/native.js`) — it reaches the Taptic Engine in the app and
`navigator.vibrate` on the web, which iOS Safari never had. Never call
`vibrate()` directly; there were two and neither worked on an iPhone.

### The game's own design skill

`.claude/skills/game-app-design` is written for this project, not copied:
which surfaces a game has (scene, screen, sheet, dialog, toast) and when
each is right, a notification policy that never interrupts focus, flow
without jumps, one design system, and a performance budget. Load it
before any change to navigation, notifications or the structure of a
screen. `docs/ux-roadmap.md` is the work it found, in topics — take the
next one, fix it, re-run `scripts/ux-audit.js`, record the numbers there.

**Type is six sizes and three weights** — `--fs-xs/sm/md/lg/xl/xxl` and
`--fw-regular/medium/bold` in `css/apple.css`. Write the token, never a
number: `test/design.js` walks the pages and fails on any text off the
scale. Emoji and icon glyphs are sized to their box and are not type.
`docs/design-audit.md` is the page-by-page audit and its plan.

**The same job looks the same** (v262, stage 7 of `docs/design-audit.md`).
The one commit on a screen OR a card is the green pill — the win card's
Next, `--btn-primary` in `css/apple.css`; a new card adds its button to that
rule there, never a gold one of its own (five cards had drifted to gold).
Gold is a price or a reward on a row (Get, Open, the ▶ circle) and the
designer's Publish. A section title is words: its leading icon is hidden
(`apple.css`), and every page header has its one-line subtitle. The chosen
segment of a segmented control is the designer's amber tint and ring
(`#dsModes`). Which shop button is a price is `data-buy` from `shop.js`,
never its words — the Hebrew layer had turned "Get" into "קנה" and every
Hebrew buy button came out grey. `test/design.js`, stage 7.

**The second walk** (v263, stage 8 of `docs/design-audit.md`). Hebrew is
never letter-spaced (`apple.css` zeroes it under `lang="he"`, pseudo-elements
too); a field takes the game's font (`font-family:inherit`); a label under an
icon is Title Case, never uppercase. How hard a level is is `ccDiff(n)` in
`challenges.js` — three bars, `.dif` — never ⭐, which is XP and a star
earned. A level's header is its name without the leading emoji and never the
desk's count again; a name too long for a line goes a size down (`.long`),
then to two lines (`.two`), measured to the fraction by `edFits` (`v5-ui.js`; a Range,
because `scrollWidth` misses a cut Hebrew line). "Nothing on the board yet"
is `.t3warn.todo`, quiet, never the red `.bad` — every design starts there.
A Hebrew BUTTON says its action in the infinitive ("לקנות", "למחוק",
"להתנתק"); a robot BLOCK keeps its order ("אסוף", "שנה"), so a word that is
both — "Change" — is in `SCOPED` where it is a button. A number of four
digits has its comma (`hudNum`). Controls 40 at least, radii the three
tokens. `test/design.js`, stage 8.

**The third walk** (v300, `test/finish.js`). A page says its name once, in its
header: a card at the top of a list saying it again, with a bar of its own, is
gone from the Academy, Python, the Tower and the Cyber Lab. Every list of levels
is one row (`.lvl-row`, `ccCard`): the next one is lit and has its words, a done
one has the green ✓ on its picture and nothing else says it, not a second badge
and not "· ✓" in its line. What a row costs or pays is on the row; what it is
for is said once, on the page. The bottom of the world is one surface
(`--hud-bg`): the tabs, Code | Build and the tray of pieces.

**The challenge maker's 🛠️ Design tab is `css/designer.css`**, every rule
scoped to `#designTab` — two ids out-rank the creator bar's rules in four
older stylesheets and the blanket `!important`s in `apple.css`. A control in
a card is a ROW (one fill, 52px, name on the left, its value at the same
right edge as every other row's); the kind of level is one segmented
control; Publish is the one gold commit, Save and Add level share the row
under it. The owner called the old one "really bad" (v238) — four nested
surfaces, bold explanations, steppers out of line; do not bring those back.
A redraw puts a section where it belongs only when it is not there already
(`mgDesignLayout`): lifting out the one with the finger on it and putting it
back dropped the page to its top on every tap (`test/stable.js`).

A new game is quiet on purpose (topic 7): the market sleeps — no orders,
events, news or ticker — until the Academy is graduated or level 3
(`marketAwake()` in `js/game/economy.js`), and day one's gift is the
starting purse, not a card. A test that needs the market in a fresh game
sets `player.fresh = false` first (and `totals.earned` above 0 for the 📈,
which comes with the first coins). Since v256 the first ORDER waits longer,
for the journey's order step (`orderWaits()`: robot 2 hired, or an order
ever filled), so a graduate's first minutes have no clock on them; a test
that needs an order sooner claims the journey up to `robot2`. Until that
order is FILLED (`mktNews()`, v280) prices stand still at their plain ones
and nothing is said of rushes, seams, nights or what is wanted. Graduating
is cheered once, by the Academy's last card — `journeyCheck` claims the
academy step without a second card.

The world works quietly (v256, "18 messages in two minutes" with four
robots): a sale is said by the +🪙 over the robot, the coin burst and the
HUD, never a toast (`queueSaleToast` is empty, kept because the night
mutes it by name); skill level-ups of a few seconds are ONE small line,
"🏅 Skills up: 🪓 2 · 🏃 2" (`skillUpSoon` in `state.js`), no confetti, no
big card, and none from a night.

**A new player is pointed at the next tap** — the lesson nudge in
`tutorial.js` (`nudgeTarget`: first block → ▶; at once in lessons 1–2,
after 7s idle otherwise; the Blocks-tab step is only for a level that still
has tabs), and the world coach (`tutSet`), one line about the 🧩 Code button,
when the Academy ends (over the world only, a page covers it, and only while
no robot has a program: `tutWaits`). Opening a lesson must clear the last one's pointer.
`test/onboarding.js`. From the editor on, the world's own steps point:

## 💬 The game asks, and the game explains

Since v300 (`js/game/ask.js`, `js/game/help.js`, `css/help.css`,
`test/finish.js`).

**`confirm()`, `prompt()` and `alert()` are never called.** They were twenty grey
boxes with the site's address over a painted game. `askYes({q,sub,yes,bad},then)`
is a question and `askWords({q,sub,yes,value,max,num,long},then)` a line to type:
one card, `#askDlg`, which Back, Escape and a tap beside it leave with nothing
done. The button is the verb of what will happen, never "OK"; `bad` is what
cannot be had back. **They do not wait**: what comes after a question goes in its
`then`, and a suite answers with `window.askYes=(o,then)=>then()` or by pressing
the card. Its words go in `i18n.js` like any other page's.

**There is no mentor.** Byte was a list of keywords that answered out of the game
of a year ago. Help is a page (Me ▸ Help): first what each of this player's
robots is doing and the one thing that would help it (`helpState`, read off the
robot), then a few questions with short answers (`HELP_QA`). An answer is a fact
about the game, so a change to a rule looks there too: the suite counts what it
says against the game. What a robot says once, the first time its bag is full or
its battery empty, is `tellOnce` there.

## ▶ The first screen, and coming back

Since v282 (`test/comeback.js`, `test/age-gate.js`). ▶ Play is the first tap
there is. **The age question is asked where an answer changes something**
(`js/game/agegate.js`): the sign-in form, 📤 Publish, the Community's door. It
was a birthday form in front of a game nobody had seen yet. `ageAsk(then)` runs
`then(ok)` at once when it is known, after the card (`#agegate.ask`) when it is
not, and never when the player leaves it (✕, Back, Escape, a tap beside it).
There are three states, not two: `ageOk()`, `ageNo()` (said to be under 13) and
neither, never asked. What is kept FROM a child asks `ageNo()`; what needs an
account asks `ageAsk`. Nothing goes to the server before an answer, a "no"
drops a stored session, and only a session from before there was a question is
asked at launch.

**Nothing is saved before ▶ Play** — every save nobody asked for goes through
`saveAuto` (`save.js`). Eight seconds on the first screen used to write a world
(so somebody who only looked came back as a player with no lesson waiting) and
to stamp the save with now, which threw away the night the robots had worked.

**Closing the game half way through the first six lessons is not leaving them**
(`academyWaits`): ▶ Play opens the lesson they stopped at. Who has touched the
world (picked something up, written its robot a program) gets the world, whose
bar counts the lessons left. The line under ▶ Play (`splashBack`, `boot.js`)
says one true thing — the lesson, the robots that worked, a new day — and
nothing when nothing waits. The robot that waves is the player's own.

## 🌐 How the web version opens

Since v285 (`sw.js`, `js/game/early.js`, `test/web-start.js`). Measured on
v284 with a slow phone line (1.6 Mbps, 150 ms) and a middling phone: ▶ Play was
on the screen after two seconds and did nothing until the sixteenth, on every
visit, and with a bar of signal and nothing coming through it the game never
opened, with all of it on the phone. Now it is six seconds the first time, one
and a half every time after, and three with the dead signal.

**Every script tag has `defer`.** The security policy is a `<meta>`, and a
browser that meets one does not look ahead for scripts: they came one after
another, eighty round trips. With `defer` they are asked for together, run in
the same order, and all before DOMContentLoaded. The page is "interactive"
while they run, so a script that has to wait for it asks
`readyState!=="complete"`, never `==="loading"`.

**The worker opens the game from its copy and asks one thing: is there a newer
version?** The CACHE line of the server's `sw.js` answers, within 1.5 seconds or
it is taken for a no. The same version: everything from the copy. A newer one:
that page comes from the server, whole, never a mix, and the new worker installs
behind it. So **a release without a CACHE bump reaches nobody who has been here
before** (it used to be network-first, which forgave that), and CACHE and
CC_BUILD name the same version, or it is taken for half a deploy and not
installed. The suite checks both, the first against `origin/main`.

**A copy with something wrong in it would open wrong every time**, so nothing
that starts the game again to mend it may take the same copy: Restart (`oops.js`)
and Update (Settings) go through `CC_ERR.fresh()`, which throws the copy away,
and only once the server has answered, since with no internet it is all there is.
A copy that is gone is made again at the next visit (`lookAgain`). A file is
fetched with `no-cache`, never `no-store`: what the page brought is kept, and
the copy made behind it does not download it all a second time. Touch only the
caches named `codecraft-…`; every site at `tomeryul.github.io` shares one store.

**`early.js` is the first screen before the game is there.** ▶ Play tapped too
soon is kept, says so, and is pressed again once every script has run. The few
words of that screen are in the right language from the first paint: a new one
goes in its `WORDS` too. And the place of what `boot.js` says under ▶ Play is
kept from the start (`#splash.back`, `.in`), so the button never moves under the
finger: a new line there needs its place kept as well. The sky and the hill in
plain colours (`css/art.css`, `--sp-b`) are the picture `title` paints in
`scene-art.js`; change them together.

## 🌍 A world is never lost

Since v283 (`test/worlds.js`). Eight ways to lose a world were tried on v282
and all eight lost it: one thing in the save the game could not read, a save
cut off in the middle, an autosave during a sign-in, a phone that woke after
another device had played, a second tab, a file that was no world, a New
World, and (in the app) a New World that brought the old one back.

**A save is read piece by piece** (`applySave`, `save.js`). It was one `try`
round a hundred and thirty lines, so an order with no list was "there is no
save", and a new world went over the real one eight seconds later. Each piece
is a `savePart` now: what does not read is left as in a new game and named in
`saveLost`. `load()` then says what the save came to (`loadHow`): whole; part;
"day", when what a world IS (`SAVE_HEAVY`) is gone and yesterday's copy is
better; "shut". A new field in the save is read with `saveNum`, `isTable` or
in a part of its own, and one the pages draw from `player` gets its shape in
`savePlayer` — the suite breaks every place of a full save seven ways and the
game has to open, draw every screen, run every block and write a whole save
again. (It found a robot with a speed of −3: the world's clock ran on the spot
and the game hung for good.)

**What gives up its place is kept** (`js/game/worlds.js`, `codecraft_kept_v1`):
the raw text, never a copy made by reading it, since the point is that a later
version may read what this one could not (`worldMend` tries once a version).
Three beside how the last day was left. They stand on Me ▸ Account & save, and
going back to one keeps the one it replaces. Anything new that replaces a world
calls `worldKeep` (or `worldAside`) first. What did not open is said once,
after ▶ Play, on a card that says where the world is and never what was wrong.

**Which copy is the newer is not read off two clocks.** Every copy that goes
up has its moment (`updated_at`), and a world remembers the one it last wrote
or read (`cloudTag`, saved as `cloudAt`): another moment there means another
device wrote. This device's own earlier ones do not (`cloudWere`): a question
asked while a copy is on its way up is answered with the one before it, and a
phone that woke took itself for the old one. `cloudAdopt`'s comment holds the
rules. A device nobody has touched for two minutes gives way to the one being
played (`cloudBehind`: back to ▶ Play); two being played each go on, and what
one writes over is kept. The app on a phone is days behind the site: a world
with a block it does not know opens in part there, and its half never goes up
over the whole (`cloudShut`).

**Nothing is written while the page is away** (`saveLeave`, `saveBack`): the
world stands still then, and a tab or a phone that wakes looks round first. The
whole world goes to the account at most every 45 seconds and on leaving
(`cloudSoon`), not every eight. A write answers 201 with NOTHING in it, and
`sbRest` read that as JSON: every sign-up and every published level said it had
failed when it had not. A fake server in a suite answers the same way.

The service worker's update waits for a child who is playing (`boot.js`).
`saveOff` before any reload that follows a change to the save, or the page
writes itself back on the way out. Safari clears a site not opened for a week;
that is said on Account & save (`worldNote`), and only an account or a copy
helps.

## 👣 A new player's first hour in the world

Walked tap by tap as a new player (v280, `js/game/firststeps.js`,
`css/firststeps.css`, `test/first-world.js`). What was wrong with it, so it
does not come back: one Chop gave nothing (a tree takes three swings), every
step was a toast gone in two seconds, "with a loop" was done by an EMPTY
loop, and **the first order could not be filled** — by the program the game
teaches, 0 of 9 in six new worlds; by the best one, 5 of 9 — while it was the
step that opens the village, which opens most of the game.

**One 🪓 ⛏️ ✋ block brings the whole tree down** (`r.again` in `tickRobot`):
the swings, the ticks and the battery are what they were, the block is done
when the node is. A program from before that asks for the swings one by one
(`Repeat 3 {Chop}`) passes over the ones already made at no cost (`r.fell`,
`fellAhead`), so no saved program is a tick slower.

**The journey is seven steps, each done by what HAPPENS**, never by what the
program looks like: a log in the bag, a coin, a loop's second round
(`totals.laps`, `lapStart` in `interpreter.js`), a whole bag sold
(`totals.bags`), a second robot, an order. A block arrives at the step that
asks for it, on a card that says what it is for: loops with the first sale,
❓ If once a loop has gone round (`checkUnlocks`, `fsFirstSale`, `fsLogic`).

**The step stands in the editor** (`#fsGoal`, over the program, on the row of
undo): what to do, the blocks it takes, a ✓ on each that is in, and ONE pulse
(`.fs-next`) on the next thing to tap wherever that is by now — the seam's ＋,
the block in the picker, the place, "Put the 4 blocks above inside", ▶. It
reads the program (`fsReads`), so any way that works is right, and one that
cannot work says why on the block that is wrong. It is advice: it never
writes the program without a tap and never locks anything. A new pulse is
scrolled into sight once (`wedReveal`). It goes on through the shop, the
first order and the village's first building, then never shows again.
**`test/first-world.js` is a player who taps nothing but the pulse**, with
real taps in both languages, from an empty program to that building: a new
step, or a control moved from under one, has to keep it walking.

**An empty loop or ❓ If offers the blocks beside it** (`wedScoops`): one tap
puts them in, one undo takes them out. **A new robot says it has no program**
(`fsWelcome`) and offers the one that works. Both are for everybody, not only
for beginners.

**An order asks for what this player can bring** (`orderSize`, `mktPool`): the
first is two bags of what they already sell with no clock (`calm`), the next
one small, and each filled asks for a little more, each run out a little
less. A minute's rest after the first, two and a half before any news: the
village opens there. Measure a change to these with the taught program, not
with the best one.

A card about any of this goes through `fsCard`: over the world, or over its
editor when the player is watching there and picks nothing (`fsFree`). While
the first steps last 🧩 Code opens on 🧩 Blocks (`fsEarly`), not on 📜 Rules.

## 🎓 An Academy lesson is one screen

Since v252 (chosen from mock-ups, "A") a lesson is a scene, not a half sheet
with tabs (`js/game/academy.js`, `css/academy.css`, `test/onboarding.js`):
the robot says what to do in a bubble over the board (`#mgSay`, the
`ACAD_SAY` table, Hebrew in `i18n.js`), the board, then the program and the
palette, then ↺ and ▶ — no tabs, no size to choose, no top bar. Everything
hangs off `#editor.acad`, which `academyEnter` → `acadLayout` (and `lvOne` for a level) puts on
and `mgEnter`/`mgExit` take off (`acadOff`). The first six lessons
(`.acad-core`) also hide Step and the speed. The lesson card is behind the
bubble's ? (`#mgSayHelp`) and takes the program's place (`.ls-pop`).

**The engine stays on its Board tab.** `mgDraw` returns early while
`#boardTab` has an inline `display:none`, so a layout that switched to
Blocks drew nothing until the first run, and the board then grew. The
stylesheet shows `#blocksTab` too. `acadBoardRoom` sets the board's share
(`--acad-h`) from the board's own cells, the time machine's strip included,
and never lets the palette be cut: every block a lesson hands out is on
screen (one flat row, no category names).

**A run that misses is answered with what went wrong, by the robot** (v281,
`acadWhy` in academy.js; walked as a new player, every miss had been told the
same sentence). It was there, so it knows: how many steps short, the 🚩 on its
right, a 🪓 that only ever met air and how many steps too soon, a loop that
chops and never walks, a ❓ that is not about the 🌳. The interpreter counts
what a run saw for it (`st.saw`, `mgSaw`) and no rule reads that. One thing at
a time, first what happened and then what to do; never a toast as well; ▶ on
no blocks, too many or an endless loop goes through the same bubble
(`acadCant`). Words that stop being true go when the program changes
(`acadStill`). `test/lessons.js` breaks every lesson the ways a child does and
holds the robot to the right line in both languages: a new line needs its row
there, and two lines may not differ by an emoji alone (`norm()` drops them).

**Lesson 6 has flowers, because a question needs a reason.** Its row was trees
with gaps, a 🪓 on nothing costs nothing, and lesson 5's program won it: a child
graduated from ❓ If without using one. `proj.flowers`: a 🪓 with no tree to take
cuts the 🌼 in front of it (`robot.cut`), and the run ends there (`st.broke`).
The suite tries all 82,882 programs of five blocks without an ❓ If. No Turn is
handed out: with one, five blocks can side-step the flowers.

**The win card says what was learned** (`ACAD_WON`): the thing the child can do
now, and the block that does it, drawn as the block. Lesson 5's is the numbers
of the run that won it, "3 blocks did the work of 10!".

**A level is one screen too** (v256, chosen by the owner from mock-ups):
`lvOne()` (academy.js), called at the end of `mgEnter`, puts `.acad` and
`.acad-lv` on every level PLAYED — chapter levels, build projects,
community, friends' and your own, and since v260 the Tower (`mode3d`), the
Cyber Lab (`cyber`) and a 🐍 lesson (`pyl`) too. Not a lesson (academyEnter
does its own) or the designer (`mgEnterCreator` calls `acadOff`), which is
the one screen that keeps its tabs. The bubble says the level's `desc` and
"❓ question", folded at three lines with a "More" (`lvSayFold`; a Cyber
level's words run to eight, and took the board's room) that a tap on the
bubble opens (`lvSayFlip`, the board refits to what is left); the Cyber
Lab's codes-tried line is counted in the board's room (`acadBoardRoom`), the
Tower's camera stands in the corners of its sky. The 💡 (`#mgHintBtn`) moves into
the bubble and its card takes the program's place (`.hn-pop`, the board
keeps its size: `mgFitBoard` reads `--acad-h` while a card is up); ↺ ↻
(`.ed-btns`) move up into the header beside a 🐍 (`#edPy`) that swaps the
program for its Python (`.lv-py`; with the keyboard up the board steps
aside). `acadOff` → `lvHome` puts all three back. While `.acad` is on, the
tab handler in `hud.js` keeps `#boardTab` inline `flex` whatever tab is
asked for, so a `setTab("blocks")` from a hint or the time machine never
stops the board drawing. `acadOn()` is true for both, so `acadMiss`,
`acadRun`, the resize fit and the palette's scroll-into-view all apply.
The strip under a level's board scrolls (a bug level's way back, costs).
`test/comfort.js`.

**In a level a new 🔁 Repeat or ❓ If takes the next blocks** (`addBlock`
in editor.js; the world has its ＋ seams): it is picked as it lands
(`selAuto`), and at the end of its blocks stands the SLOT (`edSlot`), a dashed
row "new blocks go in here" with ✓ Done on it. Where the next block goes is
said where it goes, once, and never by a line that floats over the loop's own
− 3 +. Done, or a tap on the block itself, goes back to the loop it sits in
(`selDone`): "repeat: if: chop, done; move" is how the program reads, and doing
exactly what the old line said put the Move after the 🔁. 🗑 keeps the place of
the block it took (`selHole`, the same slot), and the next blocks go on from
there like a caret. ↑ ↓ move a block one line as the program is read, into and
out of loops (`moveSel`). ▶ lets go of a block picked by hand (`edRun`). An ❓ If
tapped in asks its question at once (`wedAsk`), of what this board can answer
(`mgCondList`). In a lesson a double tap deletes nothing, and the first ❓ If
has no Else to read.

**A carried block lands where the line stands** (v281, `dropPlaces` and
`computeDrop` in dragdrop.js, `test/carry.js`), in the world, a level and an
open rule. On a row the row says: a plain block's top half is before it, its
bottom half after it; a loop's middle is inside it, at the end, and its bottom
edge is the first thing in it. Anywhere else it is the nearest line, and lines
that all but touch (the end of a loop, the place after it) are told apart by
how far in the block is held: straight down keeps it as deep as it was. "Not
on a row" used to mean the end of the program, so every gap between two rows
sent the block there. The block in the hand is as wide as its words, or it lies
over the line. A block let go where it was is no move and no undo. An Else is a
place too (`data-els`: the row, or the world's "＋ Else"); an empty one in a
level is ONE row, "Else · when the answer is no", which opens its slot when
tapped (`lvFollow` brings the slot into sight). On a board a block that has
landed is let go, or its bar lies over the rows it was put between.

**Every block a level hands out is on screen** (v275, the owner: "make the
UI/UX more comfortable"). A level's palette used to stop at 132px and
scroll, and on 21 of 50 levels at 440 (25 at 390) blocks were under a fold
nobody saw — 7 of the Algorithms chapter's 15. The palette is whole, as in a
lesson, or it is not there at all (`.lv-away`, below): never cut. Where it does
not fit under the whole board (the Algorithms chapter and the Cyber Lab at 390)
the level opens the way writing looks, board stepped back (`lvFitDesk`,
`lvMini(true,true)` with no slide), and ▶ makes it whole as ever.
`test/level-desk.js` §11.

**A name is picked in the game, never by `prompt()`** (v275). A chip that
names a variable (`WED_NAME` in world-editor.js: a Set's, a Read's, a
compare's, a function's argument …) opens the same picker as a place or a
question, in the world and in a level: the names the program already uses
(`wedNames`), two free letters, and a field for a new one with Use, the
green commit. A 💬 Say's words are the field alone (`text`). The name is
cleaned the way `promptName` always cleaned it, and one pick is one undo.
What a function takes in and what a call catches are picked there as well
(`wedMany`, values.js); the designer's own questions are `askWords` ("The game
asks", below).

**A level's program is written on a desk, and the board steps back while
it is** (v259, chosen by the owner from mock-ups, "C";
`/mnt/project-files/level-desk-sketch`). His phone (440x956) showed 3 of a
nine-block program once a block was picked, a 390 phone none. The desk is
`#blocksTab` as a surface of its own (`css/academy.css`) running down to ▶:
`lvDesk` puts `#lvHead` at its top with the count ("9 / 11 blocks", the
number its own node for the Hebrew) and moves `#mgStars` there from over the
board (`lvHome` puts it back). A tap on the palette or the program is
writing: `lvMini(true)` puts `.lv-mini` on, and the board is the SAME canvas
drawn smaller by `transform:scale(--lv-k)` from its top — `mgFitBoard` keeps
fitting it to `--acad-h`, so it never refits, blurs or jumps back a different
size. ▶, ⏭ (`mgRun`/`mgStep`) and a tap on the small board make it whole; a
hint card, the lesson card or the 🐍 listing has it whole while up (the CSS
asks `:not(.hn-pop)…` and `lvMini` refuses). Only the desk's TOP moves —
the palette and ▶ stay put, on the way too: `lvMove` slides the desk from
where it was and its palette the other way, and the palette (above the
program well) and the action bar (above the desk) cover what overhangs;
going down, `--lv-fill` paints what the desk and the well uncover in their
own colour. A picked block's actions float over it (`lvSelPlace`, called
from `updateSelUI`): above the block or under it, whichever lies on fewer
other buttons, with a tail; hidden while it runs, slides or a block is
carried; no line under them. The program's click listener is a CAPTURE one —
a block's own tap handler stops the click. What of the robot stands past the
board's top edge (its antenna, in row 0) is drawn on a strip of its own that
sits on that edge and steps back with it (`mgOver`): the board stays whole
cells. `test/level-desk.js`.

**The program has the room** (v288, `test/code-room.js`). The owner, for the
second time: "in some of the levels you see nothing of the code you have to
write, because there is no room for it … nobody will play this". His phone is
one of the tallest there are, and it was after a run that MISSED: a row and a
half of a program of six, between a whole board and four rows of blocks; in 43
of 71 lessons and levels less than three rows. v275 had made the palette whole
there, and v286 had made room again but asked how short the phone was, so only
short ones got it. **Now the program is asked, never the phone: does it fit its
well (`lvOver`)?** Where it does not, what is not needed just then steps aside:

- while it is WRITTEN (`.lv-mini`), the words: the bubble folds into its own
  button beside the small board (`.lv-hush`), and is back with the whole one;
- while it is WATCHED (the board whole: ▶, ⏭, after a miss, a level that opens
  with a program in it), the blocks (`.lv-away`, `lvAway`), and "＋ Add a block"
  (`#lvBlocks`) stands in the desk's head. That, or a tap on the program, brings
  them back. Never in the first six lessons, whose words speak of "a block
  below", and what the robot has to SAY brings its words back (`acadCant`).

A program that fits moves nothing. The whole board leaves the program a little
more than half of what the two share, three rows at the least (`see` in
`acadBoardRoom`). And nothing on this screen has a row of its own that could
stand in another's: a function's tabs are in the desk's head beside the count, a
run's variables are signs on the board's front edge (`#mgVars`; `#varWatch` is
the world's), the Tower's camera is in its sky. A new line over the program is a
row of the program's: the suite writes every level's own answer in, runs it,
misses, and counts the rows that are left, on his phone first; it counts a 🐍
lesson's lines and the designer's rows too, and runs in the pull request checks.
**So look at a level after a miss, with its answer written, not as it opens.**

A − or a + moves nothing (three quick taps on a + used to land on three
different rows): a number is set where it is seen and tried again. Any other tap
on the program steps the board back, and the row that was tapped stands still
under the finger while the desk opens round it (`lvKeep`). The list goes by
itself in two cases only: to the block that is running, and to the one the robot
asks about after a miss (the third thing `acadWhy` returns).

**Every minigame has the desk** (v260: "not in all the parts of the
minigames' code", with a lesson on screen). The desk is the class `.desk`,
not `.acad-lv`: `acadLayout` puts it on an Academy lesson and `lvOne` on
everything it takes, so a lesson, the Tower, the Cyber Lab and a 🐍 lesson
all write on the desk and the board steps back the same way. A 🐍 lesson has
no blocks: `lvOne` opens it on the listing (`.lv-py`), and `lvDeskEl()` says
which tab is the desk, so `lvMove` slides `#pyTab` with `#pyKeys`/`#pySnips`
the other way and a tap in the listing is writing. It has no 🐍 to leave it
(`#editor.pyl #edPy`), the tab handler in `hud.js` will not take `.lv-py`
off a `.pyl` lesson whatever tab is asked for, its bubble keeps the ? for its
card (`acadCardHook` makes the card's ✕ close the pop, not the lesson), and
there is no tab for the nudge to point at — the empty editor says the first
line itself.

**The language is the device's** until the player picks one: `langDevice`
(`save.js`) reads `navigator.languages`, and nothing is stored until the
English | עברית switch on the first screen (`#langPick`, `boot.js`) is
tapped. English from Hebrew reloads; Hebrew applies in place. The iOS app
declares both (`CFBundleLocalizations` in `Info.plist`), or WKWebView may
report only English.

## 📱 A short screen

Since v286 (`test/short-screen.js`). An iPhone's page is 844 tall in the app
and 664 in its browser, where most players meet the game; in the app its notch
and home bar take 81 of the 844. Every suite ran at 390x844 with neither, and
in the browser 36 of 71 lessons and levels opened with blocks under the bottom
edge. **Look at a change to a screen at 390x664 and 360x640 too, and with the
notch (`:root{--sat:47px !important;--sab:34px !important}`), in both
languages.**

**`.snug` goes by the room there is, not by the phone** (`acadSnug` in
academy.js, under `SNUG_ROOM`). Air gives way, never a control's 44px: a row's
padding, the strip under the board (`lvStrip`). It is one or the other: every
block under the whole board, or the level opens with the board stepped back
(`lvFitDesk`, a lesson too). What is still missing the small board gives, for
the blocks and then for three rows of the program (`lvSqueeze`, down to
`LV_MINI_LEAST`), then the words fold at two lines (`.lv-lean`), and what even
that leaves, in an iPhone SE's browser, fades at the edge (`.lv-more`). The
board is not fitted while the words or the blocks are aside (`acadBoardRoom`
puts them back to measure), or it comes back another size. `.snug` is for air:
what the PROGRAM needs is asked on every phone ("The program has the room").

**The board does not move, not on ▶ and not on a miss.** Three things moved it.
Words measured in the task that wrote them are not the words that will stand
there: emoji turn into pictures and English into Hebrew when the task ends. So
`wordsNow()` (academy.js) before measuring, in any code that does both.
Reduced motion was a `.01ms` transition, which is still a transition, a frame
late for whoever measures: it is `0s`, and so is an animation (v300: what landed
was drawn once at its first frame, half its size). And half pixels: a chip's ▶ is taller
than its ○, so `mgFitBoard` counts rows in whole ones.

**A miss is said once**, by the robot in its bubble, with several inputs too
(`acadMiss(st,tried)`). Two toasts used to lie over it, one of them its own
sentence. The designer has no bubble and keeps them.

**In the world ▶ is watching and the program is writing** (`wedWatch`,
world-editor.js). The half sheet is never under 520px, or there is nothing to
write in, so on a page under 780 tall it is most of the screen, and "now watch
your robot" was said over a robot nobody could see. ▶ steps it down to a true
half (`#editor.watch`): only its top edge moves, ■ and the tabs stand still. A
tap in the program, ■, the end of the run (`WATCH_REST` later) and a NEXT step
that points into the program bring it back. The robot that is followed stands
in the middle of the strip of world that is left (`camEye`, render.js), never
at a share of the screen.

**The strip of world over a level or a page is a picture** (`worldBehind`,
input.js): a finger that missed the ✕ picked another robot. And the world's
news waits for a building's card too (`newsCalm`, fx.js).

**A wide window** has a page's rows in a column 960 wide (`apple.css`) and the
menu's places four to a row (`art.css`): at 1280 the Play page was one picture.
The shop is a page there like the others: from 920 wide it was half a panel
hanging in the top corner (v287).

**A phone held sideways is asked to be turned** (v287, `#turn` in `index.html`,
"held sideways" in `css/art.css`). On a page 340 tall the first screen had no
▶ Play in view and a lesson no block. The card is up from the first paint, by
CSS alone, and its media query asks for a finger, a low page and a LONG one
(17/10): a tablet, a laptop and a big phone unfolded with its keyboard up are
none of that. In the apps the screen does not turn. `early.js` says its words
and sets `sideways` from the page's own size, in the same numbers as the CSS
(change them together), and its `resize` listener has to stay the first there is,
because the others ask it: while the card is up nothing is fitted to that shape
(`academy.js`), drawn (`loop.js`) or said (`calmNow`), so everything is where it
was when the phone stands up. A page that changes size for any other reason, a
turned tablet or a pulled window, has to end up as if it had been opened that
way: a board that stepped back by itself is asked again (`lvSelf`), and so is
the 🐍 listing's room.

### The skills pack

`.claude/skills/` holds Emil Kowalski's set (github.com/emilkowalski/skills,
at 85e8e23), byte for byte. Seven of them fit this codebase:

| skill | when |
|---|---|
| `apple-design` | the house rules above — load it before UI or motion work |
| `animate` | building a new animation, web, from scratch |
| `review-animations` | judging motion that already exists (`/review-animations`) |
| `improve-animations` | a whole-codebase motion audit, read-only |
| `find-animation-opportunities` | what here should move and does not |
| `mobile-native` | the CSS and meta fixes that stop a web app feeling like a browser |
| `animation-vocabulary` | naming an effect you can only describe |

Three are for stacks this project does not have and should be left
alone here: `animate-expo` (React Native), `ask-sonner` (a React toast
library), `write-swift`. Two more only run when you type them:
`/pick-ui-library` and `/prototype`, both of which assume React.
`emil-design-eng` is the philosophy the rest are built on.

`.claude/skills/performance-cheatsheet.md` is a one-page table from the
same repo — the fifteen lines are worth reading once.

## The tab bar

Four tabs along the bottom — World, Play, Create, Me (`js/game/tabbar.js`,
`css/tabbar.css`) — replaced the ☰ and its menu. Play, Create and Me are
the menu's three groups, one per tab: `hubOpen(tab)` shows one group in
the same `#hub` sheet (`hubOpen()` is the tab you were last on). World is
the tab with no sheet. Sheets did not change: they still rise and sink,
and tab to tab is the same in-place `swap()` as Back (`navTab` in
`nav.js`), stepping in from the side of the tab pressed.

**Which tab is lit is read from what is open, never stored** (`current()`
in `tabbar.js`): a page lights its tab however it was reached, and Back
from it lands there. A new destination sheet needs an entry in `PAGE_OF`
there, its id in the padding list in `tabbar.css` (its content stops above
the bar), and in `WATCH`. A screen that is a task of its own — a level, the
code editor, the wear maker — is in `OWN`, and the bar steps
aside for it (`body.tb-off`).

**The top of the world is `css/hud.css`, and only that file — ONE row,
and its shape was chosen by the owner from mock-ups: the medallion.** The
level is a gold medallion at the corner with its number on it and a ring of
XP round it (`--p` 0..1 on `#lvlChip .sk`, written by `hudRing` in `hud.js`
only when it moved); a slim bar of what you have runs out of it
(`#statCap`: 🪙 coins with commas via `hudNum`, 🎒 the bag — amber near
full, red when full — and ⚡ the battery where there is room); then the
market and the order as RAISED buttons (a lip like Run's), each its own
colour because they open two different screens; 💡 and 🎯 the same raised
round buttons in the column on the right. Rejected on the way, so not to be
tried again: a second row for the market and the order (v227, too much of
the screen) and a plain pill of chips (v228, read as no change). A row too
wide for its phone folds what matters least (`hudFit`): battery, rate, the
medallion, then the 📈 — never coins, the bag or the order clock. Nothing
may stick out past the row's right end, not even an invisible hit area, or
`hudFit` reads it as overflow and folds everything.

**Everything floating over the bottom of the world stands on the bar:** the
Code|Build|Run row, the journey card, the build palette, an object's menu
and the coach are placed from `--tb-space`, never from `--sab` alone.

## 🧩 The world's editor and 📜 Rules

The OPEN WORLD's editor (`js/game/world-editor.js`, `css/world-editor.css`,
`test/world-editor.js`) is the same blocks and program as a level's, put
together differently; everything in it asks `wedOn()` (no level open) and
a board is left exactly as it was. `renderPalette()` puts `#palette` in the
＋ picker (`#wedPickBody`) in the world and back at the bottom of the
Blocks tab in a level — one palette, two homes — so the program has the
sheet. Every seam has a ＋ (`wedGap`, drawn by `renderList`, which now
takes the list's owner and which list); a ＋ remembers WHERE as the owner's
uid and `body`/`els`, never an array, because an undo replaces every
array. `addBlock` takes that seam first (`wedTakeIns`) and otherwise goes
where it always went. A 🚶 Walk To's place and an ❓ If's question open as
pictures (`wedChoose`), in a level too since v275 — there the choices are
the board's (`mgGoList`, `mgCondList`; "Compare numbers" only where the
level hands out a variable, `wedLvVars`), and a new If on a board asks
"blocked", never the world's "tree ahead". The fleet is a
row of faces (`wedChips`, drawn once by `drawStill` and cached), ▶▶ ALL
runs or stops every robot with a program, and the map rings where the
Walk To being edited goes (`wedAimDraw` under the robots, `wedAimLabel`
over them, only on the Blocks tab and not while running). Its header is 87
tall and a page's 71, because a face has a name under it: in 71 the faces
stood 3px under the sheet's grip ("really crammed", v291). The row under it
gives the program most of that back. The plates and the
three buttons are one line, ten clear pixels under the grip at the least.

**In Hebrew the world's program reads right to left** (`direction:rtl` on
`#programEl`, world only, v247): a block is a sentence, the way a rule is,
so the word is on the right, its choice on the left, and the rail with its
＋ down the right. The rows of buttons round it do not move. Write
start/end in `world-editor.css`, never left/right. A rail is its block's
colour; the chips that open as pictures carry a ▾; an empty Else is one
slim row (`wedElse`); is/is-not is a switch over the questions in the
picker (`wedSeg`), so the block shows only "not"; and "From a variable" is
a tile in the place picker, not a 📦 on every Walk To.

**📜 Rules is where the world's program is edited** (`js/game/rules.js`,
v248, chosen by the owner from mock-ups: "the rules ARE the editor"). A
third tab, world only, and the one the world's editor opens on once there
is a program (`rulesDefaultTab`; a player who picks 🧩 Blocks by hand is
left there, `rulesPref`; one still on the first steps too, `fsEarly`). It
says the program as "when … → do …" — the
top-level loops are sections, a row of plain blocks is "Always", an If is
"When", an Else holding only an If is "Otherwise, when", an If whose whole
body is an If is "When A and B", repeats are ×n, and blocks after a ♾️ are marked as never
running. A loop INSIDE a section that asks a question (or holds a loop that
does, or does more than two things) is a section of its own (`rlSub`): its
pill a size down, its rules a step in on a rail in the loop's colour. The
owner's ×y loop round an If and its Else used to be one group chip the
size of the screen (v249). Any smaller loop is still a group chip.

**A rule is ONE line until tapped, and opens where it is.** The open rule
draws its own list with the editor's `renderList` (an "Always" rule only
its run, `{from,to}`), so its ＋ seams, pickers, selection bar, drag and
undo are the 🧩 Blocks ones — there is no second editor. Its conditions
are chips that open the question picker; 🗑 takes the whole rule out and
the If/Else chain closes up; "＋ New rule" adds an "Otherwise, when" before
the last Otherwise (or a ♾️ with an If when there is no program). The open
rule is remembered by its blocks' uids (`rulesOpenK`), never an array: an
undo replaces every array. The bar of a block's actions (`#selActions`) and
the row over the program (Main · A · B, cost, ↺ ↻ — `.v5-edrow`) move into
this tab while it shows and back to 🧩 Blocks after (`rulesBarHome`);
stylesheets name them as `:is(#blocksTab,#rulesTab)`. A drag inside an open
rule drops only in that rule (`dragHost` in `dragdrop.js`). Its short words
are in `SCOPED` under `#rulesEl`; a rule reads right to left in Hebrew
though the page does not. The suite checks two hundred random programs:
every block in some rule, and drawing the rules never writes the program.

## 🏘️ The Robot Village

The long goal after the journey (`js/game/village.js`, `css/village.css`,
`test/village.js`). When the journey's last step is done the bar in the
world does not vanish: it asks for the next of six buildings — Builders'
Camp, Sawmill, Charging Station, Forge, Robot Factory, Town Hall — and the
village page (a page of `#projects`, on the Me tab) shows the plan.

**One build site at a time.** The site is an object on the map
(`type:"site"`), solid, and a 🚶 Walk To target (`"site"` in `TARGETS`,
`robot.walk_to("site")`); ⤵️ Drop facing it hands over only what the
building still needs and the robot keeps the rest. The page can also send
what the 🏦 Bank holds. When nothing is missing — and, for the Forge and the
Town Hall, the fleet is big enough — the player MAKES the building and says
where it stands ("The buildings are big", below), it goes up (`villageRaise`),
and the next site opens at once so the robots have work.

**The powers are read where the rule lives**, never written into it once:
`villageTreeMul` (robot.js, loop.js), `villageCharge` (loop.js),
`villageBag` (shop.js). The Factory's free robot and the Forge's +2 on the
bags that exist are the only one-off changes. State is `player.village`,
read through `villageState()` because a save can come from a file;
`villageSync()` puts the map back in line with it.

The amounts are set so a fleet running loops gets there and one robot
driven by hand does not — that is the point. Change them with that in mind.

**What a building needs is one set of rows, drawn in three places**
(`villageNeeds` → `villageNeedsHTML`, numbers by `vnFill`, in place): each
resource delivered/needed, how many are still missing, and how many are in
the 🏦 Bank and the robots' 🎒 bags (striped on the bar beside what was
delivered); the fleet is a row where a building asks for one. The journey
card shows them as chips (`step.chips`, never a total like "23/70"). A tap
on the site or on that journey card opens the
**build card** (`#vilCard`, `villageCardOpen`) over the world where the
journey card stands: it grows out of the tap, the camera glides so the site
sits above it (`camAim` in `input.js`/`render.js`, let go by any drag), and
✕, Back, Escape, a tap elsewhere or any sheet closes it and hands the camera
back. The village page's strip of six is buttons: any building, built or to
come, shows its own card (`villageSel`). `test/village.js`.

### The buildings are big, and the player makes them

Since v290 (`js/game/town.js`, `town-art.js`, `workshop.js`, `rooms.js`,
`css/town.css`, `test/town.js`), asked for by the owner and picked from
mock-ups: bigger buildings, a room inside each, the player says where it stands
and makes it in HTML "like the clothes maker, but more closed, so that everybody
ends with the same result".

**Six tiles, one record.** A building or its site is three tiles wide and two
deep. Its record is the middle of its front row, where the door is
(`{type:"vill",id,w:3}`); the other five hold a filler (`p:1`), so walking,
dropping and growing back ask nothing new. **Anything that counts buildings on
the map skips `p`**, or it counts six; `townMains()` is the list, `townAt(x,y)`
the building a tile belongs to. Fillers are worked out by `villageSync` and
never saved, and a save from before is a village on single tiles that grows
where it stands. The harbour and the boat have no `w` and stay one tile.

**The player says where** (`townPlace`): the new building waits at a free place
of the game's choosing (`villageSpot`, near `VIL_SPOT`), is dragged by the point
that was taken, or sent by a tap, and "Move it" inside its room does the same
later. `townWhy` is the one judge of a place and names the reason: water, a slope,
another building, too close to home, or somebody shut in (every robot, door and
workplace has to stay reachable). That last one is asked of the world as it is
now, walked again as the building is carried (`townSay`): the robots go on working
and trees go on growing back behind the card, and until v297 every tree that had
grown back counted as somebody shut in, so ten seconds after the robots stopped no
place on the map was good. Trees under it are cleared and grow back when it moves
away. `test/town.js` places six buildings in each of thirty worlds.

**The workshop is a page with one value missing** (`WORKS`): five or six parts,
a few lines of real HTML or CSS each, three answers to tap. A wrong one is DRAWN
as that value would draw it, over the plan, and the robot says why; the right
one snaps in and it says what the word does. Nothing can be broken and nobody
is stuck. The parts are the very picture on the map (`town-art.js`: `parts`,
one unit is one pixel of the world), so change a building there and its plan,
its wrong answers and its room follow. Leaving half way keeps the parts made
(`v.mk`). Its sentences are in the file in both languages (`twL`, `[en,he]`,
code in backticks), as the Python tab's are, and `SKIP_IN` in `i18n.js` keeps
the dictionary out of it.

**A tap on a building goes in** (`roomOpen`): one painted room each, and what
the building gave is in it, its doors with an arrow on their sign (the Forge's
is the Tower). It is painted once; what lives in it is a second canvas. It is
not a `.sheet`: `nativeBack`, `calmNow`, `worldHidden`, the tab bar and the
sound each ask for `#room` by name (and for `#deep` and `#chase`, the only others),
and a screen built that way again needs the same.

**One building a day**, counted from when the last one went up (`v.up`, then the
first 4 a.m., `villageCanMake`); until then the full site says "You can make it
from 4 a.m.", never a countdown. The first is made the moment its wood is in,
and a save with no `v.up` has nothing to wait for. A test about something else
sets `window.ccBuildNow = 1`: raised at once, no workshop.

## 🥕 The town works

Since v294 (`js/game/jobs.js` rules, `jobs-map.js` ground, signs and people,
`jobs-ui.js` card, strip and bar, `jobs-art.js` pictures, `css/jobs.css`,
`test/jobs.js`), asked for by the owner ("what is a player meant to do in the
open world?") and picked from mock-ups. Measured on v290: ONE program of eight
blocks, only its nouns changed, did all six buildings, the harbour and the
first boat. The world asked for more and never for something ELSE. So a
building opens a **place of work**, and each takes another program because of
what changes there by itself:

- **the Field** (Builders' Camp): beds dry one by one, and watering a wet one
  only puts off the moment it dries. "Water everything" grows next to nothing;
  ❓ If "dry here" is the lesson. 🚶 Walk To "next bed" goes bed by bed, dry or
  not: the looking is the program's.
- **the Sorting Yard** (Sawmill): a plank off the belt goes in the crate of its
  colour, If and Else.
- **the Post** (Town Hall): 📖 Read the number on the letter, Walk To the house
  with that number (a Walk To from a variable). Both open
  with the Town Hall, before the rest of 🧠 Memory (`ISL_TEACH`), as 🚿 Water
  opens with the Field (`unlocks.water`, in `checkUnlocks`).

More places (a chain of two robots, an oven, a packing floor) are to come, each
its own release: a new one is a row in `JOBS`, its shape in `jobShape`, its four
verbs (`jobCollect`, `jobWater`, `jobDrop`, `jobRead`), a gate in `jobGates`, its
words in `JOB_TXT`, `TOWN_SAY` and `JOB_NIGHT`, and what it needs in `jobNeeds`.

**A mistake costs nothing and says what it was.** The plank goes back to the
belt; the robot says it (`jobSay`), and the card and the strip keep it for a
while (`jobSlip`). Nothing is ever lost and nothing runs out: a place never
ends, has no clock and asks nobody to hurry. Its sign says how many in the last
minute, its card the best minute there was (a new best turns the sign gold, no
toast), people move in as the work goes on (`jobFolk`; only the first is
announced), and for coins and residents it grows.

**The record is `player.jobs`, the map is worked out from it** (`jobsSync`, at
the end of `villageSync`), as the buildings are. Every tile of a place holds
`{type:"job",id,p}`; `p` keeps it out of the save, so an older version sees
plain ground. The row before a place is its own as well (`p:"front"`): the sign
stands there and no tree does. It is put near its building where a robot can
walk to all of it, never behind a building, with room for its next size where
there is any, and "Move it" on its card is the building's own placing mode
(`townPlace("move",id)`).

**What the town makes is never in a bag or a bank** (`GOODS`, read through
`resOf(k)`, never `RES[k]`, wherever a site's needs are read). It goes straight
onto the boat, whose load asks for vegetables and planks from the first voyage
after both places opened (`sail`): a list half filled never changes. A night
works there too, and changes neither the sign nor the best minute.

**The strip over the program** (`#fsGoal.job`) shows the blocks that are still
missing and nothing else, opens the picker at the right seam, and once they are
in it turns into how it is going. `jobNeeds` reads the program however it was
written. In the pickers what this robot's place takes stands first, and while its
program is written the camera is on the place, not on the robot (`jobEye`): the
beds and the crates are what the blocks are about.
`test/jobs.js` starts from an empty program in both languages and taps only the
strip, until the robot works. Whatever changes a block's place or a picker has
to keep that walking.

**The ten treasures** can be walked to (🎁 in the place picker, until the last is
found). Nothing in the world could reach them before.

## ⛏️ The Deep

Since v298 (`js/game/deepgen.js` the cave and its laws, `deep.js` what is kept and
what the town has of it, `deep-ui.js` the screen, `deep-art.js` the pictures,
`css/deep.css`, `test/deep.js`), picked by the owner from a playable demo
(`/mnt/project-files/the-deep/`). It is the answer to "once I have written the
code for a place it works for ever, I have ten robots that supply everything and
nothing left to do". Every answer before it, the village, the boat, the places of
work and the orders of v296, was one more request of somebody's, and a program
that meets a request is right for ever. He played the orders and said so: "a
plaster on the problem, we just added something else the player now has to do".
So here is a program that is never finished: **one robot goes down a cave with no
end by one set of rules, and stops at the first thing nobody has told it.** How
deep it gets is how good the program is.

Since v299 the tower has a card with two ways down (`deepCardHTML`): this one, the
quiet way, and the one that is run (the next section). He chose to have both, and
was promised that nothing of this one goes: a change made for the run may not
touch it.

**Nobody asks for anything.** No request, no clock, no streak, no price, nothing
that breaks, and never a second robot. A station, every 25 metres, stands by
itself once the robots have brought enough (`deepNeed`: all they ever brought
counts, and nothing is taken). What is found comes up to the town: the spring, the
lamps, an old robot, the tree, then somebody small from every layer. It comes up
once no card is waiting (v301): the card of the day came down over it. Three of them
stand on the map and never more (`DEEP_MARK`), six at the most walk. Ask the owner
before anything there wants something.

**Every fifty metres is a layer with a law of its own**: what stands beside an
opening says on which side the next one is. The journal keeps what was seen, the
player finds the law and teaches it, and every opening the rules explain gets its
✓. A law is never told; a hint is asked for, first where to look, then one rule of
it at a time. Eight are written by hand, one new idea each, the rest are made, and
none comes twice in a cave. Whatever a law asks has to be in the sheet at that depth (`asks(l)`,
three questions a rule at the most).

**`deepgen.js` is FROZEN from the day it ships**, like `daygen.js`: a save holds a
number and a depth, and every opening, law and journal is made again from them. A
new maker is another `g` in the record, and only for a cave nobody has begun; a
record of a maker this version does not know is left alone (`deepKnown`).
`test/deep.js` pins three caves. What a layer looks like and is called is
`deep-art.js`'s and may change.

**Its program is "when, do", and the order it was taught in does not matter**: of
the rules that fit, the one that asks more has the last word (`deepProgram`), so
nobody sorts a list. It is not the world's interpreter and has no blocks. A law holds in its own layer only.

**Whatever stops the robot is said in its words, with the tap that helps**: the
rule about just that, the journal, or the town. A new way to stop needs its
sentence in both languages (`T` in `deep-ui.js`) and its row in the suite. What
was walked before goes by in seconds, by the lift from four stations on (`go`), so
a rule taught at 2,000 metres is seen at work as soon as one at 20.

**The tower never stands in front of the house** (v300, `deepSeat`): it is wide
and tall, and in a town with a Factory it covered the door of the first thing a
player looks at. A world from before has it moved once (`p` in its record), and
where the player put it by hand it stays.

**The screen is `#deep`, no `.sheet`**, as a room is not: `nativeBack`, `calmNow`,
`worldHidden`, the tab bar and the sound each ask for it by name, and the three
sheets that rise in it are in `sheet-drag.js`. Rocky down there is a picture, never
one of `robots[]`. Look at a change after a stop, at 390x664 and 360x640: three
rows of the program, and the robot over them.

It opens with the Builders' Camp, once its Field was seen: the tower goes up, one
card, after the report of a night if there is one, then the bar until the player
has seen the two ways (`deepNews`, `deepStep`). **A suite that starts with a village
sets `player.deep={g:1,o:1,i:1}` and `player.chase={v:1,i:1}`**, or that card lies
over its first tap and the bar names the Deep, and whatever counts the buildings on
the map counts `VILLAGE`'s: the tower, the spring and the tree are `vill` records as
well.

## 🏃 Run, Rocky!

Since v299 (`js/game/chase*.js`, ten files, the first lines of `chase.js` say which is
which; `css/chase.css`, `test/chase.js`). The owner played v298 and named what was
missing: a reason to go deeper, and that "once I changed the code of the right and the
left, nobody touches it again". He asked for simple code written live, something to
deal with every few seconds, in several levels. He played a demo of it
(`/mnt/project-files/the-deep/live/`), asked for it darker and with "programming
questions, with numbers, so that it is really a mission", and had it put beside the
quiet way.

**So here there is a clock, and it is only ever inside a run.** Rolly, a big round
armadillo who wants to play tag, rolls after Rocky. He sleeps until two gates are
passed, waits outside a station, waits while the page is hidden or the game asks
something, and is not there at all on the first level. Caught is a hug: the gems and
the metres were in the save as they came. No streak, no energy, no mission of the
day, never sold. Nothing of it runs in the world, and nothing there waits for it.

**The code is written on the way**, one or two gates ahead of him, about six seconds
to a gate. So a key answers when it goes down, a thing has its key all the way down,
and what cannot be seen over the keys is not asked for yet (`far`, chase-scene.js:
on a small phone one gate ahead, not two). In a station nothing of the way on is
written: its keys stood there for a second and then turned into the dance's, under
the finger. The little programs are `chase-gates.js`'s own, seven verbs, loops and
one question. It is not the world's interpreter, and nothing of a gate is saved.

**One thing in a layer is not live**: at a station one rule out of three, and until
the next one Rocky does that by himself. More of those and there is nothing left to
write, which is where he came in.

**A door asks what a code comes to** (`chase-ask.js`, 37 kinds), or for the number
that is missing in it. Every question has one right answer: the suite reads each kind
a second time as plain JavaScript, so a new kind needs its reading there, and its
`why` in `chase-words.js`, what was missed by whoever got it wrong.

**What there is to go down for** stands every fifty metres: somebody new, with a
power, who comes along and lives in the town from then on (`chaseFolk`; no more than
six walk about, never two of a kind). Three of them were sold a strength that gave
nothing: every strength in `CHASE_POWER` is more than the one before it, and its own
line (`friends[].p`) says how much. Change them together. Gems buy that and Rocky's
looks, and nothing outside the cave.

**How hard it is was measured with a player made of code**
(`test/fixtures/chase-player.js`: how long a child of eight thinks, a coder, how often
each is wrong). They are guesses about people, and the lane `people` holds the levels
to them: a child reaches the first friend, whoever knows gets much further and is
caught in the end as well, and who writes everything right and at once is not caught in
the first two hundred metres. Anything that changes a pace, a gate or a key goes
through it.

**It is dark, and what has to be read stands in the light**: Rocky's lamp, two
lanterns at the gate it is time to write, what glows by itself. The dark is one small
canvas with holes in it over the whole picture (`lights`), so it costs the same
however much is lit. A new thing on the wall needs its light, or nobody sees it.

**The screen is `#chase`, no `.sheet`**, and whoever asks for `#deep` by name asks for
`#chase` too. Look at a change in a run and not at home, at 390x664 and 360x640, in
both languages: the Hebrew one runs the other way. A later version's record is left
alone (`chaseKnown`), and then only the quiet way is offered.

## 🧩 Build with code

Since v296 (`js/game/plans.js` the rules, `plans-map.js` ground and camera,
`plans-ui.js` card, strip and pickers, `css/plans.css`, `test/build-code.js`): what
the player lays by hand in 🔨 Build, a program lays here. A wall of forty is one
loop, and what stands is one block of the next program: a house is twelve blocks,
a street of them seven. It is an idea of the player's own and asks for nothing.
Until v297 the people of the town ordered drawings, 389 of them; those went when
The Deep came. What was built for somebody stands where it stood, with its name
(`PLAN_KIND`, `PLAN_FOLK`: neither list ever loses one, a save counts by them), and
an order half written is now an idea of the player's (`plansClean`).
`test/fixtures/world-v297.json` is such a world, written by v297 itself.

**The robot the player is with goes to the site** (`planEnter`, `siteBot`) while
the site's editor is open, and then back to its own work, at the step it was at
(`planLeave`). `siteBot` has a program, a place and a pose of its own; the rest
is read off the real robot, which stands still meanwhile and is not drawn. `R()`
answers with it, so the whole editor works on a site as it does anywhere:
`edSite()` is how to ask. What puts this world away (a save that loads, a new
game) calls `planDrop`; a level and a night call `planLeave`.

**The robot at a site** moves, turns, builds, goes round and counts (`siteAct`,
`PLAN_CATS`); its ❓ If compares numbers. What gathers is not in its picker and is
left out of what is pasted there (`planGive`).

**Nothing is spent before the player says "Keep it".** The pieces of a run are
ordinary ones with `p:"plan"` on them: never saved, what stood there waits in
`was`, and the next ▶ or the next change takes them off (`planClear`).

**The page is shared by the site and the program** (`planRoomy`): one height
of the sheet to write in, three rows at the least on every phone, and a lower one
to watch in, where the site grows. The camera keeps what is being built in the
strip of world above (`planEye`, `planFrame`). On a low page the world's own top row
steps aside (`body.at-site`).

**A town of pieces is drawn from kept pictures** (`CC_DECOR.put`,
decor-tiles.js): a wall joined to its neighbours is painted once for each way it
can be joined. Painted afresh, thirty buildings cost a frame almost twice as much.

**What was built is a ready-made function** (gifts.js) with `gift:"b:<number>"`,
in a slot of its own (`PLAN_SLOTS`, G to Z, never the player's A to F), and what
it is made of comes with it (`planSlot`). Copied to another robot it goes by its
number (`planTake`). In Python it is `from town import house` and `house()`, and a
piece is `robot.build("roof")`. Its words are in `plans.js` and `plans-ui.js` in
both languages (`PLAN_KIND`, `PLAN_FOLK`, `PLAN_UI`), as the workshop's are.

It opens with the Charging Station (`PLAN_VILL`), in 🔨 Build and on the card of a
building that stands ("Build another"). Nothing on the bar or in the news speaks of
it. `test/build-code.js` starts there in both languages and taps its way to the
second building: whatever changes a picker, the strip or the card has to keep that
walking.

## 🌙 The night shift, the 🏝️ Island Path, and the village that opens the game

v253 gave the player energy ⚡ and a ticket per new level; the owner said
it gave no reason to play every day and no real progression. v254 (chosen
by the owner, "add both A and B") replaced it with two things that feed
each other: the town you build opens more of the path, and the code you
learn on the path makes the night better. Energy is gone (its last calls in
v300) — **learning never costs anything**. Never sold, no ads, no streak, no
countdown.

**The night shift** (`js/game/night.js`, `test/night.js`). A robot that
is running when the game closes keeps working while it is closed (the
save writes `run:1`, `robotResume` starts it from the top), for at most
`nightHours()` — 6, then 8/10/12/14/16 as the Camp, Charging Station,
Forge, Factory and Town Hall stand (`NIGHT_BUILD`) — at one minute of
work per hour away (`NIGHT_WORK`). Nothing under `NIGHT_AWAY` (20 min) is
a night, and a clock put back gives nothing. It is not a second
simulation: the real world runs for a SAMPLE (`NIGHT_SAMPLE`, 4 min of
work) through `worldStep(dt,true)` (`loop.js`, which skips its own tick
while `nightBusy`), in 24ms slices, with every sound, toast and HUD call
muted (`NIGHT_MUTE`); `tickRobot` and `addXP` are wrapped to measure each
robot, and the rest of the night is extrapolated at the sample's rate. A
site robot stops when the site stops needing what it brings (`fullAt`),
and a level-up's coins in the sample are NOT a sale (`bonus`), or they
would be paid again for every hour. Stop reasons: ended, site, full (the
site has everything: a job done, shown green), bag, tired, stuck. The
report (`player.night.r`, read through `nightState`) opens the Today
sheet at the next calm moment: what went up overnight first, then the
totals, then robot by robot with "🔧 Fix the program" (`nightFix` →
that robot's code). "Collect it all" goes back to the world.

**A night fills a site, it does not build it.** A site that has everything is
READY (`v.ready`, stamped with `nightWallT` inside a night); from there the
building waits for the player's hand (`villageCanMake`), and the report has a
row for it with "Make it" on it. Only the harbour and the boat go up with nobody
there (`villageDue`), never INSIDE a night's sample (their coins and XP would be
extrapolated like a robot's): `villageWake` does it after, and their card waits
for the report (`nightPending`). Until v290 a building went up by itself at
4 a.m., and the owner, who had paid for his in the evening and read "Built
tonight" over a site that was still a site, took the game for broken. What is
said about waiting names the hour (`VIL_DAWN`; the strings say 4 a.m., change
them with it), never "tomorrow". No countdown.

**The Island Path** (`js/game/island.js`) is the 59 Puzzle Chapter levels
as one road, one REGION per chapter, on the "puzzles" page
(`renderPuzzleSection` → `renderIsland`). Stops are taken in order
(`islNext`, `islPlayable`); a stop behind you can always be replayed.
Region 2 on opens with a village building (`ISL_GATE`: gap←camp,
keys←sawmill, machine←charger, errands←forge, bugs←factory, algo←hall; the
two after it wait only for the one before), and the road TEACHES the world its
blocks, one at a time (`ISL_TEACH`, below; `islTaught` in
`checkUnlocks`, a card from `islLearned`). Loops and If come from
the world, since Academy lesson 6 already teaches If. A save keeps a
region it already played (`islStarted`). A `side` region (the 🧰 Toolbox) is
beside the road: the next one never waits for it. 🗺️'s art is a grid, so the
path is 🏝️ everywhere.

**Today's three stops** (`js/game/today.js`): a stop is a first solve or a
new star (`todayStop(key)`, from `stars.js` and `mgSuccess`), counted once
a day. The 🏝️ button at the top of the right column (`pwShown`: once a robot
has gone round on its own, a stop is done, or on day two) shows n/3 and a dot
while a report or the weekly chest waits (`pwSync`). The third opens a
card ("See you tomorrow" / "Keep going"). Five days of three in a week
(Sunday to Saturday) open the weekly chest once; a missed day costs
nothing.

**Each village building still opens a mode** (`PW_GATE` in `power.js`):
Camp → Build Projects, Sawmill → Create, Charging Station → Cyber Lab,
Forge → Tower, Factory → Python, Town Hall → Community. A shut tile stays
on the menu, quiet, naming its building, and `hubPage` asks the same
question, so no other door gets in. A mode this save already played stays
open (`powerKept`). The journey is seven steps, then the
village; when a building opens a mode, the bar says "try it" once
(`powerTryStep`). The building's card says what it opens: the mode, the
next region and the night's new hours (`powerGiftHTML`).

## ⛵ After the village: the boat and the new islands

Since v284 (`js/game/isles.js`, `js/game/islegen.js`, `css/isles.css`,
`test/isles.js`). Measured with a child played by a script for thirty days:
the village was complete on day 6 or 7 and the Island Path walked by day 12 to
17, and after that nothing asked for anything. The two halves of the game go on
feeding each other now, without an end. The robots build the **harbour** on the
shore (it goes up the moment it is full, like the Camp), then load the
**boat**. A full boat sails at the first 4 a.m. and by the morning it has found
an **island**, one of two the player chose between; its six stops are a road of
their own; at the end stands a **souvenir** for the player's world (🔨 Build:
the first is free, one more is 500, taken off the map it goes back on the
shelf).

To the rest of the game each part is something it already knew: the harbour and
the boat are stages of the village's one site (`vilAt`, `villageCur()`; the
Walk To target is the same 🏗️, `village.n` stays 6 so an older version reads the
save), and an island is a pack, `isle<k>`, with its stars, programs and reward
where every chapter's are (`islePacks`).

**It waits and never hurries.** With two found islands unfinished
(`ISLE_OPEN`) the boat stays in the harbour, full, and says why. No countdown,
no list of what was missed, and nothing ever goes away.

**`islegen.js` is FROZEN from the day it ships**, like `daygen.js`, whose tools
it borrows (`CC_DAYGEN.kit`): the save holds only an island's land and how many
times it was met, and the board is made again from those. A new maker gets a
number (`g`) and only new islands use it; a land or a maker this version does
not know keeps its place in the list, so the others keep their numbers.
`test/isles.js` pins it and plays 540 of its boards: every answer wins, every
program with a bug in it loses.

**Prices climb** (`robotPrice`, `bagPrice`, shop.js). By day 6 there were 20,000
coins and nothing to spend them on. The first four robots cost what the list
says, each after that 1.4 times the last; a robot's own bags 1.5 times. A price
is asked for, never written down twice, and asked again on every beat while the
shop stands open (`shopSync`): the robots go on earning behind it.

**🔨 Build is quiet**: what the world has to say waits until it closes and a
little after (`heldSoon`, fx.js).

### 🎒 A bag nobody there wants

`js/game/fullbag.js`, `test/fullbag.js`. Once the Sawmill has its wood, the
robot that brings wood stands there with a full bag. Pointed at the stone it
brought none, for good: the bag was still full of wood. The card said 0/20 and
nothing said why; the scripted child who played six minutes a day stood there
from day 3 to day 30. Now the robot says it over its head, and the bar, the
build card, the strip over its program (`#fsGoal`) and the night's report each
have the same button, **Sell the rest**: it writes 🚶 Walk To 🏪 and ⤵️ Drop after
the ⤵️ Drop at the site, in place, and one undo takes them out. A program that
empties the bag anywhere (`fbEmpties`) is told nothing, and a night pays such a
robot for the rest instead of stopping it at the full site (`nightRun`).

## 🧮 Real algorithms: sums, lists, two questions in one

Since v293 (`js/game/memory.js`, `js/game/values.js`, `css/values.css`,
`test/algorithms.js`). The owner asked whether the blocks were enough for real
algorithms. Measured on v291 they were not: no a × b, no remainder, no "and",
no lists, no way out of a loop, two functions without names, and every thing
remembered cost a whole step, so "is 29 prime" took six minutes. He said build
all of it, "but the player must not have it all from the start". So it is two
things: the blocks, and when each of them comes.

**What a memory block does is written once** (`memAct`, `calcOf`, `loopBreak`,
`eachStart` in memory.js) and the world and the board both call it. The suite
runs random programs through both and compares the boxes. It is Python's answer
every time: `/` is `//`, `%` never disagrees with it below zero, place 0 is the
first and −1 the last, two names can hold one list. What Python dies of (a place
that is not there, a list with nothing in it, shared among nought) is 0 here.
Lists hold numbers and words, never lists. 🛑 leaves the loop it stands in, never
its function's caller's; with no loop round it, it says "needs a loop".

**Remembering is quick** (`THINK`): eight in one beat of the world, four in one
step of a ▶ run (`mgRunTick`), each still a step of ⏭ and of the time machine.
What moves the robot takes the time it always took. `THINK_CAP` stops one that
never ends.

**When a block comes is `ISL_TEACH` (island.js), and only there.** After the stop
that used it, one card at a time: 📖 Read with the Town Hall, 📦 boxes after
Algorithms 2, 🔧 functions after 6, 🧮 after Numbers 2, "and / or" (with ≥ ≤)
after 4, 🛑 after 6, 📋 lists after Lists 3. `unlocks` has a name for each
(`LOCK_NEED`, in the order they come), `typeOpen(t)` answers for a block and
`lockOpen(k)` for a lock: ask those two, never `unlocks.vars`. The palette shows
what is open and ONE line about what is next. `unlocksFrom` reads an older save:
all it had stays. A level hands out its own list whatever the world has, and the
designer offers a maker only what they have learned (`flatLater`). 🚿 Water is the one
that comes with a place and not with a stop ("The town works"). A new block
goes in `CATS` with its lock, in `LOCK_NEED`, `ISL_TEACH` and `ISL_ABIL`, and in
the level that teaches it. Do not open two of them together.

**"and / or" is not a block.** A question is `{and:[…]}` or `{or:[…]}`, three at
most, one word for all of them ("a and b or c" is a sentence grown-ups get
wrong). Go through a condition with `condEach`, `condParts`, `condAt`, `condPut`;
`typeof cond==="object"` used to mean a comparison and does not any more
(`isCmp`). `andor` stands in a level's `allowed` like a block (`FEATS`).

**A value is one chip** that opens the picker (`valChip`: the number to set, or a
box), because 🧮 with two − 5 ＋ would be three phones wide. Everything a chip can
ask is in `WED_FILL`; nothing of it asks the phone's own dialog. A sum and a
comparison stand in `mathBox`, which reads from left to right inside a Hebrew row
that goes the other way: "x − 2" is not "2 − x".

**Six functions, each with a name of its own** (`fnName`, `fnPy`). A 🔧 Call keeps
the letter, so a new name breaks nothing. `fnShown` says which have a tab.

**Two chapters end the Island Path**: 🧮 Numbers and 📋 Lists (chapters.js), eight
levels each. A level hands out what its answer uses and nothing else, at most two
things nobody has met, and it is lost without the idea it is about. From the
fourth list level the row comes read into a list (`preset`). The suite holds all
of that.

## 🚶 Walk To on a board

A challenge board can hand out the world's 🚶 Walk To (`goNear`): it
walks to the nearest target, block, flag, key, door or plate by the
same rules ⬆️ Move obeys (`mgMoveAhead`), one tile a tick. On a level
about the route it solves the level, so it is in NO default block list —
only in `FLAT_BLOCKS` for the author to hand out, and in the Errands
chapter. The author also picks its destinations (`proj.goTargets`). A
single level's row has no column for either, so a level that hands it
out publishes as a one-level pack. `test/walk-to.js`.

## 🐞 The Bug Hunt

A chapter of `PUZZLE_PACKS` (`js/game/chapters.js`, between Errands and
Algorithms) where the program is handed out WRONG: each level's `preset` is a
program that almost works, `bug` says how many bugs it holds, and `sol` is the
fix. The time machine is the tool — run, drag back, and the Blocks tab lights
the block that ran (`tmReveal` scrolls it into view on the way there).
`test/bug-hunt.js` holds a level to it: the preset fits the budget and really
fails, the time machine marks where, `sol` passes, and the two are at most
two edits apart per bug. The budget is the size of `sol`, so a rewrite is no
easier than a fix. Under the board a bug level shows its own line instead of
"tap Blocks to write your program" (`#mgPanel.bug`, `bugHuntSync`), and once
the program has changed, a way back to the buggy one (undoable).

## 🧰 Ready-made functions

Since v292 (`js/game/gifts.js`, `test/toolbox.js`; the owner: "I am given a
function or two, already built, and I only make the main with them. Say, a
function that swaps numbers, and with it I do the sorting"). A level names them,
`gifts:["swap","back"]`, one or two of the `GIFTS` table; the chapter is The
Toolbox (`toolbox` in `chapters.js`, nine levels, between the Bug Hunt and the
Algorithms).

**It is an ordinary function record with a mark**: `{params, body, name, gift}`
in the slots A, B… of `ROUTINE_IDS`, made of the same blocks and run by the same
interpreter. `giftsPut` puts it there on every `mgEnter`, so it is never saved
with a program (`packProg`), never counted (`progSize`) and never the player's to
change: `isGift(r,id)` is what anything that walks a robot's functions has to
ask, or it counts, saves, hints at or hands out what is not the player's.
`applyProg` leaves it where it is. A record may have a `name` without being a
gift; `fnName`/`fnPy` (`blocks.js`) say what a function is called.

**It is one step of the main.** `st.gift` is the call that is running: its steps
are not the player's (`st.steps`), the lit block is the one that called it
(`giftLit`), its own variables take no time and are never shown, the time machine
and the hints get one record when it is over (`mgGiftDone` → `giftOut`), and ⏭
Step goes over it (`giftStep`; whatever comes before it is over calls
`giftFlush`). It runs at a fifth of the level's step, faster the longer it goes
on (`giftHurry`). A new thing done for every step of a run asks `st.gift` first,
the way it asks `st.sim`.

**On screen it goes by its name**: a block each in the palette (`giftPalette`;
put `"call"` first in `allowed`), the call's row, and a tab beside Main that shows
what is inside, to read (`giftRead`). In Python the listing opens with `from
toolbox import swap, back`, and a `def` is answered with "the functions here are
ready-made". The names are in `SCOPED` under `.gf-n`.

**A level of it is held to three things**, all in the suite: the budget is too
small to do the function's job by hand; what a child tries first loses (the hop
levels have a wall along the row above, or "hop, move" over and over won them
without a question); and a function does what its line says from every place it
can be called from. `sees:["bigger"]` hands out the question "bigger than the
next one", which only this chapter has: with it everywhere, every sort would be
one block. After a miss `giftWhy` says what is wrong with the main: a function
never used, or which two numbers still stand the wrong way round.

## 💡 The hint ladder

Any level that stores a `sol` gets a 💡 beside its goal (`js/game/hints.js`,
`css/hints.css`, `test/hints.js`): every chapter level, the three build
projects that fit their budget, and a community level whose author saved a
solution. Three rungs, each asked for: the level's `idea` (a sentence in
`chapters.js`, its Hebrew in `i18n.js`; a level without one gets
`autoIdea`, read off the solution's blocks), the block that is out of
place, and the next block. No 💡 in the creator, the Academy (its lesson
card already has steps), the Python track or Sort the Blocks (no solution
fits its 30 blocks).

**It reads, it never runs a second interpreter.** A reading runs the
child's program and the solution on the board's own `mgTick`, quietly:
`mgState` and `mgRobot` are swapped for a sandbox with `sim:true`, and
every place a run touches the screen, the sound or the time machine checks
`st.sim` (`mgRec`, `mgFinish`, `mgDraw`, `mgVarsUI`, `mgLookAct`,
`mgStop`, `mgReset`). A new side effect in the interpreter needs the same
guard, or a hint will draw on the board or record into the time machine.

Rung 2 comes from the SHAPE first: the two programs as tokens, aligned,
variable names matched by first use, and a fix (change, replace, remove,
move, swap, add) is only offered if it makes the run get further. When
the shapes are too far apart it comes from the RUN: the first visible step
where the two traces part. Turns and variable steps are invisible, so a
turn is never blamed for where a move went. Over budget, a near-solution
is told which block to take out; anything else is shown its longest row of
one block. The suite breaks every solution two hundred ways and follows
rung 3 back to a win.

Rung 3 folds back to rung 2 when the program changes: the next block is
asked for, never streamed. `mgState.hintsSeen` is the highest rung opened
and `mgState.solShown` is set once rung 3 has handed out half the
solution — the stars read both.
## ⭐ Three stars a level

Every Puzzle Chapter level is worth up to three stars (`js/game/stars.js`,
`css/stars.css`, `test/stars.js`), all about the size of the program:
solved; at most halfway from `sol`'s size up to the budget (`starTiers`);
as short as `sol`. Where the budget is `sol` (the Bug Hunt) one solve is all
three — the budget already asks for the best. The size is `progSize` of the
run that WON (`mgState.runSize`, set in `mgRun`/`mgStep`), so a win nobody
ran (`packStageSolved` by hand, as the smoke suite does) earns nothing.
`mgState.solShown` (set by the hint ladder once enough of `sol` was shown to
copy) caps that win at one. Best per level in `player.stars["pack_<id>_<i>"]`
— it rides the local and cloud save; `starsClean` filters a loaded one. Each
star pays `STAR_COINS` once. A star is a CSS shape (`.star`), never ⭐, which
already means XP; the chapter cards lost their difficulty ⭐ for that reason.
The line over the board (`#mgStars`) is one line that never wraps, and
`packEnter` re-fits the board after showing it, so the board never moves.

## Python you can type

The 🐍 tab is an editor: type a line and its block appears, change a block
and its line changes. `js/game/python.js` writes blocks out as Python,
`js/game/pyparse.js` reads Python back in, `js/game/pyedit.js` is the page
round them, `css/pyedit.css` its styles, `test/python.js` the proof.

**The text is turned INTO blocks, never run.** One interpreter, one block
budget, one save format, one set of level rules: a level that hands out
Move, Turn and Repeat accepts exactly those three typed (`pyCtx`), and the
world's locks hold at the keyboard too. Do not add a second way to execute.

**A block needs three things or the tab goes read-only for any program
that holds it:** its line in `toPy`, its reading in `pyparse.js`, and its
shape in `pyCanonList`. The names (`PY_ACT`, `PY_SEES`, `PY_ASK`,
`PY_READ`) live once, in `python.js`; the parser reads the same tables
backwards. `test/python.js` builds two thousand random programs out of
every block in `DEFS` and fails if one does not come back the same — so a
new block type fails there until all three exist.

**`pyCanon` is what "the same program" means** — no uids, every field
written the one way it runs. The editor uses it to decide whether the text
and the blocks still match; `r.py` is `{text, base, gen}`, and while the
blocks still come to `base` the text is the player's and is left alone
(their notes, a line they are half way through). Change the blocks any
other way and the listing is written out fresh.

**What it says about a mistake is in `PY_MSG`, in both languages, not in
`i18n.js`.** Those sentences have code in them, and the dictionary would
translate the code ("tree" → "עץ" in a line the child is told to type).
Text between backticks is shown as code. A new message needs both
languages, the same backticks and the same `{0}` in each — the suite
counts them.

**The field and its coloured copy are set by ONE rule** in
`css/pyedit.css` (`#pyTab #pyCode,#pyTab #pyEdit`). The see-through
`<textarea>` lies on the `<pre>`; a pixel of difference in type and the
caret is no longer where the letters are. Nothing else may style either.

**A phone:** the keyboard covers the bottom of the screen without
shortening the page, so `kbSync` measures it (`visualViewport`) and the
sheet stands on top of it (`#editor.kb`); the keys it buries are in
`#pyKeys`; and the palette is in the tab as chips that each write their
own line, so nothing has to be typed at all. ▶ asks `pyHold()` first: on
the Python tab a mistake is answered, never skipped past to run the older
blocks. None of the keyboard part can be tested without a real phone.

**On a phone the code is typed on the game's own keys** (v268, the owner:
the phone's keyboard "really makes the screen jump"; he said to build one).
`#pyKb` (pyedit.js, css/pyedit.css): on a touch screen (`OWN`, hover:none
and pointer:coarse) the field says `inputmode="none"`, so focusing it brings
up nothing of the phone's, and these keys rise from the sheet's foot into
the tab bar's place — `#editor.ckb` pads the sheet by their height, so only
its rows end higher; ▶ and the chips ride up on them (FLIP), a half sheet
goes full height, and in a level the board steps aside (academy.css). Six
rows: symbols (a second set behind +−), digits, letters, and ⌄ +− globe ‹
space › ↵. Keys act on `pointerdown`, which is cancelled so the caret stays
in the code, and each is felt there (`kbFeel` → `ccFeel("key")`, every step
of a held ⌫ ‹ › too). Every point of the keys is a key (`kbKeyAt`, v270): a
press in a gap — between keys or rows, beside the middle row, a third of the
area — presses the nearest one; it used to be a press on nothing, which took
the focus out of the code and put the keys away mid-word, and the next tap
landed on ▶ or the tab bar. Chromium nudges a touch onto the nearest button
by itself, so only an exact press (the mouse, in the suite) shows a gap.
And whatever puts the keys away, a press where they stood is let go for the
slide and a moment after (`S.shield`, `kbEat`); ( and " pair and are stepped over, ↵ after `move(|)` finishes
the line, ⌫ in an indent goes back a step, and a tap under the last line
is a tap on a new one (`tapBelow`). The globe key hands one focus to the
phone's keyboard (a word in Hebrew in a `say("")`), which still goes
through `kbSync` and `#pyKeys`, as does a key typed on a real keyboard (an
iPad's, `S.hw`). Typed text goes through the field's own `input` handler
(a synthetic `InputEvent`), so indent rules live in one place.
`test/python.js`. Whether WKWebView really shows nothing for
`inputmode="none"` is a check on the owner's iPhone.

**The keys say how to go on** (v274, the owner: "autocomplete, so the player
understands how to continue — and make it pretty"). The keys' top row is a
strip (`.kr-sg`, `#pySg`; "what comes next" in `pyedit.js`): the line's ←| |→
stand still at its start, since `#pySnips` steps aside while the keys are up
(`#editor.ckb`), and the suggestions scroll beside them — each the whole line
it would write, in the editor's colours (`#pyTab,#pyKb` share the `--py-*`
vars), the typed part dim, its block's colour down its edge, the likeliest
first. `sgFind` reads the caret's line: empty → how a line starts (an
`else:` first, at the if's depth, once that if holds a line — `sgElse`);
typed → the lines it begins, a method without its `robot.`, a word from the
middle (`lef`), then a slip (`sgSlip`, on the method part after a right
`robot.`), else the line closed (`sgClose`); finished → what comes next,
marked ↵. Only `snipTypes`/`pyCtx`, the chips' own lists, so a suggestion is
never a mistake. A tap (`sgTake`) writes through `landed`, and a line ending
in `:` opens its body. In a 🐍 lesson (`.pyl`) an empty line offers only the
first WORD (`robot.`, `for `) — a lesson is solved by typing. The likeliest
line's rest is also written faint after the caret (`#pyGhost`, a `<code>` in
the one type rule), only where it begins with exactly what was typed and only
at the line's end (a bracket that closed itself may follow). The strip keeps
its height empty or full; a pill is 36 to the eye and the strip's height to
the finger (`::before`). `CC_PY.sg()` is what the suite reads.

**The designer's other tabs** (v268, `#editor.mk`, codecraft-v7.css): the
Blocks tab's palette is flat and never cut, as in a level (it was 407px in
a 301px box); the Board tab's tool number is a Design-tab row; the Design
tab has no run row (`.on-design`, set by the tab handler in hud.js) —
Publish is its one commit and ▶ is a tab away, with the board. On a page
under 720 tall the designer stands as tall as a level and its air goes to the
program (v288): it had a row and a half there and a block cut; now three rows
and every block.

## 📤 Send to a friend

A level from any designer (or a row of My Challenges) goes to a friend as a
link or a QR code, with no account and no server, so it works under 13 too
(`js/game/share.js`, `js/game/qr.js`, `css/share.css`, `test/share.js`).

**The level lives in the hash** — `#lv=z…` is the level's JSON, deflated
(`CompressionStream`) and base64url'd; `j…` is plain JSON for a browser
without it. The part after `#` never reaches a server, and `test/share.js`
fails on any network request. What goes in is `shareStrip`: the board and
its rules, never `sol`, an id, a nickname or coins. A link over `MAX_CODE`
characters is refused, because a QR code past that does not scan.

**What arrives is hostile until `shareClean` says otherwise.** It is a
whitelist: known keys, numbers clamped, block types that exist in `DEFS`,
no `__proto__`, a deflate bomb capped at `MAX_JSON`, the name and
description through the same `nameOk` / `NAME_PII` sieve as publishing. A
friend's level is `friend:true`, kept in `player.friendLevels` (30 at most),
shown under "From friends" in My Challenges, and pays nothing — a link must
not be a way to print coins.

**A new player who arrives by link** sees the friend's level first; the
Academy waits until they leave it or press Later (`shareArrive` in
`startGame`). The card is a dialog of its own (`#shareCard`, above the
nudge, Back and Escape close it), never the win card.

`qr.js` is a whole QR encoder (byte mode, ECC M up to version 20, then L).
`test/share.js` reads every code back with its own decoder; it was also
checked against jsQR and the `qrcode` package bit for bit.

## 🧩 The Daily Puzzle

One puzzle a day, the same for everybody (v277; `js/game/daygen.js`,
`js/game/daily.js`, `test/daily.js`). The date is the seed and there is no
server: a random PROGRAM is written first, and the board is what its walk
leaves behind, so it always has an answer (`sol`), a 💡 and three stars. The
week goes from easy on Sunday to hard on Saturday: walk, gather, build, fix
a bug, walk, ask (❓ If), a loop in a loop.

**`daygen.js` is FROZEN.** Two devices on two versions must make the same
board from the same date, and a friend's link names only the date. Any change
that moves one random number changes every puzzle; to change the maker, copy
it and start the new one on a day in the future. `test/daily.js` pins the
first forty days, and plays three years of them on the board's own
interpreter.

**The board never shows the way** (the owner's rule): walls stand only where
they close a cheaper way, plus a stone or two aside, and at least 40% of the
grass off the walk stays open.

It is an ordinary level (`dayLevel` → `mgEnter`) with `proj.day`: the header
shows the date where a chapter says "Level 3/4", and its stars are counted by
the chapters' rule (`starsRun`, stars.js) but kept in
`player.daily["20261222"] = {s, n}` (60 days). Two doors: the wide first tile
of the Play tab, whose picture is today's real board, and a row on the Today
sheet; both only once the Academy's basics are done (`dayOn`). A first solve is
one of the day's stops. It pays once, and only today's or yesterday's: a link
opens any past day, and must not be a coin machine. **No streak, no countdown,
no list of missed days, no badge** — ask before adding any.

Sending it is share.js's card (`ccShare.open`, `sendRow`, `arrive`) with
`#day=20261222.7`: the date and how many blocks it took, read back by
`dayRead` (digits, a real day, at most tomorrow's).

## 👤 Accounts: a username, no email

Since v250 a player signs up with a USERNAME and a password
(`js/game/challenges.js`, `test/accounts.js`). Supabase's own mailer reaches
only the project's team, so email sign-ups waited for a confirmation that
never came. The username becomes `name@players.codecraft.invalid` (a domain
that can never receive mail) and Supabase's **Confirm email is OFF** — turn
it back on and every sign-up fails. There is no password reset; the form
says so. An address typed with an @ still logs in, for older accounts. The
username is a credential: a published level is signed with the nickname
(`nickOf`), never with anything from the account.

It is an app, not a website: the first screen is ▶ Play for everyone,
signing in lives on Me ▸ Account & save, and a session lasts until Log out.
`sbFresh` renews the token before any request, and only the server refusing
the refresh token ends a session — no internet never does. Whichever world
an account plays is `cloudAdopt`: the account's, unless this device's copy
of it is newer; and nothing goes up while that is decided (`cloudHold`).

## 🐍 The Python track

Eight lessons solved by TYPING (`js/game/pytrack.js`, `test/pytrack.js`), a
page of its own on the Play tab beside the Academy. A lesson is a board like
an Academy lesson with `pyl:true`: `#editor.pyl` takes away the 🧩 Blocks
tab, the block chips and "blocks only" (`css/pyedit.css`), so the keyboard
is the only way in — the same editor, parser and rules as everywhere else,
never a second way to run. `mgEnter` and `mgExit` take the class off; only
`pyTrackEnter` puts it on.

**What a lesson says about code is in `pytrack.js`, in both languages**
(`[en, he]`, backticks for code), the way `PY_MSG` is — the dictionary would
miss a sentence split round a `<code>`. Names and briefs have no code and
are in `i18n.js`. Every lesson carries `py`, the program a child would type:
the suite types it in and runs every input, and checks that the version
without the lesson's idea loses. A new lesson needs both languages, the
same code in each, and a `py` that wins.

## ⏪ The time machine

Every run on a board is kept, one snapshot per action, and a bar under the
board slides through them (`js/game/timemachine.js`, `css/timemachine.css`,
`test/timemachine.js`). Drag it back and the board, the variables and the
lit block are that step.

**It records; it never runs.** `mgTick` calls `tmRec` after each action and
`tmLive` before the next one, which puts the real run back if the player was
looking at an earlier step. Do not let it execute anything — the suite runs
two hundred random programs and checks every step of the bar against the
board as it actually ran.

It marks only what can be SEEN to have gone wrong: a step that did not move,
a reach that changed nothing, the first brick off the plan. Not a refused
keypad guess (guessing is the Cyber Lab's method), not a brick laid twice.
After a failed run with several inputs it stands on the input that failed;
the secret input is never replayed. There is none in the designer.

The caption writes into its existing text nodes (`set()`): replacing a node
re-matches the stylesheets' `body::has()` rules and cost 0.35ms a step.
And no `:has()` may read a `style`, or on a board a `[hidden]`: each one
written anywhere is then a reason to ask it again. One made a step looked back
at cost seven times as much, a dozen that asked for the function tabs made
every step of a run cost three and a half (v286). Put a class on, where the
thing is shown (`.over-cases`, `.has-fns`). `test/perf.js`.

## 🌍 The bigger map, and the green in the middle of it

Since v295 (`world.js`, `save.js`, `test/land.js`). The owner asked for a little
more world, and for a place in the middle of it with nothing in it, so that he
could move the town's buildings about. Measured on v294: of the places for a
building in the 25x21 tiles round the house, a quarter would take one. The rest
were trees and rocks, water, a step in the ground.

**The map is 96 by 96, and the first one, 80 by 80, is in the middle of it**
(`MAP0`, `RIM`, constants.js), tile for tile: `landNoise` draws the first map's
numbers in the first map's order and those of the land round it from somewhere
else, and `seedTiles` does the same for what grows. So a world a player knows is
where it was and goes on further. A bigger map again is a bigger `RIM`, in the
same way; never touch the order the numbers are drawn in.

**The green** (`onGreen`) is level grass round the house where nothing of the
world grows: 14 tiles to each side, 3 behind the house, 16 before it, rounded.
No water, no rock, no hill, no tree, no treasure, no rich seam, and
`test/land.js` tries every place on it. Whatever new the world puts on the map
by itself asks `onGreen` first. Right behind the house is the **wood**
(`inWood`), thicker than elsewhere: the first robots live off the trees by the
house, and without it the green doubled their way.

**A save counts tiles as the first map did.** `saveKey(x,y)` is a tile's number
in `objects`, never `key(x,y)`; what stands on the new land is in `rim` (and
`rimBack`, on its way back) by column and row, from −RIM up. Robots, places of
work and respawns are written the same way, and 📖 Read "my column" tells a
program the number it always told. So an older version reads the middle of the
world right, and does not send its half up over the whole: `SAVE_MARK`, a
friend's level that is none, makes it say "part" (`cloudShut`). A test that
writes a save by hand asks `saveKey`; one that names a tile of the world counts
from `homePos`, never from 40.

**An older world is grown once** (`worldGrow`, when the save has no `map:2`):
the green is cleared of what the seed had put there, a treasure on it is hidden
further out, a bridge left on dry land gives its stone back, the new land is
planted, and one line says so. What the player built or planted stays where it
was. `test/fixtures/world-v294.json` is such a world, written by v294 itself.

## The ground

`js/game/terrain.js` draws the world's ground, and `test/terrain.js` holds
it to this. The seed is a height map cut at three levels, so water < sand
< grass < rock is how high a tile stands, and it is drawn that way: as
terraces. Every outline is rounded (an outward corner cut back, an inward
one filled in), grass and rock stand on a face that shows along their
SOUTHERN edges only, the water runs down one smooth slope from turquoise
at the sand to the deep (`SEA_RAMP`), and two rings of foam breathe off
every coast.

**A new world is one its robot can work on** (v287, `worldFits` in `world.js`,
`newGame`). Any seed used to do, and one new player in 450 stood on an island
with not a tree and not a rock, where the journey's first step cannot be done.
`WORLD_HAS` says how many of each there must be and within how many steps, on
foot. Whatever the robots will need that the land has to give goes in there. A
saved world keeps its seed. `test/world-tidy.js`.

**One step at a time.** No two tiles that touch, corners included, are more
than one level apart, and the sea outside the map counts as water —
`terrainSteps()` in `world.js`, after the noise and the green. Grass
that met water becomes a beach; anything next to rock is raised (rock never
moves inside the map: its nodes are the mines, and `worldTidy` would delete
a node left off rock); only the two outer rings are lowered, to sand and
then grass. `test/terrain.js` checks forty seeds.

**The grid does not change.** A tile is still a 48px square in its own one
of the three greens: a child counts tiles, so only the edge of a terrace
is softened, never its tiles. And nothing here feeds the rules — what can
be walked on is `terrain[]` in `interpreter.js`, never a pixel. A cut
corner is still a whole tile of land.

**The high ground really stands higher** (v264, the owner: "more depth",
option B of `/mnt/project-files/world-depth/`), **and gently** (v265: v264's
grass 16, hill 34, rock 52, peak 72 and eighteen small hills a world were
"a little too dramatic, all the height differences"). A tile's TIER says
how far up the screen its top is drawn, whole: water 0, sand 0 (a beach
runs into the sea), grass 10, a hill 22, rock 34 (`TIER_HILLS`;
`CC_LAND.hills=false` is option A, no hills), so no face is taller than
24px. Hills are the highest grass, read off the seed's own height
(`terrainN`, kept by `buildTerrain`), only where all eight tiles round are
grass or rock, never on the green or within five of home, notches filled and only what a
5x5 square fits in kept — three or four broad hills a world, each a few
long steps. No peaks. A picture, never a rule. Do not add steps back
without asking: the count of them is what the owner felt. Under
each tier's southern edge is the face it stands on (soil under grass and a
hill, natural stone under rock: a ledge drawn from world x so it runs on
from tile to tile), and before it the shade it throws, south-east, soft (a
`shadowBlur` of the outline drawn far off: the sun is in the north-west).
**A hill says it is higher on every side** (v273, the owner: "from one side it
looks fine, from the other it looks like a weird strip in the middle"). It is
grass on grass: in the meadow's own green, its south had a cliff and its north
and west one pale line across a lawn. So its top is `HILLG`, the three greens
in the sun (`CC_LAND.green(x,y)` is what a tile is painted; never read `GRASS`
for the world's ground), its edge is a darker rim with turf growing out over it
(`fringe`), and the grass at its foot is darker all the way round (`INK.foot`).
The pale lit rim is only for grass over sand and for rock, where the two
sides differ in colour anyway. `test/terrain.js` reads all four sides.
**Everything that stands on a tile is lifted with it** — `liftOf(x,y)` /
`liftAt(rx,ry)` in `render.js` (a step is taken in the middle of the
crossing): objects, decor, robots, animals, pops, particles (`burst`),
claims, the Walk To ring, the build card's camera. A new thing drawn at a
tile's world position needs the same, or it floats beside its terrace.
**Rows are drawn from the back** (`frontLip`): after a row, the band where a
higher tile of the next row overhangs it is copied again from the kept
chunk, so whatever stands at the foot of a cliff is behind it, its shade too
(the band is 20px deeper where something stands); a robot gets
the same after its body, then shows through at `LIP_GHOST` (38%) so it is
never lost. A tap goes through `screenTile` (`input.js`), which knows a
finger on a lifted top means that tile — a test that taps the world asks it
too. Every object casts its shade through `castShade` (`CAST` is how strong).

The ground is kept in 16x16-tile chunks (`drawGround` in `render.js`),
each 9MB. The next one is drawn ahead in idle time, at most two are drawn
in one frame (the rest show as flat squares for a frame), and the ones
not seen for longest are let go — it used to keep every one. Two
costs already paid for: stroke an OUTLINE (`edge`), never an area of
tile-rectangles, and send only a terrace's edge tiles through a clip.

**Where the land steps back a tile, the face ends square** (v266, `HANG`
in `terrain.js`). A terrace that stands up does not round the inward
corner its face hangs under — the one on the north edge of the lower tile —
in its top (`area`), its rims (`edge`, which also stops a rim half its
width short there) or its face (`faces`). Rounded, the top's corner bent
down over the end of the face, its rim hooked round it and the face curled
into the sand: on a staircase coast every step had a curl joining it to the
next, which the owner circled as "a weird line that connects them by
mistake". Flat coasts (sand at the water) keep every curve.

**A rounded inward corner is drawn the one way round** (v267, `fillet` in
`terrain.js`): from the corner, a line to the edge, then `arc()`
anticlockwise. It was `moveTo` + `arcTo`, and Safari drew the two corners
whose arc turned clockwise (open to the south-west and north-east) as a
pale crescent between the arc and its chord with the corner left empty —
on the owner's iPhone, across every such step of rock. Chrome drew all four
right, so no suite saw it; `test/terrain.js` now fails on any `arcTo`
straight after a `moveTo` in the ground. Playwright here has no WebKit:
a shape Safari might draw differently is checked on the owner's phone.

**The sea goes on past the map** (v266, the owner: the edge was "only
blue"). The canvas is filled with the map's own deep water (`CC_LAND.SEA`,
also `#game`'s background), the ripples run over the sea in view past the
edge, and the one ring of tiles touching the map — all a coast's shallows
reach — is baked by the same `bakeBox` as a chunk, in strips one tile wide
(`seaStrip`/`drawSeaRing` in `render.js`, kept until the seed changes).
Off the map is water, so nothing else needed to know.

A level's flat board is a slab of the same ground: the world's greens with
nothing laid over them, the turf's rim along the near edge, standing on
the same two-tone face of soil. The face is the canvas's own `box-shadow`
(`.slab`, set by `mgSlab` in `challenges.js`), so the grid is not a pixel
smaller; the 3D scene, a view of a sky, does not get one. Its turf is
`CC_LAND.turf`, the world's own, drawn once per size and kept (`mgTurf`).

## 🎨 The look: a painted diorama (v271)

The owner asked for the whole app to be made better to look at, and only to
look at. The direction, so the next picture belongs with the rest: **one sun
in the north-west, a light side and a shaded side, soft shade on the ground,
no outlines, no flat fills.** The purple panels, gold rewards and the green
pill did not change, and nothing here feeds a rule.

- **`js/sprites.js`** — the 53 drawings as SVG on shared gradients
  (`#ccDefs`, put in the page once). A new one uses those gradients, never
  its own `<defs>` with the same ids. `CC_SPRITES.ready(fn)` is true once the
  pictures have loaded, else it calls `fn` when they have: a canvas painted
  once has to ask it, or it is painted without its trees.
- **What stands on the map** goes through `standPic` (`render.js`): its size
  is `STAND`, its feet `FEET`, its shade `castShade`. A tree is taller than
  its tile and its kind is the land's (`treeKind`: pine by rock, palm by
  sand, blossom in the meadow), a picture only — every one is a `tree` to the
  rules. What is tall is drawn again over a robot standing behind it
  (`tallFront`).
- **The ground's own detail** (tufts, flower drifts, shells, cracks, the worn
  path at home) is baked in `terrain.js` from the tile's hash, so it never
  flickers and costs nothing a frame. The checker of tiles stays: a child
  counts them. **Most tiles are bare** (v272, the owner: "not too crowded"):
  a tuft on one tile in six, flowers only in the beds `BED` cuts out of the
  noise (5-11% of a map), one mark a tile at the most. An empty tile is what
  lets the trees and the robot be seen; ask before adding a mark.
- **`js/game/air.js`** is everything between the ground and the glass: the
  hour (gold at the ends of the day, blue at night), glints on the water,
  clouds' shade, butterflies at the flowers, chimney smoke, gulls, lamps and
  fireflies. The sun itself is `#sunlight`, a still layer over the canvas:
  as a full-screen picture inside `draw()` it cost a third of every frame, so
  nothing the size of the screen goes there again. All of it asks
  `prefers-reduced-motion`, and `CC_AIR.on=false`
  turns the lot off — a test that reads the world's pixels sets it. Clouds
  are only drawn zoomed out; over the play they were in the way.
- **`js/game/scene-art.js`** paints every picture that is not the world, from
  the same sprites and the same rig: the menu tiles (`paint`, one scene per
  `art:` in `hub.js`), the first screen (`title`), the land under each region
  of the Island Path (`region`, laid clear of the road, one at a time in idle
  time) and a robot in its own country for the shop (`portrait`). A new menu
  tile needs a scene here.
- **`css/art.css`** holds their styles and the win card, the sky behind a
  level, the Style stage and the light on a page's top edge. It loads before
  `apple.css`, which still has the last word.
- **A picture carries no words** (v272). A menu tile is its picture and one
  line UNDER it, the name and the count; its tagline is in the page for
  VoiceOver only, and a shut tile is dim with 🔒 and its building's icon. It
  was a name, a line and a count over the picture on a scrim, eight times.
- The win card is the player's own robot on a hill, cheering (`party` in
  `js/extras.js`): it draws only while the card is up, and one still picture
  under reduced motion. The robot IS the picture: the round badge is only on
  the other cards (a gift, a building), never beside it.
- The Tower's board is a lifted slab in a sky of its own (`T3.render`). A
  cube's faces stay one flat shade each: `test/tower3d.js` reads them. In a
  level the scene is as wide as the screen (`mgFitBoard`'s `flat`) and the
  camera's row stands on the sky with no box of its own.

**Say it once, and only where it is needed** (v272). In a list of levels
(`.lvl-row`) only the next one has its explanation, in three lines; the rest
are a name, how hard and the budget. A journey step's hint is ONE line at 390
wide, in both languages. The build card has no boxes inside it: what is
missing stands at the end of the resource's own line, what the building gives
is under a hairline as chips, and the Code | Build | Run row steps aside for
the card (`body:has(#vilCard.open)`) so the two are never stacked.

## 🔊 Sound

Since v279 (the owner: "improve the sound of the game") a sound is a NAME for
what happened — `sfx("chop")`, `sfx("coin")`, `sfx("no")` — never a pitch and
a length. It was one triangle beep at a hundred and ninety heights, so an
axe, a coin and a refusal all said the same thing. `js/game/sound.js` holds
the table (`S`), the instruments and the one `AudioContext`;
`js/game/music.js` the two themes, played on the same instruments.
`test/sound.js`, `test/music.js`.

**There is no audio file and none is to be added.** A sound is a recipe
(`ring`, `hiss`, `glide`, `speak`), made once into a buffer the first time it
is needed (a few ms) and cheap after that. The palette: wood, tin and small
bells, played by hand — no synth, no buzz. **One key**: anything with a pitch
is on C D E G A, which fits under both themes. Up is yes, down is no, two low
knocks is "not that". What is heard a hundred times has several `takes`.

**Loudness is a class, not a number** (`loud:` → `LOUD`): the recipe is
levelled to it by what a phone's speaker can play (over 300Hz, its loudest
twentieth of a second). What repeats is quiet, what is rare is loud. Nobody
can hear a suite, so it reads the samples: silence, clipping, a click at the
end, a wrong note, a sound louder than its kind.

**A program is a tune.** On a board every action block has a note of its own
by where it stands (`TUNE`, `noteOf`), plays it as it runs, and clicks into
the program with it. So a 🔁 Repeat is heard as the same few notes again, and
four Moves copied by hand are four different ones. The focus theme's tempo is
the board's (two sixteenths = one 340ms step); `CC_MUSIC.follow` puts beat one
under the first step, drops the melody and brings the drums in. `mgSound` in
`challenges.js` is where it all happens and it asks `st.sim` first — a new
sound in the interpreter needs the same, or a hint will play it.

**Who is heard.** `sfxIf(r,name)` is a robot in the world: only the one the
player is with (`all:true` for a sale, softer from the others), from where it
stands on the screen, softer under a page and SILENT in a level (`where`). A
robot has a voice (`voice:1`, higher or lower by `kind`): hello, a full bag, no
battery, done. News from the world goes through `worldNews(t,big,ttl,snd)`, so
its sound waits for the calm moment with its words. Waves near water, birds by
day and crickets at night belong to the Music switch, not to Sound's.

**An iPhone's context runs at 48,000, a machine without a speaker at 44,100**
(v289). The echo's buffer was made at 44,100, a convolver takes one at its
context's own rate and nothing else, and the mixer is built on the first touch:
from v279 to v288 every iPhone had no sound at all, and the "got stuck" card as
soon as the music was on, with every suite green. `hallBuf` asks for
`a.sampleRate`. A nicety that will not go (the echo) is left out, a device that
refuses the mixer has a silent game (`audio()`, `deaf`), and neither throws.
`test/sound.js` and `test/music.js` run at 48,000 and try five rates.

**An iPhone takes the sound away and does not always give it back** — a call,
Siri, the lock button. The context's state is then "interrupted", or
"running" over a dead speaker. So it is put to sleep when the game is hidden
and woken when it returns (`back`, also from `appStateChange` in the app), and
any touch wakes one that is not running. Do not open a second context, and do
not count voices by `onended`.

## The robot

`js/game/robot-rig.js` draws every robot in the game — the world, the
challenge boards, Style, the wear maker and the 3D board's billboard —
from one rig, `CC_RIG`. A pose is a flat object of numbers; an animation
is a function of time that writes one (`CC_RIG.anim`). `render.js` picks
the clip from `r.anim` (set by `doAction`) and from how the robot is
moving. Previews (Style, the shop, the wear maker) use `drawStill`,
which keeps no state, so the same inputs give the same pixels — the
smoke tests compare pixels and rely on that. A board being PLAYED is
not a preview: `mgLookAct` / `mgLookStep` in `challenges.js` keep a
`Bot` beside it that walks between cells, plays a clip per action and
celebrates or shrugs at the end, and the Tower draws the same one
(`mgLookPos`). That look never feeds back into the rules.

Pace is what makes any of it visible. A world tick is `ROBOT_STEP_MS`
(`constants.js`) and a work action takes `WORK_TICKS` of them; a ▶ run
on a board is 340ms a step at 1×, and a swing holds it one tick more —
only through `mgRunTick`, the timer, so ⏭ Step and every test that
calls `mgTick` itself still get one action per call. A clip is timed to
the tick it plays in; squeeze the tick and the clip turns into a blink.

**What an action looks like waits for the tool** (v261, the owner: "the
animation doesn't line up"). The rules settle on the tick — the bag, the
node's hits, the coins — but the chips, the "+1", the sound and the node
going wait for the clip's contact (its first `hit`/`grab`/`splash`/
`place`/`coins` in `CC_RIG.anim`): `atContact(r,fn)` in `robot.js`,
flushed by `fxFlush` every frame. A node taken by the action is off the
map at once and still DRAWN until then (`nodeGhost`); something put down
is on the map at once and drawn from then (`nodeShowAt`). Inside a night
nothing waits. A new world effect of an action goes through `atContact`.
A Rest of n is `n*REST_TICKS` ticks and its clip is exactly that long
(`r.anim.ms`; it was one tick under a 1.4s clip, so the robot walked off
asleep), and a clip of standing work (`STAND_CLIPS`, `render.js`) ends
the moment the robot sets off walking; only a kept moment rides a walk.

**The map says what came in, never what is being done** (v291, the owner: "I
can see that from the robot's animation"). A dark badge with the tool stood
over the robot's head and the tool again over the tree it swung at; both are
gone, and a swing that gave nothing yet is only the chips and the knock. What
came in is a number and the game's own drawing of it, `addPop(x,y,"+1 🪵")`:
pieces with a space between them, each one with art drawn as art (`popBits`,
render.js), a resource as big as it lies on the ground. No words: they had no
Hebrew there. `sprite()` takes a picture from `CC_SPRITES`, then from the
pages' icons (`CC_ICONS`, ui-icons.js), so nothing on the map is the phone's
emoji font; `test/robot-life.js` listens to every `fillText`.

**🚶 Walk To searches the whole map, on foot** (`walkNearest`,
`interpreter.js`): one breadth-first walk out from the robot over what IT
can stand on, so the first one met is the nearest reachable. It looked 14
tiles each way: the owner's Rocky stood still with the iron across the
map, and a Walk To the chest that missed made the Drop after it put the
load on the grass, a log where each tree had stood. What a Drop puts on
bare ground lies there `ITEM_LIFE_MS` (a minute, fading over the last
`ITEM_FADE_MS`; saved as `goneIn`), a respawn due on a tile with an item
waits for it, and `worldTidy` queues back any node of the seed that is
neither on the map nor on its way (a chest or a building on the spot keeps
it). `test/robot-life.js`.

**A way that closes is asked for again** (v287, `walkAgain`). The way is found
once, at the start, and a rock can grow back on it before the robot is there.
It used to stop at that step and go on with the next block where it stood: with
four robots at work every other minute, and the stone for the Sawmill was sold
at the market instead. Now it goes round, or to what is nearest by then, and is
blocked only when it is shut in.

An action can turn into a MOMENT, and the moment is what plays:
`robotMoment(r,type)` (`robot.js`) replaces `r.anim`, and `RIG_OF` in
`render.js` maps it to a clip. A step off the map is `edge` (a bump, and
the edge shows itself), into water `teeter`, into anything else `bump`;
a full bag at a node is `stuff`, an empty battery `slump`, a sale
`sell`, a program that runs out `done`. A full bag also walks home
`HEAVY_SLOW` slower, in a heavier gait — the clock and the picture
agree. `robotKeep` makes a moment the next action cannot cut short (a
wave when tapped, a cheer on a level up). Left alone a robot yawns, then
dozes, and wakes with a start. How long each takes is `WORK_ACTS`
(ticks) and `animMs`.
Where it stands is `CC_RIG.FOOT` (its feet that far below the tile's
centre, on the line the trees and rocks stand on — on the bottom edge it
read as standing between two tiles) and how big is `CC_RIG.UNIT`; the
world, a board and the Tower all read those two, and a tap finds a robot
by its body, since its head reaches into the tile above.
**It has no body.** The look is the "משפחת הרובוטים החדשה" canvas
(Robo): the head is the whole robot — a shell in the team colour with
its far side and underside in a darker tone, the original robot's dark
screen face (`drawFace`, every expression), dark ear discs, an antenna
with the light — on two short dark legs, with white square mitts
floating beside it. The clips are the same clips: what moved the feet
moves the legs (`leg`), what put the hands somewhere puts the mitts
there (`armPts`), and `KC`/`KS`/`KF`/`KL` scale squats, strides, steps
and leans down to a head on two stubs. A full bag is a sack riding on the
head. The team colour paints only the shell. How tall it stands for a
host (a name tag, a carried block, the tap that picks it) is
`CC_RIG.TALL`, `TALL_HAT` and `HOLD`, never a number in the host.
**What it wears is made for the head** (`js/game/cosmetics.js`). An outfit
is drawn in the rig's own units in up to three layers the rig calls at
the right moments: `back` (the cape, behind the head), `shell` (on the
shell, clipped to it, under the screen) and `front` (over the screen's
edges and hanging below the head: a scarf's tail, a hood's strings, an
apron) — handed `G`, the head and its screen as they are this frame, so
every piece turns with the head. A shoe IS the foot: it stands where the
stub stood, and in shoes the head stands `SHOE_UP` higher so the toe and
sole show. A shop hat is drawn in the robot's own two tones (`hats`,
`hatArt`) and worn small, at a slant, on the top edge BESIDE the antenna
(`HAT_X`, left of it, the side a preview turns toward us) — never on it.
The antenna keeps its place and its sway; the hat has its own spring
(`hatS`, beside the antenna's in `update`), heavier and slower, so the
two never move as one: it hops and rocks as the head bobs and tips
against a turn, and a tassel or pom-pom hangs from it (`hang`). Side on
it slides toward the back of the head (`HAT_BACK`), and when its side of
the head is turned away the antenna is drawn over it. Keep
two dots and a curve off anything below the face: on a shoe they read
as a second face. A piece the player PAINTED is still a grid on the old
34.56px body square (`WEAR_S`, `WEAR_BOX`), mapped onto the head and the
feet. The Style swatches draw the outfit on the robot and the shoe on
its own, from the same painters. No outlines, because the map has
none.
Every size in it is the canvas's own number: the SVG is 116 units to
the 64 the rig draws, so `C(v)` (`v*CS`, `CS=64/116`) turns a number read
off the canvas into the rig's — write the canvas's number, not a guess.
The yellow team (`#ffb830`) takes the canvas's own three yellows (`ROBO`).
The face is crisp: the eyes carry the canvas's soft cyan halo and its
glint, and nothing on the robot is blurred (`glow:false`). Seen from the
side the mitts drop and fall back behind the screen, never across it.

## The family

Robo has five siblings, each from its own page of the "משפחת הרובוטים
החדשה" canvas: Timber the lumberjack, Rocky the miner, Tipi the water man,
Sabli the porter and Zoom the flying scout. A robot's `kind` is one of the
six (`robots[i].kind`, saved; a kind the game does not know loads as Robo).

**The look is the rig's** (`KIND` in `robot-rig.js`): the canvas draws all
six at one scale, so every number there is the canvas's own times `CS`,
as Robo's are. They share Robo's face, mitts and every clip; what differs is
the shell (a box, Tipi's drop, Zoom's ball), what sits on it (a beanie, a
miner's helmet, a handle, goggles and a rotor), where the light is (the
beanie's bobble, the helmet lamp, the snorkel's tip, the handle, the rotor's
hub) and what it stands on (boots, tracks, a life ring in its own puddle,
two wheels, the air). Timber and Rocky hold their axe and pick at rest.
`drawStill` takes `kind`; the board, the Academy and the Tower are always
Robo, because a board has its own rules and a flying robot would lie
about them. Only Robo wears a hat (a type is known by its own headgear),
shoes only go on feet (Robo, Timber), outfits only on a box (`kindWear`);
Style says so in one line for a slot a kind does not take.

**What each is good at is the canvas's own line "in the game"**
(`ROBOT_KINDS` in `robot.js`), and only time and place change — a program
means the same thing on all six (`test/family.js` walks one square with
each): `pace` divides the clock (`robotStepMs`), `chop`/`mine` shorten that
swing (`workTicks`, which the clock and the clip both read), `bag` is the
starting bag, `water` makes water ground (Tipi) and `fly` lets nothing but
the map's edge stop it (Zoom). `canWalk(x,y,r)` takes the robot for that;
without one it is the old rule. Each is bought in the Shop by its own row,
pictured by the rig, named for its kind ("Timber-2").

## The 3D board

`js/game/tower3d.js` is a painter, not a z-buffer, so order is
everything. A brick draws only the faces whose screen winding says they
face the camera. Everything with height — rock, bricks, blueprints, the
robot — goes in ONE pass sorted by distance from the camera's eye.
Depth along the view axis is not enough: it ties for every brick in a
row across the screen. `test/tower3d.js` checks all of this in pixels.

## 🙈 A fault is never read out to the child

Since v276 (the owner chose it) a mistake in the game's own code is written
down, not shown (`js/game/oops.js`, `css/oops.css`, `test/oops.js`). It was a
toast of the browser's sentence, once a frame, and "JSERR" in the tab.
`CC_ERR.list` holds what went wrong (`error`, `promise`, and `note` for a
failure the game caught); the browser still reports it, so `pageerror` works
as ever, and `?dev` in the address brings the raw toast back. **Only a game
that is stuck says anything:** the same fault five times over more than 1.5s,
or a game whose scripts broke before `CC_ERR.booted=true` (`boot.js`, once ▶
Play works), brings one card with Restart. "Not now" is for good. The card
says "Your world is saved" only when it has just checked, and a game that did
not start stops autosaving, or it would write an empty world over the child's.

`oops.js` is the FIRST script and leans on no other file: its words are in it
in both languages, and the robot and the save are asked for inside a `try`.
**An error's own `message` never goes on screen**: a caught failure is said
with `sbSay(e)` (`challenges.js`), which keeps the server's words in `CC_ERR`.
An `Error` whose sentence is ours carries `own:true`. The suite reads the
source for the old way of writing it.

## Native app

The Capacitor wrapper lives on this branch now (merged forward from
`dev/app` at v169): `ios/`, `android/`, `capacitor.config.json`,
`js/game/native.js`, `scripts/build-www.js`, `test/native.js`.
`scripts/build-www.js` reads its file list from `sw.js`'s `ASSETS`, so a
file registered properly is a file the app ships.

Adding a Capacitor plugin is `npm install --save`, then `npm run sync` —
the sync is what registers it in `android/capacitor.settings.gradle` and
`ios/App/CapApp-SPM/Package.swift`, and those two files are committed. A
plugin in `package.json` but not in them is in `node_modules` and nowhere
else.

Two things that look optional and are not. The launch screen does not
hide itself (`launchAutoHide:false`); `boot.js` lifts it once the first
screen has painted and `native.js` has a timer in case boot never gets
there — keep both. And the iPad is portrait-only, which Apple rejects at
upload (ITMS-90474) unless `UIRequiresFullScreen` is set — it is; do not
remove it without restoring all four iPad orientations.

Store uploads are `.github/workflows/ios-release.yml` running
`fastlane/Fastfile` on macOS: a push to `main` goes to TestFlight, a manual
`release` run submits for review. Signing is cloud-managed through the App
Store Connect API key (Admin role), so no certificate lives anywhere; the
one-time setup and its four secrets are `docs/ios-release.md`.
