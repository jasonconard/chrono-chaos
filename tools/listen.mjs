/**
 * Fabrique design/sounds/ecoute.html : une page autonome pour écouter les sons de
 * design/sounds/ et choisir.   node tools/listen.mjs
 * Les voix des morts-vivants, à part (ecoute-morts.html) : node tools/listen.mjs morts
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { partsOf } from "./sound-parts.mjs";

const dir = fileURLToPath(new URL("../design/sounds/", import.meta.url));

const CARDS = [
  ["bonk-1", "Coup sur la tête 1", "Maillet sur une noix de coco"],
  ["bonk-2", "Coup sur la tête 2", "Poêle à frire (dans le jeu)"],
  ["bonk-3", "Coup sur la tête 3", "Bois creux et petit ressort"],
  ["cries-cowboy", "Le Cow-boy", "Voix éraillée (Callum)"],
  ["cries-rosa", "Rosa", "Voix claire et joueuse (Jessica)"],
  ["cries-rascasse", "Rascasse", "Voix de guerrier (Harry)"],
  ["cries-noel", "Père Noël", "Vieille voix chaleureuse (Bill)"],
  ["cries-alba", "Capitaine Alba", "Voix assurée (Alice)"],
  ["cries-anselme", "Anselme", "Voix distinguée (George)"],
  ["cries-johnny", "Johnny Flamingo", "Voix décontractée (Charlie)"],
  ["shot", "Tir de revolver", ""],
  ["reload", "Rechargement", ""],
  // L'ambiance de la ville, fabriquée par tools/make-ambience.mjs
  ["air/wind", "Vent", "En boucle"],
  ["air/piano", "Piano du saloon", "En boucle"],
  ["air/gust", "Rafale", ""],
  ["air/doors", "Portes du saloon", ""],
  ["air/wood", "Bois qui craque", ""],
  ["air/bell", "Cloche", ""],
  ["air/train", "Train", ""],
  ["air/horse", "Cheval (Freesound)", "Dans le jeu"],
  ["air/crow", "Corbeau", "Dans le jeu"],
  ["air/crowd", "Brouhaha du saloon", "Dans le jeu, en boucle"],
  ["mac/dynamite_v2", "Explosion de dynamite", "Dans le jeu"],
  ["air/sign", "Enseigne qui grince", "Dans le jeu"],
  ["essais/recharge-avant", "Rechargement, avant", "Avec le sifflement"],
  ["essais/recharge-apres", "Rechargement, après", "Dans le jeu"],
  ["freesound/eclat-360942", "Éclaboussement", "Dans le jeu"],
  ["freesound/siffle-886465", "Balle qui frôle", "Dans le jeu, les quatre"],
  ["freesound/souffle-homme-554906", "Souffle homme B", "Jeunes et âgés"],
  ["mac/souffle_v1", "Souffle homme C", "Hommes virils"],
  ["freesound/souffle-femme-151215", "Souffle femme A", "Fortes et mûres"],
  ["freesound/souffle-femme-235586-propre", "Souffle femme B", "Jeunes"],
]
  .filter(([id]) => existsSync(`${dir}${id}.mp3`))
  .map(([id, name, note]) => ({
    ...{ id, name, note, cry: id.startsWith("cries-") },
    parts: id.startsWith("cries-") ? partsOf(`${dir}${id}.mp3`) : [],
    data: readFileSync(`${dir}${id}.mp3`).toString("base64"),
  }));

/** Une voix par mort-vivant, faite par tools/make-groans.mjs */
const DEAD = [
  ["suaire", "Mademoiselle Suaire", "Plaintive et distinguée", "Hoquet"],
  ["compost", "Père Compost", "Grave, un peu mouillée", "Rot"],
  ["canape", "Monsieur Canapé", "Traînante", "Bâillement"],
  ["rogaton", "Berthe Rogaton", "Éraillée", "Gargarisme"],
  ["demesure", "Professeur Démesure", "Très grave", "Ricanement"],
  ["girolle", "Girolle", "Pleine de bulles", "Bulles"],
  ["frisson", "Franky Frisson", "Claire et soufflée", "Bat la mesure"],
  ["personne", "Monsieur Personne", "Bouche fermée", "S'éclaircit la gorge"],
  ["pepin", "Pépin", "Molle et mouillée", "Langue au vent"],
  ["glouglou", "Maître Glouglou", "Pleine d'eau", "Avale de travers"],
  ["etirette", "Madame Étirette", "Très bien élevée", "Rit dans sa manche"],
].map(([id, name, note, gag]) => ({
  ...{ name, note },
  takes: [
    ...[1, 2, 3].map((i) => [`Râle ${i}`, `rale-${i}`]),
    ...[
      [gag, "gag"],
      ["Attaque", "cri"],
    ],
  ].map(([title, take]) => ({
    title,
    data: readFileSync(`${dir}morts/${id}-${take}.mp3`).toString("base64"),
  })),
}));
const dead = process.argv[2] === "morts";
const title = dead ? "Voix des morts-vivants" : "Écoute des sons";
const file = `${dir}ecoute${dead ? "-morts" : ""}.html`;

