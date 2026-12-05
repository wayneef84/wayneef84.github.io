/** Berry Garden theme and its three tower skins. Strict ES5. */
(function (w) {
    'use strict';

    var TD = w.FongTD, d = TD.draw;

    function petals(c, y, r, color) {
        var i, a;
        for (i = 0; i < 6; i++) {
            a = i * Math.PI / 3;
            d.circle(c, Math.cos(a) * r, y + Math.sin(a) * r, r * 0.62, color);
        }
    }

    TD.skins.addTower({
        id: 'berry-bush', role: 'thrower', name: 'Berry Bush',
        draw: function (c) {
            d.circle(c, -7, 4, 10, '#4c9a2a');
            d.circle(c, 7, 4, 10, '#4c9a2a');
            d.circle(c, 0, -5, 11, '#5cb338');
            d.circle(c, -9, -4, 3.5, '#d7263d');
            d.circle(c, 9, -2, 3.5, '#d7263d');
            d.circle(c, 2, -12, 3.5, '#d7263d');
            d.eyes(c, 3, 5, 3.2);
        },
        shot: function (c, from, to, f) {
            d.circle(c, from.x + (to.x - from.x) * f, from.y + (to.y - from.y) * f, 5, '#d7263d');
        }
    });

    TD.skins.addTower({
        id: 'watering-can', role: 'slower', name: 'Watering Can',
        draw: function (c) {
            d.box(c, -11, -6, 20, 20, '#3a86ff');
            d.box(c, 8, -10, 8, 6, '#3a86ff');
            d.ring(c, -2, -7, 8, '#2563c9', 3);
            d.eyes(c, 3, 4.5, 3);
        },
        shot: function (c, from, to, f) {
            var i, g;
            for (i = 0; i < 4; i++) {
                g = Math.max(0, f - i * 0.12);
                d.circle(c, from.x + (to.x - from.x) * g, from.y + (to.y - from.y) * g, 4 - i * 0.6, '#4cc9f0');
            }
        }
    });

    TD.skins.addTower({
        id: 'sun-flower', role: 'splash', name: 'Sunflower',
        draw: function (c) {
            d.box(c, -2, 4, 4, 12, '#4c9a2a');
            petals(c, -3, 10, '#ffca3a');
            d.circle(c, 0, -3, 9, '#8a5a2b');
            d.eyes(c, -4, 4, 2.8);
        },
        shot: function (c, from, to, f, range) {
            d.ring(c, from.x, from.y, range * f, 'rgba(255,190,11,' + (1 - f * 0.6) + ')', 6);
        }
    });

    TD.skins.addTheme({
        id: 'garden',
        name: 'Berry Garden',
        icon: '🍓',
        colors: { ground: '#bfe6a8', tile: '#b0dc97', path: '#d8c39a', pathEdge: '#a98f63', pad: '#eaf7df', padEdge: '#5f8f45' },
        words: { coins: 'Seeds', lives: 'Berries', wave: 'Visit', start: 'Start the visit', win: 'The berries are safe! Your garden friends did it.', lose: 'The basket is empty. The visitors had a picnic. Want to try that round again?' },
        pieces: [
            { icon: '\uD83C\uDF31', name: 'Sprout' },
            { icon: '\uD83E\uDEB4', name: 'Flower Pot' },
            { icon: '\uD83D\uDCA7', name: 'Raindrop' },
            { icon: '\uD83D\uDC52', name: 'Sun Hat' },
            { icon: '\uD83E\uDD8B', name: 'Butterfly' },
            { icon: '\uD83E\uDDFA', name: 'Golden Basket' }
        ],
        towers: { thrower: 'berry-bush', slower: 'watering-can', splash: 'sun-flower' },
        enemies: {
            basic: { name: 'Ladybug', draw: function (c) { d.circle(c, 0, 2, 12, '#e63946'); d.box(c, -1, -9, 2, 23, '#2b2b2b'); d.circle(c, -6, 4, 2.5, '#2b2b2b'); d.circle(c, 6, 4, 2.5, '#2b2b2b'); d.circle(c, 0, -8, 7, '#2b2b2b'); d.eyes(c, -9, 3.5, 2.5); } },
            quick: { name: 'Bee', draw: function (c) { d.circle(c, -7, -9, 6, 'rgba(255,255,255,0.85)'); d.circle(c, 7, -9, 6, 'rgba(255,255,255,0.85)'); d.circle(c, 0, 1, 10, '#ffd60a'); d.box(c, -9, 3, 18, 3, '#2b2b2b'); d.eyes(c, -3, 4, 2.8); } },
            big: { name: 'Snail', draw: function (c) { d.box(c, -18, 5, 34, 10, '#c9ada7'); d.circle(c, 4, -2, 13, '#9d6b53'); d.ring(c, 4, -2, 7, '#6f4534', 3); d.circle(c, -13, -1, 7, '#c9ada7'); d.eyes(c, -5, 3.5, 3); } }
        },
        goal: function (c, share) {
            var n = Math.ceil(share * 6), i;
            for (i = 0; i < n; i++) { d.circle(c, -11 + (i % 3) * 11, 1 - Math.floor(i / 3) * 10, 6, '#d7263d'); }
            d.box(c, -18, 5, 36, 15, '#a9713c');
            d.box(c, -20, 3, 40, 4, '#8a5a2b');
        }
    });
}(typeof window !== 'undefined' ? window : this));
