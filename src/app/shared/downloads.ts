/** Ce que le navigateur garde pour jouer sans réseau, rangé en étapes lisibles */

/** La liste des fichiers du jeu et leurs empreintes, écrite par Angular (ngsw.json) */
export interface Manifest {
  readonly assetGroups: readonly {
    readonly name: string;
    readonly urls: readonly string[];
  }[];
  readonly hashTable: Readonly<Record<string, string>>;
}

export interface Step {
  readonly name: string;
  /** Ce que c'est, en quelques mots */
  readonly about: string;
  /** Mo, à peu près : la part de la jauge */
  readonly weight: number;
  readonly urls: readonly string[];
}

/** Les groupes gardés dès la première visite (les personnages viennent à la demande) */
const KEPT = ["app", "game"];

/** Une carte : son décor, ses objets et son horizon */
const place = (id: string, more = "") =>
  new RegExp(`assets/(${id}/|(kit|horizons)/(${id}${more})\\.)`);

/** Dans l'ordre du téléchargement ; un fichier va dans la première étape qui le veut */
const STEPS: readonly (readonly [string, string, number, RegExp])[] = [
  ["Le moteur du jeu", "Règles, adversaires et images", 4, /^(?!.*assets\/)/],
  ["Les menus", "Icônes et illustrations", 2, /assets\/(icons|menu)\//],
  ["Les armes", "Du lance-pierre au fusil", 3, /assets\/(weapons|props)\//],
  ["Les bruits", "Tirs, voix et ambiances", 2.4, /assets\/sounds\//],
  ["Trou-les-Mouches", "La ville de western", 10, place("town", "|western.*")],
  ["Froidecuisse", "Le château médiéval", 8.5, place("castle")],
  ["Bourbon Alley", "Les ruelles", 10.5, place("alley")],
  ["Planète K", "La station lointaine", 7.5, place("planet")],
  ["Tour Kurosaki", "Les étages de la tour", 8.5, place("tower")],
  ["Villa Sépulcre", "Le manoir et ses morts-vivants", 10, place("manor")],
  ["Karaoké-chō", "L’avenue et ses néons", 6, place("karaoke")],
  ["Les musiques", "Une par carte, une pour les menus", 11, /assets\/music\//],
  ["L’éditeur de cartes", "Pièces à poser", 2.2, /./],
];

/** Les étapes à faire, avec les seuls fichiers absents de `have` */
export function stepsOf(manifest: Manifest, have: ReadonlySet<string>): Step[] {
  const left = manifest.assetGroups
    .filter(({ name }) => KEPT.includes(name))
    .flatMap(({ urls }) => urls)
    .filter((url) => !have.has(short(manifest.hashTable[url] ?? "")));
  const all = STEPS.map(([name, about, weight]) => ({
    ...{ name, about, weight },
    urls: [] as string[],
  }));
  for (const url of left) {
    all[STEPS.findIndex(([, , , wants]) => wants.test(url))]!.urls.push(url);
  }
  return all.filter(({ urls }) => urls.length);
}

/** Le début d'une empreinte suffit à reconnaître un fichier */
const short = (hash: string) => hash.slice(0, 10);

/** Ce qu'on retient des fichiers déjà là, d'une visite à l'autre */
export const printsOf = ({ hashTable }: Manifest): string[] => [
  ...new Set(Object.values(hashTable).map(short)),
];

/** De 0 à 100, d'après le poids des étapes et leurs fichiers arrivés */
export function percentOf(
  steps: readonly Step[],
  done: readonly number[],
): number {
  const whole = steps.reduce((sum, { weight }) => sum + weight, 0);
  const here = steps.reduce(
    (sum, { weight, urls }, i) => sum + (weight * (done[i] ?? 0)) / urls.length,
    0,
  );
  // (100 seulement quand tout est là)
  return whole ? Math.floor((here / whole) * 100 + 1e-6) : 100;
}

/**
 * Va chercher `urls` dans l'ordre, plusieurs à la fois : `lanes` le dit à chaque fichier.
 * Un fichier raté est redemandé une fois ; faux si l'un d'eux manque toujours.
 */
export async function fetchAll(
  urls: readonly string[],
  get: (url: string) => Promise<boolean>,
  lanes: () => number,
  arrived: (url: string) => void,
): Promise<boolean> {
  const queue = [...urls];
  let whole = true;
  const lane = async (rank: number): Promise<void> => {
    while (whole && queue.length && rank < lanes()) {
      const url = queue.shift()!;
      if ((await get(url)) || (await get(url))) {
        arrived(url);
      } else {
        whole = false;
      }
    }
  };
  await Promise.all(Array.from({ length: lanes() }, (_, rank) => lane(rank)));
  return whole;
}
