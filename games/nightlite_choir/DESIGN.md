# Nightlite Choir+: Design

Status (v0.8.0 adds rarity looks, the ticket bag, the portrait reel and the Checklist, see the end of this file): milestones 1 (Night Garden), 2a (Toy Attic), 2b (Star Observatory) and 3 (sparks, eggs, Mixing pot, 6 blends) built. Written 2026-10-28, updated 2026-11-04 (v0.7.0 polish: tap grades, reveal, seasons, Changelog).

## Concept
A cozy collect-and-arrange music game for a young child. Little creatures hatch from eggs. Each one sings a short loop. Put them on a stage and the loops layer into a song. Standalone web game, no accounts, no network, no ads, no purchases.

It is one game with three worlds you reach from a bedroom at night:

| World | Door | Feel | Tempo | Creatures |
|---|---|---|---|---|
| The Night Garden | The window | Sleepy glowing garden beds (moss, pond, hedge, path) | 90 BPM | Mossle (low hum), Glimmow (glow chime), Puddlet (drip beat), Shrublet (rustle shaker) |
| The Toy Attic | The hatch | Forgotten toys in a warm attic: wood planks, cardboard, a sunbeam with dust motes | 100 BPM | Clopsy (clip-clop beat), Skeinie (yarn pluck), Cogwick (tin tick), Fluffhorn (music-box chime) |
| The Star Observatory | The skylight | Cosmic creatures hatch from meteor eggs, constellations are the stage | 80 BPM | Dozemoon (low pad), Glintwand (high bell), Twirltail (whoosh sweep), Ringhum (soft drum) |

The title is decided: **Nightlite Choir+** (the plus means more). The creature names are working names. Every name goes through the check in IP-GUARDRAILS.md before it ships.

## Toy Attic creatures (built in milestone 2a)
The placeholder names Clankin, Spoolie, Buttonbug and Tinglet were replaced. Only generic toy ideas are used. No real character, outfit or name.

| Creature | Idea | Role | Sound | Look |
|---|---|---|---|---|
| Clopsy | Hobby horse | Beat | `clop` drum voice: hollow wooden clip-clop on G4 C4 E4 C4, gallop pattern | Tan horse head on a stick, pink yarn mane, star on the cheek |
| Skeinie | Rag doll with yarn braids | Pluck | Triangle-wave pluck, C D E G A in octave 4 | Cloth face, button eyes, stitched smile, mustard-gold yarn braids, dusty pink dress with a mint patch |
| Cogwick | Tin wind-up toy | Tick | `click` drum voice: tick-tock pair, last step is a four-click ratchet | Blue-grey tin box robot, rivets, dial, wind-up key, two bulb antennae |
| Fluffhorn | Plush unicorn | Chime | Music-box sine chime, octave 6, C D E G A | Cream plush, soft gold horn, rose and mint mane, hooves |

## Star Observatory creatures (built in milestone 2b)
The placeholder names Orbi, Twinklit, Cometail and Moonmo were not cleared and were replaced. Only generic ideas are used. No real character or name.

| Creature | Idea | Role | Sound | Look |
|---|---|---|---|---|
| Dozemoon | Sleepy moon | Pad | Triangle-wave chord pad (C or G with fifth and octave), slow swell, 900 Hz low-pass, gentle vibrato | Cream-lilac moon face, craters, pink nightcap with a gold star |
| Glintwand | Little star with a lightstick | Bell | Sine bell with a bright overtone, octave 6 and 7, rising run then a gentle fall (C D E G A) | Pink rounded star, sparkle eyes, lilac wand with a glowing star tip |
| Twirltail | Comet | Sweep | `whoosh` voice: airy noise band that opens and fades plus a thin glide that ends on G5 then E5 | Violet comet head, big pink swirl tail |
| Ringhum | Humming planet | Soft drum | `thrum` voice: warm felt-mallet drum, pitch cycles C3 G3 E3 G3 | Periwinkle planet, pink ring, small pink cowgirl hat, humming note |

