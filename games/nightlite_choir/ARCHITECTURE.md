# Nightlite Choir+: Architecture

Standalone static game. Strict ES5, no libraries, no network, relative paths, works from file:// and GitHub Pages. The engine is forked (copied and adapted) from S4K Mixer v2. Nothing is imported from another game folder.

## Files
```
games/nightlite_choir/
  index.html          four screens: doors, one world screen (filled in per world), Collection, Mixing pot
  css/style.css       layout, doors, stage, tray, glow dots (theme colors are CSS variables)
  js/synth.js         NightliteSynth.render(spec, bpm, seed): spec to a looping Float32Array
  js/art.js           NightliteArt.make(spec) and dataUri(): creature art as SVG
  js/worlds/garden.js world data: theme, 90 BPM, 4 creatures (art spec + synth spec)
  js/worlds/attic.js  world data: theme, 100 BPM, 4 creatures, dust-mote glow
  js/worlds/observatory.js  world data: theme, 80 BPM, 4 creatures, star-sky look
  js/worlds/blends.js 6 blend creatures: art spec, synth spec, `blend: [2 to 5 ids]` (the recipe table), `clue`
  js/worlds/blends_claude.js  15 more blends (global NightliteBlendsExtra_CLAUDE). Any NightliteBlendsExtra_* global is merged
  js/layout.js        NightliteLayout: cap(worldId) and spots(worldId) = [{ x, y, s }] in percent of the 5:4 scene (no DOM, tested), plus shelves() for the Attic planks
  js/changelog.js     NightliteChangelog: releases (newest first: version, date, season, notes, newCreatures), latest, find, seasonIds, seasons, whatsNew. No DOM, tested
  js/eggs.js          tier odds, luck, egg kinds, rollBlend, TAP_GRADES and rollTap (no DOM, tested)
  js/recipes.js       NightliteRecipes: collectBlends, build (match, hint, suggest, fromStage, tempo), roll, rareSynth. No DOM
  tests/nightlite.test.js  (repo root tests/) node test with a fake window
  ../../js/gamesaves.js  shared FongGameSaves (export and import of the keys below)
  ../../js/gdrive-config.js, ../../js/gdrive-backup.js, ../../js/gdrive-auto.js  optional FongGDrive and FongGDriveAuto
  js/app.js           doors, screens, stage, tray, drag, undo, save/load, audio context, keys
  *.md                README, ARCHITECTURE, INFO, TODO, CHANGELOG, CLAUDE, AGENT, DESIGN, IP-GUARDRAILS, ASSET_LOG
```

