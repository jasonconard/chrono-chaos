// Dessine l'icône du jeu (un viseur) : les PNG de la PWA et de l'app Android, sans
// dépendance.
//   npm run icons
import fs from "node:fs";
import zlib from "node:zlib";

const INK = [42, 16, 22];
const RED = [200, 40, 28];
const CREAM = [255, 241, 214];
const out = new URL("../src/assets/icons/", import.meta.url);

/** Couleur au point (x, y), centré, bord de l'image à ±1 */
function color(x, y, k) {
  const X = x / k;
  const Y = y / k;
  const r = Math.hypot(X, Y);
  const bar =
    (Math.abs(X) < 0.07 && Math.abs(Y) > 0.3 && Math.abs(Y) < 0.86) ||
    (Math.abs(Y) < 0.07 && Math.abs(X) > 0.3 && Math.abs(X) < 0.86);
  if (bar || Math.abs(r - 0.6) < 0.08) return CREAM;
  if (r < 0.15) return CREAM;
  return r < 0.52 ? RED : INK;
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const size = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(body));
  return Buffer.concat([size, body, crc]);
}

function png(size, k) {
  const S = 4;
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const sum = [0, 0, 0];
      for (let s = 0; s < S * S; s++) {
        const x = ((i + ((s % S) + 0.5) / S) / size) * 2 - 1;
        const y = ((j + (Math.floor(s / S) + 0.5) / S) / size) * 2 - 1;
        color(x, y, k).forEach((c, n) => (sum[n] += c));
      }
      sum.forEach((c, n) => {
        raw[j * (size * 3 + 1) + 1 + i * 3 + n] = Math.round(c / (S * S));
      });
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", head),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

fs.mkdirSync(out, { recursive: true });
for (const size of [192, 512]) {
  fs.writeFileSync(new URL(`icon-${size}.png`, out), png(size, 0.95));
  // (masquable : tout le dessin dans le cercle sûr, 80 % de l'image)
  fs.writeFileSync(new URL(`maskable-${size}.png`, out), png(size, 0.72));
}
fs.writeFileSync(new URL("apple-touch-icon.png", out), png(180, 0.82));

// Android : une icône simple, et le premier plan de l'icône adaptative (108 dp, dont
// seuls les 66 du milieu sont toujours visibles)
const res = new URL("../android/app/src/main/res/", import.meta.url);
const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [name, k] of Object.entries(DENSITIES)) {
  const file = (icon) => new URL(`mipmap-${name}/${icon}.png`, res);
  fs.writeFileSync(file("ic_launcher"), png(48 * k, 0.95));
  fs.writeFileSync(file("ic_launcher_round"), png(48 * k, 0.78));
  fs.writeFileSync(file("ic_launcher_foreground"), png(108 * k, 0.56));
}
