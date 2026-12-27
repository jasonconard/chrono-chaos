import { Injectable, computed, inject, signal } from "@angular/core";
import { type Blueprint, STOREY, type Thing } from "../../craft/blueprint";
import { furnish } from "../../craft/furnish";
import type { Lattice } from "../../craft/lattice";
import { type Lot, settleLot } from "../../craft/lots";
import { type ObjectSpec, objectOf } from "../../craft/objects";
import {
  type Snap,
  type ThingRefusal,
  isSquare,
  liftOf,
  settleThing,
} from "../../craft/settle-thing";
import { type Ray, storeyOf } from "../../craft/pick";
import { latticeFor } from "../../craft/retouch";
import { MOST_PLACARDS, isPlacard, withText } from "../../craft/placards";
import {
  addThing,
  moveThing,
  removeThing,
  ridersOf,
  swapThing,
  topAt,
} from "../../craft/things";
import type { Carried as Marks } from "../../render/marks";
import { EditorState } from "./editor-state";
import { outlineOf, spanOf } from "./outline";

type Spot = Readonly<{ x: number; z: number }>;
export type Shelf = "lots" | ObjectSpec["family"];

/** Un objet ou un lot en main, pas encore posé */
interface Carried {
  readonly name: string;
  readonly what: { readonly piece: string } | { readonly lot: Lot };
  /** S'il est déjà dans la carte : son rang, et l'étage d'où il vient */
  readonly from: { readonly at: number; readonly level: number } | null;
  /** La carte sans lui */
  readonly base: Lattice;
  readonly middle: Spot;
  /** Pendant la visite, la hauteur qu'on regarde, depuis le sol de l'étage (m) */
  readonly look?: number;
  /** Degrés pour un objet, quarts de tour pour un lot ; nul : l'aimant choisit */
  readonly turn: number | null;
  /** De combien on l'avait monté ou descendu (m) */
  readonly lift: number;
  /** Ce qui est écrit dessus : une copie le garde */
  readonly text?: string;
}

/** Une salle qu'on vient de meubler : un autre appui essaie un autre arrangement */
interface Furnished {
  readonly at: number;
  readonly before: Blueprint;
  readonly after: Blueprint;
  readonly seed: number;
  readonly budget: number;
}

const REFUSED: Readonly<Record<ThingRefusal, string>> = {
  outside: "Il faut un sol en dessous",
  uneven: "Le sol n’est pas plat ici",
  wall: "Il lui faut un mur",
  taken: "La place est prise",
  door: "Il boucherait le passage",
  stairs: "Il boucherait l’escalier",
  full: "La carte est pleine",
  crowd: "Il n’en faut pas plus",
};
const SNAPPED: Readonly<Record<Exclude<Snap, null>, string>> = {
  middle: "Centré sur le mur",
  wall: "Contre le mur",
  corner: "Dans le coin",
  ceiling: "Au plafond",
  top: "Posé dessus",
  grid: "Posé au sol",
};
/** Un appui sur « Tourner » : un quart pour un meuble, un huitième pour le reste (degrés) */
const EIGHTH = 45;
/** Reposé aussi près de son ancienne place, un objet y retourne (m) */
const HOME = 0.3;
/** Sous le plafond (m) */
const SLAB = 0.4;

/** Meubles, lampes, objets et lots : les prendre, les poser, les changer */
@Injectable()
export class DecorState {
  private readonly state = inject(EditorState);

  readonly shelf = signal<Shelf>("lots");
  /** On choisit par quoi remplacer l'objet */
  readonly swapping = signal(false);
  /** Le réglage de hauteur est ouvert */
  readonly raising = signal(false);
  readonly magnet = signal(true);
  readonly carried = signal<Carried | null>(null);
  /** La pancarte dont on change le texte : son rang */
  private readonly inked = signal<number | null>(null);
  readonly writing = computed(() => this.board() !== null);
  /** Cette pancarte */
  readonly board = computed((): Thing | null => {
    const at = this.inked();
    const thing = at === null ? null : this.state.plan().things?.[at];
    return thing && isPlacard(thing) ? thing : null;
  });
  private furnished: Furnished | null = null;

