/** Les visages vivants de la troupe, en planche : node design/roster/essai/troupe.mjs <dossier> <id> [id…] (visages.json, écrit par visages.py) */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { ouvrir } from "./banc.mjs";

const [folder, ...ids] = process.argv.slice(2);
const calm = { lidL: 0, lidR: 0, squint: 0, browUp: 0, browTilt: 0, smileL: 0, smileR: 0, jaw: 0, round: 0, teeth: 0, gaze: 0 };
const AIRS = [
  ["d'origine", null],
  ["neutre", {}],
  ["yeux fermés", { lidL: 1, lidR: 1 }],
  ["clin d'œil, sourire", { lidR: 1, smileL: 1, smileR: 1 }],
  ["regard, sourcils", { gaze: 1, browUp: 1, lidL: -0.6, lidR: -0.6 }],
  ["bouche ouverte", { jaw: 0.8, browUp: 0.6 }],
  ["colère", { browTilt: 1, squint: 0.8, jaw: 0.3, teeth: 1 }],
  ["de côté", { smileL: 1, smileR: 1, jaw: 0.3 }],
];
const shots = ids.flatMap((id) =>
  AIRS.map(([label, face]) => ({
    ...{ design: 0, cast: resolve(`src/assets/cast/${id}.glb`), label: `${id} : ${label}` },
    ...{ bone: "head", up: 0.09, tall: 0.3, pitch: 2, turn: label === "de côté" ? 35 : 0 },
    ...(face ? { emotion: "neutre", face: { ...calm, ...face } } : {}),
  })),
);
await ouvrir("femme", async ({ run }) => {
  const url = await run(`essai.sheet(${JSON.stringify(shots)}, ${AIRS.length}, 250, 270)`);
  const file = resolve(folder, `troupe-${ids[0]}.png`);
  writeFileSync(file, Buffer.from(url.split(",")[1], "base64"));
  console.log(file);
});
