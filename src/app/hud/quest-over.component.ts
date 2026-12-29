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
  viewChild,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { type MapQuest, QUEST_NAMES, isDone } from "../game/map-quests";
import {
  MEDALS,
  MEDAL_NAMES,
  type Outcome,
  goalOf,
  judge,
  rankOf,
  sayScore,
} from "../game/medals";
import { IconComponent } from "../shared/icon.component";
import { MedalComponent } from "../shared/medal.component";
import { PadMenuDirective } from "../shared/pad-menu.directive";
import { UiFeel } from "../shared/ui-feel";

/** La fin du défi d'une carte construite : le score, et à qui le tour */
@Component({
  selector: "app-quest-over",
  imports: [IconComponent, MedalComponent, PadMenuDirective, RouterLink],
  template: `
    <div class="panel" appPadMenu [later]="true">
      <div class="prize" [class.none]="!medal()">
        @if (quest().rival) {
          <app-medal [medal]="medal()" />
        } @else {
          <app-icon class="cup" name="trophy" />
        }
      </div>
      <section aria-live="polite">
        <p class="where">{{ names[quest().kind] }} · {{ name() }}</p>
        <h1>{{ title() }}</h1>
        <p class="score">
          @if (done()) {
            <b>{{ say(outcome().score) }}</b>
          }
          @if (best(); as value) {
            @if (!record()) {
              <span>Votre meilleur : {{ say(value) }}</span>
            } @else if (quest().rival) {
              <span class="fresh">Votre record</span>
            }
          }
        </p>
        @if (aim(); as aim) {
          <p class="line aim">
            <app-medal [medal]="aim.medal" />{{ aim.line }}
          </p>
        } @else if (record()) {
          <p class="line">{{ next() }}</p>
        }
        @if (!kept()) {
          <p class="line" role="alert">
            Ce score n’a pas pu être gardé sur cet appareil.
          </p>
        }
        <div class="acts">
          <button
            #first
            class="button"
            type="button"
            [class.button-main]="!sends()"
            (click)="again.emit()"
          >
            <app-icon name="reset" />Rejouer
          </button>
          @if (best()) {
            <a
              class="button"
              routerLink="/cartes/partager"
              [queryParams]="{ id: map() }"
              [class.button-main]="sends()"
            >
              <app-icon name="send" />Envoyer
            </a>
          }
          @if (built()) {
            <a
              class="button button-quiet"
              routerLink="/editeur"
              [queryParams]="{ id: map() }"
            >
              <app-icon name="exit" />Ma carte
            </a>
          } @else {
            <a class="button button-quiet" routerLink="/cartes">
              <app-icon name="exit" />Quitter
            </a>
          }
        </div>
      </section>
    </div>
  `,
  styleUrl: "./trial-over.component.scss",
  styles: `
    .cup {
      color: #ffd42a;
      font-size: 0.8em;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestOverComponent {
  readonly quest = input.required<MapQuest>();
  /** La carte, et son nom */
  readonly map = input.required<string>();
  readonly name = input.required<string>();
  readonly outcome = input.required<Outcome>();
  /** Son meilleur score, celui-ci compris ; nul s'il n'y en a pas */
  readonly best = input.required<number | null>();
  /** Ce score est son meilleur */
  readonly record = input(false);
  /** Il est bien écrit sur l'appareil */
  readonly kept = input(true);
  /** On vient de l'éditeur */
  readonly built = input(false);
  readonly again = output<void>();
  protected readonly names = QUEST_NAMES;

  protected readonly done = computed(() =>
    isDone(this.quest(), this.outcome()),
  );
  protected readonly medal = computed(() =>
    judge(this.quest(), this.outcome()),
  );
  protected readonly title = computed(() => {
    const medal = this.medal();
    if (medal) {
      return MEDAL_NAMES[medal];
    }
    return !this.done()
      ? "Temps écoulé"
      : this.quest().rival
        ? "Raté de peu"
        : this.record()
          ? "Record à battre"
          : "Terminé";
  });
  /** La médaille d'au-dessus ; après l'or, c'est à l'autre de jouer */
  protected readonly aim = computed(() => {
    const medal = MEDALS[rankOf(this.medal())];
    return this.quest().rival && medal && rankOf(medal) <= rankOf("gold")
      ? { medal, line: goalOf(this.quest(), medal) }
      : null;
  });
  protected readonly next = computed(() => {
    const { rival } = this.quest();
    return rival
      ? `Renvoyez-lui la carte : ce sera à ${rival.by} de vous battre.`
      : "Envoyez la carte : vos amis auront ce score à battre.";
  });
  /** Après l'or, on passe plutôt la main */
  protected readonly sends = computed(
    () => this.record() && this.medal() === "gold",
  );
  private readonly first = viewChild.required<ElementRef<HTMLElement>>("first");
  private readonly feel = inject(UiFeel);

  constructor() {
    const timers: ReturnType<typeof setTimeout>[] = [];
    inject(DestroyRef).onDestroy(() => timers.forEach(clearTimeout));
    afterNextRender(() => {
      // (on tire encore quand la partie s'arrête : pas d'appui par mégarde)
      timers.push(setTimeout(() => this.first().nativeElement.focus(), 500));
      if (this.medal() || this.record()) {
        timers.push(setTimeout(() => this.feel.play("medal"), 250));
      }
    });
  }

  protected say(score: number): string {
    return sayScore(this.quest().measure, score);
  }
}
