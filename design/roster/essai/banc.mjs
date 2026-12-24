/** Sert la page du banc et la pilote dans un Chromium sans fenêtre : commun à planches.mjs et vignettes.mjs */
import { spawn } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const here = dirname(fileURLToPath(import.meta.url));

/** use({ run, send }) : `run` évalue une expression dans la page (WEBGL=1 : sans WebGPU) */
export async function ouvrir(body, use) {
  const server = await createServer({
    root: here,
    configFile: false,
    define: { __RACINE__: JSON.stringify(resolve(here, "../../..")), __PIECES__: JSON.stringify(process.env.PIECES ?? "") },
    logLevel: "error",
    cacheDir: join(tmpdir(), `essai-createur-vite-${body}${process.env.PORT ?? ""}`),
    server: { port: Number(process.env.PORT ?? (body === "femme" ? 5199 : 5198)), host: "127.0.0.1", fs: { allow: [resolve(here, "../../.."), ...(process.env.PIECES ? [process.env.PIECES] : [])] } },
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
    await send("Page.navigate", { url: `http://127.0.0.1:${port}/?corps=${body}${process.env.WEBGL ? "&rendu=webgl2" : ""}` });
    for (let i = 0; !(await run("!!(window.essai || window.rate)")); i++) {
      if (i > 150) throw new Error("La page ne démarre pas");
      await new Promise((done) => setTimeout(done, 200));
    }
    if (await run("window.rate ?? ''")) throw new Error(await run("window.rate"));
    console.log("moteur", await run("essai.api"));
    await use({ run, send });
  } finally {
    chrome.kill();
    await server.close();
    await new Promise((done) => setTimeout(done, 300));
    rmSync(profile, { recursive: true, force: true });
  }
}
