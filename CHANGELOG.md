# F.O.N.G. Arcade - Changelog

Site-wide release notes: one short entry per release-worthy change. Details live in each game's own `CHANGELOG.md`.

## [Unreleased]
### Changed
- **Legal accuracy:** Shipment Tracker wording now says DHL and FedEx lookups go directly to the carrier, and live UPS lookup is not available yet.
- **Workflow:** "commit" now means push, PR into `dev`, merge once the check passes, clean up. Claude and AGY merge their own PRs. Shared code needs a second reviewer. The PR check now also runs every `tests/*.test.js`.
- **Docs:** AGY (Google Antigravity) added to `CLAUDE.md`, `AGENTS.md` and `GEMINI.md`, with rules for Claude and AGY sharing one checkout. `ARCHITECTURE.md` rewritten for the current site. `GAME_INVENTORY.md` refreshed (13 Card, Big 2, Nightlite rows, stale February plans removed). Changelog rule settled: root file gets one line per release, details go in the game's changelog.
- **Legal:** `legal/` rewritten in plain language to match what the site really does (no accounts, data stays on the device, opt-in Drive backup, tracker lookups go to the carrier). Removed two made-up project entries and the corporate compliance references that came with them. `legal/MSA.md` deleted.

### Removed
- Old one-off verification scripts and screenshots from the repo root (`verify_*.py`, `verification_*.png`).

