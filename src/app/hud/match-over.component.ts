import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  input,
  output,
  viewChild,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import type { Rank } from "../game/standings";
import { PadMenuDirective } from "../shared/pad-menu.directive";

/** Le classement de fin de partie */
@Component({
  selector: "app-match-over",
  imports: [PadMenuDirective, RouterLink],
  template: `
    <div class="panel" appPadMenu>
      <h1>{{ title() }}</h1>
      <table>
        <thead>
          <tr>
            <th scope="col">Joueur</th>
            <th scope="col">Points</th>
            <th scope="col">Chutes</th>
          </tr>
        </thead>
        <tbody>
          @for (rank of ranks(); track $index) {
            <tr [class.me]="rank.me">
              <td>{{ rank.name }}</td>
              <td>{{ rank.kills }}</td>
              <td>{{ rank.deaths }}</td>
            </tr>
          }
        </tbody>
      </table>
      @if (lost()) {
        <p>L’hôte n’est plus là.</p>
      } @else if (host()) {
        <button
          #first
          class="button button-main"
          type="button"
          (click)="again.emit()"
        >
          Rejouer
        </button>
      } @else {
        <p role="status">L’hôte peut relancer une partie.</p>
      }
      <a #first class="button" routerLink="/">Quitter</a>
    </div>
  `,
  styleUrls: ["./pause-menu.component.scss", "./match-over.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MatchOverComponent {
  readonly ranks = input.required<readonly Rank[]>();
  /** Seul l'hôte relance une partie en ligne */
  readonly host = input(true);
  readonly lost = input(false);
  readonly again = output<void>();
  protected readonly title = computed(() => {
    const [best] = this.ranks();
    return best?.me ? "Victoire !" : `${best?.name} l'emporte`;
  });
  private readonly first = viewChild.required<ElementRef<HTMLElement>>("first");

  constructor() {
    // (on tire encore quand la partie s'arrête : pas d'appui par mégarde)
    afterNextRender(() =>
      setTimeout(() => this.first().nativeElement.focus(), 500),
    );
  }
}
