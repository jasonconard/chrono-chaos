import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  viewChild,
} from "@angular/core";
import type { HudState } from "../game/hud-state";
import type { StickView } from "../input/touch";
import { WEAPON_NAMES } from "../game/weapon-names";

/** Le dessin des contrôles tactiles. `TouchSource` lit les `data-touch`. */
@Component({
  selector: "app-touch-pad",
  template: `
    <div #stick class="stick" aria-hidden="true"><i></i></div>
    <button type="button" class="pause" data-touch="pause" aria-label="Pause">
      <i></i>
    </button>
    <button
      type="button"
      class="cover"
      data-touch="cover"
      [class.near]="shelter()"
    >
      Couvert
    </button>
    <button type="button" class="crouch" data-touch="crouch">Baissé</button>
    <button type="button" class="jump" data-touch="jump">Saut</button>
    <button type="button" class="reload" data-touch="reload">Recharger</button>
    @if (other(); as id) {
      <button
        type="button"
        class="swap"
        data-touch="swap"
        [attr.aria-label]="'Prendre : ' + names[id]"
      >
        <span aria-hidden="true">⇄</span>{{ names[id] }}
      </button>
    }
    <button type="button" class="fire" data-touch="fire">Tir</button>
  `,
  styleUrl: "./touch-pad.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TouchPadComponent {
  /** Allume « Couvert » : un obstacle est à portée */
  readonly shelter = input(false);
  /** L'autre arme portée : le bouton la montre, et n'existe que s'il y en a une */
  readonly other = input<HudState["other"]>(null);
  protected readonly names = WEAPON_NAMES;
  private readonly stick = viewChild.required<ElementRef<HTMLElement>>("stick");

  /** Écrit directement dans le DOM : bouge à chaque image */
  moveStick(view: StickView | null): void {
    const { style, classList } = this.stick().nativeElement;
    classList.toggle("held", view !== null);
    style.translate = view ? `${view.x}px ${view.y}px` : "";
    style.setProperty("--dx", `${view?.dx ?? 0}px`);
    style.setProperty("--dy", `${view?.dy ?? 0}px`);
  }
}
