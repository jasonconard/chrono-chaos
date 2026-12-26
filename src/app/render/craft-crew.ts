import { STRIDE } from "../craft/bake";
import type { Blueprint, Era } from "../craft/blueprint";
import type { Fault, Report } from "../craft/check";
import type { Wish } from "../craft/invent";
import type { Model, Shown } from "../craft/model";
import { erasOf } from "../craft/sheets";
import type { Assembly, Baked, Job } from "../craft/workshop";
import { fetchKit, kitFiles } from "./kit-files";
import { craftMood } from "./moods";

type Assemble = Extract<Job, { readonly type: "assemble" }>;

/** Points d'un morceau : assez petits pour que les ouvriers finissent ensemble */
const SLICE = 3000;

const hire = () =>
  new Worker(new URL("./craft.worker", import.meta.url), { type: "module" });

/**
 * Les ouvriers qui soudent et éclairent une carte hors du fil principal : l'écran ne se
 * fige pas. Un cœur reste au jeu ; au-delà de quatre, un téléphone n'y gagne plus.
 */
export class CraftCrew {
  private readonly workers: readonly Worker[];
  /** Le kit que le premier a reçu, et garde */
  private given: ArrayBuffer | null = null;

  /** Remplacé dans les tests */
  constructor(make: () => Worker = hire) {
    const cores = navigator.hardwareConcurrency || 4;
    const count = Math.max(1, Math.min(4, cores - 1));
    this.workers = Array.from({ length: count }, make);
  }

  get size(): number {
    return this.workers.length;
  }

  private ask<T>(worker: Worker, job: Job): Promise<T> {
    return new Promise((resolve, reject) => {
      worker.onmessage = ({ data }: MessageEvent<T>) => resolve(data);
      worker.onerror = (event) => reject(new Error(event.message));
      worker.postMessage(job);
    });
  }

  /** Dit la même chose à tous */
  private async tell(job: Job): Promise<void> {
    await Promise.all(this.workers.map((worker) => this.ask(worker, job)));
  }

  /**
   * Soude la carte, puis l'éclaire du même soleil que l'ombre en temps réel (stage.ts) ;
   * `eras` : des univers en plus des siens, pour y poser autre chose ensuite
   */
  async bake(
    plan: Blueprint,
    kit: ArrayBuffer,
    eras: readonly Era[] = [],
  ): Promise<Baked> {
    const made = await this.assemble({ type: "assemble", plan, eras }, kit);
    const [x, y, z] = craftMood(plan.mood).from;
    const far = Math.hypot(x, y, z);
    const light = await this.light(made, [x / far, y / far, z / far]);
    return { plan, made, light };
  }

  private assemble(job: Assemble, kit: ArrayBuffer): Promise<Assembly> {
    const known = this.given === kit;
    this.given = kit;
    return this.ask(this.workers[0]!, known ? job : { ...job, kit });
  }

  /** La lumière de chaque point : 8 nombres, voir bake.ts */
  private async light(
    { samples, blocks, lamps }: Assembly,
    sun: readonly [number, number, number],
  ): Promise<Float32Array> {
    await this.tell({ type: "scene", blocks, samples, lamps, sun });
    const first = await this.share(samples.count, (from, to) => ({
      ...{ type: "direct", from, to },
    }));
    await this.tell({ type: "cache", first });
    return this.share(samples.count, (from, to) => ({
      ...{ type: "bounce", from, to },
    }));
  }

  /** Découpe un calcul ; chaque ouvrier prend le morceau suivant dès qu'il a fini */
  private async share(
    count: number,
    job: (from: number, to: number) => Job,
  ): Promise<Float32Array> {
    const whole = new Float32Array(STRIDE * count);
    let next = 0;
    const toil = async (worker: Worker) => {
      while (next < count) {
        const from = next;
        next = Math.min(count, from + SLICE);
        const part = await this.ask<Float32Array>(worker, job(from, next));
        whole.set(part, STRIDE * from);
      }
    };
    await Promise.all(this.workers.map(toil));
    return whole;
  }

  dismiss(): void {
    this.workers.forEach((worker) => worker.terminate());
  }
}

