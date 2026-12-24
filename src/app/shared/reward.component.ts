import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import type { Reward } from "../game/trials";
import { CAST } from "../sim/cast";
import { FaceComponent } from "./face.component";
import { IconComponent } from "./icon.component";

/** Ce qu'une épreuve fait gagner ; un personnage reste une silhouette jusque-là */
@Component({
  selector: "app-reward",
  imports: [FaceComponent, IconComponent],
  template: `
    <span class="frame" [class.sealed]="!won()">
      @if (cast(); as cast) {
        <app-face [cast]="cast" />
      } @else {
        <img [src]="image()" alt="" />
      }
      @if (!won()) {
        <app-icon name="lock" />
      }
    </span>
    <span class="text">
      <small>{{ kind() }}</small>
      <b>{{ name() }}</b>
    </span>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
      line-height: 1.1;
    }
    .frame {
      position: relative;
      flex: none;
      width: var(--frame, 52px);
      height: var(--frame, 52px);
      background: var(--portrait);
      clip-path: polygon(8px 0, 100% 0, 100% 100%, 0 100%, 0 8px);
    }
    app-face,
    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .sealed {
      app-face {
        /* (sans son fond, qui noircirait aussi) */
        background: none;
        filter: brightness(0);
      }
      img {
        filter: grayscale(1) brightness(0.6);
      }
    }
    app-icon {
      position: absolute;
      right: 2px;
      bottom: 2px;
      color: var(--accent);
      font-size: 0.95rem;
    }
    .text {
      min-width: 0;
      overflow-wrap: anywhere;
      text-wrap: balance;
    }
    small {
      display: block;
      color: var(--dim);
      font-size: 0.8rem;
      font-weight: 500;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RewardComponent {
  readonly reward = input.required<Reward>();
  readonly won = input(false);
  protected readonly cast = computed(() => {
    const reward = this.reward();
    return "cast" in reward ? reward.cast : null;
  });
  protected readonly image = computed(() => {
    const reward = this.reward();
    return "piece" in reward
      ? `assets/parts/homme/${reward.piece}.vignette.webp`
      : "";
  });
  protected readonly kind = computed(() =>
    this.cast() ? "Personnage" : "Pour le créateur",
  );
  protected readonly name = computed(() => {
    const reward = this.reward();
    return "piece" in reward
      ? reward.name
      : this.won()
        ? CAST[reward.cast].name
        : "Mystère…";
  });
}
