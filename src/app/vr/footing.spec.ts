import { BODY } from "../sim/collide";
import { createPlayer } from "../sim/player";
import type { Block } from "../sim/room";
import { Footing, blinded, headingOf } from "./footing";

const box = (min: Block["min"], max: Block["max"]): Block => ({
  ...{ min, max, look: "stone" as Block["look"] },
});
const FLOOR = box([-20, -1, -20], [20, 0, 20]);
/** Un mur à 1 m devant (vers -z) */
const WALL = box([-5, 0, -1.4], [5, 3, -1]);
const eye = (x = 0, z = 0) => ({ x, y: BODY.eye, z });
const head = (x = 0, z = 0, y = 1.7) => ({ x, y, z });
const start = () => createPlayer({ x: 0, y: 0, z: 0, yaw: 0 });

describe("headingOf", () => {
  const half = Math.SQRT1_2;

  it("suit la tête à plat", () => {
    expect(headingOf({ x: 0, y: 0, z: 0, w: 1 }).yaw).toBeCloseTo(0);
    const left = headingOf({ x: 0, y: half, z: 0, w: half });
    expect(left.yaw).toBeCloseTo(Math.PI / 2);
    expect(left.pitch).toBeCloseTo(0);
  });

  it("garde le cap en regardant ses pieds ou le ciel", () => {
    const down = headingOf({ x: -half, y: 0, z: 0, w: half });
    expect(down.pitch).toBeCloseTo(-Math.PI / 2);
    expect(down.yaw).toBeCloseTo(0);
    const up = headingOf({ x: half, y: 0, z: 0, w: half });
    expect(up.pitch).toBeCloseTo(Math.PI / 2);
    expect(up.yaw).toBeCloseTo(0);
  });
});

describe("la place du support", () => {
  it("met la tête là où sont les yeux du jeu, où qu'elle soit dans la pièce", () => {
    const footing = new Footing(false);
    footing.yaw = 0.7;
    footing.track(head(1.2, -0.4));
    const rig = footing.place(eye(5, 6));
    const [s, c] = [Math.sin(0.7), Math.cos(0.7)];
    expect(rig.x + 1.2 * c - 0.4 * s).toBeCloseTo(5);
    expect(rig.z - 1.2 * s - 0.4 * c).toBeCloseTo(6);
  });

  it("debout, garde la vraie taille ; assis, remonte les yeux", () => {
    const standing = new Footing(false);
    standing.track(head(0, 0, 1.8));
    expect(standing.place(eye()).y).toBeCloseTo(0);
    const seated = new Footing(true);
    seated.track(head(0, 0, 1.1));
    expect(seated.place(eye()).y + 1.1).toBeCloseTo(BODY.eye);
    // (se pencher baisse toujours les yeux)
    seated.track(head(0, 0, 0.8));
    expect(seated.place(eye()).y + 0.8).toBeCloseTo(BODY.eye - 0.3);
  });

  it("accroupi pour de vrai, la vue ne baisse pas deux fois", () => {
    const footing = new Footing(false);
    footing.track(head(0, 0, 1.7));
    expect(footing.low).toBe(false);
    footing.track(head(0, 0, 1));
    expect(footing.low).toBe(true);
    const down = { ...eye(), y: BODY.eye - 0.6 };
    expect(footing.place(down, 0.6).y).toBeCloseTo(0);
  });

  it("un pas dans la pièce emmène le corps, dans le sens où l'on est tourné", () => {
    const footing = new Footing(false);
    const body = start();
    footing.yaw = Math.PI / 2;
    footing.track(head());
    footing.track(head(0, -0.2));
    footing.walk(body, [FLOOR]);
    expect(body.x).toBeCloseTo(-0.2);
    expect(body.z).toBeCloseTo(0);
    expect(footing.away).toBeCloseTo(0);
  });

  it("un mur retient le corps, pas la tête", () => {
    const footing = new Footing(false);
    const body = start();
    footing.track(head());
    for (let i = 1; i <= 12; i++) {
      footing.track(head(0, -0.1 * i));
      footing.walk(body, [FLOOR, WALL]);
    }
    expect(body.z).toBeCloseTo(-1 + BODY.radius, 2);
    const rig = footing.place(eye(body.x, body.z));
    expect(rig.z - 1.2).toBeCloseTo(-1.2);
    expect(footing.away).toBeGreaterThan(0.5);
    // (on recule : le corps ne bouge plus avant d'être rejoint)
    footing.track(head(0, -0.7));
    footing.walk(body, [FLOOR, WALL]);
    expect(body.z).toBeCloseTo(-1 + BODY.radius, 2);
  });

  it("ne marche pas en l'air, et ignore un recentrage", () => {
    const footing = new Footing(false);
    const body = { ...start(), grounded: false };
    footing.track(head());
    footing.track(head(0.2, 0));
    footing.walk(body, [FLOOR]);
    expect(body.x).toBe(0);
    footing.recenter();
    footing.track(head(3, 3));
    expect(footing.away).toBeCloseTo(0.2);
  });

  it("une marche ne secoue pas les yeux", () => {
    const step = box([-5, 0, -5], [5, 0.3, -0.3]);
    const footing = new Footing(false);
    const body = start();
    footing.track(head());
    footing.track(head(0, -0.2));
    footing.walk(body, [FLOOR, step]);
    expect(body.y).toBeCloseTo(0.3);
    expect(body.y - body.eyeLag).toBeCloseTo(0);
  });
});

describe("la tête dans le décor", () => {
  const feet = { x: 0, y: 0, z: -0.6 };

  it("noircit dans un mur et derrière lui", () => {
    expect(blinded(feet, { x: 0, y: 1.6, z: -1.2 }, [FLOOR, WALL])).toBe(true);
    expect(blinded(feet, { x: 0, y: 1.6, z: -1.8 }, [FLOOR, WALL])).toBe(true);
  });

  it("laisse se pencher au-dessus d'une table", () => {
    const table = box([-1, 0, -2], [1, 0.8, -1]);
    const over = { x: 0, y: 1.5, z: -1.3 };
    expect(blinded(feet, over, [FLOOR, table])).toBe(false);
  });

  it("ne voit rien de mal à être debout contre un mur", () => {
    const close = { x: 0, y: 0, z: -0.65 };
    expect(blinded(close, { x: 0, y: 1.7, z: -0.65 }, [FLOOR, WALL])).toBe(
      false,
    );
  });
});
