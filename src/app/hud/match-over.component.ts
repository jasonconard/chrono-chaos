import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { portraitOf } from "../game/creations";
import { clock } from "../game/hud-state";
import type { Rank } from "../game/standings";
import { KeeperService } from "../net/keeper.service";
import type { GameMode } from "../sim/world";
import { FaceComponent } from "../shared/face.component";
import { HandicapBadgeComponent } from "../shared/handicap-badge.component";
import { IconComponent } from "../shared/icon.component";
import { KeepMapComponent } from "../shared/keep-map.component";
import { LiveCastComponent } from "../shared/live-cast.component";
import { PadMenuDirective } from "../shared/pad-menu.directive";

/** La fin de partie : le résultat, la suite, et le classement */
@Component({
  selector: "app-match-over",
  imports: [
    FaceComponent,
    HandicapBadgeComponent,
    IconComponent,
    KeepMapComponent,
    LiveCastComponent,
    PadMenuDirective,
    RouterLink,
  ],
  template: `
    <div class="panel" appPadMenu [later]="true">
      <section [class.crowded]="crowded()">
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
          <p role="status">
            {{ leader() }} choisit la suite. Vous la jouerez, ici ou au salon.
          </p>
          <button
            #first
            class="button button-main"
            type="button"
            (click)="regrouped.emit()"
          >
            <app-icon name="group" />Au salon
          </button>
        }
        @if (online() && host() && !lost()) {
          <button class="button" type="button" (click)="regrouped.emit()">
            <app-icon name="sliders" />Changer la partie
          </button>
        }
        <app-keep-map />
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
        @if (!online() && !built()) {
          <a class="button" routerLink="/arcade" [queryParams]="step">
            <app-icon name="person" />Changer la partie
          </a>
        }
        @if (online()) {
          <button
            #first
            class="button button-quiet"
            type="button"
            (click)="parted.emit()"
          >
            <app-icon name="exit" />{{
              lost() ? "Quitter" : "Quitter le groupe"
            }}
          </button>
        } @else {
          <a
            #first
            class="button button-quiet"
            [routerLink]="built() ? '/editeur' : '/'"
            [queryParams]="built() ? { id: built() } : null"
          >
            <app-icon name="exit" />{{ built() ? "Ma carte" : "Quitter" }}
          </a>
        }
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
              <th scope="col">{{ heads()[0] }}</th>
              <th scope="col">{{ heads()[1] }}</th>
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
                  <th>{{ campScore(rank.mine) }}</th>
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
                      @if (rank.handicap; as handicap) {
                        <app-handicap-badge
                          [handicap]="handicap"
                          [tight]="true"
                        />
                      }
                      @if (rank.feats.length > 0) {
                        <small>{{ titles(rank) }}</small>
                      }
                    </span>
                  </div>
                </td>
                @for (cell of cells(rank); track $index) {
                  <td>{{ cell }}</td>
                }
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
  readonly mode = input<GameMode>("solo");
  /** Ce que la partie a duré (s) */
  readonly played = input.required<number>();
  /** Seul l'hôte relance une partie en ligne */
  readonly host = input(true);
  readonly lost = input(false);
  /** En ligne : la suite se choisit au salon */
  readonly online = input(false);
  /** Le nom de l'hôte */
  readonly leader = input("L’hôte");
  /** La carte construite où l'on jouait : c'est là qu'on revient */
  readonly built = input<string | null>(null);
  readonly again = output<void>();
  /** Retour au salon : avec tous quand c'est l'hôte, seul sinon */
  readonly regrouped = output<void>();
  readonly parted = output<void>();
  protected readonly step = { etape: "perso" };
  private readonly keeper = inject(KeeperService);
  /** Une carte à garder, et tous les autres boutons */
  protected readonly crowded = computed(
    () => !!this.keeper.state() && !this.built(),
  );
  /** En survie : la partie se compte en vies */
  protected readonly alive = computed(() => this.ranks()[0]?.lives != null);
  /** En compte à rebours : elle se compte en temps tenu */
  protected readonly timed = computed(() => this.ranks()[0]?.held != null);
  /** Ce que comptent les deux colonnes du classement */
  protected readonly heads = computed((): readonly [string, string] => {
    switch (this.mode()) {
      case "hourglass":
        return ["Sablier", "Victimes"];
      case "colossus":
        return ["Règne", "Victimes"];
      case "zones":
        return ["Zones", "Victimes"];
      case "escort":
        return ["Victimes", "Chutes"];
      case "heist":
        return ["Butins", "Victimes"];
      case "virus":
        return ["Sain", "Contaminés"];
      case "horde":
        return ["Points", "Victimes"];
      default:
        return [
          "Points",
          this.alive() ? "Vies" : this.timed() ? "Tenu" : "Chutes",
        ];
    }
  });
  /** Le total de chaque camp */
  protected readonly camps = computed(() => {
    const sum = (mine: boolean) =>
      this.ranks()
        .filter((rank) => rank.mine === mine)
        .reduce((total, { kills }) => total + kills, 0);
    const of = (mine: boolean) =>
      this.ranks().find((rank) => rank.mine === mine)?.total ?? sum(mine);
    return { us: of(true), them: of(false) };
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
    if (best?.wave !== undefined) {
      return `Vague ${best.wave}`;
    }
    const virus = this.mode() === "virus";
    if (virus && !this.mine()?.won && this.safe() > 1) {
      return "Les sains l'emportent";
    }
    return best?.me || (virus && this.mine()?.won)
      ? "Victoire !"
      : `${best?.name} l'emporte`;
  });
  protected readonly sum = computed(() => {
    const at = this.ranks().findIndex(({ me }) => me);
    if (this.mode() === "horde") {
      const { points = 0 } = this.mine() ?? {};
      return `La horde vous a eu au bout de ${clock(this.played())}, avec ${points} point${points > 1 ? "s" : ""}`;
    }
    if (this.mode() === "virus") {
      const mine = this.mine();
      const others = this.safe() - 1;
      return !mine?.won
        ? `Le virus vous a eu au bout de ${clock(mine?.points ?? 0)}`
        : others > 0
          ? `Vous avez échappé au virus, comme ${others} autre${others > 1 ? "s" : ""}`
          : `Dernier sain, au bout de ${clock(mine.points ?? 0)}`;
    }
    const kills = this.ranks()[at]?.kills ?? 0;
    const sand = this.mode() === "hourglass";
    const king = this.mode() === "colossus";
    const held = Math.floor(this.ranks()[at]?.points ?? 0);
    const points = sand
      ? `${held} s de sablier`
      : king
        ? `${held} point${held > 1 ? "s" : ""} de règne`
        : `${kills} point${kills > 1 ? "s" : ""}`;
    const [best, second] = this.ranks();
    if (best?.mine != null) {
      const { us, them } = this.camps();
      const deeds = this.ranks()[at]?.deeds ?? 0;
      const s = deeds > 1 ? "s" : "";
      if (this.mode() === "zones") {
        return `${us} à ${them}, dont ${deeds} zone${s} prise${s} par vous`;
      }
      if (this.mode() === "escort") {
        const [mine, other] = [this.campScore(true), this.campScore(false)];
        // (les deux ont tenu : la vie qui leur reste les départage)
        const [a, b] = [us, them].map((n) => Math.round((n % 1) * 1000));
        const life =
          mine === other && a && b ? `, ${a} de vie contre ${b}` : "";
        return `Votre protégé a tenu ${mine}, le leur ${other}${life}`;
      }
      if (this.mode() === "heist") {
        return `${us} à ${them}, dont ${deeds} butin${s} rapporté${s} par vous`;
      }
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
  private readonly mine = computed(() => this.ranks().find(({ me }) => me));
  /** Combien ont gagné */
  private readonly safe = computed(
    () => this.ranks().filter(({ won }) => won).length,
  );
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

  protected cells(rank: Rank): readonly (string | number)[] {
    const { kills, deaths, lives, held, points = 0, deeds = 0 } = rank;
    switch (this.mode()) {
      case "hourglass":
        return [clock(points), kills];
      case "zones":
      case "heist":
        return [deeds, kills];
      case "virus":
        return [clock(points), deeds];
      case "colossus":
        return [Math.floor(points), kills];
      case "horde":
        return [points, kills];
      default:
        return [kills, held !== null ? clock(held) : (lives ?? deaths)];
    }
  }

  protected campScore(mine: boolean): string | number {
    const { us, them } = this.camps();
    const total = mine ? us : them;
    return this.mode() === "escort" ? clock(Math.floor(total)) : total;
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
