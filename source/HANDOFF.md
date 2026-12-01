# WyldBound + ByteBound: Off the Web — project handoff

Paste this whole file into a new chat (or attach it) to continue the project. Everything needed lives in the GitHub repo **bytebounde06/WyldBound** (public). The repo is the only source of truth: no files on any machine are needed.

## 1. What the project is
- **WyldBound**: an offline creature-collecting game in the style of Pokémon Gen 1–3 (Gen 3 look). It's a single HTML5 canvas file, played on an iPhone 17 Pro and on Android. The creatures are called **Wyldkin** (386 species, the 17 Gen 3 types and the exact Gen 3 type chart).
- The world is built on the owner's **Static lore**:
  - The villain company is **ByteBound**, with its network **ByteNet**.
  - **Static** is a self-aware AI. He is part of the world but must *not* be the main character or a focal point.
  - **E06** glitch interference.
- **Three regions**, each with 10 towns, 8 gyms and a League:
  - **Aldera** (region 0): Hearthollow, Brookvale, Ferrowick City, Lumenfield, Mossgrove, Vireton, Seraph Heights, Emberfall, Saltmarsh Harbor, Aldera Plateau.
  - **Coralmere** (region 1): Coralport … Coralmere League.
  - **Frostfell** (region 2): Frostharbor … Frostfell League.
