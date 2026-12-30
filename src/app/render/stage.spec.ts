import { DirectionalLight, Fog, Vector3 } from "three/webgpu";
import type { Mood } from "../craft/blueprint";
import { SAMPLES } from "../craft/samples";
import { openCraft } from "../game/craft";
import { craftMood } from "./moods";
import { CALM } from "./omen";
import { Stage } from "./stage";

const stageOf = (mood?: Mood) =>
  new Stage(openCraft("essai", { ...SAMPLES.petite, mood }).room);
const sunOf = ({ scene }: Stage) =>
  scene.children.find((one) => one instanceof DirectionalLight)!;

describe("la scène d'une carte faite de modules", () => {
  it("prend le soleil et la brume de son heure et de son temps", () => {
    for (const mood of [
      ...[undefined, { hour: "day" } as const],
      ...[{ hour: "night", weather: "rain" } as const],
    ]) {
      const stage = stageOf(mood);
      const { from, sun, haze } = craftMood(mood);
      const light = sunOf(stage);
      const way = light.position.clone().sub(light.target.position).normalize();
      expect(way.distanceTo(new Vector3(...from).normalize())).toBeCloseTo(0);
      expect(light.intensity).toBe(sun[1]);
      expect((stage.scene.fog as Fog).far).toBe(haze![2]);
    }
  });
});

describe("une carte qui bascule", () => {
  const night = { ...CALM, dark: 0.9, mist: 0.85, moon: 1 };

  it("s'assombrit et rougit sans jamais nous laisser dans le noir, puis revient", () => {
    const stage = stageOf();
    stage.haunt();
    const sun = sunOf(stage);
    const { intensity } = sun;
    const color = sun.color.clone();
    stage.omen(night, 1);
    expect(sun.intensity).toBeLessThan(intensity * 0.8);
    expect(sun.intensity).toBeGreaterThan(intensity * 0.5);
    expect(sun.color.g / sun.color.r).toBeLessThan(color.g / color.r);
    stage.omen(CALM, 2);
    expect(sun.intensity).toBeCloseTo(intensity);
    expect(sun.color.getHex()).toBe(color.getHex());
  });

  it("n'a de brume au sol que si on l'a prévue", () => {
    const [calm, haunted] = [stageOf(), stageOf()];
    haunted.haunt();
    expect(calm.scene.fogNode ?? null).toBeNull();
    expect(haunted.scene.fogNode).toBeTruthy();
  });
});
