import { Injectable, computed, inject, signal } from "@angular/core";
import {
  type Blueprint,
  type Choice,
  type House,
  type Rect,
  STOREY,
  type Side,
  type Where,
} from "../../craft/blueprint";
import {
  type DismantleRefusal,
  type Dismantled,
  dismantle,
} from "../../craft/dismantle";
import {
  type HouseSpec,
  houseOf,
  houseRect,
  houseVolume,
} from "../../craft/house-list";
import {
  type HouseRefusal,
  addHouse,
  copyHouse,
  moveHouse,
  removeHouse,
  settleHouse,
} from "../../craft/houses";
import type { Carried as Marks } from "../../render/marks";
import { EditorState } from "./editor-state";

type Spot = Readonly<{ x: number; z: number }>;
type Turn = 0 | 1 | 2 | 3;

/** Un bâtiment en main, pas encore posé */
interface Held {
  readonly name: string;
  readonly id: string;
  /** Son milieu, sous le doigt */
  readonly middle: Spot;
  readonly turn: Turn;
  /** Celui de la carte qu'on déplace ou qu'on copie ; nul : il vient de la bande */
  readonly from: { readonly at: number; readonly copy?: true } | null;
  /** L'étage regardé avant de le prendre */
  readonly level: number;
}

const REFUSED: Readonly<Record<HouseRefusal, string>> = {
  outside: "Hors du terrain",
  occupied: "La place est prise",
  ground: "Un bâtiment se pose au rez-de-chaussée",
  uneven: "Le sol n’est pas plat ici",
  most: "Il y a déjà trop de bâtiments",
};
/** Pourquoi il ne se démonte pas */
const WHOLE: Readonly<Record<DismantleRefusal, string>> = {
  outside: "Ses salles sortiraient du terrain",
  occupied: "Une salle voisine gêne : écartez-la d’abord",
  stairs: "Un escalier serait bouché : dégagez ses abords d’abord",
  uneven: "Le sol n’est pas plat ici",
  most: "La carte aurait trop de salles ou d’objets",
};
const GROUNDLESS =
  "Cette carte n’a pas de terrain : aucun bâtiment ne peut s’y poser";
/** Les côtés, dans le sens des aiguilles */
const AROUND: readonly Side[] = ["n", "e", "s", "w"];
const FACING: Readonly<Record<Side, string>> = {
  ...{ n: "Façade au nord", e: "Façade à l’est" },
  ...{ s: "Façade au sud", w: "Façade à l’ouest" },
};
/** Un bâtiment neuf cherche une place libre jusque-là, de proche en proche (cases) */
const WIDE = 16;
const PACE = 4;
/** À mi-chemin de deux cases, un quart de tour et son retour ne se décalent pas (cases) */
const TINY = 0.01;

const facing = ({ front }: HouseSpec, turn: Turn): Side =>
  AROUND[(AROUND.indexOf(front) + turn) % 4]!;

const middleOf = ({ x, z, w, d }: Rect): Spot => ({
  x: x + w / 2,
  z: z + d / 2,
});

/** Le milieu où il se posera, quand il est sous le doigt là : ses coins sont sur la grille */
function centred({ x, z }: Spot, id: string, turn: Turn, level: number): Where {
  const { w, d } = houseRect({ id, x: 0, z: 0, turn: turn || undefined });
  const by = turn % 2 ? -TINY : TINY;
  return {
    x: Math.round(x - w / 2 + by) + w / 2,
    z: Math.round(z - d / 2 + by) + d / 2,
    level,
  };
}

/** Les bâtiments connus : les prendre, les poser, les déplacer */
@Injectable()
export class HouseState {
  private readonly state = inject(EditorState);

  readonly held = signal<Held | null>(null);
  /** Pourquoi cette carte n'en accepte pas ; vide : elle en accepte */
  readonly off = computed(() => (this.state.plan().ground ? "" : GROUNDLESS));

