import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from "@angular/core";
import { Router } from "@angular/router";
import { modesOf } from "../../craft/modes";
import { type Playable, allows } from "../../game/craft-modes";
import { loadLoadout, saveLoadout } from "../../game/loadout";
import { hasQuest } from "../../craft/quests";
import { QUEST_NAMES } from "../../game/map-quests";
import { sayTarget, targetOf } from "../../game/map-scores";
import { SHELF } from "../../game/map-shelf";
import { MODE_NAMES } from "../../game/match-rules";
import { myName, rename } from "../../game/my-name";
import {
  type Parcel,
  creditOf,
  fileNameOf,
  pack,
  parcelOf,
} from "../../game/parcel";
import { cleanName } from "../../net/code";
import { BackdropComponent } from "../../shared/backdrop.component";
import { IconComponent } from "../../shared/icon.component";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import {
  type Question,
  QuestionComponent,
} from "../../shared/question.component";
import { shareFile } from "../../shared/share";

const SAVED: Question = {
  title: "Fichier enregistré",
  text: "Il est dans vos téléchargements : envoyez-le à qui vous voulez. On l’ouvre depuis « Mes cartes ».",
  yes: "Compris",
};
const FAILED: Question = {
  title: "Pas envoyé",
  text: "Le fichier n’a pas pu se faire. Réessayez.",
  yes: "Compris",
};

