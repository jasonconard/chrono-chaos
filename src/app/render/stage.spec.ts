import { DirectionalLight, Fog, Vector3 } from "three/webgpu";
import type { Mood } from "../craft/blueprint";
import { SAMPLES } from "../craft/samples";
import { openCraft } from "../game/craft";
import { craftMood } from "./moods";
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