  /** L'objet choisi dans la carte */
  readonly thing = computed((): Thing | null => {
    const picked = this.state.picked();
    return picked?.kind === "thing"
      ? (this.state.plan().things?.[picked.at] ?? null)
      : null;
  });
  readonly spec = computed(() => {
    const thing = this.thing();
    return thing && (objectOf(thing.piece) ?? null);
  });

  /** Où se pose ce qu'on tient, et pourquoi pas */
  readonly landed = computed(() => {
    const one = this.carried();
    if (!one) {
      return null;
    }
    const { base, what, middle, turn, lift, look, from, text } = one;
    const at = { ...middle, level: this.floor() };
    if ("lot" in what) {
      const lot = settleLot(base, what.lot, at, turn);
      return { ...lot, snap: null, guide: null };
    }
    const { thing, refused, snap, guide } = settleThing(base, what.piece, at, {
      ...{ magnet: this.magnet(), turn, lift, look },
      scale: from ? this.state.plan().things?.[from.at]?.scale : undefined,
    });
    // (un meuble d'origine est parfois plus près d'un mur que l'aimant ne l'accepte)
    const home = refused && this.homeOf(one);
    if (home) {
      return { things: [home], refused: null, snap: null, guide: null };
    }
    const written = text ? { ...thing, text } : thing;
    return { things: [written], refused, snap, guide };
  });
  /** Ce que la bulle en dit */
  readonly word = computed((): string => {
    const { refused, snap } = this.landed() ?? { refused: null, snap: null };
    return refused ? REFUSED[refused] : snap ? SNAPPED[snap] : "Posé là";
  });

  /** Ce que la maquette dessine à part, là où ça se poserait */
  readonly drawn = computed((): readonly Thing[] => {
    const [one, landed] = [this.carried(), this.landed()];
    if (!one || !landed) {
      return [];
    }
    if (!one.from) {
      return landed.things;
    }
    // (ce qui est posé dessus vient avec)
    const plan = this.state.plan();
    const { at } = one.from;
    const moved = moveThing(plan, at, landed.things[0]!).things ?? [];
    return [at, ...ridersOf(plan, at)].flatMap((k) => moved[k] ?? []);
  });
  readonly marks = computed((): Marks | null => {
    const landed = this.landed();
    const chosen = this.thing();
    const things = landed?.things ?? (chosen ? [chosen] : []);
    if (things.length === 0) {
      return null;
    }
    const outlines = things.flatMap((thing) => {
      const spec = objectOf(thing.piece);
      return spec ? outlineOf(thing, spec.box) : [];
    });
    const guide = landed?.guide ?? null;
    return {
      outlines,
      ok: landed ? !landed.refused : null,
      guide: guide && { ...guide, level: this.floor() },
    };
  });

  /** L'objet qu'on déplace, tel qu'il était, tant que le doigt ne l'a presque pas bougé */
  private homeOf({ from, middle, turn }: Carried): Thing | null {
    const old = from && this.state.plan().things?.[from.at];
    const same =
      old &&
      from.level === this.floor() &&
      turn === (old.turn ?? 0) &&
      Math.hypot(middle.x - old.x, middle.z - old.z) < HOME;
    return same ? old : null;
  }

  /** L'étage du sol où est ce qu'on tient */
  private floor(): number {
    const [one, level] = [this.carried(), this.state.level()];
    return one ? storeyOf(one.base, one.middle, level) : level;
  }

  /** Prend un objet ou un lot de la bande, ou le met à la place de celui qui est choisi */
  take(what: ObjectSpec | Lot, middle: Spot): void {
    const { state } = this;
    if (this.swapping() && "hold" in what) {
      this.swap(what.id);
      return;
    }
    if (state.isFull()) {
      return;
    }
    const base = state.lattice();
    state.choose(null);
    this.carried.set({
      ...{ name: what.name, from: null, middle, base, turn: null, lift: 0 },
      what: "hold" in what ? { piece: what.id } : { lot: what },
    });
  }

