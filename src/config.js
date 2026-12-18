// The whole world hangs on these two numbers.
export const SEED = 20261218;
// Noon in Italy, 17 December 2026. On the 18th the world was begun again from that same noon, with new rules: the first
// one is kept in old-world/.
export const EPOCH = Date.UTC(2026, 11, 17, 11, 0);
// From this hour on the world forgets (src/forget.js), and there is an end to how many islands it has at the same time.
export const FORGET_FROM = 24;
// From this hour on an island really has room for eight species only. Before, two births in the same hour let one more in.
export const ROOM_FROM = 7200;
// From this real hour after EPOCH the dice are read from drand, once an hour, by whoever is watching (src/dice.js).
export const ROLLS_FROM = 1;
// Can people ask for an island of their own? 'yes', 'no', or 'try': only in this browser, for a world nobody else sees.
export const KEEPERS = 'yes';
