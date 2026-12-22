import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import type { FrameStats } from "../../game/frame-stats";
import { GameRuntime } from "../../game/game-runtime";
import { DebugPanelComponent } from "../../hud/debug-panel.component";

@Component({
  selector: "app-play",
  imports: [DebugPanelComponent, RouterLink],
  templateUrl: "./play.component.html",
  styleUrl: "./play.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlayComponent {
  /** #/jeu?rendu=webgl2 : force le rendu de secours, pour comparer */
  readonly rendu = input<string>();

  protected readonly state = signal<"loading" | "ready" | "failed">("loading");
  protected readonly stats = signal<FrameStats | null>(null);
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");

  constructor() {
    let runtime: GameRuntime | null = null;
    let left = false;
    inject(DestroyRef).onDestroy(() => {
      left = true;
      runtime?.dispose();
    });
    afterNextRender(async () => {
      try {
        runtime = await GameRuntime.start({
          canvas: this.canvas().nativeElement,
          forceWebGL: this.rendu() === "webgl2",
          onStats: (stats) => this.stats.set(stats),
        });
        // (la page a pu être quittée pendant le chargement)
        if (left) {
          runtime.dispose();
          return;
        }
        this.state.set("ready");
      } catch (error) {
        console.error(error);
        this.state.set("failed");
      }
    });
  }
}
