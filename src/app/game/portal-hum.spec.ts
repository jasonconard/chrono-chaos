import { createWorks } from "../sim/movers";
import type { WorksSpec } from "../sim/works";
import { PortalHum } from "./portal-hum";

const spec: WorksSpec = {
  switches: [{ kind: "button", style: "town", x: 0, y: 1, z: 0, yaw: 0 }],
  ...{ movers: [], springs: [], lamps: [[], [], []] },
  portals: [
    {
      ...{ style: "town", by: [0] },
      ends: [
        { x: 0, y: 0, z: 0, yaw: 0 },
        { x: 20, y: 3.8, z: 0, yaw: 0 },
      ],
    },
  ],
};
const ear = (x: number, y = 0) => ({ x, y, z: 0, yaw: 0 });

describe("le bourdonnement des téléporteurs", () => {
  it("ne s'entend qu'allumé, et de tout près", () => {
    const works = createWorks(spec)!;
    const hum = new PortalHum();
    hum.listen(works, ear(0.5));
    expect(hum.level).toBe(0);
    works.switches[0]!.on = true;
    hum.listen(works, ear(0.5));
    const near = hum.level;
    expect(near).toBeGreaterThan(0.6);
    hum.listen(works, ear(3));
    expect(hum.level).toBeGreaterThan(0);
    expect(hum.level).toBeLessThan(near);
    hum.listen(works, ear(8));
    expect(hum.level).toBe(0);
  });

  it("vient du bout le plus proche, et pas de l'étage du dessus", () => {
    const works = createWorks(spec)!;
    works.switches[0]!.on = true;
    const hum = new PortalHum();
    hum.listen(works, ear(18, 3.8));
    expect(hum.level).toBeGreaterThan(0);
    expect(hum.pan).toBeGreaterThan(0);
    hum.listen(works, ear(20, 0));
    expect(hum.level).toBeLessThan(0.1);
  });

  it("change par crans : rien à régler tant qu'on bouge à peine", () => {
    const works = createWorks(spec)!;
    works.switches[0]!.on = true;
    const hum = new PortalHum();
    hum.listen(works, ear(1));
    const { level } = hum;
    hum.listen(works, ear(1.001));
    expect(hum.level).toBe(level);
  });
});
