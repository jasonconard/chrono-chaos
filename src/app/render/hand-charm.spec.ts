import {
  BoxGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
} from "three/webgpu";
import { BOOST } from "../sim/boosts";
import { BOOST_COLORS } from "./boosts-view";
import { HandCharm, type Charmed } from "./hand-charm";

const who = (from: Partial<Charmed> = {}): Charmed => ({
  ...{ alive: true, boost: "force", boosted: 0, noise: 9, hurtAge: 9 },
  ...from,
});
const box = (material = new MeshPhysicalMaterial()) =>
  new Mesh(new BoxGeometry(), material);
/** Assez longtemps pour que tout soit en place */
const settle = (charm: HandCharm, me: Charmed) => {
  for (let i = 0; i < 120; i++) {
    charm.update(1 / 60, me);
  }
};

describe("le bonus sur ses mains", () => {
  it("les laisse comme elles sont sans bonus", () => {
    const charm = new HandCharm();
    const hand = box();
    charm.wear(hand);
    settle(charm, who());
    expect(charm.glow.getHex()).toBe(0);
    expect(hand.material.opacity).toBe(1);
    expect(hand.material.transparent).toBe(false);
  });

  it("les teinte de la couleur du bonus", () => {
    for (const kind of ["force", "speed", "rapid"] as const) {
      const charm = new HandCharm();
      charm.wear(box());
      settle(charm, who({ boost: kind, boosted: 5 }));
      const [seen, wanted] = [charm.glow, new Color(BOOST_COLORS[kind])];
      expect(seen.r / seen.b).toBeCloseTo(wanted.r / wanted.b, 3);
      expect(seen.getHex()).toBeGreaterThan(0);
    }
  });

  it("les rend translucides avec le bonus invisible, un peu moins quand un tir le montre", () => {
    const charm = new HandCharm();
    const hand = box();
    charm.wear(hand);
    const ghost = who({ boost: "ghost", boosted: 5 });
    settle(charm, ghost);
    const unseen = hand.material.opacity;
    expect(hand.material.transparent).toBe(true);
    settle(charm, { ...ghost, noise: BOOST.shown / 2 });
    const shown = hand.material.opacity;
    expect(unseen).toBeGreaterThan(0.2);
    expect(shown).toBeGreaterThan(unseen + 0.15);
    expect(shown).toBeLessThan(1);
    settle(charm, who());
    expect(hand.material.opacity).toBe(1);
    expect(hand.material.transparent).toBe(false);
  });

  it("ne touche ni l'arme des autres, ni la flamme du canon", () => {
    const charm = new HandCharm();
    const shared = new MeshPhysicalMaterial();
    const [mine, theirs] = [box(shared), box(shared)];
    const flame = new MeshBasicMaterial({ transparent: true });
    const flash = new Mesh(new BoxGeometry(), flame);
    charm.wear(new Group().add(mine, flash));
    settle(charm, who({ boost: "ghost", boosted: 5 }));
    expect(theirs.material).toBe(shared);
    expect(shared.opacity).toBe(1);
    expect(flash.material).toBe(flame);
    expect(flame.opacity).toBe(1);
  });

  it("suit une arme prise en plein effet, sans refaire sa matière à chaque fois", () => {
    const charm = new HandCharm();
    const shared = new MeshPhysicalMaterial();
    charm.wear(box());
    settle(charm, who({ boost: "ghost", boosted: 5 }));
    const [first, again] = [box(shared), box(shared)];
    charm.wear(first);
    charm.wear(again);
    expect(first.material.opacity).toBeLessThan(0.6);
    expect(first.material.transparent).toBe(true);
    expect(again.material).toBe(first.material);
    charm.wear(first);
    expect(first.material).toBe(again.material);
  });
});
