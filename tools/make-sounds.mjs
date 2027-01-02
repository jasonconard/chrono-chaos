/**
 * Fabrique les sons du jeu avec ElevenLabs, une fois pour toutes, dans design/sounds/.
 *   node --env-file=.env tools/make-sounds.mjs              liste ce qui manque, ne dépense rien
 *   node --env-file=.env tools/make-sounds.mjs <nom> …      fabrique ces sons (crédits)
 * Un son déjà présent n'est jamais refait : effacer son fichier pour une autre prise.
 * La clé reste dans .env : le jeu ne reçoit que des fichiers audio.
 */
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";

const API = "https://api.elevenlabs.io/v1";
const OUT = new URL("../design/sounds/", import.meta.url);

const VOICES = {
  cowboy: "N2lVS1w4EtoT3dr4eOWO", // Callum, voix éraillée
  rosa: "cgSgspJ2msm6clMCkdW9", // Jessica, claire et joueuse
  rascasse: "SOYHLrjzK2X1ezoPC6cr", // Harry, guerrier rugueux
  noel: "pqHfZKP75CvOlQylNhV4", // Bill, vieux et chaleureux
  alba: "Xb7hH8MSUJpSbSDYk0k2", // Alice, assurée, britannique
  anselme: "JBFqnCBsd6RMkjVDRZzb", // George, distingué, britannique
  johnny: "IKne3meq5aSn9XLyUdCD", // Charlie, décontracté, australien
  // Pour un type de personnage, pas pour quelqu'un en particulier
  lady: "XrExE9yKIg1WjnnlVkGX", // Matilda, femme mûre, posée
  lad: "TX3LPaxmHKxFdv7VOQHJ", // Liam, jeune homme énergique
  lass: "FGY2WhTYpPnrIDTdsKH5", // Laura, jeune femme pétillante
};

/** Plusieurs cris par prise, séparés par des silences : on les découpe ensuite */
const cries = (
  voice,
  text = "[in pain] Ow! ... [grunts in pain] Ugh! ... [yelps] Aïe! ... [screams, falling] Aaaargh!",
) => ({ voice, text });

const SOUNDS = {
  "cries-cowboy": cries("cowboy"),
  "cries-rosa": cries("rosa"),
  "cries-rascasse": cries("rascasse"),
  "cries-noel": cries(
    "noel",
    "[in pain] Ho! Ow! ... [grunts in pain] Oof! ... [yelps] Ouh! ... [screams, falling] Ho ho nooooo!",
  ),
  "cries-alba": cries(
    "alba",
    "[in pain] Argh! ... [grunts in pain] Ugh! ... [angry yelp] Hah! ... [screams, falling] Aaaaah!",
  ),
  "cries-anselme": cries(
    "anselme",
    "[in pain, dignified] Oh! ... [grunts in pain] Ouf! ... [yelps] I say! ... [screams, falling] Oooooh!",
  ),
  "cries-johnny": cries(
    "johnny",
    "[in pain] Whoa! ... [grunts in pain] Ugh! ... [yelps] Ow, man! ... [screams, falling] Waaaaah!",
  ),
  "cries-lady": cries(
    "lady",
    "[in pain, dignified] Oh! ... [grunts in pain] Ouch! ... [indignant yelp] Ah! ... [screams, falling] Aaaaah!",
  ),
  "cries-lad": cries(
    "lad",
    "[in pain] Ow! ... [grunts in pain] Agh! ... [yelps] Hey, ow! ... [screams, falling] Waaaaah!",
  ),
  "cries-lass": cries(
    "lass",
    "[in pain] Ow! ... [grunts in pain] Ugh! ... [yelps] Eek! ... [screams, falling] Aaaaah!",
  ),
  shot: {
    effect: "Single punchy old west revolver gunshot, close, dry, arcade game",
    seconds: 1,
  },
  flintlock: {
    effect:
      "Single antique flintlock pistol shot: tiny flint snap, then a sharp dry black powder bang with a soft smoky puff, close, arcade game",
    seconds: 1.5,
  },
  musket: {
    effect:
      "Single old musket shot: one big round deep black powder boom, instant attack, heavy low body, short open-air tail, close, arcade game",
    seconds: 2,
  },
  blunderbuss: {
    effect:
      "Single blunderbuss blast: huge wide dirty black powder boom from a brass bell barrel, scrap metal and pebbles spraying out, close, arcade game",
    seconds: 2,
  },
  reload: {
    effect:
      "Revolver reload: cylinder clicks open, brass casings drop, cylinder snaps shut, close and dry",
    seconds: 1.5,
  },
  "bonk-1": {
    effect:
      "Loud cartoon bonk: a wooden mallet hits a coconut, one hollow knock, close-up, comedic",
    seconds: 1,
  },
  "bonk-2": {
    effect:
      "Loud cartoon frying pan hitting a head, one metallic clang with short ring, slapstick comedy",
    seconds: 1,
  },
  "bonk-3": {
    effect:
      "Loud comedic head hit: deep hollow wood block knock with a tiny spring wobble, slapstick",
    seconds: 1,
  },
};

const request = ({ voice, text, effect, seconds }) =>
  voice
    ? [
        `/text-to-speech/${VOICES[voice]}`,
        {
          text,
          model_id: "eleven_v4",
          voice_settings: { stability: 0.3, similarity_boost: 0.8 },
        },
      ]
    : [
        "/sound-generation",
        {
          text: effect,
          model_id: "eleven_text_to_sound_v3",
          duration_seconds: seconds,
          prompt_influence: 0.6,
        },
      ];

const fileOf = (name) => new URL(`${name}.mp3`, OUT);
const wanted = process.argv.slice(2);
if (wanted.length === 0) {
  const missing = Object.keys(SOUNDS).filter((n) => !existsSync(fileOf(n)));
  console.log(`À fabriquer : ${missing.join(", ") || "rien"}`);
}
for (const name of wanted) {
  if (!SOUNDS[name]) {
    throw new Error(`Son inconnu : ${name}`);
  }
  if (existsSync(fileOf(name))) {
    console.log(`${name} : déjà là`);
    continue;
  }
  const [path, body] = request(SOUNDS[name]);
  const answer = await fetch(`${API}${path}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: {
      "xi-api-key": process.env.ELEVENLABS_API_KEY,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!answer.ok) {
    throw new Error(`${name} : ${answer.status} ${await answer.text()}`);
  }
  await writeFile(fileOf(name), Buffer.from(await answer.arrayBuffer()));
  const cost = answer.headers.get("character-cost");
  console.log(`${name} : fait (${cost ?? "?"} crédits)`);
}
