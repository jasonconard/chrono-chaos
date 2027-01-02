import { REPORT } from "./reports";
import type { WeaponId } from "../sim/weapon";

describe("le bruit des armes", () => {
  const heard = (...ids: WeaponId[]) => ids.map((id) => REPORT[id].sound);

  it("donne à chaque famille d'armes à feu son propre coup", () => {
    expect(heard("revolver", "pair", "colt")).toEqual(Array(3).fill("shot"));
    expect(heard("nine", "ninepair", "broom", "umbrella")).toEqual(
      Array(4).fill("nine"),
    );
    expect(heard("tommy", "uzi", "sten")).toEqual(Array(3).fill("burst"));
    expect(heard("kalash", "pump", "sawed", "sniper", "steam")).toEqual([
      ...["assault", "pump", "sawed", "sniper", "steam"],
    ]);
    expect(heard("flintlock", "musket", "blunder")).toEqual([
      ...["flintlock", "musket", "blunderbuss"],
    ]);
  });
});
