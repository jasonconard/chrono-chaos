import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  input,
  output,
  viewChild,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { PadMenuDirective } from "../shared/pad-menu.directive";

@Component({
  selector: "app-pause-menu",
  imports: [PadMenuDirective, RouterLink],
  template: `
    <div class="panel" appPadMenu (back)="resumed.emit()">
      <h1>Pause</h1>
      <button
        #first
        class="button button-main"
        type="button"
        (click)="resumed.emit()"
      >
        Reprendre
      </button>
      <button class="button" type="button" (click)="crowded.emit()">
        + 10 cow-boys
        @if (crowd() > 0) {
          ({{ crowd() }})
        }
      </button>
      <a class="button" routerLink="/">Quitter</a>
      <dl>
        <dt>Tactile</dt>
        <dd>pouce gauche pour bouger, pouce droit pour viser</dd>
        <dt>Clavier</dt>
        <dd>
          ZQSD, souris, clic pour tirer, R pour recharger, Espace pour sauter
        </dd>
        <dt>Manette</dt>
        <dd>
          sticks, gâchette droite pour tirer, X pour recharger, A pour sauter
        </dd>
      </dl>
    </div>
  `,
  styleUrl: "./pause-menu.component.scss",
  host: { "(window:keydown.escape)": "resumed.emit()" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PauseMenuComponent {
  /** Banc d'essai : personnages ajoutés */
  readonly crowd = input(0);
  readonly resumed = output<void>();
  readonly crowded = output<void>();
  private readonly first =
    viewChild.required<ElementRef<HTMLButtonElement>>("first");

  constructor() {
    afterNextRender(() => this.first().nativeElement.focus());
  }
}
