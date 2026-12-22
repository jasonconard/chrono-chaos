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
import type { HudState } from "../../game/hud-state";
import { Settings, loadSettings, saveSettings } from "../../game/settings";
import { CrosshairComponent } from "../../hud/crosshair.component";
import { DebugPanelComponent } from "../../hud/debug-panel.component";
import { MatchOverComponent } from "../../hud/match-over.component";
import { PauseMenuComponent } from "../../hud/pause-menu.component";
import { TouchPadComponent } from "../../hud/touch-pad.component";
import { WeaponHudComponent } from "../../hud/weapon-hud.component";

@Component({
  selector: "app-play",
  imports: [
    CrosshairComponent,
    DebugPanelComponent,
    MatchOverComponent,
    PauseMenuComponent,
    RouterLink,
    TouchPadComponent,
    WeaponHudComponent,
  ],
  templateUrl: "./play.component.html",
  styleUrl: "./play.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlayComponent {
  /** #/jeu?rendu=webgl2 : force le rendu de secours, pour comparer */
  readonly rendu = input<string>();

  /** #/jeu?mode=cibles : l'entraînement, sans adversaire */
  readonly mode = input<string>();

  protected readonly state = signal<"loading" | "ready" | "failed">("loading");
  protected readonly stats = signal<FrameStats | null>(null);
  protected readonly hud = signal<HudState | null>(null);
  /** Banc d'essai : personnages ajoutés */
  protected readonly crowd = signal(0);
  protected readonly settings = signal(loadSettings());
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");
  private readonly surface =
    viewChild.required<ElementRef<HTMLElement>>("surface");
  private readonly touchPad = viewChild.required(TouchPadComponent);
  private runtime: GameRuntime | null = null;

  constructor() {
    let left = false;
    inject(DestroyRef).onDestroy(() => {
      left = true;
      this.runtime?.dispose();
    });
    afterNextRender(async () => {
      try {
        const runtime = await GameRuntime.start({
          canvas: this.canvas().nativeElement,
          surface: this.surface().nativeElement,
          forceWebGL: this.rendu() === "webgl2",
          settings: this.settings(),
          bots: this.mode() === "cibles" ? [] : ["cowboy", "rosa", "rascasse"],
          onStats: (stats) => this.stats.set(stats),
          onHud: (hud) => this.hud.set(hud),
          onStick: (view) => this.touchPad().moveStick(view),
        });
        // (la page a pu être quittée pendant le chargement)
        if (left) {
          runtime.dispose();
          return;
        }
        this.runtime = runtime;
        this.state.set("ready");
      } catch (error) {
        console.error(error);
        this.state.set("failed");
      }
    });
  }

  protected resume() {
    this.runtime?.resume();
  }

  protected change(settings: Settings) {
    this.settings.set(settings);
    saveSettings(settings);
    this.runtime?.apply(settings);
  }

  protected again() {
    this.runtime?.restart();
  }

  protected addCrowd() {
    this.crowd.set(this.runtime?.addCrowd(10) ?? 0);
  }
}
