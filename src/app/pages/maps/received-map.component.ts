import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from "@angular/core";
import { Router } from "@angular/router";
import { modesOf } from "../../craft/modes";
import { lackOf } from "../../game/craft-modes";
import { hasQuest } from "../../craft/quests";
import { Inbox } from "../../game/inbox";
import { QUEST_NAMES } from "../../game/map-quests";
import { sayRival } from "../../game/map-scores";
import { SHELF, type SavedMap } from "../../game/map-shelf";
import { MODE_NAMES } from "../../game/match-rules";
import { keepParcel, keptOf } from "../../game/parcel";
import { BackdropComponent } from "../../shared/backdrop.component";
import { IconComponent } from "../../shared/icon.component";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import {
  type Question,
  QuestionComponent,
} from "../../shared/question.component";
import { REFUSED } from "./refused";

/** Une carte ouverte depuis un fichier : on la voit avant de la garder */
@Component({
  selector: "app-received-map",
  imports: [
    BackdropComponent,
    IconComponent,
    PadMenuDirective,
    QuestionComponent,
  ],
  template: `
    <main class="scene" appPadMenu (back)="back()">
      <app-backdrop />
      <div class="page" [attr.inert]="asking() ? '' : null">
        <header>
          <button
            class="button square"
            type="button"
            aria-label="Mes cartes"
            data-cue="back"
            (click)="back()"
          >
            <app-icon name="back" />
          </button>
          <h1>Carte reçue</h1>
        </header>
        @if (inbox.parcel(); as parcel) {
          <div class="columns">
            <section class="about">
              <span class="photo">
                @if (parcel.photo) {
                  <img [src]="parcel.photo" alt="" width="320" height="200" />
                } @else {
                  <app-icon name="rooms" />
                }
              </span>
            </section>
            <section class="about">
              <b>{{ parcel.plan.name }}</b>
              <small>{{ credit() }}</small>
              <small class="modes">{{ modes() || "Encore vide" }}</small>
              @if (quest(); as text) {
                <small class="quest"
                  ><app-icon name="trophy" />{{ text }}</small
                >
              }
              @if (kept()) {
                <small role="status">Déjà dans vos cartes</small>
              }
              <div class="row">
                @if (quest()) {
                  <button
                    class="button button-main"
                    type="button"
                    (click)="play(true)"
                  >
                    <app-icon name="trophy" />Relever le défi
                  </button>
                }
                <button
                  class="button"
                  type="button"
                  [class.button-main]="!quest()"
                  [disabled]="!ready()"
                  (click)="play()"
                >
                  <app-icon name="play" />Jouer
                </button>
                @if (!kept()) {
                  <button class="button" type="button" (click)="keep()">
                    <app-icon name="install" />Garder cette carte
                  </button>
                }
              </div>
            </section>
          </div>
        } @else if (inbox.failed()) {
          <section class="empty">
            <app-icon name="warn" />
            <p role="alert">
              <b>Ce fichier ne s’ouvre pas.</b>
              Ce n’est pas une carte de Chrono Chaos, il est abîmé, ou il vient
              d’une version plus récente du jeu.
            </p>
            <button class="button" type="button" (click)="back()">
              Mes cartes
            </button>
          </section>
        }
      </div>
      @if (asking(); as question) {
        <app-question [asked]="question" (answered)="asking.set(null)" />
      }
    </main>
  `,
  styleUrls: ["./page.scss", "./parcel.scss", "./maps.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReceivedMapComponent {
  protected readonly inbox = inject(Inbox);
  protected readonly asking = signal<Question | null>(null);
  private readonly maps = signal<readonly SavedMap[]>([]);
  /** Celle qu'on a déjà */
  protected readonly kept = computed(() => {
    const parcel = this.inbox.parcel();
    return parcel && keptOf(this.maps(), parcel);
  });
  protected readonly credit = computed(() => {
    const { by, after } = this.inbox.parcel()!;
    const from = after ? `, d’après une carte de ${after}` : "";
    return `Une carte de ${by}${from}`;
  });
  /** Son défi, et qui l'on doit y battre */
  protected readonly quest = computed(() => {
    const { plan, score } = this.inbox.parcel()!;
    const name = hasQuest(plan) ? QUEST_NAMES[plan.quest!.kind] : "";
    const rival = name && sayRival(plan, score ?? null);
    return rival ? `${name}. ${rival}` : name;
  });
  protected readonly ready = computed(
    () => !lackOf(this.inbox.parcel()!.plan, "solo"),
  );
  protected readonly modes = computed(() =>
    modesOf(this.inbox.parcel()!.plan)
      .map((mode) => MODE_NAMES[mode])
      .join(", "),
  );
  private readonly shelf = inject(SHELF);
  private readonly router = inject(Router);

  constructor() {
    effect(() => {
      // (refermée ou rechargée, la page n'a plus rien à montrer)
      if (!this.inbox.parcel() && !this.inbox.failed()) {
        this.leave();
      }
    });
    void this.shelf.all().then((maps) => this.maps.set(maps));
  }

  protected async play(quest = false) {
    const map = await this.store();
    if (map) {
      const queryParams = {
        carte: map.id,
        ...(quest ? { defi: "oui" } : { retour: "editeur" }),
      };
      void this.router.navigate(["/jeu"], { queryParams, replaceUrl: true });
    }
  }

  protected async keep() {
    if (await this.store()) {
      this.leave();
    }
  }

  protected back() {
    if (this.asking()) {
      this.asking.set(null);
    } else {
      this.inbox.clear();
    }
  }

  private async store(): Promise<SavedMap | null> {
    const map = await keepParcel(this.shelf, this.inbox.parcel()!);
    if (!map) {
      this.asking.set(REFUSED);
    }
    return map;
  }

  private leave() {
    void this.router.navigate(["/cartes"], { replaceUrl: true });
  }
}
