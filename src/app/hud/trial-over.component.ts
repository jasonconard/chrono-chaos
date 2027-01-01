import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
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
import { Result, isOpen, nextOf } from "../game/ligue";
import {
  MEDALS,
  MEDAL_NAMES,
  Medal,
  goalOf,
  rankOf,
  sayScore,
} from "../game/medals";
import type { StealthTale } from "../game/stealth-hud";
import { FAMILY_NAMES, Trial } from "../game/trials";
import { IconComponent } from "../shared/icon.component";
import { MedalComponent } from "../shared/medal.component";
import { PadMenuDirective } from "../shared/pad-menu.directive";
import { RewardComponent } from "../shared/reward.component";
import { UiFeel } from "../shared/ui-feel";

/** L'or s'affiche, tremble, puis se brise (ms) */
const CRACK = 1700;
const BREAK = 2900;

const still = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** La fin d'une épreuve : la médaille, le score, ce qui s'ouvre, et la suite */
@Component({
  selector: "app-trial-over",
  imports: [
    IconComponent,
    MedalComponent,
    PadMenuDirective,
    RewardComponent,
    RouterLink,
  ],
  template: `
    <div
      class="panel"
      appPadMenu
      [later]="true"
      [class.secret]="act() === 'after'"
    >
      <div class="prize" [class]="act()" [class.none]="!shown()">
        @if (act() === "after") {
          <i class="rays"></i>
          @for (shard of shards; track $index) {
            <i class="shard" [style.--turn]="shard + 'turn'"></i>
          }
        }
        @for (medal of [shown()]; track medal) {
          <app-medal [medal]="medal" />
        }
      </div>
      <section aria-live="polite">
        <p class="where">{{ families[trial().family] }} · {{ trial().name }}</p>
        <h1>{{ title() }}</h1>
        @if (tale()?.line; as line) {
          <p class="line">{{ line }}</p>
        }
        <p class="score">
          @if (arrived()) {
            <b>{{ say(result().score) }}</b>
          }
          @if (result().record) {
            <span class="fresh">Record battu !</span>
          } @else if (result().best !== result().score) {
            <span>Votre meilleur : {{ say(result().best) }}</span>
          }
        </p>
        @if (tale(); as tale) {
          <div class="bill">
            <table>
              <tbody>
                @for (cost of tale.costs; track cost.name) {
                  <tr [class.free]="!cost.lost">
                    <th scope="row">{{ cost.name }}</th>
                    <td>{{ cost.count }}</td>
                    <td>{{ cost.lost ? "−" + cost.lost : "0" }}</td>
                  </tr>
                }
              </tbody>
            </table>
            @if (result().unlocked) {
              <div class="cut won">
                <app-reward [reward]="trial().reward" [won]="true" />
                <strong>Débloqué !</strong>
              </div>
            }
          </div>
        }
        @if (act() === "after") {
          <p class="line">
            Personne ne vous en avait parlé. Vous l’avez trouvée quand même.
          </p>
        } @else if (aim(); as aim) {
          <p class="line aim">
            <app-medal [medal]="aim.medal" />{{ aim.line }}
          </p>
        }
        @if (result().unlocked && !tale()) {
          <div class="cut won">
            <app-reward [reward]="trial().reward" [won]="true" />
            <strong>Débloqué !</strong>
          </div>
        }
        @if (result().opened; as family) {
          <p class="cut opened">
            <app-icon name="trophy" />Ligue {{ families[family] }} ouverte
          </p>
        }
        <div class="acts">
          <button
            #first
            class="button"
            type="button"
            [class.button-main]="!onward()"
            (click)="again.emit()"
          >
            <app-icon name="reset" />Rejouer
          </button>
          @if (next(); as next) {
            <a
              class="button"
              routerLink="/ligue"
              [queryParams]="{ epreuve: next.id }"
              [class.button-main]="onward()"
            >
              <app-icon name="next" />Épreuve suivante
            </a>
          }
          <a
            class="button button-quiet"
            routerLink="/ligue"
            [queryParams]="tale() ? {} : { epreuve: trial().id }"
          >
            <app-icon name="exit" />{{ tale() ? "Les défis" : "Quitter" }}
          </a>
        </div>
      </section>
    </div>
  `,
  styleUrl: "./trial-over.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrialOverComponent {
  readonly trial = input.required<Trial>();
  readonly result = input.required<Result>();
  /** Une infiltration : son titre et son décompte */
  readonly tale = input<StealthTale | null>(null);
  readonly again = output<void>();
  protected readonly families = FAMILY_NAMES;
  protected readonly shards = Array.from({ length: 12 }, (_, i) => i / 12);
  /** La surprise : l'or d'abord, comme si de rien n'était */
  protected readonly act = signal<"plain" | "before" | "crack" | "after">(
    "plain",
  );
  protected readonly shown = computed((): Medal | null => {
    const act = this.act();
    return act === "before" || act === "crack" ? "gold" : this.result().medal;
  });
  protected readonly title = computed(() => {
    const medal = this.shown();
    const named = this.tale()?.title;
    if (medal && named && this.act() !== "after") {
      return named;
    }
    if (medal) {
      return medal === "platinum" ? "Platine !" : MEDAL_NAMES[medal];
    }
    return !this.trial().win || this.result().won
      ? "Raté de peu"
      : this.trial().drill
        ? "Temps écoulé"
        : "Perdu";
  });
  /** Ce qu'il fallait pour la médaille d'au-dessus ; après l'or, plus rien à annoncer */
  protected readonly aim = computed(() => {
    const medal = MEDALS[rankOf(this.result().medal)];
    return medal && rankOf(medal) <= rankOf("gold")
      ? { medal, line: goalOf(this.trial(), medal) }
      : null;
  });
  protected readonly next = computed(() => {
    // (à relire après chaque partie : elle a pu ouvrir la suite)
    this.result();
    // (l'infiltration est encore à part)
    const alone = this.trial().family === "stealth";
    const next = alone ? null : nextOf(this.trial());
    return next && isOpen(next) ? next : null;
  });
  /** L'argent en poche, on passe plutôt à la suite */
  protected readonly onward = computed(
    () => !!this.next() && rankOf(this.result().medal) >= rankOf("silver"),
  );
  private readonly first = viewChild.required<ElementRef<HTMLElement>>("first");
  private readonly feel = inject(UiFeel);

  constructor() {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (ms: number, then: () => void) =>
      timers.push(setTimeout(then, ms));
    inject(DestroyRef).onDestroy(() => timers.forEach(clearTimeout));
    afterNextRender(() => {
      // (on tire encore quand la partie s'arrête : pas d'appui par mégarde)
      later(500, () => this.first().nativeElement.focus());
      const { medal, better } = this.result();
      if (medal) {
        later(250, () => this.feel.play("medal"));
      }
      if (medal !== "platinum" || !better) {
        return;
      }
      if (still()) {
        this.act.set("after");
        later(600, () => this.feel.play("secret"));
        return;
      }
      this.act.set("before");
      later(CRACK, () => {
        this.act.set("crack");
        this.feel.buzz("glitch");
      });
      later(BREAK, () => {
        this.act.set("after");
        this.feel.play("secret");
      });
    });
  }

  /** Une course inachevée n'a pas de temps */
  protected readonly arrived = computed(
    () => this.result().won || this.trial().family !== "race",
  );
  protected say(score: number): string {
    return sayScore(this.trial().measure, score);
  }
}
