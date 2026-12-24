import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from "@angular/core";
import { Loadout, drawSet, putWeapon } from "../../game/loadout";
import { FAMILIES } from "../../game/weapon-families";
import { factsOf } from "../../game/weapon-facts";
import { WEAPON_NAMES } from "../../game/weapon-names";
import { IconComponent } from "../../shared/icon.component";
import { ARMS, WEAPONS } from "../../sim/armory";
import type { WeaponId } from "../../sim/weapon";

const SHELVES = [
  {
    ...{ name: "Tout", title: "Toutes les armes" },
    weapons: WEAPONS.map(({ id }) => id),
  },
  ...FAMILIES,
];

/** Les cinq armes de la carte à gauche ; à droite, de quoi les remplacer */
@Component({
  selector: "app-arms-step",
  imports: [IconComponent],
  template: `
    <section class="cut">
      <header>
        <h1>Votre set</h1>
        <button
          class="button"
          type="button"
          aria-label="Set au hasard"
          (click)="shuffle()"
        >
          <app-icon name="dice" />
        </button>
      </header>
      <div class="slots" role="group" aria-label="Les cinq armes de la carte">
        @for (id of loadout().set; track $index) {
          <button
            class="cut"
            type="button"
            [attr.aria-pressed]="slot() === $index"
            (click)="open($index)"
          >
            <img [src]="'assets/menu/arms/' + id + '.webp'" alt="" />
            <span>
              {{ names[id] }}
              <small>{{ $index === 0 ? "Au départ" : "À trouver" }}</small>
            </span>
            @if (slot() === $index) {
              <app-icon name="swap" />
            }
          </button>
        }
      </div>
    </section>
    <div class="shelves" role="group" aria-label="Les types d'armes">
      @for (one of shelves; track one.name) {
        <button
          class="slant"
          type="button"
          [attr.aria-pressed]="$index === shelf()"
          (click)="shelf.set($index)"
        >
          {{ one.name }}
        </button>
      }
    </div>
    <div class="about">
      <h2>{{ names[weapon()] }}</h2>
      <span>{{ facts().kind }}</span>
      <dl>
        @for (bar of bars(); track bar.name) {
          <dt>{{ bar.name }}</dt>
          <dd><span [style.scale]="bar.value + ' 1'"></span></dd>
        }
      </dl>
    </div>
    <div class="grid">
      @for (id of shelves[shelf()]!.weapons; track id) {
        <button
          class="cut"
          type="button"
          [attr.aria-pressed]="loadout().set[slot()] === id"
          (click)="pick(id)"
        >
          <img
            [src]="'assets/menu/arms/' + id + '.webp'"
            alt=""
            loading="lazy"
          />
          <span>{{ names[id] }}</span>
          @if (loadout().set.includes(id)) {
            <i><app-icon name="check" /></i>
          }
        </button>
      }
    </div>
  `,
  styleUrl: "./arms-step.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArmsStepComponent {
  readonly loadout = input.required<Loadout>();
  readonly changed = output<Loadout>();
  protected readonly shelves = SHELVES;
  protected readonly shelf = signal(0);
  protected readonly names = WEAPON_NAMES;
  /** La place du set que la prochaine arme remplira */
  protected readonly slot = signal(0);
  /** L'arme décrite : la dernière touchée */
  private readonly touched = signal<WeaponId | null>(null);
  protected readonly weapon = computed(
    () => this.touched() ?? this.loadout().set[0]!,
  );
  protected readonly facts = computed(() => factsOf(ARMS[this.weapon()]));
  protected readonly bars = computed(() => {
    const { power, pace, reach } = this.facts();
    return [
      { name: "Puissance", value: power },
      { name: "Cadence", value: pace },
      { name: "Portée", value: reach },
    ];
  });

  protected pick(id: WeaponId) {
    const { set } = this.loadout();
    const at = this.slot();
    this.slot.set((at + 1) % set.length);
    this.touched.set(id);
    this.changed.emit({ ...this.loadout(), set: putWeapon(set, at, id) });
  }

  protected open(at: number) {
    this.slot.set(at);
    this.touched.set(this.loadout().set[at]!);
  }

  protected shuffle() {
    const set = drawSet(Math.random);
    this.slot.set(0);
    this.touched.set(set[0]!);
    this.changed.emit({ ...this.loadout(), set });
  }
}