  /** Décolle l'objet choisi, avec ce qui est dessus */
  lift(): void {
    const [thing, picked] = [this.thing(), this.state.picked()];
    if (thing && picked) {
      const { x, z, level = 0, turn = 0, piece, text } = thing;
      this.raising.set(false);
      this.carried.set({
        ...{ name: this.spec()?.name ?? "Objet", what: { piece } },
        from: { at: picked.at, level },
        base: latticeFor(
          removeThing(this.state.plan(), picked.at),
          this.state.lattice(),
        ),
        ...{ middle: { x, z }, turn, text },
        lift: liftOf(this.state.lattice(), thing),
      });
    }
  }

  /** Le dessus du meuble sous ce rayon, si ce qu'on tient peut s'y poser */
  over(ray: Ray): Spot | null {
    const one = this.carried();
    // (en plein air, un meuble du plateau se touche aussi d'en bas)
    const levels = one ? [this.floor(), this.state.level()] : [];
    const [level = 0, spot] =
      levels
        .map((at) => [at, topAt(one!.base.plan, ray, at)] as const)
        .find(([, top]) => top) ?? [];
    if (!one || !spot || "lot" in one.what) {
      return null;
    }
    const { snap } = settleThing(
      ...([one.base, one.what.piece, { ...spot, level }] as const),
      { magnet: this.magnet(), turn: one.turn, lift: one.lift },
    );
    return snap === "top" ? spot : null;
  }

  /** `look` : la hauteur visée, pour ce qui s'accroche au mur (m) */
  aim(x: number, z: number, look?: number): void {
    this.carried.update((one) => one && { ...one, middle: { x, z }, look });
  }

  /** Vrai : posé. Un objet déplacé reste choisi ; après un neuf, on en prend un autre */
  put(): boolean {
    const [one, landed] = [this.carried(), this.landed()];
    if (!one || !landed) {
      return false;
    }
    if (landed.refused) {
      this.state.say(REFUSED[landed.refused]);
      return false;
    }
    const { state } = this;
    const { from } = one;
    let plan = state.plan();
    if (from) {
      plan = moveThing(plan, from.at, landed.things[0]!);
    } else {
      for (const thing of landed.things) {
        plan = addThing(plan, thing).plan;
      }
    }
    this.carried.set(null);
    // (une pancarte neuve n'a encore rien à dire)
    const [thing] = landed.things;
    const blank = !from && !!thing && isPlacard(thing) && !thing.text;
    const at = from?.at ?? (blank ? plan.things!.length - 1 : null);
    state.commit({ plan, picked: at === null ? null : { kind: "thing", at } });
    this.inked.set(blank ? at : null);
    return true;
  }

  /** Repose l'objet où il était, ou rend le neuf à la bande */
  cancel(): void {
    const from = this.carried()?.from;
    this.carried.set(null);
    if (from) {
      this.state.level.set(from.level);
      this.state.choose({ kind: "thing", at: from.at });
    }
  }

  /** Tourne ce qu'on tient, ou l'objet choisi sur place */
  turn(): void {
    const [one, thing] = [this.carried(), this.thing()];
    if (one && "lot" in one.what) {
      this.carried.set({ ...one, turn: ((one.turn ?? 0) + 1) % 4 });
    } else if (one) {
      const landed = this.landed()!.things[0]!;
      this.carried.set({ ...one, turn: spun(landed) });
    } else if (thing) {
      this.change({ ...thing, turn: spun(thing) || undefined }, "turn");
    }
  }

  /** Monte ou descend l'objet choisi, entre le sol et le plafond */
  raise(by: number): void {
    const [thing, spec] = [this.thing(), this.spec()];
    if (thing && spec) {
      const top = STOREY - SLAB - spanOf(spec.box).high;
      const high = Math.max(0, Math.min(top, (thing.y ?? 0) + by));
      const y = Math.round(high * 100) / 100;
      this.change({ ...thing, y: y || undefined }, "raise");
    }
  }

