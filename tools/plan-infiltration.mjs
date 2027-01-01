/**
 * Le trajet du défi d'infiltration, sur le plan de Karaoké-chō :
 *   node tools/plan-infiltration.mjs   (écrit docs/images/plan-infiltration.svg)
 */
import { build } from "esbuild";
import { writeFileSync } from "node:fs";

const { outputFiles } = await build({
  ...{ entryPoints: ["src/app/sim/karaoke.ts"], bundle: true, write: false },
  ...{ format: "esm", platform: "node" },
});
const code = Buffer.from(outputFiles[0].text).toString("base64");
const { KARAOKE: room } = await import(`data:text/javascript;base64,${code}`);

const [FLOOR, WALL, LOW, VOID, ROAD] = [
  ...["#1d4560", "#5f7f96", "#33617d", "#081826", "#16364c"],
];
const [ME, GUARD, SHUT, EYE] = ["#35e0ff", "#ff7a4a", "#8fa3b5", "#ffd42a"];
const TEXT = "#eafaff";

const lists = (texts) =>
  texts
    .flatMap((text) => text.split(" "))
    .map((one) => one.split(",").map(Number));
/** Un chemin : « x,z x,z … », en mètres */
const way = (...texts) => lists(texts);
/** Des fermetures : « x,z,x,z », d'un bord à l'autre */
const gates = (...texts) => lists(texts);

/** Chaque étage : sa place dans l'image, la zone montrée, et ce qui s'y passe */
const VIEWS = [
  {
    ...{ title: "Dans la rue", floor: 0, at: [24, 56], scale: 15 },
    zone: [-29, -23, 29, 23],
    names: [
      ["Ruelle nord", -17.6, -19],
      ["Salle de jeux", -13, -12],
      ["Restaurants", 6.6, -10.6],
      ["Cour", 25.4, -16.4],
      ["Avenue", -23.4, -0.6],
      ["Supérette", -6, 11.4],
      ["Accueil", 13.6, 6.8],
      ["Bains", 13.6, 17.4],
      ["Ruelle sud", 9, 20.8],
    ],
    route: way(
      "-21.8,-20.2 -12.5,-21 -6.6,-21 -5.8,-19.5 -2.4,-19.4 -2.4,-4.4 0.6,0 6.8,0",
      "12.8,3.6 16.5,3.8 16.5,7.4 18.4,9.4 18.4,14.8 10.2,14.8 10.2,10.8 8.6,9.2",
      "5.2,9.2 5.2,14.4",
    ),
    detour: way(
      "-2.4,-19.4 -2.4,-20.9 12,-20.6 20.8,-17 20.8,-4 18.4,-0.4 16.5,3.8",
    ),
    rounds: [
      [1, ...way("-16,-20.9 -6.8,-20.9")],
      [2, ...way("-9.4,-3.9 10.4,-3.9 10.4,0.3 -9.4,0.3")],
      [3, ...way("18.6,4.1 -1.6,4.1 -1.6,-0.4 18.6,-0.4")],
      [5, ...way("17.6,13.2 11.6,13.2 11.6,16.6 17.6,16.6")],
    ],
    posts: [[4, 13.5, 10.2, -90]],
    // (la cour, d'un bout à l'autre ; le bas de l'escalier)
    eyes: [
      [21.9, -12, -110],
      [21.9, -12, 112],
      [4.5, 6.4, 34],
    ],
    shut: gates(
      // (la salle de jeux et les restaurants, venelle et escaliers de secours compris)
      "-22.9,-10,-20.6,-10 -20.4,-9.4,-20.4,-7.8 -16.6,-18.4,-15,-18.4",
      "-17.4,-5.2,-15.6,-5.2 -10.6,-5.2,-8.6,-5.2 -4.2,-9.8,-4.2,-8.2",
      "-7.1,-20.1,-7.1,-18.6 -1.7,-20.1,-1.7,-18.6 -0.8,-17.6,-0.8,-16",
      "-19.8,-5.2,-18,-5.2 -15,-5.2,-12.6,-5.2 3,-5.2,6.4,-5.2 12.1,-9,14.4,-9 6.6,-18.4,8.2,-18.4 11.8,-11.6,11.8,-10 7.4,-5.2,9.4,-5.2 0.4,-5.2,2.2,-5.2",
      // (la supérette reste ouverte, sauf derrière et vers les étages)
      "-14.4,13.6,-12.1,13.6 -22,13.6,-19.5,13.6 -8.2,18.4,-6.6,18.4 -1,15.1,0.6,15.1 1,18.2,4,18.2",
      // (l'hôtel : une seule entrée, et une grille en travers de l'accueil)
      "8.6,5.2,10.6,5.2 4.2,8.2,4.2,9.8 11.4,5.4,11.4,11.8 15,18.4,16.6,18.4",
      "20.6,13.6,22.9,13.6",
    ),
    marks: [["DÉPART", -21.8, -20.2]],
  },
  {
    ...{ title: "Premier étage : les cabines", floor: 3.4 },
    ...{ at: [936, 56], scale: 22, zone: [2, 4, 24, 21] },
    names: [["Accroupi", 16.8, 14]],
    route: way(
      "5.2,14.8 5.2,16.6 9.2,16.6 9.2,11.3 14.2,11.3 14.2,16.6 12.6,16.8",
      "12.6,19.2 17.6,19.2",
    ),
    rounds: [[6, ...way("18.8,11.3 18.8,6.6 9.4,6.6 9.4,11.3")]],
    posts: [],
    eyes: [],
    shut: gates(
      "10.1,14.9,10.1,18 18.3,14.9,18.3,18 6.4,15.1,8,15.1 4.2,16,4.2,17.6",
    ),
    marks: [],
  },
  {
    ...{ title: "Deuxième étage : le bureau du patron", floor: 6.8 },
    ...{ at: [936, 474], scale: 22, zone: [2, 4, 24, 21] },
    names: [["Bureau", 14.4, 15.4]],
    route: way("19,19.2 19,17 17.4,15.4 17.4,12.4 18.6,12"),
    rounds: [[7, ...way("16.4,14.2 10,14.2 10,7 18.6,7 18.6,10.2")]],
    posts: [],
    eyes: [[20, 13.2, 180]],
    shut: gates("6.4,10.3,8,10.3"),
    marks: [["COFFRE", 19.5, 11.9]],
  },
];

