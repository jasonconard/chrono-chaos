import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from "@angular/core";
import type { Device } from "../input/actions";
import { IconComponent } from "../shared/icon.component";

const KEYS = {
  keyboard: { next: "Clic", end: "Espace" },
  gamepad: { next: "RT", end: "A" },
};

/** Plus de vies : qui on regarde, en voir un autre, ou finir */
@Component({
  selector: "app-spectator",
  imports: [IconComponent],
  template: `
    <p role="status">
      <b>{{ back() ? "À terre" : "Éliminé" }}</b> Vous suivez
      <strong>{{ name() }}</strong>
      @if (back()) {
        <small>De retour à la prochaine vague</small>
      }
    </p>
    <button class="button" type="button" (click)="nexted.emit()">
      <app-icon name="next" />Suivant
      @if (keys(); as k) {
        <kbd>{{ k.next }}</kbd>
      }
    </button>
    @if (!online()) {
      <button class="button" type="button" (click)="finished.emit()">
        <app-icon name="trophy" />Résultat
        @if (keys(); as k) {
          <kbd>{{ k.end }}</kbd>
        }
      </button>
    }
  `,
  styles: `
    :host {
      position: absolute;
      right: var(--safe-x);
      bottom: var(--safe-y);
      left: var(--safe-x);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 8px 12px;
    }
    p {
      margin-right: 10px;
      font-size: 1.15rem;
      font-weight: 600;
      text-shadow:
        0 1px 2px #04101c,
        0 0 9px #04101c;
    }
    b {
      margin-right: 8px;
      color: var(--accent);
      text-transform: uppercase;
    }
    small {
      display: block;
      font-size: 0.9rem;
    }
    kbd {
      padding: 1px 8px;
      color: var(--ink);
      background: var(--accent);
      font: inherit;
      font-size: 0.85rem;
      font-weight: 700;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpectatorComponent {
  readonly name = input.required<string>();
  readonly device = input.required<Device>();
  /** Les autres jouent encore : pas de résultat avant la fin */
  readonly online = input(false);
  /** Il reviendra : en horde, à la vague suivante */
  readonly back = input(false);
  readonly nexted = output<void>();
  readonly finished = output<void>();
  protected readonly keys = computed(() => {
    const device = this.device();
    return device === "touch" ? null : KEYS[device];
  });
}
