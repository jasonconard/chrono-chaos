import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  input,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { tuneOfId } from "../audio/tunes";
import { HudState, clock } from "../game/hud-state";
import type { Settings } from "../game/settings";
import type { Trial } from "../game/trials";
import type { Device } from "../input/actions";
import { IconComponent } from "../shared/icon.component";
import { MedalComponent } from "../shared/medal.component";
import { sided } from "../sim/quests";
import { MAPS, MapId } from "../sim/maps";
import { PadMenuDirective } from "../shared/pad-menu.directive";
import { type Group, GroupCardComponent } from "./group-card.component";
import { SettingsPanelComponent } from "./settings-panel.component";

type Lines = readonly (readonly [control: string, effect: string])[];

const HELP: Readonly<Record<Device, { title: string; lines: Lines }>> = {
  touch: {
    title: "Commandes tactiles",
    lines: [
      ["Pouce gauche", "bouger"],
      ["Pouce droit", "viser, même en glissant depuis un bouton"],
      [
        "Tir",
        "tirer ; maintenir pour viser à l'arc, à la grenade, à la roquette",
      ],
      ["Saut", "sauter, enjamber ; en l'air, s'agripper à un rebord"],
      ["Baissé", "s'accroupir ; tenu en courant, glisser"],
      ["Couvert", "près d'un abri : tenir pour se cacher, lâcher pour viser"],
    ],
  },
  keyboard: {
    title: "Commandes au clavier",
    lines: [
      ["Z Q S D", "bouger"],
      ["Souris", "viser, clic pour tirer"],
      ["Molette", "changer d'arme"],
      ["Espace", "sauter, enjamber ; en l'air, s'agripper à un rebord"],
      ["C", "s'accroupir ; tenu en courant, glisser"],
      ["E ou clic droit", "se mettre à couvert"],
      ["R", "recharger"],
      ["X", "marcher sans bruit, puis recourir"],
    ],
  },
  gamepad: {
    title: "Commandes à la manette",
    lines: [
      ["Sticks", "bouger et viser"],
      ["Gâchette droite", "tirer"],
      ["Gâchette gauche", "se mettre à couvert"],
      ["A", "sauter, enjamber ; en l'air, s'agripper à un rebord"],
      ["B", "s'accroupir ; tenu en courant, glisser"],
      ["X", "recharger"],
      ["Y", "changer d'arme"],
    ],
  },
};

