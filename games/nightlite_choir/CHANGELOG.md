# Nightlite Choir+: Changelog

## v0.10.0 - Neighbor hellos and a shy friend (2026-12-05)
- Neighbor hellos: two singing friends who stand side by side lean in with a little heart, on the beat. One hello at a time, about every 5 seconds, and a new arrival is greeted first. Off with reduced motion. Pairs are in `js/layout.js`.
- Shy friend: Peekaloom peeks from the top right corner of every stage, creeps closer as friends arrive and joins once 3 friends are on stage for 2 seconds. It stays for good. No chance, timer or cost. Not a blend: no recipe, egg or rarity. It shows in every tray after joining and in the Checklist.
- Save v8: `pals: [ids]`. Older saves load as they are.
- New files: `js/friends.js` (logic, tested), `js/worlds/pals.js` (data). New art accessory `scarfarms`.

## v0.9.0 - Season 2 "First snow", fast wishes, pot and Collection fixes (2026-11-06)
- Fixed before release: a save from a newer game lost its unknown entries on the second load, because the first save stamped it with this version. The newer `app` and `v` stamps, unknown top-level fields and unknown egg kinds are now kept.
- Fixed: tempo leaked between the world stages. Each stage now keeps its own, also through Undo, Load and shared links.
- Fixed: an egg hatching while a portrait was open cut off "Hear it" and left the portrait out of date.
- Phone fixes: favicon declared (no more /favicon.ico 404), volume sliders are 44 px tall, "Observatory" chip and long world names no longer clip on narrow screens.
- Tray chips (Garden, Attic, Observatory) only change which friends the tray offers, like the Blends chip and the live version. The stage, its tempo and theme stay, so any base friend or owned blend can go on any stage. Stages are switched from the Doors screen.
- Drag a friend on the stage to an empty spot or onto another friend to swap (touch and mouse). Tap still sends home, Undo moves back, and the loops keep running in time (voices are re-labelled, never restarted). A repeated friend in a hand-edited saved mix is dropped on Load.
- Season 2: 12 new blends in `js/worlds/blends_s2.js` (`NightliteBlendsExtra_S2`, all `season: 2`): Snowpip, Mittenhop, Cuppamoon, Frostfern (two friends), Sledbell, Driftwhirl, Woolwhisk (three friends), Hearthum, Glazeglow (a blend plus friends), Tinselthump (several blends), Frostlantern (five, mostly blends), Flurrytune (five blends). Every Season 1 friend stays, none retired. Tiers added in `js/worlds/tiers.js` (now 16/13/10/7/5/3 across 54 blends). Name checks in ASSET_LOG.md (two renamed before shipping: Wintertwine to Flurrytune, Cocoamoon to Cuppamoon).
- Fast wishes: `js/wishes.js` (`NightliteWish.tap(state, nowMs)`, UMD, tested). Every Wish still gives 6. A tap within 250 ms of the last one adds a bonus that starts at 1 and doubles every second of fast tapping (1, 2, 4, 8, 16) up to a hard cap of 32. A slower tap starts over. More stars fly out of the Wish button the higher the bonus, with a floating +N and one rising chime note. Reduced motion: no stars. The jar cap of 99 still applies. Nothing about the boost is saved.
- Mixing pot: it now empties after every mix, also when the friends do not match (the hint for that group is still shown). New Empty pot button under Mix clears the pot and the bowl at any time.
- Collection is much shorter: the Discovery book shows 5 recipes per page with Back and Next (tabs renamed First friends and With blends), and My blends shows only blends you own, 12 per page, plus one line with how many are left to find (the Checklist shows them). At 390 px the Collection went from about 3,900 px to about 2,500 px with 20 blends owned.
- Version v0.9.0 (js/app.js, js/catalog.js, INFO.md, js/changelog.js with a Season 2 release). Tests updated for 54 blends and 66 creatures, plus new checks for the wish boost, the pot emptying and every Season 2 recipe.