const out = [];
const n = (value) => value.toFixed(1);
const write = (x, y, text, size, fill, more = "") =>
  out.push(
    `<text x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${fill}" ${more}>${text}</text>`,
  );
const HALO = `stroke="#04101c" stroke-width="4" paint-order="stroke"`;
const MIDDLE = `text-anchor="middle" font-weight="bold"`;

VIEWS.forEach((view, index) => {
  const { floor, scale, zone } = view;
  const [x0, z0, x1, z1] = zone;
  const [left, top] = view.at;
  const at = (x, z) => [left + (x - x0) * scale, top + (z - z0) * scale];
  const [wide, high] = [(x1 - x0) * scale, (z1 - z0) * scale];
  write(left, top - 14, view.title, 20, TEXT, `font-weight="bold"`);
  out.push(
    `<clipPath id="v${index}"><rect x="${left}" y="${top}" width="${wide}" height="${high}"/></clipPath><g clip-path="url(#v${index})">`,
    `<rect x="${left}" y="${top}" width="${wide}" height="${high}" fill="${floor ? VOID : FLOOR}"/>`,
  );
  const box = (fill, { min, max }) => {
    const [x, y] = at(min[0], min[2]);
    const [w, h] = [(max[0] - min[0]) * scale, (max[2] - min[2]) * scale];
    out.push(
      `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"/>`,
    );
  };
  const solid = room.blocks.filter(({ edge }) => !edge);
  const draw = (fill, keep) => solid.filter(keep).forEach((b) => box(fill, b));
  const over = ({ min, max }, y) => min[1] < y && max[1] > y;
  if (floor) {
    draw(FLOOR, ({ max, rise }) => !rise && Math.abs(max[1] - floor) < 0.3);
  } else {
    box(ROAD, { min: [-29, 0, -3], max: [29, 0, 3] });
  }
  draw(LOW, (b) => !b.rise && !b.open && over(b, floor + 0.5));
  draw(WALL, (b) => !b.rise && !b.open && over(b, floor + 1.6));
  // (les marches : des traits, dans le sens de la montée)
  draw(LOW, ({ rise, min }) => rise && Math.abs(min[1] - floor) < 1.8);

  const path = (points, more) =>
    out.push(
      `<path d="M${points.map(([x, z]) => at(x, z).map(n).join(" ")).join("L")}" fill="none" stroke-linejoin="round" stroke-linecap="round" ${more}/>`,
    );
  const cone = ([x, z], angle, reach, wideness, fill) => {
    const [cx, cy] = at(x, z);
    const [a, b] = [angle - wideness / 2, angle + wideness / 2].map(
      (d) => (d * Math.PI) / 180,
    );
    const r = reach * scale;
    out.push(
      `<path d="M${n(cx)} ${n(cy)}L${n(cx + r * Math.cos(a))} ${n(cy + r * Math.sin(a))}A${n(r)} ${n(r)} 0 0 1 ${n(cx + r * Math.cos(b))} ${n(cy + r * Math.sin(b))}Z" fill="${fill}" opacity=".32"/>`,
    );
  };
  for (const [x, z, angle] of view.eyes) {
    cone([x, z], angle, 6, 50, EYE);
  }
  for (const [, ...round] of view.rounds) {
    const loop = round.length > 2 ? [...round, round[0]] : round;
    path(loop, `stroke="${GUARD}" stroke-width="2.5" stroke-dasharray="3 7"`);
  }
  if (view.detour) {
    path(
      view.detour,
      `stroke="${ME}" stroke-width="3" stroke-dasharray="12 9" opacity=".75"`,
    );
  }
  path(view.route, `stroke="#04101c" stroke-width="8" opacity=".6"`);
  path(view.route, `stroke="${ME}" stroke-width="4" marker-end="url(#tip)"`);
  for (const [xa, za, xb, zb] of view.shut) {
    const ends = [
      [xa, za],
      [xb, zb],
    ];
    path(ends, `stroke="#04101c" stroke-width="9"`);
    path(ends, `stroke="${SHUT}" stroke-width="6" stroke-dasharray="1 8"`);
    path(ends, `stroke="${SHUT}" stroke-width="2"`);
  }
  const guard = (id, x, z, angle) => {
    cone([x, z], angle, 4, 100, GUARD);
    const [cx, cy] = at(x, z);
    out.push(
      `<circle cx="${n(cx)}" cy="${n(cy)}" r="11" fill="${GUARD}" stroke="#04101c" stroke-width="2"/>`,
    );
    write(cx, cy + 5, id, 14, "#04101c", MIDDLE);
  };
  for (const [id, from, to] of view.rounds) {
    const [x, z] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
    guard(id, x, z, (angle * 180) / Math.PI);
  }
  view.posts.forEach((post) => guard(...post));
  for (const [x, z] of view.eyes) {
    const [cx, cy] = at(x, z);
    out.push(
      `<rect x="${n(cx - 9)}" y="${n(cy - 9)}" width="18" height="18" rx="3" fill="${EYE}" stroke="#04101c" stroke-width="2"/><circle cx="${n(cx)}" cy="${n(cy)}" r="4" fill="#04101c"/>`,
    );
  }
  for (const [name, x, z] of view.names) {
    write(...at(x, z), name, 14, TEXT, `${HALO} text-anchor="middle"`);
  }
  for (const [name, x, z] of view.marks) {
    const [cx, cy] = at(x, z);
    out.push(
      `<path d="M${n(cx)} ${n(cy - 12)}l12 12l-12 12l-12 -12z" fill="${EYE}" stroke="#04101c" stroke-width="2"/>`,
    );
    write(cx, cy - 18, name, 14, EYE, `${HALO} ${MIDDLE}`);
  }
  out.push("</g>");
});

