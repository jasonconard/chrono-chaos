import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  InjectionToken,
  afterNextRender,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";
import type { CastViewer } from "../render/cast-viewer";
import type { CastId } from "../sim/cast";
import type { Look } from "../sim/look";

type Live = Pick<CastViewer, "show" | "wear" | "greet" | "dispose">;

/** Three.js ne se charge qu'ici, après l'affichage du menu ; remplacé dans les tests */
export const LIVE = new InjectionToken<
  (canvas: HTMLCanvasElement) => Promise<Live>
>("LIVE", {
  providedIn: "root",
  factory: () => async (canvas) => {
    const { CastViewer } = await import("../render/cast-viewer");
    return CastViewer.start(canvas, true);
  },
});

/**
 * Un personnage en pied qui vit : il respire, tient sa pose et fait des gestes. Son image
 * le remplace pendant le chargement, ou si la 3D manque.
 */
@Component({
  selector: "app-live-cast",
  template: `
    <img [src]="image()" alt="" />
    <canvas #canvas aria-hidden="true"></canvas>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      min-height: 0;
      overflow: hidden;
    }
    img,
    canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
    }
    img {
      object-fit: contain;
      object-position: 50% 100%;
    }
    canvas {
      opacity: 0;
      touch-action: none;
      transition: opacity 200ms;
    }
    :host(.live) canvas {
      opacity: 1;
    }
    :host(.live) img {
      visibility: hidden;
    }
  `,
  host: { "[class.live]": "live()" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LiveCastComponent {
  readonly cast = input.required<CastId>();
  /** L'apparence d'un personnage créé, montré à la place */
  readonly look = input<Look | null>(null);
  readonly image = input.required<string>();
  /** Il salue en arrivant */
  readonly greets = input(false);
  protected readonly live = signal(false);
  private readonly stage = signal<Live | null>(null);
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");

  constructor() {
    const open = inject(LIVE);
    let left = false;
    inject(DestroyRef).onDestroy(() => {
      left = true;
      this.stage()?.dispose();
    });
    afterNextRender(async () => {
      try {
        const stage = await open(this.canvas().nativeElement);
        if (left) {
          stage.dispose();
        } else {
          this.stage.set(stage);
        }
      } catch (error) {
        console.warn(error);
      }
    });
    effect(() => {
      const [stage, cast, look] = [this.stage(), this.cast(), this.look()];
      if (stage) {
        void this.put(stage, cast, look);
      }
    });
  }

  private async put(stage: Live, cast: CastId, look: Look | null) {
    try {
      if (await (look ? stage.wear(look) : stage.show(cast))) {
        this.live.set(true);
        if (this.greets()) {
          stage.greet();
        }
      }
    } catch (error) {
      console.warn(error);
      this.live.set(false);
    }
  }
}
