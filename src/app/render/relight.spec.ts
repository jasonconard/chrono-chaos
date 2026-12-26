// @ts-expect-error (les types de Node ne sont pas installés)
import { readFileSync } from "node:fs";
import { STRIDE } from "../craft/bake";
import type { Blueprint } from "../craft/blueprint";
import { SAMPLES } from "../craft/samples";
import { type Baked, type Job, work } from "../craft/workshop";
import { CraftCrew } from "./craft-crew";
import { Relight } from "./relight";

const file = readFileSync("src/assets/kit/western.glb") as Uint8Array;
const kit = new Uint8Array(file).buffer;
const settle = () => new Promise((done) => setTimeout(done));

/** Une équipe qui ne finit que quand on le lui dit */
class Team {
  readonly plans: Blueprint[] = [];
  readonly eras: (readonly string[])[] = [];
  gone = false;
  finish: (error?: string) => void = () => undefined;
  bake(plan: Blueprint, _: ArrayBuffer, eras: readonly string[]) {
    this.plans.push(plan);
    this.eras.push(eras);
    return new Promise<Baked>((resolve, reject) => {
      this.finish = (error) =>
        error
          ? reject(new Error(error))
          : resolve({ plan } as unknown as Baked);
    });
  }
  dismiss(): void {
    this.gone = true;
  }
}

const start = () => {
  const teams: Team[] = [];
  const loads: (readonly string[])[] = [];
  const relight = new Relight(
    () => {
      teams.push(new Team());
      return teams.at(-1) as unknown as CraftCrew;
    },
    async (files) => {
      loads.push(files);
      return kit;
    },
  );
  return { teams, relight, loads };
};
const plans = Array.from({ length: 10 }, (_, k) => ({
  ...{ ...SAMPLES.petite, name: `Essai ${k}` },
}));

describe("la lumière refaite pendant la visite", () => {
  it("dix demandes de suite ne font que deux calculs, et la dernière gagne", async () => {
    const { teams, relight, loads } = start();
    const asked = plans.map((plan) => relight.ask(plan));
    await settle();
    teams[0]!.finish();
    await settle();
    teams[0]!.finish();
    const done = await Promise.all(asked);
    expect(done.map((one) => one && one.plan)).toEqual([
      plans[0],
      ...plans.slice(1, 9).map(() => null),
      plans[9],
    ]);
    expect(teams).toHaveLength(1);
    expect(teams[0]!.plans).toEqual([plans[0], plans[9]]);
    expect(loads).toHaveLength(1);
    expect(teams[0]!.gone).toBe(false);
  });

  it("garde les univers de la visite, même s'ils ne sont plus sur la carte", async () => {
    const { teams, relight, loads } = start();
    for (const eras of [["town"], ["town", "tower"], ["tower"]] as const) {
      const asked = relight.ask(plans[0]!, eras);
      await settle();
      teams[0]!.finish();
      await asked;
    }
    expect(teams[0]!.eras).toEqual([["town"], ["town", "tower"], ["tower"]]);
    const [western, tower] = ["western", "tower"].map(
      (name) => `assets/kit/${name}.glb`,
    );
    expect(loads).toEqual([[western], [western, tower]]);
  });

  it("s'arrête au milieu, sans laisser d'ouvrier", async () => {
    const { teams, relight } = start();
    const asked = [relight.ask(plans[0]!), relight.ask(plans[1]!)];
    await settle();
    relight.dismiss();
    expect(await Promise.all(asked)).toEqual([null, null]);
    expect(teams[0]!.gone).toBe(true);
    // (une réponse en retard ne réveille personne)
    teams[0]!.finish();
    await settle();
    expect(await relight.ask(plans[2]!)).toBeNull();
    expect(teams).toHaveLength(1);
  });

  it("n'embauche personne si on part pendant que le kit arrive", async () => {
    const { teams, relight } = start();
    const asked = relight.ask(plans[0]!);
    relight.dismiss();
    expect(await asked).toBeNull();
    await settle();
    expect(teams).toHaveLength(0);
  });

  it("remplace l'équipe après un échec, et la suivante réussit", async () => {
    const { teams, relight } = start();
    const [bad, good] = [relight.ask(plans[0]!), relight.ask(plans[1]!)];
    await settle();
    teams[0]!.finish("Deux salles au même endroit");
    await expect(bad).rejects.toThrow("Deux salles");
    await settle();
    expect(teams[0]!.gone).toBe(true);
    teams[1]!.finish();
    expect((await good)?.plan).toBe(plans[1]);
  });
});

/** Un ouvrier qui travaille pour de vrai, dans le même fil */
class Hand {
  onmessage: ((event: { data: unknown }) => void) | null = null;
  readonly jobs: Job[] = [];
  postMessage(job: Job): void {
    this.jobs.push(job);
    const [data] = work(job, () => 0);
    queueMicrotask(() => this.onmessage?.({ data }));
  }
  terminate(): void {
    this.jobs.length = 0;
  }
}

describe("l'équipe qui soude et éclaire", () => {
  it("rend une carte complète, et ne reçoit le kit qu'une fois", async () => {
    const hands: Hand[] = [];
    const crew = new CraftCrew(() => {
      hands.push(new Hand());
      return hands.at(-1) as unknown as Worker;
    });
    const plan = SAMPLES.petite;
    const { made, light, plan: same } = await crew.bake(plan, kit);
    expect(same).toBe(plan);
    expect(light).toHaveLength(STRIDE * made.samples.count);
    expect(light.some((v) => v > 0)).toBe(true);
    const again = await crew.bake({ ...plan }, kit);
    expect(again.light).toEqual(light);
    const jobs = hands[0]!.jobs.filter((job) => job.type === "assemble");
    expect(jobs.map((job) => "kit" in job)).toEqual([true, false]);
  });
});
