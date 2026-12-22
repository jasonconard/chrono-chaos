import {
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  inject,
  output,
} from "@angular/core";
import { PAD, PadEdges, PadLike, firstPad } from "../input/gamepad";

/**
 * Un menu à la manette : croix ou stick gauche pour choisir, A pour valider, B ou
 * Start pour revenir. Les flèches du clavier marchent aussi.
 */
@Directive({
  selector: "[appPadMenu]",
  host: { "(keydown)": "keyDown($event)" },
})
export class PadMenuDirective {
  readonly back = output<void>();
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly edges = new PadEdges();
  private tilted = 0;

  constructor() {
    let request = 0;
    const poll = () => {
      request = requestAnimationFrame(poll);
      const pad = firstPad();
      if (pad) {
        this.update(pad);
      } else {
        this.edges.reset();
      }
    };
    afterNextRender(() => poll());
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(request));
  }

  update(pad: PadLike): void {
    const pressed = this.edges.update(pad);
    const y = pad.axes[1] ?? 0;
    const x = pad.axes[0] ?? 0;
    const main = Math.abs(x) > Math.abs(y) ? x : y;
    const tilt = Math.abs(main) > 0.5 ? Math.sign(main) : 0;
    const moved = tilt !== this.tilted ? tilt : 0;
    this.tilted = tilt;
    if (pressed(PAD.down) || pressed(PAD.right) || moved > 0) {
      this.move(1);
    } else if (pressed(PAD.up) || pressed(PAD.left) || moved < 0) {
      this.move(-1);
    } else if (pressed(PAD.a)) {
      const items = this.items();
      (items.find((item) => item === document.activeElement) ?? items[0])
        // (le premier bouton est le choix évident)
        ?.click();
    } else if (pressed(PAD.b) || pressed(PAD.start)) {
      this.back.emit();
    }
  }

  protected keyDown(event: KeyboardEvent): void {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[
      event.code
    ];
    if (step) {
      event.preventDefault();
      this.move(step);
    }
  }

  private items(): HTMLElement[] {
    return [...this.host.querySelectorAll<HTMLElement>("button, a[href]")];
  }

  private move(step: number): void {
    const items = this.items();
    const at = items.indexOf(document.activeElement as HTMLElement);
    const next = at < 0 ? 0 : (at + step + items.length) % items.length;
    items[next]?.focus({ focusVisible: true } as FocusOptions);
  }
}
