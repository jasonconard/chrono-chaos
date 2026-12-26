import { InjectionToken } from "@angular/core";
import type { Blueprint } from "../craft/blueprint";
import { LONGEST_MAP_NAME, readBlueprint } from "../craft/read";
import { isPortrait } from "./faces";
import { newCreationId } from "./creations";
import { type Scores, readScores } from "./map-scores";

/** Une carte gardée sur l'appareil */
export interface SavedMap {
  readonly id: string;
  readonly name: string;
  /** Nul : illisible ici. `raw` garde alors ce qui était enregistré */
  readonly plan: Blueprint | null;
  readonly raw?: unknown;
  /** Sa vignette (data:image/webp) ; vide : aucune */
  readonly photo: string;
  /** Prise à la main pendant une visite : elle ne se refait plus toute seule */
  readonly posed?: true;
  /** La dernière modification (ms) */
  readonly touched: number;
  /** La carte telle qu'à l'ouverture de l'éditeur */
  readonly before: Blueprint | null;
  /** Les scores de son défi (game/map-scores.ts) */
  readonly scores?: Scores;
  /** Reçue d'un autre joueur (game/parcel.ts) ; sans elle, la carte est d'ici */
  readonly origin?: Origin;
}

/** D'où vient une carte reçue */
export interface Origin {
  /** Son identité chez son auteur */
  readonly key: string;
  readonly by: string;
  /** L'auteur de la carte dont elle venait déjà */
  readonly after?: string;
  /** Retouchée ici : elle n'est plus tout à fait la sienne */
  readonly changed: boolean;
}

export interface Shelf {
  /** La plus récente d'abord */
  all(): Promise<readonly SavedMap[]>;
  find(id: string): Promise<SavedMap | null>;
  /** Faux : l'appareil a refusé ; la carte reste là jusqu'à la fermeture de la page */
  put(map: SavedMap): Promise<boolean>;
  drop(id: string): Promise<boolean>;
  /** La même sous un nom libre ; nulle si elle est illisible, ou si l'appareil refuse */
  copy(id: string): Promise<SavedMap | null>;
}

export const newMapId = newCreationId;

/** Là où les cartes se rangent ; chaque geste échoue si l'appareil le refuse */
export interface Store {
  all(): Promise<readonly unknown[]>;
  get(id: string): Promise<unknown>;
  put(record: { readonly id: string }): Promise<void>;
  drop(id: string): Promise<void>;
}

/** Une carte sortie du stockage, vérifiée ; une carte abîmée reste dans la liste */
function readSaved(value: unknown): SavedMap | null {
  const from = (value ?? {}) as Record<keyof SavedMap, unknown>;
  const { id, name, plan, photo, posed, touched, before, origin } = from;
  if (typeof id !== "string") {
    return null;
  }
  const read = readBlueprint(plan);
  const scores = readScores(from.scores, read);
  const title = typeof name === "string" ? name.trim() : "";
  return {
    id,
    name: title.slice(0, LONGEST_MAP_NAME) || "Sans nom",
    ...(read ? { plan: read } : { plan: null, raw: plan }),
    photo: isPortrait(photo) ? photo : "",
    ...(isPortrait(photo) && posed === true ? { posed } : {}),
    touched: typeof touched === "number" ? touched : 0,
    before: readBlueprint(before),
    ...(scores ? { scores } : {}),
    ...readOrigin(origin),
  };
}

function readOrigin(value: unknown): Pick<SavedMap, "origin"> {
  const { key, by, after, changed } = (value ?? {}) as Partial<
    Record<keyof Origin, unknown>
  >;
  return typeof key === "string" && typeof by === "string"
    ? {
        origin: {
          ...{ key, by },
          ...(typeof after === "string" ? { after } : {}),
          changed: changed === true,
        },
      }
    : {};
}

const recordOf = ({ raw, ...map }: SavedMap) => ({
  ...map,
  plan: map.plan ?? raw,
});

export class StoredShelf implements Shelf {
  /** Ce que l'appareil a refusé : gardé le temps de la page */
  private readonly unsaved = new Map<string, SavedMap>();

  constructor(private readonly store: Store) {}

  async all(): Promise<readonly SavedMap[]> {
    const kept = await this.store.all().catch(() => []);
    return [
      ...kept
        .flatMap((one) => readSaved(one) ?? [])
        .filter(({ id }) => !this.unsaved.has(id)),
      ...this.unsaved.values(),
    ].sort((a, b) => b.touched - a.touched);
  }

  async find(id: string): Promise<SavedMap | null> {
    return (
      this.unsaved.get(id) ??
      readSaved(await this.store.get(id).catch(() => null))
    );
  }

