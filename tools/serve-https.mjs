// Le build de production servi en https sur le réseau local (essais sur téléphone : WebGPU
// demande https ailleurs que sur localhost). Certificat auto-signé créé une fois dans
// tmp/ (openssl) ; Safari l'accepte après « Afficher les détails » → « visiter ce site ».
//
//   npx ng build && node tools/serve-https.mjs [dossier] [port]
//
// Par défaut : dist/mobile-arcade-fps, port 4443. Ctrl+C pour arrêter.
//
// Avec --retours, il reçoit aussi les captures commentées prises en balade (Réglages,
// Debug) : une image et sa fiche .json dans tmp/retours/, annoncées ici.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import https from "node:https";
import os from "node:os";
import path from "node:path";

const args = process.argv.slice(2);
const listens = args.includes("--retours");
const [folder, chosen] = args.filter((arg) => !arg.startsWith("--"));
const root = path.resolve(folder ?? "dist/mobile-arcade-fps");
const port = Number(chosen ?? 4443);
const desk = path.resolve("tmp/retours");
/** Une image d'écran, avec de la marge (octets) */
const HEAVY = 20e6;
const apk = path.resolve("dist/fps-arcade.apk");
const certDir = path.resolve("tmp/https");
const cert = path.join(certDir, "cert.pem");
const key = path.join(certDir, "key.pem");

if (!fs.existsSync(path.join(root, "index.html"))) {
  console.error(`Pas de build dans ${root} : lancer d'abord « npx ng build ».`);
  process.exit(1);
}
if (!fs.existsSync(cert) || !fs.existsSync(key)) {
  fs.mkdirSync(certDir, { recursive: true });
  execFileSync("openssl", [
    "req",
    "-x509",
    "-newkey",
    "rsa:2048",
    "-nodes",
    "-days",
    "365",
    "-subj",
    "/CN=mobile-arcade-fps",
    "-keyout",
    key,
    "-out",
    cert,
  ]);
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".glb": "model/gltf-binary",
  ".bin": "application/octet-stream",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

const reply = (res, code, body) =>
  res
    .writeHead(code, {
      "content-type": "application/json",
      "cache-control": "no-store",
    })
    .end(JSON.stringify(body));

/** Range une capture et sa fiche ; les noms viennent d'ici, jamais du navigateur */
function keep(text) {
  const { image, ...note } = JSON.parse(text);
  const [, code] = /^data:image\/jpeg;base64,([\w+/=]+)$/.exec(image) ?? [];
  if (!code || typeof note.comment !== "string") {
    throw new Error("retour illisible");
  }
  fs.mkdirSync(desk, { recursive: true });
  const name = new Date().toISOString().replace(/[:.]/g, "-");
  const file = path.join(desk, name);
  fs.writeFileSync(`${file}.jpg`, Buffer.from(code, "base64"));
  fs.writeFileSync(`${file}.json`, JSON.stringify(note, null, 2));
  console.log(`RETOUR ${file}.json`);
}

function receive(req, res) {
  if (req.method !== "POST") {
    reply(res, 200, { retours: true });
    return;
  }
  // (une autre page ne peut pas écrire ici : ce type demande l'accord du serveur)
  if (req.headers["content-type"] !== "application/json") {
    reply(res, 415, {});
    return;
  }
  const parts = [];
  let size = 0;
  req.on("data", (part) => {
    size += part.length;
    if (size > HEAVY) {
      reply(res, 413, {});
      req.destroy();
      return;
    }
    parts.push(part);
  });
  req.on("end", () => {
    try {
      keep(Buffer.concat(parts).toString("utf8"));
      reply(res, 200, { retours: true });
    } catch (error) {
      console.error(String(error));
      reply(res, 400, {});
    }
  });
}

const server = https.createServer(
  { cert: fs.readFileSync(cert), key: fs.readFileSync(key) },
  (req, res) => {
    const url = new URL(req.url ?? "/", "https://localhost");
    if (listens && url.pathname === "/retours") {
      receive(req, res);
      return;
    }
    // L'app Android, si elle a été construite (npm run apk)
    if (url.pathname === "/fps-arcade.apk" && fs.existsSync(apk)) {
      res.writeHead(200, {
        "content-type": "application/vnd.android.package-archive",
        "content-length": fs.statSync(apk).size,
        "cache-control": "no-store",
      });
      fs.createReadStream(apk).pipe(res);
      return;
    }
    let file = path.join(root, decodeURIComponent(url.pathname));
    if (!file.startsWith(root)) {
      res.writeHead(403).end();
      return;
    }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      file = path.join(root, "index.html");
    }
    res.writeHead(200, {
      "content-type": TYPES[path.extname(file)] ?? "application/octet-stream",
      "cache-control": "no-cache",
    });
    fs.createReadStream(file).pipe(res);
  },
);

server.listen(port, "0.0.0.0", () => {
  const addresses = Object.values(os.networkInterfaces())
    .flat()
    .filter((a) => a && a.family === "IPv4" && !a.internal)
    .map((a) => `https://${a.address}:${port}/`);
  console.log(`Build servi depuis ${root}`);
  for (const address of addresses) {
    console.log(`  ${address}`);
    if (fs.existsSync(apk)) {
      console.log(`  ${address}fps-arcade.apk`);
    }
  }
});