/** La légende, sous la rue */
const KEYS = [
  [
    (x, y) =>
      `<path d="M${x} ${y}h34" stroke="${ME}" stroke-width="4" marker-end="url(#tip)"/>`,
    "Le chemin",
  ],
  [
    (x, y) =>
      `<path d="M${x} ${y}h40" stroke="${ME}" stroke-width="3" stroke-dasharray="12 9"/>`,
    "Le détour",
  ],
  [
    (x, y) =>
      `<path d="M${x} ${y}h40" stroke="${GUARD}" stroke-width="2.5" stroke-dasharray="3 7"/><circle cx="${x + 20}" cy="${y}" r="9" fill="${GUARD}"/>`,
    "Un garde et sa ronde",
  ],
  [
    (x, y) =>
      `<rect x="${x + 16}" y="${y - 8}" width="16" height="16" rx="3" fill="${EYE}"/><circle cx="${x + 24}" cy="${y}" r="3.5" fill="#04101c"/>`,
    "Une caméra",
  ],
  [
    (x, y) =>
      `<path d="M${x} ${y}h40" stroke="${SHUT}" stroke-width="6" stroke-dasharray="1 8"/><path d="M${x} ${y}h40" stroke="${SHUT}" stroke-width="2"/>`,
    "Fermé",
  ],
];
let x = 24;
for (const [drawn, name] of KEYS) {
  out.push(drawn(x, 790));
  write(x + 50, 795, name, 15, TEXT);
  x += 72 + name.length * 8.6;
}

writeFileSync(
  "docs/images/plan-infiltration.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 868" font-family="Chakra Petch, Arial, sans-serif"><defs><marker id="tip" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${ME}"/></marker></defs><rect width="1440" height="868" fill="#04101c"/>${out.join("")}</svg>\n`,
);
