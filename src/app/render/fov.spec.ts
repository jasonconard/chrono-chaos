import { followZoom, narrow, verticalFov } from "./fov";

describe("verticalFov", () => {
  it("garde le même champ horizontal sur un ordinateur et un téléphone", () => {
    const horizontal = (aspect: number) =>
      Math.atan(Math.tan((verticalFov(aspect) * Math.PI) / 360) * aspect);
    expect(horizontal(16 / 9)).toBeCloseTo(horizontal(2.2), 6);
  });

  it("reste raisonnable sur un écran carré ou très large", () => {
    expect(verticalFov(1)).toBe(75);
    expect(verticalFov(4)).toBe(48);
  });

  it("se resserre pour viser : l'image grossit d'autant", () => {
    const half = (deg: number) => Math.tan((deg * Math.PI) / 360);
    expect(narrow(60, 0.75)).toBeLessThan(60);
    expect(half(narrow(60, 0.75))).toBeCloseTo(half(60) * 0.75, 6);
    expect(narrow(60, 1)).toBeCloseTo(60, 6);
  });

  it("suit la charge, et revient vite une fois la flèche partie", () => {
    let zoom = 0;
    for (let i = 1; i <= 60; i++) {
      zoom = followZoom(zoom, (0.25 * i) / 60, 1 / 60);
    }
    expect(zoom).toBeGreaterThan(0.22);
    expect(zoom).toBeLessThan(0.25);
    for (let i = 0; i < 12; i++) {
      zoom = followZoom(zoom, 0, 1 / 60);
    }
    expect(zoom).toBeLessThan(0.02);
  });
});