  async put(map: SavedMap): Promise<boolean> {
    // (avant l'attente : ce qu'on relit entre-temps est déjà la dernière version)
    this.unsaved.set(map.id, map);
    try {
      await this.store.put(recordOf(map));
    } catch {
      return false;
    }
    if (this.unsaved.get(map.id) === map) {
      this.unsaved.delete(map.id);
    }
    return true;
  }

  async drop(id: string): Promise<boolean> {
    try {
      await this.store.drop(id);
    } catch {
      return false;
    }
    this.unsaved.delete(id);
    return true;
  }

  async copy(id: string): Promise<SavedMap | null> {
    const from = await this.find(id);
    if (!from?.plan) {
      return null;
    }
    const name = freeName(from.name, await this.all());
    const copy: SavedMap = {
      ...{ id: newMapId(), name, plan: { ...from.plan, name } },
      ...{ photo: from.photo, touched: Date.now(), before: null },
      ...(from.posed ? { posed: true } : {}),
      ...(from.origin ? { origin: from.origin } : {}),
      ...(from.scores ? { scores: from.scores } : {}),
    };
    try {
      await this.store.put(recordOf(copy));
      return copy;
    } catch {
      return null;
    }
  }
}

/** Ce nom, ou le premier numéro libre derrière s'il est déjà pris */
export const unusedName = (name: string, maps: readonly SavedMap[]): string =>
  maps.some((map) => map.name === name) ? freeName(name, maps) : name;

/** « Le Bar 2 », ou le premier numéro libre */
function freeName(name: string, maps: readonly SavedMap[]): string {
  const base = name.replace(/ \d+$/, "");
  const taken = new Set(maps.map((map) => map.name));
  for (let n = 2; ; n++) {
    const end = ` ${n}`;
    const free = base.slice(0, LONGEST_MAP_NAME - end.length).trim() + end;
    if (!taken.has(free)) {
      return free;
    }
  }
}

/** Le temps de la page seulement : pour les tests */
export class MemoryShelf extends StoredShelf {
  constructor() {
    const kept = new Map<string, unknown>();
    super({
      all: async () => [...kept.values()].map((one) => structuredClone(one)),
      get: async (id) => structuredClone(kept.get(id)),
      put: async (one) => void kept.set(one.id, structuredClone(one)),
      drop: async (id) => void kept.delete(id),
    });
  }
}

const BASE = "chrono-cartes";
const TABLE = "cartes";

/** Le stockage de l'appareil (IndexedDB) : une carte pèse trop pour le stockage local */
class DeviceStore implements Store {
  private base: Promise<IDBDatabase> | null = null;

  all(): Promise<readonly unknown[]> {
    return this.run("readonly", (table) => table.getAll());
  }
  get(id: string): Promise<unknown> {
    return this.run("readonly", (table) => table.get(id));
  }
  async put(record: { readonly id: string }): Promise<void> {
    await this.run("readwrite", (table) => table.put(record));
  }
  drop(id: string): Promise<void> {
    return this.run("readwrite", (table) => table.delete(id));
  }

  private open(): Promise<IDBDatabase> {
    return new Promise((done, fail) => {
      const ask = indexedDB.open(BASE, 1);
      ask.onupgradeneeded = () => {
        ask.result.createObjectStore(TABLE, { keyPath: "id" });
      };
      ask.onsuccess = () => done(ask.result);
      ask.onerror = () => fail(ask.error);
    });
  }

  /** (le système coupe parfois la base en arrière-plan : on la rouvre une fois) */
  private async run<T>(
    mode: IDBTransactionMode,
    act: (table: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> {
    const old = this.base;
    try {
      return await this.attempt(mode, act);
    } catch (error) {
      this.base = null;
      if (!old) {
        throw error;
      }
      return this.attempt(mode, act);
    }
  }

  private async attempt<T>(
    mode: IDBTransactionMode,
    act: (table: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> {
    this.base ??= this.open();
    const deal = (await this.base).transaction(TABLE, mode);
    return new Promise<T>((done, fail) => {
      const request = act(deal.objectStore(TABLE));
      // (écrit seulement quand toute l'opération est finie)
      deal.oncomplete = () => done(request.result);
      deal.onabort = () => fail(deal.error);
    });
  }
}

/** Les cartes de l'appareil ; sans stockage, elles durent le temps de la page */
export const SHELF = new InjectionToken<Shelf>("Les cartes gardées", {
  providedIn: "root",
  factory: () => new StoredShelf(new DeviceStore()),
});
