import { STRIDE } from "../craft/bake";
import type { Blueprint } from "../craft/blueprint";
import type { Fault, Report } from "../craft/check";
import type { Wish } from "../craft/invent";
import type { Model, Shown } from "../craft/model";
import type { Assembly, Baked, Job } from "../craft/workshop";
import { KIT, KIT_HOUSES } from "./kit-files";
import { craftMood } from "./moods";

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
  /** Le premier a reçu le kit, et le garde */
  private stocked = false;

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

  /** Soude la carte, puis l'éclaire du même soleil que l'ombre en temps réel (stage.ts) */
  async bake(plan: Blueprint, kit: ArrayBuffer): Promise<Baked> {
    const made = await this.assemble(plan, kit);
    const [x, y, z] = craftMood(plan.mood).from;
    const far = Math.hypot(x, y, z);
    const light = await this.light(made, [x / far, y / far, z / far]);
    return { plan, made, light };
  }

  private assemble(plan: Blueprint, kit: ArrayBuffer): Promise<Assembly> {
    const job: Job = { type: "assemble", plan };
    const first = !this.stocked;
    this.stocked = true;
    return this.ask(this.workers[0]!, first ? { ...job, kit } : job);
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

/** Le kit, puis ses bâtiments s'il en faut, bout à bout (readKit, dans kit.ts) */
export async function fetchKit(houses = true): Promise<ArrayBuffer> {
  const files = await Promise.all(
    [KIT, ...(houses ? [KIT_HOUSES] : [])].map(async (name) => {
      const answer = await fetch(`${name}.glb`);
      if (!answer.ok) {
        throw new Error(`Le kit ne se charge pas (${answer.status})`);
      }
      return answer.arrayBuffer();
    }),
  );
  return files.length === 1 ? files[0]! : new Blob(files).arrayBuffer();
}

/**
 * L'ouvrier de l'éditeur : il refait la maquette à chaque geste, puis répare et contrôle
 * la carte quand aucune maquette n'attend ; il en invente aussi. Une seule demande en cours, une seule de chaque sorte
 * qui attend : une nouvelle prend sa place. On voit donc avancer un long glissé, et la
 * dernière maquette rendue est toujours celle du dernier plan.
 */
export class ModelMaker {
  private worker: Worker | null = null;
  /** Il a reçu le kit, et le garde */
  private stocked = false;
  private now: Order | null = null;
  private readonly next = new Map<Job["type"], Order>();
  private gone = false;

  /** Remplacés dans les tests */
  constructor(
    private readonly make: () => Worker = hire,
    private readonly load: () => Promise<ArrayBuffer> = fetchKit,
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
        this.stocked = false;
        order.reject(error);
      }
      this.now = null;
    }
  }

  private async build(job: Job): Promise<unknown> {
    const kit =
      job.type === "model" && !this.stocked ? await this.load() : undefined;
    if (this.gone) {
      return null;
    }
    const worker = (this.worker ??= this.make());
    this.stocked ||= !!kit;
    return new Promise((resolve, reject) => {
      worker.onmessage = ({ data }: MessageEvent<unknown>) => resolve(data);
      worker.onerror = (event) => reject(new Error(event.message));
      worker.postMessage(kit ? { ...job, kit } : job, kit ? [kit] : []);
    });
  }
}
