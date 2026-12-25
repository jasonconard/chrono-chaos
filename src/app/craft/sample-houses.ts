import type { Blueprint, House } from "./blueprint";
import { housed } from "./house-list";

const HOUSES: readonly House[] = [
  { id: "saloon", x: 5, z: 4 },
  { id: "bank", x: 20, z: 5 },
  { id: "church", x: 32, z: 7 },
  { id: "barber", x: 42, z: 7 },
  { id: "barn", x: 4, z: 27 },
  { id: "sheriff", x: 18, z: 27 },
  { id: "hotel", x: 30, z: 27 },
  { id: "forge", x: 43, z: 27 },
];

/** Les huit bâtiments de la ville, meublés, le long d'une rue : de quoi les essayer tous */
export const RUE_NEUVE: Blueprint = {
  ...{ version: 1, name: "Rue Neuve" },
  ground: { x: 0, z: 0, w: 56, d: 42 },
  halls: [],
  houses: HOUSES,
  props: HOUSES.flatMap((house) => housed(house).props),
  things: [
    ...HOUSES.flatMap((house) => housed(house).things),
    { piece: "diligence", x: 25, z: 21 },
    { piece: "puits", x: 12, z: 21 },
    { piece: "charrette-foin", x: 39, z: 22 },
    { piece: "abreuvoir", x: 17, z: 18.5 },
    { piece: "cactus", x: 48, z: 20 },
    { piece: "cactus", x: 2.5, z: 22 },
    { piece: "tonneau", x: 31, z: 18 },
    { piece: "tonneau", x: 31.8, z: 18.4 },
  ],
  spawns: [
    { x: 27.75, z: 20.75 },
    { x: 54.25, z: 40.25 },
    { x: 54.25, z: 1.75 },
    { x: 1.75, z: 40.25 },
    { x: 1.75, z: 1.75 },
    { x: 33.75, z: 40.25 },
    { x: 47.75, z: 21.25 },
    { x: 34.25, z: 1.75 },
  ],
  arms: [
    { x: 11.25, z: 8.75, slot: 2 },
    { x: 33.75, z: 30.25, level: 1, slot: 3 },
    { x: 24.25, z: 10.75, slot: 4 },
    { x: 22.25, z: 31.75, slot: 5 },
    { x: 9.25, z: 30.25, slot: 2 },
    { x: 45.75, z: 11.25, slot: 3 },
    { x: 35.25, z: 11.25, slot: 4 },
    { x: 46.75, z: 30.25, slot: 5 },
  ],
  kits: [
    { x: 1.75, z: 19.25, gives: "health" },
    { x: 16.25, z: 20.25, gives: "armor" },
    { x: 14.75, z: 40.25, gives: "health" },
    { x: 9.75, z: 10.75, level: 1, gives: "armor" },
    { x: 43.75, z: 40.25, gives: "health" },
    { x: 37.75, z: 20.75, gives: "armor" },
  ],
  areas: [
    { x: 28.75, z: 20.75, rank: 0 },
    { x: 9.75, z: 29.75, rank: 1 },
    { x: 17.75, z: 2.75, rank: 2 },
  ],
  bases: [
    { x: 2.75, z: 2.75, camp: 0 },
    { x: 53.75, z: 38.75, camp: 1 },
  ],
};
