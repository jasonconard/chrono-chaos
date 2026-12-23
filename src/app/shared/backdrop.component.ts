import { ChangeDetectionStrategy, Component } from "@angular/core";

/** Le fond des menus : un quadrillage, et des circuits où passe parfois du courant */
@Component({
  selector: "app-backdrop",
  template: `
    <svg viewBox="0 0 915 412" preserveAspectRatio="xMidYMid slice">
      @for (line of lines; track line) {
        <path class="wire" [attr.d]="line" />
        <path
          class="spark"
          pathLength="100"
          [attr.d]="line"
          [style.animation-delay.s]="$index * 2.3"
        />
      }
    </svg>
  `,
  styles: `
    :host {
      position: fixed;
      inset: 0;
      pointer-events: none;
      background:
        repeating-linear-gradient(#0000 0 3px, #00000038 3px 4px),
        repeating-linear-gradient(#35e0ff14 0 1px, #0000 1px 46px),
        repeating-linear-gradient(90deg, #35e0ff14 0 1px, #0000 1px 46px);
    }
    svg {
      width: 100%;
      height: 100%;
    }
    path {
      fill: none;
      stroke: var(--accent);
      stroke-width: 1.5;
    }
    .wire {
      opacity: 0.28;
    }
    .spark {
      stroke-width: 2.5;
      stroke-linecap: round;
      stroke-dasharray: 5 200;
      stroke-dashoffset: 6;
      animation: run 9s linear infinite;
    }
    @keyframes run {
      25%,
      to {
        stroke-dashoffset: -101;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .spark {
        display: none;
      }
    }
  `,
  host: { "aria-hidden": "true" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BackdropComponent {
  protected readonly lines = [
    "M0 50h198l18 18h130v-8h8v8",
    "M915 92h-66l-18 18h-44v-4h-8v8h8v-4",
    "M915 371h-165l-18 18h-110v-4h-8v8h8v-4",
    "M0 398h30l14-14h360",
  ];
}
