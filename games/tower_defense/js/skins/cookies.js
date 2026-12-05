/** Cookie Jar theme (the default) and its three tower skins. Strict ES5. */
(function (w) {
    'use strict';

    var TD = w.FongTD, d = TD.draw;

    function cookie(c, x, y, r) {
        d.circle(c, x, y, r, '#c98a45');
        d.circle(c, x - r * 0.4, y - r * 0.2, r * 0.18, '#5a3418');
        d.circle(c, x + r * 0.35, y - r * 0.35, r * 0.18, '#5a3418');
        d.circle(c, x + r * 0.15, y + r * 0.4, r * 0.18, '#5a3418');
    }

    TD.skins.addTower({
        id: 'cookie-tosser', role: 'thrower', name: 'Cookie Tosser',
        draw: function (c) {
            d.circle(c, 0, 4, 14, '#f4a259');
            d.box(c, -10, -12, 20, 8, '#ffffff');
            d.circle(c, -6, -13, 5, '#ffffff');
            d.circle(c, 6, -13, 5, '#ffffff');
            d.eyes(c, 1, 5, 3.2);
            cookie(c, 12, 9, 6);
        },
        shot: function (c, from, to, f) {
            cookie(c, from.x + (to.x - from.x) * f, from.y + (to.y - from.y) * f, 6);
        }
    });

    TD.skins.addTower({
        id: 'milk-bubbles', role: 'slower', name: 'Milk Bubbler',
        draw: function (c) {
            d.box(c, -10, -8, 20, 24, '#eef6ff');
            d.box(c, -10, 2, 20, 6, '#5aa9e6');
            d.box(c, -6, -15, 12, 8, '#5aa9e6');
            d.eyes(c, -2, 4.5, 3);
        },
        shot: function (c, from, to, f) {
            var x = from.x + (to.x - from.x) * f, y = from.y + (to.y - from.y) * f;
            d.circle(c, x, y, 5 + 5 * f, 'rgba(255,255,255,0.65)');
            d.ring(c, x, y, 5 + 5 * f, '#5aa9e6', 2);
        }
    });

    TD.skins.addTower({
        id: 'sprinkle-shaker', role: 'splash', name: 'Sprinkle Shaker',
        draw: function (c) {
            d.box(c, -11, -6, 22, 22, '#ff8fb1');
            d.circle(c, 0, -7, 11, '#d9d9e3');
            d.circle(c, -4, -11, 1.5, '#555566');
            d.circle(c, 3, -12, 1.5, '#555566');
            d.circle(c, 0, -7, 1.5, '#555566');
            d.eyes(c, 5, 5, 3.2);
        },
        shot: function (c, from, to, f, range) {
            var i, a, r = range * f, colors = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4'];
            for (i = 0; i < 16; i++) {
                a = i * Math.PI / 8;
                d.circle(c, from.x + Math.cos(a) * r, from.y + Math.sin(a) * r, 3, colors[i % 4]);
            }
        }
    });

    TD.skins.addTheme({
        id: 'cookies',
        name: 'Cookie Jar',
        icon: '🍪',
        colors: { ground: '#fbe8c8', tile: '#f6dcae', path: '#d9a66b', pathEdge: '#b97f47', pad: '#fff6e5', padEdge: '#b97f47' },
        words: { coins: 'Crumbs', lives: 'Cookies', wave: 'Snack time', start: 'Start snack time', win: 'The cookies are safe! Everyone is full and sleepy.', lose: 'The jar is empty. The visitors had a big snack. Want to try that round again?' },
        pieces: [
            { icon: '\uD83C\uDF6B', name: 'Chocolate Chip' },
            { icon: '\uD83C\uDF6C', name: 'Sprinkle' },
            { icon: '\uD83E\uDD5B', name: 'Milk Glass' },
            { icon: '\uD83E\uDDE4', name: 'Oven Mitt' },
            { icon: '\u2B50', name: 'Star Cutter' },
            { icon: '\uD83C\uDFC6', name: 'Golden Jar' }
        ],
        towers: { thrower: 'cookie-tosser', slower: 'milk-bubbles', splash: 'sprinkle-shaker' },
        // Enemy drawings are centred on 0,0.
        enemies: {
            basic: { name: 'Mouse', draw: function (c) { d.circle(c, -8, -9, 6, '#b8b2c2'); d.circle(c, 8, -9, 6, '#b8b2c2'); d.circle(c, 0, 1, 12, '#cfc9d9'); d.eyes(c, -2, 4.5, 3); d.circle(c, 0, 6, 2.5, '#ff8fa3'); } },
            quick: { name: 'Squirrel', draw: function (c) { d.circle(c, 10, -4, 8, '#e08a4a'); d.circle(c, -1, 2, 10, '#c96f31'); d.eyes(c, 0, 4, 2.8); d.circle(c, -1, 7, 2, '#4a2a12'); } },
            big: { name: 'Bear', draw: function (c) { d.circle(c, -11, -12, 7, '#8a5a33'); d.circle(c, 11, -12, 7, '#8a5a33'); d.circle(c, 0, 0, 17, '#a06b3f'); d.circle(c, 0, 6, 8, '#e6c79c'); d.eyes(c, -5, 6, 3.4); d.circle(c, 0, 3, 3, '#3b2414'); } }
        },
        goal: function (c, share) {
            var n = Math.ceil(share * 6), i;
            d.box(c, -19, -14, 38, 34, 'rgba(255,255,255,0.75)');
            d.box(c, -15, -22, 30, 9, '#d1495b');
            for (i = 0; i < n; i++) { cookie(c, -11 + (i % 3) * 11, 13 - Math.floor(i / 3) * 12, 6); }
        }
    });
}(typeof window !== 'undefined' ? window : this));