  /** Celui qui est choisi dans la carte */
  readonly house = computed((): House | null => {
    const picked = this.state.picked();
    return picked?.kind === "house"
      ? (this.state.plan().houses?.[picked.at] ?? null)
      : null;
  });
  /** Le bâtiment choisi, démonté pour voir : dans quelle carte, et ce qu'elle deviendrait */
  private readonly trial = signal<{
    readonly plan: Blueprint;
    readonly picked: Choice;
    readonly done: Dismantled;
  } | null>(null);
  /** Nul dès qu'on choisit autre chose, ou que la carte change */
  readonly apart = computed((): Dismantled | null => {
    const [trial, { state }] = [this.trial(), this];
    return trial?.plan === state.plan() && trial.picked === state.picked()
      ? trial.done
      : null;
  });
  /** Une fois démonté, la place que prendrait la carte ; nulle : on ne sait pas encore */
  private readonly share = computed(() => {
    const apart = this.apart();
    return apart && this.state.shareOf(apart.plan);
  });
  /** Pourquoi on ne peut pas le démonter pour de bon ; vide : rien ne l'empêche */
  readonly why = computed((): string => {
    const share = this.share() ?? 0;
    return share > 1
      ? `Il n’y a plus assez de place : la carte en prendrait ${Math.max(101, Math.round(100 * share))} %`
      : "";
  });
  readonly fits = computed(() => this.share() !== null && !this.why());
  readonly name = computed(
    () => this.held()?.name ?? houseOf(this.house()?.id ?? "")?.name ?? "",
  );

  /** Où se pose ce qu'on tient, et pourquoi pas ; ne change que d'une case à l'autre */
  private readonly landed = computed(
    () => {
      const one = this.held();
      return one && this.settle(one, one.middle);
    },
    {
      equal: (a, b) =>
        a === b ||
        (!!a &&
          a.refused === b?.refused &&
          (["id", "x", "z", "turn", "level"] as const).every(
            (key) => a.house[key] === b.house[key],
          )),
    },
  );
  readonly ready = computed(() => this.landed()?.refused === null);
  /** Les cases qu'il prendrait */
  readonly frame = computed((): Rect | null => {
    const landed = this.landed();
    return landed && houseRect(landed.house);
  });
  /** Ce que la maquette montre : ce qu'on tient y est déjà, s'il se pose */
  readonly seen = computed((): Blueprint | null => {
    const apart = this.apart();
    if (apart) {
      return apart.plan;
    }
    const [landed, from] = [this.landed(), this.held()?.from];
    if (!landed) {
      return null;
    }
    const plan = this.state.plan();
    return landed.refused === null
      ? this.built(plan, landed.house)
      : from && !from.copy
        ? removeHouse(plan, from.at)
        : plan;
  });
  /** Ce que la bulle en dit */
  readonly word = computed((): string => {
    const [one, landed] = [this.held(), this.landed()];
    return !one || !landed
      ? ""
      : landed.refused
        ? REFUSED[landed.refused]
        : FACING[facing(houseOf(one.id)!, one.turn)];
  });
  /** Sa boîte : bleue s'il tient là ou s'il est choisi, rouge sinon */
  readonly marks = computed((): Marks | null => {
    const landed = this.landed();
    const house = landed?.house ?? this.house();
    if (!house) {
      return null;
    }
    const { x, z, w, d, level, tall } = houseVolume(house);
    // (sur un plateau d'un étage, même en regardant le rez-de-chaussée)
    const low = level * STOREY;
    const floor = [
      ...[
        [x, z],
        [x + w, z],
      ],
      ...[
        [x + w, z + d],
        [x, z + d],
      ],
    ] as [number, number][];
    return {
      outlines: [{ floor, low, high: low + tall * STOREY }],
      ok: landed?.refused ? false : null,
      guide: null,
    };
  });

  /** Prend un bâtiment de la bande, façade au sud, à la première place libre */
  take({ id, name, front }: HouseSpec, middle: Spot): void {
    const { state } = this;
    if (state.isFull()) {
      return;
    }
    const turn = ((AROUND.indexOf("s") - AROUND.indexOf(front) + 4) %
      4) as Turn;
    const level = this.held()?.level ?? state.level();
    state.choose(null);
    this.hold(
      { ...{ name, id, turn, level }, from: null },
      ringsAround(middle),
    );
  }

  /** Décolle celui qui est choisi, pour le mettre ailleurs */
  move(): void {
    this.lift((rect) => [middleOf(rect)]);
  }

  /** Une copie en main, à la première place libre à côté : à l'est d'abord */
  copy(): void {
    if (!this.state.isFull()) {
      this.lift((rect) => {
        const { x, z } = middleOf(rect);
        const { w, d } = rect;
        return [
          ...[
            { x: x + w, z },
            { x, z: z + d },
          ],
          ...[
            { x: x - w, z },
            { x, z: z - d },
          ],
        ];
      }, true);
    }
  }

  /** Amène son milieu à cet endroit (m) */
  aim(x: number, z: number): void {
    this.held.update((one) => one && { ...one, middle: { x, z } });
  }

