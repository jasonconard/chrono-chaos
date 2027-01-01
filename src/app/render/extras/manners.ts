import type { CastId } from "../../sim/cast";
import type { GesteId, PoseId } from "../../sim/idles";

/** Comment quelqu'un se tient, et les quelques gestes qu'il fait en attendant */
export interface Manner {
  readonly pose: PoseId;
  readonly gestes: readonly GesteId[];
  /** En jupe ou en robe : il se baisse autrement (alive/moves.ts) */
  readonly robed?: true;
}

const manner = (pose: PoseId, ...gestes: GesteId[]): Manner => ({
  ...{ pose, gestes },
});

const robed = (pose: PoseId, ...gestes: GesteId[]): Manner => ({
  ...{ pose, gestes, robed: true },
});

/** À chacun les siens ; Hana, l'écolière, reste sage */
const MANNERS: Readonly<Partial<Record<CastId, Manner>>> = {
  grok: manner("bagarreuse", "bailler", "epaules", "pied"),
  nefret: robed("fiere", "regarder", "col", "saluer"),
  tibere: robed("heroique", "saluer", "epaules", "regarder"),
  sigrun: manner("fiere", "doigts", "epaules", "regarder"),
  gontran: manner("heroique", "epousseter", "saluer", "regarder"),
  melisande: robed("fiere", "regarder", "col", "epousseter"),
  malo: manner("nonchalante", "saluer", "epousseter", "col"),
  rascasse: robed("fiere", "bailler", "doigts", "bras"),
  alba: manner("nonchalante", "bras", "regarder", "pied"),
  margot: robed("heroique", "saluer", "bras", "regarder"),
  rosa: robed("timide", "saluer", "epousseter", "regarder"),
  anselme: manner("detendue", "saluer", "bailler", "epaules"),
  ophelia: robed("detendue", "col", "epousseter", "regarder"),
  cowboy: manner("nonchalante", "epousseter", "regarder", "pied"),
  ada: robed("detendue", "col", "saluer", "regarder"),
  otto: manner("heroique", "col", "epousseter", "bras"),
  vinnie: manner("nonchalante", "doigts", "col", "regarder"),
  marlow: robed("detendue", "col", "chaussures", "regarder"),
  dahlia: robed("detendue", "regarder", "saluer", "epousseter"),
  donato: manner("fiere", "col", "doigts", "epousseter"),
  lucienne: robed("detendue", "regarder", "bras", "col"),
  eddie: manner("nonchalante", "col", "pied", "doigts"),
  sunny: manner("nonchalante", "saluer", "bailler", "etirer"),
  johnny: manner("nonchalante", "col", "epaules", "saluer"),
  katya: manner("bagarreuse", "epaules", "doigts", "regarder"),
  bruno: manner("bagarreuse", "epaules", "doigts", "etirer"),
  victoria: robed("fiere", "bras", "pied", "col"),
  kevin: manner("timide", "chaussures", "col", "saluer"),
  lenny: manner("detendue", "bailler", "epaules", "saluer"),
  hana: robed("timide", "regarder", "chaussures", "saluer"),
  monica: robed("detendue", "bras", "chaussures", "regarder"),
  jun: robed("detendue", "bailler", "epaules", "regarder"),
  reiko: manner("fiere", "saluer", "col", "epousseter"),
  wasabi: robed("fiere", "bras", "epousseter", "doigts"),
  ponpon: manner("nonchalante", "bailler", "epaules", "saluer"),
  kenji: manner("heroique", "regarder", "saluer", "epousseter"),
  mika: manner("fiere", "bras", "regarder", "epaules"),
  ronfle: manner("nonchalante", "bailler", "col", "etirer"),
  nyx: manner("nonchalante", "regarder", "bras", "epaules"),
  rouille: manner("bagarreuse", "epousseter", "regarder", "epaules"),
  grabuge: manner("fiere", "epaules", "doigts", "pied"),
  xzirr: manner("heroique", "regarder", "doigts", "saluer"),
  vrac: manner("heroique", "saluer", "bras", "epaules"),
  personne: manner("detendue", "col", "regarder", "epousseter"),
  pepin: manner("nonchalante", "saluer", "epaules", "etirer"),
  glouglou: manner("nonchalante", "bailler", "saluer", "epaules"),
  etirette: robed("timide", "regarder", "col", "saluer"),
  broutille: manner("timide", "saluer", "chaussures", "bailler"),
};

export const mannerOf = (id: CastId): Manner =>
  MANNERS[id] ?? manner("detendue", "regarder", "saluer", "epaules");
