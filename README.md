# CodeCraft: program your world

An open-world game that teaches children to program. You never steer your
robot. You write its program, press ▶, and watch the world answer.

**▶ Play it:** https://tomeryul.github.io/CodeCraft/ · in English and in Hebrew,
on a phone, a tablet or a computer. It is also an iPhone app (TestFlight) made
from the same files.

No build step, no libraries, no picture or sound files: plain JavaScript, CSS
and one canvas. It works without the internet after the first visit.

## What is in it

**The world.** Robots gather wood, stone, iron and crystals, sell them, and
bring them to a village the player builds: six buildings, each made by filling
in its own HTML and CSS, each with a room inside and something new it opens.
Then places of work that each need a different program, a harbour, and a boat
that finds one new island after another. Robots go on working at night while
the game is closed.

**The program.** Blocks, tapped or dragged: moves, jobs, 🔁 loops, ❓ If and
Else, variables, sums, lists, functions with names. The same program can be read
and written three ways: as 🧩 blocks, as 📜 rules ("when … do …"), and as real 🐍
Python that turns into blocks as it is typed.

**Learning.** Ten Academy lessons where the robot itself says what to do and
what went wrong; the Island Path, a road of puzzle chapters that hands out the
language one block at a time; Python lessons that are typed; a new puzzle every
day, the same for everybody. Every level has a 💡 in three steps, up to three
stars, and a time machine that slides back through the run.

**More ways to play.** The Tower (building in 3D), the Cyber Lab (locks, codes
and why a long password is a strong one), Build Projects, The Deep (one robot, one set of
rules, a cave with no end) and Run, Rocky! (code written on the way down).

**Making.** Design a level, prove it can be solved, send it to a friend as a
link or a QR code, or publish it. Build with code. Paint clothes for the robots
and read the HTML they are made of.

## What it does not do

No ads, no purchases, no tracking, no streaks and no countdown that calls a
child back. Nothing is asked before ▶ Play. An account is optional, from age 13,
and needs a username and a password only. Everything else stays on the device:
see [`privacy.html`](privacy.html).

## Running it

Open `index.html` in a browser. That is all.

```bash
npm install                          # only for the tests and the phone apps
node test/smoke.js                   # one suite, in a real browser
npm run test:all                     # all of them (about an hour, one after another)
npm run sync                         # copy the game into ios/ and android/
```

A push to `main` puts the website on GitHub Pages and sends a build to
TestFlight.

| | |
|---|---|
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | which file does what |
| [`CLAUDE.md`](CLAUDE.md) | the rules of the house, and why each one is there |
| [`docs/NATIVE.md`](docs/NATIVE.md) | the iPhone and Android apps |
| [`docs/ios-release.md`](docs/ios-release.md) | TestFlight and the App Store |
| [`docs/store-listing.md`](docs/store-listing.md) | the App Store page |
| [`docs/design-audit.md`](docs/design-audit.md), [`docs/ux-roadmap.md`](docs/ux-roadmap.md) | how the design was measured |

## The server

Accounts, saved worlds and published levels live in one Supabase project, behind
row-level security, and the game plays in full without it. For a project of
your own: run the files in [`supabase/migrations`](supabase/migrations) in order,
put your URL and publishable key in `SB` (`js/game/challenges.js`) and in the
security policy at the top of `index.html`, and turn **off** *Authentication →
Email → Confirm email*. A username becomes an address that can never receive
mail, so with confirmation on every sign-up waits for ever.

## License

MIT (`package.json`). The font is Fredoka, under the SIL Open Font License
([`fonts/OFL.txt`](fonts/OFL.txt)); its Latin file has one kerning pair changed.
