import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from "@angular/core";
import { Router } from "@angular/router";
import type { Clip } from "../../audio/bank";
import { Sounds } from "../../audio/sounds";
import { voiceOf } from "../../audio/voices";
import { CastViewer } from "../../render/cast-viewer";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import { CAST, CASTS, CastId } from "../../sim/cast";

const STEP = 0.02;

/** Page de test : chaque personnage sous tous les angles, et chacun de ses cris */
@Component({
  selector: "app-troupe",
  imports: [PadMenuDirective],
  templateUrl: "./troupe.component.html",
  styleUrl: "./troupe.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TroupeComponent {
  protected readonly casts = CASTS;
  protected readonly roles = CAST;
  protected readonly moves = [
    { name: "Repos", clip: "Idle" },
    { name: "Course", clip: "Run" },
    { name: "Visée", clip: "Aim" },
    { name: "Danse", clip: "Dance" },
  ] as const;
  protected readonly state = signal<"loading" | "ready" | "failed">("loading");
  protected readonly cast = signal<CastId>(CASTS[0]!);
  protected readonly voice = computed(() => voiceOf(this.cast()));
  /** Ajouté à la hauteur de la voix, pour essayer */
  protected readonly shift = signal(0);
  protected readonly pitch = computed(() =>
    (this.voice().pitch + this.shift()).toFixed(2).replace(".", ","),
  );
  protected readonly close = signal(false);
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");
  private readonly router = inject(Router);
  private viewer: CastViewer | null = null;
  private sounds: Sounds | null = null;
  private left = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.left = true;
      this.viewer?.dispose();
      this.sounds?.dispose();
    });
    afterNextRender(async () => {
      try {
        this.sounds = new Sounds();
        const viewer = await CastViewer.start(this.canvas().nativeElement);
        if (this.left) {
          viewer.dispose();
          return;
        }
        this.viewer = viewer;
        viewer.frame(this.close());
        await this.load();
      } catch (error) {
        this.fail(error);
      }
    });
  }

  protected pick(cast: CastId) {
    this.cast.set(cast);
    this.shift.set(0);
    void this.load();
  }

  protected frame() {
    this.close.update((close) => !close);
    this.viewer?.frame(this.close());
  }

  protected play(clip: string) {
    this.viewer?.play(clip);
  }

  protected tune(way: 1 | -1) {
    this.shift.update((shift) => shift + way * STEP);
    this.say(this.voice().hit[0]!, false);
  }

  protected say(clip: Clip, dead: boolean) {
    const { pitch, groans } = this.voice();
    this.sounds?.say(clip, pitch + this.shift(), dead, groans);
    this.viewer?.act(dead ? "DieTorso" : "HitTorso");
  }

  protected back() {
    void this.router.navigate(["/"]);
  }

  private async load() {
    if (!this.viewer) {
      return;
    }
    const cast = this.cast();
    this.state.set("loading");
    try {
      await this.viewer.show(cast);
      if (cast === this.cast()) {
        this.state.set("ready");
      }
    } catch (error) {
      this.fail(error);
    }
  }

  private fail(error: unknown) {
    console.error(error);
    this.state.set("failed");
  }
}
