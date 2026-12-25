import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
} from "@angular/core";
import type { StickView } from "../input/touch";

/** Le joystick, dessiné sous le pouce gauche */
@Component({
  selector: "app-stick",
  template: "<i></i>",
  styleUrl: "./stick.component.scss",
  host: { "aria-hidden": "true" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StickComponent {
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Écrit directement dans le DOM : bouge à chaque image */
  move(view: StickView | null): void {
    const { style, classList } = this.host;
    classList.toggle("held", view !== null);
    style.translate = view ? `${view.x}px ${view.y}px` : "";
    style.setProperty("--dx", `${view?.dx ?? 0}px`);
    style.setProperty("--dy", `${view?.dy ?? 0}px`);
  }
}
