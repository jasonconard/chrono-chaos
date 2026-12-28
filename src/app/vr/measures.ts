interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Une carte vide, ou avec du monde */
export interface Run {
  readonly people: number;
  /** Durée mesurée (s) */
  readonly time: number;
  readonly fps: number;
  /** Part des images que le casque attendait et n'a pas eues, de 0 à 1 */
  readonly late: number;
  /** La pire seconde, et où l'on était */
  readonly worst: number;
  readonly at: Point;
  readonly calls: number;
  readonly triangles: number;
}

export interface Report {
  readonly map: string;
  readonly rate: number;
  readonly runs: readonly Run[];
}

/** Le temps que tout se pose, après un changement (s) */
const SETTLE = 2;
const WINDOW = 1;

class Tally {
  time = 0;
  frames = 0;
  missed = 0;
  worst = Infinity;
  at: Point = { x: 0, y: 0, z: 0 };
  calls = 0;
  triangles = 0;

  constructor(readonly people: number) {}
}

/** Ce que le casque arrive à montrer, carte vide puis avec du monde */
export class Measures {
  private tally = new Tally(0);
  private readonly done: Tally[] = [];
  private wait = SETTLE;
  private readonly window = { time: 0, frames: 0 };

  /** `rate` : les images que le casque montre par seconde */
  constructor(
    private readonly map: string,
    private readonly rate: number,
  ) {}

  /** Une image, `elapsed` secondes après la précédente, vue de là */
  frame(elapsed: number, { x, y, z }: Point): void {
    if (this.wait > 0) {
      this.wait -= elapsed;
      return;
    }
    const { tally, window } = this;
    tally.time += elapsed;
    tally.frames++;
    tally.missed += Math.max(0, Math.round(elapsed * this.rate) - 1);
    window.time += elapsed;
    window.frames++;
    if (window.time >= WINDOW) {
      const fps = window.frames / window.time;
      if (fps < tally.worst) {
        tally.worst = fps;
        tally.at = { x, y, z };
      }
      window.time = window.frames = 0;
    }
  }

  /** Ce que l'image demande au plus à la carte graphique */
  scene(calls: number, triangles: number): void {
    const { tally } = this;
    tally.calls = Math.max(tally.calls, calls);
    tally.triangles = Math.max(tally.triangles, triangles);
  }

  /** Autant de personnages en plus : on mesure à part */
  crowd(people: number): void {
    this.done.push(this.tally);
    this.tally = new Tally(people);
    this.rest();
  }

  /** Le casque était occupé ailleurs : on laisse passer le temps de revenir */
  rest(): void {
    this.wait = SETTLE;
    this.window.time = this.window.frames = 0;
  }

  /** La mesure en cours, seule */
  now(): Run | null {
    return runOf(this.tally);
  }

  report(): Report {
    const { map, rate } = this;
    const runs = [...this.done, this.tally].flatMap((one) => runOf(one) ?? []);
    return { map, rate, runs };
  }
}

function runOf(tally: Tally): Run | null {
  const { people, time, frames, missed, worst, at, calls, triangles } = tally;
  // (moins d'une seconde ne dit rien)
  if (worst === Infinity) {
    return null;
  }
  return {
    ...{ people, time, at, calls, triangles },
    ...{ fps: frames / time, late: missed / (frames + missed), worst },
  };
}

const round = (value: number) => Math.round(value).toLocaleString("fr-FR");
const percent = (share: number) =>
  `${(share * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;

/** Une mesure, en lignes courtes : pour le poignet, la page, et le bilan à copier */
export function linesOf(run: Run): readonly string[] {
  const { fps, late, worst, at, calls, triangles } = run;
  const place = [at.x, at.y, at.z].map((v) => v.toFixed(1)).join(" ; ");
  return [
    `${round(fps)} images/s, ${percent(late)} en retard`,
    `Pire seconde : ${round(worst)} images (${place})`,
    `${round(calls)} dessins, ${round(triangles)} triangles`,
  ];
}

export const crowdName = (people: number): string =>
  people > 0 ? `Avec ${people} personnages` : "Carte vide";

export function reportText({ map, rate, runs }: Report): string {
  return [
    `${map}, casque à ${round(rate)} images par seconde`,
    ...runs.flatMap((run) => [
      `${crowdName(run.people)}, ${round(run.time)} s`,
      ...linesOf(run).map((line) => `  ${line}`),
    ]),
  ].join("\n");
}
