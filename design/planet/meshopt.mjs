/** node meshopt.mjs fichier.glb : range autrement les sommets d'un .glb deja quantifie (EXT_meshopt_compression) : trois a quatre fois plus petit. Le jeu le lit avec MeshoptDecoder (three). */
import { readFileSync, writeFileSync } from "node:fs";
import { MeshoptEncoder } from "meshoptimizer";
await MeshoptEncoder.ready;
const file = process.argv[2]; const b = readFileSync(file); const n = b.readUInt32LE(12); const j = JSON.parse(b.subarray(20, 20 + n)); const bin = b.subarray(28 + n);
const old = j.bufferViews, views = [], chunks = []; let size = 0, loose = 0;
const push = (d) => { const at = size; chunks.push(d, Buffer.alloc((4 - (d.length % 4)) % 4)); size += d.length + ((4 - (d.length % 4)) % 4); return at; };
const read = (i) => bin.subarray(old[i].byteOffset, old[i].byteOffset + old[i].byteLength);
const packed = (d, count, stride, mode, more) => { const e = Buffer.from(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(d), count, stride, mode)); const byteOffset = push(e); views.push({ buffer: 1, byteOffset: loose, byteLength: d.length, ...more, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset, byteLength: e.length, byteStride: stride, count, mode } } }); loose += d.length + ((4 - (d.length % 4)) % 4); return views.length - 1; };
for (const m of j.meshes) for (const p of m.primitives) {
  const ia = j.accessors[p.indices]; const raw = Buffer.from(read(ia.bufferView)); const small = ia.componentType === 5123;
  const ix = Uint32Array.from({ length: ia.count }, (_, k) => (small ? raw.readUInt16LE(k * 2) : raw.readUInt32LE(k * 4)));
  const [remap, unique] = MeshoptEncoder.reorderMesh(ix, true, true);   // (ix change sur place)
  for (const i of Object.values(p.attributes)) { const a = j.accessors[i], s = old[a.bufferView].byteStride, d = read(a.bufferView), out = Buffer.alloc(unique * s); for (let k = 0; k < a.count; k++) if (remap[k] !== 0xffffffff) d.copy(out, remap[k] * s, k * s, k * s + s); a.count = unique; a.bufferView = packed(out, unique, s, "ATTRIBUTES", { byteStride: s, target: 34962 }); }
  const out = Buffer.alloc(ia.count * (small ? 2 : 4)); ix.forEach((v, k) => (small ? out.writeUInt16LE(v, k * 2) : out.writeUInt32LE(v, k * 4))); ia.bufferView = packed(out, ia.count, small ? 2 : 4, "TRIANGLES", { target: 34963 });
}
for (const im of j.images) { const d = read(im.bufferView); views.push({ buffer: 0, byteOffset: push(d), byteLength: d.length }); im.bufferView = views.length - 1; }
j.bufferViews = views; j.buffers = [{ byteLength: size }, { byteLength: loose, extensions: { EXT_meshopt_compression: { fallback: true } } }];
for (const k of ["extensionsUsed", "extensionsRequired"]) j[k] = [...new Set([...j[k], "EXT_meshopt_compression"])].sort();
let h = Buffer.from(JSON.stringify(j)); h = Buffer.concat([h, Buffer.alloc((4 - (h.length % 4)) % 4, 32)]); const head = Buffer.alloc(20); head.write("glTF"); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + h.length + size, 8); head.writeUInt32LE(h.length, 12); head.write("JSON", 16); const mid = Buffer.alloc(8); mid.writeUInt32LE(size, 0); mid.write("BIN\0", 4, "latin1");
writeFileSync(file, Buffer.concat([head, h, mid, ...chunks]));
console.log(`${file} : ${Math.round(b.length / 1024)} Ko -> ${Math.round((28 + h.length + size) / 1024)} Ko`);
