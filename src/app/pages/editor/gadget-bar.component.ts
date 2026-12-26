import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { IconComponent } from "../../shared/icon.component";
import { EditorState } from "./editor-state";
import { GadgetsState } from "./gadgets-state";

/** Ce qu'on peut faire du mécanisme choisi : le relier, le déplacer, le retirer */
@Component({
  selector: "app-gadget-bar",
  imports: [IconComponent],
  template: `
    @if (works.linking()) {
      <div class="cut what" aria-live="polite">
        @if (works.aimed(); as mark) {
          <b>{{ mark.name }}</b>
          <small>{{
            mark.linked ? "Relié d’un fil" : "Pas encore relié"
          }}</small>
        }
      </div>
      <!-- (le premier : c'est là qu'arrive la manette) -->
      <button class="cut wire" type="button" (click)="works.toggle()">
        <app-icon name="wire" />{{
          works.aimed()?.linked ? "Détacher" : "Relier"
        }}
      </button>
      <button class="cut" type="button" (click)="works.next(-1)">
        <app-icon name="back" />Précédent
      </button>
      <button class="cut" type="button" (click)="works.next(1)">
        <app-icon name="next" />Suivant
      </button>
      <button class="cut yes" type="button" (click)="works.linking.set(false)">
        <app-icon name="check" />Terminé
      </button>
    } @else {
      <div class="cut what" aria-live="polite">
        <b>{{ works.name() }}</b>
        <small [title]="works.text()">{{
          works.held() ? works.word() || "Touchez où le mettre" : works.text()
        }}</small>
      </div>
      @if (works.held()) {
        <button class="cut" type="button" (click)="works.cancel()">
          <app-icon name="close" />Annuler
        </button>
        <button
          class="cut yes"
          type="button"
          [attr.aria-disabled]="works.word() ? true : null"
          (click)="works.drop()"
        >
          <app-icon name="check" />Poser
        </button>
      } @else {
        @if (works.source()) {
          <button class="cut wire" type="button" (click)="link()">
            <app-icon name="wire" />Relier
          </button>
        }
        <button class="cut" type="button" (click)="works.lift()">
          <app-icon name="drag" />Déplacer
        </button>
        @if (works.turns()) {
          <button
            class="cut"
            type="button"
            [title]="
              works.chosen()?.kind === 'turret'
                ? 'Vers où elle tire'
                : 'Par où l’on sort de ce bout'
            "
            (click)="works.turn()"
          >
            <app-icon name="turn" />Tourner
          </button>
        }
        <button class="cut delete" type="button" (click)="state.remove()">
          <app-icon name="trash" />Supprimer
        </button>
        <button class="cut yes" type="button" (click)="state.choose(null)">
          <app-icon name="check" />Terminé
        </button>
      }
    }
  `,
  styles: `
    :host {
      display: flex;
      gap: 7px;
    }
    .what {
      --corner: 11px;
      display: flex;
      flex: 0 0 240px;
      flex-direction: column;
      justify-content: center;
      height: 62px;
      padding: 0 12px;

      b {
        color: var(--accent);
        font-size: 1rem;
      }

      small {
        font-size: 0.8rem;
        font-weight: 600;
        line-height: 1.15;
        color: var(--dim);
        // (un bouton qui commande tout en dirait trop : la suite est au survol)
        display: -webkit-box;
        overflow: hidden;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
      }
    }
    button {
      --corner: 10px;
      display: flex;
      flex: 1 1 0;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 3px;
      min-width: 0;
      height: 62px;
      padding: 0 2px;
      font-size: 0.82rem;
      font-weight: 700;
    }
    app-icon {
      font-size: 1.25rem;
      color: var(--accent);
    }
    .wire app-icon {
      color: #ffc93a;
    }
    .delete app-icon {
      color: #ff8a7a;
    }
    .yes {
      --edge: #d5f8ff;
      --fill: var(--accent);
      color: var(--ink);

      app-icon {
        color: inherit;
      }
    }
    [aria-disabled] {
      opacity: 0.45;
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      :host {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .what {
        grid-column: 1 / -1;
      }
      button {
        flex-direction: row;
        justify-content: flex-start;
        gap: 8px;
        height: 48px;
        padding: 0 10px;
        font-size: 0.92rem;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GadgetBarComponent {
  protected readonly state = inject(EditorState);
  protected readonly works = inject(GadgetsState);

  protected link() {
    if (this.works.targets().length > 0) {
      this.works.linking.set(true);
    } else {
      this.state.say(
        this.works.source()?.kind === "computer"
          ? "Posez d’abord une caméra armée"
          : "Posez d’abord ce qu’il doit commander",
      );
    }
  }
}
