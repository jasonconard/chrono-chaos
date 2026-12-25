import { STRIDE, cacheOf } from "../craft/bake";
import type { Blueprint } from "../craft/blueprint";
import type { Assembly, Job } from "../craft/workshop";

/** Points d'un morceau : assez petits pour que les ouvriers finissent ensemble */
const SLICE = 3000;

/**
 * Les ouvriers qui soudent et éclairent une carte hors du fil principal : l'écran ne se
 * fige pas. Un cœur reste au jeu ; au-delà de quatre, un téléphone n'y gagne plus.
 */
export class CraftCrew {
  private readonly workers: readonly Worker[];

  constructor() {
    const cores = navigator.hardwareConcurrency || 4;
    const count = Math.max(1, Math.min(4, cores - 1));
    this.workers = Array.from(
      { length: count },
      () =>
        new Worker(new URL("./craft.worker", import.meta.url), {
          type: "module",
        }),
    );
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

  assemble(plan: Blueprint, kit: ArrayBuffer): Promise<Assembly> {
    return this.ask(this.workers[0]!, { type: "assemble", plan, kit });
  }

  /** La lumière de chaque point : 8 nombres, voir bake.ts */
  async light(
    { samples, blocks, lamps }: Assembly,
    sun: readonly [number, number, number],
  ): Promise<Float32Array> {
    await this.tell({ type: "scene", blocks, samples, lamps, sun });
    const first = await this.share(samples.count, (from, to) => ({
      ...{ type: "direct", from, to },
    }));
    await this.tell({ type: "cache", cache: cacheOf(samples, first) });
    return this.share(samples.count, (from, to) => ({
      ...{ type: "bounce", from, to },
      first: first.slice(STRIDE * from, STRIDE * to),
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
