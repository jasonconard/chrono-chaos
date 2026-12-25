import type { Blueprint } from "../craft/blueprint";
import type { Baked } from "../craft/workshop";
import { CraftCrew, fetchKit } from "./craft-crew";

interface Order {
  readonly plan: Blueprint;
  resolve(baked: Baked | null): void;
  reject(error: unknown): void;
}

/**
 * Refait la carte et sa lumière pendant qu'on visite : une demande en cours, et la dernière
 * seulement attend. Les ouvriers restent d'une demande à l'autre.
 */
export class Relight {
  private crew: CraftCrew | null = null;
  private kit: ArrayBuffer | null = null;
  private now: Order | null = null;
  private next: Order | null = null;
  private gone = false;

  /** Remplacés dans les tests */
  constructor(
    private readonly make: () => CraftCrew = () => new CraftCrew(),
    private readonly load: (houses: boolean) => Promise<ArrayBuffer> = fetchKit,
  ) {}

  /**
   * Nul : une demande plus récente l'a remplacée, ou on a tout arrêté. Une carte impossible
   * échoue, et n'empêche pas la suivante.
   */
  ask(plan: Blueprint): Promise<Baked | null> {
    if (this.gone) {
      return Promise.resolve(null);
    }
    return new Promise((resolve, reject) => {
      this.next?.resolve(null);
      this.next = { plan, resolve, reject };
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
        const kit = (this.kit ??= await this.load(
          // (une visite ne pose pas de bâtiment)
          !!order.plan.houses?.length,
        ));
        if (this.gone) {
          return;
        }
        this.crew ??= this.make();
        order.resolve(await this.crew.bake(order.plan, kit));
      } catch (error) {
        // (on ne sait pas où en sont les autres ouvriers : on les remplace tous)
        this.crew?.dismiss();
        this.crew = null;
        order.reject(error);
      }
      this.now = null;
    }
  }
}