  /** Un quart de tour : celui qu'on tient, ou celui qui est choisi, sur place */
  turn(): void {
    const inHand = !!this.held();
    if (!inHand) {
      this.move();
    }
    this.held.update(
      (one) => one && { ...one, turn: ((one.turn + 1) % 4) as Turn },
    );
    if (!inHand && this.ready()) {
      this.put();
    }
  }

  /** Montre les salles qu'il deviendrait ; dit pourquoi si ce n'est pas possible */
  dismantle(): void {
    const [picked, { state }] = [this.state.picked(), this];
    if (!this.house() || !picked || this.held()) {
      return;
    }
    const plan = state.plan();
    const done = dismantle(plan, picked.at);
    if ("refused" in done) {
      state.say(WHOLE[done.refused]);
    } else {
      this.trial.set({ plan, picked, done });
    }
  }

  /** Le démonte pour de bon : une seule étape, qui se défait d'un coup */
  private split({ plan, picked }: Dismantled): boolean {
    if (this.why()) {
      this.state.say(this.why());
    }
    if (!this.fits()) {
      return false;
    }
    this.trial.set(null);
    this.state.commit({ plan, picked });
    return true;
  }

  /** Vrai : posé, ou démonté */
  put(): boolean {
    const apart = this.apart();
    if (apart) {
      return this.split(apart);
    }
    const [one, landed, { state }] = [this.held(), this.landed(), this];
    if (!one || !landed) {
      return false;
    }
    if (landed.refused) {
      state.say(REFUSED[landed.refused]);
      return false;
    }
    const { house } = landed;
    const plan = state.plan();
    const old = one.from && plan.houses![one.from.at]!;
    if (old && !one.from!.copy && isSame(old, house)) {
      this.cancel();
      return true;
    }
    const next = this.built(plan, house);
    const at = next.houses!.findIndex((other) => isSame(other, house));
    this.held.set(null);
    // (un neuf se regarde d'en bas ; les autres, de l'étage où on les a pris)
    if (one.from) {
      state.level.set(one.level);
    }
    state.commit({ plan: next, picked: { kind: "house", at } });
    return true;
  }

  /** Le repose où il était, ou le rend à la bande ; démonté pour voir, il se remonte */
  cancel(): void {
    this.trial.set(null);
    const one = this.held();
    this.held.set(null);
    if (one) {
      this.state.level.set(one.level);
      if (one.from) {
        this.state.choose({ kind: "house", at: one.from.at });
      }
    }
  }

  private lift(where: (rect: Rect) => readonly Spot[], copy?: true): void {
    const [house, picked, { state }] = [
      ...([this.house(), this.state.picked(), this] as const),
    ];
    if (house && picked && !this.held() && !this.apart()) {
      const { id, turn = 0 } = house;
      const from = { at: picked.at, ...(copy ? { copy } : {}) };
      this.hold(
        { ...{ id, turn, from }, name: this.name(), level: state.level() },
        where(houseRect(house)),
      );
    }
  }

  /** Le prend en main, à la première de ces places où il tient */
  private hold(one: Omit<Held, "middle">, places: readonly Spot[]): void {
    this.state.level.set(0);
    const free = places.find((middle) => !this.settle(one, middle).refused);
    // (on le reprend là où l'aimant l'a mis)
    const { house } = this.settle(one, free ?? places[0]!);
    this.held.set({ ...one, middle: middleOf(houseRect(house)) });
  }

  private settle({ id, turn, from }: Omit<Held, "middle">, middle: Spot) {
    const { state } = this;
    const at = centred(middle, id, turn, state.level());
    const own = from && !from.copy ? from.at : undefined;
    return settleHouse(state.lattice(), id, at, turn, own);
  }

  /** La carte avec lui, là */
  private built(plan: Blueprint, house: House): Blueprint {
    const { from } = this.held()!;
    return !from
      ? addHouse(plan, house)
      : from.copy
        ? copyHouse(plan, from.at, house)
        : moveHouse(plan, from.at, house);
  }
}

const isSame = (a: House, b: House): boolean =>
  a.x === b.x && a.z === b.z && (a.turn ?? 0) === (b.turn ?? 0);

/** Cet endroit, puis les places autour, de la plus proche à la plus lointaine */
function ringsAround({ x, z }: Spot): readonly Spot[] {
  const wide = (2 * WIDE) / PACE + 1;
  return Array.from({ length: wide ** 2 }, (_, k) => ({
    x: x + (k % wide) * PACE - WIDE,
    z: z + Math.floor(k / wide) * PACE - WIDE,
  })).sort(
    (a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z),
  );
}
