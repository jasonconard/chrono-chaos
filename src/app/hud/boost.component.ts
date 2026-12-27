import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import { BOOST_NAMES } from "../game/boost-names";
import type { HudBoost } from "../game/hud-state";
import { IconComponent } from "../shared/icon.component";
import { BOOST } from "../sim/boosts";

/** Son bonus en cours, et ce qu'il en reste */
@Component({
  selector: "app-boost",
  imports: [IconComponent],
  template: `
    <p
      [class]="boost().kind"
      [class.ending]="boost().left <= 3"
      [attr.aria-label]="look().name + ', encore ' + boost().left + ' s'"
    >
      <app-icon [name]="look().icon" />
      {{ look().name }}
      <span class="bar"><span [style.scale]="part() + ' 1'"></span></span>
    </p>
  `,
  styles: `
    p {
      --tone: #ffd23a;
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0 auto 6px;
      padding: 5px 14px;
      background: #071a2ae0;
      border: 1.5px solid var(--tone);
      width: fit-content;
      color: var(--tone);
      font-weight: 700;
      white-space: nowrap;
    }
    .force {
      --tone: #ff6a55;
    }
    .ghost {
      --tone: #cbb8ff;
    }
    .rapid {
      --tone: #4be3ff;
    }
    .bar {
      width: 74px;
      height: 6px;
      background: #ffffff26;

      span {
        display: block;
        height: 100%;
        background: var(--tone);
        transform-origin: left;
        transition: scale 1s linear;
      }
    }
    .ending {
      animation: ending 0.5s infinite alternate;
    }
    @keyframes ending {
      to {
        opacity: 0.45;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .ending {
        animation: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoostComponent {
  readonly boost = input.required<HudBoost>();
  protected readonly look = computed(() => BOOST_NAMES[this.boost().kind]);
  protected readonly part = computed(
    () => (this.boost().left - 1) / BOOST.lasts[this.boost().kind],
  );
}