Each world has its own stage (see "The stage" below). The first creature placed on a stage sets its tempo (Garden 90, Attic 100, Observatory 80), so a stage can mix friends from all worlds. A three-chip world switcher in the tray (plus a Blends chip) only changes which friends the tray offers. Stages are switched from the doors.

## The stage (v0.6.0)
The stage is a scene, not a grid of buttons. The tray tiles stay as the selectors. Friends stand at fixed spots placed by percent of a 5:4 scene box (`js/layout.js`): back spots are higher and smaller (depth scale 0.7), front spots are lower and bigger (1.0), and front friends overlap back ones. A friend is 25% of the scene width times its scale, so about 59px at the back and 85px at the front on a 340px wide phone scene.

| World | Spots | Layout idea |
|---|---|---|
| Night Garden | 8 | Three staggered rows on a gentle hill (3 back, 2 middle, 3 front), a soft green rise behind them |
| Toy Attic | 9 | Three shelf levels with three toys each, drawn with wooden planks under every level |
| Star Observatory | 10 | An orbit around the middle of the sky, high friends small and low friends big. The dashed star-map lines join the friends in spot order |

- Tap a tile: the friend goes to the first empty spot. Drag a tile onto any spot (an occupied spot is replaced). Drag a friend on the stage to an empty spot, or onto another friend to swap (the loops keep running, Undo moves them back). Tap a friend to send it home. Empty spots are soft dashed circles with a "+".
- Each friend bops on the beat with its own small phase and floats a note. While its voice plays it also pulses a soft glow. Friends the player has not found stay as still, silent dark silhouettes with a "?". Reduced motion turns all of it off.
- Each world keeps its stage while the page is open. Leaving a world (or the Collection and the pot) stops the sound, coming back starts that stage again. Switching worlds at the doors clears Undo.
- Saves (`nightlite.mix`) keep the same shape plus the world id. Load puts the friends on that world's stage and drops extras beyond its capacity. Older 6-slot saves load as they are.

## Version 1 scope
1. One stage per world, each with its own capacity: Garden 8, Attic 9, Observatory 10. Tap a creature to place it. Its loop starts in time with the others.
2. 12 original base creatures, 4 per world. They are free and always available. Art from the generator, sound from the synth.
3. Sparks, eggs, the Mixing pot and the Discovery book add 6 NEW things to collect (blends). Nothing that already works is locked or hidden. See "Sparks, eggs and the pot" below.
4. Local save in localStorage (keys start with `nightlite.`). Everything works with storage blocked.
5. Phone and tablet first: 52 px touch targets, drag or tap, undo, mute, volume.

Later: more worlds, seasons, a spooky night mode (reuse the S4K rules: off by default, no gore, no jump scares, big exit button).

## Sparks, eggs and the pot (built in milestone 3)
All numbers are ours and live as constants at the top of `js/app.js`.

| Thing | Rule |
|---|---|
| Sparks | A free counter. +1 spark for every 8 seconds that two or more creatures stand on the stage and the page is visible. Cap 99. Nothing accrues while the tab is hidden or closed. No daily bonus, no login streak, no countdown, nothing to miss or lose. |
| Wish on a star | A free button (door screen, every world, Collection): +6 sparks at any time, no timer. So a child can never get stuck. At 99 it says the jar is full. |
| Egg | (see Tiers, luck and eggs below) 3 sparks puts one egg in the nest (one egg at a time). It hatches by itself after about 12 seconds that the game is open and visible. Tapping the egg warms it: each tap rolls a grade and takes time off (see Egg tap quality below). Waiting is optional. The hatch is animated (shake, split, sparkles). It hatches any blend, 3 times as likely to be one the child does not own. A repeat gives the 3 sparks back. A shimmering twin is 1 in 10 from an egg and from the pot. |
| Mixing pot | The pot empties after a good mix. Pick 2 to 5 friends (the 12 base creatures, plus blends you own), tap Mix. A group that matches a recipe exactly (order never matters) makes the blend at once with a short sparkle. The friends are NOT used up. The recipe is saved in the Discovery book. Other groups say "Not this time. Nothing was lost." Eggs and the pot make the same blends. The pot is the guaranteed path. v0.5.0 adds Match my stage, What can I make?, hints and rare friends, see below. |
| Discovery book | One card per recipe: the ingredient faces plus the blend, or "?" faces and the one-line clue while it is not found. Page 1 holds recipes of base friends, page 2 the recipes that use a blend. Eggs do not fill the book, only the pot does. |
| Collection screen | Sparks, the nest, the Mixing pot button, the blends owned and the rare friends (tap one to hear it), then the Discovery book. Button on the door screen and in every world. |

