/**
 * Banc d'essai du créateur : sert cette page, la pilote dans un Chromium sans fenêtre
 * et enregistre les planches.
 *   node design/roster/essai/planches.mjs <corps> <dossier> [planche ...]
 */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const here = dirname(fileURLToPath(import.meta.url));
const [body = "femme", folder = ".", ...wanted] = process.argv.slice(2);
const out = resolve(folder);
mkdirSync(out, { recursive: true });

const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
const close = (label, extra) =>
  ALL.map((design) => ({ design, label: `${label} ${design + 1}`, ...extra }));
const SHEETS = {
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
  chapeaux: [
    ["crantee", "carre", "chignon"].flatMap((hair) =>
      [20, 100, 200].map((turn) => ({ hat: hair, turn, bone: "head", up: 0.12, tall: 0.5, label: `béret sur ${hair}` })),
    ), 3, 480, 420],
  // la jupe de l'essai à côté de celle, d'origine, de Victoria
  jupes: [["Low", "Sneak", "Slide", "Tuck", "Run"].flatMap((clip) => [
    { design: 5, clip, turn: 50, label: `essai, ${clip}` },
    { design: 5, cast: resolve(here, "../../../src/assets/cast/victoria.glb"), clip, turn: 50, label: `Victoria du jeu, ${clip}` },
  ]), 5, 380, 420],
  menton: [[2, 5].map((design) => ({ design, bone: "head", up: 0.0, tall: 0.2, turn: 0, label: "menton" })), 2, 600, 500],
  taches: [[0, 1].map((design) => ({ design, stain: true, turn: 10, label: "taches (stains.ts)" })), 2, 400, 700],
};

const server = await createServer({
  root: here,
  configFile: false,
  define: { __RACINE__: JSON.stringify(resolve(here, "../../..")) },
  logLevel: "error",
  cacheDir: join(tmpdir(), `essai-createur-vite-${body}`),
  server: { port: body === "femme" ? 5199 : 5198, host: "127.0.0.1", fs: { allow: [resolve(here, "../../..")] } },
});
await server.listen();
const { port } = server.httpServer.address();

const cache = join(homedir(), "Library/Caches/ms-playwright");
const shell = readdirSync(cache).filter((name) => name.startsWith("chromium_headless_shell")).sort().pop();
const folderOf = join(cache, shell, readdirSync(join(cache, shell)).find((name) => name.startsWith("chrome")));
const profile = mkdtempSync(join(tmpdir(), "essai-chrome-"));
const chrome = spawn(join(folderOf, "chrome-headless-shell"), [
  "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--enable-unsafe-webgpu", "--enable-gpu", "--use-angle=metal", "about:blank",
]);
try {
  const address = await new Promise((done, fail) => {
    let text = "";
    chrome.stderr.on("data", (data) => {
      text += data;
      const found = /ws:\/\/[^\s]+/.exec(text);
      if (found) done(found[0]);
    });
    chrome.on("exit", () => fail(new Error(text)));
  });
  const root = `http://${new URL(address).host}`;
  const [page] = await (await fetch(`${root}/json/list`)).json();
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((done) => socket.addEventListener("open", done));
  let count = 0;
  const waiting = new Map();
  socket.addEventListener("message", ({ data }) => {
    const { id, method, params, result } = JSON.parse(data);
    waiting.get(id)?.(result);
    if (method === "Runtime.exceptionThrown") console.error("PAGE", params.exceptionDetails.exception?.description);
    if (method === "Runtime.consoleAPICalled" && params.type !== "debug") console.error("PAGE", ...params.args.map((a) => a.value ?? a.description));
  });
  const send = (method, params = {}) =>
    new Promise((done) => {
      waiting.set(++count, done);
      socket.send(JSON.stringify({ id: count, method, params }));
    });
  const run = async (expression) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Page.navigate", { url: `http://127.0.0.1:${port}/?corps=${body}` });
  for (let i = 0; !(await run("!!(window.essai || window.rate)")); i++) {
    if (i > 150) throw new Error("La page ne démarre pas");
    await new Promise((done) => setTimeout(done, 200));
  }
  if (await run("window.rate ?? ''")) throw new Error(await run("window.rate"));
  console.log("moteur", await run("essai.api"));
  const save = (name, url) => writeFileSync(join(out, `${name}.png`), Buffer.from(url.split(",")[1], "base64"));
  for (const [name, [shots, columns, width, height]] of Object.entries(SHEETS)) {
    if (wanted.length && !wanted.includes(name)) continue;
    // (« hat » : la première combinaison à béret, avec une autre coiffure)
    save(name, await run(`(async () => {
      const { COMBOS } = essai;
      const shots = ${JSON.stringify(shots)}.map((shot) => shot.hat
        ? { ...shot, design: { ...COMBOS[1], pieces: { ...COMBOS[1].pieces, coiffure: "coiffure-" + shot.hat }, colors: { ...COMBOS[1].colors, cheveux: "#a8623a" } } }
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
} finally {
  chrome.kill();
  await server.close();
  await new Promise((done) => setTimeout(done, 300));
  rmSync(profile, { recursive: true, force: true });
}
