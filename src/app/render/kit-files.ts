import type { Era } from "../craft/blueprint";

/** Le nom des fichiers de chaque univers : ses pièces (.glb) et sa planche (.webp) */
const NAMES: Readonly<Partial<Record<Era, string>>> = {
  ...{ town: "western", tower: "tower", castle: "castle" },
  manor: "manor",
  alley: "alley",
  planet: "planet",
  karaoke: "karaoke",
};
const at = (name: string) => `assets/kit/${name}`;
/** Les murs des bâtiments western, peints sur la même planche */
const HOUSES = `${at("western-houses")}.glb`;

/** La planche d'un univers (sheets.ts) */
export const sheetFile = (era: Era): string =>
  `${at(NAMES[era] ?? "western")}.webp`;

/** Les pièces de ces univers ; le western, qui a tout ce que les autres n'ont pas, d'abord */
export function kitFiles(eras: Iterable<Era>, houses: boolean): string[] {
  const names = new Set(["western"]);
  for (const era of eras) {
    names.add(NAMES[era] ?? "western");
  }
  const [western, ...others] = [...names].map((name) => `${at(name)}.glb`);
  return [western!, ...(houses ? [HOUSES] : []), ...others];
}

/** Ces fichiers, bout à bout (readKit, dans kit.ts) */
export async function fetchKit(names: readonly string[]): Promise<ArrayBuffer> {
  const files = await Promise.all(
    names.map(async (name) => {
      const answer = await fetch(name);
      if (!answer.ok) {
        throw new Error(`Le kit ne se charge pas (${answer.status})`);
      }
      return answer.arrayBuffer();
    }),
  );
  return files.length === 1 ? files[0]! : new Blob(files).arrayBuffer();
}
