/* Author: Claude. Design date: 2026-11-06.
   Merged into the blend tables by js/recipes.js (any window global starting with NightliteBlendsExtra_ is picked up).
   Nightlite Choir+ Season 2, "First snow": 12 new choirers. Every Season 1 friend stays (nothing is retired this wave).
   4 two-friend (tier 1), 3 three-friend (tier 2), 2 blend plus friends (tier 3), 1 several blends (tier 4),
   1 five mostly blends (tier 5), 1 five blends (tier 6). Tiers live in js/worlds/tiers.js.
   Ingredients are base ids or blend ids (Season 1 or this file), no cycles, no shared ingredient sets.
   Every note is C major pentatonic (C D E G A). Strict ES5. Data only, no network. */
(function (w) {
    var N = null;
    w.NightliteBlendsExtra_S2 = {
        chars: [
            /* ---- tier 1: two friends ---- */
            { id: 'snowpip', name: 'Snowpip', season: 2, role: 'flake tick', blend: ['puddlet', 'ringhum'],
              look: 'Pale snowflake drop (Puddlet) with a snow cap and a soft blue ring (Ringhum).',
              clue: 'A raindrop circles a planet and turns to snow.',
              art: { body: 'drop', color: '#e6f4ff', eyes: 'happy', mouth: 'o', acc: 'snowcap', acc2: 'ringband', acc2Color: '#a9c8ff', cheeks: true },
              synth: { kind: 'drum', voice: 'pop', pitch: 1.3, amp: 0.5, pattern: '..x.x...x..x.x..' } },
            { id: 'mittenhop', name: 'Mittenhop', season: 2, role: 'mitten pat', blend: ['skeinie', 'clopsy'],
              look: 'Rag doll (Skeinie) in a pink knit hat and a blue scarf, with the star cheek of Clopsy.',
              clue: 'A yarn dolly and a wooden horse play in the snow.',
              art: { body: 'doll', color: '#f4c7a8', eyes: 'button', mouth: 'smile', acc: 'beanie', accColor: '#e86f8a', acc2: 'scarf', acc2Color: '#7fb3e6', cheeks: true, mark: 'star' },
              synth: { kind: 'drum', voice: 'clap', pitch: 1.25, amp: 0.45, pattern: 'x.....x.x.....x.' } },
            { id: 'cuppamoon', name: 'Cuppamoon', season: 2, role: 'warm lullaby', blend: ['glimmow', 'dozemoon'],
              look: 'Warm cream moon (Dozemoon) in a purple knit hat with a little glow light (Glimmow).',
              clue: 'A glowing friend tucks in the sleepy moon.',
              art: { body: 'moon', color: '#f2dcb0', eyes: 'sleepy', mouth: 'smile', acc: 'beanie', accColor: '#8a6ad8', acc2: 'firefly', acc2Color: '#fff6c4', cheeks: true },
              synth: { kind: 'tone', wave: 'sine', harm: 0.2, a: 0.1, d: 1.0, lp: 900, amp: 0.7,
                       seq: [[48, 4], N, N, N, [52, 4], N, N, N, [55, 4], N, N, N, [52, 4], N, N, N] } },
            { id: 'frostfern', name: 'Frostfern', season: 2, role: 'icicle tinkle', blend: ['hedgey', 'glintwand'],
              look: 'Frosty blue-green bush (Shrublet) with snow on top and white star sparkles (Glintwand).',
              clue: 'A leafy bush gets a sparkly coat of frost.',
              art: { body: 'bush', color: '#8fc7c0', eyes: 'twinkle', mouth: 'smile', acc: 'snowcap', acc2: 'sparkles', acc2Color: '#ffffff' },
              synth: { kind: 'tone', wave: 'tri', decays: true, a: 0.002, d: 0.3, amp: 0.4,
                       seq: [88, N, 91, N, N, 93, N, 91, 88, N, N, 86, N, 84, N, N] } },

            /* ---- tier 2: three friends ---- */
            { id: 'sledbell', name: 'Sledbell', season: 2, role: 'sleigh shaker', blend: ['clopsy', 'tocklet', 'glintwand'],
              look: 'Tan hobby-horse head (Clopsy) with a rosy mane, a wind-up key (Cogwick) and a star on the cheek.',
              clue: 'Toys go sledding under the stars.',
              art: { body: 'pony', color: '#d8c09a', eyes: 'happy', mouth: 'grin', acc: 'mane', accColor: '#d9667a', acc2: 'windkey', acc2Color: '#e8b25a', mark: 'star' },
              synth: { kind: 'drum', voice: 'shaker', pitch: 1.2, amp: 0.4, pattern: 'x.xxx.xxx.xxx.x.' } },
            { id: 'driftwhirl', name: 'Driftwhirl', season: 2, role: 'snow drift', blend: ['twirltail', 'puddlet', 'mossle'],
              look: 'Snow-white comet (Twirltail) with a pale blue swirl and a snow cap.',
              clue: 'A swirly tail blows the garden full of snow.',
              art: { body: 'comet', color: '#eef6ff', eyes: 'sleepy', mouth: 'o', acc: 'swirl', accColor: '#bfe3ff', acc2: 'snowcap' },
              synth: { kind: 'noise', lp: 1200, hp: 300, lfo: 0.5, depth: 0.7, drops: 0, amp: 0.35 } },
            { id: 'woolwhisk', name: 'Woolwhisk', season: 2, role: 'woolly ooh', blend: ['mallowhorn', 'skeinie', 'ringhum'],
              look: 'Cream plush (Fluffhorn) in a mint knit hat with a pink ring (Ringhum).',
              clue: 'Soft yarn and fluff hum a cozy tune.',
              art: { body: 'plush', color: '#f6efe4', eyes: 'happy', mouth: 'hum', acc: 'beanie', accColor: '#9fd2c8', acc2: 'ringband', acc2Color: '#ffb7dc', cheeks: true },
              synth: { kind: 'voice', amp: 0.65,
                       seq: [[67, 'u', 4], N, N, N, [69, 'u', 2], N, [72, 'u', 4], N, N, N, [69, 'u', 2], N, [67, 'u', 2], N, N, N] } },

            /* ---- tier 3: a blend plus friends ---- */
            { id: 'hearthum', name: 'Hearthum', season: 2, role: 'fireside bass', blend: ['glowfluff', 'tocklet', 'dozemoon'],
              look: 'Warm amber round friend with a red scarf and a pale yellow nightcap.',
              clue: 'A warm glow, a ticking clock and a sleepy moon by the fire.',
              art: { body: 'round', color: '#e8a06a', eyes: 'happy', mouth: 'smile', acc: 'scarf', accColor: '#d96b5a', acc2: 'nightcap', acc2Color: '#fff2b0', cheeks: true },
              synth: { kind: 'tone', wave: 'tri', harm: 0.2, a: 0.02, d: 0.5, lp: 500, amp: 0.8,
                       seq: [[36, 2], N, [43, 2], N, [45, 2], N, [43, 2], N, [38, 2], N, [45, 2], N, [43, 2], N, [40, 2], N] } },
            { id: 'glazeglow', name: 'Glazeglow', season: 2, role: 'ice arpeggio', blend: ['dewglint', 'hedgey', 'twirltail'],
              look: 'Icy blue star with a snow cap and a pale swirl tail.',
              clue: 'Tiny bells freeze into a shining star.',
              art: { body: 'star', color: '#cfeaff', eyes: 'twinkle', mouth: 'open', acc: 'snowcap', acc2: 'swirl', acc2Color: '#bfe3ff' },
              synth: { kind: 'tone', wave: 'sine', harm: 0.4, decays: true, a: 0.003, d: 0.35, amp: 0.45,
                       seq: [72, 76, 79, 84, 79, 76, 72, N, 74, 79, 81, 86, 81, 79, 74, N] } },

            /* ---- tier 4: several blends ---- */
            { id: 'tinselthump', name: 'Tinselthump', season: 2, role: 'tinsel tom', blend: ['hushbush', 'halohum', 'tintrot'],
              look: 'Silver tin toy with gold glow antennae and gold sparkles.',
              clue: 'Sleepy, glowing and marching friends make a shiny drum.',
              art: { body: 'tin', color: '#c0d0e0', eyes: 'big', mouth: 'grin', acc: 'antenna', accColor: '#ffd36b', acc2: 'sparkles', acc2Color: '#ffe9a8' },
              synth: { kind: 'drum', voice: 'tom', pitch: 1, amp: 0.55, pattern: 'x.....x...x.x...' } },

            /* ---- tier 5: five friends, mostly blends ---- */
            { id: 'frostlantern', name: 'Frostlantern', season: 2, role: 'frost pad', blend: ['snowpip', 'frostfern', 'sledbell', 'nodlight', 'lanternip'],
              look: 'Pale glowing ghost with a snow cap and a warm lantern light.',
              clue: 'Snowy friends light the way home.',
              art: { body: 'ghost', color: '#e8f1ff', eyes: 'big', mouth: 'smile', acc: 'firefly', accColor: '#fff1a8', acc2: 'snowcap', cheeks: true },
              synth: { kind: 'tone', wave: 'sine', harm: 0.1, a: 0.8, d: 1.4, lp: 1400, vib: 1, amp: 0.55, chord: [0, 7, 12],
                       seq: [[64, 8], N, N, N, N, N, N, N, [62, 8], N, N, N, N, N, N, N] } },

            /* ---- tier 6: five blends ---- */
            { id: 'flurrytune', name: 'Flurrytune', season: 2, role: 'snowfall music box', blend: ['woolwhisk', 'glazeglow', 'hearthum', 'driftwhirl', 'mittenhop'],
              look: 'Pale blue ringed planet with a snow cap and white snow sparkles.',
              clue: 'All the snowy friends sing together.',
              art: { body: 'planet', color: '#d6e4ff', eyes: 'happy', mouth: 'open', acc: 'snowcap', acc2: 'sparkles', acc2Color: '#ffffff', cheeks: true },
              synth: { kind: 'tone', wave: 'square', decays: true, a: 0.002, d: 0.2, lp: 2600, amp: 0.35, chord: [0, 12],
                       seq: [84, N, 88, N, 91, N, 88, N, 86, N, 84, N, 81, N, 79, N] } }
        ]
    };
})(window);
