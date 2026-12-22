import { ChangeDetectionStrategy, Component, input } from "@angular/core";

@Component({
  selector: "app-crosshair",
  template: `<i></i><i></i><i></i><i></i>`,
  styles: `
    :host {
      --gap: 6px;
      position: absolute;
      top: 50%;
      left: 50%;
      pointer-events: none;
    }
    :host(.firing) {
      --gap: 12px;
    }
    i {
      position: absolute;
      width: 3px;
      height: 10px;
      margin: -10px -1.5px;
      background: var(--cream);
      box-shadow: 0 0 0 1px #2a1016b3;
      transform-origin: 50% 100%;
      transform: rotate(var(--turn)) translateY(calc(-1 * var(--gap)));
      transition: transform 70ms ease-out;
    }
    i:nth-child(1) {
      --turn: 0deg;
    }
    i:nth-child(2) {
      --turn: 90deg;
    }
    i:nth-child(3) {
      --turn: 180deg;
    }
    i:nth-child(4) {
      --turn: 270deg;
    }
  `,
  host: { "[class.firing]": "firing()", "aria-hidden": "true" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CrosshairComponent {
  readonly firing = input(false);
}