## v0.8.0 - Rarity looks, ticket bag, portrait reel, checklist (2026-11-04)
- Drops: `js/drops.js` (`NightliteDrops.pickTier(strategyId, state, rng)`, UMD) with five strategies (flat, auto-lower, chain, bag, pity). `scripts/nightlite-rarity-sim.js` runs 10,000 trials each over the real tier odds and creature count. The bag is the only strategy with a hard ceiling. Results and the chosen numbers: docs/RARITY_STRATEGIES.md.
- Ticket bag: one bag per blend, 1000 tickets (500/280/140/60/19/1), a new look removes 1 ticket, a repeat look removes a bigger bite (125/70/35/15/5/1), refill only at empty. A full set of 6 looks for one blend is at most 26 hatches of that blend (average 24.6). No lower looks are given free. A repeat blend that unlocks a new look is kept, a repeat of a look you have is sold as before.
- Save v7: `rar` per blend (levels and bag). A v0.7.0 save loads unchanged and every owned blend gets the plain look. Newer-save entries are kept. Export, import, Drive and share links are unchanged.
- Looks in the art: `NightliteArt.make(spec, horror, level)` stacks a glow ring, a second ring with sparkles, a halo, a ribbon bow and orbiting stars. The same rows are data on each blend as `tierFx` for a later animated stage.
- Portrait dialog with a rarity reel (buttons, ArrowUp and ArrowDown, swipe, polite live region). Locked looks are dimmed with a lock icon and the words "Locked". Opens from a Collection card.
- Checklist screen (`js/checklist.js`): total, then one disclosure row per season, newest first, found in color and unfound as dim outlines. The Collection keeps the total and a button.
- Retiring friends is not built (decision 2026-11-04).
- Tests: drops (determinism, bag bound, refill), save migration from v0.7.0, checklist counts, `tests/nightlite-e2e.js` (Playwright at 390x844 over file://).

## v0.7.0 - Polish: spark icon, egg taps, reveal, seasons, changelog (2026-11-04)
- Spark icon: the thin emoji sparkle is replaced by a gold star on a dark rounded badge (egg cost, sparkpill, Wish, Mix, banner). 3.5:1 or better against every theme (checked, ASSET_LOG.md).
- Egg tap quality: each warm tap rolls Perfect (8%, hatches at once), Great (4 s off), Good (3 s), Nice (2 s). Floating label, a different chime and sparkle per grade, and a screen reader announcement. Nothing ever adds time. Average is about 4.1 taps, as before (4 taps of 3 s). `HATCH_SECS` stays 12. Tier and rarity odds unchanged.
- Hatch reveal: a new friend bounces in with sparkles, a happy chime and a name card (name, S badge, tier dots). A repeat dissolves into a star that flies to the sparks counter, which ticks up and pulses. Reduced motion: no flight, the counter just updates.
- Seasons: every creature has `season` (all 1). Small "S1" badge (accessible name "Season 1") on tray tiles, stage friends, pot tiles, Collection cards, the reveal card and the Changelog. Creature data also gets a reserved `parts` field (null) for a later per-character sprite-parts phase.
- Changelog dialog: `js/changelog.js` (`NightliteChangelog`, newest first, version, date, season, notes, newCreatures) seeded from v0.1.0 to v0.7.0 plus a Season 1 friends list. Opens from Settings and the door screen (focus trap, Escape, inert background). Friends not found yet show as silhouettes. Settings "What is new" now reads from it, the door banner works as before.
- Version bump to v0.7.0 (js/catalog.js, INFO.md). Tests: `tests/nightlite.test.js` checks seasons, tap odds and average, and the changelog.

## v0.6.0 - Eggs, sparks and Collection (2026-11-02)
- Easier sparks: +1 per 8 seconds of play (was 15), Wish on a star gives 6 (was 3).
- Cheaper, quicker eggs: 3 sparks (was 5), hatch in about 12 seconds (was 20), each warm tap takes 3 seconds off (was 2).
- Stronger warm tap: bigger wobble, sparkles from the egg, a note that climbs as the egg warms, more glow and earlier cracks.
- Hatching: the egg shakes and glows, splits in two and sparkles fly before the reveal (skipped away from the Collection screen and with reduced motion).
- Eggs can now hatch a blend you already own (3 times less likely than a new one). A repeat gives the 3 sparks back, so nobody has to keep wishing. Eggs are a shimmering rare 1 in 5 (pot stays 1 in 10). A new rare twin on a repeat keeps the sparks spent.
- Collection order: Sparks, Nest, Mixing pot, My blends, Rare friends, Discovery book. Tap a blend or rare friend to hear its loop (tap again to stop). Rare count shows N of total.
- Pot empties after a good mix. The made friend stays in the bowl. A wrong group keeps its picks.
- Saves carry the game version (`app`, for example `v0.6.0`). A save from a NEWER version loads, shows a notice, and its unknown blends, recipes and rares are kept and written back, so nothing is erased. Settings has "About this version" with the game version, the version of the save and a "What is new" list (`WHATS_NEW` at the top of `app.js`).
- Bigger stages as scenes: each world has its own stage (Garden 8, Attic 9, Observatory 10) with friends standing on a hill, on shelves or on an orbit instead of a button grid (`js/layout.js`). Per-friend bop and note phase, a glow pulse on the beat while a friend sings, reduced motion turns it all off. Stages are kept per world while the page is open. Save/Load puts the mix on its world's stage. Older 6-slot saves still load.
- Share a stage: Share button copies `index.html?w=garden&mix=mossle.glimmow..hedgey` (`w` is optional, default garden; at most the world's capacity in spots; older `?mix=` links still work) (ids joined by dots, an empty spot is empty). Opening it fills the stage. Friends the visitor does not have show as silent outlines (dark silhouette, grey fill, "?"), unknown ids show a plain "?". Saves are the device's collection, the link is only a stage.
- Singing notes float up from friends on the stage in time with the beat (off with reduced motion). Outlines and unowned friends do not count for sparks, the pot or sound.
- Tiers: every blend has a tier (grey, green, blue, purple, gold, red; 12/10/8/6/4/2 of 42). Collection cards have a tier border, hatched friends show colored dots. Eggs roll a tier first (50, 28, 14, 6, 1.9, 0.1 percent), then a blend. A tier you own completely hands its share up.
- Selling a repeat: sparks back plus banked luck by tier (0.5 to 16 percent points), shown under the friend and in the nest. The next egg spends it. Luck moves odds off the lowest live tier into the higher ones.
- Eggs come in 8 random colors. Pattern, sparkle, rainbow and golden eggs carry a luck boost. New "Eggs found" card shows each kind and its bonus once found. Eggs no longer roll shimmer at 1 in 5, it is 1 in 10 again.
- 21 new blends (set MORE, `js/worlds/blends_more.js`, `RECIPES_MORE.md`, tiers in `js/worlds/tiers.js`).
- Saves are v6: `luck`, `eggs`, and the egg look in the nest. Settings shows the latest "What is new" and a history. A banner on the door screen opens it once per version (`nightlite.seen`).
- Lessons learned guide: `LL/LL_NIGHTLITE_CHOIR.md`.
- Review fixes: ids from links, saves and snapshots go through `chOf()` (own properties only), so `?mix=constructor` is an outline and not a crash. Undo and Load keep outlines. Shown luck is capped at 60. Hatching with an empty nest rolls nothing, and hatch start is saved. Egg SVG ids are unique per egg, the hatch shells have a `-webkit-` clip-path.
- Tests added for refund, egg odds and the empty pot. Test hook `Nightlite.mixPot`.

- Phone layout: bars compacted at 480px and under so a world fits one screen with no page scroll; the world title stays on one line.
- Reduced motion now also stops the hatch shell split.

## v0.5.0 - Pot upgrade (2026-11-01)
- Mixing pot takes 2 to 5 friends. Blends you own can be ingredients. Recipe key = sorted ids joined with `+`, exact set match, order never matters. The 6 old recipes and old saves work unchanged. Tempo of a blend is the first ingredient's world, through blends.
- Pot screen: 5 spots, Mix needs 2, "Match my stage" and "What can I make?" buttons with big suggestion cards (ingredient faces, "?" and a clue for new recipes), hints "Almost! Add N more friend(s)" and "That is a lot of friends. Try fewer."
- 15 new blends (set CLAUDE, `js/worlds/blends_claude.js`, notes in RECIPES_CLAUDE.md). Any `NightliteBlendsExtra_*` global is merged by the new `js/recipes.js`, so a second set is one file and one script tag. Name checks in ASSET_LOG.md. The 6 old blends got clues.
- Discovery book: page 1 and page 2 (recipes that use a blend), N faces per recipe, clue on unfound cards, "found of total" count.
- Rare friends: 1 in 10 on a mix or an egg, shimmering twin (`<id>_rare`, hue shift, sparkles, brighter C pentatonic sound), star on the tray, stage, book and a Collection card. Toggle "Rare friends: On/Off" in the pot (`nightlite.rare`, added to the saves manifest). Rares are saved in `nightlite.save` (v5, `rares` list). Never required.
- Tests: `node tests/nightlite.test.js`.
- Review fixes: rare voice and noise friends keep the base loudness (wrapper amp, layer level `lvl`). A group with no match and no hint says "Not sure about that group. Try Mix and see." Blends with a duplicate ingredient set, a cycle or a missing ingredient are left out of the game and reported with `console.warn`, and the book count and My blends count use the same list. Rare drums stay pentatonic (octave for drip, clop and thrum). Saves are read safely (own properties only, 200 entries per list, rares need their blend). "Try fewer" wins over "Almost". Hatching with the pot open refreshes the tray. Restore previous leaves `nightlite.rare` alone when the undo copy has none. The pot tray scrolls (capped height) and the pot animations respect reduced motion.

## Also in v0.7.0 (built after v0.6.0, no version of their own before)
- Drive pause card in the settings overlay: "Drive has a newer save for Nightlite Choir+" with Saved at times on Drive and on this device and three buttons, Keep this device, Load the Drive save and Decide later, all behind the grown-ups question. Load puts the Drive save in the paste box and Add missing or Replace (with the existing confirm and `nightlite.undo`) finish it. A merge that changes nothing does not release the pause. The Auto backup switch now needs the question too. Backup list buttons show Saved at. Status dots carry a mark, title and spoken label. Texts say that autosave keeps the sign-in until the page is closed. No rule changes.
- Settings overlay Drive section: Auto backup switch and last backup time, a status line with a dot on each gear (hidden while off), a Tap to reconnect button, an optional save point name, and a "newer backup found" card with Load and Not now. Load puts the backup in the paste box and Add missing or Replace do the rest (same gate, confirm and `nightlite.undo`). Back up, Restore and Load always need the grown-ups question for each time the panel opens. A button that becomes disabled hands focus to the message line. Closing the panel signs out when Auto backup is off. Loads `../../js/gdrive-auto.js` too. No rule changes.
- Settings overlay: optional Google Drive section with Back up to Drive and Restore from Drive next to the file export and import. Same grown-ups question, same Replace confirm and `nightlite.undo` stash. Restore loads the chosen backup into the paste box and Add missing or Replace do the rest. Buttons are disabled with "Not set up yet" until a Client ID is set in `js/gdrive-config.js`. Loads `../../js/gdrive-config.js` and `../../js/gdrive-backup.js`. No rule changes.
- Settings overlay: a gear button (aria-label "Settings") beside Home on every screen. Volume and Mute (same state as the world controls), Export this game, Import this game (file or pasted text, Add missing or Replace), and a link to the arcade Settings, Data tab for all-site export and import. Replace and Restore previous ask a grown-up question (times table) and then need a second tap. One-step undo under `nightlite.undo` (not exported). Import is all or nothing. The page is made inert while the overlay is open, Escape is handled at document level, and the paste box always holds the whole file. Escape closes it, focus is trapped and returns to the gear. Uses `js/gamesaves.js` (`FongGameSaves`, id `nightlite-choir`). After an import the page reloads, and saving is paused until then so old memory cannot overwrite the import. Home is icon only below 480px wide. No rule changes.
- Cheers button next to Wish, Collection and Mixing pot. A new hatched blend or a new Mixing pot discovery calls `FongCheer.cheer('big')`, guarded (`js/cheer.js`, docs/CHEER.md). Off until a parent turns it on. No rule changes.

## v0.4.0 - Milestone 3 (2026-10-29)
- Sparks: a free counter. +1 spark per 15 seconds while two or more friends sing on the stage and the page is visible, cap 99. Nothing accrues in the background. A "Wish" button gives 3 free sparks at any time. No timers, streaks, daily bonus or anything that can be missed.
- Eggs: 5 sparks puts an egg in the nest. It hatches in about 20 seconds, tap it to warm it (2 seconds sooner per tap). It hatches a blend you do not have. With all 6 owned the egg twinkles and refunds its sparks.
- Mixing pot: pick any two of the 12 friends, tap Mix. Six invented pairs make a blend at once (nothing is used up) and are saved in the Discovery book. Other pairs say "Not this time".
- 6 original blends: Mossweave, Halohum, Dewglint, Trotleaf, Tockmoon, Twirlwisp. Own art (generator additions: `ringband`) and own sounds. Tray gets a fourth chip, Blends.
- Collection screen (button on the door screen and in every world): sparks, nest, Discovery book, blends you own. Mixing pot screen. Home stays on every screen.
- New save key `nightlite.save` (version 4: sparks, blends, found recipes, nest). v0.1.0, v0.2.0 and v0.3.0 saves still load. Works with storage blocked.

## v0.3.0 - Milestone 2b (2026-10-29)
- The Star Observatory door opens ("Through the skylight"). 80 BPM, 6 slots, 4 new creatures: Dozemoon (pad), Glintwand (bell), Twirltail (sweep), Ringhum (soft drum), all C major pentatonic.
- Deep night sky look: skylight, telescope silhouette, twinkling stars, slow shooting stars. Soft pink and lilac star-map lines join the friends on the stage (decoration only, taps pass through).
- New world switcher: three chips (Garden, Attic, Observatory) above the tray replace the stacked rows. One tap shows another world's four friends. The stage, sound and undo history stay. Keys 1 to 4 place the shown friends.
- All three doors are open. The "Coming soon" state is gone. Home stays on every screen.
- Art generator: bodies moon, star, comet, planet, eyes twinkle, mouth hum, accessories nightcap, wand, sparkles, cowhat, swirl. Synth: `whoosh` and `thrum` drum voices.
- Tempo rule across worlds: first creature placed sets it (Garden 90, Attic 100, Observatory 80). v0.1.0 and v0.2.0 saves still load.

## v0.2.0 - Milestone 2a (2026-10-28)
- The Toy Attic door opens ("Through the hatch"). 100 BPM, 6 slots, 4 new creatures: Clopsy (beat), Skeinie (pluck), Cogwick (tick), Fluffhorn (chime), all C major pentatonic.
- Warm attic look: planks, cardboard stage, faded pink and cream, sunbeam with dust motes.
- Art generator: new bodies, eyes, mouths and accessories. Synth: new `clop` and `click` drum voices.
- Both worlds share one stage. The first creature placed sets the tempo. Save stores the tempo and works across worlds. Keys 5 to 8 place the other world's friends.
- The Star Observatory still says "Coming soon". Home button stays on every screen.
- Renamed three creatures to stay clear of existing names: Hedgey is now Shrublet, Tocklet is now Cogwick, Mallowhorn is now Fluffhorn. Ids are unchanged, so saved mixes still load.

## v0.1.0 - Milestone 1 (2026-10-27)
- Engine forked from S4K Mixer v2 (synth, art generator, tray, drag, undo, save, volume, keyboard). Classic pack not used.
- Door screen with three doors. Only the Night Garden opens. The Toy Attic and Star Observatory say "Coming soon".
- Night Garden: 90 BPM, 6 stage slots, 4 creatures (Mossle, Glimmow, Puddlet, Shrublet), all in C major pentatonic.
- Tap to place and remove, drag, undo, reset, mute, volume, save and load one mix, keys 1 to 4.
- Home button on every screen. Name checks logged in ASSET_LOG.md.
- Added to js/catalog.js and the homepage Just added row.
