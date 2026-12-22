import { verticalFov } from "./fov";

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
});
