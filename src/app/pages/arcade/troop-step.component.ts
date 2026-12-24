import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from "@angular/core";
import type { Creation } from "../../game/creations";
import type { Loadout } from "../../game/loadout";
import {
  ANYONE,
  MOST_TROOPS,
  READY,
  Troop,
  dropTroop,
  fitTroop,
  loadTroops,
  sizeOf,
  troopView,
} from "../../game/troops";
import { FaceComponent } from "../../shared/face.component";
import { IconComponent } from "../../shared/icon.component";
import { TroopFacesComponent, faceOfMember } from "./troop-faces.component";

interface Card {
  /** Ce qu'on retient ; nul : la conseillée, qui change avec la carte */
  readonly id: string | null;
  readonly name: string;
  readonly about: string;
  readonly tag: string | null;
  readonly own: boolean;
  readonly members: readonly string[];
}

/** Parmi qui les bots sont tirés : la troupe de la carte, un thème, ou la sienne */
@Component({
  selector: "app-troop-step",
  imports: [FaceComponent, IconComponent, TroopFacesComponent],
  template: `
    <section class="cut chosen">
      <h1>{{ view().name }}</h1>
      <p>{{ size() }}, pour {{ bots() }} bot{{ bots() > 1 ? "s" : "" }}</p>
      <div class="members">
        @for (one of members(); track one.id) {
          <app-face [cast]="one.cast" [made]="one.made" />
        } @empty {
          <app-icon name="dice" />
        }
      </div>
      <div class="acts">
        @if (own(); as mine) {
          @if (doubt()) {
            <button
              class="button keep"
              type="button"
              (click)="doubt.set(false)"
            >
              Garder
            </button>
            <button class="button sure" type="button" (click)="drop(mine.id)">
              Supprimer
            </button>
          } @else {
            <button
              class="button wide"
              type="button"
              (click)="compose.emit(mine.id)"
            >
              <app-icon name="edit" />Modifier
            </button>
            <button
              class="button"
              type="button"
              aria-label="Supprimer cette troupe"
              (click)="doubt.set(true)"
            >
              <app-icon name="trash" />
            </button>
          }
        } @else if (!full()) {
          <button class="button wide" type="button" (click)="compose.emit('')">
            <app-icon name="plus" />Composer la mienne
          </button>
        } @else {
          <p>Dix troupes : la liste est pleine</p>
        }
      </div>
    </section>
    <div class="troops">
      @for (card of cards(); track card.id) {
        <button
          class="cut"
          type="button"
          [attr.aria-pressed]="card.id === at()"
          (click)="choose(card.id)"
        >
          @if (card.tag; as tag) {
            <em [class.own]="card.own">{{ tag }}</em>
          }
          <app-troop-faces [members]="card.members" [creations]="creations()" />
          <b>{{ card.name }}</b>
          <small>{{ card.about }}</small>
        </button>
      }
      @if (own() && !full()) {
        <button class="cut new" type="button" (click)="compose.emit('')">
          <app-icon name="plus" /><b>Composer une autre</b>
        </button>
      }
    </div>
  `,
  styleUrl: "./troop-step.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TroopStepComponent {
  readonly loadout = input.required<Loadout>();
  readonly creations = input.required<readonly Creation[]>();
  readonly bots = input.required<number>();
  readonly changed = output<Loadout>();
  /** Le numéro de la troupe à modifier ; vide : une nouvelle */
  readonly compose = output<string>();
  private readonly mine = signal(loadTroops());
  protected readonly doubt = signal(false);
  protected readonly full = computed(() => this.mine().length >= MOST_TROOPS);
  protected readonly own = computed(() =>
    this.mine().find(({ id }) => id === this.loadout().troop),
  );
  protected readonly view = computed(() => {
    this.mine();
    return troopView(this.loadout().troop, this.loadout().map);
  });
  protected readonly members = computed(() =>
    this.view().members.flatMap(
      (id) => faceOfMember(id, this.creations()) ?? [],
    ),
  );
  protected readonly size = computed(() =>
    this.members().length
      ? sizeOf({ members: this.view().members })
      : this.view().about,
  );
  protected readonly cards = computed((): readonly Card[] => {
    const { map } = this.loadout();
    const advised = fitTroop(null, map, []);
    const card = (troop: Troop, own: boolean): Card => ({
      ...{ id: troop.id, name: troop.name, members: troop.members, own },
      ...{ about: sizeOf(troop), tag: own ? "À vous" : null },
    });
    return [
      {
        ...{ id: null, own: false, tag: "Conseillée ici" },
        name: advised?.name ?? "Celle de la carte",
        about: advised ? sizeOf(advised) : "Change avec la carte",
        members: advised?.members ?? [],
      },
      {
        ...{ id: ANYONE, own: false, tag: null, members: [] },
        ...{ name: "Toutes époques", about: "Tout le monde, au hasard" },
      },
      ...this.mine().map((troop) => card(troop, true)),
      ...READY.filter(({ id }) => id !== advised?.id).map((troop) =>
        card(troop, false),
      ),
    ];
  });
  /** La carte allumée : une troupe choisie peut être aussi la conseillée d'ici */
  protected readonly at = computed(() => {
    const { troop } = this.loadout();
    return this.cards().some(({ id }) => id === troop) ? troop : null;
  });

  protected choose(troop: string | null) {
    this.doubt.set(false);
    this.changed.emit({ ...this.loadout(), troop });
  }

  protected drop(id: string) {
    dropTroop(id);
    this.mine.set(loadTroops());
    this.choose(null);
  }
}
