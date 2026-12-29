import type { Fighter } from "../sim/fighter";
import type { HeistEvent } from "../sim/heist";
import type { Room } from "../sim/room";
import type { World } from "../sim/world";

/** Ce que gardent les deux camps, selon la carte ; se dit après « notre » ou « leur » */
const LOOT: Readonly<Record<Room["id"], string>> = {
  hall: "sac",
  town: "sac",
  castle: "coffre",
  tower: "caisse noire",
  alley: "recette",
  planet: "cristal",
  manor: "argenterie",
  karaoke: "caisse",
  craft: "sac",
};

const lootOf = ({ room }: World): string => LOOT[room.id];

/** Ce que mon camp doit faire, tout de suite */
export function heistQuest(world: World): string {
  const { bags, me } = world;
  const loot = lootOf(world);
  const ours = bags.find(({ camp }) => camp === me.camp)!;
  const theirs = bags.find(({ camp }) => camp !== me.camp)!;
  if (theirs.holder === me) {
    return ours.out
      ? `Reprenez d'abord notre ${loot} !`
      : "À vous de rentrer chez nous !";
  }
  if (ours.holder) {
    return `${ours.holder.name} emporte notre ${loot} !`;
  }
  if (ours.out) {
    return `Notre ${loot} est à terre : courez-y !`;
  }
  if (theirs.holder) {
    return `Couvrez ${theirs.holder.name} jusque chez nous`;
  }
  return theirs.out
    ? `Leur ${loot} est à terre : courez-y !`
    : `Volez leur ${loot} !`;
}

/** L'annonce d'un événement ; `good` : pour mon camp */
export function heistNews(
  event: HeistEvent,
  world: World,
): { text: string; good: boolean } {
  const { me } = world;
  const loot = lootOf(world);
  const { who } = event;
  const ours = event.camp === me.camp;
  const by = (mine: string, other: (who: Fighter) => string) =>
    who === me ? mine : who ? other(who) : "";
  switch (event.type) {
    case "grab":
      return ours
        ? { text: `${who!.name} vole notre ${loot} !`, good: false }
        : {
            good: true,
            text: by(
              `Vous avez leur ${loot} : rentrez vite !`,
              ({ name }) => `${name} a pris leur ${loot}`,
            ),
          };
    case "spill":
      return {
        text: `${ours ? "Notre" : "Leur"} ${loot} est à terre !`,
        good: ours,
      };
    case "return":
      return ours
        ? {
            good: true,
            text:
              by(
                `Vous avez sauvé notre ${loot}`,
                ({ name }) => `${name} a sauvé notre ${loot}`,
              ) || `Notre ${loot} est de retour`,
          }
        : { text: `Leur ${loot} est de retour chez eux`, good: false };
    case "bank":
      return ours
        ? {
            good: true,
            text: by(
              "Un point, grâce à vous !",
              ({ name }) => `${name} marque pour nous !`,
            ),
          }
        : { text: `${who!.name} marque pour eux`, good: false };
  }
}
