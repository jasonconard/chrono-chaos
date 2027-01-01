import {
  BOW,
  CAN,
  FISTS,
  PAIR,
  REVOLVER,
  SLING,
  WeaponDef,
  WeaponId,
} from "./weapon";

/** Armes de poing : une main, l'autre en soutien */
const guns: readonly WeaponDef[] = [
  gun("silenced", "one", 36, 0.24, 10, 1.3),
  gun("broom", "one", 34, 0.2, 10, 1.5),
  gun("raygun", "one", 30, 0.22, 12, 1.2),
  { ...gun("flintlock", "one", 95, 0.3, 1, 1.3), slow: true, kick: 0.07 },
  // Armes longues : au coup par coup, puis automatiques
  { ...gun("musket", "rifle", 115, 0.35, 1, 1.7, 80), slow: true, kick: 0.08 },
  { ...gun("steam", "rifle", 72, 0.8, 3, 2.2, 80), kick: 0.06 },
  gun("laser", "rifle", 40, 0.3, 12, 1.8, 90),
  gun("acid", "rifle", 34, 0.26, 10, 1.6),
  { ...gun("umbrella", "rifle", 58, 0.5, 5, 1.6), kick: 0.045 },
  { ...gun("crossbow", "rifle", 100, 0.2, 1, 1.1, 70), slow: true },
  { ...gun("blowgun", "rifle", 55, 0.15, 1, 0.6, 40), slow: true },
  { ...gun("tommy", "rifle", 18, 0.09, 40, 2), fades: [10, 32] },
  { ...gun("kalash", "rifle", 25, 0.12, 30, 2), fades: [20, 50] },
  { ...gun("sten", "rifle", 21, 0.1, 28, 1.7), fades: [12, 34] },
  { ...gun("minigun", "rifle", 14, 0.06, 90, 3), fades: [16, 44] },
  // La gerbe : redoutable de près, un picotement de loin
  {
    ...gun("blunder", "rifle", 120, 0.4, 1, 1.5, 40),
    kick: 0.09,
    wide: 0.13,
    fades: [3, 15],
  },
  {
    ...gun("sawed", "rifle", 100, 0.7, 5, 2.2, 40),
    wide: 0.1,
    fades: [3, 15],
    kick: 0.08,
  },
  gun("wand", "melee", 38, 0.36, 8, 1),
];

function gun(
  id: WeaponId,
  hold: WeaponDef["hold"],
  damage: number,
  interval: number,
  magazine: number,
  reload: number,
  range = 60,
): WeaponDef {
  // (de quoi tenir plusieurs duels, pas toute la partie)
  const spare =
    magazine === 1
      ? 11
      : magazine * (magazine >= 60 ? 1 : magazine >= 28 ? 3 : 4);
  return { id, hold, damage, interval, magazine, spare, reload, range };
}

/** Un coup balaie devant soi ; jamais de munitions. Tenir le tir arme un coup fort. */
const blade = (
  id: WeaponId,
  damage: number,
  interval: number,
  range: number,
): WeaponDef => ({
  ...{ id, hold: "melee", damage, interval, range, melee: true },
  ...{ magazine: 1, spare: 0, reload: 0, wide: 0.5 },
  windup: { time: 0.7, boost: 0.8 },
});

const blades: readonly WeaponDef[] = [
  blade("shinai", 45, 0.34, 2.3),
  blade("khopesh", 60, 0.44, 2),
  blade("trident", 70, 0.6, 2.9),
  blade("axe", 85, 0.68, 2.1),
  blade("katana", 65, 0.42, 2.4),
  blade("bat", 60, 0.48, 2.1),
  blade("guitar", 80, 0.66, 2.2),
  blade("pan", 55, 0.42, 1.9),
  blade("hammer", 105, 0.85, 2.3),
];

/** On tient pour lancer plus loin ; elle explose là où elle tombe */
const thrown: readonly WeaponDef[] = [
  {
    ...{ id: "potion", hold: "throw", damage: 80, magazine: 1, range: 60 },
    ...{ interval: 0.15, reload: 0.9, blast: 3, spare: 5 },
    charge: { time: 0.6, least: 0.3, speed: [6, 19], fall: 14, zoom: 0 },
  },
  {
    ...{ id: "dynamite", hold: "throw", damage: 115, magazine: 1, range: 60 },
    ...{ interval: 0.15, reload: 1.5, blast: 4, spare: 4 },
    charge: { time: 0.6, least: 0.3, speed: [6, 18], fall: 14, zoom: 0 },
  },
];