## How it works
- A world file registers itself in `window.NightliteWorlds`. A new world is one new file plus a script tag, a door entry and a name in `WORLD_ORDER` in app.js.
- One stage per world: `S.stages = { garden, attic, observatory }` (capacities 8, 9, 10 from `NightliteLayout.cap`). `S.slots` is an alias of the active world's array (`setSlots` replaces both, `setWorldView` switches it, so never assign `S.slots` alone). `cap()` is the active capacity. Each creature gets its world id and tempo at init. A stage's tempo is set when the first creature goes on it empty (`setBpm`), so a Garden creature placed first makes an Attic creature play at 90 BPM, and the reverse at 100 BPM. Loops are step based, so they re-render at the stage tempo (cached per creature and tempo). Switching to another world's stage (door, chip, Load, shared link) stops the voices, clears Undo and starts that stage's friends (`startStage`).
- The tray has a world switcher (three chips from `WORLD_ORDER`, the shown world highlighted) above the 4 creatures of the shown world. A chip tap calls `setWorldView`: it changes theme, title and tray only. The stage, its sound, tempo and undo history are untouched. Entering from the door screen calls `enterWorld`, which also clears undo and restarts the voices. Keys 1 to 4 place the shown friends.
- On tap, app.js renders the creature loop with the synth at the world BPM (cached), then starts it as a looping buffer on the next bar line with a soft fade-in. Master gain is capped at 0.6 and a compressor sits before the output.
- Audio context is created on the first tap (browser autoplay rules).
- Leaving a world stops the sound and keeps its stage in memory. Coming back restarts it.
- Scene: `renderStage` fills `#stage` (a 5:4 box, `aspect-ratio`, width `min(100%, 60vh, 560px)`) with one absolutely placed `button.slot` per spot (`left/top/width` in percent, `z-index` from y so front friends overlap back ones, DOM and tab order stay by spot index). Each has `--ph` and `--np` (fixed per spot, no random numbers) as animation phase offsets for the bop and the note, and `.sing` (set by `markSing` while its voice plays) for the glow pulse that follows `--beat`. `drawConstellation` places the star-map SVG from the spot percents behind the friends.
- Storage keys: `nightlite.vol`, `nightlite.mix`. The one saved mix stores the slots, the tempo and the world id, and may hold creatures from all worlds. Load enters the saved world and cuts the list to that world's capacity. Older v0.1.0 saves have no tempo and load at the tempo of their first creature.
- Art generator additions for the Attic: bodies `doll`, `pony`, `tin`, `plush`, eyes `button`, mouths `stitch` and `grille`, accessories `braids`, `mane`, `horn`, `tuft`, `windkey` (a second one via `acc2`), plus `patch` and `mark: 'star'`. Synth additions: drum voices `clop` and `click`.
- Observatory additions: bodies `moon`, `star`, `comet`, `planet` (spec `ring` sets the ring color), eyes `twinkle`, mouth `hum`, accessories `nightcap`, `wand`, `sparkles`, `cowhat`, `swirl` (comet tail, drawn behind). Synth drum voices `whoosh` (airy sweep, 2.6 s per hit) and `thrum` (soft felt drum). Pad and bell are plain tone specs (chord pad, octave 6 and 7 bell).
- Observatory look: `glow.kind: 'stars'` builds a skylight and telescope silhouette (inline SVG), twinkling stars and three slow shooting stars (`buildSky`). Panels are translucent so the sky shows. `drawConstellation` puts an SVG of dashed pastel pink and lilac lines between the filled slots inside the stage. It has `pointer-events: none` and is redrawn on every stage change and resize.
- Theme per world: CSS variables set by `applyTheme`. The Attic adds a plank background, a cardboard stage and a sunbeam with dust motes (`glow.kind: 'dust'`). All access is wrapped in try/catch, so storage can be blocked.
- Debug hook: `window.Nightlite` (state, voices, addChar). Not used by the UI.

## Settings overlay
`#cfgOv` in index.html, logic in `js/app.js` (`openConfig`, `closeConfig`, `cfgExport`, `cfgImport`). Any `.gearBtn` opens it. `setVolume` and `setMuted` are shared with the world controls and call `syncCfg`. Import is a dry run first, then a real write through `FongGameSaves.importJSON(text, {mode, only: ['nightlite-choir']})`, then a reload. The `loadingSave` flag stops `saveProgress` so the old in-memory state cannot overwrite the import. The document key handler (`onKey`) closes the overlay on Escape and ignores other keys while it is open. Everything else in the body is marked `inert` and `aria-hidden` and restored on close. `nightlite.undo` holds the one-step undo and is not in the manifest.

