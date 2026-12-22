import { ChangeDetectionStrategy, Component } from "@angular/core";

/** En portrait sur un écran tactile, on demande de tourner l'appareil (CSS seul) */
@Component({
  selector: "app-rotate-hint",
  template: `
    <div class="phone" aria-hidden="true"></div>
    <p>Tournez votre téléphone</p>
  `,
  styles: `
    :host {
      display: none;
      position: fixed;
      inset: 0;
      z-index: 100;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 28px;
      font-size: 1.4rem;
      font-weight: 700;
      background: var(--ink);
    }
    @media (orientation: portrait) and (pointer: coarse) {
      :host {
        display: flex;
      }
    }
    .phone {
      width: 58px;
      height: 104px;
      border: 5px solid var(--cream);
      border-radius: 12px;
      animation: turn 2.4s ease-in-out infinite;
    }
    @keyframes turn {
      0%,
      20% {
        transform: rotate(0);
      }
      60%,
      100% {
        transform: rotate(90deg);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .phone {
        animation: none;
        transform: rotate(90deg);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RotateHintComponent {}
