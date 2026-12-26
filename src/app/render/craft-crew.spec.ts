import { buildRoom } from "../craft/build-room";
import type { Report } from "../craft/check";
import { type Wish, invent } from "../craft/invent";
import { SAMPLES } from "../craft/samples";
import { type Job, work } from "../craft/workshop";
import { Nav } from "../sim/nav";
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
  const loads: (readonly string[])[] = [];
  const maker = new ModelMaker(
    () => hand as unknown as Worker,
    async (files) => {
      loads.push(files);
      return new ArrayBuffer(4);
    },
  );
  return { hand, maker, loads };
};
const { petite, moyenne, grande } = SAMPLES;
const shown = { level: 0, roofs: false };
const wish: Wish = { shape: "street", soil: "castle", extent: 40 };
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

  it("redonne le kit quand un univers de plus arrive, une seule fois", async () => {
    const { hand, maker, loads } = start();
    const things = [{ piece: "tower/fontaine-eau", x: 2, z: 2 }];
    const mixed = { ...petite, things };
    for (const plan of [petite, mixed, petite, mixed]) {
      const asked = maker.ask(plan, shown);
      await settle();
      hand.answer("fait");
      await asked;
    }
    const [western, houses, tower] = ["western", "western-houses", "tower"].map(
      (name) => `assets/kit/${name}.glb`,
    );
    expect(loads).toEqual([
      [western, houses],
      [western, houses, tower],
    ]);
    const kits = hand.jobs.map((job) => job.type === "model" && !!job.kit);
    expect(kits).toEqual([true, true, false, false]);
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

  it("contrôle la carte quand aucune maquette n'attend", async () => {
    const { hand, maker } = start();
    const order: string[] = [];
    const note = (name: string) => (answer: unknown) => {
      order.push(name);
      return answer;
    };
    const asked = [
      maker.inspect(petite).then(note("contrôle 1")),
      maker.inspect(moyenne).then(note("contrôle 2")),
      maker.inspect(grande).then(note("contrôle 3")),
      maker.ask(moyenne, shown).then(note("maquette")),
    ];
    for (const answer of ["un", "fait", "trois"]) {
      await settle();
      hand.answer(answer);
    }
    expect(await Promise.all(asked)).toEqual(["un", null, "trois", "fait"]);
    expect(order).toEqual([
      ...["contrôle 2", "contrôle 1", "maquette", "contrôle 3"],
    ]);
    // (le kit part avec la première maquette, même après un contrôle)
    expect(
      hand.jobs.map((job) => [job.type, job.type === "model" && !!job.kit]),
    ).toEqual([
      ["inspect", false],
      ["model", true],
      ["inspect", false],
    ]);
  });

  it("répare avant de contrôler, et ne perd pas la réparation", async () => {
    const { hand, maker } = start();
    const asked = [
      maker.ask(petite, shown),
      maker.inspect(petite),
      maker.repair(petite, null),
    ];
    for (const answer of ["maquette", "réparée", "contrôle"]) {
      await settle();
      hand.answer(answer);
    }
    expect(await Promise.all(asked)).toEqual([
      ...["maquette", "contrôle", "réparée"],
    ]);
    expect(hand.jobs.at(1)).toEqual({
      ...{ type: "repair", plan: petite, fault: null },
    });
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
    const asked = [
      maker.ask(petite, shown),
      maker.ask(moyenne, shown),
      maker.inspect(moyenne),
    ];
    await settle();
    maker.dismiss();
    expect(await Promise.all(asked)).toEqual([null, null, null]);
    expect(hand.gone).toBe(true);
    expect(await maker.ask(grande, shown)).toBeNull();
    expect(await maker.inspect(grande)).toBeNull();
  });

  it("invente une carte avant tout le reste, sans attendre le kit", async () => {
    const { hand, maker } = start();
    const asked = [
      maker.inspect(petite),
      maker.repair(petite, null),
      maker.invent(wish, 7),
    ];
    for (const answer of ["contrôle", "carte", "réparée"]) {
      await settle();
      hand.answer(answer);
    }
    expect(await Promise.all(asked)).toEqual(["contrôle", "réparée", "carte"]);
    expect(hand.jobs.at(1)).toEqual({ type: "invent", wish, seed: 7 });
  });

  it("ne rend que la dernière carte inventée, même relancé dix fois", async () => {
    const { hand, maker } = start();
    const seeds = Array.from({ length: 10 }, (_, seed) => seed);
    const asked = seeds.map((seed) => maker.invent(wish, seed));
    await settle();
    hand.answer("carte 0");
    await settle();
    hand.answer("carte 9");
    const made = await Promise.all(asked);
    expect(made).toEqual([...seeds.slice(1).map(() => null), "carte 9"]);
    expect(hand.jobs).toHaveLength(2);
  });

  it("ne montre plus la maquette d'une carte qu'on relance", async () => {
    const { hand, maker } = start();
    const old = [maker.ask(petite, shown), maker.ask(moyenne, shown)];
    await settle();
    const next = maker.invent(wish, 1);
    expect(await Promise.all(old)).toEqual([null, null]);
    hand.answer("petite");
    await settle();
    hand.answer("carte 1");
    expect(await next).toBe("carte 1");
    // (sa maquette à elle suit)
    const mine = maker.ask(grande, shown);
    await settle();
    hand.answer("grande");
    expect(await mine).toBe("grande");
  });

  it("tait l'échec d'une carte déjà remplacée, et dit celui de la dernière", async () => {
    const { hand, maker } = start();
    const [old, last] = [maker.invent(wish, 1), maker.invent(wish, 2)];
    await settle();
    hand.onerror?.({ message: "Aucune place" });
    expect(await old).toBeNull();
    await settle();
    hand.onerror?.({ message: "Aucune place non plus" });
    await expect(last).rejects.toThrow("non plus");
    const again = maker.invent(wish, 3);
    await settle();
    hand.answer("carte 3");
    expect(await again).toBe("carte 3");
  });

  it("invente dans l'ouvrier la même carte pour la même graine", () => {
    const [plan, given] = work({ type: "invent", wish, seed: 5 }, () => 0);
    expect(plan).toEqual(invent(wish, 5));
    expect(given).toEqual([]);
  });

  it("contrôle vite, même la plus grande carte", () => {
    // (180 ms sur un ordinateur libre. Comparé à ce qu'il faut pour bâtir la carte et
    // relier ses cases, mesuré en même temps (1,7 fois) : les tests se partagent la machine)
    const during = (act: () => unknown) => {
      const from = performance.now();
      act();
      return performance.now() - from;
    };
    const times = Array.from({ length: 4 }, () => [
      during(() => work({ type: "inspect", plan: grande }, () => 0)),
      during(() => {
        const { blocks, leap, home } = buildRoom(grande);
        return new Nav(blocks, leap, home);
      }),
    ]);
    const best = (at: number) => Math.min(...times.map((one) => one[at]!));
    const [report] = work({ type: "inspect", plan: grande }, () => 0);
    expect((report as Report).modes).toContain("solo");
    expect(best(0) / best(1)).toBeLessThan(5);
  });
});
