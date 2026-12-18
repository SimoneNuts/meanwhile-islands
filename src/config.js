// The whole world hangs on these two numbers.
export const SEED = 20261218;
// The world began again on 18 December 2026, from a bare rock: the first one is a legend now (old-world/).
export const EPOCH = Date.UTC(2026, 11, 18, 12, 45); // a quarter to two in Italy, 18 December 2026
// From this hour on there is no list of discoveries: peoples try things (src/matter.js). Before it, nobody had found anything yet.
// A new world can start with 0.
export const HANDS_FROM = 0;
// From this hour on the weather is made of air and water (Island.sky) and has consequences.
export const SKY_FROM = 0;
// From this hour on the world forgets (src/forget.js), and there is an end to how many islands it has at the same time.
export const FORGET_FROM = 24;
// From the first roll after this hour the islands nobody has seen yet come from the dice, not from the seed.
export const OPEN_FROM = 0;
// From this hour on an island really has room for eight species only. Before, two births in the same hour let one more in.
export const ROOM_FROM = 7200;
// From this real hour after EPOCH the dice are read from drand, once an hour, by whoever is watching (src/dice.js).
export const ROLLS_FROM = 1;
// Can people ask for an island of their own? 'yes', 'no', or 'try': only in this browser, for a world nobody else sees.
export const KEEPERS = 'yes';
// From this hour on peoples tell each other what happened, and believe it (src/legends.js).
export const LORE_FROM = 0;
// From this hour on an island in the fog is found in any way the world makes possible, not only by a boat (src/found.js).
export const FIND_FROM = 0;
// From this hour on peoples become friends, enemies, allies and rulers of each other (src/ties.js).
export const TIES_FROM = 0;
// From this hour on nothing new is built on the sand or on the edge of the hill (shape.js firm).
export const PLOT_FROM = 0;
