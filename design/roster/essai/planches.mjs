/**
 * Banc d'essai du créateur : sert cette page, la pilote dans un Chromium sans fenêtre
 * et enregistre les planches.
 *   node design/roster/essai/planches.mjs <corps> <dossier> [planche ...] [famille=mot,mot ...]
 * coiffure=crete,rase : seulement ces pièces de la famille (« matChapeau* chapeau=viking » par exemple).
 * Une rencontre de plus de 64 images s'enregistre en plusieurs planches, -1, -2...
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ouvrir } from "./banc.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const [body = "femme", folder = ".", ...rest] = process.argv.slice(2);
const wanted = rest.filter((word) => !word.includes("="));
const only = Object.fromEntries(rest.filter((word) => word.includes("=")).map((word) => word.split("=")).map(([slot, names]) => [slot, names.split(",")]));
const out = resolve(folder);
mkdirSync(out, { recursive: true });

const fat = { corpulence: 5, ventre: 5, hanches: 5, cuisses: 5, mollets: 5, bras: 5, epaules: 5, poitrine: 5 };
const SHAPES = [
  ["tel quel", {}],
  ["corpulence -5", { corpulence: -5 }],
  ["corpulence +5", { corpulence: 5 }],
  ["ventre, poitrine +5", { ventre: 5, poitrine: 5 }],
  ["hanches, jambes +5", { hanches: 5, cuisses: 5, mollets: 5 }],
  ["épaules, bras +5", { epaules: 5, bras: 5 }],
  ["tout +5", fat],
  ["tout -5", Object.fromEntries(Object.keys(fat).map((one) => [one, -5]))],
];

const POSES = [
  ["face", { turn: 20 }], ["dos", { turn: 200 }], ["marche", { clip: "RunAim", at: 1.1, turn: 60 }], ["course", { clip: "Run", at: 1.3, turn: 35 }], ["course, dos", { clip: "Run", at: 1.1, turn: 215 }],
  ["accroupi", { clip: "Low", turn: 35 }], ["accroupi, dos", { clip: "Sneak", turn: 200 }], ["glissade", { clip: "Slide", turn: 55 }], ["glissade, dos", { clip: "Slide", turn: 215 }],
];
const GESTURES = [
  ["roulade", { clip: "RollR", once: true, at: 0.3, turn: 30 }], ["roulade 2", { clip: "RollR", once: true, at: 0.5, turn: 160 }], ["tapi", { clip: "Tuck", turn: 60 }], ["penché", { clip: "Duck", turn: 30 }], ["couvert", { clip: "Crouch", turn: 60 }],
  ["saut", { clip: "Air", turn: 40 }], ["franchit", { clip: "Vault", once: true, at: 0.3, turn: 40 }], ["danse", { clip: "Dance", at: 0.8, turn: 20 }], ["vise", { clip: "AimRifle", turn: 30 }],
];

/** Les planches, d'après le nombre de mélanges (combos-<corps>.ts) et les pièces du corps */
const sheetsOf = (count, pieces) => {
const ALL = Array.from({ length: count }, (_, i) => i);
const name = (id) => id.slice(id.indexOf("-") + 1);
const of = (slot) => {
  const all = Object.keys(pieces).filter((id) => pieces[id].famille === slot);
  return only[slot] ? only[slot].map((one) => all.find((id) => name(id) === one)).filter(Boolean) : all;
};
/** Chaque pièce d'une famille avec chaque pièce d'une autre, tout le reste égal */
const cross = (across, down, extra) => [
  of(down).flatMap((b) => of(across).map((a) => ({ design: 0, wear: { [across]: a, [down]: b }, label: `${name(a)}, ${name(b)}`, ...extra }))),
  of(across).length,
];
const close = (label, extra) =>
  ALL.map((design) => ({ design, label: `${label} ${design + 1}`, ...extra }));
return {
  repos: [ALL.map((design) => ({ design, label: `${design + 1}` })), 8, 260, 560],
  dos: [ALL.map((design) => ({ design, turn: 205, label: `${design + 1} dos` })), 8, 260, 560],
  course: [ALL.map((design) => ({ design, clip: "Run", at: 1 + design * 0.09, turn: 50, label: `course ${design + 1}` })), 8, 300, 520],
  accroupi: [ALL.map((design) => ({ design, clip: design % 2 ? "Sneak" : "Low", turn: 40, label: `${design % 2 ? "marche accroupie" : "accroupi"} ${design + 1}` })), 8, 300, 520],
  roulade: [[0, 2, 4, 5].flatMap((design) => [0.15, 0.3, 0.42, 0.55].map((at) => ({ design, clip: "RollR", once: true, at, turn: 30, bone: "hips", up: 0.05, tall: 1.9, label: `roulade ${design + 1} à ${at} s` }))), 8, 300, 420],
  assis: [ALL.map((design) => ({ design, clip: design % 2 ? "Tuck" : "Slide", turn: 60, label: `${design % 2 ? "tapi" : "glissade"} ${design + 1}` })), 8, 300, 420],
  visages: [close("visage", { bone: "head", up: 0.09, tall: 0.42, turn: 20 }), 4, 480, 480],
  cou: [close("cou", { bone: "neck", up: 0.0, tall: 0.34, turn: 15, pitch: 4 }), 4, 480, 400],
  couDos: [close("cou, dos", { bone: "neck", up: 0.02, tall: 0.42, turn: 200, pitch: 10 }), 4, 480, 400],
  taille: [close("taille", { bone: "spine", up: -0.05, tall: 0.55, turn: 20 }), 4, 480, 480],
  tailleCourse: [close("taille, course", { clip: "Run", at: 1.2, bone: "spine", up: -0.08, tall: 0.7, turn: 140 }), 4, 480, 480],
  poignets: [close("poignet", { bone: "handR", tall: 0.3, turn: -30, pitch: 10 }), 4, 480, 360],
  chevilles: [close("cheville", { bone: "footL", up: 0.02, tall: 0.5, turn: 50 }), 4, 480, 400],
  // les silhouettes extrêmes, sur plusieurs mélanges (silhouettes=0,3 : seulement ces mélanges)
  ...Object.fromEntries([["", {}], ["Dos", { turn: 205 }], ["Course", { clip: "Run", at: 1.3, turn: 50 }], ["Accroupi", { clip: "Low", turn: 40 }], ["Viser", { clip: "AimRifle", turn: 30 }], ["Buste", { bone: "chest", up: 0.05, tall: 0.62, turn: 15 }]].map(([key, shot]) => [`silhouettes${key}`, [
    (only.silhouettes?.map(Number) ?? [0, 1, 2]).flatMap((design) => SHAPES.map(([label, shape]) => ({ design, shape, label, ...shot }))), SHAPES.length, 230, 500]])),
  // toutes les rencontres possibles
  matHautBas: [...cross("haut", "bas", { turn: 35, bone: "hips", up: 0.02, tall: 1.75 }), 300, 380],
  matHautBasDos: [...cross("haut", "bas", { turn: 200, clip: "Run", at: 1.2, bone: "hips", up: 0.02, tall: 1.75 }), 300, 380],
  matHautBasAccroupi: [...cross("haut", "bas", { turn: 40, clip: "Low", bone: "hips", up: 0.1, tall: 1.4 }), 300, 320],
  matHautBasGlissade: [...cross("haut", "bas", { turn: 60, clip: "Slide", bone: "hips", up: 0.1, tall: 1.4 }), 300, 320],
  matHautBasRoulade: [...cross("haut", "bas", { turn: 30, clip: "RollR", once: true, at: 0.42, bone: "hips", tall: 1.2 }), 300, 320],
  matHautBasRouladeDos: [...cross("haut", "bas", { turn: 160, clip: "RollR", once: true, at: 0.5, bone: "hips", tall: 1.2 }), 300, 320],
  matBasChaussures: [...cross("chaussures", "bas", { turn: 50, bone: "footL", up: 0.1, tall: 0.62 }), 400, 380],
  matBasChaussuresCourse: [...cross("chaussures", "bas", { turn: 100, clip: "Run", at: 1.35, bone: "hips", up: -0.42, tall: 1.05 }), 400, 380],
  matCoiffureHaut: [...cross("coiffure", "haut", { turn: 205, bone: "neck", up: 0.0, tall: 0.8 }), 300, 320],
  matCoiffureHautFace: [...cross("coiffure", "haut", { turn: 30, clip: "Run", at: 1.3, bone: "neck", up: 0.02, tall: 0.75 }), 300, 320],
  matVisageCoiffure: [...cross("visage", "coiffure", { turn: 28, bone: "head", up: 0.09, tall: 0.44 }), 340, 340],
  matVisageFace: [of("visage").flatMap((id) => [0, 90].map((turn) => ({ design: 0, wear: { visage: id, coiffure: of("coiffure").find((one) => pieces[one].oreilles) ?? of("coiffure")[0] }, bone: "head", up: 0.07, tall: 0.36, turn, label: `${name(id)}` }))), 4, 460, 460],
  ...Object.fromEntries([["Face", 25], ["Profil", 100], ["Dos", 200]].map(([side, turn]) => [`matChapeau${side}`, [...cross("coiffure", "chapeau", { turn, bone: "head", up: 0.13, tall: 0.62 }), 320, 340]])),
  // chaque coiffure, puis chaque chapeau, de face, de profil et de dos
  matTour: [of("coiffure").flatMap((coiffure) => [25, 95, 205].map((turn) => ({ design: 0, wear: { coiffure }, bone: "head", up: 0.02, tall: 0.8, turn, label: name(coiffure) }))), 6, 340, 380],
  matTourChapeau: [of("chapeau").flatMap((chapeau) => [25, 95, 205].map((turn) => ({ design: 0, wear: { chapeau, ...(only.coiffure ? { coiffure: of("coiffure")[0] } : {}) }, bone: "head", up: 0.12, tall: 0.72, turn, label: name(chapeau) }))), 6, 340, 380],
  // la tête en mouvement, avec les hauts à col haut et les cheveux longs
  ...Object.fromEntries([["Course", { clip: "Run", at: 1.3, turn: 150 }], ["Accroupi", { clip: "Low", turn: 150 }], ["AccroupiFace", { clip: "Sneak", at: 1.2, turn: 30 }], ["Roulade", { clip: "RollR", once: true, at: 0.42, turn: 60 }], ["Tapi", { clip: "Tuck", turn: 60 }]].map(([key, shot]) => [`matCoiffureHaut${key}`, [...cross("coiffure", "haut", { bone: "neck", up: 0.0, tall: 0.9, ...shot }), 300, 320]])),
  ...Object.fromEntries([["Accroupi", { clip: "Low", turn: 130 }], ["Course", { clip: "Run", at: 1.3, turn: 200 }]].map(([key, shot]) => [`matChapeauHaut${key}`, [...cross("chapeau", "haut", { bone: "neck", up: 0.08, tall: 0.95, ...shot }), 300, 320]])),
  // les deux tissus en vert et rose : ce qui garde sa couleur d'origine est fixe
  matTissus: [["coiffure", "chapeau"].flatMap((slot) => of(slot).filter((id) => pieces[id].canaux.includes("tissu1")).map((id) => ({ design: 0, wear: { [slot]: id }, fabrics: { [slot]: ["#1fb53a", "#ff4fb0"] }, bone: "head", up: 0.1, tall: 0.75, turn: 30, label: name(id) }))), 8, 260, 300],
  matChapeauVisage: [...cross("chapeau", "visage", { bone: "head", up: 0.13, tall: 0.62, turn: 18 }), 300, 320],
  // la jupe de l'essai à côté de celle, d'origine, de Victoria
  jupes: [pieces["bas-jupe"] ? ["Low", "Sneak", "Slide", "Tuck", "Run"].flatMap((clip) => [
    { design: 0, wear: { haut: "haut-tailleur", bas: "bas-jupe" }, clip, turn: 50, label: `essai, ${clip}` },
    { design: 0, cast: resolve(here, "../../../src/assets/cast/victoria.glb"), clip, turn: 50, label: `Victoria du jeu, ${clip}` },
  ]) : [], 5, 380, 420],
  // de près et sous trois angles : là où une jupe se déchire
  plis: [of("bas").filter((id) => id.includes("jupe")).flatMap((bas) => ["Low", "Sneak", "Slide", "Tuck", "Crouch", "Run"].flatMap((clip) => [-60, 20, 100].map((turn) => (
    { design: 0, wear: { haut: of("haut")[1], bas }, clip, turn, bone: "hips", up: -0.12, tall: 1.2, label: `${name(bas)}, ${clip} ${turn}°` })))), 6, 340, 340],
  menton: [[2, 5].map((design) => ({ design, bone: "head", up: 0.0, tall: 0.2, turn: 0, label: "menton" })), 2, 600, 500],
  // chaque tenue dans tous ses états (tenue=ecole-marin,... jambes=raye chaussures=talons coiffure=... chapeau=...)
  ...Object.fromEntries([["", POSES], ["Gestes", GESTURES], ["Silhouettes", null]].map(([key, poses]) => [`tenues${key}`, [of("tenue").flatMap((tenue) => {
    const wear = { tenue, ...Object.fromEntries(["jambes", "chaussures", "coiffure", "chapeau"].filter((slot) => only[slot]).map((slot) => [slot, of(slot)[0]])) };
    return poses
      ? poses.map(([label, shot]) => ({ design: 0, wear, label: `${name(tenue)}, ${label}`, ...shot }))
      : [["Idle", { turn: 25 }], ["Low", { turn: 40 }], ["Run", { at: 1.3, turn: 50 }]].flatMap(([clip, shot]) => SHAPES.slice(-2).map(([label, shape]) => ({ design: 0, wear, shape, clip, label: `${name(tenue)}, ${label}`, ...shot })));
  }), poses?.length ?? 6, 300, 480]])),
  // hanches et genoux de près, là où un long vêtement se laisse traverser
  tenuesGenoux: [of("tenue").flatMap((id) => [["Sneak", 0.2, 35], ["Sneak", 0.5, -35], ["Sneak", 0.8, 100], ["Low", 0.3, 35], ["Low", 0.3, -60], ["Crouch", 0.3, 40], ["Slide", 0.5, 55], ["RollR", 0.15, 30], ["RollR", 0.3, 30], ["RollR", 0.42, 100], ["RollR", 0.5, 160]].map(([clip, at, turn]) => (
    { design: 0, wear: { tenue: id }, clip, at, turn, once: clip === "RollR", bone: "hips", up: clip === "RollR" ? 0 : -0.15, tall: clip === "RollR" ? 1.5 : 1.15, label: `${name(id)}, ${clip} ${at}` }))), 11, 300, 340],
  // chaque tenue de près, de face puis de dos, cheveux longs et chaussures tour à tour, puis avec un chapeau
  // La foulée ordinaire, puis celle de cour, à quatre instants
  tenuesFoulee: [of("tenue").flatMap((id) => [undefined, "cour"].flatMap((gait) => [0, 1, 2, 3].map((i) => ({ design: 0, wear: { tenue: id }, clip: "RunAim", gait, at: 1.2 + i * 0.15, turn: 35, label: `${name(id)}, ${gait ?? "ordinaire"} ${i}` })))), 8, 300, 480],
  // Pareil pour la troupe : foulee cast=victoria,monica
  foulee: [(only.cast ?? []).flatMap((cast) => [undefined, ...(only.gait ?? ["cour"])].flatMap((gait) => [0, 1, 2, 3].map((i) => ({ design: 0, cast: join(here, `../../../src/assets/cast/${cast}.glb`), clip: "RunAim", gait, at: 1.2 + i * 0.15, turn: i % 2 ? 215 : 35, label: `${cast}, ${gait ?? "ordinaire"} ${i}` })))), 8, 300, 480],
  tenuesPres: [of("tenue").flatMap((tenue, i) => {
    const turn = (slot, k) => of(slot)[k % of(slot).length];
    const long = ["longue", "raide", "nattes", "tresse", "criniere", "bouclee"].map((hair) => `coiffure-${hair}`).filter((id) => of("coiffure").includes(id));
    const hair = long[i % long.length], shoes = turn("chaussures", i);
    return [
      { wear: { tenue, coiffure: hair, chaussures: shoes }, bone: "chest", tall: 0.95, turn: 15 },
      { wear: { tenue, coiffure: hair, chaussures: shoes }, bone: "chest", tall: 0.95, turn: 195 },
      { wear: { tenue, coiffure: hair, chaussures: shoes }, bone: "hips", up: -0.6, tall: 0.95, turn: 30 },
      { wear: { tenue, chapeau: turn("chapeau", i), chaussures: turn("chaussures", i + 5) }, turn: 25 },
      { wear: { tenue, chapeau: turn("chapeau", i + 14), chaussures: turn("chaussures", i + 3) }, turn: 200 },
    ].map((shot) => ({ design: 0, label: name(tenue), ...shot }));
  }), 10, 270, 400],
  // les bas qui montrent les jambes, en mouvement
  jambesBas: [of("bas").filter((id) => /jupe|bermuda|short|bouffant/.test(id)).flatMap((bas, i) => [["Idle", 20], ["Idle", 200], ["Run", 40], ["Low", 35], ["Slide", 55]].map(([clip, turn]) => ({ design: 0, wear: { bas, jambes: of("jambes")[i % of("jambes").length] }, clip, at: 1.3, turn, label: name(bas) }))), 10, 260, 420],
  // chaque paire de jambes de face, de dos, et sous une robe
  jambes: [of("jambes").flatMap((jambes) => [["bas-jupe-carreaux", "haut", 20], ["bas-jupe-carreaux", "haut", 200], ["tenue-gothique-corset", null, 20]].map(([id, top, turn]) => ({ design: 0, wear: { jambes, chaussures: "chaussures-talons", ...(top ? { bas: id } : { tenue: id }) }, bone: "hips", up: -0.5, tall: 1.12, turn, label: name(jambes) }))), 9, 260, 380],
  // chaque paire de jambes sous un short, une robe courte et une robe longue (les bas de l'homme)
  jambesCourt: [of("jambes").flatMap((jambes) => [[{ bas: "bas-short" }, { turn: 20 }], [{ bas: "bas-short" }, { turn: 200 }], [{ tenue: "tenue-annees60" }, { turn: 30 }], [{ tenue: "tenue-annees30" }, { clip: "Run", at: 1.1, turn: 215 }]].filter(([wear]) => Object.values(wear).every((id) => pieces[id])).map(([wear, shot]) => ({ design: 0, wear: { jambes, ...wear }, bone: "hips", up: -0.42, tall: 1.2, label: name(jambes), ...shot }))), 8, 280, 380],
  // chaque tenue avec chaque coiffure, chaque chapeau, chaque paire de chaussures
  matTenueCoiffure: [...cross("coiffure", "tenue", { turn: 200, clip: "Run", at: 1.2, bone: "neck", up: 0.02, tall: 0.8 }), 260, 280],
  matTenueChapeau: [...cross("chapeau", "tenue", { turn: 150, bone: "neck", up: 0.1, tall: 0.95 }), 260, 280],
  matTenueChaussures: [...cross("chaussures", "tenue", { turn: 60, clip: "Run", at: 1.35, bone: "hips", up: -0.42, tall: 1.05 }), 260, 260],
  taches: [[0, 1].map((design) => ({ design, stain: true, turn: 10, label: "taches (stains.ts)" })), 2, 400, 700],
};
};

