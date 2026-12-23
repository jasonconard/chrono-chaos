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
import { clock } from "../game/hud-state";
import type { Rank } from "../game/standings";
import { FaceComponent } from "../shared/face.component";
import { IconComponent } from "../shared/icon.component";
import { PadMenuDirective } from "../shared/pad-menu.directive";
import { RULES } from "../sim/world";

/** La fin de partie : le résultat, la suite, et le classement */
@Component({
  selector: "app-match-over",
  imports: [FaceComponent, IconComponent, PadMenuDirective, RouterLink],
  template: `
    <div class="panel" appPadMenu>
      <section>
        <h1>{{ title() }}</h1>
        <p class="sum">{{ sum() }}</p>
        @if (lost()) {
          <p>L’hôte n’est plus là.</p>
        } @else if (host()) {
          <button
            #first
            class="button button-main"
            type="button"
            (click)="again.emit()"
          >
            <app-icon name="reset" />Rejouer
          </button>
        } @else {
          <p role="status">L’hôte peut relancer une partie.</p>
        }
        @if (!online()) {
          <a class="button" routerLink="/choix" [queryParams]="fromGame">
            <app-icon name="person" />Personnage et armes
          </a>
        }
        <a #first class="button button-quiet" routerLink="/">
          <app-icon name="exit" />Quitter
        </a>
      </section>
      <table>
        <thead>
          <tr>
            <th scope="col" colspan="2">Classement</th>
            <th scope="col">Points</th>
            <th scope="col">Chutes</th>
          </tr>
        </thead>
        <tbody>
          @for (rank of ranks(); track $index) {
            <tr [class.me]="rank.me">
              <td>
                @if ($first) {
                  <app-icon name="trophy" />
                } @else {
                  {{ $index + 1 }}
                }
              </td>
              <td><app-face [cast]="rank.cast" />{{ rank.name }}</td>
              <td>{{ rank.kills }}</td>
              <td>{{ rank.deaths }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styleUrl: "./match-over.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MatchOverComponent {
  readonly ranks = input.required<readonly Rank[]>();
  /** Temps qu'il restait à jouer (s) */
  readonly left = input.required<number>();
  /** Seul l'hôte relance une partie en ligne */
  readonly host = input(true);
  readonly lost = input(false);
  /** En ligne, changer de personnage ferait quitter la partie */
  readonly online = input(false);
  readonly again = output<void>();
  protected readonly fromGame = { retour: "jeu" };
  protected readonly title = computed(() => {
    const [best] = this.ranks();
    return best?.me ? "Victoire !" : `${best?.name} l'emporte`;
  });
  protected readonly sum = computed(() => {
    const at = this.ranks().findIndex(({ me }) => me);
    const kills = this.ranks()[at]?.kills ?? 0;
    const points = `${kills} point${kills > 1 ? "s" : ""}`;
    return at === 0
      ? `${points} en ${clock(RULES.time - this.left())}`
      : `Vous finissez n° ${at + 1}, avec ${points}`;
  });
  private readonly first = viewChild.required<ElementRef<HTMLElement>>("first");

  constructor() {
    // (on tire encore quand la partie s'arrête : pas d'appui par mégarde)
    afterNextRender(() =>
      setTimeout(() => this.first().nativeElement.focus(), 500),
    );
  }
}
