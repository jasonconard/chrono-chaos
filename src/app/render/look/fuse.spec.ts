import { BufferAttribute, BufferGeometry } from "three/webgpu";
import { fuse } from "./fuse";

describe("les cheveux sous un chapeau", () => {
  const cup = {
    centre: [0, 0, 0],
    normale: [0, 1, 0],
    rayons: [1, 1, 1],
  } as const;
  const tucked = (...heights: number[]) => {
    const geometry = new BufferGeometry();
    const places = new Float32Array(heights.flatMap((y) => [0, y, 0]));
    geometry.setAttribute("position", new BufferAttribute(places, 3));
    geometry.setAttribute("normal", new BufferAttribute(places, 3));
    geometry.setAttribute("uv", new BufferAttribute(places.slice(0, -1), 2));
    geometry.setIndex([0, 1, 2]);
    const piece = { geometry, bones: ["head"], cup } as const;
    const { position } = fuse(
      [{ ...piece, tile: [0, 0, 8, 8] }],
      ["head"],
      [8, 8],
    ).attributes;
    return heights.map((_, i) => position!.getY(i));
  };

  it("rentrent sans s'aplatir : les mèches gardent leur ordre", () => {
    const [low, middle, high] = tucked(1.05, 1.2, 1.6) as [
      ...[number, number, number],
    ];
    expect(low).toBeGreaterThan(1);
    expect(middle).toBeGreaterThan(low);
    expect(high).toBeGreaterThan(middle);
    // (à 4 % près : au-delà, ils perceraient le chapeau)
    expect(high).toBeLessThan(1.04);
  });

  it("ne bougent pas s'ils tiennent déjà, ou s'ils sont en dessous", () => {
    const [inside, edge, below] = tucked(0.5, 1, -3);
    expect([inside, edge, below]).toEqual([0.5, 1, -3]);
  });

  it("rentrent aussi sous le couvre-nuque, puis retombent librement", () => {
    const nape = { ...cup, nuque: { bas: -1, rayons: [1, 1] } } as const;
    const back = (y: number, z: number) => {
      const geometry = new BufferGeometry();
      const places = new Float32Array([0, y, z]);
      geometry.setAttribute("position", new BufferAttribute(places, 3));
      geometry.setAttribute("normal", new BufferAttribute(places, 3));
      geometry.setAttribute("uv", new BufferAttribute(places.slice(0, 2), 2));
      geometry.setIndex([0, 0, 0]);
      const piece = { geometry, bones: ["head"], cup: nape } as const;
      return fuse(
        [{ ...piece, tile: [0, 0, 8, 8] }],
        ["head"],
        [8, 8],
      ).attributes["position"]!.getZ(0);
    };
    expect(back(-0.5, -1.6)).toBeGreaterThan(-1.04);
    // (le visage reste dégagé, et les pointes gardent leur place)
    expect(back(-0.5, 1.5)).toBe(1.5);
    expect(back(-2, -1.5)).toBe(-1.5);
  });
});
