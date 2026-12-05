/** Visitor sets: other enemy looks, unlocked by collecting theme pieces. Cosmetic only. Strict ES5. */
(function (w) {
    'use strict';

    var TD = w.FongTD, d = TD.draw;

    function cupcake(c) { d.box(c, -9, 0, 18, 13, '#8ecae6'); d.circle(c, -6, -1, 7, '#ffafcc'); d.circle(c, 6, -1, 7, '#ffafcc'); d.circle(c, 0, -6, 8, '#ffafcc'); d.circle(c, 0, -14, 3, '#d62828'); d.eyes(c, 5, 4, 2.8); }
    function jellybean(c) { d.circle(c, -4, -4, 8, '#80ed99'); d.circle(c, 3, 4, 9, '#80ed99'); d.eyes(c, -2, 4, 2.8); }
    function donut(c) { d.circle(c, 0, 0, 17, '#d4a373'); d.circle(c, 0, -2, 14, '#ff8fab'); d.circle(c, 0, 1, 5, '#6b4226'); d.eyes(c, -8, 6, 3.2); }

    function alien(c) { d.circle(c, 0, 0, 11, '#70e000'); d.box(c, -1, -17, 2, 8, '#38b000'); d.circle(c, 0, -17, 3, '#ffd60a'); d.eyes(c, -1, 4.5, 3.6); }
    function comet(c) { d.circle(c, -12, -6, 4, '#ffd6a5'); d.circle(c, -7, -3, 6, '#ffadad'); d.circle(c, 2, 1, 10, '#ff7b00'); d.eyes(c, 0, 4, 2.8); }
    function saucer(c) { d.circle(c, 0, -5, 11, '#bde0fe'); d.box(c, -19, 0, 38, 10, '#7209b7'); d.circle(c, -12, 5, 3, '#ffd60a'); d.circle(c, 0, 5, 3, '#ffd60a'); d.circle(c, 12, 5, 3, '#ffd60a'); d.eyes(c, -7, 5, 3.2); }

    function hatchling(c) { d.circle(c, 0, -3, 10, '#52b788'); d.circle(c, 0, 8, 11, '#fefae0'); d.eyes(c, -5, 4, 3); }
    function raptor(c) { d.box(c, -16, 3, 12, 5, '#f77f00'); d.circle(c, 0, 3, 9, '#f77f00'); d.circle(c, 6, -7, 7, '#f77f00'); d.eyes(c, -8, 3, 2.4); }
    function longneck(c) { d.circle(c, -4, 6, 13, '#6a4c93'); d.box(c, 3, -14, 7, 20, '#6a4c93'); d.circle(c, 8, -15, 7, '#6a4c93'); d.eyes(c, -17, 3.5, 2.8); }

    TD.skins.addVisitors({ id: 'desserts', name: 'Dessert Parade', unlock: { theme: 'cookies', count: 3 },
        enemies: { basic: { name: 'Cupcake', draw: cupcake }, quick: { name: 'Jelly Bean', draw: jellybean }, big: { name: 'Donut', draw: donut } } });
    TD.skins.addVisitors({ id: 'space', name: 'Space Visitors', unlock: { theme: 'garden', count: 4 },
        enemies: { basic: { name: 'Little Alien', draw: alien }, quick: { name: 'Comet', draw: comet }, big: { name: 'Saucer', draw: saucer } } });
    TD.skins.addVisitors({ id: 'dinos', name: 'Baby Dinos', unlock: { theme: 'cookies', count: 6 },
        enemies: { basic: { name: 'Hatchling', draw: hatchling }, quick: { name: 'Runner', draw: raptor }, big: { name: 'Long Neck', draw: longneck } } });
}(typeof window !== 'undefined' ? window : this));
