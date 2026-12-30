import { CAST } from "./cast";
import { Zone, Side, ZoneHit, rayZones } from "./zones";

/** Un tir vers -z, sur quelqu'un qui regarde le tireur (vers +z : cap de 180°) */
const shoot = (
  x: number,
  y: number,
  yaw = Math.PI,
  legs = 0.11,
  belly?: number,
) => {
  const out: ZoneHit = { t: 0, zone: "torso", side: "R", nx: 0, ny: 0, nz: 0 };
  const ray = { x, y, z: 5, dx: 0, dy: 0, dz: -1 };
  const hit = rayZones(
    ray,
    { x: 0, y: 0, z: 0, yaw, pitch: 0 },
    { legs, belly },
    out,
  );
  return hit ? out : null;
};
const at = (x: number, y: number): [Zone, Side] | null => {
  const hit = shoot(x, y);
  return hit && [hit.zone, hit.side];
};

const over = (cast: keyof typeof CAST, x: number, y: number) => {
  const out: ZoneHit = {
    ...{ t: 0, zone: "torso", side: "R", nx: 0, ny: 0, nz: 0 },
  };
  const body = { x: 0, y: 0, z: 0, yaw: Math.PI, pitch: 0 };
  const ray = { x, y, z: 5, dx: 0, dy: 0, dz: -1 };
  return rayZones(ray, body, CAST[cast], out) ? out.zone : null;
};

describe("ceux du manoir", () => {
  it("se touchent là où on les voit", () => {
    // (Berthe est la plus large ; le professeur, le plus grand)
    expect(over("rogaton", 0.21, 1.1)).toBe("torso");
    expect(over("suaire", 0.21, 1.1)).toBeNull();
    expect(over("demesure", 0, 1.88)).toBe("head");
    expect(over("suaire", 0, 1.7)).toBe("head");
  });
});

describe("ceux de la basse-cour", () => {
  it("se touchent là où on les voit", () => {
    // (le ventre du canard et la coquille de l'escargot dépassent)
    expect(over("barbotin", 0.21, 1.1)).toBe("torso");
    expect(over("cagouille", 0.21, 1.1)).toBe("torso");
    expect(over("thermidor", 0.21, 1.1)).toBeNull();
    // (ni les cornes ni les antennes ne comptent)
    expect(over("cabriole", 0, 1.96)).toBeNull();
    expect(over("cabriole", 0, 1.8)).toBe("head");
  });
});

describe("les robots et les derniers loufoques", () => {
  it("se touchent là où on les voit", () => {
    // (le bac à papier et la chaudière dépassent, pas le frigo)
    expect(over("toner", 0.21, 1.1)).toBe("torso");
    expect(over("soupape", 0.21, 1.1)).toBe("torso");
    expect(over("firmin", 0.21, 1.1)).toBeNull();
    // (la jupe de la plante compte, sa feuille et le chapeau du coprin non)
    expect(over("hortense", 0.3, 0.6)).toBe("leg");
    expect(over("coprin", 0.3, 0.6)).toBeNull();
    expect(over("coprin", 0, 2)).toBeNull();
  });
});

describe("ceux de la Planète K", () => {
  it("se touchent là où on les voit", () => {
    // (Broutille est plus petite, et plus large)
    expect(over("broutille", 0, 1.86)).toBeNull();
    expect(over("vrac", 0, 1.86)).toBe("head");
    expect(over("broutille", 0.22, 1)).toBe("torso");
    expect(over("vrac", 0.22, 1.05)).toBeNull();
    expect(over("grabuge", 0, 1.7)).toBe("head");
  });
});

