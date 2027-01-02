/**
 * Met les voitures de design/vehicles dans les kits de l'éditeur (src/assets/kit/), à la
 * place des anciennes. Neuves seulement : en jeu, elles se dessinent à part (render/cars-view.ts).
 *
 *     node tools/kit-cars.mjs
 *     node tools/decor-shapes.mjs
 *
 * À relancer après design/vehicles/export.py, et après ruelle.py, tokyo.py ou villa.py, qui
 * refont leur kit sans elles.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import { CARS, faced } from "./car-shapes.mjs";

const SHEET = 1024;
const KITS = { alley: "ALLEY", karaoke: "KARAOKE", manor: "MANOR" };

const open = (path) => {
  const file = readFileSync(path);
  const long = file.readUInt32LE(12);
  const gltf = JSON.parse(file.subarray(20, 20 + long));
  return { gltf, body: file.subarray(28 + long) };
};
const padded = (data, fill = 0) =>
  Buffer.concat([data, Buffer.alloc(-data.length & 3, fill)]);

/** Une matière blanche de la planche : la teinte de chaque point fait le reste */
async function whiteOf(era) {
  const { outputFiles } = await build({
    entryPoints: [`src/app/craft/cells-${era}.ts`],
    ...{ bundle: true, write: false, format: "esm", platform: "node" },
  });
  const code = Buffer.from(outputFiles[0].text).toString("base64");
  const cells = await import(`data:text/javascript;base64,${code}`);
  const [x, y] = cells[`CELLS_${KITS[era]}`].white;
  const high = cells[`HIGH_${KITS[era]}`];
  return [(x + 32.5) / SHEET, (y + 32.5) / high];
}

/** Le maillage neuf, dans le repère de la pièce : places, normales, teintes, triangles */
function bodyOf(model, nose) {
  const { gltf, body } = open(`src/assets/vehicles/${model}.glb`);
  const { primitives } = gltf.meshes.find(({ name }) => name === "neuf");
  const [{ attributes, indices }] = primitives;
  const view = (at) => gltf.bufferViews[gltf.accessors[at].bufferView];
  const { count } = gltf.accessors[attributes.POSITION];
  const at = (name, i, k, size) => {
    const { byteOffset, byteStride } = view(attributes[name]);
    return byteOffset + i * byteStride + k * size;
  };
  const places = Buffer.alloc(count * 12);
  const normals = Buffer.alloc(count * 4);
  const tints = Buffer.alloc(count * 4, 255);
  const [min, max] = [Array(3).fill(Infinity), Array(3).fill(-Infinity)];
  for (let i = 0; i < count; i++) {
    const [x, y, z] = [0, 1, 2].map(
      (k) => body.readInt16LE(at("POSITION", i, k, 2)) / 4096,
    );
    const [u, v, w] = [0, 1, 2].map((k) =>
      body.readInt8(at("NORMAL", i, k, 1)),
    );
    const [px, pz] = faced(nose, x, z);
    const [nx, nz] = faced(nose, u, w);
    [px, y, pz].forEach((value, k) => {
      const kept = Math.fround(value);
      places.writeFloatLE(kept, 12 * i + 4 * k);
      min[k] = Math.min(min[k], kept);
      max[k] = Math.max(max[k], kept);
    });
    [nx, v, nz].forEach((value, k) => normals.writeInt8(value, 4 * i + k));
    for (let k = 0; k < 3; k++) {
      const tint = body.readUInt8(at("COLOR_0", i, k, 1)) / 255;
      // (les kits rangent leurs teintes en lumière, pas en couleur d'écran)
      tints.writeUInt8(Math.round(255 * tint ** 2.2), 4 * i + k);
    }
  }
  const { byteOffset } = view(indices);
  const corners = gltf.accessors[indices].count;
  const index = body.subarray(byteOffset, byteOffset + corners * 2);
  return { count, places, normals, tints, index, corners, min, max };
}

