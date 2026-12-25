import { Injectable, signal } from "@angular/core";
import { type Parcel, unpack } from "./parcel";

/** Le fichier qu'on vient d'ouvrir, le temps de choisir ce qu'on en fait */
@Injectable({ providedIn: "root" })
export class Inbox {
  readonly parcel = signal<Parcel | null>(null);
  /** Ce fichier n'est pas une carte qu'on sait lire */
  readonly failed = signal(false);

  async open(bytes: Uint8Array): Promise<void> {
    const parcel = await unpack(bytes);
    this.parcel.set(parcel);
    this.failed.set(!parcel);
  }

  clear(): void {
    this.parcel.set(null);
    this.failed.set(false);
  }
}