- **Friends:** the player's two childhood friends are the rival (default name Rowan) and the best friend (default name Wren). They help in ByteBound story battles ("assists").
- **Easter eggs:** typing the name **Static**, **BunnyRX** or **Smashedatom** at the naming screen makes those characters the rival or friend. They get their own houses, voice lines and starters.
  - Static's starter is an Electric type.
  - The E06 corner tag and the glitches appear only when the player is named Static.
  - **Bunny (BunnyRX):** a pink-haired sea-bunny/bat hybrid and an escaped lab experiment (not from ByteBound's lab). She is kind and motherly, hates hospitals and doctors, and has a crush on Static.
- **The owner:** GitHub user `bytebounde06`. They have a Windows PC only, no Mac. They play on iPhone, through the web app and SideStore, and on Android. They aren't a programmer, so they want finished, deployed changes, explained in plain language.

## 2. Where it runs (all built by GitHub Actions on every push to `main`)
- **Web app (PWA):** https://bytebounde06.github.io/WyldBound/
- **Game hub "ByteBound: Off the Web":** https://bytebounde06.github.io/WyldBound/games/
  - This is the owner's former "Road Games" site: 13 small games plus WyldBound.
  - The home-screen name is "Off the Web".
- **iOS:** an unsigned `.ipa` artifact, sideloaded with SideStore.
- **Android:** a signed `.apk`, published as a release.
  - The signing key exists only in the repo secrets `ANDROID_KEYSTORE_B64` and `ANDROID_KEYSTORE_PASSWORD`.
  - **Never** commit the keystore or password, and never print tokens.
- Saves are kept in `localStorage`. The same origin means the PWA and the hub copy of WyldBound share saves.
- **Save codes:** START → SAVE → EXPORT SAVE CODE produces a plain base64 of JSON `{v,t,G:{…}}`, with no checksum. You can decode it, edit it (for example `G.money`), re-encode it, and load it with title → LOAD SAVE CODE.

## 3. Repo layout
```
source/src/*.js, shell.html   <- EDIT THESE (the game's real source)
source/build.py               <- concatenates src into WyldBound.html (repo root)
source/STORY.md, ROADMAP.md   <- story notes and to-do list
source/runcheck_reference.py  <- example Playwright smoke test (paths need adjusting)
WyldBound.html                <- built single-file game (commit it; CI uses it)
tools/prepare.py              <- run by CI: builds web/ (PWA + sw.js), web/games/ (hub), iOS/Android copies
hub/                          <- Off the Web hub source (copied to web/games/ by prepare.py)
ios/, android/                <- native wrappers (WKWebView / WebView) incl. PeerLink.swift / PeerBridge.java
.github/workflows/build.yml   <- web (Pages), ipa, apk jobs
```
**Build and deploy:**
1. From the repo root, run `python3 source/build.py && python3 tools/prepare.py`. Prepare checks that the build works; CI runs it again.
2. Commit `source/` and `WyldBound.html`, then push to `main`.
3. Watch CI: `gh api repos/bytebounde06/WyldBound/actions/runs?per_page=1`. A run takes about 3 minutes.

Commit messages have ended with Claude attribution lines.

**Always test before pushing.** One past push broke the game because an inline `//` comment swallowed the rest of a line in a one-line function.
- Load the built HTML in headless Chrome (Playwright) and check that there are no page errors and that `MAPS` exists.
- For visual changes, take screenshots.

## 4. Code map (source/src)
Build order: data, lore1-3, concepts, gfx, badges, maps, worldgen, regions, story2, eggs, portraits, nuzlocke, vendor_qr, trade, assemble, music, engine, battle.
- **data.js**
  - `SPECIES`: built by `F('A,B,C','Type/Type','role',[lvls],rarity,'concept')` calls.
  - `MOVES`, `CHART`: `CHART[atk]=[superEff[],notVery[],immune[]]`, exact Gen 3. `eff()`/`effMulti()` use it.
  - `ITEMS` and their prices.
  - `makeMon`.
  - Gender: `SEX_LOCK`, `speciesSex`, `monGender`.
  - `PARTNER_FAMS`: egg partners learn their type move at Lv7.
  - Learnsets are generated from the species' types: the 2nd type move comes at Lv11.
- **concepts.js**: `conceptOf(sp)` decides each sprite's body plan, eyes, mouth, legs, extras and colours, from regex rules on the species name.
- **gfx.js**
  - `genSprite(sp,fem)`: procedural sprites on a 64-unit grid, rendered at 2x (`SPRX=128`).
  - Wings, heads, ridge spikes, leg styles, faces, female variants.
  - `spriteOf`, `monSpr`, `drawGender`.
  - Tile drawing.
- **badges.js**: `BADGE_ORDER` (24 names, 8 per region) and `BADGE_ART`. Badges are vector shapes, snapped to each badge's palette and outlined at 20x20. `badgeImg(name)` draws one; `badgeSocket()` draws an empty slot.
- **maps.js**
  - Hand-built Aldera maps (`MAPS`), NPCs, gyms and story scripts.
  - Encounter tables `enc:{grass:[[name,minLv,maxLv,weight]…]}` and `rollEncounter`.
  - Drifters: random out-of-route first-stage Wyldkin, 2% of encounters, never on route1.
  - **Day/night:** `dayPhase()` uses the phone clock: morning 4–10, day 10–18, night 18–4. `timeKind` and `TIME_MUL` weight night or day species. `NIGHT_EXTRA` adds night-only spawns (Whisperwood: Wisplet and Lanternwisp; route1: Batling; route2: Batling and Shadewisp).
- **regions.js / worldgen.js / assemble.js**: generate the later towns and routes of all regions (`NODES`, `REGIONS`), plus leader lines and tiered encounters.
- **story2.js**: ByteBound story beats.
  - **s3:** Ferrowick Relay Station; Commander Hale and Dr. Vasquez; opens after the Ripple badge.
  - The Data Center rematch.
  - **c1:** the pirate Gull.
  - **f1:** Sergeant Kade.
  - Coralmere's "Undertow" plot.
  - Story losses have their own fines: half, or a third plus orbs. These are intended.
- **eggs.js**: egg characters' homes, wake-up, voice lines (`EGG_VOICE_LINES`) and unique friend/rival lose lines (`FRIEND_LOSE_LINES`).
- **engine.js**
  - Main loop, `say`, `choose`, `yesno`, menus, keyboard (arrows, A=a, B=s, START=Shift, SELECT=Ctrl).
  - Save/load and the start menu.
  - The Trainer Card (`drawCard`): badge grid, phone clock, play time.
  - `drawDayNight`: night multiply tint, lit windows and doors, player glow.
  - Hub hooks: when `window.WB_HUB` is set, it shows START → GAMES and title → BACK TO GAMES.
- **battle.js**
  - Battle flow and damage, using `effMulti` on the defender's species types.
  - EXP: `B.parts` collects every Wyldkin sent out during the battle, and they split the EXP (fainted ones are excluded). The Share Charm gives non-participants half.
  - Losing a battle costs `[8,16,24,36,48,64,80,100,120][badges] × highest party level`, capped at your money (Gen 4 style).
  - A night or morning tint is applied to the battle background.
- **trade.js / vendor_qr.js**: trades only work from the PCs in healing centers. Trade codes are `WBT1-…`, and they can be shared as QR codes (jsQR and qrcode-generator are vendored).

## 5. Off the Web hub (hub/)
- **Plain static pages:** `index.html` (game list with an "Adventure" section linking to `wyldbound.html`), `common.js` (`Box` store, lobby), `common.css`, plus the game pages. `prepare.py` generates `wyldbound.html` (it injects `window.WB_HUB="./"`) and a versioned `sw.js` (cache-first, prefix `off-the-web-`).
- The root PWA's `sw.js` ignores `/games/`, and each service worker only deletes its own caches.
- **Two-phone play** (`connect.js`, used by checkers, connect4, battleship and tictactoe). Both modes give the game a session with `mode:'online'`, which the pages already supported.
  - **Two phones nearby:** WebRTC data channel with no server. The two phones swap QR codes (offer, then answer). The SDP is minified to `OTW1~game~O|A~ufrag~pwd~fp~candidates`.
    - It works on the same Wi-Fi or a Personal Hotspot.
    - It was tested end to end in two headless Chromes, using fake camera feeds of the QR codes.
    - **It is not yet confirmed on real iPhones**, so ask the owner how it went.
  - **Play by message:** each move is a link `…/game.html#g=<deflate+scramble+base64url {g,id,m,s}>`, sent with the share sheet. The receiver either opens the link or pastes it into the lobby. The game in progress is stored as `otw-msg:<game>`.

## 6. Recent decisions (keep these)
- Pebblet/Cragmaw/Montusk were changed to pure Rock, so Electric-starter players aren't walled by the first gym.
- Route 1 has Sproutbulb (Grass, weight 14) and Brawlet (Fighting, weight 6) as counters for Brenna.
- Shop prices are about 25–30% below Gen 3. For example, Capture Orb $150 and Tonic $200.
- Each Wyldkin has a unique sprite; spikes, wings, heads and legs were reworked, and genders added with ♂/♀ shown by the level. Leave sprites alone unless asked.
- Static's starters are Electric. Egg partners know 2 moves until they learn their type move at Lv7.
- The owner said not to change the story fines.

## 7. Open items / ideas
- **Optional:** use the nearby QR connection for WyldBound trades and battles. The native wrappers already have PeerLink bridges.
- **ROADMAP** (see `source/ROADMAP.md`): each new region resets your team for a story reason and you pick a new starter there. Once you beat that region, your old team unlocks and you can travel freely between regions.
- The owner is mid-playthrough in Aldera: 1 badge (Shale), team around Lv10–17, at the Ferrowick area. The Relay Station (s3) is next.

## 8. How the owner likes to work
- Changes should be finished and deployed, not described.
- Report briefly in plain language: what changed, and that it's live (reload the web app, or fully close and reopen the home-screen app).
- Ask before big redesigns. Small fixes can just be done.
- Their user-visible bug reports often come with screenshots. Check test artifacts before blaming the game: for example, a test once teleported the player onto a roof tile, which looked like an NPC on a roof.
