/**
 * Banc d'essai du créateur : sert cette page, la pilote dans un Chromium sans fenêtre
 * et enregistre les planches.
 *   node design/roster/essai/planches.mjs <corps> <dossier> [planche ...]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ouvrir } from "./banc.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const [body = "femme", folder = ".", ...wanted] = process.argv.slice(2);
const out = resolve(folder);
mkdirSync(out, { recursive: true });

/** Les planches, d'après le nombre de mélanges (combos-<corps>.ts) et les pièces du corps */
const sheetsOf = (count, pieces) => {
const ALL = Array.from({ length: count }, (_, i) => i);
const of = (slot) => Object.keys(pieces).filter((id) => pieces[id].famille === slot);
const name = (id) => id.slice(id.indexOf("-") + 1);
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
  // la jupe de l'essai à côté de celle, d'origine, de Victoria
  jupes: [pieces["bas-jupe"] ? ["Low", "Sneak", "Slide", "Tuck", "Run"].flatMap((clip) => [
    { design: 0, wear: { haut: "haut-tailleur", bas: "bas-jupe" }, clip, turn: 50, label: `essai, ${clip}` },
    { design: 0, cast: resolve(here, "../../../src/assets/cast/victoria.glb"), clip, turn: 50, label: `Victoria du jeu, ${clip}` },
  ]) : [], 5, 380, 420],
  // de près et sous trois angles : là où une jupe se déchire
  plis: [of("bas").filter((id) => id.includes("jupe")).flatMap((bas) => ["Low", "Sneak", "Slide", "Tuck", "Crouch", "Run"].flatMap((clip) => [-60, 20, 100].map((turn) => (
    { design: 0, wear: { haut: of("haut")[1], bas }, clip, turn, bone: "hips", up: -0.12, tall: 1.2, label: `${name(bas)}, ${clip} ${turn}°` })))), 6, 340, 340],
  menton: [[2, 5].map((design) => ({ design, bone: "head", up: 0.0, tall: 0.2, turn: 0, label: "menton" })), 2, 600, 500],
  taches: [[0, 1].map((design) => ({ design, stain: true, turn: 10, label: "taches (stains.ts)" })), 2, 400, 700],
};
};

await ouvrir(body, async ({ run, send }) => {
  const save = (name, url) => writeFileSync(join(out, `${name}.png`), Buffer.from(url.split(",")[1], "base64"));
  const sheets = sheetsOf(await run("essai.COMBOS.length"), await run("essai.pieces"));
  for (const [name, [shots, columns, width, height]] of Object.entries(sheets)) {
    if (!shots.length || (wanted.length && !wanted.includes(name))) continue;
    save(name, await run(`(async () => {
      const { COMBOS } = essai;
      const shots = ${JSON.stringify(shots)}.map((shot) => shot.wear
          // (les pièces demandées, dans leurs couleurs d'origine)
          ? { ...shot, design: { ...COMBOS[0], pieces: { ...COMBOS[0].pieces, ...shot.wear }, fabrics: {} } }
          : shot);
      return essai.sheet(shots, ${columns}, ${width}, ${height});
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
