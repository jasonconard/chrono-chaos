import type { Blueprint, Era } from "../craft/blueprint";
import { erasOf } from "../craft/sheets";
import type { Baked } from "../craft/workshop";
import { CraftCrew } from "./craft-crew";
import { fetchKit, kitFiles } from "./kit-files";

interface Order {
  readonly plan: Blueprint;
  readonly eras: readonly Era[];
  resolve(baked: Baked | null): void;
  reject(error: unknown): void;
}

/**
 * Refait la carte et sa lumière pendant qu'on visite : une demande en cours, et la dernière
 * seulement attend. Les ouvriers restent d'une demande à l'autre.
 */
export class Relight {
  private crew: CraftCrew | null = null;
  /** Le kit, et les fichiers qui le font : il en vient d'autres avec un univers de plus */
  private kit: ArrayBuffer | null = null;
  private files: readonly string[] = [];
  private now: Order | null = null;
  private next: Order | null = null;
  private gone = false;

  /** Remplacés dans les tests */
  constructor(
    private readonly make: () => CraftCrew = () => new CraftCrew(),
    private readonly load: typeof fetchKit = fetchKit,
  ) {}

  /**
   * Nul : une demande plus récente l'a remplacée, ou on a tout arrêté. Une carte impossible
   * échoue, et n'empêche pas la suivante. `eras` : les univers de la visite, en plus.
   */
  ask(plan: Blueprint, eras: readonly Era[] = []): Promise<Baked | null> {
    if (this.gone) {
      return Promise.resolve(null);
    }
    return new Promise((resolve, reject) => {
      this.next?.resolve(null);
      this.next = { plan, eras, resolve, reject };
      void this.toil();
    });
  }

  dismiss(): void {
    this.gone = true;
    this.crew?.dismiss();
    this.crew = null;
    this.now?.resolve(null);
    this.next?.resolve(null);
    this.next = null;
  }

  private async toil(): Promise<void> {
    while (!this.now && this.next) {
      const order = this.next;
      [this.now, this.next] = [order, null];
      try {
        const { plan, eras } = order;
        const kit = await this.stock(plan, eras);
        if (this.gone) {
          return;
        }
        this.crew ??= this.make();
        order.resolve(await this.crew.bake(plan, kit, eras));
      } catch (error) {
        // (on ne sait pas où en sont les autres ouvriers : on les remplace tous)
        this.crew?.dismiss();
        this.crew = null;
        order.reject(error);
      }
      this.now = null;
    }
  }

  /** Le kit de cette carte ; le même tant qu'il suffit */
  private async stock(
    plan: Blueprint,
    eras: readonly Era[],
  ): Promise<ArrayBuffer> {
    const files = new Set(this.files);
    kitFiles([...erasOf(plan), ...eras], !!plan.houses?.length).forEach(
      (name) => files.add(name),
    );
    if (!this.kit || files.size > this.files.length) {
      const names = [...files];
      this.kit = await this.load(names);
      this.files = names;
    }
    return this.kit;
  }
}
