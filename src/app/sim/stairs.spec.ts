import { ARENAS } from "./arenas";
import { surfaceAt } from "./collide";
import { type MoveInput, createPlayer, stepPlayer } from "./player";
import type { Block, Room } from "./room";

const DT = 1 / 60;
/** Un appui sur saut tous les tant de pas (1 : bouton martelé), et le premier appui */
const BEATS = [1, 13, 22, 31, 40] as const;
const STARTS = [0, 4, 9, 15] as const;
const PACES = [1, 1.4] as const;
/** Des rampes qui ne se montent pas : talus contre un mur, morceaux de toit, limons */
const BLOCKED: Partial<Record<string, number>> = {
  ...{ town: 6, castle: 2, planet: 4 },
};

/** Où est le corps le long de la rampe (0 en bas, 1 en haut), et à quelle distance de son axe */
function along({ min, max, rise }: Block, x: number, z: number) {
  const k = rise![0] === "x" ? 0 : 2;
  const [at, across] = k === 0 ? [x, z] : [z, x];
  const t = (at - min[k]) / (max[k] - min[k]);
  const side = across - (min[2 - k]! + max[2 - k]!) / 2;
  return { t: rise![1] === "+" ? t : 1 - t, side };
}

const widthOf = ({ min, max, rise }: Block): number =>
  rise![0] === "x" ? max[2] - min[2] : max[0] - min[0];
/** Un limon, au bord d'un escalier : personne ne tient dessus */
const narrow = (ramp: Block): boolean => widthOf(ramp) < 0.4;

interface Climb {
  /** Au plus profond sous la surface, et le plus grand écart de côté (m) */
  sunk: number;
  aside: number;
  top: boolean;
}

/** Monte une rampe en courant depuis le bas, `lane` mètres à côté de son axe */
function climb(
  { blocks, gravity }: Pick<Room, "blocks" | "gravity">,
  ramp: Block,
  lane: number,
  pace: number,
  jumps: (step: number) => boolean,
): Climb {
  const { min, max, rise } = ramp;
  const k = rise![0] === "x" ? 0 : 2;
  const up = rise![1] === "+" ? 1 : -1;
  const spot = [0, 0, 0];
  spot[k] = up > 0 ? min[k] + 0.05 : max[k] - 0.05;
  spot[2 - k] = (min[2 - k]! + max[2 - k]!) / 2 + lane;
  const [x, , z] = spot as [number, number, number];
  const yaw = k === 0 ? (-up * Math.PI) / 2 : up > 0 ? Math.PI : 0;
  const p = createPlayer({ x, y: surfaceAt(ramp, x, z), z, yaw });
  p.pace = pace;
  const input: MoveInput = { moveX: 0, moveY: 1, yaw, pitch: 0, jump: false };
  const out: Climb = { sunk: 0, aside: 0, top: false };
  const steps = ((max[k] - min[k]) / 6.5) * 60 + 40;
  for (let i = 0; i < steps && !out.top; i++) {
    input.jump = jumps(i);
    stepPlayer(p, input, blocks, DT, gravity);
    const { t, side } = along(ramp, p.x, p.z);
    out.top = t >= 1;
    out.aside = Math.max(out.aside, Math.abs(side - lane));
    if (t > 0 && t < 1) {
      out.sunk = Math.max(out.sunk, surfaceAt(ramp, p.x, p.z) - p.y);
    }
  }
  return out;
}

describe("sauter en montant un escalier", () => {
  it.each(Object.entries(ARENAS))(
    "garde les pieds sur chaque escalier, sans en être éjecté : %s",
    (name, room) => {
      const wrong: string[] = [];
      let blocked = 0;
      for (const ramp of room.blocks.filter(({ rise }) => rise)) {
        if (!climb(room, ramp, 0, 1, () => false).top || narrow(ramp)) {
          blocked++;
          continue;
        }
        // (au milieu, puis le long de chaque bord, garde-corps compris)
        const free = Math.max(0, widthOf(ramp) / 2 - 0.46);
        for (const lane of free > 0 ? [0, -free, free] : [0]) {
          for (const pace of PACES) {
            for (const beat of BEATS) {
              for (const start of STARTS) {
                const { sunk, aside, top } = climb(
                  ...([room, ramp, lane, pace] as const),
                  (i) => i >= start && (i - start) % beat === 0,
                );
                if (sunk > 0.001 || aside > 0.01 || !top) {
                  wrong.push(
                    `[${ramp.min}] voie ${lane.toFixed(2)}, allure ${pace}, saut ${start}/${beat} : ` +
                      `enfoncé ${sunk.toFixed(2)}, écarté ${aside.toFixed(2)}, ${top ? "arrivé" : "pas arrivé"}`,
                  );
                }
              }
            }
          }
        }
      }
      expect(wrong).toEqual([]);
      expect(blocked).toBe(BLOCKED[name] ?? 0);
    },
  );
});
