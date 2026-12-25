import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from "@angular/core";
import { type Side, isOpening } from "../../craft/blueprint";
import { IconComponent } from "../../shared/icon.component";
import { EditorState } from "./editor-state";
import { JOINTS, SIDE_NAMES } from "./labels";
import { WallMarkComponent } from "./wall-mark.component";

/** Dans le sens des aiguilles */
const ROUND: readonly Side[] = ["n", "e", "s", "w"];

/** Ce qu'il y a sur un côté de la salle choisie, tout entier ou morceau par morceau */
@Component({
  selector: "app-walls-panel",
  imports: [IconComponent, WallMarkComponent],
  template: `
    <button
      class="cut plate"
      type="button"
      aria-label="Côté suivant"
      (click)="next()"
    >
      <span aria-live="polite">
        <b>{{ names[state.side()] }}</b>
        <small>{{ what() }}</small>
      </span>
      <app-icon name="turn" />
    </button>
    @for (one of joints; track one.kind) {
      <button
        class="cut"
        type="button"
        [attr.aria-pressed]="now() === one.kind"
        [disabled]="wide(one.kind) && tight()"
        (click)="state.wall(one.kind)"
      >
        <app-wall-mark [kind]="one.kind" />
        <span>{{ one.name }}</span>
      </button>
    }
  `,
  styleUrl: "./panel.scss",
  // Neuf choix sur un téléphone : chacun prend la place de son nom, sans défiler
  styles: `
    :host {
      gap: 5px;
    }
    button.cut {
      flex: 1 0 auto;
      min-width: 58px;
      padding-inline: 4px;
    }
    button.plate {
      flex: 0 0 122px;
      padding-inline: 9px 6px;
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      button.cut:not(.plate) {
        height: 70px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WallsPanelComponent {
  protected readonly state = inject(EditorState);
  protected readonly names = SIDE_NAMES;
  protected readonly joints = JOINTS;
  protected readonly wide = isOpening;
  /** Le morceau choisi ; indéfini : tout le côté */
  private readonly bay = computed(() => {
    const span = this.state.span();
    return (
      span &&
      this.state.bays().find(({ at, long }) => {
        const middle = span.at + span.long / 2;
        return middle >= at && middle <= at + long;
      })
    );
  });
  /** Ce qu'il y a là : un seul genre, sinon rien n'est coché */
  protected readonly now = computed(() => {
    const bay = this.bay();
    const kinds = new Set(this.state.bays().map(({ kind }) => kind));
    const kind = bay ? bay.kind : kinds.size === 1 ? [...kinds][0] : null;
    return kind === "parapet" ? "rail" : kind;
  });
  /** Une seule case : pas la place d'une ouverture */
  protected readonly tight = computed(() => this.state.span()?.long === 1);
  protected readonly what = computed(() => {
    const [span, bays] = [this.state.span(), this.state.bays()];
    if (!span) {
      return "Tout le côté";
    }
    const rank = bays.indexOf(this.bay()!) + 1;
    return `Morceau ${rank} sur ${bays.length}, ${span.long} m`;
  });

  protected next() {
    const at = ROUND.indexOf(this.state.side());
    this.state.use("walls", ROUND[(at + 1) % ROUND.length]);
  }
}