/** Une demande, et comment y répondre */
interface Order {
  readonly job: Job;
  resolve(answer: unknown): void;
  reject(error: unknown): void;
}

/**
 * L'ouvrier de l'éditeur : il refait la maquette à chaque geste, puis répare et contrôle
 * la carte quand aucune maquette n'attend ; il en invente aussi. Une seule demande en cours, une seule de chaque sorte
 * qui attend : une nouvelle prend sa place. On voit donc avancer un long glissé, et la
 * dernière maquette rendue est toujours celle du dernier plan.
 */
export class ModelMaker {
  private worker: Worker | null = null;
  /** Les fichiers du kit qu'il a reçus, et garde */
  private stocked: readonly string[] = [];
  private now: Order | null = null;
  private readonly next = new Map<Job["type"], Order>();
  private gone = false;

  /** Remplacés dans les tests */
  constructor(
    private readonly make: () => Worker = hire,
    private readonly load: typeof fetchKit = fetchKit,
  ) {}

  /** Nul : une demande plus récente l'a remplacée avant qu'elle commence */
  ask(plan: Blueprint, shown: Shown): Promise<Model | null> {
    return this.order({ type: "model", plan, shown });
  }

  /** Ce qui ne va pas sur cette carte ; nul : un contrôle plus récent l'a remplacé */
  inspect(plan: Blueprint): Promise<Report | null> {
    return this.order({ type: "inspect", plan });
  }

  /** La carte réparée, de ce défaut ou de tous ; nul : rien n'a pu changer */
  repair(plan: Blueprint, fault: Fault | null): Promise<Blueprint | null> {
    return this.order({ type: "repair", plan, fault });
  }

  /**
   * Une carte neuve ; nulle si une autre demande l'a remplacée, même commencée. Les
   * maquettes demandées avant elle ne se montrent plus.
   */
  invent(wish: Wish, seed: number): Promise<Blueprint | null> {
    this.next.get("model")?.resolve(null);
    this.next.delete("model");
    if (this.now && ["model", "invent"].includes(this.now.job.type)) {
      this.now.resolve(null);
    }
    return this.order({ type: "invent", wish, seed });
  }

  dismiss(): void {
    this.gone = true;
    this.worker?.terminate();
    this.now?.resolve(null);
    this.next.forEach((order) => order.resolve(null));
    this.next.clear();
  }

  private order<T>(job: Job): Promise<T | null> {
    if (this.gone) {
      return Promise.resolve(null);
    }
    return new Promise<T | null>((resolve, reject) => {
      this.next.get(job.type)?.resolve(null);
      this.next.set(job.type, { job, resolve, reject });
      void this.toil();
    });
  }

  private async toil(): Promise<void> {
    while (!this.now) {
      const order =
        this.next.get("invent") ??
        this.next.get("model") ??
        this.next.get("repair") ??
        this.next.get("inspect");
      if (!order) {
        return;
      }
      this.next.delete(order.job.type);
      this.now = order;
      try {
        order.resolve(await this.build(order.job));
      } catch (error) {
        // (un ouvrier qui a échoué est remplacé : on ne sait pas ce qu'il sait encore)
        this.worker?.terminate();
        this.worker = null;
        this.stocked = [];
        order.reject(error);
      }
      this.now = null;
    }
  }

  private async build(job: Job): Promise<unknown> {
    const files = new Set(this.stocked);
    if (job.type === "model") {
      // (on peut y poser un bâtiment à tout moment)
      kitFiles(erasOf(job.plan), true).forEach((name) => files.add(name));
    }
    const names = [...files];
    const kit =
      names.length > this.stocked.length ? await this.load(names) : undefined;
    if (this.gone) {
      return null;
    }
    const worker = (this.worker ??= this.make());
    this.stocked = names;
    return new Promise((resolve, reject) => {
      worker.onmessage = ({ data }: MessageEvent<unknown>) => resolve(data);
      worker.onerror = (event) => reject(new Error(event.message));
      worker.postMessage(kit ? { ...job, kit } : job, kit ? [kit] : []);
    });
  }
}
