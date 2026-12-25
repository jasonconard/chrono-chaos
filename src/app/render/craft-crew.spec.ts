import { SAMPLES } from "../craft/samples";
import type { Job } from "../craft/workshop";
import { ModelMaker } from "./craft-crew";

/** Un ouvrier qui ne répond que quand on le lui dit */
class Hand {
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: ((event: { message: string }) => void) | null = null;
  readonly jobs: Job[] = [];
  gone = false;
  postMessage(job: Job): void {
    this.jobs.push(job);
  }
  terminate(): void {
    this.gone = true;
  }
  answer(data: unknown): void {
    this.onmessage?.({ data });
  }
}

const start = () => {
  const hand = new Hand();
  const maker = new ModelMaker(
    () => hand as unknown as Worker,
    async () => new ArrayBuffer(4),
  );
  return { hand, maker };
};
const { petite, moyenne, grande } = SAMPLES;
const shown = { level: 0, roofs: false };
const settle = () => new Promise((done) => setTimeout(done));

describe("la maquette demandée à un ouvrier", () => {
  it("ne garde que la dernière demande qui attend", async () => {
    const { hand, maker } = start();
    const order: unknown[] = [];
    const asked = [petite, moyenne, grande].map((plan) =>
      maker.ask(plan, shown).then((model) => {
        order.push(model);
        return model;
      }),
    );
    await settle();
    // (la première est partie, la deuxième a été remplacée avant de partir)
    hand.answer("petite");
    await settle();
    hand.answer("grande");
    expect(await Promise.all(asked)).toEqual(["petite", null, "grande"]);
    expect(order.at(-1)).toBe("grande");
    const models = hand.jobs.filter((job) => job.type === "model");
    expect(models.map(({ plan }) => plan)).toEqual([petite, grande]);
  });

  it("ne donne le kit qu'une fois", async () => {
    const { hand, maker } = start();
    for (const plan of [petite, moyenne]) {
      const asked = maker.ask(plan, shown);
      await settle();
      hand.answer("fait");
      await asked;
    }
    const kits = hand.jobs.map((job) => job.type === "model" && !!job.kit);
    expect(kits).toEqual([true, false]);
  });

  it("dit l'échec d'une carte impossible, et continue", async () => {
    const { hand, maker } = start();
    const bad = maker.ask(petite, shown);
    const good = maker.ask(moyenne, shown);
    await settle();
    hand.onerror?.({ message: "Deux salles au même endroit" });
    await expect(bad).rejects.toThrow("Deux salles");
    await settle();
    hand.answer("fait");
    expect(await good).toBe("fait");
  });

  it("rend sa main en partant, et ce qui attendait", async () => {
    const { hand, maker } = start();
    const asked = [maker.ask(petite, shown), maker.ask(moyenne, shown)];
    await settle();
    maker.dismiss();
    expect(await Promise.all(asked)).toEqual([null, null]);
    expect(hand.gone).toBe(true);
    expect(await maker.ask(grande, shown)).toBeNull();
  });
});
