import { WEAPONS } from "../sim/armory";
import { FAMILIES } from "./weapon-families";

it("range chaque arme dans un seul rayon", () => {
  const all = FAMILIES.flatMap(({ weapons }) => weapons);
  expect([...all].sort()).toEqual(WEAPONS.map(({ id }) => id).sort());
});
