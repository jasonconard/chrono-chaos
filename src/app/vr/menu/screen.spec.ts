import { Quaternion, Vector3 } from "three/webgpu";
import { strike } from "./screen";

const size = { w: 2, h: 1 };
const at = new Vector3(0, 1.5, -2);
const flat = new Quaternion();

describe("le rayon des menus", () => {
  it("touche le panneau là où il le croise, le haut en haut", () => {
    const hit = strike(new Vector3(0.5, 1.75, 0), flat, at, flat, size)!;
    expect(hit.u).toBeCloseTo(0.75);
    expect(hit.v).toBeCloseTo(0.25);
    expect(hit.far).toBeCloseTo(2);
  });

  it("à côté, ou derrière lui, rien", () => {
    expect(strike(new Vector3(1.2, 1.5, 0), flat, at, flat, size)).toBeNull();
    expect(strike(new Vector3(0, 1.5, -3), flat, at, flat, size)).toBeNull();
    const away = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 2);
    expect(strike(new Vector3(0, 1.5, 0), away, at, flat, size)).toBeNull();
  });
});
