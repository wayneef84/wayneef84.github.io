# Architecture

Classic ES5 scripts, one global `FongTD`. Works from `file://`.

| File | Job |
|---|---|
| `js/engine.js` | Rules only: board, path, pads, helpers, visitors, rounds, magic, Buddy Links, endless mode, saved run checks. No DOM, no skin names |
| `js/progress.js` | Player XP, level, star perks, Buddy Book. Passed to the engine as `mods` |
| `js/skins/registry.js` | Themes, helper skins, visitor sets, pieces. Draw helpers |
| `js/skins/cookies.js`, `garden.js`, `extras.js`, `visitors.js` | Skin data and drawings |
| `js/app.js` | Canvas, pad buttons, panels, skins dialog, saving |

## Skin order
Helper look: that one helper, then the player's choice for the type, then the theme default. Visitor look: the chosen unlocked set, otherwise the theme's own.

## Save
Key `fong.towerdefense.save`: `{ v: 1, prefs: { theme, towers, visitors }, pieces: { themeId: [index] }, profile: { xp, perks, book }, run: { wave, coins, lives, jar, mana, endless, towers } }`.
The run is saved between rounds. Leaving mid round resumes at the start of that round. Bad data is dropped. The key is in the `js/gamesaves.js` manifest.

## Board
8 x 11 cells of 45 units, scaled to fit. Pads are real round buttons laid over the canvas, 1.4 cells wide so they never cover each other. Small portrait phones use shorter controls and short landscape screens give the board the full height. Only the smallest landscape size (568 x 320) leaves pads under the 44 px target.
