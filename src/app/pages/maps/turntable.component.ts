import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  input,
  viewChild,
} from "@angular/core";
import type { Rect } from "../../craft/blueprint";
import { firstPad } from "../../input/gamepad";
import { Orbit } from "../../render/orbit";
import { BOARDS, type Board } from "../editor/board";
import { PadRoam, SWING, orderOf } from "../editor/editor-pad";
import { Gestures, SPIN } from "../editor/gestures";
import { Glide } from "../editor/glide";

/** Un appui sur + ou sur - */
const CLOSER = 1.15;
/** Le titre et les boutons posés sur la maquette (pixels) */
const BARS = { top: 66, right: 0, bottom: 66, left: 0 } as const;

/** La maquette de l'éditeur, qu'on fait seulement tourner : rien ne s'y touche */
@Component({
  selector: "app-turntable",
  template: `
    <canvas
      #canvas
      role="img"
      [attr.aria-label]="label()"
      (pointerdown)="down($event)"
      (pointermove)="gestures.move($event)"
      (pointerup)="gestures.up($event)"
      (pointercancel)="gestures.cancel()"
      (wheel)="wheel($event)"
      (contextmenu)="$event.preventDefault()"
    ></canvas>
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
    }
    canvas {
      display: block;
      width: 100%;
      height: 100%;
      touch-action: none;
      cursor: grab;

      &:active {
        cursor: grabbing;
      }
    }
  `,
  host: { "(document:keydown)": "press($event)" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TurntableComponent {
  readonly label = input.required<string>();
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");
  private readonly boards = inject(BOARDS);
  private readonly orbit = new Orbit({ x: 0, z: 0, w: 40, d: 40 });
  private readonly glide = new Glide(this.orbit);
  private opening: Promise<Board> | null = null;
  private left = false;

  protected readonly gestures = new Gestures({
    // (d'un doigt, la carte tourne sur place : elle est toujours là tout entière)
    pan: (dx) => this.orbit.turn(-dx * SPIN),
    zoom: (factor) => this.orbit.zoom(factor),
    turn: (radians) => this.orbit.turn(radians),
    grab: () => false,
    tap: () => undefined,
    drag: () => undefined,
    drop: () => undefined,
    hover: () => undefined,
  });

  constructor() {
    this.orbit.inset = BARS;
    let frame = 0;
    inject(DestroyRef).onDestroy(() => {
      this.left = true;
      cancelAnimationFrame(frame);
      this.glide.stop();
      void this.opening?.then(
        (board) => board.dispose(),
        () => undefined,
      );
    });
    afterNextRender(() => {
      const roam = new PadRoam();
      let last = performance.now();
      const poll = (now: number) => {
        frame = requestAnimationFrame(poll);
        this.steer(roam, Math.min(0.05, (now - last) / 1000));
        last = now;
      };
      frame = requestAnimationFrame(poll);
    });
  }

  /** La maquette, ouverte une fois ; après un échec, on réessaie */
  open(): Promise<Board> {
    if (this.left) {
      return Promise.reject(new Error("La page est fermée"));
    }
    this.opening ??= this.boards
      .open(this.canvas().nativeElement, this.orbit)
      .catch((error: unknown) => {
        this.opening = null;
        throw error;
      });
    return this.opening;
  }

  /** Toute une carte sous les yeux, du même côté qu'avant */
  frame(rect: Rect): void {
    this.glide.stop();
    this.orbit.bounds = rect;
    this.orbit.fit();
  }

  /** Tourne d'un quart de tour */
  swing(by: 1 | -1 = 1): void {
    this.turn((by * Math.PI) / 2);
  }

  private turn(radians: number) {
    this.glide.to({ yaw: this.glide.end.yaw + radians });
  }

  protected down(event: PointerEvent) {
    this.canvas().nativeElement.setPointerCapture?.(event.pointerId);
    this.glide.stop();
    this.gestures.down(event);
  }

  protected wheel(event: WheelEvent) {
    event.preventDefault();
    this.glide.stop();
    this.gestures.wheel(event.deltaY);
  }

  /** Les touches de l'éditeur ; les flèches et Entrée restent aux boutons */
  protected press(event: KeyboardEvent) {
    switch (orderOf(event)) {
      case "left":
        return this.turn(-SWING);
      case "right":
        return this.turn(SWING);
      case "closer":
        return this.orbit.zoom(CLOSER);
      case "farther":
        return this.orbit.zoom(1 / CLOSER);
    }
  }

  /** Le stick droit ; le gauche et la croix restent aux boutons */
  private steer(roam: PadRoam, dt: number) {
    const pad = firstPad();
    if (!pad) {
      return;
    }
    const { turn, zoom } = roam.update(pad, dt);
    if (turn || Math.abs(zoom - 1) > 1e-6) {
      this.glide.stop();
      this.orbit.turn(turn);
      this.orbit.zoom(zoom);
    }
  }
}
