import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { WatchTrial, type Wish } from "../../game/watch-trial";
import { PadEdges, PAD, firstPad, stick } from "../../input/gamepad";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import { FixedLoop } from "../../sim/fixed-loop";
import type { Guard, Mood } from "../../sim/guard";
import { GuardsPlan, TINTS } from "./guards-plan";

/** Course du pouce pour courir (px) ; en deçà de `tap`, c'est un appui */
const [REACH, TAP] = [60, 10];
/** Une manette lance devant soi, à cette distance (m) */
const AHEAD = 7;
/** Une touche : la moitié de la course, pour marcher ; sans Maj, on court */
const WALK = 0.5;

const KEYS: Readonly<Record<string, readonly [number, number]>> = {
  ...{ KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1] },
  ...{ KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] },
};

const MOODS: Readonly<Record<Mood, string>> = {
  calm: "Tranquille",
  curious: "Intrigué",
  search: "En recherche",
  alert: "Alerte",
};

/** Ce qu'on écrit sur un garde : seulement ce qui change */
interface Card {
  readonly name: string;
  readonly image: string;
  readonly tint: string;
  readonly mood: Mood;
  readonly label: string;
  readonly thought: string;
  readonly gauge: number;
}

export function thoughtOf(guard: Guard, error: number | null): string {
  if (guard.mood === "alert" && guard.radio > 0) {
    return "Vous a vu, il appelle";
  }
  if (guard.rate > 0) {
    return "Vous a sous les yeux";
  }
  if (error === null) {
    return guard.wary ? "Reste méfiant" : "Ne pense pas à vous";
  }
  const far = Math.round(error);
  return far < 2 ? "Sait où vous êtes" : `Se trompe de ${far} m`;
}

/** Page de test : deux gardes sur l'avenue de Karaoké-chō, et ce qu'ils ont en tête */
@Component({
  selector: "app-guards",
  imports: [PadMenuDirective, RouterLink],
  templateUrl: "./guards.component.html",
  styleUrl: "./guards.component.scss",
  host: {
    "(document:keydown)": "key($event, true)",
    "(document:keyup)": "key($event, false)",
    "(window:blur)": "held.clear()",
  },
})
export class GuardsComponent {
  protected readonly low = signal(false);
  protected readonly close = signal(false);
  protected readonly hits = signal(0);
  /** Le garde dont on montre les pensées ; nul : les deux */
  protected readonly shown = signal<number | null>(null);
  protected readonly cards = signal<readonly Card[]>([]);
  protected readonly held = new Set<string>();
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");
  private readonly router = inject(Router);
  private readonly trial = new WatchTrial();
  private readonly edges = new PadEdges();
  private thumb: {
    readonly id: number;
    readonly x: number;
    readonly y: number;
    dx: number;
    dy: number;
    moved: boolean;
  } | null = null;
  private plan: GuardsPlan | null = null;
  private frame = 0;

  constructor() {
    this.describe();
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));
    afterNextRender(() => {
      const plan = new GuardsPlan(this.canvas().nativeElement, this.trial);
      this.plan = plan;
      const loop = new FixedLoop((dt) => this.trial.step(dt, this.wish()));
      let last = performance.now();
      let rest = 0;
      const draw = (now: number) => {
        this.frame = requestAnimationFrame(draw);
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        this.pad();
        loop.advance(dt);
        plan.close = this.close();
        plan.draw(dt, this.shown());
        if ((rest -= dt) <= 0) {
          rest = 0.15;
          this.describe();
        }
      };
      this.frame = requestAnimationFrame(draw);
    });
  }

  protected back(): void {
    void this.router.navigate(["/"]);
  }

  protected restart(): void {
    this.trial.restart();
    this.low.set(false);
    this.describe();
  }

  protected show(index: number): void {
    this.shown.update((one) => (one === index ? null : index));
  }

  protected key(event: KeyboardEvent, down: boolean): void {
    const { code } = event;
    if (!down) {
      this.held.delete(code);
      return;
    }
    if (KEYS[code] || code === "ShiftLeft") {
      this.held.add(code);
      if (KEYS[code]) {
        // (les flèches marchent, elles ne changent pas de bouton)
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    } else if (code === "KeyC" && !event.repeat) {
      this.low.update((low) => !low);
    }
  }

  protected press(event: PointerEvent): void {
    if (this.thumb) {
      return;
    }
    const { pointerId: id, clientX: x, clientY: y } = event;
    this.canvas().nativeElement.setPointerCapture?.(id);
    this.thumb = { id, x, y, dx: 0, dy: 0, moved: false };
  }

  protected slide({ pointerId, clientX, clientY }: PointerEvent): void {
    const { thumb } = this;
    if (thumb?.id === pointerId) {
      [thumb.dx, thumb.dy] = [clientX - thumb.x, clientY - thumb.y];
      thumb.moved ||= Math.hypot(thumb.dx, thumb.dy) > TAP;
    }
  }

  protected release({ pointerId, type }: PointerEvent): void {
    const { thumb } = this;
    if (thumb?.id !== pointerId) {
      return;
    }
    this.thumb = null;
    if (!thumb.moved && type === "pointerup" && this.plan) {
      this.drop(...this.plan.at(thumb.x, thumb.y));
    }
  }

  private drop(x: number, z: number): void {
    this.trial.drop(x, z);
    this.plan?.drop(x, z);
  }

  private wish(): Wish {
    let [x, z] = [0, 0];
    for (const code of this.held) {
      const [dx, dz] = KEYS[code] ?? [0, 0];
      [x, z] = [x + dx, z + dz];
    }
    const pace = this.held.has("ShiftLeft") ? WALK : 1;
    const long = Math.max(1, Math.hypot(x, z)) / pace;
    [x, z] = [x / long, z / long];
    const { thumb } = this;
    if (thumb?.moved) {
      const k = 1 / Math.max(REACH, Math.hypot(thumb.dx, thumb.dy));
      [x, z] = [thumb.dx * k, thumb.dy * k];
    }
    const pad = firstPad();
    const [px, pz] = pad ? stick(pad.axes[0] ?? 0, pad.axes[1] ?? 0) : [0, 0];
    return px || pz
      ? { x: px, z: pz, low: this.low() }
      : { x, z, low: this.low() };
  }

  private pad(): void {
    const pad = firstPad();
    if (!pad) {
      return;
    }
    const hit = this.edges.update(pad);
    if (hit(PAD.b)) {
      this.low.update((low) => !low);
    }
    if (hit(PAD.a)) {
      const { x, z, yaw } = this.trial.me;
      this.drop(x - Math.sin(yaw) * AHEAD, z - Math.cos(yaw) * AHEAD);
    }
    if (hit(PAD.y)) {
      this.restart();
    }
    if (hit(PAD.x)) {
      this.close.update((close) => !close);
    }
    if (hit(PAD.start)) {
      this.back();
    }
  }

  private describe(): void {
    const { trial } = this;
    this.hits.set(trial.hits);
    const next = trial.guards.map((guard, i): Card => {
      const { name, cast } = guard.fighter;
      return {
        ...{ name, image: `assets/menu/cast/${cast}.webp`, tint: TINTS[i]! },
        ...{ mood: guard.mood, label: MOODS[guard.mood] },
        thought: thoughtOf(guard, trial.error(guard)),
        gauge: Math.round(guard.gauge * 20) * 5,
      };
    });
    const before = this.cards();
    const same = next.every(({ mood, thought, gauge }, i) => {
      const one = before[i];
      return (
        one?.mood === mood && one.thought === thought && one.gauge === gauge
      );
    });
    if (!same) {
      this.cards.set(next);
    }
  }
}
