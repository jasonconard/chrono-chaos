/**
 * Le catalogue des décors : réunit les listes `design/<carte>/pieces.json` de toutes les
 * cartes en un seul fichier (design/decors/catalogue.json), et en écrit la documentation
 * illustrée (docs/decors.md). Rien n'entre dans le jeu : voir docs/decors.md.
 *
 *     node tools/decors.mjs           écrit les deux fichiers
 *     node tools/decors.mjs --check   vérifie seulement qu'ils sont à jour
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { format } from "prettier";

const CATALOGUE = "design/decors/catalogue.json";
const PAGE = "docs/decors.md";
/** Les cartes, dans l'ordre de la page ; une carte sans pieces.json attend son tour */
const NAMES = {
  town: "Trou-les-Mouches",
  castle: "Froidecuisse",
  planet: "Planète K",
  tower: "Tour Kurosaki",
  alley: "Bourbon Alley",
  manor: "Villa Sépulcre",
  karaoke: "Karaoké-chō",
};
const COLUMNS = 4;

const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const known = Object.keys(NAMES);
const folders = readdirSync("design", { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map(({ name }) => name);
const stray = folders.filter(
  (name) => !known.includes(name) && existsSync(`design/${name}/pieces.json`),
);
if (stray.length) {
  throw new Error(`carte sans nom dans tools/decors.mjs : ${stray}`);
}
const ready = known.filter((map) => existsSync(`design/${map}/pieces.json`));
const waiting = known.filter((map) => !ready.includes(map));

/** Les noms des objets d'un .glb : son en-tête est du JSON */
function objects(path) {
  const file = readFileSync(path);
  const length = file.readUInt32LE(12);
  const { nodes = [] } = JSON.parse(file.toString("utf8", 20, 20 + length));
  return new Set(nodes.map(({ name }) => name));
}

const problems = [];
const pieces = ready.flatMap((map) => {
  const library = `design/decors/${map}.glb`;
  const names = existsSync(library) ? objects(library) : new Set();
  return json(`design/${map}/pieces.json`).pieces.map((piece) => {
    const picture = `docs/images/decors/${map}/${piece.id}.webp`;
    if (!names.has(piece.id)) {
      problems.push(`${map}/${piece.id} manque dans ${library}`);
    }
    if (!existsSync(picture)) {
      problems.push(`${map}/${piece.id} n'a pas de vignette`);
    }
    const { id, nom, theme, taille, collision, triangles, places } = piece;
    return {
      ...{ cle: `${map}/${id}`, carte: map, id, nom, theme },
      ...{ taille, collision, triangles, poses: places.length },
      ...{ bibliotheque: library, vignette: picture },
    };
  });
});
if (problems.length) {
  throw new Error(`index à refaire :\n${problems.join("\n")}`);
}

// Une pièce de design/decors/commun.py porte le même nom dans chaque carte
const twins = Map.groupBy(pieces, ({ id, nom }) => `${id}|${nom}`);
for (const piece of pieces) {
  const same = twins.get(`${piece.id}|${piece.nom}`);
  if (same.length > 1) {
    piece.aussi = same.filter((one) => one !== piece).map(({ cle }) => cle);
  }
}

const metres = (size) =>
  size.map((v) => v.toFixed(1).replace(".", ",")).join(" × ");
const cell = ({ vignette, nom, id, taille, collision }) =>
  `<img src="${vignette.replace("docs/", "")}" width="110" alt=""><br>**${nom}**<br>\`${id}\`<br>${metres(taille)} m${collision ? " · **solide**" : ""}`;
function grid(list) {
  const rows = [];
  for (let i = 0; i < list.length; i += COLUMNS) {
    const cells = list.slice(i, i + COLUMNS).map(cell);
    while (cells.length < COLUMNS) cells.push("");
    rows.push(`| ${cells.join(" | ")} |`);
  }
  const line = (text) => `|${` ${text} |`.repeat(COLUMNS)}`;
  return [line(" "), line("---"), ...rows].join("\n");
}
const byName = (a, b) => a.nom.localeCompare(b.nom, "fr");
const upper = (text) => text[0].toUpperCase() + text.slice(1);
const shared = [...twins.values()].filter((same) => same.length > 1);
const own = (map) => pieces.filter((p) => p.carte === map && !p.aussi);
function section(map) {
  const themes = Map.groupBy(own(map), ({ theme }) => theme);
  return [
    `## ${NAMES[map]}`,
    ...[...themes]
      .sort(([a], [b]) => a.localeCompare(b, "fr"))
      .flatMap(([theme, list]) => [
        `### ${upper(theme)}`,
        grid(list.sort(byName)),
      ]),
  ];
}
const count = twins.size;
const page = [
  "# Les décors",
  `<!-- Page écrite par tools/decors.mjs : ne pas la modifier à la main. -->`,
  `${count} pièces de décor, chacune utilisable seule, prêtes pour le futur éditeur de cartes. Elles viennent de ${ready.map((m) => NAMES[m]).join(", ")}.`,
  "Voir aussi : [les maps](maps.md)",
  "| Carte | Pièces | Bibliothèque |\n| --- | --- | --- |\n" +
    ready
      .map((map) => {
        const n = pieces.filter(({ carte }) => carte === map).length;
        return `| ${NAMES[map]} | ${n} | \`design/decors/${map}.glb\` |`;
      })
      .join("\n") +
    waiting.map((map) => `\n| ${NAMES[map]} | à venir | |`).join(""),
  "Une pièce commune à deux cartes compte dans chacune : elle y prend les couleurs du lieu.",
  "## Se servir d'une pièce",
  [
    "- **L'objet** porte le nom de la pièce (`crocodile`) dans la bibliothèque de sa carte. L'image de la carte est dans le fichier : rien d'autre à charger.",
    "- **Son origine** est au sol, au milieu, et il regarde le sud (+z). Un objet de mur a son dos à l'origine ; un objet pendu a son point d'attache à l'origine.",
    "- **Sa taille** est donnée en mètres : largeur, hauteur, profondeur.",
    "- **« Solide »** : il lui faut un bloc de collision dans `src/app/sim/`. Les autres se traversent : à poser contre un mur ou hors du passage.",
    "- **La liste complète**, avec les triangles, est dans `design/decors/catalogue.json`. Les places d'origine sont dans `design/<carte>/pieces.json`.",
  ].join("\n"),
  "Rien de tout cela n'est dans `src/assets` : le jeu ne pèse pas un octet de plus.",
  "## Mettre l'index à jour",
  "Après un changement de décor :",
  "```sh\n/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P design/castle/castle.py -- pieces\nnode tools/decors.mjs\n```",
  "La première commande refait la liste, la bibliothèque et les vignettes d'une carte, sans toucher à la carte elle-même. Pour la Planète K, mettre `QUICK=1` devant. La seconde refait le catalogue et cette page ; avec `--check`, elle vérifie seulement qu'ils sont à jour.",
  `## Ajouter une carte`,
  `Restent à indexer : ${waiting.map((m) => NAMES[m]).join(", ") || "aucune"}. Pour chacune, dans \`design/<carte>/<carte>.py\` :`,
  [
    "1. Faire hériter sa classe `Part` de `kit.Part` (`design/planet/kit.py`).",
    '2. Déclarer chaque objet : `@piece("id", "Nom", "thème", solide)` au-dessus d\'une fonction qui le dessine autour de l\'origine. Un objet déjà écrit en coordonnées de la carte se garde tel quel sous `with g.frame(x, y, z):`.',
    "3. Le poser avec `put(g, \"id\", x, y, z, tour, échelle)`. C'est ce qui l'inscrit dans l'index.",
    '4. Après le dernier objet, avant les contrôles : `bibliotheque.write("<carte>", HERE)`, puis `if "pieces" in sys.argv: bibliotheque.export("<carte>", HERE); sys.exit()`.',
    "5. Lancer les deux commandes ci-dessus. Le nom de la carte est déjà prévu dans `tools/decors.mjs`.",
  ].join("\n"),
  "Les murs, les toits et les sols ne sont pas des pièces : ils se construisent sur mesure. Une pièce utile à plusieurs cartes va dans `design/decors/commun.py`, avec des matières présentes dans toutes les planches. `design/castle/castle.py` et `design/castle/things.py` servent d'exemple.",
  "## Dans plusieurs cartes",
  grid(shared.map(([first]) => first).sort(byName)),
  ...ready.flatMap(section),
].join("\n\n");

const outputs = {
  [CATALOGUE]: `{"unite":"m","cartes":${JSON.stringify(ready)},"pieces":[\n${pieces.map((p) => JSON.stringify(p)).join(",\n")}\n]}\n`,
  [PAGE]: await format(page, { parser: "markdown" }),
};
if (process.argv.includes("--check")) {
  const old = Object.entries(outputs).filter(
    ([path, text]) => !existsSync(path) || readFileSync(path, "utf8") !== text,
  );
  if (old.length) {
    throw new Error(`à refaire : ${old.map(([path]) => path).join(", ")}`);
  }
} else {
  for (const [path, text] of Object.entries(outputs)) {
    writeFileSync(path, text);
  }
}
console.log(`${count} pièces, ${ready.length} cartes`);