const page = `<!doctype html>
<html lang="fr">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="claude:search" content="Page d'écoute de sons pour un jeu vidéo : on touche un bouton pour entendre un son, on garde ceux qui plaisent, puis on copie la liste. Fond bordeaux, gros boutons.">
<style>
  * { box-sizing: border-box; margin: 0; }
  body { padding: 24px 16px 96px; color: #fff1d6; background: #2a1016; font: 17px/1.4 "Barlow Semi Condensed", "Avenir Next", system-ui, sans-serif; }
  main { display: grid; gap: 28px; max-width: 760px; margin: auto; }
  h1 { font-size: 2rem; line-height: 1.1; }
  h2 { font-size: 1.35rem; }
  section { display: grid; gap: 10px; padding-top: 18px; border-top: 2px solid #fff1d633; }
  .note { color: #e3c9ad; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  button { min-height: 48px; padding: 0 16px; border: 2px solid transparent; border-radius: 10px; color: inherit; background: #5a2030; font: inherit; font-weight: 600; cursor: pointer; }
  button:hover { background: #74293d; }
  button:focus-visible { outline: 3px solid #ffce7a; outline-offset: 2px; }
  .on { border-color: #ffce7a; }
  .clip { display: grid; grid-template-columns: auto auto; }
  .clip button:first-child { border-radius: 10px 0 0 10px; }
  .keep { border-radius: 0 10px 10px 0; padding: 0 12px; background: #43161f; font-weight: 400; }
  .keep[aria-pressed=true] { color: #2a1016; background: #ffce7a; font-weight: 700; }
  footer { position: fixed; inset: auto 0 0; padding: 12px 16px; background: #1c0a0f; }
  footer .row { max-width: 760px; margin: auto; }
  footer button { background: #c8281c; }
</style>
<main>
  <header>
    <h1>${title}</h1>
    <p class="note">Touchez « garder » sur ce qui vous plaît, puis copiez vos choix en bas et collez-les dans la conversation.</p>
  </header>
</main>
<footer><div class="row"><button id="copy">Copier mes choix</button><span id="done" role="status"></span></div></footer>
<script>
const CARDS = ${JSON.stringify(dead ? DEAD : CARDS)};
const kept = new Set();
const context = new AudioContext();
let playing = null;
const add = (parent, tag, text = "", className = "") => {
  const node = parent.appendChild(document.createElement(tag));
  node.textContent = text;
  node.className = className;
  return node;
};
const stop = () => { playing?.source.stop(); playing?.button.classList.remove("on"); playing = null; };
const play = async (button, card, from = 0, to) => {
  await context.resume();
  card.audio ??= await context.decodeAudioData(Uint8Array.from(atob(card.data), (c) => c.charCodeAt(0)).buffer);
  stop();
  const source = context.createBufferSource();
  source.buffer = card.audio;
  source.connect(context.destination);
  source.start(0, from, (to ?? card.audio.duration) - from);
  const now = playing = { source, button };
  button.classList.add("on");
  source.onended = () => { button.classList.remove("on"); if (playing === now) playing = null; };
};
const clip = (row, title, key, card, from, to) => {
  const box = add(row, "div", "", "clip");
  const button = add(box, "button", title);
  button.onclick = () => play(button, card, from, to);
  const keep = add(box, "button", "garder", "keep");
  keep.setAttribute("aria-pressed", "false");
  keep.setAttribute("aria-label", "Garder " + key);
  keep.onclick = () => {
    const on = !kept.delete(key) && !!kept.add(key);
    keep.setAttribute("aria-pressed", on);
  };
};
for (const card of CARDS) {
  const section = add(document.querySelector("main"), "section");
  add(section, "h2", card.name);
  if (card.note) add(section, "p", card.note, "note");
  const fresh = add(section, "div", "", "row");
  if (card.takes) {
    card.takes.forEach((take) => clip(fresh, take.title, card.name + " " + take.title.toLowerCase(), take));
  } else if (card.cry) {
    const all = add(fresh, "button", "Tout");
    all.onclick = () => play(all, card);
    card.parts.forEach(([from, to], i) => clip(fresh, "Cri " + (i + 1), card.name + " cri " + (i + 1), card, from, to));
  } else {
    clip(fresh, "Écouter", card.name, card);
  }
}
document.querySelector("#copy").onclick = async () => {
  const text = kept.size ? "Je garde : " + [...kept].join(", ") : "Je ne garde rien";
  const done = document.querySelector("#done");
  try { await navigator.clipboard.writeText(text); done.textContent = "Copié : " + text; }
  catch { done.textContent = text; }
};
</script>
</html>`;
writeFileSync(file, page);
console.log(file);