/** Jouer sur sa carte avec des amis, ou la leur envoyer */
@Component({
  selector: "app-share-map",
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
          <h1>
            Partager
            @if (map(); as one) {
              <small>{{ one.name }}</small>
            }
          </h1>
        </header>
        @if (map(); as one) {
          <div class="columns">
            <section class="about">
              <span class="photo">
                @if (one.photo) {
                  <img [src]="one.photo" alt="" width="320" height="200" />
                } @else {
                  <app-icon name="rooms" />
                }
              </span>
              @if (!mine()) {
                <b>{{ credit() }}</b>
              }
              @if (mine() || signs()) {
                <label>
                  {{ mine() ? "Une carte de" : "Votre nom" }}
                  <input
                    type="text"
                    maxlength="14"
                    autocomplete="off"
                    placeholder="Votre nom"
                    [value]="name()"
                    (input)="sign($event)"
                  />
                </label>
              }
              @if (mine() && credit(); as text) {
                <small>{{ text }}</small>
              }
              @if (quest(); as text) {
                <small class="quest"
                  ><app-icon name="trophy" />{{ text }}</small
                >
              }
              <small class="modes">{{ modes() || "Encore vide" }}</small>
            </section>
            <section class="ways">
              <div class="way cut">
                <app-icon name="online" />
                <p>
                  <b>Jouer en ligne</b>
                  <small>{{
                    ready()
                      ? "Vos amis reçoivent la carte"
                      : "Il faut d’abord un sol où marcher"
                  }}</small>
                </p>
                <button
                  class="button button-main"
                  type="button"
                  [disabled]="!ready()"
                  (click)="host()"
                >
                  Créer la partie
                </button>
              </div>
              <div class="way cut">
                <app-icon name="send" />
                <p>
                  <b>Envoyer le fichier</b>
                  <small>Par message, e-mail… {{ weight() }}</small>
                </p>
                <button class="button" type="button" (click)="send()">
                  Envoyer
                </button>
              </div>
              <div class="way cut">
                <app-icon name="camera" />
                <p>
                  <b>Changer la photo</b>
                  <small>Prise pendant la visite</small>
                </p>
                <button class="button" type="button" (click)="shoot()">
                  Photo
                </button>
              </div>
              <div class="way cut">
                <app-icon name="copy" />
                <p>
                  <b>On peut la copier et la modifier</b>
                  <small>
                    La copie portera « d’après une carte de
                    {{ parcel()!.by }} »
                  </small>
                </p>
              </div>
            </section>
          </div>
        }
      </div>
      @if (asking(); as question) {
        <app-question [asked]="question" (answered)="asking.set(null)" />
      }
    </main>
  `,
  styleUrls: ["./page.scss", "./parcel.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShareMapComponent {
  readonly id = input<string>();
  protected readonly map = signal<Playable | null>(null);
  protected readonly name = signal(myName());
  protected readonly asking = signal<Question | null>(null);
  /** (une carte reçue et jamais touchée garde le nom de son auteur) */
  protected readonly mine = computed(() => this.map()?.origin?.changed ?? true);
  protected readonly credit = computed(() => {
    const map = this.map();
    return map && creditOf(map);
  });
  /** Son défi, et le score qui part avec */
  protected readonly quest = computed(() => {
    const { plan } = this.map()!;
    return hasQuest(plan)
      ? `${QUEST_NAMES[plan.quest!.kind]}. ${sayTarget(this.map()!) || "Pas de score à battre : faites-y un score d’abord"}`
      : "";
  });
  /** Le score à battre est le sien : il part à son nom */
  protected readonly signs = computed(() => targetOf(this.map()!)?.by === "");
  protected readonly ready = computed(() => allows(this.map(), "solo"));
  protected readonly modes = computed(() =>
    modesOf(this.map()!.plan)
      .map((mode) => MODE_NAMES[mode])
      .join(", "),
  );
  protected readonly parcel = computed(() => {
    const map = this.map();
    return map && parcelOf(map, cleanName(this.name(), ""));
  });
  /** Le fichier, prêt avant qu'on ne le demande : on voit son poids */
  private readonly packed = signal<{
    readonly parcel: Parcel;
    readonly bytes: Uint8Array;
  } | null>(null);
  protected readonly weight = computed(() => {
    const size = this.packed()?.bytes.length;
    return size ? `${Math.ceil(size / 1024)} Ko` : "";
  });
  private readonly shelf = inject(SHELF);
  private readonly router = inject(Router);

  constructor() {
    effect(() => void this.open(this.id() ?? ""));
    effect(() => {
      const parcel = this.parcel();
      if (parcel) {
        const wrapped = untracked(() => this.wrap(parcel));
        void wrapped.catch((error: unknown) => console.warn(error));
      }
    });
  }

  protected sign({ target }: Event) {
    this.name.set((target as HTMLInputElement).value);
    rename(this.name());
  }

  protected host() {
    const mine = this.map()!.id;
    saveLoadout({ ...loadLoadout(), mine, invented: false });
    const queryParams = { creer: "oui" };
    void this.router.navigate(["/en-ligne"], { queryParams });
  }

  protected async send() {
    const parcel = this.parcel()!;
    try {
      const done = await shareFile(
        fileNameOf(parcel.plan.name),
        await this.wrap(parcel),
      );
      if (done === "saved") {
        this.asking.set(SAVED);
      }
    } catch (error) {
      console.warn(error);
      this.asking.set(FAILED);
    }
  }

  protected shoot() {
    const queryParams = { id: this.map()!.id, visite: "photo" };
    void this.router.navigate(["/editeur"], { queryParams });
  }

  protected back() {
    if (this.asking()) {
      this.asking.set(null);
    } else {
      void this.router.navigate(["/cartes"]);
    }
  }

  private async open(id: string) {
    const map = await this.shelf.find(id);
    if (map?.plan) {
      this.map.set({ ...map, plan: map.plan });
    } else {
      void this.router.navigate(["/cartes"], { replaceUrl: true });
    }
  }

  private async wrap(parcel: Parcel): Promise<Uint8Array> {
    const last = this.packed();
    if (last?.parcel === parcel) {
      return last.bytes;
    }
    const bytes = await pack(parcel);
    // (le nom a pu changer entre-temps)
    if (this.parcel() === parcel) {
      this.packed.set({ parcel, bytes });
    }
    return bytes;
  }
}