@Component({
  selector: "app-pause-menu",
  imports: [
    GroupCardComponent,
    IconComponent,
    MedalComponent,
    PadMenuDirective,
    RouterLink,
    SettingsPanelComponent,
  ],
  template: `
    @if (tuning()) {
      <app-settings-panel
        [settings]="settings()"
        [versus]="versus()"
        (changed)="changed.emit($event)"
        (closed)="tuning.set(false)"
      />
    } @else if (gathering()) {
      <div
        class="ask cut"
        role="alertdialog"
        aria-labelledby="ask"
        appPadMenu
        start="back"
        (back)="gathering.set(false)"
      >
        <div>
          <h2 id="ask">Tout le monde au salon ?</h2>
          <p>{{ warning() }}</p>
        </div>
        <button
          #first
          class="button"
          type="button"
          (click)="gathering.set(false)"
        >
          <app-icon name="play" />Continuer
        </button>
        <button
          class="button button-main"
          type="button"
          (click)="regrouped.emit()"
        >
          <app-icon name="group" />Au salon
        </button>
      </div>
    } @else {
      <div class="panel" appPadMenu (back)="resumed.emit()">
        <div class="menu">
          <h1>Pause</h1>
          <p>{{ summary() }}</p>
          @if (hud().aim; as aim) {
            <p class="aim"><app-medal [medal]="aim.medal" />{{ aim.line }}</p>
          }
          <button
            #first
            class="button button-main"
            type="button"
            (click)="resumed.emit()"
          >
            <app-icon name="play" />Reprendre
          </button>
          @if (trial() || quest()) {
            <button class="button" type="button" (click)="again.emit()">
              <app-icon name="reset" />Rejouer
            </button>
          }
          <button class="button" type="button" (click)="tuning.set(true)">
            <app-icon name="sliders" />Réglages
          </button>
          @if (noting()) {
            <button class="button" type="button" (click)="captured.emit()">
              <app-icon name="camera" />Commenter une capture
            </button>
          }
          @if (bench()) {
            <button class="button" type="button" (click)="crowded.emit()">
              <app-icon name="plus" />10 cow-boys
              @if (crowd() > 0) {
                ({{ crowd() }})
              }
            </button>
          }
          @if (group(); as together) {
            <button
              class="button"
              type="button"
              (click)="together.host ? gathering.set(true) : regrouped.emit()"
            >
              <app-icon name="group" />Retour au salon
            </button>
            <button
              class="button button-quiet"
              type="button"
              (click)="parted.emit()"
            >
              <app-icon name="exit" />Quitter le groupe
            </button>
          } @else if (free()) {
            <button
              class="button button-quiet"
              type="button"
              (click)="quitted.emit()"
            >
              <app-icon name="exit" />Revenir à la visite
            </button>
          } @else {
            <a
              class="button button-quiet"
              [routerLink]="way().to"
              [queryParams]="way().with"
            >
              <app-icon name="exit" />{{ way().name }}
            </a>
          }
        </div>
        <div class="side">
          @if (tune(); as title) {
            <div class="tune cut" role="group" aria-label="Musique">
              <button
                class="button"
                type="button"
                aria-label="Morceau précédent"
                (click)="tuned.emit(-1)"
              >
                <app-icon name="before" />
              </button>
              <app-icon name="note" />
              <p aria-live="polite">
                {{ title }}
                <small>{{ silent() ?? "Musique de cette carte" }}</small>
              </p>
              <button
                class="button"
                type="button"
                aria-label="Morceau suivant"
                (click)="tuned.emit(1)"
              >
                <app-icon name="after" />
              </button>
            </div>
          }
          @if (group(); as together) {
            <app-group-card class="card" [group]="together" />
          }
          <section class="card" [class.spare]="group()">
            <h2>{{ help().title }}</h2>
            <dl>
              @for (line of help().lines; track line[0]) {
                <dt>{{ line[0] }}</dt>
                <dd>{{ line[1] }}</dd>
              }
            </dl>
          </section>
        </div>
      </div>
    }
  `,
  styleUrl: "./pause-menu.component.scss",
  host: { "(window:keydown.escape)": "escape()" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PauseMenuComponent {
  readonly hud = input.required<HudState>();
  /** Montre le banc d'essai */
  readonly bench = input(false);
  /** Contre des bots qu'on peut régler */
  readonly versus = input(true);
  /** La carte où l'on se balade seul */
  readonly visit = input<MapId | null>(null);
  /** L'épreuve de la ligue en cours */
  readonly trial = input<Trial | null>(null);
  /** Le défi d'une carte construite est en cours */
  readonly quest = input(false);
  /** La carte qu'on essaie depuis l'éditeur : on y revient */
  readonly built = input<string | null>(null);
  /** Avec des bots, pendant la visite de sa carte : ni score, ni fin */
  readonly free = input(false);
  /** Sur une de ses cartes, ou une carte inventée : choisie dans l'Arcade */
  readonly own = input(false);
  /** Banc d'essai : personnages ajoutés */
  readonly crowd = input(0);
  /** On peut envoyer une capture commentée */
  readonly noting = input(false);
  /** En ligne : le groupe avec qui l'on joue */
  readonly group = input<Group | null>(null);
  readonly settings = input.required<Settings>();
  readonly changed = output<Settings>();
  readonly resumed = output<void>();
  /** Un défi, repris du début sans attendre la fin */
  readonly again = output<void>();
  /** Le morceau suivant (1) ou précédent (-1) */
  readonly tuned = output<1 | -1>();
  readonly crowded = output<void>();
  readonly captured = output<void>();
  readonly quitted = output<void>();
  /** Retour au salon : pour tous quand c'est l'hôte, seul sinon */
  readonly regrouped = output<void>();
  readonly parted = output<void>();
  /** L'hôte confirme : il arrête aussi la partie des autres */
  protected readonly gathering = signal(false);
  protected readonly warning = computed(() => {
    const others =
      this.group()
        ?.players.slice(1)
        .filter(({ playing }) => playing)
        .map(({ name }) => name) ?? [];
    const last = others.pop();
    const all = others.length ? `${others.join(", ")} et ${last}` : last;
    return `La partie s’arrête${all ? ` aussi pour ${all}` : ""}. Son score ne sera pas gardé. Le groupe et le code restent.`;
  });
  /** Le titre du morceau de la partie */
  protected readonly tune = computed(() => {
    const id = this.hud().tune;
    return id ? tuneOfId(id).title : null;
  });
  protected readonly silent = computed(() => {
    const { music, volume } = this.settings();
    return music && volume ? null : "À zéro dans les réglages";
  });
  /** Les réglages remplacent le menu */
  protected readonly tuning = signal(false);
  protected readonly help = computed(() => HELP[this.hud().device]);
  /** Où l'on va en quittant */
  protected readonly way = computed(() => {
    const [built, trial] = [this.built(), this.trial()];
    if (built) {
      return {
        name: "Revenir à ma carte",
        to: "/editeur",
        with: { id: built },
      };
    }
    if (this.quest()) {
      return { name: "Quitter le défi", to: "/cartes", with: null };
    }
    if (this.visit()) {
      return { name: "Choisir une autre carte", to: "/reglages", with: null };
    }
    return trial
      ? { name: "Quitter l’épreuve", to: "/ligue", with: { epreuve: trial.id } }
      : {
          name: "Quitter la partie",
          to: this.own() ? "/arcade" : "/",
          with: null,
        };
  });
  protected readonly summary = computed(() => {
    if (this.free()) {
      return "Avec des bots, sans score ni fin";
    }
    const visit = this.visit();
    if (visit) {
      return `Balade : ${MAPS[visit].name}`;
    }
    const { goal, score, left, played, mode, rivalScore } = this.hud();
    const { unit, rival } = this.hud();
    const time =
      left === Infinity ? `depuis ${clock(played)}` : `encore ${clock(left)}`;
    const s = score > 1 ? "s" : "";
    if (unit) {
      return `${score} ${unit}, ${rival ? `${rivalScore} ${rival}, ` : ""}${time}`;
    }
    if (goal && sided(mode)) {
      return `${score} à ${rivalScore}, objectif ${goal}, ${time}`;
    }
    if (goal && mode === "countdown") {
      return `${clock(left)} à vivre, ${score} victime${s}, ${rivalScore} encore debout`;
    }
    if (goal && mode === "survival") {
      return `${score} vie${s}, ${rivalScore} encore debout, ${time}`;
    }
    if (goal && mode === "virus") {
      return `${score} sain${s}, ${rivalScore} contaminé${rivalScore > 1 ? "s" : ""}, ${time}`;
    }
    if (goal && mode === "horde") {
      return `Vague ${score}, ${rivalScore} encore debout, ${time}`;
    }
    if (goal && mode === "hourglass") {
      return `${score} s de sablier sur ${goal}, ${time}`;
    }
    return goal
      ? `${score} point${s} sur ${goal}, ${time}`
      : `Entraînement : ${score} cible${s}`;
  });
  private readonly first = viewChild<ElementRef<HTMLButtonElement>>("first");

  constructor() {
    // (à l'ouverture, au retour des réglages, et sur « Continuer »)
    effect(() => this.first()?.nativeElement.focus());
  }

  protected escape() {
    if (this.tuning() || this.gathering()) {
      this.tuning.set(false);
      this.gathering.set(false);
    } else {
      this.resumed.emit();
    }
  }
}
