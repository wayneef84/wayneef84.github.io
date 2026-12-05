/*
 * Nightlite Choir+: in-game Changelog data. No DOM here, so tests/nightlite.test.js can run it. Strict ES5.
 * window.NightliteChangelog.releases is ordered NEWEST FIRST. Each release:
 *   { version: '0.7.0', date: 'YYYY-MM-DD', season: 1, notes: ['plain sentences'], newCreatures: ['creature ids introduced in that release'] }
 * The dialog in js/app.js draws it (Settings and the door screen open it). A creature a child has not found yet shows as a dark
 * silhouette there, so the Changelog never spoils the Discovery book. Add a release at the TOP when the version changes, and keep
 * CHANGELOG.md and GAME_VERSION in js/app.js in step. Seasons: every creature has a `season` number (1 or 2 so far).
 */
(function (w) {
    'use strict';
    var releases = [
        { version: '0.10.0', date: '2026-12-05', season: 2,
          notes: [
              'Friends who stand side by side now lean in and say hello with a little heart while they sing.',
              'Someone shy is peeking from the corner of the stage. Put three friends on stage and they will feel brave enough to join, and stay for good.'
          ],
          newCreatures: [] },
        { version: '0.9.0', date: '2026-11-06', season: 2,
          notes: [
              'Season 2, First snow: 12 new snowy friends to mix and hatch. Every Season 1 friend stays.',
              'Tap Wish fast for a bonus. Keep tapping and the bonus doubles every second, up to 32 extra sparks a tap, with more stars.',
              'The friend buttons above the tray only change which friends you can pick. Your stage stays put, so friends from every world and your blends can sing on any stage. Change stages from the Doors.',
              'Drag a friend on the stage to move them to an empty spot, or onto another friend to swap places. They keep singing in time. Undo moves them back.',
              'The Mixing pot empties after every mix, even when it does not match. A new Empty pot button clears it any time.',
              'The Discovery book shows 5 recipes at a time with page buttons, so the Collection is shorter to scroll.'
          ],
          newCreatures: ['snowpip', 'mittenhop', 'cuppamoon', 'frostfern', 'sledbell', 'driftwhirl', 'woolwhisk', 'hearthum', 'glazeglow', 'tinselthump', 'frostlantern', 'flurrytune'] },
        { version: '0.8.0', date: '2026-11-04', season: 1,
          notes: [
              'Every friend can now have 6 looks (grey, green, blue, purple, gold, red). Each look adds something to the picture: a glow ring, sparkles, a halo, a ribbon bow, orbiting stars.',
              'Eggs now draw the look of the friend that hatches from a bag of tickets that belongs to that friend. A full set of looks for one friend takes at most 26 hatches of that friend.',
              'A repeat friend with a new look is kept. A repeat with a look you already have still gives your sparks back.',
              'Tap a friend in the Collection to see its portrait. Spin the rarity reel with the up and down buttons, the arrow keys or a swipe. Looks you do not have yet are dimmed with a lock and the word Locked.',
              'A new Checklist screen lists every friend by season, newest first. Open a season to see who is found in color and who is still hiding as an outline.',
              'Your old saves load as they are. Every friend you own keeps the plain look.'
          ],
          newCreatures: [] },
        { version: '0.7.0', date: '2026-11-04', season: 1,
          notes: [
              'A clearer spark icon: a gold star on a dark badge, easy to see on every world.',
              'Tapping the egg now rolls a grade: Perfect (rare, hatches at once), Great, Good or Nice. You see a label, hear a different sound and get a different sparkle. Nothing ever slows the egg down.',
              'A new friend pops out with a bounce, sparkles, a happy chime and a name card.',
              'A friend you already have melts into a star that flies to your spark counter. The counter ticks up and glows.',
              'Seasons: every friend has a small season badge, S1. All friends so far are Season 1.',
              'This Changelog, in Settings and on the door screen.',
              'Settings can back up and restore this game to a file or, if a grown-up sets it up, to Google Drive.'
          ],
          newCreatures: [] },
        { version: '0.6.0', date: '2026-11-02', season: 1,
          notes: [
              'Each world has its own bigger stage: the Garden holds 8 friends, the Attic 9 and the Observatory 10.',
              'Sparks come faster, Wish on a star gives 6, eggs cost 3 and hatch in about 12 seconds. The egg shakes, splits and sparkles.',
              'Every blend has a color tier (grey, green, blue, purple, gold, red). Eggs roll a tier first, so gold and red are special.',
              'A repeat gives your sparks back and banks luck for the next egg. Eggs come in colors, and special eggs carry a luck bonus.',
              'The Collection plays a friend when you tap it. Share a stage with a link. Saves carry the game version.',
              '21 new blends (set MORE).'
          ],
          newCreatures: ['pebblepuff', 'fernibell', 'thimblepop', 'moondrizzle', 'wobblenook', 'lanternip', 'buttonbeam', 'tumbleglow', 'marbleroll', 'cuddlecog', 'wispberry', 'starstitch', 'cloudhopper', 'briarbop', 'pipewhirl', 'ticklebloom', 'dreamlantern', 'carouselle', 'meadowsong', 'auroraloom', 'lullaquilt'] },
        { version: '0.5.0', date: '2026-11-01', season: 1,
          notes: [
              'The Mixing pot takes 2 to 5 friends, and blends you own can be ingredients.',
              'Match my stage and What can I make? help you find new recipes, with number-only hints.',
              'Shimmering rare friends: a twin of a blend with new colors and a brighter sound.',
              '15 new blends (set CLAUDE). The Discovery book has two pages.'
          ],
          newCreatures: ['lilybop', 'tintrot', 'streakle', 'glowfluff', 'hushbush', 'yarnkite', 'nodlight', 'tootlepip', 'sprizzle', 'warblestar', 'patterpop', 'bounceboom', 'cozynub', 'glimmerjig', 'jubilume'] },
        { version: '0.4.0', date: '2026-10-29', season: 1,
          notes: [
              'Sparks: free, they trickle in while friends sing, and Wish on a star is always free.',
              'Eggs in a nest, the Mixing pot, the Discovery book and the Collection screen.',
              '6 blend friends made from two parents from different worlds.'
          ],
          newCreatures: ['mossweave', 'halohum', 'dewglint', 'trotleaf', 'tockmoon', 'twirlwisp'] },
        { version: '0.3.0', date: '2026-10-29', season: 1,
          notes: [
              'The Star Observatory opens: a deep night sky, shooting stars and a soft star map on the stage.',
              'A world switcher in the tray. All three doors are open.'
          ],
          newCreatures: ['dozemoon', 'glintwand', 'twirltail', 'ringhum'] },
        { version: '0.2.0', date: '2026-10-28', season: 1,
          notes: [
              'The Toy Attic opens: wood planks, cardboard, a sunbeam with dust motes.',
              'Both worlds share one stage. The first friend placed sets the tempo.'
          ],
          newCreatures: ['clopsy', 'skeinie', 'tocklet', 'mallowhorn'] },
        { version: '0.1.0', date: '2026-10-27', season: 1,
          notes: [
              'The first world, the Night Garden, with a door screen.',
              'Tap or drag friends onto the stage, undo, reset, mute, volume, save and load.'
          ],
          newCreatures: ['mossle', 'glimmow', 'puddlet', 'hedgey'] }
    ];

    function latest() { return releases[0]; }
    // 'v0.7.0' or '0.7.0' -> release or null
    function find(v) {
        var s = String(v || '').replace(/^v/, ''), i;
        for (i = 0; i < releases.length; i++) if (releases[i].version === s) return releases[i];
        return null;
    }
    // All creature ids that appeared in a season, oldest first (the Season list in the dialog)
    function seasonIds(season) {
        var out = [], i, j, r;
        for (i = releases.length - 1; i >= 0; i--) {
            r = releases[i];
            if (r.season !== season) continue;
            for (j = 0; j < r.newCreatures.length; j++) if (out.indexOf(r.newCreatures[j]) < 0) out.push(r.newCreatures[j]);
        }
        return out;
    }
    function seasons() {
        var out = [], i;
        for (i = releases.length - 1; i >= 0; i--) if (out.indexOf(releases[i].season) < 0) out.push(releases[i].season);
        return out;
    }
    // The shape the Settings "What is new" list uses: { v: 'v0.7.0', date, items: [...] }
    function whatsNew() {
        var out = [], i;
        for (i = 0; i < releases.length; i++) out.push({ v: 'v' + releases[i].version, date: releases[i].date, items: releases[i].notes });
        return out;
    }

    w.NightliteChangelog = { releases: releases, latest: latest, find: find, seasonIds: seasonIds, seasons: seasons, whatsNew: whatsNew };
    if (typeof module !== 'undefined' && module.exports) module.exports = w.NightliteChangelog;
})(typeof window !== 'undefined' ? window : this);
