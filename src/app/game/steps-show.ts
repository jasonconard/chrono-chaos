import { Footsteps, type Walker } from "../audio/footsteps";
import { heardFrom } from "../audio/heard";
import type { Sounds } from "../audio/sounds";
import { treadAt } from "../audio/treads";
import { CAST, isWatchman } from "../sim/cast";
import type { Fighter } from "../sim/fighter";
import type { World } from "../sim/world";

/** Les siens, discrets : on les entend sans arrêt */
const OWN = 0.2;
/** Ceux des autres disent d'où ils viennent ; à cette distance, la moitié (m) */
const OTHERS = 0.55;
const REACH = 5;
/** Dans l'infiltration, on guette les pas des gardes */
const GUARDS = { loud: 0.95, reach: 9 } as const;
/** Plus faible que ça, on ne cherche même pas le sol */
const FAINT = 0.03;
/** Une foule ne crépite pas : entre deux pas des autres (s), sauf s'il est bien plus fort */
const CROWD = 0.09;
/** L'une glisse ; l'autre marche sur ses ongles (widow-show.ts) */
const SILENT: ReadonlySet<string> = new Set(["rancune", "filandre"]);

/** Les pas de tout le monde, à la matière du sol où chacun marche */
export class StepsShow {
  private readonly steps = new Footsteps();
  // (réutilisé pour chacun, à chaque image)
  private readonly foot: Walker = {
    ...{ x: 0, y: 0, z: 0, grounded: true, still: false },
  };

  /** Les gardes dont le prochain pas fait sauter les clés */
  private readonly hips = new Set<number>();
  private rest = 0;
  private last = 0;

  constructor(
    private readonly world: World,
    private readonly sounds: Pick<Sounds, "tread" | "keys">,
    private readonly rain: boolean,
  ) {}

  /** `ear` : celui qu'on suit, soi-même le plus souvent */
  update(dt: number, ear: Fighter): void {
    this.rest -= dt;
    for (const who of this.world.fighters) {
      const { body, alive, giant, cast, id } = who;
      if (!alive || SILENT.has(cast)) {
        this.steps.forget(id);
        continue;
      }
      const { foot } = this;
      [foot.x, foot.y, foot.z] = [body.x, body.y, body.z];
      foot.grounded = body.grounded;
      // (dans l'eau, les gerbes ont déjà leur bruit)
      foot.still = body.stance.mode !== "stand" || body.wet;
      const force = this.steps.step(id, foot, dt);
      if (force === 0) {
        continue;
      }
      const mine = who === ear;
      const { volume, pan } = heardFrom(
        ear.body,
        body,
        this.world.stealth ? GUARDS.reach : REACH,
      );
      const others = this.world.stealth ? GUARDS.loud : OTHERS;
      const loud = force * (mine ? OWN : others * volume) * (giant ? 1.7 : 1);
      if (!mine && this.rest > 0 && loud < this.last * 1.5) {
        continue;
      }
      const tread =
        loud > FAINT ? treadAt(this.world.room, body, this.rain) : null;
      if (tread) {
        if (!mine) {
          [this.rest, this.last] = [CROWD, loud];
        }
        const size = giant ? 1.6 : (CAST[cast].size ?? 1);
        this.sounds.tread(tread, loud, mine ? 0 : pan, 1 / Math.sqrt(size));
        // (un pied sur deux : ses clés sont d'un côté)
        if (mine || !isWatchman(cast)) {
          continue;
        }
        if (this.hips.delete(id)) {
          this.sounds.keys(cast, loud, pan);
        } else {
          this.hips.add(id);
        }
      }
    }
  }
}
