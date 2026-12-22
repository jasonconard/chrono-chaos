import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import type { HudState } from "../game/hud-state";

/** Balles restantes et cibles abattues */
@Component({
  selector: "app-weapon-hud",
  template: `
    <p class="downs" aria-label="Cibles abattues">
      <span class="disc" aria-hidden="true"></span>{{ hud().downs }}
    </p>
    <p class="ammo" [attr.aria-label]="hud().ammo + ' balles'">
      @for (loaded of rounds(); track $index) {
        <i [class.spent]="!loaded"></i>
      }
    </p>
  `,
  styles: `
    :host {
      pointer-events: none;
    }
    p {
      position: absolute;
      display: flex;
      align-items: center;
      filter: drop-shadow(0 1px 1px #2a1016);
    }
    .downs {
      top: var(--safe-y);
      left: 50%;
      gap: 8px;
      translate: -50% 0;
      font-size: 1.7rem;
      font-weight: 700;
      line-height: 1;
      font-variant-numeric: tabular-nums;
    }
    .disc {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: radial-gradient(
        var(--gold) 0 22%,
        var(--red) 24% 44%,
        var(--cream) 46%
      );
    }
    .ammo {
      bottom: calc(var(--safe-y) + 4px);
      left: 50%;
      gap: 5px;
      translate: -50% 0;
    }
    i {
      width: 9px;
      height: 25px;
      border-radius: 5px 5px 1px 1px;
      background: linear-gradient(#c06a40 0 36%, var(--gold) 36%);
    }
    .spent {
      background: #fff1d64d;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WeaponHudComponent {
  readonly hud = input.required<HudState>();
  protected readonly rounds = computed(() => {
    const { ammo, magazine, reloading } = this.hud();
    return Array.from({ length: magazine }, (_, i) => !reloading && i < ammo);
  });
}
