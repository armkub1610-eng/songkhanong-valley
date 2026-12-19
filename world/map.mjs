import zones0 from "./zones/z01-farm.mjs";
import zones1 from "./zones/z02-riverside.mjs";
import zones2 from "./zones/z03-market.mjs";
import zones3 from "./zones/z04-temple.mjs";
import zones4 from "./zones/z05-nipa-forest.mjs";
import zones5 from "./zones/z06-boatyard.mjs";
import zones6 from "./zones/z07-ranch.mjs";
import zones7 from "./zones/z08-mudflat.mjs";
import zones8 from "./zones/z09-radio-roof.mjs";
import zones9 from "./zones/z10-low-tide-mine.mjs";
export const zones = [
  zones0,
  zones1,
  zones2,
  zones3,
  zones4,
  zones5,
  zones6,
  zones7,
  zones8,
  zones9,
];
import interiors0 from "./interiors/grandpa.mjs";
import interiors1 from "./interiors/coop.mjs";
import interiors2 from "./interiors/barn.mjs";
import interiors3 from "./interiors/stable.mjs";
import interiors4 from "./interiors/greenhouse.mjs";
import interiors5 from "./interiors/grocery.mjs";
import interiors6 from "./interiors/clinic.mjs";
import interiors7 from "./interiors/library.mjs";
import interiors8 from "./interiors/smith.mjs";
import interiors9 from "./interiors/carpenter.mjs";
import interiors10 from "./interiors/ranch.mjs";
import interiors11 from "./interiors/kitchen.mjs";
import interiors12 from "./interiors/temple.mjs";
import interiors13 from "./interiors/hall.mjs";
import interiors14 from "./interiors/beach.mjs";
import interiors15 from "./interiors/lab.mjs";
import interiors16 from "./interiors/pierhouse.mjs";
import interiors17 from "./interiors/chief.mjs";
import interiors18 from "./interiors/florist.mjs";
import interiors19 from "./interiors/sound.mjs";
import interiors20 from "./interiors/radio.mjs";
import interiors21 from "./interiors/homemaprang.mjs";
import interiors22 from "./interiors/homenatee.mjs";
import interiors23 from "./interiors/homebusaba.mjs";
import interiors24 from "./interiors/homephakin.mjs";
import interiors25 from "./interiors/homeploy.mjs";
import interiors26 from "./interiors/hometham.mjs";
import interiors27 from "./interiors/homeing.mjs";
import interiors28 from "./interiors/homeit.mjs";
import interiors29 from "./interiors/homejune.mjs";
import interiors30 from "./interiors/homejet.mjs";
import interiors31 from "./interiors/housea.mjs";
import interiors32 from "./interiors/houseb.mjs";
import interiors33 from "./interiors/housec.mjs";
import interiors34 from "./interiors/housed.mjs";
import interiors35 from "./interiors/merchant.mjs";
export const interiors = [
  interiors0,
  interiors1,
  interiors2,
  interiors3,
  interiors4,
  interiors5,
  interiors6,
  interiors7,
  interiors8,
  interiors9,
  interiors10,
  interiors11,
  interiors12,
  interiors13,
  interiors14,
  interiors15,
  interiors16,
  interiors17,
  interiors18,
  interiors19,
  interiors20,
  interiors21,
  interiors22,
  interiors23,
  interiors24,
  interiors25,
  interiors26,
  interiors27,
  interiors28,
  interiors29,
  interiors30,
  interiors31,
  interiors32,
  interiors33,
  interiors34,
  interiors35,
];
import festivals0 from "./festivals/newyear.mjs";
import festivals1 from "./festivals/tea.mjs";
import festivals2 from "./festivals/flowers.mjs";
import festivals3 from "./festivals/sweets.mjs";
import festivals4 from "./festivals/rowing.mjs";
import festivals5 from "./festivals/feast.mjs";
import festivals6 from "./festivals/opening.mjs";
import festivals7 from "./festivals/hen.mjs";
import festivals8 from "./festivals/mud.mjs";
import festivals9 from "./festivals/cow.mjs";
import festivals10 from "./festivals/fireworks.mjs";
import festivals11 from "./festivals/bells.mjs";
import festivals12 from "./festivals/harvest.mjs";
import festivals13 from "./festivals/moon.mjs";
import festivals14 from "./festivals/regatta.mjs";
import festivals15 from "./festivals/sheep.mjs";
import festivals16 from "./festivals/dog.mjs";
import festivals17 from "./festivals/thanks.mjs";
import festivals18 from "./festivals/stars.mjs";
import festivals19 from "./festivals/farewell.mjs";
export const festivals = [
  festivals0,
  festivals1,
  festivals2,
  festivals3,
  festivals4,
  festivals5,
  festivals6,
  festivals7,
  festivals8,
  festivals9,
  festivals10,
  festivals11,
  festivals12,
  festivals13,
  festivals14,
  festivals15,
  festivals16,
  festivals17,
  festivals18,
  festivals19,
];
export const coordinates = [
  [0, 0],
  [0, -1],
  [1, -1],
  [-1, -1],
  [0, 1],
  [0, -2],
  [-1, 0],
  [1, 0],
  [1, 1],
  [-1, 1],
];
export const valley = zones.map(
  ({ id, nameTh, size, doors, docks, exits, interactables }, i) => ({
    id,
    nameTh,
    size,
    doors,
    docks,
    exits,
    interactables,
    center: coordinates[i],
  }),
);
export default valley;
