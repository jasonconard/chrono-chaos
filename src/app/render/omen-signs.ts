// Fabriqué par design/karaoke/atlas.py : ne pas modifier à la main

/** Une enseigne de la planche, et où se trouve ce qu'elle lit quand le quartier bascule (px) */
export type Turned = readonly [
  ...[x: number, y: number, wide: number, high: number],
  ...[toX: number, toY: number],
];
export const TURNED: readonly Turned[] = [
  [0, 386, 116, 236, 0, 1425],
  [118, 386, 46, 236, 118, 1425],
  [214, 386, 46, 236, 166, 1425],
  [166, 386, 46, 236, 214, 1425],
  [262, 386, 46, 236, 262, 1425],
  [406, 386, 46, 236, 310, 1425],
  [310, 386, 46, 236, 358, 1425],
  [358, 386, 46, 236, 406, 1425],
  [354, 814, 336, 88, 454, 1425],
  [716, 1292, 40, 48, 792, 1425],
  [360, 1294, 40, 48, 834, 1425],
  [402, 1294, 40, 48, 876, 1425],
  [0, 930, 330, 72, 454, 1514],
  [360, 1238, 176, 54, 786, 1514],
  [350, 904, 270, 74, 454, 1587],
  [538, 1238, 176, 54, 726, 1587],
  [444, 1342, 480, 46, 0, 1775],
  [402, 1112, 400, 66, 514, 1662],
  [528, 1042, 384, 68, 514, 1729],
];
/** Les deux images des écrans géants, côte à côte (px) */
export const TURNED_SCREENS = { x: 0, y: 1662 } as const;
