import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import {
  Creation,
  MOST_CREATIONS,
  copyCreation,
  dropCreation,
} from "../../game/creations";
import type { Loadout } from "../../game/loadout";
import { IconComponent } from "../../shared/icon.component";
import { LiveCastComponent } from "../../shared/live-cast.component";
import { CASTS, CastId } from "../../sim/cast";
import type { Look } from "../../sim/look";
import { CastListComponent } from "./cast-list.component";

export interface Who {
  readonly name: string;
  readonly era: string;
  readonly cast: CastId;
  /** L'apparence d'un personnage créé */
  readonly look: Look | null;
  readonly image: string;
}

/** Qui l'on joue : un personnage du jeu, un des siens, ou une surprise */
@Component({
  selector: "app-who-step",
  imports: [CastListComponent, IconComponent, LiveCastComponent, RouterLink],
  template: `
    <section class="cut chosen">
      @if (who(); as chosen) {
        <app-live-cast
          [cast]="chosen.cast"
          [look]="chosen.look"
          [image]="chosen.image"
        />
        <h1>{{ chosen.name }}</h1>
        <p>{{ chosen.era }}</p>
        @if (made(); as own) {
          <div class="acts">
            @if (doubt()) {
              <button class="button" type="button" (click)="doubt.set(false)">
                Garder
              </button>
              <button class="button sure" type="button" (click)="drop(own.id)">
                Supprimer
              </button>
            } @else {
              <a
                class="button"
                routerLink="/creation"
                [queryParams]="{ id: own.id, retour: retour() }"
                ><app-icon name="edit" />Modifier</a
              >
              <button
                class="button trash"
                type="button"
                aria-label="Supprimer ce personnage"
                (click)="doubt.set(true)"
              >
                <app-icon name="trash" />
              </button>
            }
          </div>
        }
      } @else {
        <b aria-hidden="true">?</b>
        <h1>Surprise</h1>
        <p>Différent à chaque partie</p>
      }
      <div class="tools">
        <button
          class="button"
          type="button"
          aria-label="Au hasard"
          [attr.aria-pressed]="!who()"
          (click)="choose({ cast: null, made: null })"
        >
          <app-icon name="dice" />
        </button>
        @if (made(); as own) {
          @if (creations().length < most) {
            <button
              class="button"
              type="button"
              aria-label="Dupliquer"
              (click)="copy(own.id)"
            >
              <app-icon name="copy" />
            </button>
          }
        }
      </div>
    </section>
    <app-cast-list
      [creations]="creations()"
      [picked]="picked()"
      (pick)="pick($event)"
      (create)="create.emit()"
    />
  `,
  styleUrl: "./who-step.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WhoStepComponent {
  readonly loadout = input.required<Loadout>();
  readonly creations = input.required<readonly Creation[]>();
  /** Nul : au hasard */
  readonly who = input.required<Who | null>();
  readonly retour = input<string>();
  readonly changed = output<Loadout>();
  /** La liste de ses personnages a changé */
  readonly edited = output<void>();
  readonly create = output<void>();
  protected readonly most = MOST_CREATIONS;
  protected readonly doubt = signal(false);
  protected readonly made = computed(() =>
    this.creations().find(({ id }) => id === this.loadout().made),
  );
  protected readonly picked = computed(() => {
    const id = this.made()?.id ?? this.loadout().cast;
    return id ? [id] : [];
  });

  protected pick(id: string) {
    const cast = CASTS.find((one) => one === id);
    this.choose(cast ? { cast, made: null } : { made: id });
  }

  protected choose(more: Partial<Loadout>) {
    this.doubt.set(false);
    this.changed.emit({ ...this.loadout(), ...more });
  }

  protected copy(id: string) {
    const made = copyCreation(id)?.id;
    if (made) {
      this.edited.emit();
      this.choose({ made });
    }
  }

  protected drop(id: string) {
    dropCreation(id);
    this.edited.emit();
    this.choose({ made: null });
  }
}