## Milestone 3: sparks, eggs, pot (v0.4.0)
- Screens: `doors`, `world`, `collect`, `pot` (`S.screen`). `openScreen(name)` pushes the current screen on `S.back` and pauses sound if it came from a world (the stage is kept). `goBack()` pops it and restarts the voices via `resumeWorld()`. `leaveWorld` and `enterWorld` clear the stack. Collection and pot use the calm door theme.
- Blends are creatures in `charById` with `isBlend: true`, `world: 'blends'` and a tempo taken from the first parent's world, so the tempo rule (first creature placed sets it) is unchanged. They are placeable only when owned (`S.owned[id]`). The tray view `S.view` is a world id or `'blends'` (the fourth chip). Blends do not change the theme.
- Recipes: `recipeByKey['a+b']` (parent ids sorted, joined with `+`) gives the blend id. The pot (`mix2`) and the egg both end in `S.owned[id] = true`. Only the pot sets `S.found[key]` (the Discovery book). Parents are never touched.
- Sparks: `S.sparks`, cap 99. One interval (1 s) calls `tick(dt)`. It skips when `document.hidden`, ignores gaps over 2 s and only counts play time when `S.screen === 'world'` and two or more friends are on the stage. `SPARK_EVERY` 8, `WISH_GIVES` 6, `EGG_COST` 3 and `HATCH_SECS` 12 are constants at the top of app.js. Tap shave is per grade in `js/eggs.js` (`TAP_GRADES`).
- Nest: `S.nest = { left: seconds }` or null, one egg at a time. `nestTick` counts down visible time (not wall-clock time, so closing the page never costs or rewards anything). The blend is picked when the egg hatches from the ones not owned yet. If none are left, the sparks are refunded (`hatch`, and `getEgg` straight away when all 6 are owned).
- Save: `nightlite.save` = `{ v: 4, sparks, blends: [ids], found: ['a+b', ...], nest: { left } | null }`, written on every change and on page hide. `loadProgress` validates every field and ignores unknown ones. `nightlite.mix` snapshots get a `v` field; older snapshots without it still load. Blends not owned are dropped from a loaded mix.
- UI sounds (wish, hatch, pot): `chime(notes)` plays a few soft sine notes (C pentatonic) through the same master gain, so Mute and Volume apply.
- Art additions for the blends: accessory `ringband`. The egg and nest are a small inline SVG written in js/app.js (`eggSvg`).

## v0.6.0: eggs and Collection
`js/eggs.js` holds the tier odds, depletion, luck, egg kinds and `rollBlend` (pure, tested). `hatch()` builds the item list with tiers from `js/worlds/tiers.js`, calls `rollBlend`, spends luck, refunds `EGG_COST` and banks `sellLuck(tier)` on a repeat with no new shimmer. Save v6 adds `luck`, `eggs` and the egg look. `startHatch()` runs the shake and split animation (`HATCH_ANIM_MS`) on the Collection screen, then calls `hatch()`; elsewhere it hatches at once. `previewChar()` plays one friend's loop at its own tempo on a separate source (stopped on screen change). `mixPot()` empties the pot after a good mix.

