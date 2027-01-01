import type { CastId } from "../sim/cast";
import { type Hex, type Look, undeadOf } from "../sim/look";

/** Les sortes de main et de manche modelées par design/viewmodels/mains.py */
export type HandKind =
  ("nue" | "gant" | "robot") | ("patte" | "palme" | "mort" | "yokai");
export type SleeveKind =
  | ("nu" | "bracelet" | "chemise" | "carreaux" | "veste" | "retroussee")
  | ("large" | "fourrure" | "armure" | "meca" | "gantelet" | "cowboy");

/** Une main à la première personne : sa forme, sa manche et ses couleurs */
export interface HandStyle {
  readonly kind: HandKind;
  readonly sleeve: SleeveKind;
  readonly hand: Hex;
  /** Les ongles, les griffes, ou les jointures d'un robot */
  readonly nail: Hex;
  readonly cloth: Hex;
  /** Le revers, le galon, la fourrure */
  readonly trim: Hex;
  /** L'avant-bras, s'il n'est pas de la couleur de la main */
  readonly arm: Hex;
  /** La main gauche, quand elle n'est pas comme la droite */
  readonly left?: HandStyle;
}

type More = Partial<Pick<HandStyle, "nail" | "arm" | "left">>;

/** Un ongle ordinaire : la peau, en plus clair et plus rose */
const pale = (skin: Hex): Hex => {
  const at = (i: number) => parseInt(skin.slice(1 + i * 2, 3 + i * 2), 16);
  const to = [255, 226, 218];
  const mixed = to.map((goal, i) => Math.round(at(i) * 0.72 + goal * 0.28));
  return `#${mixed.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};
const HORN = "#4a3626";
const NAILS: Readonly<Record<HandKind, (hand: Hex) => Hex>> = {
  ...{ nue: pale, gant: (hand: Hex) => hand, robot: () => "#2a2b30" },
  ...{ patte: () => HORN, palme: pale },
  ...{ mort: () => "#8a7a50", yokai: () => "#1c1820" },
};

const style = (
  kind: HandKind,
  sleeve: SleeveKind,
  [hand, cloth, trim]: readonly [Hex, Hex, Hex],
  { nail = NAILS[kind](hand), arm = hand, left }: More = {},
): HandStyle => ({
  ...{ kind, sleeve, hand, nail, cloth, trim, arm },
  ...(left && { left }),
});

/** Les couleurs viennent de design/roster/chars/ */
export const HANDS: Readonly<Record<CastId, HandStyle>> = {
  grok: style("nue", "fourrure", ["#b9744a", "#b9744a", "#5a3c28"]),
  nefret: style("nue", "bracelet", ["#a8693e", "#e8b444", "#1f6fb0"]),
  dorian: style("nue", "armure", ["#d29a6a", "#b8772a", "#e0a848"]),
  tibere: style("nue", "armure", ["#c68a5c", "#5e3218", "#b87a34"]),
  sigrun: style("nue", "armure", ["#f0c6a4", "#5a3620", "#8a909a"]),
  goro: style("nue", "armure", ["#d8a478", "#24222a", "#8a1f2a"]),
  gontran: style("robot", "armure", ["#9aa6b8", "#9aa6b8", "#e8b444"], {
    nail: "#5a6070",
  }),
  melisande: style("gant", "large", ["#4a2c1c", "#5a2d6a", "#d8a53a"], {
    arm: "#d8c494",
  }),
  itzel: style("nue", "bracelet", ["#b06c42", "#ecb844", "#d0362a"]),
  malo: style("gant", "gantelet", ["#7a4a28", "#1f5f66", "#f4efe2"]),
  rascasse: style("nue", "fourrure", ["#c8875f", "#b01c22", "#f3ead6"]),
  alba: style("nue", "veste", ["#eab592", "#211f29", "#d8a848"]),
  margot: style("nue", "chemise", ["#f2c4a2", "#b02a34", "#f4eedc"]),
  rosa: style("gant", "nu", ["#ffd3e6", "#ee5fa4", "#ffe3ef"]),
  anselme: style("gant", "veste", ["#f8f5ee", "#1d1c24", "#f4efe6"]),
  noel: style("gant", "fourrure", ["#2f6b3c", "#c41c22", "#f4efe4"]),
  ophelia: style("gant", "gantelet", ["#5a2f1e", "#efe4cc", "#d39a3a"], {
    left: style("robot", "meca", ["#d39a3a", "#d39a3a", "#7f8892"]),
  }),
  barnabe: style("nue", "retroussee", ["#e8a884", "#b8342c", "#b8342c"]),
  cowboy: style("gant", "cowboy", ["#7c4224", "#ead9b0", "#4e2614"]),
  ada: style("gant", "fourrure", ["#efe4cc", "#6a3f8a", "#f6f0e2"]),
  otto: style("gant", "fourrure", ["#4a2a18", "#8a4a26", "#e4d2ac"]),
  vinnie: style("nue", "veste", ["#d8a07c", "#28304c", "#ece6da"]),
  marlow: style("nue", "veste", ["#dfae8c", "#cbb283", "#eee8da"]),
  dahlia: style("gant", "bracelet", ["#f2e8d6", "#e8b444", "#e8b444"]),
  donato: style("nue", "veste", ["#dfa88a", "#34303a", "#f2ece0"]),
  lucienne: style("nue", "chemise", ["#f2c8aa", "#b89a68", "#6a5434"]),
  eddie: style("nue", "retroussee", ["#eebb94", "#24222a", "#24222a"]),
  sunny: style("nue", "bracelet", ["#e0ab80", "#3ab8a8", "#f0c03a"]),
  suaire: style("mort", "large", ["#aebb9f", "#2b2a35", "#e9e6da"]),
  compost: style("mort", "retroussee", ["#a3ac84", "#8c4632", "#7c3c2c"]),
  canape: style("mort", "veste", ["#a8b3b0", "#e8dfc8", "#f4f1ea"]),
  rogaton: style("mort", "nu", ["#b7b98f", "#6f8fa0", "#ece4cc"]),
  demesure: style("mort", "veste", ["#b2bf96", "#eceae0", "#8aa6b4"]),
  girolle: style("mort", "nu", ["#b9c4a8", "#a4d3c0", "#ecd48c"]),
  comete: style("gant", "gantelet", ["#d8302c", "#c8ced8", "#a01f1c"]),
  johnny: style("nue", "bracelet", ["#d99a6c", "#ecbb45", "#2c1c14"]),
  roxy: style("nue", "veste", ["#f2c6a8", "#e0408a", "#1c1a22"]),
  frisson: style("mort", "veste", ["#9fb09a", "#6e2f80", "#3a1a4a"]),
  katya: style("gant", "retroussee", ["#2a2826", "#6b7444", "#6b7444"], {
    arm: "#efc6a8",
  }),
  bruno: style("nue", "bracelet", ["#e6ac8a", "#f0eadc", "#f0eadc"]),
  victoria: style("nue", "veste", ["#f2cdb6", "#2c50bc", "#f6f2ec"]),
  kevin: style("nue", "bracelet", ["#f2c4a4", "#26262c", "#26262c"]),
  lenny: style("nue", "chemise", ["#7d4c33", "#4c0f1b", "#3c0c16"]),
  gaston: style("nue", "retroussee", ["#f0b698", "#f4f0e6", "#f4f0e6"]),
  hana: style("nue", "nu", ["#fadcc6", "#f6f4f0", "#1a1c2c"]),
  monica: style("nue", "chemise", ["#f8e2da", "#312d3a", "#f4f0f0"]),
  jun: style("nue", "bracelet", ["#eec6a2", "#26262c", "#26262c"]),
  reiko: style("nue", "veste", ["#efc7a6", "#d0287e", "#e9b84a"]),
  wasabi: style("nue", "large", ["#d9a27c", "#f6f3ea", "#24365c"]),
  ponpon: style("palme", "fourrure", ["#f7ecd0", "#74c9a9", "#ffc93c"], {
    arm: "#74c9a9",
  }),
  nyx: style("gant", "veste", ["#1a1b22", "#34384a", "#2ee6ff"]),
  rouille: style("nue", "chemise", ["#d89a72", "#b89a6c", "#2e1e16"]),
  juno: style("gant", "veste", ["#22262f", "#eef0f4", "#f08a28"]),
  grabuge: style("gant", "armure", ["#34302c", "#d6b47c", "#b04e24"]),
  brutus: style("robot", "meca", ["#6d7583", "#8a929c", "#c8a030"], {
    nail: "#24252a",
  }),
  xzirr: style("palme", "armure", ["#1c2a3a", "#2f8a68", "#256a7a"], {
    ...{ nail: "#d98a4a", arm: "#d98a4a" },
  }),
  vrac: style("gant", "gantelet", ["#ece2cc", "#5a3480", "#ecb434"]),
  broutille: style("gant", "retroussee", ["#c8a468", "#e8e0cc", "#e8e0cc"], {
    arm: "#dc5c80",
  }),
  piquant: style("palme", "chemise", ["#4f8f4c", "#d8c4a0", "#e8b04a"], {
    nail: "#fbf0c8",
  }),
  thermidor: style("gant", "veste", ["#fbf8f0", "#7c1f34", "#fbf8f0"], {
    left: style("patte", "veste", ["#2f5f9c", "#7c1f34", "#fbf8f0"]),
  }),
  ramier: style("patte", "veste", ["#7a8398", "#6f7a4a", "#4d5632"]),
  cabriole: style("patte", "veste", ["#efe4d0", "#c98a2c", "#f3e6cc"]),
  barbotin: style("patte", "bracelet", ["#b9a68c", "#f2c53a", "#d8382e"]),
  cagouille: style("palme", "veste", ["#cfc07c", "#2fa49c", "#24424c"]),
  hortense: style("gant", "gantelet", ["#f2c85a", "#7fae52", "#c8506a"]),
  coprin: style("palme", "armure", ["#f2e6cc", "#9aa2ae", "#6f8a46"], {
    left: style("robot", "armure", ["#6a7078", "#9aa2ae", "#6f8a46"]),
  }),
  firmin: style("robot", "meca", ["#f4ecd6", "#f4ecd6", "#c4ccd6"], {
    nail: "#c9b8a0",
  }),
  toner: style("robot", "meca", ["#4a4c54", "#d9d4c4", "#26282e"], {
    nail: "#b4bac2",
  }),
  soupape: style("robot", "meca", ["#e0aa48", "#2f6b50", "#e0aa48"], {
    nail: "#5a3422",
  }),
  planton: style("robot", "meca", ["#8a8f94", "#d9b45e", "#b3aa8c"], {
    nail: "#4a3022",
  }),
  personne: style("nue", "veste", ["#ead4c4", "#454c60", "#f4f0e6"]),
  pepin: style("nue", "nu", ["#e2b090", "#e2b090", "#e2b090"]),
  glouglou: style("palme", "nu", ["#5fae5e", "#5fae5e", "#5fae5e"], {
    nail: "#a8d070",
  }),
  etirette: style("nue", "large", ["#f6e6dc", "#4a2a62", "#d8a63c"], {
    nail: "#c01c34",
  }),
  rancune: style("yokai", "large", ["#d9d6d8", "#efe6d2", "#c9b8a0"]),
  filandre: style("yokai", "large", ["#f2e6e2", "#1c1826", "#d8b020"], {
    nail: "#5a0c1c",
  }),
  kenji: style("nue", "chemise", ["#e9bf9a", "#9fbdd6", "#9fbdd6"]),
  mika: style("nue", "retroussee", ["#f3cdae", "#9fbdd6", "#9fbdd6"]),
  ronfle: style("gant", "veste", ["#f2f0ea", "#1d2440", "#e0b04a"]),
};

/** L'un des deux tissus de la pièce, ou une couleur peinte */
type Dye = 0 | 1 | Hex;
type Worn = readonly [sleeve: SleeveKind, cloth: Dye, trim: Dye, glove?: Dye];
const LINEN = "#f2efe6";
const BRASS = "#e0aa48";
const JACKET: Worn = ["veste", 0, LINEN];
const BARE: Worn = ["nu", 0, 0];

/** Les manches des pièces du créateur (design/roster/parts*.py) ; les autres laissent le bras nu */
export const SLEEVES: Readonly<Record<string, Worn>> = {
  ...{ "haut-chemise": ["chemise", 0, 0], "haut-blouson": ["chemise", 0, 0] },
  ...{ "haut-perfecto": ["chemise", 0, 0], "haut-cuir": ["chemise", 0, 1] },
  ...{ "haut-chemisier": ["chemise", 0, 1], "haut-veste": JACKET },
  ...{ "haut-tailleur": ["veste", 0, 1], "haut-gilet": ["retroussee", 1, 1] },
  "haut-gilet-western": ["retroussee", 1, 1],
  "haut-gilet-franges": ["retroussee", LINEN, LINEN],
  ...{ "haut-sweat": ["chemise", 0, 0], "haut-aviateur": ["fourrure", 0, 1] },
  "haut-cuisinier": ["retroussee", 0, 0],
  "haut-majordome": ["chemise", LINEN, LINEN],
  ...{ "haut-pourpoint": ["fourrure", 0, LINEN], "haut-marine": JACKET },
  "haut-noel": ["fourrure", 0, 1],
  ...{ "haut-spatial": ["armure", 0, 1], "haut-mariniere": ["chemise", 0, 1] },
  "haut-neon": ["veste", 0, 1],
  "haut-tunique": ["bracelet", BRASS, 1],
  "haut-vol": ["gantelet", 0, 1, LINEN],
  "haut-cuirasse": ["armure", 0, 1],
  "haut-maillot-raye": ["retroussee", 0, 1],
  ...{ "haut-carreaux": ["retroussee", 0, 0], "haut-cocktail": JACKET },
  ...{ "haut-bras-mutant": ["veste", 0, 1], "haut-spencer": JACKET },
  "haut-debardeur": ["bracelet", LINEN, LINEN],
  "haut-lavalliere": JACKET,
  "haut-poncho": ["chemise", LINEN, 1],
  "haut-coursier": ["veste", 0, 1],
  "haut-frigo": ["meca", 0, 1, 1],
  "haut-photocopieuse": ["meca", 0, 1, 1],
  "haut-chaudiere": ["meca", 0, BRASS, BRASS],
  "haut-gardien": ["meca", 0, BRASS, "#8a8f94"],
  "haut-depareille": ["armure", "#9aa2ae", 0],
  "haut-paillettes": ["veste", 0, BRASS],
  ...{ "haut-sushi": ["large", 0, 1], "tenue-comptoir": ["large", 0, 1] },
  "tenue-gothique-corset": ["chemise", 0, 1],
  "tenue-gothique-longue": ["large", 0, 1],
  "tenue-gothique-manteau": ["veste", 0, 1],
  "tenue-ecole-marin": ["chemise", 0, LINEN],
  ...{ "tenue-ecole-blazer": JACKET, "tenue-ecole-pantalon": JACKET },
  "tenue-annees30": ["bracelet", 1, 1],
  "tenue-princesse": ["chemise", 0, 1],
  "tenue-annees60": ["chemise", 0, 1],
  "tenue-chevalier": ["armure", "#9aa6b8", BRASS, "#9aa6b8"],
  "tenue-samourai": ["armure", 0, 1],
  "tenue-spatiale": ["armure", 0, 1, 0],
  "tenue-cache-poussiere": JACKET,
  "tenue-vol": ["gantelet", 0, 1, LINEN],
  "tenue-desert": ["armure", 0, 1],
  "tenue-gouvernante": ["chemise", 0, 1],
  "tenue-labo": ["veste", 0, 1],
  "tenue-detective": ["veste", 0, 1],
  "tenue-livreur": ["veste", 0, 1],
  "tenue-jardin": ["gantelet", 0, 1, "#f2c85a"],
  "tenue-peluche": ["fourrure", 0, 1],
  ...{
    "haut-carapace": ["retroussee", 1, 1],
    "haut-cocon": ["retroussee", 0, 1],
  },
  ...{
    "tenue-kimono": ["large", 0, 1],
    "tenue-kimono-lys": ["large", 0, "#a3262a"],
  },
  "tenue-employe": JACKET,
};

/** Les gants d'une machine ou d'une armure sont articulés */
const JOINTED: ReadonlySet<SleeveKind> = new Set(["meca", "armure"]);

/** Les deux tissus d'une pièce, tant que le joueur ne les a pas changés */
export type Fabrics = (piece: string) => readonly [Hex, Hex] | undefined;
const PLAIN = ["#8a8a8a", "#5a5a5a"] as const;

/** Les mains d'un personnage créé : sa peau, et la manche de ce qu'il porte */
export function handsOf(look: Look, fabrics: Fabrics): HandStyle {
  const { pieces, colors } = look;
  const slot = pieces.tenue ? "tenue" : "haut";
  const piece = pieces[slot] ?? "";
  const dyes = look.fabrics[slot] ?? fabrics(piece) ?? PLAIN;
  const [sleeve, cloth, trim, glove] = Object.hasOwn(SLEEVES, piece)
    ? SLEEVES[piece]!
    : BARE;
  const dyed = (dye: Dye): Hex => (typeof dye === "number" ? dyes[dye] : dye);
  const skin = colors.peau;
  if (glove !== undefined) {
    const kind = JOINTED.has(sleeve) ? "robot" : "gant";
    return style(kind, sleeve, [dyed(glove), dyed(cloth), dyed(trim)]);
  }
  const kind = undeadOf(look) ? "mort" : "nue";
  return style(kind, sleeve, [skin, dyed(cloth), dyed(trim)]);
}