/** Les armes de la tour et des ruelles */
const modern: readonly WeaponDef[] = [
  { ...gun("nine", "one", 31, 0.17, 15, 1.3), kick: 0.02 },
  {
    ...gun("ninepair", "pair", 31, 0.1, 30, 2),
    ...{ kick: 0.016, single: "nine", spare: 60 },
  },
  { ...gun("colt", "one", 46, 0.27, 7, 1.3), kick: 0.05 },
  { ...gun("uzi", "one", 17, 0.07, 32, 1.5), fades: [8, 26] },
  {
    ...gun("pump", "rifle", 105, 0.85, 8, 0.5, 45),
    ...{ wide: 0.07, fades: [5, 21], kick: 0.08, shells: true, spare: 16 },
  },
  {
    ...gun("sniper", "rifle", 72, 1.1, 4, 2.4, 140),
    ...{ kick: 0.07, spare: 8, back: 45 },
    scope: { time: 0.6, zoom: 0.72, least: 0.6 },
  },
  {
    ...gun("launcher", "rifle", 95, 0.65, 6, 2.6),
    ...{ blast: 3.4, mild: 0.5, spare: 6, back: 45, kick: 0.05 },
    flight: { speed: 20, fall: 13, bounce: 0.5, fuse: 2 },
    charge: { time: 0.6, least: 0.4, speed: [8, 22], fall: 13, zoom: 0 },
  },
  {
    ...gun("rocket", "rifle", 135, 0.3, 1, 2.6),
    ...{ blast: 4.2, mild: 0.4, spare: 3, back: 45, kick: 0.09, slow: true },
    flight: { speed: 26, fall: 0 },
    steady: { time: 0.35, zoom: 0.2 },
  },
  {
    ...gun("mine", "throw", 120, 0.3, 1, 0.8, 30),
    ...{ blast: 3.6, spare: 2, trap: true },
    flight: { speed: 22, fall: 2 },
    steady: { time: 0.2, zoom: 0 },
  },
  {
    ...{ id: "molotov", hold: "throw", damage: 25, magazine: 1, range: 60 },
    ...{ interval: 0.15, reload: 1.1, spare: 3 },
    fire: { radius: 2.3, last: 6, burn: 30 },
    charge: { time: 0.6, least: 0.3, speed: [6, 18], fall: 14, zoom: 0 },
  },
  {
    ...blade("knuckles", 42, 0.24, 1.8),
    windup: { time: 0.5, boost: 1 },
  },
  { ...blade("extinguisher", 75, 0.6, 2), cloud: true },
];

/** Celles de la Planète K : le camp du bunker, puis celui du vaisseau */
const spatial: readonly WeaponDef[] = [
  // (plus fort que le fusil de précision, mais plus lent, et son rayon le dénonce)
  {
    ...gun("beam", "rifle", 84, 1.4, 3, 2.2, 140),
    ...{ kick: 0.04, spare: 9, back: 45, linger: 0.5 },
    scope: { time: 0.75, zoom: 0.72, least: 0.5 },
  },
  {
    ...gun("ricochet", "one", 44, 0.32, 8, 1.5),
    flight: { speed: 32, fall: 0, bounce: 0.92, bounces: 2 },
  },
];

/** Celles de Karaoké-chō : le micro de la chambre 7, et le canon des pinces à peluches */
const nightlife: readonly WeaponDef[] = [
  {
    ...blade("mic", 40, 0.27, 2),
    ...{ larsen: true, windup: { time: 0.55, boost: 0.7 } },
  },
  {
    ...gun("plush", "rifle", 76, 0.6, 5, 2.1),
    ...{ fades: [5, 24], kick: 0.04 },
    flight: { speed: 25, fall: 9, bounce: 0.68, bounces: 2 },
  },
];

/** Dans cet ordre pour le réseau */
export const WEAPONS: readonly WeaponDef[] = [
  ...[REVOLVER, PAIR, BOW, SLING],
  ...[...guns, ...blades, ...thrown, ...modern, ...spatial, ...nightlife],
];

export const ARMS = Object.fromEntries(
  [...WEAPONS, CAN, FISTS].map((def) => [def.id, def]),
) as Readonly<Record<WeaponId, WeaponDef>>;

/** Les armes d'une partie : la première pour tous au départ, les autres à trouver */
export type WeaponSet = readonly WeaponId[];
export const SET_SIZE = 5;
export const DEFAULT_SET: WeaponSet = [
  ...(["revolver", "pair", "bow", "sling", "sawed"] as const),
];

/** Un set venu d'ailleurs, s'il est utilisable : cinq armes connues et différentes */
export function readSet(value: unknown): WeaponSet | null {
  const good =
    Array.isArray(value) &&
    value.length === SET_SIZE &&
    new Set(value).size === SET_SIZE &&
    value.every((id) => WEAPONS.some((def) => def.id === id));
  return good ? (value as WeaponSet) : null;
}