`recipes.js` also holds `encodeMix`, `decodeMix` (ids `[a-z0-9_]{1,40}`, at most `max` spots, no repeats; the app passes the world's capacity), `parseVersion` and `compareVersions`. `loadSharedMix()` runs at the end of `init`: `?w=<world id>&mix=...`, `w` optional (default garden). `keepUnknown()` preserves entries from a newer save.

## v0.5.0: pot upgrade
- Recipes: `blend` is 2 to 5 distinct ids (base or blend). Key = sorted ids joined with `+` (2 ingredient keys are the same as before, so old `found` keys still match). `NightliteRecipes.build` makes `recipeByKey`, `recipes` (each with `ing` and `tier`: 2 when an ingredient is a blend) and an `errors` list (wrong count, unknown id, repeat, same set as another recipe). Matching is an exact set match, order never matters.
- Merge: `collectBlends(window)` takes `NightliteBlends.chars` first, then every `window.NightliteBlendsExtra_*` global in alphabetical order. A repeated id is skipped.
- Tempo: `model.tempo(id)` follows the first listed ingredient down to a base friend and uses that world's tempo (depth capped). Existing 2 ingredient blends are unchanged.
- Pot: `S.pot` has 5 slots. Mix needs 2 or more. `model.hint` gives `{kind:'almost', n}` (smallest number short, recipes not found yet, other ingredients owned) or `{kind:'many'}`. `model.suggest(stage, picks, owned, found)` lists recipes with all ingredients on the stage, or containing the picks, owned ingredients only, not found first. `model.fromStage` picks up to 5 stage friends, preferring the biggest overlap with a recipe not found yet. Tray: 12 base friends plus owned blends.
- Book: page 1 (base friends only) and page 2 (uses a blend), "?" cards show N faces and the clue. The Collection counts found out of total.
- Rares: `S.rares['<id>_rare']`. At init each blend gets a rare twin in `charById` (`rare: true`, art from `NightliteArt.rareSpec` = hue shift plus sparkles, synth from `rareSynth` = octave layer and extra harmonic, or a shimmer layer for noise, all C pentatonic). Roll: `NightliteRecipes.roll(Math.random, S.rareOn)` is true about 1 time in 10. A rare comes IN ADDITION to the normal blend (that is still owned and its recipe found). Rares are not pot ingredients (a rare counts as nothing extra), show a star in the tray, stage, book and Collection ("Rare friends" card), and live in `nightlite.save` as `rares: [...]`. Toggle: `nightlite.rare` = '1' or '0', registered in `js/gamesaves.js` with the other nightlite keys.
- Save v5: adds `rares`. A v1 to v4 save loads as it is (rares start empty). `nightlite.rare` is stashed and restored with the import undo.

## v0.5.0 review fixes
- `build` rejects, in rounds, any blend with a wrong ingredient count, an id that is also a base friend, a repeated or unknown ingredient, the same ingredient set as an earlier blend, an ingredient cycle (also through other blends) or an ingredient that was itself rejected. Rejected blends are in `errors` only: they are not in `byId`, `blendById`, `recipes` or `valid`. `init` builds the model first, sets `NightliteBlends.chars = model.valid` and `console.warn`s every error, so a bad extra set never leaves a friend without a recipe. Tray, pot tray, eggs, book and counts all read `blendList()` (= `model.valid`).
- Vetting a new set: `node tests/nightlite.test.js` builds every `NightliteBlendsExtra_*` set loaded from `js/worlds/blends_*.js` plus the base blends and fails on any error.
- Rare sound: wrappers (`voice`, `noise`) copy the base `amp`, the extra layer has a level `lvl` (new, `js/synth.js` layers only, default full). The test renders every blend and keeps the rare peak within 1.3x of the base. Drum voices drip, clop and thrum go up a whole octave (pitch x 2), whoosh is left alone, unpitched voices get x 1.25.
- `loadProgress`: ids are looked up with `hasOwnProperty`, each list is cut at 200 entries, entries must be strings and a rare needs its blend already owned.
- Restore previous: an undo copy without a `rare` field leaves `nightlite.rare` as it is.

## Drive backup in the overlay

`cfgDriveEnsure(then, who)` in `js/app.js` runs `then` once connected: unconfigured shows the not set up message, not connected asks the grown-up question (first tap) and then calls `FongGDrive.connect` (second tap, it needs a tap). Back up calls `FongGDrive.backupNow('nightlite-choir')`. Restore lists backups with scope `nightlite-choir` or `all` (up to 5 buttons in `#cfgDList`), and picking one puts the text in `cfgText` and the paste box (read only if over 5000 characters, shown cut) after a dry run. The write itself is the unchanged `cfgImport`. The token lives in memory only.

Status and autosave in the overlay: `cfgOnStatus` follows `FongGDriveAuto.onStatus` (dots on every `.gearBtn`, the fading `#cfgDLine`, `#cfgDAuto`, `#cfgDLast`, the `#cfgDPrompt` card). `cfgDriveEnsure` always asks the grown-up question first (the `cfgUnlocked` flag lasts for one opening of the panel), then connects if needed. `cfgDriveLoadNewer` and `cfgDriveLoad` put Drive text in `cfgText` and remember the file in `cfgDMeta`, and `cfgImport` calls `markLoaded` after a successful write. `closeConfig` locks again and signs out when autosave is off. Pause card: `cfgOnStatus` shows `#cfgDPrompt` for a paused `nightlite-choir` (Keep `cfgDriveKeep`, Load `cfgDriveLoadNewer`, Decide later `dismiss`). `cfgImport` calls `markLoaded(SAVE_ID, meta, mode)` after a Drive load and `afterRestore` after any other import.

## v0.7.0: polish
- Spark icon: CSS class `.sico` (data-URI SVG, gold star on a dark rounded badge with a gold ring). Used in the HTML and by `el('span','sico')`. Contrast numbers in ASSET_LOG.md.
- Tap grades: `E.rollTap(Math.random)` in `warmEgg()` (app.js). `tapFx` makes the floating `.tapfx` label (in `#nestBox`), the chime and the mini burst per grade. `announce()` writes to the polite live region `#nestLive` (also used for the reveal). Perfect sets `nest.left = 0` and calls `startHatch(true)`. Debug hooks: `Nightlite.warmEgg`, `getEgg`.
- Reveal: `renderNest` draws `.revpic` (art plus sparkles), `.namecard` (ribbon, name, season badge, tier dots) and a `msg` line. `reveal.shown` makes the animations play once only. For a repeat, `hatch()` sets `S.sparkHold` (the shown spark number lags the real one by the refund), then `playSparkReturn()` dissolves the art, flies a `.flystar` to the Collection sparkpill and `releaseHold()` ticks the shown number up with a pulse. Reduced motion (`reducedMotion()`): no flight, the number updates at once. `S.sparkHold` is display only, never saved.
- Seasons: `season` on every creature (data files), normalized in `init` (`seasonOf`), plus `parts: null`. `seasonBadge(ch)` is the `.sbadge` chip.
- Changelog dialog: `#clOv` in index.html (same `.cfg-ov` and `.cfg-sheet` pattern as Settings), `openChangelog`, `closeChangelog`, `renderChangelog` in app.js. `hideRest` skips both overlays. Opening it from Settings closes Settings first and returns focus to the gear. `onKey` closes it on Escape. Friends not owned show as silhouettes. `WHATS_NEW` is `NightliteChangelog.whatsNew()` when the file is loaded.

## v0.8.0: rarity levels and the ticket bag
- `js/drops.js` (`window.NightliteDrops`, also `require`able in Node, UMD-lite): `pickTier(strategyId, state, rng[, opts])` returns `{ tier, fresh, state }` for strategies flat, auto-lower, chain, bag and pity. Pure: it never changes the state it is given. The game uses `'bag'` only (`RAR_STRATEGY` in app.js). `scripts/nightlite-rarity-sim.js` measures all five (results in docs/RARITY_STRATEGIES.md).
- Rarity levels are the 6 egg tier colors (`E.TIER_NAMES`). They are a property of a creature the child owns, separate from the creature's own egg tier in `js/worlds/tiers.js`. Only the 42 blends have levels. The 12 base friends are not hatched and have none.
- `S.rar[id]` is the drops state `{ have: [0|1 x6], miss, bag: [x6] }`, one bag per blend, created on the creature's first hatch or first pot mix. The pot (and the v0.7.0 migration) gives level 1. An egg hatch draws one level from that creature's bag. A level it did not have is unlocked ("fresh"). A level it had is a duplicate and is sold exactly as before (sparks back, luck by egg tier). A repeat creature with a fresh level is NOT sold. Lower levels are never given for free.
- Bag: 1000 tickets (500/280/140/60/19/1), a fresh level removes 1 ticket, a duplicate removes `dupTake` (125/70/35/15/5/1), refill only at 0 tickets (`refillBelow` 1). Worst case for one creature is 26 hatches. Tuning notes: docs/RARITY_STRATEGIES.md. Optional creature flag `retired` is reserved and ignored (no retiring in this version).
- Save v7: `nightlite.save` gains `rar: { id: { l: [levels], b: [6 counts], m: miss } }`. `loadRar` accepts only known blend ids (a newer save's unknown ids are kept as text, like blends), whole levels 1 to 6 and a 6 number bag (a bad bag is replaced, the levels stay). `loadProgress` then gives every owned blend at least level 1, so a v0.7.0 save loses nothing. The `FongGameSaves` manifest is unchanged (it stores the whole `nightlite.save` JSON).
