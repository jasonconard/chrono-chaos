import { type CastId, UNDEAD } from "../sim/cast";
import { BREATHS, CRIES, Clip } from "./bank";

/** Les types de voix : hommes, puis femmes */
type Kind = "young" | "tough" | "old" | "girl" | "strong" | "lady";
type Take = keyof typeof CRIES;

/** Les prises de chaque type (tools/make-sounds.mjs) */
const TAKES: Readonly<Record<Kind, readonly [Take, ...Take[]]>> = {
  ...{ young: ["johnny", "lad"], tough: ["cowboy", "rascasse"] },
  ...{ old: ["noel", "anselme"] },
  ...{ girl: ["rosa", "lass"], strong: ["alba"], lady: ["lady"] },
};

/** Le souffle court de chaque type */
const BREATH: Readonly<Record<Kind, keyof typeof BREATHS>> = {
  ...{ young: "shaky", old: "shaky", tough: "rough" },
  ...{ girl: "light", strong: "deep", lady: "deep" },
};

type Tone = readonly [kind: Kind, pitch: number, take?: number];

/** Le type de chacun, sa hauteur (1 : telle quelle), et quelle prise du type */
const TONES: Readonly<Record<Exclude<CastId, Take>, Tone>> = {
  ...{ grok: ["tough", 0.84, 1], dorian: ["young", 0.94, 1] },
  ...{ tibere: ["tough", 0.94], goro: ["tough", 0.92, 1] },
  ...{ gontran: ["old", 1.08, 1], malo: ["young", 1.05] },
  ...{ barnabe: ["old", 1.12], otto: ["tough", 1.06] },
  ...{ vinnie: ["tough", 0.89], eddie: ["young", 1.04, 1] },
  ...{ sunny: ["young", 0.88], comete: ["old", 0.95, 1] },
  ...{ gaston: ["tough", 1.1, 1], brutus: ["tough", 0.78] },
  ...{ xzirr: ["tough", 1.32, 1], lenny: ["young", 0.9, 1] },
  ...{ hana: ["girl", 1.38, 1], itzel: ["girl", 0.96] },
  ...{ nyx: ["girl", 0.96, 1], roxy: ["girl", 0.91] },
  ...{ nefret: ["strong", 1.08], sigrun: ["strong", 0.92] },
  ...{ margot: ["strong", 1.04], katya: ["strong", 0.96] },
  ...{ rouille: ["strong", 0.88], juno: ["strong", 1.12] },
  ...{ melisande: ["lady", 1.1], ophelia: ["lady", 0.95] },
  ...{ ada: ["lady", 1.04], lucienne: ["lady", 1] },
  ...{ monica: ["lady", 1.08], dahlia: ["lady", 0.97] },
  ...{ marlow: ["tough", 0.97, 1], bruno: ["tough", 1] },
  ...{ donato: ["old", 0.88], kevin: ["young", 1.15] },
  ...{ victoria: ["lady", 0.92], grabuge: ["lady", 0.86] },
  ...{ vrac: ["old", 1.2, 1], broutille: ["strong", 0.8] },
  ...{ barbotin: ["young", 1.26, 1], cabriole: ["lady", 1.2] },
  ...{ thermidor: ["old", 0.92, 1], piquant: ["tough", 0.86] },
  ...{ ramier: ["old", 1.04], cagouille: ["young", 1.2] },
  ...{ hortense: ["lady", 1.15], coprin: ["old", 1.18, 1] },
  ...{ firmin: ["young", 1.12, 1], toner: ["strong", 0.78] },
  ...{ soupape: ["old", 0.86], planton: ["tough", 0.81] },
  // (les morts-vivants : plus graves que les vivants, et râpeux)
  ...{ suaire: ["lady", 0.8], rogaton: ["strong", 0.76] },
  ...{ compost: ["old", 0.78], canape: ["young", 0.8, 1] },
  ...{ demesure: ["old", 0.8, 1], girolle: ["tough", 0.76, 1] },
};

const NAMES: Readonly<Record<Kind, string>> = {
  ...{ young: "Homme jeune", tough: "Homme viril", old: "Homme âgé" },
  ...{ girl: "Femme jeune", strong: "Femme forte", lady: "Femme mûre" },
};

export interface Voice {
  /** Le type, en français (page de test) */
  readonly kind: string;
  readonly hit: readonly Clip[];
  readonly fall: readonly Clip[];
  readonly pitch: number;
  readonly breath: keyof typeof BREATHS;
  /** Une gorge de mort-vivant : le cri est éraillé (sounds.ts) */
  readonly rasp: boolean;
}

const recorded = (cast: CastId): cast is CastId & Take => cast in CRIES;

export function voiceOf(cast: CastId): Voice {
  if (recorded(cast)) {
    const kinds = Object.keys(TAKES) as Kind[];
    const kind = kinds.find((one) => TAKES[one].includes(cast)) ?? "tough";
    const breath = BREATH[kind];
    const own = { pitch: 1, kind: "Voix propre", breath, rasp: false };
    return { ...CRIES[cast], ...own };
  }
  const [kind, pitch, take = 0] = TONES[cast];
  const clips = CRIES[TAKES[kind][take] ?? TAKES[kind][0]];
  const rasp = UNDEAD[cast] !== undefined;
  const name = rasp ? "Mort-vivant" : NAMES[kind];
  return { ...clips, pitch, kind: name, breath: BREATH[kind], rasp };
}
