import { Injectable, inject, signal } from "@angular/core";
import { SHELF, type SavedMap } from "../game/map-shelf";
import { challenged } from "../game/map-scores";
import { type Parcel, keepParcel, keptOf } from "../game/parcel";

/** `free` : à prendre ; `refused` : l'appareil n'en a pas voulu */
export type Keeping = "free" | "kept" | "refused";

/** « Garder cette carte », du salon jusqu'à l'écran des scores */
@Injectable({ providedIn: "root" })
export class KeeperService {
  /** Nul : pas de carte à garder, ou pas encore cherchée */
  readonly state = signal<Keeping | null>(null);
  private readonly shelf = inject(SHELF);
  private parcel: Parcel | null = null;
  private busy = false;
  /** Celles que l'appareil a refusées : là jusqu'à la fermeture de la page, pas gardées */
  private readonly refused = new Set<string>();

  /** La carte d'un ami qu'on a sous les yeux, ou une carte inventée ; nulle : aucune */
  async look(parcel: Parcel | null): Promise<void> {
    if (parcel !== this.parcel) {
      this.parcel = parcel;
      this.state.set(null);
    }
    const kept = parcel && (await this.find(parcel));
    if (parcel && parcel === this.parcel) {
      this.state.set(
        !kept ? "free" : this.refused.has(kept.id) ? "refused" : "kept",
      );
    }
  }

  async keep(): Promise<void> {
    const { parcel, shelf, refused } = this;
    if (!parcel || this.busy || this.state() === "kept") {
      return;
    }
    this.busy = true;
    // (refusée une première fois, elle attend en mémoire : on la réécrit)
    const here = await this.find(parcel);
    const done = here
      ? await shelf.put(challenged(here, parcel.score ?? null))
      : await keepParcel(shelf, parcel);
    const kept = await this.find(parcel);
    if (kept) {
      refused[done ? "delete" : "add"](kept.id);
    }
    this.busy = false;
    if (parcel === this.parcel) {
      this.state.set(done ? "kept" : "refused");
    }
  }

  private async find(parcel: Parcel): Promise<SavedMap | null> {
    return keptOf(await this.shelf.all(), parcel);
  }
}
