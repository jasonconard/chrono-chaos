import { CHIME } from "./karaoke-fittings";
import type { WatchPlan } from "./watch";

const [R, S] = [3.4, 6.8];
/** Des arrêts dans la rue : « x,z x,z » (m) */
const round = (text: string) =>
  text.split(" ").map((one) => {
    const [x, z] = one.split(",").map(Number);
    return { x: x!, y: 0, z: z! };
  });

/** Deux gardes d'essai sur l'avenue, dont les rondes se croisent (pages/guards/) */
export const KARAOKE_WATCH: WatchPlan = {
  rounds: [
    round("-9.4,-3.9 10.4,-3.9 10.4,0.3 -9.4,0.3"),
    round("18.6,4.1 -1.6,4.1 -1.6,-0.4 18.6,-0.4"),
  ],
  grounds: [
    // (les bains sont mouillés ; les étages de l'hôtel ont de la moquette)
    { min: [9, -0.6, 12], max: [20, 1, 18.4], loud: 1.5 },
    { min: [4, R - 0.3, 5], max: [21, R + 1, 18.4], loud: 0.5 },
    { min: [4, S - 0.3, 5], max: [21, S + 1, 18.4], loud: 0.5 },
  ],
  bells: [{ ...CHIME, at: { x: CHIME.at[0], z: CHIME.at[2] } }],
};
