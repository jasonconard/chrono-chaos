import type { Texture } from "three/webgpu";
import {
  Fn,
  If,
  cameraPosition,
  float,
  floor,
  mix,
  mod,
  positionWorld,
  step,
  texture,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import type { Node } from "three/webgpu";

/**
 * Les fausses fenêtres de Bourbon Alley : une image plate, mais une vraie pièce derrière.
 * Pour chaque point de la vitre, on cherche où le regard touche le fond, un côté, le sol
 * ou le plafond d'une boîte de 3 m, puis ce qui est posé devant (rideau, chat, plante).
 * Aucun triangle de plus. Les mesures et les dessins viennent de design/alley/rooms.py.
 */
const SHEET = { wide: 1024, high: 2048 } as const;
/** Début des choses posées derrière la vitre, puis des pièces (pixels depuis le haut) */
const [THINGS, ROOMS] = [1504, 1792];
/** Une chose tient dans 64 x 96 pixels ; la fenêtre commence à 8 pixels du bord */
const THING = { wide: 64, high: 96, edge: 8 } as const;
/** Un pixel de fenêtre (m), et les pixels par mètre des murs d'une pièce */
const [GRAIN, FINE] = [1.05 / 48, 32];
/** La pièce : son côté, sa profondeur, et le coin haut gauche de la fenêtre (m) */
const ROOM = { side: 3, deep: 2.2, left: 0.975, top: 0.4 } as const;
/** Trois rangées : la fenêtre est fermée, c'est contre la vitre, c'est dans la pièce (m) */
const [SHUT, NEAR, FAR] = [0.05, 0.12, 0.75];

/**
 * Ce que montre la planche en `at` : ses couleurs, et 1 sur une fausse fenêtre.
 * `code` : le côté du mur, les petits bois et la pièce (voir Part.pane, alley.py).
 */
export const glimpse = (map: Texture, at: Node<"vec2">, code: Node<"float">) =>
  Fn(() => {
    const seen = vec4(texture(map, at).rgb, 0).toVar();
    // (la même finesse partout : aux coins de la pièce, la planche saute d'un endroit à l'autre)
    const [dx, dy] = [at.dFdx().toVar(), at.dFdy().toVar()];
    const pick = (x: Node<"float">, y: Node<"float">) =>
      texture(map, vec2(x.div(SHEET.wide), y.div(SHEET.high))).grad(dx, dy);
    If(at.y.greaterThan(THINGS / SHEET.high), () => {
      const bits = code.mul(255).round();
      const wall = floor(bits.div(64));
      const rest = bits.sub(wall.mul(64));
      const bars = step(16, rest);
      const room = rest.sub(bars.mul(16));
      // Le mur regarde l'est, l'ouest, le sud ou le nord
      const sign = mod(wall, 2).mul(-2).add(1);
      const alongX = step(1.5, wall);
      const [nx, nz] = [sign.mul(alongX.oneMinus()), sign.mul(alongX)];
      const gaze = positionWorld.sub(cameraPosition);
      const into = gaze.x.mul(nx).add(gaze.z.mul(nz)).negate().max(1e-3);
      // De combien on se décale par mètre de profondeur : vers la droite, vers le bas
      const right = gaze.x.mul(nz).sub(gaze.z.mul(nx)).div(into).toVar();
      const down = gaze.y.negate().div(into).toVar();

      const spot = vec2(at.x.mul(SHEET.wide), at.y.mul(SHEET.high)).toVar();
      const column = floor(spot.x.div(THING.wide));
      const line = floor(spot.y.sub(THINGS).div(THING.high));
      const [left, top] = [
        column.mul(THING.wide),
        line.mul(THING.high).add(THINGS),
      ];
      const inside = spot.sub(vec2(left, top)).toVar();

      const from = inside.sub(THING.edge).mul(GRAIN);
      const x = from.x.add(ROOM.left);
      const y = from.y.add(ROOM.top);
      const hit = (p: Node<"float">, slope: Node<"float">) =>
        step(0, slope)
          .mul(ROOM.side)
          .sub(p)
          .div(slope.abs().max(1e-4).mul(step(0, slope).mul(2).sub(1)));
      const side = hit(x, right);
      const level = hit(y, down);
      const deep = side.min(level).min(ROOM.deep).toVar();
      const u = x.add(right.mul(deep)).mul(FINE).toVar();
      const v = y.add(down.mul(deep)).mul(FINE).toVar();
      const back = deep.mul(FINE).mod(32);
      const shade = float(1).toVar();
      If(deep.lessThan(ROOM.deep), () => {
        If(side.lessThan(level), () => {
          u.assign(back.add(96));
          shade.assign(0.8);
        }).Else(() => {
          If(down.lessThan(0), () => {
            u.assign(u.mod(32).add(96));
          }).Else(() => {
            shade.assign(0.85);
          });
          v.assign(back.add(96));
        });
      });
      const cell = vec2(mod(room, 8), floor(room.div(8))).mul(128);
      const walls = pick(
        cell.x.add(u.clamp(0.5, 127.5)),
        cell.y.add(v.clamp(0.5, 127.5)).add(ROOMS),
      ).rgb.mul(shade.mul(float(1).sub(deep.mul(0.1))));

      const set = float(SHUT)
        .add(step(1, line).mul(NEAR - SHUT))
        .add(step(2, line).mul(FAR - NEAR))
        .div(GRAIN);
      const thing = pick(
        left.add(inside.x.add(right.mul(set)).clamp(1.5, THING.wide - 1.5)),
        top.add(inside.y.add(down.mul(set)).clamp(1.5, THING.high - 1.5)),
      );
      const scene = mix(walls, thing.rgb, step(0.5, thing.a));

      // (au loin, les petits bois sont dessinés : pas de vrai cadre)
      const cross = step(inside.x.sub(32).abs(), 1.5).max(
        step(inside.y.sub(50).abs(), 1.5),
      );
      const wood = vec3(0.045, 0.028, 0.02);
      seen.assign(vec4(mix(scene, wood, cross.mul(bars)), 1));
    });
    return seen;
  })();

/** Ce que la vitre renvoie du ciel : plus on la regarde de biais, plus elle brille */
export const gloss = (at: Node<"vec2">) => {
  const slope = positionWorld.sub(cameraPosition).normalize().y.abs();
  const streak = at.x
    .mul(SHEET.wide)
    .add(at.y.mul(SHEET.high * 0.45))
    .mod(64);
  const bright = step(44, streak).mul(step(streak, 50));
  return vec3(0.016, 0.024, 0.05).mul(slope.mul(0.8).add(0.5).add(bright));
};