for (const era of Object.keys(KITS)) {
  const path = `src/assets/kit/${era}.glb`;
  const { gltf, body } = open(path);
  const own = Object.entries(CARS).filter(([id]) => id.startsWith(`${era}/`));
  const [buffers, views, accessors] = [[], [], []];
  let size = 0;
  const put = (data, target, byteStride, more) => {
    const view = { buffer: 0, byteOffset: size, byteLength: data.length };
    views.push({ ...view, ...(byteStride ? { byteStride } : {}), target });
    const full = padded(data);
    buffers.push(full);
    size += full.length;
    accessors.push({ bufferView: views.length - 1, ...more });
    return accessors.length - 1;
  };
  // Ce qui n'est pas une voiture reste tel quel, sans les données de ce qui part
  const moved = new Map();
  const keep = (at) => {
    if (!moved.has(at)) {
      const { bufferView, ...more } = gltf.accessors[at];
      const {
        byteOffset = 0,
        byteLength,
        byteStride,
        target,
      } = gltf.bufferViews[bufferView];
      const data = body.subarray(byteOffset, byteOffset + byteLength);
      moved.set(at, put(data, target, byteStride, more));
    }
    return moved.get(at);
  };
  const names = new Set(own.map(([id]) => id));
  const kept = gltf.nodes.filter(({ name }) => !names.has(name));
  const meshes = kept.map(({ mesh }) => {
    const { primitives, ...more } = gltf.meshes[mesh];
    return {
      ...more,
      primitives: primitives.map(({ attributes, indices, ...rest }) => ({
        ...rest,
        attributes: Object.fromEntries(
          Object.entries(attributes).map(([name, at]) => [name, keep(at)]),
        ),
        indices: keep(indices),
      })),
    };
  });
  const nodes = kept.map((node, mesh) => ({ ...node, mesh }));
  const [u, v] = await whiteOf(era);
  const material = gltf.materials.findIndex(({ name }) => name === "planche");
  for (const [name, [model, nose]] of own) {
    const made = bodyOf(model, nose);
    const { count, min, max } = made;
    const uvs = Buffer.alloc(count * 4);
    for (let i = 0; i < count; i++) {
      uvs.writeUInt16LE(Math.round(u * 65535), 4 * i);
      uvs.writeUInt16LE(Math.round(v * 65535), 4 * i + 2);
    }
    const points = (data, stride, more) =>
      put(data, 34962, stride, { count, ...more });
    const unit = { normalized: true };
    const attributes = {
      POSITION: points(made.places, 12, {
        ...{ componentType: 5126, type: "VEC3", min, max },
      }),
      NORMAL: points(made.normals, 4, {
        ...{ componentType: 5120, type: "VEC3", ...unit },
      }),
      TEXCOORD_0: points(uvs, 4, {
        ...{ componentType: 5123, type: "VEC2", ...unit },
      }),
      COLOR_0: points(made.tints, 4, {
        ...{ componentType: 5121, type: "VEC4", ...unit },
      }),
    };
    const indices = put(made.index, 34963, 0, {
      ...{ componentType: 5123, count: made.corners, type: "SCALAR" },
    });
    nodes.push({ name, mesh: meshes.length });
    meshes.push({ name, primitives: [{ attributes, indices, material }] });
  }
  const scenes = [{ ...gltf.scenes[0], nodes: nodes.map((_, k) => k) }];
  const json = {
    ...{ ...gltf, scenes, nodes, meshes, accessors, bufferViews: views },
    buffers: [{ byteLength: size }],
  };
  const text = padded(Buffer.from(JSON.stringify(json)), 32);
  const head = Buffer.alloc(20);
  head.write("glTF", 0);
  [2, 28 + text.length + size, text.length].forEach((n, k) =>
    head.writeUInt32LE(n, 4 + 4 * k),
  );
  head.write("JSON", 16);
  const mid = Buffer.alloc(8);
  mid.writeUInt32LE(size, 0);
  mid.write("BIN\0", 4);
  writeFileSync(path, Buffer.concat([head, text, mid, ...buffers]));
  console.log(path, own.length, "voitures,", Math.round(size / 1024), "Ko");
}
