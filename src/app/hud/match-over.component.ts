import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  input,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { clock } from "../game/hud-state";
import type { Rank } from "../game/standings";
import { FaceComponent } from "../shared/face.component";
import { IconComponent } from "../shared/icon.component";
import { PadMenuDirective } from "../shared/pad-menu.directive";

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
        @if (honoured()) {
          <button
            class="button"
            type="button"
            aria-controls="results"
            (click)="stories.set(!stories())"
          >
            <app-icon name="trophy" />{{ stories() ? "Classement" : "Succès" }}
          </button>
        }
        @if (!online()) {
          <a class="button" routerLink="/arcade" [queryParams]="step">
            <app-icon name="person" />Changer la partie
          </a>
        }
        <a #first class="button button-quiet" routerLink="/">
          <app-icon name="exit" />Quitter
        </a>
      </section>
      @if (stories()) {
        <div class="stories" id="results" tabindex="0">
          <h2>Succès</h2>
          <ul>
            @for (rank of mineFirst(); track $index) {
              <li [class.me]="rank.me">
                <app-face [cast]="rank.cast" />
                <div>
                  @for (feat of rank.feats; track feat.name) {
                    <p>
                      <b>{{ feat.name }}</b> {{ feat.line }}
                    </p>
                  }
                  <small>{{ rank.name }}</small>
                </div>
              </li>
            }
          </ul>
        </div>
      } @else {
        <table id="results">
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
                <td>
                  <div class="who">
                    <app-face [cast]="rank.cast" />
                    <span>
                      {{ rank.name }}
                      @if (rank.feats.length > 0) {
                        <small>{{ titles(rank) }}</small>
                      }
                    </span>
                  </div>
                </td>
                <td>{{ rank.kills }}</td>
                <td>{{ rank.deaths }}</td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  styleUrl: "./match-over.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MatchOverComponent {
  readonly ranks = input.required<readonly Rank[]>();
  /** Durée d'une partie (s) */
  readonly time = input.required<number>();
  /** Temps qu'il restait à jouer (s) */
  readonly left = input.required<number>();
  /** Seul l'hôte relance une partie en ligne */
  readonly host = input(true);
  readonly lost = input(false);
  /** En ligne, changer de personnage ferait quitter la partie */
  readonly online = input(false);
  readonly again = output<void>();
  protected readonly step = { etape: "perso" };
  protected readonly title = computed(() => {
    const [best] = this.ranks();
    return best?.me ? "Victoire !" : `${best?.name} l'emporte`;
  });
  protected readonly sum = computed(() => {
    const at = this.ranks().findIndex(({ me }) => me);
    const kills = this.ranks()[at]?.kills ?? 0;
    const points = `${kills} point${kills > 1 ? "s" : ""}`;
    return at === 0
      ? `${points} en ${clock(this.time() - this.left())}`
      : `Vous finissez n° ${at + 1}, avec ${points}`;
  });
  /** Les succès de chacun, à la place du classement */
  protected readonly stories = signal(false);
  protected readonly mineFirst = computed(() =>
    [...this.ranks()].sort((a, b) => Number(b.me) - Number(a.me)),
  );
  protected readonly honoured = computed(() =>
    this.ranks().some(({ feats }) => feats.length > 0),
  );
  private readonly first = viewChild.required<ElementRef<HTMLElement>>("first");

  protected titles({ feats }: Rank): string {
    return feats.map(({ name }) => name).join(" · ");
  }

  constructor() {
    // (on tire encore quand la partie s'arrête : pas d'appui par mégarde)
    afterNextRender(() =>
      setTimeout(() => this.first().nativeElement.focus(), 500),
    );
  }
}