describe("rayZones", () => {
  it("touche un gros ventre là où un autre serait manqué", () => {
    expect(shoot(0.27, 1.05)).toBeNull();
    expect(shoot(0.27, 1.05, Math.PI, 0.11, 0.3)?.zone).toBe("torso");
  });

  it("suit la taille d'un personnage créé", () => {
    const top = (size?: number) => {
      const out: ZoneHit = {
        ...{ t: 0, zone: "torso", side: "R", nx: 0, ny: 0, nz: 0 },
      };
      const ray = { x: 0, y: 1.97, z: 5, dx: 0, dy: 0, dz: -1 };
      const body = { x: 0, y: 0, z: 0, yaw: Math.PI, pitch: 0 };
      return rayZones(ray, body, { legs: 0.11 }, out, size);
    };
    expect(top()).toBe(false);
    expect(top(1.08)).toBe(true);
  });

  it("distingue la tête, le torse, la jambe et le pied", () => {
    expect(at(0, 1.7)?.[0]).toBe("head");
    expect(at(0, 1.15)?.[0]).toBe("torso");
    expect(at(0.14, 0.5)?.[0]).toBe("leg");
    expect(at(0.15, 0.06)?.[0]).toBe("foot");
    expect(at(0.18, 1.36)?.[0]).toBe("arm");
  });

  it("sait de quel côté, vu par celui qui est touché", () => {
    // (face au tireur, sa gauche est à la droite du tireur)
    expect(at(0.14, 0.5)?.[1]).toBe("L");
    expect(at(-0.14, 0.5)?.[1]).toBe("R");
    expect(shoot(0.14, 0.5, 0)?.side).toBe("R");
  });

  it("laisse passer un tir à côté", () => {
    expect(at(0.6, 1.2)).toBeNull();
    expect(at(0, 2.1)).toBeNull();
  });

  it("touche une robe plus large que des jambes", () => {
    expect(shoot(0.33, 0.4)).toBeNull();
    expect(shoot(0.33, 0.4, Math.PI, 0.26)?.zone).toBe("leg");
  });

  it("rend la distance du point touché", () => {
    expect(shoot(0, 1.15)!.t).toBeGreaterThan(4.6);
    expect(shoot(0, 1.15)!.t).toBeLessThan(5);
  });
});

it("vise plus bas la tête d'un petit personnage", () => {
  const body = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  const out = {
    ...{ t: 0, zone: "torso" as Zone, side: "R" as const },
    ...{ nx: 0, ny: 0, nz: 0 },
  };
  const at = (y: number, size?: number) =>
    rayZones(
      { x: 0, y, z: 5, dx: 0, dy: 0, dz: -1 },
      body,
      { legs: 0.12, ...(size ? { size } : {}) },
      out,
    ) && out.zone;
  expect(at(1.75)).toBe("head");
  expect(at(1.85, 0.87)).toBe(false);
  expect(at(1.48, 0.87)).toBe("head");
});

it("touche une tête énorme aussi loin qu'elle est dessinée", () => {
  const body = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  const out = {
    ...{ t: 0, zone: "torso" as Zone, side: "R" as const },
    ...{ nx: 0, ny: 0, nz: 0 },
  };
  const at = (x: number, y: number, who: "ponpon" | "jun") =>
    rayZones({ x, y, z: 5, dx: 0, dy: 0, dz: -1 }, body, CAST[who], out) &&
    out.zone;
  // (la joue de la peluche, puis juste au-dessus de son crâne, sous le pompon)
  expect(at(0.19, 1.64, "ponpon")).toBe("head");
  expect(at(0.19, 1.64, "jun")).toBe(false);
  expect(at(0, 1.82, "ponpon")).toBe("head");
  expect(at(0, 1.9, "ponpon")).toBe(false);
  expect(at(0, 1.2, "ponpon")).toBe("torso");
});

it("suit tout le corps quand il se penche à un coin", () => {
  const body = {
    ...{ x: 0, y: 0, z: 0, yaw: 0, pitch: 0 },
    stance: { drop: 0, leanX: 0.5, leanZ: 0 },
  };
  const out = {
    ...{ t: 0, zone: "torso" as Zone, side: "R" as const },
    ...{ nx: 0, ny: 0, nz: 0 },
  };
  const ray = { y: 0.07, z: 5, dx: 0, dy: 0, dz: -1 };
  expect(rayZones({ ...ray, x: 0.63 }, body, { legs: 0.11 }, out)).toBe(true);
  expect(out.zone).toBe("foot");
  expect(rayZones({ ...ray, x: 0 }, body, { legs: 0.11 }, out)).toBe(false);
});
