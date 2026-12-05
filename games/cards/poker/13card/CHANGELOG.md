# 13 Card Poker - Changelog

## v2.1.0 - 2026-12-04
Visual polish. Rules, scoring and the save format are unchanged.
- Felt table look. Larger opponent seats with personality tags and coin stacks that follow each balance.
- Recessed card slots, hand-name pills and an "Order foul" pill on the row that is too weak.
- Options moved to a drawer behind the gear button. The header shows the ante and NPC count.
- Opponent hand detail drops over the table and results slide up as a sheet (Close, Results and Escape), so the table no longer shifts. Status banner and footer keep their height.
- Results show a card per player and a payment pill per transfer. Points by pair sit in an expandable list. Screen readers get plain text lists.
- Cards and coins fly in an arc with a shadow, balances count up, swapped cards pulse.
- Calm, reduce motion and Skip animations also turn off the new CSS transitions.
- Fixed: your row colors from the last round no longer carry into the next deal. The footer now sticks to the bottom of the screen.
- New `fx.js` pure helpers with `tests/13card-fx.test.js`.

## v2.0.1 - 2026-11-01
- Keyboard and screen readers: focus stays on the moved card after a tap or swap, selected cards have aria-pressed and "selected" in the label, the status banner only changes when its text changes.
- Cautious NPC now minimizes the category gap between rows.
- Reset bankrolls and changing the NPC count clear the old rows and settlement panel.
- Deal continuation set before the deal call (no stale pointer in reduced motion). Hiding the page while arranging readies the NPC chips.
- `CardAnim.fly` keep and `sweep` back:false now leave the final state (see shared INFO.md).

## v2.0.0 - 2026-11-01
- Free-for-all: you plus 1 to 3 NPCs (Dana cautious, Rafi greedy, Mina balanced) with SVG profile faces.
- Standard Chinese Poker scoring with scoop (+3) and foul (6 to each clean opponent). Royalties not included.
- Coin stakes (ante 1, 2, 5), 100 coin bankrolls that carry over (can go negative), Reset bankrolls.
- Settlement panel: pair table, net results, fewest-payments list.
- Animations through new shared `card-anim.js`: deal, flip, sweep, coin fly, pulse. Respects calm and reduce motion, Skip animations toggle.
- Drag and drop plus tap-to-swap, Auto-arrange. Save key `fong.13card.save`.
- Removed the negen-based `ThirteenCard.js` (ES module, 1 vs 1).