  /** Une copie dans la main, à la première place libre à côté */
  copy(): void {
    const [thing, spec, base] = [
      ...([this.thing(), this.spec(), this.state.lattice()] as const),
    ];
    if (!thing || !spec || this.state.isFull()) {
      return;
    }
    const { x, z, level = 0, turn = 0, piece, text } = thing;
    const { wide, deep } = spanOf(spec.box);
    const by = Math.max(wide, deep) + 0.1;
    const lift = liftOf(base, thing);
    const options = { magnet: this.magnet(), turn, lift };
    const beside = [
      ...[
        { x: x + by, z },
        { x: x - by, z },
      ],
      ...[
        { x, z: z + by },
        { x, z: z - by },
      ],
    ];
    const free = beside.find((at) => {
      const settled = settleThing(base, piece, { ...at, level }, options);
      // (l'aimant ne doit pas le ramener sur l'original)
      const far = Math.hypot(settled.thing.x - x, settled.thing.z - z);
      return !settled.refused && far > 0.2;
    });
    this.state.choose(null);
    this.carried.set({
      ...{ name: spec.name, what: { piece }, from: null, base, turn, lift },
      text,
      middle: free ?? beside[0]!,
    });
  }

  /** On va écrire sur la pancarte choisie */
  compose(): void {
    const picked = this.state.picked();
    this.inked.set(picked?.kind === "thing" ? picked.at : null);
  }

  /** Referme la fenêtre, le texte reste comme il était */
  closeText(): void {
    this.inked.set(null);
  }

  /** Écrit ce texte sur elle ; vide, elle redevient vierge */
  write(typed: string): void {
    const at = this.inked();
    this.inked.set(null);
    if (at === null) {
      return;
    }
    const { state } = this;
    const before = state.plan();
    const plan = withText(before, at, typed);
    const others = before.things?.filter(({ text }, k) => text && k !== at);
    if (plan.things?.[at]?.text && others!.length >= MOST_PLACARDS) {
      state.say(`${MOST_PLACARDS} pancartes écrites au plus`);
    } else if (plan !== before) {
      state.commit({ plan, picked: { kind: "thing", at } });
    }
  }

  /** On va choisir par quoi le remplacer, d'abord parmi les siens */
  replace(): void {
    const spec = this.spec();
    if (spec) {
      this.shelf.set(spec.family);
      this.swapping.set(true);
    }
  }

  /** Remplit la salle choisie ; un second appui essaie autre chose */
  furnish(): void {
    const { state } = this;
    const picked = state.picked();
    if (picked?.kind !== "hall") {
      return;
    }
    const plan = state.plan();
    const last = this.furnished;
    const again = last?.after === plan && last.at === picked.at ? last : null;
    const before = again?.before ?? plan;
    const seed = (again?.seed ?? 0) + 1;
    const budget = again?.budget ?? state.spare();
    const after = furnish(before, picked.at, seed, budget);
    if (after === before) {
      state.say("Il ne reste plus de place ici");
      return;
    }
    this.furnished = { at: picked.at, before, after, seed, budget };
    // (défaire rend la salle d'avant, quel que soit le nombre d'essais)
    state.commit({ plan: after, picked }, `furnish${picked.at}`);
  }

  private swap(piece: string): void {
    const { state } = this;
    const picked = state.picked();
    if (picked?.kind !== "thing") {
      return;
    }
    const done = swapThing(state.plan(), state.lattice(), picked.at, piece);
    if (done.refused) {
      state.say(REFUSED[done.refused]);
      return;
    }
    this.swapping.set(false);
    this.commit(picked.at, done.thing);
  }

  private change(to: Thing, gesture: string): void {
    const picked = this.state.picked();
    if (picked) {
      this.commit(picked.at, to, `${gesture}${picked.at}`);
    }
  }

  private commit(at: number, to: Thing, gesture: string | null = null): void {
    const plan = moveThing(this.state.plan(), at, to);
    this.state.commit({ plan, picked: { kind: "thing", at } }, gesture);
  }
}

const spun = ({ piece, turn = 0 }: Thing): number =>
  (turn + (isSquare(piece) ? 90 : EIGHTH)) % 360;