## Blends (built in milestone 3)
Each blend has parents from two DIFFERENT worlds, its own art (two parents' visual traits mixed), its own sound role and its own name. The recipe table is invented here. The tempo of a blend is the tempo of its first parent's world, and the "first creature placed sets the tempo" rule still applies.

| Blend | Parents | World mix | Role and sound | Look |
|---|---|---|---|---|
| Mossweave | Mossle + Skeinie | Garden + Attic | Wobble bass: triangle wave, 700 Hz low-pass, vibrato, C3 E3 G3 A3 | Moss-green round body, yarn braids, button eyes, stitched smile, patch, sprout |
| Halohum | Glimmow + Ringhum | Garden + Observatory | Glow arpeggio: soft sine doubled an octave up, slow attack, C5 E5 G5 A5 D5 | Pale blue ghost, antennae, pink ring around the body, humming note |
| Dewglint | Puddlet + Glintwand | Garden + Observatory | Droplet marimba: short decaying sine with a strong 2nd harmonic, G5 A5 C6 E5 | Light blue drop, star eyes, lightstick wand and sparkles |
| Trotleaf | Shrublet + Clopsy | Garden + Attic | Hop pluck: short square-wave plucks, 2000 Hz low-pass, G4 C5 E5 A4 | Green hobby-horse head, leafy mane, a leaf, star on the cheek |
| Tockmoon | Cogwick + Dozemoon | Attic + Observatory | Chord stabs: saw wave, 1500 Hz low-pass, stabs on C4 G4 A4, each with a fifth and an octave (C G C, G D G, A E A), off the beat | Tin-grey moon with craters, grille mouth, gold cap, wind-up key |
| Twirlwisp | Fluffhorn + Twirltail | Attic + Observatory | Ooh voice: formant "o" vowel song, C5 E5 G5 A5 | Lilac plush body, pink swirl tail, small gold horn, singing mouth |

## Sound rules
- All loops are in C major pentatonic, so any mix of creatures from any world sounds fine together.
- Stage tempo comes from the first creature placed (same rule as S4K v2): synthesized loops re-render at that tempo.
- Each creature has one job (bass, chime, beat, texture, pad, sweep) so layers do not fight.
- Peak volume is capped. Nothing sudden or loud.

## Reuse from S4K Mixer v2 (code only)
Copy and adapt these files into this folder. Do not import from `games/sprunki_v2/`:
- `js/synth.js` (synth), `js/art.js` (art generator), the tray, drag and drop, undo, save and load, volume and keyboard code in `js/app.js`, and the pack data format.
- Do NOT reuse the Classic pack, its images or its loops. Those come from the community Sprunki game. See IP-GUARDRAILS.md.

## Tiers, luck and eggs (v0.6.0)
All rules are in `js/eggs.js` (no DOM, tested). Tier numbers per blend are in `js/worlds/tiers.js`.

| Thing | Rule |
|---|---|
| Tiers | Every blend has one tier: 1 grey, 2 green, 3 blue, 4 purple, 5 gold, 6 red. 42 blends: 12, 10, 8, 6, 4, 2. Shown by a colored border and dots, plus a spoken color name. No tier words on screen. Higher tiers need more ingredients. The 12 base friends are always free |
| Egg roll | The egg rolls a tier first: 50, 28, 14, 6, 1.9 and 0.1 percent. Then a blend of that tier, 3 times as likely to be one you do not have |
| Depleted tier | A tier you own completely hands its share to the next tier up that still has something new. Other tiers keep their odds |
| Luck | A bonus in percent points. It moves that much of the odds off the lowest live tier and up into the higher live tiers, in proportion to their normal odds. Cap 60. A hatch spends all banked luck |
| Selling a repeat | A repeat (blend already owned, no new shimmer) gives the 3 sparks back and banks luck by its tier: 0.5, 1, 2, 4, 8, 16 percent points. A rarer repeat is worth more. The bonus shows under the friend and as "Banked luck" in the nest |
| Egg looks | Each egg gets a random color. Special eggs: pattern +5 (spots, stripes or zigzag), sparkle +12, rainbow +25, golden +45, weights 12, 6, 3.5 and 0.5 out of 100 (the rest are plain). The boost is luck for that egg only. Eggs found shows each kind once seen, with its bonus, and "?" until then |
| Shimmer | The shimmering twin is unchanged: 1 in 10 on a mix or an egg, collectible only |

## Egg tap quality (v0.7.0, invented mechanic)
Each warm tap rolls a grade. This is our own idea: no timing skill is needed, it is a small surprise on every tap. Nothing ever costs time, no grade adds seconds, and there is no streak or penalty.

| Grade | Chance | Effect | Look and sound |
|---|---|---|---|
| Perfect! | 8% | Hatches the egg at once | Big gold label, gold burst, shaking glow, long rising run of notes |
| Great! | 17% | 4 seconds off | Blue label and burst, glow, three notes |
| Good! | 30% | 3 seconds off | Green label and burst, two notes |
| Nice | 45% | 2 seconds off | Plain label, small burst, one note |

Retune: v0.6.0 took 3 seconds per tap (4 taps for 12 seconds). With these numbers the average hatch is about 4.1 taps (tested), so the feel is close to before. HATCH_SECS stays 12. The label is also read out by a polite live region. Reduced motion keeps the label (static) and drops the movement. Code: `TAP_GRADES` and `rollTap` in `js/eggs.js`.

## Hatch reveal (v0.7.0)
New friend: bounce pop, sparkles, a happy run of chime notes, then a name card (ribbon "New friend!", name, season badge, tier dots). Repeat: a soft chime, the friend dissolves into a star that flies to the sparks counter, the counter ticks up one by one with a pulse and a soft blip. The refund is the same as before (3 sparks, luck banked by tier).

## Seasons and the Changelog (v0.7.0)
- Every creature has `season` (a whole number). All 54 current ones (12 base, 42 blends) are Season 1. The badge is plain: "S1", accessible name "Season 1", on tray tiles, stage friends, pot tiles, Collection cards, the reveal card and the Changelog. No season headers, dividers or filters.
- The Changelog dialog lists releases newest first (version, date, season, notes, new friends with small art) and a "Season 1 friends" list. Friends the child has not found show as silhouettes, so it never spoils the Discovery book. Source of truth: `js/changelog.js`.
- Stage animation later: creature data keeps `art` (the generator spec, already split into body, eyes, mouth and accessories) and has a reserved `parts` field (null). A later phase can fill `parts` with per-character sprite parts and pivots without changing anything else.

## Saves and sharing (v0.6.0)
- A save is the device's collection (sparks, blends, recipes, rares, nest) and carries the game version. A newer save loads and is kept intact.
- A share link is only a stage: `?w=garden&mix=id.id..id` (`w` is the world id, optional, default garden; the number of spots allowed is that world's capacity). It never carries a collection. Friends the visitor lacks show as silent outlines until they find them.

## Pot upgrade (v0.5.0)
- Recipes have 2 to 5 distinct ingredients. Ingredients are base friends or blends the child owns. No two recipes share an ingredient set, so one pot never matches two blends. 21 blends now: the 6 above plus 15 from set CLAUDE (6 pairs, 4 triples, 3 quads, 2 quints, see [RECIPES_CLAUDE.md](RECIPES_CLAUDE.md)). A second set can be dropped in.
- Match my stage: fills the pot with up to 5 distinct stage friends. If part of the stage belongs to a recipe not found yet, it uses that part.
- What can I make?: big cards. With nothing in the pot: recipes whose friends are all on the stage. With picks: recipes that include them. Unfound recipes come first, shown as the ingredient faces, "?" and the clue. Tapping a card fills the pot.
- Hints (numbers only, never names): "Almost! Add N more friend(s)" when the pick is part of a recipe NOT found yet whose other friends you own (found recipes never give "Almost"). "That is a lot of friends. Try fewer." when the pick holds a whole recipe (found or not) plus extras. If both are true, "Try fewer" wins, so the two never contradict. No match and no hint: "Not sure about that group. Try Mix and see." Nothing is ever lost.
- Found recipes: still mixable ("made it again"), shown last in What can I make? with face and name, skipped by Match my stage and by "Almost".
- Rare friends: 1 in 10 on a successful mix or an egg, a shimmering twin of the blend (hue shift, sparkles, brighter sound) given in addition to the normal one. Collectible only, never needed. Off switch in the pot, saved.
- Tempo of a blend: first listed ingredient's world, through blends if needed.

## Creature data format
```
{ id: 'mossweave', name: 'Mossweave', season: 1, role: 'wobble bass', blend: ['mossle', 'skeinie'], clue: 'one line shown for unfound recipes',
  parts: null /* reserved: per-character sprite parts for stage animation */,
  art: { /* art generator spec */ }, synth: { /* synth spec, C pentatonic */ } }
```
Base creatures are in `js/worlds/*.js` (no `blend` field). Blends are in `js/worlds/blends.js` and any `js/worlds/blends_*.js` set. The `blend` list (2 to 5 ids) is the recipe: order does not matter. Parent ids are the internal ids (some differ from the display names: `hedgey` is Shrublet, `tocklet` is Cogwick, `mallowhorn` is Fluffhorn).

## Milestones
1. Fork the S4K engine into this folder, rename, one world, 4 creatures, runs from file:// and Pages.
2. Add the other two worlds and all 12 creatures (done: 2a Attic, 2b Observatory).
3. Eggs, sparks and combine, with 6 blends (done, v0.4.0). Pot upgrade with 21 blends and rares (done, v0.5.0).
4. Polish, save and load, tests, docs, catalog entry, PR.

Each milestone ends with a commit and a push. Test with Playwright (play the game, check the console, phone width).

## Open decisions for Wayne
- Final creature and blend names (the title is decided).
- The spark numbers: 1 per 8 s, Wish +6, egg 3, hatch 12 s, tap grades 2/3/4 s and Perfect. Easy to change in app.js and `js/eggs.js`.
- Whether a creature may be named after, or look like, anything from the family. Default: no real names in the public repo.

## Rarity levels and the ticket bag (v0.8.0)
Every blend you own can show up in up to 6 looks, one per rarity level (grey, green, blue, purple, gold, red). The looks are only a different dress for the same friend: same name, same sound. Each friend keeps its own bag of 1000 tickets (500, 280, 140, 60, 19, 1). Each hatch of that friend draws one ticket. A look you did not have is yours and costs one ticket. A look you already had is a repeat: the bag throws out a bigger bite of that level and the egg is sold for sparks as before. So a full set of looks for one friend takes at most 26 hatches of that friend, never a lifetime. No lower looks are handed out for free. The Mixing pot gives the plain (grey) look. Retiring friends is not built.

### Portrait and reel (v0.8.0)
Tap a friend in the Collection to open its portrait. Under the picture is a small reel: tap the up and down buttons, press the arrow keys or swipe to spin through the 6 looks (grey, green, blue, purple, gold, red). Looks you have are in color. Looks you do not have yet are dimmed, with a lock and the words "Locked". Each look adds something to the picture and they stack: a soft glow ring, a second ring with sparkles, a golden halo, a ribbon bow, and at the top look orbiting stars. The names are color names only, no grade words. The reel starts on your best look.

### Checklist (v0.8.0)
A screen of its own, opened from a button on the Collection (which keeps just the "X of Y" total). At the top: "X of Y found". Then one row per season, newest first ("Season 1: A of B"). Tap a row to open it: found friends in color, friends not found yet as dim outlines with a "?" and the words "Not found yet". Seasons come from each friend's `season` number, so Season 2 appears on top by itself once it has friends. The 12 base friends count as found from the start.

## Season 2, First snow (v0.9.0, 2026-11-06)
12 new blends, all `season: 2`, in `js/worlds/blends_s2.js`. Season 1 friends stay (no retiring this wave). The Checklist shows a Season 2 row on top by itself.

| Blend | Recipe | Tier | Role |
|---|---|---|---|
| Snowpip | Puddlet + Ringhum | 1 grey | flake tick (pop drum) |
| Mittenhop | Skeinie + Clopsy | 1 grey | mitten pat (clap) |
| Cuppamoon | Glimmow + Dozemoon | 1 grey | warm lullaby (low sine) |
| Frostfern | Shrublet + Glintwand | 1 grey | icicle tinkle (high triangle) |
| Sledbell | Clopsy + Cogwick + Glintwand | 2 green | sleigh shaker |
| Driftwhirl | Twirltail + Puddlet + Mossle | 2 green | snow drift (noise) |
| Woolwhisk | Fluffhorn + Skeinie + Ringhum | 2 green | woolly ooh (voice) |
| Hearthum | Glowfluff + Cogwick + Dozemoon | 3 blue | fireside bass |
| Glazeglow | Dewglint + Shrublet + Twirltail | 3 blue | ice arpeggio |
| Tinselthump | Hushbush + Halohum + Tintrot | 4 purple | tinsel tom |
| Frostlantern | Snowpip + Frostfern + Sledbell + Nodlight + Lanternip | 5 gold | frost pad |
| Flurrytune | Woolwhisk + Glazeglow + Hearthum + Driftwhirl + Mittenhop | 6 red | snowfall music box |

## Fast wishes (v0.9.0)
Every Wish gives 6 as before. Tapping fast adds a bonus: a tap within 250 ms of the last one is fast, the bonus starts at 1 and doubles every second of fast tapping without a break (1, 2, 4, 8, 16, 32), capped at 32. A slower tap starts over. More stars fly out at higher levels. Numbers are constants at the top of `js/wishes.js` (FAST_MS, STEP_MS, BONUS_CAP). The spark jar (99) is still the overall limit, so a few seconds of fast tapping fills it: lower the base or raise the jar if the boost should matter more.

## Pot and Collection (v0.9.0)
- The pot empties after every mix, match or not, and an Empty pot button clears it.
- Discovery book: 5 recipes per page with Back and Next. My blends: owned friends only, 12 per page, plus a line with how many are left (the Checklist has the outlines).

## Friendship moments (v0.10.0, 2026-12-05)
- Neighbor hellos reward placement without words. Calm by design: one pair at a time, no new sound.
- The shy friend is guaranteed: 3 friends on stage, no chance roll, timer or cost, and Undo never removes it. Constants `JOIN_AT` 3, `JOIN_SECS` 2, `HELLO_EVERY` 5 in `js/friends.js`.
- Shy friends are kept apart from blends so recipe and egg counts do not change.