## [3.0.0] - 2026-11-04
The revival release (PRs #266 to #313, Oct 25 to Nov 1). Homepage Settings and theme engine with 7 skins, installable offline app, per-device scores and stats, game saves with optional Google Drive backup, spoken cheers, site-wide navigation, phone fixes, and new or rebuilt games: Byte Runner, Byte Runner Quest, S4K Mixer v2, Memory Match, Nightlite Choir+ v0.5.0, Slots v4, Jigsaw v2, Big 2 deal options and 13 Card Poker v2.

### Added
- **Nightlite Choir+ v0.9.0:** Season 2 "First snow" with 12 new blends (`js/worlds/blends_s2.js`, Season 1 friends kept), a fast-tap Wish bonus (`js/wishes.js`, +1 doubling every 2 s of fast tapping up to +32), the Mixing pot empties after every mix plus an Empty pot button, and a shorter Collection (Discovery book 5 per page, My blends owned only 12 per page). Test: `node tests/nightlite.test.js`.
- **13 Card Poker v2.0.1:** free-for-all Chinese Poker (you plus 1 to 3 NPCs with SVG faces), 3-5-5 rows, scoop and foul scoring, coin stakes with carried-over bankrolls (save key `fong.13card.save`, registered in game saves), who-owes-whom settlement panel. New shared `games/cards/shared/card-anim.js` (deal, flip, sweep, coin fly, pulse; honors calm and reduced motion). Old negen `ThirteenCard.js` removed.
- **Big 2 deal rules:** Players option (2, 3 or 4) and Who starts option (Lowest card or Last winner). 3 players get 17 cards each plus a face-up card for the start card holder, 2 players get 17 each with an 18 card spare pile and one card turned up. Start and fallback cards follow the ruleset suit order (Singapore now starts with the 3 of spades). Options and the last winner are saved in `fong.big2.opts`, added to the `js/gamesaves.js` manifest as `big2`. Big 2 folder now has the full doc set. Test: `node tests/big2-deal.test.js`.
- **Nightlite Choir+ v0.5.0:** Mixing pot takes 2 to 5 friends (blends can be ingredients), Match my stage and What can I make? helpers with hints, 15 more blends (merged from any `NightliteBlendsExtra_*` set), a Discovery book with two pages and clues, and rare shimmer friends with an On/Off toggle. New save key `nightlite.rare` is in the `js/gamesaves.js` manifest. Test: `node tests/nightlite.test.js`.
- **Optional Google Drive backup for game saves:** `js/gdrive-backup.js` (`FongGDrive`) and `js/gdrive-config.js` (blank Client ID, buttons disabled until set). Google's sign-in script loads only after a tap on Connect. Token model, hidden app folder, newest 10 backups kept per scope, restore through the existing preview and Apply. Settings, Data tab has a Back up to Google Drive section. Nightlite Choir+ overlay gets Back up to Drive and Restore from Drive. Manual file export and import are unchanged. J Quiz added to the saves manifest (`j-quiz`) with new `prefixes` support in `js/gamesaves.js`. Auto backup (`js/gdrive-auto.js`): after the first connect one changed game per run is saved to one rolling Drive file per game plus a daily copy (7 kept), the device wins unless another device changed Drive, one tab uploads at a time, and a "newer backup found" card offers a load through the normal preview. Every backup carries a saved time (`saved` in the file, `savedAt` in appProperties) and autosave checks both the Drive version and that time before overwriting: if either fails that game pauses and a card offers Keep this device, Load the Drive save or Decide later (all behind the grown-ups question, Load previews that game only and can be undone once). Review fixes: markLoaded only after Replace or an exact match, flush records only on success and counts UTF-8 bytes, lease claimed with a nonce, fresh list before creating files, one daily file per day, cheap change pre-check, status dots with a mark and label, clearer sign-in wording. Manual save points get an optional name and keep the newest 10. Drive controls stay behind the grown-ups question for every visit and the sign-in is memory only. `sw.js` `CACHE_VERSION` is `v4`. See `docs/GDRIVE_SETUP.md`, `docs/GAMESAVES.md`. Tests: `node tests/gdrive.test.js`, `tests/gdrive-review.test.js`, `tests/gdrive-auto.test.js`.
- **Game saves:** `js/gamesaves.js` (`FongGameSaves`) exports and imports saved progress per game from a static manifest of localStorage keys (Nightlite Choir+, S4K Mixer v2, S4K custom characters, Slots, Jigsaw, Sudoku, XTC Ball, card games, three Trace games). Settings, Data tab has a Game saves section (per-game Export and Copy, export all, gated import with preview). Export everything now carries an optional `games` field (file version stays 1, old files still import). Nightlite Choir+ gets a gear Settings overlay with its own export and import. `sw.js` `CACHE_VERSION` is `v3`. Imports are all or nothing, exports warn about oversize values, and stored text in XTC Ball, Trace Sentences, Trace Chinese and War history no longer reaches innerHTML. See `docs/GAMESAVES.md`. Tests: `node tests/gamesaves.test.js`, `node tests/savesinks.test.js`.
- **Installable app (PWA):** `manifest.webmanifest`, root `sw.js`, `offline.html`, `js/pwa.js` and controller icons in `assets/icons/`. The homepage shows an Install app button when the browser allows it (and an Add to Home Screen hint on iPhone). Pages opened once keep working offline. HTML is network first, other files stale while revalidate, one `CACHE_VERSION` constant, runtime cache capped at 150. Update toast with no auto reload. Kill switch `?pwa=off` (and `?pwa=on`). See `docs/PWA.md`.
- **Cheers and Slots K's Picks:** `js/cheer.js` (`FongCheer`) gives parent-controlled spoken cheers and captions, off by default, name stored only on the device. Wired into Slots, Memory Match and Nightlite Choir+. Slots v4.1.0 adds 6 K's Picks themes and a Sparkle Party Easter egg. See `docs/CHEER.md`.
- **Site navigation:** `games/cards/shared/card-nav.js` (`CardNav`) puts one strip with Home, Cards and the sibling games on every card game. `js/home-link.js` (`FongHome`) adds a small fixed Home pill to pages with no way back to the homepage, and Home links were added to about, daily, and the game, tool and tracing pages that lacked one. The Letter Tracing house button pointed at a missing `games/index.html` and now goes to the homepage. See `docs/NAVIGATION.md`.
- **Homepage theme engine (Phase 1):** Customize panel on the homepage with two skins (Classic, Print Shop), eight palettes plus Classic, per-color hex edits, shape and type controls, renaming, hide, pin, custom groups by catalog id, behaviors, and JSON export and import with a strict validator and a preview before applying. Recovery links `?theme=default` and `?safe=1`. Custom CSS and scripts are not supported yet. Added Space Grotesk (OFL) to `assets/fonts/`. See `docs/CUSTOMIZE.md`, `docs/CUSTOMIZE_IDS.md` and `docs/THEMING_SPEC.md`.
- **Homepage skins (Phase 2):** five more skins (Cabinet of Drawers, Control Panel, Metro Map, Handheld, Scrapbook), seven in all, each working with every palette. Font licenses in `LICENSE_AUDIT.md`, per-skin notes in `docs/skins/`.
- **Pink palettes and presets:** two new palettes (Bubblegum, Unicorn Dusk) and two importable themes in `docs/themes/` (K's board and K's night board).
- **Shared play stats:** `js/player-stats.js` (`FongStats`) keeps plays, last played and best score per catalog id, on-device only. Old `playcount_*` keys migrate once. See `docs/PLAYER_STATS.md`.

- **Per-device high scores and a Settings menu:** `js/scores.js` (`FongScores`) keeps the top 5 scores per game on the device, with reset, export and import (strict validation, no HTML run). Wired into Snake, Pong, Breakout, Space Invaders, Sky Breakers, Falldown, Memory Match, Slots, Byte Runner Quest, Minesweeper and Jigsaw (best time only when "Show time played" is on). The homepage Customize button is now **Settings**: Look (opens Customize), Scores, Cheers, Play (Calm mode in `fong.prefs.v1`), Data (Export and Import everything, Reset app). Resets and imports sit behind a grown-ups question. Deep link `#settings` or `?settings=1`. Optional `Best:` on cards when play counts are shown. `sw.js` `CACHE_VERSION` is `v2`. See `docs/SCORES.md` and `docs/SETTINGS.md`.

### Fixed
- **Phone fixes (360x640, 390x844, 844x390):** Input A11y v2 now loads `games/lib/StorageManager.js` (was `../../lib/`, a 404 that broke the page). Breakout QR script path fixed. SKYbreakers canvas sized by CSS so it no longer scrolls sideways at 2x. Snake clamps the food radius (no more IndexSizeError in landscape) and fits its controls bar. Sprunki Survival shows its placeholder without five 404s. Shared `negen/style.css` stops sideways scroll on all NEGEN pages (html overflow-x, border-box game headers). Flow canvas, Trace Letters header (was 419px wide) and the Tracing hub Back button overlap fixed.
- Header "Plays:" counter showed 0 (nothing wrote the counts it read). It now shows the real total, no 99 cap, large numbers as 1.2k.

### Removed
- Streak counters and flame from the Daily Command Center, and the `fong_streak_*` keys.
- **Sprunki Survival Handbook:** the Safe/Danger switch and every alternate dark text and style path are gone. The page is calm only, any old saved setting is ignored, and the catalog description no longer says "glitchy". Doc set added.

## [2.1.0] - 2026-02-15
### Added
- **Documentation Rollout:** Generated `README.md` and `AGENT.md` for 23 games across Priority 1, 2, and 3 tiers, completing the documentation requirement for the active game roster.
- **Storage Infrastructure:** Renamed `db/` to `storage/` to centralize persistence drivers.
- **Falldown Migration:** Updated the `Falldown` game to use the new `FongDB` storage engine (via `storage/`) for high scores and settings, replacing direct synchronous `localStorage` access.

### Verified
- **Falldown:** Game loads and displays the main menu successfully after storage engine migration.
![Falldown Verification](verification/falldown_menu.png)

## [2.0.0] - 2026-02-15
### Added
- Complete UI revamp utilizing the "Modern Dark Arcade" design system.
- `global.css` for standardized color tokens and typography.
- `card.css` for a mobile-first responsive grid.
- Dynamic mapping to the 18 Production-tier games identified in the `GAME_INVENTORY.md`.
- Strict Rule 10 documentation suite.

### Changed
- ⚠️ Removed all absolute pathing. Hub is now fully compliant with `/beta` branch deployments.
- ⚠️ Stripped all external CDN dependencies.

## [1.0.0] - Legacy
### Added
- Initial basic listing of F.O.N.G. games.
