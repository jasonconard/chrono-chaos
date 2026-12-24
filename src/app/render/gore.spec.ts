import { Vector3 } from "three/webgpu";
import type { Block } from "../sim/room";
import { ROOM } from "../sim/room";
import { bloodOf } from "./blood";
import { Gore, SPLATS } from "./gore";

describe("mode gore", () => {
  const blocks: readonly Block[] = ROOM.blocks;
  const hit = { x: 0, y: 1.3, z: 3, nx: 0, ny: 0, nz: 1 };

  it("donne une autre couleur à l'extraterrestre, et de l'huile au robot", () => {
    const [human, alien, robot] = (["rosa", "xzirr", "brutus"] as const).map(
      (cast) => bloodOf({ cast }),
    );
    expect(human).toBe(bloodOf({ cast: "noel" }));
    expect(new Set([human, alien, robot]).size).toBe(3);
    // (l'équipage du vaisseau : une couleur chacun ; l'adjudante, elle, est humaine)
    const [pilot, mechanic] = (["vrac", "broutille"] as const).map((cast) =>
      bloodOf({ cast }),
    );
    expect(new Set([human, alien, robot, pilot, mechanic]).size).toBe(5);
    expect(bloodOf({ cast: "grabuge" })).toBe(human);
  });

  it("donne de la sève au cactus, et du sang bleu à qui en a un vrai", () => {
    const of = (cast: Parameters<typeof bloodOf>[0]["cast"]) =>
      bloodOf({ cast });
    expect(of("piquant")).not.toBe(of("rosa"));
    expect(of("thermidor")).toBe(of("vrac"));
    expect(of("cagouille")).toBe(of("vrac"));
    expect(of("ramier")).toBe(of("rosa"));
    // (la plante a de la sève elle aussi, et le coprin fond en encre)
    expect(of("hortense")).toBe(of("piquant"));
    expect(of("coprin")).not.toBe(of("rosa"));
  });

  it("fait voler des pièces d'un robot, sans jamais tacher", () => {
    const robots = ["brutus", "firmin", "toner", "soupape", "planton"] as const;
    for (const cast of robots) {
      expect(bloodOf({ cast }).scraps?.length).toBeGreaterThan(1);
    }
    expect(bloodOf({ cast: "nyx" }).scraps).toBeUndefined();
    const gore = new Gore(blocks);
    const oil = bloodOf({ cast: "toner" });
    gore.spray(hit, oil);
    gore.pool(0, 0.9, 3, oil);
    gore.dab(new Vector3(0, 1, 3), oil);
    expect(gore.flying).toBeGreaterThan(10);
    for (let i = 0; i < 180; i++) {
      gore.update(1 / 60);
    }
    expect(gore.marks).toHaveLength(0);
    expect(gore.flying).toBe(0);
  });

  it("donne aux morts-vivants un sang passé, même à un personnage créé", () => {
    const zombie = bloodOf({ cast: "victoria", undead: "zombie" });
    expect(zombie).not.toBe(bloodOf({ cast: "victoria" }));
    expect(bloodOf({ cast: "canape", undead: "zombie" })).toBe(zombie);
  });

  it("tache le sol un instant après le coup, et y reste", () => {
    const gore = new Gore(blocks);
    gore.spray(hit, bloodOf({ cast: "rosa" }));
    expect(gore.marks).toHaveLength(0);
    for (let i = 0; i < 120; i++) {
      gore.update(1 / 60);
    }
    expect(gore.marks.length).toBeGreaterThan(1);
    // (jamais en l'air : au sol, ou contre un mur)
    expect(gore.marks.some(({ y, ny }) => ny === 1 && y < 0.02)).toBe(true);
    for (const { y, ny } of gore.marks) {
      expect(ny === 1 ? y < 0.02 : y > 0).toBe(true);
    }
  });

  it("étale une flaque sous un vaincu", () => {
    const gore = new Gore(blocks);
    gore.pool(0, 0.9, 3, bloodOf({ cast: "rosa" }));
    for (let i = 0; i < 180; i++) {
      gore.update(1 / 60);
    }
    const largest = Math.max(...gore.marks.map(({ size }) => size));
    expect(largest).toBeGreaterThan(0.5);
  });

  it("réutilise les plus anciennes taches, et s'efface", () => {
    const gore = new Gore(blocks);
    for (let i = 0; i < 80; i++) {
      gore.spray(hit, bloodOf({ cast: "rosa" }));
      gore.update(0.5);
    }
    expect(gore.marks).toHaveLength(SPLATS);
    gore.clear();
    expect(gore.marks).toHaveLength(0);
  });
});
