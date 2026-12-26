import { along, flightTo } from "./leaps";

describe("le vol d'un tremplin", () => {
  const from = { x: 0, y: 0, z: 0 };

  it("retombe pile sur son arrivée, à toute gravité", () => {
    for (const to of [
      { x: 9, y: 3.8, z: -4 },
      { x: -3, y: -3, z: 2 },
      { x: 0, y: 7.6, z: 1 },
    ]) {
      for (const gravity of [20, 7]) {
        const flight = flightTo(from, to, gravity);
        const end = along(from, flight, flight.time);
        expect(
          Math.hypot(end.x - to.x, end.y - to.y, end.z - to.z),
        ).toBeCloseTo(0);
      }
    }
  });

  it("passe au-dessus du plus haut des deux bouts, d'autant plus qu'il va loin", () => {
    const top = (to: { x: number; y: number; z: number }) => {
      const flight = flightTo(from, to, 20);
      return Math.max(
        ...Array.from(
          { length: 50 },
          (_, i) => along(from, flight, (flight.time * i) / 49).y,
        ),
      );
    };
    expect(top({ x: 4, y: 3.8, z: 0 })).toBeGreaterThan(4.8);
    expect(top({ x: 16, y: 3.8, z: 0 })).toBeGreaterThan(
      top({ x: 4, y: 3.8, z: 0 }) + 0.5,
    );
    expect(top({ x: 4, y: -5, z: 0 })).toBeGreaterThan(1);
  });
});
