import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router } from "@angular/router";

/** Un bref parasite quand on passe d'un menu à l'autre. À l'essai. */
@Component({
  selector: "app-static",
  template: `@for (n of [count()]; track n) {
    @if (n > 0) {
      <i></i><i></i><i></i>
    }
  }`,
  styles: `
    :host {
      position: fixed;
      inset: 0;
      z-index: 50;
      overflow: hidden;
      pointer-events: none;
    }
    i {
      position: absolute;
      inset: 0;
      opacity: 0;
      animation: tear 240ms steps(1) both;
      background:
        linear-gradient(#35e0ff, #35e0ff) -20% 14% / 60% 5px no-repeat,
        linear-gradient(#8a4dff, #8a4dff) 90% 22% / 34% 9px no-repeat,
        linear-gradient(#35e0ff55, #35e0ff55) 40% 47% / 90% 22px no-repeat,
        linear-gradient(#eafaff, #eafaff) 70% 61% / 26% 3px no-repeat,
        linear-gradient(#8a4dff99, #8a4dff99) 10% 83% / 48% 13px no-repeat;
    }
    i:nth-child(2) {
      scale: -1 1;
      animation-delay: 60ms;
    }
    i:nth-child(3) {
      scale: 1 -1;
      animation-delay: 110ms;
    }
    @keyframes tear {
      0% {
        opacity: 0.85;
      }
      18% {
        opacity: 0.6;
        transform: translateX(9%);
      }
      34%,
      to {
        opacity: 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      i {
        display: none;
      }
    }
  `,
  host: { "aria-hidden": "true" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StaticComponent {
  protected readonly count = signal(0);
  private seen = "";

  constructor() {
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event instanceof NavigationEnd) {
          const { urlAfterRedirects: url } = event;
          // (ni au démarrage, ni en entrant dans le jeu)
          if (this.seen && !url.startsWith("/jeu")) {
            this.count.update((n) => n + 1);
          }
          this.seen = url;
        }
      });
  }
}