await ouvrir(body, async ({ run, send }) => {
  const save = (name, url) => writeFileSync(join(out, `${name}.png`), Buffer.from(url.split(",")[1], "base64"));
  const sheets = sheetsOf(await run("essai.COMBOS.length"), await run("essai.pieces"));
  for (const [name, [shots, columns, width, height]] of Object.entries(sheets)) {
    if (!shots.length || (wanted.length && !wanted.includes(name))) continue;
    // (huit colonnes et huit rangées au plus : au-delà, on ne voit plus rien)
    const grid = name.startsWith("mat");
    const pages = [];
    for (let row = 0; row < shots.length / columns; row += grid ? 8 : Infinity) {
      for (let column = 0; column < columns; column += grid ? 8 : Infinity) {
        pages.push(shots.filter((_, i) => i % columns >= column && i % columns < column + (grid ? 8 : columns) && Math.floor(i / columns) >= row && Math.floor(i / columns) < row + (grid ? 8 : Infinity)));
        pages.at(-1).columns = Math.min(columns - column, grid ? 8 : columns);
      }
    }
    for (const [page, part] of pages.entries()) save(pages.length > 1 ? `${name}-${page + 1}` : name, await run(`(async () => {
      const { COMBOS } = essai;
      const shots = ${JSON.stringify(part)}.map((shot) => shot.wear
          // (les pièces demandées, dans leurs couleurs d'origine)
          ? { ...shot, design: { ...COMBOS[0], pieces: { ...COMBOS[0].pieces, ...shot.wear }, fabrics: shot.fabrics ?? {}, shape: shot.shape } }
          : shot.shape ? { ...shot, design: { ...COMBOS[shot.design], shape: shot.shape } } : shot);
      return essai.sheet(shots, ${part.columns}, ${width}, ${height});
    })()`));
    console.log("planche", name);
  }
  if (!wanted.length || wanted.includes("texture")) save("texture", await run("essai.texture(1)"));
  if (!wanted.length || wanted.includes("mesures")) {
    console.log("mesures", JSON.stringify(await run("essai.measure(40)")));
    // (un processeur bridé six fois : un ordre de grandeur pour un téléphone, pas une mesure)
    await send("Emulation.setCPUThrottlingRate", { rate: 6 });
    console.log("bridé x6", JSON.stringify(await run("essai.measure(12)")));
    await send("Emulation.setCPUThrottlingRate", { rate: 1 });
    console.log("faits", JSON.stringify(await run("essai.facts()")));
  }
});
