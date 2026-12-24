import { CASTS } from "../sim/cast";
import { ERAS } from "./eras";

it("range chaque personnage à une seule époque", () => {
  const all = ERAS.flatMap(({ cast }) => cast);
  expect([...all].sort()).toEqual([...CASTS].sort());
});
