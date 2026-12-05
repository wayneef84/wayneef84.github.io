# F.O.N.G. Tower Defense

A gentle tower defense for young players. Hungry visitors walk a path to the jar. Helpers feed or distract them. Nobody gets hurt.

## How to play
1. Tap a plus spot and pick a helper.
2. Press the start button. Visitors walk the path.
3. Full visitors leave and give coins. Buy more helpers or grow them to level 2.
4. Clear all 10 rounds with something left in the jar.

Tap a placed helper to **Grow** it (up to level 3), **Hop** it to another spot, change its **Costume** or **Sell** it (70% of the coins come back). If the jar empties you can try the same round again. After round 10 you can play **Endless rounds**. There is a Pause and a 2x speed button.

| Helper | Cost | What it does |
|---|---|---|
| Tossing | 50 | One visitor at a time |
| Slowing | 60 | Slows one visitor |
| All-around | 90 | Reaches every visitor in range |

## Buddy Links
Two different helpers on neighbouring spots become buddies (a dashed line shows it). Hop is free between rounds and costs 25 magic during one.

| Buddies | Helpers | Bonus |
|---|---|---|
| Sticky Snack | Tossing + Slowing | Both give 25% more |
| Party Pair | Tossing + All-around | Both act 25% faster |
| Big Hug | Slowing + All-around | Both reach farther |

Each one you discover is written in the Buddy Book and gives 15 XP.

## Magic
Magic refills during rounds and from full visitors. One golden visitor per round (from round 2) gives triple coins and extra magic.

| Ability | Magic | Player level | Effect |
|---|---|---|---|
| Nap Time | 40 | 1 | All visitors stop for a moment |
| Snack Shower | 60 | 2 | Every visitor gets a snack |
| Hustle | 50 | 4 | Helpers act twice as fast for a while |

## Player level
Clearing rounds earns XP. Each level gives one star for the **player** screen (the star button): starting coins, jar size, power for each helper type, most magic and magic refill, up to 5 stars each. Stars can be taken back; Pocket money and Bigger jar stars only at the start of a new game. Starting coins and jar size count from the next new game.

## Saving
The game saves by itself between rounds, on this device. A new game keeps your level, stars, Buddy Book, pieces and skins. Export and import are in the site Settings, Data tab.

## Skins
Open **Skins** to pick a theme (Cookie Jar is the default, Berry Garden is the other), a look for each helper type, and the visitors. One placed helper can also have its own look with **Costume**. Skins never change how strong anything is.

## Pieces and visitors
Each theme has 6 pieces, one for clearing rounds 1, 3, 5, 7, 9 and 10 while that theme is on. Pieces stay when you start a new game.

| Visitors | Needs |
|---|---|
| Dessert Parade | 3 of 6 Cookie Jar pieces |
| Space Visitors | 4 of 6 Berry Garden pieces |
| Baby Dinos | 6 of 6 Cookie Jar pieces |

## Adding skins
All files are in `js/skins/`. Add a new file and a `<script>` tag in `index.html` before `app.js`. Drawings are canvas functions centred on 0,0, about 40 units wide.

- **One helper skin:** `FongTD.skins.addTower({ id, role, name, draw(ctx), shot(ctx, from, to, progress, range) })`. Roles are `thrower`, `slower`, `splash`.
- **A theme:** `addTheme({ id, name, icon, colors, words, pieces (6), towers (default skin id per role), enemies (basic, quick, big), goal(ctx, shareLeft) })`. Copy `garden.js`.
- **A visitor set:** `addVisitors({ id, name, unlock: { theme, count }, enemies })`. `count` is the X in "X of 6".

Then run `node tests/tower-defense.test.js`.
