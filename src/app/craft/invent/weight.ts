import type { Blueprint, Hall } from "../blueprint";
import { countOf } from "../cars";
import { brinkOf, topOf } from "../dresses";
import { houseOf } from "../house-list";
import { crosses } from "../lattice";
import { SIZES } from "../sizes";

/** Ce que pèsent un m² de sol, un de toit, un mètre de mur, un de clôture et un de créneaux (triangles) */
const EACH = { floor: 45, roof: 28, wall: 35, rim: 50, merlon: 45 } as const;

/** Les murs de la Planète K : des sacs, des côtes, des écailles ; un tiers de plus */
const RIBBED = 1.33;

const furniture = (things: Blueprint["things"] = []): number =>
  things.reduce(
    (sum, { piece }) => sum + countOf(piece, SIZES[piece]?.[1] ?? 0),
    0,
  );

/** Un toit pentu, que rien ne recouvre */
const pitched = (hall: Hall, halls: readonly Hall[]): boolean => {
  const { level = 0, tall = 1 } = hall;
  const above = level + tall;
  return (
    topOf(hall) === "gable" &&
    above > 0 &&
    !halls.some((one) => one.level === above && crosses(one, hall))
  );
};

/** Le poids d'une carte, sans la bâtir : à un dixième près (triangles) */
export function weightOf({
  ground,
  halls,
  houses = [],
  things,
}: Pick<Blueprint, "ground" | "halls" | "houses" | "things">): number {
  const built = halls.reduce((sum, hall) => {
    const { w, d, tall = 1 } = hall;
    const roof = pitched(hall, halls) ? EACH.roof * w * d : 0;
    const fort = topOf(hall) === "terrace" && brinkOf(hall) === "battlement";
    const around = tall * EACH.wall + (fort ? EACH.merlon : 0);
    const whole = EACH.floor * w * d + roof + 2 * (w + d) * around;
    return sum + whole * (hall.dress.startsWith("planet/") ? RIBBED : 1);
  }, 0);
  const known = houses
    .map(({ id }) => houseOf(id)!)
    // (leurs meubles sont déjà dans la carte)
    .reduce((sum, one) => sum + one.triangles - furniture(one.things), 0);
  const rim = ground ? 2 * (ground.w + ground.d) : 0;
  return built + EACH.rim * rim + known + furniture(things);
}
