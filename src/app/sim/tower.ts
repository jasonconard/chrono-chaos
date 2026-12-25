import { Room, Spot } from "./room";
import { FITTED, PROPS } from "./tower-fittings";
import { FLOORS, DOORS, PANES, SHELL } from "./tower-shell";
import { BOW, PAIR, SLING } from "./weapon";

const [LOW, MID, TOP] = FLOORS;
/** Un départ, tourné vers (tx, tz) */
const start = (
  x: number,
  y: number,
  z: number,
  tx: number,
  tz: number,
): Spot => ({ ...{ x, y, z }, yaw: Math.atan2(x - tx, z - tz) });

/**
 * La tour Kurosaki, de nuit : les étages 60, 61 et 62, empilés autour d'un atrium.
 * Les murs sont dans tower-shell.ts, les meubles dans tower-fittings.ts ; tout est
 * dessiné par design/tower/tower.py. Sous l'étage 60, il n'y a que le vide.
 */
export const TOWER: Room = {
  id: "tower",
  climb: 0.65,
  abyss: -7,
  leap: 3.7,
  spawn: start(-13.6, LOW, -5.7, 0, -5.4),
  areas: [
    { x: -3.3, y: 0, z: 3.8 },
    { x: 12.8, y: 3.6, z: 5.3 },
    { x: 0.8, y: 7.2, z: -7.3 },
  ],
  bases: [
    { x: -15.75, y: 7.2, z: 8.25 },
    { x: 13.25, y: 3.6, z: -4.25 },
  ],
  spawns: [
    start(-13.6, LOW, -5.7, 0, -5.4),
    start(17.2, MID, 9, 8, 6),
    start(-17.4, TOP, 13.4, -12, 9),
    start(7.6, TOP, -8, 0, -8),
    start(12.6, LOW, 13.6, 4, 10),
    start(-17.4, LOW, 7.6, -12, 7.6),
    start(1.6, MID, -7.7, -6, -8),
    start(-11.4, LOW, -10.4, -11.4, -7),
    start(-15.4, TOP, -7.9, -12, -5),
    start(-17.4, MID, 12.6, -17, 7),
    start(17.8, LOW, -7.6, 12, -6),
    start(-17.6, MID, -12.6, -12, -8),
  ],
  pickups: [
    // 60e : derrière le bar, dans les toilettes et dans la salle de réunion
    { x: 17, y: LOW, z: 13, gives: PAIR },
    { x: -16.6, y: LOW, z: -8, gives: BOW },
    { x: 2.9, y: LOW, z: -13, gives: PAIR },
    // 61e : entre les serveurs, dans le bureau explosé et au bout de l'open space
    { x: -4.8, y: MID, z: -10.9, gives: PAIR },
    { x: -10.8, y: MID, z: 7.6, gives: SLING },
    { x: 14.4, y: MID, z: 12.6, gives: BOW },
    // 62e : dans le coffre du patron, dans son salon et au bout du chantier
    { x: -6.4, y: TOP, z: 8.2, gives: BOW },
    { x: -7.6, y: TOP, z: -13.2, gives: SLING },
    { x: 18.4, y: TOP, z: 12.4, gives: PAIR },
  ],
  kits: [
    { x: 0.2, y: LOW, z: 13.2, gives: "health" },
    { x: 10.6, y: LOW, z: -9, gives: "health" },
    { x: -14.2, y: MID, z: -8, gives: "health" },
    { x: 5.6, y: MID, z: 7.4, gives: "health" },
    { x: -9, y: TOP, z: 13.6, gives: "health" },
    { x: 11.2, y: TOP, z: -11.2, gives: "health" },
    { x: 0.6, y: LOW, z: 3.3, gives: "armor" },
    { x: 13, y: MID, z: -8, gives: "armor" },
    { x: 4.6, y: TOP, z: 12.8, gives: "armor" },
  ],
  targets: [],
  bar: {
    name: "au buffet de Noël",
    min: [7, LOW - 0.1, 6],
    max: [19.7, LOW + 3.3, 14.7],
  },
  panes: PANES,
  doors: DOORS,
  props: PROPS,
  blocks: [
    ...SHELL,
    ...FITTED,
    // La rue, soixante étages plus bas : les balles perdues y finissent
    {
      ...{ look: "stone", hidden: true, edge: "beyond" },
      ...{ min: [-160, -111, -160], max: [160, -110, 160] },
    },
  ],
};
