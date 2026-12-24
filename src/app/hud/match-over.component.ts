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
import { portraitOf } from "../game/creations";
import { clock } from "../game/hud-state";
import type { Rank } from "../game/standings";
import { FaceComponent } from "../shared/face.component";
import { IconComponent } from "../shared/icon.component";
import { LiveCastComponent } from "../shared/live-cast.component";
import { PadMenuDirective } from "../shared/pad-menu.directive";

/** La fin de partie : le résultat, la suite, et le classement */
@Component({
  selector: "app-match-over",
  imports: [
    FaceComponent,
    IconComponent,
    LiveCastComponent,
    PadMenuDirective,
    RouterLink,
  ],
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
      @if (star(); as one) {
        <app-live-cast
          [cast]="one.cast"
          [look]="one.look"
          [image]="portraitOf(one.cast, one.made)"
          [greets]="true"
        />
      }
      @if (stories()) {
        <div class="stories" id="results" tabindex="0">
          <h2>Succès</h2>
          <ul>
            @for (rank of mineFirst(); track $index) {
              <li [class.me]="rank.me">
                <app-face [cast]="rank.cast" [made]="rank.made" />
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
              <th scope="col">
                {{ alive() ? "Vies" : timed() ? "Tenu" : "Chutes" }}
              </th>
            </tr>
          </thead>
          <tbody>
            @for (rank of ranks(); track $index) {
              @if (
                rank.mine !== null && rank.mine !== ranks()[$index - 1]?.mine
              ) {
                <tr class="camp" [class.them]="!rank.mine">
                  <th scope="rowgroup" colspan="2">
                    {{ rank.mine ? "Nous" : "Eux" }}
                  </th>
                  <th>{{ rank.mine ? camps().us : camps().them }}</th>
                  <th></th>
                </tr>
              }
              <tr [class.me]="rank.me">
                <td>
                  @if ($first && rank.mine === null) {
                    <app-icon name="trophy" />
                  } @else {
                    {{ placeAt($index) }}
                  }
                </td>
                <td>
                  <div class="who">
                    <app-face [cast]="rank.cast" [made]="rank.made" />
                    <span>
                      {{ rank.name }}
                      @if (rank.feats.length > 0) {
                        <small>{{ titles(rank) }}</small>
                      }
                    </span>
                  </div>
                </td>
                <td>{{ rank.kills }}</td>
                <td>
                  @if (rank.held !== null) {
                    {{ clock(rank.held) }}
                  } @else {
                    {{ rank.lives ?? rank.deaths }}
                  }
                </td>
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
  /** Ce que la partie a duré (s) */
  readonly played = input.required<number>();
  /** Seul l'hôte relance une partie en ligne */
  readonly host = input(true);
  readonly lost = input(false);
  /** En ligne, changer de personnage ferait quitter la partie */
  readonly online = input(false);
  readonly again = output<void>();
  protected readonly step = { etape: "perso" };
  /** En survie : la partie se compte en vies */
  protected readonly alive = computed(() => this.ranks()[0]?.lives != null);
  /** En compte à rebours : elle se compte en temps tenu */
  protected readonly timed = computed(() => this.ranks()[0]?.held != null);
  protected readonly clock = clock;
  /** Le total de chaque camp */
  protected readonly camps = computed(() => {
    const sum = (mine: boolean) =>
      this.ranks()
        .filter((rank) => rank.mine === mine)
        .reduce((total, { kills }) => total + kills, 0);
    return { us: sum(true), them: sum(false) };
  });
  /** Le vainqueur ; en équipe, le meilleur du camp qui gagne, ou du mien à égalité */
  protected readonly star = computed(() => {
    const ranks = this.ranks();
    const { us, them } = this.camps();
    return ranks.find(({ mine }) => mine === null || mine === us >= them);
  });
  protected readonly portraitOf = portraitOf;
  protected readonly title = computed(() => {
    const [best] = this.ranks();
    if (best?.mine != null) {
      const { us, them } = this.camps();
      return us === them ? "Égalité" : us > them ? "Victoire !" : "Défaite";
    }
    return best?.me ? "Victoire !" : `${best?.name} l'emporte`;
  });
  protected readonly sum = computed(() => {
    const at = this.ranks().findIndex(({ me }) => me);
    const kills = this.ranks()[at]?.kills ?? 0;
    const points = `${kills} point${kills > 1 ? "s" : ""}`;
    const [best, second] = this.ranks();
    if (best?.mine != null) {
      const { us, them } = this.camps();
      return `${us} à ${them}, dont ${points} de vous`;
    }
    const alone = this.timed() || (this.alive() && !second?.lives);
    if (at === 0 && alone) {
      return `Dernier debout en ${clock(this.played())}`;
    }
    return at === 0
      ? `${points} en ${clock(this.played())}`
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

  /** Chaque camp compte à partir de 1 */
  protected placeAt(index: number): number {
    const ranks = this.ranks();
    const first = ranks.findIndex(({ mine }) => mine === ranks[index]!.mine);
    return index - first + 1;
  }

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
