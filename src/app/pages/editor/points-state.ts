import { Injectable, computed, inject, signal } from "@angular/core";
import {
  type Blueprint,
  type Choice,
  type Place,
  POINTS,
  type PointKind,
  type Where,
} from "../../craft/blueprint";
import { soilHigh, storeyOf } from "../../craft/pick";
import {
  type PointChoice,
  type PointRefusal,
  addPoint,
  movePoint,
} from "../../craft/points";
import { EditorState } from "./editor-state";
import { type PointLook, lookOf, markLook } from "./labels";

type Spot = Readonly<{ x: number; z: number }>;

/** Un repère au-dessus de la maquette */
export interface Marker extends Place {
  readonly pick: Choice;
  readonly look: PointLook;
  /** La hauteur du sol dessous (m) */
  readonly y: number;
  /** Rouge : il ne se posera pas là */
  readonly ok: boolean;
}

/** Le point qu'on déplace : d'où, et où il en est */
interface Moving {
  readonly pick: Choice;
  readonly spot: Spot;
}

const REFUSED: Readonly<Record<PointRefusal, string>> = {
  outside: "Il faut un sol où marcher",
  taken: "La place est prise",
  most: "Il n’en faut pas plus",
};
/** Un point s'attrape jusque-là (m) */
const REACH = 1;
const KINDS = Object.keys(POINTS) as PointKind[];

/** Départs, armes, soins, zones, bases, entrées, et les marques d'un défi : les poser, les déplacer */
@Injectable()
export class PointsState {
  private readonly state = inject(EditorState);

  /** Leur onglet est ouvert, celui du jeu ou celui du défi */
  readonly open = computed(() => ["play", "quest"].includes(this.state.tab()));
  /** (sous les toits, on ne les verrait pas) */
  readonly shown = computed(() => this.open() && !this.state.roofs());

  /** Ce que pose le prochain toucher */
  readonly brush = signal<PointChoice | null>(null);
  /** Celui qu'on déplace : au doigt, ou avec le viseur */
  readonly moving = signal<Moving | null>(null);

  /** Le point choisi, s'il y en a un */
  readonly picked = computed(() => {
    const picked = this.state.picked();
    return picked && picked.kind in POINTS ? picked : null;
  });
  readonly look = computed(() => {
    const picked = this.picked();
    return picked && lookIn(this.state.plan(), picked);
  });

  /** Les repères de l'étage regardé */
  readonly markers = computed((): readonly Marker[] => {
    const plan = this.state.plan();
    const lattice = this.state.lattice();
    const moving = this.moving();
    const outcome = moving && this.outcome(moving);
    const quest = this.state.tab() === "quest";
    return KINDS.flatMap((kind) =>
      (plan[POINTS[kind].list] ?? []).flatMap((place: Place, at: number) => {
        const pick: Choice = { kind, at };
        if (quest ? !serves(plan, pick) : kind === "mark") {
          return [];
        }
        const moved = moving?.pick.kind === kind && moving.pick.at === at;
        const { x, z, level = 0 } = place;
        const view = this.state.level();
        // (un plateau en plein air se voit aussi d'en bas)
        const seen = view === 0 && storeyOf(lattice, place, view) === level;
        if (level !== view && !seen) {
          return [];
        }
        const spot = moved ? moving.spot : { x, z };
        return {
          ...{ pick, look: lookIn(plan, pick)! },
          ...{ x: spot.x, z: spot.z, y: soilHigh(lattice, spot, view) },
          ok: !moved || !!(outcome && "plan" in outcome),
        };
      }),
    );
  });

  /** Combien il y en a déjà, sur toute la carte */
  count(choice: PointChoice): number {
    const plan = this.state.plan();
    switch (choice.kind) {
      case "arm":
        return plan.arms.filter(({ slot }) => slot === choice.slot).length;
      case "kit":
        return (plan.kits ?? []).filter(({ gives }) => gives === choice.gives)
          .length;
      default:
        return plan[POINTS[choice.kind].list]?.length ?? 0;
    }
  }

  /** Une seconde fois : on ne pose plus rien */
  take(choice: PointChoice): void {
    const same = JSON.stringify(this.brush()) === JSON.stringify(choice);
    this.brush.set(same ? null : choice);
    this.state.choose(null);
  }

  /** Pose ce qu'on a pris ; on peut en poser plusieurs de suite */
  put({ x, z }: Spot): void {
    const choice = this.brush();
    if (!choice) {
      return;
    }
    const { state } = this;
    const at = this.under({ x, z });
    const done = addPoint(state.plan(), state.lattice(), choice, at);
    if ("refused" in done) {
      state.say(REFUSED[done.refused]);
    } else {
      state.commit({ plan: done.plan, picked: null });
    }
  }

  /** Le point le plus près de cet endroit ; nul s'il n'y en a pas tout près */
  near({ x, z }: Spot): Choice | null {
    const [first] = this.markers()
      .map((one) => ({ one, far: Math.hypot(one.x - x, one.z - z) }))
      .filter(({ far }) => far < REACH)
      .sort((a, b) => a.far - b.far);
    return first?.one.pick ?? null;
  }

  move(pick: Choice, spot: Spot): void {
    this.moving.set({ pick, spot });
  }

  /** Le lâche : là où il est, ou d'où il vient s'il n'y tient pas */
  drop(): void {
    const moving = this.moving();
    this.moving.set(null);
    if (!moving) {
      return;
    }
    const done = this.outcome(moving);
    if ("refused" in done) {
      this.state.say(REFUSED[done.refused]);
    } else {
      this.state.commit({ plan: done.plan, picked: done.picked });
    }
  }

  cancel(): void {
    this.moving.set(null);
  }

  /** Le sol à cet endroit ; en plein air, il peut être à un autre étage */
  private under({ x, z }: Spot): Where {
    const { state } = this;
    return { x, z, level: storeyOf(state.lattice(), { x, z }, state.level()) };
  }

  private outcome({ pick, spot: { x, z } }: Moving) {
    const { state } = this;
    const at = this.under({ x, z });
    return movePoint(state.plan(), state.lattice(), pick, at);
  }
}

/** Ce qui compte pour le défi : où l'on commence, ses marques, et d'où vient la horde */
const serves = ({ quest }: Blueprint, { kind, at }: Choice): boolean =>
  kind === "mark" ||
  (kind === "spawn" && at === 0) ||
  (kind === "gate" && quest?.kind === "siege");

/** Son allure : une arme montre son numéro, une zone sa lettre, une base son camp */
function lookIn(plan: Blueprint, { kind, at }: Choice): PointLook | null {
  switch (kind) {
    case "arm":
      return lookOf({ kind, slot: plan.arms[at]?.slot ?? 2 });
    case "kit":
      return lookOf({ kind, gives: plan.kits?.[at]?.gives ?? "health" });
    case "area": {
      const letter = "ABC"[plan.areas?.[at]?.rank ?? 0]!;
      return { ...lookOf({ kind }), name: `Zone ${letter}`, text: letter };
    }
    case "base": {
      const camp = `${(plan.bases?.[at]?.camp ?? 0) + 1}`;
      return { ...lookOf({ kind }), name: `Base ${camp}`, text: camp };
    }
    case "spawn":
      return { ...lookOf({ kind }), name: at ? "Départ" : "Votre départ" };
    case "mark":
      return markLook(plan, at);
    case "gate":
      return lookOf({ kind });
    default:
      return null;
  }
}
