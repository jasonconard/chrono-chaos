import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from "@angular/core";
import { Loadout, drawSet, putWeapon } from "../../game/loadout";
import { factsOf } from "../../game/weapon-facts";
import { WEAPON_NAMES } from "../../game/weapon-names";
import { IconComponent } from "../../shared/icon.component";
import { ARMS, WEAPONS } from "../../sim/armory";
import type { WeaponId } from "../../sim/weapon";

/** Les cinq armes de la carte : celle du départ, et quatre à trouver */
@Component({
  selector: "app-arms-step",
  imports: [IconComponent],
  template: `
    <section class="cut">
      <img [src]="'assets/menu/arms/' + weapon() + '.webp'" alt="" />
      <h1>{{ names[weapon()] }}</h1>
      <p>{{ facts().kind }}</p>
      <dl>
        @for (bar of bars(); track bar.name) {
          <dt>{{ bar.name }}</dt>
          <dd><span [style.scale]="bar.value + ' 1'"></span></dd>
        }
      </dl>
      <button class="button" type="button" (click)="shuffle()">
        <app-icon name="dice" />Set au hasard
      </button>
    </section>
    <div class="slots" role="group" aria-label="Les cinq armes de la carte">
      @for (id of loadout().set; track $index) {
        <button
          class="cut"
          type="button"
          [attr.aria-pressed]="slot() === $index"
          (click)="open($index)"
        >
          <small>{{ $index === 0 ? "Au départ" : "À trouver" }}</small>
          <img [src]="'assets/menu/arms/' + id + '.webp'" alt="" />
          <span>{{ names[id] }}</span>
        </button>
      }
    </div>
    <div class="grid">
      @for (def of weapons; track def.id) {
        <button
          class="cut"
          type="button"
          [class.taken]="loadout().set.includes(def.id)"
          (click)="pick(def.id)"
        >
          <img
            [src]="'assets/menu/arms/' + def.id + '.webp'"
            alt=""
            loading="lazy"
          />
          <span>{{ names[def.id] }}</span>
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
  protected readonly weapons = WEAPONS;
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
